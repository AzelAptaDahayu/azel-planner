/* Tap any English word (in IELTS, the daily mission, practice, Grammar, Writing) to see:
   Indonesian meaning, simple English meaning, word class, pronunciation, and "+ Add to My words".
   "Translate the sentence" gives the whole question in Bahasa Indonesia. */
(function(){
"use strict";
const P = window.__plannerAPI; if(!P) return;
const {$, esc, toast, byId} = P;
const IE = () => window.__ielts || {};
const ZONES = "#dailyRun, #pracRun, #ieltsRun, #learnRun, #view-ielts, #view-grammar, #view-writing, #mailPop .mp-b > span, #vqBody, .uit";
const SKIP = "button, a, input, textarea, select, label, summary, [contenteditable], .vid, .tw-sheet, #prSent, #pkSent, .prsent, .lbar, .tag";
const cache = {}; try{ Object.assign(cache, JSON.parse(localStorage.getItem("azel-wordtap") || "{}")); }catch(e){}
const saveCache = () => { try{ const k = Object.keys(cache); if(k.length > 400) k.slice(0, k.length - 400).forEach(x => delete cache[x]); localStorage.setItem("azel-wordtap", JSON.stringify(cache)); }catch(e){} };

/* ---------- which word was tapped ---------- */
function wordAt(x, y){
  let r = null;
  if(document.caretRangeFromPoint) r = document.caretRangeFromPoint(x, y);
  else if(document.caretPositionFromPoint){ const p = document.caretPositionFromPoint(x, y); if(p){ r = document.createRange(); r.setStart(p.offsetNode, p.offset); } }
  if(!r || !r.startContainer || r.startContainer.nodeType !== 3) return null;
  const node = r.startContainer, t = node.textContent;
  let s = r.startOffset, e = s;
  const W = /[A-Za-z'’\-]/;
  while(s > 0 && W.test(t[s-1])) s--;
  while(e < t.length && W.test(t[e])) e++;
  while(s < e && /['’\-]/.test(t[s])) s++;
  while(e > s && /['’\-]/.test(t[e-1])) e--;
  const word = t.slice(s, e);
  if(!/[A-Za-z]{2,}/.test(word)) return null;
  const range = document.createRange(); range.setStart(node, s); range.setEnd(node, e);
  const b = range.getBoundingClientRect();   // the finger must really be on the word
  if(x < b.left - 4 || x > b.right + 4 || y < b.top - 4 || y > b.bottom + 4) return null;
  return {word, range, node};
}
function sentenceOf(hit){
  const block = hit.node.parentElement && hit.node.parentElement.closest("p, li, .dm-q, .bubble, .lq-say, .qitem, div") || hit.node.parentElement;
  const text = (block ? block.innerText || block.textContent : hit.node.textContent).replace(/\s+/g, " ").trim();
  const parts = text.split(/(?<=[.!?])\s+/);
  const re = new RegExp("\\b" + hit.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i");
  return (parts.find(p => re.test(p)) || text).slice(0, 400);
}

/* ---------- the little sheet ---------- */
let hl = null;
function highlight(range){
  try{ if(window.CSS && CSS.highlights && window.Highlight){ CSS.highlights.set("tapword", new Highlight(range)); hl = true; } }catch(e){}
}
function closeSheet(){
  const s = $("twSheet"); if(s){ s.classList.remove("show"); setTimeout(() => { s.hidden = true; }, 200); }
  try{ if(hl && CSS.highlights) CSS.highlights.delete("tapword"); }catch(e){}
}
function sheet(html){
  let s = $("twSheet");
  if(!s){ s = document.createElement("div"); s.id = "twSheet"; s.className = "tw-sheet"; s.setAttribute("role", "dialog"); document.body.appendChild(s); }
  s.innerHTML = `<button class="tw-x" type="button" data-tw="close" aria-label="Close">✕</button>` + html;
  s.hidden = false; requestAnimationFrame(() => s.classList.add("show"));
}
function local(word){
  // instant answers first: Azel's academic list, then her saved words
  const T = window.__dailyTools, w = word.toLowerCase();
  if(T && T.ENTRIES){
    const e = T.ENTRIES[w] || T.ENTRIES[w.replace(/(ies)$/, "y").replace(/(es|s|ed|d|ing|ly)$/, "")] || T.ENTRIES[w.replace(/(s|ed|ing)$/, "")];
    if(e) return {lemma:e.word, pos:e.types.join(" / "), meaning_id:e.ids.join(" · "), meaning_en:"", example:e.cols[0] || "", academic:true};
  }
  const v = byId("vocab", "w_" + w.replace(/[^a-z0-9]+/g, "-"));
  if(v && v.card && v.card.senses && v.card.senses[0]){ const s0 = v.card.senses[0]; return {lemma:v.word, pos:s0.pos || "", meaning_en:s0.meaning || "", meaning_id:s0.meaning_id || "", example:s0.example || "", saved:true}; }
  const m = window.__families && window.__families.member(w);   // word families: known at once, the AI only refines it
  if(m) return {lemma:m.word, pos:{v:"verb", n:"noun", p:"noun", a:"adjective", d:"adverb"}[m.pos], meaning_en:"", meaning_id:m.id, example:m.sent.replace(/\*/g, "")};
  return null;
}
// the ending tells the job of the word: "-tion = kata benda, ... (inspire → inspiration)"
const endOf = (w, info) => { const U = window.__useIt, h = U && U.endLine ? U.endLine(w, info && info.pos) : ""; return h ? `<div class="tw-end">${h}</div>` : ""; };
function render(word, info, sentence, loading){
  const lemma = (info && info.lemma) || word;
  const saved = !!byId("vocab", "w_" + lemma.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
  sheet(`<div class="tw-head"><b class="tw-word">${esc(lemma)}</b>${info && info.ipa ? `<span class="small muted">${esc(info.ipa)}</span>` : ""}${info && info.pos ? `<span class="tag">${esc(info.pos)}</span>` : ""}${info && info.academic ? `<span class="tag tw-acad">academic list</span>` : ""}</div>
    ${lemma.toLowerCase() !== word.toLowerCase() ? `<div class="small muted">from “${esc(word)}”${info && info.form_note ? ` · ${esc(info.form_note)}` : ""}</div>` : ""}
    ${loading ? `<p class="small">Pita is looking it up…</p>` : ""}
    ${info && info.meaning_id ? `<div class="tw-id">🇮🇩 ${esc(info.meaning_id)}</div>` : ""}
    ${info && info.meaning_en ? `<div class="small">${esc(info.meaning_en)}</div>` : ""}
    ${info && info.example ? `<div class="small tw-ex">“${esc(info.example)}”</div>` : ""}
    ${endOf(lemma, info)}
    ${info && info.err ? `<p class="small neg">${esc(info.err)}</p>` : ""}
    <div id="twSent"></div>
    <div class="btn-row"><button class="btn ghost small" type="button" data-tw="hear" data-w="${esc(lemma)}">🔊</button>
      <button class="btn small" type="button" data-tw="add" data-w="${esc(lemma)}" ${saved ? "disabled" : ""}>${saved ? "✓ In My words" : "+ Add to My words"}</button>
      ${sentence && sentence.toLowerCase() !== word.toLowerCase() ? `<button class="btn ghost small" type="button" data-tw="sent">🇮🇩 Translate the sentence</button>` : ""}</div>`);
  const s = $("twSheet"); s._cur = {word, lemma, info, sentence};
}
async function lookup(hit){
  const word = hit.word, key = word.toLowerCase(), sentence = hit.sentence || sentenceOf(hit), ck = key + "|" + sentence.slice(0, 60);
  if(hit.range) highlight(hit.range);
  if(cache[ck]){ render(word, cache[ck], sentence); return; }
  const loc = local(word);
  if(loc && loc.academic){ render(word, loc, sentence); return; }   // from her own academic list: Indonesian is already there
  render(word, loc, sentence, true);
  const ai = IE().ai, hasKey = IE().prefs && IE().prefs().key;
  if(!ai || !hasKey){
    try{
      const d = await (await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/" + encodeURIComponent(key))).json();
      const m = d && d[0] && d[0].meanings && d[0].meanings[0];
      render(word, Object.assign({}, loc, {lemma: (d[0] && d[0].word) || word, pos: m ? m.partOfSpeech : "", ipa: d[0] && (d[0].phonetic || ""), meaning_en: m && m.definitions[0] ? m.definitions[0].definition : "", err: "Add your AI key in IELTS → Settings to get the Indonesian meaning."}), sentence);
    }catch(e){ render(word, Object.assign({}, loc, {err:"Couldn't look it up. Check your internet or add your AI key in IELTS → Settings."}), sentence); }
    return;
  }
  try{
    const r = await ai(`You are a friendly English dictionary for an Indonesian university student. Give the meaning that fits the sentence. Return only JSON.`,
      [{text:`Word: "${word}"\nSentence: "${sentence}"\nJSON {"lemma": "dictionary form", "form_note": "e.g. 'past tense of contribute' or ''", "pos": "noun / verb / adjective / adverb / preposition / conjunction / phrasal verb…", "ipa": "/…/", "meaning_id": "meaning in Bahasa Indonesia, as used here", "meaning_en": "simple English meaning", "example": "one short new example sentence"}`}], {temp:0.2});
    const g = k => String((r && r[k]) || (loc && loc[k]) || "");
    const info = {lemma: g("lemma") || word, form_note: String((r && r.form_note) || ""), pos: g("pos"), ipa: g("ipa"), meaning_id: g("meaning_id"), meaning_en: g("meaning_en"), example: g("example")};
    cache[ck] = info; saveCache();
    const s = $("twSheet"); if(s && !s.hidden && s._cur && s._cur.word === word) render(word, info, sentence);
  }catch(e){ render(word, Object.assign({}, loc, {err: IE().errMsg ? IE().errMsg(e) : "Pita couldn't look it up."}), sentence); }
}
async function translateSentence(){
  const s = $("twSheet"), cur = s && s._cur, box = $("twSent"); if(!cur || !box) return;
  const ai = IE().ai;
  if(!ai || !(IE().prefs && IE().prefs().key)){ box.innerHTML = `<p class="small neg">Add your AI key in IELTS → Settings to translate sentences.</p>`; return; }
  const k = "s|" + cur.sentence.slice(0, 120);
  if(cache[k]){ box.innerHTML = `<div class="tw-tr">🇮🇩 ${esc(cache[k])}</div>`; return; }
  box.innerHTML = `<p class="small">Translating…</p>`;
  try{
    const r = await ai(`Translate English to natural Bahasa Indonesia for a university student. Return only JSON.`, [{text:`Sentence: "${cur.sentence}"\nJSON {"id": "the translation"}`}], {temp:0.1});
    cache[k] = String(r.id || ""); saveCache();
    box.innerHTML = `<div class="tw-tr">🇮🇩 ${esc(cache[k])}</div>`;
  }catch(e){ box.innerHTML = `<p class="small neg">Couldn't translate right now.</p>`; }
}

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const tw = e.target.closest("[data-tw]");
  if(tw){
    const s = $("twSheet"), cur = s && s._cur;
    if(tw.dataset.tw === "close") closeSheet();
    else if(tw.dataset.tw === "hear"){ if(IE().speak) IE().speak(tw.dataset.w, "female"); else try{ const u = new SpeechSynthesisUtterance(tw.dataset.w); u.lang = "en-GB"; speechSynthesis.speak(u); }catch(err){} }
    else if(tw.dataset.tw === "add" && cur){
      const i = cur.info || {};
      const ok = window.__vocabAdd && window.__vocabAdd(cur.lemma, {card:{word:cur.lemma.toLowerCase(), senses:[{pos:i.pos || "", meaning:i.meaning_en || i.meaning_id || "", meaning_id:i.meaning_en ? (i.meaning_id || "") : "", example:i.example || cur.sentence}], _dict:true}});
      toast(ok ? `“${cur.lemma}” added to My words. Soon you use it in a sentence.` : "It's already in My words.");
      tw.textContent = "✓ In My words"; tw.disabled = true;
    }
    else if(tw.dataset.tw === "sent") translateSentence();
    return;
  }
  if(e.target.closest("#twSheet")) return;
  const lk = e.target.closest("[data-twlook]");   // a chip that asks for a word's meaning (e.g. review answers)
  if(lk){ e.preventDefault(); lookup({word:lk.dataset.twlook, sentence:lk.dataset.twsent || lk.dataset.twlook}); return; }
  const zone = e.target.closest(ZONES);
  if(!zone || e.target.closest(SKIP)){ closeSheet(); return; }
  const sel = window.getSelection && String(window.getSelection()); if(sel && sel.trim().length > 1) return;   // she is selecting text
  const hit = wordAt(e.clientX, e.clientY);
  if(!hit){ closeSheet(); return; }
  lookup(hit);
});
document.addEventListener("keydown", e => { if(e.key === "Escape") closeSheet(); });
window.__wordTap = {wordAt, lookup, closeSheet, lookupWord: (word, sentence) => lookup({word, sentence: sentence || word})};
})();
