"""Hlídání projektů WebODM (D:\\WebODM\\resources\\app\\data\\media\\project) – nové hotové úlohy s dlaždicemi.
python .claude/odm-watch.py          -> vypíše všechny úlohy (JSON); u nových/nezaznamenaných "new": true
python .claude/odm-watch.py mark ID  -> označí úlohu (task id nebo jeho začátek) jako známou
Názvy a popisy projektů jsou jen v databázi WebODM; ze souborů se bere datum letu (názvy fotek DJI_YYYYMMDD…),
místo (střed ortofota), GSD a seznam výstupů. Úloha je hotová, když má orthophoto_tiles a odm_orthophoto.tif.
Spouštět bez -I (potřebuje rasterio z uživatelských balíčků)."""
import glob, json, os, re, sys, time

P = r'D:\WebODM\resources\app\data\media\project'
STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'state', 'odm-watch.json')
state = json.load(open(STATE, encoding='utf-8')) if os.path.exists(STATE) else {}


def info(t):
    a = os.path.join(t, 'assets')
    tif = os.path.join(a, 'odm_orthophoto', 'odm_orthophoto.tif')
    imgs = [f for f in os.listdir(t) if f.lower().endswith('.jpg')]
    days = sorted({m.group(1) for f in imgs for m in [re.search(r'_(\d{8})\d{6}_', f)] if m})
    if not days and imgs:  # jiné pojmenování fotek: datum z EXIF (DateTimeOriginal) u první a poslední fotky
        try:
            from PIL import Image
            for f in (sorted(imgs)[0], sorted(imgs)[-1]):
                ex = Image.open(os.path.join(t, f)).getexif()
                v = ex.get_ifd(0x8769).get(36867) or ex.get(306)
                if v: days.append(v[:10].replace(':', ''))
            days = sorted(set(days))
        except Exception:
            pass
    out = {'project': os.path.basename(os.path.dirname(os.path.dirname(t))), 'task': os.path.basename(t),
           'photos': len(imgs), 'dates': days,
           'outputs': [x for x in ('orthophoto_tiles', 'dsm_tiles', 'dtm_tiles', '3d_tiles', 'odm_dem', 'entwine_pointcloud') if os.path.isdir(os.path.join(a, x))]}
    if os.path.exists(tif):
        out['modified'] = time.strftime('%Y-%m-%d %H:%M', time.localtime(os.path.getmtime(tif)))
        try:
            import rasterio
            from rasterio.warp import transform_bounds
            with rasterio.open(tif) as d:
                w, s, e, n = transform_bounds(d.crs, 'EPSG:4326', *d.bounds)
                out['center'] = [round((s + n) / 2, 5), round((w + e) / 2, 5)]
                out['bounds'] = [[round(s, 7), round(w, 7)], [round(n, 7), round(e, 7)]]
                out['gsd_cm'] = round(d.res[0] * 100, 1)
        except Exception as ex:
            out['err'] = str(ex)
    out['ready'] = 'orthophoto_tiles' in out['outputs'] and os.path.exists(tif)
    out['names'] = [n for d, n in NAMES if d in out['dates']]  # kandidáti podle data letu (názvy úloh/projektů z WebODM)
    return out


# názvy úloh a projektů: čtou se jen ze souborů databáze WebODM (Postgres, bez přihlášení) – text je v tabulkách uložen čitelně
DB = r'D:\WebODM\resources\app\data\db\base'


def db_names():
    names = []
    try:
        for root, _, files in os.walk(DB):
            for f in files:
                fp = os.path.join(root, f)
                if os.path.getsize(fp) > 2_000_000:
                    continue
                b = open(fp, 'rb').read()
                if b'namevalue' not in b and b'MAP' not in b:
                    continue
                for m in re.finditer(rb'[\x20-\x7e\xc3-\xc5][\x20-\x7e\x80-\xbf\xc3-\xc5]{7,}', b):
                    txt = m.group().decode('utf-8', 'ignore').strip()
                    d = re.search(r'(\d{1,2})\. ?(\d{1,2})\. ?(\d{4})', txt) or re.search(r'(\d{4})_(\d{2})_(\d{2})', txt)
                    if not d:
                        continue
                    g = d.groups()
                    ymd = f'{g[0]}{g[1]}{g[2]}' if len(g[0]) == 4 else f'{g[2]}{int(g[1]):02d}{int(g[0]):02d}'
                    txt = re.sub(r'^.?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}.?', '', txt).strip().lstrip('/;IEKMOU0 ')
                    if 3 < len(txt) < 120 and txt not in [n for _, n in names]:
                        names.append((ymd, txt))
    except Exception:
        pass
    return names


NAMES = db_names()
tasks = [t.rstrip('\\/') for t in glob.glob(os.path.join(P, '*', 'task', '*', ''))]
if len(sys.argv) > 2 and sys.argv[1] == 'mark':
    for t in tasks:
        tid = os.path.basename(t)
        if any(tid.startswith(x) for x in sys.argv[2:]):
            state[tid] = info(t).get('modified', '')
    json.dump(state, open(STATE, 'w', encoding='utf-8'), indent=1)
    print('označeno')
else:
    res = []
    for t in tasks:
        i = info(t)
        i['new'] = i['ready'] and state.get(i['task']) != i.get('modified', '')
        res.append(i)
    print(json.dumps(res, ensure_ascii=False, indent=1))
