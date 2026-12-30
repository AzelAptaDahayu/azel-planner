// Offline support: keeps the app itself on the device so it opens without internet.
// Your planner data is kept offline separately by Firebase.
const VERSION = "azel-planner-v54";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./qrcode.js",
  "./pita.js",
  "./ielts.js",
  "./chesslib.js",
  "./vocab.js",
  "./learn.js",
  "./families.js",
  "./useit.js",
  "./grammar.js",
  "./writing.js",
  "./math.js",
  "./pitachess.js",
  "./present.js",
  "./followups.js",
  "./daily.js",
  "./office.js",
  "./lomba.js",
  "./practice.js",
  "./wordtap.js",
  "./reminders.js",
  "./room.js",
  "./room.css",
  "./push-worker.js",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

// The 3D pictures (Pita, her room, the icons, the Lomba offices). They only change together with VERSION, so the saved copy is always right.
const ART = [
  ...["garden", "garden-late", "room-day", "room-evening", "room-late", "room-night"],
  ...["angry", "asking", "bow", "confused", "happy", "love", "normal", "sad", "strict", "surprised", "thinking"].map(n => "pita-" + n),
  ...["again", "basket", "bell", "books", "bubble", "bus", "calendar", "cards", "chess", "clock", "cloud", "cup", "grid", "headset", "home", "letters", "mail", "math", "mic", "moon", "nophone", "pencil", "piggy", "present", "shoe", "sun", "timer", "todo", "trophy", "career", "bulb", "surf", "globe", "coins"].map(n => "ic-" + n),
  // the Lomba offices: wall and sofas per office, floor, team rug and people for all, by day and in the evening
  ...["top", "lounge"].flatMap(r => ["lomba", "karier", "kuliah", "ukm", "kandui", "belajar", "cuan"].map(o => r + "-" + o)).concat("floor", "team", "parts").flatMap(n => ["of-" + n + "-day", "of-" + n + "-eve"])
].map(n => "./art/" + n + ".webp");

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(c => c.addAll(SHELL.map(u => new Request(u, {cache: "reload"})))
        // one missing picture must never block an update
        .then(() => Promise.all(ART.map(u => fetch(new Request(u, {cache: "reload"})).then(r => r.ok ? c.put(u, r) : null).catch(() => null)))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname === "firestore.googleapis.com" || url.hostname === "generativelanguage.googleapis.com") return;

  // Pictures: saved copy first, so moods and lights change at once, also on slow internet.
  if (url.origin === self.location.origin && url.pathname.includes("/art/")) {
    event.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }

  // The app's own files: always try the newest version first, use the saved copy when offline.
  if (url.origin === self.location.origin) {
    const key = req.mode === "navigate" ? "./index.html" : req;
    event.respondWith(
      fetch(req.url, {cache: "no-cache"})
        .then(res => {
          if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(key, copy)); }
          return res;
        })
        .catch(() => caches.match(key).then(hit => hit || caches.match("./index.html")))
    );
    return;
  }

  // Fonts and the Firebase library: use the saved copy right away and refresh it in the background.
  const cacheable = url.hostname === "www.gstatic.com" || url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (!cacheable) return;
  event.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});

// Tapping a Pita email notification brings the app back.
// Pita push (reminders sent by the Cloudflare worker, see push-worker.js)
self.addEventListener("push", event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = {title: "Pita 🎀", body: event.data ? event.data.text() : ""}; }
  event.waitUntil(self.registration.showNotification(d.title || "Pita 🎀", {
    body: d.body || "", icon: "icon-192.png", badge: "icon-192.png", tag: d.tag || undefined, renotify: !!d.tag, silent: false, data: {url: d.url || "./"}
  }));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(list => {
    for (const c of list) { if ("focus" in c) return c.focus(); }
    return self.clients.openWindow ? self.clients.openWindow("./") : undefined;
  }));
});
