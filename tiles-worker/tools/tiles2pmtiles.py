"""Převod publikovaných map (složky XYZ dlaždic v gitu) na soubory PMTiles pro R2.

Čte dlaždice přímo z gitu (výchozí ref origin/main), takže vezme jen to, co je opravdu publikované
na GitHubu – lokální nepushnuté commity (nezveřejněné mapy) se nepřevedou.

Použití:
  python tiles2pmtiles.py --maps-js H:/JonGaussianSplatts/maps.js --repo maps=H:/JonGaussianSplatts-maps \
      --repo maps02=H:/JonGaussianSplatts-maps02 --out H:/_pmtiles
  python tiles2pmtiles.py --repo maps02=H:/JonGaussianSplatts-maps02 --dir maps02/skola-2026-12-12 --out H:/_pmtiles
Výstup: <out>/maps/<mapa>/<vrstva>.pmtiles (vrstvy ortho, dsm, elev …) a <out>/manifest.json (klíč maps/<mapa>/<vrstva>.pmtiles,
repo = původní repo na GitHub Pages). Klíče v R2 jsou ploché, názvy map proto nesmí kolidovat mezi repy.
Potřebuje: pip install pmtiles (BSD-3-Clause).
"""
import argparse, json, math, os, re, subprocess, sys
from collections import defaultdict
from pmtiles.tile import zxy_to_tileid, TileType, Compression
from pmtiles.writer import Writer

TYPES = {"webp": TileType.WEBP, "png": TileType.PNG, "jpg": TileType.JPEG, "jpeg": TileType.JPEG}
TILE = re.compile(r"^([^/]+)/([^/]+)/(\d+)/(\d+)/(\d+)\.(webp|png|jpe?g)$")


def dirs_from_maps_js(path, maps_base="https://jongold83.github.io/maps/"):
    """Složky map z maps.js: tiles: 'https://jongold83.github.io/<repo>/<mapa>/' nebo relativní '<mapa>/' (repo maps)."""
    out = []
    for t in re.findall(r"tiles:\s*'([^']+)'", open(path, encoding="utf-8").read()):
        if not t.startswith("http"):
            t = maps_base + t
        m = re.match(r"^https://jongold83\.github\.io/([^/]+)/([^/]+)/$", t)
        if m and m.group(0) not in [o[2] for o in out]:
            out.append((m.group(1), m.group(2), m.group(0)))
    return [(r, d) for r, d, _ in out]


def lonlat(z, x, y):
    n = 2 ** z
    return x / n * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n))))


class Blobs:
    """Čtení objektů z gitu jedním procesem `git cat-file --batch`."""
    def __init__(self, repo):
        self.p = subprocess.Popen(["git", "-C", repo, "cat-file", "--batch"], stdin=subprocess.PIPE, stdout=subprocess.PIPE)

    def get(self, sha):
        self.p.stdin.write(sha.encode() + b"\n"); self.p.stdin.flush()
        head = self.p.stdout.readline().split()
        size = int(head[2]); data = self.p.stdout.read(size); self.p.stdout.read(1)
        return data

    def close(self):
        self.p.stdin.close(); self.p.wait()


def convert(repo_name, repo_path, mapdir, ref, out):
    ls = subprocess.run(["git", "-C", repo_path, "ls-tree", "-r", ref, "--", mapdir + "/"],
                        capture_output=True, text=True, check=True).stdout
    layers = defaultdict(list)
    for line in ls.splitlines():
        meta, path = line.split("\t", 1)
        m = TILE.match(path)
        if not m or m.group(1) != mapdir:
            continue
        _, layer, z, x, y, ext = m.groups()
        z, x, y = int(z), int(x), int(y)
        layers[(layer, ext)].append((zxy_to_tileid(z, x, y), z, x, y, meta.split()[2]))
    if not layers:
        print(f"  ! {repo_name}/{mapdir}: na {ref} žádné dlaždice", file=sys.stderr)
        return []
    res, blobs = [], Blobs(repo_path)
    for (layer, ext), tiles in sorted(layers.items()):
        tiles.sort()
        zmax = max(t[1] for t in tiles)
        top = [t for t in tiles if t[1] == zmax]
        w, n = lonlat(zmax, min(t[2] for t in top), min(t[3] for t in top))
        e, s = lonlat(zmax, max(t[2] for t in top) + 1, max(t[3] for t in top) + 1)
        dst = os.path.join(out, "maps", mapdir, layer + ".pmtiles")
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        tmp = dst + ".part"
        with open(tmp, "wb") as fo:
            wr = Writer(fo)
            for tid, *_rest, sha in tiles:
                wr.write_tile(tid, blobs.get(sha))
            wr.finalize({"tile_type": TYPES[ext], "tile_compression": Compression.NONE,
                         "min_zoom": min(t[1] for t in tiles), "max_zoom": zmax,
                         "min_lon_e7": int(w * 1e7), "min_lat_e7": int(s * 1e7),
                         "max_lon_e7": int(e * 1e7), "max_lat_e7": int(n * 1e7),
                         "center_zoom": max(zmax - 3, 0), "center_lon_e7": int((w + e) / 2 * 1e7),
                         "center_lat_e7": int((s + n) / 2 * 1e7)},
                        {"name": f"{repo_name}/{mapdir}/{layer}", "format": ext, "attribution": "© Jonas Goldamer"})
        os.replace(tmp, dst)
        size = os.path.getsize(dst)
        print(f"  maps/{mapdir}/{layer}.pmtiles ({repo_name})  {len(tiles)} dlaždic  {size / 1048576:.1f} MB")
        res.append({"key": f"maps/{mapdir}/{layer}.pmtiles", "repo": repo_name, "map": mapdir, "layer": layer, "file": dst, "tiles": len(tiles),
                    "bytes": size, "ext": ext, "zmin": min(t[1] for t in tiles), "zmax": zmax})
    blobs.close()
    return res


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repo", action="append", required=True, help="jméno=cesta, např. maps02=H:/JonGaussianSplatts-maps02")
    ap.add_argument("--maps-js", help="vzít seznam map z maps.js")
    ap.add_argument("--dir", action="append", default=[], help="repo/mapa (místo nebo navíc k --maps-js)")
    ap.add_argument("--ref", default="origin/main")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    repos = dict(r.split("=", 1) for r in a.repo)
    todo = dirs_from_maps_js(a.maps_js) if a.maps_js else []
    todo += [tuple(d.split("/", 1)) for d in a.dir if tuple(d.split("/", 1)) not in todo]
    names = [d for _, d in todo]
    dup = sorted({d for d in names if names.count(d) > 1})
    if dup:
        sys.exit(f"Stejný název mapy ve více repech (ploché klíče v R2 by kolidovaly): {dup}")
    manifest = []
    for repo_name, mapdir in todo:
        if repo_name not in repos:
            print(f"  ! {repo_name}/{mapdir}: repo {repo_name} není v --repo", file=sys.stderr)
            continue
        manifest += convert(repo_name, repos[repo_name], mapdir, a.ref, a.out)
    with open(os.path.join(a.out, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print(f"hotovo: {len(manifest)} souborů, {sum(m['tiles'] for m in manifest)} dlaždic, "
          f"{sum(m['bytes'] for m in manifest) / 1048576:.0f} MB")


if __name__ == "__main__":
    main()
