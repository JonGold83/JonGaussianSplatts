// Vlastní analytika návštěv: sběr bez cookies do D1 (EU) a přehled chráněný heslem.
//   GET  /s.js      – měřicí skript pro weby (1 požadavek na zobrazení stránky)
//   POST /e         – příjem zobrazení (sendBeacon, text/plain => bez CORS preflightu)
//   GET  /          – přehled (HTTP Basic, uživatel libovolný, heslo = secret DASH_PASSWORD)
// Soukromí: IP adresa se neukládá; vid = hash(denní sůl + IP + UA + web), sůl se každý den mění a stará se maže,
// takže návštěvníka nejde sledovat mezi dny ani mezi weby. Boti a automatizované prohlížeče se nezapisují.

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|python|curl|wget|httpclient/i;

const SCRIPT = (origin) => `(()=>{try{if(navigator.webdriver||location.protocol==='file:'||/^(localhost|127\\.|\\[::1\\])|\\.localhost$/.test(location.hostname))return;` +
  `try{if(/[?&]notrack/.test(location.search)||localStorage.getItem('umami.disabled'))return;}catch(e){}` +
  `var d=JSON.stringify({p:location.pathname+location.search,r:document.referrer||'',l:navigator.language||''});` +
  `var u='${origin}/e';if(navigator.sendBeacon)navigator.sendBeacon(u,new Blob([d],{type:'text/plain'}));` +
  `else fetch(u,{method:'POST',body:d,keepalive:true,mode:'no-cors'});}catch(e){}})();`;

function siteOf(host, path, env) {
  const allowed = (env.ALLOWED_HOSTS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!allowed.includes(host)) return null;
  if (host === "jongold83.github.io") return "github:" + (path.split("/")[1] || "");
  if (host === "nadhled-data.intervideopro.workers.dev") return "nadhled";
  if (/^(www\.)?intervideopro\.cz$/.test(host) && /^\/demo(\/|\?|$)/.test(path)) return "nadhled";
  return host.replace(/^www\./, "");
}

function parseUA(ua) {
  const device = /iPad|Tablet/i.test(ua) ? "tablet" : /Mobi|Android|iPhone/i.test(ua) ? "mobil" : "desktop";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox"
    : /SamsungBrowser/.test(ua) ? "Samsung" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "jiný";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad|iPod/.test(ua) ? "iOS"
    : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "jiný";
  return { device, browser, os };
}

async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join("");
}

async function saltFor(db, day) {
  const fresh = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join("");
  await db.prepare("INSERT OR IGNORE INTO salts (day, salt) VALUES (?, ?)").bind(day, fresh).run();
  const row = await db.prepare("SELECT salt FROM salts WHERE day = ?").bind(day).first();
  return row.salt;
}

