/* Reminders (v41, push v46): phone & iPad alerts with sound, even when the app is closed.
   Stage 2 (recommended): Pita notifications through her own Cloudflare worker (push-worker.js, Web Push).
   Stage 1 (optional): a Google calendar filled with the same reminders.
   How: Pita keeps her own Google calendar ("Pita 🎀 Reminders") filled with your to-dos, classes, events,
   lomba deadlines, the English mission and your own alarms. Each event carries pop-up reminders
   (e.g. 1 day, 30, 10 and 5 minutes before), so the Google Calendar app rings on every device.
   Scope calendar.app.created: Pita can only touch the calendar she made herself, never your other calendars.
   While the app is open, Pita also pops up herself with a chime at the same moments.
   Prefs doc "remind". Token only in this tab (sessionStorage). */
(function(){
"use strict";
const P = window.__plannerAPI; if(!P) return;
const {$, esc, put, byId, D, toast, openP, closeP, today} = P;
const SCOPE = "https://www.googleapis.com/auth/calendar.app.created";
const API = "https://www.googleapis.com/calendar/v3";
const TKEY = "azel-remind-token", FIRED = "azel-remind-fired";
const TZ = (() => { try{ return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta"; }catch(e){ return "Asia/Jakarta"; } })();
const arr = a => Array.isArray(a) ? a : [];
const str = s => s == null ? "" : String(s);
const pad = n => String(n).padStart(2, "0");
const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return ymd(d); };
const toMin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(str(t)); return m ? +m[1] * 60 + +m[2] : null; };
const fromMin = m => pad(Math.floor(((m % 1440) + 1440) % 1440 / 60)) + ":" + pad(((m % 60) + 60) % 60);
const localTs = (date, time) => new Date(date + "T" + time + ":00").getTime();
const hash = s => { let h = 5381; s = str(s); for(let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };

const DEF = {on:false, calId:"", todo:[1440, 30, 10, 5], cls:[30, 10], ev:[30, 10], blk:[5], blkTypes:["study", "asdos", "work", "move"], anc:{wake:true, light:false, walk:true, phone:true, bed:true}, lomba:true, mission:true, noTime:"07:30", alarms:[], last:0, count:0};
// daily anchors (same times as the Today list); phone-out also rings 10 min early
const ANC = [["wake", "🌅 Wake up! Water + morning light", "05:00", [0]], ["light", "☀️ Morning light + water", "05:05", [0]], ["walk", "👟 Time for your 20–30 min walk", "16:30", [0]],
  ["phone", "📵 Phone out of the bedroom", "22:00", [10, 0]], ["bed", "🛏️ In bed by 22:30. Good night, Azel!", "22:30", [0]]];
const BLK = {study:["📖", "Study blocks"], asdos:["🧑‍🏫", "Asdos"], work:["🏄", "Resort work"], move:["🚶", "Travel / go home"], walk:["👟", "Walk"], rest:["☕", "Breaks & rest"], fun:["🎮", "Fun time"], routine:["🌿", "Routines (get ready, wind down…)"]};
const prefs = () => Object.assign({}, DEF, byId("prefs", "remind") || {});
const savePrefs = p => (P.patch ? P.patch("prefs", "remind", p) : put("prefs", Object.assign({}, byId("prefs", "remind") || {}, p, {id:"remind"})));
const mailPrefs = () => byId("prefs", "mail") || {};
const clientId = () => str(mailPrefs().clientId).trim();
const loaded = () => D.mode === "local" || (D.mode === "db" && D.loaded && D.loaded.prefs && D.loaded.todos);

/* ---------- what should ring ---------- */
const MIN_LABEL = m => m === 0 ? "at the time" : m % 1440 === 0 ? (m / 1440) + (m === 1440 ? " day" : " days") + " before" : m % 60 === 0 ? (m / 60) + " h before" : m + " min before";
const fakeDl = t => str(t).replace(/\s+/g, " ").trim();
// one wanted reminder: {k (stable key), title, date, s (HH:MM), e, mins:[...], desc, rrule?}
function wanted(grace){
  const p = prefs(), out = [], now = Date.now() - (grace || 0), t0 = today();
  // to-dos (not done, in the future). Ones that came from Google Calendar already live there, so they are skipped.
  arr(D.cols.todos).forEach(x => {
    if(x.done || !x.due || str(x.id).startsWith("gc_")) return;
    const date = str(x.due).slice(0, 10), time = str(x.due).slice(11, 16) || "23:59";
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    if(time === "23:59"){   // no real time: ring the evening before (19:00) and in the morning of the day
      const s = p.noTime, sm = toMin(s);
      if(localTs(date, s) < now - 6 * 36e5) return;
      out.push({k:"t:" + x.id, title:"📌 Due today: " + fakeDl(x.title), date, s, e:fromMin(sm + 15), mins:[0, sm + 300].filter(m => m >= 0), desc:"To-do from Pita" + (x.desc ? "\n" + str(x.desc).slice(0, 300) : "")});
    } else {
      if(localTs(date, time) < now) return;
      const sm = toMin(time);
      out.push({k:"t:" + x.id, title:"📌 " + fakeDl(x.title) + " · due " + time, date, s:time, e:fromMin(Math.min(sm + 15, 1439)), mins:arr(p.todo), desc:"Deadline from your Pita to-do list" + (x.desc ? "\n" + str(x.desc).slice(0, 300) : "")});
    }
  });
  // classes and your own events for the next 14 days (moves, cancels and online days included)
  if(P.blocksFor){
    for(let i = 0; i < 14; i++){
      const date = addDays(t0, i);
      let list = []; try{ list = P.blocksFor(date) || []; }catch(e){ list = []; }
      list.forEach(b => {
        if(b.type !== "class" && b.type !== "event") return;
        if(localTs(date, b.s) < now) return;
        const isC = b.type === "class";
        const mins = isC ? arr(p.cls) : arr(p.ev);
        if(!mins.length) return;
        const where = isC ? (b.online ? "Online" : str(b.note).split("·")[0].trim()) : str(b.note).slice(0, 80);
        out.push({k:(isC ? "c:" : "e:") + date + ":" + b.s + ":" + str(b.course || b.ev || b.title).slice(0, 40), title:(isC ? "📚 " : "🗓️ ") + str(b.title) + (where ? " · " + where : ""), date, s:b.s, e:b.e, mins, desc:isC ? "Class reminder from Pita" : "Event from Pita"});
      });
    }
  }
  // timetable blocks (study, asdos, work, travel… as chosen) for 7 days, and daily anchors (skipped once ticked today)
  if(P.blocksFor && arr(p.blkTypes).length && arr(p.blk).length){
    for(let i = 0; i < 7; i++){
      const date = addDays(t0, i);
      let list = []; try{ list = P.blocksFor(date) || []; }catch(e){ list = []; }
      list.forEach(b => {
        if(!arr(p.blkTypes).includes(b.type) || !BLK[b.type] || localTs(date, b.s) < now) return;
        if(b.type === "routine" && /phone out|wake up/i.test(str(b.title))) return;   // anchors already cover these
        out.push({k:"b:" + date + ":" + b.s + ":" + b.type, title:BLK[b.type][0] + " " + str(b.title) + (b.note && b.type === "study" ? ": " + str(b.note).slice(0, 70) : ""), date, s:b.s, e:b.e, mins:arr(p.blk), desc:str(b.note).slice(0, 200) || "From your timetable"});
      });
    }
  }
  const ancDone = byId("anchors", t0) || {};
  ANC.forEach(([id, title, tm, mins]) => {
    if(!(p.anc || {})[id]) return;
    for(let i = 0; i < 7; i++){
      const date = addDays(t0, i);
      if(i === 0 && ancDone[id]) continue;
      if(localTs(date, tm) < now) continue;
      out.push({k:"n:" + id + ":" + date, title, date, s:tm, e:fromMin(toMin(tm) + 10), mins, desc:"Daily anchor from Pita. Small steps, every day."});
    }
  });
  // lomba deadlines: 3 days and 1 day before (19:00), and the morning of the day
  if(p.lomba) arr(D.cols.lomba).forEach(l => {
    if(!l.deadline || l.status === "Selesai" || l.status === "Nunggu pengumuman") return;
    if(localTs(l.deadline, "08:00") < now) return;
    out.push({k:"l:" + l.id, title:"🏆 Deadline: " + str(l.singkat || l.nama), date:l.deadline, s:"08:00", e:"08:15", mins:[0, 780, 3660], desc:str(l.nama)});
  });
  // English mission at your daily reminder times (stops for the day once the mission is done)
  if(p.mission){
    const dp = byId("prefs", "daily") || {}, times = arr(dp.times).length ? dp.times : ["16:30", "19:30", "21:15"];
    const doneToday = !!(window.__dailyTools && window.__dailyTools.status && window.__dailyTools.status().done);
    for(let i = 0; i < 7; i++){
      const date = addDays(t0, i);
      if(i === 0 && doneToday) continue;
      times.forEach(tm => { if(localTs(date, tm) < now) return; out.push({k:"m:" + date + ":" + tm, title:"🗣️ Today's English with Pita", date, s:tm, e:fromMin(toMin(tm) + 15), mins:[0], desc:"Your daily English mission. Small steps count!"}); });
    }
  }
  // your own alarms (repeat on chosen days)
  arr(p.alarms).forEach(a => {
    if(!a || a.off || !a.time) return;
    const days = arr(a.days).length ? a.days : [0, 1, 2, 3, 4, 5, 6];
    for(let i = 0; i < 14; i++){
      const date = addDays(t0, i), dow = new Date(date + "T12:00:00").getDay();
      if(!days.includes(dow) || localTs(date, a.time) < now) continue;
      out.push({k:"a:" + a.id + ":" + date, title:"⏰ " + (str(a.label).trim() || "Pita alarm"), date, s:a.time, e:fromMin(toMin(a.time) + 10), mins:[0], desc:"Alarm from Pita"});
    }
  });
  return out;
}
const sig = w => hash([w.title, w.date, w.s, w.e, w.mins.join(","), w.desc].join("|"));
function body(w){
  const end = toMin(w.e) > toMin(w.s) ? w.e : fromMin(Math.min(toMin(w.s) + 15, 1439));
  return {summary:w.title, description:w.desc, start:{dateTime:w.date + "T" + w.s + ":00", timeZone:TZ}, end:{dateTime:w.date + "T" + (toMin(end) > toMin(w.s) ? end : w.s) + ":00", timeZone:TZ},
    reminders:{useDefault:false, overrides:[...new Set(w.mins)].filter(m => m >= 0 && m <= 40320).slice(0, 5).map(m => ({method:"popup", minutes:m}))},
    extendedProperties:{private:{pk:w.k, pv:sig(w)}}, transparency:"transparent", colorId:"4"};
}

/* ---------- Google sign-in ---------- */
let tok = (() => { try{ return JSON.parse(sessionStorage.getItem(TKEY) || "null"); }catch(e){ return null; } })();
const tokOk = () => tok && tok.exp > Date.now() + 60000;
let gisP = null, busy = false, err = "";
function loadGis(){
  if(window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
  if(!gisP) gisP = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = res; s.onerror = () => { gisP = null; rej(new Error("gis")); }; document.head.appendChild(s); });
  return gisP;
}
async function connect(){
  if(!clientId()){ toast("Set up Google first in the Emails tab (the same Client ID is used here)."); return; }
  try{ await loadGis(); }catch(e){ toast("Google sign-in couldn't load. Check your internet."); return; }
  const tc = google.accounts.oauth2.initTokenClient({client_id:clientId(), scope:SCOPE, login_hint:mailPrefs().email || undefined,
    callback: r => {
      if(r && r.access_token){ tok = {t:r.access_token, exp:Date.now() + (r.expires_in || 3600) * 1000}; try{ sessionStorage.setItem(TKEY, JSON.stringify(tok)); }catch(e){} err = ""; if(!prefs().on) savePrefs({on:true}); sync(true); }
      else { err = "Google didn't give permission."; render(); }
    },
    error_callback: e => { err = (e && e.type) === "popup_closed" ? "" : "The Google window was closed or blocked."; render(); }});
  tc.requestAccessToken({prompt: prefs().calId ? "" : "consent"});
}
async function g(method, path, data){
  const r = await fetch(API + path, {method, headers:Object.assign({Authorization:"Bearer " + tok.t}, data ? {"Content-Type":"application/json"} : {}), body:data ? JSON.stringify(data) : undefined});
  if(r.status === 401){ tok = null; try{ sessionStorage.removeItem(TKEY); }catch(e){} const x = new Error("token"); x.code = 401; throw x; }
  if(r.status === 204 || r.status === 410) return null;
  const t = await r.text(); let j = null; try{ j = t ? JSON.parse(t) : null; }catch(e){}
  if(!r.ok){ const x = new Error(/has not been used|disabled/i.test(t) ? "api" : "http " + r.status); x.code = r.status; throw x; }
  return j;
}
async function ensureCal(){
  const p = prefs();
  if(p.calId){ try{ await g("GET", "/calendars/" + encodeURIComponent(p.calId)); return p.calId; }catch(e){ if(e.code !== 404 && e.code !== 403) throw e; } }
  const c = await g("POST", "/calendars", {summary:"Pita 🎀 Reminders", description:"Made by Azel's Study Planner. Pita fills it with reminders; you can hide it, but keep its notifications on.", timeZone:TZ});
  savePrefs({calId:c.id});
  return c.id;
}
async function pool(list, n, fn){ let i = 0, bad = 0; await Promise.all(Array.from({length:Math.min(n, list.length)}, async () => { while(i < list.length){ const x = list[i++]; try{ await fn(x); }catch(e){ if(e.code === 401) throw e; bad++; } } })); return bad; }

/* ---------- sync: make Pita's calendar match what should ring ---------- */
async function sync(loud){
  if(busy || !prefs().on) return;
  if(!tokOk()){ if(loud) connect(); return; }
  busy = true; err = ""; render();
  try{
    const cal = await ensureCal(), cid = encodeURIComponent(cal);
    const want = wanted(), byK = new Map(want.map(w => [w.k, w]));
    const have = []; let pt = "";
    const from = new Date(Date.now() - 864e5).toISOString();
    do{ const j = await g("GET", `/calendars/${cid}/events?maxResults=2500&singleEvents=true&showDeleted=false&timeMin=${encodeURIComponent(from)}${pt ? "&pageToken=" + pt : ""}`); arr(j && j.items).forEach(e => have.push(e)); pt = j && j.nextPageToken || ""; } while(pt);
    const seen = new Set(), ins = [], upd = [], dels = [];
    have.forEach(e => {
      const pr = (e.extendedProperties && e.extendedProperties.private) || {}, w = pr.pk && byK.get(pr.pk);
      if(!w || seen.has(pr.pk)){ const st = Date.parse((e.start && (e.start.dateTime || e.start.date)) || 0); if(st > Date.now() - 6e5) dels.push(e.id); return; }
      seen.add(pr.pk); if(pr.pv !== sig(w)) upd.push([e.id, w]);
    });
    want.forEach(w => { if(!seen.has(w.k)) ins.push(w); });
    let bad = 0;
    bad += await pool(dels, 4, id => g("DELETE", `/calendars/${cid}/events/${encodeURIComponent(id)}`));
    bad += await pool(upd, 4, ([id, w]) => g("PUT", `/calendars/${cid}/events/${encodeURIComponent(id)}`, body(w)));
    bad += await pool(ins, 4, w => g("POST", `/calendars/${cid}/events`, body(w)));
    const synced = {}; want.forEach(w => { synced[w.k] = sig(w) + "@" + localTs(w.date, w.s); });
    savePrefs({last:Date.now(), count:want.length, synced});
    if(loud) toast(bad ? `Reminders updated (${bad} couldn't be saved, try again later).` : `🔔 ${want.length} reminders are on your phone and iPad.`);
  }catch(e){
    err = e.message === "token" ? "Google sign-in expired. Tap Update to sign in again." : e.message === "api" ? "Turn on the Google Calendar API in your Google Cloud project (same project as Gmail)." : "Couldn't update reminders now. Try again later.";
    if(loud) toast(err);
  }
  busy = false; render();
}
// Needs an update when: something to ring is new or changed (new far-away classes/alarms/mission days only count within 7 days,
// so the window moving forward doesn't nag every day), or a synced future reminder is no longer wanted (to-do done/deleted).
function dirty(){
  const p = prefs(); if(!p.on || !loaded()) return false;
  const syn = p.synced || {}, now = Date.now(), soon = now + 7 * 864e5, want = wanted(), keys = new Set();
  for(const w of want){
    keys.add(w.k); const v = syn[w.k];
    if(v && v.split("@")[0] === sig(w)) continue;
    if(!v && /^[cemabn]:/.test(w.k) && localTs(w.date, w.s) > soon) continue;
    return true;
  }
  for(const k in syn){ const at = +String(syn[k]).split("@")[1] || 0; if(at > now + 6e5 && !keys.has(k)) return true; }
  return false;
}
/* ---------- Pita push (stage 2): our own little server on Cloudflare sends the reminders ---------- */
const PUSH_UP = "azel-push-up", PUSH_DEV = "azel-push-dev";
const lsGet = (k, d) => { try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } };
const lsSet = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };
const pushOn = () => { const p = prefs(); return !!(p.pushUrl && p.pushToken); };
const devOn = () => !!lsGet(PUSH_DEV, null) && "Notification" in window && Notification.permission === "granted";
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = () => (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
const devName = () => /iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "iPad" : /iPhone/.test(navigator.userAgent) ? "iPhone" : /Android/.test(navigator.userAgent) ? "Android phone" : "Laptop";
const unb64u = s => { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); while(s.length % 4) s += "="; const bin = atob(s), out = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; };
const CUTE = {"📌":["Psst! ", "Hey Azel! ", "Don't forget! "], "📚":["Class soon! ", "Pack your bag! "], "🗓️":["Coming up: ", ""], "🏆":["Lomba alert! ", ""], "🗣️":["", ""], "⏰":["Ding ding! ", ""], "📖":["", ""], "🚶":["", ""]};
const cuteOf = (w, m) => { const em = [...w.title][0] || "", list = CUTE[em] || [""]; return list[parseInt(hash(w.k + m), 36) % list.length] || ""; };
const whenOf = m => m === 0 ? "Now!" : MIN_LABEL(m).replace(" before", " to go");
// every single notification that should go out: [{at, t, b, tag}]
function pushItems(){
  const now = Date.now(), out = [];
  wanted().forEach(w => { const st = localTs(w.date, w.s); [...new Set(w.mins)].forEach(m => { const at = st - m * 6e4; if(at > now + 3e4) out.push({at, t:cuteOf(w, m) + w.title, b:m === 0 ? w.desc.split("\n")[0] : `${whenOf(m)} (${w.s})`, tag:w.k + "|" + m}); }); });
  const tt = +lsGet("azel-push-testat", 0);
  if(tt > now) out.push({at:tt, t:"⏱️ Pita timer test", b:"If you see this, scheduled reminders work! 🎀", tag:"timertest"});
  return out.sort((a, b) => a.at - b.at).slice(0, 2000);
}
function pushDirty(){
  if(!pushOn() || !loaded()) return false;
  const up = new Set(lsGet(PUSH_UP, [])), now = Date.now(), cur = pushItems(), keys = new Set(cur.map(x => x.tag + "@" + x.at + "@" + hash(x.t + x.b)));
  for(const k of keys) if(!up.has(k)) return true;
  for(const k of up){ const at = +k.split("@")[1]; if(at > now + 6e4 && !keys.has(k)) return true; }
  return false;
}
async function papi(path, data){
  const p = prefs(), r = await fetch(p.pushUrl + path, {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(Object.assign({token:p.pushToken}, data || {}))});
  let j = {}; try{ j = await r.json(); }catch(e){}
  if(!r.ok || !j.ok){ const x = new Error(j.error || ("http " + r.status)); x.code = r.status; throw x; }
  return j;
}
let pBusy = false, pErr = "", pInfo = null;
async function pushUpload(loud){
  if(pBusy || !pushOn()) return;
  pBusy = true;
  try{
    const items = pushItems();
    await papi("/queue", {items});
    lsSet(PUSH_UP, items.map(x => x.tag + "@" + x.at + "@" + hash(x.t + x.b)));
    savePrefs({pushLast:Date.now(), pushCount:items.length}); pErr = "";
    if(loud) toast(`📲 ${items.length} Pita notifications are scheduled.`);
  }catch(e){ pErr = e.message === "auth" ? "The server doesn't know this planner. Connect again in Settings." : "Couldn't reach Pita's server. It will try again."; if(loud) toast(pErr); }
  pBusy = false; render();
}
// the next notifications, so Azel can see what will ring and when
function comingUp(){
  const list = pushItems().filter(x => x.tag !== "timertest").slice(0, 6);
  if(!list.length) return `<p class="small">Nothing to ring right now.</p>`;
  const t0 = today(), fmt = at => { const d = new Date(at), day = ymd(d) === t0 ? "Today" : ymd(d) === addDays(t0, 1) ? "Tomorrow" : DAYN[d.getDay()]; return `${day} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  return `<div class="rm-next"><b class="small">⏭ Coming up</b>${list.map(x => `<div class="small"><b>${fmt(x.at)}</b> · ${esc(x.t.replace(/^(Psst!|Hey Azel!|Don't forget!|Class soon!|Pack your bag!|Coming up:|Lomba alert!|Ding ding!)\s*/, ""))}${/to go/.test(x.b) ? ` <span class="muted">(${esc(x.b.replace(/ \(.*\)$/, ""))})</span>` : ""}</div>`).join("")}</div>`;
}
function newToken(){ const b = crypto.getRandomValues(new Uint8Array(24)); return [...b].map(x => x.toString(16).padStart(2, "0")).join(""); }
async function pushConnect(url){
  url = str(url).trim().replace(/\/+$/, ""); if(!url){ toast("Paste your worker address first."); return false; }
  if(!/^https?:\/\//.test(url)) url = "https://" + url;
  const token = prefs().pushToken || newToken();
  try{
    const r = await fetch(url + "/setup", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({token})});
    let j = {}; try{ j = await r.json(); }catch(e){}
    if(!j.ok){ toast(j.error === "taken" ? "This server already belongs to another planner." : j.error === "no-kv" ? "The worker has no KV yet. Add the KV binding named KV (step 4)." : "That address didn't answer like Pita's server. Check it."); return false; }
    savePrefs({pushUrl:url, pushToken:token}); pInfo = j; pErr = "";
    toast("Connected to Pita's server 🎀 Now turn on this device.");
    return true;
  }catch(e){ toast("Couldn't reach that address. Check it (it ends with .workers.dev)."); return false; }
}
async function pushEnableDevice(){
  if(!pushOn()){ toast("Connect the server first."); return; }
  if(isIOS() && !standalone()){ toast("On iPad/iPhone: Share → Add to Home Screen, then open Pita from the new icon and tap this again."); return; }
  if(!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)){ toast("This browser can't get notifications. Use Chrome on Android, or Pita from the Home Screen on iPad (iPadOS 16.4+)."); return; }
  let perm = Notification.permission;
  if(perm !== "granted"){ try{ perm = await Notification.requestPermission(); }catch(e){} }
  if(perm !== "granted"){ toast("Notifications are blocked. Allow them for Pita in your device Settings, then try again."); return; }
  try{
    const s = await papi("/setup");
    if(!(await navigator.serviceWorker.getRegistration())) await navigator.serviceWorker.register("sw.js");
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if(sub && sub.options && sub.options.applicationServerKey){ const k = new Uint8Array(sub.options.applicationServerKey); const want = unb64u(s.pub); if(k.length !== want.length || k.some((v, i) => v !== want[i])){ await sub.unsubscribe(); sub = null; } }
    if(!sub) sub = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:unb64u(s.pub)});
    await papi("/sub", {sub:sub.toJSON(), dev:devName()});
    lsSet(PUSH_DEV, {endpoint:sub.endpoint, at:Date.now()});
    await pushUpload(false);
    toast("📲 This " + devName() + " will get Pita's notifications. Tap \"Send a test\" to check.");
  }catch(e){ pErr = "Couldn't turn on notifications here (" + (e.message || "error") + "). Send this message to Claude."; toast(pErr); }
  render(); refreshSheet();
}
async function pushDisableDevice(){
  try{ const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if(sub){ try{ await papi("/unsub", {endpoint:sub.endpoint}); }catch(e){} await sub.unsubscribe(); } }catch(e){}
  lsSet(PUSH_DEV, null); toast("This device won't get Pita notifications anymore."); render(); refreshSheet();
}
async function pushTimerTest(){
  const at = Math.ceil((Date.now() + 90e3) / 6e4) * 6e4;   // the next full minute at least 1.5 min away
  lsSet("azel-push-testat", at);
  await pushUpload(false);
  if(pErr){ toast(pErr); return; }
  const d = new Date(at), hm = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  pErr = ""; toast(`⏱️ Scheduled for ${hm}. Close Pita (or lock the phone) and wait. If nothing comes by ${hm}, tell Claude.`);
  refreshSheet();
}
async function pushTest(){
  try{
    const j = await papi("/test"), res = j.res || [], okN = res.filter(r => r.status >= 200 && r.status < 300).length;
    const detail = res.map(r => `${r.dev}: ${r.status || r.error}`).join(", ");
    pErr = !res.length ? "The server has no device yet. Tap \"Turn on for this device\" first." : okN < res.length ? "Some devices refused the test (" + detail + "). Send this message to Claude." : "";
    toast(!res.length ? "No device is turned on yet. Tap \"Turn on for this device\" first." : okN ? `Sent to ${okN} of ${res.length} device${res.length === 1 ? "" : "s"} (${detail}). It should pop up in a few seconds 🎀` : `The test didn't go through (${detail}).`);
    refreshSheet(); render();
  }
  catch(e){ pErr = "Test failed: " + (e.message || "error") + ". Send this message to Claude."; toast(pErr); refreshSheet(); render(); }
}

let debT = 0;
function schedule(){ clearTimeout(debT); debT = setTimeout(() => { if(pushDirty()) pushUpload(false); if(busy || !dirty()) return; if(tokOk()) sync(false); else render(); }, 4000); }

/* ---------- Pita pops up herself while the app is open (not when this device already gets push) ---------- */
const fired = (() => { try{ return JSON.parse(localStorage.getItem(FIRED) || "{}"); }catch(e){ return {}; } })();
function saveFired(){ const cut = Date.now() - 3 * 864e5; Object.keys(fired).forEach(k => { if(fired[k] < cut) delete fired[k]; }); try{ localStorage.setItem(FIRED, JSON.stringify(fired)); }catch(e){} }
function tick(){
  const p = prefs();
  if(!p.on && !pushOn() && !arr(p.alarms).length) return;
  if(!loaded() || (pushOn() && devOn())) return;
  const now = Date.now();
  wanted(3 * 6e4).forEach(w => {
    const st = localTs(w.date, w.s);
    w.mins.forEach(m => {
      const at = st - m * 6e4, key = w.k + "|" + m;
      if(now >= at && now - at < 9e4 && !fired[key]){
        fired[key] = now; saveFired();
        if(window.__pitaPop) window.__pitaPop({title:cuteOf(w, m) + w.title, text:m === 0 ? w.desc.split("\n")[0] : `${whenOf(m)} (${w.s})`, mood:m <= 10 ? "surprised" : "happy", soft:m >= 1440, id:"rm_" + key});
        try{ if(document.hidden && "Notification" in window && Notification.permission === "granted" && navigator.serviceWorker){ navigator.serviceWorker.getRegistration().then(r => { if(r && r.showNotification) r.showNotification(w.title, {body:whenOf(m) + " · " + w.s, icon:"icon-192.png", badge:"icon-192.png", tag:key}); }); } }catch(e){}
      }
    });
  });
}
setInterval(tick, 30000); setTimeout(tick, 5000);
document.addEventListener("visibilitychange", () => { if(!document.hidden){ tick(); schedule(); } });

/* ---------- UI: card on Today + settings sheet ---------- */
function ago(t){ if(!t) return "never"; const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago"; }
function render(){
  const card = $("remindCard"); if(!card) return;
  const p = prefs(), po = pushOn();
  if(!p.on && !po){
    card.innerHTML = `<div class="rm-head"><span class="rm-ic">🔔</span><div><b>Reminders on your phone & iPad</b><div class="small muted">Pita pops up with a sound for to-dos (1 day, 30, 10, 5 min before), classes, your timetable, daily anchors, lomba deadlines, the English mission and your alarms, even when Pita is closed.</div></div></div>
      ${err ? `<p class="small neg">${esc(err)}</p>` : ""}
      <div class="btn-row"><button class="btn" type="button" data-rm="settings">Turn on</button></div>`;
    return;
  }
  const lines = [];
  if(po) lines.push(`📲 Pita notifications: ${p.pushCount || 0} scheduled · ${devOn() ? "this " + devName() + " ✓" : "<b>not on this " + devName() + " yet</b>"}`);
  if(p.on){ const d = dirty(); lines.push(`📅 Google Calendar: ${p.count || 0} · ${busy ? "updating…" : d ? "needs an update" : "updated " + ago(p.last)}`); }
  const d = p.on && dirty();
  card.innerHTML = `<div class="rm-head"><span class="rm-ic">🔔</span><div><b>Reminders are on</b><div class="small muted">${lines.join("<br>")}</div></div></div>
    ${err || pErr ? `<p class="small neg">${esc(pErr || err)}</p>` : ""}
    <div class="btn-row">${po && !devOn() ? `<button class="btn" type="button" data-rm="pdev">📲 Turn on for this ${devName()}</button>` : ""}${d ? `<button class="btn ${po && !devOn() ? "ghost" : ""}" type="button" data-rm="sync"${busy ? " disabled" : ""}>📅 Update calendar</button>` : ""}<button class="btn ghost" type="button" data-rm="settings">Settings & alarms</button></div>`;
}
window.__remindRender = () => { render(); schedule(); };

const CHOICES = {todo:[2880, 1440, 120, 60, 30, 15, 10, 5, 0], cls:[60, 30, 15, 10, 5], ev:[60, 30, 15, 10, 5], blk:[15, 10, 5, 0]};
const DAYN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function chips(kind){
  const cur = arr(prefs()[kind]);
  return `<div class="vchips">${CHOICES[kind].map(m => `<button type="button" class="vchip ${cur.includes(m) ? "ok" : ""}" data-rm="min" data-k="${kind}" data-m="${m}">${cur.includes(m) ? "✓ " : ""}${MIN_LABEL(m)}</button>`).join("")}</div>`;
}
function alarmRows(){
  const al = arr(prefs().alarms);
  return al.length ? al.map(a => `<div class="rm-al"><div><b>⏰ ${esc(a.time)}</b> ${esc(a.label || "Alarm")}<div class="small muted">${arr(a.days).length === 7 || !arr(a.days).length ? "Every day" : arr(a.days).map(i => DAYN[i]).join(", ")}${a.off ? " · off" : ""}</div></div>
    <div class="btn-row"><button class="btn ghost small" type="button" data-rm="altog" data-id="${esc(a.id)}">${a.off ? "Turn on" : "Turn off"}</button><button class="btn ghost small" type="button" data-rm="aldel" data-id="${esc(a.id)}">Delete</button></div></div>`).join("") : `<p class="small muted">No alarms yet.</p>`;
}
let workerCode = "";
const RAW = "https://raw.githubusercontent.com/AzelAptaDahayu/azel-planner/main/push-worker.js";
function pushSection(){
  const p = prefs();
  if(!pushOn()) return `<div class="rm-sec rm-push"><b>📲 Pita notifications</b> <span class="tag">recommended</span>
    <p class="small">Pita's own notifications with sound, even when the app is closed. No other app needed. It uses a tiny free server on Cloudflare that you make once (about 15 minutes, easiest on a laptop):</p>
    <ol class="small rm-steps">
      <li>Make a free account at <b>dash.cloudflare.com</b> (no credit card).</li>
      <li><b>Workers & Pages → Create → Create Worker</b>. Name it <b>pita-push</b> → <b>Deploy</b>.</li>
      <li><b>Edit code</b> → delete everything → paste Pita's server code → <b>Deploy</b>.<br><button class="btn ghost small" type="button" data-rm="copycode">📋 Copy server code</button> <a class="linkbtn small" href="${RAW}" target="_blank" rel="noopener">or open it</a></li>
      <li><b>Storage & Databases → KV → Create</b> a namespace named <b>pita</b>. Then open the worker → <b>Settings → Bindings → Add → KV namespace</b>: variable name <b>KV</b>, namespace <b>pita</b> → Save / Deploy.</li>
      <li>Worker → <b>Settings → Trigger events → Add → Cron trigger</b> → every minute (<code>* * * * *</code>) → Add.</li>
      <li>Copy the worker address (ends with <b>.workers.dev</b>) and paste it here:</li>
    </ol>
    <div class="rm-add"><input class="in" id="rmPushUrl" placeholder="https://pita-push.yourname.workers.dev" inputmode="url" autocomplete="off"><button class="btn" type="button" data-rm="pconnect">Connect</button></div></div>`;
  const ios = isIOS() && !standalone();
  return `<div class="rm-sec rm-push"><b>📲 Pita notifications</b> <span class="tag" style="--cb:#E3F4EA;--cf:var(--good)">connected</span>
    <p class="small">${p.pushCount || 0} notifications scheduled · updated ${ago(p.pushLast)}${pInfo && pInfo.cron === false ? `<br><span class="neg">Pita hasn't seen the server's every-minute timer yet (it checks in every 10 minutes). If this still shows after 15 minutes, check step 5 (Cron trigger). "Send a test" works without it.</span>` : pInfo && pInfo.cron ? `<br>Server timer: running ✓` : ""}</p>
    ${pErr ? `<p class="small neg">${esc(pErr)}</p>` : ""}
    <p class="small">This ${devName()}: <b>${devOn() ? "on ✓" : "off"}</b>${ios ? `<br><span class="neg">First add Pita to your Home Screen (Share → Add to Home Screen) and open it from that icon. iPad and iPhone only allow notifications there.</span>` : ""}</p>
    <div class="btn-row">${devOn() ? `<button class="btn ghost small" type="button" data-rm="pdevoff">Turn off on this ${devName()}</button>` : `<button class="btn small" type="button" data-rm="pdev">📲 Turn on for this ${devName()}</button>`}<button class="btn ghost small" type="button" data-rm="ptest">Send a test</button><button class="btn ghost small" type="button" data-rm="pttest">⏱️ Test the timer (2 min)</button><button class="btn ghost small" type="button" data-rm="pdisc">Disconnect server</button></div>
    <p class="small muted">Do this once on each device (phone and iPad). All devices share the same reminders.</p>
    ${comingUp()}</div>`;
}
function gcalSection(){
  const p = prefs();
  return `<details class="rm-sec"${p.on ? " open" : ""}><summary><b>📅 Also put them in Google Calendar</b> <span class="small muted">(optional${p.on ? ", on" : ""})</span></summary>
    <p class="small">Pita fills her own calendar <b>Pita 🎀 Reminders</b> in your Google account. Needs the Google Calendar app with notifications on. If Pita notifications are on too, you will get each reminder twice.</p>
    <div class="btn-row">${p.on ? `<button class="btn ghost small" type="button" data-rm="sync">Update calendar now</button><button class="btn ghost small" type="button" data-rm="off">Turn Google Calendar off</button>` : `<button class="btn ghost small" type="button" data-rm="connect">Turn on Google Calendar</button>`}</div></details>`;
}
let sheetOpen = false;
function refreshSheet(){ const el = $("rmPushSec"); if(el && sheetOpen) el.innerHTML = pushSection(); }
function openSettings(){
  const p = prefs(); sheetOpen = true;
  if(pushOn()) papi("/setup").then(j => { pInfo = j; refreshSheet(); }).catch(() => {});
  if(!workerCode) fetch("push-worker.js", {cache:"no-store"}).then(r => r.ok ? r.text() : "").then(t => { workerCode = t; }).catch(() => {});
  openP("🔔 Reminders", `
    <div id="rmPushSec">${pushSection()}</div>
    <h3 class="rm-h">What should ring</h3>
    <div class="rm-sec"><b>📌 To-dos with a time</b>${chips("todo")}<p class="small muted">Up to 5. To-dos without a time ring the evening before (19:00) and at <input class="in rm-time" type="time" id="rmNoTime" value="${esc(p.noTime)}"> on the day.</p></div>
    <div class="rm-sec"><b>📚 Classes</b> <span class="small muted">(next 14 days, moved and cancelled classes included)</span>${chips("cls")}</div>
    <div class="rm-sec"><b>🗓️ Your events</b>${chips("ev")}</div>
    <div class="rm-sec"><b>🌅 Daily anchors</b> <span class="small muted">(skipped once you tick it on Today)</span><div class="vchips">${ANC.map(([id, t, tm]) => `<button type="button" class="vchip ${(p.anc || {})[id] ? "ok" : ""}" data-rm="anc" data-id="${id}">${(p.anc || {})[id] ? "✓ " : ""}${tm} ${esc(t.replace(/^\S+\s/, "").split(/[.!]/)[0])}</button>`).join("")}</div></div>
    <div class="rm-sec"><b>🕒 Timetable blocks</b> <span class="small muted">(next 7 days)</span><div class="vchips">${Object.keys(BLK).map(k => `<button type="button" class="vchip ${arr(p.blkTypes).includes(k) ? "ok" : ""}" data-rm="blk" data-k="${k}">${arr(p.blkTypes).includes(k) ? "✓ " : ""}${BLK[k][0]} ${BLK[k][1]}</button>`).join("")}</div><div class="small muted" style="margin-top:6px">When:</div>${chips("blk")}</div>
    <div class="rm-sec"><label class="rm-sw"><input type="checkbox" id="rmLomba" ${p.lomba ? "checked" : ""}> 🏆 Lomba deadlines (3 days and 1 day before at 19:00, and 08:00 on the day)</label>
      <label class="rm-sw"><input type="checkbox" id="rmMission" ${p.mission ? "checked" : ""}> 🗣️ Today's English mission at your daily reminder times (stops once it's done)</label></div>
    <div class="rm-sec"><b>⏰ Alarms</b><div id="rmAlarms">${alarmRows()}</div>
      <div class="rm-add"><input class="in rm-time" type="time" id="rmAlT" value="05:00"><input class="in" id="rmAlL" placeholder="Label, e.g. Wake up 🌅" maxlength="60">
      <div class="vchips" id="rmAlD">${DAYN.map((n, i) => `<button type="button" class="vchip ok" data-rm="alday" data-d="${i}">${n}</button>`).join("")}</div>
      <button class="btn ghost" type="button" data-rm="aladd">+ Add alarm</button></div></div>
    ${gcalSection()}
    <div class="btn-row"><button class="btn" type="button" data-rm="save">Save</button></div>
    <p class="small muted" id="rmVer"></p>`, () => { sheetOpen = false; });
  try{ caches.keys().then(k => { const v = k.find(x => /^azel-planner-v\d+/.test(x)); const el = $("rmVer"); if(el && v) el.textContent = "App version: " + v.replace("azel-planner-", ""); }); }catch(e){}
}
function copyText(t){
  if(navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
  return new Promise((res, rej) => { try{ const ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); res(); }catch(e){ rej(e); } });
}
document.addEventListener("click", e => {
  const el = e.target.closest("[data-rm]"); if(!el) return;
  const a = el.dataset.rm, p = prefs();
  if(a === "connect"){ if(!prefs().on) savePrefs({on:true}); connect(); }
  else if(a === "sync"){ if(tokOk()) sync(true); else connect(); }
  else if(a === "settings") openSettings();
  else if(a === "copycode"){ if(!workerCode){ toast("Still loading the code. Tap again in a second, or use \"open it\"."); return; } copyText(workerCode).then(() => toast("Server code copied 📋 Paste it in the Cloudflare editor.")).catch(() => toast("Couldn't copy. Use \"open it\" and copy from there.")); }
  else if(a === "pconnect"){ el.disabled = true; pushConnect($("rmPushUrl").value).then(ok => { el.disabled = false; if(ok){ refreshSheet(); render(); pushUpload(false); } }); }
  else if(a === "pdev") pushEnableDevice();
  else if(a === "pdevoff") pushDisableDevice();
  else if(a === "ptest") pushTest();
  else if(a === "pttest") pushTimerTest();
  else if(a === "pdisc"){ P.twoTap ? P.twoTap(el, "Tap again to disconnect", () => { pushDisableDevice(); savePrefs({pushUrl:""}); lsSet(PUSH_UP, []); refreshSheet(); render(); }) : null; }
  else if(a === "min"){ const k = el.dataset.k, m = +el.dataset.m; let cur = arr(p[k]).slice(); cur = cur.includes(m) ? cur.filter(x => x !== m) : cur.concat(m); if(cur.length > 5){ toast("Up to 5 reminders. Remove one first."); return; } cur.sort((x, y) => y - x); savePrefs({[k]:cur}); el.classList.toggle("ok"); el.textContent = (cur.includes(m) ? "✓ " : "") + MIN_LABEL(m); }
  else if(a === "alday") el.classList.toggle("ok");
  else if(a === "anc"){ const anc = Object.assign({}, DEF.anc, p.anc || {}); anc[el.dataset.id] = !anc[el.dataset.id]; savePrefs({anc}); const lbl = el.textContent.replace(/^✓ /, ""); el.classList.toggle("ok", anc[el.dataset.id]); el.textContent = (anc[el.dataset.id] ? "✓ " : "") + lbl; }
  else if(a === "blk"){ const k = el.dataset.k; let t = arr(p.blkTypes).slice(); t = t.includes(k) ? t.filter(x => x !== k) : t.concat(k); savePrefs({blkTypes:t}); el.classList.toggle("ok", t.includes(k)); el.textContent = (t.includes(k) ? "✓ " : "") + BLK[k][0] + " " + BLK[k][1]; }
  else if(a === "aladd"){
    const t = $("rmAlT").value, l = $("rmAlL").value.trim(), days = [...document.querySelectorAll("#rmAlD .vchip.ok")].map(b => +b.dataset.d);
    if(!t){ toast("Pick a time first."); return; } if(!days.length){ toast("Pick at least one day."); return; }
    savePrefs({alarms:arr(p.alarms).concat({id:"al" + Date.now().toString(36), time:t, label:l, days})}); $("rmAlarms").innerHTML = alarmRows(); $("rmAlL").value = ""; toast("Alarm added ⏰");
  }
  else if(a === "altog"){ savePrefs({alarms:arr(p.alarms).map(x => x.id === el.dataset.id ? Object.assign({}, x, {off:!x.off}) : x)}); $("rmAlarms").innerHTML = alarmRows(); }
  else if(a === "aldel"){ savePrefs({alarms:arr(p.alarms).filter(x => x.id !== el.dataset.id)}); $("rmAlarms").innerHTML = alarmRows(); }
  else if(a === "save"){
    savePrefs({noTime:$("rmNoTime").value || "07:30", lomba:$("rmLomba").checked, mission:$("rmMission").checked});
    closeP(); if(pushOn()) pushUpload(true); if(prefs().on && tokOk()) sync(true);
  }
  else if(a === "off"){ P.twoTap ? P.twoTap(el, "Tap again to turn off", () => { savePrefs({on:false}); closeP(); toast("Google Calendar reminders are off. Pita's calendar stays; you can delete it in Google Calendar."); render(); }) : null; }
});
window.__remind = {wanted, sync, connect, body, tick, pushItems, pushUpload, pushConnect, pushEnableDevice};
setTimeout(render, 0);
})();
