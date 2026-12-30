/* Pita's room: the new look (Dec 24, 2026). Loaded for everyone, but it only runs when <html class="room">.
   - The 15 menus live in 5 places: Today, Plan, English, Study, More. Each place has its own page with live status lines,
     and inside a menu the sister menus are one tap away at the top.
   - Today opens in Pita's room. The light follows the clock (day, evening, late, night) and the things in the room are doors.
     At walk time she waits in the garden. The pictures are made in Blender (art/*.webp).
   - From 22:00 Pita sleeps and the app goes quiet.
   Everything here only reads the planner's data, except the habit ticks, which are merge writes (patch). */
(function(){
"use strict";
const P = window.__plannerAPI, root = document.documentElement;
if(!P || !root.classList.contains("room")) return;
const {$, esc, D, byId, patch, toast, openP, closeP, today, ymd, fmtD, blocksFor, toMin} = P;
const arr = x => Array.isArray(x) ? x : [];
let RM = false; try{ RM = matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){}
const ls = {get(k, d){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }};
const tryDo = (f, d) => { try{ const v = f(); return v == null ? d : v; }catch(e){ console.warn("room", e); return d; } };
const fill = (el, html) => { if(el && el.__h !== html){ el.__h = html; el.innerHTML = html; } };   // touch the page only when something changed
const n1 = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");
const IC = (n, cls) => `<img class="${cls || "ic"}" src="art/ic-${n}.webp" alt="" width="216" height="216" decoding="async" draggable="false">`;
const CHECK = `<i class="okb"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.5 4 4 8-9"/></svg></i>`;
const ARROW = `<svg viewBox="0 0 24 24" class="chev" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>`;
const minsNow = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

/* ---------- the 5 places ---------- */
const PLACES = [
  {id:"today", name:"Today", ic:"home", kids:[]},
  {id:"plan", name:"Plan", ic:"calendar", kids:["todo", "cal", "followups"]},
  {id:"english", name:"English", ic:"bubble", kids:["ielts", "vocab", "grammar", "writing"]},
  {id:"study", name:"Study", ic:"books", kids:["courses", "focus", "present", "math"]},
  {id:"more", name:"More", ic:"grid", kids:["lomba", "money", "chess"]}
];
const MENU = {
  todo:{name:"To-do", ic:"todo", c:"#DCD0F8"}, cal:{name:"Calendar", ic:"calendar", c:"#FFCBDA"}, followups:{name:"Emails", ic:"mail", c:"#C4E2FA"},
  ielts:{name:"IELTS", ic:"headset", c:"#DCD0F8"}, vocab:{name:"Vocab", ic:"cards", c:"#C4E2FA"}, grammar:{name:"Grammar", ic:"letters", c:"#FFE59C"}, writing:{name:"Writing", ic:"pencil", c:"#FFCBDA"},
  courses:{name:"Courses", ic:"books", c:"#FFCBDA"}, focus:{name:"Focus", ic:"timer", c:"#C9EBD8"}, present:{name:"Present", ic:"present", c:"#C4E2FA"}, math:{name:"Math", ic:"math", c:"#FFE59C"},
  lomba:{name:"Lomba", ic:"trophy", c:"#FFE59C"}, money:{name:"Money", ic:"piggy", c:"#FFCBDA"}, chess:{name:"Chess", ic:"chess", c:"#DCD0F8"}
};
const placeOf = v => PLACES.find(p => p.id === v || p.kids.includes(v)) || PLACES[0];
const DOT = {todo:"todoDot", followups:"mailDot", lomba:"lombaDot", vocab:"vocabDot", focus:"focusDot", today:"dailyDot"};
const dotOn = k => { const d = DOT[k] && $(DOT[k]); return !!d && !d.hidden; };
let view = "today";

// Chess keeps its lock: the old (hidden) tab button asks the English mission first
function go(v, then){
  if(v === "chess") $("tab-chess").click(); else P.show(v);
  if(then === "tt"){ const el = $("ttSection"); if(el) setTimeout(() => el.scrollIntoView({behavior:RM ? "auto" : "smooth", block:"start"}), 60); }
}
$("places").innerHTML = PLACES.map(p => `<button type="button" data-go="${p.id}"><span class="pl-pic">${IC(p.ic)}<i class="pl-dot" hidden></i></span><span>${p.name}</span></button>`).join("");
function paintNav(){
  const place = placeOf(view);
  [...$("places").children].forEach(b => {
    const p = PLACES.find(x => x.id === b.dataset.go), on = p === place;
    if(on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    b.querySelector(".pl-dot").hidden = !(p.id === "english" ? dotOn("vocab") || dotOn("today") : p.kids.some(dotOn));
  });
  const bar = $("subBar");
  if(view === place.id){ bar.hidden = true; return; }
  bar.hidden = false;
  fill(bar, `<button class="sb-back" type="button" data-go="${place.id}" aria-label="Back to ${place.name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button><div class="sb-chips" role="group" aria-label="${place.name}">${place.kids.map(k => `<button type="button" data-go="${k}" aria-pressed="${k === view}">${MENU[k].name}${dotOn(k) && k !== view ? '<i class="pl-dot"></i>' : ""}</button>`).join("")}</div>`);
  const ch = bar.querySelector(".sb-chips"), on = ch.querySelector('[aria-pressed="true"]'); if(on) ch.scrollLeft = on.offsetLeft - (ch.clientWidth - on.offsetWidth) / 2;
}
document.addEventListener("planner-view", e => { view = e.detail.view; if(view !== "today") S.out = null; paintNav(); renderHubs(); theme(); syncBack(); });

/* ---------- habits (the daily anchors) ---------- */
const HABITS = [
  ["wake", "Wake", "clock", "Woke up at 05:00"], ["light", "Light", "sun", "Morning light and water"], ["walk", "Walk", "shoe", "Walked 20 to 30 minutes"],
  ["block", "Study", "timer", "One study block or more"], ["fun", "No TikTok", "nophone", "No TikTok today"], ["phone", "Phone out", "basket", "Phone out of the bedroom at 22:00"], ["bed", "Bed", "moon", "In bed by 22:30"]
];
function dayHabits(d){ const st = Object.assign({}, byId("anchors", d) || {}); if(P.blocksOn(d) > 0) st.block = true; return st; }
const habit = id => !!dayHabits(today())[id];
const CHEER = {wake:"Good morning, Azel!", light:"Yay, sunshine!", walk:"Nice walk, Azel!", block:"Good focus!", fun:"So strong today!", phone:"Good job. Sleep soon!", bed:"Sleep well!"};
function tickHabit(id, d){
  d = d || today(); const now = !dayHabits(d)[id];
  patch("anchors", d, {d, [id]:now});
  if(now && d === today()){ if(S.pita){ S.pita.mood("love"); S.pita.poke(); setTimeout(() => paintPita(), 2600); } say(CHEER[id], 4200); try{ navigator.vibrate && navigator.vibrate(12); }catch(e){} }
  return now;
}
function renderHabits(){
  const st = dayHabits(today()), n = HABITS.filter(h => st[h[0]]).length;
  fill($("habitCard"), `<div class="hd"><h2>Daily habits</h2><button class="linkbtn" type="button" data-room="week">${n} of ${HABITS.length}, see my week</button></div>
    <div class="habits">${HABITS.map(([id, name, ic, full]) => `<button type="button" role="checkbox" aria-checked="${!!st[id]}" aria-label="${full}" data-habit="${id}"><span class="pic">${IC(ic)}${st[id] ? CHECK : ""}</span><span>${name}</span></button>`).join("")}</div>`);
}
// 7 habits x 7 days. Past days can be ticked too: "in bed by 22:30" is something you know the next morning.
function weekSheet(ids, title, intro){
  const days = Array.from({length:7}, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return ymd(d); });
  const rows = () => HABITS.filter(h => ids.includes(h[0])).map(([id, name, ic, full]) => `<div class="wk-row"><span class="wk-n">${IC(ic)}<span>${name}</span></span>${days.map(d => { const on = !!dayHabits(d)[id]; return `<button type="button" role="checkbox" aria-checked="${on}" aria-label="${full}, ${fmtD(d)}" data-wk="${id}" data-d="${d}">${on ? CHECK : ""}</button>`; }).join("")}</div>`).join("");
  openP(title, `<p>${intro}</p><div class="wk" id="wkGrid"><div class="wk-row wk-h"><span></span>${days.map(d => `<b class="${d === today() ? "tdy" : ""}">${fmtD(d).slice(0, 2)}<small>${+d.slice(8)}</small></b>`).join("")}</div><div id="wkRows">${rows()}</div></div>
    <p class="hint">Forgot to tick one? Tap it here. And if a day went wrong: never miss twice in a row, that's all.</p>`);
  $("wkRows").addEventListener("click", e => { const b = e.target.closest("[data-wk]"); if(!b) return; tickHabit(b.dataset.wk, b.dataset.d); $("wkRows").innerHTML = rows(); });
}
const allWeek = () => weekSheet(HABITS.map(h => h[0]), "My week", "Your 7 habits in the last 7 days.");
const sleepWeek = () => weekSheet(["phone", "bed", "wake"], "Sleep", "Phone out at 22:00, in bed by 22:30, up at 05:00.");

/* ---------- today's English: 4 steps ---------- */
const LESSON_IC = {grammar:["Grammar", "letters"], writing:["Writing", "pencil"], ielts:["IELTS", "headset"], math:["Math", "math"]};
const eng = () => tryDo(() => window.__dailyTools.status(), null);
function engHtml(strong){
  const st = eng(); if(!st) return "";
  const k = tryDo(() => window.__dailyTools.streak(), 0), L = LESSON_IC[st.kind] || LESSON_IC.grammar;
  const yd = new Date(); yd.setDate(yd.getDate() - 1); const bf = new Date(); bf.setDate(bf.getDate() - 2);
  const missed = !(byId("daily", ymd(yd)) || {}).done && Object.keys(byId("daily", ymd(bf)) || {}).length > 0;
  const steps = [["learn", st.learned, "Words", "Learned", "cards", n1(st.words.length, "word")], ["review", st.review, "Review", "Reviewed", "again", n1(st.revLeft, "word")], ["speak", st.speak >= st.speakNeed, "Speak", "Spoken", "mic", `${st.speak} of ${st.speakNeed}`]];
  if(!st.busy) steps.push(["lesson", st.lesson, L[0], L[0], L[1], "1 lesson"]);
  const nx = steps.find(s => !s[1]), todo = nx && {learn:"learn new words", review:"review your words", speak:"speak with Pita", lesson:L[0] === "IELTS" ? "IELTS practice" : L[0] + " lesson"}[nx[0]];
  return `<div class="hd"><h2>Today's English</h2><span>${st.done ? "All done" : `${steps.filter(s => s[1]).length} of ${steps.length} done`}${k > 1 ? `, day ${k}` : ""}</span></div>
    ${missed && !st.done ? `<p class="small warnline">Yesterday was missed. Today is the day that counts.</p>` : ""}
    <div class="steps4 n${steps.length}">${steps.map(([a, ok, name, done, ic, sub]) => `<button type="button" class="${ok ? "ok" : ""}" data-dm="${a}"><span class="pic">${IC(ic)}${ok ? CHECK : ""}</span><b>${ok ? done : name}</b><small>${ok ? "&nbsp;" : sub}</small></button>`).join("")}</div>
    ${st.done ? `<button class="btn ghost" type="button" data-dm="list">See my academic words</button>` : `<button class="btn ${strong ? "" : "ghost"}" type="button" data-dm="go">${st.count ? "Continue" : "Start"}: ${todo}</button>${st.busy || !strong ? "" : `<button class="linkbtn mid" type="button" data-dm="busy">Busy day? Make it smaller</button>`}`}`;
}

/* ---------- what comes next ---------- */
const BIG = new Set(["class", "asdos", "event", "work", "study", "walk", "plan", "free"]);
const place = b => b.type === "class" ? (b.online ? "Online" : tryDo(() => P.labelInfo(b.course).room.replace(/^Gedung\s+/, ""), "")) : b.type === "study" && b.course ? tryDo(() => P.labelInfo(b.course).name, "") : "";
const rowHtml = b => `<div class="later-r"><b>${b.s}</b><span>${esc(b.title)}${place(b) ? `<em>, ${esc(place(b))}</em>` : ""}${b.changed ? ` <span class="tag">Changed</span>` : ""}</span></div>`;
function renderLater(){
  const m = minsNow(), all = blocksFor(today()).filter(b => toMin(b.s) > m && b.type !== "sleep");
  const rows = all.filter((b, i) => i === 0 || BIG.has(b.type) || /^Phone out/.test(b.title));
  const show = rows.slice(0, 4); const po = rows.find(b => /^Phone out/.test(b.title)); if(po && !show.includes(po) && show.length === 4) show[3] = po;
  let html = `<div class="hd"><h2>${show.length ? "Later today" : "That's all for today"}</h2><button class="linkbtn" type="button" data-go="plan" data-then="tt">Full timetable</button></div>${show.map(rowHtml).join("")}`;
  if(show.length < 3){
    const t = new Date(); t.setDate(t.getDate() + 1); const tm = blocksFor(ymd(t)).filter(b => ["class", "event", "work"].includes(b.type)).slice(0, 3);
    html += `<h3 class="later-h">Tomorrow</h3>${tm.length ? tm.map(rowHtml).join("") : `<p class="muted">No classes. Up at 05:00 as always.</p>`}`;
  }
  fill($("laterCard"), html);
}

/* ---------- the scene: Pita's room and her garden ---------- */
const WAKE = 300, EVE = 960, DUSK = 1110, NIGHT = 1320;
const isNight = m => m >= NIGHT || m < WAKE;
const SKY = {day:"#D3EAFC", evening:"#FFDCCD", late:"#584C78", night:"#2B2D4D", garden:"#D2ECF7", "garden-late":"#584C78"};
const PIC = {day:"room-day", evening:"room-evening", late:"room-late", night:"room-night", garden:"garden", "garden-late":"garden-late"};
const ALT = {day:"Pita's room in the daytime", evening:"Pita's room in the evening", late:"Pita's room at night with the lights on", night:"Pita asleep in her bed", garden:"Pita's garden", "garden-late":"Pita's garden at night"};
// [door, label, the thing it sits on: x y w h, where the label goes] in % of the picture
const DOORS_ROOM = [
  ["garden", "Garden", 13, 12, 26, 35, 25.5, 11.5], ["money", "Money", 5, 44, 17, 13, 9.5, 43.5], ["english", "English", 3, 57, 21, 18, 13, 66.5], ["sleep", "Sleep", 27, 36, 33, 26, 35.5, 47],
  ["plan", "Plan", 63, 20, 12, 17, 69, 16], ["lomba", "Lomba", 76, 26, 19, 16, 85, 23], ["study", "Study", 69, 42, 23, 25, 87, 57], ["chess", "Chess", 62, 69, 17, 16, 81.5, 79.5]
];
const DOORS_GARDEN = [["room", "Go inside", 37, 22, 34, 37, 52, 33], ["followups", "Emails", 24, 61, 12, 18, 18.5, 65]];
const S = {name:null, src:null, block:null, key:"", out:null, pita:null, n:0};
function sceneName(){
  const m = minsNow(), b = S.block; if(isNight(m)) return "night";
  const late = m >= DUSK, walk = !!b && b.type === "walk" && !habit("walk");
  if(S.out != null ? S.out : walk) return late ? "garden-late" : "garden";
  return late ? "late" : m >= EVE ? "evening" : "day";
}
function swapPic(src){
  const box = $("scenePics"), im = new Image(), first = !box.childElementCount; S.src = src;
  im.alt = ""; im.className = "sc-pic"; im.width = 1080; im.height = 1003; im.draggable = false; im.decoding = "async";
  im.onload = () => { if(S.src !== src){ im.remove(); return; } if(first || RM) im.classList.add("on", "now"); else requestAnimationFrame(() => requestAnimationFrame(() => im.classList.add("on"))); setTimeout(() => [...box.children].forEach(x => { if(x !== im) x.remove(); }), first || RM ? 0 : 650); };
  im.src = "art/" + src + ".webp"; box.append(im);
}
let doorsT = 0;
function showDoors(ms){ const d = $("doors"); d.classList.add("show"); clearTimeout(doorsT); doorsT = setTimeout(() => d.classList.remove("show"), ms || 4500); }
function paintScene(){
  const n = sceneName(), sc = $("scene");
  if(S.name !== n){
    const gone = S.name; S.name = n; sc.dataset.light = n; swapPic(PIC[n]);
    $("scenePics").setAttribute("role", "img"); $("scenePics").setAttribute("aria-label", ALT[n]);
    $("doors").innerHTML = (n === "night" ? DOORS_ROOM.filter(d => d[0] === "sleep") : n.startsWith("garden") ? DOORS_GARDEN : DOORS_ROOM).map(([id, label, x, y, w, h, lx, ly]) => `<button type="button" data-door="${id}" aria-label="${label}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"><span style="left:${((lx - x) / w * 100).toFixed(1)}%;top:${((ly - y) / h * 100).toFixed(1)}%">${label}</span></button>`).join("");
    $("scenePita").hidden = n === "night"; theme();
    if(gone && n.startsWith("garden") !== gone.startsWith("garden")) showDoors(4500);
  }
  if(n !== "night" && !S.pita && window.Pita) S.pita = window.Pita.create($("scenePita"), {mood:"happy"});
  paintPita();
}
const short = s => String(s || "").replace(/^Pendidikan Kewarganegaraan$/, "PKn").replace(/^Urban and Regional Economics$/, "Urban").replace(/^Economics of Public Sector$/, "Public Sector").replace(/^Basic Econometrics$/, "Econometrics").replace(/^Microeconomics 2$/, "Micro 2").replace(/^Macroeconomics 2$/, "Macro 2").replace(/^Monetary Economics$/, "Monetary");
function mainLine(){
  const b = S.block || {}, st = eng(), left = st && !st.done ? 4 - st.count : 0;
  if(S.name === "night") return "";
  if(S.name.startsWith("garden")) return habit("walk") ? "Nice walk, Azel!" : b.type === "walk" ? "Walk with me!" : "Fresh air, yay!";
  switch(b.type){
    case "walk": return habit("walk") ? "Nice walk, Azel!" : "Walk with me!";
    case "study": return "Let's study together!";
    case "class": return b.online ? "Your class is online!" : "Class time, Azel!";
    case "asdos": return "Asdos time!";
    case "work": return "Resort work time!";
    case "move": return "No scrolling, okay?";
    case "free": return "Free time! Any ideas?";
    case "plan": return "Weekly reset time!";
    case "event": return "It's time: " + (b.title.length > 18 ? b.title.slice(0, 17) + "…" : b.title);
    case "fun": return left ? "A little English first?" : "Have fun, you earned it!";
    case "rest": return left && minsNow() > 17 * 60 ? "English after dinner?" : "Rest well, Azel!";
  }
  return /^Wake/.test(b.title) ? "Good morning, Azel!" : /^Get ready$/.test(b.title) ? "Breakfast first!" : /campus|class/i.test(b.title || "") ? "Pack your bag!" : /^Small/.test(b.title) ? "Small tasks time!" : /^Wind/.test(b.title) ? "Let's slow down now." : "Hi Azel!";
}
function facts(){
  const out = [], st = eng(), t = today(), m = minsNow();
  if(st) out.push(st.done ? "English is done. So proud!" : n1(4 - st.count, "step") + " left in English.");
  const nx = blocksFor(t).find(b => toMin(b.s) > m && ["class", "event", "work", "asdos"].includes(b.type)); if(nx) out.push(`${short(nx.title).slice(0, 22)} at ${nx.s}.`);
  const open = arr(D.cols.todos).filter(x => !x.done), late = open.filter(x => P.tStatus(x) === "missed").length, soon = open.filter(x => { const d = P.dueDate(x); return d && d > new Date() && d - new Date() < 2 * 864e5; }).length;
  if(late) out.push(n1(late, "task") + " waiting. Pick one?"); else if(soon) out.push(n1(soon, "task") + " due soon."); else out.push("No urgent tasks. Nice!");
  out.push(P.blocksOn(t) ? n1(P.blocksOn(t), "study block") + " done today!" : "One 15-minute block today?");
  const h = HABITS.filter(x => habit(x[0])).length; if(h) out.push(n1(h, "habit") + " done today!");
  return out;
}
let sayT = 0, held = false;
function say(text, ms){
  const b = $("sceneSay"); if(!b) return;
  if(ms){ held = true; clearTimeout(sayT); sayT = setTimeout(() => { held = false; say(mainLine()); }, ms); } else if(held) return;
  b.hidden = !text; if(b.textContent !== text){ b.textContent = text; if(!RM && text) try{ b.animate([{transform:"scale(.86)", opacity:.4}, {transform:"none", opacity:1}], {duration:260, easing:"cubic-bezier(.3,1.5,.5,1)"}); }catch(e){} }
}
function paintPita(){
  say(mainLine()); if(!S.pita) return;
  const st = eng(), b = S.block || {}, m = minsNow();
  S.pita.mood(st && st.done ? "happy" : m >= 20 * 60 && st && !st.busy && st.count < 2 ? "strict" : b.type === "study" ? "normal" : "happy");
}
$("scenePita").addEventListener("click", () => { const f = facts(); say(f[S.n++ % f.length], 5200); if(S.pita && S.pita.current !== "happy") S.pita.mood("happy"); });
$("sceneSay").addEventListener("click", () => { const f = facts(); say(f[S.n++ % f.length], 5200); if(S.pita) S.pita.poke(); });
$("scene").addEventListener("click", e => { if(!e.target.closest("button,.scene-pita")) showDoors(4500); });
const DOOR = {garden:() => { S.out = true; paintScene(); }, room:() => { S.out = false; paintScene(); }, sleep:sleepWeek};
function theme(){
  const m = document.querySelector('meta[name="theme-color"]'); if(!m) return;
  const bed = $("bedtime"); m.content = bed && !bed.hidden ? SKY.night : view === "today" ? SKY[S.name] || SKY.day : "#FFF9F5";
}

/* ---------- hooks from the main page: the block that is running now, and its buttons ---------- */
const BIC = {class:"books", asdos:"books", study:"timer", walk:"shoe", work:"mail", move:"bus", rest:"cup", fun:"headset", sleep:"moon", plan:"todo", event:"calendar", free:"sun"};
const blockIc = b => BIC[b.type] || (/^Wake/.test(b.title) ? "clock" : /^Phone/.test(b.title) ? "basket" : /^Wind/.test(b.title) ? "moon" : /^Small/.test(b.title) ? "todo" : /campus|class/i.test(b.title) ? "books" : "sun");
const nowPic = Object.assign(new Image(), {alt:"", className:"now-pic", width:216, height:216}); $("nowCard").append(nowPic);
window.__roomNow = (b, left, list) => {
  const key = b ? today() + b.s + b.title : ""; if(key !== S.key){ S.key = key; S.out = null; }
  S.block = b; paintScene();
  const src = "art/ic-" + (b ? blockIc(b) : "sun") + ".webp"; if(!nowPic.src.endsWith(src)) nowPic.src = src;
};
window.__roomActs = (b, def, timer) => {
  const btn = (t, a, c) => `<button class="btn ${c || ""}" type="button" ${a}>${t}</button>`, ok = t => `<p class="now-ok">${CHECK}<b>${t}</b></p>`;
  if(timer !== "idle") return btn("Back to the timer", 'data-go="focus"');
  if(b.type === "walk") return habit("walk") ? ok("You walked today") : btn("I walked", 'data-habit="walk"');
  if(/^Wake up/.test(b.title)) return habit("wake") ? ok("You're up") : btn("I'm awake", 'data-habit="wake"');
  if(/^Phone out/.test(b.title)) return habit("phone") ? ok("Phone is out") : btn("My phone is out", 'data-habit="phone"');
  if(b.type === "class" && b.course) return btn("Open " + esc(short(b.title)), `data-course-open="${esc(b.course)}"`, "ghost");
  if(b.type === "work") return btn("Open guest emails", 'data-go="followups"', "ghost");
  if(b.type === "plan") return btn("Open my to-dos", 'data-go="todo"');
  return def;
};

/* ---------- the pages of the 4 places ---------- */
const lessons = id => tryDo(() => { const c = window.Learn.count(id); return `${c.done} of ${c.all} lessons`; }, "");
const SUB = {
  todo(){ const o = arr(D.cols.todos).filter(t => !t.done), l = o.filter(t => P.tStatus(t) === "missed").length; const nx = o.filter(t => P.tStatus(t) === "ongoing" && t.due).sort((a, b) => P.dueDate(a) - P.dueDate(b))[0]; return !o.length ? "Nothing open" : (l ? `${l} late, ${o.length - l} open` : `${o.length} open`) + (nx ? `. Next: ${fmtD(String(nx.due).slice(0, 10))}` : ""); },
  cal(){ const m = minsNow(); for(let i = 0; i < 7; i++){ const d = new Date(); d.setDate(d.getDate() + i); const k = ymd(d), b = blocksFor(k).find(x => ["class", "event"].includes(x.type) && (i || toMin(x.s) > m)); if(b) return `${esc(short(b.title))}, ${i ? fmtD(k).slice(0, 3) + " " : ""}${b.s}`; } return "Events and deadlines"; },
  followups(){ const c = document.querySelector("#mailCard .small"); return $("mailCard").hidden || !c ? "Connect your Gmail" : esc(c.textContent.replace(/\s*✨/, "")); },
  ielts(){ const s = arr(D.cols.ielts).filter(x => typeof x.band === "number").sort((a, b) => (b.ts || 0) - (a.ts || 0))[0]; return s ? `Last band: ${s.band.toFixed(1)}` : "4 skills and a mock test"; },
  vocab(){ const T = window.__vocabTools, d = T && T.reviewLeft ? T.reviewLeft() : arr(D.cols.vocab).filter(w => !w.due || w.due <= today()).length; return d ? n1(d, "word") + " today" : "Nothing to review today"; },
  grammar:() => lessons("grammar"), writing:() => lessons("writing"), math:() => lessons("math"),
  courses(){ return n1(P.courseList().length, "course"); },
  focus(){ const n = P.blocksOn(today()), k = P.focusStreak(); return dotOn("focus") ? "Timer is running" : n ? n1(n, "block") + " today" : k > 1 ? `Day ${k + 1} if you start now` : "15 minutes is enough"; },
  present(){ const n = arr(D.cols.scripts).length; return n ? n1(n, "talk") + " saved" : "Memorise a talk"; },
  lomba(){ const t = today(), l = arr(D.cols.lomba).filter(x => x.jenis === "Masih jalan" && x.status !== "Selesai" && x.deadline && x.deadline >= t).sort((a, b) => a.deadline.localeCompare(b.deadline))[0]; if(!l) return "Your competition office"; const n = Math.round((new Date(l.deadline + "T12:00") - new Date(t + "T12:00")) / 864e5); return `${esc(l.singkat || l.nama)}: ${n === 0 ? "today!" : n1(n, "day") + " left"}`; },
  money:() => "Pockets and bank check",
  chess(){ return $("tab-chess").classList.contains("dm-locked") ? "Opens after today's English" : "Play with Pita"; }
};
const tile = (k, wide) => `<button class="tile${wide ? " wide" : ""}${k === "chess" && $("tab-chess").classList.contains("dm-locked") ? " locked" : ""}" type="button" data-go="${k}" style="--c:${MENU[k].c}">${IC(MENU[k].ic)}<span><b>${MENU[k].name}</b><small>${tryDo(SUB[k], "")}</small></span>${dotOn(k) ? '<i class="pl-dot"></i>' : ""}</button>`;
const mrow = (ic, t, sub, attr) => `<button class="mrow" type="button" ${attr}>${IC(ic)}<span><b>${t}</b><small>${sub}</small></span>${ARROW}</button>`;
$("view-plan").innerHTML = `<h1>Plan</h1><div class="tiles t3" id="tilesPlan"></div>`; $("view-plan").append($("ttSection"));
$("view-english").innerHTML = `<h1>English</h1><div class="card flat" id="engHub"></div><div class="tiles" id="tilesEnglish"></div>`;
$("view-study").innerHTML = `<h1>Study</h1><div class="tiles" id="tilesStudy"></div><div class="card flat" id="studyCourses"></div>`;
$("view-more").innerHTML = `<h1>More</h1><div class="tiles t3" id="tilesMore"></div><div class="mrows" id="moreRows"></div>`;
function remindState(){
  const c = $("remindCard"), on = /Reminders are on/.test(c.textContent), dev = !!c.querySelector('[data-rm="pdev"]'), upd = !!c.querySelector('[data-rm="sync"]'), bad = !!c.querySelector(".neg");
  c.classList.toggle("quiet", !(!on || dev || upd || bad));   // on Today only when it needs you
  return !on ? "Not on yet" : dev ? "Not on for this device yet" : "On for this device";
}
// today's timetable starts at now; the blocks that are over open with one tap
function pastBtn(){ const n = document.querySelectorAll("#timeline .row.past").length, b = $("ttPast"), all = $("ttSection").classList.contains("all"); b.hidden = !n; b.textContent = all ? "Hide earlier" : `Show earlier today (${n})`; }
$("ttPast").addEventListener("click", () => { $("ttSection").classList.toggle("all"); pastBtn(); });
function renderHubs(){
  const v = view;
  if(v === "plan"){ fill($("tilesPlan"), tile("todo", true) + tile("cal") + tile("followups")); pastBtn(); }
  if(v === "english"){ fill($("engHub"), engHtml(true)); fill($("tilesEnglish"), PLACES[2].kids.map(k => tile(k)).join("")); }
  if(v === "study"){ fill($("tilesStudy"), PLACES[3].kids.map(k => tile(k)).join("")); fill($("studyCourses"), `<div class="hd"><h2>Open a course</h2></div><div class="cchips">${P.courseList().map(c => `<button type="button" data-course-open="${esc(c.id)}" class="cc-${esc(c.color || "pink")}">${esc(short(c.name))}</button>`).join("")}</div>`); }
  const rs = tryDo(remindState, "");
  if(v === "more"){
    fill($("tilesMore"), tile("lomba", true) + tile("money") + tile("chess"));
    fill($("moreRows"), mrow("bell", "Reminders", rs, 'data-rm="settings"') + mrow("cloud", "Devices and sync", D.mode === "db" ? "Synced on all your devices" : "This device only", 'data-act="sync"') + mrow("home", "Where is everything?", "Your 15 menus in 5 places", 'data-room="map"') + mrow("again", "Go back to the old look", "Only on this device. Your data stays the same", 'data-room="classic"'));
  }
}

/* ---------- long pages: the Writing tools fold into three rows ---------- */
function foldUp(){ document.querySelectorAll("#lextra-writing > .section:not(.fold)").forEach(s => { const h = s.querySelector("h2"); if(!h) return; s.classList.add("fold"); h.setAttribute("role", "button"); h.tabIndex = 0; h.setAttribute("aria-expanded", "false"); }); }
function fold(s, on){ s.classList.toggle("open", on); s.querySelector("h2").setAttribute("aria-expanded", String(s.classList.contains("open"))); }
document.addEventListener("click", e => {
  const h = e.target.closest(".fold > h2"); if(h){ fold(h.parentElement); return; }
  if(e.target.closest('[data-lx="bcheck"]')){ const w = $("wrIn"), s = w && w.closest(".fold"); if(s) fold(s, true); }   // the builder sends the essay to the checker
}, true);
document.addEventListener("keydown", e => { if((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches('.fold > h2,.lunit-head[data-lx]')){ e.preventDefault(); e.target.click(); } });

/* ---------- where is everything ---------- */
const mapHtml = () => `<div class="map">${PLACES.map(p => `<div class="map-r"><button type="button" class="map-p" data-go="${p.id}">${IC(p.ic)}<b>${p.name}</b></button><div class="map-k">${p.id === "today" ? `<span>Pita's room, what to do now, English, habits</span>` : p.kids.map(k => `<button type="button" data-go="${k}">${MENU[k].name}</button>`).join("")}</div></div>`).join("")}</div>`;
const mapSheet = () => openP("Where is everything?", `<p>Your 15 menus now live in 5 places. The timetable is in Plan.</p>${mapHtml()}<p class="hint">In Pita's room, the things are doors too. Tap the trophies for Lomba, or the window to go to the garden.</p>`);
function welcome(){
  if(ls.get("azel-room-seen", 0) || busy() || isNight(minsNow()) || !Object.values(D.loaded).some(Boolean)) return;
  ls.set("azel-room-seen", 1);
  openP("Welcome to my room, Azel!", `<p>Everything is still here. Your 15 menus just moved into 5 places at the ${matchMedia("(min-width:760px) and (min-height:560px)").matches ? "side" : "bottom"}. No more sliding.</p>${mapHtml()}
    <p class="hint">The things in my room are doors. Tap the trophies for Lomba, the piggy bank for Money, or the window to see my garden.</p>
    <button class="btn" type="button" data-room="hello">Let's go</button><p class="small">Miss the old look? It's in More.</p>`, () => showDoors(7000));
}

/* ---------- bedtime: from 22:00 the app goes quiet ---------- */
const BEDK = "azel-bed";
const nightOf = () => { const d = new Date(); if(d.getHours() < 12) d.setDate(d.getDate() - 1); return ymd(d); };   // after midnight it's still last night
const device = () => { const u = navigator.userAgent; return /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) || (/Android/.test(u) && !/Mobile/.test(u)) ? "iPad" : /iPhone|Android/.test(u) ? "Phone" : "Laptop"; };
function busy(){   // never step between her and an exercise, a form or something she is typing
  const a = document.activeElement;
  return ["ieltsRun", "learnRun", "presRun", "dailyRun", "pracRun", "review", "pBack", "sheetBack", "welcome"].some(id => $(id) && !$(id).hidden) || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || dotOn("focus");
}
const bed = document.createElement("div"); bed.id = "bedtime"; bed.className = "bedtime"; bed.hidden = true; document.body.append(bed);
function bedHtml(said){
  const early = minsNow() >= 210 && minsNow() < WAKE, dv = device();
  return `<div class="bed-in"><div class="bed-t"><h1>${said ? "Good night, Azel" : dv === "Laptop" ? "Time to sleep, Azel" : dv + " out of the bedroom"}</h1><p>${said ? "Sleep well. See you at 05:00." : "Pita is already asleep. See you at 05:00."}</p></div>
    <div class="bed-room"><img src="art/room-night.webp" alt="Pita asleep in her bed, with fairy lights on and the moon in the window" width="1080" height="1003"><i class="z z1">z</i><i class="z z2">z</i><i class="z z3">z</i></div>
    <div class="bed-b">${said ? "" : `<button class="btn" type="button" data-bed="night">Good night, Pita</button>`}<button class="bed-more" type="button" data-bed="${early ? "up" : "more"}">${early ? "I'm already awake" : said ? "I need something from the app" : "I need 5 more minutes"}</button>${!early && ls.get(BEDK, {}).key === nightOf() && ls.get(BEDK, {}).n >= 2 ? `<button class="bed-more" type="button" data-bed="late">I have a deadline tonight</button>` : ""}</div></div>`;
}
function showBed(on, said){
  if(!on){ if(!bed.hidden){ bed.hidden = true; root.classList.remove("in-bed"); theme(); } return; }
  fill(bed, bedHtml(said)); if(bed.hidden){ bed.hidden = false; root.classList.add("in-bed"); theme(); }
}
function checkBed(){
  if(!isNight(minsNow())){ showBed(false); return; }
  const b = ls.get(BEDK, {}), mine = b.key === nightOf();
  if(mine && b.until > Date.now()){ showBed(false); return; }
  if(bed.hidden && busy()) return;
  showBed(true, mine && b.said);
}
bed.addEventListener("click", e => {
  const el = e.target.closest("[data-bed]"); if(!el) return; const a = el.dataset.bed, key = nightOf(), old = ls.get(BEDK, {}), said = old.key === key && old.said;
  if(a === "night"){ ls.set(BEDK, {key, said:true, n:old.key === key && old.n || 0}); if(!dayHabits(key).phone) patch("anchors", key, {d:key, phone:true}); showBed(true, true); }
  else {   // "deadline": Pita stays quiet until morning, so real work is never blocked
    const wake = new Date(); if(wake.getHours() >= 12) wake.setDate(wake.getDate() + 1); wake.setHours(5, 0, 0, 0);
    ls.set(BEDK, {key, said, n:(old.key === key && old.n || 0) + 1, until:a === "more" ? Date.now() + 5 * 6e4 : +wake}); showBed(false);
    toast(a === "up" ? "Good morning! Water first." : a === "late" ? "Okay. Finish it, then straight to bed." : "Okay, 5 minutes. Then we sleep.");
  }
});

/* ---------- the phone's back button: close what is open, then go one place up, then leave ---------- */
let armed = false, skip = false;
const openRun = () => ["pracRun", "dailyRun", "learnRun", "ieltsRun", "presRun", "review"].map($).find(o => o && !o.hidden && !o.classList.contains("closing"));
const canBack = () => !$("pBack").hidden || !!openRun() || view !== "today";
function syncBack(){ if(canBack() && !armed){ try{ history.pushState({pita:1}, ""); armed = true; }catch(e){} } }
function goBack(){
  if(!$("pBack").hidden){ closeP(); return; }
  const o = openRun(); if(o){ const x = o.querySelector(".lx,[data-act='rvclose'],[data-ia='close'],[data-dm='close'],[data-lx='close'],[data-pr='close'],[data-pk='close']") || [...o.querySelectorAll("button")].find(b => /^(close|exit|quit|cancel|✕|×)/i.test(b.textContent.trim())); if(x) x.click(); return; }
  if(view !== "today"){ const p = placeOf(view); go(view === p.id ? "today" : p.id); }
}
window.addEventListener("popstate", () => { armed = false; if(skip){ skip = false; return; } if(canBack()){ goBack(); setTimeout(syncBack, 320); } });

/* ---------- taps ---------- */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-go],[data-door],[data-habit],[data-course-open],[data-room]"); if(!t) return;
  const d = t.dataset;
  if(d.go){ if(!$("pBack").hidden) closeP(); go(d.go, d.then); }
  else if(d.door){ const f = DOOR[d.door]; if(f) f(); else go(d.door); }
  else if(d.habit) tickHabit(d.habit);
  else if(d.courseOpen) P.openCourse(d.courseOpen);
  else if(d.room === "week") allWeek();
  else if(d.room === "map") mapSheet();
  else if(d.room === "hello") closeP();
  else if(d.room === "classic") P.twoTap(t.querySelector("b"), "Tap again to go back to the old look", () => { try{ localStorage.setItem("azel-look", "classic"); }catch(err){} location.reload(); });
});
["pBack", "review", "ieltsRun", "learnRun", "presRun", "dailyRun", "pracRun"].forEach(id => { const o = $(id); if(o) new MutationObserver(() => { if(!o.hidden) syncBack(); }).observe(o, {attributes:true, attributeFilter:["hidden"]}); });
Object.values(DOT).forEach(id => { const o = $(id); if(o) new MutationObserver(() => { paintNav(); renderHubs(); }).observe(o, {attributes:true, attributeFilter:["hidden"]}); });