async function collect(req, text, env) {
  const ua = req.headers.get("User-Agent") || "";
  if (BOT.test(ua)) return;
  const src = req.headers.get("Origin") || req.headers.get("Referer");
  if (!src) return;
  let body;
  try { body = JSON.parse(text); } catch { return; }
  let host, path;
  try { host = new URL(src).hostname; path = String(body.p || "/").slice(0, 300); } catch { return; }
  const site = siteOf(host, path, env);
  if (!site) return;
  let ref = "";
  try { const r = new URL(body.r); if (r.hostname !== host) ref = r.hostname.replace(/^www\./, ""); } catch {}
  const now = new Date(), day = now.toISOString().slice(0, 10);
  const ip = req.headers.get("CF-Connecting-IP") || "";
  const vid = await sha((await saltFor(env.DB, day)) + ip + ua + site);
  const { device, browser, os } = parseUA(ua);
  await env.DB.prepare("INSERT INTO hits (ts, day, site, path, ref, country, device, browser, os, lang, vid) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
    .bind(Math.floor(now / 1000), day, site, path, ref.slice(0, 100), req.cf?.country || "", device, browser, os,
      String(body.l || "").slice(0, 2).toLowerCase(), vid).run();
}

async function cleanup(env) {
  const day = new Date().toISOString().slice(0, 10);
  await env.DB.prepare("DELETE FROM salts WHERE day < date(?, '-1 day')").bind(day).run();
  await env.DB.prepare("DELETE FROM hits WHERE day < date(?, '-24 months')").bind(day).run(); // uchování 24 měsíců
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

async function dashboard(req, env) {
  if (!env.DASH_PASSWORD) return new Response("Nastav heslo: Worker → Settings → Variables and Secrets → DASH_PASSWORD", { status: 503 });
  const auth = req.headers.get("Authorization") || "";
  const pass = auth.startsWith("Basic ") ? (atob(auth.slice(6)).split(":").slice(1).join(":")) : "";
  if (pass !== env.DASH_PASSWORD)
    return new Response("Přihlášení", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Analytika", charset="UTF-8"' } });
  const url = new URL(req.url);
  const days = Math.min(Math.max(parseInt(url.searchParams.get("days")) || 30, 1), 365);
  const site = url.searchParams.get("site") || "";
  const db = env.DB;
  const since = new Date(Date.now() - (days - 1) * 864e5).toISOString().slice(0, 10);
  const w = site ? "day >= ?1 AND site = ?2" : "day >= ?1";
  const args = site ? [since, site] : [since];
  const q = (sql) => db.prepare(sql).bind(...args).all().then((r) => r.results);
  const [sites, tot, daily, pages, refs, countries, devices, browsers] = await Promise.all([
    db.prepare("SELECT site, COUNT(*) n FROM hits WHERE day >= ? GROUP BY site ORDER BY n DESC").bind(since).all().then((r) => r.results),
    q(`SELECT COUNT(*) views, COUNT(DISTINCT day || vid) visitors FROM hits WHERE ${w}`),
    q(`SELECT day, COUNT(*) views, COUNT(DISTINCT vid) visitors FROM hits WHERE ${w} GROUP BY day ORDER BY day`),
    q(`SELECT site, path, COUNT(*) n FROM hits WHERE ${w} GROUP BY site, path ORDER BY n DESC LIMIT 30`),
    q(`SELECT COALESCE(NULLIF(ref,''),'(přímý vstup)') k, COUNT(*) n FROM hits WHERE ${w} GROUP BY k ORDER BY n DESC LIMIT 15`),
    q(`SELECT COALESCE(NULLIF(country,''),'?') k, COUNT(*) n FROM hits WHERE ${w} GROUP BY k ORDER BY n DESC LIMIT 15`),
    q(`SELECT device k, COUNT(*) n FROM hits WHERE ${w} GROUP BY k ORDER BY n DESC`),
    q(`SELECT browser || ' · ' || os k, COUNT(*) n FROM hits WHERE ${w} GROUP BY k ORDER BY n DESC LIMIT 10`),
  ]);
  const max = Math.max(1, ...daily.map((d) => d.views));
  const bars = daily.map((d, i) => {
    const h = Math.round((d.views / max) * 120), x = i * (700 / Math.max(daily.length, 1));
    return `<rect x="${x.toFixed(1)}" y="${130 - h}" width="${Math.max(700 / Math.max(daily.length, 1) - 2, 1).toFixed(1)}" height="${h}" fill="#2f6fde"><title>${d.day}: ${d.views} zobrazení, ${d.visitors} návštěvníků</title></rect>`;
  }).join("");
  const table = (title, rows, cols) => `<section><h2>${title}</h2><table>${rows.map((r) => `<tr>${cols.map((c) => `<td${c === "n" ? ' class="n"' : ""}>${esc(r[c])}</td>`).join("")}</tr>`).join("") || "<tr><td>zatím nic</td></tr>"}</table></section>`;
  const link = (p) => `?days=${p.days ?? days}${(p.site ?? site) ? "&site=" + encodeURIComponent(p.site ?? site) : ""}`;
  const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Analytika</title>
<style>body{font:14px/1.45 system-ui,sans-serif;margin:24px;color:#1b1f24;max-width:1100px}h1{font-size:20px}h2{font-size:15px;margin:0 0 6px}nav a{margin-right:10px}
.kpi{display:flex;gap:24px;margin:12px 0}.kpi b{font-size:24px;display:block}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px}
table{border-collapse:collapse;width:100%}td{padding:3px 6px;border-bottom:1px solid #eee;word-break:break-all}td.n{text-align:right;width:60px}a{color:#2f6fde}.on{font-weight:bold}</style></head><body>
<h1>Návštěvnost</h1>
<nav>Období: ${[7, 30, 90, 365].map((d) => `<a class="${d === days ? "on" : ""}" href="${link({ days: d })}">${d} dní</a>`).join("")}</nav>
<nav>Web: <a class="${site ? "" : "on"}" href="?days=${days}">vše</a>${sites.map((s) => `<a class="${s.site === site ? "on" : ""}" href="${link({ site: s.site })}">${esc(s.site)} (${s.n})</a>`).join("")}</nav>
<div class="kpi"><div><b>${tot[0].views}</b>zobrazení</div><div><b>${tot[0].visitors}</b>návštěvníků (součet za dny)</div></div>
<svg viewBox="0 0 700 135" width="100%" height="135">${bars}</svg>
<div class="grid">${table("Stránky", pages, site ? ["path", "n"] : ["site", "path", "n"])}${table("Odkud přišli", refs, ["k", "n"])}${table("Země", countries, ["k", "n"])}${table("Zařízení", devices, ["k", "n"])}${table("Prohlížeč · systém", browsers, ["k", "n"])}</div>
</body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (url.pathname === "/s.js")
      return new Response(SCRIPT(url.origin), { headers: { ...CORS, "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
    if (url.pathname === "/e" && req.method === "POST") {
      const text = (await req.text()).slice(0, 2000); // tělo přečíst před odpovědí, ve waitUntil už není k dispozici
      ctx.waitUntil(collect(req, text, env).catch((e) => console.error("collect", e)));
      return new Response(null, { status: 204, headers: CORS });
    }
    if (url.pathname === "/") return dashboard(req, env);
    return new Response("Nenalezeno", { status: 404 });
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(cleanup(env)); },
};
