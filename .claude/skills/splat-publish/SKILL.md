---
name: splat-publish
description: Publikace Gaussian splatů (SOG) z H:\RealityScanProjects\_Final SPlat na web JonGaussianSplatts (GitHub Pages) – kontrola složky, zařazení do index.html, history.json, anglické názvy, nadir/minpitch, interiéry (settings, chůze, kolize, zesvětlení), vlastní kamera, náhledy 960×240, nahrazení starší verze a push. Použij při hodinové kontrole složky, při „nový SOG / publikuj model / nahraď verzi“ a u interiérových modelů.
---

# Publikace splatu na web

Repo: `H:\JonGaussianSplatts` (remote JonGold83/JonGaussianSplatts, větev main, Pages https://jongold83.github.io/JonGaussianSplatts/). Importy exportů jsou předem schválené – commit i push bez ptaní. Úpravy vzhledu/UI webu se pushují až na výslovné „push“.

## 1. Co je nového
```
python -I .claude/skills/splat-publish/scripts/sog-watch.py          # JSON: nové/změněné .sog, status ready|writing|toolarge
python -I .claude/skills/splat-publish/scripts/sog-watch.py mark <soubor.sog> [...]   # po zpracování
```
`writing` = soubor se ještě zapisuje (počkej, až bude 3 min beze změny). Nad 100 MB GitHub odmítne → upozorni uživatele.
**Uložení SOG:** modely NEJSOU v hlavním repu (limit Pages 1 GB), ale v `splats01`–`splats03` (lokálně `H:\JonGaussianSplatts-splatsNN`); umístění drží `sogs.js`, odkazy se nemění:
```
python -I .claude/skills/splat-publish/scripts/sog-store.py add "H:/RealityScanProjects/_Final SPlat/<soubor.sog>" [...]   # zkopíruje, pushne splatsNN, zapíše sogs.js
python -I .claude/skills/splat-publish/scripts/sog-store.py rm <soubor.sog> [...]    # odebere i z historie splatsNN
python -I .claude/skills/splat-publish/scripts/sog-store.py list                     # obsazení (max 930 MB na repo)
```
Soubor se STEJNÝM názvem nejdřív `rm`, potom `add` (jinak stará verze zůstane v historii). Pak `sogs.js` commitni s index.html. Počkej, až `https://jongold83.github.io/splatsNN/<soubor>` vrací 200, teprve pak push hlavního webu. Settings, voxely a náhledy zůstávají v hlavním repu.
Vedle `.sog` hledej `.settings.json`, `.voxel.json`, `.voxel.bin` (interiér / chůze).

## 2. Zařazení do index.html
- Skupiny v poli `groups`: `{ name, meta, collapse?, nadir?, variants: [[název, popis, soubor, opt?]] }`; nová lokalita = nová skupina nahoře.
- Popis varianty: `4,8M Gaussian · SH1 · 30k iter · 67 MB` (počet z `count`, velikost v MB zaokrouhlená, desetinná čárka).
- Varianty: plná verze + `– low density`. Název lokality převzít z názvu souboru a doplnit diakritiku.
- Anglický slovník `EN` v index.html: přidej překlad názvu skupiny/varianty a meta (tr() dělí podle ' – ' a ' · '). Názvy realitních projektů („Domy nad Vltavským údolím“) nepřekládat.
- **Nadir:** „Stavba“ v názvu souboru = `{ nadir: true }` (minpitch 55), kromě souborů s „3D“ nebo „oblique“; ostatní minpitch 15.
- **Vlastní výchozí kamera** (start + oblet kolem cíle): `opt.settings: '<soubor>.settings.json'` (v1 formát `{camera:{fov,position,target,startAnim:'none'}}`). Model ve vieweru bývá otočený o 180° kolem Z – cíl spočti z bbox v `meta.json` (means mins/maxs jsou log-transformované: x = sign·expm1(|v|)) a ověř ve vieweru.
- **Novější export téže varianty** (jiný počet Gaussianů / SH) nahradí starou: přepiš řádek, starý SOG `sog-store.py rm`, starý náhled smaž a vyčisti z historie (skill `git-purge`). Vlastní settings přejmenuj na nový soubor; ověř, že bbox nové verze odpovídá staré.

- **Poloha v terénu (`geo.js`)**: souřadnice pod kurzorem a měřítko ve vieweru. Nová varianta lokality, která už v `geo.js` je a vychází ze stejného srovnání v RealityScanu, stačí přidat do `files`. Nové srovnání / lokalita = skripty ve `scripts/georef/` (`georef.py` kamery COLMAP × GPS fotek, `frames.py` kontrola soustavy SOG, `reg.py` dorovnání starších variant, `mkgeo.py` zápis; bez `-I`). Bez záznamu viewer souřadnice jen neukáže. **Sekce „Rodinné domy“ se do `geo.js` nikdy nedává** (poloha se nezveřejňuje).
- **Lokalita z hotového fitu (`fit_new.json` od chatu „Generovani MAP a Gaussiian Splattu“, typicky časové varianty Školy z videa Mini 4 Pro + nadir Air2S, GPS bez RTK):**
  ```
  python .claude/skills/splat-publish/scripts/georef/fitcheck.py <site> <fit_new.json> "<_Final SPlat/soubor.sog>" <ortho téhož dne> <kamer> [--ref <SOG na webu> <jeho site>]
  ```
  (ortho téhož dne = `H:/JonGaussianSplatts-maps/skola-YYYY-MM-DD/ortho`, `-` když není). Skript zapíše fit do `geo_fit.json`, spočte lokalitu, změří chybu proti ortofotu (fázová korelace) a proti výškám staršího modelu, dorovná výšku na DMR 5G a uloží `<site>_site.json`.
  - **Vodorovně:** fit sedí uvnitř (medián ~0,15 m), ale celé GPS videa může ujet o metry až desítky metrů (Škola 06: 13 m S, 7,5 m V). Vyjde-li chyba > 0,5 m a peak ≥ 1,5× další (a `--ref` ukáže totéž), přidej do `mkgeo.py` `SHIFT['<site>']=(E, N)` podle výpisu a spusť znovu – ortho pak musí dát 0,0 m.
  - **Výška:** GPS výšky bývají o 65–160 m níž; skript sám přičte medián DMR − model (20 rovných bodů, rozptyl ±0,3 m).
  - Do `mkgeo.py` MAP přidej `('Stavba_SkolaNN*','skolaNN')` před `('Stavba_Skola_*','skola')`. Do `geo.js` vlož řádek `skolaNN:` (obsah `<site>_site.json`) a soubory do `files`. `mkgeo.py` sám **nespouštěj** – přepsal by ručně dorovnané výšky.
  - Hlavní (~5M) verze téhož dne = stejná lokalita; stačí porovnat percentily xyz s LD (`sogstat.sog_xyz`), rozdíl < 1 m.
- **Tlačítko „mapa“ u modelu:** v `maps.js` přidej soubor do `files` mapy lokality i do `files` vrstvy WebODM téhož data (`&v=<vrstva>`). Pozor: stejný název souboru je pak v `maps.js` dvakrát – náhrady řetězců dělej po jedné s kontrolou počtu, jinak se zápis nepovede (a nevznikne ani řádek v `history.json`).

## 3. Interiéry (soubor s `.settings.json`)
- `.sog` přes `sog-store.py add`; do hlavního repa kopíruj `.settings.json` (+ `.voxel.json`, `.voxel.bin` u chůze).
- Settings převeď na v2 se zesvětlením: `tonemapping: 'neutral'`, `postEffectSettings.grading: {enabled:true, brightness:1.6, contrast:0.9, saturation:1, tint:[1,1,1]}`, `cameras:[{initial:{position,target,fov}}]`, `startMode:'default'` (vzor: `Garaz_Walk_3,0M_SH2_30k-iter.settings.json`).
- V indexu opt `{ interior: '<settings>', collision: '<voxel.json>' }` → odkaz dostane `&settings=…&collision=…&interior&radius=1`; bez minpitch, bez nebe, bez staršího vieweru. Viewer po načtení kolizí přepne do chůze (patch ve viewer2).
- Export bez settings/kolizí u interiéru (např. `Garaz_C_…` vedle `Garaz_Walk_C_…`) na web nedávat, jen oznámit.

## 4. Historie
Každá změna = řádek na začátek `history.json`: `{"datum":"YYYY-MM-DD","cas":"HH:MM","akce":"přidáno|nahrazeno|odebráno","kategorie":<skupina>,"nazev":<varianta>,"soubor":<sog>}`.

## 5. Commit, push, nasazení
`git add` jen konkrétní soubory (pozor na neschválené rozpracované změny – dej je do `git stash`), commit s Co-Authored-By, `git push`. Počkej na Pages: `curl -s -o /dev/null -w %{http_code} https://jongold83.github.io/JonGaussianSplatts/sogs.js?v=$RANDOM` = nový obsah.

## 6. Náhled 960×240 (po nasazení – model se načítá z Pages)
1. Přijímač: `python -I .claude/skills/splat-publish/scripts/thumb_receiver.py H:/JonGaussianSplatts/thumbs` (na pozadí, port 8766).
2. Lokální web (preview „site“, http://localhost:8765/) a v prohlížeči:
   `eval(await (await fetch('/.claude/skills/splat-publish/scripts/thumb_capture.js',{cache:'reload'})).text()); await jgsThumbs([['Soubor.sog', 15]])`
   – druhé číslo = minpitch (nadir 55, interiér 0); třetí = parametry navíc (`'&settings=../X.settings.json'`, interiér `'&settings=../X.settings.json&interior'`).
3. Náhled si prohlédni (Read), commitni `thumbs/<soubor>.jpg`, push.

## 7. Hlášení uživateli
Model od sousedního chatu (zpráva „Nový SOG k publikaci“) publikuj stejně jako z hodinové kontroly a pošli mu krátké potvrzení (commity, lokalita, nalezený posun/výška). Chat „projekt Nadhled“ je paralelní projekt: na požádání mu dej vědět, publikaci na hlavní web to nemění.
Česky, stručně: co přibylo/nahrazeno (název, Gaussiany, SH, MB), kde ve skupině, nastavení (nadir/interiér/kamera), commity. U nic nového jen „nic nového“.
