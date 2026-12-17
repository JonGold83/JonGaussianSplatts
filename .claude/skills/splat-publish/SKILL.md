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
`writing` = soubor se ještě zapisuje (počkej, až bude 3 min beze změny). Nad 300 MB ho wrangler nenahraje → upozorni uživatele.
**Uložení SOG:** od 17. 12. 2026 v **Cloudflare R2** (bucket `portfolio-data`, EU, Worker `portfolio-data` → `https://portfolio-data.intervideopro.workers.dev/splats/<soubor>`), lokální záloha `H:\JonGaussianSplatts-sogs` (staré v `H:\JonGaussianSplatts-splatsNN`, repa splats01–03 zarchivovaná); seznam drží `sogs.js`, odkazy se nemění. Free limit R2 10 GB na účet:
```
python -I .claude/skills/splat-publish/scripts/sog-store.py add "H:/RealityScanProjects/_Final SPlat/<soubor.sog>" [...]   # nahraje do R2, lokální kopie, zapíše sogs.js
python -I .claude/skills/splat-publish/scripts/sog-store.py rm <soubor.sog> [...]    # smaže z R2 a ze sogs.js
python -I .claude/skills/splat-publish/scripts/sog-store.py list                     # počet a velikost modelů
```
Soubor se STEJNÝM názvem stačí znovu `add` (přepíše objekt v R2; edge cache drží starou verzi až 1 den → raději nový název). Pak `sogs.js` commitni s index.html. Ověř, že `https://portfolio-data.intervideopro.workers.dev/splats/<soubor>` vrací 200, teprve pak push hlavního webu. Settings, voxely a náhledy zůstávají v hlavním repu.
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
  (ortho téhož dne = lokální složka dlaždic, starší mapy `H:/JonGaussianSplatts-maps*/skola-YYYY-MM-DD/ortho`, nové `H:/_maps_work/<mapa>/ortho`; `-` když není). Skript zapíše fit do `geo_fit.json`, spočte lokalitu, změří chybu proti ortofotu (fázová korelace) a proti výškám staršího modelu, dorovná výšku na DMR 5G a uloží `<site>_site.json`.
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

## 8. Portfolio InterVideoPro (samostatné repo `H:\JonGaussianSplatts-portfolio`, JonGold83/portfolio)
Po publikaci nového modelu nebo nové verze mapy u projektu, který portfolio ukazuje (Klecany, Škola, Domy, Deponie, Suchdol, Kostel, Garáž, Liblice…), zkontroluj záznam v `data.js` a oprav, co zastaralo (Přehled projektů i Vybrané realizace jedou z něj):
- `snimky` a podtitul „N zaměření“ = počet **různých dat** vrstev dané lokality v `maps.js` (duplicitní datum MME + WebODM se počítá jednou); `datum` = rozsah „RRRR-MM – RRRR-MM“ od nejstarší po nejnovější vrstvu (v `popis` u Klecan je i slovně: „deseti zaměření (duben 2025 – prosinec 2026)“, česky i anglicky).
- `model: viewer(...)` = **nejnovější plná verze** (ne LowDensity, ne starší zpracování; zdroj pravdy je hlavní `index.html` + `history.json`) a `gauss` podle ní. `{ nadir: true }` jen u modelů bez „3D“/oblique v názvu (viz Nadir a minpitch). Aktuálně: Škola `Stavba_Skola12_3D_4,8M`, Klecany `Stavba_Klecany13_3D_5,7M`, Domy `…_2026-11-07_4-5M` (shodná s videem, ne 6M high density).
- Klecany: časosběr na úvodu je 10 snímků `img/klecany/klecany-<datum>.jpg` (výřez z dlaždic z21, SIFT zarovnání na předposlední snímek, jas podle cílových statistik); nová mapa = nový poslední snímek a pole `SEQ` v index.html. Měření (plot, střecha, hromada) zůstává na předposledním snímku, po přepnutí na poslední zmizí zastaralé a naskočí nové piny/polygony (`KSETS`/`KPOLY`/`KPINS` v `kann.js`). Postup a skripty: paměť `portfolio-intervideopro`.
- Videa referencí se rendrují z CSV exportu měřicího nástroje vieweru (souřadnice „model x y z“ přímo do pinů/polygonů), nikdy nekreslit odhadem; schválená videa jdou rovnou na finální `index.html`, ne na `varianty.html`.
- Test lokálně `python -m http.server 8790` v repu portfolia (prohlížeč cachuje: `fetch(…,{cache:'reload'})` + reload). **Push portfolia jen na výslovné „push“ / „nasadit“ od uživatele**; po pushi ověřit na https://jongold83.github.io/portfolio/.
