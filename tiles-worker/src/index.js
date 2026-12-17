// Data portfolia z R2 (bucket portfolio-data, EU). Mapy: /maps/<mapa>/<vrstva>/<z>/<x>/<y>.<webp|png|jpg>
// -> R2 klíč maps/<mapa>/<vrstva>.pmtiles (dřív jongold83.github.io/<repo>/<mapa>/<vrstva>/{z}/{x}/{y}.webp).
// Do budoucna i splaty pod /splats/. Knihovna pmtiles (BSD-3-Clause, Protomaps) čte z R2 jen potřebné bajty (range).
import { PMTiles, EtagMismatch } from "pmtiles";

const TYPES = { webp: "image/webp", png: "image/png", jpg: "image/jpeg" };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS" };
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
