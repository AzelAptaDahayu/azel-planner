/* The Lomba building in 3D: every office is one big square room, seen from the front, in the same clay style as Pita's room.
   Only for the new look (html.room). lomba.js keeps all data, sheets and taps and asks this file to draw:
     __office3d.on()             true when the 3D office can be shown (new look, pictures fine)
     __office3d.lift(list, now)  the 7 office buttons
     __office3d.html(data)       the room; every worker, desk and cabinet is a button with the same data-hit / data-id as in the pixel office
     __office3d.start()          after the html is on the page: Pita, the clock, fade in
     __office3d.key()            changes when the room needs a redraw (day / evening, phone / wide screen)
   The room is stacked from strips, so it grows with every new row of desks:
     art/of-top-<office>       wall, window, board, the office's own thing and the floor of the first row of desks
     art/of-floor              floor for one more row (also under the bean bags)
     art/of-team               the pink rug of Penulis, Editor, Reviewer and Bos (only Kantor Lomba)
     art/of-lounge-<office>    sofas, coffee, the certificate and SAPS cabinets
   A strip is 10.5 units wide. A phone shows the left 3.15 and the right 3.15 of it, side by side (the floor and wall repeat after 4.2, so nobody sees it).
   People, desks and cups are cut from one sheet, art/of-parts. Everything exists for day and evening (-day / -eve).
   Pictures come from art/src/office.py, office_parts.py and prep_office.py; inject_office.py writes the numbers of the sheet below. */
