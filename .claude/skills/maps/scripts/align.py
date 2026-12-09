"""Posun (shift) jedné verze ortofota vůči referenci – fázová korelace gradientů po blocích.

python align.py --ref SRC --mov SRC --bbox S W N E [--z 20] [--block 256] [--ref-shift E N]
  SRC = mme:<id mapy MME>  |  dir:<složka s dlaždicemi {z}/{x}/{y}.webp|png (XYZ)>
  --ref-shift = shift, který už má referenční verze v maps.js (výsledek se k němu přičte)
Výstup: medián a průměr shodných bloků -> hodnota `shift: [E, N]` pro maps.js (posun pohyblivé verze na referenci).

Poučení: bloky se staveništěm, které se mezi lety změnilo, se vyřadí samy (nízký peak / jiný posun);
u velmi odlišných verzí srovnávej přes sousední verzi (řetězení) a výsledek ověř na šachtách v oponě.
Spouštět bez -I (Pillow, numpy z uživatelských balíčků). Dlaždice MME se kešují do --cache."""
import argparse, io, math, os, urllib.request
import numpy as np
from PIL import Image

USER = '10cabcd9d3f8449da255a96ac95059f2'
ap = argparse.ArgumentParser()
ap.add_argument('--ref', required=True); ap.add_argument('--mov', required=True)
ap.add_argument('--bbox', nargs=4, type=float, required=True, metavar=('S', 'W', 'N', 'E'))
ap.add_argument('--z', type=int, default=20); ap.add_argument('--block', type=int, default=256)
ap.add_argument('--ref-shift', nargs=2, type=float, default=[0, 0])
ap.add_argument('--cache', default=os.path.join(os.environ.get('TEMP', '.'), 'mme_tile_cache'))
a = ap.parse_args()
S, W, N, E = a.bbox; Z = a.z
os.makedirs(a.cache, exist_ok=True)


def txy(lat, lng, z):
    n = 2 ** z
    return (lng + 180) / 360 * n, (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n


def tile(src, x, y):
    kind, val = src.split(':', 1)
    if kind == 'dir':
        for ext in ('webp', 'png'):
            f = os.path.join(val, str(Z), str(x), f'{y}.{ext}')
            if os.path.exists(f):
                return Image.open(f)
        return None
    fn = os.path.join(a.cache, f'{val}_{Z}_{x}_{y}.png')
    if not os.path.exists(fn):
        url = f'https://s3-us-west-1.amazonaws.com/{val[-1]}-tiles.mapsmadeeasy.com/{x}/{USER}/{val}/{Z}/{x}/{2 ** Z - 1 - y}.png'
        try: data = urllib.request.urlopen(url, timeout=30).read()
        except Exception: data = b''
        open(fn, 'wb').write(data)
    data = open(fn, 'rb').read()
    return Image.open(io.BytesIO(data)) if data[:4] == b'\x89PNG' else None


x0, y0 = txy(N, W, Z); x1, y1 = txy(S, E, Z)
tx = range(int(x0), int(x1) + 1); ty = range(int(y0), int(y1) + 1)


def mosaic(src):
    g = np.zeros((len(ty) * 256, len(tx) * 256), np.float32); al = np.zeros_like(g)
    for j, y in enumerate(ty):
        for i, x in enumerate(tx):
            im = tile(src, x, y)
            if im is None: continue
            arr = np.asarray(im.convert('RGBA'), np.float32)
            g[j * 256:(j + 1) * 256, i * 256:(i + 1) * 256] = arr[..., :3].mean(2)
            al[j * 256:(j + 1) * 256, i * 256:(i + 1) * 256] = arr[..., 3]
    return g, al


def grad(g):
    gx = np.zeros_like(g); gy = np.zeros_like(g)
    gx[:, 1:-1] = g[:, 2:] - g[:, :-2]; gy[1:-1] = g[2:] - g[:-2]
    return np.hypot(gx, gy)


def phase(p, q, m):
    p = (p - p[m].mean()) * m; q = (q - q[m].mean()) * m
    w = np.outer(np.hanning(p.shape[0]), np.hanning(p.shape[1]))
    F = np.fft.fft2(p * w) * np.conj(np.fft.fft2(q * w)); r = np.fft.ifft2(F / (np.abs(F) + 1e-6)).real
    iy, ix = np.unravel_index(np.argmax(r), r.shape); H, Wd = r.shape
    return (ix if ix < Wd / 2 else ix - Wd), (iy if iy < H / 2 else iy - H), r[iy, ix] / (r.std() + 1e-9)


R, ra = mosaic(a.ref); I, ia = mosaic(a.mov)
R, I = grad(R), grad(I); m = (ra > 250) & (ia > 250)
mpp = 156543.03392 * math.cos(math.radians((S + N) / 2)) / 2 ** Z
B = a.block; res = []
for y in range(0, R.shape[0] - B + 1, B // 2):
    for x in range(0, R.shape[1] - B + 1, B // 2):
        mm = m[y:y + B, x:x + B]
        if mm.mean() < 0.9: continue
        dx, dy, pk = phase(I[y:y + B, x:x + B], R[y:y + B, x:x + B], mm)
        if pk > 10 and abs(dx * mpp) < 8 and abs(dy * mpp) < 8:
            res.append((-dx * mpp, dy * mpp, pk))
if not res:
    print('žádné spolehlivé bloky – zkus řetězit přes sousední verzi nebo menší --block'); raise SystemExit(1)
r = np.array(res); me, mn = np.median(r[:, 0]), np.median(r[:, 1])
c = r[(abs(r[:, 0] - me) < 0.3) & (abs(r[:, 1] - mn) < 0.3)]
e, n = (c[:, 0].mean(), c[:, 1].mean()) if len(c) else (me, mn)
print(f'bloků {len(r)}, shodných {len(c)}; posun na referenci E {e:+.2f} m, N {n:+.2f} m')
print(f'shift: [{e + a.ref_shift[0]:.2f}, {n + a.ref_shift[1]:.2f}]')
