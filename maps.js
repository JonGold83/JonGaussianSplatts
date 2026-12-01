// Fotogrammetrické mapy z Maps Made Easy – sdílí index.html (sekce Mapy, tlačítka u modelů) a map.html.
//   id      = ID veřejné mapy (mapsmadeeasy.com/maps/public/<id>)
//   name    = český název (anglický přes slovník EN v indexu), date = datum snímkování
//   groups  = celé skupiny modelů (český název skupiny), files = jednotlivé varianty (soubor .sog)
//   bounds  = [[jih, západ], [sever, východ]] a maxz = nejvyšší zoom dlaždic, obojí z veřejné stránky mapy
//             (southWest/northEast a maxNativeZoom). Bez bounds se mapa zobrazí jako vložená stránka MME.
//   focus   = [[jih, západ], [sever, východ]] hlavního objektu – výchozí pohled mapy se na něj přiblíží (jinak celé ortofoto)
//   points  = { file, name } – CSV s body (LAT,LON,ELEV,NOTE) jako vypínatelná vrstva
//   elev    = [min, max] nadmořská výška DEM v m (min_elevation/max_elevation ze stránky mapy) pro legendu
// Mapa se na webu ukáže jen tehdy, když existuje model, ke kterému patří.
window.MME_USER = '10cabcd9d3f8449da255a96ac95059f2';
window.MAPS = [
  { id: '45df1cb7cd784b9292ca7ad0213223df', name: 'Hřbitov a kaple Suchdol', date: '2026-11-07', groups: ['Kaple Suchdol', 'Hřbitov Suchdol'],
    bounds: [[50.1431175, 14.3688174], [50.1444204, 14.3718238]], maxz: 21, focus: [[50.1434379, 14.3699746], [50.1440397, 14.3711586]],
    elev: [286.91, 324.3] },
  { id: 'bdb905a21de94953ace9fd020ca048e5', name: 'Domy nad Vltavským údolím', date: '2026-11-07',
    files: ['Domy_nad_Vltavskym_udolim_2026-11-07_6M_high_density.sog', 'Domy_nad_Vltavskym_udolim_2026-11-07_4-5M.sog', 'Domy_nad_Vltavskym_udolim_2026-11-07_2M_low_dendisty.sog',
            'Domy_nad_Vltavskym_udolim_4,9M_SH1_30k-iter.sog',
            'Domy_nad_Vltavskym_udolim_LowDensity_1,0M_SH1_30k-iter.sog'],
    bounds: [[50.1295740, 14.3824494], [50.1311612, 14.3848436]], maxz: 23, focus: [[50.1300221, 14.3828447], [50.1309558, 14.3846168]],
    elev: [304.84, 327.34] },
  { id: '7193cba2b89e47c68a708e2190ae858d', name: 'Domy nad Vltavským údolím', date: '2026-07-21', files: ['Domy_nad_Vltavskym_udolim_2026-07-21_6-6M.sog'],
    bounds: [[50.1295475, 14.3823980], [50.1311323, 14.3851059]], maxz: 21, focus: [[50.1300085, 14.382878], [50.1309578, 14.3845288]],
    elev: [304.78, 331.64] },
  { id: 'e78b94481c674eccaa7dfe36e43a0d92', name: 'Stavba školy', date: '2026-10-17', files: ['Stavba_Skola_4,0M_SH1_30k-iter.sog', 'Stavba_Skola_LowDensity_0,8M_SH1_30k-iter.sog'],
    bounds: [[50.1789499, 14.4168345], [50.1809110, 14.4185671]], maxz: 22, focus: [[50.1792599, 14.4170377], [50.1807019, 14.4184234]],
    elev: [315.07, 338.91] },
  // shift = [východ, sever] v m: posun verze na referenci (Stavba 12 RTK). 11 RTK změřená fázovou korelací ortofot (±0,1 m);
  //   loňské verze podle kanalizačních šachet (uživatelova čára v 12 RTK) a vzájemně navázané 06↔05↔02 – zbytková chyba
  //   až ~0,5 m (bez RTK je i mírné natočení, to posun neopraví). Po přepočtu map s vlícovacími body smazat.
  // RTK v názvu = snímkování dronem s RTK (2026); verze z 2025 jiný dron bez RTK → výšky o ~55 m jinde, nesrovnávat
  // jedna lokalita, víc snímkování: layers = verze mapy (přepínač vrstev), první = výchozí; bounds/elev celé mapy = výchozí verze
  { id: '828fc4cd71794d6c8a243f5caae8e67f', name: 'Stavba Klecany', date: '2026-10-17', files: ['Stavba_Klecany11_4,2M_SH1_30k-iter.sog', 'Stavba_Klecany11_LowDensity_0,8M_SH1_30k-iter.sog'],
    bounds: [[50.1769243, 14.4198173], [50.1791112, 14.4222498]], maxz: 22, elev: [313.67, 335.3],
    focus: [[50.177397, 14.4204816], [50.1781885, 14.4217175]], // střed domů (ne všechny)
    points: { file: 'Klecany_kanaly_12RTK.csv', name: 'Šachty (12 RTK)' }, // kontrolní body: CSV LAT,LON,ELEV,NOTE
    layers: [
      { id: '828fc4cd71794d6c8a243f5caae8e67f', label: 'Stavba 12 RTK', date: '2026-10-17', bounds: [[50.1769243, 14.4198173], [50.1791112, 14.4222498]], maxz: 22, elev: [313.67, 335.3] },
      { id: '24805fabe0504fbe9fdd3b363d4aa432', label: 'Stavba 11 RTK', date: '2026-08-29', shift: [-0.64, -0.77], bounds: [[50.1769295, 14.4199130], [50.1791104, 14.4222088]], maxz: 22, elev: [317.46, 339.55] },
      // DEM verze 06 má v MME nesmyslný rozsah (−3309 až 25099 m) – bez legendy
      { id: '7c8c2ce93b9a4c9a811f808dff281941', label: 'Stavba 06', date: '2025-07-05', shift: [-0.21, 1.89], bounds: [[50.1768340, 14.4198238], [50.1791719, 14.4223389]], maxz: 22 },
      { id: '9ae6b9c1b29b489d9b57a2b1cebd271f', label: 'Stavba 05', date: '2025-06-14', shift: [-0.42, 1.87], bounds: [[50.1765890, 14.4194359], [50.1792529, 14.4228124]], maxz: 22, elev: [258.22, 290.38] },
      { id: '8185fead2a0643bbb5efd5d8c292e6bc', label: 'Stavba 02', date: '2025-05-04', shift: [-0.29, 1.86], bounds: [[50.1768600, 14.4196716], [50.1791374, 14.4226424]], maxz: 22, elev: [259.85, 288.67] },
    ] },
  { id: '6f4aca40033446a3becee834b376bb07', name: 'Vestec', date: '2026-07-23', groups: ['Vestec'],
    bounds: [[49.9830646, 14.4905318], [49.9839487, 14.4913887]], maxz: 23, focus: [[49.9830958, 14.490586], [49.9838012, 14.4913799]],
    elev: [370.73, 383.31] },
];
// dlaždice ortofota a barevné výškové mapy (DEM): bucket = poslední znak ID, schéma TMS
window.mmeTiles = (id, suffix = '') => `https://s3-us-west-1.amazonaws.com/${id.slice(-1)}-tiles.mapsmadeeasy.com/{x}/${window.MME_USER}/${id}/{z}/{x}/{y}${suffix}.png`;
// výškové datové dlaždice (1 dlaždice = 0,001° × 0,001°, výška zakódovaná v RGB) – pro odečet výšky v bodě
window.mmeElevTile = (id, lat, lng) => {
  const y = Math.ceil(lat * 1000), x = Math.floor(lng * 1000);
  return `https://s3-us-west-1.amazonaws.com/elev.mapsmadeeasy.com/${window.MME_USER}/${id}/elev/${x >= 0 ? 'E' : 'W'}${Math.abs(x)}/${y >= 0 ? 'N' : 'S'}${Math.abs(y)}.png`;
};
// barevná stupnice DEM v MME (od nejnižší po nejvyšší výšku)
window.MME_DEM_COLORS = ['b44d19', '8000ff', '0080ff', '0000ff', '6480ff', '00ffff', '00ff00', 'ffff00', 'ff8000', 'ff0000', 'ff00ff', 'ffffff'];
