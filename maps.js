// Fotogrammetrické mapy z Maps Made Easy – sdílí index.html (sekce Mapy, tlačítka u modelů) a map.html.
//   id      = ID veřejné mapy (mapsmadeeasy.com/maps/public/<id>)
//   name    = český název (anglický přes slovník EN v indexu), date = datum snímkování
//   groups  = celé skupiny modelů (český název skupiny), files = jednotlivé varianty (soubor .sog)
//   bounds  = [[jih, západ], [sever, východ]] a maxz = nejvyšší zoom dlaždic, obojí z veřejné stránky mapy
//             (southWest/northEast a maxNativeZoom). Bez bounds se mapa zobrazí jako vložená stránka MME.
//   focus   = [[jih, západ], [sever, východ]] hlavního objektu – výchozí pohled mapy se na něj přiblíží (jinak celé ortofoto)
//   layers  = [{ id, label, date, bounds, maxz, elev?, shift?, files? }] – víc časových variant téže lokality (přepínač, časová osa, opona);
//             files u vrstvy = modely z té varianty, tlačítko „mapa“ otevře přímo tu verzi (map.html?v=<id>)
//   off     = u vrstvy: skrytá verze (MME, která už má náhradu z WebODM); zůstává tu i s posunem kvůli porovnání,
//             na mapě se ukáže po přidání &mme do adresy; starý odkaz ?v=<id> otevře verzi ze stejného dne
//   tiles   = u vrstvy: složka mapy ve vlastním úložišti (MAPS_TILES) nebo celá adresa, s ortho/ a dsm/ {z}/{x}/{y}.webp (XYZ) místo MME; demz = max. zoom DSM;
//             elevz = zoom výškových dlaždic elev/{z}/{x}/{y}.png (Terrarium, z dsm.tif), elev = [min, max] pro legendu
//   points  = { file, name } – CSV s body (LAT,LON,ELEV,NOTE) jako vypínatelná vrstva
//   elev    = [min, max] nadmořská výška DEM v m (min_elevation/max_elevation ze stránky mapy) pro legendu
// Mapa se na webu ukáže jen tehdy, když existuje model, ke kterému patří (mapa bez groups i files = samostatná, ukáže se vždy).
window.MME_USER = '10cabcd9d3f8449da255a96ac95059f2';
// vlastní dlaždice map (export z WebODM, WebP + Terrarium) – vrací je Worker portfolio-data z PMTiles v Cloudflare R2
// (bucket portfolio-data, klíč maps/<mapa>/<vrstva>.pmtiles; viz tiles-worker/README.md)
window.MAPS_TILES = 'https://portfolio-data.intervideopro.workers.dev/maps/';
window.MAPS = [
  // WebODM projekt 9: let hřbitov + kostel 7. 11. 2026 (RTK, vůči letu jen nad hřbitovem posun 0,00 m) a 22. 4. 2025 (Air 2S bez RTK, posun fázovou korelací, shoda ±0,2 m); MME zůstává skrytá
  { id: '45df1cb7cd784b9292ca7ad0213223df', name: 'Hřbitov a kaple Suchdol', date: '2026-11-07', groups: ['Kaple Suchdol', 'Hřbitov Suchdol'],
    bounds: [[50.142861, 14.3683147], [50.1446762, 14.3721771]], maxz: 22, focus: [[50.1434379, 14.3699746], [50.1440397, 14.3711586]],
    elev: [301.43, 330.45],
    layers: [
      { id: '45df1cb7cd784b9292ca7ad0213223df', off: true, label: 'MME', date: '2026-11-07', bounds: [[50.1431175, 14.3688174], [50.1444204, 14.3718238]], maxz: 21, elev: [286.91, 324.3] },
      { id: 'webodm-suchdol-2026-11-07', label: 'WebODM RTK', date: '2026-11-07', tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/suchdol-2026-11-07/', bounds: [[50.142861, 14.3683147], [50.1446762, 14.3721771]], maxz: 22, demz: 21, elevz: 20, elev: [301.43, 330.45] },
      { id: 'webodm-suchdol-2025-04-22', label: 'WebODM', date: '2025-04-22', shift: [-0.08, 0.36], tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/suchdol-2025-04-22/', bounds: [[50.1432461, 14.3695164], [50.1443462, 14.3718338]], maxz: 22, demz: 21, elevz: 20, elev: [211.56, 235.48] },
    ] },
  // Kaple Suchdol – jen hřbitov = WebODM projekt 9 (lety jen nad hřbitovem); reference 20 m s RTK 7. 11. 2026, 35 m RTK sedí (0,00 m), 2025 (Air 2S bez RTK) posunuto fázovou korelací
  { id: 'ae19cc0885635f6b0a6807c7c0967374', name: 'Kaple Suchdol – jen hřbitov', date: '2026-11-07', groups: ['Kaple Suchdol'],
    bounds: [[50.142916, 14.3695164], [50.1441262, 14.372263]], maxz: 22, elev: [307.8, 326.02],
    focus: [[50.1431911, 14.369688], [50.1440712, 14.3720055]],
    layers: [
      { id: 'webodm-suchdol-hrbitov-2026-11-07', label: 'WebODM RTK', date: '2026-11-07', tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/suchdol-hrbitov-2026-11-07/', bounds: [[50.1431911, 14.369688], [50.1440712, 14.3720055]], maxz: 22, demz: 21, elevz: 20, elev: [307.8, 326.02] },
      { id: 'webodm-suchdol-hrbitov35-2026-11-07', label: 'WebODM RTK 35 m', date: '2026-11-07', tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/suchdol-hrbitov35-2026-11-07/', bounds: [[50.142916, 14.3695164], [50.1441262, 14.372263]], maxz: 22, demz: 21, elevz: 20, elev: [307.55, 329.65] },
      { id: 'webodm-suchdol-hrbitov-2025-04-22', label: 'WebODM', date: '2025-04-22', shift: [-0.69, -0.48], tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/suchdol-hrbitov-2025-04-22/', bounds: [[50.1432461, 14.369688], [50.1439062, 14.3713188]], maxz: 22, demz: 21, elevz: 20, elev: [220.35, 231.15] },
    ] },
  { id: 'bdb905a21de94953ace9fd020ca048e5', name: 'Domy nad Vltavským údolím', date: '2026-11-07',
    files: ['Domy_nad_Vltavskym_udolim_2026-07-21_6-6M.sog', 'Domy_nad_Vltavskym_udolim_2026-11-07_6M_high_density.sog', 'Domy_nad_Vltavskym_udolim_2026-11-07_4-5M.sog', 'Domy_nad_Vltavskym_udolim_2026-11-07_2M_low_dendisty.sog',
            'Domy_nad_Vltavskym_udolim_4,9M_SH1_30k-iter.sog',
            'Domy_nad_Vltavskym_udolim_LowDensity_1,0M_SH1_30k-iter.sog'],
    bounds: [[50.1295740, 14.3824494], [50.1311612, 14.3848436]], maxz: 23, focus: [[50.1300221, 14.3828447], [50.1309558, 14.3846168]],
    elev: [304.84, 327.34],
    // časové varianty; červencová WebODM přepočtená s 11 vlícovacími body z Emlidu (12. 12. 2026, bez posunu, kontrolní body ±3 cm); MME verze 21. 7. srovnaná fázovou korelací; files u vrstvy = modely z daného snímkování (tlačítko mapa otevře tu verzi)
    layers: [
      { id: 'bdb905a21de94953ace9fd020ca048e5', off: true, label: 'MME', date: '2026-11-07', bounds: [[50.1295740, 14.3824494], [50.1311612, 14.3848436]], maxz: 23, elev: [304.84, 327.34] },
      { id: 'webodm-domy-2026-11-07', label: 'WebODM', date: '2026-11-07', files: ['Domy_nad_Vltavskym_udolim_4,9M_SH1_30k-iter.sog', 'Domy_nad_Vltavskym_udolim_LowDensity_1,0M_SH1_30k-iter.sog', 'Domy_nad_Vltavskym_udolim_2026-11-07_6M_high_density.sog', 'Domy_nad_Vltavskym_udolim_2026-11-07_4-5M.sog', 'Domy_nad_Vltavskym_udolim_2026-11-07_2M_low_dendisty.sog'], tiles: 'domy-2026-11-07/', bounds: [[50.1292174, 14.3819618], [50.1314183, 14.3855667]], maxz: 23, demz: 21, elevz: 20, elev: [302.84, 331.69] },
      { id: '7193cba2b89e47c68a708e2190ae858d', off: true, label: 'MME', date: '2026-07-21', shift: [-0.92, -2.00], bounds: [[50.1295475, 14.3823980], [50.1311323, 14.3851059]], maxz: 21, elev: [304.78, 331.64] },
      // WebODM projekt 3 (M3E PPK, 216 fotek, GSD 1,3 cm); proti WebODM 7. 11. posun 0,00/0,01 m (95 z 96 bloků) – bez shift
      { id: 'webodm-domy-2026-09-03', label: 'WebODM PPK', date: '2026-09-03', tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/domy-2026-09-03/', bounds: [[50.1292174, 14.381876], [50.1314733, 14.3859959]], maxz: 22, demz: 21, elevz: 20, elev: [302.87, 332.69] },
      // WebODM projekt 3 (81 fotek, GSD 1,8 cm); posun změřen proti WebODM 7. 11. (93 bloků, ±0,1 m)
      { id: 'webodm-domy-2026-07-21', label: 'WebODM', date: '2026-07-21', tiles: 'domy-2026-07-21/', bounds: [[50.1284471, 14.3817043], [50.1315283, 14.38694]], maxz: 22, demz: 21, elevz: 20, elev: [296.2, 332.92], files: ['Domy_nad_Vltavskym_udolim_2026-07-21_6-6M.sog'] },
    ] },
  { id: 'e78b94481c674eccaa7dfe36e43a0d92', name: 'Stavba školy', date: '2026-12-12', files: ['Stavba_Skola12_3D_4,8M_SH1_30k-iter.sog', 'Stavba_Skola12_3D_LowDensity_0,8M_SH1_30k-iter.sog', 'Stavba_Skola_4,0M_SH1_30k-iter.sog', 'Stavba_Skola_LowDensity_0,8M_SH1_30k-iter.sog', 'Stavba_Skola06_3D_5,4M_SH1_30k-iter.sog', 'Stavba_Skola06_3D_LowDensity_1,0M_SH1_15k-iter.sog', 'Stavba_Skola04_3D_5,2M_SH1_30k-iter.sog', 'Stavba_Skola04_3D_LowDensity_0,9M_SH1_15k-iter.sog', 'Stavba_Skola01_3D_5,5M_SH1_30k-iter.sog', 'Stavba_Skola01_3D_LowDensity_0,9M_SH1_15k-iter.sog', 'Stavba_Skola05_3D_LowDensity_0,9M_SH1_15k-iter.sog', 'Stavba_Skola03_3D_5,5M_SH1_30k-iter.sog', 'Stavba_Skola03_3D_LowDensity_0,9M_SH1_15k-iter.sog', 'Stavba_Skola05_3D_5,3M_SH1_30k-iter.sog'],
    bounds: [[50.1786571, 14.4164658], [50.1810755, 14.4189548]], maxz: 22, focus: [[50.1792599, 14.4170377], [50.1807019, 14.4184234]],
    elev: [318.13, 340.96],
    // shift = [východ, sever] v m na referenci WebODM RTK 17. 10. 2026 (SKOLA 11, RtkFlag 50). Konsenzus fázové korelace, SIFT
    //   a stabilních bodů mimo staveniště, ověřeno šachovnicí: 2026 a MME ±0,3 m, lety 2025 (Air 2S bez RTK) ±0,5–1 m; od 14. 12. 2026 jsou verze WebODM bez RTK narovnané (společné vyrovnání, ±0,1 m) a posun nemají
    layers: [
      { id: 'webodm-skola-2026-12-12', label: 'WebODM RTK', date: '2026-12-12', files: ['Stavba_Skola12_3D_4,8M_SH1_30k-iter.sog', 'Stavba_Skola12_3D_LowDensity_0,8M_SH1_30k-iter.sog'], tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/skola-2026-12-12/', bounds: [[50.1786571, 14.4164658], [50.1810755, 14.4189548]], maxz: 22, demz: 21, elevz: 20, elev: [318.13, 340.96] }, // SKOLA 12 RTK, se SKOLA 11 se shoduje na 2 cm
      { id: 'e78b94481c674eccaa7dfe36e43a0d92', off: true, label: 'MME', date: '2026-10-17', shift: [0.08, 0.08], bounds: [[50.1789499, 14.4168345], [50.1809110, 14.4185671]], maxz: 22, elev: [315.07, 338.91] },
      { id: 'webodm-skola-2026-10-17', label: 'WebODM RTK', date: '2026-10-17', tiles: 'skola-2026-10-17/', bounds: [[50.1786571, 14.4164658], [50.1811304, 14.4192982]], maxz: 22, demz: 21, elevz: 20, elev: [317.89, 344.27] },
      { id: 'webodm-skola-2026-08-29', label: 'WebODM', date: '2026-08-29', files: ['Stavba_Skola_4,0M_SH1_30k-iter.sog', 'Stavba_Skola_LowDensity_0,8M_SH1_30k-iter.sog'], tiles: 'skola-2026-08-29/', bounds: [[50.1786571, 14.4164658], [50.1811304, 14.4194698]], maxz: 22, demz: 21, elevz: 20, elev: [320.82, 346.12] }, // narovnaná (14. 12. 2026)
      { id: 'webodm-skola-2025-08-10', label: 'WebODM', date: '2025-08-10', files: ['Stavba_Skola06_3D_5,4M_SH1_30k-iter.sog', 'Stavba_Skola06_3D_LowDensity_1,0M_SH1_15k-iter.sog'], tiles: 'skola-2025-08-10/', bounds: [[50.178767, 14.4162941], [50.1811854, 14.4194698]], maxz: 22, demz: 21, elevz: 20, elev: [156.2, 185.18] }, // narovnaná (14. 12. 2026)
      { id: 'webodm-skola-2025-07-05', label: 'WebODM', date: '2025-07-05', files: ['Stavba_Skola05_3D_LowDensity_0,9M_SH1_15k-iter.sog', 'Stavba_Skola05_3D_5,3M_SH1_30k-iter.sog'], tiles: 'skola-2025-07-05/', bounds: [[50.178767, 14.4162083], [50.1811854, 14.4194698]], maxz: 22, demz: 21, elevz: 20, elev: [254.8, 294.89] }, // narovnaná (14. 12. 2026)
      { id: 'webodm-skola-2025-06-14', label: 'WebODM', date: '2025-06-14', files: ['Stavba_Skola04_3D_5,2M_SH1_30k-iter.sog', 'Stavba_Skola04_3D_LowDensity_0,9M_SH1_15k-iter.sog'], tiles: 'skola-2025-06-14/', bounds: [[50.178712, 14.4163799], [50.1811304, 14.419384]], maxz: 22, demz: 21, elevz: 20, elev: [198.14, 232.11] }, // narovnaná (14. 12. 2026)
      { id: 'webodm-skola-2025-06-07', label: 'WebODM', date: '2025-06-07', files: ['Stavba_Skola03_3D_5,5M_SH1_30k-iter.sog', 'Stavba_Skola03_3D_LowDensity_0,9M_SH1_15k-iter.sog'], tiles: 'skola-2025-06-07/', bounds: [[50.178767, 14.4162941], [50.1811304, 14.4194698]], maxz: 22, demz: 21, elevz: 20, elev: [250.26, 273.59] }, // narovnaná (14. 12. 2026)
      { id: 'webodm-skola-2025-05-31', label: 'WebODM', date: '2025-05-31', tiles: 'skola-2025-05-31/', bounds: [[50.178767, 14.4162083], [50.1811854, 14.419384]], maxz: 22, demz: 21, elevz: 20, elev: [199.2, 241.88] }, // narovnaná (14. 12. 2026)
      { id: 'webodm-skola-2025-05-24', label: 'WebODM', date: '2025-05-24', files: ['Stavba_Skola01_3D_5,5M_SH1_30k-iter.sog', 'Stavba_Skola01_3D_LowDensity_0,9M_SH1_15k-iter.sog'], tiles: 'skola-2025-05-24/', bounds: [[50.178767, 14.4163799], [50.1811304, 14.419384]], maxz: 22, demz: 21, elevz: 20, elev: [225.69, 263.84] }, // narovnaná (14. 12. 2026)
    ] },
  // shift = [východ, sever] v m: posun verze na referenci (Stavba 12 RTK). 11 RTK změřená fázovou korelací ortofot (±0,1 m);
  //   loňské verze podle kanalizačních šachet (uživatelova čára v 12 RTK) a vzájemně navázané 06↔05↔02 – zbytková chyba
  //   až ~0,5 m (bez RTK je i mírné natočení, to posun neopraví). Vrstvy WebODM označené „narovnaná“ jsou od 14. 12. 2026 převzorkované na 12 RTK (afinní vyrovnání, ±5 cm) a posun nemají.
  // RTK v názvu = snímkování dronem s RTK (2026); verze z 2025 jiný dron bez RTK → výšky o ~55 m jinde, nesrovnávat
  // jedna lokalita, víc snímkování: layers = verze mapy (přepínač vrstev), první = výchozí; bounds/elev celé mapy = výchozí verze
  { id: '828fc4cd71794d6c8a243f5caae8e67f', name: 'Stavba Klecany', date: '2026-12-12', files: ['Stavba_Klecany13_3D_5,7M_SH1_30k-iter.sog', 'Stavba_Klecany13_3D_LowDensity_1,0M_SH1_30k-iter.sog', 'Stavba_Klecany11_4,2M_SH1_30k-iter.sog', 'Stavba_Klecany11_LowDensity_0,8M_SH1_30k-iter.sog'],
    bounds: [[50.1766783, 14.419384], [50.1793166, 14.4225597]], maxz: 22, elev: [316.28, 338.31],
    focus: [[50.177397, 14.4204816], [50.1781885, 14.4217175]], // střed domů (ne všechny)
    points: { file: 'Klecany_kanaly_12RTK.csv', name: 'Šachty (12 RTK)' }, // kontrolní body: CSV LAT,LON,ELEV,NOTE
    layers: [
      // Stavba 13 RTK (12. 12. 2026): s 12 RTK se shoduje na 2 cm (šachty, fázová korelace), bez posunu
      { id: 'webodm-klecany-2026-12-12', label: 'WebODM RTK', date: '2026-12-12', files: ['Stavba_Klecany13_3D_5,7M_SH1_30k-iter.sog', 'Stavba_Klecany13_3D_LowDensity_1,0M_SH1_30k-iter.sog'], tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/klecany-2026-12-12/', bounds: [[50.1766783, 14.419384], [50.1793166, 14.4225597]], maxz: 22, demz: 21, elevz: 20, elev: [316.28, 338.31] },
      { id: '828fc4cd71794d6c8a243f5caae8e67f', off: true, label: 'Stavba 12 RTK', date: '2026-10-17', bounds: [[50.1769243, 14.4198173], [50.1791112, 14.4222498]], maxz: 22, elev: [313.67, 335.3] },
      // WebODM projekt 4: posuny = střed stavby z prokládání bloků proti 12 RTK; 12 RTK má i nejpodrobnější dlaždice z23
      { id: 'webodm-klecany-2026-10-17', label: 'WebODM RTK', date: '2026-10-17', tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/klecany-2026-10-17/', bounds: [[50.1766783, 14.419384], [50.1793166, 14.4226456]], maxz: 23, demz: 23, elevz: 20, elev: [309.53, 338.77] },
      { id: '24805fabe0504fbe9fdd3b363d4aa432', off: true, label: 'Stavba 11 RTK', date: '2026-08-29', shift: [-0.64, -0.77], bounds: [[50.1769295, 14.4199130], [50.1791104, 14.4222088]], maxz: 22, elev: [317.46, 339.55] },
      { id: 'webodm-klecany-2026-08-29', label: 'WebODM', date: '2026-08-29', files: ['Stavba_Klecany11_4,2M_SH1_30k-iter.sog', 'Stavba_Klecany11_LowDensity_0,8M_SH1_30k-iter.sog'], tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/klecany-2026-08-29/', bounds: [[50.1766233, 14.419384], [50.1793716, 14.4227314]], maxz: 22, demz: 21, elevz: 20, elev: [312.06, 341.23] }, // narovnaná (14. 12. 2026)
      // WebODM projekt 4 „STAVBA Klecany 07“ (Air 2S, 216 fotek); posun přímo na 12 RTK (15 bloků, ±0,1 m)
      { id: 'webodm-klecany-2025-08-10', label: 'WebODM', date: '2025-08-10', tiles: 'klecany-2025-08-10/', bounds: [[50.1766783, 14.4194698], [50.1792617, 14.4226456]], maxz: 22, demz: 21, elevz: 20, elev: [153.93, 175.9] }, // narovnaná (14. 12. 2026)
      // 06 = verze před referencováním v MME (referencovaná 7c8c… byla pokřivená, vyřazena)
      { id: '37406330b89249d88671d44e93477762', off: true, label: 'Stavba 06', date: '2025-07-05', shift: [-2.27, -0.79], bounds: [[50.1768727, 14.4198888], [50.1791739, 14.4223191]], maxz: 22 },
      { id: 'webodm-klecany-2025-07-05', label: 'WebODM', date: '2025-07-05', tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/klecany-2025-07-05/', bounds: [[50.1767332, 14.4194698], [50.1792067, 14.4227314]], maxz: 22, demz: 21, elevz: 20, elev: [249.16, 274.14] }, // narovnaná (14. 12. 2026)
      { id: '9ae6b9c1b29b489d9b57a2b1cebd271f', off: true, label: 'Stavba 05', date: '2025-06-14', shift: [-0.42, 1.87], bounds: [[50.1765890, 14.4194359], [50.1792529, 14.4228124]], maxz: 22, elev: [258.22, 290.38] },
      { id: 'webodm-klecany-2025-06-14', label: 'WebODM', date: '2025-06-14', tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/klecany-2025-06-14/', bounds: [[50.1766783, 14.4194698], [50.1792617, 14.4227314]], maxz: 22, demz: 21, elevz: 20, elev: [195.4, 218.61] }, // narovnaná (14. 12. 2026)
      // 04 = verze před referencováním v MME (referencovaná 95e2… byla na jihu pokřivená o ~4,5 m, vyřazena)
      { id: '00705e7b0ddc4a79a5fdd11f104b88e4', off: true, label: 'Stavba 04', date: '2025-06-07', shift: [-1.44, -0.92], bounds: [[50.1768358, 14.4198685], [50.1792716, 14.4223091]], maxz: 22, elev: [264.92, 295.31] },
      { id: 'webodm-klecany-2025-06-07', label: 'WebODM', date: '2025-06-07', tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/klecany-2025-06-07/', bounds: [[50.1766233, 14.419384], [50.1793716, 14.4227314]], maxz: 22, demz: 21, elevz: 20, elev: [261.81, 289.92] }, // narovnaná (14. 12. 2026)
      // DEM verze 03 má v MME nesmyslný rozsah – bez legendy
      { id: 'b2c347a78e51478fa43dcdedc9b126b5', off: true, label: 'Stavba 03', date: '2025-05-31', shift: [-0.36, 1.94], bounds: [[50.1770515, 14.4199977], [50.1790080, 14.4221818]], maxz: 22 },
      { id: 'webodm-klecany-2025-05-31', label: 'WebODM', date: '2025-05-31', tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/klecany-2025-05-31/', bounds: [[50.1768432, 14.4195557], [50.1792067, 14.4226456]], maxz: 22, demz: 21, elevz: 20, elev: [201.0, 223.72] }, // narovnaná (14. 12. 2026)
      { id: '8185fead2a0643bbb5efd5d8c292e6bc', off: true, label: 'Stavba 02', date: '2025-05-04', shift: [-0.29, 1.86], bounds: [[50.1768600, 14.4196716], [50.1791374, 14.4226424]], maxz: 22, elev: [259.85, 288.67] },
      { id: 'webodm-klecany-2025-05-04', label: 'WebODM', date: '2025-05-04', tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/klecany-2025-05-04/', bounds: [[50.1768981, 14.4198132], [50.1790968, 14.4226456]], maxz: 23, demz: 21, elevz: 20, elev: [283.47, 300.72] }, // narovnaná (14. 12. 2026)
      // DEM verze 01 má v MME rozsah jen 353–354 m (nejspíš bez výšek) – bez legendy
      { id: '6e016d58be974b7fac4f25ecb30bb282', off: true, label: 'Stavba 01', date: '2025-04-20', shift: [-5.30, -2.20], bounds: [[50.1770718, 14.4201867], [50.1789952, 14.4218795]], maxz: 22 },
      // let 01 je zkreslený (natočení a měřítko, na 100 m ~4 m): posun platí pro střed stavby
      { id: 'webodm-klecany-2025-04-20', label: 'WebODM', date: '2025-04-20', tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/klecany-2025-04-20/', bounds: [[50.1767882, 14.4198132], [50.1790968, 14.4221306]], maxz: 22, demz: 21, elevz: 20, elev: [316.15, 333.5] }, // přepočet s GCP (12. 12. 2026), bez posunu
    ] },
  // Stavba Bydlí = WebODM projekt 7 (lety ve stejné dny jako škola a Klecany, sousední lokalita); samostatná mapa bez 3D modelu.
  // shift = [východ, sever] v m na referenci WebODM RTK 17. 10. 2026 (RtkFlag 50); fázová korelace (align_fit) a SIFT se shodují na ±0,05 m.
  //   Let 10. 8. 2025 (Mini 4 Pro, 3,5 cm) byl posunutý o ~13 m s měřítkem o 3,6 % jiným – dlaždice narovnané afinně podle SIFT (±0,2 m), bez posunu.
  { id: '210155dc6143a9283aadbf19d0dd935f', name: 'Stavba Bydlí', date: '2026-10-17',
    bounds: [[50.178822, 14.4177532], [50.1805258, 14.4241047]], maxz: 22, elev: [300.91, 347.24],
    focus: [[50.1792067, 14.4184077], [50.1800999, 14.422726]],
    layers: [
      { id: 'webodm-bydli-2026-10-17', label: 'WebODM RTK', date: '2026-10-17', tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/bydli-2026-10-17/', bounds: [[50.178822, 14.4177532], [50.1805258, 14.4241047]], maxz: 22, demz: 21, elevz: 20, elev: [300.91, 347.24] },
      { id: 'webodm-bydli-2026-08-29', label: 'WebODM', date: '2026-08-29', shift: [-1.37, -1.03], tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/bydli-2026-08-29/', bounds: [[50.178822, 14.4177532], [50.1804709, 14.4241905]], maxz: 22, demz: 21, elevz: 20, elev: [318.84, 351.79] },
      { id: 'webodm-bydli-2025-08-10', label: 'WebODM', date: '2025-08-10', tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/bydli-2025-08-10/', bounds: [[50.1784372, 14.4171524], [50.1805258, 14.4240189]], maxz: 21, demz: 20, elevz: 20, elev: [181.6, 209.42] }, // narovnaná (14. 12. 2026)
      { id: 'webodm-bydli-2025-07-05', label: 'WebODM', date: '2025-07-05', shift: [-2.05, -1.09], tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/bydli-2025-07-05/', bounds: [[50.178822, 14.4178391], [50.1804709, 14.4238472]], maxz: 22, demz: 21, elevz: 20, elev: [258.86, 283.66] },
    ] },
  // Deponie Horoměřice = WebODM projekt 8; reference let s RTK 22. 11. 2026, let 29. 7. 2026 (bez RTK) posunut podle fázové korelace a SIFT (shoda 1 cm, měřítko 0,2 %)
  { id: '65d352062f8f01ac529a58f91e7af126', name: 'Deponie Horoměřice', date: '2026-11-22', files: ['Hromady_Horomerice_4,5M_SH1_30k-iter.sog', 'Hromady_Horomerice_LowDensity_0,9M_SH1_30k-iter.sog'],
    bounds: [[50.1252006, 14.3299484], [50.1274016, 14.3341541]], maxz: 22, elev: [370.17, 394.42],
    focus: [[50.1257302, 14.3308121], [50.1268995, 14.3334943]],
    layers: [
      { id: 'webodm-horomerice-2026-11-22', label: 'WebODM RTK', date: '2026-11-22', tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/horomerice-2026-11-22/', bounds: [[50.1252006, 14.3299484], [50.1274016, 14.3341541]], maxz: 22, demz: 21, elevz: 20, elev: [370.17, 394.42] },
      { id: 'webodm-horomerice-2026-07-29', label: 'WebODM', date: '2026-07-29', shift: [-0.43, -1.07], tiles: 'https://portfolio-data.intervideopro.workers.dev/maps/horomerice-2026-07-29/', bounds: [[50.1252006, 14.3299484], [50.1274567, 14.3341541]], maxz: 22, demz: 21, elevz: 20, elev: [367.03, 392.32] },
    ] },
  { id: '6f4aca40033446a3becee834b376bb07', name: 'Vestec', date: '2026-07-23', groups: ['Vestec'],
    bounds: [[49.9830646, 14.4905318], [49.9839487, 14.4913887]], maxz: 23, focus: [[49.9830958, 14.490586], [49.9838012, 14.4913799]],
    elev: [370.73, 383.31] },
];
if (!new URLSearchParams(location.search).has('mme')) window.MAPS.forEach(m => {
  const off = (m.layers || []).filter(l => l.off); if (!off.length) return;
  m.layers = m.layers.filter(l => !l.off);
  off.forEach(o => { const l = m.layers.find(x => x.date === o.date); if (l) l.alt = o.id; });
});
// dlaždice ortofota a barevné výškové mapy (DEM): bucket = poslední znak ID, schéma TMS
window.mmeTiles = (id, suffix = '') => `https://s3-us-west-1.amazonaws.com/${id.slice(-1)}-tiles.mapsmadeeasy.com/{x}/${window.MME_USER}/${id}/{z}/{x}/{y}${suffix}.png`;
// výškové datové dlaždice (1 dlaždice = 0,001° × 0,001°, výška zakódovaná v RGB) – pro odečet výšky v bodě
window.mmeElevTile = (id, lat, lng) => {
  const y = Math.ceil(lat * 1000), x = Math.floor(lng * 1000);
  return `https://s3-us-west-1.amazonaws.com/elev.mapsmadeeasy.com/${window.MME_USER}/${id}/elev/${x >= 0 ? 'E' : 'W'}${Math.abs(x)}/${y >= 0 ? 'N' : 'S'}${Math.abs(y)}.png`;
};
// barevná stupnice DEM v MME (od nejnižší po nejvyšší výšku)
window.MME_DEM_COLORS = ['b44d19', '8000ff', '0080ff', '0000ff', '6480ff', '00ffff', '00ff00', 'ffff00', 'ff8000', 'ff0000', 'ff00ff', 'ffffff'];
// barevná stupnice DSM z WebODM (změřeno z dlaždic, bez stínování)
window.ODM_DEM_COLORS = ['8a22c8', '7a3bb8', '6a55b6', '5a72ba', '527fc4', '4e95cd', '45a7cd', '40bbd0', '3acace', '36d0c0', '33cba8', '3edaa3', '4dda8f', '61e07f', '73d06a', '83c74f', '94c03c', 'bad345', 'dee145'];
