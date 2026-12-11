# vendor/ – knihovny hostované lokálně (bez CDN)

Používá je `map.html` a minimapa ve `viewer-nav.js`. Důvod: návštěvníkova IP se nepřenáší cizím CDN a mapa nezávisí na jejich dostupnosti.

| Složka | Knihovna | Verze | Licence | Zdroj |
|---|---|---|---|---|
| `leaflet/` (+ `images/`) | Leaflet | 1.9.4 | BSD-2 | cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4 |
| `geoman/` | Leaflet-Geoman Free | 2.20.8 | MIT | npm `@geoman-io/leaflet-geoman-free` (dist) |
| `mouse-position/` | leaflet-mouse-position | 1.2.0 | MIT | npm `leaflet-mouse-position` (src) |
| `proj4/` | proj4js | 2.23.0 | MIT | npm `proj4` (dist) |

Aktualizace: stáhnout novou verzi stejných souborů do stejné složky a otestovat `map.html` (kreslení, měření, souřadnice S-JTSK) a minimapu ve vieweru.
