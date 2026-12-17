# portfolio-data – data portfolia z Cloudflare R2

Worker `portfolio-data` servíruje data portfolia/splatového webu z R2 bucketu `portfolio-data` (jurisdikce EU),
jeden bucket na zákazníka.

- Mapy: `/maps/<mapa>/<vrstva>/{z}/{x}/{y}.webp|png` ze souborů `maps/<mapa>/<vrstva>.pmtiles`
  (bez dřívějšího dělení na GitHub repa maps/maps02 – názvy map musí být jedinečné, převodní skript kolizi odmítne).
- Splaty: později `splats/<soubor>.sog` pod `/splats/`.

- Převod složky dlaždic na PMTiles: `tools/tiles2pmtiles.py` (ověření: `tools/verify_pmtiles.py`)
- Nahrání: `npx wrangler r2 object put portfolio-data/<klíč> --file <soubor> --jurisdiction eu --remote`
- Nasazení: `npm install` a `npx wrangler deploy`

Knihovna: pmtiles 4.5.0 (BSD-3-Clause, Protomaps). Formát PMTiles je otevřený, soubory jdou servírovat
z čehokoli s HTTP Range (S3, nginx, `pmtiles serve`).