/* ---------- draw ---------- */
function render(){ tryDo(paintScene); tryDo(() => fill($("engCard"), engHtml(!document.querySelector("#nowActs .btn:not(.ghost):not(.yellowbtn)")))); tryDo(renderHabits); tryDo(renderLater); tryDo(paintNav); tryDo(renderHubs); tryDo(foldUp); tryDo(welcome); }
window.__roomRender = render;
window.__roomReady = true;
window.__roomTest = {S, facts, mainLine, sceneName, checkBed, busy, view:() => view};
paintNav(); P.renderNow(); render();
new MutationObserver(pastBtn).observe($("timeline"), {childList:true});
setInterval(() => { tryDo(paintScene); tryDo(checkBed); if(!document.hidden) tryDo(renderLater); }, 20000);
document.addEventListener("visibilitychange", () => { if(!document.hidden) tryDo(checkBed); });
setTimeout(checkBed, 1200);
if(ls.get("azel-room-opens", 0) < 4){ ls.set("azel-room-opens", ls.get("azel-room-opens", 0) + 1); setTimeout(() => showDoors(6000), 1500); }
// fetch the other pictures when the phone is idle, so the light and the moods change at once
(window.requestIdleCallback || (f => setTimeout(f, 2500)))(() => { if(window.Pita && window.Pita.warm) window.Pita.warm(); Object.values(PIC).forEach(s => { const i = new Image(); i.src = "art/" + s + ".webp"; }); }, {timeout:6000});
})();
