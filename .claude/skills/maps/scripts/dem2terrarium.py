"""GeoTIFF DSM/DTM (výšky v m) -> výškové dlaždice Terrarium (XYZ, Web Mercator, PNG s průhledností).
Výška = (R*256 + G + B/256) - 32768; nodata = průhledný pixel.
python dem2terrarium.py <dsm.tif> <výstupní složka> <minz> <maxz>"""
import math, os, sys
import numpy as np
import rasterio
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling
from rasterio.windows import from_bounds
from rasterio.warp import transform_bounds
from PIL import Image

src, out, minz, maxz = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
R = 6378137.0
ORIGIN = math.pi * R


def tile_bounds(x, y, z):
    size = 2 * ORIGIN / 2 ** z
    return -ORIGIN + x * size, ORIGIN - (y + 1) * size, -ORIGIN + (x + 1) * size, ORIGIN - y * size


from rasterio.warp import reproject
from rasterio.transform import from_bounds as tf_from_bounds

with rasterio.open(src) as ds0:
    nod = ds0.nodata
    w, s_, e, n = transform_bounds(ds0.crs, 'EPSG:3857', *ds0.bounds)
    base_res = ds0.res[0]
    ovr = ds0.overviews(1)
lo = hi = None
for z in range(minz, maxz + 1):
    size = 2 * ORIGIN / 2 ** z
    res = size / 256 * math.cos(math.radians(50))  # skutečné metry na pixel v této šířce
    lvl = -1  # plné rozlišení
    for i, f in enumerate(ovr):
        if base_res * f <= res / 2:
            lvl = i
    ds = rasterio.open(src, overview_level=lvl) if lvl >= 0 else rasterio.open(src)
    x0, x1 = int((w + ORIGIN) // size), int((e + ORIGIN) // size)
    y0, y1 = int((ORIGIN - n) // size), int((ORIGIN - s_) // size)
    cnt = 0
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            b = tile_bounds(x, y, z)
            a = np.full((256, 256), nod, np.float32)
            reproject(rasterio.band(ds, 1), a, src_nodata=nod, dst_nodata=nod,
                      dst_transform=tf_from_bounds(*b, 256, 256), dst_crs='EPSG:3857', resampling=Resampling.bilinear)
            a = a.astype(np.float64)
            valid = (a != nod) & np.isfinite(a) & (a > -1000)
            if not valid.any():
                continue
            v = np.where(valid, a, 0) + 32768
            r = np.floor(v / 256); g = np.floor(v - r * 256); bb = np.round((v - np.floor(v)) * 256).clip(0, 255)
            img = np.dstack([r, g, bb, valid * 255]).clip(0, 255).astype(np.uint8)
            os.makedirs(os.path.join(out, str(z), str(x)), exist_ok=True)
            Image.fromarray(img, 'RGBA').save(os.path.join(out, str(z), str(x), f'{y}.png'), optimize=True)
            cnt += 1
            vv = a[valid]
            lo = vv.min() if lo is None else min(lo, vv.min()); hi = vv.max() if hi is None else max(hi, vv.max())
    ds.close()
    print(f'z{z}: {cnt} dlaždic (overview {lvl})', flush=True)
print(f'rozsah výšek {lo:.2f} – {hi:.2f} m')
