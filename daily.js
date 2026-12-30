/* Daily English mission: Azel's academic words every day, used in speaking with Pita,
   plus one Grammar / Writing / IELTS lesson. Strict but kind: Chess stays locked until it's done,
   Pita reminds you at your free times, and a busy-day version keeps the streak alive. */
(function(){
"use strict";
const P = window.__plannerAPI; if(!P) return;
const {$, esc, put, byId, D, toast, today} = P;
const arr = x => Array.isArray(x) ? x : [];
const IE = () => window.__ielts || {};
const UI = () => window.__useIt || {};   // useit.js: "use it in a sentence", word families
const AWL = [["analysis","noun","analisis / penguraian","conduct an analysis; in-depth analysis; data analysis","Singular: analysis | Plural: analyses (irregular!)"],["category","noun","kategori / golongan","fall into a category; broad category; age category","Singular: category | Plural: categories"],["comparison","noun","perbandingan","in comparison to; draw a comparison; by comparison","Singular: comparison | Plural: comparisons"],["conclusion","noun","kesimpulan","draw a conclusion; reach a conclusion; in conclusion","Singular: conclusion | Plural: conclusions"],["consumption","noun","konsumsi / penggunaan","energy consumption; rise in consumption; fuel consumption","Uncountable — no plural"],["data","noun","data / informasi","the data shows; collect data; interpret data","Uncountable — no plural (treated as plural in formal writing)"],["decline","noun","penurunan","sharp decline; gradual decline; decline in production","Singular: decline | Plural: declines"],["distribution","noun","distribusi / penyebaran","uneven distribution; income distribution; distribution of wealth","Singular: distribution | Plural: distributions"],["evidence","noun","bukti / fakta","provide evidence; strong evidence; evidence suggests","Uncountable — no plural"],["factor","noun","faktor / unsur","key factor; contributing factor; factor in growth","Singular: factor | Plural: factors"],["figure","noun","angka / data / tokoh","the figures show; a significant figure; exact figure","Singular: figure | Plural: figures"],["fluctuation","noun","fluktuasi / naik turun","price fluctuation; minor fluctuation; fluctuation in demand","Singular: fluctuation | Plural: fluctuations"],["government","noun","pemerintah","local government; government policy; government spending","Singular: government | Plural: governments"],["graph","noun","grafik","bar graph; line graph; interpret a graph","Singular: graph | Plural: graphs"],["impact","noun","dampak / pengaruh","significant impact; have an impact on; negative impact","Singular: impact | Plural: impacts"],["increase","noun","peningkatan / kenaikan","sharp increase; increase in demand; percentage increase","Singular: increase | Plural: increases"],["issue","noun","isu / masalah","key issue; address an issue; raise an issue","Singular: issue | Plural: issues"],["majority","noun","mayoritas / sebagian besar","the vast majority; majority of people; majority opinion","Singular: majority | Plural: majorities"],["measure","noun","tindakan / ukuran","take measures; effective measures; safety measure","Singular: measure | Plural: measures"],["percentage","noun","persentase","a high percentage; the percentage of; percentage point","Singular: percentage | Plural: percentages"],["period","noun","periode / masa","over the period; time period; during this period","Singular: period | Plural: periods"],["population","noun","populasi / penduduk","growing population; total population; urban population","Singular: population | Plural: populations"],["proportion","noun","proporsi / bagian","a large proportion; in proportion to; proportion of the total","Singular: proportion | Plural: proportions"],["rate","noun","tingkat / laju","growth rate; unemployment rate; at a rapid rate","Singular: rate | Plural: rates"],["sector","noun","sektor / bidang","private sector; public sector; manufacturing sector","Singular: sector | Plural: sectors"],["society","noun","masyarakat","modern society; in society; benefit society","Singular: society | Plural: societies"],["solution","noun","solusi / penyelesaian","effective solution; find a solution; propose a solution","Singular: solution | Plural: solutions"],["source","noun","sumber","reliable source; energy source; source of income","Singular: source | Plural: sources"],["statistic","noun","statistik","official statistics; crime statistics; interpret statistics","Singular: statistic | Plural: statistics"],["trend","noun","tren / kecenderungan","upward trend; current trend; follow a trend","Singular: trend | Plural: trends"],["account for","verb","menyumbang / menjelaskan","account for the majority; account for 30%; account for the difference","Base: account | Past: accounted | Past Participle: accounted"],["achieve","verb","mencapai / meraih","achieve a goal; achieve growth; achieve results","Base: achieve | Past: achieved | Past Participle: achieved"],["analyse","verb","menganalisis","analyse the data; analyse trends; carefully analyse","Base: analyse | Past: analysed | Past Participle: analysed"],["argue","verb","berpendapat / berargumen","argue that; strongly argue; argue against","Base: argue | Past: argued | Past Participle: argued"],["attribute","verb","mengaitkan / menghubungkan","attribute to a factor; be attributed to; attribute the cause","Base: attribute | Past: attributed | Past Participle: attributed"],["compare","verb","membandingkan","compare with; compare to; compare figures","Base: compare | Past: compared | Past Participle: compared"],["consider","verb","mempertimbangkan / menganggap","consider the evidence; be considered; consider carefully","Base: consider | Past: considered | Past Participle: considered"],["constitute","verb","membentuk / merupakan","constitute the majority; constitute a problem; constitute evidence","Base: constitute | Past: constituted | Past Participle: constituted"],["decline","verb","menurun / berkurang","decline sharply; decline in number; sales declined","Base: decline | Past: declined | Past Participle: declined"],["demonstrate","verb","menunjukkan / membuktikan","demonstrate a trend; clearly demonstrate; demonstrate evidence","Base: demonstrate | Past: demonstrated | Past Participle: demonstrated"],["describe","verb","menggambarkan / mendeskripsikan","describe the graph; accurately describe; describe a trend","Base: describe | Past: described | Past Participle: described"],["fluctuate","verb","berfluktuasi / naik turun","fluctuate considerably; prices fluctuated; fluctuate between","Base: fluctuate | Past: fluctuated | Past Participle: fluctuated"],["highlight","verb","menyoroti / menekankan","highlight the issue; highlight a trend; clearly highlight","Base: highlight | Past: highlighted | Past Participle: highlighted"],["illustrate","verb","mengilustrasikan / menunjukkan","as illustrated in; illustrate a point; clearly illustrate","Base: illustrate | Past: illustrated | Past Participle: illustrated"],["implement","verb","menerapkan / melaksanakan","implement a policy; fully implement; implement measures","Base: implement | Past: implemented | Past Participle: implemented"],["increase","verb","meningkat / menambah","increase significantly; increase in value; steadily increase","Base: increase | Past: increased | Past Participle: increased"],["indicate","verb","menunjukkan / mengindikasikan","the data indicates; indicate a trend; clearly indicate","Base: indicate | Past: indicated | Past Participle: indicated"],["influence","verb","mempengaruhi","greatly influence; influence behaviour; influence policy","Base: influence | Past: influenced | Past Participle: influenced"],["lead","verb","menyebabkan / memimpin","lead to consequences; lead to growth; directly lead","Base: lead | Past: led | Past Participle: led (irregular!)"],["observe","verb","mengamati / mencatat","observe a trend; it can be observed; observe patterns","Base: observe | Past: observed | Past Participle: observed"],["propose","verb","mengusulkan / mengajukan","propose a solution; propose measures; it is proposed that","Base: propose | Past: proposed | Past Participle: proposed"],["represent","verb","mewakili / menggambarkan","represent the data; represent a percentage; accurately represent","Base: represent | Past: represented | Past Participle: represented"],["reveal","verb","mengungkapkan / menunjukkan","the data reveals; reveal a pattern; clearly reveal","Base: reveal | Past: revealed | Past Participle: revealed"],["rise","verb","naik / meningkat","rise sharply; rise steadily; rise to a peak","Base: rise | Past: rose | Past Participle: risen (irregular!)"],["suggest","verb","menyarankan / mengindikasikan","suggest that; research suggests; strongly suggest","Base: suggest | Past: suggested | Past Participle: suggested"],["summarise","verb","merangkum / menyimpulkan","summarise the key points; briefly summarise; summarise findings","Base: summarise | Past: summarised | Past Participle: summarised"],["support","verb","mendukung / menopang","support the argument; support with evidence; strongly support","Base: support | Past: supported | Past Participle: supported"],["apparent","adjective","nyata / jelas / tampak","apparent trend; it is apparent that; apparent difference","Positive: apparent | Comparative: more apparent | Superlative: most apparent"],["considerable","adjective","cukup besar / signifikan","considerable increase; considerable impact; considerable amount","Positive: considerable | Comparative: more considerable | Superlative: most considerable"],["consistent","adjective","konsisten / tetap","consistent growth; consistent pattern; remain consistent","Positive: consistent | Comparative: more consistent | Superlative: most consistent"],["dramatic","adjective","drastis / dramatis","dramatic rise; dramatic change; dramatic decline","Positive: dramatic | Comparative: more dramatic | Superlative: most dramatic"],["effective","adjective","efektif / ampuh","effective solution; highly effective; effective policy","Positive: effective | Comparative: more effective | Superlative: most effective"],["evident","adjective","jelas / nyata / terbukti","it is evident that; clearly evident; become evident","Positive: evident | Comparative: more evident | Superlative: most evident"],["gradual","adjective","bertahap / perlahan","gradual increase; gradual decline; gradual improvement","Positive: gradual | Comparative: more gradual | Superlative: most gradual"],["marginal","adjective","kecil / tidak signifikan","marginal increase; marginal difference; marginal improvement","Positive: marginal | Comparative: more marginal | Superlative: most marginal"],["notable","adjective","menonjol / patut dicatat","notable exception; notable difference; notable increase","Positive: notable | Comparative: more notable | Superlative: most notable"],["overall","adjective","secara keseluruhan / umum","overall trend; overall pattern; overall conclusion","— (absolute adjective)"],["predominant","adjective","dominan / utama","predominant factor; predominant view; predominant trend","Positive: predominant | Comparative: more predominant | Superlative: most predominant"],["rapid","adjective","cepat / pesat","rapid growth; rapid increase; rapid decline","Positive: rapid | Comparative: more rapid | Superlative: most rapid"],["relevant","adjective","relevan / berkaitan","highly relevant; relevant evidence; remain relevant","Positive: relevant | Comparative: more relevant | Superlative: most relevant"],["sharp","adjective","tajam / drastis","sharp rise; sharp decline; sharp contrast","Positive: sharp | Comparative: sharper | Superlative: sharpest"],["significant","adjective","signifikan / penting","significant increase; significant impact; highly significant","Positive: significant | Comparative: more significant | Superlative: most significant"],["slight","adjective","kecil / sedikit","slight increase; slight decline; slight improvement","Positive: slight | Comparative: slighter | Superlative: slightest"],["steady","adjective","stabil / konsisten","steady growth; steady decline; remain steady","Positive: steady | Comparative: steadier | Superlative: steadiest"],["substantial","adjective","substansial / besar","substantial increase; substantial evidence; substantial impact","Positive: substantial | Comparative: more substantial | Superlative: most substantial"],["sustainable","adjective","berkelanjutan / terjaga","sustainable development; sustainable growth; sustainable solution","Positive: sustainable | Comparative: more sustainable | Superlative: most sustainable"],["visible","adjective","terlihat / nyata","visible trend; visible impact; clearly visible","Positive: visible | Comparative: more visible | Superlative: most visible"],["approximately","adverb","kira-kira / sekitar","approximately half; approximately 30%; approximately equal",""],["considerably","adverb","secara signifikan / cukup besar","increase considerably; considerably higher; drop considerably",""],["dramatically","adverb","secara drastis / dramatis","rise dramatically; fall dramatically; change dramatically",""],["gradually","adverb","secara bertahap / perlahan","decline gradually; gradually increase; improve gradually",""],["marginally","adverb","sedikit / tipis","marginally higher; improve marginally; marginally better",""],["notably","adverb","terutama / khususnya","most notably; notably different; increase notably",""],["overall","adverb","secara keseluruhan","overall, it can be seen; perform overall; the overall trend",""],["predominantly","adverb","sebagian besar / terutama","predominantly urban; predominantly male; predominantly used",""],["rapidly","adverb","dengan cepat / pesat","grow rapidly; decline rapidly; expand rapidly",""],["relatively","adverb","relatif / agak","relatively stable; relatively small; remain relatively constant",""],["sharply","adverb","secara tajam / drastis","rise sharply; fall sharply; decline sharply",""],["significantly","adverb","secara signifikan","increase significantly; differ significantly; contribute significantly",""],["slightly","adverb","sedikit / agak","increase slightly; slightly higher; improve slightly",""],["steadily","adverb","secara stabil / konsisten","grow steadily; decline steadily; increase steadily",""],["subsequently","adverb","kemudian / selanjutnya","subsequently increased; subsequently declined; subsequently found",""],["substantially","adverb","secara substansial / besar","increase substantially; substantially higher; differ substantially",""],["according to","preposition","sesuai dengan / berdasarkan","according to the data; according to research; according to the chart",""],["although","conjunction","meskipun / walaupun","although X increased; although this is true; although evidence suggests",""],["as a result","conjunction","sebagai hasilnya / akibatnya","as a result of; as a result, X increased; directly as a result",""],["because of","preposition","karena / disebabkan oleh","because of the increase; because of this; because of rapid growth",""],["by contrast","preposition","sebaliknya / berbeda dengan","by contrast, X declined; by contrast, the rate rose; by contrast with",""],["despite","preposition","meskipun / walaupun","despite the increase; despite this; despite evidence",""],["due to","preposition","karena / akibat","due to rapid growth; due to this factor; largely due to",""],["furthermore","conjunction","selain itu / lebih lanjut","furthermore, it can be seen; furthermore, the data shows; furthermore, this suggests",""],["however","conjunction","namun / akan tetapi","however, the data shows; however, this is not; however, it is clear",""],["in addition","conjunction","selain itu / tambahan","in addition to this; in addition, the graph shows; in addition, it can be seen",""],["in comparison","preposition","dibandingkan / dalam perbandingan","in comparison to; in comparison with; by comparison",""],["in contrast","preposition","berbeda dengan / sebaliknya","in contrast to; in contrast with; in stark contrast",""],["moreover","conjunction","selain itu / terlebih lagi","moreover, the data suggests; moreover, it is clear; moreover, this indicates",""],["nevertheless","conjunction","namun demikian / meskipun begitu","nevertheless, the trend; nevertheless, it is important; nevertheless, evidence shows",""],["on the other hand","conjunction","di sisi lain / sebaliknya","on the other hand, X increased; on the other hand, this may suggest",""],["therefore","conjunction","oleh karena itu / maka","therefore, it can be concluded; therefore, the data shows; therefore, this suggests",""],["whereas","conjunction","sedangkan / sementara","whereas X increased; whereas the data shows; whereas this suggests",""],["with regard to","preposition","mengenai / berkaitan dengan","with regard to the data; with regard to this issue; with regard to Task 1",""]];

/* ---------- the word list (111 words from Azel's spreadsheet) ---------- */
const ENTRIES = {};   // word -> {word, types:[], ids:[], cols:[], forms:""}
AWL.forEach(([w, t, idm, col, forms]) => {
  const k = w.toLowerCase(), e = ENTRIES[k] || (ENTRIES[k] = {word:w, types:[], ids:[], cols:[], forms:""});
  e.types.push(t); e.ids.push(idm); col.split(/;\s*/).filter(Boolean).forEach(c => { if(!e.cols.includes(c)) e.cols.push(c); }); if(forms && !e.forms) e.forms = forms;
});
// mix the word classes: noun, verb, adjective, adverb, linking word, noun, verb…
const ORDER = (() => { const by = {}; Object.values(ENTRIES).forEach(e => (by[e.types[0]] = by[e.types[0]] || []).push(e));
  const out = [];
  const lk = (by.conjunction || []).concat(by.preposition || []);
  const g = [by.noun || [], by.verb || [], by.adjective || [], by.adverb || [], lk];
  for(let i = 0; out.length < Object.keys(ENTRIES).length; i++) g.forEach(x => { if(x[i]) out.push(x[i]); });
  return out; })();
const wid = w => "w_" + String(w).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").slice(0, 60);
const isLearned = e => !!byId("vocab", wid(e.word));
function verbForms(e){ const m = {}; String(e.forms).split("|").forEach(p => { const [k, v] = p.split(":").map(s => (s||"").trim()); if(v) m[k.toLowerCase()] = v.replace(/\s*\(.*\)$/, ""); }); return m; }
function cardFor(e){
  const vf = verbForms(e);
  const c = {word:e.word, level:"Academic", senses: e.types.map((t, i) => ({pos:t, meaning:e.ids[i] || e.ids[0], meaning_id:"", example: e.cols.find(x => x.toLowerCase().includes(e.word.split(" ")[0].toLowerCase())) || e.cols[0] || ""})), collocations: e.cols.slice(0, 6), _academic:true};
  if(vf.past) c.forms = {verb:{base: vf.base || e.word, past: vf.past, past_participle: vf["past participle"] || vf.past}};
  return c;
}
// every written form of a word that counts as "using" it (trend → trends, decline → declined/declining, lead → led…)
function formsRe(e){
  const vf = verbForms(e), extra = Object.keys(vf).filter(k => !/^(base|singular|positive)$/.test(k)).map(k => vf[k]).filter(x => x && !/[—\s]/.test(x.trim())).map(x => x.toLowerCase().trim());
  const toks = e.word.toLowerCase().split(/\s+/);
  const stem = t => { const b = t.replace(/e$/, ""); return `(?:${t}|${t}s|${t}es|${b}ed|${t}d|${b}ing|${t.replace(/y$/,"i")}es|${t.replace(/y$/,"i")}ed|${t}ly|${t.replace(/(?:al|le)$/,"")}ly)`; };
  const parts = toks.map((t, i) => i === 0 ? `(?:${[stem(t)].concat(extra.map(x => x.split(" ")[0])).join("|")})` : t);
  return new RegExp(`\\b${parts.join("\\s+")}\\b`, "i");
}

/* ---------- settings, log and status ---------- */
const settings = () => Object.assign({perDay:3, busyPerDay:2, speakN:3, times:["16:30","19:30","21:15"], lockChess:true, rotate:["grammar","writing","ielts"]}, byId("prefs","daily") || {});
const saveSettings = p => put("prefs", Object.assign({}, byId("prefs","daily") || {}, p, {id:"daily"}));
const logOf = d => byId("daily", d) || {id:d};
// v37: merge writes only. A full write before the "daily" docs had loaded used to wipe the day's progress on app open.
const saveLog = (d, p) => P.patch ? P.patch("daily", d, p) : put("daily", Object.assign({}, logOf(d), p, {id:d}));
const ready = () => D.mode === "local" || (D.mode === "db" && !!(D.loaded && D.loaded.daily && D.loaded.vocab && D.loaded.prefs));
const ymd = P.ymd;
function addDays(d, n){ const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return ymd(x); }
function lessonOf(d){ const r = settings().rotate, n = Math.floor(new Date(d + "T12:00:00").getTime() / 864e5); return r[((n % r.length) + r.length) % r.length]; }
const LESSON = {grammar:{label:"Grammar", view:"grammar", what:"Finish 1 Grammar lesson"}, writing:{label:"Writing", view:"writing", what:"Finish 1 Academic Writing lesson"}, ielts:{label:"IELTS", view:"ielts", what:"Do 1 IELTS practice (any part)"}, math:{label:"Math", view:"math", what:"Finish 1 Math lesson"}};
function lessonDone(d, kind){
  if(kind === "ielts"){ const t0 = new Date(d + "T00:00:00").getTime(); return arr(D.cols.ielts).some(x => (x.ts || 0) >= t0 && (x.ts || 0) < t0 + 864e5); }
  const L = byId("learn", kind); return !!(L && L.days && L.days[d] > 0);
}
const dueWords = () => arr(D.cols.vocab).filter(w => !w.due || w.due <= today());
function todaysWords(){
  const d = today(), lg = logOf(d), n = lg.busy ? settings().busyPerDay : settings().perDay;
  if(arr(lg.newWords).length > n && !lg.learned && !lg.learnSave && ready()) lg.newWords = arr(lg.newWords).slice(0, n);   // fewer words a day since v54: the rest comes tomorrow
  if(arr(lg.newWords).length >= n || (lg.newWords && lg.learned)) return arr(lg.newWords).map(w => ENTRIES[w.toLowerCase()]).filter(Boolean);
  const have = arr(lg.newWords).map(w => ENTRIES[w.toLowerCase()]).filter(Boolean);
  const next = ORDER.filter(e => !isLearned(e) && !have.includes(e)).slice(0, n - have.length);
  const list = have.concat(next);
  if(next.length && ready()) saveLog(d, {newWords: list.map(e => e.word)});   // only when something changed: saving draws the page again, and that calls this function again
  return list;
}
function status(d){
  d = d || today();
  const lg = logOf(d), s = settings(), busy = !!lg.busy, kind = lessonOf(d);
  const words = d === today() ? todaysWords() : arr(lg.newWords).map(w => ENTRIES[w.toLowerCase()]).filter(Boolean);
  // also count words already in Vocab (learned today), so a lost "learned" flag can't undo her work
  const learned = !!lg.learned || (words.length === 0) || (d === today() && words.every(isLearned));
  const seenToday = arr(D.cols.vocab).filter(w => w.seen === d).length, due = d === today() ? dueWords().length : 0;
  // a short review: 5 words (3 on a busy day), the rest waits for tomorrow (see reviewPlan in vocab.js)
  const plan = d === today() && window.__vocabTools && window.__vocabTools.reviewPlan ? window.__vocabTools.reviewPlan() : {left:due};
  const review = !!lg.review || plan.left === 0 || seenToday >= 8, revLeft = review ? 0 : plan.left;
  const speakNeed = busy ? 1 : s.speakN, speak = Math.min(speakNeed, lg.speak || 0);
  const lesson = busy || lessonDone(d, kind) || !!lg.done || !!(UI().endingToday && UI().endingToday(d));   // a Word endings lesson counts too
  const parts = [learned, review, speak >= speakNeed, lesson];
  const done = parts.every(Boolean);
  return {lg, busy, kind, words, learned, review, revLeft, due, seenToday, speak, speakNeed, lesson, done, count: parts.filter(Boolean).length};
}
function streak(){
  let n = 0, d = today();
  if(!status(d).done && !logOf(d).done) d = addDays(d, -1);
  for(let i = 0; i < 400; i++){ const lg = logOf(d); if(lg.done) { n++; d = addDays(d, -1); } else break; }
  return n;
}
const academicLearned = () => ORDER.filter(isLearned).length;

/* ---------- Today card + Vocab banner + Chess lock ---------- */
function render(){
  const st = status(), d = today();
  if(st.done && !st.lg.done && ready()) saveLog(d, {done:true});
  const k = streak(), yMissed = !logOf(addDays(d, -1)).done && Object.keys(byId("daily", addDays(d, -2)) || {}).length > 0;
  const card = $("dailyCard");
  if(card){
    card.classList.toggle("dm-done", st.done);
    card.innerHTML = st.done
      ? `<div class="dm-head"><div><div class="label">Today's English</div><b>Mission done ✓</b> <span class="small">🔥 ${k} day${k===1?"":"s"} · ${academicLearned()}/${ORDER.length} academic words</span></div><button class="btn ghost small" type="button" data-dm="open">Practise more</button></div>`
      : `<div class="dm-head"><div class="pita-wrap small-pita dm-pita" id="dmPita"></div><div style="min-width:0;flex:1"><div class="label">Today's English · must do</div><h3 style="margin:2px 0">${st.count}/4 done${k ? ` · 🔥 ${k}` : ""}</h3>
          ${yMissed ? `<p class="small neg">Yesterday was missed. Never miss twice: today is the day that counts.</p>` : `<p class="small">${st.busy ? "Busy-day version: small, but it keeps your streak." : "About 25 minutes. Chess unlocks when it's done."}</p>`}</div></div>
        <div class="dm-list">${taskRows(st)}</div>
        <div class="btn-row"><button class="btn" type="button" data-dm="go">${st.count ? "Continue" : "Start my mission"}</button>${st.busy ? "" : `<button class="btn ghost small" type="button" data-dm="busy">Busy day (smaller)</button>`}</div>`;
    const pe = $("dmPita"); if(pe && window.Pita && !pe.childElementCount) window.Pita.create(pe, {mood: yMissed ? "strict" : st.count ? "happy" : "asking"});
  }
  const vb = ensureVocabBanner();
  if(vb) vb.innerHTML = `<div class="dm-head"><div style="min-width:0;flex:1"><div class="label">Academic words · must know by heart</div><b>${academicLearned()} / ${ORDER.length}</b> learned <span class="small">(${st.learned ? "today's words done ✓" : `${st.words.length} new today`})</span>
      <div class="lbar"><i style="width:${Math.round(academicLearned()/ORDER.length*100)}%"></i></div></div></div>
    <div class="btn-row"><button class="btn small" type="button" data-dm="learn">${st.learned ? "Learn more words" : "Learn today's words"}</button><button class="btn ghost small" type="button" data-dm="speak">🎤 Use them with Pita</button><button class="btn ghost small" type="button" data-dm="list">See all ${ORDER.length}</button></div>`;
  const dot = $("dailyDot"); if(dot) dot.hidden = st.done;
  const ch = $("tab-chess"); if(ch) ch.classList.toggle("dm-locked", settings().lockChess && !st.done);
}
function taskRows(st){
  const L = LESSON[st.kind] || LESSON.grammar;
  const row = (ok, icon, title, sub, act) => `<button class="dm-task ${ok ? "ok" : ""}" type="button" data-dm="${act}"><span class="dm-ic">${ok ? "✓" : icon}</span><span style="min-width:0"><b>${title}</b><span class="small">${sub}</span></span></button>`;
  return row(st.learned, "📚", `Learn and use ${st.words.length} new word${st.words.length===1?"":"s"}`, st.words.map(e => e.word).join(", ") || "All 111 learned! Keep reviewing.", "learn")
    + row(st.review, "🔁", "Review your words", st.review ? "Done for today" : `${st.revLeft} word${st.revLeft===1?"":"s"} today: use them, then a short quiz`, "review")
    + row(st.speak >= st.speakNeed, "🎤", `Speak with Pita: use your words`, `${st.speak}/${st.speakNeed} answers`, "speak")
    + (st.busy ? "" : row(st.lesson, "✏️", L.what, `Today: ${L.label}. A Word endings lesson (in Vocab) counts too.`, "lesson"));
}
function ensureVocabBanner(){
  let b = $("dailyVocab"); if(b) return b;
  const f = $("vcForm"); if(!f) return null;
  b = document.createElement("div"); b.className = "card dm-vocab"; b.id = "dailyVocab"; f.parentNode.insertBefore(b, f); return b;
}
document.addEventListener("click", e => {
  const t = e.target.closest("#tab-chess");
  if(t && settings().lockChess && !status().done){
    e.preventDefault(); e.stopImmediatePropagation();
    P.show("today");
    const st = status();
    toast(`🔒 Chess unlocks after today's English mission (${st.count}/4 done).`);
    if(window.__pitaPop) window.__pitaPop({title:"Chess is waiting 🔒", text:`Finish today's English first: ${4 - st.count} step${4 - st.count === 1 ? "" : "s"} left. You can do it!`, mood:"strict", soft:true, go: () => next()});
  }
}, true);

/* ---------- reminders at your free times ---------- */
function remind(){
  const st = status(); if(st.done) return;
  const now = new Date(), hm = String(now.getHours()).padStart(2,"0") + ":" + String(now.getMinutes()).padStart(2,"0");
  const key = "azel-daily-reminded-" + today(); let sent = []; try{ sent = JSON.parse(localStorage.getItem(key) || "[]"); }catch(e){}
  const due = settings().times.filter(t => t <= hm && !sent.includes(t)).pop();
  if(!due) return;
  sent = settings().times.filter(t => t <= hm); try{ localStorage.setItem(key, JSON.stringify(sent)); }catch(e){}
  const left = 4 - st.count;
  if(window.__pitaPop) window.__pitaPop({title: st.count ? `${left} step${left===1?"":"s"} left today 📚` : "English time! 📚", text: st.count ? "Finish your mission now, while you're free." : `Today's words: ${st.words.map(e => e.word).slice(0,5).join(", ")}. About 25 minutes.`, mood:"asking", go: () => next()});
  else toast("English time! Open your mission on Today.");
}
setInterval(() => { if(!document.hidden) remind(); }, 60000);
document.addEventListener("visibilitychange", () => { if(!document.hidden) setTimeout(remind, 1500); });

/* ---------- runner (overlay) ---------- */
let R = null, rp = null;
function overlay(html){ const o = $("dailyRun"); o.classList.remove("closing"); o.hidden = false; $("dailyRunIn").innerHTML = html; o.scrollTop = 0; }
function closeRun(){ stopRec(); if(UI().stop) UI().stop(); try{ speechSynthesis.cancel(); }catch(e){} R = null; rp = null; const o = $("dailyRun"); if(o.hidden) return; o.classList.add("closing"); setTimeout(() => { o.classList.remove("closing"); o.hidden = true; $("dailyRunIn").innerHTML = ""; }, 220); render(); }
function shell(title, sub){
  overlay(`<div class="lrun-top"><button class="lx" type="button" data-dm="close" aria-label="Close">✕</button><div class="lprog"><i id="dmBar"></i></div><span class="small muted" id="dmCnt"></span></div>
    <div class="prhead"><b>${esc(title)}</b><span class="small muted">${esc(sub)}</span></div>
    <div class="lq-pita"><div class="pita-wrap small-pita" id="dmRP"></div><div class="bubble tutor lq-say" id="dmSay"></div></div><div id="dmQ"></div>`);
  rp = window.Pita && $("dmRP") ? window.Pita.create($("dmRP"), {mood:"happy"}) : null;
}
function say(t, mood, state){ const b = $("dmSay"); if(b) b.textContent = t; if(rp){ if(mood) rp.mood(mood); rp.state(state || "idle"); } }
function bar(a, b){ const x = $("dmBar"); if(x) x.style.width = Math.round(a / Math.max(1, b) * 100) + "%"; const c = $("dmCnt"); if(c) c.textContent = `${Math.min(a + 1, b)}/${b}`; }
function hearText(t){ if(rp) rp.state("speak"); const done = () => { if(rp) rp.state("idle"); }; if(IE().speak) try{ IE().speak(t, "female", done); }catch(e){ done(); } else done(); }
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const norm = s => String(s || "").toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' %]+/g, " ").replace(/\s+/g, " ").trim();

// what to do next, in order
function next(){
  const st = status();
  if(!st.learned) return startLearn(false);
  if(!st.review){ closeRun(); P.show("vocab"); setTimeout(() => { if(window.__vocabTools && window.__vocabTools.startReview) window.__vocabTools.startReview(); }, 350); return; }
  if(st.speak < st.speakNeed) return startSpeak();
  if(!st.lesson){ const L = LESSON[st.kind]; closeRun(); P.show(L.view); toast(`${L.what}. Pita ticks it by herself.`); return; }
  closeRun(); toast("Mission done ✓ See you tomorrow!");
}

/* ---------- 1. learn the new words (strict: every word right before you go on) ---------- */
/* progress is saved after every step (daily doc field "learnSave"), so an app update or closing the app never loses it */
const entryOf = w => ENTRIES[String(w || "").toLowerCase()];
function saveLearn(){
  if(!R || R.mode !== "learn") return;
  const q = R.phase === "quiz" ? R.queue.map(it => ({w:it.e.word, kind:it.kind, col:it.col || "", sent:it.sent || ""})) : null;
  saveLog(today(), {learnSave:{more:!!R.more, words:R.words.map(e => e.word), phase:R.phase, i:R.i, queue:q, total:R.total || 0, okN:R.okN || 0, miss:R.miss || {}, mine:Object.keys(R.mine || {}).map(w => ({w, t:R.mine[w]})), at:Date.now()}});
}
function clearLearn(){ if(logOf(today()).learnSave) saveLog(today(), {learnSave:null}); }
function startLearn(more, fresh){
  const sv = logOf(today()).learnSave;
  if(sv && !fresh && !!sv.more === !!more){
    const words = (sv.words || []).map(entryOf).filter(Boolean);
    if(words.length){
      R = {mode:"learn", more:!!more, words, i:0, phase:"resume", sv};
      shell("New academic words", `${words.length} word${words.length===1?"":"s"} · see it, use it, keep it`);
      const where = sv.phase === "quiz" ? `Test: ${sv.okN} of ${sv.total} done` : `Word ${Math.min(sv.i + 1, words.length)} of ${words.length}`;
      $("dmQ").innerHTML = `<div class="lend"><h2>Welcome back!</h2><p>You stopped here: <b>${esc(where)}</b>.</p><p class="small">${esc(words.map(e => e.word).join(", "))}</p>
        <div class="btn-row"><button class="btn" type="button" data-dm="resume">▶ Continue</button><button class="btn ghost" type="button" data-dm="restart">↺ Start these words again</button></div></div>`;
      say("I saved your place. Continue, or start again?", "happy");
      return;
    }
  }
  let words = todaysWords();
  if(more || !words.length || logOf(today()).learned){ words = ORDER.filter(e => !isLearned(e)).slice(0, settings().perDay); if(!words.length){ toast("You've learned all 111. Keep reviewing!"); return; } }
  if(fresh && sv && sv.words && sv.words.length && !!sv.more === !!more){ const again = sv.words.map(entryOf).filter(Boolean); if(again.length) words = again; }
  R = {mode:"learn", more, words, i:0, phase:"intro", mine:{}};
  shell("New academic words", `${words.length} word${words.length===1?"":"s"} · see it, use it, keep it`);
  prepUse(); introCard(); saveLearn();
}
// one AI call for all words of today, while she reads the first card
function prepUse(){ R.prep = UI().prepare ? UI().prepare(R.words.map(e => ({word:e.word.toLowerCase(), card:cardFor(e)}))) : null; R.ready = false; }
function resumeLearn(){
  const sv = R.sv;
  R.mine = {}; arr(sv.mine).forEach(x => { if(x && x.w) R.mine[x.w] = x.t; });
  prepUse();
  if(sv.phase === "quiz" && sv.queue && sv.queue.length){
    R.phase = "quiz"; R.total = sv.total; R.okN = sv.okN; R.miss = sv.miss || {};
    R.queue = sv.queue.map(x => ({e:entryOf(x.w), kind:x.kind, col:x.col || undefined, sent:x.sent || undefined})).filter(x => x.e);
    say("Back to the test. Let's go!", "strict"); quizQ();
  } else { R.phase = "intro"; R.i = Math.min(sv.i || 0, R.words.length - 1); introCard(); }
}
function introCard(){
  const e = R.words[R.i]; R.sub = "card"; bar(R.i * 2, R.words.length * 3);
  const vf = verbForms(e), fam = UI().familyHtml ? UI().familyHtml(e.word, cardFor(e)) : "";
  $("dmQ").innerHTML = `<div class="lq dm-word"><div class="label">Word ${R.i + 1} of ${R.words.length}</div><div class="dm-big">${esc(e.word)}</div><div>${e.types.map(t => `<span class="tag">${esc(t)}</span>`).join(" ")}</div>
    <div class="vid">🇮🇩 ${esc(e.ids.join(" · "))}</div>
    <div class="small"><b>Say it like this:</b></div><div class="vchips">${e.cols.map(c => `<button class="vchip" type="button" data-dm="hear" data-t="${esc(c)}">${esc(c)}</button>`).join("")}</div>
    ${fam ? `<div class="small"><b>Word family</b> (look at the endings):</div>${fam}` : ""}
    ${vf.past ? `<div class="small"><b>Forms:</b> ${esc(e.word)} · ${esc(vf.past)} · ${esc(vf["past participle"] || vf.past)}</div>` : vf.positive ? (/^more/.test(vf.comparative || "more") ? "" : `<div class="small"><b>Forms:</b> ${esc(e.word)} · ${esc(vf.comparative)} · ${esc(vf.superlative || "")}</div>`) : e.forms ? `<div class="small"><b>Forms:</b> ${esc(e.forms)}</div>` : ""}
    <div class="btn-row"><button class="btn ghost small" type="button" data-dm="hear" data-t="${esc(e.word + ". " + e.cols.slice(0, 2).join(". "))}">🔊 Hear it</button><button class="btn" type="button" data-dm="introNext">${UI().task ? "✍️ Now use it" : "Got it, next"}</button></div></div>`;
  say(R.i ? pick(["Next one. Read it out loud once.", "Say the phrases out loud, it helps.", "Look at how it's used."]) : "Read the word and its phrases out loud. Then you use it right away.", "happy");
}
// use the word at once, in a sentence about her own life (she can skip it: then it comes back in the review)
function useWord(){
  const e = R.words[R.i]; R.sub = "use"; bar(R.i * 2 + 1, R.words.length * 3);
  if(!UI().task){ afterUse({skip:true}); return; }
  const go = () => { if(!R || R.mode !== "learn" || R.sub !== "use" || R.words[R.i] !== e || !$("dmQ")) return;
    UI().task($("dmQ"), {word:e.word.toLowerCase(), card:cardFor(e), level:1, kicker:`Your turn · word ${R.i + 1} of ${R.words.length}`, nextLabel:R.i + 1 < R.words.length ? "Next word" : "Short test", say, onDone:afterUse}); $("dailyRun").scrollTop = 0; };
  if(R.ready){ go(); return; }
  $("dmQ").innerHTML = `<p class="small">Pita is thinking of a question for you…</p>`; say("One second…", "thinking", "think");
  UI().wait(R.prep, 6000).then(() => { if(R) R.ready = true; go(); });
}
function afterUse(r){
  if(!R || R.mode !== "learn") return;
  const e = R.words[R.i]; if(r && r.used && r.sentence) R.mine[e.word] = r.sentence;
  R.i++;
  if(R.i < R.words.length) introCard(); else { buildQuiz(); quizQ(); say("Now a short test. One word is missing, and the first letter helps you.", "strict"); }
  saveLearn(); const o = $("dailyRun"); if(o) o.scrollTop = 0;
}
function buildQuiz(){
  const q = [];
  R.words.forEach(e => {
    const s = R.mine[e.word], g = s && UI().gapOf ? UI().gapOf(e.word.toLowerCase(), s, cardFor(e)) : null;
    const c = e.cols.find(x => x.toLowerCase().includes(e.word.toLowerCase()));
    if(g) q.push({e, kind:"mine", sent:s}); else if(c) q.push({e, kind:"col", col:c}); else q.push({e, kind:"meaning"});
  });
  R.queue = shuffle(q); R.total = R.queue.length; R.okN = 0; R.phase = "quiz"; R.miss = {};
}
function quizQ(){
  if(!R.queue.length){ finishLearn(); return; }
  const it = R.queue[0], e = it.e, w = e.word.toLowerCase(); R.cur = it; R.tries = 0;
  bar(R.words.length * 2 + R.okN, R.words.length * 2 + R.total);
  const g = UI().gapOf && it.kind !== "meaning" ? UI().gapOf(w, it.sent || it.col || "", cardFor(e)) : null;
  it.want = g ? g.form : w;
  const id = `<div class="vid">🇮🇩 ${esc(e.ids[0])} <span class="tag">${esc(e.types.join(" / "))}</span></div>`;
  const prompt = g ? `${it.kind === "mine" ? "Your own sentence! Which word is missing?" : "Complete the phrase:"}<div class="dm-big2">${g.html}</div>${id}`
    : `Which word means:<div class="dm-big2">🇮🇩 ${esc(e.ids[0])}</div><div class="small">It starts with <b>“${esc(w[0])}”</b>. <span class="tag">${esc(e.types.join(" / "))}</span></div>`;
  $("dmQ").innerHTML = `<div class="lq"><div class="label">${R.okN + 1} of ${R.total}</div><div>${prompt}</div>
    <input class="in prtype" id="dmIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Type the word">
    <div class="btn-row"><button class="btn" type="button" data-dm="check">Check</button><button class="btn ghost small" type="button" data-dm="qhint">Hint</button></div><div id="dmFb"></div></div>`;
  const inp = $("dmIn"); inp.addEventListener("keydown", ev => { if(ev.key === "Enter"){ ev.preventDefault(); checkQ(); } });
  setTimeout(() => inp.focus(), 60);
}
function checkQ(){
  const it = R.cur, e = it.e, v = norm($("dmIn").value), want = norm(it.want || e.word), base = norm(e.word);
  if(!v) return;
  if(v === want || v === base || v === "to " + base){
    R.queue.shift(); R.okN++; saveLearn();
    $("dmFb").innerHTML = `<p class="lfb ok">✓ ${esc(want)}${it.sent || it.col ? ` · “${esc(it.sent || it.col)}”` : ""}</p>`;
    say(R.tries ? "Yes! Now it sticks better." : pick(["Correct!", "Yes!", "Perfect.", "You got it."]), "happy");
    setTimeout(quizQ, 750); return;
  }
  R.tries++; R.miss[e.word] = true;
  const inp = $("dmIn"); inp.classList.remove("shake"); void inp.offsetWidth; inp.classList.add("shake");
  if(R.tries >= 2){
    $("dmFb").innerHTML = `<p class="lfb no">It's <b>${esc(want)}</b>. Type it once now. It comes back later.</p>`;
    R.queue.push(Object.assign({}, it)); saveLearn(); say(`It's “${want}”. Type it, and you'll see it again at the end.`, "strict");
    inp.value = ""; inp.placeholder = want; R.tries = -99;   // next check of the right word moves on
    return;
  }
  $("dmFb").innerHTML = `<p class="lfb no">Not yet. It starts with “${esc(want.slice(0, 2))}”.</p>`;
  say("Close your eyes for a second and picture the card.", "asking");
}
function finishLearn(){
  const d = today(), said = [];
  R.words.forEach(e => {
    const id = wid(e.word), old = byId("vocab", id), t = R.mine[e.word], mine = t ? [{t, d}] : [];
    if(t) said.push(t);
    // used already: step 1 of the review ladder (see vocab.js); skipped: it asks for a sentence next time
    if(!old) put("vocab", {id, word:e.word.toLowerCase(), card:cardFor(e), src:"academic", box:1, due:addDays(d, t ? 2 : 1), right:1, wrong:R.miss[e.word] ? 1 : 0, lad:t ? 1 : 0, uses:t ? 1 : 0, mine, addedAt:Date.now(), seen:d});
    else if(t) P.patch("vocab", id, {uses:(old.uses || 0) + 1, lad:Math.max(1, old.lad || 0), mine:mine.concat(arr(old.mine)).slice(0, 5), seen:d});
  });
  if(!R.more) saveLog(d, {learned:true, newWords: R.words.map(e => e.word), learnSave:null}); else clearLearn();
  bar(1, 1);
  const n = R.words.length;
  $("dmQ").innerHTML = `<div class="lend"><h2>${n} new word${n === 1 ? "" : "s"} ✓</h2><p>${esc(R.words.map(e => e.word).join(", "))}</p>
    ${said.length ? `<div class="vq-mine">${said.map(t => `<p>“${esc(t)}”</p>`).join("")}</div><p class="small">You didn't only learn ${n === 1 ? "it" : "them"}, you used ${said.length === n ? (n === 1 ? "it" : "them") : said.length + " of them"}.</p>` : `<p class="small">They come back in your review, and then you use them in a sentence.</p>`}
    <div class="btn-row"><button class="btn" type="button" data-dm="speak">🎤 Use them with Pita</button><button class="btn ghost" type="button" data-dm="close">Later</button></div></div>`;
  say(said.length ? "That's how a word becomes yours. Now let's talk!" : "Learned! But a word you never use is a word you forget. Let's talk.", "love");
}

/* ---------- 3. speak with Pita: questions you answer WITH the word ---------- */
// common topics of the real IELTS Speaking test (British Council / IDP style), not tailored to her studies or job
const TOPICS = ["hometowns", "homes and housing", "friends", "family", "hobbies", "music", "reading", "sports and exercise", "food and cooking", "shopping", "clothes and fashion", "weather and seasons", "holidays and travel", "transport", "mobile phones", "the internet", "social media", "films and TV", "art", "parks and nature", "the environment", "festivals and celebrations", "gifts", "neighbours", "children and education", "health", "advertising", "public places", "noise", "time management", "keeping in touch", "helping others", "learning new skills", "old buildings", "pets and animals", "photography", "tourism and tourists", "beaches and islands", "the sea and water sports", "outdoor activities", "work or studies", "your job or your subject", "a place you visited", "a skill you learned"];
function fallbackQ(e){
  const t = pick(TOPICS);
  const q = pick([`Let's talk about ${t}. How has this changed in your country in recent years?`,
    `Let's talk about ${t}. Why do you think it matters to people today?`,
    `Let's talk about ${t}. Do you think young people and older people see it differently? Why?`,
    `Let's talk about ${t}. How might it be different in the future?`,
    `Let's talk about ${t}. What are the good and bad sides of it, in your opinion?`]);
  return {q, word:e.word, part:3};
}
async function startSpeak(){
  const st = status(), need = Math.max(1, st.speakNeed - st.speak) || settings().speakN;
  const pool = todaysWords().concat(shuffle(ORDER.filter(isLearned))).filter((e, i, a) => e && a.indexOf(e) === i);
  const targets = (pool.length ? pool : ORDER.slice(0, 5)).slice(0, need);
  R = {mode:"speak", targets, qs:[], i:0, doneN:0};
  shell("Speak with Pita", "Answer out loud and use the word");
  $("dmQ").innerHTML = `<p class="small">Pita is thinking of questions…</p>`; say("Let me think of good questions for your words…", "thinking", "think");
  let qs = targets.map(fallbackQ);
  try{
    if(IE().ai && IE().prefs && IE().prefs().key){
      const tps = shuffle(TOPICS.slice()).slice(0, targets.length);
      const r = await IE().ai(`You are Pita, an IELTS Speaking examiner and tutor. You ask questions exactly like the real IELTS Speaking test (British Council / IDP): Part 1 everyday personal questions and Part 3 general discussion questions about society. Return only JSON.`,
        [{text:`For each word below, write ONE real-style IELTS Speaking question on the given everyday topic. Rules:
- Sound exactly like a real IELTS examiner. Questions about work or studies are fine in the real test's personal way (\"What do you study?\", \"Why did you choose it?\", \"Do you enjoy your work?\", \"What would you change about it?\"), and travel, tourism, beaches, islands and sports are normal IELTS topics. NEVER ask about the content of an academic subject (theories, formulas, how economists analyse markets): that is a university exam, not IELTS.
- Do not put the target word in the question and do not tell her to use it.
- Academic words (e.g. analysis, approximately, although, significant) fit best in Part 3 discussion questions ("Why do you think…?", "How has … changed…?", "Do you agree that…?"); simple everyday words can be Part 1.
- A good band 8-9 answer should be able to use the word naturally.
Words and topics: ${targets.map((e, k) => `${e.word} (${e.types[0]}: ${e.cols.slice(0,2).join("; ")}) → topic: ${tps[k]}`).join(" | ")}.
JSON {"questions":[{"word": string, "part": 1 or 3, "q": "the question", "starter": "a short natural sentence starter for her answer that uses the word"}]}`}], {temp:0.8});
      const got = arr(r.questions).filter(x => x && x.q && x.word);
      if(got.length) qs = targets.map(e => { const g = got.find(x => norm(x.word) === norm(e.word)); return g ? {q:String(g.q), word:e.word, part:+g.part || 0, starter:String(g.starter || "")} : fallbackQ(e); });
    }
  }catch(err){}
  if(!R || R.mode !== "speak") return;
  R.qs = qs; speakQ();
}
function speakQ(){
  if(R.i >= R.qs.length){ finishSpeak(); return; }
  const q = R.qs[R.i], e = ENTRIES[q.word.toLowerCase()]; R.cur = q; R.e = e; R.tries = 0; R.peek = "";
  bar(R.i, R.qs.length);
  $("dmQ").innerHTML = `<div class="lq"><div class="label">Question ${R.i + 1} of ${R.qs.length}${q.part ? ` · IELTS Part ${q.part}` : ""}</div><div class="dm-q">${esc(q.q)}</div>
    <div class="small muted">👆 Don't know a word? Tap it.</div>
    <div class="small">Must use: <span class="vchip dm-must">${esc(e.word)}</span> <span class="vid">🇮🇩 ${esc(e.ids[0])}</span></div>
    ${q.starter ? `<details class="small"><summary>Need a start?</summary>“${esc(q.starter)}”</details>` : ""}
    <textarea class="in dm-ans" id="dmAns" rows="4" placeholder="Tap 🎤 and answer out loud (2–3 sentences), or type here"></textarea>
    <div class="btn-row">${SR ? `<button class="btn" type="button" data-dm="mic" id="dmMic">🎤 Answer out loud</button>` : ""}<button class="btn ${SR ? "ghost" : ""}" type="button" data-dm="judge">Check my answer</button><button class="btn ghost small" type="button" data-dm="hear" data-t="${esc(q.q)}">🔊 Hear again</button></div><div id="dmFb"></div></div>`;
  say(q.q, "asking"); hearText(q.q);
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, recOn = false;
function toggleRec(){
  if(recOn){ stopRec(); return; }
  try{ speechSynthesis.cancel(); }catch(e){}
  const ta = $("dmAns"), base = ta.value ? ta.value.trim() + " " : "";
  try{
    rec = new SR(); rec.lang = (byId("prefs","present") || {}).accent || "en-US"; rec.continuous = true; rec.interimResults = true;
    let fin = "";
    rec.onresult = ev => { let inter = ""; for(let i = ev.resultIndex; i < ev.results.length; i++){ const r = ev.results[i]; if(r.isFinal) fin += r[0].transcript + " "; else inter += r[0].transcript; } ta.value = (base + fin + inter).trim(); };
    rec.onend = () => { recOn = false; const b = $("dmMic"); if(b) b.textContent = "🎤 Answer out loud"; if(rp) rp.state("idle"); };
    rec.onerror = ev => { if(ev.error === "not-allowed" || ev.error === "service-not-allowed") toast("The mic isn't allowed here. Type your answer instead."); };
    rec.start(); recOn = true; const b = $("dmMic"); if(b) b.textContent = "■ Stop"; if(rp) rp.state("listen");
  }catch(e){ toast("Speech isn't available here. Type your answer instead."); }
}
function stopRec(){ try{ if(rec) rec.stop(); }catch(e){} recOn = false; }
async function judge(){
  stopRec();
  const ans = ($("dmAns").value || "").trim(), e = R.e, fb = $("dmFb");
  if(ans.split(/\s+/).length < 5){ fb.innerHTML = `<p class="lfb no">Say a bit more: at least one full sentence.</p>`; say("One full sentence at least, please.", "strict"); return; }
  if(!formsRe(e).test(ans)){
    R.tries++;
    fb.innerHTML = `<p class="lfb no">You didn't use <b>${esc(e.word)}</b> yet. Try again: ${esc(e.cols[0] || e.word)}…</p>`;
    say(`I didn't hear “${e.word}”. Say it again and use it.`, "strict"); return;
  }
  let ok = true, html = `<p class="lfb ok">✓ You used <b>${esc(e.word)}</b>.</p>`, band9 = "", grHtml = "";
  try{
    if(IE().ai && IE().prefs && IE().prefs().key){
      fb.innerHTML = `<p class="small">Pita is checking your answer…</p>`; say("Checking your words and your grammar…", "thinking", "think");
      const r = await IE().ai(`You are a strict but kind IELTS Speaking examiner and tutor for an Indonesian student. The answer came from speech recognition, so ignore punctuation, capital letters and obvious transcription slips; judge grammar, word choice and the target word. Simple English. Return only JSON.`,
        [{text:`Question: ${R.cur.q}\nTarget word: ${e.word} (${e.types.join("/")}; means: ${e.ids.join(" / ")}; common: ${e.cols.join("; ")})\nAzel's answer: "${ans.slice(0, 1200)}"
JSON {"correct": true|false (is the target word used correctly?),
 "word_note": "one short sentence about how she used the target word",
 "grammar": [up to 5 items {"wrong": "exact words from her answer", "right": "corrected words", "why_id": "short reason in Bahasa Indonesia"}],
 "corrected": "her whole answer with only the grammar and word mistakes fixed, same ideas and same length",
 "band9": "a natural band 9 (C2) spoken answer to the question, 3-4 sentences, about 60-80 words, using the target word naturally, plain spoken English (no lists, no headings)",
 "tip": "one short tip for a higher band", "tip_id": "the same tip in Bahasa Indonesia"}`}], {temp:0.3});
      ok = r.correct !== false; band9 = String(r.band9 || "").trim();
      const gr = arr(r.grammar).filter(g => g && g.wrong && g.right);
      grHtml = gr.length ? `<div class="dm-sec"><b>Grammar fixes</b>${gr.map(g => `<div class="fix"><span class="o">${esc(g.wrong)}</span><span class="b">→ ${esc(g.right)}</span>${g.why_id ? `<span class="small muted">${esc(g.why_id)}</span>` : ""}</div>`).join("")}</div>` : "";
      html = `<p class="lfb ${ok ? "ok" : "no"}">${ok ? "✓ Good use of" : "Almost: check how you used"} <b>${esc(e.word)}</b>.${r.word_note ? ` <span class="small">${esc(String(r.word_note))}</span>` : ""}</p>
        ${grHtml || `<p class="small">✓ No grammar mistakes found.</p>`}
        ${r.corrected ? `<details class="dm-sec"><summary><b>Your answer, corrected</b></summary><p class="small">${esc(String(r.corrected))}</p></details>` : ""}
        ${band9 ? `<div class="dm-sec dm-b9"><b>Band 9 answer</b><p>${esc(band9)}</p></div>` : ""}
        ${r.tip ? `<div class="small">💡 ${esc(String(r.tip))}</div>` : ""}${r.tip_id ? `<div class="vid">🇮🇩 ${esc(String(r.tip_id))}</div>` : ""}`;
    }
  }catch(err){ ok = true; }
  R.tries++;
  // keep the band 9 answer and fixes so she can peek while trying again
  R.peek = band9 ? `<details class="dm-sec dm-peek"><summary><b>👀 Peek at the band 9 answer</b> <span class="small muted">(try from memory first)</span></summary><p>${esc(band9)}</p>
    <div class="btn-row"><button class="btn ghost small" type="button" data-dm="hear" data-t="${esc(band9)}">🔊 Hear it</button></div>
    ${grHtml}</details>` : "";
  if(!ok && R.tries < 3){ fb.innerHTML = html + `<div class="btn-row"><button class="btn small" type="button" data-dm="retry">Say it again, better</button><button class="btn ghost small" type="button" data-dm="nextq">Next question</button></div>`; say("Read the band 9 answer, then try once more.", "asking"); return; }
  R.band9 = band9; R.lastOk = ok;
  if(band9 && window.__practice){
    // strict: the band 9 answer must be said out loud before the answer counts
    fb.innerHTML = html + `<div class="btn-row"><button class="btn" type="button" data-dm="say9">🎤 Now say the band 9 answer</button><button class="btn ghost small" type="button" data-dm="hear" data-t="${esc(band9)}">🔊 Hear it</button></div>`;
    say(ok ? "Good! Now make the band 9 version yours: say it out loud." : "Now say the band 9 version out loud. That's how it sticks.", ok ? "happy" : "asking");
    return;
  }
  countAnswer(html, ok);
}
function countIt(){
  R.doneN++; saveLog(today(), {speak: (logOf(today()).speak || 0) + 1});
  const w = R.lastOk !== false && R.e ? byId("vocab", wid(R.e.word)) : null;
  if(w && P.patch) P.patch("vocab", w.id, {uses:(w.uses || 0) + 1, lad:Math.max(1, w.lad || 0)});
}
function countAnswer(html, ok){
  countIt();
  const fb = $("dmFb");
  fb.innerHTML = html + `<div class="btn-row"><button class="btn small" type="button" data-dm="nextq">${R.i + 1 < R.qs.length ? "Next question" : "Finish"}</button></div>`;
  say(ok ? pick(["Nice! That word is becoming yours.", "Good answer!", "Yes! That sounds academic."]) : "Okay, we move on. Remember the better sentence.", ok ? "love" : "asking");
}
function sayBand9(){
  const keep = $("dmFb").innerHTML.replace(/<div class="btn-row">[\s\S]*$/, "");
  window.__practice.start({mode:"speak", title:"Say the band 9 answer", sub:`Uses “${R.e.word}”`, items:[{text:R.band9}], doneText:`You said a band 9 answer with “${R.e.word}”, twice.`,
    skipAll: R.i + 1 < R.qs.length ? "Next question" : "Finish",
    onDone: (finished, info) => {
      if(!R || R.mode !== "speak") return;
      if(info && info.skippedAll){ countIt(); R.i++; speakQ(); toast("Voice practice skipped. Your answer still counts."); return; }
      if(finished){ countAnswer(keep + `<p class="lfb ok">✓ Band 9 answer practised</p>`, true); }
      else { $("dmFb").innerHTML = keep + `<div class="btn-row"><button class="btn" type="button" data-dm="say9">🎤 Say the band 9 answer</button></div>`; say("We stopped halfway. Say the band 9 answer to finish this question.", "strict"); }
    }});
}
function finishSpeak(){
  bar(1, 1);
  const st = status();
  $("dmQ").innerHTML = `<div class="lend"><h2>${R.doneN} answer${R.doneN===1?"":"s"} ✓</h2><p>${st.done ? "That was the last step. Mission done!" : "Great talking!"}</p>
    <div class="btn-row">${st.done ? `<button class="btn" type="button" data-dm="close">Done</button>` : `<button class="btn" type="button" data-dm="go">Next step</button>`}<button class="btn ghost" type="button" data-dm="speak">More questions</button></div></div>`;
  say(st.done ? "Mission done! I'm proud of you. Chess is open 😄" : "Your words are getting stronger!", "love");
}

/* ---------- the full list ---------- */
function showList(){
  P.openP(`Academic words (${academicLearned()}/${ORDER.length})`, `<p class="small">From your IELTS Academic Writing list. ✓ = learned. Learn ${settings().perDay} a day and you finish all ${ORDER.length} in about ${Math.ceil((ORDER.length - academicLearned()) / settings().perDay)} days.</p>
    <div class="dm-all">${ORDER.map(e => `<div class="dm-row ${isLearned(e) ? "ok" : ""}"><b>${isLearned(e) ? "✓ " : ""}${esc(e.word)}</b> <span class="tag">${esc(e.types.join("/"))}</span><div class="small">${esc(e.ids.join(" · "))}</div><div class="small muted">${esc(e.cols.slice(0, 3).join("; "))}</div></div>`).join("")}</div>
    <h3>Settings</h3>
    <div class="field"><label>New words per day</label><div class="segs" role="group">${[3,5,7,10].map(n => `<button type="button" data-dm="per" data-v="${n}" aria-pressed="${settings().perDay===n}">${n}</button>`).join("")}</div></div>
    <div class="field"><label for="dmTimes">Remind me at (your free times)</label><input class="in" id="dmTimes" value="${esc(settings().times.join(", "))}" placeholder="16:30, 19:30, 21:15"></div>
    <label class="anchor" style="border:0;padding:0"><input type="checkbox" id="dmLock" ${settings().lockChess ? "checked" : ""}><span>Lock Chess until the mission is done</span></label>
    <div class="btn-row"><button class="btn small" type="button" data-dm="saveset">Save settings</button></div>`);
}

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-dm]"); if(!el) return;
  const a = el.dataset.dm;
  switch(a){
    case "go": case "open": next(); break;
    case "busy": P.twoTap(el, "Tap again: smaller mission today", () => { saveLog(today(), {busy:true}); toast("Busy-day mission: 2 words, review, 1 answer. Still counts!"); render(); }); break;
    case "learn": startLearn(status().learned); break;
    case "review": closeRun(); P.show("vocab"); setTimeout(() => { if(window.__vocabTools && window.__vocabTools.startReview) window.__vocabTools.startReview(); else toast("Open Review in Vocab."); }, 350); break;
    case "speak": startSpeak(); break;
    case "lesson": { const L = LESSON[status().kind]; closeRun(); P.show(L.view); toast(`${L.what}. It ticks by itself.`); break; }
    case "list": showList(); break;
    case "close": closeRun(); break;
    case "hear": hearText(el.dataset.t || ""); break;
    case "introNext": useWord(); break;
    case "resume": resumeLearn(); break;
    case "restart": startLearn(R.more, true); break;
    case "check": checkQ(); break;
    case "qhint": { const w = R.cur.want || R.cur.e.word, inp = $("dmIn"); inp.value = w.slice(0, Math.min(w.length - 1, (inp.value.length || 0) + 2)); inp.focus(); R.miss[R.cur.e.word] = true; break; }
    case "mic": toggleRec(); break;
    case "judge": judge(); break;
    case "retry": $("dmAns").value = ""; $("dmFb").innerHTML = R.peek || ""; say(R.peek ? "Try again from memory. You can peek if you get stuck." : "Try again. Use the word well.", "asking"); $("dmAns").focus(); break;
    case "nextq": R.i++; speakQ(); break;
    case "say9": sayBand9(); break;
    case "per": saveSettings({perDay:+el.dataset.v}); el.parentElement.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b === el)); break;
    case "saveset": { const times = ($("dmTimes").value || "").split(/[,\s]+/).map(t => t.trim()).filter(t => /^\d{1,2}:\d{2}$/.test(t)).map(t => t.padStart(5, "0")).sort(); saveSettings({times, lockChess: $("dmLock").checked}); P.closeP(); toast("Saved."); render(); break; }
  }
});

window.__dailyRender = render;
window.__dailyRun = () => R;   // current exercise (used by tests)
window.__dailyTools = {status, ORDER, ENTRIES, formsRe, cardFor, lessonOf, streak, todaysWords, next};
setTimeout(render, 900);
})();
