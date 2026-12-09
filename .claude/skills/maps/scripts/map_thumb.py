"""Náhled mapy 960x240 z dlaždic ortofota MME (výřez kolem focus, poměr 4:1) -> PNG.
python -I map_thumb.py <map_id> <south> <west> <north> <east> <out.png> <cache_dir>"""
import math, os, struct, sys, urllib.request, zlib
import numpy as np

USER = '10cabcd9d3f8449da255a96ac95059f2'
mid, S, W, N, E, out, cache = sys.argv[1], *map(float, sys.argv[2:6]), sys.argv[6], sys.argv[7]
OW, OH = 960, 240


def png_rgba(b):
    i, idat = 8, b''
    while i < len(b):
        ln = struct.unpack('>I', b[i:i + 4])[0]; t = b[i + 4:i + 8]; d = b[i + 8:i + 8 + ln]; i += 12 + ln
        if t == b'IHDR':
            w, h, depth, ct = struct.unpack('>IIBB', d[:10]); bpp = {6: 4, 2: 3}[ct]
        elif t == b'IDAT':
            idat += d
    raw = np.frombuffer(zlib.decompress(idat), np.uint8)
    stride = w * bpp
    rows = raw.reshape(h, stride + 1)
    outp = np.zeros((h, stride), np.int32); prev = np.zeros(stride, np.int32)
    for y in range(h):
        f = rows[y, 0]; line = rows[y, 1:].astype(np.int32)
        if f == 0: cur = line.copy()
        elif f == 2: cur = (line + prev) & 255
        elif f == 1:
            cur = line.copy()
            for x in range(bpp, stride): cur[x] = (cur[x] + cur[x - bpp]) & 255
        else:
            cur = np.zeros(stride, np.int32)
            for x in range(stride):
                a = cur[x - bpp] if x >= bpp else 0; up = prev[x]; c = prev[x - bpp] if x >= bpp else 0
                if f == 3: pr = (a + up) >> 1
                else:
                    pa, pb, pc = abs(up - c), abs(a - c), abs(a + up - 2 * c)
                    pr = a if pa <= pb and pa <= pc else (up if pb <= pc else c)
                cur[x] = (line[x] + pr) & 255
        outp[y] = cur; prev = cur
    img = outp.reshape(h, w, bpp).astype(np.uint8)
    if bpp == 3: img = np.dstack([img, np.full((h, w), 255, np.uint8)])
    return img


def txy(lat, lng, z):
    n = 2 ** z
    return (lng + 180) / 360 * n, (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n


# výřez: střed focus, šířka = 1,15× šířky focus nebo 4× výšky (co je větší), poměr 4:1
x0, y0 = txy(N, W, 0); x1, y1 = txy(S, E, 0)
cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
w0 = max((x1 - x0) * 1.2, (y1 - y0) * 1.6)
h0 = w0 / 4
# zoom tak, aby výřez měl aspoň 1,5× výstupního rozlišení
z = 0
while w0 * 2 ** z * 256 < OW * 1.5 and z < 22: z += 1
sc = 2 ** z * 256
px0, py0 = (cx - w0 / 2) * sc, (cy - h0 / 2) * sc
pw, ph = w0 * sc, h0 * sc
tx0, ty0 = int(px0 // 256), int(py0 // 256); tx1, ty1 = int((px0 + pw) // 256), int((py0 + ph) // 256)
mos = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256, 4), np.uint8)
for ty in range(ty0, ty1 + 1):
    for tx in range(tx0, tx1 + 1):
        fn = os.path.join(cache, f'{mid}_{z}_{tx}_{ty}.png')
        if not os.path.exists(fn):
            url = f'https://s3-us-west-1.amazonaws.com/{mid[-1]}-tiles.mapsmadeeasy.com/{tx}/{USER}/{mid}/{z}/{tx}/{2 ** z - 1 - ty}.png'
            try: data = urllib.request.urlopen(url, timeout=30).read()
            except Exception: data = b''
            open(fn, 'wb').write(data)
        data = open(fn, 'rb').read()
        if data[:4] == b'\x89PNG':
            mos[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = png_rgba(data)
ox, oy = px0 - tx0 * 256, py0 - ty0 * 256
# zmenšení plošným průměrem na 960x240
ys = oy + (np.arange(OH * 4) + .5) * ph / (OH * 4); xs = ox + (np.arange(OW * 4) + .5) * pw / (OW * 4)
big = mos[np.clip(ys.astype(int), 0, mos.shape[0] - 1)][:, np.clip(xs.astype(int), 0, mos.shape[1] - 1)].astype(np.float32)
a = big[..., 3:4] / 255
prem = np.concatenate([big[..., :3] * a, a * 255], -1).reshape(OH, 4, OW, 4, 4).mean((1, 3))
al = prem[..., 3:4]
small = np.concatenate([np.where(al > 0, prem[..., :3] * 255 / np.maximum(al, 1e-6), 0), al], -1).round().clip(0, 255).astype(np.uint8)
import json
json.dump({'z': z, 'x': px0, 'y': py0, 'w': pw, 'h': ph}, open(out.replace('.png', '.json'), 'w'))
# PNG
raw = b''.join(b'\x00' + small[y].tobytes() for y in range(OH))
def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
open(out, 'wb').write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', OW, OH, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))
print(out, 'z', z, 'tiles', (tx1 - tx0 + 1) * (ty1 - ty0 + 1))
