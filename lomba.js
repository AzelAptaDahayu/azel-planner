/* Lomba menu: competition tracker (Tabel), a pixel office where each lomba has its own worker (Gedung),
   task cards that move Penulis -> Editor -> Reviewer -> Bos (Tugas), and the Lemari Sertifikat.
   Editor, Reviewer and Bos use the same Gemini key as Pita (IELTS -> Settings).
   Data: collections "lomba", "lombatasks", "certs" (synced like the rest).
   Certificate files are kept in "certfiles" (loaded only when opened), or in IndexedDB when sync is off. */
(function(){
"use strict";
const P = window.__plannerAPI; if(!P) return;
const {$, esc, put, del, D, toast, today, openP, closeP, twoTap} = P;
const IE = () => window.__ielts || {};
const arr = x => Array.isArray(x) ? x : [];
const str = x => typeof x==="string" ? x : (x==null ? "" : String(x));
const newId = () => Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const MON = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
const fmtTgl = s => { if(!s) return ""; const p = s.split("-"); return (+p[2])+" "+MON[(+p[1])-1]+" "+p[0]; };
const daysTo = s => { if(!s) return null; const a = new Date(today()+"T00:00:00"), b = new Date(s+"T00:00:00"); return Math.round((b-a)/864e5); };

const TINGKAT = ["Kampus","Regional","Nasional","Internasional"];
const STATUS = ["Persiapan","Lagi dikerjakan","Sudah dikirim","Nunggu pengumuman","Selesai"];
const JENIS = ["Masih jalan","Menang","Tidak lolos"];
const TAHAP = ["penulis","editor","reviewer","bos","selesai"];
const TAHAP_NAMA = {penulis:"Penulis", editor:"Editor", reviewer:"Reviewer", bos:"Bos", selesai:"Selesai"};
const KATEGORI = ["Lomba","Organisasi","Kepanitiaan","Pelatihan","Lainnya"];

const SEED = [
  {id:"l_asa", singkat:"ASA", nama:"ASA International Data Quest 2026", tingkat:"Internasional", tim:"Andalas Analytics (2 orang)", status:"Selesai", jenis:"Menang", hasil:"Best 3 + Best Consideration of Ethics (Bachelor), Indonesia Country Winner. Penjurian internasional: tidak lolos."},
  {id:"l_geic", singkat:"GEIC", nama:"GEIC 2026", tingkat:"Nasional", tim:"", status:"Selesai", jenis:"Tidak lolos", hasil:"Nilai rata-rata 88,77, peringkat 102 dari 338.", catatan:"Pelajaran dari juri: tambah prototype atau mockup, jelaskan pembeda dengan kompetitor, esai jangan ditulis seperti LKTI."},
  {id:"l_ideas", singkat:"IDEAS", nama:"IDEAS 2026", tingkat:"Nasional", tim:"Ketua tim", status:"Selesai", jenis:"Tidak lolos", hasil:"Tidak masuk 3 finalis."},
  {id:"l_agmp", singkat:"AGMP", nama:"AGMP 2026, BEM KM FP UNAND", tingkat:"Kampus", tim:"Ceteris Paribus (saya CFO)", deadline:"2026-12-04", status:"Selesai", jenis:"Menang", hasil:"Best Business Proposal"},
  {id:"l_apifa", singkat:"APIFA", nama:"Lomba Flipbook, APIFA National Competition, FMIPA IPB", tingkat:"Nasional", tim:"", status:"Selesai", jenis:"Menang", hasil:"Juara 2"},
  {id:"l_poster", singkat:"Poster", nama:"Statistical Literacy Poster 2026-2027", tingkat:"Nasional", tim:"", status:"Lagi dikerjakan", jenis:"Masih jalan", hasil:"Seleksi nasional"}
];

/* ---------- data helpers ---------- */
const col = c => arr(D.cols[c]);
const lombas = () => col("lomba").slice().sort((a,b) => {
  const ja = a.jenis==="Masih jalan" ? 0 : 1, jb = b.jenis==="Masih jalan" ? 0 : 1;
  if(ja!==jb) return ja-jb;
  return (a.deadline||"9999").localeCompare(b.deadline||"9999") || str(a.nama).localeCompare(str(b.nama));
});
const lombaBy = id => col("lomba").find(x => x.id===id);
const tasks = () => col("lombatasks").slice().sort((a,b) => (b.updatedAt||0)-(a.updatedAt||0));
const certs = () => col("certs").slice().sort((a,b) => (b.createdAt||0)-(a.createdAt||0));
const pref = id => col("prefs").find(x => x.id===id);
const isOpen = l => l.jenis==="Masih jalan" && l.status!=="Selesai";
const nearDl = l => { const d = daysTo(l.deadline); return isOpen(l) && d!==null && d>=0 && d<=7; };

function seedOnce(){
  if(D.mode==="loading" || !D.loaded.lomba || !D.loaded.prefs) return;
  if(pref("lombaSeed")) return;
  if(!col("lomba").length) SEED.forEach(s => put("lomba", Object.assign({jenis:"Masih jalan", status:"Persiapan", deadline:"", tim:"", hasil:"", catatan:"", kriteria:"", penyelenggara:""}, s, {createdAt:Date.now()})));
  put("prefs", {id:"lombaSeed", at:Date.now()});
}

/* ---------- style ---------- */
const css = document.createElement("style");
css.textContent = `
.lb-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.lb-stats .stat:nth-child(4){background:var(--soft)}
.lb-office{background:linear-gradient(180deg,var(--blue-soft),var(--pink-soft));border:1px solid var(--line);border-radius:22px;padding:8px;box-shadow:var(--shadow);overflow:hidden}
.lb-office svg{display:block;width:100%;height:auto;image-rendering:pixelated}
.lb-office [data-hit]{cursor:pointer;outline:none}
.lb-office [data-hit]:focus-visible .lb-hl{stroke:var(--pink-ink);stroke-width:2}
.lb-office [data-hit]:hover .lb-hl{stroke:#E987A8;stroke-width:1.5}
.lb-bob{animation:lbBob 2.4s ease-in-out infinite}
.lb-type{animation:lbType .5s steps(2) infinite}
@keyframes lbBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.5px)}}
@keyframes lbType{0%{transform:translateY(0)}100%{transform:translateY(-1px)}}
@media (prefers-reduced-motion: reduce){.lb-bob,.lb-type{animation:none}}
.lb-legend{display:flex;flex-wrap:wrap;gap:6px}
.lb-tablewrap{overflow-x:auto;border:1px solid var(--line);border-radius:18px;background:var(--surface);box-shadow:var(--shadow)}
.lb-table{border-collapse:collapse;width:100%;min-width:720px;font-size:.88rem}
.lb-table th{font-size:.7rem;text-transform:uppercase;letter-spacing:.08em;color:var(--pink-ink);text-align:left;padding:10px;background:var(--pink-soft);white-space:nowrap}
.lb-table td{padding:10px;border-top:1px solid var(--line);vertical-align:top}
.lb-table tr[data-open]{cursor:pointer}
.lb-table tr[data-open]:hover td{background:var(--yellow-soft)}
.lb-table td b{font-weight:800}
.lb-table td:first-child{min-width:170px}
.lb-list{display:flex;flex-direction:column;gap:8px}
.lb-item{display:flex;gap:10px;align-items:flex-start;justify-content:space-between;background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:12px;text-align:left;width:100%}
.lb-item .t{font-weight:800}
.lb-steps{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}
.lb-steps span{font-size:.7rem;font-weight:800;text-align:center;padding:6px 2px;border-radius:10px;background:var(--soft);color:var(--muted)}
.lb-steps span.on{background:var(--pink);color:var(--ink)}
.lb-steps span.done{background:var(--blue-soft);color:var(--blue-ink)}
.lb-out{white-space:pre-wrap;background:var(--blue-soft);border-radius:14px;padding:12px;font-size:.93rem}
.lb-certprev{max-height:280px;object-fit:contain;border-radius:12px;border:1px solid var(--line);background:#fff}
.lb-upd{display:flex;flex-direction:column;gap:6px;border:1px solid var(--line);border-radius:14px;padding:10px;background:var(--surface)}
`;
document.head.appendChild(css);

/* ---------- pixel office (isometric SVG) ---------- */
const TW = 16, TH = 8; // half tile size in px
let OX = 0, OY = 0, VW = 400;
const iso = (x,y,z) => [OX + (x-y)*TW, OY + (x+y)*TH - (z||0)];
const pts = a => a.map(p => p[0].toFixed(1)+","+p[1].toFixed(1)).join(" ");
function box(x,y,w,d,h,z,top,left,right,extra){
  const a = iso(x,y,z+h), b = iso(x+w,y,z+h), c = iso(x+w,y+d,z+h), e = iso(x,y+d,z+h);
  const b0 = iso(x+w,y,z), c0 = iso(x+w,y+d,z), e0 = iso(x,y+d,z);
  return `<polygon points="${pts([e,c,c0,e0])}" fill="${left}"/><polygon points="${pts([b,c,c0,b0])}" fill="${right}"/><polygon points="${pts([a,b,c,e])}" fill="${top}" ${extra||""}/>`;
}
// chibi worker made of pixel blocks; (sx,sy) = feet position on screen
const HAIR = ["#6B4A3A","#3E2C2A","#B9785A","#E8B96A","#8E6CCB","#5B7FB8"];
const SHIRT = ["#EE9AB5","#8DBBE5","#F0CC5C","#8FCFAE","#B9A6E3","#F2B38A"];
function chibi(sx, sy, seed, typing, bow){
  const h = HAIR[seed % HAIR.length], s = SHIRT[(seed*7+3) % SHIRT.length];
  const px = (x,y,w,hh,c) => `<rect x="${(sx+x*2).toFixed(1)}" y="${(sy+y*2).toFixed(1)}" width="${w*2}" height="${hh*2}" fill="${c}"/>`;
  let g = "";
  g += px(-3,-6,6,4,s);           // body
  g += px(-4,-5,1,2,s) + px(3,-5,1,2,s); // arms
  g += px(-4,-3,1,1,"#FBD9C4") + px(3,-3,1,1,"#FBD9C4"); // hands
  g += px(-4,-14,8,8,"#FBD9C4");   // face
  g += px(-5,-15,10,3,h) + px(-5,-12,2,4,h) + px(3,-12,2,4,h); // hair
  g += px(-2,-10,1,2,"#4B3742") + px(1,-10,1,2,"#4B3742"); // eyes
  g += px(-4,-8,1,1,"#F4AFC4") + px(3,-8,1,1,"#F4AFC4"); // blush
  if(bow) g += px(-2,-17,2,2,"#E987A8") + px(1,-17,2,2,"#E987A8") + px(0,-16,1,1,"#A8436A");
  return `<g class="${typing ? "lb-type" : "lb-bob"}" style="transform-origin:${sx}px ${sy}px">${g}</g>`;
}
function balloon(sx, sy, text, tone){
  const bg = {warn:"#FFF4D1", good:"#E3F4EA", win:"#FFF7DC", bad:"#FDE8EF", info:"#EAF4FC"}[tone] || "#FFFFFF";
  const fg = {warn:"#80600F", good:"#2F7350", win:"#80600F", bad:"#A8436A", info:"#2F6A9E"}[tone] || "#4B3742";
  const w = Math.max(34, text.length*4.6 + 10);
  const tip = sx; sx = Math.min(Math.max(sx, w/2+3), VW-w/2-3);
  return `<g><rect x="${(sx-w/2).toFixed(1)}" y="${(sy-13).toFixed(1)}" width="${w.toFixed(1)}" height="13" rx="4" fill="${bg}" stroke="${fg}" stroke-width=".8"/>`+
    `<polygon points="${tip-3},${sy} ${tip+3},${sy} ${tip},${sy+4}" fill="${bg}" stroke="${fg}" stroke-width=".8"/><rect x="${tip-2.6}" y="${sy-1.2}" width="5.2" height="1.6" fill="${bg}"/>`+
    `<text x="${sx}" y="${(sy-4).toFixed(1)}" text-anchor="middle" font-family="Nunito,Segoe UI,sans-serif" font-size="7.4" font-weight="800" fill="${fg}">${esc(text)}</text></g>`;
}
function bubbleFor(l){
  if(l.jenis==="Menang") return ["Juara!", "win"];
  if(l.jenis==="Tidak lolos") return ["Selesai", "bad"];
  const d = daysTo(l.deadline);
  if(d!==null && d>=0 && d<=3) return ["Deadline dekat!", "warn"];
  if(d!==null && d<0 && l.status!=="Nunggu pengumuman" && l.status!=="Selesai") return ["Lewat deadline", "warn"];
  return ({"Persiapan":["Siap-siap","info"], "Lagi dikerjakan":["Lagi nulis","info"], "Sudah dikirim":["Sudah kirim","good"], "Nunggu pengumuman":["Nunggu kabar","good"], "Selesai":["Selesai","good"]})[l.status] || ["Lagi kerja","info"];
}
const nick = l => str(l.singkat).trim() || short(str(l.nama).split(/[ ,]/)[0], 10);
const short = (s, n) => { s = str(s); return s.length>n ? s.slice(0,n-1).trim()+"…" : s; };
function hit(kind, id, label, inner){
  return `<g data-hit="${kind}" data-id="${esc(id||"")}" role="button" tabindex="0" aria-label="${esc(label)}">${inner}</g>`;
}
function officeSVG(){
  const L = lombas(), T = tasks(), C = certs();
  const cols = 3, rows = Math.max(1, Math.ceil(L.length/cols));
  const GW = 10, GD = 5 + rows*3; // floor size in tiles
  const W = (GW+GD)*TW + 20, H = (GW+GD)*TH + 120;
  OX = GD*TW + 10; OY = 70; VW = W;
  const items = []; // {k: depth, svg}
  // floor
  let floor = "";
  for(let x=0;x<GW;x++) for(let y=0;y<GD;y++){
    const c = (x+y)%2 ? "#FFF3F6" : "#FDE3EC";
    floor += `<polygon points="${pts([iso(x,y),iso(x+1,y),iso(x+1,y+1),iso(x,y+1)])}" fill="${c}"/>`;
  }
  // walls
  const wallH = 54;
  const wl = `<polygon points="${pts([iso(0,0,wallH),iso(0,GD,wallH),iso(0,GD),iso(0,0)])}" fill="#EAF4FC"/>`+
             `<polygon points="${pts([iso(0,0,wallH),iso(GW,0,wallH),iso(GW,0),iso(0,0)])}" fill="#F6FAFE"/>`+
             `<polyline points="${pts([iso(0,GD,wallH),iso(0,0,wallH),iso(GW,0,wallH)])}" fill="none" stroke="#CBE3F7" stroke-width="2"/>`;
  // wall sign
  const sg = iso(4.2,0,40);
  const sign = `<polygon points="${pts([iso(3,0,44),iso(7,0,44),iso(7,0,32),iso(3,0,32)])}" fill="#F8C9D7"/>`+
    `<text x="${sg[0]+10}" y="${sg[1]+12}" font-family="Fredoka,Nunito,sans-serif" font-size="9" font-weight="700" fill="#A8436A" transform="skewY(26.6)" transform-origin="${sg[0]+10} ${sg[1]+12}" text-anchor="middle">KANTOR LOMBA</text>`;
  // window on left wall
  const win = `<polygon points="${pts([iso(0,1.4,44),iso(0,3.6,44),iso(0,3.6,24),iso(0,1.4,24)])}" fill="#CBE3F7" stroke="#FFFFFF" stroke-width="2"/>`+
    `<line x1="${iso(0,2.5,44)[0]}" y1="${iso(0,2.5,44)[1]}" x2="${iso(0,2.5,24)[0]}" y2="${iso(0,2.5,24)[1]}" stroke="#fff" stroke-width="1.5"/>`;

  // trophy shelf (back left)
  const wins = L.filter(l => l.jenis==="Menang");
  let shelf = box(0.2,0.2,3,0.8,30,0,"#F6E3C9","#E8C9A4","#F0D6B5");
  shelf += box(0.2,0.2,3,0.8,1.5,14,"#E8C9A4","#D9B48A","#E3BF97");
  wins.slice(0,6).forEach((w,i) => {
    const p = iso(0.6+ (i%3)*0.95, 0.6, i<3 ? 31.5 : 16);
    const c = i%2 ? "#F0CC5C" : "#F5D66E";
    shelf += `<rect x="${p[0]-3}" y="${p[1]-9}" width="6" height="5" fill="${c}"/><rect x="${p[0]-5}" y="${p[1]-9}" width="2" height="2" fill="${c}"/><rect x="${p[0]+3}" y="${p[1]-9}" width="2" height="2" fill="${c}"/><rect x="${p[0]-1}" y="${p[1]-4}" width="2" height="2" fill="#D9A93A"/><rect x="${p[0]-3}" y="${p[1]-2}" width="6" height="2" fill="#B98A2A"/>`;
  });
  const sl = iso(1.7,0.2,38);
  items.push({k:1, svg:hit("piala","", "Rak piala, "+wins.length+" piala", `<g>${shelf}<polygon class="lb-hl" points="${pts([iso(0.2,0.2,30),iso(3.2,0.2,30),iso(3.2,1,30),iso(0.2,1,30)])}" fill="none"/></g>`+balloon(sl[0], sl[1], "Rak piala ("+wins.length+")", "win"))});

  // certificate cabinet (back right)
  let cab = box(GW-2.4,0.2,2,1,34,0,"#FDE8EF","#F4AFC4","#F8C9D7");
  for(let i=0;i<3;i++){ const a = iso(GW-2.4+0.15,1.2,28-i*10), b = iso(GW-0.55,1.2,28-i*10); cab += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#E987A8" stroke-width="1"/>`; const m = iso(GW-1.4,1.2,24-i*10); cab += `<rect x="${m[0]-3}" y="${m[1]-1}" width="6" height="2" fill="#A8436A"/>`; }
  const cl = iso(GW-1.4,0.4,42);
  items.push({k:GW-1, svg:hit("lemari","", "Lemari Sertifikat, "+C.length+" file", `<g>${cab}<polygon class="lb-hl" points="${pts([iso(GW-2.4,0.2,34),iso(GW-0.4,0.2,34),iso(GW-0.4,1.2,34),iso(GW-2.4,1.2,34)])}" fill="none"/></g>`+balloon(cl[0], cl[1], "Lemari Sertifikat ("+C.length+")", "info"))});

  // lomba desks
  L.forEach((l,i) => {
    const cx = 0.8 + (i%cols)*3.1, cy = 2.6 + Math.floor(i/cols)*3;
    const [bt, tone] = bubbleFor(l);
    let g = box(cx,cy,2,1,12,0,"#FFFFFF","#EFD9E1","#F7E8ED");
    // laptop / papers
    const lp = iso(cx+1,cy+0.35,12);
    g += `<rect x="${lp[0]-5}" y="${lp[1]-8}" width="10" height="7" fill="#B9A6E3"/><rect x="${lp[0]-4}" y="${lp[1]-7}" width="8" height="5" fill="#EFE8FB"/>`;
    if(l.jenis==="Menang"){ const tp = iso(cx+1.7,cy+0.3,12); g += `<rect x="${tp[0]-2}" y="${tp[1]-6}" width="4" height="4" fill="#F0CC5C"/><rect x="${tp[0]-1}" y="${tp[1]-2}" width="2" height="2" fill="#B98A2A"/>`; }
    const f = iso(cx+1, cy+1.7, 0);
    g += chibi(f[0], f[1], i+1, l.status==="Lagi dikerjakan" && isOpen(l), l.jenis==="Menang");
    const bp = iso(cx+1, cy+1.7, 0);
    g += balloon(bp[0], bp[1]-36, nick(l)+": "+bt, tone);
    g = `<polygon class="lb-hl" points="${pts([iso(cx,cy,12),iso(cx+2,cy,12),iso(cx+2,cy+1,12),iso(cx,cy+1,12)])}" fill="none"/>` + g;
    items.push({k:cx+cy+2, svg:hit("lomba", l.id, l.nama+", "+bt, g)});
  });

  // workflow row: Penulis, Editor, Reviewer, Bos
  const wy = 2.6 + rows*3 + 0.2;
  const flow = ["penulis","editor","reviewer","bos"];
  flow.forEach((t,i) => {
    const big = t==="bos";
    const cx = 0.6 + i*2.4, cy = wy;
    const n = T.filter(x => x.tahap===t).length;
    let g = box(cx,cy,big?2.2:1.8,1,12,0, big ? "#FFF7DC" : "#EAF4FC", big ? "#F0D9A0" : "#C9DDF0", big ? "#F8E8BD" : "#DCEAF7");
    // paper stack shows cards waiting
    for(let k=0;k<Math.min(n,4);k++){ const pp = iso(cx+0.5,cy+0.4,13+k*2); g += `<rect x="${pp[0]-4}" y="${pp[1]-3}" width="8" height="3" fill="${k%2 ? "#FFFFFF" : "#FCEFF3"}" stroke="#E2C6D0" stroke-width=".5"/>`; }
    const f = iso(cx+(big?1.1:0.9), cy+1.7, 0);
    g += chibi(f[0], f[1], 20+i*3, n>0, big);
    const lab = iso(cx+1.2, cy+1.3, 0);
    g += `<text x="${lab[0]}" y="${lab[1]+12}" text-anchor="middle" font-family="Fredoka,Nunito,sans-serif" font-size="8" font-weight="700" fill="#A8436A">${TAHAP_NAMA[t]}</text>`;
    const msg = t==="bos" ? (n ? n+" kartu masuk" : "Laporan") : (n ? n+" kartu" : "Kosong");
    g += balloon(f[0], f[1]-36, msg, n ? "warn" : "info");
    g = `<polygon class="lb-hl" points="${pts([iso(cx,cy,12),iso(cx+(big?2.2:1.8),cy,12),iso(cx+(big?2.2:1.8),cy+1,12),iso(cx,cy+1,12)])}" fill="none"/>` + g;
    items.push({k:cx+cy+2, svg:hit("meja", t, "Meja "+TAHAP_NAMA[t]+", "+n+" kartu", g)});
  });
  // a plant for cosiness
  const pl = iso(GW-0.6, 2.6, 0);
  items.push({k:GW+1.4, svg:`<rect x="${pl[0]-5}" y="${pl[1]-10}" width="10" height="10" fill="#F4AFC4"/><rect x="${pl[0]-7}" y="${pl[1]-22}" width="6" height="12" fill="#8FCFAE"/><rect x="${pl[0]-1}" y="${pl[1]-26}" width="6" height="16" fill="#7BC29E"/><rect x="${pl[0]+3}" y="${pl[1]-18}" width="5" height="8" fill="#8FCFAE"/>`});

  items.sort((a,b) => a.k-b.k);
  const vbH = iso(GW,GD,0)[1] + 8;
  return `<svg viewBox="0 0 ${W} ${vbH}" shape-rendering="crispEdges" role="img" aria-label="Kantor Lomba">${floor}${wl}${win}${sign}${items.map(x => x.svg).join("")}</svg>`;
}

/* ---------- views ---------- */
let mode = "gedung", lastSig = "";
function counts(){
  const L = col("lomba");
  return {ikut:L.length, menang:L.filter(l => l.jenis==="Menang").length, gagal:L.filter(l => l.jenis==="Tidak lolos").length, jalan:L.filter(l => l.jenis==="Masih jalan").length};
}
function statsHTML(){
  const c = counts();
  return `<div class="lb-stats"><div class="stat"><b>${c.ikut}</b><span>Total ikut</span></div><div class="stat"><b>${c.menang}</b><span>Menang</span></div><div class="stat"><b>${c.gagal}</b><span>Tidak lolos</span></div><div class="stat"><b>${c.jalan}</b><span>Masih jalan</span></div></div>`;
}
function tableHTML(){
  const L = lombas();
  if(!L.length) return `<div class="empty">Belum ada lomba. Tekan "Tambah lomba".</div>`;
  const cc = id => col("certs").filter(c => c.lombaId===id).length;
  const jt = j => j==="Menang" ? `<span class="tag" style="--cb:var(--yellow-soft);--cf:var(--yellow-ink)">Menang</span>` : j==="Tidak lolos" ? `<span class="tag">Tidak lolos</span>` : `<span class="tag" style="--cb:var(--blue-soft);--cf:var(--blue-ink)">Masih jalan</span>`;
  return `<div class="lb-tablewrap"><table class="lb-table"><thead><tr><th>Nama</th><th>Tingkat</th><th>Tim</th><th>Deadline</th><th>Status</th><th>Hasil</th><th>Sertifikat</th></tr></thead><tbody>${
    L.map(l => { const d = daysTo(l.deadline); const dl = l.deadline ? fmtTgl(l.deadline)+(isOpen(l) && d!==null && d>=0 && d<=7 ? ` <span class="tag" style="--cb:var(--warn-bg);--cf:var(--warn-ink)">${d===0?"hari ini":d+" hari lagi"}</span>` : "") : "-";
      const n = cc(l.id);
      return `<tr data-open="${esc(l.id)}" tabindex="0"><td><b>${esc(l.nama)}</b></td><td>${esc(l.tingkat||"-")}</td><td>${esc(l.tim||"-")}</td><td>${dl}</td><td>${esc(l.status||"-")}</td><td>${jt(l.jenis)}<div class="small">${esc(l.hasil||"")}</div></td><td>${n ? n+" file" : "Belum ada"}</td></tr>`; }).join("")
  }</tbody></table></div>`;
}
function tasksHTML(){
  const T = tasks();
  const open = T.filter(t => t.tahap!=="selesai"), done = T.filter(t => t.tahap==="selesai");
  const item = t => { const l = lombaBy(t.lombaId); return `<button class="lb-item" type="button" data-task="${esc(t.id)}"><div><div class="t">${esc(t.judul||"Tanpa judul")}</div><div class="small muted">${esc(l ? l.nama : "Tanpa lomba")}</div></div><span class="tag">${TAHAP_NAMA[t.tahap]||"Penulis"}</span></button>`; };
  return `<div class="hint">Setiap tugas adalah kartu yang pindah meja: <b>Penulis</b> (kamu menulis draf), <b>Editor</b> (merapikan bahasa), <b>Reviewer</b> (cek pakai kriteria lomba), lalu <b>Bos</b>.</div>
    <div class="btn-row"><button class="btn" type="button" data-act="newtask">Kartu tugas baru</button></div>
    ${open.length ? `<div class="lb-list">${open.map(item).join("")}</div>` : `<div class="empty">Belum ada kartu tugas.</div>`}
    ${done.length ? `<details class="card"><summary><b>Sudah selesai (${done.length})</b></summary><div class="lb-list">${done.map(item).join("")}</div></details>` : ""}`;
}
function render(){
  const v = $("view-lomba"); if(!v) return;
  seedOnce();
  const sig = JSON.stringify([mode, D.mode, col("lomba"), col("lombatasks").map(t => [t.id,t.tahap,t.judul,t.lombaId]), col("certs").map(c => [c.id,c.lombaId]), today()]);
  const dot = $("lombaDot"); if(dot) dot.hidden = !col("lomba").some(nearDl);
  if(sig===lastSig) return; lastSig = sig;
  const body = mode==="tabel" ? tableHTML() : mode==="tugas" ? tasksHTML() : `<div class="lb-office">${officeSVG()}</div><p class="small muted">Klik karyawan untuk lihat detail lomba. Klik meja Penulis, Editor, Reviewer, atau Bos untuk lihat kartu tugasnya. Klik lemari untuk lihat semua sertifikat.</p>`;
  v.innerHTML = `<div class="section-head"><div><div class="label">Lomba 2026-2027</div><h2>Kantor Lomba Azel</h2></div><button class="btn small" type="button" data-act="add">Tambah lomba</button></div>
    ${statsHTML()}
    <div class="segs" role="group" aria-label="Tampilan">${[["gedung","Gedung"],["tabel","Tabel"],["tugas","Tugas"]].map(([k,n]) => `<button type="button" data-mode="${k}" aria-pressed="${mode===k}">${n}</button>`).join("")}</div>
    ${body}
    <div class="btn-row"><button class="btn ghost" type="button" data-act="bos">Laporan Bos</button><button class="btn ghost" type="button" data-act="inbox">Kotak Masuk Bos</button><button class="btn ghost" type="button" data-act="lemari">Lemari Sertifikat</button></div>`;
}

/* ---------- lomba form ---------- */
const opt = (list, v) => list.map(x => `<option${x===v?" selected":""}>${esc(x)}</option>`).join("");
const fld = (id,label,inner) => `<div class="field"><label class="label" for="${id}">${label}</label>${inner}</div>`;
function openLomba(id){
  const l = id ? lombaBy(id) : null;
  const x = Object.assign({nama:"", penyelenggara:"", tingkat:"Nasional", tim:"", deadline:"", status:"Persiapan", jenis:"Masih jalan", hasil:"", kriteria:"", catatan:""}, l||{});
  const myT = l ? tasks().filter(t => t.lombaId===l.id) : [];
  openP(l ? l.nama : "Tambah lomba", `
    ${fld("lbNama","Nama lomba",`<input class="in" id="lbNama" maxlength="120" value="${esc(x.nama)}">`)}
    ${fld("lbSk","Nama singkat (muncul di balon karyawan)",`<input class="in" id="lbSk" maxlength="12" value="${esc(x.singkat||"")}" placeholder="Contoh: GEIC">`)}
    ${fld("lbPeny","Penyelenggara",`<input class="in" id="lbPeny" maxlength="120" value="${esc(x.penyelenggara)}">`)}
    <div class="grid2">${fld("lbTk","Tingkat",`<select id="lbTk">${opt(TINGKAT,x.tingkat)}</select>`)}${fld("lbDl","Deadline",`<input class="in" type="date" id="lbDl" value="${esc(x.deadline)}">`)}</div>
    ${fld("lbTim","Tim",`<input class="in" id="lbTim" maxlength="120" value="${esc(x.tim)}" placeholder="Nama tim dan peran kamu">`)}
    <div class="grid2">${fld("lbSt","Status",`<select id="lbSt">${opt(STATUS,x.status)}</select>`)}${fld("lbJn","Hasil",`<select id="lbJn">${opt(JENIS,x.jenis)}</select>`)}</div>
    ${fld("lbHs","Keterangan hasil",`<input class="in" id="lbHs" maxlength="200" value="${esc(x.hasil)}" placeholder="Contoh: Juara 2, peringkat 102 dari 338">`)}
    ${fld("lbKr","Kriteria penilaian (untuk Reviewer)",`<textarea id="lbKr" placeholder="Tempel kriteria dari guidebook lomba">${esc(x.kriteria)}</textarea>`)}
    ${fld("lbCt","Catatan",`<textarea id="lbCt">${esc(x.catatan)}</textarea>`)}
    <button class="btn" type="button" data-lb="save" data-id="${esc(l?l.id:"")}">Simpan</button>
    ${l ? `<h3>Sertifikat</h3><div id="lbCerts">${certListHTML(c => c.lombaId===l.id)}</div>${uploadHTML(l.id)}
      <h3>Kartu tugas</h3>${myT.length ? `<div class="lb-list">${myT.map(t => `<button class="lb-item" type="button" data-task="${esc(t.id)}"><span class="t">${esc(t.judul)}</span><span class="tag">${TAHAP_NAMA[t.tahap]}</span></button>`).join("")}</div>` : `<p class="small muted">Belum ada kartu untuk lomba ini.</p>`}
      <button class="btn ghost small" type="button" data-act="newtask" data-l="${esc(l.id)}">Kartu tugas baru untuk lomba ini</button>
      <div><button class="linkbtn" type="button" data-lb="del" data-id="${esc(l.id)}">Hapus lomba ini</button></div>` : ""}`);
}
function saveLomba(id){
  const nama = $("lbNama").value.trim(); if(!nama){ toast("Isi nama lombanya dulu."); return; }
  const old = id ? lombaBy(id) : {};
  put("lomba", Object.assign({}, old, {id: id || "l_"+newId(), nama, singkat:$("lbSk").value.trim(), penyelenggara:$("lbPeny").value.trim(), tingkat:$("lbTk").value, deadline:$("lbDl").value, tim:$("lbTim").value.trim(),
    status:$("lbSt").value, jenis:$("lbJn").value, hasil:$("lbHs").value.trim(), kriteria:$("lbKr").value.trim(), catatan:$("lbCt").value.trim(), createdAt: old.createdAt || Date.now()}));
  toast("Tersimpan."); closeP();
}

/* ---------- certificate files ---------- */
const CHUNK = 700000; // characters of base64 per Firestore doc (doc limit is 1 MiB)
const MAXB = 9*1024*1024;
let idb = null;
function idbOpen(){
  if(idb) return idb;
  idb = new Promise((res, rej) => { const r = indexedDB.open("azel-certs", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  return idb;
}
async function idbDo(m, k, v){
  const db = await idbOpen();
  return new Promise((res, rej) => { const tx = db.transaction("f", m==="get" ? "readonly" : "readwrite"); const s = tx.objectStore("f"); const r = m==="get" ? s.get(k) : m==="put" ? s.put(v,k) : s.delete(k); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
const toB64 = buf => { let s = ""; const b = new Uint8Array(buf); for(let i=0;i<b.length;i+=0x8000) s += String.fromCharCode.apply(null, b.subarray(i,i+0x8000)); return btoa(s); };
const fromB64 = s => { const bin = atob(s); const b = new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) b[i] = bin.charCodeAt(i); return b; };
async function shrinkImage(file){
  if(!/^image\//.test(file.type) || file.size < 900*1024) return file;
  try{
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 2200/Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width*k); c.height = Math.round(bmp.height*k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0,0,c.width,c.height); g.drawImage(bmp,0,0,c.width,c.height);
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.86));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.[a-z0-9]+$/i,"")+".jpg", {type:"image/jpeg"}) : file;
  }catch(e){ return file; }
}
async function saveCertFile(meta, file){
  const f = await shrinkImage(file);
  if(f.size > MAXB) throw new Error("big");
  const b64 = toB64(await f.arrayBuffer());
  const parts = Math.max(1, Math.ceil(b64.length/CHUNK));
  const id = "c_"+newId();
  if(D.mode==="db"){
    for(let i=0;i<parts;i++) await D.db.collection("certfiles").doc(id+"_"+i).set({d: b64.slice(i*CHUNK, (i+1)*CHUNK)});
  } else await idbDo("put", id, b64);
  put("certs", Object.assign({}, meta, {id, file:f.name, type:f.type || "application/octet-stream", size:f.size, parts, where:D.mode==="db" ? "db" : "local", createdAt:Date.now()}));
  return id;
}
async function loadCertBlob(c){
  let b64 = "";
  if(c.where==="local") b64 = await idbDo("get", c.id) || "";
  else { if(D.mode!=="db") throw new Error("offline"); for(let i=0;i<(c.parts||1);i++){ const s = await D.db.collection("certfiles").doc(c.id+"_"+i).get(); b64 += (s.exists && s.data().d) || ""; } }
  if(!b64) throw new Error("missing");
  return new Blob([fromB64(b64)], {type:c.type});
}
async function removeCert(c){
  del("certs", c.id);
  try{ if(c.where==="local") await idbDo("del", c.id); else if(D.mode==="db") for(let i=0;i<(c.parts||1);i++) await D.db.collection("certfiles").doc(c.id+"_"+i).delete(); }catch(e){ console.warn(e); }
}
const kb = n => n > 1048576 ? (n/1048576).toFixed(1)+" MB" : Math.max(1,Math.round(n/1024))+" KB";
function certListHTML(filter){
  const list = certs().filter(filter);
  if(!list.length) return `<p class="small muted">Belum ada sertifikat.</p>`;
  return `<div class="lb-list">${list.map(c => { const l = c.lombaId ? lombaBy(c.lombaId) : null; return `<div class="lb-item"><div style="min-width:0"><div class="t">${esc(c.judul || c.file)}</div><div class="small muted">${esc(l ? l.nama : (c.kategori||"Lainnya"))} · ${esc(c.file)} · ${kb(c.size||0)}</div></div><div class="btn-row" style="flex:0 0 auto"><button class="btn small ghost" type="button" data-cert="view" data-id="${esc(c.id)}">Lihat</button><button class="btn small ghost" type="button" data-cert="dl" data-id="${esc(c.id)}">Unduh</button><button class="linkbtn" type="button" data-cert="del" data-id="${esc(c.id)}">Hapus</button></div></div>`; }).join("")}</div>`;
}
function uploadHTML(lombaId){
  return `<div class="card" style="box-shadow:none">
    ${lombaId ? "" : `<div class="grid2">${fld("ctKat","Jenis",`<select id="ctKat">${opt(KATEGORI.filter(k => k!=="Lomba"),"Organisasi")}</select>`)}${fld("ctJudul","Judul",`<input class="in" id="ctJudul" maxlength="120" placeholder="Contoh: Bendahara PKM Connect 2026">`)}</div>`}
    ${lombaId ? fld("ctJudul","Judul (boleh kosong)",`<input class="in" id="ctJudul" maxlength="120" placeholder="Contoh: Sertifikat Juara 2">`) : ""}
    <input type="file" id="ctFile" accept="application/pdf,image/*" hidden>
    <button class="btn bluebtn" type="button" data-cert="pick" data-l="${esc(lombaId||"")}">Upload sertifikat (PDF atau gambar)</button>
    <p class="small muted" id="ctMsg">Maksimal 9 MB. Gambar besar otomatis dikecilkan.</p></div>`;
}
function openLemari(){
  const groups = KATEGORI.map(k => ({k, list:certs().filter(c => (c.lombaId ? "Lomba" : (c.kategori||"Lainnya"))===k)}));
  openP("Lemari Sertifikat", `<p class="muted small">Semua sertifikat kamu ada di sini: lomba, organisasi, kepanitiaan, dan lainnya. Sertifikat lomba juga bisa diupload dari halaman lombanya.</p>
    ${D.mode!=="db" ? `<p class="notice">Sync sedang tidak aktif, jadi file hanya tersimpan di perangkat ini.</p>` : ""}
    ${groups.map(g => `<h3>${g.k} (${g.list.length})</h3>${certListHTML(c => g.list.includes(c))}`).join("")}
    <h3>Tambah sertifikat</h3>${uploadHTML(null)}`);
}
let pendingLomba = null, busyUp = false;
async function onFile(input){
  const f = input.files && input.files[0]; input.value = ""; if(!f || busyUp) return;
  if(!/^(application\/pdf|image\/)/.test(f.type)){ toast("Pilih file PDF atau gambar."); return; }
  const msg = $("ctMsg"); busyUp = true; if(msg) msg.textContent = "Menyimpan "+f.name+"…";
  const judul = ($("ctJudul") && $("ctJudul").value.trim()) || f.name.replace(/\.[a-z0-9]+$/i,"");
  const meta = pendingLomba ? {lombaId:pendingLomba, kategori:"Lomba", judul} : {lombaId:null, kategori:$("ctKat") ? $("ctKat").value : "Lainnya", judul};
  try{
    await saveCertFile(meta, f); toast("Sertifikat tersimpan.");
    if(pendingLomba){ const box = $("lbCerts"); if(box) box.innerHTML = certListHTML(c => c.lombaId===pendingLomba); if($("ctJudul")) $("ctJudul").value = ""; if(msg) msg.textContent = "Tersimpan."; }
    else openLemari();
  }catch(e){ console.warn(e); if(msg) msg.textContent = e.message==="big" ? "File terlalu besar (maksimal 9 MB)." : "Gagal menyimpan. Cek internet lalu coba lagi."; }
  busyUp = false;
}
async function certAction(kind, id, el){
  const c = col("certs").find(x => x.id===id); if(!c) return;
  if(kind==="del"){ twoTap(el, "Tekan lagi untuk hapus", async () => { await removeCert(c); toast("Sertifikat dihapus."); const box = $("lbCerts"); if(box && c.lombaId) box.innerHTML = certListHTML(x => x.lombaId===c.lombaId && x.id!==c.id); else if(!c.lombaId) openLemari(); }); return; }
  let blob; try{ el.disabled = true; blob = await loadCertBlob(c); }catch(e){ toast(e.message==="offline" ? "Butuh internet untuk membuka file ini." : "File tidak ditemukan."); el.disabled = false; return; }
  el.disabled = false;
  const url = URL.createObjectURL(blob);
  if(kind==="dl"){ const a = document.createElement("a"); a.href = url; a.download = c.file || "sertifikat"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000); return; }
  if(/^image\//.test(c.type)){
    openP(c.judul || c.file, `<img class="lb-certprev" src="${url}" alt="${esc(c.judul||c.file)}"><div class="btn-row"><button class="btn" type="button" data-cert="dl" data-id="${esc(c.id)}">Unduh</button></div>`, () => setTimeout(() => URL.revokeObjectURL(url), 1000));
  } else {
    const w = window.open(url, "_blank");
    if(!w){ const a = document.createElement("a"); a.href = url; a.download = c.file || "sertifikat.pdf"; document.body.appendChild(a); a.click(); a.remove(); }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}

/* ---------- AI helpers (same key as Pita) ---------- */
async function askAI(system, text, temp){
  const ie = IE(); if(!ie.ai) throw Object.assign(new Error("nokey"), {code:"nokey"});
  return ie.ai(system, [{text}], {temp: temp==null ? 0.3 : temp});
}
const AI_ERR = {nokey:"Kunci AI belum diatur. Atur dulu di IELTS, lalu Settings (kunci yang sama dengan Pita).", badkey:"Kunci AI (Gemini) tidak bisa dipakai. Cek lagi di IELTS, lalu Settings.",
  rate:"Batas gratis AI sedang habis. Tunggu sebentar lalu coba lagi.", network:"Tidak ada internet. Sambungkan dulu lalu coba lagi.", server:"AI sedang sibuk. Coba lagi sebentar lagi.",
  parse:"Jawaban AI rusak. Coba lagi.", blocked:"AI tidak memberi jawaban kali ini. Coba lagi.", model:"AI sedang tidak bisa dipakai. Coba lagi nanti."};
const aiErr = e => AI_ERR[e && e.code] || "Gagal. Coba lagi.";
const keyBtn = e => e && (e.code==="nokey" || e.code==="badkey") ? `<button class="btn small ghost" type="button" data-act="aikey">Atur kunci AI</button>` : "";
const NO_DASH = "Jangan pernah memakai tanda pisah panjang (em dash) atau en dash. Pakai koma atau titik.";
const SYS_EDITOR = "Kamu Editor di Kantor Lomba Azel, mahasiswa Indonesia. Tugasmu merapikan ejaan (PUEBI/EYD), tanda baca, dan kalimat yang tidak efektif pada draf lomba. Jangan mengubah isi, data, atau gagasan. Jangan menambah informasi baru. Pertahankan bahasa aslinya (kalau draf berbahasa Inggris, rapikan dalam bahasa Inggris). Pertahankan susunan paragraf. "+NO_DASH+" Balas JSON saja: {\"teks\": \"draf yang sudah dirapikan\", \"perubahan\": [\"daftar singkat perubahan penting, maksimal 8, bahasa Indonesia sederhana\"]}";
const SYS_REVIEWER = "Kamu Reviewer di Kantor Lomba Azel. Periksa draf lomba dengan tegas tapi sopan, memakai kriteria penilaian lomba yang diberikan. Selain itu, selalu cek pelajaran dari penilaian juri sebelumnya: (1) apakah ada prototype, mockup, atau contoh nyata solusinya, (2) apakah jelas pembedanya dengan solusi atau kompetitor yang sudah ada, (3) kalau ini esai, jangan ditulis seperti LKTI (tidak perlu bab metode yang kaku, lebih mengalir dan persuasif), (4) data dan sumber jelas, (5) sesuai tema dan aturan lomba. Tulis dalam bahasa Indonesia sederhana. "+NO_DASH+" Balas JSON saja: {\"ringkas\": \"1-2 kalimat penilaian umum\", \"kuat\": [\"hal yang sudah bagus\"], \"perbaiki\": [{\"bagian\": \"bagian draf\", \"masalah\": \"apa masalahnya\", \"saran\": \"cara memperbaikinya\"}], \"siap\": true atau false}";
const SYS_BOS = "Kamu Bos di Kantor Lomba Azel. Baca data semua lomba dan kartu tugas, lalu tulis laporan singkat untuk Azel dalam bahasa Indonesia sederhana dan hangat. "+NO_DASH+" Balas JSON saja: {\"ringkas\": \"2-3 kalimat\", \"selesai\": [\"...\"], \"deadlineDekat\": [\"...\"], \"macet\": [\"...\"], \"langkah\": [\"maksimal 3 langkah berikutnya yang paling penting\"]}";
const SYS_INBOX = "Kamu Bos di Kantor Lomba Azel. Azel menempelkan ringkasan dari chat lain. Cocokkan isinya dengan daftar lomba yang ada (pakai id-nya), lalu usulkan perubahan data. Hanya usulkan perubahan yang jelas disebut di ringkasan. Nilai status harus salah satu dari: "+STATUS.join(", ")+". Nilai jenis harus salah satu dari: "+JENIS.join(", ")+". Deadline pakai format YYYY-MM-DD. Kalau ringkasan menyebut lomba baru yang belum ada di daftar, pakai id \"baru\" dan isi nama serta tingkat. "+NO_DASH+" Balas JSON saja: {\"updates\": [{\"id\": \"...\", \"nama\": \"(hanya untuk lomba baru)\", \"tingkat\": \"(hanya untuk lomba baru)\", \"status\": \"(opsional)\", \"jenis\": \"(opsional)\", \"hasil\": \"(opsional)\", \"deadline\": \"(opsional)\", \"catatan\": \"(opsional, ditambahkan ke catatan)\", \"alasan\": \"kalimat dari ringkasan yang jadi dasar\"}], \"pesan\": \"1 kalimat untuk Azel\"}";

/* ---------- task cards ---------- */
function stepsHTML(t){
  const i = TAHAP.indexOf(t.tahap);
  return `<div class="lb-steps">${TAHAP.map((x,k) => `<span class="${k===i ? "on" : k<i ? "done" : ""}">${TAHAP_NAMA[x]}</span>`).join("")}</div>`;
}
function newTask(lombaId){
  const L = lombas();
  openP("Kartu tugas baru", `
    ${fld("tkJudul","Judul tugas",`<input class="in" id="tkJudul" maxlength="120" placeholder="Contoh: Esai bagian latar belakang">`)}
    ${fld("tkL","Untuk lomba",`<select id="tkL"><option value="">Tanpa lomba</option>${L.map(l => `<option value="${esc(l.id)}"${l.id===lombaId?" selected":""}>${esc(l.nama)}</option>`).join("")}</select>`)}
    ${fld("tkDraf","Draf (boleh diisi nanti)",`<textarea id="tkDraf" style="min-height:160px"></textarea>`)}
    <button class="btn" type="button" data-tk="create">Buat kartu</button>`);
}
function openTask(id, extra){
  const t = col("lombatasks").find(x => x.id===id); if(!t){ closeP(); return; }
  const l = lombaBy(t.lombaId);
  const rv = t.review;
  let stage = "";
  if(t.tahap==="penulis") stage = `<p class="small muted">Tulis atau tempel drafmu, lalu kirim ke Editor untuk dirapikan.</p>
    <div class="btn-row"><button class="btn ghost" type="button" data-tk="savedraf">Simpan draf</button><button class="btn" type="button" data-tk="editor">Kirim ke Editor</button></div>
    <button class="linkbtn" type="button" data-tk="skipreview">Lewati Editor, langsung ke Reviewer</button>`;
  else if(t.tahap==="editor") stage = `<h3>Hasil Editor</h3>${t.editDraf ? `<div class="lb-out">${esc(t.editDraf)}</div>` : `<p class="small muted">Editor belum mengerjakan.</p>`}
    ${arr(t.editNotes).length ? `<ul class="small">${arr(t.editNotes).map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    <div class="btn-row"><button class="btn" type="button" data-tk="useedit">Pakai hasil Editor, kirim ke Reviewer</button><button class="btn ghost" type="button" data-tk="keepown">Pakai drafku, kirim ke Reviewer</button></div>
    <button class="linkbtn" type="button" data-tk="editor">Minta Editor kerjakan ulang</button>`;
  else if(t.tahap==="reviewer") stage = rv ? `<h3>Catatan Reviewer</h3><p class="hint">${esc(rv.ringkas||"")}${rv.siap ? " <b>Sudah siap dikirim.</b>" : ""}</p>
    ${arr(rv.kuat).length ? `<b class="small">Sudah bagus</b><ul class="small">${arr(rv.kuat).map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    ${arr(rv.perbaiki).length ? `<b class="small">Perlu diperbaiki</b><ul class="small">${arr(rv.perbaiki).map(x => `<li><b>${esc(x.bagian||"")}</b>: ${esc(x.masalah||"")} <i>Saran:</i> ${esc(x.saran||"")}</li>`).join("")}</ul>` : ""}
    <div class="btn-row"><button class="btn ghost" type="button" data-tk="back">Perbaiki dulu (balik ke Penulis)</button><button class="btn" type="button" data-tk="tobos">Serahkan ke Bos</button></div>
    <button class="linkbtn" type="button" data-tk="review">Minta Reviewer cek ulang</button>`
    : `<p class="small muted">Reviewer belum mengerjakan.</p><button class="btn" type="button" data-tk="review">Minta Reviewer cek</button>`;
  else if(t.tahap==="bos") stage = `<p class="hint">Kartu ini sudah di meja Bos. Kalau sudah dikirim ke panitia, tandai selesai.</p>
    <div class="btn-row"><button class="btn ghost" type="button" data-tk="back">Balik ke Penulis</button><button class="btn" type="button" data-tk="done">Tandai selesai</button></div>`;
  else stage = `<p class="hint">Kartu ini sudah selesai.</p><button class="btn ghost" type="button" data-tk="back">Buka lagi (balik ke Penulis)</button>`;
  openP(t.judul || "Kartu tugas", `<input type="hidden" id="tkId" value="${esc(t.id)}">
    ${stepsHTML(t)}
    <p class="small"><b>Lomba:</b> ${esc(l ? l.nama : "Tanpa lomba")}</p>
    ${extra || ""}
    ${fld("tkDraf","Draf",`<textarea id="tkDraf" style="min-height:200px">${esc(t.draf||"")}</textarea>`)}
    <div id="tkMsg"></div>
    ${stage}
    <div><button class="linkbtn" type="button" data-tk="del">Hapus kartu</button></div>`);
}
const curTask = () => { const el = $("tkId"); return el ? col("lombatasks").find(x => x.id===el.value) : null; };
const draft = () => $("tkDraf") ? $("tkDraf").value : "";
function waitMsg(text){ const m = $("tkMsg"); if(m) m.innerHTML = `<div class="hint" style="display:flex;gap:10px;align-items:center"><div class="spinner" style="width:22px;height:22px;border-width:3px"></div>${esc(text)}</div>`; }
function errBox(e){ const m = $("tkMsg"); if(m) m.innerHTML = `<div class="notice">${esc(aiErr(e))}</div>${keyBtn(e)}`; }
async function runEditor(t){
  const d = draft().trim(); if(!d){ toast("Drafnya masih kosong."); return; }
  put("lombatasks", Object.assign({}, t, {draf:d}));
  waitMsg("Editor sedang merapikan drafmu…");
  try{
    const r = await askAI(SYS_EDITOR, "Draf:\n"+d, 0.2);
    put("lombatasks", Object.assign({}, curTaskById(t.id), {draf:d, editDraf:str(r.teks), editNotes:arr(r.perubahan).map(str), tahap:"editor"}));
    openTask(t.id);
  }catch(e){ errBox(e); }
}
async function runReviewer(t, text){
  const d = (text!=null ? text : draft()).trim(); if(!d){ toast("Drafnya masih kosong."); return; }
  const l = lombaBy(t.lombaId);
  put("lombatasks", Object.assign({}, curTaskById(t.id), {draf:d}));
  waitMsg("Reviewer sedang memeriksa pakai kriteria lomba…");
  try{
    const r = await askAI(SYS_REVIEWER, "Lomba: "+(l ? l.nama+" ("+(l.tingkat||"")+")" : "tidak disebut")+"\nKriteria penilaian lomba: "+((l && l.kriteria) || "tidak ada, pakai standar umum lomba mahasiswa")+"\nTugas: "+(t.judul||"")+"\n\nDraf:\n"+d, 0.3);
    put("lombatasks", Object.assign({}, curTaskById(t.id), {draf:d, review:{ringkas:str(r.ringkas), kuat:arr(r.kuat).map(str), perbaiki:arr(r.perbaiki).map(x => typeof x==="string" ? {masalah:x} : {bagian:str(x.bagian), masalah:str(x.masalah), saran:str(x.saran)}), siap:!!r.siap}, tahap:"reviewer"}));
    openTask(t.id);
  }catch(e){ errBox(e); }
}
const curTaskById = id => col("lombatasks").find(x => x.id===id) || {};
function taskAction(k, el){
  if(k==="create"){
    const judul = $("tkJudul").value.trim(); if(!judul){ toast("Isi judul tugasnya dulu."); return; }
    const id = put("lombatasks", {id:"t_"+newId(), judul, lombaId:$("tkL").value || null, draf:$("tkDraf").value, tahap:"penulis", createdAt:Date.now()});
    openTask(id); return;
  }
  const t = curTask(); if(!t) return;
  const save = ch => put("lombatasks", Object.assign({}, t, {draf:draft()}, ch||{}));
  switch(k){
    case "savedraf": save(); toast("Draf tersimpan."); break;
    case "editor": runEditor(t); break;
    case "skipreview": save({tahap:"reviewer", review:null}); runReviewer(curTaskById(t.id)); break;
    case "useedit": { const txt = t.editDraf || draft(); save({draf:txt, tahap:"reviewer", review:null}); openTask(t.id); runReviewer(curTaskById(t.id), txt); break; }
    case "keepown": save({tahap:"reviewer", review:null}); openTask(t.id); runReviewer(curTaskById(t.id)); break;
    case "review": runReviewer(t); break;
    case "back": save({tahap:"penulis"}); openTask(t.id); break;
    case "tobos": save({tahap:"bos"}); openTask(t.id); toast("Kartu diserahkan ke Bos."); break;
    case "done": save({tahap:"selesai"}); openTask(t.id); toast("Mantap, kartu selesai."); break;
    case "del": twoTap(el, "Tekan lagi untuk hapus", () => { del("lombatasks", t.id); closeP(); toast("Kartu dihapus."); }); break;
  }
}
function openDesk(t){
  if(t==="bos"){ openBos(); return; }
  const list = tasks().filter(x => x.tahap===t);
  const about = {penulis:"Kartu yang masih ditulis atau perlu diperbaiki.", editor:"Kartu yang sudah dirapikan Editor dan menunggu kamu cek.", reviewer:"Kartu yang sudah dicek Reviewer dan punya catatan perbaikan."}[t];
  openP("Meja "+TAHAP_NAMA[t], `<p class="muted small">${about}</p>${list.length ? `<div class="lb-list">${list.map(x => { const l = lombaBy(x.lombaId); return `<button class="lb-item" type="button" data-task="${esc(x.id)}"><div><div class="t">${esc(x.judul)}</div><div class="small muted">${esc(l ? l.nama : "Tanpa lomba")}</div></div></button>`; }).join("")}</div>` : `<div class="empty">Meja ini kosong.</div>`}
    ${t==="penulis" ? `<button class="btn" type="button" data-act="newtask">Kartu tugas baru</button>` : ""}`);
}

/* ---------- Bos: report and inbox ---------- */
function localReport(){
  const L = col("lomba"), T = tasks(), now = Date.now();
  const selesai = L.filter(l => l.jenis!=="Masih jalan").map(l => l.nama+": "+(l.hasil || l.jenis));
  const dekat = L.filter(nearDl).map(l => { const d = daysTo(l.deadline); return l.nama+" ("+(d===0 ? "hari ini" : d+" hari lagi")+")"; });
  const macet = T.filter(t => t.tahap!=="selesai" && now-(t.updatedAt||now) > 4*864e5).map(t => t.judul+" (diam di meja "+TAHAP_NAMA[t.tahap]+" "+Math.floor((now-t.updatedAt)/864e5)+" hari)")
    .concat(L.filter(l => isOpen(l) && l.deadline && daysTo(l.deadline)<0 && l.status!=="Nunggu pengumuman").map(l => l.nama+" (deadline sudah lewat, status belum diubah)"));
  return {selesai, deadlineDekat:dekat, macet};
}
const listBlock = (title, a, empty) => `<b class="small">${title}</b>${arr(a).length ? `<ul class="small">${arr(a).map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="small muted">${empty}</p>`}`;
function openBos(note){
  const r = localReport(), saved = pref("lombaBos");
  const inBos = tasks().filter(t => t.tahap==="bos");
  openP("Meja Bos", `
    ${note || ""}
    ${saved && saved.ringkas ? `<div class="lb-out"><b>Laporan Bos</b> <span class="small muted">(${esc(new Date(saved.at).toLocaleString("id-ID",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))})</span>\n${esc(saved.ringkas)}${arr(saved.langkah).length ? "\n\nLangkah berikutnya:\n"+arr(saved.langkah).map((x,i) => (i+1)+". "+x).join("\n") : ""}</div>` : ""}
    <div id="bosMsg"></div>
    <button class="btn" type="button" data-bos="write">${saved ? "Minta laporan baru" : "Minta Bos menulis laporan"}</button>
    ${listBlock("Deadline dekat (7 hari)", r.deadlineDekat, "Tidak ada deadline dekat.")}
    ${listBlock("Macet", r.macet, "Tidak ada yang macet.")}
    ${listBlock("Sudah selesai", r.selesai, "Belum ada.")}
    <b class="small">Kartu di meja Bos</b>${inBos.length ? `<div class="lb-list">${inBos.map(x => `<button class="lb-item" type="button" data-task="${esc(x.id)}"><span class="t">${esc(x.judul)}</span></button>`).join("")}</div>` : `<p class="small muted">Belum ada kartu.</p>`}
    <button class="btn ghost" type="button" data-act="inbox">Buka Kotak Masuk Bos</button>`);
}
async function bosWrite(){
  const m = $("bosMsg"); if(m) m.innerHTML = `<div class="hint">Bos sedang membaca semua kartu…</div>`;
  const data = {hari_ini:today(), lomba:col("lomba").map(l => ({nama:l.nama, tingkat:l.tingkat, deadline:l.deadline, status:l.status, hasil:l.jenis+(l.hasil ? ", "+l.hasil : "")})),
    kartu:tasks().map(t => ({judul:t.judul, lomba:(lombaBy(t.lombaId)||{}).nama || "", meja:TAHAP_NAMA[t.tahap], hari_tidak_disentuh:Math.floor((Date.now()-(t.updatedAt||Date.now()))/864e5)})), hitungan_lokal:localReport()};
  try{
    const r = await askAI(SYS_BOS, JSON.stringify(data), 0.5);
    put("prefs", {id:"lombaBos", at:Date.now(), ringkas:str(r.ringkas), langkah:arr(r.langkah).map(str).slice(0,3)});
    openBos();
  }catch(e){ if(m) m.innerHTML = `<div class="notice">${esc(aiErr(e))}</div>${keyBtn(e)}`; }
}
let inboxUpd = [];
function openInbox(){
  openP("Kotak Masuk Bos", `<p class="muted small">Selesai kerja di chat lomba lain? Minta ringkasan 3 baris di sana, lalu tempel di sini. Bos akan mencocokkan dengan lomba yang ada dan mengusulkan perubahan. Tidak ada yang berubah sebelum kamu tekan Terapkan.</p>
    ${fld("ibText","Ringkasan",`<textarea id="ibText" style="min-height:140px" placeholder="Contoh: Poster Statistik lolos ke tahap nasional, pengumuman final 20 Januari 2027."></textarea>`)}
    <button class="btn" type="button" data-bos="read">Kirim ke Bos</button>
    <div id="ibOut"></div>`);
}
const FIELDS = {status:"Status", jenis:"Hasil", hasil:"Keterangan hasil", deadline:"Deadline", catatan:"Catatan"};
function inboxOutHTML(pesan){
  if(!inboxUpd.length) return `<p class="hint">${esc(pesan || "Bos tidak menemukan perubahan yang jelas.")}</p>`;
  return `${pesan ? `<p class="hint">${esc(pesan)}</p>` : ""}${inboxUpd.map((u,i) => {
    const l = u.id==="baru" ? null : lombaBy(u.id);
    const rows = Object.keys(FIELDS).filter(k => u[k]).map(k => `<li>${FIELDS[k]}: ${l && l[k] ? esc(l[k])+" → " : ""}<b>${esc(u[k])}</b></li>`).join("");
    return `<div class="lb-upd"><b>${esc(l ? l.nama : "Lomba baru: "+(u.nama||""))}</b><ul class="small">${rows || "<li>Tambah ke daftar</li>"}</ul>${u.alasan ? `<p class="small muted">"${esc(u.alasan)}"</p>` : ""}${u.done ? `<span class="tag" style="--cb:#E3F4EA;--cf:var(--good)">Sudah diterapkan</span>` : `<button class="btn small" type="button" data-bos="apply" data-i="${i}">Terapkan</button>`}</div>`;
  }).join("")}${inboxUpd.filter(u => !u.done).length > 1 ? `<button class="btn" type="button" data-bos="applyall">Terapkan semua</button>` : ""}`;
}
async function bosRead(){
  const txt = $("ibText").value.trim(); if(!txt){ toast("Tempel ringkasannya dulu."); return; }
  const out = $("ibOut"); out.innerHTML = `<div class="hint">Bos sedang membaca…</div>`;
  const list = col("lomba").map(l => ({id:l.id, nama:l.nama, status:l.status, jenis:l.jenis, hasil:l.hasil, deadline:l.deadline}));
  try{
    const r = await askAI(SYS_INBOX, "Hari ini: "+today()+"\nDaftar lomba: "+JSON.stringify(list)+"\n\nRingkasan dari Azel:\n"+txt, 0.1);
    inboxUpd = arr(r.updates).filter(u => u && (u.id==="baru" ? str(u.nama).trim() : lombaBy(u.id))).map(u => {
      const o = {id:str(u.id), alasan:str(u.alasan)};
      if(u.id==="baru"){ o.nama = str(u.nama).trim(); o.tingkat = TINGKAT.includes(u.tingkat) ? u.tingkat : "Nasional"; }
      if(STATUS.includes(u.status)) o.status = u.status;
      if(JENIS.includes(u.jenis)) o.jenis = u.jenis;
      if(str(u.hasil).trim()) o.hasil = str(u.hasil).trim();
      if(/^\d{4}-\d{2}-\d{2}$/.test(str(u.deadline))) o.deadline = u.deadline;
      if(str(u.catatan).trim()) o.catatan = str(u.catatan).trim();
      return o;
    });
    out.innerHTML = inboxOutHTML(str(r.pesan));
  }catch(e){ out.innerHTML = `<div class="notice">${esc(aiErr(e))}</div>${keyBtn(e)}`; }
}
function applyUpd(u){
  if(u.done) return;
  if(u.id==="baru"){
    put("lomba", {id:"l_"+newId(), nama:u.nama, tingkat:u.tingkat, tim:"", deadline:u.deadline||"", status:u.status||"Persiapan", jenis:u.jenis||"Masih jalan", hasil:u.hasil||"", catatan:u.catatan||"", kriteria:"", penyelenggara:"", createdAt:Date.now()});
  } else {
    const l = lombaBy(u.id); if(!l) return;
    const ch = {};
    ["status","jenis","hasil","deadline"].forEach(k => { if(u[k]) ch[k] = u[k]; });
    if(u.catatan) ch.catatan = (l.catatan ? l.catatan+"\n" : "")+fmtTgl(today())+": "+u.catatan;
    put("lomba", Object.assign({}, l, ch));
  }
  u.done = true;
}

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const inView = e.target.closest("#view-lomba"), inSheet = e.target.closest("#pBody");
  if(!inView && !inSheet) return;
  const h = e.target.closest("[data-hit]");
  if(h && inView){
    const k = h.dataset.hit;
    if(k==="lomba") openLomba(h.dataset.id); else if(k==="lemari") openLemari(); else if(k==="meja") openDesk(h.dataset.id);
    else if(k==="piala"){ const w = lombas().filter(l => l.jenis==="Menang"); openP("Rak Piala", w.length ? `<div class="lb-list">${w.map(l => `<button class="lb-item" type="button" data-openl="${esc(l.id)}"><div><div class="t">${esc(l.nama)}</div><div class="small muted">${esc(l.hasil||"")}</div></div><span class="tag" style="--cb:var(--yellow-soft);--cf:var(--yellow-ink)">${esc(l.tingkat||"")}</span></button>`).join("")}</div>` : `<div class="empty">Belum ada piala. Semangat!</div>`); }
    return;
  }
  const row = e.target.closest("tr[data-open]"); if(row && inView){ openLomba(row.dataset.open); return; }
  const el = e.target.closest("button"); if(!el) return;
  if(el.dataset.mode){ mode = el.dataset.mode; lastSig = ""; render(); return; }
  if(el.dataset.openl){ openLomba(el.dataset.openl); return; }
  if(el.dataset.task){ openTask(el.dataset.task); return; }
  if(el.dataset.lb==="save"){ saveLomba(el.dataset.id); return; }
  if(el.dataset.lb==="del"){ const id = el.dataset.id; twoTap(el, "Tekan lagi untuk hapus", () => { del("lomba", id); closeP(); toast("Lomba dihapus."); }); return; }
  if(el.dataset.cert==="pick"){ pendingLomba = el.dataset.l || null; const f = $("ctFile"); if(f) f.click(); return; }
  if(el.dataset.cert){ certAction(el.dataset.cert, el.dataset.id, el); return; }
  if(el.dataset.tk){ taskAction(el.dataset.tk, el); return; }
  if(el.dataset.bos==="write"){ bosWrite(); return; }
  if(el.dataset.bos==="read"){ bosRead(); return; }
  if(el.dataset.bos==="apply"){ const u = inboxUpd[+el.dataset.i]; if(u){ applyUpd(u); $("ibOut").innerHTML = inboxOutHTML(""); toast("Diterapkan."); } return; }
  if(el.dataset.bos==="applyall"){ inboxUpd.forEach(applyUpd); $("ibOut").innerHTML = inboxOutHTML(""); toast("Semua diterapkan."); return; }
  switch(el.dataset.act){
    case "add": openLomba(null); break;
    case "newtask": newTask(el.dataset.l || null); break;
    case "bos": openBos(); break;
    case "inbox": openInbox(); break;
    case "lemari": openLemari(); break;
    case "aikey": closeP(); if(IE().openSettings) IE().openSettings("key"); else P.show("ielts"); break;
  }
});
document.addEventListener("keydown", e => {
  if(e.key!=="Enter" && e.key!==" ") return;
  const h = e.target.closest && e.target.closest("#view-lomba [data-hit], #view-lomba tr[data-open]");
  if(h){ e.preventDefault(); h.dispatchEvent(new MouseEvent("click", {bubbles:true})); }
});
document.addEventListener("change", e => { if(e.target && e.target.id==="ctFile") onFile(e.target); });

window.__lombaRender = render;
try{ render(); }catch(e){ console.warn(e); }
})();
