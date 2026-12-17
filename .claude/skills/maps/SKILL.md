---
name: maps
description: Fotogrammetrické mapy na webu JonGaussianSplatts (map.html + maps.js, Leaflet) – přidání mapy nebo časové varianty z Maps Made Easy i z lokálního WebODM (D:\WebODM\…\media\project nebo export), převod dlaždic na WebP, výškové dlaždice Terrarium z DSM, publikace jako PMTiles do Cloudflare R2 (bucket portfolio-data), zarovnání verzí (fázová korelace, šachty, RTK), výřez/náhledy map, hlídání úloh WebODM. Použij při odkazu na mapu MME, nové úloze WebODM, „verze nesedí“, nebo práci na mapové stránce.
---

# Mapy (MME + WebODM)

- Hlavní web: `map.html` (Leaflet 1.9.4: verze = podklad, opona, časová osa, DSM, výška pod kurzorem, měření, šachty z CSV, podklad Satelit ČÚZK) + `maps.js` (data). Popis polí je v hlavičce `maps.js`.
- Vlastní dlaždice (od 17. 12. 2026): **Cloudflare R2, bucket `portfolio-data` (EU)** – jeden bucket na zákazníka (portfolio/splatový web), každá vrstva mapy = jeden soubor `maps/<mapa>/<vrstva>.pmtiles` (vrstvy `ortho`, `dsm` = WebP, `elev` = PNG Terrarium: výška = R·256 + G + B/256 − 32768). Dlaždice vrací Worker **portfolio-data** (`https://portfolio-data.intervideopro.workers.dev/maps/<mapa>/<vrstva>/{z}/{x}/{y}.webp|png`, CORS *), kód a skripty v `tiles-worker/` (README tamtéž). `MAPS_TILES` v maps.js = adresa Workeru + `/maps/`, vrstva má `tiles: '<mapa>/'`.
- **Do rep JonGold83/maps a maps02 už nic nepřidávat** (zůstávají jen jako archiv; lokální složky `H:\JonGaussianSplatts-maps*` slouží dál jako reference pro `align.py dir:`). Název mapy `<lokalita-YYYY-MM-DD>` musí být v R2 jedinečný.
- **Peníze:** vše placené (Workers Paid, Pro plán, placené třídy R2, add-ony) schvaluje předem Jonas. R2 má zdarma **10 GB na celý účet** (Nadhled ~3,55 GB + portfolio-data ~1,24 GB k 17. 12. 2026) – před nahráním sečti využití (dashboard Cloudflare → R2 → Overview/Metrics; `wrangler r2 bucket info` ukazuje velikost se zpožděním) a nad limit nahrávej jen se schválením Jonase.
- Python skripty s Pillow/rasterio spouštět **bez -I**. Wrangler vždy z `tiles-worker/` a s `--config wrangler.toml` (v kořeni webu by autokonfigurace vytvořila wrangler.jsonc a zkoušela nasadit celý web), s `NODE_OPTIONS=--use-system-ca` (Avast).

## Mapa z Maps Made Easy
1. Veřejná stránka `https://www.mapsmadeeasy.com/maps/public/<id>/` (curl): `<title>`, `southWest/northEast` (bounds), `maxNativeZoom` (první = maxz), `min_elevation/max_elevation` (elev; nesmyslný rozsah → elev vynechat).
2. Záznam v `maps.js`: `{ id, name, date, files|groups, bounds, maxz, elev, focus }`; víc snímkování jedné lokality = `layers: [...]` (první = výchozí, seřadit od nejnovějšího), `label` (u lokalit s MME i WebODM 'MME'), `shift`.
3. `focus` = výřez hlavního objektu (výchozí pohled): v prohlížeči fitBounds celého ortofota, odečíst rohy objektu přes `jgsMap.containerPointToLatLng`.
4. Referencované mapy v MME („REF“) bývají pokřivené – když nesedí, požádat o nereferencovanou verzi.

