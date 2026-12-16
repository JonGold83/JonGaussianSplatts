---
name: maps
description: Fotogrammetrické mapy na webu JonGaussianSplatts (map.html + maps.js, Leaflet) – přidání mapy nebo časové varianty z Maps Made Easy i z lokálního WebODM (D:\WebODM\…\media\project nebo export), převod dlaždic na WebP do repa JonGold83/maps, výškové dlaždice Terrarium z DSM, zarovnání verzí (fázová korelace, šachty, RTK), výřez/náhledy map, hlídání úloh WebODM. Použij při odkazu na mapu MME, nové úloze WebODM, „verze nesedí“, nebo práci na mapové stránce.
---

# Mapy (MME + WebODM)

- Hlavní web: `map.html` (Leaflet 1.9.4: verze = podklad, opona, časová osa, DSM, výška pod kurzorem, měření, šachty z CSV, podklad Satelit ČÚZK) + `maps.js` (data). Popis polí je v hlavičce `maps.js`.
- Vlastní dlaždice: repo **JonGold83/maps** (lokálně `H:\JonGaussianSplatts-maps`), Pages https://jongold83.github.io/maps/ (CORS *). Struktura `<lokalita-YYYY-MM-DD>/ortho|dsm/{z}/{x}/{y}.webp` (XYZ), `elev/{z}/{x}/{y}.png` (Terrarium: výška = R·256 + G + B/256 − 32768).
- Velikost repa měř `du --apparent-size` (disk má velké clustery, běžné `du` ukazuje dvojnásobek). **Nové složky dávej do JonGold83/maps02** (lokálně `H:\JonGaussianSplatts-maps02`) a ve vrstvě napiš `tiles: 'https://jongold83.github.io/maps02/<slozka>/'` (celá adresa).
- Pushovat nejdřív repo maps, počkat na nasazení (curl 200), pak hlavní web. Python skripty s Pillow/rasterio spouštět **bez -I**.

## Mapa z Maps Made Easy
1. Veřejná stránka `https://www.mapsmadeeasy.com/maps/public/<id>/` (curl): `<title>`, `southWest/northEast` (bounds), `maxNativeZoom` (první = maxz), `min_elevation/max_elevation` (elev; nesmyslný rozsah → elev vynechat).
2. Záznam v `maps.js`: `{ id, name, date, files|groups, bounds, maxz, elev, focus }`; víc snímkování jedné lokality = `layers: [...]` (první = výchozí, seřadit od nejnovějšího), `label` (u lokalit s MME i WebODM 'MME'), `shift`.
3. `focus` = výřez hlavního objektu (výchozí pohled): v prohlížeči fitBounds celého ortofota, odečíst rohy objektu přes `jgsMap.containerPointToLatLng`.
4. Referencované mapy v MME („REF“) bývají pokřivené – když nesedí, požádat o nereferencovanou verzi.

## Mapa / verze z WebODM
1. Najdi úlohu: `PYTHONIOENCODING=utf-8 python .claude/skills/maps/scripts/odm-watch.py` – vypíše úlohy (projekt, datum letu z názvů fotek/EXIF, střed, GSD, výstupy, `names` = názvy z DB WebODM čtené ze souborů, `new`). Do DB se nepřihlašovat heslem. Po publikaci `odm-watch.py mark <task-id>`.
2. Zdroj `D:\WebODM\resources\app\data\media\project\<p>\task\<uuid>\assets\` (nebo složka exportu): `orthophoto_tiles`, `dsm_tiles`, `odm_dem/dsm.tif`.
3. Převod:
   ```
   python .claude/skills/maps/scripts/tiles2webp.py <assets>/orthophoto_tiles H:/JonGaussianSplatts-maps/<slozka>/ortho 22 82
   python .claude/skills/maps/scripts/tiles2webp.py <assets>/dsm_tiles      H:/JonGaussianSplatts-maps/<slozka>/dsm 21 80
   python .claude/skills/maps/scripts/dem2terrarium.py <assets>/odm_dem/dsm.tif H:/JonGaussianSplatts-maps/<slozka>/elev 15 20
   ```
   (dem2terrarium vypíše rozsah výšek → `elev`). **Nejpodrobnější ortofoto z23 (`23 82`, `maxz: 23`) jen když je zdrojové GSD pod 1 cm** (rozhodl uživatel) – skutečné GSD = `assets/odm_report/stats.json` → `odm_processing_statistics.average_gsd` (`gsd_cm` z odm-watch je jen rozlišení výstupu), jinak do z22. Bounds spočti z rozsahu dlaždic z22. Doplň řádek do README repa maps.
4. Vrstva: `{ id: 'webodm-<lokalita>-<datum>', label: 'WebODM', date, tiles: '<slozka>/', bounds, maxz: 22, demz: 21, elevz: 20, elev: [min, max], shift? }` – label jen 'WebODM' + datum (žádné interní názvy úloh).

## Zarovnání verzí
```
python .claude/skills/maps/scripts/align.py --ref dir:<ortho ref>|mme:<id> --mov dir:<ortho>|mme:<id> --bbox S W N E [--ref-shift E N]
```
- SRC u `dir:` = složka `…/ortho`. Stavba změněná mezi lety nebo let bez RTK (bloky jen po krajích): `align_fit.py --center LAT LNG …` (proklad, posun ve středu). Klecany: reference 12 RTK = `maps02/klecany-2026-10-17/ortho`, střed 50.17792 14.42100, bbox 50.17705 14.41990 50.17905 14.42215.
- Výstup `shift: [E, N]` (m) do vrstvy. Referenci volit: RTK let (ověř `python .claude/skills/maps/scripts/rtkcheck.py` – XMP `RtkFlag="50"` = fix), jinak nejnovější zarovnaná verze. Velmi odlišné verze řetězit přes sousední datum.
- Kontrola v oponě a na šachtách: CSV kontrolních bodů (`LAT,LON,ELEV,NOTE`, vrstva `points` v maps.js, např. `Klecany_kanaly_12RTK.csv`); body odečítat ve velkém zoomu (z23) na střed poklopu, výšku z výškových dlaždic.
- Posun neopraví natočení – zbytkovou chybu uvést uživateli.

## Náhled mapy v seznamu (thumbs/maps/<id>.jpg, 960×240)
`python .claude/skills/maps/scripts/map_thumb.py <id> S W N E <out.png> <cache>` (S W N E = focus) vyrobí RGBA PNG + JSON geometrie; v prohlížeči na localhostu podložit dlaždicemi ČÚZK (`https://ags.cuzk.gov.cz/arcgis1/rest/services/ORTOFOTO_WM/MapServer/tile/{z}/{y}/{x}`, z≤20, CORS ok), překrýt PNG, `toBlob('image/jpeg',0.88)` a POST na přijímač náhledů (skill splat-publish) → přesunout do `thumbs/maps/`.

## Index
Seznam map v index.html: popis `Ortofotomapa · N časových variant · od – do` (1 verze = datum). Tlačítko „mapa“ u modelu otevře verzi, kterou má vrstva ve `files` (`&v=<id>`).

## Portfolio
Nová vrstva (datum) u lokality, kterou ukazuje portfolio InterVideoPro, mění počet zaměření a rozsah dat v jeho `data.js`; u Klecan i poslední snímek časosběru a anotace (postup v skillu splat-publish, část 8). Dlaždice pro snímek: `…/ortho/21/<x>/<y>.webp` z maps02.
