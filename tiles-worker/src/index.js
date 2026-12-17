// Data portfolia z R2 (bucket portfolio-data, EU). Mapy: /maps/<mapa>/<vrstva>/<z>/<x>/<y>.<webp|png|jpg>
// -> R2 klíč maps/<mapa>/<vrstva>.pmtiles (dřív jongold83.github.io/<repo>/<mapa>/<vrstva>/{z}/{x}/{y}.webp).
// Splaty (SOG): /splats/<soubor.sog> -> R2 klíč splats/<soubor.sog> (dřív repa splats01–03 na GitHub Pages). Knihovna pmtiles (BSD-3-Clause, Protomaps) čte z R2 jen potřebné bajty (range).
import { PMTiles, EtagMismatch } from "pmtiles";

const TYPES = { webp: "image/webp", png: "image/png", jpg: "image/jpeg" };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Range", "Access-Control-Expose-Headers": "Content-Length, Content-Range, ETag, Accept-Ranges" };
const CACHE = "public, max-age=86400";

class R2Source {
  constructor(bucket, key) { this.bucket = bucket; this.key = key; }
  getKey() { return this.key; }
  async getBytes(offset, length, signal, etag) {
    const o = await this.bucket.get(this.key, { range: { offset, length }, onlyIf: etag ? { etagMatches: etag } : undefined });
    if (!o) throw new Error("nenalezeno: " + this.key);
    if (!("body" in o)) throw new EtagMismatch(); // soubor byl nahrazen novou verzí -> pmtiles znovu načte hlavičku
    return { data: await o.arrayBuffer(), etag: o.etag };
  }
}

const archives = new Map(); // klíč R2 -> PMTiles (hlavička a adresáře zůstávají v paměti isolatu)

export default {
  async fetch(req, env, ctx) {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405, headers: CORS });
    const url = new URL(req.url);
    if (url.pathname.startsWith("/splats/")) return splat(req, env, ctx, url);
    const m = url.pathname.match(/^\/maps\/([\w.-]+)\/([\w-]+)\/(\d+)\/(\d+)\/(\d+)\.(webp|png|jpg)$/);
    if (!m) return new Response("Nenalezeno", { status: 404, headers: CORS });
    const cache = caches.default, ck = new Request(url.origin + url.pathname);
    const hit = await cache.match(ck);
    if (hit) return hit;
    const [, map, layer, z, x, y, ext] = m, key = `maps/${map}/${layer}.pmtiles`;
    let arc = archives.get(key);
    if (!arc) archives.set(key, (arc = new PMTiles(new R2Source(env.MAPS, key))));
    let tile;
    try { tile = await arc.getZxy(+z, +x, +y); }
    catch (e) { archives.delete(key); return new Response("Mapa nenalezena", { status: 404, headers: CORS }); }
    const res = tile
      ? new Response(tile.data, { headers: { ...CORS, "Content-Type": TYPES[ext], "Cache-Control": CACHE } })
      : new Response("Dlaždice neexistuje", { status: 404, headers: { ...CORS, "Cache-Control": CACHE } });
    ctx.waitUntil(cache.put(ck, res.clone()));
    return res;
  },
};

// SOG model z R2; podporuje Range (částečné čtení) a podmíněné požadavky, celé soubory jdou do cache edge.
async function splat(req, env, ctx, url) {
  const name = decodeURIComponent(url.pathname.slice("/splats/".length));
  if (!/^[^/\\]+\.sog$/i.test(name)) return new Response("Nenalezeno", { status: 404, headers: CORS });
  const key = "splats/" + name, ranged = req.headers.has("Range");
  const cache = caches.default, ck = new Request(url.origin + url.pathname);
  if (!ranged && req.method === "GET") { const hit = await cache.match(ck); if (hit) return hit; }
  const obj = req.method === "HEAD" ? await env.MAPS.head(key)
    : await env.MAPS.get(key, { range: ranged ? req.headers : undefined, onlyIf: req.headers });
  if (!obj) return new Response("Model nenalezen", { status: 404, headers: CORS });
  const h = new Headers(CORS);
  obj.writeHttpMetadata(h);
  h.set("Content-Type", "application/octet-stream");
  h.set("ETag", obj.httpEtag);
  h.set("Accept-Ranges", "bytes");
  h.set("Cache-Control", CACHE);
  if (!("body" in obj) || req.method === "HEAD") {
    h.set("Content-Length", String(obj.size));
    return new Response(null, { status: req.method === "HEAD" ? 200 : 304, headers: h });
  }
  if (ranged && obj.range) {
    const off = obj.range.offset ?? 0, len = obj.range.length ?? obj.size - off;
    h.set("Content-Range", `bytes ${off}-${off + len - 1}/${obj.size}`);
    h.set("Content-Length", String(len));
    return new Response(obj.body, { status: 206, headers: h });
  }
  h.set("Content-Length", String(obj.size));
  const res = new Response(obj.body, { headers: h });
  ctx.waitUntil(cache.put(ck, res.clone()));
  return res;
}