## Mapa / verze z WebODM
1. Najdi úlohu: `PYTHONIOENCODING=utf-8 python .claude/skills/maps/scripts/odm-watch.py` – vypíše úlohy (projekt, datum letu z názvů fotek/EXIF, střed, GSD, výstupy, `names` = názvy z DB WebODM čtené ze souborů, `new`). Do DB se nepřihlašovat heslem. Po publikaci `odm-watch.py mark <task-id>`.
2. Zdroj `D:\WebODM\resources\app\data\media\project\<p>\task\<uuid>\assets\` (nebo složka exportu): `orthophoto_tiles`, `dsm_tiles`, `odm_dem/dsm.tif`.
3. Převod do pracovní složky (mimo git), `<mapa>` = `<lokalita-YYYY-MM-DD>`:
   ```
   python .claude/skills/maps/scripts/tiles2webp.py <assets>/orthophoto_tiles H:/_maps_work/<mapa>/ortho 22 82
   python .claude/skills/maps/scripts/tiles2webp.py <assets>/dsm_tiles      H:/_maps_work/<mapa>/dsm 21 80
   python .claude/skills/maps/scripts/dem2terrarium.py <assets>/odm_dem/dsm.tif H:/_maps_work/<mapa>/elev 15 20
   ```
   (dem2terrarium vypíše rozsah výšek → `elev`). **Nejpodrobnější ortofoto z23 (`23 82`, `maxz: 23`) jen když je zdrojové GSD pod 1 cm** (rozhodl uživatel) – skutečné GSD = `assets/odm_report/stats.json` → `odm_processing_statistics.average_gsd` (`gsd_cm` z odm-watch je jen rozlišení výstupu), jinak do z22. Bounds spočti z rozsahu dlaždic z22.
4. PMTiles a nahrání do R2 (z `H:\JonGaussianSplatts\tiles-worker`):
   ```
   python tools/tiles2pmtiles.py --src-dir H:/_maps_work/<mapa> --map <mapa> --out H:/_pmtiles_new/<mapa>
   npx wrangler r2 object put portfolio-data/maps/<mapa>/<vrstva>.pmtiles --file H:/_pmtiles_new/<mapa>/maps/<mapa>/<vrstva>.pmtiles --jurisdiction eu --remote   # pro ortho, dsm, elev
   python tools/verify_pmtiles.py H:/_pmtiles_new/<mapa>/manifest.json --worker https://portfolio-data.intervideopro.workers.dev --per-file 30
   ```
   tiles2pmtiles se přes Worker zeptá, jestli mapa `<mapa>` v R2 už je – když ano, skončí (kolize názvu = zastavit a zvolit jiný název; vědomé nahrazení novou verzí jen s `--replace`). Verify musí skončit `CELKEM: N/N` (posílá vlastní User-Agent – Cloudflare na výchozí UA Pythonu vrací 403). Před nahráním zkontroluj volné místo v R2 (viz Peníze).
5. Vrstva v maps.js: `{ id: 'webodm-<lokalita>-<datum>', label: 'WebODM', date, tiles: '<mapa>/', bounds, maxz: 22, demz: 21, elevz: 20, elev: [min, max], shift? }` – label jen 'WebODM' + datum (žádné interní názvy úloh). Ověř na stage (lokální server, ortofoto, DSM, výška pod kurzorem), pak commit a push hlavního webu podle běžných pravidel.

## Zarovnání verzí
```
python .claude/skills/maps/scripts/align.py --ref dir:<ortho ref>|mme:<id> --mov dir:<ortho>|mme:<id> --bbox S W N E [--ref-shift E N]
```
- SRC u `dir:` = složka `…/ortho` (pracovní `H:/_maps_work/<mapa>/ortho` nebo starší mapy v lokálních repech maps/maps02). Stavba změněná mezi lety nebo let bez RTK (bloky jen po krajích): `align_fit.py --center LAT LNG …` (proklad, posun ve středu). Klecany: reference 12 RTK = `H:/JonGaussianSplatts-maps02/klecany-2026-10-17/ortho`, střed 50.17792 14.42100, bbox 50.17705 14.41990 50.17905 14.42215.
- Výstup `shift: [E, N]` (m) do vrstvy. Referenci volit: RTK let (ověř `python .claude/skills/maps/scripts/rtkcheck.py` – XMP `RtkFlag="50"` = fix), jinak nejnovější zarovnaná verze. Velmi odlišné verze řetězit přes sousední datum.
- Kontrola v oponě a na šachtách: CSV kontrolních bodů (`LAT,LON,ELEV,NOTE`, vrstva `points` v maps.js, např. `Klecany_kanaly_12RTK.csv`); body odečítat ve velkém zoomu (z23) na střed poklopu, výšku z výškových dlaždic.
- Posun neopraví natočení – zbytkovou chybu uvést uživateli.

## Náhled mapy v seznamu (thumbs/maps/<id>.jpg, 960×240)
`python .claude/skills/maps/scripts/map_thumb.py <id> S W N E <out.png> <cache>` (S W N E = focus) vyrobí RGBA PNG + JSON geometrie; v prohlížeči na localhostu podložit dlaždicemi ČÚZK (`https://ags.cuzk.gov.cz/arcgis1/rest/services/ORTOFOTO_WM/MapServer/tile/{z}/{y}/{x}`, z≤20, CORS ok), překrýt PNG, `toBlob('image/jpeg',0.88)` a POST na přijímač náhledů (skill splat-publish) → přesunout do `thumbs/maps/`.

## Index
Seznam map v index.html: popis `Ortofotomapa · N časových variant · od – do` (1 verze = datum). Tlačítko „mapa“ u modelu otevře verzi, kterou má vrstva ve `files` (`&v=<id>`).

## Portfolio
Nová vrstva (datum) u lokality, kterou ukazuje portfolio InterVideoPro, mění počet zaměření a rozsah dat v jeho `data.js`; u Klecan i poslední snímek časosběru a anotace (postup v skillu splat-publish, část 8). Dlaždice pro snímek: `https://portfolio-data.intervideopro.workers.dev/maps/<mapa>/ortho/21/<x>/<y>.webp` (nebo z pracovní složky).
