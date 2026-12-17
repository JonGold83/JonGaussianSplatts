"""Ověření převodu: náhodné dlaždice z každého PMTiles porovná s Workerem (R2) a se starou adresou na GitHub Pages.

Použití: python verify_pmtiles.py <out>/manifest.json --worker https://portfolio-data.<účet>.workers.dev [--per-file 30]
"""
import argparse, json, random, sys, urllib.request, urllib.error
try:
    import truststore; truststore.inject_into_ssl()  # Avast na PC podvrhuje certifikáty
except ImportError:
    pass
from pmtiles.reader import MmapSource, all_tiles

def fetch(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "jgs-verify"}), timeout=30) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        return e.code

ap = argparse.ArgumentParser()
ap.add_argument("manifest"); ap.add_argument("--worker", required=True)
ap.add_argument("--pages", default="https://jongold83.github.io"); ap.add_argument("--per-file", type=int, default=30)
a = ap.parse_args()
bad = total = 0
for m in json.load(open(a.manifest, encoding="utf-8")):
    with open(m["file"], "rb") as f:
        tiles = list(all_tiles(MmapSource(f)))
    sample = random.sample(tiles, min(a.per_file, len(tiles)))
    errs = 0
    base = f"{m['map']}/{m['layer']}"
    for (z, x, y), data in sample:
        rel = f"{base}/{z}/{x}/{y}.{m['ext']}"
        w = fetch(f"{a.worker.rstrip('/')}/maps/{rel}")
        p = fetch(f"{a.pages}/{m['repo']}/{rel}") if m.get("repo") else data  # nová mapa (--src-dir) na GitHub Pages není
        if w != data or p != data:
            errs += 1
            print(f"  NESEDÍ {rel}: worker={'ok' if w == data else w if isinstance(w, int) else 'jiná data'} "
                  f"pages={'ok' if p == data else p if isinstance(p, int) else 'jiná data'}")
    total += len(sample); bad += errs
    print(f"{m['key']}: {len(sample) - errs}/{len(sample)} ok")
print(f"CELKEM: {total - bad}/{total} dlaždic sedí s Workerem" + (" i GitHub Pages" if any(m.get("repo") for m in json.load(open(a.manifest, encoding="utf-8"))) else ""))
sys.exit(1 if bad else 0)
