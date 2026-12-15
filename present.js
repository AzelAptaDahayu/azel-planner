/* Present: memorise a presentation script in about an hour.
   Technique 1 (Type): fill the gaps sentence by sentence; a wrong letter reveals the word letter by letter.
   Technique 2 (Speak): say each sentence; Pita listens and checks every word before you move on.
   Scripts live in the "scripts" collection. Each sentence keeps its own progress. */
(function(){
"use strict";
const P = window.__plannerAPI; if(!P) return;
const {$, esc, put, del, byId, D, toast, openP, closeP, today} = P;
const IE = () => window.__ielts || {};
const arr = x => Array.isArray(x) ? x : [];

/* ---------- parsing a script ---------- */
// Splits pasted text (or text from a PDF) into slides -> items: {t:"s", x:sentence} or {t:"cue", x:"[action]"}
function parseScript(raw){
  const lines = String(raw || "").replace(/\r/g,"").split("\n").map(l => l.replace(/\s+/g," ").trim());
  const slides = []; let cur = null, pre = [];
  const head = /^(slide|part|section)\s*(\d+)\s*[:.\-–]?\s*(.*)$/i;
  lines.forEach(l => {
    if(!l) { if(cur) cur.buf.push(""); return; }
    const m = l.match(head);
    if(m){ cur = {title: m[3] ? `${cap(m[1])} ${m[2]}: ${m[3]}` : `${cap(m[1])} ${m[2]}`, buf:[]}; slides.push(cur); return; }
    if(cur) cur.buf.push(l); else pre.push(l);
  });
  // no "Slide 1:" headings: split by blank lines into parts of about 4 sentences
  if(!slides.length){
    const paras = String(raw||"").split(/\n\s*\n/).map(p => p.replace(/\s+/g," ").trim()).filter(Boolean);
    let k = 0, chunk = [];
    const flush = () => { if(chunk.length){ slides.push({title:`Part ${++k}`, buf:[chunk.join(" ")]}); chunk = []; } };
    paras.forEach(p => { chunk.push(p); if(splitSentences(chunk.join(" ")).length >= 4) flush(); });
    flush();
  }
  return slides.map(s => ({title:s.title, items: itemsFrom(s.buf.join(" "))})).filter(s => s.items.some(i => i.t==="s"));
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
function itemsFrom(text){
  const out = [];
  // pull out [actions] so they show as cues, not words to say
  const parts = text.split(/(\[[^\]]*\])/);
  parts.forEach(p => {
    p = p.trim(); if(!p) return;
    if(/^\[.*\]$/.test(p)) out.push({t:"cue", x:p});
    else splitSentences(p).forEach(s => out.push({t:"s", x:s}));
  });
  return out;
}
function splitSentences(t){
  const s = t.replace(/\s+/g," ").trim(); if(!s) return [];
  // split after . ! ? (and a closing quote) when the next word starts with a capital, a quote or a digit
  return s.split(/(?<=[.!?]["”’]?)\s+(?=["“‘(]?[A-Z0-9])/).map(x => x.trim()).filter(x => /[a-z0-9]/i.test(x));
}
// short, stable id for a sentence, so progress survives small edits elsewhere in the script
function hash(s){ let h = 5381; for(let i=0;i<s.length;i++) h = ((h<<5) + h + s.charCodeAt(i)) | 0; return (h>>>0).toString(36); }

/* ---------- words & matching ---------- */
const STOP = new Set("a an the of to in on at for and or but so is are was were be been it its this that these those i we you they he she my our your their with as by from".split(" "));
function words(s){ return String(s).split(/\s+/).filter(w => /[a-z0-9]/i.test(w)); }
function normW(w){ return String(w).toLowerCase().replace(/[“”"‘’]/g,"'").replace(/(\d),(?=\d{3}\b)/g,"$1").replace(/^[^a-z0-9$]+|[^a-z0-9%]+$/gi,"").replace(/'s$/,"s").replace(/'/g,""); }
// numbers: "two point nine million" / "2.9 million" / "1,018" -> one canonical number
const NUMW = {zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
const SCALE = {hundred:100, thousand:1e3, million:1e6, billion:1e9};
function canon(text){
  let toks = String(text).toLowerCase().replace(/[“”"‘’]/g,"").replace(/(\d),(?=\d{3}\b)/g,"$1").replace(/\$(\d[\d.]*)/g,"$1 dollars").replace(/(\d)%/g,"$1 percent")
    .replace(/(\d)\s*-\s*(\d)/g,"$1 to $2").replace(/-/g," ").replace(/[,;:!?]/g," | ").split(/[^a-z0-9.|]+/).map(t => t.replace(/^\.+|\.+$/g,"")).filter(Boolean);
  const out = []; let i = 0;
  while(i < toks.length){
    const t = toks[i];
    const isNumTok = x => x!==undefined && (/^\d+(\.\d+)?$/.test(x) || x in NUMW || x in SCALE);
    if(isNumTok(t) && !(t in SCALE)){
      let total = 0, curr = 0, dec, seen = false;
      while(i < toks.length){
        const x = toks[i];
        if(/^\d+(\.\d+)?$/.test(x)){ curr += parseFloat(x); seen = true; i++; continue; }
        if(x in NUMW){ if(total===0 && curr>=10 && curr<100 && NUMW[x]>=10) curr = curr*100 + NUMW[x]; else curr += NUMW[x]; seen = true; i++; continue; }  // "twenty twenty-five" = 2025
        if(x==="hundred" && seen){ curr = (curr||1)*100; i++; continue; }
        if(x in SCALE && seen){ total += (curr||1)*SCALE[x]; curr = 0; i++; continue; }
        if(x==="point" && seen && i+1 < toks.length && (toks[i+1] in NUMW)){ i++; dec = ""; while(i < toks.length && (toks[i] in NUMW) && NUMW[toks[i]] < 10){ dec += NUMW[toks[i]]; i++; } curr = parseFloat(String(Math.floor(curr)) + "." + (dec||"0")); continue; }
        if(x==="and" && seen && (total > 0 || curr >= 100) && (curr % 100)===0 && (toks[i+1] in NUMW)){ i++; continue; }  // "one thousand and ninety-four"
        break;
      }
      const v = total + curr;
      out.push(String(Math.round(v*1000)/1000));
      continue;
    }
    out.push(t); i++;
  }
  // "7 dollars and 25 cents" -> "7.25 dollars"
  for(let k=0;k+4<out.length;k++) if(/^\d+$/.test(out[k]) && out[k+1]==="dollars" && out[k+2]==="and" && /^\d+$/.test(out[k+3]) && out[k+4]==="cents"){ out.splice(k, 5, String(+out[k] + out[k+3]/100), "dollars"); }
  return out.filter(x => x!=="|").map(x => x.replace(/s$/,"").replace(/'/g,"")).filter(x => !["um","uh","er","erm","ah"].includes(x));
}
function lev(a, b){ const m = a.length, n = b.length; if(!m) return n; if(!n) return m; let p = Array.from({length:n+1}, (_,j) => j); for(let i=1;i<=m;i++){ const c = [i]; for(let j=1;j<=n;j++) c[j] = Math.min(p[j]+1, c[j-1]+1, p[j-1] + (a[i-1]===b[j-1] ? 0 : 1)); p = c; } return p[n]; }
// align what you said with the sentence; returns which target words were matched
function matchSpeech(target, said){
  const T = canon(target), S = canon(said);
  const capWords = new Set(words(target).slice(1).filter(w => /^[“"‘(]?[A-Z]/.test(w) || /^[A-Z]{2,}/.test(w.replace(/[^A-Za-z]/g,""))).map(w => canon(w)[0]).filter(Boolean));
  const eq = (a, b) => { if(a===b) return true; if(/^\d/.test(a) || /^\d/.test(b)) return a===b;
    if(capWords.has(a)) return lev(a,b) <= Math.ceil(a.length*0.4);           // names (ojol, BPJS…) may be heard a bit differently
    return a.length >= 5 && lev(a,b) <= 1; };
  const m = T.length, n = S.length, L = Array.from({length:m+1}, () => new Array(n+1).fill(0));
  for(let i=m-1;i>=0;i--) for(let j=n-1;j>=0;j--) L[i][j] = eq(T[i],S[j]) ? L[i+1][j+1]+1 : Math.max(L[i+1][j], L[i][j+1]);
  const hit = new Array(m).fill(false); let i = 0, j = 0;
  while(i<m && j<n){ if(eq(T[i],S[j])){ hit[i] = true; i++; j++; } else if(L[i+1][j] >= L[i][j+1]) i++; else j++; }
  const nums = T.map((t,k) => /^\d/.test(t) ? k : -1).filter(k => k>=0);
  const numOk = nums.every(k => hit[k]);
  const score = m ? hit.filter(Boolean).length / m : 0;
  return {T, hit, score, numOk};
}

/* ---------- data ---------- */
const scripts = () => (D.cols.scripts || []).slice().sort((a,b) => (b.created||0)-(a.created||0));
let curId = null;
const cur = () => byId("scripts", curId) || scripts()[0] || null;
const sentences = sc => arr(sc.slides).flatMap((sl, si) => sl.items.filter(i => i.t==="s").map(i => ({si, x:i.x, k:hash(i.x)})));
const pg = (sc, k) => Object.assign({t:0, v:0}, (sc.prog||{})[k] || {});
function setPg(sc, patch){ const prog = Object.assign({}, sc.prog||{}); Object.keys(patch).forEach(k => { prog[k] = Object.assign({t:0, v:0}, prog[k]||{}, patch[k]); }); sc.prog = prog; put("scripts", Object.assign({}, sc, {prog})); }
function slideState(sc, si){
  const ss = sc.slides[si].items.filter(i => i.t==="s").map(i => pg(sc, hash(i.x)));
  return {typed: ss.length && ss.every(p => p.t >= 4), spoken: ss.length && ss.every(p => p.v >= 2), n: ss.length};
}
const settings = () => Object.assign({strict:85, accent:"en-US", aiCheck:false}, byId("prefs","present") || {});
function saveSettings(p){ put("prefs", Object.assign({}, byId("prefs","present") || {}, p, {id:"present"})); }

/* ---------- 1-hour session timer ---------- */
const SKEY = "azel-present-session";
function session(){ try{ return JSON.parse(localStorage.getItem(SKEY) || "null"); }catch(e){ return null; } }
function startSession(sc){ const s = {id:sc.id, start:Date.now(), mins:60}; try{ localStorage.setItem(SKEY, JSON.stringify(s)); }catch(e){} return s; }
function sessionLine(sc){
  const s = session(); if(!s || s.id!==sc.id) return "";
  const left = s.mins*60000 - (Date.now() - s.start); if(left <= -3600000) return "";
  const n = sc.slides.length, done = sc.slides.filter((_,i) => { const st = slideState(sc,i); return st.typed && st.spoken; }).length;
  const shouldBe = Math.min(n, Math.floor((Date.now() - s.start) / (s.mins*60000*0.8) * n));
  const mm = Math.max(0, Math.floor(left/60000)), ss = Math.max(0, Math.floor(left/1000) % 60);
  return left > 0 ? `⏱ ${mm}:${String(ss).padStart(2,"0")} left · ${done}/${n} slides done · ${done >= shouldBe ? "on track ✓" : "a bit behind, keep going"}` : `⏱ Your hour is up. ${done}/${n} slides done.`;
}

/* ---------- main view ---------- */
let mounted = false, vp = null;
function render(){
  const v = $("view-present"); if(!v) return;
  if(!mounted){
    mounted = true;
    v.innerHTML = `<div class="card vhero"><div class="pita-wrap small-pita" id="prPita"></div><div style="min-width:0"><div class="label">Memorise your talk</div><h2>Present</h2><p class="small muted">Type it, then say it. Pita checks every sentence.</p></div></div>
      <div id="prBody"></div>`;
    vp = window.Pita ? window.Pita.create($("prPita"), {mood:"happy"}) : null;
  }
  const body = $("prBody"), all = scripts();
  if(!all.length){
    body.innerHTML = `<div class="card"><h3>Add the script you want to memorise</h3><p class="small muted">Paste your script, or import the PDF. Write “Slide 1: …”, “Slide 2: …” on their own lines to split it into slides. Words in [brackets] become actions to do, not words to say.</p><div class="btn-row"><button class="btn" type="button" data-pr="add">+ Add a script</button></div></div>${howHtml()}`;
    return;
  }
  const sc = cur(); curId = sc.id;
  const sents = sentences(sc), typed = sents.filter(s => pg(sc,s.k).t >= 4).length, spoken = sents.filter(s => pg(sc,s.k).v >= 2).length;
  const next = nextStep(sc);
  body.innerHTML = `
    ${all.length > 1 ? `<div class="segs" role="group" aria-label="Scripts">${all.map(s => `<button type="button" data-pr="pick" data-id="${esc(s.id)}" aria-pressed="${s.id===sc.id}">${esc(s.title)}</button>`).join("")}</div>` : ""}
    <div class="card">
      <div class="section-head"><h3 style="margin:0">${esc(sc.title)}</h3><button class="linkbtn small" type="button" data-pr="edit">Edit</button></div>
      <p class="small muted">${sc.slides.length} slides · ${sents.length} sentences · typed ${typed}/${sents.length} · spoken ${spoken}/${sents.length}</p>
      <div class="lbar"><i style="width:${Math.round((typed+spoken)/(2*sents.length||1)*100)}%"></i></div>
      <p class="small" id="prSession">${esc(sessionLine(sc))}</p>
      <div class="btn-row">${next ? `<button class="btn" type="button" data-pr="go">${typed+spoken ? "Continue" : "Start my 1-hour session"}: ${esc(next.label)}</button>` : `<button class="btn" type="button" data-pr="rehearse">Full rehearsal (from memory)</button>`}
      ${next ? `<button class="btn ghost small" type="button" data-pr="rehearse">Full rehearsal</button>` : ""}<button class="btn ghost small" type="button" data-pr="ptype" data-i="0" data-all="1">¶ Type whole paragraphs</button><button class="btn ghost small" type="button" data-pr="blankall">Blank test: one paragraph at a time</button></div>
      <div class="btn-row">${essayGroups(sc).map((g, gi) => `<button class="btn ghost small" type="button" data-pr="full" data-g="${gi}">✍️ Full test: ${esc(g.label)}${g.best ? ` (best ${g.best}%)` : ""}</button>`).join("")}</div>
    </div>
    <div class="section"><h2>Slides</h2>${sc.slides.map((sl, i) => { const st = slideState(sc, i);
      return `<div class="card prslide"><div><b>${esc(sl.title)}</b><div class="small muted">${st.n} sentence${st.n>1?"s":""}</div></div>
        <div class="prbtns"><button class="prchip ${st.typed ? "on" : ""}" type="button" data-pr="type" data-i="${i}">${st.typed ? "✓ " : ""}Type</button><button class="prchip ${st.spoken ? "on" : ""}" type="button" data-pr="speak" data-i="${i}">${st.spoken ? "✓ " : ""}Speak</button><button class="prchip" type="button" data-pr="ptype" data-i="${i}">¶ Type</button><button class="prchip ${blankBest(sc, i) >= BLANK_PASS ? "on" : ""}" type="button" data-pr="blank" data-i="${i}">${blankBest(sc, i) >= BLANK_PASS ? "✓ " : ""}Blank</button></div></div>`; }).join("")}</div>
    <details class="card"><summary><b>Settings</b> <span class="muted small">voice check, accent</span></summary>
      <div class="field"><label>Pita accepts a sentence when you say at least</label><div class="segs" role="group">${[75,85,95].map(n => `<button type="button" data-pr="strict" data-v="${n}" aria-pressed="${settings().strict===n}">${n}%</button>`).join("")}</div><p class="small muted">of the words correctly, and every number exactly.</p></div>
      <div class="field"><label>Listen in</label><div class="segs" role="group">${[["en-US","US English"],["en-GB","UK English"]].map(a => `<button type="button" data-pr="accent" data-v="${a[0]}" aria-pressed="${settings().accent===a[0]}">${a[1]}</button>`).join("")}</div></div>
      <label class="anchor" style="border:0;padding:0"><input type="checkbox" id="prAi" ${settings().aiCheck ? "checked" : ""}><span>Strict pronunciation check with AI (slower, uses your free AI limit)</span></label>
      <div class="btn-row"><button class="btn ghost small" type="button" data-pr="add">+ Add another script</button><button class="btn ghost small" type="button" data-pr="reset">Reset progress</button><button class="btn ghost small" type="button" data-pr="delete">Delete script</button></div>
    </details>
    ${howHtml()}`;
  const ai = $("prAi"); if(ai) ai.onchange = () => saveSettings({aiCheck: ai.checked});
}
function howHtml(){
  return `<div class="card"><h3>How to learn it in one hour</h3><ol class="small">
    <li><b>Type</b> each slide: first some words are missing, then all of them. No mistakes = you jump ahead. Already know a sentence? Tap <b>I know this</b>.</li>
    <li><b>Speak</b> the same slide: read each sentence aloud, then say it from memory. Pita moves on only when it's right.</li>
    <li><b>¶ Type</b>: the whole paragraph at once, every word hidden as ___. Too many hints and it starts again.</li>
    <li><b>Blank</b>: when you know a paragraph, write it all on an empty box with no hints. Pita marks every word.</li>
    <li>Go slide by slide (about 5 minutes each). Leave the last 10 minutes for the <b>Full rehearsal</b>.</li>
    <li>Sleep on it, then do one more full rehearsal tomorrow morning. Sleep locks memory in.</li></ol></div>`;
}
function nextStep(sc){
  for(let i=0;i<sc.slides.length;i++){
    const st = slideState(sc, i);
    if(!st.typed) return {kind:"type", i, label:`Type ${sc.slides[i].title}`};
    if(!st.spoken) return {kind:"speak", i, label:`Speak ${sc.slides[i].title}`};
  }
  return null;
}

/* ---------- add / edit a script ---------- */
let pdfLib = null;
async function loadPdf(){
  if(window.pdfjsLib) return window.pdfjsLib;
  if(!pdfLib) pdfLib = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"; s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"; res(window.pdfjsLib); }; s.onerror = () => { pdfLib = null; rej(new Error("pdf")); }; document.head.appendChild(s); });
  return pdfLib;
}
async function pdfText(file){
  const lib = await loadPdf();
  const doc = await lib.getDocument({data: await file.arrayBuffer()}).promise;
  let out = [];
  for(let p=1;p<=doc.numPages;p++){
    const tc = await (await doc.getPage(p)).getTextContent();
    let line = "", lastY = null;
    tc.items.forEach(it => { const y = Math.round(it.transform[5]); if(lastY!==null && Math.abs(y-lastY) > 2){ out.push(line); line = ""; } line += it.str; lastY = y; if(it.hasEOL){ out.push(line); line = ""; lastY = null; } });
    if(line) out.push(line); out.push("");
  }
  return out.join("\n");
}
function editor(sc){
  openP(sc ? "Edit script" : "Add a script", `
    <div class="field"><label for="prTitle">Title</label><input class="in" id="prTitle" maxlength="80" value="${esc(sc ? sc.title : "")}" placeholder="e.g. Riding for Less"></div>
    <div class="field"><label for="prRaw">Script</label><textarea class="in" id="prRaw" rows="12" placeholder="Slide 1: Title&#10;Good morning, everyone…&#10;&#10;Slide 2: …">${esc(sc ? sc.raw : "")}</textarea></div>
    <div class="btn-row"><label class="btn ghost small" style="cursor:pointer">Import PDF<input type="file" id="prPdf" accept="application/pdf,.pdf,.txt" hidden></label></div>
    <p class="small muted" id="prPrev">Put each “Slide 1: …” heading on its own line. [Brackets] = actions.</p>
    <div class="btn-row"><button class="btn" type="button" data-pr="save" data-id="${sc ? esc(sc.id) : ""}">Save</button></div>`);
  const raw = $("prRaw"), prev = () => { const s = parseScript(raw.value); const n = s.reduce((a,x) => a + x.items.filter(i => i.t==="s").length, 0); $("prPrev").textContent = s.length ? `${s.length} slides, ${n} sentences found.` : "No sentences found yet."; };
  raw.addEventListener("input", prev); prev();
  $("prPdf").addEventListener("change", async e => {
    const f = e.target.files[0]; if(!f) return;
    $("prPrev").textContent = "Reading the file…";
    try{
      const text = /\.txt$/i.test(f.name) ? await f.text() : await pdfText(f);
      raw.value = text; prev();
      if(!$("prTitle").value){ const m = text.match(/^\s*(?:presentation script\s*)?([^\n]{4,80})/i); const t = text.split("\n").map(x => x.trim()).filter(Boolean); $("prTitle").value = (t[1] && /script/i.test(t[0]) ? t[1] : t[0] || f.name).replace(/:.*/,"").slice(0,80); }
    }catch(err){ $("prPrev").textContent = "Couldn't read this PDF. Copy the text from it and paste it here instead."; }
  });
}
function saveScript(id){
  const title = $("prTitle").value.trim() || "My presentation", raw = $("prRaw").value;
  const slides = parseScript(raw);
  if(!slides.length){ toast("No sentences found. Paste your script first."); return; }
  const old = id ? byId("scripts", id) : null;
  const doc = Object.assign({}, old || {id:"s"+Date.now().toString(36), created:Date.now(), prog:{}}, {title, raw, slides});
  put("scripts", doc); curId = doc.id; closeP(); render();
  toast(`${slides.length} slides ready. Let's learn it!`);
}

/* ---------- runner shell ---------- */
let R = null, rp = null;
function overlay(html){ const o = $("presRun"); o.classList.remove("closing"); o.hidden = false; $("presRunIn").innerHTML = html; o.scrollTop = 0; }
function closeRun(){
  stopListening(); stopAiCapture(); try{ speechSynthesis.cancel(); }catch(e){}
  R = null; rp = null;
  const o = $("presRun"); if(o.hidden) return;
  o.classList.add("closing"); setTimeout(() => { o.classList.remove("closing"); o.hidden = true; $("presRunIn").innerHTML = ""; }, 220);
  render();
}
function shell(title, sub){
  overlay(`<div class="lrun-top"><button class="lx" type="button" data-pr="close" aria-label="Close">✕</button><div class="lprog"><i id="prBar"></i></div><span class="small muted" id="prCnt"></span></div>
    <div class="prhead"><b>${esc(title)}</b><span class="small muted">${esc(sub)}</span></div>
    <div class="lq-pita"><div class="pita-wrap small-pita" id="prRP"></div><div class="bubble tutor lq-say" id="prSay"></div></div>
    <div id="prQ"></div>`);
  rp = window.Pita && $("prRP") ? window.Pita.create($("prRP"), {mood:"happy"}) : null;
}
function say(t, mood, state){ const b = $("prSay"); if(b) b.textContent = t; if(rp){ if(mood) rp.mood(mood); rp.state(state || "idle"); } }
function bar(done, total){ const b = $("prBar"); if(b) b.style.width = Math.round(done/Math.max(1,total)*100)+"%"; const c = $("prCnt"); if(c) c.textContent = `${Math.min(done+1,total)}/${total}`; }
const cuesBefore = (sl, idx) => { const out = []; for(let k = idx-1; k >= 0 && sl.items[k].t==="cue"; k--) out.unshift(sl.items[k].x); return out; };

/* ---------- Technique 1: type the gaps ---------- */
// For each sentence: level 1 (about 1/3 hidden) → level 2 (about 2/3 hidden) → level 3 (all hidden).
// Then the whole slide once more from memory. A sentence passes level 3 with at most 1 hint.
function hideSet(ws, level){
  const n = ws.length; if(level >= 3) return new Set(ws.map((_,i) => i));
  const content = ws.map((w,i) => ({i, c: !STOP.has(normW(w)) && normW(w).length > 2})).sort(() => Math.random()-.5);
  const want = Math.round(n * (level===1 ? 0.35 : 0.7));
  const pick = content.filter(x => x.c).concat(content.filter(x => !x.c)).slice(0, Math.max(1, want)).map(x => x.i);
  return new Set(pick);
}
function startType(si){
  const sc = cur(); const sl = sc.slides[si];
  const idxs = sl.items.map((it, k) => it.t==="s" ? k : -1).filter(k => k >= 0);
  const plan = [];
  // Each sentence starts at its next level. A perfect sentence jumps ahead (level 1 → 3 → done),
  // and only sentences that needed hints come back in the final "whole slide" round.
  idxs.forEach(k => { const p = pg(sc, hash(sl.items[k].x)); if(p.t < 4) plan.push({k, lv: Math.min(3, p.t+1)}); });
  R = {mode:"type", si, sc, sl, plan, pos:0, hints:0, wrong:{}, review:[]};
  shell(sl.title, "Type it · fill the gaps");
  say("Type the missing words. Don't guess wildly: a wrong letter shows the word, bit by bit.", "happy");
  nextType();
}
// Paragraph typing: like Type level 3, but the whole paragraph at once (every word hidden as ___)
function startParaType(si, all){
  const sc = cur(), sl = sc.slides[si];
  R = {mode:"type", para:true, all:!!all, si, sc, sl, plan:[{k:"P", lv:3}], pos:0, hints:0, wrong:{}, review:[], round:0};
  shell(sl.title, all ? `Whole paragraph · ${si+1} of ${sc.slides.length}` : "Type the whole paragraph");
  say("The whole paragraph, every word hidden. A wrong letter shows the word bit by bit.", "strict");
  nextType();
}
function nextType(){
  if(!R) return;
  const {plan, sl} = R;
  if(R.pos >= plan.length){ finishType(); return; }
  const step = plan[R.pos], P = step.k === "P", it = P ? {x: slideText(sl)} : sl.items[step.k], ws = words(it.x);
  R.step = step; R.ws = ws; R.hid = hideSet(ws, step.lv); R.wi = 0; R.hint = {}; R.miss = 0;
  bar(P ? 0 : R.pos, P ? ws.length : plan.length);
  const lvName = P ? `Whole paragraph · ${ws.length} words${R.round ? ` · try ${R.round + 1}` : ""}` : step.lv===4 ? "Final check from memory" : `Level ${step.lv} of 3`;
  const cues = P ? "" : cuesBefore(sl, step.k).map(c => `<div class="prcue">${esc(c)}</div>`).join("");
  $("prQ").innerHTML = `<div class="lq"><div class="label">${lvName}</div>${cues}<div class="prsent" id="prSent"></div>
    <input class="in prtype" id="prIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next" placeholder="Type the next word">
    <div class="btn-row"><button class="btn ghost small" type="button" data-pr="hint">Hint</button><button class="btn ghost small" type="button" data-pr="hear">🔊 Hear it</button>${P ? "" : `<button class="btn ghost small" type="button" data-pr="tskip">I know this ⏭</button>`}</div>
    ${P ? "" : `<button class="linkbtn small" type="button" data-pr="tslide" style="align-self:center">I know this whole slide: go to Speak</button>`}</div>`;
  drawSent(); const inp = $("prIn"); inp.addEventListener("input", typed); inp.addEventListener("keydown", e => { if(e.key==="Enter" || e.key===" "){ e.preventDefault(); typed(null, true); } });
  setTimeout(() => inp.focus(), 60);
  if(step.lv===4 && R.pos>0 && plan[R.pos-1].lv!==4) say("Final check: these sentences once more, all from memory.", "strict");
}
function drawSent(){
  const box = $("prSent"); if(!box) return;
  box.innerHTML = R.ws.map((w, i) => {
    const clean = w;
    if(i < R.wi) return `<span class="pw ok">${esc(clean)}</span>`;
    const hidden = R.hid.has(i);
    if(!hidden) return `<span class="pw ${i===R.wi ? "pcur" : ""}">${esc(clean)}</span>`;
    const h = R.hint[i] || 0, core = clean.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9%]+$/g,""), lead = clean.slice(0, clean.indexOf(core.charAt(0)));
    const shown = core.slice(0, h), rest = core.length - h;
    return `<span class="pw gap ${i===R.wi ? "pcur" : ""}">${esc(lead)}${esc(shown)}${"_".repeat(Math.max(1, rest))}</span>`;
  }).join(" ");
}
function typed(e, commit){
  if(!R || R.mode!=="type") return;
  const inp = $("prIn"), raw = inp.value, target = normW(R.ws[R.wi]), got = normW(raw.replace(/\s+$/,""));
  if(!got && !commit) return;
  if(got===target || (target.replace(/[.,]/g,"")===got.replace(/[.,]/g,"") && got)){ accept(); return; }
  const isPrefix = target.startsWith(got);
  if(!isPrefix || (commit && got)){
    // wrong: reveal one more letter of this word
    R.hint[R.wi] = Math.min(target.length, (R.hint[R.wi]||0) + 1); R.miss++;
    if(!R.hid.has(R.wi)) R.hid.add(R.wi);
    inp.value = ""; inp.classList.remove("shake"); void inp.offsetWidth; inp.classList.add("shake");
    try{ navigator.vibrate && navigator.vibrate(25); }catch(err){}
    drawSent();
    if(R.hint[R.wi] >= target.length){ say(`It's “${R.ws[R.wi].replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9%]+$/g,"")}”. Type it to go on.`, "asking"); }
  }
}
function accept(){
  if(R.hint[R.wi]) R.hints++;
  R.wi++; $("prIn").value = "";
  if(R.para) bar(R.wi, R.ws.length);
  if(R.wi >= R.ws.length){ doneSentence(); return; }
  drawSent();
}
function doneSentence(){
  if(R.step.k === "P"){ donePara(); return; }
  const step = R.step, k = hash(R.sl.items[step.k].x), hinted = Object.keys(R.hint).length;
  drawSent();
  const p = pg(R.sc, k);
  if(step.lv <= 3){
    if(step.lv===3){
      if(hinted > 1){ R.plan.splice(R.pos+1, 0, {k:step.k, lv:3}); say(`${hinted} words needed hints. Once more from memory.`, "strict"); }
      else if(hinted===0){ setPg(R.sc, {[k]: {t:4}}); say(pick(["Perfect from memory!","You know this one!","Great memory. Next!"]), "love"); }
      else { setPg(R.sc, {[k]: {t:3}}); R.review.push(step.k); say("Nearly perfect. We'll check it once more at the end.", "happy"); }
    } else {
      // perfect (no hints) → skip straight to level 3; otherwise go one level up
      const nextLv = hinted===0 ? 3 : step.lv + 1;
      if(step.lv > p.t) setPg(R.sc, {[k]: {t:step.lv}});
      R.plan.splice(R.pos+1, 0, {k:step.k, lv:nextLv});
      say(hinted===0 && step.lv < 2 ? "No mistakes! Jumping to all words hidden." : pick(["Good!","Nice, next one.","Yes! Keep going.","Correct."]), "happy");
    }
    if(R.pos+1 >= R.plan.length && R.review.length){ R.review.forEach(kk => R.plan.push({k:kk, lv:4})); R.review = []; }
  } else {
    if(hinted > 1){ R.plan.push({k:step.k, lv:4}); R.wrong[step.k] = true; say("Some hints there. This one comes back at the end.", "asking"); }
    else { setPg(R.sc, {[k]: {t:4}}); say(pick(["Perfect from memory!","You remembered it!","Great memory."]), "love"); }
  }
  R.pos++;
  setTimeout(nextType, 650);
}
function donePara(){
  const hinted = Object.keys(R.hint).length, allow = Math.max(1, Math.round(R.ws.length * 0.03));
  drawSent();
  if(hinted > allow){
    R.round++;
    say(`${hinted} words needed hints. Again from the top, you're getting closer!`, "strict");
    setTimeout(nextType, 1400);   // same paragraph again, all words hidden
    return;
  }
  const patch = {}; R.sl.items.forEach(it => { if(it.t === "s") patch[hash(it.x)] = {t:4}; }); setPg(R.sc, patch);
  const sc = R.sc, si = R.si, next = si + 1 < sc.slides.length ? si + 1 : -1;
  bar(1, 1);
  setTimeout(() => {
    if(!R || !R.para) return;
    $("prQ").innerHTML = `<div class="lend"><h2>Whole paragraph from memory ✓</h2><p>${hinted ? `Only ${hinted} hint${hinted > 1 ? "s" : ""}.` : "No hints at all!"} ${esc(sc.slides[si].title)} is yours.</p>
      <div class="btn-row">${next >= 0 ? `<button class="btn" type="button" data-pr="ptype" data-i="${next}" data-all="${R.all ? 1 : ""}">Next paragraph</button>` : ""}<button class="btn ghost" type="button" data-pr="blank" data-i="${si}">Blank test</button><button class="btn ghost" type="button" data-pr="close">Back</button></div></div>`;
  }, 700);
  say(hinted ? "Great! The whole paragraph, almost no help." : "Perfect paragraph from memory!", "love");
}
function finishType(){
  const sc = R.sc, si = R.si; bar(1,1);
  $("prQ").innerHTML = `<div class="lend"><h2>Typed from memory ✓</h2><p>${esc(sc.slides[si].title)} is in your fingers. Test it on a blank page, or say it out loud.</p><div class="btn-row"><button class="btn" type="button" data-pr="blank" data-i="${si}">Blank test</button><button class="btn ghost" type="button" data-pr="speak" data-i="${si}">Speak this slide</button><button class="btn ghost" type="button" data-pr="close">Back</button></div></div>`;
  say("Great typing! Your hands know it. Let's train your voice next.", "love");
}

/* ---------- Blank test: write the whole paragraph with no hints ---------- */
const BLANK_PASS = 90;
const slideText = sl => sl.items.filter(i => i.t === "s").map(i => i.x).join(" ");
const blankBest = (sc, si) => ((sc.blank || {})[hash(slideText(sc.slides[si]))] || 0);
function startBlank(si, all){
  const sc = cur(), sl = sc.slides[si];
  R = {mode:"blank", si, sc, sl, all: !!all, tries:0};
  shell(sl.title, all ? `Blank test · paragraph ${si+1} of ${sc.slides.length}` : "Blank test · no hints");
  bar(all ? si : 0, all ? sc.slides.length : 1);
  const n = words(slideText(sl)).length;
  $("prQ").innerHTML = `<div class="lq"><div class="label">Write the whole paragraph from memory (about ${n} words)</div>
    <textarea class="in prblank" id="prBl" rows="9" autocomplete="off" autocapitalize="sentences" autocorrect="off" spellcheck="false" placeholder="Start typing…"></textarea>
    <div class="small muted" id="prBlN">0 / ${n} words</div>
    <div class="btn-row"><button class="btn" type="button" data-pr="blankcheck">Check</button>${all ? `<button class="btn ghost small" type="button" data-pr="blanknext">Skip</button>` : ""}</div></div>`;
  const ta = $("prBl"); ta.addEventListener("input", () => { $("prBlN").textContent = `${words(ta.value).length} / ${n} words`; });
  setTimeout(() => ta.focus(), 80);
  say("No hints this time. Write it all, then tap Check.", "strict");
}
// slides grouped by "Essay 1", "Essay 2"… in their titles; with no such names, the whole script is one group
function essayGroups(sc){
  const gs = [], byKey = {};
  sc.slides.forEach((sl, i) => {
    const m = sl.title.replace(/^slide\s*\d+\s*:\s*/i, "").match(/\b(essay|part|section|chapter|speech|text)\s*\d+/i);
    const k = m ? m[0].replace(/\s+/g, " ").replace(/^./, c => c.toUpperCase()) : "Whole script";
    if(!byKey[k]){ byKey[k] = {label:k, sis:[]}; gs.push(byKey[k]); }
    byKey[k].sis.push(i);
  });
  const out = gs.length > 1 ? gs.concat([{label:"Everything", sis: sc.slides.map((_, i) => i)}]) : gs;
  out.forEach(g => { g.best = ((sc.blank || {})[hash(g.sis.map(i => slideText(sc.slides[i])).join(" "))] || 0); });
  return out;
}
function startFull(gi){
  const sc = cur(), g = essayGroups(sc)[gi]; if(!g) return;
  const items = [], parts = [];
  g.sis.forEach(i => { const its = sc.slides[i].items.filter(x => x.t === "s"); items.push(...its); parts.push(words(its.map(x => x.x).join(" ")).length); });
  R = {mode:"blank", full:true, gi, label:g.label, si:g.sis[0], sis:g.sis, sc, sl:{title:g.label, items}, parts, all:false, tries:0, t0:Date.now()};
  shell("Full test: " + g.label, "All paragraphs · no hints");
  bar(0, 1);
  const n = words(items.map(x => x.x).join(" ")).length;
  $("prQ").innerHTML = `<div class="lq"><div class="label">Write the whole ${esc(g.label.toLowerCase())} from memory: ${g.sis.length} parts, about ${n} words. Start a new paragraph with Enter.</div>
    <textarea class="in prblank prfull" id="prBl" rows="18" autocomplete="off" autocapitalize="sentences" autocorrect="off" spellcheck="false" placeholder="Title, introduction, body 1…"></textarea>
    <div class="small muted" id="prBlN">0 / ${n} words · 0:00</div>
    <div class="btn-row"><button class="btn" type="button" data-pr="blankcheck">Check</button></div></div>`;
  const ta = $("prBl"), upd = () => { const sec = Math.round((Date.now() - R.t0) / 1000); const c = $("prBlN"); if(c) c.textContent = `${words(ta.value).length} / ${n} words · ${Math.floor(sec/60)}:${String(sec%60).padStart(2,"0")}`; };
  ta.addEventListener("input", upd); clearInterval(startFull.tm); startFull.tm = setInterval(() => { if(!R || !R.full || !$("prBl")) return clearInterval(startFull.tm); upd(); }, 1000);
  setTimeout(() => ta.focus(), 80);
  say("The real exam! Write everything, no hints. Take your time.", "strict");
}
function blankCheck(){
  const target = words(slideText(R.sl)), typed = words($("prBl").value);
  const T = target.map(normW), S = typed.map(normW);
  const near = (a, b) => a === b || (a.length >= 5 && !/\d/.test(a) && lev(a, b) <= 1);
  const m = T.length, n = S.length, L = Array.from({length:m+1}, () => new Array(n+1).fill(0));
  for(let i=m-1;i>=0;i--) for(let j=n-1;j>=0;j--) L[i][j] = near(T[i],S[j]) ? L[i+1][j+1]+1 : Math.max(L[i+1][j], L[i][j+1]);
  const st = new Array(m).fill("miss"); let i = 0, j = 0;
  while(i<m && j<n){ if(near(T[i],S[j])){ st[i] = T[i] === S[j] ? "ok" : "typo"; i++; j++; } else if(L[i+1][j] >= L[i][j+1]) i++; else j++; }
  const okN = st.filter(x => x !== "miss").length, score = Math.round(okN / Math.max(1, m) * 100);
  const numMiss = T.map((t,k) => /\d/.test(t) && st[k] !== "ok" ? target[k].replace(/^[^\w$]+|[^\w%]+$/g, "") : null).filter((x, k, arr) => x && arr.indexOf(x) === k);
  const extra = Math.max(0, n - okN);
  const pass = score >= BLANK_PASS && !numMiss.length;
  const brk = new Set(), worst = [];
  if(R.full){ clearInterval(startFull.tm); let k = 0; R.parts.forEach((c, pi) => { if(k) brk.add(k); const seg = st.slice(k, k + c), ok = seg.filter(x => x !== "miss").length; if(c && ok / c < .9) worst.push(R.sc.slides[R.sis[pi]].title.replace(/^slide\s*\d+\s*:\s*/i, "")); k += c; }); }
  R.tries++;
  const sc = R.sc, key = hash(slideText(R.sl)), b = Object.assign({}, sc.blank || {});
  if(score > (b[key] || 0)){ b[key] = score; sc.blank = b; put("scripts", Object.assign({}, sc, {blank:b})); }
  if(pass){ const patch = {}; R.sl.items.forEach(it => { if(it.t === "s") patch[hash(it.x)] = {t:4}; }); setPg(sc, patch); }
  const last = R.all && R.si >= sc.slides.length - 1;
  $("prQ").innerHTML = `<div class="lq"><div class="lscore">${score}%</div>
    <div class="small">${okN} of ${m} words right${extra ? ` · ${extra} extra or different word${extra>1?"s":""}` : ""}${numMiss.length ? ` · <b class="neg">check: ${esc(numMiss.join(", "))}</b>` : ""}</div>
    ${R.full ? `<div class="small">Time: ${Math.floor((Date.now()-R.t0)/60000)} min ${Math.round((Date.now()-R.t0)/1000)%60} s${R.full && worst.length ? ` · weakest: ${esc(worst.join(", "))}` : ""}</div>` : ""}
    <div class="prsent prcheck">${target.map((w,k) => `${brk.has(k) ? "<br><br>" : ""}<span class="pw ${st[k]}">${esc(w)}</span>`).join(" ")}</div>
    <p class="small muted">Green = right · orange = small typo · red = missed. Numbers and names must be exact.</p>
    <div class="btn-row">${pass ? (R.all && !last ? `<button class="btn" type="button" data-pr="blanknext">Next paragraph</button>` : `<button class="btn" type="button" data-pr="close">Done</button>`) : `<button class="btn" type="button" data-pr="blankagain">Try again</button>`}
    ${!pass && !R.full ? `<button class="btn ghost small" type="button" data-pr="type" data-i="${R.si}">Practise with gaps</button>${R.all && !last ? `<button class="btn ghost small" type="button" data-pr="blanknext">Next anyway</button>` : ""}` : ""}</div></div>`;
  if(pass) say(score === 100 ? "Perfect! Every word from memory!" : "You know this paragraph! The small slips are fine.", "love");
  else say(numMiss.length && score >= BLANK_PASS ? "Almost! Only the numbers need fixing. Look at the red ones, then try again." : `${score}%. Read the red words once, then write it again from the top.`, "asking");
}

/* ---------- Technique 2: say it ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let srBroken = false; const useSR = () => !!SR && !srBroken;
let rec = null, recOn = false, recWant = false, finalBuf = "", onHeard = null;
function startListening(cb){
  onHeard = cb; recWant = true; finalBuf = "";
  if(!useSR()){ return false; }
  if(recOn) return true;
  try{
    rec = new SR(); rec.lang = settings().accent; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onresult = ev => {
      let interim = "";
      for(let i = ev.resultIndex; i < ev.results.length; i++){ const r = ev.results[i]; if(r.isFinal) finalBuf += " " + r[0].transcript; else interim += " " + r[0].transcript; }
      if(onHeard) onHeard(finalBuf, interim);
    };
    rec.onerror = ev => {
      if(ev.error==="service-not-allowed" || ev.error==="language-not-supported"){ recWant = false; srBroken = true; if(R && R.mode!=="type"){ R.mode==="rehearse" ? nextRehearse() : nextSpeak(); } return; }
      if(ev.error==="not-allowed"){ recWant = false; say("I can't use the microphone. Allow the mic for this site in your browser settings.", "sad"); } };
    rec.onend = () => { recOn = false; if(recWant) setTimeout(() => { if(recWant){ try{ rec.start(); recOn = true; }catch(e){} } }, 250); };
    rec.start(); recOn = true;
    if(rp) rp.state("listen");
    return true;
  }catch(e){ return false; }
}
function stopListening(){ recWant = false; onHeard = null; try{ if(rec) rec.abort(); }catch(e){} recOn = false; if(rp) rp.state("idle"); }
function clearHeard(){ finalBuf = ""; }

// fallback when the browser has no speech recognition: record, then let the AI transcribe
let mr = null, chunks = [];
async function recordToggle(btn){
  if(mr && mr.state==="recording"){ mr.stop(); btn.textContent = "Checking…"; btn.disabled = true; return; }
  try{
    const stream = await navigator.mediaDevices.getUserMedia({audio:true});
    chunks = []; mr = new MediaRecorder(stream);
    mr.ondataavailable = e => { if(e.data.size) chunks.push(e.data); };
    mr.onstop = async () => { stream.getTracks().forEach(t => t.stop()); const blob = new Blob(chunks, {type: mr.mimeType || "audio/webm"}); btn.disabled = false; btn.textContent = "🎤 Tap and speak"; await aiCheck(blob); };
    mr.start(); btn.textContent = "■ Stop"; if(rp) rp.state("listen");
  }catch(e){ say("I can't use the microphone. Allow it in your browser settings.", "sad"); }
}
async function aiCheck(blob, preHeard){
  const ai = IE().ai, part = IE().audioPart;
  if(!ai || !part){ if(preHeard!=null) return judge(preHeard); say("This browser can't recognise speech. Add your AI key in IELTS → Settings, or use Chrome.", "sad"); return; }
  say("Pita is listening carefully…", "thinking", "think");
  try{
    const r = await ai(`You check a student's presentation rehearsal. Transcribe exactly what was said (do not correct it), then list words in the target sentence that were mispronounced or missing. Return only JSON.`,
      [{text:`Target sentence: "${R.it.x}"\nJSON {"transcript": string, "mispronounced": [ {"word": string, "tip": "how to say it, short"} ]}`}, await part(blob)], {temp:0.1});
    judge(String(r.transcript||""), arr(r.mispronounced));
  }catch(e){ say(IE().errMsg ? IE().errMsg(e) : "The AI couldn't check this. Try again.", "sad"); }
}
function startSpeak(si, opts){
  const sc = cur(); const sl = sc.slides[si];
  const idxs = sl.items.map((it, k) => it.t==="s" ? k : -1).filter(k => k >= 0);
  const plan = [];
  if(!(opts && opts.memoryOnly)) idxs.forEach(k => { const p = pg(sc, hash(sl.items[k].x)); if(p.v < 1) plan.push({k, lv:1}); });
  idxs.forEach(k => plan.push({k, lv:2}));
  R = {mode:"speak", si, sc, sl, plan, pos:0, tries:0};
  shell(sl.title, "Say it · Pita listens");
  if(!useSR()) say("Tap the mic, say the sentence, then tap stop. Pita checks it.", "happy");
  nextSpeak();
}
function nextSpeak(){
  if(!R) return;
  if(R.pos >= R.plan.length){ finishSpeak(); return; }
  const step = R.plan[R.pos]; R.step = step; R.it = R.sl.items[step.k]; R.tries = 0; R.peek = false;
  bar(R.pos, R.plan.length); clearHeard();
  const cues = cuesBefore(R.sl, step.k).map(c => `<div class="prcue">${esc(c)}</div>`).join("");
  const ws = words(R.it.x);
  $("prQ").innerHTML = `<div class="lq"><div class="label">${step.lv===1 ? "Read it aloud" : "Say it from memory"}</div>${cues}
    <div class="prsent big" id="prSent">${step.lv===1 ? ws.map((w,i) => `<span class="pw" data-w="${i}">${esc(w)}</span>`).join(" ") : `<span class="pw pcur">${esc(ws[0])}</span> ${ws.slice(1).map((w,i) => `<span class="pw gap" data-w="${i+1}">${"_".repeat(Math.min(8, Math.max(2, w.length)))}</span>`).join(" ")}`}</div>
    <div class="small muted" id="prHeard">${useSR() ? "Listening… start speaking." : ""}</div>
    <div class="btn-row">${useSR() ? "" : `<button class="btn" type="button" data-pr="rec">🎤 Tap and speak</button>`}<button class="btn ghost small" type="button" data-pr="hear">🔊 Hear it</button>${step.lv===2 ? `<button class="btn ghost small" type="button" data-pr="peek">Show text</button>` : ""}<button class="btn ghost small" type="button" data-pr="skip">Skip</button></div></div>`;
  if(useSR()){
    startListening((fin, interim) => {
      const heard = (fin + " " + interim).trim();
      $("prHeard").textContent = heard ? "“" + heard.slice(-160) + "”" : "Listening…";
      const m = matchSpeech(R.it.x, heard);
      paint(m, step.lv===2 && !R.peek);
      if(m.score >= settings().strict/100 && m.numOk && !settings().aiCheck){ pass(m); return; }
      if(fin.trim() && !interim.trim()){ // you finished a phrase but it isn't right yet
        const w = canon(fin).length, need = m.T.length;
        if(w >= need*0.6){ judge(fin); }
      }
    });
    if(settings().aiCheck) startAiCapture();
    say(step.lv===1 ? "Read this sentence out loud, clearly." : "Now from memory. Take your time.", step.lv===1 ? "happy" : "strict", "listen");
  }
}
// AI strict mode with speech recognition: record in parallel; when the words match, ask the AI about pronunciation
let aiRec = null, aiChunks = [], aiStream = null;
async function startAiCapture(){
  try{ aiStream = await navigator.mediaDevices.getUserMedia({audio:true}); aiChunks = []; aiRec = new MediaRecorder(aiStream); aiRec.ondataavailable = e => { if(e.data.size) aiChunks.push(e.data); }; aiRec.start(); }catch(e){ aiRec = null; }
}
function stopAiCapture(){ return new Promise(res => { if(!aiRec || aiRec.state!=="recording"){ res(null); return; } aiRec.onstop = () => { try{ aiStream.getTracks().forEach(t => t.stop()); }catch(e){} res(new Blob(aiChunks, {type: aiRec.mimeType || "audio/webm"})); }; aiRec.stop(); }); }
function paint(m, hideMissing){
  const ws = words(R.it.x), map = mapWordsToCanon(ws);
  document.querySelectorAll("#prSent .pw").forEach(el => {
    const i = +el.dataset.w; if(isNaN(i)) return;
    const ks = map[i] || [], ok = ks.length && ks.every(k => m.hit[k]);
    el.classList.toggle("ok", !!ok);
    if(ok && el.classList.contains("gap")){ el.classList.remove("gap"); el.textContent = ws[i]; }
  });
}
// which canonical tokens belong to which written word (so we can colour the words)
const mapCache = new Map();
function mapWordsToCanon(ws){
  const key = ws.join(" "); if(mapCache.has(key)) return mapCache.get(key);
  const L = ws.map((_, i) => canon(ws.slice(0, i+1).join(" ")).length);
  for(let i = L.length-2; i >= 0; i--) L[i] = Math.min(L[i], L[i+1]);   // numbers like "seven dollars and twenty-five cents" fold into fewer tokens
  const out = ws.map((_, i) => { const a = i ? L[i-1] : 0, b = L[i]; if(b > a){ const r = []; for(let k = a; k < b; k++) r.push(k); return r; } return b > 0 ? [b-1] : []; });
  mapCache.set(key, out); return out;
}
function judge(heard, mispron){
  const m = matchSpeech(R.it.x, heard);
  paint(m, false);
  const ok = m.score >= settings().strict/100 && m.numOk && !(mispron && mispron.length);
  if(ok){ pass(m); return; }
  R.tries++; clearHeard();
  const ws = words(R.it.x), map = mapWordsToCanon(ws);
  const missing = ws.filter((w,i) => (map[i]||[]).length && !(map[i]||[]).every(k => m.hit[k])).map(w => w.replace(/^[^A-Za-z0-9$]+|[^A-Za-z0-9%]+$/g,"")).filter((w,i,a) => a.indexOf(w)===i).slice(0,6);
  const tips = (mispron||[]).map(x => `${x.word}: ${x.tip||""}`).join(" · ");
  say(tips ? `Almost. Work on: ${tips}` : `Not yet (${Math.round(m.score*100)}%). ${!m.numOk ? "Check the numbers. " : ""}${missing.length ? (R.step.lv===2 && R.tries < 2 && !R.peek ? `You missed ${missing.length===6 ? "6+" : missing.length} word${missing.length>1?"s":""}.` : "Missing: " + missing.join(", ") + ".") : ""} Say it again.`, "asking", useSR() ? "listen" : "idle");
  if(R.tries >= 3 && R.step.lv===2){ R.peek = true; paint(m, false); document.querySelectorAll("#prSent .pw.gap").forEach(el => { el.classList.remove("gap"); el.textContent = words(R.it.x)[+el.dataset.w]; }); say("Here's the sentence. Read it once, then say it again.", "asking", "listen"); }
}
async function pass(m){
  if(R.passing) return; R.passing = true;
  if(settings().aiCheck && useSR()){
    stopListening();
    const blob = await stopAiCapture();
    if(blob){ R.passing = false; await aiCheckAfter(blob); return; }
  }
  stopListening();
  doPass();
}
async function aiCheckAfter(blob){
  const ai = IE().ai, part = IE().audioPart; if(!ai || !part){ doPass(); return; }
  say("Words are right. Checking your pronunciation…", "thinking", "think");
  try{
    const r = await ai(`You check pronunciation in a presentation rehearsal. Return only JSON.`, [{text:`Target sentence: "${R.it.x}"\nList only clearly mispronounced words (ignore accent). JSON {"mispronounced":[{"word":string,"tip":string}]}`}, await part(blob)], {temp:0.1});
    const bad = arr(r.mispronounced);
    if(bad.length){ R.tries++; say("Pronunciation: " + bad.map(x => `${x.word} (${x.tip||""})`).join(" · ") + ". Say it again.", "asking"); clearHeard(); startListeningAgain(); return; }
  }catch(e){}
  doPass();
}
function startListeningAgain(){ nextSpeakSame(); }
function nextSpeakSame(){ const keep = R.pos; R.passing = false; nextSpeak(); R.pos = keep; }
function doPass(){
  const step = R.step, k = hash(R.it.x), p = pg(R.sc, k);
  R.passing = false;
  if(step.lv > p.v && !(step.lv===2 && R.peek)) setPg(R.sc, {[k]: {v: step.lv}});
  if(step.lv===2 && R.peek) R.plan.push({k:step.k, lv:2});
  document.querySelectorAll("#prSent .pw").forEach(el => { el.classList.add("ok"); el.classList.remove("gap"); el.textContent = words(R.it.x)[+el.dataset.w] || el.textContent; });
  say(pick(["Perfect!","Clear and correct!","Yes! Next.","Beautiful."]), "happy");
  R.pos++;
  setTimeout(nextSpeak, 800);
}
function finishSpeak(){
  stopListening(); bar(1,1);
  const sc = R.sc, si = R.si, next = nextStep(sc);
  $("prQ").innerHTML = `<div class="lend"><h2>Spoken from memory ✓</h2><p>${esc(sc.slides[si].title)} is done.</p><div class="btn-row">${next ? `<button class="btn" type="button" data-pr="go">Next: ${esc(next.label)}</button>` : `<button class="btn" type="button" data-pr="rehearse">Full rehearsal</button>`}<button class="btn ghost" type="button" data-pr="close">Back</button></div></div>`;
  say("You can say this slide without the script. Amazing!", "love");
}

/* ---------- full rehearsal ---------- */
function startRehearsal(){
  const sc = cur();
  const plan = []; sc.slides.forEach((sl, si) => sl.items.forEach((it, k) => { if(it.t==="s") plan.push({si, k}); }));
  R = {mode:"rehearse", sc, plan, pos:0, t0:Date.now(), slideT:{}, skipped:0};
  shell(sc.title, "Full rehearsal · from memory");
  say("Give the whole talk from memory. I'll follow along and show the next words only if you get stuck.", "strict");
  nextRehearse();
}
function nextRehearse(){
  if(!R) return;
  if(R.pos >= R.plan.length){ finishRehearse(); return; }
  const step = R.plan[R.pos], sl = R.sc.slides[step.si]; R.step = {k:step.k, lv:2}; R.sl = sl; R.it = sl.items[step.k]; R.peek = false; R.tries = 0;
  if(!(step.si in R.slideT)) R.slideT[step.si] = Date.now();
  bar(R.pos, R.plan.length);
  const ws = words(R.it.x), secs = Math.round((Date.now()-R.t0)/1000);
  const cues = cuesBefore(sl, step.k).map(c => `<div class="prcue">${esc(c)}</div>`).join("");
  $("prQ").innerHTML = `<div class="lq"><div class="label">${esc(sl.title)} · ${Math.floor(secs/60)}:${String(secs%60).padStart(2,"0")}</div>${cues}
    <div class="prsent big" id="prSent">${ws.map((w,i) => `<span class="pw gap" data-w="${i}">${"_".repeat(Math.min(8, Math.max(2, w.length)))}</span>`).join(" ")}</div>
    <div class="small muted" id="prHeard">${useSR() ? "Listening…" : ""}</div>
    <div class="btn-row">${useSR() ? "" : `<button class="btn" type="button" data-pr="rec">🎤 Tap and speak</button>`}<button class="btn ghost small" type="button" data-pr="peek">I'm stuck</button><button class="btn ghost small" type="button" data-pr="skip">Skip</button></div></div>`;
  if(useSR()) startListening((fin, interim) => {
    const heard = (fin + " " + interim).trim(); $("prHeard").textContent = heard ? "“" + heard.slice(-160) + "”" : "Listening…";
    const m = matchSpeech(R.it.x, heard); paint(m, true);
    if(m.score >= settings().strict/100 && m.numOk){ stopListening(); R.pos++; setTimeout(nextRehearse, 300); }
  });
}
function finishRehearse(){
  stopListening(); bar(1,1);
  const secs = Math.round((Date.now()-R.t0)/1000);
  $("prQ").innerHTML = `<div class="lend"><h2>Rehearsal done</h2><div class="lscore">${Math.floor(secs/60)}:${String(secs%60).padStart(2,"0")}</div><p>${R.skipped ? `You needed help ${R.skipped} time${R.skipped>1?"s":""}. Practise those slides once more.` : "No help needed. You're ready to present!"}</p><div class="btn-row"><button class="btn" type="button" data-pr="close">Done</button></div></div>`;
  say(R.skipped ? "Nearly there. One more round on the tricky parts." : "You're ready. Speak slowly and smile!", R.skipped ? "asking" : "love");
}

/* ---------- speaking the model sentence ---------- */
function hear(){
  const it = R && (R.it || (R.step && R.step.k === "P" ? {x: slideText(R.sl)} : R.sl && R.sl.items[R.step.k])); if(!it) return;
  const wasOn = recWant, cb = onHeard; if(wasOn) stopListening();
  const done = () => { if(wasOn && R && R.mode!=="type") startListening(cb); };
  if(rp) rp.state("speak");
  const fin = () => { if(rp) rp.state("idle"); done(); };
  if(IE().speak){ try{ IE().speak(it.x, "female", fin); }catch(e){ fin(); } }
  else { try{ const u = new SpeechSynthesisUtterance(it.x); u.lang = "en-GB"; u.rate = 0.95; u.onend = fin; speechSynthesis.speak(u); }catch(e){} }
}
const pick = a => a[Math.floor(Math.random()*a.length)];

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-pr]"); if(!el) return;
  const a = el.dataset.pr, sc = cur();
  switch(a){
    case "add": editor(null); break;
    case "edit": if(sc) editor(sc); break;
    case "save": saveScript(el.dataset.id); break;
    case "pick": curId = el.dataset.id; render(); break;
    case "go": { if(!sc) break; const s = session(); if(!s || s.id!==sc.id || Date.now()-s.start > 2*3600000) startSession(sc); const n = nextStep(sc); if(!n) break; n.kind==="type" ? startType(n.i) : startSpeak(n.i); break; }
    case "type": startType(+el.dataset.i); break;
    case "ptype": stopListening(); startParaType(+el.dataset.i, !!el.dataset.all); break;
    case "speak": stopListening(); startSpeak(+el.dataset.i); break;
    case "rehearse": stopListening(); startRehearsal(); break;
    case "blank": stopListening(); startBlank(+el.dataset.i, false); break;
    case "blankall": stopListening(); startBlank(0, true); break;
    case "blankcheck": if(R && R.mode === "blank"){ if(!words($("prBl").value).length){ toast("Write the paragraph first."); break; } blankCheck(); } break;
    case "blankagain": if(R && R.mode === "blank"){ R.full ? startFull(R.gi) : startBlank(R.si, R.all); } break;
    case "full": stopListening(); startFull(+el.dataset.g); break;
    case "blanknext": if(R && R.mode === "blank"){ const nx = R.si + 1; if(nx < R.sc.slides.length) startBlank(nx, true); else closeRun(); } break;
    case "close": closeRun(); break;
    case "tskip": if(R && R.mode==="type" && R.wi < R.ws.length){ // she knows this sentence: mark it typed and drop its remaining steps
      const kk = R.step.k; setPg(R.sc, {[hash(R.sl.items[kk].x)]: {t:4}});
      R.plan = R.plan.slice(0, R.pos+1).concat(R.plan.slice(R.pos+1).filter(x => x.k!==kk)); R.review = R.review.filter(x => x!==kk);
      if(R.pos+1 >= R.plan.length && R.review.length){ R.review.forEach(x => R.plan.push({k:x, lv:4})); R.review = []; }
      say("Okay, skipped. Next sentence!", "happy"); R.pos++; nextType(); } break;
    case "tslide": if(R && R.mode==="type"){ const patch = {}; R.sl.items.forEach(it => { if(it.t==="s") patch[hash(it.x)] = {t:4}; }); setPg(R.sc, patch); const si = R.si; startSpeak(si); } break;
    case "hint": if(R && R.mode==="type"){ R.hint[R.wi] = (R.hint[R.wi]||0) + 1; R.hid.add(R.wi); drawSent(); $("prIn").focus(); } break;
    case "hear": hear(); break;
    case "rec": recordToggle(el); break;
    case "peek": if(R){ R.peek = true; if(R.mode==="rehearse") R.skipped++; document.querySelectorAll("#prSent .pw.gap").forEach(x => { x.classList.remove("gap"); x.textContent = words(R.it.x)[+x.dataset.w]; }); say("Read it, then say it.", "asking", "listen"); } break;
    case "skip": if(R){ if(R.mode==="rehearse"){ R.skipped++; stopListening(); R.pos++; nextRehearse(); } else if(R.mode==="speak"){ stopListening(); R.plan.push(R.step); R.pos++; nextSpeak(); } } break;
    case "strict": saveSettings({strict:+el.dataset.v}); render(); break;
    case "accent": saveSettings({accent:el.dataset.v}); render(); break;
    case "reset": if(sc) P.twoTap(el, "Tap again to reset", () => { put("scripts", Object.assign({}, sc, {prog:{}})); try{ localStorage.removeItem(SKEY); }catch(err){} toast("Progress reset."); render(); }); break;
    case "delete": if(sc) P.twoTap(el, "Tap again to delete", () => { del("scripts", sc.id); curId = null; toast("Script deleted."); render(); }); break;
  }
});
setInterval(() => { const el = $("prSession"), sc = cur(); if(el && sc && !$("view-present").hidden) el.textContent = sessionLine(sc); }, 1000);

window.__presentRender = render;
window.__presentRun = () => R;   // current exercise (used by tests)
window.__presentTools = {parseScript, matchSpeech, canon, splitSentences, normW, mapWordsToCanon, words};
try{ if(D.cols && D.cols.scripts) render(); }catch(e){ console.warn(e); }
})();
