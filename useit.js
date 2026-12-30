/* "Use it": the part of Vocab that makes a word usable, not only known.
   - task(): one word, one sentence about her own life, said or typed. Pita checks it (Gemini), or a simple check without AI.
   - family(), familyHtml(), formQ(): the word family with coloured endings, and "which form fits?" questions.
   - Word endings: 13 short suffix lessons on the Learn engine (course id "endings"), shown as tiles in Vocab.
   vocab.js (Review, word cards) and daily.js (today's new words) call it through window.__useIt. */
(function(){
"use strict";
const P = window.__plannerAPI; if(!P) return;
const {$, esc, byId, D, toast, today} = P;
const F = window.__families || {FAMS:[], ENDS:[], of:() => null, member:() => null};
const IE = () => window.__ielts || {};
const VT = () => window.__vocabTools || {};
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const arr = x => Array.isArray(x) ? x : [];
const str = x => typeof x === "string" ? x : (x == null ? "" : String(x));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const reEsc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// same length in, same length out: American -ize / -yze is read as British -ise / -yse
const uk = s => str(s).toLowerCase().replace(/[’‘]/g, "'").replace(/iz(?=(?:e|ed|es|ing|er|ers|ation|ations)\b)/g, "is").replace(/yz(?=(?:e|ed|es|ing|er|ers)\b)/g, "ys");
const usOf = w => w.replace(/is(e|ed|es|ing|er|ation)$/, "iz$1").replace(/ys(e|ed|es|ing)$/, "yz$1");
const norm = s => uk(s).replace(/\s+/g, " ").trim();
const hasAI = () => !!(IE().ai && IE().prefs && IE().prefs().key);

const CLS = {v:["verb", "kata kerja"], n:["noun", "kata benda"], p:["noun", "kata benda, orangnya"], a:["adjective", "kata sifat"], d:["adverb", "kata keterangan"]};
const posKey = p => /adverb/i.test(p) ? "d" : /verb/i.test(p) ? "v" : /noun/i.test(p) ? "n" : /adj/i.test(p) ? "a" : "";

/* ---------- what a word means, for any kind of card ---------- */
const sense0 = card => arr(card && card.senses)[0] || {};
function info(word, card){
  const s = sense0(card), m = F.member(word);
  const idText = str(s.meaning_id) || (card && card._academic ? str(s.meaning) : "") || (m ? m.id : "");
  return {word, pos: str(s.pos) || (m ? CLS[m.pos][0] : ""), id: idText, en: card && card._academic ? "" : str(s.meaning), chunks: arr(card && card.collocations).map(str).filter(Boolean),
    example: m ? m.sent.replace(/\*/g, "") : arr(card && card.examples).map(x => str(x.en)).find(Boolean) || str(s.example)};
}

/* ---------- word families ---------- */
const TAILS = {n:["tion", "sion", "ment", "ness", "ity", "ance", "ence", "ship", "ism"], a:["able", "ible", "ful", "less", "ous", "ive", "al", "ic", "ed", "ing", "ant", "ent"], d:["ly"], v:["ise", "ize", "ify", "en"]};
const tail = (w, pos) => (TAILS[pos] || []).find(t => w.endsWith(t) && w.length - t.length > 2) || "";
function family(word, card){
  const f = F.of(word);
  if(f) return f.map(m => Object.assign({}, m));
  const list = arr(card && card.family).filter(x => x && x.word && !/\s/.test(str(x.word).trim()));
  if(!list.length || /\s/.test(word)) return [];
  const s = sense0(card), out = [], seen = new Set();
  const add = (w, pos, id, sent) => { const k = norm(w), p = posKey(str(pos)); if(!k || !p || seen.has(k)) return; seen.add(k);
    const g = sent && findForm(sent, [k]); out.push({word:k, pos:p, id:str(id), end:tail(k, p), not:[], sent: g ? sent.slice(0, g.i) + "*" + g.form + "*" + sent.slice(g.i + g.form.length) : ""}); };
  add(word, s.pos, info(word, card).id, str(s.example));
  list.forEach(x => add(x.word, x.pos, x.meaning_id, str(x.example)));
  // teach -> teacher, manage -> manager: the person who does it
  const vb = out.find(m => m.pos === "v");
  out.forEach(m => { if(m.pos === "n" && vb && /(er|or|ist)$/.test(m.word) && m.word.startsWith(vb.word.replace(/[ey]$/, ""))){ m.pos = "p"; m.end = m.word.match(/(er|or|ist)$/)[0]; } });
  return out.length > 1 ? out : [];
}
const NOTES = [
  ["n", /ion$/, "hal atau hasil dari perbuatannya"], ["n", /^ment$/, "hal atau hasil dari perbuatannya"], ["n", /^ness$/, "keadaan atau sifatnya"],
  ["n", /^(ity|ty|y)$/, "sifat atau keadaannya"], ["n", /^(ance|ence|ancy|ency)$/, "hal atau sifatnya"], ["n", /^ship$/, "hubungan atau perannya"], ["n", /^ism$/, "bidang atau kegiatannya"],
  ["p", /^ee$/, "orang yang menerima atau dikenai"], ["p", /./, "orangnya"],
  ["a", /^(able|ible)$/, "bisa atau patut di-..."], ["a", /^ful$/, "penuh atau punya"], ["a", /^less$/, "tanpa"], ["a", /ous$/, "punya sifat itu"], ["a", /(al|ic)$/, "tentang itu, atau punya sifat itu"], ["a", /ive$/, "punya sifat itu"], ["a", /^(ant|ent|y|ly|ate)$/, "punya sifat itu"],
  ["d", /ly$/, "dengan cara begitu, atau setinggi itu"],
  ["v", /^(ise|ize|ify|en)$/, "membuat jadi begitu"]
];
function endNote(m){
  if(!m || !m.end) return "";
  if(/^(comfortable|considerable|preferable)$/.test(m.word)) return "punya sifat itu";
  if(m.pos === "a" && m.end === "ed") return /orangnya|merasa|terinspirasi/.test(m.id) ? "yang dirasakan orangnya" : "sudah jadi begitu";
  if(m.pos === "a" && m.end === "ing") return /halnya|bikin|menginspirasi|memberi/.test(m.id) ? "hal yang bikin perasaan itu" : "sedang atau makin begitu";
  const n = NOTES.find(([p, re]) => p === m.pos && re.test(m.end));
  return n ? n[2] : "";
}
const split = m => m.end ? esc(m.word.slice(0, m.word.length - m.end.length)) + "<b>" + esc(m.end) + "</b>" : esc(m.word);
function familyHtml(word, card, opts){
  const f = family(word, card); if(f.length < 2) return "";
  const me = norm(word);
  return `<div class="wf">${f.map(m => {
    const note = opts && opts.short ? "" : endNote(m);
    return `<div class="wf-r ${m.pos}${m.word === me ? " on" : ""}"><span class="wf-c">${CLS[m.pos][0]}</span><span class="wf-m"><button class="wf-w" type="button" data-ui="hear" data-t="${esc(m.word)}" aria-label="Hear ${esc(m.word)}">${split(m)}</button>${m.id ? `<span class="vid">${esc(m.id)}</span>` : ""}${note ? `<span class="wf-n"><b>-${esc(m.end)}</b> = ${esc(note)}</span>` : ""}</span>${opts && opts.look && m.word !== me ? `<button class="wf-go" type="button" data-vc="look" data-w="${esc(m.word)}" aria-label="Open the card of ${esc(m.word)}">🔍</button>` : ""}</div>`; }).join("")}</div>`;
}
// one line for the tap-a-word sheet
function endLine(word, posText){
  const m = F.member(word) || (() => { const p = posKey(str(posText)), t = p && tail(norm(word), p); return t ? {word:norm(word), pos:p, end:t, id:""} : null; })();
  if(!m || !m.end) return "";
  const f = F.of(word), base = f && f.find(x => x !== m && !x.end);
  return `<b>-${esc(m.end)}</b> = ${esc(CLS[m.pos][1])}${endNote(m) ? ", " + esc(endNote(m)) : ""}${base ? ` (${esc(base.word)} → ${esc(m.word)})` : ""}`;
}

/* ---------- finding a word (any form) in a sentence ---------- */
function inflect(w){
  const out = new Set([w]), vf = VT().verbForms ? VT().verbForms(w) : null;
  if(vf) [vf.third, vf.past, vf.past_participle, vf.present_participle].forEach(x => str(x).split("/").forEach(y => y && out.add(norm(y))));
  [w + "s", w + "es", w.replace(/([^aeiou])y$/, "$1ies"), w.replace(/([^aeiou])y$/, "$1ied"), w + "er", w + "est", w.replace(/e$/, "") + "er", w.replace(/e$/, "") + "est", w.replace(/y$/, "ier"), w.replace(/y$/, "iest"), w.replace(/sis$/, "ses")].forEach(x => out.add(x));
  return [...out];
}
function findForm(text, words){
  const t = uk(text);
  const list = words.slice().sort((a, b) => b.length - a.length).map(w => reEsc(w).replace(/ /g, "\\s+"));
  const m = new RegExp("(^|[^a-z'])(" + list.join("|") + ")(?![a-z])", "i").exec(t);
  return m ? {i: m.index + m[1].length, form: str(text).slice(m.index + m[1].length, m.index + m[1].length + m[2].length)} : null;
}
// {i, form, fam: the family member she used instead, or null}; null when the word isn't there
function findUse(word, text, card){
  const w = norm(word), parts = w.split(" ");
  const own = parts.length > 1 ? inflect(parts[0]).map(x => [x].concat(parts.slice(1)).join(" ")) : inflect(w);
  const e = (window.__dailyTools || {}).ENTRIES && window.__dailyTools.ENTRIES[w];
  if(e) str(e.forms).split("|").forEach(p => { const v = norm((p.split(":")[1] || "").replace(/\(.*?\)/g, "")); if(v && !/^more |^most |—/.test(v)) own.push(v); });
  const a = findForm(text, own); if(a) return Object.assign(a, {fam:null});
  for(const m of family(word, card)){ if(m.word === w) continue; const b = findForm(text, inflect(m.word)); if(b) return Object.assign(b, {fam:m}); }
  return null;
}
// take the word (any form) out of a text, so a question from the AI can't give the answer away
function hideWord(word, text, card){ let t = str(text), k = 0, u; while(k++ < 5 && (u = findUse(word, t, card))) t = t.slice(0, u.i) + "…" + t.slice(u.i + u.form.length); return t.replace(/["“']…["”']/g, "…"); }
const maskWord = w => str(w).split(" ").map(x => x.length < 3 ? x : x[0] + "_".repeat(Math.min(12, x.length - 1))).join(" ");
// the sentence with the word taken out, first letter kept as help
function gapOf(word, sentence, card){
  const u = findUse(word, sentence, card); if(!u) return null;
  return {form:norm(u.form), html: esc(sentence.slice(0, u.i)) + `<span class="ui-gap">${esc(maskWord(u.form))}</span>` + esc(sentence.slice(u.i + u.form.length))};
}

/* ---------- why this form: the clue in the sentence ---------- */
const DET = new Set("a an the my your his her its our their this that these those some any no more much many most every each one what which local secret youngest favourite".split(" "));
const PREP = new Set("of for in with by from about to on at out into when that than".split(" "));
const BE = new Set("am is are was were be been isn't wasn't aren't weren't feel felt look looks looked get gets got so very really too more most became become are it's i'm that's".split(" "));
const DO = new Set("to can can't could couldn't will would should must may might do does did don't didn't doesn't please let let's".split(" "));
function clue(m){
  const cut = m.sent.split(/\*[^*]+\*/), tok = s => str(s).replace(/’/g, "'").match(/[a-zà-ÿ'-]+/gi) || [], lc = w => str(w).toLowerCase(), q = w => "“" + w + "”";
  const b = tok(cut[0].split(/[.!?]\s/).pop()), p1 = b[b.length - 1] || "", p2 = b[b.length - 2] || "", post = cut[1] || "";
  const nxs = /^\s+[a-z]/i.test(post) ? tok(post.split(/[,.!?]/)[0]) : [], nx = nxs[0] || "";
  const and = lc(p1) === "and" && p2 ? q(p2) : "";
  if(m.pos === "n" || m.pos === "p"){
    const kb = m.pos === "p" ? "kata benda (noun), yaitu orangnya." : "kata benda (noun).", pos = /'s$/;
    if(!p1) return "Ini subjek di awal kalimat, jadi " + kb;
    if(and) return `Sejajar dengan ${and}, jadi sama-sama ` + kb;
    if(DET.has(lc(p1)) || PREP.has(lc(p1)) || pos.test(p1)) return `Setelah ${q(p1)} butuh ` + kb;
    if(p2 && lc(p2) !== "to" && (DET.has(lc(p2)) || PREP.has(lc(p2)) || pos.test(p2))) return `Setelah ${q(p2 + " " + p1)} butuh ` + kb;
    return m.pos === "p" ? "Yang dimaksud orangnya, jadi kata benda (noun)." : "Yang dimaksud nama halnya, jadi kata benda (noun).";
  }
  if(m.pos === "v"){
    const d = b.slice(-3).reverse().find(w => DO.has(lc(w)));   // can you ..., can always ..., let me ...
    return d ? `Setelah ${q(d)} butuh kata kerja (verb) bentuk dasar.` : "Kalimat ini belum punya kata kerja, jadi butuh verb.";
  }
  if(m.pos === "a"){
    const n = endNote(m), ex = /^yang dirasakan/.test(n) ? " Akhiran -ed: yang dirasakan orangnya." : /perasaan/.test(n) ? " Akhiran -ing: hal yang bikin perasaan itu." : m.end === "less" ? " Akhiran -less: tanpa." : m.end === "ful" ? " Akhiran -ful: penuh atau punya." : /bisa atau patut/.test(n) ? ` Akhiran -${m.end}: bisa atau patut di-...` : "";
    const ks = "kata sifat (adjective).";
    if(and) return `Sejajar dengan ${and}, jadi sama-sama ` + ks + ex;
    if(BE.has(lc(p1))) return `Setelah ${q(p1)} butuh ` + ks + ex;
    if(/^(some|any|no)(thing|one)$/i.test(p1)) return `Menjelaskan ${q(p1)}, jadi ` + ks + ex;
    if(nx && !PREP.has(lc(nx))) return `Ada di depan kata benda ${q(/^(English|local|diving)$/.test(nx) && nxs[1] ? nx + " " + nxs[1] : nx)}, jadi ` + ks + ex;
    if(BE.has(lc(p2))) return `Setelah ${q(p2 + " " + p1)} butuh ` + ks + ex;
    return "Menjelaskan sifatnya, jadi " + ks + ex;
  }
  if(m.pos === "d") return and && /ly$/.test(p2) ? `Sejajar dengan ${and}, jadi sama-sama adverb (-ly).` : b.length < 2 && /^,/.test(post) ? "Menjelaskan seluruh kalimat, jadi adverb." : "Menjelaskan cara, waktu atau tingkatnya, jadi adverb (-ly).";
  return "";
}
const blank = (sent, form) => esc(sent.slice(0, sent.indexOf("*"))) + `<span class="ui-gap">${form ? esc(form[0]) : ""}______</span>` + esc(sent.slice(sent.lastIndexOf("*") + 1));

// "Which form fits?" for the Review: from the family's own sentences, or word class only for old cards
function formQ(word, card){
  const f = family(word, card); if(f.length < 2) return null;
  const me = norm(word);
  let pool = f.filter(m => m.sent && m.sent.includes("*"));
  if(pool.length){
    const other = pool.filter(m => m.word !== me); if(other.length) pool = other.concat(other, pool);   // mostly the other forms: that's the new part
    const m = pick(pool), why = `<b>${esc(m.word)}</b>${m.id ? " = " + esc(m.id) : ""}. ${esc(clue(m))}`;
    const opts = [m.word].concat(shuffle(f.filter(x => x.word !== m.word && !arr(m.not).includes(x.word)).map(x => x.word)).slice(0, 3));
    if(opts.length >= 3) return {t:"fam", word, q:"Which form fits?", html:blank(m.sent), opts:shuffle(opts), ans:[m.word], form:m.word, why};
    const base = f.find(x => x.word !== m.word);
    return {t:"fam", word, q:`Change <b>${esc(base.word)}</b> so it fits:`, html:blank(m.sent, m.word), sub:m.id ? "🇮🇩 " + m.id : "", type:true, ans:[m.word, usOf(m.word)], form:m.word, why};
  }
  const by = {}; f.forEach(m => { const k = m.pos === "p" ? "n" : m.pos; (by[k] = by[k] || []).push(m); });
  const ks = Object.keys(by).filter(k => by[k].length === 1);
  if(f.length < 3 || !ks.length) return null;
  const k = pick(ks), m = by[k][0], note = endNote(m);
  return {t:"fam", word, q:`Which one is the <b>${CLS[k][0]}</b> (${CLS[k][1]})?`, html:"", opts:shuffle(f.map(x => x.word)).slice(0, 4).concat([]).filter((x, i, a) => a.indexOf(x) === i), ans:[m.word], form:m.word, why:`<b>${esc(m.word)}</b>${m.id ? " = " + esc(m.id) : ""}.${note ? ` Akhiran -${esc(m.end)}: ${esc(note)}.` : ""}`, must:m.word};
}

/* ---------- small speaking tasks: from Gemini for the whole session at once, or simple ones without AI ---------- */
const AREAS = [["a friend", "seorang teman"], ["your campus", "kampusmu"], ["your work", "pekerjaanmu"], ["food you like", "makanan yang kamu suka"], ["the sea", "laut"], ["a film or a song", "film atau lagu"], ["last weekend", "akhir pekan lalu"], ["your plans for next year", "rencanamu tahun depan"], ["your phone", "HP-mu"], ["a place you love", "tempat yang kamu suka"], ["your morning", "pagimu"], ["a small problem you had", "masalah kecil yang pernah kamu alami"]];
const PR = {};
function fallback(word, card){
  const [a, b] = pick(AREAS), i = info(word, card);
  return {situation:`Say something true about ${a}. Use this word.`, situation_id:`Ceritakan satu hal nyata tentang ${b}. Pakai kata ini.`, starter:"", model:i.example, model_id:"", question:`Let's talk about ${a}. What can you tell me about it?`, plain:true};
}
async function prepare(list){
  const need = list.filter(x => x && x.word && !PR[norm(x.word)]).slice(0, 10);
  if(!need.length || !hasAI()) return;
  let r = null;
  try{ r = await IE().ai(`You are Pita, a warm English speaking coach for an Indonesian university student (level B1-B2, aiming for IELTS band 9). She knows many words but can't use them when she speaks. Return only JSON.`,
    [{text:`For each word, make one tiny speaking task so she uses the word about her own everyday life. Topics to choose from: friends, campus life, work, food, the sea, travel, music, films, phone habits, sleep, weather, hobbies, plans. Use a different topic for each word.
Rules: very simple, natural English. Not academic theory. Use the word with its most common meaning given below.
Words: ${need.map(x => { const i = info(x.word, x.card); return `${x.word} (${i.pos || "word"}; ${i.id || i.en}${i.chunks.length ? "; common: " + i.chunks.slice(0, 2).join(", ") : ""})`; }).join(" | ")}
JSON {"items":[{"word": the word exactly as given,
 "situation": "one short question or instruction whose natural answer uses the word (you may say the word)",
 "situation_id": "terjemahan Bahasa Indonesia",
 "starter": "the first 3-6 words of a natural answer that already contains the word in the right form, ending with …",
 "model": "one natural spoken sentence of 8-16 words that uses the word, a different idea from the starter",
 "model_id": "terjemahan",
 "question": "a real IELTS Speaking Part 1 or Part 3 style question on an everyday topic that she can answer with the word; do NOT put the word itself in it"}]}`}], {temp:0.9}); }catch(e){ return; }   // no internet or the AI is busy: the simple questions are used
  arr(r && r.items).forEach(x => { const w = norm(x && x.word); if(w && x.situation) PR[w] = {situation:str(x.situation), situation_id:str(x.situation_id), starter:str(x.starter), model:str(x.model), model_id:str(x.model_id), question:str(x.question)}; });
}
const askFor = (word, card) => { const p = PR[norm(word)]; if(!p) return fallback(word, card); return Object.assign({}, fallback(word, card), p, {plain:false}); };
const wait = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise(r => setTimeout(r, ms))]);

/* ---------- the task: one word, one sentence of her own ---------- */
// o: {word, card, level: 1 word shown | 2 from memory | 3 answer a question, ask, kicker, say(text, mood, state), onDone({ok, used, first, sentence, skip}), nextLabel, keep: offer "+ My words", bare: the word is already on screen}
let T = null;
function task(el, o){
  stopMic();
  if(T && T.el && T.el !== el && T.el.isConnected) T.el.innerHTML = "";   // only one task at a time
  const lv = o.level || 1, i = info(o.word, o.card), a = Object.assign({}, o.ask || askFor(o.word, o.card));
  if(lv === 2){ a.situation = hideWord(o.word, a.situation, o.card); a.situation_id = hideWord(o.word, a.situation_id, o.card); }
  T = {el, o, a, i, lv, tries:0};
  const pos = i.pos ? `<span class="tag">${esc(i.pos)}</span>` : "";
  const start = a.starter && lv !== 2 ? a.starter : "";
  const chips = lv === 2 ? [] : [start].concat(i.chunks.filter(c => findForm(c, [norm(o.word)]) || findUse(o.word, c, o.card)).slice(0, 2)).filter(Boolean);
  el.innerHTML = `<div class="uit">
    ${o.kicker ? `<div class="label">${esc(o.kicker)}</div>` : ""}
    <div class="ui-w"${o.bare ? " hidden" : ""}><div><b class="ui-big${lv === 2 ? " ui-mask" : ""}" id="uiWord">${esc(lv === 2 ? maskWord(o.word) : o.word)}</b> ${pos}</div>${i.id ? `<div class="vid">🇮🇩 ${esc(i.id)}</div>` : i.en ? `<div class="small">${esc(i.en)}</div>` : ""}</div>
    <div class="ui-ask"><div class="ui-q">${esc(lv === 3 ? a.question || a.situation : a.situation)}</div>${lv !== 3 && a.situation_id ? `<div class="vid">🇮🇩 ${esc(a.situation_id)}</div>` : ""}</div>
    ${chips.length ? `<div class="ui-help"><span class="small">Need a start? Tap one:</span><div class="vchips">${chips.map(c => `<button class="vchip col" type="button" data-ui="put" data-t="${esc(c)}">${esc(c)}</button>`).join("")}</div></div>` : ""}
    <textarea class="in ui-in" id="uiIn" rows="3" autocapitalize="sentences" placeholder="${SR ? "Tap 🎤 and say one full sentence, or type it here" : "Type one full sentence about you"}"></textarea>
    <div class="btn-row">${SR ? `<button class="btn" type="button" data-ui="mic" id="uiMic">🎤 Say it</button>` : ""}<button class="btn ${SR ? "ghost" : ""}" type="button" data-ui="check" id="uiChk">Check it</button></div>
    <div class="ui-links">${lv === 2 ? `<button class="linkbtn small" type="button" data-ui="show">Show me the word</button>` : ""}<button class="linkbtn small" type="button" data-ui="skip">⏭ Skip this word</button></div>
    <div id="uiFb"></div></div>`;
  $("uiIn").addEventListener("input", light);
  if(o.say) o.say(lv === 2 ? "Do you remember the word? Use it in a sentence." : lv === 3 ? "Answer me in one or two sentences, and use the word." : "Your turn! One sentence about your own life. Mistakes are fine.", "asking");
}
// the strong button follows her: say it first, then check it
function light(){ const has = !!($("uiIn") && $("uiIn").value.trim()), m = $("uiMic"), c = $("uiChk"); if(m && c){ m.classList.toggle("ghost", has && !recOn); c.classList.toggle("ghost", !has || recOn); } }
let rec = null, recOn = false;
function mic(){
  if(recOn){ stopMic(); light(); return; }
  try{ speechSynthesis.cancel(); }catch(e){}
  const ta = $("uiIn"), base = ta.value ? ta.value.trim() + " " : "";
  try{
    rec = new SR(); rec.lang = (byId("prefs", "present") || {}).accent || "en-US"; rec.continuous = true; rec.interimResults = true;
    let fin = "";
    rec.onresult = ev => { let inter = ""; for(let k = ev.resultIndex; k < ev.results.length; k++){ const r = ev.results[k]; if(r.isFinal) fin += r[0].transcript + " "; else inter += r[0].transcript; } ta.value = (base + fin + inter).trim(); };
    rec.onend = () => { recOn = false; const b = $("uiMic"); if(b) b.textContent = "🎤 Say it"; light(); if(T && T.o.say) T.o.say("", null, "idle"); };
    rec.onerror = ev => { if(ev.error === "not-allowed" || ev.error === "service-not-allowed") toast("The mic isn't allowed here. Type your sentence instead."); };
    rec.start(); recOn = true; const b = $("uiMic"); if(b) b.textContent = "■ Stop"; light(); if(T && T.o.say) T.o.say("I'm listening…", null, "listen");
  }catch(e){ toast("Speech isn't available here. Type your sentence instead."); }
}
function stopMic(){ try{ if(rec) rec.stop(); }catch(e){} recOn = false; }
function hear(t){ if(IE().speak){ try{ IE().speak(t, "female"); return; }catch(e){} } try{ const u = new SpeechSynthesisUtterance(t); u.lang = "en-GB"; speechSynthesis.speak(u); }catch(e){} }

const toTop = () => { const s = T && T.el && T.el.closest(".sheet, .review"); if(s) s.scrollTop = 0; else try{ T.el.scrollIntoView({block:"nearest"}); }catch(e){} };
const bad = (h, talk) => { $("uiFb").innerHTML = `<p class="lfb no">${h}</p>`; if(T.o.say) T.o.say(talk, "strict"); };
async function check(){
  if(!T || T.busy) return;
  stopMic();
  const me = T, o = T.o, text = $("uiIn").value.replace(/\s+/g, " ").replace(/\s*…/g, " ").trim(), n = text ? text.split(" ").length : 0;
  if(n < 4){ bad("Make it one full sentence, at least 4 words.", "A bit longer, please. One full sentence."); return; }
  const u = findUse(o.word, text, o.card);
  if(!u){ bad(T.lv === 2 && !T.shown ? `I can't find the word yet. It starts with <b>“${esc(o.word.slice(0, 2))}”</b>.` : `I can't find <b>${esc(o.word)}</b> in your sentence yet.`, "Close! But I need to hear the word."); T.miss = true; return; }
  const same = s => norm(s).replace(/[^a-z ]/g, "").trim() === norm(text).replace(/[^a-z ]/g, "").trim();
  if([T.a.model, T.i.example].filter(Boolean).some(same)){ bad("That's my example. Change it so it's about <b>you</b>.", "Make it yours!"); return; }
  T.tries++;
  let r = null;
  if(hasAI()){
    T.busy = true; $("uiFb").innerHTML = `<p class="small">Pita is reading your sentence…</p>`; if(o.say) o.say("Let me read it…", "thinking", "think");
    try{
      r = await IE().ai(`You are Pita, a warm and honest English speaking coach for an Indonesian student (level B1-B2). The sentence may come from speech recognition, so ignore punctuation, capital letters and small transcription slips. Return only JSON.`,
        [{text:`Word: "${o.word}" (${T.i.pos || "word"}; means: ${T.i.id || T.i.en}). Task: ${T.lv === 3 ? T.a.question : T.a.situation}
Her sentence: "${text.slice(0, 600)}"
JSON {"ok": true or false (is the word, or the family form she chose, used with the right meaning and in the right form, so a native speaker would accept it? Other small mistakes don't matter here),
 "fixes": [0-4 real mistakes {"wrong": "exact words from her sentence", "right": "corrected words", "why_id": "alasan singkat dalam Bahasa Indonesia"}],
 "fixed": "her sentence with only the real mistakes fixed, same idea (copy it unchanged if nothing is wrong)",
 "better": "one more natural way a native speaker would say the same idea, 6-18 words, still with the word",
 "better_id": "terjemahan Bahasa Indonesia",
 "note_id": "satu kalimat pendek dalam Bahasa Indonesia: apa yang sudah bagus, atau kenapa pemakaian kata itu belum pas"}`}], {temp:0.3});
    }catch(e){ r = null; }
    if(T !== me || !$("uiFb")) return;
    T.busy = false;
  }
  const ok = !r || r.ok !== false, fixes = arr(r && r.fixes).filter(f => f && f.wrong && f.right && norm(f.wrong) !== norm(f.right));
  const cap = s => { s = str(s).trim(); return s ? s[0].toUpperCase() + s.slice(1) + (/[.!?]$/.test(s) ? "" : ".") : ""; };
  const mine = cap(r && str(r.fixed).trim() && findUse(o.word, r.fixed, o.card) ? r.fixed : text), better = cap(r && r.better);
  T.res = {ok, used:ok, first: T.tries === 1 && !T.shown && !T.miss, sentence:mine};
  const famNote = u.fam ? `<div class="small">You used the ${CLS[u.fam.pos][0]} <b>${esc(u.fam.word)}</b>, from the same family. Good!</div>` : "";
  const line = (t, id, cls, lab) => `<div class="ui-mine ${cls}"><div class="small">${lab}</div><div class="ui-s"><button class="vplay" type="button" data-ui="hear" data-t="${esc(t)}" aria-label="Listen">🔊</button><span>${esc(t)}</span></div>${id ? `<div class="vid">${esc(id)}</div>` : ""}</div>`;
  const fx = fixes.length ? `<div class="ui-fix">${fixes.map(f => `<div class="fix"><span class="o">${esc(str(f.wrong))}</span><span class="b">→ ${esc(str(f.right))}</span>${f.why_id ? `<span class="small">${esc(str(f.why_id))}</span>` : ""}</div>`).join("")}</div>` : "";
  const note = r && r.note_id ? `<div class="vid">🇮🇩 ${esc(str(r.note_id))}</div>` : "";
  if(!ok && T.tries < 3){
    $("uiFb").innerHTML = `<div class="lfb no"><span><b>Almost.</b> The word isn't quite right here yet.</span>${note}</div>${fx}${better ? line(better, r.better_id, "alt", "A native speaker could say") : ""}
      <div class="btn-row"><button class="btn" type="button" data-ui="again">Try again</button><button class="btn ghost small" type="button" data-ui="next">${esc(o.nextLabel || "Next")}</button></div>`;
    if(o.say) o.say("So close! Look at the example, then try once more.", "asking");
    try{ $("uiFb").scrollIntoView({behavior:"smooth", block:"nearest"}); }catch(e){}
    return;
  }
  if(!r && !hasAI()) T.noai = true;
  const model = !r && T.a.model && !same(T.a.model) ? line(cap(T.a.model), T.a.model_id, "alt", "Compare with this example") : "";
  $("uiFb").innerHTML = `<div class="lfb ok"><b>✓ ${r ? pick(["You used it!", "Yes, that works!", "Now it's your word."]) : `You used “${esc(o.word)}”.`}</b>${famNote}${note}</div>${fx}
    ${line(mine, "", "", fixes.length ? "Your sentence, fixed" : "Your sentence")}${better && norm(better) !== norm(mine) ? line(better, r.better_id, "alt", "Another natural way") : model}
    ${!r ? `<p class="small">Pita can't check the grammar right now${hasAI() ? " (the AI is busy)" : ""}, but your sentence counts.</p>` : ""}
    <div class="btn-row">${window.__practice ? `<button class="btn" type="button" data-ui="twice" id="uiTwice">🎤 Say it twice</button>` : ""}<button class="btn ${window.__practice ? "ghost" : ""}" type="button" data-ui="next" id="uiNext">${esc(o.nextLabel || "Next")}</button></div>
    ${o.keep && !byId("vocab", VT().wid ? VT().wid(o.word) : "") ? `<button class="linkbtn small" type="button" data-ui="keep">+ Add ${esc(o.word)} to My words</button>` : ""}`;
  // the question folds away, so her sentence and the next button are on screen at once
  const box = T.el.querySelector(".uit"); if(box) box.classList.add("done");
  if(T.lv === 2 && $("uiWord")){ $("uiWord").textContent = o.word; $("uiWord").classList.remove("ui-mask"); }
  toTop();
  if(o.say) o.say(fixes.length ? "Good! I fixed a small thing. Say the new version out loud." : "Lovely. Say it out loud twice, so your mouth remembers it.", "love");
}
function twice(){
  const s = T && T.res && T.res.sentence; if(!s || !window.__practice) return;
  const me = T;
  window.__practice.start({mode:"speak", title:"Say it twice", sub:`Uses “${T.o.word}”`, items:[{text:s}], doneText:`“${T.o.word}” is getting easier to say.`, skipAll:"Skip", onDone: (fin, inf) => {
    if(T !== me) return;
    const t = $("uiTwice"), nx = $("uiNext");
    if(fin && !(inf && inf.skippedAll)){ if(t){ t.textContent = "✓ Said twice"; t.disabled = true; } }
    if(t) t.classList.add("ghost"); if(nx) nx.classList.remove("ghost");
  }});
}
function done(res){ const o = T && T.o; stopMic(); T = null; if(o && o.onDone) o.onDone(res); }
function keep(btn){
  const w = T && T.o.word; if(!w || !window.__vocabAdd) return;
  const i = T.i; window.__vocabAdd(w, {card: T.o.card || {word:w, senses:[{pos:i.pos, meaning:i.en || i.id, meaning_id:i.en ? i.id : "", example:i.example}], _dict:true}});
  if(VT().record && T.res) VT().record(w, T.res);
  btn.textContent = "✓ In My words"; btn.disabled = true;
}
// one word in its own sheet (from the endings lessons)
function open(word, card){
  P.openP("Use it in a sentence", `<div class="vq-top"><div class="pita-wrap small-pita" id="uiPita"></div><div class="small" id="uiSay"></div></div><div id="uiBody"></div>`, () => { stopMic(); T = null; });
  const pt = window.Pita && $("uiPita") ? window.Pita.create($("uiPita"), {mood:"happy"}) : null;
  const say = (t, m, s) => { if(t && $("uiSay")) $("uiSay").textContent = t; if(pt){ if(m) pt.mood(m); pt.state(s || "idle"); } }, box = $("uiBody");
  say("One second…", "thinking", "think");
  wait(prepare([{word, card}]), 5000).then(() => { if(box.isConnected) task(box, {word, card, level:1, keep:true, nextLabel:"Done", say, onDone:() => P.closeP()}); });
}

/* ---------- Word endings: 13 suffix lessons (Learn engine, no lock) ---------- */
const GROUPS = [["n", "Makes a noun", "jadi kata benda"], ["a", "Makes an adjective", "jadi kata sifat"], ["d", "Makes an adverb", "jadi kata keterangan"], ["v", "Makes a verb", "jadi kata kerja"]];
const grp = e => e.to === "p" ? "n" : e.to;
function pairs(e){   // base -> new word, for the rule card
  return e.words.map(w => { const f = F.of(w), m = F.member(w); if(!f) return null; const b = f.find(x => x !== m && x.pos !== m.pos && !x.end) || f.find(x => x !== m && x.pos !== m.pos) || f[0]; return b && b !== m ? {b, m} : null; }).filter(Boolean);
}
function ruleHtml(e){
  const ps = pairs(e).slice(0, 6);
  return `<p class="vid"><b>${esc(e.job)}</b>. Artinya: ${esc(e.arti)}.</p>
    <div class="en-pairs">${ps.map(({b, m}) => `<div class="en-p"><span>${esc(b.word)}</span><span class="en-ar" aria-hidden="true">→</span><span class="wf-r ${m.pos} in"><span class="wf-w">${split(m)}</span></span><span class="vid">${esc(m.id)}</span></div>`).join("")}</div>
    <p class="vid">${e.tip}</p>`;
}
function genFor(e){
  let bag = [], k = 0;
  return () => {
    if(!bag.length) bag = shuffle(e.words.map(w => F.member(w)).filter(Boolean));
    const m = bag.pop(), f = F.of(m.word); k++;
    const why = `<b>${esc(m.word)}</b> = ${esc(m.id)}. ${esc(clue(m))}`;
    const opts = [m.word].concat(shuffle(f.filter(x => x !== m && !m.not.includes(x.word)).map(x => x.word)).slice(0, 3));
    if(k % 4 === 0){   // meaning from the ending
      const parts = t => t.replace(/\(.*?\)/g, "").split(",").map(x => x.trim()), used = new Set(parts(m.id)), o2 = [];
      shuffle(e.words.map(w => F.member(w)).filter(x => x && x !== m)).forEach(x => { if(o2.length < 3 && !parts(x.id).some(y => used.has(y))){ o2.push(x.id); parts(x.id).forEach(y => used.add(y)); } });   // no two choices with the same meaning
      return {type:"mc", kicker:e.end, q:`What does <b>${split(m)}</b> mean?`, a:m.id, opts:[m.id].concat(o2), why:`<b>${esc(m.word)}</b>: ${esc(m.sent.replace(/\*/g, ""))}`};
    }
    const b = f.find(x => x !== m && x.pos !== m.pos && !x.end) || f.find(x => x !== m);
    if(opts.length < 3 || k % 3 === 0) return {type:"in", kicker:e.end, q:`Change <b>${esc(b.word)}</b> so it fits:<div class="ui-line">${blank(m.sent, m.word)}</div>`, a:m.word, alt:[usOf(m.word)], why, hint:`🇮🇩 ${esc(m.id)}`};
    return {type:"mc", kicker:e.end, q:`Which form fits?<div class="ui-line">${blank(m.sent)}</div>`, a:m.word, opts, why};
  };
}
if(window.Learn && F.ENDS.length){
  window.Learn.register({id:"endings", title:"Word endings", tutor:"English vocabulary teacher", free:true,
    units:GROUPS.map(([g, t]) => ({id:"en-" + g, title:t, lessons:F.ENDS.filter(e => grp(e) === g).map(e => ({id:"e-" + e.id, title:e.end, learn:ruleHtml(e), gen:genFor(e), n:8, ending:e}))})),
    onRender:renderEndings,
    after:l => { const e = l && l.ending; if(!e) return ""; const w = pick(e.words); return `<button class="btn" type="button" data-ui="endword" data-w="${esc(w)}">✍️ Now use “${esc(w)}”</button>`; }});
}
let endOpen = null;   // she opened or closed the list herself
const endDone = () => (byId("learn", "endings") || {}).done || {};
function renderEndings(){
  const box = $("vcEnd"); if(!box || !F.ENDS.length) return;
  if($("vcEndSec")) $("vcEndSec").hidden = false;
  const dn = endDone(), ok = e => (dn["e-" + e.id] || {}).best >= 0.8, next = F.ENDS.find(e => !ok(e)), n = F.ENDS.filter(ok).length;
  const open = endOpen == null ? !!(window.matchMedia && matchMedia("(min-width: 760px)").matches) : endOpen;
  box.innerHTML = `<p class="small">One word, many forms. The ending tells you the job of the word, so you don't learn every form from zero.</p>
    ${next ? `<div class="btn-row"><button class="btn ghost" type="button" data-lx="open" data-c="endings" data-l="e-${next.id}">${n ? "Next" : "Start"}: ${esc(next.end)}</button></div>` : `<div class="btn-row"><button class="btn ghost" type="button" data-lx="mixed" data-c="endings">Mixed practice</button></div>`}
    <details class="en-all" ${open ? "open" : ""}><summary>${n ? `${n} of ${F.ENDS.length} endings done` : `See all ${F.ENDS.length} endings`}</summary>${GROUPS.map(([g, t, idt]) => `<div class="en-h"><b>${t}</b> <span class="vid">${idt}</span></div><div class="en-g">${F.ENDS.filter(e => grp(e) === g).map(e => { const d = dn["e-" + e.id] || {};
      return `<button class="en-t ${g}" type="button" data-lx="open" data-c="endings" data-l="e-${e.id}"><b>${e.end.split(" ").map(x => `<span>${esc(x)}</span>`).join(" ")}</b><span>${esc(e.job)}</span>${d.best >= 0.8 ? `<i class="en-ok" aria-label="Passed">${d.best >= 1 ? "★" : "✓"}</i>` : ""}</button>`; }).join("")}</div>`).join("")}</details>`;
  const dt = box.querySelector("details"); if(dt) dt.addEventListener("toggle", () => { endOpen = dt.open; });
}
const endingToday = d => Object.values(endDone()).some(x => x && x.at === d && x.best >= 0.8);

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-ui]"); if(!el) return;
  const a = el.dataset.ui;
  if(a === "hear"){ hear(el.dataset.t || ""); return; }
  if(a === "endword"){ const w = el.dataset.w; if(window.Learn && window.Learn.close) window.Learn.close(); setTimeout(() => open(w), 260); return; }
  if(!T) return;
  switch(a){
    case "put": { const i = $("uiIn"), t = el.dataset.t.replace(/\s*(…|\.\.\.)\s*$/, " "); i.value = (i.value.trim() ? i.value.trim() + " " : "") + t; i.focus(); try{ i.setSelectionRange(i.value.length, i.value.length); }catch(err){} light(); break; }
    case "mic": mic(); break;
    case "check": check(); break;
    case "show": T.shown = true; $("uiWord").textContent = T.o.word; $("uiWord").classList.remove("ui-mask"); el.remove(); break;
    case "skip": done({ok:false, used:false, skip:true}); break;
    case "again": $("uiFb").innerHTML = ""; $("uiIn").focus(); light(); break;
    case "twice": twice(); break;
    case "next": done(T.res || {ok:false, used:false, skip:true}); break;
    case "keep": keep(el); break;
  }
});

window.__useIt = {task, open, family, familyHtml, endLine, endNote, formQ, clue, findUse, gapOf, maskWord, prepare, askFor, wait, info, stop:stopMic, norm, usOf, renderEndings, endingToday, cur:() => T, PR, genFor};
try{ if(window.__vocabRender && D.cols && D.cols.prefs) window.__vocabRender(); }catch(e){ console.warn(e); }   // vocab.js was drawn before this file loaded
})();