(function(){
"use strict";
const P = window.__plannerAPI; if(!P) return;
const {esc, D} = P;
const root = document.documentElement;
/* parts sheet, u px = 1 unit: [x, y, width, height, anchor x, anchor y] */
const S = /*S*/{u:180, W:1800, H:1753, p:{
  "bossback":[2,2,369,401,163.0,320.0], "desk-pink":[379,2,310,258,135.0,193.6], "desk-blue":[697,2,310,258,135.0,193.6], "desk-yellow":[1015,2,310,258,135.0,193.6],
  "desk-mint":[1333,2,310,258,135.0,193.6], "desk-lilac":[2,411,310,258,135.0,193.6], "desk-peach":[320,411,310,258,135.0,193.6], "desk-cream":[638,411,310,258,135.0,193.6],
  "penulis":[956,411,312,258,137.0,193.6], "editor":[1276,411,313,258,138.0,193.6], "reviewer":[2,677,314,258,139.0,193.6], "empty":[324,677,304,256,130.0,193.6],
  "sit-pink":[636,677,223,230,99.0,176.6], "sit-blue":[867,677,223,230,99.0,176.6], "sit-yellow":[1098,677,223,230,99.0,176.6], "sit-mint":[1329,677,223,230,99.0,176.6],
  "sit-lilac":[1560,677,223,230,99.0,176.6], "sit-peach":[2,943,223,230,99.0,176.6], "sit-cream":[233,943,223,230,99.0,176.6], "bag-pink":[464,943,196,217,70.0,164.6],
  "bag-blue":[668,943,196,217,70.0,164.6], "bag-yellow":[872,943,196,217,70.0,164.6], "bag-mint":[1076,943,196,217,70.0,164.6], "bag-lilac":[1280,943,196,217,70.0,164.6],
  "bag-peach":[1484,943,196,217,70.0,164.6], "bag-cream":[2,1181,196,217,70.0,164.6], "bossfront":[206,1181,298,194,151.0,117.0], "head8":[512,1181,166,192,83.0,73.0],
  "bean-lomba":[686,1181,232,183,105.0,133.6], "bean-karier":[926,1181,232,183,105.0,133.6], "bean-kuliah":[1166,1181,232,183,105.0,133.6], "bean-ukm":[1406,1181,232,183,105.0,133.6],
  "bean-kandui":[2,1406,232,183,105.0,133.6], "bean-belajar":[242,1406,232,183,105.0,133.6], "bean-cuan":[482,1406,232,183,105.0,133.6], "head10":[722,1406,142,169,71.0,107.0],
  "head1":[872,1406,174,162,87.0,73.0], "head7":[1054,1406,185,158,93.0,73.0], "head2":[1247,1406,144,156,72.0,94.0], "head6":[1399,1406,171,149,87.0,87.0],
  "head5":[1578,1406,143,148,72.0,86.0], "head13":[2,1597,143,148,72.0,86.0], "head3":[153,1597,156,139,78.0,77.0], "head9":[317,1597,144,137,72.0,75.0],
  "head0":[469,1597,154,135,75.0,73.0], "head11":[631,1597,150,135,75.0,73.0], "head12":[789,1597,148,135,74.0,73.0], "head4":[945,1597,169,133,71.0,71.0],
  "cup":[1122,1597,80,73,33.0,64.2], "crown":[1210,1597,84,49,42.0,41.6], "cards3":[1302,1597,68,42,31.0,29.8], "cards2":[1378,1597,61,35,31.0,22.4],
  "cards1":[1447,1597,55,26,28.0,14.0]
}}/*-S*/;
let RM = false; try{ RM = matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){}

/* ---------- sizes, in picture px: 150 px = 1 unit, one floor board = 35 px ---------- */
const U = 150, SS = 35/66, CC = Math.sqrt(1-SS*SS);
const WALL = 335, FIRST = WALL+70, ROW = 315, TOP = FIRST+ROW, TEAM = 350, LOUNGE = 385, BAGS = 280, LAP = 35, STAND = 258;      // STAND: from the top of a row down to the desks
const FULL = 1575, PHONE = 945;
const up = (y, z) => (y*SS + z*CC)*U;              // how high a point (depth y, height z) is on the picture
const HEADS = 14, SHIRTS = ["pink", "blue", "yellow", "mint", "lilac", "peach", "cream"];
const TEAMS = [["penulis", "Penulis", 1], ["editor", "Editor", 4], ["reviewer", "Reviewer", 11], ["bos", "Bos", 0]];
const LIFT = {lomba:["Lomba", "trophy"], karier:["Karier", "career"], kuliah:["Kuliah", "books"], ukm:["UKM", "bulb"], kandui:["Kandui", "surf"], belajar:["Beasiswa", "globe"], cuan:["Cuan", "coins"]};

/* ---------- pictures ---------- */
let failed = false; const pics = {}, have = new Set();
const tod = () => { const h = new Date().getHours(); return h >= 18 || h < 6 ? "eve" : "day"; };
const isWide = () => { const w = innerWidth, rail = w >= 760 && innerHeight >= 560; return w-(rail ? 140 : 10) >= 860; };          // iPad upright and phone: 3 desks in a row, big; iPad on its side and laptop: 5
function pic(name){                                 // resolves when the picture can be shown at once
  if(!pics[name]) pics[name] = new Promise(ok => { const i = new Image(); i.onload = () => (i.decode ? i.decode() : Promise.resolve()).catch(() => {}).then(() => { have.add(name); ok(true); }); i.onerror = () => { delete pics[name]; ok(false); }; i.src = "art/"+name+".webp"; });
  return pics[name];
}
const on = () => !failed && root.classList.contains("room");
const key = () => on() ? tod()+(isWide() ? "-w" : "-p") : "px";

/* ---------- small pieces ---------- */
let R = {w:PHONE, h:TOP, wide:false, t:"day"};      // the room that is being drawn
const pc = (v, t) => (v/t*100).toFixed(2)+"%";
const place = (b, B) => `left:${pc(b.x-B.x, B.w)};top:${pc(b.y-B.y, B.h)};width:${pc(b.w, B.w)};height:${pc(b.h, B.h)}`;
const box = (px, py, side, down, upp) => ({x:px-side*U, y:py-upp*U, w:2*side*U, h:(down+upp)*U});
function part(name, px, py, B, k, cls){
  const s = S.p[name]; if(!s) return ""; k = (k || 1)*U/S.u;
  return `<i class="o3-s ${cls||""}" style="${place({x:px-s[4]*k, y:py-s[5]*k, w:s[2]*k, h:s[3]*k}, B)};background-size:${pc(S.W, s[2])} ${pc(S.H, s[3])};background-position:${pc(s[0], S.W-s[2])} ${pc(s[1], S.H-s[3])}"></i>`;
}
const FACE = {
  dots:'<g class="o3-e"><ellipse cx="-13.6" cy="10.5" rx="3.7" ry="4.7"/><ellipse cx="13.6" cy="10.5" rx="3.7" ry="4.7"/></g>',
  up:'<path class="o3-l" d="M-18.4 12.2Q-13.6 5.6 -8.8 12.2M8.8 12.2Q13.6 5.6 18.4 12.2"/>',
  down:'<path class="o3-l" d="M-18.4 9.4Q-13.6 14.6 -8.8 9.4M8.8 9.4Q13.6 14.6 18.4 9.4"/>',
  smile:'<path class="o3-l" d="M-4.8 17.8Q0 22.4 4.8 17.8"/>',
  laugh:'<path class="o3-m" d="M-6.4 16.8Q0 18.2 6.4 16.8Q5.6 25.6 0 25.6Q-5.6 25.6 -6.4 16.8Z"/>',
  oh:'<ellipse class="o3-m" cx="0" cy="20.6" rx="2.9" ry="3.5"/>',
  flat:'<path class="o3-l" d="M-3.4 19.4Q0 20.6 3.4 19.4"/>',
  brow:'<path class="o3-l" d="M-19 3.6L-10.8 0.6M19 3.6L10.8 0.6"/>',
  drop:'<path d="M27.5 -7C31 -2 32 0.4 32 2.6A4.5 4.5 0 0 1 23 2.6C23 0.4 24 -2 27.5 -7Z" fill="#8CCBF5"/>'
};
const MOOD = {joy:["up", "laugh"], calm:["down", "smile"], worry:["dots", "brow", "oh", "drop"], good:["dots", "smile"], work:["dots", "flat"], glad:["up", "smile"]};
const faceOf = m => `<ellipse cx="-22.6" cy="17" rx="5.6" ry="3.6" fill="#EE5C86" opacity=".38"/><ellipse cx="22.6" cy="17" rx="5.6" ry="3.6" fill="#EE5C86" opacity=".38"/>`+MOOD[m].map(k => FACE[k]).join("");
/* a head: hair and skin from the sheet, the face drawn live so it can blink. px, py = middle of the head */
function head(n, mood, px, py, B, o){
  o = o || {}; const k = o.k || 1, f = 0.4*U*k, d = -((n*37)%50)/10;
  return `<span class="o3-h ${o.type ? "type" : ""}" style="transform-origin:${pc(px-B.x, B.w)} ${pc(py+0.3*U*k-B.y, B.h)};--d:${d}s">${part("head"+n, px, py, B, k)}<svg class="o3-f" viewBox="-40 -40 80 80" aria-hidden="true" style="${place({x:px-f, y:py-f, w:2*f, h:2*f}, B)}">${faceOf(mood)}${o.glasses ? '<path class="o3-g" d="M-20.8 10.3a7.2 7.2 0 1 0 14.4 0a7.2 7.2 0 1 0 -14.4 0M6.4 10.3a7.2 7.2 0 1 0 14.4 0a7.2 7.2 0 1 0 -14.4 0M-6.4 9.4Q0 6.6 6.4 9.4"/>' : ""}</svg>${o.crown ? part("crown", px, py-0.29*U*k, B, k) : ""}</span>`;
}
const pill = (cls, text, X, Y) => `<span class="${cls}" style="left:${pc(X, R.w)};top:${pc(Y, R.h)}">${esc(text)}</span>`;
/* what somebody says. Calendar texts ("Besok 21:00: Live YouTube...") go on two short lines */
const CAL = /^((?:Hari ini|Besok)(?: \d\d:\d\d)?): (.+)$/, isLong = t => CAL.test(t) || String(t).length > 17;
const says = (cls, text, X, Y) => { const m = CAL.exec(text); return `<span class="o3-b ${cls}" style="left:${pc(X, R.w)};top:${pc(Y, R.h)}">${m ? esc(m[1])+":<br>"+esc(m[2]) : esc(text)}</span>`; };
const hit = (kind, id, label, b, inner, cls) => `<button type="button" class="o3-w ${cls||""}" data-hit="${kind}" data-id="${esc(id||"")}" aria-label="${esc(label)}" style="${place(b, {x:0, y:0, w:R.w, h:R.h})}">${inner}</button>`;
const glow = (px, py, rx, ry, cls) => R.t==="eve" ? `<i class="o3-gl ${cls||""}" style="${place({x:px-rx*U, y:py-ry*U, w:2*rx*U, h:2*ry*U}, {x:0, y:0, w:R.w, h:R.h})}"></i>` : "";
/* one strip of the room. y = where it starts, h = how much of it to show, ph = height of the whole picture */
function strip(name, y, h, ph){
  const src = `background-image:url(art/${name}-${R.t}.webp)`, B = {x:0, y:0, w:R.w, h:R.h}, one = (x, w, side, cls) => `<i class="o3-bg ${cls||""}" style="${place({x, y, w, h}, B)};${src};background-size:${pc(FULL, w)} ${pc(ph, h)};background-position:${side} 0"></i>`;
  return R.wide ? one(0, FULL, "0") : one(0, PHONE/2+15, "0")+one(PHONE/2-15, PHONE/2+15, "100%", "melt");
}
const X = x => R.w/2 + (R.wide ? x : x < 0 ? x+2.1 : x-2.1)*U;            // furniture: from its place in the wide room to its place here

/* everyone keeps the same face: the oldest worker picks first, a new one never changes the others */
const hash = s => { let h = 7; for(const ch of String(s)) h = (h*31 + ch.charCodeAt(0)) >>> 0; return h; };
function looks(ws){
  const born = {}; ["lomba", "kantor"].forEach(c => (Array.isArray(D.cols[c]) ? D.cols[c] : []).forEach(x => { born[x.id] = x.createdAt || 0; }));
  const uh = {}, us = {}, out = {};
  const least = (use, n, from, step) => { let best = from%n; for(let k=0, i=from%n; k<n; k++, i=(i+step)%n) if((use[i]||0) < (use[best]||0)) best = i; use[best] = (use[best]||0)+1; return best; };
  ws.slice().sort((a,b) => (born[a.id]||0)-(born[b.id]||0) || (a.id < b.id ? -1 : 1)).forEach(w => { const h = hash(w.id); out[w.id] = {h:least(uh, HEADS, h, 5), s:SHIRTS[least(us, SHIRTS.length, h>>>5, 3)]}; });
  return out;
}

/* ---------- the room ---------- */
function html(d){
  R = {w:isWide() ? FULL : PHONE, h:0, wide:isWide(), t:tod()};
  const look = looks(d.active.concat(d.done)), cols = R.wide ? 5 : 3, desks = d.active.concat([null]); while(desks.length%cols) desks.push(null);
  const rows = desks.length/cols, team = !!d.cards, seats = R.wide ? [-4.527, -3.68, -2.833, -1.267, -0.42, 0.427] : [-4.527, -3.68, -2.833], per = R.wide ? 7 : 4;
  const more = d.done.slice(seats.length), bags = Math.ceil(more.length/per);
  /* where every row of desks starts. A row further down gets one more floor board on a phone, and one more when somebody has a long text, so a bubble never covers the name above it */
  const rowY = [FIRST]; for(let r=1; r<rows; r++) rowY.push(rowY[r-1]+ROW+(R.wide ? 0 : LAP)+(desks.slice(r*cols, (r+1)*cols).some(w => w && isLong(w.bubble)) ? LAP : 0));
  const yTeam = rowY[rows-1]+ROW, yL = yTeam+(team ? TEAM : 0), yB = yL+LOUNGE; R.h = yB+bags*BAGS;
  let bg = strip("of-top-"+d.k, 0, TOP, TOP), gl = "", ppl = "", tags = "", names = "";
  for(let r=1; r<rows; r++){ const y = rowY[r-1]+ROW; bg += strip("of-floor", y-LAP, ROW+LAP, ROW+LAP); if(rowY[r] > y) bg += strip("of-floor", rowY[r]-LAP, ROW+LAP, ROW+LAP); }
  if(team) bg += strip("of-team", yTeam-LAP, TEAM+LAP, TEAM+LAP);
  bg += strip("of-lounge-"+d.k, yL-LAP, LOUNGE+LAP, LOUNGE+LAP);
  for(let r=0; r<bags; r++) bg += strip("of-floor", yB+r*BAGS-LAP, BAGS+LAP, ROW+LAP);

  /* on the wall */
  if(d.k==="lomba"){
    const b = {x:X(2.18), y:WALL-up(0, 2.02), w:1.68*U, h:up(0, 0.98)}; let cups = "";
    for(let i=0; i<Math.min(d.wins, 8); i++) cups += part("cup", X(3.02+(i%4-1.5)*0.40), WALL-up(-0.13, i < 4 ? 1.648 : 1.148), b);
    ppl += hit("piala", "", "Rak piala, "+d.wins+" piala", b, cups, "hot"); names += pill("o3-t gold", "Rak piala ("+d.wins+")", X(3.02), WALL-up(0, 2.20));
  } else names += pill("o3-t", "Papan tugas ("+d.active.length+")", X(3.02), WALL-up(0, 2.20));

  /* rows of desks */
  desks.forEach((w, i) => {
    const px = R.w/2+(i%cols-(cols-1)/2)*2.1*U, py = rowY[Math.floor(i/cols)]+STAND, b = box(px, py, 0.84, 0.38, 1.60), hy = py-up(0.08, 1.30);
    if(w){
      const L = look[w.id], mood = w.tone==="warn" ? "worry" : w.tone==="good" ? "glad" : w.typing ? "work" : "good";
      gl += glow(px-0.42*U, py-0.42*U, 1.25, 1.0);
      ppl += hit(w.ref, w.id, w.name+", "+w.bubble, b, part("desk-"+L.s, px, py, b)+head(L.h, mood, px, hy, b, {type:w.typing}));
      tags += says("t-"+w.tone, w.bubble, px, hy-0.45*U); names += pill("o3-n", w.label, px, py-0.07*U);
    } else {
      ppl += hit("add", "", d.k==="lomba" ? "Meja kosong, tambah lomba baru" : "Meja kosong, tambah karyawan baru", b, part("empty", px, py, b)+`<span class="o3-plus" style="left:50%;top:${pc(1.60*U-up(0.375, 0.735), b.h)}"></span>`, "free"); names += pill("o3-n soft", "Meja kosong", px, py-0.07*U);
    }
  });

  /* Penulis, Editor, Reviewer, Bos: the cards of the small team */
  if(team) TEAMS.forEach(([k, name, hd], i) => {
    const z = R.wide ? 1 : 0.86, px = R.w/2+(R.wide ? [-3.9, -1.3, 1.3, 3.9] : [-2.36, -0.83, 0.70, 2.29])[i]*U, py = yTeam+STAND+14, n = d.cards[k]||0, pile = n ? "cards"+(n > 4 ? 3 : n > 1 ? 2 : 1) : "";
    const say = k==="bos" ? (n ? n+" kartu masuk" : "Laporan") : (n ? n+" kartu" : "Santai"); gl += glow(px-0.42*U*z, py-0.42*U, 1.2, 1.0);
    if(k==="bos"){
      const b = box(px, py, 0.88*z, 0.40, 1.98*z), cy = py-up(-0.02, 1.12)*z, u = 0.47/58*U*z;       // 58 = her body size in her own drawing
      ppl += hit("meja", k, "Meja Bos, "+n+" kartu", b, part("bossback", px, py, b, z)+`<span class="o3-pita" style="${place({x:px-100*u, y:cy-132*u, w:200*u, h:224*u}, b)}"></span>`+part("bossfront", px, py, b, z)+(pile ? part(pile, px+0.02*U*z, py-up(-0.46, 0.70)*z, b, z) : ""), "bos");
      tags += says(n ? "t-warn" : "t-win", say, R.wide ? px : Math.min(px, R.w-0.98*U), cy-0.74*U*z); names += pill("o3-n gold", name, px-0.16*U*z, py-0.05*U); return;
    }
    const b = box(px, py, 0.84*z, 0.38, 1.60*z), hy = py-up(0.08, 1.30)*z;
    ppl += hit("meja", k, "Meja "+name+", "+n+" kartu", b, part(k, px, py, b, z)+(pile ? part(pile, px-0.34*U*z, py-up(-0.52, 0.70)*z, b, z) : "")+head(hd, n ? "work" : "good", px, hy, b, {k:z, type:n > 0, glasses:k==="editor"}));
    tags += says(n ? "t-warn" : "t-info", say, px, hy-0.45*U*z); names += pill("o3-n", name, px, py-0.05*U);
  });

  /* sofas, coffee and the two cabinets */
  const yF = yL-up(-3.225, 0), full = d.saps.total >= d.saps.target; gl += glow(X(-4.91), yL-up(-2.52, 1.24), 1.15, 1.15, "lamp");
  const cb = {x:X(3.21), y:yL-up(-2.70, 1.60), w:1.10*U, h:0}, sb = {x:X(4.42), y:yL-up(-2.70, 1.62), w:0.72*U, h:0}; cb.h = yF-cb.y+0.06*U; sb.h = yF-sb.y+0.36*U;
  const sit = team ? "" : (() => { const u = 0.29/58*U, cx = X(3.96), cy = yL-up(-2.92, 1.295+0.27); return `<span class="o3-pita" style="${place({x:cx-100*u, y:cy-132*u, w:200*u, h:224*u}, cb)}"></span>`; })();
  ppl += hit("lemari", "", "Lemari Sertifikat, "+d.certs+" file", cb, sit, "hot")+hit("saps", "", "Lemari SAPS, "+d.saps.total+" dari "+d.saps.target+" poin", sb, "", "hot");
  names += pill("o3-t pink", "Sertifikat ("+d.certs+")", X(3.76), yF-0.26*U)
    + `<span class="o3-t mint" style="left:${pc(Math.min(X(4.78), R.w-0.93*U), R.w)};top:${pc(yF+0.17*U, R.h)};--p:${Math.min(100, Math.round(d.saps.total/Math.max(1, d.saps.target)*100))}%">SAPS ${d.saps.total}/${d.saps.target}${full ? " \u2605" : ""}</span>`;
  if(d.done.length) tags += says("t-info", "Coffee break", X(2.62), yL-up(-2.95, 1.46));
  const long = !R.wide && d.done.slice(0, seats.length).some(w => String(w.label).length > 6);          // three long names on one phone sofa: the middle one goes a step down
  const rest = (w, px, py, kind, z, low) => {
    const L = look[w.id], b = box(px, py, 0.46, 0.26, 1.72), hy = py-up(0.03, z);
    ppl += hit(w.ref, w.id, w.name+", "+w.bubble, b, (kind==="bag" ? part("bean-"+d.k, px, py-up(0.12, 0), b) : "")+part(kind+"-"+L.s, px, py, b)+head(L.h, w.win ? "joy" : w.tone==="bad" ? "calm" : "glad", px, hy, b, {crown:w.win}));
    names += pill("o3-n small"+(w.win ? " gold" : ""), w.label, px, py-up(-0.45, 0.24)+(low ? 0.36*U : 0));
  };
  const sofa = d.done.slice(0, seats.length);
  sofa.forEach((w, i) => { const s = Math.floor(i/3), n = Math.min(3, sofa.length-3*s), at = s*3+(n===1 ? 1 : n===2 ? (i%3)*2 : i%3); rest(w, X(seats[at]), yL-up(-3.13, 0), "sit", 1.37, long && at%3===1 && n===3); });
  for(let r=0; r<bags; r++){ const line = more.slice(r*per, (r+1)*per), step = R.wide ? 1.45 : 1.5; gl += glow(R.w/2, yB+r*BAGS+190, R.wide ? 3.6 : 2.4, 1.0); line.forEach((w, i) => rest(w, R.w/2+(i-(line.length-1)/2)*step*U, yB+r*BAGS+206, "bag", 1.31)); }
  const steam = RM ? "" : [[-0.22, 0.08, 0], [0.20, 0.14, 1.4]].map(([dx, dy, t]) => { const sx = X(-3.68+dx), sy = yL-up(-4.26+dy, 0.47); return `<path class="o3-st" style="animation-delay:-${t}s" d="M${sx.toFixed(0)} ${sy.toFixed(0)}q-6 -8 0 -16t0 -16"/>`; }).join("");

  /* pictures she has already seen show at once: no new fade when a small thing changes */
  const seen = ["of-top-"+d.k, "of-lounge-"+d.k, "of-parts"].concat(rows > 1 || bags ? "of-floor" : [], team ? "of-team" : []).every(n => have.has(n+"-"+R.t));
  return `<div class="o3${R.wide ? " wide" : ""}${seen ? " on" : ""}" data-t="${R.t}" data-k="${key()}" role="group" aria-label="${esc(d.nama)}" style="aspect-ratio:${R.w}/${R.h};--wl:${pc(WALL, R.h)}">${bg}<svg class="o3-ov" viewBox="0 0 ${R.w} ${R.h}" aria-hidden="true"><path class="o3-hr"/><path class="o3-mn"/>${steam}</svg>${gl}${ppl}<div class="o3-tags" aria-hidden="true">${tags}${names}</div></div>`;
}
function lift(list, now){
  return `<div class="o3-lift" role="group" aria-label="Pindah kantor">${list.map(f => { const [n, ic] = LIFT[f.k] || [f.nama, "home"]; return `<button type="button" data-floor="${f.k}" aria-pressed="${now===f.k}" aria-label="${esc(f.nama)}${f.near ? ", ada yang dekat deadline" : ""}"><img src="art/ic-${ic}.webp" alt="" width="54" height="54" decoding="async">${f.near ? '<i class="o3-dot"></i>' : ""}<span>${esc(n)}</span></button>`; }).join("")}</div>`;
}

/* ---------- life ---------- */
let pita = null, timer = 0;
function again(){ if(window.__lombaRender) window.__lombaRender(); }
function tick(){
  const v = document.querySelector("#view-lomba .o3"); if(!v){ clearInterval(timer); timer = 0; return; }
  if(v.dataset.k !== key()){ again(); return; }
  const n = new Date(), m = n.getMinutes(), h = n.getHours()%12 + m/60, cx = X(-2.83), cy = WALL-up(-0.09, 2.08);
  const hand = (len, turn) => { const a = turn*Math.PI*2; return `M${cx.toFixed(1)} ${cy.toFixed(1)}L${(cx+len*U*Math.sin(a)).toFixed(1)} ${(cy-len*U*CC*Math.cos(a)).toFixed(1)}`; };
  v.querySelector(".o3-hr").setAttribute("d", hand(0.095, h/12)); v.querySelector(".o3-mn").setAttribute("d", hand(0.145, m/60));
}
/* a long name at the edge of the room moves inwards a little */
function fit(v){
  const r = v.getBoundingClientRect(), all = [...v.querySelectorAll(".o3-b,.o3-n,.o3-t")]; all.forEach(e => { e.style.marginLeft = ""; });
  all.map(e => { const b = e.getBoundingClientRect(); return [e, b.left < r.left+9 ? r.left+9-b.left : b.right > r.right-9 ? r.right-9-b.right : 0]; }).forEach(([e, dx]) => { if(dx) e.style.marginLeft = dx.toFixed(1)+"px"; });
}
let waiting = false;
function start(){
  const v = document.querySelector("#view-lomba .o3"); if(!v) return;
  if(v.closest("[hidden]")){ waiting = true; return; } waiting = false;                                    // the app draws every menu at the start: load pictures only when she comes in
  const t = v.dataset.t, names = [...new Set([...v.querySelectorAll(".o3-bg")].map(e => (/art\/(.+?)\.webp/.exec(e.style.backgroundImage)||[])[1]).filter(Boolean))];
  pic("of-parts-"+t).then(ok => { if(!ok){ failed = true; again(); } });                                     // no people: the pixel office comes back
  Promise.all(names.concat("of-parts-"+t).map(pic)).then(() => v.classList.add("on"));
  if(pita && pita.destroy) try{ pita.destroy(); }catch(e){} pita = null;
  const el = v.querySelector(".o3-pita"); if(el && window.Pita) pita = window.Pita.create(el, {mood:"happy"});
  fit(v); if(document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if(v.isConnected) fit(v); });
  tick(); clearInterval(timer); timer = setInterval(tick, 15000);
}
document.addEventListener("planner-view", e => { if(waiting && e.detail && e.detail.view==="lomba"){ if(document.querySelector("#view-lomba .o3") && document.querySelector("#view-lomba .o3").dataset.k !== key()) again(); else start(); } });
let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { tick(); const v = document.querySelector("#view-lomba .o3"); if(v && !v.closest("[hidden]")) fit(v); }, 160); });

