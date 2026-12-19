/* Pita push server (Cloudflare Worker, free plan). No secrets in this file.
   Setup (Cloudflare dashboard): create a Worker, paste this file, Deploy;
   bind a KV namespace with the variable name KV; add a Cron Trigger "* * * * *".
   Pita (the app) then connects with its own random token, subscribes each device,
   and uploads the list of upcoming reminders. Every minute this worker sends the ones that are due.
   KV keys: auth (sha-256 of the token), vapid {pub, jwk}, subs [..], queue {items:[{at,t,b,tag}], at} */

const ORIGINS = ["https://azelaptadahayu.github.io", "http://localhost:8765"];
const CONTACT = "https://azelaptadahayu.github.io/azel-planner/";
const enc = new TextEncoder();

const b64u = buf => { let s = ""; const b = new Uint8Array(buf); for(let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const unb64u = s => { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); while(s.length % 4) s += "="; const bin = atob(s), out = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; };
const cat = (...parts) => { const n = parts.reduce((a, p) => a + p.length, 0), out = new Uint8Array(n); let o = 0; for(const p of parts){ out.set(p, o); o += p.length; } return out; };
async function sha256(s){ return b64u(await crypto.subtle.digest("SHA-256", enc.encode(s))); }
async function hmac(key, data){ const k = await crypto.subtle.importKey("raw", key, {name:"HMAC", hash:"SHA-256"}, false, ["sign"]); return new Uint8Array(await crypto.subtle.sign("HMAC", k, data)); }

/* ---------- VAPID (RFC 8292) ---------- */
async function getVapid(env, create){
  let v = await env.KV.get("vapid", "json");
  if(!v && create){
    const kp = await crypto.subtle.generateKey({name:"ECDSA", namedCurve:"P-256"}, true, ["sign", "verify"]);
    v = {pub:b64u(await crypto.subtle.exportKey("raw", kp.publicKey)), jwk:await crypto.subtle.exportKey("jwk", kp.privateKey)};
    await env.KV.put("vapid", JSON.stringify(v));
  }
  return v;
}
async function vapidHeader(v, endpoint){
  const aud = new URL(endpoint).origin;
  const head = b64u(enc.encode(JSON.stringify({typ:"JWT", alg:"ES256"})));
  const body = b64u(enc.encode(JSON.stringify({aud, exp:Math.floor(Date.now() / 1000) + 12 * 3600, sub:CONTACT})));
  const key = await crypto.subtle.importKey("jwk", v.jwk, {name:"ECDSA", namedCurve:"P-256"}, false, ["sign"]);
  const sig = await crypto.subtle.sign({name:"ECDSA", hash:"SHA-256"}, key, enc.encode(head + "." + body));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${v.pub}`;
}

/* ---------- payload encryption (RFC 8291, aes128gcm) ---------- */
async function encrypt(sub, payload){
  const uaPub = unb64u(sub.keys.p256dh), authSecret = unb64u(sub.keys.auth);
  const as = await crypto.subtle.generateKey({name:"ECDH", namedCurve:"P-256"}, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", as.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, {name:"ECDH", namedCurve:"P-256"}, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({name:"ECDH", public:uaKey}, as.privateKey, 256));
  const prkKey = await hmac(authSecret, ecdh);
  const ikm = await hmac(prkKey, cat(enc.encode("WebPush: info\0"), uaPub, asPub, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, enc.encode("Content-Encoding: aes128gcm\0\x01"))).slice(0, 16);
  const nonce = (await hmac(prk, enc.encode("Content-Encoding: nonce\0\x01"))).slice(0, 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM", iv:nonce}, key, cat(enc.encode(payload), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);   // record size 4096
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
async function sendOne(v, sub, msg){
  const body = await encrypt(sub, JSON.stringify(msg));
  const r = await fetch(sub.endpoint, {method:"POST", headers:{Authorization:await vapidHeader(v, sub.endpoint), TTL:"3600", Urgency:"high", "Content-Encoding":"aes128gcm", "Content-Type":"application/octet-stream"}, body});
  return r.status;
}
async function sendAll(env, msgs){
  const v = await getVapid(env, false); if(!v || !msgs.length) return [];
  const subs = (await env.KV.get("subs", "json")) || [], gone = new Set(), res = [];
  for(const s of subs) for(const m of msgs){
    try{ const st = await sendOne(v, s, m); res.push({dev:s.dev, status:st}); if(st === 404 || st === 410) gone.add(s.endpoint); }
    catch(e){ res.push({dev:s.dev, error:String(e && e.message || e)}); }
  }
  if(gone.size) await env.KV.put("subs", JSON.stringify(subs.filter(s => !gone.has(s.endpoint))));
  return res;
}

/* ---------- HTTP API for the app ---------- */
function cors(req){ const o = req.headers.get("Origin") || ""; return {"Access-Control-Allow-Origin":ORIGINS.includes(o) ? o : ORIGINS[0], "Access-Control-Allow-Methods":"GET, POST, OPTIONS", "Access-Control-Allow-Headers":"Content-Type", "Vary":"Origin"}; }
const json = (req, data, status) => new Response(JSON.stringify(data), {status:status || 200, headers:Object.assign({"Content-Type":"application/json"}, cors(req))});

async function api(req, env){
  if(req.method === "OPTIONS") return new Response(null, {headers:cors(req)});
  const path = new URL(req.url).pathname.replace(/\/+$/, "") || "/";
  if(!env.KV) return json(req, {ok:false, error:"no-kv"}, 500);
  if(req.method === "GET" && path === "/") return new Response("Pita push is running 🎀", {headers:Object.assign({"Content-Type":"text/plain; charset=utf-8"}, cors(req))});
  if(req.method !== "POST") return json(req, {ok:false, error:"method"}, 405);
  let b = {}; try{ b = await req.json(); }catch(e){ return json(req, {ok:false, error:"json"}, 400); }
  const tok = String(b.token || ""); if(tok.length < 20) return json(req, {ok:false, error:"token"}, 403);
  const auth = await env.KV.get("auth"), h = await sha256(tok);
  if(path === "/setup"){
    if(auth && auth !== h) return json(req, {ok:false, error:"taken"}, 403);   // this worker already belongs to another planner
    if(!auth) await env.KV.put("auth", h);
    const v = await getVapid(env, true);
    const q = (await env.KV.get("queue", "json")) || {items:[]}, subs = (await env.KV.get("subs", "json")) || [];
    return json(req, {ok:true, pub:v.pub, subs:subs.length, queue:q.items.length, cron:!!(await env.KV.get("lastCron"))});
  }
  if(auth !== h) return json(req, {ok:false, error:"auth"}, 403);
  if(path === "/sub"){
    const s = b.sub; if(!s || !s.endpoint || !s.keys || !s.keys.p256dh || !s.keys.auth) return json(req, {ok:false, error:"sub"}, 400);
    const subs = ((await env.KV.get("subs", "json")) || []).filter(x => x.endpoint !== s.endpoint);
    subs.push({endpoint:s.endpoint, keys:{p256dh:s.keys.p256dh, auth:s.keys.auth}, dev:String(b.dev || "device").slice(0, 40), at:Date.now()});
    await env.KV.put("subs", JSON.stringify(subs.slice(-10)));
    return json(req, {ok:true, subs:subs.length});
  }
  if(path === "/unsub"){
    const subs = ((await env.KV.get("subs", "json")) || []).filter(x => x.endpoint !== b.endpoint);
    await env.KV.put("subs", JSON.stringify(subs)); return json(req, {ok:true, subs:subs.length});
  }
  if(path === "/queue"){
    const now = Date.now();
    const items = (Array.isArray(b.items) ? b.items : []).filter(x => x && +x.at > now - 6e4 && +x.at < now + 62 * 864e5)
      .map(x => ({at:+x.at, t:String(x.t || "Pita 🎀").slice(0, 120), b:String(x.b || "").slice(0, 240), tag:String(x.tag || "").slice(0, 80)})).slice(0, 2000);
    await env.KV.put("queue", JSON.stringify({items, at:now}));
    return json(req, {ok:true, items:items.length});
  }
  if(path === "/test"){
    const res = await sendAll(env, [{t:"🎀 Pita says hi!", b:"Notifications work. I'll remind you on time!", tag:"test" + Date.now()}].map(m => ({title:m.t, body:m.b, tag:m.tag})));
    return json(req, {ok:true, res});
  }
  return json(req, {ok:false, error:"path"}, 404);
}

/* ---------- every minute: send what is due ---------- */
async function tick(env, when){
  const t = Math.floor((when || Date.now()) / 6e4) * 6e4;
  const minute = new Date(t).getUTCMinutes();
  if(minute % 10 === 0) await env.KV.put("lastCron", String(t));   // proof the cron runs (6 writes per hour, well inside the free 1000/day)
  const q = await env.KV.get("queue", "json"); if(!q || !q.items) return;
  const due = q.items.filter(x => x.at > t - 6e4 && x.at <= t);
  if(due.length) await sendAll(env, due.map(x => ({title:x.t, body:x.b, tag:x.tag})));
}

export default {
  fetch: (req, env) => api(req, env).catch(e => json(req, {ok:false, error:String(e && e.message || e)}, 500)),
  scheduled: (event, env, ctx) => { ctx.waitUntil(tick(env, event.scheduledTime)); }
};
