/** Mémoire du site sur l'appareil. Chaque fichier porte son empreinte dans son adresse : ce qui est gardé est toujours le bon.
 *  Les pages viennent du réseau ; la copie gardée ne sert que si le réseau ne répond pas. Les formulaires (/api, envois) n'y passent jamais. */
const BOITE = "kapassur-1", sure = (u) => u.origin === location.origin && !u.pathname.includes("/api/"), fixe = (u) => sure(u) && (/\/assets\//.test(u.pathname) || /^\?v=[0-9a-f]{8}$/.test(u.search));
const famille = (u) => (/\/assets\//.test(u.pathname) ? u.pathname.replace(/-[\w-]{8}(\.\w+)$/, "$1") : u.pathname);
/** Range un fichier et jette ses anciennes versions. */
async function ranger(b, req, rep) {
  const u = new URL(req.url); await b.put(req, rep); if (!fixe(u)) return;
  for (const k of await b.keys()) { const x = new URL(k.url); if (x.href !== u.href && fixe(x) && famille(x) === famille(u)) await b.delete(k); }
}
addEventListener("install", () => skipWaiting());
addEventListener("activate", (e) => e.waitUntil(Promise.all([clients.claim(), caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith("kapassur-") && k !== BOITE).map((k) => caches.delete(k))))])));
addEventListener("message", (e) => e.waitUntil((async () => {
  if (!Array.isArray(e.data)) return; const b = await caches.open(BOITE);
  for (const [i, a] of e.data.entries()) { const u = new URL(a); if (!(fixe(u) || (!i && sure(u))) || (await b.match(a))) continue; try { const r = await fetch(a, { cache: "force-cache" }); if (r.status === 200) await ranger(b, new Request(a), r); } catch {} }
})()));
addEventListener("fetch", (e) => {
  const q = e.request, u = new URL(q.url); if (q.method !== "GET" || !sure(u) || q.headers.has("range")) return;
  if (fixe(u)) e.respondWith((async () => { const b = await caches.open(BOITE), g = await b.match(u.href); if (g) return g; const r = await fetch(q); if (r.status === 200) e.waitUntil(ranger(b, new Request(u.href), r.clone()).catch(() => {})); return r; })());
  else if (q.mode === "navigate") e.respondWith((async () => { const b = await caches.open(BOITE), cle = u.origin + u.pathname;
    try { const r = await fetch(q); if (r.status === 200 && !r.redirected) e.waitUntil(b.put(cle, r.clone()).catch(() => {})); return r; } catch (x) { const g = await b.match(cle); if (g) return g; throw x; } })());
});
