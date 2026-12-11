"""Posun verze ve středu lokality z bloků align.py (lineární proklad E,N ~ poloha) – když se stavba mezi lety změnila
a spolehlivé bloky jsou jen po krajích nebo je let bez RTK zkreslený (měřítko, natočení).
python align_fit.py --center LAT LNG --ref SRC --mov SRC --bbox S W N E   (SRC = dir:<…/ortho> | mme:<id>)
Vypíše posun ve středu (= shift pro maps.js, je-li reference bez posunu) a změnu posunu na 100 m (zbytková chyba po krajích)."""
import contextlib, io, os, sys
import numpy as np

i = sys.argv.index('--center'); lat, lng = float(sys.argv[i + 1]), float(sys.argv[i + 2]); del sys.argv[i:i + 3]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'align.py'), encoding='utf-8').read()
src = src.replace("res.append((-dx * mpp, dy * mpp, pk))", "res.append((-dx * mpp, dy * mpp, pk)); pos.append(((x + B / 2) * mpp, -(y + B / 2) * mpp))")
src = src.replace("B = a.block;", "pos = []; B = a.block;")
g = {}
with contextlib.redirect_stdout(io.StringIO()): exec(src, g)
r, p, mpp = g['r'], np.array(g['pos']), g['mpp']
cx, cy = g['txy'](lat, lng, g['Z']); c = np.array([(cx - g['tx'][0]) * 256 * mpp, -(cy - g['ty'][0]) * 256 * mpp])
A = np.c_[np.ones(len(p)), (p - c) / 100]
k = (abs(r[:, 0] - g['me']) < 1.2) & (abs(r[:, 1] - g['mn']) < 1.2)
for _ in range(6):
    ce = np.linalg.lstsq(A[k], r[k, 0], rcond=None)[0]; cn = np.linalg.lstsq(A[k], r[k, 1], rcond=None)[0]
    d = np.hypot(A @ ce - r[:, 0], A @ cn - r[:, 1]); k = d < 0.2
print(f'bloku {len(r)}, pouzito {k.sum()}; shift ve stredu: [{ce[0]:.2f}, {cn[0]:.2f}]; zmena na 100 m E {ce[1:].round(2)}, N {cn[1:].round(2)}')
