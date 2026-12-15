// Okno s návodem: jak měřit a anotovat v mapě (2D) a v 3D modelu. Načítá ho viewer-topbar.js až po kliknutí na „Jak měřit“,
// otevírá se jako window.jgsHelp.open({ lang, mode }) – mode: '2d' (mapa) | '3d' (viewer splatů).
// Ilustrace jsou vložené SVG (žádné obrázky navíc), ikony nástrojů jsou stejné jako v mapě a ve vieweru.
(() => {
  if (window.jgsHelp) return;

  // ---------- ikony nástrojů (shodné s map.html a viewer-measure.js / viewer-nav.js) ----------
  const ic = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const ICON = {
    line: ic('<path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>'),
    area: ic('<path d="M4 7 12 3l8 5-2 11H6z"/><circle cx="4" cy="7" r="1.6" fill="currentColor"/><circle cx="12" cy="3" r="1.6" fill="currentColor"/><circle cx="20" cy="8" r="1.6" fill="currentColor"/><circle cx="18" cy="19" r="1.6" fill="currentColor"/><circle cx="6" cy="19" r="1.6" fill="currentColor"/>'),
    volume: ic('<path d="M2 19h20"/><path d="M4 19c2-6 5-11 8-11s6 5 8 11"/><path d="M9 13h6"/>'),
    note: ic('<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><path d="M9 10h6M12 7v6"/>'),
    edit: ic('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>'),
    remove: ic('<path d="M18 6 6 18M6 6l12 12"/>'),
    clear: ic('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
    export: ic('<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>'),
    import: ic('<path d="M12 15V3M7 8l5-5 5 5"/><path d="M4 17v3h16v-3"/>'),
    compare: ic('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 2v20"/><path d="m8 10-2 2 2 2M16 10l2 2-2 2"/>'),
    timeline: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>'),
    png: ic('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
    north: ic('<circle cx="12" cy="12" r="9"/><path d="m12 5 3 7h-6z" fill="currentColor"/>'),
    minimap: ic('<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>'),
    link: ic('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    height: ic('<path d="M3 20 9 9l4 6 3-4 5 9z"/><path d="M16 4v4M14 6h4"/>'),
    coords: ic('<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>'),
    help: ic('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.5-1.2 1-1.2 1.9"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>'),
  };

  // ---------- ilustrace (SVG 180×110) ----------
  const OR = '#ffaf50', BL = '#4da3ff', GR = '#7bd88f', PK = '#ff6b8a', TX = '#e6e3e0', MU = '#8a8f96';
  const svg = (inner, bg = true) => `<svg class="il" viewBox="0 0 180 110" role="img" aria-hidden="true">${bg ? '<rect width="180" height="110" fill="#14171a"/>' : ''}${inner}</svg>`;
  const topo = `<g fill="none" stroke="#1f252b" stroke-width="1.2"><path d="M-5 30c40-14 70 10 110-2s60-12 80-4"/><path d="M-5 62c40-16 62 12 104 2s64-14 86-6"/><path d="M-5 92c36-12 70 8 108-2s60-8 80-4"/></g>`;
  const dot = (x, y, c) => `<circle cx="${x}" cy="${y}" r="4" fill="#0e0f11" stroke="${c}" stroke-width="2"/>`;
  const pill = (x, y, w, t, c = TX) => `<rect x="${x}" y="${y}" width="${w}" height="17" rx="6" fill="#0e0f11" stroke="#2a2d32"/><text x="${x + w / 2}" y="${y + 12}" text-anchor="middle" font-size="10.5" font-weight="600" fill="${c}" font-family="system-ui,sans-serif">${t}</text>`;
  const txt = (x, y, t, o = '') => `<text x="${x}" y="${y}" font-size="9" fill="${MU}" font-family="system-ui,sans-serif" ${o}>${t}</text>`;
  const ILL = {
    line: l => svg(`${topo}<polyline points="24,84 68,52 112,68 156,28" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><polyline points="24,84 68,52 112,68 156,28" fill="none" stroke="${OR}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>${[[24, 84], [68, 52], [112, 68], [156, 28]].map(p => dot(...p, OR)).join('')}${pill(86, 36, 52, l.n1, OR)}`),
    profile: l => svg(`<path d="M12 18v70h156" fill="none" stroke="#3a3f46" stroke-width="1.2"/><path d="M12 88 12 66C34 62 46 40 70 44s40 24 62 12 28-28 36-34V88z" fill="${OR}" fill-opacity=".16"/><path d="M12 66C34 62 46 40 70 44s40 24 62 12 28-28 36-34" fill="none" stroke="${OR}" stroke-width="2.4" stroke-linejoin="round"/>${txt(14, 100, l.start)}${txt(166, 100, l.end, 'text-anchor="end"')}${txt(16, 14, l.hmax)}`),
    area: l => svg(`${topo}<polygon points="30,72 52,28 120,20 158,58 108,94" fill="${BL}" fill-opacity=".2" stroke="${BL}" stroke-width="2.4" stroke-linejoin="round"/>${[[30, 72], [52, 28], [120, 20], [158, 58], [108, 94]].map(p => dot(...p, BL)).join('')}${pill(64, 46, 62, l.a1, BL)}${txt(66, 76, l.perim)}`),
    volume: l => svg(`<path d="M0 62H48L62 84H92L106 62H128Q146 18 168 62H180V110H0Z" fill="#1b1f24"/><path d="M104 62H128Q146 18 168 62z" fill="${GR}" fill-opacity=".32"/><path d="M48 62 62 84H92L106 62z" fill="${OR}" fill-opacity=".3"/><path d="M0 62H48L62 84H92L106 62H128Q146 18 168 62H180" fill="none" stroke="#c9ced6" stroke-width="2"/><path d="M0 62H180" stroke="${TX}" stroke-width="1.4" stroke-dasharray="5 4"/>${txt(6, 56, l.base)}${pill(106, 14, 62, '▲ ' + l.up, GR)}${pill(36, 90, 62, '▼ ' + l.down, OR)}`),
    note: l => svg(`${topo}<path d="M70 82s-20-17-20-33a20 20 0 0 1 40 0c0 16-20 33-20 33z" fill="${PK}"/><circle cx="70" cy="49" r="7" fill="#0e0f11"/><rect x="98" y="34" width="68" height="34" rx="7" fill="#0e0f11" stroke="#2a2d32"/><text x="106" y="49" font-size="10" font-weight="600" fill="${TX}" font-family="system-ui,sans-serif">${l.nName}</text><text x="106" y="61" font-size="9" fill="${MU}" font-family="system-ui,sans-serif">${l.nText}</text>`),
    edit2d: l => svg(`${topo}<polygon points="30,76 58,26 130,30 124,86" fill="${BL}" fill-opacity=".18" stroke="${BL}" stroke-width="2.4" stroke-linejoin="round"/><path d="M130 30 156 18 150 74 124 86" fill="none" stroke="${MU}" stroke-width="1.4" stroke-dasharray="4 4"/>${[[30, 76], [58, 26], [124, 86]].map(p => dot(...p, BL)).join('')}<circle cx="130" cy="30" r="5.5" fill="${OR}" stroke="#0e0f11" stroke-width="2"/><path d="m137 27 12-5M146 21l3 1-1 3" fill="none" stroke="${OR}" stroke-width="1.8" stroke-linecap="round"/>${txt(24, 100, l.drag)}`),
    geojson: l => svg(`<rect x="58" y="14" width="64" height="82" rx="6" fill="#0e0f11" stroke="#2a2d32" stroke-width="1.5"/><path d="M104 14v16h18" fill="none" stroke="#2a2d32" stroke-width="1.5"/><text x="90" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="${OR}" font-family="system-ui,sans-serif">GeoJSON</text><text x="90" y="80" text-anchor="middle" font-size="8.5" fill="${MU}" font-family="system-ui,sans-serif">QGIS · CAD</text><path d="M24 40v28M16 60l8 8 8-8M156 68V40M148 48l8-8 8 8" fill="none" stroke="${OR}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`),
    dist3d: l => svg(`<path d="M10 92h160" stroke="#2a2d32" stroke-width="1.2"/><path d="M104 92V50l26-20h38v62z" fill="#1d2126" stroke="#2a2d32"/><polyline points="26,92 140,36" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="6" stroke-linecap="round"/><polyline points="26,92 140,36" fill="none" stroke="${OR}" stroke-width="2.6" stroke-linecap="round"/><path d="M26 92H140V36" fill="none" stroke="${MU}" stroke-width="1.3" stroke-dasharray="4 4"/>${dot(26, 92, OR)}${dot(140, 36, OR)}${txt(83, 104, l.hor, 'text-anchor="middle"')}${txt(134, 70, l.dh, 'text-anchor="end"')}${pill(34, 44, 64, l.len3, OR)}`),
    area3d: l => svg(`<path d="M10 98h160" stroke="#2a2d32" stroke-width="1.2"/><polygon points="34,86 112,92 152,62 76,56" fill="none" stroke="${MU}" stroke-width="1.3" stroke-dasharray="4 4"/><polygon points="34,62 112,68 152,22 76,16" fill="${BL}" fill-opacity=".22" stroke="${BL}" stroke-width="2.4" stroke-linejoin="round"/>${[[34, 62], [112, 68], [152, 22], [76, 16]].map(p => dot(...p, BL)).join('')}${pill(64, 36, 58, l.a3, BL)}${txt(118, 86, l.plan)}`),
    edit3d: l => svg(`<polyline points="22,70 66,38 120,54 160,20" fill="none" stroke="${OR}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>${dot(22, 70, OR)}${dot(66, 38, OR)}${dot(160, 20, OR)}<circle cx="120" cy="54" r="5.5" fill="${OR}" stroke="#0e0f11" stroke-width="2"/><path d="m127 60 10 9M134 60l3 9-9 1" fill="none" stroke="${OR}" stroke-width="1.8" stroke-linecap="round"/><rect x="24" y="80" width="15" height="24" rx="7.5" fill="#0e0f11" stroke="${MU}" stroke-width="1.4"/><path d="M31.5 80v10M24 90h15" stroke="${MU}" stroke-width="1.2"/><path d="M31.5 80h0a7.5 7.5 0 0 1 7.5 7.5V90h-7.5z" fill="${OR}"/>${txt(46, 95, l.rclick)}`),
    calib: l => svg(`<rect x="14" y="26" width="152" height="12" rx="3" fill="#1d2126" stroke="#2a2d32"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M${30 + i * 18} 26v${i % 2 ? 5 : 8}" stroke="${MU}"/>`).join('')}${pill(58, 46, 64, l.cal1, OR)}<path d="M90 68v10m-5-5 5 5 5-5" fill="none" stroke="${MU}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><rect x="48" y="82" width="84" height="19" rx="6" fill="#0e0f11" stroke="${OR}"/><text x="90" y="95" text-anchor="middle" font-size="10.5" font-weight="600" fill="${TX}" font-family="system-ui,sans-serif">${l.cal2}</text>`),
  };

  // ---------- texty ----------
  const T = {
    cs: {
      title: 'Jak měřit a anotovat', close: 'Zavřít', tab2d: 'Mapa (2D)', tab3d: '3D model',
      ill: { n1: '128,4 m', start: 'začátek', end: 'konec', hmax: '184,2 m', a1: '412 m²', perim: 'obvod 87 m', base: 'základna', up: '+184 m³', down: '−42 m³', nName: 'Pramen', nText: 'sjezd z cesty', drag: 'tažením posuneš bod', hor: 'vodorovně', dh: 'převýšení', len3: 'délka 12,6 m', a3: '86 m²', plan: 'půdorys', rclick: 'pravé tlačítko = smazat bod', cal1: 'naměřeno 10,12 m', cal2: 'skutečně 10,00 m' },
      kbd: l => `<p class="kb"><kbd>Enter</kbd> ${l[0]} · <kbd>Esc</kbd> ${l[1]}${l[2] ? ` · <kbd>Backspace</kbd> ${l[2]}` : ''}</p>`,
      map: {
        intro: 'Mapa je ortofoto z dronu. Měření a poznámky kreslíš přímo do mapy, výsledek se počítá okamžitě. Nástroje jsou v panelu vlevo nahoře.',
        tools: 'Nástroje v panelu',
        toolList: [['line', 'Vzdálenost – délka trasy a výškový profil'], ['area', 'Plocha – plocha a obvod'], ['volume', 'Objem – násyp a výkop (hromady, jámy)'], ['note', 'Poznámka – bod s textem'],
          ['edit', 'Upravit – posun bodů tažením'], ['remove', 'Mazání tvarů kliknutím'], ['clear', 'Smazat všechny anotace'], ['export', 'Uložit anotace (GeoJSON)'], ['import', 'Načíst anotace (GeoJSON)']],
        secs: [
          ['line', 'Vzdálenost a výškový profil', `<p>Vyber nástroj a klikej body podél trasy. Dokončíš <b>dvojklikem</b>, klávesou <b>Enter</b> nebo opětovným stiskem nástroje (na telefonu ťukni dvakrát na poslední bod). Délka se během kreslení počítá průběžně.</p>
            <p>Výsledek: <b>Délka</b> (vodorovná vzdálenost), <b>Po terénu</b> (skutečná trasa i s převýšením), <b>Převýšení</b> (rozdíl výšek začátku a konce) a graf <b>výškového profilu</b> trasy.</p>`, 'profile'],
          ['area', 'Plocha', `<p>Klikej rohy plochy a dokonči dvojklikem nebo Enterem. Zobrazí se <b>plocha</b> (m², u větších ploch hektary) a <b>obvod</b>. Je to vodorovná (půdorysná) plocha, ne plocha po svahu.</p>`],
          ['volume', 'Objem: násyp a výkop', `<p>Obkresli hromadu nebo jámu po jejím okraji, po patě. <b>Základnou</b> je rovina proložená výškami podél obvodu. Z výškového modelu (DSM) se spočítá objem <b>nad základnou</b> (násyp, hromada) a <b>pod ní</b> (výkop, jáma).</p>
            <p class="m">Je to odhad: záleží na kvalitě výškového modelu a na tom, jak rovně terén kolem leží. Obrys veď pečlivě, na vegetaci a vodě bývá výškový model nepřesný. Při neúplných datech se zobrazí pokrytí výškami.</p>`],
          ['note', 'Poznámka', `<p>Klikni na místo a napiš text. K poznámce se uloží i výška terénu v tom bodě. Poznámky přidané ve 3D modelu lokality se tu ukazují také (v okně je u nich „Přidáno ve 3D modelu“). U každého tvaru jde po kliknutí nastavit <b>název</b>, <b>poznámku</b> a <b>barvu</b>, název se zobrazí přímo v mapě.</p>`],
          ['edit2d', 'Úpravy a mazání', `<p><b>Tužka</b> zapne úpravy: body tvarů táhneš myší nebo prstem. Dalším stiskem tužky nebo klávesou <kbd>Enter</kbd> úpravy ukončíš. Kliknutím na hotový tvar otevřeš jeho okno (název, poznámka, barva, smazání). <b>Křížek</b> maže tvary kliknutím, <b>koš</b> smaže všechny anotace.</p>
            <p>Body se při kreslení přichytávají k blízkým bodům, takže na sebe tvary přesně navážou. <kbd>Esc</kbd> ukončí kreslení i úpravy.</p>
            <p><b>Seznam</b> (ikona s řádky) ukáže všechny anotace a měření na mapě: kliknutím na řádek se na prvek přesuneš, název přepíšeš rovnou v řádku, <b>×</b> prvek smaže a dvojklik otevře jeho okno.</p>`],
          ['geojson', 'Ukládání a export', `<p>Anotace se ukládají <b>v tomto prohlížeči</b> zvlášť pro každou mapu. Po obnovení stránky tu zůstanou, na jiném zařízení ale ne.</p>
            <p>Pro zálohu a sdílení je šipka dolů, která uloží <b>GeoJSON</b> (otevře ho QGIS, ArcGIS i CAD s importem). Šipkou nahoru ho načteš zpět, můžeš tak nahrát i vlastní vrstvu.</p>`],
        ],
        more: 'Co se ještě hodí', moreList: [
          ['height', '<b>Výška terénu</b> pod kurzorem (po klepnutí na telefonu) je vpravo dole.'],
          ['coords', '<b>Souřadnice</b> WGS 84 a S-JTSK pod kurzorem jsou vlevo dole.'],
          ['timeline compare', 'U lokalit s více snímkováními je <b>časová osa</b> a <b>porovnání oponou</b>. Po přepnutí verze se výšky a výsledky měření přepočítají podle zvolené verze.'],
          ['png', 'Tlačítko s fotoaparátem uloží aktuální výřez mapy i s anotacemi jako <b>PNG</b>.'],
        ],
      },
      d3: {
        intro: 'V 3D modelu se měří přímo na povrchu splatu. Body se přichytávají k povrchu, takže neklikáš do prázdna. Panel <b>Anotace a měření</b> je vlevo nahoře.',
        secs: [
          ['mock', 'Jak začít', `<p>Klikni na <b>Anotace a měření</b> a vyber <b>Anotace</b>, <b>Délka</b> nebo <b>Plocha</b>. Tažení myší nebo prstem dál otáčí pohledem, <b>klik (ťuknutí)</b> přidá bod. Kolečkem nebo dvěma prsty můžeš během měření přibližovat.</p>
            <p>Měření se ukládají do seznamu v panelu. Každé má název, barvu a podrobnosti.</p>`],
          ['dist3d', 'Délka', `<p>Klikej body na povrchu modelu. Dokončíš <b>dvojklikem</b>, tlačítkem <b>Hotovo</b> nebo klávesou Enter. <b>Zpět bod</b> odebere poslední bod, <b>Zrušit</b> měření zahodí.</p>
            <p>Výsledek: <b>Délka</b> (po přímkách ve 3D), <b>Vodorovně</b> (průmět do vodorovné roviny) a <b>Převýšení</b> (rozdíl výšek prvního a posledního bodu). Hodí se na rozměry budov, výšku komínu, šířku cesty nebo vzdálenost dvou míst.</p>`],
          ['area3d', 'Plocha', `<p>Klikej rohy plochy. Uzavřeš ji dvojklikem, tlačítkem Hotovo, Enterem nebo kliknutím na první roh. Funguje i na šikmé plochy, třeba střechy.</p>
            <p>Výsledek: <b>Plocha</b> (skutečná, i šikmá), <b>Půdorys</b> (průmět do vodorovné roviny), <b>Obvod</b> a <b>Sklon</b> (0° je vodorovná plocha, 90° svislá stěna).</p>`],
          ['note', 'Anotace', `<p>Vyber <b>Anotace</b> a klikni na místo na modelu: objeví se špendlík. Napiš <b>název</b> (ukáže se nad špendlíkem) a <b>text</b>, vyber <b>barvu</b>. Špendlík posuneš tažením, anotace jsou vidět i při zavřeném panelu a klikem na špendlík anotaci otevřeš. U modelů s polohou ukazuje souřadnice WGS 84 i S-JTSK, kliknutím je zkopíruješ do schránky.</p>
            <p>U modelů s polohou se anotace zobrazí i ve <b>2D mapě</b> lokality jako poznámka na stejném místě (bez výšky), odkaz <b>Otevřít mapu</b> na ni přímo skočí. Změny názvu, textu, barvy i smazání v mapě se při dalším otevření modelu převezmou zpět. Platí v tomto prohlížeči.</p>`],
          ['edit3d', 'Úpravy, názvy a barvy', `<p>Klikem na měření v seznamu ho vybereš: zobrazí se délky jednotlivých úseků a paleta barev. <b>Název</b> přepíšeš přímo v seznamu, <b>křížek</b> měření smaže.</p>
            <p>Bod posuneš <b>tažením</b>, smažeš ho <b>pravým tlačítkem</b> myši (na dotyku dlouhým podržením). Název a barva slouží jako anotace, zobrazují se u měření přímo ve scéně.</p>`],
          ['calib', 'Přesnost a měřítko', `<p>Nejpřesnější je měření z blízka. Když je bod daleko od kamery, panel upozorní: přibliž se k bodům. U modelů vytvořených jen z kolmých snímků jsou výšky orientační.</p>
            <p>U některých modelů je měřítko odhadnuté z GPS fotek (přibližně ±2 %). Máš-li v záběru známý rozměr, změř ho, vyber měření, klikni na <b>Kalibrovat měřítko…</b> a zadej skutečnou délku. Všechna měření se přepočítají. Kalibraci vrátíš zpět odkazem <b>zrušit</b>.</p>`],
          ['geojson', 'Ukládání, export a import', `<p>Měření a anotace se ukládají <b>v tomto prohlížeči</b> zvlášť pro každý model. Tlačítko <b>Export CSV</b> uloží názvy, délky, plochy, texty anotací, barvy a souřadnice bodů: v souřadnicích modelu a u modelů s polohou i v S-JTSK s výškou Bpv a ve WGS 84 s výškou nad elipsoidem. <b>Import CSV</b> takový soubor načte zpět (třeba na jiném zařízení), prvky, které už v modelu jsou, se nezdvojí.</p>` +
            `<p>Do <b>jiného modelu s polohou</b> (jiná verze téže lokality nebo model, který se s ní překrývá) se body přenesou přes WGS 84. Anotace se přichytí na povrch modelu, měření si zachová tvar ve 3D. Co leží mimo model, se přeskočí. U modelů z běžné GPS je přenesená poloha orientační (±2–3 m), u RTK modelů na centimetry až decimetry. Modely bez polohy (rodinné domy) přenášejí jen do sebe samých. <b>Smazat vše</b> vymaže měření i anotace modelu.</p>`],
        ],
        more: 'Další nástroje vieweru', moreList: [
          ['north', '<b>Kompas</b> vpravo nahoře: kliknutím otočíš pohled k severu.'],
          ['minimap', '<b>Minimapa</b>: kde na mapě model leží (u modelů s polohou).'],
          ['link', '<b>Odkaz na pohled</b> zkopíruje adresu přesného záběru, kdo ji otevře, uvidí totéž.'],
          ['png', '<b>Fotoaparát</b> uloží aktuální pohled jako obrázek PNG.'],
          ['coords', 'U modelů s polohou se dole zobrazují <b>souřadnice</b> WGS 84 a S-JTSK pod kurzorem (na dotyku po ťuknutí).'],
        ],
        keys: ['dokončí měření', 'zruší měření', 'odebere poslední bod'],
      },
      mock: { measure: 'Měřit', line: 'Délka', area: 'Plocha', item: 'Délka 1' },
    },
    en: {
      title: 'How to measure and annotate', close: 'Close', tab2d: 'Map (2D)', tab3d: '3D model',
      ill: { n1: '128.4 m', start: 'start', end: 'end', hmax: '184.2 m', a1: '412 m²', perim: 'perimeter 87 m', base: 'base plane', up: '+184 m³', down: '−42 m³', nName: 'Spring', nText: 'track exit', drag: 'drag to move a point', hor: 'horizontal', dh: 'elevation diff.', len3: 'length 12.6 m', a3: '86 m²', plan: 'plan area', rclick: 'right-click = delete point', cal1: 'measured 10.12 m', cal2: 'true 10.00 m' },
      map: {
        intro: 'The map is a drone orthophoto. You draw measurements and notes straight onto it and results are calculated instantly. The tools are in the panel at the top left.',
        tools: 'Tools in the panel',
        toolList: [['line', 'Distance – route length and elevation profile'], ['area', 'Area – area and perimeter'], ['volume', 'Volume – fill and cut (piles, pits)'], ['note', 'Note – a point with text'],
          ['edit', 'Edit – drag points to move them'], ['remove', 'Delete shapes by clicking'], ['clear', 'Delete all annotations'], ['export', 'Save annotations (GeoJSON)'], ['import', 'Load annotations (GeoJSON)']],
        secs: [
          ['line', 'Distance and elevation profile', `<p>Pick the tool and click points along the route. Finish with a <b>double-click</b>, the <b>Enter</b> key or by pressing the tool again (on a phone, double-tap the last point). The length updates while you draw.</p>
            <p>Result: <b>Length</b> (horizontal distance), <b>Along terrain</b> (the real route including the climb), <b>Elevation difference</b> (end minus start) and an <b>elevation profile</b> graph.</p>`, 'profile'],
          ['area', 'Area', `<p>Click the corners and finish with a double-click or Enter. You get the <b>area</b> (m², hectares for large areas) and the <b>perimeter</b>. It is the horizontal (plan) area, not the area measured along a slope.</p>`],
          ['volume', 'Volume: fill and cut', `<p>Outline a pile or a pit along its edge, at the foot. The <b>base</b> is a plane fitted to the heights along the outline. From the elevation model (DSM) the tool calculates the volume <b>above the base</b> (fill, pile) and <b>below it</b> (cut, pit).</p>
            <p class="m">It is an estimate: it depends on the quality of the elevation model and on how level the surrounding ground is. Trace the outline carefully, vegetation and water are often inaccurate in a DSM. With incomplete data, the elevation coverage is shown.</p>`],
          ['note', 'Note', `<p>Click a place and type your text. The terrain height at that point is stored with the note. Notes added in the site's 3D model show up here too (their window says "Added in the 3D model"). Click any finished shape to set its <b>name</b>, <b>note</b> and <b>colour</b>; the name is shown right on the map.</p>`],
          ['edit2d', 'Editing and deleting', `<p>The <b>pencil</b> switches editing on: drag the points of a shape with the mouse or a finger. Press the pencil again or <kbd>Enter</kbd> to finish editing. Click a finished shape to open its window (name, note, colour, delete). The <b>cross</b> deletes shapes with a click, the <b>bin</b> deletes all annotations.</p>
            <p>Points snap to nearby points while drawing, so shapes join exactly. <kbd>Esc</kbd> ends drawing and editing.</p>
            <p>The <b>list</b> (icon with lines) shows all annotations and measurements on the map: click a row to move to the item, rename it right in the row, <b>×</b> deletes it and a double-click opens its window.</p>`],
          ['geojson', 'Saving and export', `<p>Annotations are stored <b>in this browser</b>, separately for each map. They stay after a reload, but not on another device.</p>
            <p>To back up or share, use the down arrow to save <b>GeoJSON</b> (opens in QGIS, ArcGIS and CAD with an import). The up arrow loads it back, so you can also bring in your own layer.</p>`],
        ],
        more: 'Also handy', moreList: [
          ['height', '<b>Terrain height</b> under the cursor (after a tap on a phone) is at the bottom right.'],
          ['coords', '<b>Coordinates</b> in WGS 84 and S-JTSK under the cursor are at the bottom left.'],
          ['timeline compare', 'Sites with several surveys have a <b>timeline</b> and a <b>swipe comparison</b>. After switching the version, heights and measurement results are recalculated from the chosen version.'],
          ['png', 'The camera button saves the current map view with its annotations as a <b>PNG</b>.'],
        ],
      },
      d3: {
        intro: 'In the 3D model you measure directly on the surface of the splat. Points snap to the surface, so you never click into empty space. The <b>Annotations & measuring</b> panel is at the top left.',
        secs: [
          ['mock', 'Getting started', `<p>Click <b>Annotations & measuring</b> and choose <b>Annotation</b>, <b>Distance</b> or <b>Area</b>. Dragging with the mouse or a finger still rotates the view, a <b>click (tap)</b> adds a point. You can zoom with the wheel or two fingers while measuring.</p>
            <p>Measurements are collected in a list in the panel. Each has a name, a colour and details.</p>`],
          ['dist3d', 'Distance', `<p>Click points on the model surface. Finish with a <b>double-click</b>, the <b>Done</b> button or Enter. <b>Undo point</b> removes the last point, <b>Cancel</b> discards the measurement.</p>
            <p>Result: <b>Length</b> (straight segments in 3D), <b>Horizontal</b> (projection onto the horizontal plane) and <b>Elevation difference</b> (last point minus first). Good for building dimensions, chimney height, road width or the distance between two places.</p>`],
          ['area3d', 'Area', `<p>Click the corners. Close the area with a double-click, Done, Enter or by clicking the first corner. It also works on sloping surfaces such as roofs.</p>
            <p>Result: <b>Area</b> (true area, also sloping), <b>Plan area</b> (projection onto the horizontal plane), <b>Perimeter</b> and <b>Slope</b> (0° is a horizontal surface, 90° a vertical wall).</p>`],
          ['note', 'Annotation', `<p>Choose <b>Annotation</b> and click a place on the model: a pin appears. Type a <b>name</b> (shown above the pin) and the <b>text</b>, pick a <b>colour</b>. Drag the pin to move it; annotations stay visible with the panel closed and clicking a pin opens it. For models with a location it shows WGS 84 and S-JTSK coordinates; click them to copy to the clipboard.</p>
            <p>For models with a location the annotation is also shown in the site's <b>2D map</b> as a note at the same place (without height); the <b>Open map</b> link jumps straight to it. Name, text and colour changes or deletion made in the map are taken over the next time the model opens. Works in this browser.</p>`],
          ['edit3d', 'Editing, names and colours', `<p>Click a measurement in the list to select it: the lengths of the individual segments and a colour palette appear. Rename it right in the list, the <b>cross</b> deletes it.</p>
            <p>Move a point by <b>dragging</b>, delete it with a <b>right-click</b> (on touch screens by a long press). The name and colour act as an annotation and are shown next to the measurement in the scene.</p>`],
          ['calib', 'Accuracy and scale', `<p>Measuring from close up is the most accurate. When a point is far from the camera, the panel tells you to zoom in. For models built from vertical photos only, heights are approximate.</p>
            <p>For some models the scale is estimated from photo GPS (about ±2 %). If a known dimension is in view, measure it, select the measurement, click <b>Calibrate scale…</b> and enter the true length. All measurements are recalculated. Undo the calibration with the <b>reset</b> link.</p>`],
          ['geojson', 'Saving, export and import', `<p>Measurements and annotations are stored <b>in this browser</b>, separately for each model. <b>Export CSV</b> saves names, lengths, areas, annotation texts, colours and point coordinates: in model coordinates and, for models with a location, also in S-JTSK with Bpv height and in WGS 84 with ellipsoidal height. <b>Import CSV</b> loads such a file back (on another device, for example); items already in the model are not duplicated.</p>` +
            `<p>Into <b>another model with a location</b> (another version of the same site, or an overlapping model) points are transferred via WGS 84. Annotations snap to the model surface, measurements keep their 3D shape. Anything outside the model is skipped. For models from standard GPS the transferred position is approximate (±2–3 m), for RTK models it is accurate to centimetres or decimetres. Models without a location (family houses) only import into themselves. <b>Delete all</b> clears the measurements and annotations of the model.</p>`],
        ],
        more: 'More viewer tools', moreList: [
          ['north', '<b>Compass</b> at the top right: click it to turn the view north.'],
          ['minimap', '<b>Mini map</b>: where the model lies on the map (for models with a location).'],
          ['link', '<b>Link to this view</b> copies the address of the exact view, whoever opens it sees the same shot.'],
          ['png', '<b>Camera</b> saves the current view as a PNG image.'],
          ['coords', 'For models with a location, <b>coordinates</b> in WGS 84 and S-JTSK are shown at the bottom under the cursor (after a tap on touch screens).'],
        ],
        keys: ['finishes the measurement', 'cancels the measurement', 'removes the last point'],
      },
      mock: { measure: 'Measure', line: 'Distance', area: 'Area', item: 'Distance 1' },
      kbd: l => `<p class="kb"><kbd>Enter</kbd> ${l[0]} · <kbd>Esc</kbd> ${l[1]}${l[2] ? ` · <kbd>Backspace</kbd> ${l[2]}` : ''}</p>`,
    },
  };

  // ---------- vzhled ----------
  const css = document.createElement('style');
  css.textContent = `
    #jgsh { position:fixed; inset:0; z-index:5000; display:flex; align-items:center; justify-content:center; padding:18px; background:rgba(0,0,0,.66); -webkit-backdrop-filter:blur(3px); backdrop-filter:blur(3px);
      font:14px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif; color:#e6e3e0; }
    #jgsh[hidden] { display:none; }
    #jgsh * { box-sizing:border-box; }
    #jgsh .card { width:min(960px,100%); max-height:100%; display:flex; flex-direction:column; background:#0e0f11; border:1px solid #2a2d32; border-radius:14px; box-shadow:0 24px 70px rgba(0,0,0,.65); overflow:hidden; }
    #jgsh .hd { display:flex; align-items:center; gap:14px; padding:12px 14px 12px 20px; border-bottom:1px solid #1f2125; flex-wrap:wrap; }
    #jgsh .hd h2 { margin:0; font-size:17px; font-weight:650; letter-spacing:-.01em; }
    #jgsh .tabs { display:flex; gap:6px; margin-left:auto; }
    #jgsh button { font:inherit; color:#e6e3e0; background:#1c1f23; border:1px solid #2a2d32; border-radius:8px; padding:6px 13px; cursor:pointer; touch-action:manipulation; }
    #jgsh button:hover { border-color:#ffaf50; color:#ffaf50; }
    #jgsh button:focus-visible { outline:2px solid #ffaf50; outline-offset:2px; }
    #jgsh .tabs button[aria-selected="true"] { background:#ffaf50; border-color:#ffaf50; color:#0e0f11; font-weight:600; }
    #jgsh .x { width:34px; height:34px; padding:0; font-size:22px; line-height:1; }
    #jgsh .bd { overflow:auto; padding:2px 20px 24px; overscroll-behavior:contain; }
    #jgsh .pn[hidden] { display:none; }
    #jgsh .lead { margin:16px 0 4px; color:#b9bec6; font-size:15px; }
    #jgsh .sec { display:grid; grid-template-columns:200px 1fr; gap:20px; padding:18px 0; border-bottom:1px solid #1a1d21; align-items:start; }
    #jgsh .sec h3 { margin:0 0 6px; font-size:15.5px; color:#fff; }
    #jgsh .sec p { margin:0 0 8px; color:#b9bec6; }
    #jgsh .sec p b { color:#e6e3e0; font-weight:600; }
    #jgsh .sec p.m { color:#8a8f96; font-size:13px; }
    #jgsh .figs { display:flex; flex-direction:column; gap:8px; }
    #jgsh svg.il { display:block; width:100%; height:auto; border:1px solid #23272c; border-radius:10px; }
    #jgsh .tools { display:grid; grid-template-columns:repeat(auto-fill,minmax(250px,1fr)); gap:8px 16px; padding:14px 0 4px; }
    #jgsh .tl { display:flex; align-items:center; gap:10px; color:#b9bec6; font-size:13.5px; }
    #jgsh .ti { flex:none; display:grid; place-items:center; width:34px; height:34px; color:#e6e3e0; background:rgba(14,15,17,.9); border:1px solid #2a2d32; border-radius:8px; }
    #jgsh .ti svg { width:19px; height:19px; }
    #jgsh .more { padding:18px 0 0; }
    #jgsh .more h3 { margin:0 0 10px; font-size:15.5px; color:#fff; }
    #jgsh .more ul { margin:0; padding:0; list-style:none; display:grid; gap:10px; }
    #jgsh .more li { display:flex; gap:12px; color:#b9bec6; align-items:center; }
    #jgsh .more li .ics { flex:none; display:flex; flex-direction:column; gap:5px; width:34px; }
    #jgsh .more li > span:last-child { min-width:0; }
    #jgsh .kb { color:#8a8f96; font-size:13px; margin-top:12px; }
    #jgsh kbd { font:12px ui-monospace,Consolas,monospace; background:#1c1f23; border:1px solid #2a2d32; border-bottom-width:2px; border-radius:5px; padding:1px 6px; color:#e6e3e0; }
    #jgsh .mock { background:#14171a; border:1px solid #23272c; border-radius:10px; padding:12px; display:flex; flex-direction:column; gap:8px; font-size:12.5px; }
    #jgsh .mock .btn { display:inline-flex; align-items:center; gap:7px; align-self:flex-start; color:#0e0f11; background:#ffaf50; border:1px solid #ffaf50; border-radius:8px; padding:5px 10px; font-weight:600; }
    #jgsh .mock .btn svg { width:16px; height:16px; }
    #jgsh .mock .row { display:flex; gap:6px; } #jgsh .mock .row span { flex:1; text-align:center; background:#1c1f23; border:1px solid #2a2d32; border-radius:8px; padding:5px 0; }
    #jgsh .mock .it { display:flex; align-items:center; gap:7px; border:1px solid #ffaf50; border-radius:8px; padding:5px 8px; }
    #jgsh .mock .it i { width:9px; height:9px; border-radius:50%; background:#ffaf50; } #jgsh .mock .it b { margin-left:auto; font-weight:600; }
    @media (max-width:680px) {
      #jgsh { padding:0; }
      #jgsh .card { border-radius:0; border:0; height:100%; max-height:100%; }
      #jgsh .hd { padding:10px 12px 10px 16px; gap:10px; }
      #jgsh .hd h2 { font-size:16px; } #jgsh .tabs { order:3; width:100%; margin-left:0; } #jgsh .tabs button { flex:1; } #jgsh .x { margin-left:auto; }
      #jgsh .bd { padding:2px 16px 28px; }
      #jgsh .sec { grid-template-columns:1fr; gap:12px; } #jgsh .figs { flex-direction:row; max-width:420px; } #jgsh .figs > * { flex:1; min-width:0; }
    }
  `;

  // ---------- sestavení ----------
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mock = M => `<div class="mock"><span class="btn">${ICON.line}${M.measure}</span><div class="row"><span>${M.line}</span><span>${M.area}</span></div><div class="it"><i></i>${M.item}<b>12,6 m</b></div></div>`;
  const secHtml = (s, X, T0) => {
    const [fig, h, body, extra] = s;
    const f = fig === 'mock' ? mock(T0.mock) : ILL[fig](T0.ill) + (extra ? ILL[extra](T0.ill) : '');
    return `<section class="sec"><div class="figs">${f}</div><div><h3>${h}</h3>${body}</div></section>`;
  };
  const panel = (X, T0, is2d) => {
    const tools = is2d ? `<div class="tools" aria-label="${esc(X.tools)}">${X.toolList.map(([k, t]) => `<div class="tl"><span class="ti">${ICON[k]}</span><span>${t}</span></div>`).join('')}</div>` : '';
    const more = `<div class="more"><h3>${X.more}</h3><ul>${X.moreList.map(([k, t]) => `<li><span class="ics">${k.split(' ').map(i => `<span class="ti">${ICON[i]}</span>`).join('')}</span><span>${t}</span></li>`).join('')}</ul>${is2d ? '' : T0.kbd(X.keys)}</div>`;
    return `<p class="lead">${X.intro}</p>${tools}${X.secs.map(s => secHtml(s, X, T0)).join('')}${more}`;
  };

  let root = null, last = null, opener = null;
  const build = lang => {
    const T0 = T[lang] || T.cs;
    root = document.createElement('div');
    root.id = 'jgsh'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'jgsh-t');
    root.innerHTML = `<div class="card"><div class="hd"><h2 id="jgsh-t">${T0.title}</h2>
      <div class="tabs" role="tablist"><button type="button" role="tab" data-m="2d">${T0.tab2d}</button><button type="button" role="tab" data-m="3d">${T0.tab3d}</button></div>
      <button type="button" class="x" aria-label="${T0.close}" title="${T0.close}">×</button></div>
      <div class="bd"><div class="pn" data-m="2d" role="tabpanel">${panel(T0.map, T0, true)}</div><div class="pn" data-m="3d" role="tabpanel">${panel(T0.d3, T0, false)}</div></div></div>`;
    document.head.appendChild(css);
    document.body.appendChild(root);
    root.addEventListener('click', e => { if (e.target === root || e.target.closest('.x')) close(); const t = e.target.closest('.tabs button'); if (t) show(t.dataset.m); });
    // psaní a kolečko v okně nesmí ovládat viewer ani mapu pod ním
    for (const t of ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'wheel', 'dblclick']) root.addEventListener(t, e => { if (t !== 'keydown') e.stopPropagation(); });
    root.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') { e.stopPropagation(); return; }
      const f = [...root.querySelectorAll('button')].filter(b => b.offsetParent);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    });
  };
  const show = mode => {
    root.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.m === mode)));
    root.querySelectorAll('.pn').forEach(p => { p.hidden = p.dataset.m !== mode; });
    root.querySelector('.bd').scrollTop = 0;
  };
  const close = () => { if (!root || root.hidden) return; root.hidden = true; try { opener && opener.focus(); } catch (e) {} };
  const open = ({ lang = 'cs', mode = '2d' } = {}) => {
    if (!root || last !== lang) { if (root) root.remove(); build(lang); last = lang; }
    opener = document.activeElement;
    show(mode === '3d' ? '3d' : '2d');
    root.hidden = false;
    root.querySelector('.tabs button[aria-selected="true"]').focus();
  };
  window.jgsHelp = { open, close, icon: ICON.help };
  window.dispatchEvent(new Event('jgs:help-ready'));
})();
