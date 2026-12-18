/* Follow-ups: Pita watches your Gmail and tells you which guest emails need you.
   Read-only Gmail access (gmail.readonly) through Google's own sign-in, in this browser only.
   Email content is never saved: only your marks (thread id + Done / Snooze / note) go to the "mailmarks" collection. */
(function(){
"use strict";
const P = window.__plannerAPI; if(!P) return;
const {$, esc, put, del, byId, D, toast, openP, closeP, today} = P;
const arr = x => Array.isArray(x) ? x : [];
const API = "https://gmail.googleapis.com/gmail/v1/users/me";
const SCOPE = "https://www.googleapis.com/auth/gmail.readonly";
const TKEY = "azel-mail-token", SEEN = "azel-mail-seen", NUDGED = "azel-mail-nudged";
const ls = { get(k, d){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
const ss = { get(k){ try{ return JSON.parse(sessionStorage.getItem(k) || "null"); }catch(e){ return null; } }, set(k, v){ try{ v==null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };

/* ---------- settings ---------- */
const settings = () => Object.assign({clientId:"", watch:"", boss:"", every:3, followDays:3, days:120, sound:true, sysNotif:false, quietFrom:22, quietTo:5}, byId("prefs","mail") || {});
const saveSettings = p => put("prefs", Object.assign({}, byId("prefs","mail") || {}, p, {id:"mail"}));
const marks = () => D.cols.mailmarks || [];
const markOf = id => byId("mailmarks", id);

/* ---------- Google sign-in (token lives only in this browser tab) ---------- */
let tok = ss.get(TKEY), tokenClient = null, gisP = null, me = "", busy = false, lastErr = "", lastCheck = 0;
const tokenOk = () => tok && tok.exp > Date.now() + 60000;
function loadGis(){
  if(window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
  if(!gisP) gisP = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = res; s.onerror = () => { gisP = null; rej(new Error("gis")); }; document.head.appendChild(s); });
  return gisP;
}
async function connect(silent){
  const st = settings();
  if(!st.clientId){ openSettings(); return; }
  try{ await loadGis(); }catch(e){ toast("Couldn't load Google sign-in. Check your internet."); return; }
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: st.clientId.trim(), scope: SCOPE, login_hint: st.email || undefined,
    callback: r => {
      if(r && r.access_token){ tok = {t:r.access_token, exp: Date.now() + (r.expires_in||3600)*1000}; ss.set(TKEY, tok); lastErr = ""; check(true); }
      else { lastErr = (r && r.error) || "not allowed"; render(); }
    },
    error_callback: e => { lastErr = (e && e.type) === "popup_closed" ? "" : "Sign-in window was blocked or closed."; render(); }
  });
  tokenClient.requestAccessToken({prompt: silent ? "" : (st.email ? "" : "consent")});
}
function disconnect(){
  try{ if(tok && window.google) google.accounts.oauth2.revoke(tok.t, () => {}); }catch(e){}
  tok = null; ss.set(TKEY, null); threads = []; render(); toast("Gmail disconnected.");
}
async function g(path){
  if(!tokenOk()) throw Object.assign(new Error("token"), {code:401});
  const r = await fetch(API + path, {headers:{Authorization:"Bearer " + tok.t}});
  if(r.status === 401){ tok = null; ss.set(TKEY, null); throw Object.assign(new Error("token"), {code:401}); }
  if(!r.ok) throw Object.assign(new Error("gmail " + r.status), {code:r.status});
  return r.json();
}

/* ---------- reading threads ---------- */
let threads = [];               // [{id, subject, msgs:[{id,from,fromName,to,cc,date,snippet}], last, hist}]
const cache = new Map();        // threadId -> {hist, data}
const addr = s => (String(s||"").match(/<([^>]+)>/) || [null, String(s||"")])[1].trim().toLowerCase();
const nameOf = s => { const m = String(s||"").match(/^\s*"?([^"<]+?)"?\s*</); return m ? m[1].trim() : addr(s).split("@")[0]; };
const list = s => String(s||"").split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(addr).filter(Boolean);
const hdr = (m, n) => { const h = arr(m.payload && m.payload.headers).find(x => x.name.toLowerCase() === n.toLowerCase()); return h ? h.value : ""; };
const decodeEnt = s => { const t = document.createElement("textarea"); t.innerHTML = s || ""; return t.value; };
function query(){
  const st = settings(), w = st.watch.trim();
  return `(is:starred${w ? " OR " + w.split(/[\s,]+/).filter(Boolean).map(x => x.includes(":") ? x : "from:" + x).join(" OR ") : ""}) newer_than:${st.days}d -in:spam -in:trash`;
}
async function check(manual){
  if(busy) return; if(!tokenOk()){ render(); return; }
  busy = true; render();
  try{
    if(!me){ const p = await g("/profile"); me = String(p.emailAddress||"").toLowerCase(); if(settings().email !== me) saveSettings({email: me}); }
    const res = await g("/threads?maxResults=60&q=" + encodeURIComponent(query()));
    const out = [];
    for(const t of arr(res.threads)){
      const c = cache.get(t.id);
      if(c && c.hist === t.historyId){ out.push(c.data); continue; }
      const full = await g(`/threads/${t.id}?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Cc&metadataHeaders=Subject&metadataHeaders=Date`);
      const msgs = arr(full.messages).filter(m => !arr(m.labelIds).includes("DRAFT")).map(m => ({id:m.id, from:addr(hdr(m,"From")), fromName:nameOf(hdr(m,"From")), to:list(hdr(m,"To")), cc:list(hdr(m,"Cc")), date:+m.internalDate, snippet:decodeEnt(m.snippet), subject:hdr(m,"Subject"), labels:arr(m.labelIds)}));
      if(!msgs.length) continue;
      const data = {id:t.id, hist:t.historyId, msgs, last:msgs[msgs.length-1], subject: cleanSubj(msgs[0].subject || msgs[msgs.length-1].subject)};
      cache.set(t.id, {hist:t.historyId, data}); out.push(data);
    }
    threads = out.sort((a,b) => b.last.date - a.last.date);
    lastCheck = Date.now(); lastErr = "";
    notifyNew(manual);
  }catch(e){
    lastErr = e.code === 401 ? "" : e.code === 403 ? "Gmail said no (403). Is the Gmail API turned on in your Google Cloud project?" : "Couldn't reach Gmail. Pita will try again.";
  }
  busy = false; render();
}
const cleanSubj = s => String(s||"(no subject)").replace(/^\s*((re|fwd?|aw|wg)\s*:\s*)+/i, "").trim() || "(no subject)";

/* ---------- who is waiting for whom ---------- */
let bossSaved = false;
function boss(){
  const st = settings(); if(st.boss) return st.boss.toLowerCase();
  // the person who is in the most conversations with you (Mr. Ray is in nearly all of them; a guest is in one)
  const n = {}; threads.forEach(t => { const inT = new Set(); t.msgs.forEach(m => [m.from, ...m.to, ...m.cc].forEach(a => { if(a && a !== me && !/no-?reply|notification/.test(a)) inT.add(a); })); inT.forEach(a => n[a] = (n[a]||0) + 1); });
  const top = Object.keys(n).sort((a,b) => n[b]-n[a]);
  const b = top[0] || "";
  if(b && threads.length >= 4 && n[b] >= 3 && n[b] > (n[top[1]]||0) + 1 && !bossSaved){ bossSaved = true; saveSettings({boss: b}); }
  return b;
}
const THANKS = /^(.{0,12})?((?:👍|🙏|🤙|🙌)|(?:thanks?|thank you|great|perfect|ok(?:ay)?|good job|nice|cool|awesome|sounds good|see you)\b)[^?]{0,70}$/i;
const CLOSING = /^(dear [^,]{1,40},\s*)?you(?:'re| are)\s+(?:most|very|so)?\s*welcome/i;
// automatic senders (Google, forms, shops, apps): no person is waiting for you
const AUTO = /(no-?reply|do-?not-?reply|notifications?|mailer-daemon|newsletter|receipts?|bounce|transactional)/i;
function bossName(){
  const b = boss(); if(!b) return "Mr. Ray";
  let m = null; for(const t of threads){ m = t.msgs.find(x => x.from === b); if(m) break; }
  const first = (m ? m.fromName : b.split("@")[0]).split(/\s+/)[0];
  return "Mr. " + first.charAt(0).toUpperCase() + first.slice(1);
}
// "ray": Mr. Ray is in the conversation · "people": someone wrote to you without him · "auto": automatic email
function kindOf(t){
  const b = boss();
  if(b && t.msgs.some(m => m.from === b || m.to.includes(b) || m.cc.includes(b))) return "ray";
  const f = t.msgs[0], cat = arr(f.labels).find(l => /^CATEGORY_/.test(l));
  if(!t.msgs.some(m => m.from === me) && (AUTO.test(f.from) || (cat && cat !== "CATEGORY_PERSONAL"))) return "auto";
  return "people";
}
function who(m){
  if(m.from === me) return "You";
  if(m.from === boss()) return bossName();
  const w = String(m.fromName || m.from).trim().split(/\s+/);
  return /^(mr|ms|mrs|dr|bu|pak)\.?$/i.test(w[0]) ? w.slice(0, 2).join(" ") : w[0];
}
function guestOf(t){
  const b = boss();
  if(kindOf(t) === "auto"){ const m = t.msgs[0]; return {email:m.from, name:m.fromName}; }
  const seen = {};
  t.msgs.forEach(m => [m.from, ...m.to, ...m.cc].forEach(a => { if(a && a !== me && a !== b && !AUTO.test(a)) seen[a] = seen[a] || (a === m.from ? m.fromName : ""); }));
  const a = Object.keys(seen)[0];
  if(!a) return {email:b, name: b ? bossName() : "(only you)"};
  let n = seen[a]; if(!n){ const m = t.msgs.find(x => x.from === a); n = m ? m.fromName : a.split("@")[0]; }
  return {email:a, name:n};
}
function stateOf(t){
  const L = t.last, b = boss(), days = Math.floor((Date.now() - L.date) / 864e5), mk = markOf(t.id);
  const forceOpen = mk && mk.msg === L.id && mk.status === "open";
  if(mk && mk.msg === L.id){
    if(mk.status === "done") return {k:"done", why:"You marked it done"};
    if(mk.status === "snooze" && mk.until > today()) return {k:"snoozed", why:"Snoozed until " + P.fmtD(mk.until)};
  }
  if(kindOf(t) === "auto") return {k:"fyi", why:"Automatic email. No reply needed", days};
  const ext = [...L.to, ...L.cc].some(a => a !== me && a !== b), R = bossName(), G = guestOf(t).name.split(" ")[0];
  const short = s => s.replace(/\s+/g," ").trim().split(/On (Mon|Tue|Wed|Thu|Fri|Sat|Sun),/)[0];
  if(L.from === me){
    if(!forceOpen && CLOSING.test(L.snippet) && t.msgs.length > 2) return {k:"done", why:"Looks finished (your thank-you was last)", auto:true};
    if(ext) return days >= settings().followDays ? {k:"nudge", why:`You wrote ${days} days ago. No answer yet`, days} : {k:"wguest", why:`Waiting for ${G}`, days};
    return {k:"wboss", why:`Waiting for ${R}`, days};
  }
  if(L.from === b){
    if(!forceOpen && THANKS.test(short(L.snippet))) return {k:"done", why:R + " closed it (" + short(L.snippet).slice(0,40) + ")", auto:true};
    if(ext && !L.to.includes(me)) return {k:"wguest", why:`${R} replied to ${G}`, days};
    return {k:"you", why: /^\s*fwd?:/i.test(L.subject) ? `${R} forwarded this to you` : ext ? `${R} brought you in` : `${R} wrote to you`, days};
  }
  if(!forceOpen && THANKS.test(short(L.snippet)) && t.msgs.length > 2) return {k:"done", why:`${who(L)} said thanks`, auto:true};
  return {k:"you", why: `${who(L)} replied`, days};
}
const GROUPS = [["you","Needs you","red"],["nudge","Follow up?","orange"],["wguest","Waiting for a reply","yellow"],["wboss","Waiting for your boss","blue"],["fyi","Starred updates","blue"],["snoozed","Snoozed","purple"],["done","Done","green"]];
const TABS = [["ray","Mr. Ray"],["people","People"],["auto","Auto emails"]];

/* ---------- Pita pops up: cute notification + sound ---------- */
let ac = null;
function audio(){ try{ if(!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if(ac.state === "suspended") ac.resume(); }catch(e){} return ac; }
["pointerdown","keydown"].forEach(ev => document.addEventListener(ev, () => audio(), {passive:true}));
function quiet(){ const st = settings(), h = new Date().getHours(); return st.quietFrom > st.quietTo ? (h >= st.quietFrom || h < st.quietTo) : (h >= st.quietFrom && h < st.quietTo); }
function chime(kind){
  if(!settings().sound || quiet()) return;
  const a = audio(); if(!a || a.state !== "running") return;
  const notes = kind === "soft" ? [[659.25,0],[880,.13]] : [[783.99,0],[1046.5,.11],[1318.5,.22],[1567.98,.36]];   // G5 C6 E6 G6 sparkle
  const t0 = a.currentTime + .02;
  notes.forEach(([f, d], i) => {
    const o = a.createOscillator(), o2 = a.createOscillator(), gn = a.createGain();
    o.type = "sine"; o2.type = "triangle"; o.frequency.value = f; o2.frequency.value = f * 2;
    const g2 = a.createGain(); g2.gain.value = .12;
    o.connect(gn); o2.connect(g2); g2.connect(gn); gn.connect(a.destination);
    const s = t0 + d, peak = kind === "soft" ? .09 : .14;
    gn.gain.setValueAtTime(0, s); gn.gain.linearRampToValueAtTime(peak, s + .015); gn.gain.exponentialRampToValueAtTime(.0008, s + (i === notes.length-1 ? .9 : .4));
    o.start(s); o2.start(s); o.stop(s + 1); o2.stop(s + 1);
  });
}
let popQ = [], popOn = false, popPita = null, popCur = null;
function pop(item){ popQ.push(item); if(!popOn) nextPop(); }
function nextPop(){
  const it = popQ.shift(); const box = $("mailPop");
  if(!it){ popOn = false; box.classList.remove("show"); setTimeout(() => { if(!popOn){ box.hidden = true; if(popPita){ popPita.destroy && popPita.destroy(); popPita = null; } } }, 380); return; }
  popOn = true; box.hidden = false; popCur = it;
  box.innerHTML = `<div class="mp-pita" id="mpPita"></div><div class="mp-b"><b>${esc(it.title)}</b><span>${esc(it.text)}</span>
    <div class="mp-acts"><button class="btn small" type="button" data-mp="open" data-id="${esc(it.id||"")}">${it.id ? "Open" : it.go ? "Let's go" : "Show me"}</button><button class="btn ghost small" type="button" data-mp="later">Later</button></div></div>`;
  if(window.Pita){ if(popPita && popPita.destroy) popPita.destroy(); popPita = window.Pita.create($("mpPita"), {mood: it.mood || "surprised"}); setTimeout(() => { if(popPita){ popPita.mood("happy"); popPita.poke && popPita.poke(); } }, 700); }
  requestAnimationFrame(() => box.classList.add("show"));
  chime(it.soft ? "soft" : "pop");
  clearTimeout(nextPop.t); nextPop.t = setTimeout(() => { box.classList.remove("show"); setTimeout(nextPop, 380); }, 12000);
}
async function sysNote(title, body, id){
  if(!settings().sysNotif || !document.hidden || !("Notification" in window) || Notification.permission !== "granted") return;
  try{ const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); const o = {body, tag: "mail-" + (id||""), icon: "icon-192.png", badge: "icon-192.png"};
    if(reg && reg.showNotification) reg.showNotification(title, o); else new Notification(title, o); }catch(e){}
}
function notifyNew(manual){
  const seen = ls.get(SEEN, null), first = !seen, nowSeen = {}, fresh = [];
  threads.forEach(t => { nowSeen[t.id] = t.last.id; if(!first && seen[t.id] !== t.last.id && t.last.from !== me && kindOf(t) !== "auto") fresh.push(t); });
  ls.set(SEEN, nowSeen);
  fresh.slice(0, 3).forEach(t => {
    const s = stateOf(t), L = t.last, w = who(L), fromBoss = L.from === boss();
    const title = s.k === "done" ? `${w} wrote back` : fromBoss && /^\s*fwd?:/i.test(L.subject) ? `📬 ${w} forwarded an email` : fromBoss ? `📬 ${w} wrote to you` : kindOf(t) === "ray" ? `📬 ${w} replied` : `📬 New from ${w}`;
    const item = {id:t.id, title, text: `${t.subject}${kindOf(t) === "ray" && !fromBoss ? " (with " + bossName() + ")" : ""}: “${t.last.snippet.slice(0, 90)}${t.last.snippet.length > 90 ? "…" : ""}”`, mood: s.k === "done" ? "happy" : "surprised", soft: s.k === "done"};
    pop(item); sysNote(item.title, item.text, t.id);
  });
  if(fresh.length > 3) pop({title:`${fresh.length - 3} more new emails`, text:"Open Emails to see them all.", mood:"asking"});
  // gentle follow-up nudges: once a day, only for threads that just crossed the limit
  const nd = ls.get(NUDGED, {}), d = today(), due = threads.filter(t => stateOf(t).k === "nudge" && nd[t.id] !== t.last.id);
  if(due.length && !first){
    due.forEach(t => nd[t.id] = t.last.id); ls.set(NUDGED, nd);
    const t = due[0], n = guestOf(t).name.split(" ")[0];
    pop({id:t.id, title: due.length > 1 ? `${due.length} guests haven't answered` : `Follow up with ${n}?`, text: `It's been ${stateOf(t).days} days since you wrote about “${t.subject}”.`, mood:"asking", soft:true});
  } else if(first){ due.forEach(t => nd[t.id] = t.last.id); ls.set(NUDGED, nd); if(manual) toast("Pita is now watching your emails ✨"); }
  const needs = threads.filter(t => stateOf(t).k === "you").length;
  const dot = $("mailDot"); if(dot) dot.hidden = !needs;
  document.title = needs ? `(${needs}) Azel's Study Planner` : "Azel's Study Planner";
}

/* ---------- polling: "real time" while the app is open ---------- */
let pollT = null;
function schedule(){
  clearInterval(pollT);
  pollT = setInterval(() => { if(!document.hidden && tokenOk()) check(false); else if(!tokenOk()) render(); }, Math.max(1, settings().every) * 60000);
}
document.addEventListener("visibilitychange", () => { if(!document.hidden && tokenOk() && Date.now() - lastCheck > 45000) check(false); });

/* ---------- views ---------- */
let filter = "open", tab = "ray";
function render(){
  renderCard();
  const v = $("view-followups"); if(!v) return;
  const st = settings();
  if(!st.clientId){ v.innerHTML = head() + setupHtml(); return; }
  if(!tokenOk()){
    v.innerHTML = head() + `<div class="card"><h3>${threads.length ? "Reconnect Gmail" : "Connect your Gmail"}</h3>
      <p class="small">${threads.length ? "Google's sign-in lasts about an hour. One tap and Pita keeps watching." : "Pita reads your starred emails (read-only) and tells you which ones need you."}</p>
      ${lastErr ? `<p class="small neg">${esc(lastErr)}</p>` : ""}
      <div class="btn-row"><button class="btn" type="button" data-mf="connect">${threads.length ? "Reconnect" : "Connect Gmail"}</button><button class="btn ghost small" type="button" data-mf="settings">Settings</button></div></div>` + (threads.length ? listHtml() : "");
    return;
  }
  v.innerHTML = head() + `<div class="card mf-bar"><div class="small">${busy ? "Pita is checking…" : lastCheck ? `Checked ${ago(lastCheck)} · next check in ${st.every} min` : "Not checked yet"}${lastErr ? ` · <span class="neg">${esc(lastErr)}</span>` : ""}</div>
    <div class="btn-row"><button class="btn small" type="button" data-mf="check" ${busy ? "disabled" : ""}>Check now</button><button class="btn ghost small" type="button" data-mf="settings">Settings</button></div></div>` + listHtml();
}
function head(){
  const n = threads.filter(t => stateOf(t).k === "you").length, f = threads.filter(t => stateOf(t).k === "nudge").length;
  return `<div class="card vhero"><div class="pita-wrap small-pita" id="mfPita"></div><div style="min-width:0"><div class="label">Starred emails</div><h2>Follow-ups</h2>
    <p class="small">${threads.length ? (n || f ? `${n ? `<b>${n}</b> need${n>1?"":"s"} you` : ""}${n && f ? " · " : ""}${f ? `<b>${f}</b> to follow up` : ""}` : "All caught up ✨") : "Pita watches your starred emails for you."}</p></div></div>`;
}
let heroPita = null;
function mountHero(){ const el = $("mfPita"); if(el && window.Pita && !el.childElementCount){ if(heroPita && heroPita.destroy) try{ heroPita.destroy(); }catch(e){} heroPita = window.Pita.create(el, {mood: threads.some(t => stateOf(t).k === "you") ? "asking" : "happy"}); } }
function listHtml(){
  if(!threads.length) return `<div class="card"><p class="small">No starred emails found in the last ${settings().days} days.</p></div>`;
  const cnt = k => threads.filter(t => kindOf(t) === k && ["you","nudge"].includes(stateOf(t).k)).length;
  const tabs = `<div class="segs mf-tabs" role="group" aria-label="Which emails">${TABS.map(([k, l]) => { const n = threads.filter(t => kindOf(t) === k).length, need = k === "auto" ? 0 : cnt(k);
    return `<button type="button" data-mf="tab" data-v="${k}" aria-pressed="${tab===k}">${esc(k === "ray" ? bossName() : l)} <span class="mf-n">${n}</span>${need ? `<span class="mf-need">${need}</span>` : ""}</button>`; }).join("")}</div>`;
  const mine = threads.filter(t => kindOf(t) === tab);
  const by = {}; mine.forEach(t => { const s = stateOf(t); (by[s.k] = by[s.k] || []).push([t, s]); });
  const open = GROUPS.filter(([k]) => k !== "done" && k !== "snoozed");
  const show = filter === "open" ? open : GROUPS;
  const nOld = mine.filter(t => { const k = stateOf(t).k; return (k === "wguest" || k === "wboss" || k === "nudge") && Date.now() - t.last.date > 14*864e5; }).length;
  const hint = tab === "ray" ? `Everything ${bossName()} sent, forwarded or CC'd you on.` : tab === "people" ? "Starred emails from guests or anyone else, without " + bossName() + "." : "Starred emails from apps and websites. Pita stays quiet about these.";
  const nAuto = tab === "auto" ? mine.filter(t => stateOf(t).k === "fyi").length : 0;
  return tabs + `<p class="small mf-hint">${esc(hint)}</p>` + (!mine.length ? `<div class="card"><p class="small">Nothing here.</p></div>` : "") + `<div class="segs" role="group" aria-label="Show"><button type="button" data-mf="filter" data-v="open" aria-pressed="${filter==="open"}">Open</button><button type="button" data-mf="filter" data-v="all" aria-pressed="${filter==="all"}">All</button></div>`
    + show.map(([k, label, hue]) => { const rows = by[k] || []; if(!rows.length) return "";
      return `<div class="section"><div class="section-head"><h2 class="mf-h mf-${hue}">${esc(k === "wboss" ? "Waiting for " + bossName() : label)}</h2><span class="muted mono">${rows.length}</span></div>`
        + rows.map(([t, s]) => { const gst = guestOf(t);
          return `<button class="card mf-row" type="button" data-mf="open" data-id="${esc(t.id)}"><div class="mf-top"><b>${esc(gst.name)}</b><span class="small muted">${esc(ago(t.last.date))}</span></div>
            <div class="mf-subj">${esc(t.subject)}</div><div class="small mf-why mf-${hue}">${esc(s.why)}</div>
            <div class="small mf-snip">${esc(who(t.last) + ": " + t.last.snippet.slice(0, 120))}</div></button>`; }).join("") + `</div>`; }).join("")
    + (nAuto ? `<div class="btn-row"><button class="btn ghost small" type="button" data-mf="autodone">Mark all ${nAuto} auto emails as done</button></div>` : "")
    + (nOld ? `<div class="card"><p class="small">${nOld} open conversation${nOld>1?"s are":" is"} older than 2 weeks. If those trips are over, you can close them in one go.</p><div class="btn-row"><button class="btn ghost small" type="button" data-mf="closeold">Mark ${nOld} old one${nOld>1?"s":""} as done</button></div></div>` : "");
}
function setupHtml(){
  return `<div class="card"><h3>Set up (one time, about 10 minutes)</h3>
    <p class="small">Pita needs a <b>Client ID</b> from your own Google Cloud project, so only your app can ask Google for your emails. It's free and needs no billing.</p>
    <ol class="small mf-steps">
      <li>Open <a href="https://console.cloud.google.com/" target="_blank" rel="noopener">console.cloud.google.com</a> and pick your project <b>azel-planner</b> (the same one as Firebase).</li>
      <li>Search <b>Gmail API</b> → <b>Enable</b>.</li>
      <li>Go to <b>Google Auth Platform</b> (OAuth consent screen) → Get started. App name: <i>Azel Planner</i>, your email, Audience: <b>External</b>. Then in <b>Audience</b>, add your own Gmail as a <b>Test user</b>.</li>
      <li><b>Clients</b> → Create client → <b>Web application</b>. Under <b>Authorized JavaScript origins</b> add <code>https://azelaptadahayu.github.io</code> → Create.</li>
      <li>Copy the <b>Client ID</b> (it ends with <code>.apps.googleusercontent.com</code>) and paste it below.</li>
    </ol>
    <div class="field"><label for="mfCid">Client ID</label><input class="in" id="mfCid" autocomplete="off" spellcheck="false" placeholder="1234…apps.googleusercontent.com"></div>
    <div class="btn-row"><button class="btn" type="button" data-mf="savecid">Save and connect</button></div>
    <p class="small muted">When Google says “Google hasn't verified this app”, tap <b>Continue</b>: it's your own app. Pita can only <b>read</b>. She can't send, delete or change emails. Email text stays in this browser and is never saved to your planner.</p></div>`;
}
function renderCard(){
  const c = $("mailCard"); if(!c) return;
  const st = settings(); if(!st.clientId){ c.hidden = true; return; }
  const n = threads.filter(t => stateOf(t).k === "you").length, f = threads.filter(t => stateOf(t).k === "nudge").length;
  c.hidden = false;
  c.innerHTML = `<button class="mf-today" type="button" data-mf="goto"><span class="mf-ic">📬</span><span><b>Starred emails</b><br><span class="small">${!tokenOk() ? "Tap to reconnect Gmail" : busy && !threads.length ? "Pita is checking…" : n || f ? `${n ? n + (n > 1 ? " need you" : " needs you") : ""}${n && f ? " · " : ""}${f ? f + " to follow up" : ""}` : "All caught up ✨"}</span></span><span class="muted">›</span></button>`;
}
const ago = t => { const m = Math.round((Date.now() - t) / 60000); if(m < 1) return "just now"; if(m < 60) return m + " min ago"; const h = Math.round(m/60); if(h < 24) return h + " h ago"; const d = Math.round(h/24); return d === 1 ? "yesterday" : d + " days ago"; };

/* ---------- one conversation ---------- */
function openThread(id){
  const t = threads.find(x => x.id === id); if(!t) return;
  const s = stateOf(t), gst = guestOf(t), mk = markOf(t.id) || {};
  const url = `https://mail.google.com/mail/?authuser=${encodeURIComponent(me || settings().email || "")}#all/${t.id}`;
  openP(gst.name, `
    <p class="small"><b>${esc(t.subject)}</b></p>
    <div class="mf-state small">${esc(s.why)}</div>
    <div class="mf-msgs">${t.msgs.slice(-6).map(m => `<div class="mf-msg ${m.from === me ? "me" : ""}"><div class="small"><b>${esc(m.from === me ? "You" : m.from === boss() ? bossName() + " (" + m.fromName + ")" : m.fromName)}</b> · ${esc(new Date(m.date).toLocaleString([], {day:"numeric", month:"short", hour:"2-digit", minute:"2-digit"}))}</div><div class="small">${esc(m.snippet)}</div></div>`).join("")}</div>
    <div id="mfAi"></div>
    <div class="field"><label for="mfNote">My note</label><input class="in" id="mfNote" value="${esc(mk.note || "")}" placeholder="e.g. Ask Mr. Ray about the booties"></div>
    <div class="btn-row"><button class="btn" type="button" data-mf="ai" data-id="${esc(t.id)}">✨ Where did we stop? (AI)</button><a class="btn ghost" href="${esc(url)}" target="_blank" rel="noopener">Open in Gmail</a></div>
    <div class="btn-row">${s.k === "done" ? `<button class="btn ghost small" type="button" data-mf="reopen" data-id="${esc(t.id)}">Open again</button>` : `<button class="btn ghost small" type="button" data-mf="done" data-id="${esc(t.id)}">✓ Done</button>`}
      <button class="btn ghost small" type="button" data-mf="snooze" data-d="1" data-id="${esc(t.id)}">Tomorrow</button><button class="btn ghost small" type="button" data-mf="snooze" data-d="3" data-id="${esc(t.id)}">In 3 days</button><button class="btn ghost small" type="button" data-mf="snooze" data-d="7" data-id="${esc(t.id)}">Next week</button></div>
    <p class="small muted">Done and Snooze stay until a new email comes in this conversation.</p>`, () => { const n = $("mfNote"); if(n && n.value !== (mk.note||"")) setMark(t, {note: n.value}); });
}
function setMark(t, patch){
  const old = markOf(t.id) || {id:t.id};
  put("mailmarks", Object.assign({}, old, patch, {id:t.id, msg: patch.status !== undefined ? t.last.id : (old.msg || t.last.id), at: Date.now()}));
}
const b64 = s => { try{ return decodeURIComponent(escape(atob(String(s).replace(/-/g,"+").replace(/_/g,"/")))); }catch(e){ try{ return atob(String(s).replace(/-/g,"+").replace(/_/g,"/")); }catch(e2){ return ""; } } };
function bodyText(p){
  if(!p) return "";
  if(p.mimeType === "text/plain" && p.body && p.body.data) return b64(p.body.data);
  for(const x of arr(p.parts)){ const t = bodyText(x); if(t) return t; }
  if(p.mimeType === "text/html" && p.body && p.body.data){ const d = document.createElement("div"); d.innerHTML = b64(p.body.data); return d.textContent; }
  return "";
}
const stripQuote = s => s.split(/\n\s*On [^\n]{5,120}(wrote|menulis):/)[0].split(/\n--\s*\n/)[0].replace(/\n{3,}/g, "\n\n").trim();
async function aiSummary(id){
  const t = threads.find(x => x.id === id), box = $("mfAi"); if(!t || !box) return;
  const ai = window.__ielts && window.__ielts.ai;
  if(!ai){ box.innerHTML = `<p class="small neg">Add your AI key in IELTS → Settings first.</p>`; return; }
  box.innerHTML = `<p class="small">Pita is reading the last emails…</p>`;
  try{
    const full = await g(`/threads/${id}?format=full`);
    const ms = arr(full.messages).slice(-5).map(m => `From: ${hdr(m,"From")}\nDate: ${hdr(m,"Date")}\n${stripQuote(bodyText(m.payload)).slice(0, 1800)}`).join("\n\n---\n\n");
    const r = await ai(`You help Azel, assistant to the general manager (Mr. Ray) of a surf resort, keep track of guest emails. Read the conversation and answer in simple English. Only use facts in the emails. Return only JSON.`,
      [{text:`Azel's email: ${me}. Mr. Ray's email: ${boss()}.\nSubject: ${t.subject}\n\n${ms}\n\nJSON {"ended": "where the conversation stopped, 1-2 sentences", "waitingOn": "who must act next: Azel, Mr. Ray, the guest, or nobody", "nextStep": "one small next step for Azel, or 'Nothing, it's finished'", "dates": "stay dates or deadlines mentioned, or ''"}`}], {temp:0.2});
    box.innerHTML = `<div class="card mf-ai"><div class="small"><b>Where it stopped:</b> ${esc(r.ended||"")}</div><div class="small"><b>Waiting on:</b> ${esc(r.waitingOn||"")}</div>${r.dates ? `<div class="small"><b>Dates:</b> ${esc(r.dates)}</div>` : ""}<div class="small"><b>Next step:</b> ${esc(r.nextStep||"")}</div></div>`;
  }catch(e){ box.innerHTML = `<p class="small neg">${esc(window.__ielts.errMsg ? window.__ielts.errMsg(e) : "Couldn't summarise this one.")}</p>`; }
}

/* ---------- settings sheet ---------- */
function openSettings(){
  const st = settings();
  openP("Follow-up settings", `
    <div class="field"><label for="mfS1">Client ID</label><input class="in" id="mfS1" value="${esc(st.clientId)}" autocomplete="off" spellcheck="false"></div>
    <div class="field"><label for="mfS2">Also watch emails from (not only starred)</label><input class="in" id="mfS2" value="${esc(st.watch)}" placeholder="e.g. ray@yourwork.com" autocomplete="off" spellcheck="false"><p class="small muted">Separate several with commas. New emails from them show up even before you star them.</p></div>
    <div class="field"><label for="mfS3">Your boss's email</label><input class="in" id="mfS3" value="${esc(st.boss)}" placeholder="${esc(boss() || "found by itself")}" autocomplete="off" spellcheck="false"></div>
    <div class="field"><label>Check every</label><div class="segs" role="group">${[1,3,5,10].map(n => `<button type="button" data-mfs="every" data-v="${n}" aria-pressed="${st.every===n}">${n} min</button>`).join("")}</div></div>
    <div class="field"><label>Suggest a follow-up after</label><div class="segs" role="group">${[2,3,5,7].map(n => `<button type="button" data-mfs="followDays" data-v="${n}" aria-pressed="${st.followDays===n}">${n} days</button>`).join("")}</div></div>
    <label class="anchor" style="border:0;padding:0"><input type="checkbox" id="mfS4" ${st.sound ? "checked" : ""}><span>Cute sound when Pita pops up</span></label>
    <label class="anchor" style="border:0;padding:0"><input type="checkbox" id="mfS5" ${st.sysNotif ? "checked" : ""}><span>Also show a phone/laptop notification when the app is in the background</span></label>
    <p class="small muted">Quiet hours: no sound from ${st.quietFrom}:00 to ${String(st.quietTo).padStart(2,"0")}:00 (your phone-off time).</p>
    <div class="btn-row"><button class="btn" type="button" data-mf="savesettings">Save</button><button class="btn ghost small" type="button" data-mf="testpop">▶ Test the pop-up</button>${tokenOk() ? `<button class="btn ghost small" type="button" data-mf="disconnect">Disconnect Gmail</button>` : ""}</div>`);
}

/* ---------- events ---------- */
document.addEventListener("click", async e => {
  const s = e.target.closest("[data-mfs]");
  if(s){ s.parentElement.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b === s)); s.dataset.picked = "1"; return; }
  const mp = e.target.closest("[data-mp]");
  if(mp){ clearTimeout(nextPop.t); const box = $("mailPop"); box.classList.remove("show"); setTimeout(nextPop, 300);
    if(mp.dataset.mp === "open" && popCur && popCur.go){ const go = popCur.go; setTimeout(go, 50); return; }
    if(mp.dataset.mp === "open"){ P.show("followups"); if(mp.dataset.id) setTimeout(() => openThread(mp.dataset.id), 250); } return; }
  const el = e.target.closest("[data-mf]"); if(!el) return;
  const a = el.dataset.mf, id = el.dataset.id, t = id && threads.find(x => x.id === id);
  switch(a){
    case "goto": P.show("followups"); if(!tokenOk() && settings().clientId) connect(true); break;
    case "connect": audio(); connect(!!threads.length); break;
    case "check": audio(); check(true); break;
    case "settings": openSettings(); break;
    case "filter": filter = el.dataset.v; render(); break;
    case "tab": tab = el.dataset.v; render(); break;
    case "autodone": threads.forEach(x => { if(kindOf(x) === "auto" && stateOf(x).k === "fyi") setMark(x, {status:"done"}); }); toast("Done. Pita stays quiet about these."); break;
    case "open": openThread(id); break;
    case "ai": aiSummary(id); break;
    case "done": if(t){ setMark(t, {status:"done"}); closeP(); toast("Marked done ✓"); } break;
    case "reopen": if(t){ setMark(t, {status:"open"}); closeP(); } break;
    case "snooze": if(t){ const d = new Date(); d.setDate(d.getDate() + +el.dataset.d); setMark(t, {status:"snooze", until: P.ymd(d)}); closeP(); toast("Pita will remind you then."); } break;
    case "closeold": threads.forEach(x => { const k = stateOf(x).k; if((k === "wguest" || k === "wboss" || k === "nudge") && Date.now() - x.last.date > 14*864e5) setMark(x, {status:"done"}); }); toast("Old ones closed. They come back if someone writes again."); break;
    case "savecid": { const v = ($("mfCid").value || "").trim(); if(!/\.apps\.googleusercontent\.com$/.test(v)){ toast("That doesn't look like a Client ID. It ends with .apps.googleusercontent.com"); break; } saveSettings({clientId:v}); audio(); connect(false); break; }
    case "savesettings": {
      const p = {clientId: $("mfS1").value.trim(), watch: $("mfS2").value.trim(), boss: $("mfS3").value.trim().toLowerCase(), sound: $("mfS4").checked, sysNotif: $("mfS5").checked};
      document.querySelectorAll("[data-mfs][aria-pressed='true']").forEach(b => p[b.dataset.mfs] = +b.dataset.v);
      if(p.sysNotif && "Notification" in window && Notification.permission === "default"){ try{ await Notification.requestPermission(); }catch(err){} }
      const qChanged = p.watch !== settings().watch;
      saveSettings(p); closeP(); schedule(); toast("Saved.");
      if(qChanged && tokenOk()) check(true);
      break; }
    case "testpop": audio(); pop({title:"📬 New from David", text:"Rental boards: “Hey Azel, could you please reserve these two boards for me?”", mood:"surprised"}); break;
    case "disconnect": closeP(); disconnect(); break;
  }
});

/* ---------- start ---------- */
const origRender = render;
window.__followupsRender = () => { origRender(); mountHero(); };
const obs = new MutationObserver(() => mountHero());
const v0 = $("view-followups"); if(v0) obs.observe(v0, {childList:true});
schedule();
setTimeout(() => { if(tokenOk()) check(false); else render(); }, 1200);
window.__pitaPop = pop; window.__pitaChime = chime;
window.__followupsTools = {stateOf: t => stateOf(t), guestOf, kindOf, who, THANKS, CLOSING, setThreads: (x, m) => { threads = x; me = m; }, query};
})();