const css = document.createElement("style");
css.textContent = `
#view-lomba:has(.o3) > .lb-stats,#view-lomba:has(.o3) > .stats{order:2} #view-lomba:has(.o3) > .lb-feed{order:3} #view-lomba:has(.o3) > .btn-row{order:4}
.o3{position:relative;isolation:isolate;overflow:hidden;border-radius:28px;margin:2px calc(var(--side)*-.82) 0;background:linear-gradient(#FDEBF0 0 var(--wl),#F6D3AF var(--wl) 100%);box-shadow:0 14px 34px rgba(140,70,90,.16);-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.o3[data-t="eve"]{background:linear-gradient(#B7A3C4 0 var(--wl),#A87B78 var(--wl) 100%)}
.o3::after{content:"";position:absolute;inset:0;z-index:5;border-radius:inherit;border:6px solid #FFFAF5;pointer-events:none} .o3[data-t="eve"]::after{border-color:#EADFF2}
.o3-bg,.o3-s,.o3-f,.o3-pita,.o3-gl{position:absolute;display:block;pointer-events:none} .o3-bg,.o3-s{background-repeat:no-repeat}
.o3-bg.melt{-webkit-mask-image:linear-gradient(90deg,transparent,#000 6%);mask-image:linear-gradient(90deg,transparent,#000 6%)}
.o3-bg,.o3-w,.o3-gl,.o3-ov,.o3-tags{opacity:0;transition:opacity .5s ease} .o3.on .o3-bg,.o3.on .o3-w,.o3.on .o3-gl,.o3.on .o3-ov,.o3.on .o3-tags{opacity:1}
.o3-gl{border-radius:50%;background:radial-gradient(closest-side,rgba(255,214,138,.50),rgba(255,196,120,.24) 52%,rgba(255,180,110,0))} .o3-gl.lamp{background:radial-gradient(closest-side,rgba(255,226,160,.62),rgba(255,204,130,.22) 50%,rgba(255,190,120,0))}
.o3-w{position:absolute;border:0;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent;transform-origin:50% 88%;transition:transform .32s cubic-bezier(.34,1.5,.64,1),opacity .5s ease}
.o3-w:active{transform:scale(.94);transition-duration:.08s} .o3-w.hot:active{transform:none;background:rgba(255,255,255,.28);border-radius:14px}
.o3-w:focus-visible{outline:3px solid var(--rose);outline-offset:-2px;border-radius:18px}
.o3-s{background-image:url(art/of-parts-day.webp)} .o3[data-t="eve"] .o3-s{background-image:url(art/of-parts-eve.webp)}
.o3-f{overflow:visible;fill:#43303B} .o3-l{fill:none;stroke:#43303B;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round} .o3-m{fill:#8E3F5E} .o3-g{fill:rgba(255,255,255,.22);stroke:#7A3F56;stroke-width:1.8}
.o3-h{position:absolute;inset:0;pointer-events:none;animation:o3bob 3.6s ease-in-out var(--d) infinite} .o3-h.type{animation:o3type 1.5s ease-in-out var(--d) infinite}
.o3-e{transform-box:fill-box;transform-origin:50% 50%;animation:o3blink 4.8s linear var(--d) infinite}
@keyframes o3bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.1%)}}
@keyframes o3type{0%,100%{transform:rotate(-1.1deg)}50%{transform:rotate(1.1deg) translateY(.6%)}}
@keyframes o3blink{0%,95.4%,100%{transform:scaleY(1)}97.4%{transform:scaleY(.08)}}
.o3-pita svg{display:block;width:100%;height:100%;overflow:visible}
.o3-ov{position:absolute;inset:0;width:100%;height:100%;pointer-events:none} .o3-hr,.o3-mn{fill:none;stroke:#43303B;stroke-width:6;stroke-linecap:round} .o3-mn{stroke:#D94F86;stroke-width:4.4}
.o3-st{fill:none;stroke:#fff;stroke-width:4.5;stroke-linecap:round;opacity:0;animation:o3steam 2.8s ease-in-out infinite} @keyframes o3steam{0%{opacity:0;transform:translateY(8px)}40%{opacity:.75}100%{opacity:0;transform:translateY(-14px)}}
.o3-tags{position:absolute;inset:0;z-index:3;pointer-events:none}
.o3-b,.o3-n,.o3-t{position:absolute;font-weight:800;line-height:1.15;color:var(--ink);text-align:center}
.o3-b{transform:translate(-50%,-100%);width:max-content;max-width:min(33%, 190px);font-size:.78rem;padding:5px 9px;border-radius:12px;background:#fff;box-shadow:0 3px 10px rgba(90,40,70,.20);text-wrap:balance}
.o3.wide .o3-b{max-width:19%}
.o3-b::after{content:"";position:absolute;left:50%;bottom:-3.5px;width:9px;height:9px;margin-left:-4.5px;border-radius:2px;background:inherit;transform:rotate(45deg)}
.o3-b.t-warn{background:#FFE08A;color:#533A06} .o3-b.t-good{background:#D8F3E3;color:#155A38} .o3-b.t-win{background:#FFF1C2;color:#5F4300} .o3-b.t-bad{background:#FFE3EC;color:#8A1F4D} .o3-b.t-info{background:#fff;color:#3E2A35}
.o3-n{transform:translate(-50%,-50%);max-width:31%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.8rem;padding:4px 10px;border-radius:10px;background:#fff;box-shadow:0 2px 6px rgba(90,40,70,.16)} .o3.wide .o3-n{max-width:19%}
.o3-n.small{font-size:.72rem;padding:3px 6px;border-radius:8px} .o3-n.gold{background:#FFE9A6;color:#533A06} .o3-n.soft{background:rgba(255,255,255,.86);color:var(--muted)}
.o3-t{transform:translate(-50%,-50%);white-space:nowrap;font-size:.78rem;padding:4px 10px;border-radius:10px;background:#fff;box-shadow:0 2px 8px rgba(90,40,70,.20)} .o3-t.gold{background:#FFE9A6;color:#533A06} .o3-t.pink{background:#FFE3EC;color:#8A1F4D}
.o3-t.mint{color:#155A38;background:linear-gradient(90deg,#A9E2C4 var(--p),#F1FBF6 var(--p))}
.o3-plus{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:var(--rose);box-shadow:0 4px 12px rgba(203,53,112,.35)} .o3-plus::before,.o3-plus::after{content:"";position:absolute;left:50%;top:50%;width:14px;height:3.4px;margin:-1.7px 0 0 -7px;border-radius:2px;background:#fff} .o3-plus::after{transform:rotate(90deg)}
.o3-lift{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.o3-lift button{position:relative;border:0;background:none;border-radius:20px;padding:8px 2px 9px;display:flex;flex-direction:column;align-items:center;gap:3px;min-height:86px;color:var(--ink);transition:background .2s} .o3-lift img{width:54px;height:54px;transition:transform .35s cubic-bezier(.34,1.5,.64,1)} .o3-lift span{font-family:var(--f-display);font-weight:600;font-size:.95rem;line-height:1.1}
.o3-lift button[aria-pressed="true"]{background:#FFE0EA;color:#8A1F4D} .o3-lift button[aria-pressed="true"] img{transform:scale(1.08)} .o3-lift button:active img{transform:scale(.88)}
.o3-dot{position:absolute;right:calc(50% - 32px);top:7px;width:13px;height:13px;border-radius:50%;background:var(--rose);border:2.5px solid #fff}
@media (min-width:640px){.o3-lift{grid-template-columns:repeat(7,minmax(0,1fr))}}
@media (min-width:760px) and (min-height:560px){.o3{margin-inline:0} html.room .wrap > #view-lomba:has(.o3){max-width:1080px} html.room[data-view="lomba"] .subbar{max-width:1080px} .o3-lift img{width:64px;height:64px}}
@media (min-width:700px){.o3-b{font-size:.94rem;padding:6px 12px;border-radius:14px} .o3-n,.o3-t{font-size:.96rem;padding:5px 12px;border-radius:12px} .o3-n.small{font-size:.86rem;padding:4px 9px} .o3-plus{width:42px;height:42px;margin:-21px 0 0 -21px} .o3-plus::before,.o3-plus::after{width:19px;height:4.4px;margin:-2.2px 0 0 -9.5px}}
@media (min-width:1000px) and (min-height:560px){.o3.wide .o3-b{font-size:.86rem;padding:5px 11px} .o3.wide .o3-n,.o3.wide .o3-t{font-size:.88rem;padding:4px 11px} .o3.wide .o3-n.small{font-size:.8rem;padding:3px 8px}}
@media (hover:hover){.o3-w:not(.hot):hover{transform:translateY(-1.5%) scale(1.03)} .o3-w.hot:hover{background:rgba(255,255,255,.16);border-radius:14px} .o3-lift button:hover img{transform:translateY(-3px) scale(1.06)}}
@media (prefers-reduced-motion:reduce){.o3-h,.o3-h.type,.o3-e,.o3-st{animation:none} .o3-w{transition:none}}
`;
document.head.appendChild(css);
window.__office3d = {on, key, lift, html, start};
})();
