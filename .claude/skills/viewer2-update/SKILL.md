---
name: viewer2-update
description: Aktualizace SuperSplat Vieweru (viewer2/) na webu JonGaussianSplatts – kontrola nové verze na npm, přegenerování z čistého balíčku skriptem viewer2-patches/apply.py se všemi úpravami (čeština, FOV 50, úvodní pohled, oblet 60 s, ?minpitch, ?interior + start v chůzi, ?radius) a test. Použij při „je nová verze vieweru?“, aktualizaci vieweru nebo při nové úpravě chování vieweru.
---

# Aktualizace vieweru (viewer2)

## Kontrola verze
`npm view @playcanvas/supersplat-viewer version time --json` – porovnej s `VIEWER2_VERSION` v index.html.

## Přegenerování
1. Stáhni balíček do čisté složky: `npm pack @playcanvas/supersplat-viewer@<verze>`, rozbal `package/public/*` (+ LICENSE, THIRD_PARTY_NOTICES.md) do `viewer2-orig/`.
2. `python -I viewer2-patches/apply.py viewer2-orig viewer2` – každá úprava hledá přesný text; když ho nová verze změnila, skript skončí chybou s názvem úpravy → přenést ručně a opravit anchor v apply.py (víceřádkové texty v apply.py psát jako `\n` v řetězci, ne skutečné konce řádků).
3. Úpravy (popis v `viewer2-patches/README.md`): čeština (cs.json – doplnit nové klíče z enJson), FOV 50, úvodní/obnovený pohled blíž a shora, oblet 360 klíčů/60 s, `?minpitch=N`, `?interior` (bez animace, start v letu; s kolizemi přepnutí do chůze), `?radius=N` (kolizní kapsle, výchozí 0,2; interiéry 1), lišta a patka (body-extras.html, viewer-topbar.js – u ?interior bez nebe).
4. V index.html přepiš `VIEWER2_VERSION`.

## Test (lokálně, model z Pages)
`http://localhost:8765/viewer2/?content=https%3A%2F%2Fjongold83.github.io%2FJonGaussianSplatts%2F<soubor>.sog&minpitch=15&lang=cs` – úvodní oblet, čeština, omezení náklonu; interiér s `&settings=../…&collision=…&interior&radius=1` (start v chůzi, kolize klávesou V). Prohlížeč drží starý index.js v cache → `fetch(...,{cache:'reload'})` + reload.

## Push
Změna vieweru = změna webu → pushovat až na výslovné „push“ uživatele.
