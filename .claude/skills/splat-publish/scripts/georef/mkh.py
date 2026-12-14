# Vyska nad elipsoidem WGS 84 pro geo.js: ke kazde lokalite radek h = a + b*x + c*y + d*z (souradnice vieweru).
# Stejny prevod jako mkgeo.py (geo_fit.json z georef.py, reg.json z reg.py), jen navic svisla slozka.
# Nejdriv overi, ze prepocitany vodorovny prevod sedi s tim, co uz je v geo.js (jinak se nic nezapise).
# Pak porovna povrch modelu s DMR 5G (CUZK, vysky Bpv) + kvazigeoid ZETA: u modelu bez RTK posune vysku
# tak, aby teren sedel (GPS vyska fotek byva o metry vedle); u RTK jen kontrola.
# Pouziti: python mkh.py [--write]
import json, os, glob, sys, subprocess, math, urllib.request, urllib.parse
import numpy as np
S = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, S)
from sogstat import sog_xyz
exec(open(S + '/mkgeo.py', encoding='utf-8').read().split('for pat,k in MAP:')[0].replace("from rasterio.warp import transform", "from rasterio.warp import transform"))  # MAP, SHIFT, RTK, regf, fit, reg, make()
H = 'H:/JonGaussianSplatts/'; ZETA = 44.97
geo = json.loads(subprocess.run(['node', '-e', "global.window={};require('" + H + "geo.js');console.log(JSON.stringify(window.JGS_GEO))"], capture_output=True, text=True).stdout)
def hrow(k, r):
    f = fit[k]; R = np.array(f['R']); t = np.array(f['t']); c = f['scale']; o = f['o']
    rng = np.random.default_rng(0); v = rng.uniform(np.array([-250, -60, -250]) / c, np.array([250, 60, 250]) / c, (400, 3)); d = v * [-1, -1, 1]
    if r: d = (r['c'] * (np.array(r['R']) @ d.T)).T + r['t']
    P = (c * (R @ d.T)).T + t; h = P[:, 2] + o[2]
    A = np.c_[np.ones(len(v)), v]; s, *_ = np.linalg.lstsq(A, h, rcond=None)
    return [round(float(s[0]), 3)] + [float('%.6g' % x) for x in s[1:]]
def dmr(lat, lng):
    g = json.dumps({'x': lng, 'y': lat, 'spatialReference': {'wkid': 4326}})
    u = 'https://ags.cuzk.gov.cz/arcgis2/rest/services/dmr5g/ImageServer/identify?' + urllib.parse.urlencode({'geometry': g, 'geometryType': 'esriGeometryPoint', 'returnGeometry': 'false', 'returnCatalogItems': 'false', 'f': 'json'})
    try: return float(json.load(urllib.request.urlopen(u, timeout=20)).get('value'))
    except Exception: return None
lin = lambda a, p: a[0] + a[1] * p[0] + a[2] * p[1] + a[3] * p[2]
out = {}
if '--write' in sys.argv and os.path.exists(S + '/h_rows.json'): out = json.load(open(S + '/h_rows.json')); MAP = []
for pat, k in MAP:
    for f in sorted(glob.glob(SG + pat)):
        b = os.path.basename(f); key = geo['files'].get(b)
        if not key or key in out: continue
        p, r = regf.get(b, (None, None))
        g = make(k, r); site = geo['sites'][key]
        dw = max(abs(g[i][0] - site['wgs'][i][0]) for i in range(2)) * 111320
        hr = hrow(k, r)
        # povrch modelu vs. DMR 5G: horni povrch v bunkach 1 m (90. percentil), porovnat s terenem + ZETA, vzit nejcastejsi rozdil (teren)
        x, _, _ = sog_xyz(f, 300000); v = x * [-1, -1, 1]  # SOG -> viewer
        if r: pass  # registrovane modely: viewer souradnice jsou primo tohoto SOG
        rng = np.random.default_rng(1); cells = {}; SC = 1 / fit[k]['scale'] if k == 'klecstozar' else 1
        for q in v[rng.choice(len(v), min(len(v), 300000), False)]: cells.setdefault((int(q[0] // 1), int(q[2] // 1)), []).append(q[1])
        keys = [] # jen rovne bunky s jedinym povrchem (cesty, travnik, strechy vyloucene porovnanim s DMR nize)
        for c, ys in cells.items():
            if len(ys) < 15: continue
            a = np.percentile(ys, [10, 50, 90])
            if a[2] - a[0] < 0.25 * SC: keys.append((c, a[1]))
        rng.shuffle(keys); diffs = []
        for c, y in keys[:150]:
            p3 = [c[0] + .5, y, c[1] + .5]
            lat, lng = lin(site['wgs'][0], p3), lin(site['wgs'][1], p3); m = dmr(lat, lng)
            if m is not None: diffs.append(lin(hr, p3) - (m + ZETA))
        diffs = np.array(diffs); hh, e = np.histogram(diffs, bins=np.arange(-60, 60, .2)); j = hh.argmax()
        core = diffs[(diffs > e[j] - .4) & (diffs < e[j] + .6)]; off = float(np.median(core)) if len(core) else float('nan')
        hrtk = fit[k].get('rtk', 0) > 0.9  # vyska z RTK fotek (u skoly, Klecan 11 a Domu 07 je RTK jen vodorovne srovnani na mapu)
        out[key] = dict(h=hr, dw=dw, off=off, n=len(diffs), ncore=len(core), rtk=hrtk)
        print(f"{key:11} vodorovne {dw:.3f} m | teren-DMR {off:+.2f} m (n {len(diffs)}, jadro {len(core)}) {'RTK vyska' if hrtk else 'GPS vyska'} {np.percentile(diffs,[25,50,75]).round(2) if len(diffs) else ''}", flush=True)
if MAP: json.dump(out, open(S + '/h_rows.json', 'w'), indent=1)
FIX = {'budec': -261.38}  # mimo rozsah histogramu, median rovnych bunek (IQR 0,2 m)
if '--write' in sys.argv:
    js = open(H + 'geo.js', encoding='utf-8').read()
    for key, o in out.items():
        assert o['dw'] < 0.05, (key, o['dw'])
        h = list(o['h'])
        off = FIX.get(key, o['off'] if o['ncore'] >= 20 else None)
        if not o['rtk'] and off is not None and abs(off) > 0.2: h[0] = round(h[0] - off, 3)  # vyska z bezne GPS: posun podle terenu DMR 5G
        tag = f'    {key}: ' + '{'; i = js.index(tag); j = js.index('},\n', i)
        line = js[i:j + 1]; d = json.loads(line[len(f'    {key}: '):]); d['h'] = h
        js = js[:i] + f'    {key}: ' + json.dumps(d, separators=(',', ':')) + js[j + 1:]
    if 'zeta:' not in js:
        js = js.replace('  // jen smer k severu', '  // vyska Bpv = h - zeta (kvazigeoid; rozdil RTK map WebODM a DMR 5G CUZK na Domech, Klecanech a v Horomericich 44,95-45,02 m)\n  zeta: 44.97,\n  // jen smer k severu', 1)
    open(H + 'geo.js', 'w', encoding='utf-8', newline='\n').write(js); print('geo.js zapsan')
