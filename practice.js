/* Practice: feedback you use, not only read.
   speak  - say each sentence (first reading it, then from memory). Pita checks every word, like Present.
   type   - type each sentence from memory; a wrong letter shows the word bit by bit.
   quiz   - redo the Reading / Listening questions you got wrong until they are right.
   shadow - Pita says a line of the recording, you say it after her.
   Used by the daily mission (band 9 answer) and by IELTS reports. */
(function(){
"use strict";
const P = window.__plannerAPI; if(!P) return;
const {$, esc, put, byId, toast} = P;
const arr = x => Array.isArray(x) ? x : [];
const IE = () => window.__ielts || {};
const PT = () => window.__presentTools || {};
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const pick = a => a[Math.floor(Math.random() * a.length)];
const splitS = t => (PT().splitSentences ? PT().splitSentences(String(t || "")) : String(t || "").split(/(?<=[.!?])\s+/)).map(s => s.trim()).filter(s => /[a-z]/i.test(s));
const wordsOf = s => String(s).split(/\s+/).filter(w => /[a-z0-9]/i.test(w));
const normW = w => String(w).toLowerCase().replace(/[“”"‘’]/g, "'").replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/^[^a-z0-9$]+|[^a-z0-9%]+$/gi, "").replace(/'/g, "");

let R = null, rp = null;
function overlay(html){ const o = $("pracRun"); o.classList.remove("closing"); o.hidden = false; $("pracRunIn").innerHTML = html; o.scrollTop = 0; }
function close(done){
  stopRec(); try{ speechSynthesis.cancel(); }catch(e){}
  const cb = R && R.onDone, finished = R && R.finished, info = {skippedAll: !!(R && R.skippedAll)};
  R = null; rp = null;
  const o = $("pracRun"); if(!o.hidden){ o.classList.add("closing"); setTimeout(() => { o.classList.remove("closing"); o.hidden = true; $("pracRunIn").innerHTML = ""; }, 220); }
  if(cb) cb(!!finished, info);
}
function shell(title, sub){
  overlay(`<div class="lrun-top"><button class="lx" type="button" data-pk="close" aria-label="Close">✕</button><div class="lprog"><i id="pkBar"></i></div><span class="small muted" id="pkCnt"></span></div>
    <div class="prhead"><b>${esc(title)}</b><span class="small muted">${esc(sub || "")}</span></div>
    <div class="lq-pita"><div class="pita-wrap small-pita" id="pkP"></div><div class="bubble tutor lq-say" id="pkSay"></div></div><div id="pkQ"></div>`);
  rp = window.Pita && $("pkP") ? window.Pita.create($("pkP"), {mood:"happy"}) : null;
}
function say(t, mood, state){ const b = $("pkSay"); if(b) b.textContent = t; if(rp){ if(mood) rp.mood(mood); rp.state(state || "idle"); } }
function bar(a, b){ const x = $("pkBar"); if(x) x.style.width = Math.round(a / Math.max(1, b) * 100) + "%"; const c = $("pkCnt"); if(c) c.textContent = `${Math.min(a + 1, b)}/${b}`; }
function hear(t, after){
  stopRec(); if(rp) rp.state("speak");
  const done = () => { if(rp) rp.state("idle"); if(after) after(); };
  if(IE().speak){ try{ IE().speak(t, "female", done); }catch(e){ done(); } }
  else { try{ const u = new SpeechSynthesisUtterance(t); u.lang = "en-GB"; u.onend = done; speechSynthesis.speak(u); }catch(e){ done(); } }
}

/* ---------- entry ---------- */
// opts: {mode, title, sub, items:[{text, label?, q?, options?, answer?, explain?, speaker?, gender?}], skipAll?: label of a button that leaves the whole practice, onDone(finished, {skippedAll})}
function start(opts){
  stopRec();
  R = Object.assign({pos:0, tries:0}, opts);
  shell(opts.title || "Practise", opts.sub || "");
  if(R.mode === "speak" || R.mode === "shadow"){
    // round 1: read it (or repeat after Pita); round 2: from memory (speak only)
    const sents = R.mode === "shadow" ? arr(R.items).map(it => ({text:it.text, label:it.speaker || "", gender:it.gender}))
      : arr(R.items).flatMap(it => splitS(it.text).map(s => ({text:s, label:it.label || ""})));
    R.plan = sents.map(s => Object.assign({lv:1}, s)).concat(R.mode === "speak" && R.memory !== false ? sents.map(s => Object.assign({lv:2}, s)) : []);
    say(R.mode === "shadow" ? "I say a line, you say it after me. Copy my rhythm!" : "First read each sentence out loud. Then say it from memory.", "happy");
    nextSpeak();
  } else if(R.mode === "type"){
    R.plan = arr(R.items).flatMap(it => splitS(it.text).map(s => ({text:s, label:it.label || ""})));
    say("Read the sentence, then type it from memory. A wrong letter shows the word bit by bit.", "strict");
    nextType();
  } else if(R.mode === "quiz"){
    R.plan = arr(R.items).slice();
    say("Let's fix the ones you missed. You must get each one right.", "strict");
    nextQuiz();
  }
}
function finish(){
  R.finished = true; bar(1, 1);
  stopRec();
  const sk = R.skipped || 0;
  $("pkQ").innerHTML = `<div class="lend"><h2>Practised ✓</h2><p>${esc(R.doneText || "You used it, so now it stays.")}</p>${sk ? `<p class="small muted">You skipped ${sk} line${sk === 1 ? "" : "s"}. That's okay, try them next time.</p>` : ""}<div class="btn-row"><button class="btn" type="button" data-pk="close">Done</button></div></div>`;
  say(sk ? "Done! Next time, try the ones you skipped." : pick(["That's how feedback becomes yours!", "Great work. Now it's in your head, not just on the screen.", "Perfect practice!"]), sk ? "happy" : "love");
}

/* ---------- speak / shadow ---------- */
let rec = null, recOn = false, recWant = false, finalBuf = "", onHeard = null;
function startRec(cb){
  onHeard = cb; recWant = true; finalBuf = "";
  if(!SR) return false;
  try{
    rec = new SR(); rec.lang = (byId("prefs","present") || {}).accent || "en-US"; rec.continuous = true; rec.interimResults = true;
    rec.onresult = ev => { let inter = ""; for(let i = ev.resultIndex; i < ev.results.length; i++){ const r = ev.results[i]; if(r.isFinal) finalBuf += " " + r[0].transcript; else inter += " " + r[0].transcript; } if(onHeard) onHeard(finalBuf, inter); };
    rec.onerror = ev => { if(ev.error === "not-allowed" || ev.error === "service-not-allowed"){ recWant = false; say("I can't use the mic here. Use Chrome or Safari, and allow the microphone.", "sad"); } };
    rec.onend = () => { recOn = false; if(recWant) setTimeout(() => { if(recWant){ try{ rec.start(); recOn = true; }catch(e){} } }, 250); };
    rec.start(); recOn = true; if(rp) rp.state("listen"); return true;
  }catch(e){ return false; }
}
function stopRec(){ recWant = false; onHeard = null; try{ if(rec) rec.abort(); }catch(e){} recOn = false; if(rp) rp.state("idle"); }
function paint(text, m, reveal){
  const ws = wordsOf(text), map = PT().mapWordsToCanon ? PT().mapWordsToCanon(ws) : ws.map((_, i) => [i]);
  document.querySelectorAll("#pkSent .pw").forEach(el => {
    const i = +el.dataset.w, ks = map[i] || [], ok = ks.length && ks.every(k => m.hit[k]);
    el.classList.toggle("ok", !!ok);
    if((ok || reveal) && el.classList.contains("gap")){ el.classList.remove("gap"); el.textContent = ws[i]; }
  });
}
function nextSpeak(){
  stopRec();
  if(R.pos >= R.plan.length){ finish(); return; }
  const st = R.plan[R.pos], ws = wordsOf(st.text); R.st = st; R.tries = 0; R.passing = false;
  bar(R.pos, R.plan.length);
  const shadow = R.mode === "shadow", mem = st.lv === 2;
  $("pkQ").innerHTML = `<div class="lq"><div class="label">${shadow ? "Say it after Pita" + (st.label ? ` · ${esc(st.label)}` : "") : mem ? "Say it from memory" : "Read it out loud"}</div>
    <div class="prsent big" id="pkSent">${ws.map((w, i) => mem && i > 0 ? `<span class="pw gap" data-w="${i}">${"_".repeat(Math.min(8, Math.max(2, w.length)))}</span>` : `<span class="pw" data-w="${i}">${esc(w)}</span>`).join(" ")}</div>
    <div class="small muted" id="pkHeard">${SR ? "" : "Speech recognition isn't available in this browser. Try Chrome or Safari."}</div>
    <div class="btn-row"><button class="btn ghost small" type="button" data-pk="hear">🔊 Hear it</button>${mem ? `<button class="btn ghost small" type="button" data-pk="peek">Show text</button>` : ""}<button class="btn ghost small" type="button" data-pk="skip">${SR ? "Skip" : "Next"}</button>${R.skipAll ? `<button class="btn ghost small" type="button" data-pk="skipall">⏭ ${esc(R.skipAll)}</button>` : ""}</div></div>`;
  const listen = () => {
    if(!startRec((fin, inter) => {
      const heard = (fin + " " + inter).trim(); const h = $("pkHeard"); if(h) h.textContent = heard ? "“" + heard.slice(-160) + "”" : "Listening…";
      if(!PT().matchSpeech) return;
      const m = PT().matchSpeech(st.text, heard); paint(st.text, m, false);
      const need = mem ? 0.8 : 0.85;
      if(m.score >= need && m.numOk){ pass(); return; }
      if(fin.trim() && !inter.trim() && PT().canon && PT().canon(fin).length >= m.T.length * 0.7){
        R.tries++; finalBuf = "";
        const miss = wordsOf(st.text).filter((w, i) => { const map = PT().mapWordsToCanon(wordsOf(st.text)); return (map[i] || []).length && !(map[i] || []).every(k => m.hit[k]); }).map(w => normW(w)).slice(0, 5);
        say(`${Math.round(m.score * 100)}%. ${mem && R.tries < 2 ? `You missed ${miss.length} word${miss.length === 1 ? "" : "s"}.` : miss.length ? "Missing: " + miss.join(", ") + "." : ""} Again!`, "asking", "listen");
        if(mem && R.tries >= 3){ R.peek = true; paint(st.text, m, true); say("Here it is. Read it once, then say it again.", "asking", "listen"); }
      }
    })) { /* no speech recognition */ }
    else { const h = $("pkHeard"); if(h && !h.textContent) h.textContent = "Listening…"; }
  };
  R.listen = listen;
  if(shadow){ say("Listen…", "happy", "speak"); hear(st.text, () => { if(R && R.st === st){ say("Now you!", "happy", "listen"); listen(); } }); }
  else { say(mem ? "From memory now. You know this!" : pick(["Read it clearly.", "Out loud, nice and clear.", "Your turn."]), mem ? "strict" : "happy", "listen"); listen(); }
}
function pass(){
  if(R.passing) return; R.passing = true; stopRec();
  const st = R.st;
  if(st.lv === 2 && R.peek && !st.back){ R.plan.push(Object.assign({}, st, {back:true})); }   // looked at the text: say it once more later (only once, so the session always ends)
  document.querySelectorAll("#pkSent .pw").forEach(el => { el.classList.add("ok"); el.classList.remove("gap"); el.textContent = wordsOf(st.text)[+el.dataset.w] || el.textContent; });
  say(pick(["Yes!", "Perfect!", "Clear!", "Lovely.", "Exactly."]), "happy");
  R.pos++; R.peek = false;
  setTimeout(() => { if(R) nextSpeak(); }, 700);
}

/* ---------- type ---------- */
function nextType(){
  if(R.pos >= R.plan.length){ finish(); return; }
  const st = R.plan[R.pos]; R.st = st; R.ws = wordsOf(st.text); R.wi = 0; R.hint = {}; R.show = true;
  bar(R.pos, R.plan.length);
  $("pkQ").innerHTML = `<div class="lq"><div class="label">Read it, then hide it</div><div class="prsent big" id="pkSent">${R.ws.map(w => `<span class="pw">${esc(w)}</span>`).join(" ")}</div>
    <div class="btn-row"><button class="btn" type="button" data-pk="hide">Hide it, I'll type it</button><button class="btn ghost small" type="button" data-pk="hear">🔊 Hear it</button></div></div>`;
}
function drawType(){
  const box = $("pkSent"); if(!box) return;
  box.innerHTML = R.ws.map((w, i) => {
    if(i < R.wi) return `<span class="pw ok">${esc(w)}</span>`;
    const core = w.replace(/^[^A-Za-z0-9$]+|[^A-Za-z0-9%]+$/g, ""), h = R.hint[i] || 0, lead = w.slice(0, Math.max(0, w.indexOf(core.charAt(0))));
    return `<span class="pw gap ${i === R.wi ? "pcur" : ""}">${esc(lead)}${esc(core.slice(0, h))}${"_".repeat(Math.max(1, core.length - h))}</span>`;
  }).join(" ");
}
function startTyping(){
  $("pkQ").innerHTML = `<div class="lq"><div class="label">Type it from memory</div><div class="prsent" id="pkSent"></div>
    <input class="in prtype" id="pkIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next" placeholder="Type the next word">
    <div class="btn-row"><button class="btn ghost small" type="button" data-pk="thint">Hint</button><button class="btn ghost small" type="button" data-pk="hear">🔊 Hear it</button></div></div>`;
  drawType();
  const inp = $("pkIn");
  inp.addEventListener("input", () => typed(false));
  inp.addEventListener("keydown", e => { if(e.key === "Enter" || e.key === " "){ e.preventDefault(); typed(true); } });
  setTimeout(() => inp.focus(), 60);
}
function typed(commit){
  const inp = $("pkIn"); if(!inp) return;
  const target = normW(R.ws[R.wi]), got = normW(inp.value);
  if(!got && !commit) return;
  if(got && (got === target || got.replace(/[.,]/g, "") === target.replace(/[.,]/g, ""))){
    if(R.hint[R.wi]) R.hintN = (R.hintN || 0) + 1;
    R.wi++; inp.value = "";
    if(R.wi >= R.ws.length){ doneType(); return; }
    drawType(); return;
  }
  if(!target.startsWith(got) || (commit && got)){
    R.hint[R.wi] = Math.min(target.length, (R.hint[R.wi] || 0) + 1);
    inp.value = ""; inp.classList.remove("shake"); void inp.offsetWidth; inp.classList.add("shake");
    drawType();
  }
}
function doneType(){
  drawType();
  const hinted = Object.keys(R.hint).length;
  if(hinted > 1){ say(`${hinted} words needed hints. Once more!`, "strict"); setTimeout(() => { if(R){ R.wi = 0; R.hint = {}; startTyping(); } }, 1100); return; }
  say(pick(["Correct!", "From memory, nice!", "Yes!"]), "happy");
  R.pos++; setTimeout(() => { if(R) nextType(); }, 700);
}

/* ---------- quiz (Reading / Listening mistakes) ---------- */
function nextQuiz(){
  if(!R.plan.length){ finish(); return; }
  const q = R.plan[0]; R.q = q;
  bar(R.total0 ? R.total0 - R.plan.length : 0, R.total0 || (R.total0 = R.plan.length));
  const t = String(q.type || "").toLowerCase();
  const opts = t === "tfng" ? ["TRUE", "FALSE", "NOT GIVEN"] : arr(q.options);
  $("pkQ").innerHTML = `<div class="lq"><div class="label">Question ${esc(q.n || "")}</div><div class="dm-q">${esc(q.q)}</div>
    ${opts.length ? `<div class="pk-opts">${opts.map(o => `<button class="opt" type="button" data-pk="ans" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>`
      : `<input class="in" id="pkAns" autocomplete="off" placeholder="Your answer"><div class="btn-row"><button class="btn" type="button" data-pk="ansgap">Check</button></div>`}
    <div id="pkFb"></div>${R.context ? `<details class="small"><summary>Look at the text again</summary>${R.context}</details>` : ""}</div>`;
}
function answer(v){
  const q = R.q, t = String(q.type || "").toLowerCase(), n = s => String(s || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  const ok = t === "mcq" ? n(v).charAt(0) === n(q.answer).charAt(0) : n(v) === n(q.answer);
  const fb = $("pkFb");
  if(ok){ R.plan.shift(); fb.innerHTML = `<p class="lfb ok">✓ ${esc(q.answer)}</p>${q.explain_id ? `<p class="small">${esc(q.explain_id)}</p>` : ""}`; say("Right! Remember why.", "happy"); setTimeout(() => { if(R) nextQuiz(); }, q.explain_id ? 2200 : 900); }
  else { R.plan.push(R.plan.shift()); fb.innerHTML = `<p class="lfb no">Not that one.</p>${q.explain_id ? `<p class="small">💡 ${esc(q.explain_id)}</p>` : ""}<div class="btn-row"><button class="btn small" type="button" data-pk="qnext">Next (this one comes back)</button></div>`; say("Read the hint and find the line in the text. It comes back later.", "asking"); }
}

/* ---------- IELTS report buttons ---------- */
function forReport(kind, sid){
  const s = byId("ielts", sid); if(!s){ toast("This practice isn't here any more."); return; }
  const r = s.report || {}, mark = () => { const prac = Object.assign({}, s.prac || {}, {[kind]: P.today()}); put("ielts", Object.assign({}, byId("ielts", sid), {prac})); };
  const onDone = ok => { if(ok) mark(); };
  if(kind === "model") start({mode:"speak", title:"Band 9 answer", sub: r.model_answer.question || "", items:[{text:r.model_answer.answer}], onDone, doneText:"You said a band 9 answer out loud, twice. Steal its phrases next time!"});
  else if(kind === "fixsay") start({mode:"speak", memory:false, title:"Say it the right way", sub:"Your mistakes, fixed", items: arr(r.fixes).map(f => ({text:f.better})), onDone, doneText:"Your fixed sentences are in your mouth now, not just on paper."});
  else if(kind === "improved") start({mode:"type", title:"Band 9 paragraph", sub:"Type it from memory, sentence by sentence", items:[{text:r.improved.better}], onDone, doneText:"You wrote a band 9 paragraph from memory."});
  else if(kind === "fixtype") start({mode:"type", title:"Write it the right way", sub:"Your mistakes, fixed", items: arr(r.fixes).map(f => ({text:f.better})), onDone});
  else if(kind === "retry"){
    const wrong = arr(r.questions).filter(q => !q.ok);
    const ctx = arr(r.paragraphs).length ? arr(r.paragraphs).map(p => `<p><b>${esc(p.label)}</b> ${esc(p.text)}</p>`).join("") : arr(r.lines).length ? arr(r.lines).map(l => `<p><b>${esc(l.speaker)}:</b> ${esc(l.text)}</p>`).join("") : "";
    start({mode:"quiz", title:"Redo your mistakes", sub:`${wrong.length} question${wrong.length === 1 ? "" : "s"}`, items: wrong, context: ctx, onDone, doneText:"Every mistake fixed. Next time you'll spot these traps."});
  }
  else if(kind === "shadow") start({mode:"shadow", title:"Shadow the recording", sub:"Pita says it, you say it after her", items: arr(r.lines).map(l => ({text:l.text, speaker:l.speaker, gender:l.gender})), onDone, doneText:"Shadowing trains your ears and your mouth together."});
}
function buttonsFor(s){
  const r = s.report || {}, b = [], done = s.prac || {};
  if(s.skill === "speaking"){ if(r.model_answer && r.model_answer.answer) b.push(["model", "🎤 Say the band 9 answer"]); if(arr(r.fixes).length) b.push(["fixsay", "🎤 Say my fixes the right way"]); }
  if(s.skill === "writing"){ if(r.improved && r.improved.better) b.push(["improved", "✍️ Type the band 9 paragraph"]); if(arr(r.fixes).length) b.push(["fixtype", "✍️ Type my fixes the right way"]); }
  if((s.skill === "reading" || s.skill === "listening") && arr(r.questions).some(q => !q.ok)) b.push(["retry", "🔁 Redo the questions I got wrong"]);
  if(s.skill === "listening" && arr(r.lines).length) b.push(["shadow", "🎧 Shadow the recording"]);
  if(!b.length) return "";
  return `<div class="card prac-card"><h3>Practise it now</h3><p class="small">Feedback you only read is forgotten. Use it once and it stays in your head.</p><div class="btn-row">${b.map(([k, l], i) => `<button class="btn ${i ? "ghost" : ""}" type="button" data-pkr="${k}" data-sid="${esc(s.id)}">${done[k] ? "✓ " : ""}${l}</button>`).join("")}</div></div>`;
}

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const r = e.target.closest("[data-pkr]"); if(r){ forReport(r.dataset.pkr, r.dataset.sid); return; }
  const el = e.target.closest("[data-pk]"); if(!el || !R) return;
  switch(el.dataset.pk){
    case "close": close(); break;
    case "hear": { const st = R.st; hear(st ? st.text : "", () => { if(R && R.st === st && R.listen && (R.mode === "speak" || R.mode === "shadow")) R.listen(); }); break; }
    case "peek": R.peek = true; document.querySelectorAll("#pkSent .pw.gap").forEach(x => { x.classList.remove("gap"); x.textContent = wordsOf(R.st.text)[+x.dataset.w]; }); say("Read it, then say it.", "asking", "listen"); break;
    case "skipall": R.finished = true; R.skippedAll = true; close(); break;   // leave the whole practice (opts.skipAll = button label)
    case "skip": stopRec(); R.peek = false; R.skipped = (R.skipped || 0) + 1; R.pos++; nextSpeak(); break;   // skip really skips: nothing comes back
    case "hide": startTyping(); break;
    case "thint": R.hint[R.wi] = (R.hint[R.wi] || 0) + 1; drawType(); $("pkIn").focus(); break;
    case "ans": answer(el.dataset.v); break;
    case "ansgap": answer(($("pkAns") || {}).value || ""); break;
    case "qnext": nextQuiz(); break;
  }
});

window.__practice = {start, buttonsFor, forReport, splitS, active: () => !!R};
})();
