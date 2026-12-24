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
const KATEGORI = ["Lomba","Seminar","Organisasi","Kepanitiaan","Pelatihan","Lainnya"];
// SAPS (Student Activities Performance System) Unand: credit points from student activities, checked before the final exam.
const SAPS_UNSUR = ["Penalaran","Minat dan Bakat","Pengabdian","Belum dipilih"];
const SAPS_TARGET = 50;
const sapsTarget = () => { const p = pref("saps"); return p && +p.target > 0 ? +p.target : SAPS_TARGET; };
const sapsUnsur = c => (c.saps && c.saps.unsur) || (c.lombaId || ["Seminar","Pelatihan"].includes(c.kategori) ? "Penalaran" : ["Organisasi","Kepanitiaan"].includes(c.kategori) ? "Minat dan Bakat" : "Belum dipilih");
const sapsPoin = c => (c.saps && +c.saps.poin > 0) ? +c.saps.poin : 0;
function sapsSum(){
  const by = {}; SAPS_UNSUR.forEach(u => by[u] = 0);
  certs().forEach(c => by[sapsUnsur(c)] += sapsPoin(c));
  const total = SAPS_UNSUR.reduce((a,u) => a+by[u], 0);
  return {by, total, target:sapsTarget()};
}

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

const KSEED = [
  ["karier","k_cv","CV","CV","Lagi dikerjakan","Update prestasi dan organisasi sampai 18 Des 2026"],
  ["karier","k_li","LinkedIn","LinkedIn","Lagi dikerjakan","Honors & Awards, Experience UKM Penalaran, postingan rekap"],
  ["karier","k_sert","Rapikan sertifikat","Sertifikat","Lagi dikerjakan","Kumpulkan semua sertifikat di Lemari Sertifikat"],
  ["karier","k_excel","Belajar Excel","Excel","Belum mulai",""],
  ["karier","k_py","Belajar Python","Python","Belum mulai",""],
  ["karier","k_sql","Belajar SQL","SQL","Belum mulai",""],
  ["karier","k_pub","Target publikasi","Publikasi","Belum mulai",""],
  ["ukm","k_pkm","PKM Connect 2026 (Bendahara)","PKM Connect","Selesai","Acara 21 sampai 22 Nov 2026"],
  ["ukm","k_mubes","Mubes","Mubes","Belum mulai",""],
  ["ukm","k_kep","Kepengurusan 2026/2027","Pengurus","Nunggu kabar",""],
  ["ukm","k_ppi","Magang Departemen PPI","Magang PPI","Lagi dikerjakan","Mulai 16 Nov 2026"],
  ["kandui","k_cash","Cashbook","Cashbook","Lagi dikerjakan",""],
  ["kandui","k_mail","Email follow-up","Email","Lagi dikerjakan",""],
  ["kandui","k_kcf","KCF","KCF","Belum mulai",""],
  ["belajar","k_ielts","IELTS","IELTS","Lagi dikerjakan","Latihan di menu IELTS"],
  ["belajar","k_bea","Berburu beasiswa","Beasiswa","Lagi dikerjakan",""],
  ["belajar","k_um","Credit earning UM","Credit UM","Belum mulai",""],
  ["cuan","k_tt","TikTok Silver Palace","TikTok","Lagi dikerjakan",""],
  ["cuan","k_yt","YouTube Silver Palace","YouTube","Lagi dikerjakan",""],
  ["cuan","k_kre","Program kreator Silver Palace","Kreator","Belum mulai","Nanti"]
];
function seedKantor(){
  if(D.mode==="loading" || !D.loaded.kantor || !D.loaded.prefs) return;
  if(pref("kantorSeed")) return;
  if(!col("kantor").length) KSEED.forEach(([office,id,nama,singkat,status,catatan],i) => put("kantor", {id, office, nama, singkat, status, catatan, deadline:"", createdAt:Date.now()+i}));
  put("prefs", {id:"kantorSeed", at:Date.now()});
}
// one-time fixes to the seeded lomba data, only where Azel hasn't changed the field yet
const FIX1 = [
  ["l_asa", "tim", "Andalas Analytics (2 orang)", "Andalas Analytics: Azel + Affiza (Asaw), mentor Pak Yusrizal"],
  ["l_asa", "penyelenggara", "", "ASA International Data Quest"],
  ["l_geic", "tim", "", "Wibu Komisaris 1: Azel + Rani (esai KRIYA)"],
  ["l_geic", "penyelenggara", "", "GenBI / Bank Indonesia"],
  ["l_ideas", "tim", "Ketua tim", "Energizing Youth: Azel (ketua) + Rani + Asaw (paper SIGAP)"],
  ["l_agmp", "penyelenggara", "", "BEM KM Fakultas Pertanian Universitas Andalas"],
  ["l_agmp", "catatan", "", "Business Plan, tema Innovative Minds, Sustainable Business. Produk GULKOPOT. Acara 4 Des 2026 di Auditorium Universitas Andalas."],
  ["l_apifa", "penyelenggara", "", "FMIPA IPB University"],
  ["l_apifa", "catatan", "", "Karya: cerita bergambar anak tentang DBD."],
  ["l_poster", "tim", "", "Azel + Rani, mentor Pak Yusrizal"]
];
function fixOnce(){
  if(D.mode==="loading" || !D.loaded.lomba || !D.loaded.prefs || pref("lombaFix1") || !pref("lombaSeed")) return;
  FIX1.forEach(([id,k,from,to]) => { const l = lombaBy(id); if(l && str(l[k]).trim()===from) put("lomba", Object.assign({}, lombaBy(id), {[k]:to})); });
  put("prefs", {id:"lombaFix1", at:Date.now()});
}
// new lomba added from chats (one-time, skipped if Azel already added them by hand)
const ADD2 = [
  {id:"l_innobiz", singkat:"Innobiz", nama:"Innobiz Challenge 2027 (cabang BMC)", tingkat:"", tim:"Azel + Asyffa + Naila", deadline:"2026-12-28", status:"Persiapan", jenis:"Masih jalan", hasil:"", catatan:"Cabang Business Model Canvas (BMC)."},
  {id:"l_kreafest", singkat:"KREAFEST", nama:"KREAFEST 2027 (cabang Infografis)", tingkat:"Nasional", penyelenggara:"BEM Universitas Dwijendra, Bali", tim:"Azel + Asyffa", deadline:"2027-01-10", status:"Persiapan", jenis:"Masih jalan", hasil:"", catatan:"Cabang Infografis, subtema 2. Finalis 18 Jan, voting IG 19-23 Jan, juara 25 Jan 2027."}
];
function addOnce(){
  if(D.mode==="loading" || !D.loaded.lomba || !D.loaded.prefs || pref("lombaAdd2") || !pref("lombaSeed")) return;
  ADD2.forEach(s => { const key = s.singkat.toLowerCase(); if(!lombaBy(s.id) && !col("lomba").some(l => str(l.nama).toLowerCase().includes(key))) put("lomba", Object.assign({kriteria:"", penyelenggara:""}, s, {createdAt:Date.now()})); });
  put("prefs", {id:"lombaAdd2", at:Date.now()});
}
function seedOnce(){
  seedKantor(); fixOnce(); addOnce();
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
.lb-office{position:relative;width:100%;border:1px solid var(--line);border-radius:22px;overflow:hidden;box-shadow:var(--shadow);background:#FFF4EA}
.lb-canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges}
.lb-hit{position:absolute;border:0;background:transparent;border-radius:8px;padding:0;cursor:pointer}
.lb-hit:hover{background:rgba(255,255,255,.18);box-shadow:0 0 0 2px rgba(233,135,168,.55)}
.lb-hit:focus-visible{outline:3px solid var(--pink-ink);outline-offset:1px}
.lb-bub{position:absolute;transform:translate(-50%,-100%);font-size:clamp(9px,2.3vw,12px);font-weight:800;line-height:1.15;padding:3px 7px;border-radius:9px;white-space:nowrap;pointer-events:none;background:#fff;color:var(--ink);border:1.5px solid currentColor;box-shadow:0 2px 0 rgba(75,55,66,.12)}
.lb-bub::after{content:"";position:absolute;left:50%;bottom:-5px;width:7px;height:7px;background:inherit;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:translateX(-50%) rotate(45deg)}
.lb-bub.lb-win{background:#FFF7DC;color:#80600F}.lb-bub.lb-warn{background:#FFF1C9;color:#9A5A00}.lb-bub.lb-good{background:#E3F4EA;color:#2F7350}.lb-bub.lb-bad{background:#FDE8EF;color:#A8436A}.lb-bub.lb-info{background:#EAF4FC;color:#2F6A9E}
.lb-tagp{position:absolute;transform:translate(-50%,0);font-size:clamp(8.5px,2.1vw,11px);font-weight:800;padding:1px 6px;border-radius:6px;background:rgba(255,255,255,.92);color:var(--ink);white-space:nowrap;pointer-events:none;box-shadow:0 1px 0 rgba(75,55,66,.12)}
.lb-tagp.gold{background:#FFF7DC;color:#80600F}.lb-tagp.blue{background:#EAF4FC;color:#2F6A9E}.lb-tagp.soft{background:rgba(255,255,255,.7);color:var(--muted)}
.lb-tagp.sign{background:transparent;box-shadow:none;color:#A8436A;font-family:var(--f-display);letter-spacing:.06em}
.lb-zone{position:absolute;font-size:clamp(8px,2vw,10.5px);font-weight:800;text-transform:uppercase;letter-spacing:.1em;color:var(--pink-ink);pointer-events:none}
.lb-legend{display:flex;flex-wrap:wrap;gap:6px}
.lb-lift{display:flex;flex-wrap:wrap;gap:6px}
.lb-gc{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:var(--blue-soft);border-radius:14px;padding:8px 10px}
.lb-chat{display:flex;flex-direction:column;gap:6px;max-height:320px;overflow-y:auto}
.lb-msg{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:baseline;background:var(--soft);border-radius:14px;padding:8px 10px;font-size:.9rem}
.lb-msg .who{font-weight:800;font-size:.75rem;color:var(--pink-ink)}
.lb-msg .when{font-size:.72rem;color:var(--muted);white-space:nowrap}
.lb-msg.me{background:var(--pink-soft)} .lb-msg.cal{background:var(--blue-soft)} .lb-msg.cal .who{color:var(--blue-ink)} .lb-msg.todo{background:var(--yellow-soft)} .lb-msg.todo .who{color:var(--yellow-ink)}
.lb-lift::-webkit-scrollbar{display:none}
.lb-lift button{flex:0 0 auto;display:flex;align-items:center;gap:6px;border:1.5px solid var(--line);background:var(--surface);border-radius:99px;padding:6px 12px 6px 6px;font-weight:800;font-size:.84rem;color:var(--ink)}
.lb-lift button b{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--soft);font-size:.75rem;color:var(--pink-ink)}
.lb-lift button[aria-pressed="true"]{background:var(--pink-soft);border-color:var(--pink)}
.lb-lift button[aria-pressed="true"] b{background:var(--pink-ink);color:#fff}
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
.lb-bar{height:8px;border-radius:99px;background:var(--line);overflow:hidden;margin:6px 0 2px}
.lb-bar span{display:block;height:100%;border-radius:99px}
.lb-sapshead{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.lb-sapspill{font-size:.8em;font-weight:800;padding:4px 10px;border-radius:99px;background:var(--pink-soft);color:var(--pink-ink)}
.lb-sapspill.ok{background:var(--yellow-soft);color:var(--yellow-ink)}
.lb-sapsgrid{display:grid;gap:10px;margin-top:12px}
.lb-sapsrow{align-items:center;flex-wrap:wrap}
.lb-sapsin{display:flex;gap:6px;flex:0 0 auto}
.lb-sapsin select{max-width:150px}
.lb-sapsin .in{width:76px}
.lb-steps{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}
.lb-steps span{font-size:.7rem;font-weight:800;text-align:center;padding:6px 2px;border-radius:10px;background:var(--soft);color:var(--muted)}
.lb-steps span.on{background:var(--pink);color:var(--ink)}
.lb-steps span.done{background:var(--blue-soft);color:var(--blue-ink)}
.lb-out{white-space:pre-wrap;background:var(--blue-soft);border-radius:14px;padding:12px;font-size:.93rem}
.lb-certprev{max-height:280px;object-fit:contain;border-radius:12px;border:1px solid var(--line);background:#fff}
.lb-upd{display:flex;flex-direction:column;gap:6px;border:1px solid var(--line);border-radius:14px;padding:10px;background:var(--surface)}
`;
document.head.appendChild(css);

/* ---------- the building: 3D rooms in the new look (office.js), the pixel office below in the old look or when the pictures can't load ---------- */
const nearFloor = k => workers(k).some(w => w.active && w.near);
const O3 = () => window.__office3d && window.__office3d.on() ? window.__office3d : null;
function office3dData(){
  const W = workers(floor), sp = sapsSum(), T = tasks(), team = floor==="lomba";
  return {k:floor, nama:floorOf(floor).nama, active:W.filter(w => w.active), done:W.filter(w => !w.active), wins:team ? W.filter(w => w.win).length : 0,
    cards: team ? ["penulis","editor","reviewer","bos"].reduce((a,t) => { a[t] = T.filter(k => k.tahap===t).length; return a; }, {}) : null, certs:certs().length, saps:sp};
}
/* ---------- pixel office (top-down pixel art on a canvas, text and buttons as HTML on top) ---------- */
const OW = 200; // logical canvas width in pixels; the canvas is scaled up with crisp pixels
function bubbleFor(l){
  if(l.jenis==="Menang") return ["Juara!", "win"];
  if(l.jenis==="Tidak lolos") return ["Istirahat dulu", "bad"];
  const d = daysTo(l.deadline);
  if(d!==null && d>=0 && d<=3) return ["Deadline dekat!", "warn"];
  if(d!==null && d<0 && l.status!=="Nunggu pengumuman" && l.status!=="Selesai") return ["Lewat deadline", "warn"];
  return ({"Persiapan":["Siap-siap","info"], "Lagi dikerjakan":["Lagi nulis","info"], "Sudah dikirim":["Sudah kirim","good"], "Nunggu pengumuman":["Nunggu kabar","good"], "Selesai":["Selesai","good"]})[l.status] || ["Lagi kerja","info"];
}
const nick = l => str(l.singkat).trim() || short(str(l.nama).split(/[ ,]/)[0], 10);
const short = (s, n) => { s = str(s); return s.length>n ? s.slice(0,n-1).trim()+"…" : s; };
const hashN = s => { let h = 7; for(const ch of str(s)) h = (h*31 + ch.charCodeAt(0)) >>> 0; return h; };

const PAL = {
  ink:"#4B3742", wall:"#F6EEF8", wallTop:"#EADCF0", trim:"#E3CFE0", base:"#E7D3E0",
  plank:"#FFF4EA", plank2:"#FBEADD", seam:"#F1DCCB",
  wood:"#EBCDAA", woodTop:"#F6E0C4", woodDark:"#D2AC84", woodShade:"#C69C74",
  pink:"#F8C9D7", pinkDeep:"#EE9AB5", pinkInk:"#A8436A", blue:"#CBE3F7", blueDeep:"#8DBBE5", yellow:"#FCEBA9", gold:"#F0CC5C", goldDeep:"#C99A2E",
  lav:"#E4DAF5", lavDeep:"#B9A6E3", mint:"#BFE6CF", mintDeep:"#8FCFAE", leaf:"#7BC29E", leafDark:"#5FA884",
  white:"#FFFFFF", chair:"#E9A6BE", chairDark:"#D98BA6"
};
const SKIN = ["#FCDCC8","#F6CDB2","#EDBB98","#D9A17C"];
const HAIRC = ["#5A3D33","#2F2328","#9A6248","#8C4F3A","#7E5FB8","#4F72A8","#C0627F"];
const SHIRTC = ["#F4AFC4","#9CC7EC","#F5D66E","#9ED9BA","#C3B2EA","#F6BE98","#FFFFFF"];

const FLOORS = [
  {k:"lomba",   nama:"Kantor Lomba",            sign:"KANTOR LOMBA", wall:"#F6EEF8", stripe:"#F0E5F3", plaque:"#F8C9D7", plaqueDeep:"#EE9AB5"},
  {k:"karier",  nama:"Karier & Portofolio",     sign:"KARIER",       wall:"#EEF5FC", stripe:"#E4EFFA", plaque:"#CBE3F7", plaqueDeep:"#8DBBE5"},
  {k:"kuliah",  nama:"Kuliah",                  sign:"KULIAH",       wall:"#FFF8E6", stripe:"#FBF0D3", plaque:"#FCEBA9", plaqueDeep:"#F0CC5C"},
  {k:"ukm",     nama:"UKM Penalaran",           sign:"UKM PENALARAN",wall:"#F2EDFA", stripe:"#E9E1F7", plaque:"#E4DAF5", plaqueDeep:"#B9A6E3"},
  {k:"kandui",  nama:"Kandui",                  sign:"KANDUI",       wall:"#EDF8F1", stripe:"#E0F2E7", plaque:"#BFE6CF", plaqueDeep:"#8FCFAE"},
  {k:"belajar", nama:"Belajar & Beasiswa",      sign:"BEASISWA",     wall:"#EEF1FB", stripe:"#E3E8F8", plaque:"#D5DEF6", plaqueDeep:"#9DB0E6"},
  {k:"cuan",    nama:"Penghasilan Tambahan",    sign:"CUAN",         wall:"#FFF2EA", stripe:"#FBE6D8", plaque:"#F9D3BC", plaqueDeep:"#F2A981"}
];
const floorOf = k => FLOORS.find(f => f.k===k) || FLOORS[0];
let floor = (() => { try{ const f = localStorage.getItem("azel.lombaFloor"); return FLOORS.some(x => x.k===f) ? f : "lomba"; }catch(e){ return "lomba"; } })();
const setFloor = k => { floor = k; try{ localStorage.setItem("azel.lombaFloor", k); }catch(e){} };
const KSTATUS = ["Belum mulai","Lagi dikerjakan","Nunggu kabar","Selesai"];
const items = k => col("kantor").filter(x => x.office===k).sort((a,b) => (a.createdAt||0)-(b.createdAt||0));
const itemBy = id => col("kantor").find(x => x.id===id);
function itemBubble(x){
  if(x.status==="Selesai") return ["Selesai!", "good"];
  const d = daysTo(x.deadline);
  if(d!==null && d>=0 && d<=3) return ["Deadline dekat!", "warn"];
  if(d!==null && d<0) return ["Lewat deadline", "warn"];
  return ({"Belum mulai":["Belum mulai","info"], "Lagi dikerjakan":["Lagi kerja","info"], "Nunggu kabar":["Nunggu kabar","good"]})[x.status] || ["Lagi kerja","info"];
}
function courseBubble(cid){
  const due = col("todos").filter(t => t.label===cid && !t.done && t.due).map(t => daysTo(str(t.due).slice(0,10))).filter(d => d!==null && d>=0).sort((a,b) => a-b);
  if(due.length && due[0]<=3) return ["Tugas "+(due[0]===0 ? "hari ini" : due[0]+" hari lagi"), "warn"];
  if(due.length) return [due.length+" tugas", "info"];
  return ["Siap belajar", "good"];
}
function baseWorkers(k){
  if(k==="lomba") return lombas().map(l => { const [t,tone] = bubbleFor(l); return {id:l.id, ref:"lomba", name:l.nama, label:nick(l), bubble:t, tone, active:l.jenis==="Masih jalan", win:l.jenis==="Menang", typing:l.status==="Lagi dikerjakan"||l.status==="Persiapan", near:nearDl(l)}; });
  const list = items(k).map(x => { const [t,tone] = itemBubble(x); const d = daysTo(x.deadline); return {id:x.id, ref:"item", name:x.nama, label:str(x.singkat).trim() || short(x.nama, 12), bubble:t, tone, active:x.status!=="Selesai", win:false, typing:x.status==="Lagi dikerjakan", near:x.status!=="Selesai" && d!==null && d>=0 && d<=7}; });
  if(k==="kuliah"){
    const cl = P.courseList ? P.courseList() : [];
    return cl.map(c => { const [t,tone] = courseBubble(c.id); return {id:c.id, ref:"course", name:c.name, label:short(c.name || c.code, 15), bubble:t, tone, active:true, win:false, typing:tone==="warn", near:tone==="warn"}; }).concat(list);
  }
  return list;
}
// calendar events today or tomorrow show up in the worker's speech bubble
function workers(k){
  const W = baseWorkers(k);
  if(!gcCache.events.length) return W;
  gcEventsFor(k).forEach(e => { const d = daysTo(e.date); if(d===null || d<0 || d>1 || !e.place.wid) return; const w = W.find(x => x.id===e.place.wid); if(!w || (!w.active && w.ref!=="course") || w.gc) return;
    w.gc = true; w.bubble = (d===0 ? "Hari ini" : "Besok")+(e.time ? " "+e.time : "")+": "+short(gcTitle(e.title), 14); w.tone = "warn"; w.near = true; });
  return W;
}
function officeLayout(){
  const F = floorOf(floor), W = workers(F.k);
  const team = F.k==="lomba";
  const active = W.filter(w => w.active), done = W.filter(w => !w.active);
  const desks = active.slice();
  desks.push(null); // always one free desk for a new worker
  while(desks.length < 3 || desks.length % 3) desks.push(null);
  const rowsA = desks.length/3;
  const yA = 64, cellH = 50;
  const yB = yA + rowsA*cellH + 14;
  const yC = team ? yB + 58 : yA + rowsA*cellH + 8;
  const loungeSeats = [];
  const sofaY = yC + 18;
  [[10,sofaY],[28,sofaY],[46,sofaY],[76,sofaY+2],[98,sofaY+2]].forEach(p => loungeSeats.push({x:p[0], y:p[1], kind: p[0]<70 ? "sofa" : "arm"}));
  for(let i=loungeSeats.length; i<done.length; i++){ const k = i-5; loungeSeats.push({x:10 + (k%5)*22, y:yC+50 + Math.floor(k/5)*22, kind:"bean"}); }
  const extraRows = Math.max(0, Math.ceil((done.length-5)/5));
  const H = yC + 70 + extraRows*22;
  return {F, W, team, active, done, desks, rowsA, yA, cellH, yB, yC, sofaY, loungeSeats, H, wins: F.k==="lomba" ? W.filter(w => w.win).length : 0};
}
function officeHTML(){
  if(O3()) return O3().html(office3dData());
  const g = officeLayout(), F = g.F;
  const pc = (v, t) => (v/t*100).toFixed(2)+"%";
  const X = v => pc(v, OW), Y = v => pc(v, g.H);
  const parts = [];
  const btn = (kind, id, label, x, y, w, h) => parts.push(`<button type="button" class="lb-hit" data-hit="${kind}" data-id="${esc(id||"")}" aria-label="${esc(label)}" style="left:${X(x)};top:${Y(y)};width:${X(w)};height:${Y(h)}"></button>`);
  const bub = (text, tone, x, y) => parts.push(`<span class="lb-bub lb-${tone}" style="left:${X(x)};top:${Y(y)}">${esc(text)}</span>`);
  const tag = (text, x, y, cls) => parts.push(`<span class="lb-tagp ${cls||""}" style="left:${X(x)};top:${Y(y)}">${esc(text)}</span>`);
  if(F.k==="lomba"){ btn("piala", "", "Rak piala, "+g.wins+" piala", 80, 10, 44, 38); tag("Rak piala ("+g.wins+")", 102, 1, "gold"); }
  else { tag("Papan tugas ("+g.active.length+")", 102, 0, "blue"); }
  tag(F.sign, 150, 7, "sign");
  const addLabel = F.k==="lomba" ? "Meja kosong, tambah lomba baru" : "Meja kosong, tambah karyawan baru";
  g.desks.forEach((w,i) => {
    const x = 4 + (i%3)*64, y = g.yA + Math.floor(i/3)*g.cellH;
    if(w){ bub(w.bubble, w.tone, x+32, y-1); tag(w.label, x+32, y+33); btn(w.ref, w.id, w.name+", "+w.bubble, x+6, y, 52, 44); }
    else { tag("Meja kosong", x+32, y+33, "soft"); btn("add", "", addLabel, x+6, y+8, 52, 36); }
  });
  if(g.team){
    const T = tasks();
    ["penulis","editor","reviewer","bos"].forEach((t,i) => {
      const x = 4 + i*48, y = g.yB;
      const n = T.filter(k => k.tahap===t).length;
      bub(t==="bos" ? (n ? n+" kartu masuk" : "Laporan") : (n ? n+" kartu" : "Santai"), n ? "warn" : "info", x+24, y-1);
      tag(TAHAP_NAMA[t], x+24, y+33, t==="bos" ? "gold" : "");
      btn("meja", t, "Meja "+TAHAP_NAMA[t]+", "+n+" kartu", x+4, y, 40, 44);
    });
  }
  g.done.forEach((w,i) => {
    const s = g.loungeSeats[i];
    tag(w.label, s.x+6, s.y+(s.kind==="bean" ? 11 : 12), w.win ? "gold" : "");
    btn(w.ref, w.id, w.name+", "+w.bubble, s.x-2, s.y-14, 16, 28);
  });
  if(g.done.length) bub("Coffee break", "info", 60, g.yC+4);
  const cabs = certs().length;
  btn("lemari", "", "Lemari Sertifikat, "+cabs+" file", 134, g.yC+2, 40, 44);
  tag("Lemari Sertifikat ("+cabs+")", 154, g.yC+48, "blue");
  const sp = sapsSum();
  btn("saps", "", "Lemari SAPS, "+sp.total+" dari "+sp.target+" poin", 175, g.yC+2, 22, 44);
  tag("SAPS "+sp.total+"/"+sp.target, 172, g.yC+58, sp.total>=sp.target ? "gold" : "");
  return `<div class="lb-office" style="aspect-ratio:${OW}/${g.H}"><canvas class="lb-canvas" width="${OW}" height="${g.H}" aria-hidden="true"></canvas>${parts.join("")}</div>`;
}
function liftHTML(){
  if(O3()) return O3().lift(FLOORS.map(f => ({k:f.k, nama:f.nama, near:nearFloor(f.k)})), floor);
  return `<div class="lb-lift" role="group" aria-label="Pindah kantor">${FLOORS.map((f,i) => `<button type="button" data-floor="${f.k}" aria-pressed="${floor===f.k}"><b>${i+1}</b>${esc(f.nama)}</button>`).join("")}</div>`;
}

/* drawing */
let OFF = null;
function startOffice(){
  if(O3()){ O3().start(); return; }
  const cv = document.querySelector("#view-lomba .lb-canvas"); if(!cv) return;
  if(OFF) cancelAnimationFrame(OFF.raf);
  OFF = {cv, ctx:cv.getContext("2d"), g:officeLayout(), t:0, last:0, raf:0};
  OFF.ctx.imageSmoothingEnabled = false;
  const loop = ts => {
    if(!OFF || OFF.cv!==cv) return;
    if(!cv.isConnected){ OFF = null; return; }
    OFF.raf = requestAnimationFrame(loop);
    const v = $("view-lomba"); if(document.hidden || (v && v.hidden)) return;
    if(ts - OFF.last < 120) return; OFF.last = ts; if(!RMO) OFF.t++;
    drawOffice(OFF.ctx, OFF.g, OFF.t);
  };
  drawOffice(OFF.ctx, OFF.g, 0);
  OFF.raf = requestAnimationFrame(loop);
}
let RMO = false; try{ RMO = matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){}
const isNight = () => { const h = new Date().getHours(); return h>=18 || h<6; };
function drawOffice(c, g, t){
  const R = (x,y,w,h,col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const night = isNight();
  c.clearRect(0,0,OW,g.H);
  // floor planks
  for(let y=46, r=0; y<g.H; y+=8, r++){
    R(0,y,OW,8, r%2 ? PAL.plank : PAL.plank2); R(0,y+7,OW,1,PAL.seam);
    const off = (r*37)%90; for(let x=off; x<OW; x+=90) R(x,y,1,7,PAL.seam);
  }
  // wall
  const F = g.F;
  R(0,0,OW,46,F.wall); R(0,0,OW,4,PAL.wallTop); R(0,40,OW,4,PAL.trim); R(0,44,OW,2,PAL.base);
  for(let x=0; x<OW; x+=12) R(x,4,1,36,F.stripe);
  // windows
  const win = (x,y,w,h) => {
    R(x-2,y-2,w+4,h+4,PAL.white); R(x-2,y+h+2,w+4,2,PAL.trim);
    for(let i=0;i<h;i++){ const k = i/h; c.fillStyle = night ? `rgb(${Math.round(70+60*k)},${Math.round(60+40*k)},${Math.round(120+40*k)})` : `rgb(${Math.round(203+40*k)},${Math.round(227-20*k)},${Math.round(247-20*k)})`; c.fillRect(x,y+i,w,1); }
    if(!night){ R(x+4+(t>>4)%8,y+5,8,2,"#FFFFFF"); R(x+6+(t>>4)%8,y+4,4,1,"#FFFFFF"); R(x+w-14,y+9,7,2,"#FFF7FB"); }
    else { R(x+w-8,y+3,3,3,"#FFF4CF"); }
    const bld = [[0,12,7],[7,8,6],[13,15,8],[21,10,6],[27,13,9],[36,9,6]];
    bld.forEach(([bx,bh,bw]) => { if(bx+bw>w) bw = Math.max(0,w-bx); if(bw<=0) return; R(x+bx,y+h-bh,bw,bh, night ? "#4A3A63" : "#DCCDEB");
      for(let yy=y+h-bh+2; yy<y+h-1; yy+=3) for(let xx=x+bx+1; xx<x+bx+bw-1; xx+=2) if(((xx*7+yy*3)>>1)%3===0) R(xx,yy,1,1, night ? ((xx+yy+(t>>3))%7 ? "#FFE69A" : "#F7B9CC") : "#F4EAF8"); });
    R(x+(w>>1),y,1,h,PAL.white); R(x,y+(h>>1),w,1,PAL.white);
    R(x-3,y-3,w+6,1,PAL.pink); // curtain rod
    R(x-3,y-2,3,h+3,PAL.pink); R(x+w,y-2,3,h+3,PAL.pink);
  };
  win(6,8,36,26); win(166,8,28,26);
  // bookshelf
  const shelf = (x,y,w,h) => {
    R(x,y,w,h,PAL.woodDark); R(x+1,y+1,w-2,h-2,PAL.wood);
    const books = ["#F4AFC4","#9CC7EC","#F5D66E","#C3B2EA","#9ED9BA","#F6BE98","#EE9AB5"];
    for(let s=0; s<3; s++){ const sy = y+2+s*((h-4)/3|0), sh = ((h-4)/3|0)-1; R(x+1,sy+sh,w-2,1,PAL.woodShade);
      let bx = x+2; let k = s*3; while(bx < x+w-4){ const bw = 2+((k*5)%2), bh = sh-1-((k*3)%3); R(bx,sy+sh-bh,bw,bh,books[k%books.length]); bx += bw+ ((k%4)===3 ? 2 : 0); k++; } }
  };
  shelf(48,12,26,36);
  if(F.k==="lomba"){
  // trophy shelf
  R(80,14,44,34,PAL.woodDark); R(81,15,42,32,"#FFF7DC"); R(81,30,42,2,PAL.woodDark); R(81,45,42,2,PAL.woodDark);
  const wins = g.wins;
  for(let i=0;i<Math.min(wins,8);i++){
    const tx = 85 + (i%4)*10, ty = i<4 ? 21 : 36, sh = (t+i*5)%40<2;
    R(tx,ty,6,4,PAL.gold); R(tx-1,ty,1,2,PAL.gold); R(tx+6,ty,1,2,PAL.gold); R(tx+2,ty+4,2,2,PAL.goldDeep); R(tx+1,ty+6,4,2,PAL.goldDeep);
    if(sh) R(tx+1,ty+1,1,1,"#FFFFFF");
  }
  if(!wins){ R(98,24,8,1,PAL.trim); }
  } else {
    // cork board with pinned notes, one per active worker
    R(80,10,44,30,PAL.woodDark); R(82,12,40,26,"#E8C9A4");
    for(let y2=14; y2<36; y2+=3) for(let x2=84+(y2%2); x2<120; x2+=5) R(x2,y2,1,1,"#D9B48A");
    const notes = ["#FFF7DC","#FDE8EF","#EAF4FC","#E3F4EA","#EFE8FB"];
    g.active.slice(0,8).forEach((w,i) => { const nx = 85 + (i%4)*9, ny = i<4 ? 14 : 25; R(nx,ny,7,8,notes[i%notes.length]); R(nx+1,ny+3,5,1,PAL.trim); R(nx+1,ny+5,4,1,PAL.trim); R(nx+3,ny,1,1,w.near ? PAL.pinkInk : PAL.blueDeep); });
  }
  // sign plaque and clock
  R(124,3,52,9,F.plaque); R(124,12,52,1,F.plaqueDeep);
  R(140,18,12,12,PAL.white); R(141,17,10,1,PAL.white); R(141,30,10,1,PAL.white); R(139,19,1,10,PAL.white); R(152,19,1,10,PAL.white);
  const now = new Date(); const hr = now.getHours()%12, mn = now.getMinutes();
  R(146,23,1,1,PAL.ink);
  const hand = (len, ang, col) => { for(let i=1;i<=len;i++) R(146+Math.round(Math.sin(ang)*i), 23-Math.round(Math.cos(ang)*i), 1,1,col); };
  hand(3, (hr+mn/60)/12*Math.PI*2, PAL.ink); hand(5, mn/60*Math.PI*2, PAL.pinkInk);
  // plant on wall side

  // lomba desks
  g.desks.forEach((l,i) => {
    const x = 4 + (i%3)*64, y = g.yA + Math.floor(i/3)*g.cellH;
    deskUnit(c, R, x+10, y, l, i, t, night);
  });
  // team
  if(g.team) ["penulis","editor","reviewer","bos"].forEach((k,i) => {
    const x = 4 + i*48, y = g.yB;
    if(k==="bos"){ R(x+2,y+16,44,24,"#FDE8EF"); R(x+4,y+18,40,20,"#FBD7E3"); for(let j=0;j<5;j++) R(x+6+j*8,y+27,4,2,"#FDE8EF"); }
    teamUnit(c, R, x+6, y, k, i, t, night);
  });
  // lounge rug
  R(4,g.yC+10,118,40,"#EAF4FC"); R(6,g.yC+12,114,36,"#DCEBF8"); for(let j=0;j<14;j++) R(10+j*8,g.yC+29,4,1,"#EAF4FC");
  // sofa
  const sy = g.sofaY;
  R(4,sy-6,60,10,PAL.lavDeep); R(5,sy-5,58,8,PAL.lav);
  // lomba workers that are done sit in the lounge
  g.done.forEach((l,i) => { const s = g.loungeSeats[i]; if(s.kind==="arm"){ R(s.x-4,s.y-6,20,10,PAL.mintDeep); R(s.x-3,s.y-5,18,8,PAL.mint); } });
  g.done.forEach((w,i) => { const s = g.loungeSeats[i]; person(c, R, s.x, s.y-12, hashN(w.id), t, {mug: !w.win, crown: w.win, idle:i}); });
  R(4,sy+3,60,8,PAL.lavDeep); R(5,sy+4,58,5,PAL.lav); R(4,sy-2,4,13,PAL.lavDeep); R(60,sy-2,4,13,PAL.lavDeep);
  g.done.forEach((l,i) => { const s = g.loungeSeats[i]; if(s.kind==="arm"){ R(s.x-5,s.y+3,22,7,PAL.mintDeep); R(s.x-4,s.y+4,20,4,PAL.mint); } if(s.kind==="bean"){ R(s.x-3,s.y+2,18,8,PAL.pinkDeep); R(s.x-2,s.y+3,16,5,PAL.pink); } });
  // coffee table with mugs and steam
  R(22,sy+16,34,8,PAL.woodDark); R(23,sy+15,32,6,PAL.woodTop); R(24,sy+24,2,4,PAL.woodShade); R(52,sy+24,2,4,PAL.woodShade);
  [[28,"#FFFFFF"],[40,"#F8C9D7"]].forEach(([mx,mc],j) => { R(mx,sy+15,4,4,mc); R(mx+4,sy+16,1,2,mc); if(!RMO){ const ph = (t+j*3)%6; R(mx+1+(ph>2?1:0),sy+12-(ph%3),1,2,"rgba(255,255,255,.9)"); } });
  R(46,sy+16,5,3,PAL.yellow); // cookies plate
  // coffee machine counter
  R(114,g.yC+14,16,16,PAL.woodDark); R(115,g.yC+13,14,4,PAL.woodTop); R(117,g.yC+5,10,9,"#E7D3E0"); R(118,g.yC+6,8,3,"#C9B2C4"); R(121,g.yC+10,2,3,PAL.ink);
  if(!RMO && t%12<6) R(120,g.yC+3-(t%3),1,2,"#FFFFFF");
  // certificate cabinet
  const cx = 136, cy = g.yC+4;
  for(let u=0;u<2;u++){ const ux = cx+u*19; R(ux,cy,18,40,PAL.pinkDeep); R(ux+1,cy+1,16,38,PAL.pink);
    for(let d=0; d<3; d++){ R(ux+2,cy+3+d*12,14,10,"#FDE8EF"); R(ux+6,cy+7+d*12,6,2,PAL.pinkInk); R(ux+4,cy+4+d*12,4,2,"#FFFFFF"); } }
  // Pita the jelly mascot on the cabinet
  const pb = RMO ? 0 : ((t>>1)%4===0 ? 1 : 0);
  R(cx+8,cy-8+pb,12,8-pb,"#F4AFC4"); R(cx+9,cy-9+pb,10,1,"#F4AFC4"); R(cx+10,cy-6+pb,1,2,PAL.ink); R(cx+16,cy-6+pb,1,2,PAL.ink); R(cx+12,cy-4+pb,3,1,PAL.pinkInk);
  R(cx+11,cy-11+pb,2,2,PAL.pinkDeep); R(cx+15,cy-11+pb,2,2,PAL.pinkDeep); R(cx+13,cy-10+pb,2,1,PAL.pinkInk);
  // SAPS cabinet: mint, with a progress gauge on the door
  { const sx = 176, sp = sapsSum(), fill = Math.min(1, sp.target ? sp.total/sp.target : 0);
    R(sx,cy,18,40,PAL.mintDeep); R(sx+1,cy+1,16,38,PAL.mint);
    R(sx+3,cy+3,12,4,"#FFFFFF"); R(sx+4,cy+4,10,2,PAL.mintDeep); R(sx+4,cy+4,Math.round(10*fill),2,PAL.yellow);
    for(let d=0; d<2; d++){ R(sx+2,cy+10+d*14,14,12,"#E8F7F0"); R(sx+6,cy+15+d*14,6,2,PAL.mintDeep); }
    if(fill>=1){ R(sx+7,cy-5,4,4,PAL.yellow); R(sx+8,cy-6,2,1,PAL.yellow); } }

  // evening light
  if(night){
    c.fillStyle = "rgba(58,40,92,.34)"; c.fillRect(0,0,OW,g.H);
    c.globalCompositeOperation = "lighter";
    LAMPS.forEach(([lx,ly]) => { const gr = c.createRadialGradient(lx,ly,1,lx,ly,26); gr.addColorStop(0,"rgba(255,214,150,.42)"); gr.addColorStop(1,"rgba(255,214,150,0)"); c.fillStyle = gr; c.fillRect(lx-26,ly-26,52,52); });
    c.globalCompositeOperation = "source-over";
  } else {
    c.globalCompositeOperation = "lighter";
    LAMPS.forEach(([lx,ly]) => { const gr = c.createRadialGradient(lx,ly,1,lx,ly,14); gr.addColorStop(0,"rgba(255,236,190,.22)"); gr.addColorStop(1,"rgba(255,236,190,0)"); c.fillStyle = gr; c.fillRect(lx-14,ly-14,28,28); });
    c.globalCompositeOperation = "source-over";
  }
  LAMPS.length = 0;
}
const LAMPS = [];
function plant(c, R, x, y, t){
  const sw = RMO ? 0 : ((t>>3)%2);
  R(x-4,y-6,8,6,"#F6BE98"); R(x-5,y-7,10,2,"#F2A981");
  R(x-1+sw,y-16,2,10,PAL.leafDark); R(x-5,y-12,4,3,PAL.leaf); R(x+1+sw,y-15,5,3,PAL.leaf); R(x-4+sw,y-18,4,3,PAL.mintDeep); R(x+1,y-10,4,3,PAL.mintDeep);
}
function person(c, R, x, y, seed, t, o){
  o = o || {};
  const skin = SKIN[seed % SKIN.length], hair = HAIRC[(seed>>3) % HAIRC.length], shirt = SHIRTC[(seed>>6) % SHIRTC.length];
  const style = (seed>>9) % 4;
  const blink = !RMO && ((t + (seed%17)) % 34) === 0;
  const bob = (!RMO && o.idle!=null && ((t + o.idle*4) % 16) < 8) ? 1 : 0;
  y += bob;
  // hair back
  if(style===1){ R(x,y+2,12,11,hair); } else if(style===2){ R(x+4,y-3,4,3,hair); R(x+1,y+1,10,6,hair); } else R(x+1,y+1,10,6,hair);
  // body
  R(x+2,y+10,8,7,shirt); R(x+2,y+15,8,2,"rgba(0,0,0,.08)"); R(x+5,y+10,2,1,"rgba(0,0,0,.06)");
  R(x+1,y+11,1,4,shirt); R(x+10,y+11,1,4,shirt);
  // head
  R(x+2,y+2,8,8,skin); R(x+1,y+4,1,3,skin); R(x+10,y+4,1,3,skin);
  R(x+2,y+1,8,3,hair); R(x+1,y+2,1,4,hair); R(x+10,y+2,1,4,hair);
  if(style===3){ R(x+2,y+4,3,1,hair); } else R(x+6,y+4,3,1,hair);
  if(blink){ R(x+4,y+7,1,1,PAL.ink); R(x+7,y+7,1,1,PAL.ink); }
  else { R(x+4,y+6,1,2,PAL.ink); R(x+7,y+6,1,2,PAL.ink); }
  R(x+3,y+8,1,1,"#F4AFC4"); R(x+8,y+8,1,1,"#F4AFC4");
  if(o.glasses){ R(x+3,y+6,3,1,PAL.ink); R(x+6,y+6,3,1,PAL.ink); }
  if(o.bow){ R(x+2,y-1,2,2,PAL.pinkDeep); R(x+5,y-1,2,2,PAL.pinkDeep); R(x+4,y,1,1,PAL.pinkInk); }
  if(o.crown){ R(x+3,y-2,6,2,PAL.gold); R(x+3,y-3,1,1,PAL.gold); R(x+5,y-3,2,1,PAL.gold); R(x+8,y-3,1,1,PAL.gold); }
  if(o.mug){ R(x+8,y+12,3,3,"#FFFFFF"); R(x+11,y+13,1,1,"#FFFFFF"); R(x+8,y+12,3,1,"#B98A6A"); }
}
function chair(R, x, y, col, dark){ R(x,y,14,12,dark); R(x+1,y+1,12,10,col); R(x+3,y+12,8,2,dark); }
function laptop(c, R, x, y, t, on){
  R(x,y,14,7,"#FFFFFF"); R(x,y,14,1,"#EADCF0"); R(x,y+6,14,1,"#E2D3EA"); R(x-1,y+7,16,2,"#EFE6F4");
  R(x+5,y+2,2,2,PAL.pinkDeep); R(x+7,y+2,2,2,PAL.pinkDeep); R(x+6,y+3,2,1,PAL.pinkInk);
  if(on){ c.fillStyle = "rgba(185,166,227,.16)"; c.fillRect(x+1,y-4,12,4); }
}
function lamp(R, x, y){ R(x,y,5,2,PAL.woodShade); R(x+2,y-7,1,7,PAL.woodShade); R(x,y-10,6,3,PAL.yellow); R(x+1,y-11,4,1,PAL.yellow); LAMPS.push([x+3,y-7]); }
function desk(R, x, y, w, top, front, edge){ R(x,y,w,10,top); R(x,y,w,1,"#FFFFFF"); R(x,y+10,w,8,front); R(x,y+17,w,1,edge); R(x+2,y+18,2,3,edge); R(x+w-4,y+18,2,3,edge); R(x+2,y+21,w-4,1,"rgba(75,55,66,.06)"); }
function deskUnit(c, R, x, y, l, i, t, night){
  // x is the desk area left; desk width 44
  chair(R, x+15, y+2, l ? PAL.chair : "#EFD9E1", l ? PAL.chairDark : "#E2C6D0");
  const typing = l && l.typing;
  if(l) person(c, R, x+16, y-1, hashN(l.id), t, {});
  desk(R, x, y+18, 44, PAL.woodTop, PAL.wood, PAL.woodShade);
  laptop(c, R, x+15, y+12, t, !!l);
  if(l && typing && !RMO){ const p = t%2; R(x+17+p,y+19,2,1,SKIN[hashN(l.id)%SKIN.length]); R(x+25-p,y+19,2,1,SKIN[hashN(l.id)%SKIN.length]); }
  else if(l){ R(x+17,y+19,2,1,SKIN[hashN(l.id)%SKIN.length]); R(x+25,y+19,2,1,SKIN[hashN(l.id)%SKIN.length]); }
  lamp(R, x+3, y+20);
  // papers and a mug
  R(x+33,y+20,7,5,"#FFFFFF"); R(x+34,y+19,7,5,"#FDF3F6"); R(x+35,y+21,4,1,PAL.trim);
  if(l && l.near && (RMO || t%8<5)){ R(x+40,y+12,3,6,"#FFE3EA"); R(x+41,y+13,1,3,PAL.pinkInk); R(x+41,y+17,1,1,PAL.pinkInk); }
  if(!l){ R(x+20,y+20,4,3,"#FFFFFF"); }
}
function teamUnit(c, R, x, y, k, i, t, night){
  const bos = k==="bos";
  chair(R, x+11, y+2, bos ? PAL.lavDeep : PAL.blue, bos ? "#9C86CC" : PAL.blueDeep);
  const o = {idle: i};
  if(k==="editor") o.glasses = true;
  if(bos){ o.bow = true; o.mug = true; }
  person(c, R, x+12, y-1, [1103,2290,3517,4651][i], t, o);
  desk(R, x, y+18, 36, bos ? "#F3D9B8" : PAL.woodTop, bos ? PAL.woodDark : PAL.wood, PAL.woodShade);
  const n = tasks().filter(q => q.tahap===k).length;
  for(let j=0;j<Math.min(n,5);j++) R(x+2,y+20-j*2,8,2, j%2 ? "#FFFFFF" : "#FCEFF3");
  if(k==="penulis"){ R(x+14,y+20,9,6,"#FFFFFF"); R(x+15,y+22,6,1,PAL.trim); R(x+22,y+19,1,6,PAL.pinkDeep); }
  else laptop(c, R, x+11, y+12, t, n>0);
  if(k==="reviewer"){ R(x+27,y+21,1,4,PAL.pinkInk); }
  lamp(R, x+30, y+20);
}

/* ---------- views ---------- */
let mode = "gedung", lastSig = "";
function counts(){
  const L = col("lomba");
  return {ikut:L.length, menang:L.filter(l => l.jenis==="Menang").length, gagal:L.filter(l => l.jenis==="Tidak lolos").length, jalan:L.filter(l => l.jenis==="Masih jalan").length};
}
function statsHTML(){
  if(floor!=="lomba"){ const W = workers(floor); const a = W.filter(w => w.active).length;
    return `<div class="stats"><div class="stat"><b>${W.length}</b><span>Karyawan</span></div><div class="stat"><b>${a}</b><span>Lagi jalan</span></div><div class="stat"><b>${W.length-a}</b><span>Selesai</span></div></div>`; }
  const c = counts();
  return `<div class="lb-stats"><div class="stat"><b>${c.ikut}</b><span>Total ikut</span></div><div class="stat"><b>${c.menang}</b><span>Menang</span></div><div class="stat"><b>${c.gagal}</b><span>Tidak lolos</span></div><div class="stat"><b>${c.jalan}</b><span>Masih jalan</span></div></div>`;
}
function itemTableHTML(){
  const W = workers(floor);
  if(!W.length) return `<div class="empty">Belum ada karyawan di kantor ini. Tekan "Tambah karyawan".</div>`;
  return `<div class="lb-tablewrap"><table class="lb-table" style="min-width:520px"><thead><tr><th>Nama</th><th>Status</th><th>Deadline</th><th>Catatan</th><th>Sertifikat</th></tr></thead><tbody>${
    W.map(w => { const x = w.ref==="item" ? itemBy(w.id) : null; const n = col("certs").filter(c => c.itemId===w.id).length;
      return `<tr data-open="${esc(w.id)}" data-ref="${w.ref}" tabindex="0"><td><b>${esc(w.name)}</b></td><td>${esc(x ? x.status : w.bubble)}</td><td>${x && x.deadline ? fmtTgl(x.deadline) : "-"}</td><td class="small">${esc(x ? short(x.catatan||"", 80) : "Dari menu Courses")}</td><td>${n ? n+" file" : "-"}</td></tr>`; }).join("")
  }</tbody></table></div>`;
}
function tableHTML(){
  if(floor!=="lomba") return itemTableHTML();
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
  const sig = JSON.stringify([mode, floor, O3() ? [O3().key(), FLOORS.map(f => nearFloor(f.k))] : 0, D.mode, col("lomba"), col("kantor"), floor==="kuliah" ? [col("courses"), col("todos").map(t => [t.label,t.due,t.done])] : 0, col("lombatasks").map(t => [t.id,t.tahap,t.judul,t.lombaId]), col("certs").map(c => [c.id,c.lombaId,c.itemId,sapsUnsur(c),sapsPoin(c)]), sapsTarget(), today(), gcCache.at, gcBusy, gcErr, gcOk(), arr(logDoc(floor).items).length, col("todos").filter(t => t.office===floor).map(t => [t.id,t.done,t.due]), gcClient()]);
  const dot = $("lombaDot"); if(dot) dot.hidden = !col("lomba").some(nearDl);
  if(sig===lastSig) return; lastSig = sig;
  if(OFF){ cancelAnimationFrame(OFF.raf); OFF = null; }
  const keepTxt = $("kcText") ? $("kcText").value : "";
  const F = floorOf(floor), isL = F.k==="lomba";
  const help = isL ? "Klik karyawan untuk lihat detail lomba. Klik meja Penulis, Editor, Reviewer, atau Bos untuk lihat kartu tugasnya. Klik lemari untuk lihat semua sertifikat."
    : F.k==="kuliah" ? "Satu karyawan untuk tiap mata kuliah di menu Courses. Balonnya ikut tugas di To-do. Klik meja kosong untuk tambah karyawan lain."
    : "Klik karyawan untuk lihat atau ubah detailnya. Klik meja kosong untuk tambah karyawan baru.";
  const body = mode==="tabel" ? tableHTML() : mode==="tugas" ? tasksHTML() : `${officeHTML()}<p class="small muted">${help}</p>${feedHTML()}`;
  v.innerHTML = `<div class="section-head"><div><div class="label">Gedung Azel · Lantai ${FLOORS.indexOf(F)+1}</div><h2>${esc(F.nama)}</h2></div><button class="btn small" type="button" data-act="add">${isL ? "Tambah lomba" : "Tambah karyawan"}</button></div>
    ${liftHTML()}
    ${statsHTML()}
    <div class="segs" role="group" aria-label="Tampilan">${[["gedung","Gedung"],["tabel","Tabel"],["tugas","Tugas"]].map(([k,n]) => `<button type="button" data-mode="${k}" aria-pressed="${mode===k}">${n}</button>`).join("")}</div>
    ${body}
    <div class="btn-row"><button class="btn ghost" type="button" data-act="bos">Laporan Bos</button><button class="btn ghost" type="button" data-act="inbox">Kotak Masuk Bos</button><button class="btn ghost" type="button" data-act="lemari">Lemari Sertifikat</button><button class="btn ghost" type="button" data-act="saps">Lemari SAPS</button></div>`;
  if(mode==="gedung") startOffice();
  if(keepTxt && $("kcText")) $("kcText").value = keepTxt;
  if(gcOk() && Date.now()-gcCache.at > 15*60e3 && !gcBusy) setTimeout(gcFetch, 50);
}

/* ---------- kantor workers (non-lomba floors) ---------- */
const DEFKAT = {ukm:"Organisasi", karier:"Pelatihan", belajar:"Pelatihan", kuliah:"Lainnya", kandui:"Lainnya", cuan:"Lainnya"};
function addHere(){ if(floor==="lomba") openLomba(null); else openItem(null); }
function openItem(id){
  const it = id ? itemBy(id) : null;
  const x = Object.assign({nama:"", singkat:"", office:floor==="lomba" ? "karier" : floor, status:"Belum mulai", deadline:"", catatan:""}, it||{});
  openP(it ? it.nama : "Karyawan baru di "+floorOf(x.office).nama, `
    ${fld("itNama","Tugas atau kegiatan",`<input class="in" id="itNama" maxlength="120" value="${esc(x.nama)}" placeholder="Contoh: Update CV">`)}
    ${fld("itSk","Nama singkat (muncul di papan nama)",`<input class="in" id="itSk" maxlength="12" value="${esc(x.singkat||"")}">`)}
    <div class="grid2">${fld("itOf","Kantor",`<select id="itOf">${FLOORS.filter(f => f.k!=="lomba").map(f => `<option value="${f.k}"${f.k===x.office?" selected":""}>${esc(f.nama)}</option>`).join("")}</select>`)}${fld("itSt","Status",`<select id="itSt">${opt(KSTATUS,x.status)}</select>`)}</div>
    ${fld("itDl","Deadline (boleh kosong)",`<input class="in" type="date" id="itDl" value="${esc(x.deadline||"")}">`)}
    ${fld("itCt","Catatan",`<textarea id="itCt">${esc(x.catatan||"")}</textarea>`)}
    <button class="btn" type="button" data-it="save" data-id="${esc(it?it.id:"")}">Simpan</button>
    ${it ? `<h3>Sertifikat</h3><div id="lbCerts">${certListHTML(c => c.itemId===it.id)}</div>${uploadHTML(null, it.id, DEFKAT[x.office])}
      <div><button class="linkbtn" type="button" data-it="del" data-id="${esc(it.id)}">Hapus karyawan ini</button></div>` : ""}`);
}
function saveItem(id){
  const nama = $("itNama").value.trim(); if(!nama){ toast("Isi nama tugasnya dulu."); return; }
  const old = id ? itemBy(id) : {};
  put("kantor", Object.assign({}, old, {id: id || "k_"+newId(), nama, singkat:$("itSk").value.trim(), office:$("itOf").value, status:$("itSt").value, deadline:$("itDl").value, catatan:$("itCt").value.trim(), createdAt: old.createdAt || Date.now()}));
  toast("Tersimpan."); closeP();
}
function openCourse(cid){
  const c = (P.courseList ? P.courseList() : []).find(x => x.id===cid); if(!c) return;
  const td = col("todos").filter(t => t.label===cid && !t.done).sort((a,b) => str(a.due).localeCompare(str(b.due)));
  openP(c.name, `<p class="small"><b>Kode:</b> ${esc(c.code||"-")}${c.room ? " · <b>Ruang:</b> "+esc(c.room) : ""}${c.sks ? " · "+esc(c.sks)+" SKS" : ""}</p>
    ${c.how ? `<p class="hint">${esc(c.how)}</p>` : ""}
    <h3>Tugas yang belum selesai</h3>${td.length ? `<ul class="small">${td.map(t => `<li>${esc(t.title)}${t.due ? " ("+fmtTgl(str(t.due).slice(0,10))+")" : ""}</li>`).join("")}</ul>` : `<p class="small muted">Tidak ada tugas. Aman!</p>`}
    <button class="btn" type="button" data-act="courses">Buka di menu Courses</button>`);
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
  return `<div class="lb-list">${list.map(c => { const l = c.lombaId ? lombaBy(c.lombaId) : c.itemId ? itemBy(c.itemId) : null; return `<div class="lb-item"><div style="min-width:0"><div class="t">${esc(c.judul || c.file)}</div><div class="small muted">${esc(l ? (c.itemId ? (c.kategori||"Lainnya")+", "+l.nama : l.nama) : (c.kategori||"Lainnya"))} · ${esc(c.file)} · ${kb(c.size||0)}</div></div><div class="btn-row" style="flex:0 0 auto"><button class="btn small ghost" type="button" data-cert="view" data-id="${esc(c.id)}">Lihat</button><button class="btn small ghost" type="button" data-cert="dl" data-id="${esc(c.id)}">Unduh</button><button class="linkbtn" type="button" data-cert="del" data-id="${esc(c.id)}">Hapus</button></div></div>`; }).join("")}</div>`;
}
function uploadHTML(lombaId, itemId, defKat){
  return `<div class="card" style="box-shadow:none">
    ${lombaId ? "" : `<div class="grid2">${fld("ctKat","Jenis",`<select id="ctKat">${opt(KATEGORI.filter(k => k!=="Lomba"),defKat||"Organisasi")}</select>`)}${fld("ctJudul","Judul",`<input class="in" id="ctJudul" maxlength="120" placeholder="Contoh: Bendahara PKM Connect 2026">`)}</div>`}
    ${lombaId ? fld("ctJudul","Judul (boleh kosong)",`<input class="in" id="ctJudul" maxlength="120" placeholder="Contoh: Sertifikat Juara 2">`) : ""}
    <input type="file" id="ctFile" accept="application/pdf,image/*" hidden>
    <button class="btn bluebtn" type="button" data-cert="pick" data-l="${esc(lombaId||"")}" data-item="${esc(itemId||"")}">Upload sertifikat (PDF atau gambar)</button>
    <p class="small muted" id="ctMsg">Maksimal 9 MB. Gambar besar otomatis dikecilkan.</p></div>`;
}
function openLemari(){
  const groups = KATEGORI.map(k => ({k, list:certs().filter(c => (c.lombaId ? "Lomba" : (c.kategori||"Lainnya"))===k)}));
  openP("Lemari Sertifikat", `<p class="muted small">Semua sertifikat kamu ada di sini: lomba, organisasi, kepanitiaan, dan lainnya. Sertifikat lomba juga bisa diupload dari halaman lombanya.</p>
    ${D.mode!=="db" ? `<p class="notice">Sync sedang tidak aktif, jadi file hanya tersimpan di perangkat ini.</p>` : ""}
    ${sapsMiniHTML()}
    ${groups.map(g => `<h3>${g.k} (${g.list.length})</h3>${certListHTML(c => g.list.includes(c))}`).join("")}
    <h3>Tambah sertifikat</h3>${uploadHTML(null)}`);
}
function sapsBar(v, max, tone){ const w = max ? Math.min(100, Math.round(v/max*100)) : 0; return `<div class="lb-bar"><span style="width:${w}%;background:${tone||"var(--mint-ink,#2f8f6b)"}"></span></div>`; }
function sapsMiniHTML(){
  const s = sapsSum();
  return `<div class="card lb-saps" style="box-shadow:none"><div class="lb-sapshead"><b>SAPS: ${s.total} dari ${s.target} poin</b><button class="btn small" type="button" data-act="saps">Buka Lemari SAPS</button></div>${sapsBar(s.total, s.target)}</div>`;
}
function sapsRowHTML(c){
  const l = c.lombaId ? lombaBy(c.lombaId) : c.itemId ? itemBy(c.itemId) : null;
  return `<div class="lb-item lb-sapsrow"><div style="min-width:0;flex:1"><div class="t">${esc(c.judul || c.file)}</div><div class="small muted">${esc(c.lombaId ? (l ? l.nama : "Lomba") : (c.kategori||"Lainnya")+(l ? ", "+l.nama : ""))}</div></div>
    ${c.saps && c.saps.alasan ? `<div class="small muted" style="flex-basis:100%">${c.saps.manual ? "Diubah sendiri" : "AI"}: ${esc(c.saps.alasan)}</div>` : ""}
    <div class="lb-sapsin"><select data-saps="unsur" data-id="${esc(c.id)}" aria-label="Unsur SAPS">${opt(SAPS_UNSUR, sapsUnsur(c))}</select><input class="in" type="number" min="0" step="0.5" inputmode="decimal" data-saps="poin" data-id="${esc(c.id)}" value="${sapsPoin(c) || ""}" placeholder="poin" aria-label="Poin SAPS"></div></div>`;
}
function sapsBodyHTML(){
  const s = sapsSum(), T = s.target, list = certs();
  const rules = [
    ["Penalaran", "minimal 25%", T*0.25, s.by["Penalaran"] >= T*0.25, "lomba karya tulis atau data, seminar, pelatihan, publikasi"],
    ["Minat dan Bakat", "minimal 45%", T*0.45, s.by["Minat dan Bakat"] >= T*0.45, "organisasi, UKM, kepanitiaan, lomba seni atau olahraga"],
    ["Pengabdian", "maksimal 20%", T*0.20, s.by["Pengabdian"] <= T*0.20, "pengabdian masyarakat, relawan, KKN tematik"]];
  const kurang = Math.max(0, T - s.total);
  return `<p class="muted small">SAPS adalah poin keaktifan Unand dari kegiatan di luar kuliah. Aturan Rektor tentang SAPS meminta minimal ${SAPS_TARGET} poin sebelum ujian sarjana. Kalau belum cukup, ujian bisa ditunda. Sertifikat lomba, seminar, organisasi, dan kepanitiaan semuanya bisa dihitung.</p>
    <div class="card" style="box-shadow:none"><div class="lb-sapshead"><b style="font-size:1.15em">${s.total} / ${T} poin</b><span class="lb-sapspill${s.total>=T ? " ok" : ""}">${s.total>=T ? "Sudah cukup" : "Kurang "+kurang}</span></div>${sapsBar(s.total, T, s.total>=T ? "var(--yellow,#f5c542)" : null)}
      <div class="lb-sapsgrid">${rules.map(r => `<div><div class="small"><b>${r[0]}</b>: ${s.by[r[0]]} poin <span class="muted">(${r[1]}, sekitar ${r[2]} poin)</span> ${r[3] ? "✓" : "<span style=\"color:var(--pink-ink,#c0456b)\">belum</span>"}</div>${sapsBar(s.by[r[0]], Math.max(r[2], s.by[r[0]]) || 1)}<div class="small muted">${r[4]}</div></div>`).join("")}</div>
      ${s.by["Belum dipilih"] ? `<p class="small muted">${s.by["Belum dipilih"]} poin belum dipilih unsurnya.</p>` : ""}</div>
    <h3>Isi poin tiap sertifikat</h3>
    <div class="card" style="box-shadow:none"><div class="btn-row"><button class="btn bluebtn" type="button" data-act="sapsauto">Nilai otomatis dengan AI</button><button class="btn ghost small" type="button" data-act="sapsall">Nilai ulang semua</button></div>
      <p class="small muted" id="spAuto">AI membaca isi sertifikat, menentukan unsurnya, lalu memberi perkiraan poin. Sertifikat yang sudah dinilai tidak dinilai lagi.</p></div>
    <p class="small muted">Pilih unsurnya dan isi poinnya. Tabel poin resmi ada di lampiran aturan SAPS, minta ke bagian Kemahasiswaan FEB atau Wakil Dekan III. Perubahan langsung tersimpan.</p>
    ${list.length ? `<div class="lb-list">${list.map(sapsRowHTML).join("")}</div>` : `<div class="empty">Belum ada sertifikat. Upload dulu di Lemari Sertifikat.</div>`}
    <div class="grid2" style="margin-top:12px">${fld("spTarget","Target poin (cek ke fakultas)",`<input class="in" id="spTarget" type="number" min="1" value="${T}">`)}<div class="field" style="justify-content:flex-end"><button class="btn ghost" type="button" data-act="lemari">Tambah sertifikat</button></div></div>`;
}
// AI reads each certificate and estimates its SAPS unsur and points
const SYS_SAPS = `Kamu petugas penilai SAPS (Student Activities Performance System) Universitas Andalas. Kamu membaca satu sertifikat mahasiswa dan menentukan unsur serta perkiraan angka kredit SAPS.
Unsur: "Penalaran" (seminar, webinar, pelatihan, workshop, lomba karya tulis, esai, paper, data, bisnis, poster, infografis, flipbook, publikasi), "Minat dan Bakat" (organisasi, UKM, kepanitiaan, lomba seni, olahraga, desain hiburan), "Pengabdian" (pengabdian masyarakat, relawan, bakti sosial, mengajar sukarela).
Tabel perkiraan angka kredit (tingkat kampus/lokal, nasional, internasional):
- Peserta seminar/webinar: 1 / 2 / 3. Pembicara atau pemakalah: 3 / 5 / 8.
- Peserta pelatihan/workshop/kursus: 2 / 3 / 4.
- Peserta lomba: 2 / 3 / 4. Finalis: 3 / 5 / 7. Juara 3, harapan, atau kategori best: 4 / 6 / 10. Juara 2: 5 / 8 / 12. Juara 1: 6 / 10 / 15.
- Organisasi per periode: ketua 6, pengurus inti (sekretaris, bendahara, wakil) 5, kepala divisi 4, anggota pengurus 3.
- Kepanitiaan per acara: ketua 4, pengurus inti atau koordinator 3, anggota 2.
- Pengabdian atau relawan: 2 / 3 / 4.
- Publikasi jurnal: nasional 10, internasional 15.
Kalau tingkat tidak tertulis, pakai tingkat kampus/lokal. Kalau bukan sertifikat kegiatan atau tidak terbaca, beri poin 0 dan jelaskan.
Balas JSON saja: {"unsur": salah satu dari tiga unsur, "poin": angka, "kegiatan": nama kegiatan singkat, "peran": peran Azel, "tingkat": "Kampus" atau "Nasional" atau "Internasional", "alasan": satu kalimat bahasa Indonesia sederhana}.`;
let sapsBusy = false;
async function sapsAuto(all){
  if(sapsBusy) return;
  const list = certs().filter(c => all || !(c.saps && (c.saps.auto || c.saps.manual)));
  const msg = () => $("spAuto");
  if(!list.length){ if(msg()) msg().textContent = "Semua sertifikat sudah dinilai. Tekan Nilai ulang semua kalau mau dinilai lagi."; return; }
  sapsBusy = true; let ok = 0, fail = "";
  for(let i=0;i<list.length;i++){
    const c = col("certs").find(x => x.id===list[i].id); if(!c) continue;
    if(msg()) msg().textContent = "Menilai "+(i+1)+" dari "+list.length+": "+(c.judul||c.file)+"…";
    try{
      const blob = await loadCertBlob(c);
      const l = c.lombaId ? lombaBy(c.lombaId) : c.itemId ? itemBy(c.itemId) : null;
      const ctx = `Judul di Lemari: ${c.judul||c.file}. Jenis: ${c.lombaId ? "Lomba" : c.kategori||"Lainnya"}.${l ? " Data terkait: "+[l.nama, l.tingkat, l.hasil, l.penyelenggara].filter(Boolean).join(", ")+"." : ""} Pemilik sertifikat: Azel, mahasiswa S1 Ekonomi Unand.`;
      const r = await IE().ai(SYS_SAPS, [{text:ctx}, {inlineData:{mimeType:c.type || blob.type || "application/pdf", data:toB64(await blob.arrayBuffer())}}], {temp:0.2});
      const unsur = SAPS_UNSUR.includes(r.unsur) ? r.unsur : "Belum dipilih";
      const cur = col("certs").find(x => x.id===c.id) || c;
      put("certs", Object.assign({}, cur, {saps:{unsur, poin:Math.max(0, +r.poin || 0), auto:true, alasan:[str(r.kegiatan), str(r.peran), str(r.tingkat)].filter(Boolean).join(", ")+(r.alasan ? ". "+str(r.alasan) : "")}}));
      ok++;
    }catch(e){ console.warn(e); fail = e && e.code ? aiErr(e) : e.message==="offline" ? "Butuh internet untuk membuka file." : "Ada file yang gagal dibaca."; if(e && (e.code==="nokey" || e.code==="badkey")) break; }
  }
  sapsBusy = false;
  const b = $("spBody"); if(b) b.innerHTML = sapsBodyHTML();
  if(msg()) msg().textContent = ok+" sertifikat dinilai AI."+(fail ? " "+fail : "")+" Cek lagi angkanya, kamu tetap bisa mengubahnya.";
}
function openSaps(){ openP("Lemari SAPS", `<div id="spBody">${sapsBodyHTML()}</div>`); }
function sapsChange(el){
  if(el.id==="spTarget"){ const v = +el.value; if(v > 0){ put("prefs", {id:"saps", target:v}); const b = $("spBody"); if(b) b.innerHTML = sapsBodyHTML(); } return; }
  const c = col("certs").find(x => x.id===el.dataset.id); if(!c) return;
  const saps = Object.assign({}, c.saps||{}, {unsur:sapsUnsur(c), poin:sapsPoin(c), manual:true});
  if(el.dataset.saps==="unsur") saps.unsur = el.value; else saps.poin = Math.max(0, +el.value || 0);
  put("certs", Object.assign({}, c, {saps}));
  const b = $("spBody"); if(b){ const y = $("pBody") ? $("pBody").scrollTop : 0; b.innerHTML = sapsBodyHTML(); if($("pBody")) $("pBody").scrollTop = y; }
}
let pendingLomba = null, pendingItem = null, busyUp = false;
async function onFile(input){
  const f = input.files && input.files[0]; input.value = ""; if(!f || busyUp) return;
  if(!/^(application\/pdf|image\/)/.test(f.type)){ toast("Pilih file PDF atau gambar."); return; }
  const msg = $("ctMsg"); busyUp = true; if(msg) msg.textContent = "Menyimpan "+f.name+"…";
  const judul = ($("ctJudul") && $("ctJudul").value.trim()) || f.name.replace(/\.[a-z0-9]+$/i,"");
  const meta = pendingLomba ? {lombaId:pendingLomba, kategori:"Lomba", judul} : {lombaId:null, itemId:pendingItem || null, kategori:$("ctKat") ? $("ctKat").value : "Lainnya", judul};
  try{
    await saveCertFile(meta, f); toast("Sertifikat tersimpan.");
    if(pendingLomba || pendingItem){ const pl = pendingLomba, pi = pendingItem; const box = $("lbCerts"); if(box) box.innerHTML = certListHTML(c => pl ? c.lombaId===pl : c.itemId===pi); if($("ctJudul")) $("ctJudul").value = ""; if(msg) msg.textContent = "Tersimpan."; }
    else openLemari();
  }catch(e){ console.warn(e); if(msg) msg.textContent = e.message==="big" ? "File terlalu besar (maksimal 9 MB)." : "Gagal menyimpan. Cek internet lalu coba lagi."; }
  busyUp = false;
}
async function certAction(kind, id, el){
  const c = col("certs").find(x => x.id===id); if(!c) return;
  if(kind==="del"){ twoTap(el, "Tekan lagi untuk hapus", async () => { await removeCert(c); toast("Sertifikat dihapus."); const box = $("lbCerts"); if(box && c.lombaId) box.innerHTML = certListHTML(x => x.lombaId===c.lombaId && x.id!==c.id); else if(box && c.itemId) box.innerHTML = certListHTML(x => x.itemId===c.itemId && x.id!==c.id); else openLemari(); }); return; }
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
const SYS_INBOX = "Kamu Bos di Kantor Lomba Azel. Azel menempelkan ringkasan dari chat lain. Cocokkan isinya dengan daftar lomba yang ada (pakai id-nya), lalu usulkan perubahan data. Hanya usulkan perubahan yang jelas disebut di ringkasan. Nilai status harus salah satu dari: "+STATUS.join(", ")+". Nilai jenis harus salah satu dari: "+JENIS.join(", ")+". Deadline pakai format YYYY-MM-DD. Kalau ringkasan menyebut lomba baru yang belum ada di daftar, pakai id \"baru\" dan isi nama serta tingkat. Selain itu, ambil semua tugas yang punya tanggal atau jadwal jelas (rekam, posting, kirim, rapat, pengumuman) menjadi daftar to-do. Ubah hari seperti 'besok' atau 'Senin' menjadi tanggal YYYY-MM-DD berdasarkan tanggal hari ini. Kalau satu tugas berulang di beberapa hari (misalnya posting Senin sampai Kamis), buat satu to-do per hari. Jam pakai format HH:MM 24 jam kalau disebut. Judul to-do singkat dan jelas, maksimal 60 huruf, bahasa Indonesia. "+NO_DASH+" Balas JSON saja: {\"updates\": [{\"id\": \"...\", \"nama\": \"(hanya untuk lomba baru)\", \"tingkat\": \"(hanya untuk lomba baru)\", \"status\": \"(opsional)\", \"jenis\": \"(opsional)\", \"hasil\": \"(opsional)\", \"deadline\": \"(opsional)\", \"catatan\": \"(opsional, ditambahkan ke catatan)\", \"alasan\": \"kalimat dari ringkasan yang jadi dasar\"}], \"todos\": [{\"judul\": \"...\", \"tanggal\": \"YYYY-MM-DD\", \"jam\": \"HH:MM atau kosong\", \"catatan\": \"detail singkat\"}], \"pesan\": \"1 kalimat untuk Azel\"}";

const SYS_INBOX_K = "Kamu Bos di Gedung Azel. Azel menempelkan ringkasan atau pesan dari chat lain untuk satu kantor. Cocokkan isinya dengan daftar karyawan (tugas) kantor itu memakai id-nya, lalu usulkan perubahan. Status harus salah satu dari: "+KSTATUS.join(", ")+". Deadline pakai format YYYY-MM-DD. Kalau ada pekerjaan besar baru yang belum ada di daftar, pakai id \"baru\" dan isi nama (singkat, maksimal 40 huruf) dan singkat (maksimal 12 huruf). Jangan membuat karyawan baru untuk setiap langkah kecil, cukup untuk pekerjaan besarnya."+" Selain itu, ambil semua tugas yang punya tanggal atau jadwal jelas (rekam, posting, kirim, rapat, pengumuman) menjadi daftar to-do. Ubah hari seperti 'besok' atau 'Senin' menjadi tanggal YYYY-MM-DD berdasarkan tanggal hari ini. Kalau satu tugas berulang di beberapa hari (misalnya posting Senin sampai Kamis), buat satu to-do per hari. Jam pakai format HH:MM 24 jam kalau disebut. Judul to-do singkat dan jelas, maksimal 60 huruf, bahasa Indonesia. "+NO_DASH+" Balas JSON saja: {\"updates\": [{\"id\": \"...\", \"nama\": \"(untuk baru)\", \"singkat\": \"(untuk baru)\", \"status\": \"(opsional)\", \"deadline\": \"(opsional)\", \"catatan\": \"(opsional)\", \"alasan\": \"kalimat dasar\"}], \"todos\": [{\"judul\": \"...\", \"tanggal\": \"YYYY-MM-DD\", \"jam\": \"HH:MM atau kosong\", \"catatan\": \"detail singkat\"}], \"pesan\": \"1 kalimat untuk Azel\"}";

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
  inboxUpd = [];
  const F = floorOf(floor);
  openP("Kotak Masuk Bos: "+F.nama, `<p class="muted small">${F.k==="lomba" ? "Selesai kerja di chat lomba lain? Minta ringkasan di sana, lalu tempel di sini." : "Tempel pesan atau ringkasan dari chat lain tentang "+esc(F.nama)+", misalnya jadwal rekam dan posting."} Bos akan memperbarui karyawan di kantor ini dan membuat To-do untuk tugas yang ada tanggalnya. Tidak ada yang berubah sebelum kamu tekan Terapkan. Pindah kantor dulu pakai tombol lantai kalau isinya untuk kantor lain.</p>
    ${fld("ibText","Ringkasan",`<textarea id="ibText" style="min-height:140px" placeholder="Contoh: Poster Statistik lolos ke tahap nasional, pengumuman final 20 Januari 2027."></textarea>`)}
    <button class="btn" type="button" data-bos="read">Kirim ke Bos</button>
    <div id="ibOut"></div>`);
}
const FIELDS = {status:"Status", jenis:"Hasil", hasil:"Keterangan hasil", deadline:"Deadline", catatan:"Catatan"};
function inboxOutHTML(pesan){
  if(!inboxUpd.length) return `<p class="hint">${esc(pesan || "Bos tidak menemukan perubahan yang jelas.")}</p>`;
  return `${pesan ? `<p class="hint">${esc(pesan)}</p>` : ""}${inboxUpd.map((u,i) => {
    const doneTag = u.done ? `<span class="tag" style="--cb:#E3F4EA;--cf:var(--good)">Sudah diterapkan</span>` : `<button class="btn small" type="button" data-bos="apply" data-i="${i}">Terapkan</button>`;
    if(u.kind==="todo") return `<div class="lb-upd"><b>To-do baru: ${esc(u.judul)}</b><ul class="small"><li>${u.tanggal ? "Tanggal: <b>"+esc(fmtTgl(u.tanggal))+(u.jam ? " jam "+esc(u.jam) : "")+"</b>" : "Tanpa tanggal"}</li>${u.catatan ? `<li>${esc(u.catatan)}</li>` : ""}</ul>${doneTag}</div>`;
    if(u.kind==="item"){ const it = u.id==="baru" ? null : itemBy(u.id);
      const rows = ["status","deadline","catatan"].filter(k => u[k]).map(k => `<li>${FIELDS[k]}: ${it && it[k] && k!=="catatan" ? esc(it[k])+" → " : ""}<b>${esc(k==="deadline" ? fmtTgl(u[k]) : u[k])}</b></li>`).join("");
      return `<div class="lb-upd"><b>${esc(it ? it.nama : "Karyawan baru: "+(u.nama||""))}</b><ul class="small">${rows || "<li>Tambah ke kantor ini</li>"}</ul>${u.alasan ? `<p class="small muted">"${esc(u.alasan)}"</p>` : ""}${doneTag}</div>`; }
    const l = u.id==="baru" ? null : lombaBy(u.id);
    const rows = Object.keys(FIELDS).filter(k => u[k]).map(k => `<li>${FIELDS[k]}: ${l && l[k] ? esc(l[k])+" → " : ""}<b>${esc(u[k])}</b></li>`).join("");
    return `<div class="lb-upd"><b>${esc(l ? l.nama : "Lomba baru: "+(u.nama||""))}</b><ul class="small">${rows || "<li>Tambah ke daftar</li>"}</ul>${u.alasan ? `<p class="small muted">"${esc(u.alasan)}"</p>` : ""}${u.done ? `<span class="tag" style="--cb:#E3F4EA;--cf:var(--good)">Sudah diterapkan</span>` : `<button class="btn small" type="button" data-bos="apply" data-i="${i}">Terapkan</button>`}</div>`;
  }).join("")}${inboxUpd.filter(u => !u.done).length > 1 ? `<button class="btn" type="button" data-bos="applyall">Terapkan semua</button>` : ""}`;
}
const DAYS_ID = ["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
function parseTodos(r){
  return arr(r.todos).filter(t => t && str(t.judul).trim()).slice(0,20).map(t => ({kind:"todo", judul:short(str(t.judul).trim(), 80), tanggal:/^\d{4}-\d{2}-\d{2}$/.test(str(t.tanggal)) ? t.tanggal : "", jam:/^\d{2}:\d{2}$/.test(str(t.jam)) ? t.jam : "", catatan:str(t.catatan).trim()}));
}
async function bosReadKantor(txt, out){
  const F = floorOf(floor);
  const list = items(F.k).map(x => ({id:x.id, nama:x.nama, status:x.status, deadline:x.deadline}));
  const d = new Date(today()+"T00:00:00");
  try{
    const r = await askAI(SYS_INBOX_K, "Hari ini: "+DAYS_ID[d.getDay()]+", "+today()+"\nKantor: "+F.nama+"\nDaftar karyawan: "+JSON.stringify(list)+"\n\nPesan dari Azel:\n"+txt, 0.1);
    inboxUpd = arr(r.updates).filter(u => u && (u.id==="baru" ? str(u.nama).trim() : itemBy(u.id))).map(u => {
      const o = {kind:"item", id:str(u.id), alasan:str(u.alasan)};
      if(u.id==="baru"){ o.nama = short(str(u.nama).trim(), 60); o.singkat = short(str(u.singkat).trim(), 12); }
      if(KSTATUS.includes(u.status)) o.status = u.status;
      if(/^\d{4}-\d{2}-\d{2}$/.test(str(u.deadline))) o.deadline = u.deadline;
      if(str(u.catatan).trim()) o.catatan = str(u.catatan).trim();
      return o;
    }).concat(parseTodos(r));
    out.innerHTML = inboxOutHTML(str(r.pesan));
  }catch(e){ out.innerHTML = `<div class="notice">${esc(aiErr(e))}</div>${keyBtn(e)}`; }
}
async function bosRead(){
  const txt = $("ibText").value.trim(); if(!txt){ toast("Tempel ringkasannya dulu."); return; }
  const out = $("ibOut"); out.innerHTML = `<div class="hint">Bos sedang membaca…</div>`;
  if(floor!=="lomba"){ await bosReadKantor(txt, out); return; }
  const list = col("lomba").map(l => ({id:l.id, nama:l.nama, status:l.status, jenis:l.jenis, hasil:l.hasil, deadline:l.deadline}));
  try{
    const r = await askAI(SYS_INBOX, "Hari ini: "+DAYS_ID[new Date(today()+"T00:00:00").getDay()]+", "+today()+"\nDaftar lomba: "+JSON.stringify(list)+"\n\nRingkasan dari Azel:\n"+txt, 0.1);
    inboxUpd = arr(r.updates).filter(u => u && (u.id==="baru" ? str(u.nama).trim() : lombaBy(u.id))).map(u => {
      const o = {id:str(u.id), alasan:str(u.alasan)};
      if(u.id==="baru"){ o.nama = str(u.nama).trim(); o.tingkat = TINGKAT.includes(u.tingkat) ? u.tingkat : "Nasional"; }
      if(STATUS.includes(u.status)) o.status = u.status;
      if(JENIS.includes(u.jenis)) o.jenis = u.jenis;
      if(str(u.hasil).trim()) o.hasil = str(u.hasil).trim();
      if(/^\d{4}-\d{2}-\d{2}$/.test(str(u.deadline))) o.deadline = u.deadline;
      if(str(u.catatan).trim()) o.catatan = str(u.catatan).trim();
      return o;
    }).concat(parseTodos(r));
    out.innerHTML = inboxOutHTML(str(r.pesan));
  }catch(e){ out.innerHTML = `<div class="notice">${esc(aiErr(e))}</div>${keyBtn(e)}`; }
}
function applyUpd(u){
  if(u.done) return;
  if(u.kind==="todo"){
    logOffice(floor, "Bos", "To-do baru: "+u.judul+(u.tanggal ? " ("+fmtTgl(u.tanggal)+(u.jam ? " "+u.jam : "")+")" : ""));
    put("todos", {office:floor, title:u.judul, label:"", desc:(u.catatan ? u.catatan+"\n" : "")+"Dari Kotak Masuk Bos, "+floorOf(floor).nama, due: u.tanggal ? u.tanggal+"T"+(u.jam||"23:59") : "", done:false, createdAt:Date.now()});
    u.done = true; return;
  }
  if(u.kind==="item"){
    logOffice(floor, "Bos", u.id==="baru" ? "Karyawan baru: "+u.nama : (itemBy(u.id)||{}).nama+" diperbarui"+(u.status ? ", status "+u.status : "")+(u.deadline ? ", deadline "+fmtTgl(u.deadline) : ""));
    if(u.id==="baru") put("kantor", {id:"k_"+newId(), office:floor, nama:u.nama, singkat:u.singkat||"", status:u.status||"Lagi dikerjakan", deadline:u.deadline||"", catatan:u.catatan||"", createdAt:Date.now()});
    else { const it = itemBy(u.id); if(!it) return; const ch = {}; if(u.status) ch.status = u.status; if(u.deadline) ch.deadline = u.deadline; if(u.catatan) ch.catatan = (it.catatan ? it.catatan+"\n" : "")+fmtTgl(today())+": "+u.catatan; put("kantor", Object.assign({}, it, ch)); }
    u.done = true; return;
  }
  if(u.id==="baru"){
    put("lomba", {id:"l_"+newId(), nama:u.nama, tingkat:u.tingkat, tim:"", deadline:u.deadline||"", status:u.status||"Persiapan", jenis:u.jenis||"Masih jalan", hasil:u.hasil||"", catatan:u.catatan||"", kriteria:"", penyelenggara:"", createdAt:Date.now()});
  } else {
    const l = lombaBy(u.id); if(!l) return;
    const ch = {};
    ["status","jenis","hasil","deadline"].forEach(k => { if(u[k]) ch[k] = u[k]; });
    if(u.catatan) ch.catatan = (l.catatan ? l.catatan+"\n" : "")+fmtTgl(today())+": "+u.catatan;
    put("lomba", Object.assign({}, l, ch));
  }
  logOffice("lomba", "Bos", u.id==="baru" ? "Lomba baru: "+u.nama : (lombaBy(u.id)||{}).nama+" diperbarui"+(u.status ? ", status "+u.status : "")+(u.hasil ? ", hasil "+u.hasil : ""));
  u.done = true;
}

/* ---------- Google Calendar (read-only) and the office chat ---------- */
// Uses the same Google Client ID as the Emails menu. The token lives only in this browser tab.
const GC_SCOPE = "https://www.googleapis.com/auth/calendar.readonly";
const GC_TKEY = "azel-gcal-token", GC_CACHE = "azel.gcal.events", GC_ON = "azel.gcal.on";
const lsx = { get(k,d){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } }, set(k,v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
let gcTok = (() => { try{ return JSON.parse(sessionStorage.getItem(GC_TKEY) || "null"); }catch(e){ return null; } })();
let gcCache = lsx.get(GC_CACHE, {at:0, events:[]});
let gcBusy = false, gcErr = "", gisP2 = null;
const gcOk = () => gcTok && gcTok.exp > Date.now() + 60000;
const mailPrefs = () => col("prefs").find(x => x.id==="mail") || {};
const gcClient = () => str(mailPrefs().clientId).trim();
function gcLoadGis(){
  if(window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
  if(!gisP2) gisP2 = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = res; s.onerror = () => { gisP2 = null; rej(new Error("gis")); }; document.head.appendChild(s); });
  return gisP2;
}
async function gcConnect(){
  if(!gcClient()){ toast("Atur Google dulu di menu Emails (Client ID yang sama dipakai di sini)."); return; }
  try{ await gcLoadGis(); }catch(e){ toast("Login Google tidak bisa dimuat. Cek internet."); return; }
  const tc = google.accounts.oauth2.initTokenClient({client_id:gcClient(), scope:GC_SCOPE, login_hint: mailPrefs().email || undefined,
    callback: r => { if(r && r.access_token){ gcTok = {t:r.access_token, exp:Date.now()+(r.expires_in||3600)*1000}; try{ sessionStorage.setItem(GC_TKEY, JSON.stringify(gcTok)); }catch(e){} lsx.set(GC_ON, true); gcErr = ""; gcFetch(); } else { gcErr = "Google tidak memberi izin. Cek pengaturan Google Cloud."; lastSig = ""; render(); } },
    error_callback: e => { gcErr = (e && e.type)==="popup_closed" ? "" : "Jendela login Google tertutup atau diblokir."; lastSig = ""; render(); }});
  tc.requestAccessToken({prompt: lsx.get(GC_ON, false) ? "" : "consent"});
}
async function gcFetch(){
  if(gcBusy) return; if(!gcOk()){ gcConnect(); return; }
  gcBusy = true; lastSig = ""; render();
  try{
    const from = new Date(); from.setDate(from.getDate()-1); const to = new Date(); to.setDate(to.getDate()+45);
    const url = "https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=250&timeMin="+encodeURIComponent(from.toISOString())+"&timeMax="+encodeURIComponent(to.toISOString());
    const r = await fetch(url, {headers:{Authorization:"Bearer "+gcTok.t}});
    if(r.status===401){ gcTok = null; try{ sessionStorage.removeItem(GC_TKEY); }catch(e){} throw new Error("token"); }
    if(r.status===403){ const t = await r.text(); throw new Error(/has not been used|disabled/i.test(t) ? "api" : "403"); }
    if(!r.ok) throw new Error("http");
    const j = await r.json();
    const events = arr(j.items).filter(e => e.status!=="cancelled" && e.summary).map(e => {
      const s = e.start || {}; const date = s.date || str(s.dateTime).slice(0,10); const time = s.dateTime ? str(s.dateTime).slice(11,16) : "";
      return {id:str(e.id), title:str(e.summary), date, time, desc:short(str(e.description).replace(/<[^>]+>/g," "), 200)};
    });
    gcCache = {at:Date.now(), events}; lsx.set(GC_CACHE, gcCache); gcErr = "";
    gcSyncTodos();
  }catch(e){ gcErr = e.message==="api" ? "Google Calendar API belum diaktifkan di Google Cloud kamu." : e.message==="token" ? "Login Google sudah habis. Tekan Sambungkan lagi." : "Kalender tidak bisa dibaca sekarang. Coba lagi nanti."; }
  gcBusy = false; lastSig = ""; render();
}
// Which office (and which worker) an event belongs to: a [Tag] at the start of the title, a worker's name, or a keyword.
const FLOOR_WORDS = {lomba:["lomba","poster","esai","lkti","paper"], karier:["karier","karir","portofolio","cv","linkedin","magang kerja"], kuliah:["kuliah","kelas","uts","uas","kuis","quiz","praktikum"],
  ukm:["ukm","ukmp","penalaran","pkm","mubes","ppi"], kandui:["kandui","kcf","cashbook"], belajar:["beasiswa","ielts","toefl","scholarship","credit earning"], cuan:["cuan","silver palace","tiktok","youtube","konten","live"]};
const gcTitle = t => str(t).replace(/^\s*\[[^\]]*\]\s*/, "");
function eventPlace(ev){
  const t = " "+str(ev.title).toLowerCase()+" ";
  const tag = (t.match(/^\s*\[([^\]]+)\]/) || [])[1];
  let fl = null;
  if(tag){ const g = tag.trim(); fl = FLOORS.find(f => f.k===g || f.nama.toLowerCase().includes(g) || arr(FLOOR_WORDS[f.k]).includes(g)); }
  const order = fl ? [fl] : FLOORS;
  for(const f of order){
    const w = baseWorkers(f.k).find(w => { const a = str(w.label).toLowerCase(), b = str(w.name).toLowerCase(); return (a.length>=3 && t.includes(a)) || (b.length>=4 && t.includes(b)); });
    if(w) return {floor:f.k, wid:w.id, ref:w.ref};
  }
  if(fl) return {floor:fl.k};
  for(const f of FLOORS) if(arr(FLOOR_WORDS[f.k]).some(k => new RegExp("[^a-z]"+k.replace(/ /g,"\\s")+"[^a-z]").test(t))) return {floor:f.k};
  return null;
}
const gcEventsFor = k => gcCache.events.map(e => Object.assign({}, e, {place:eventPlace(e)})).filter(e => e.place && e.place.floor===k);
function gcSyncTodos(){
  const seenDoc = pref("gcalSeen") || {id:"gcalSeen", ids:[]};
  const seen = new Set(arr(seenDoc.ids)); let added = 0, changed = false;
  gcCache.events.forEach(e => {
    if(daysTo(e.date) < 0) return;
    const pl = eventPlace(e); if(!pl) return;
    const id = "gc_"+e.id.replace(/[^a-zA-Z0-9_]/g,"").slice(0,60);
    const due = e.date+"T"+(e.time || "23:59");
    const old = col("todos").find(x => x.id===id);
    if(old){ if(!old.done && (old.due!==due || old.title!==gcTitle(e.title))) put("todos", Object.assign({}, old, {due, title:gcTitle(e.title)})); return; }
    if(seen.has(id)) return;
    put("todos", {id, title:gcTitle(e.title), label: pl.ref==="course" ? pl.wid : "", desc:"Dari Google Calendar"+(e.desc ? ": "+e.desc : ""), due, done:false, createdAt:Date.now(), office:pl.floor});
    seen.add(id); added++; changed = true;
    logOffice(pl.floor, "Kalender", "Jadwal baru masuk To-do: "+gcTitle(e.title)+" ("+fmtTgl(e.date)+(e.time ? " "+e.time : "")+")");
  });
  if(changed) put("prefs", {id:"gcalSeen", ids:[...seen].slice(-400)});
  if(added) toast(added+" jadwal dari Google Calendar masuk ke To-do.");
}
// office chat log: one prefs doc per floor, newest last
const logDoc = k => pref("klog_"+k) || {id:"klog_"+k, items:[]};
function logOffice(k, who, text){
  const d = logDoc(k); const items2 = arr(d.items).concat([{at:Date.now(), who, text:short(text, 300)}]).slice(-40);
  put("prefs", {id:"klog_"+k, items:items2});
}
const hm = ms => { const d = new Date(ms); return d.toLocaleDateString("id-ID",{day:"numeric",month:"short"})+" "+String(d.getHours()).padStart(2,"0")+"."+String(d.getMinutes()).padStart(2,"0"); };
function feedHTML(){
  const F = floorOf(floor);
  const evs = gcEventsFor(F.k).filter(e => { const d = daysTo(e.date); return d!==null && d>=0 && d<=14 && !col("todos").some(t => t.id==="gc_"+e.id.replace(/[^a-zA-Z0-9_]/g,"").slice(0,60)); }).slice(0,8);
  const todos = col("todos").filter(t => t.office===F.k && !t.done).sort((a,b) => str(a.due||"9").localeCompare(str(b.due||"9"))).slice(0,8);
  const log = arr(logDoc(F.k).items).slice(-12);
  const gcLine = !gcClient() ? `<p class="small muted">Google Calendar: atur Google dulu di menu Emails, lalu sambungkan di sini.</p>`
    : `<div class="lb-gc"><span class="small">${gcCache.at ? "Kalender diperbarui "+hm(gcCache.at) : "Google Calendar belum tersambung"}</span>${gcBusy ? `<span class="small muted">Membaca…</span>` : gcOk() ? `<button class="btn small ghost" type="button" data-gc="refresh">Segarkan</button>` : `<button class="btn small bluebtn" type="button" data-gc="connect">${gcCache.at ? "Sambungkan lagi" : "Sambungkan Google Calendar"}</button>`}</div>${gcErr ? `<p class="notice small">${esc(gcErr)}</p>` : ""}`;
  return `<div class="card lb-feed"><div class="section-head"><h3>Obrolan ${esc(F.nama)}</h3></div>
    ${gcLine}
    ${evs.length ? `<b class="small">Jadwal 2 minggu ke depan</b><div class="lb-list">${evs.map(e => `<div class="lb-msg cal"><span class="who">Kalender</span><span>${esc(gcTitle(e.title))}</span><span class="when">${esc(fmtTgl(e.date))}${e.time ? " "+esc(e.time) : ""}</span></div>`).join("")}</div>` : ""}
    ${todos.length ? `<b class="small">To-do kantor ini</b><div class="lb-list">${todos.map(t => `<div class="lb-msg todo"><span class="who">To-do</span><span>${esc(t.title)}</span><span class="when">${t.due ? esc(fmtTgl(str(t.due).slice(0,10)))+(str(t.due).slice(11,16) && str(t.due).slice(11,16)!=="23:59" ? " "+esc(str(t.due).slice(11,16)) : "") : "tanpa tanggal"}</span></div>`).join("")}</div>` : ""}
    <b class="small">Kabar terbaru</b>
    ${log.length ? `<div class="lb-chat">${log.map(m => `<div class="lb-msg ${m.who==="Azel" ? "me" : ""}"><span class="who">${esc(m.who)}</span><span>${esc(m.text)}</span><span class="when">${esc(hm(m.at))}</span></div>`).join("")}</div>` : `<p class="small muted">Belum ada kabar. Tulis apa yang sudah kamu kerjakan di kantor ini.</p>`}
    <textarea id="kcText" style="min-height:70px" placeholder="Contoh: Sudah rekam 3 video, sisa grafik Low vs Max."></textarea>
    <div class="btn-row"><button class="btn ghost small" type="button" data-chat="log">Catat saja</button><button class="btn small" type="button" data-chat="bos">Catat dan minta Bos baca</button></div></div>`;
}

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const inView = e.target.closest("#view-lomba"), inSheet = e.target.closest("#pBody");
  if(!inView && !inSheet) return;
  const h = e.target.closest("[data-hit]");
  if(h && inView){
    const k = h.dataset.hit;
    if(k==="lomba") openLomba(h.dataset.id); else if(k==="item") openItem(h.dataset.id); else if(k==="course") openCourse(h.dataset.id); else if(k==="add") addHere(); else if(k==="lemari") openLemari(); else if(k==="saps") openSaps(); else if(k==="meja") openDesk(h.dataset.id);
    else if(k==="piala"){ const w = lombas().filter(l => l.jenis==="Menang"); openP("Rak Piala", w.length ? `<div class="lb-list">${w.map(l => `<button class="lb-item" type="button" data-openl="${esc(l.id)}"><div><div class="t">${esc(l.nama)}</div><div class="small muted">${esc(l.hasil||"")}</div></div><span class="tag" style="--cb:var(--yellow-soft);--cf:var(--yellow-ink)">${esc(l.tingkat||"")}</span></button>`).join("")}</div>` : `<div class="empty">Belum ada piala. Semangat!</div>`); }
    return;
  }
  const row = e.target.closest("tr[data-open]"); if(row && inView){ const r = row.dataset.ref; if(r==="item") openItem(row.dataset.open); else if(r==="course") openCourse(row.dataset.open); else openLomba(row.dataset.open); return; }
  const el = e.target.closest("button"); if(!el) return;
  if(el.dataset.mode){ mode = el.dataset.mode; lastSig = ""; render(); return; }
  if(el.dataset.openl){ openLomba(el.dataset.openl); return; }
  if(el.dataset.task){ openTask(el.dataset.task); return; }
  if(el.dataset.lb==="save"){ saveLomba(el.dataset.id); return; }
  if(el.dataset.lb==="del"){ const id = el.dataset.id; twoTap(el, "Tekan lagi untuk hapus", () => { del("lomba", id); closeP(); toast("Lomba dihapus."); }); return; }
  if(el.dataset.cert==="pick"){ pendingLomba = el.dataset.l || null; pendingItem = el.dataset.item || null; const f = $("ctFile"); if(f) f.click(); return; }
  if(el.dataset.gc==="connect"){ gcConnect(); return; }
  if(el.dataset.gc==="refresh"){ gcFetch(); return; }
  if(el.dataset.chat){ const tx = $("kcText") ? $("kcText").value.trim() : ""; if(!tx){ toast("Tulis kabarnya dulu."); return; }
    logOffice(floor, "Azel", tx); $("kcText").value = "";
    if(el.dataset.chat==="bos"){ openInbox(); $("ibText").value = tx; bosRead(); } else toast("Tercatat."); return; }
  if(el.dataset.floor){ setFloor(el.dataset.floor); lastSig = ""; render(); return; }
  if(el.dataset.it==="save"){ saveItem(el.dataset.id); return; }
  if(el.dataset.it==="del"){ const id = el.dataset.id; twoTap(el, "Tekan lagi untuk hapus", () => { del("kantor", id); closeP(); toast("Karyawan dihapus."); }); return; }
  if(el.dataset.cert){ certAction(el.dataset.cert, el.dataset.id, el); return; }
  if(el.dataset.tk){ taskAction(el.dataset.tk, el); return; }
  if(el.dataset.bos==="write"){ bosWrite(); return; }
  if(el.dataset.bos==="read"){ bosRead(); return; }
  if(el.dataset.bos==="apply"){ const u = inboxUpd[+el.dataset.i]; if(u){ applyUpd(u); $("ibOut").innerHTML = inboxOutHTML(""); toast("Diterapkan."); } return; }
  if(el.dataset.bos==="applyall"){ inboxUpd.forEach(applyUpd); $("ibOut").innerHTML = inboxOutHTML(""); toast("Semua diterapkan."); return; }
  switch(el.dataset.act){
    case "add": addHere(); break;
    case "courses": closeP(); P.show("courses"); break;
    case "newtask": newTask(el.dataset.l || null); break;
    case "bos": openBos(); break;
    case "inbox": openInbox(); break;
    case "lemari": openLemari(); break;
    case "saps": openSaps(); break;
    case "sapsauto": sapsAuto(false); break;
    case "sapsall": sapsAuto(true); break;
    case "aikey": closeP(); if(IE().openSettings) IE().openSettings("key"); else P.show("ielts"); break;
  }
});
document.addEventListener("keydown", e => {
  if(e.key!=="Enter" && e.key!==" ") return;
  const h = e.target.closest && e.target.closest("#view-lomba tr[data-open]");
  if(h){ e.preventDefault(); h.dispatchEvent(new MouseEvent("click", {bubbles:true})); }
});
document.addEventListener("change", e => { if(!e.target) return; if(e.target.id==="ctFile") onFile(e.target); else if(e.target.dataset && e.target.dataset.saps || e.target.id==="spTarget") sapsChange(e.target); });

window.__lombaRender = render;
try{ render(); }catch(e){ console.warn(e); }
})();
