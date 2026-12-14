// Měření délek a ploch v novém vieweru (viewer2/). Samostatný soubor, kód SuperSplat Vieweru nemění:
// z createViewer() dostane událostí 'jgs:viewer' jeho rozhraní { app, state, events } a z události 'picker:ready'
// hledač bodu na povrchu splatu (picker.pickSurface). Vkládá se přes viewer2-patches/body-extras.html.
// Měření se ukládají v prohlížeči podle souboru modelu; jednotka modelu = 1 m, jinak kalibrace známou délkou.
(() => {
  const params = new URLSearchParams(location.search);
  if (params.has('noui')) return;
  const file = (params.get('content') || '').split('/').pop();
  const lang = (() => {
    const p = params.get('lang');
    if (p === 'cs' || p === 'en') return p;
    try { const s = localStorage.getItem('lang'); if (s === 'cs' || s === 'en') return s; } catch (e) {}
    return (navigator.languages || [navigator.language || '']).some(l => /^(cs|sk)/i.test(l)) ? 'cs' : 'en';
  })();
  const TOUCH = matchMedia('(pointer:coarse)').matches;
  const L = lang === 'en' ? {
    open: 'Measure', line: 'Distance', area: 'Area', total: 'Length', horiz: 'Horizontal', dh: 'Elevation difference', a3: 'Area', plan: 'Plan area', perim: 'Perimeter', slope: 'Slope',
    hintLine: 'Click points on the model. Double-click or Done finishes.', hintArea: 'Click the corners. Double-click or Done finishes.', done: 'Done', undo: 'Undo point', cancel: 'Cancel',
    miss: 'No surface here, try elsewhere.', del: 'Delete', clear: 'Delete all', clearQ: 'Delete all measurements and annotations of this model?', csv: 'Export CSV', empty: 'No measurements or annotations yet.', name: 'Name',
    far: 'Zoom in to the points for a more precise result.', nadir: 'Trained from vertical photos only: heights are approximate.', calib: 'Calibrate scale…', real: 'True length', use: 'Apply', reset: 'reset', scale: 'Scale', color: 'Colour', gps: 'Model scale estimated from photo GPS (±2 %).', approx: 'Position from standard GPS, about ±3 m',
    edit: TOUCH ? 'Drag a point to move it, long-press deletes it.' : 'Drag a point to move it, right-click deletes it.', loading: 'Loading the model…', close: 'Close', cols: ['Name', 'Type', 'Length m', 'Horizontal m', 'Elevation difference m', 'Area m2', 'Plan area m2', 'Perimeter m', 'Points (model x y z)', 'Points (S-JTSK Y X H Bpv)', 'Note', 'Colour', 'Created', 'Modified', 'Points (WGS 84 lat lon ellipsoidal height)', 'Model'],
    impOut: 'outside this model', impNoGeo: 'from another model, cannot be transferred', approxPos: 'Transferred from another model: position is approximate (standard GPS).',
    imp: 'Import CSV', impErr: 'No measurements or annotations found in the file (use a CSV exported from this viewer).', impOk: 'Loaded',
    openN: 'Annotations & measuring', note: 'Annotation', hintNote: 'Click the place on the model where the annotation belongs.', notePh: 'Annotation text…', copy: 'Copy to clipboard', copied: 'Copied', openMap: 'Open map', pinEdit: 'Drag the pin to move it.',
  } : {
    open: 'Měřit', line: 'Délka', area: 'Plocha', total: 'Délka', horiz: 'Vodorovně', dh: 'Převýšení', a3: 'Plocha', plan: 'Půdorys', perim: 'Obvod', slope: 'Sklon',
    hintLine: 'Klikej body na modelu. Ukončíš dvojklikem nebo Hotovo.', hintArea: 'Klikej rohy plochy. Ukončíš dvojklikem nebo Hotovo.', done: 'Hotovo', undo: 'Zpět bod', cancel: 'Zrušit',
    miss: 'Tady není povrch, zkus to vedle.', del: 'Smazat', clear: 'Smazat vše', clearQ: 'Smazat všechna měření a anotace tohoto modelu?', csv: 'Export CSV', empty: 'Zatím žádná měření ani anotace.', name: 'Název',
    far: 'Pro přesnější výsledek se k bodům přibliž.', nadir: 'Model jen z kolmých snímků: výšky jsou orientační.', calib: 'Kalibrovat měřítko…', real: 'Skutečná délka', use: 'Použít', reset: 'zrušit', scale: 'Měřítko', color: 'Barva', gps: 'Měřítko modelu je odhad podle GPS fotek (±2 %).', approx: 'Poloha z běžné GPS, přibližně ±3 m',
    edit: TOUCH ? 'Bod posuneš tažením, smažeš dlouhým podržením.' : 'Bod posuneš tažením, smažeš pravým tlačítkem.', loading: 'Načítám model…', close: 'Zavřít', cols: ['Název', 'Typ', 'Délka m', 'Vodorovně m', 'Převýšení m', 'Plocha m2', 'Půdorys m2', 'Obvod m', 'Body (model x y z)', 'Body (S-JTSK Y X H Bpv)', 'Poznámka', 'Barva', 'Vytvořeno', 'Upraveno', 'Body (WGS 84 šířka délka výška nad elipsoidem)', 'Model'],
    impOut: 'mimo tento model', impNoGeo: 'z jiného modelu, nejde přenést', approxPos: 'Přeneseno z jiného modelu: poloha je orientační (běžná GPS).',
    imp: 'Import CSV', impErr: 'V souboru nejsou žádná měření ani anotace (použij CSV exportované z tohoto vieweru).', impOk: 'Načteno',
    openN: 'Anotace a měření', note: 'Anotace', hintNote: 'Klikni na místo na modelu, kam patří anotace.', notePh: 'Text anotace…', copy: 'Zkopírovat do schránky', copied: 'Zkopírováno', openMap: 'Otevřít mapu', pinEdit: 'Špendlík posuneš tažením.',
  };
  const nf = (v, d) => v.toLocaleString(lang === 'en' ? 'en-GB' : 'cs-CZ', { minimumFractionDigits: d, maximumFractionDigits: d });
  const fLen = m => m >= 1000 ? `${nf(m / 1000, 2)} km` : `${nf(m, m < 100 ? 2 : 1)} m`;
  const fArea = a => a >= 10000 ? `${nf(a / 10000, 2)} ha` : `${nf(a, a < 100 ? 2 : 1)} m²`;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const track = (n, d) => { try { window.umami && umami.track(n, Object.assign({ model: file }, d)); } catch (e) {} };

  // ---------- poloha v terénu (geo.js): souřadnice vieweru -> WGS 84 a S-JTSK ----------
  const G = window.JGS_GEO, GEO = G && G.sites[G.files[file]];
  const lin = (a, p) => a[0] + a[1] * p[0] + a[2] * p[1] + a[3] * p[2];
  const wgs = p => GEO.wgs.map(a => lin(a, p)), sjtsk = p => GEO.sjtsk.map(a => lin(a, p)); // [šířka, délka], [Y, X]
  const hEll = p => GEO.h ? lin(GEO.h, p) : null, ZETA = (G && G.zeta) || 44.97; // výška nad elipsoidem WGS 84; Bpv = hEll − ZETA (kvazigeoid, okolí Prahy)
  const SCALE0 = (GEO && GEO.scale) || 1; // měřítko modelu, který není v metrech

  // ---------- uložení ----------
  const KEY = 'jgs-mereni-' + file;
  const COL = { line: '#ffaf50', area: '#4da3ff', note: '#ff6b8a' }, COLORS = ['#ffaf50', '#4da3ff', '#7bd88f', '#ff6b8a', '#c792ea', '#ffffff']; // stejné jako v mapě
  const MIN = { line: 2, area: 3, note: 1 }; // počet bodů prvku (poznámka = jeden špendlík)
  // items: { kind: 'line'|'area'|'note', name, color, pts: [[x,y,z]], far, created, modified (ms, interně) } + u anotace note (text), id, synced (už byla v mapě)
  let items = [], scale = SCALE0;
  const ms = v => { const t = typeof v === 'number' ? v : Date.parse(v); return Number.isFinite(t) && t > 0 ? t : 0; }; // čas: ms nebo ISO text
  const isPt = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
  const rid = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const load = raw => { // z localStorage (při startu i když model změní jiná záložka)
    items = []; scale = SCALE0;
    const s = JSON.parse(raw || 'null');
    if (s) {
      items = (s.items || []).filter(i => MIN[i.kind] && Array.isArray(i.pts) && i.pts.every(isPt) && (i.kind === 'note' ? i.pts.length === 1 : true))
        .map(i => Object.assign({ kind: i.kind, name: String(i.name || ''), color: COLORS.includes(i.color) ? i.color : COL[i.kind], pts: i.pts, far: !!i.far, created: ms(i.created), modified: ms(i.modified ?? i.t) }, i.approx ? { approx: true } : {},
          i.kind === 'note' ? { note: String(i.note || ''), id: /^[\w-]{4,40}$/.test(i.id) ? i.id : rid(), synced: !!i.synced } : {}));
      if (s.scale > 0 && Number.isFinite(s.scale) && s.scale !== 1) scale = s.scale;
    }
  };
  try { load(localStorage.getItem(KEY)); } catch (e) {}
  const gone = new Set(); // id anotací smazaných v této záložce – jen ty se mažou i z mapy
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ scale, items: items.map(({ kind, name, color, pts, far, note, id, synced, created, modified, approx }) =>
    kind === 'note' ? { kind, name, color, pts, note, id, synced, created, modified } : { kind, name, color, pts, far, created, modified, ...(approx ? { approx } : {}) }) })); } catch (e) {} };
  const save = () => { persist(); mirror(); };

  // ---------- poznámky i ve 2D mapě ----------
  // Mapa modelu (maps.js) má anotace v localStorage 'jgs-anotace-<id mapy>' jako GeoJSON. Poznámky z 3D se tam zapisují
  // jako body (bez výšky) s vlastnostmi from3d = soubor modelu a id; mapa je ukáže na stejném místě a změny (text, barva,
  // smazání) se při dalším otevření modelu převezmou zpět – rozhoduje novější čas úpravy (modified).
  let mapId, mapUrl = ''; // undefined = ještě nezjištěno, null = model nemá mapu (nebo nemá polohu)
  const MAPKEY = () => 'jgs-anotace-' + mapId;
  const findMap = async () => {
    if (mapId !== undefined) return mapId;
    if (!GEO) return (mapId = null);
    if (!window.MAPS) await new Promise(ok => { const s = document.createElement('script'); s.src = '../maps.js'; s.onload = s.onerror = ok; document.head.appendChild(s); });
    const o = wgs([0, 0, 0]), inB = b => b && o[0] > b[0][0] && o[0] < b[1][0] && o[1] > b[0][1] && o[1] < b[1][1];
    const vers = m => m.layers || [m], has = x => (x.files || []).includes(file), MS = window.MAPS || [];
    const M = MS.find(m => has(m) || vers(m).some(has)) || MS.find(m => inB(m.bounds) || vers(m).some(v => inB(v.bounds))); // stejně jako minimapa
    if (M) { const v = vers(M).find(has); mapUrl = `../map.html?id=${M.id}&title=${encodeURIComponent(M.name || '')}&lang=${lang}` + (v && v !== M ? `&v=${v.id}` : ''); }
    return (mapId = M ? M.id : null);
  };
  const readMap = () => { try { const g = JSON.parse(localStorage.getItem(MAPKEY()) || 'null'); if (g && g.type === 'FeatureCollection' && Array.isArray(g.features)) return g; } catch (e) {} return { type: 'FeatureCollection', features: [] }; };
  const mirror = () => { // zapisuje jen skutečné změny (mapa ukládá jinou přesnost a pořadí klíčů – jinak by se záložky přetahovaly)
    if (!mapId) return;
    const g = readMap(), mine = new Map(items.filter(i => i.kind === 'note').map(n => [n.id, n])), own = f => f && f.properties && f.properties.from3d === file;
    let ch = false;
    g.features = g.features.filter(f => !own(f) || !gone.has(f.properties.id) || !(ch = true)); // cizí (z jiné záložky) nechat
    mine.forEach(n => {
      const w = wgs(n.pts[0]), co = [+w[1].toFixed(8), +w[0].toFixed(8)];
      let f = g.features.find(f => own(f) && f.properties.id === n.id);
      if (!f) { f = { type: 'Feature', geometry: null, properties: { kind: 'note', from3d: file, id: n.id } }; g.features.push(f); ch = true; }
      const p = f.properties; for (const k of ['name', 'note', 'color', 'created', 'modified']) if (p[k] !== n[k]) { p[k] = n[k]; ch = true; }
      const c = f.geometry && f.geometry.coordinates;
      if (!c || Math.abs(c[0] - co[0]) + Math.abs(c[1] - co[1]) > 2e-6) { f.geometry = { type: 'Point', coordinates: co }; ch = true; }
      n.synced = true;
    });
    if (ch) try { localStorage.setItem(MAPKEY(), JSON.stringify(g)); } catch (e) {}
    persist();
  };
  const syncFromMap = async () => { // úpravy a smazání poznámek, které se mezitím udělaly ve 2D mapě
    if (!(await findMap())) return;
    const by = {}; readMap().features.forEach(f => { const p = f && f.properties, g = f && f.geometry;
      if (p && p.from3d === file && p.id) { by[p.id] = p; if (g && g.type === 'Point' && g.coordinates.slice(0, 2).every(Number.isFinite)) p._ll = g.coordinates; } });
    let ch = false;
    items = items.filter(n => {
      if (n.kind !== 'note') return true;
      const p = by[n.id];
      if (!p) return !n.synced || !(ch = true); // v mapě smazaná
      if (ms(p.modified) > n.modified) {
        ch = true;
        n.name = String(p.name || ''); n.note = String(p.note || ''); if (COLORS.includes(p.color)) n.color = p.color; n.modified = ms(p.modified);
        const c = p._ll; // v mapě posunutá: nová poloha x, z, výška zůstane
        if (c) { const [A, B] = GEO.wgs, y = n.pts[0][1], u = c[1] - A[0] - A[2] * y, v = c[0] - B[0] - B[2] * y, det = A[1] * B[3] - A[3] * B[1];
          const w = wgs(n.pts[0]); if (Math.abs(w[0] - c[1]) + Math.abs(w[1] - c[0]) > 2e-6) n.pts[0] = [(u * B[3] - v * A[3]) / det, y, (v * A[1] - u * B[1]) / det]; }
      }
      return true;
    });
    if (sel && !items.includes(sel)) sel = null;
    mirror(); if (ch) { rebuild(); render(); } // jinak se nepřekresluje – rozepsaný text v panelu nesmí ztratit kurzor
  };

  // ---------- výpočty (osa Y je svislá) ----------
  const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const calc = it => {
    const p = it.pts, k = scale;
    let len = 0, hor = 0;
    for (let i = 1; i < p.length; i++) { len += d3(p[i - 1], p[i]); hor += Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2]); }
    if (it.kind === 'line') return { len: len * k, hor: hor * k, dh: p.length > 1 ? (p[p.length - 1][1] - p[0][1]) * k : 0 };
    const n = [0, 0, 0], o = p[0] || [0, 0, 0]; // vektor plochy (Newell) – funguje i pro šikmé a mírně nerovné plochy
    for (let i = 0; i < p.length; i++) {
      const a = p[i].map((v, j) => v - o[j]), b = p[(i + 1) % p.length].map((v, j) => v - o[j]);
      n[0] += (a[1] * b[2] - a[2] * b[1]) / 2; n[1] += (a[2] * b[0] - a[0] * b[2]) / 2; n[2] += (a[0] * b[1] - a[1] * b[0]) / 2;
    }
    const area = Math.hypot(...n), per = len + (p.length > 2 ? d3(p[p.length - 1], p[0]) : 0);
    return { area: area * k * k, plan: Math.abs(n[1]) * k * k, per: per * k, slope: area ? Math.acos(Math.min(1, Math.abs(n[1]) / area)) * 180 / Math.PI : 0 };
  };
  const main = it => { if (it.kind === 'note') return ''; const c = calc(it); return it.kind === 'line' ? fLen(c.len) : fArea(c.area); };
  const plain = v => lang === 'en' ? v.toFixed(2) : v.toFixed(2).replace('.', ','); // do schránky bez mezer mezi řády
  const details = it => {
    if (it.kind === 'note') { // text poznámky, výška a poloha
      const p = it.pts[0], w = GEO && wgs(p), t = GEO && !GEO.rtk ? '≈ ' : '';
      return `<textarea class="nt" rows="3" maxlength="2000" placeholder="${L.notePh}">${esc(it.note)}</textarea>` +
        (w ? `<div class="r cp" data-copy="${w[0].toFixed(6)}, ${w[1].toFixed(6)}" title="${L.copy}"><span>WGS 84</span><b>${t}${w[0].toFixed(6)}, ${w[1].toFixed(6)}</b></div>` : '') +
        (w ? (j => `<div class="r cp" data-copy="Y ${plain(j[0])} X ${plain(j[1])}" title="${L.copy}"><span>S-JTSK</span><b>${t}Y ${nf(j[0], 2)} · X ${nf(j[1], 2)}</b></div>`)(sjtsk(p)) : '') +
        (mapId ? `<div class="m"><a class="lnk" href="${mapUrl}&ll=${w[0].toFixed(7)},${w[1].toFixed(7)}" target="_blank" rel="noopener">${L.openMap}</a></div>` : '');
    }
    const c = calc(it), r = it.kind === 'line'
      ? [[L.total, fLen(c.len)], [L.horiz, fLen(c.hor)], [L.dh, (c.dh >= 0 ? '+' : '−') + fLen(Math.abs(c.dh))]]
      : [[L.a3, fArea(c.area)], ...(c.slope < 75 ? [[L.plan, fArea(c.plan)]] : []), [L.perim, fLen(c.per)], [L.slope, `${nf(c.slope, 0)}°`]];
    return r.map(([a, b]) => `<div class="r"><span>${a}</span><b>${b}</b></div>`).join('');
  };

  // ---------- vzhled ----------
  const css = document.createElement('style');
  css.textContent = `
    #jgsm { position:absolute; inset:0; z-index:3; pointer-events:none; font:13px system-ui,-apple-system,"Segoe UI",sans-serif; color:#e6e3e0; }
    #jgsm svg.ov { position:absolute; inset:0; width:100%; height:100%; overflow:hidden; }
    #jgsm .case { fill:none; stroke:rgba(0,0,0,.55); stroke-width:5; stroke-linejoin:round; stroke-linecap:round; }
    #jgsm .ln { fill:none; stroke:var(--c); stroke-width:2.5; stroke-linejoin:round; stroke-linecap:round; }
    #jgsm .fl { fill:var(--c); fill-opacity:.18; stroke:none; }
    #jgsm .rub { fill:none; stroke:var(--c); stroke-width:2; stroke-dasharray:5 6; }
    #jgsm .pt { fill:#0e0f11; stroke:var(--c); stroke-width:2.5; pointer-events:auto; cursor:grab; touch-action:none; }
    #jgsm.draw .pt { pointer-events:none; }
    #jgsm .lb { position:absolute; left:0; top:0; white-space:nowrap; background:rgba(14,15,17,.88); border:1px solid #2a2d32; border-radius:6px; padding:1px 6px; font-size:12px; font-variant-numeric:tabular-nums; }
    #jgsm .lb.s { font-size:11px; color:#b9bec6; padding:0 5px; }
    #jgsm .lb.n { border-color:#3a3e44; font-weight:600; }
    #jgsm .pin { pointer-events:auto; cursor:grab; touch-action:none; } #jgsm.draw .pin { pointer-events:none; }
    #jgsm .pin .pb { fill:var(--c); stroke:#0e0f11; stroke-width:1.6; } #jgsm .pin .ph { fill:#0e0f11; }
    #jgsm .pin.sel .pb { stroke:#fff; stroke-width:2; }
    #jgsm textarea.nt { font:inherit; font-size:12px; color:#e6e3e0; background:#14161a; border:1px solid #2a2d32; border-radius:6px; padding:4px 6px; margin-top:6px; width:100%; box-sizing:border-box; resize:vertical; }
    #jgsm textarea.nt:focus { outline:none; border-color:#ffaf50; }
    #jgsm a.lnk { color:#ffaf50; }
    #jgsm .r.cp { cursor:copy; border-radius:5px; margin-left:-4px; margin-right:-4px; padding:1px 4px; } #jgsm .r.cp:hover { background:#1c1f23; } #jgsm .r.cp:hover b { color:#ffaf50; }
    #jgsm .r.cp b { white-space:nowrap; } #jgsm .r.cp.ok span { color:#7bd88f; }
    #jgsm .panel { position:absolute; top:12px; left:12px; width:min(260px, calc(100vw - 24px)); pointer-events:auto; display:flex; flex-direction:column; gap:8px; align-items:flex-start; }
    #jgsm .box { width:100%; box-sizing:border-box; background:rgba(14,15,17,.92); border:1px solid #2a2d32; border-radius:10px; padding:10px; display:flex; flex-direction:column; gap:8px; max-height:min(60vh, calc(100vh - 160px)); overflow:auto; }
    #jgsm .box[hidden] { display:none; }
    #jgsm button { font:inherit; color:#e6e3e0; background:#1c1f23; border:1px solid #2a2d32; border-radius:8px; padding:6px 10px; cursor:pointer; touch-action:manipulation; }
    #jgsm button:hover:not(:disabled) { border-color:#ffaf50; color:#ffaf50; }
    #jgsm button:disabled { opacity:.45; cursor:default; }
    #jgsm button.on, #jgsm button.on:hover:not(:disabled) { background:#ffaf50; border-color:#ffaf50; color:#0e0f11; }
    #jgsm .open { display:inline-flex; align-items:center; gap:7px; background:rgba(14,15,17,.88); }
    #jgsm .open svg { width:17px; height:17px; }
    #jgsm .row { display:flex; gap:6px; flex-wrap:wrap; } #jgsm .row.w button { flex:1; }
    #jgsm .row.ft button { flex:1 1 auto; padding:5px 6px; font-size:12px; white-space:nowrap; }
    #jgsm .m { color:#8a8f96; font-size:12px; line-height:1.4; }
    #jgsm .it { border:1px solid #2a2d32; border-radius:8px; padding:6px 8px; } #jgsm .it.sel { border-color:var(--c); }
    #jgsm .it .hd { display:flex; align-items:center; gap:6px; cursor:pointer; }
    #jgsm .it .hd i { width:9px; height:9px; border-radius:50%; background:var(--c); flex:none; }
    #jgsm input { font:inherit; color:#e6e3e0; background:none; border:1px solid transparent; border-radius:6px; padding:2px 4px; min-width:0; flex:1; width:60px; }
    #jgsm input:hover, #jgsm input:focus { border-color:#2a2d32; outline:none; } #jgsm .cal input { border-color:#2a2d32; }
    #jgsm .it .x { padding:0 7px; border:0; background:none; color:#8a8f96; }
    #jgsm .it .hd b { font-weight:600; white-space:nowrap; font-variant-numeric:tabular-nums; }
    #jgsm .r { display:flex; justify-content:space-between; gap:10px; color:#b9bec6; font-size:12px; margin-top:3px; } #jgsm .r b { color:#e6e3e0; font-weight:600; font-variant-numeric:tabular-nums; }
    #jgsm .lnk { border:0; background:none; padding:3px 0 0; color:#8a8f96; font-size:12px; text-decoration:underline; }
    #jgsm .cal { display:flex; align-items:center; gap:6px; margin-top:4px; font-size:12px; }
    #jgsm .cl { display:flex; gap:6px; margin-top:6px; } #jgsm .cl button { width:20px; height:20px; padding:0; border-radius:50%; border:2px solid transparent; }
    #jgsm .cl button[aria-pressed="true"], #jgsm .cl button:hover:not(:disabled) { border-color:#e6e3e0; box-shadow:0 0 0 2px #0e0f11 inset; }
    #jgsm .pos { position:absolute; left:50%; bottom:max(6px, env(safe-area-inset-bottom)); transform:translateX(-50%); background:rgba(14,15,17,.55); color:#fff; border-radius:6px; padding:3px 8px; font-size:11px; line-height:1.45; white-space:nowrap; text-align:center; font-variant-numeric:tabular-nums; }
    #jgsm .pos:empty { display:none; }
    .jgsm-draw canvas { cursor:crosshair !important; }
    @media (max-width:520px) { #jgsm .box { max-height:32vh; } #jgsm .pos { left:auto; right:12px; bottom:auto; top:12px; transform:none; text-align:right; } }
  `;
  document.head.appendChild(css);
  const stage = document.getElementById('stage');
  const root = document.createElement('div'); root.id = 'jgsm';
  root.innerHTML = `<svg class="ov"></svg><div class="lbs"></div><div class="pos"></div><div class="panel">
    <button type="button" class="open" aria-expanded="false" disabled title="${L.loading}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/></svg>${L.openN}</button>
    <div class="box" hidden></div></div>`;
  stage.appendChild(root);
  const svg = root.querySelector('svg.ov'), lbs = root.querySelector('.lbs'), openBtn = root.querySelector('.open'), box = root.querySelector('.box'), panel = root.querySelector('.panel'), posEl = root.querySelector('.pos');
  // psaní v panelu nesmí ovládat kameru (viewer poslouchá klávesy na window), kliknutí nesmí projít do scény
  for (const t of ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'dblclick', 'wheel']) panel.addEventListener(t, e => e.stopPropagation());

  let app, state, events, picker, cam, canvas, V;   // rozhraní vieweru
  let isOpen = false, draw = null, sel = null, msg = '', calOpen = false; // draw = rozkreslené měření { kind, pts, far }
  let hover = null, dirty = true, info = ''; // info = hlášení po importu
  let queue = Promise.resolve(); // hledání bodů jde po řadě; dokončení měření počká, až se poslední bod najde

  // ---------- panel ----------
  const label = (it, i) => it.name || `${L[it.kind]} ${i + 1}`;
  const render = () => {
    dirty = true;
    root.classList.toggle('draw', !!draw); stage.classList.toggle('jgsm-draw', !!draw);
    openBtn.setAttribute('aria-expanded', String(isOpen)); openBtn.classList.toggle('on', isOpen);
    box.hidden = !isOpen;
    if (!isOpen) return;
    const top = box.scrollTop;
    if (draw) {
      box.innerHTML = `<div class="m">${msg || (draw.kind === 'line' ? L.hintLine : draw.kind === 'note' ? L.hintNote : L.hintArea)}</div><div class="r live"></div>
        <div class="row w">${draw.kind === 'note' ? '' : `<button data-a="done">${L.done}</button><button data-a="undo">${L.undo}</button>`}<button data-a="cancel">${L.cancel}</button></div>`;
      live(); return;
    }
    box.innerHTML = `<div class="row w"><button data-a="note">${L.note}</button><button data-a="line">${L.line}</button><button data-a="area">${L.area}</button></div>` +
      (items.length ? items.map((it, i) => `<div class="it${sel === it ? ' sel' : ''}" data-i="${i}" style="--c:${it.color}">
        <div class="hd"><i></i><input maxlength="60" value="${esc(it.name)}" placeholder="${esc(label({ ...it, name: '' }, i))}" aria-label="${L.name}"><b>${main(it)}</b><button class="x" data-a="del" title="${L.del}" aria-label="${L.del}">×</button></div>` +
        (sel === it ? details(it) + `<div class="cl">${COLORS.map(c => `<button data-a="col" data-c="${c}" style="background:${c}" aria-label="${L.color} ${c}" aria-pressed="${c === it.color}"></button>`).join('')}</div>` + (it.far && it.kind !== 'note' ? `<div class="m">${L.far}</div>` : '') + (it.approx ? `<div class="m">${L.approxPos}</div>` : '') + (it.kind === 'line'
          ? (calOpen ? `<div class="cal"><span>${L.real}</span><input inputmode="decimal" class="calv"><span>m</span><button data-a="cal">${L.use}</button></div>` : `<button class="lnk" data-a="calo">${L.calib}</button>`) : '') : '') +
        '</div>').join('') + `<div class="m">${items.some(i => i.kind !== 'note') ? L.edit : L.pinEdit}</div>` : `<div class="m">${L.empty}</div>`) +
      (scale !== SCALE0 ? `<div class="m">${L.scale} ×${nf(scale / SCALE0, 4)} – <button class="lnk" data-a="calr">${L.reset}</button></div>` : '') +
      (SCALE0 !== 1 && scale === SCALE0 ? `<div class="m">${L.gps}</div>` : '') +
      (parseFloat(params.get('minpitch')) >= 50 ? `<div class="m">${L.nadir}</div>` : '') +
      (info ? `<div class="m">${info}</div>` : '') +
      `<div class="row ft">${items.length ? `<button data-a="csv">${L.csv}</button>` : ''}<button data-a="imp">${L.imp}</button>${items.length ? `<button data-a="clear">${L.clear}</button>` : ''}</div>`;
    box.scrollTop = top; box.querySelector('.it.sel')?.scrollIntoView({ block: 'nearest' });
  };
  const live = () => {
    const el = box.querySelector('.live'); if (!el || !draw) return;
    const pts = hover ? [...draw.pts, hover] : draw.pts, t = { kind: draw.kind, pts };
    el.innerHTML = pts.length < 2 ? '' : draw.kind === 'area' && pts.length > 2 ? `<span>${L.a3}</span><b>${main(t)}</b>` : `<span>${L.total}</span><b>${main({ kind: 'line', pts })}</b>`;
  };
  const setOpen = on => { isOpen = on; if (!on) stop(false); render(); };
  openBtn.addEventListener('click', () => setOpen(!isOpen));
  box.addEventListener('click', e => {
    const cp = e.target.closest('[data-copy]');
    if (cp) { // souřadnice do schránky
      const v = cp.dataset.copy, lb = cp.querySelector('span'), was = lb.textContent;
      const ok = () => { lb.textContent = was + ' ✓'; cp.title = L.copied; cp.classList.add('ok'); setTimeout(() => { lb.textContent = was; cp.title = L.copy; cp.classList.remove('ok'); }, 1400); track('splat-souradnice-kopie'); };
      const old = () => { const ta = Object.assign(document.createElement('textarea'), { value: v }); root.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (er) {} ta.remove(); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(v).then(ok, old); else old();
      return;
    }
    const a = e.target.closest('[data-a]')?.dataset.a, host = e.target.closest('.it'), it = host && items[+host.dataset.i];
    if (a === 'line' || a === 'area' || a === 'note') start(a);
    else if (a === 'done') queue.then(() => stop(true));
    else if (a === 'undo') { draw.pts.pop(); msg = ''; rebuild(); render(); }
    else if (a === 'cancel') stop(false);
    else if (a === 'del') { items.splice(items.indexOf(it), 1); if (it.id) gone.add(it.id); if (sel === it) sel = null; changed(); }
    else if (a === 'col') { it.color = e.target.dataset.c; touch(it); changed(); }
    else if (a === 'calo') { calOpen = true; render(); box.querySelector('.calv')?.focus(); }
    else if (a === 'cal') {
      const v = parseFloat(box.querySelector('.calv').value.replace(/\s/g, '').replace(',', '.')), now = calc(it).len;
      if (v > 0 && now > 0) { scale *= v / now; calOpen = false; changed(); }
    } else if (a === 'calr') { scale = SCALE0; changed(); }
    else if (a === 'clear') { if (confirm(L.clearQ)) { items.forEach(i => i.id && gone.add(i.id)); items = []; sel = null; changed(); } }
    else if (a === 'csv') csv();
    else if (a === 'imp') fileIn.click();
    else if (it && !/^(INPUT|TEXTAREA|A)$/.test(e.target.tagName)) { sel = sel === it ? null : it; calOpen = false; rebuild(); render(); }
  });
  const touch = it => { it.modified = Date.now(); }; // čas poslední úpravy (u anotací podle něj i převzetí změn z mapy)
  box.addEventListener('input', e => { const h = e.target.closest('.it'); if (!h || e.target.classList.contains('calv')) return; const it = items[+h.dataset.i];
    if (e.target.classList.contains('nt')) it.note = e.target.value; else it.name = e.target.value; touch(it); save(); rebuild(); });
  box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { if (e.target.classList.contains('calv')) box.querySelector('[data-a="cal"]').click(); else e.target.blur(); } });
  const changed = () => { save(); rebuild(); render(); };

  const csv = () => {
    const n = v => v == null ? '' : lang === 'en' ? v.toFixed(3) : v.toFixed(3).replace('.', ',');
    const q = s => /^[=+\-@]/.test(s) ? `"'${s.replace(/"/g, '""')}"` : `"${s.replace(/"/g, '""')}"`;
    const iso = t => t ? new Date(t).toISOString() : '';
    const rows = items.map((it, i) => { const c = it.kind === 'note' ? {} : calc(it);
      return [q(label(it, i)), q(L[it.kind]), n(c.len), n(c.hor), n(c.dh), n(c.area), n(c.plan), n(c.per), `"${it.pts.map(p => p.map(v => v.toFixed(3)).join(' ')).join(' | ')}"`, GEO ? `"${it.pts.map(p => sjtsk(p).map(v => v.toFixed(2)).join(' ') + (GEO.h ? ' ' + (hEll(p) - ZETA).toFixed(2) : '')).join(' | ')}"` : '',
        it.kind === 'note' ? q(it.note) : '', it.color, iso(it.created), iso(it.modified),
        GEO && GEO.h ? `"${it.pts.map(p => { const w = wgs(p); return `${w[0].toFixed(8)} ${w[1].toFixed(8)} ${hEll(p).toFixed(3)}`; }).join(' | ')}"` : '', q(file)].join(';'); });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + [L.cols.join(';'), ...rows].join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = file.replace(/\.[^.]+$/, '') + (lang === 'en' ? '-measurements.csv' : '-mereni.csv');
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    track('splat-mereni-export');
  };

  // import CSV z tohoto vieweru (sloupce podle pořadí, takže funguje česká i anglická verze); přidá prvky, které v modelu ještě nejsou
  const parseCsv = t => {
    const rows = []; let row = [], f = '', inQ = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (inQ) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else inQ = false; } else f += c; }
      else if (c === '"') inQ = true;
      else if (c === ';') { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  };
  const KINDS = { 'délka': 'line', distance: 'line', plocha: 'area', area: 'area', anotace: 'note', annotation: 'note', 'poznámka': 'note', note: 'note' };
  // body z jiného modelu: WGS 84 + elipsoidická výška -> souřadnice tohoto modelu (inverze lineárního převodu z geo.js, řádky v metrech kvůli přesnosti)
  const fromWgs = (lat, lng, h) => {
    const kl = 111320, kn = 111320 * Math.cos(lat * Math.PI / 180), [A, B] = GEO.wgs, C = GEO.h;
    const M = [A.slice(1).map(v => v * kl), B.slice(1).map(v => v * kn), C.slice(1)], r = [(lat - A[0]) * kl, (lng - B[0]) * kn, h - C[0]];
    const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D = det(M); return [0, 1, 2].map(c => det(M.map((row, i) => row.map((v, j) => j === c ? r[i] : v))) / D);
  };
  // povrch modelu ze středů splatů: mřížka 0,5 m v půdorysu (x, z), v buňce výšky y; špendlík se přichytí na horní povrch
  let surf = null;
  const surface = async () => {
    if (surf) return surf;
    const c = app.root.findComponents('gsplat')[0], ref = c && c._assetReference && c._assetReference.asset;
    const d = (typeof ref === 'number' ? app.assets.get(ref) : ref)?.resource?.gsplatData;
    if (!d || !d.generateCenters) return null;
    await d.generateCenters(); const loc = d._centers; d._centers = null; if (!loc) return null;
    const m = c.entity.getWorldTransform().data, n = loc.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = loc[i * 3], y = loc[i * 3 + 1], z = loc[i * 3 + 2];
      X[i] = m[0] * x + m[4] * y + m[8] * z + m[12]; Y[i] = m[1] * x + m[5] * y + m[9] * z + m[13]; Z[i] = m[2] * x + m[6] * y + m[10] * z + m[14]; }
    const pc = (a, q) => { const s = a.filter((_, i) => i % 97 === 0).sort(); return s[Math.floor(q * (s.length - 1))]; };
    const cs = 0.5 / scale, x0 = pc(X, .005) - 5, x1 = pc(X, .995) + 5, z0 = pc(Z, .005) - 5, z1 = pc(Z, .995) + 5; // bez vzdálených chuchvalců
    const nx = Math.ceil((x1 - x0) / cs), nz = Math.ceil((z1 - z0) / cs), cell = new Int32Array(n), cnt = new Int32Array(nx * nz + 1);
    for (let i = 0; i < n; i++) { const ix = Math.floor((X[i] - x0) / cs), iz = Math.floor((Z[i] - z0) / cs);
      cell[i] = ix < 0 || iz < 0 || ix >= nx || iz >= nz ? -1 : ix + iz * nx; if (cell[i] >= 0) cnt[cell[i] + 1]++; }
    for (let k = 1; k < cnt.length; k++) cnt[k] += cnt[k - 1];
    const ys = new Float32Array(cnt[cnt.length - 1]), fill = cnt.slice(0, -1);
    for (let i = 0; i < n; i++) if (cell[i] >= 0) ys[fill[cell[i]]++] = Y[i];
    const around = (x, z, r) => { // výšky splatů v kruhu kolem (x, z)
      const out = [], k = Math.ceil(r / cs), ix = Math.floor((x - x0) / cs), iz = Math.floor((z - z0) / cs);
      for (let a = ix - k; a <= ix + k; a++) for (let b = iz - k; b <= iz + k; b++) {
        if (a < 0 || b < 0 || a >= nx || b >= nz) continue; const id = a + b * nx; for (let j = cnt[id]; j < cnt[id + 1]; j++) out.push(ys[j]); }
      return out;
    };
    return (surf = {
      top: (x, z) => { const v = around(x, z, 0.4 / scale); if (v.length < 8) return null; v.sort((a, b) => a - b); return v[Math.floor(v.length * 0.9)]; }, // 90. percentil = povrch bez poletujících splatů
      has: (x, z) => around(x, z, 1 / scale).length >= 8,
    });
  };
  const importCsv = async text => {
    const unq = v => /^'[=+\-@]/.test(v) ? v.slice(1) : v, same = (a, b) => a.kind === b.kind && a.pts.length === b.pts.length && a.pts.every((p, k) => d3(p, b.pts[k]) < 1e-3);
    const auto = /^(Délka|Distance|Plocha|Area|Anotace|Annotation|Poznámka|Note) \d+$/, now = Date.now(); let n = 0, last = null, out = 0, nogeo = 0;
    const site = G && G.files[file];
    for (const r of parseCsv(text.replace(/^\uFEFF/, ''))) {
      const kind = KINDS[(r[1] || '').trim().toLowerCase()]; if (!kind || r.length < 9) continue;
      const src = (r[15] || '').trim(), srcSite = G && src ? G.files[src] : null;
      const own = !src || src === file || (srcSite && srcSite === site); // stejný model (nebo jiná varianta téhož výpočtu = stejné souřadnice)
      let pts, approx = false;
      if (own) pts = r[8].split('|').map(p => p.trim().split(/\s+/).map(Number));
      else {
        const w = (r[14] || '').split('|').map(p => p.trim().split(/\s+/).map(Number));
        if (!GEO || !GEO.h || !w.every(isPt)) { nogeo++; continue; } // cílový model bez polohy, nebo soubor bez WGS: nejde přenést
        pts = w.map(q => fromWgs(q[0], q[1], q[2]));
        const S = await surface();
        if (S) {
          if (kind === 'note') { const y = S.top(pts[0][0], pts[0][2]); if (y == null) { out++; continue; } pts[0][1] = y; } // anotace na povrch
          else if (!pts.every(p => S.has(p[0], p[2]))) { out++; continue; }
        }
        approx = kind !== 'note' && !(GEO.rtk && srcSite && G.sites[srcSite] && G.sites[srcSite].rtk); // měření mezi modely bez RTK: poloha orientační
      }
      if (!pts.every(isPt) || pts.length < MIN[kind] || (kind === 'note' && pts.length !== 1)) continue;
      const name = unq(r[0].trim()), it = Object.assign({ kind, name: auto.test(name) ? '' : name.slice(0, 80), color: COLORS.includes((r[11] || '').trim()) ? r[11].trim() : COL[kind], pts, far: false,
        created: ms((r[12] || '').trim()) || now, modified: ms((r[13] || '').trim()) || now }, approx ? { approx } : {}, kind === 'note' ? { note: unq(r[10] || '').slice(0, 2000), id: rid(), synced: false } : {});
      if (items.some(x => same(x, it))) continue; // už je v modelu
      items.push(it); n++; last = it;
    }
    return { n, last, out, nogeo };
  };
  const fileIn = Object.assign(document.createElement('input'), { type: 'file', accept: '.csv,text/csv', hidden: true });
  root.appendChild(fileIn);
  fileIn.addEventListener('change', () => {
    const f = fileIn.files[0]; if (!f) return;
    f.text().then(importCsv).then(r => { if (!r.n && !r.out && !r.nogeo && !items.length) { alert(L.impErr); return; }
      info = `${L.impOk}: ${r.n}` + (r.out ? ` · ${L.impOut}: ${r.out}` : '') + (r.nogeo ? ` · ${L.impNoGeo}: ${r.nogeo}` : '');
      if (r.last) sel = r.last; save(); rebuild(); render(); track('splat-mereni-import', { n: r.n }); })
      .catch(() => alert(L.impErr)).finally(() => { fileIn.value = ''; });
  });

  // ---------- kreslení ----------
  const start = kind => {
    draw = { kind, pts: [], far: false }; sel = null; msg = ''; hover = null; info = '';
    if (state.gamingControls) state.gamingControls = false; // zamčená myš by nešla klikat
    if (state.cameraMode === 'anim') state.cameraMode = 'orbit'; // oblet by ujížděl pod rukou
    rebuild(); render();
  };
  const stop = ok => {
    if (!draw) return;
    const d = draw; draw = null; hover = null; msg = '';
    let it = null;
    if (ok && d.pts.length >= MIN[d.kind]) { const now = Date.now(); it = Object.assign({ kind: d.kind, name: '', color: COL[d.kind], pts: d.pts, far: d.far, created: now, modified: now }, d.kind === 'note' ? { note: '', id: rid(), synced: false } : {});
      items.push(it); sel = it; save(); track(d.kind === 'note' ? 'splat-poznamka' : 'splat-mereni', { typ: d.kind }); }
    rebuild(); render();
    if (it && it.kind === 'note') box.querySelector('.it.sel input')?.focus(); // nová poznámka: rovnou psát název
  };
  const pickAt = async (x, y) => { // x, y v px plátna
    const r = await picker.pickSurface(x / canvas.clientWidth, y / canvas.clientHeight);
    return r ? [r.position.x, r.position.y, r.position.z] : null;
  };
  // velikost pixelu v bodě (m); z dálky je bod nepřesný
  const pxSize = p => { const a = project(p), r = cam.entity.right, b = project([p[0] + r.x, p[1] + r.y, p[2] + r.z]); return a && b ? scale / Math.max(1e-6, Math.hypot(a[0] - b[0], a[1] - b[1])) : 0; };

  // ---------- promítání ----------
  const vec = p => V.set(p[0], p[1], p[2]);
  const depth = p => { const c = cam.entity.getPosition(), f = cam.entity.forward; return (p[0] - c.x) * f.x + (p[1] - c.y) * f.y + (p[2] - c.z) * f.z; };
  const project = p => { if (depth(p) <= cam.nearClip) return null; const s = cam.worldToScreen(vec(p)); return [s.x, s.y]; };
  const segment = (a, b) => { // úsečka oříznutá rovinou kamery
    const da = depth(a), db = depth(b), n = cam.nearClip + 1e-3;
    if (da <= n && db <= n) return null;
    const cut = (p, q, dp, dq) => p.map((v, i) => v + (q[i] - v) * (n + 1e-3 - dp) / (dq - dp));
    const s = project(da <= n ? cut(a, b, da, db) : a), t = project(db <= n ? cut(b, a, db, da) : b);
    return s && t ? [s, t] : null;
  };

  // ---------- kresba přes scénu ----------
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (t, c, p) => { const e = document.createElementNS(NS, t); e.setAttribute('class', c); p.appendChild(e); return e; };
  let shapes = [];
  const PIN = 'M0 0C-2-6-9-10-9-17A9 9 0 1 1 9-17C9-10 2-6 0 0Z'; // špendlík, hrot v bodě
  const rebuild = () => { // prvky se zakládají znovu jen při změně měření, při pohybu kamery se jen posouvají
    svg.innerHTML = ''; lbs.innerHTML = ''; shapes = []; dirty = true;
    [...items, ...(draw ? [draw] : [])].forEach((it, i) => {
      const g = mk('g', '', svg); g.style.setProperty('--c', it.color || COL[it.kind]);
      const s = { it, i, g, fl: it.kind === 'area' ? mk('polygon', 'fl', g) : null, cs: mk('path', 'case', g), ln: mk('path', 'ln', g), rub: it === draw ? mk('path', 'rub', g) : null, pt: [], lb: [] };
      it.pts.forEach((p, j) => {
        let c;
        if (it.kind === 'note') { c = mk('g', 'pin' + (sel === it ? ' sel' : ''), g); mk('path', 'pb', c).setAttribute('d', PIN); const h = mk('circle', 'ph', c); h.setAttribute('cy', -17); h.setAttribute('r', 3.6); }
        else { c = mk('circle', 'pt', g); c.setAttribute('r', TOUCH ? 10 : 6); }
        if (it !== draw) handle(c, it, j); s.pt.push(c);
      });
      shapes.push(s); labels(s);
    });
  };
  const labels = s => { // popisky: hodnota měření, u vybraného i délky jednotlivých úseků
    const { it } = s; s.lb.forEach(l => l.el.remove()); s.lb = [];
    const add = (html, at, small) => { const el = document.createElement('div'); el.className = 'lb' + (small ? ' s' : ''); el.innerHTML = html; lbs.appendChild(el); s.lb.push({ el, at }); };
    const p = it.pts;
    if (it.kind === 'note') { if (it !== draw && it.name) { add(esc(it.name), p[0]); s.lb[0].el.classList.add('n'); } return; }
    if (it === draw || p.length < 2) return;
    if (sel === it && (p.length > 2 || it.kind === 'area')) for (let k = 0; k < (it.kind === 'area' ? p.length : p.length - 1); k++) {
      const a = p[k], b = p[(k + 1) % p.length]; add(fLen(d3(a, b) * scale), a.map((v, j) => (v + b[j]) / 2), true);
    }
    const at = it.kind === 'area' ? p.reduce((m, q) => m.map((v, j) => v + q[j] / p.length), [0, 0, 0]) : p.length === 2 ? p[0].map((v, j) => (v + p[1][j]) / 2) : p[p.length - 1];
    add((it.name ? esc(it.name) + ' · ' : '') + `<b>${main(it)}</b>`, at);
  };
  const handle = (c, it, j) => { // posun bodu tažením, pravé tlačítko bod smaže
    c.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault(); e.stopPropagation(); c.setPointerCapture(e.pointerId);
      const hold = e.pointerType === 'touch' ? setTimeout(() => { if (!moved) { end({ type: 'hold' }); remove(); } }, 650) : 0;
      const was = it.pts[j], x0 = e.clientX, y0 = e.clientY; let next = null, busy = false, moved = false;
      if (sel !== it || !isOpen) { sel = it; isOpen = true; render(); if (it.kind === 'note') rebuild(); else shapes.forEach(labels); dirty = true; }
      const go = async () => { if (busy || !next) return; busy = true; const [x, y] = next; next = null;
        const p = await pickAt(x, y); if (p) { it.pts[j] = p; labels(shapes.find(s => s.it === it)); dirty = true; } busy = false; if (next) go(); };
      const mv = ev => { if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return; const r = canvas.getBoundingClientRect(); moved = true; next = [ev.clientX - r.left, ev.clientY - r.top]; go(); };
      const end = ev => { clearTimeout(hold); c.removeEventListener('pointermove', mv); c.removeEventListener('pointerup', end); c.removeEventListener('pointercancel', end);
        if (ev.type === 'pointercancel') it.pts[j] = was;
        if (moved) { touch(it); setTimeout(changed, busy ? 120 : 0); } };
      c.addEventListener('pointermove', mv); c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    });
    let gone = false; // dlouhé podržení může vyvolat i contextmenu – bod se smí smazat jen jednou
    const remove = () => { if (!gone && it.pts.length > MIN[it.kind] && it.kind !== 'note') { gone = true; it.pts.splice(j, 1); touch(it); changed(); } };
    c.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); if (e.pointerType !== 'touch') remove(); });
  };
  const place = () => {
    const P = q => `${q[0].toFixed(1)},${q[1].toFixed(1)}`;
    for (const s of shapes) { // poznámky jsou vidět stále, měření jen s otevřeným panelem
      const vis = isOpen || s.it.kind === 'note';
      s.g.style.display = vis ? '' : 'none'; s.lb.forEach(({ el }) => { el.style.display = vis ? '' : 'none'; });
      if (!vis) continue;
      if (s.it.kind === 'note') {
        if (!s.it.pts.length) continue; // rozkreslená anotace ještě bez bodu
        const q = project(s.it.pts[0]), c = s.pt[0]; c.style.display = q ? '' : 'none'; if (q) c.setAttribute('transform', `translate(${q[0].toFixed(1)},${q[1].toFixed(1)})`);
        s.lb.forEach(({ el }) => { el.style.display = q ? '' : 'none'; if (q) el.style.transform = `translate(${q[0].toFixed(1)}px, ${q[1].toFixed(1)}px) translate(-50%, -100%) translateY(-30px)`; });
        continue;
      }
      const p = s.it.pts, n = p.length; let d = '';
      for (let k = 0; k < (s.it.kind === 'area' && n > 2 ? n : n - 1); k++) { const q = segment(p[k], p[(k + 1) % n]); if (q) d += `M${P(q[0])}L${P(q[1])}`; }
      s.cs.setAttribute('d', d); s.ln.setAttribute('d', d);
      const sp = p.map(project);
      if (s.fl) s.fl.setAttribute('points', n > 2 && sp.every(Boolean) ? sp.map(P).join(' ') : '');
      s.pt.forEach((c, k) => { const q = sp[k]; c.style.display = q ? '' : 'none'; if (q) { c.setAttribute('cx', q[0]); c.setAttribute('cy', q[1]); } });
      if (s.rub) { let r = ''; if (hover && n) { const a = segment(p[n - 1], hover); if (a) r += `M${P(a[0])}L${P(a[1])}`; if (s.it.kind === 'area' && n > 1) { const b = segment(hover, p[0]); if (b) r += `M${P(b[0])}L${P(b[1])}`; } } s.rub.setAttribute('d', r); }
      s.lb.forEach(({ el, at }) => { const q = project(at); el.style.display = q ? '' : 'none'; if (q) el.style.transform = `translate(${q[0].toFixed(1)}px, ${q[1].toFixed(1)}px) translate(-50%, -140%)`; });
    }
  };

  // ---------- napojení na viewer ----------
  const connect = h => {
    ({ app, state, events } = h); canvas = app.graphicsDevice.canvas;
    // při měření klik patří nám: viewer by jinak přeletěl / popošel / přesunul střed otáčení na kliknuté místo
    const fire = events.fire.bind(events), NAV = new Set(['navigateTo', 'orbitTarget:set', 'pick', 'mobileTap']);
    let quiet = 0; // viewer bod hledá asynchronně, jeho reakce na poslední klik proto může přijít až po dokončení měření
    events.fire = (n, ...a) => (draw || performance.now() < quiet) && (NAV.has(n) || (n === 'inputEvent' && a[0] === 'dblclick')) ? events : fire(n, ...a);
    const ready = p => {
      picker = p; cam = app.root.findComponent('camera'); V = cam.entity.getPosition().clone();
      openBtn.disabled = false; openBtn.title = ''; rebuild();
      syncFromMap().catch(() => {}); // poznámky: zjistit mapu modelu a převzít změny z ní
      window.addEventListener('storage', e => {
        if (mapId && e.key === MAPKEY()) syncFromMap().catch(() => {}); // mapa otevřená v jiné záložce
        else if (e.key === KEY && !draw) { // stejný model v jiné záložce: převzít jeho stav (jinak by si záložky navzájem přepisovaly měření)
          const sid = sel && (sel.id || items.indexOf(sel));
          try { load(e.newValue); } catch (er) {}
          sel = items.find(i => i.id ? i.id === sid : items.indexOf(i) === sid) || null;
          rebuild(); render();
        }
      });
      let last = '';
      app.on('frameend', () => { const m = cam.viewMatrix.data, q = cam.projectionMatrix.data; let k = `${canvas.clientWidth},${canvas.clientHeight},${q[0].toFixed(5)},${q[5].toFixed(5)}`; for (let i = 0; i < 16; i++) k += ',' + m[i].toFixed(5); if (k !== last || dirty) { last = k; dirty = false; place(); } });
      const loop = () => { if (dirty) { dirty = false; place(); } requestAnimationFrame(loop); }; // změny při stojící kameře (viewer pak nekreslí snímky)
      requestAnimationFrame(loop);
    };
    events.on('picker:ready', ready);

    // ťuknutí = bod (tažením se dál otáčí kamera, dva prsty = zoom)
    let down = null, touches = new Set(), lastTap = { t: 0, x: 0, y: 0 }, hb = false, hn = null;
    canvas.addEventListener('pointerdown', e => { if (e.isPrimary) touches.clear(); touches.add(e.pointerId); down = touches.size === 1 && !e.button ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; });
    canvas.addEventListener('pointercancel', e => { touches.delete(e.pointerId); down = null; });
    canvas.addEventListener('pointerup', e => {
      touches.delete(e.pointerId);
      const d = down; down = null;
      const tap = d && Math.hypot(e.clientX - d.x, e.clientY - d.y) <= 12 && e.timeStamp - d.t <= 600;
      if (!draw && GEO && picker && tap && e.pointerType === 'touch') { const r = canvas.getBoundingClientRect(); pickAt(e.clientX - r.left, e.clientY - r.top).then(touchPos).catch(() => {}); }
      if (!draw || !d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > (e.pointerType === 'touch' ? 12 : 5) || e.timeStamp - d.t > 600) return;
      quiet = performance.now() + 700;
      const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, cur = draw;
      const dbl = e.timeStamp - lastTap.t < 380 && Math.hypot(x - lastTap.x, y - lastTap.y) < 12;
      lastTap = { t: dbl ? 0 : e.timeStamp, x, y };
      queue = queue.then(async () => {
        if (draw !== cur) return;
        if (dbl) { if (cur.kind !== 'note' && cur.pts.length >= MIN[cur.kind]) stop(true); return; }
        const f = cur.kind === 'area' && cur.pts.length > 2 && project(cur.pts[0]); // klik na první roh = uzavření plochy
        if (f && Math.hypot(f[0] - x, f[1] - y) < 12) { stop(true); return; }
        const p = await pickAt(x, y); if (draw !== cur) return;
        if (!p) { msg = L.miss; render(); return; }
        if (GEO && e.pointerType === 'touch') touchPos(p);
        msg = ''; cur.pts.push(p); if (pxSize(p) > 0.04) cur.far = true;
        if (cur.kind === 'note') { stop(true); return; } // poznámka = jeden bod
        hover = null; rebuild(); render();
      }).catch(() => {});
    });
    // kurzor: souřadnice v terénu a náhled další úsečky
    const showPos = p => { if (GEO) posEl.innerHTML = p ? (() => { const w = wgs(p), j = sjtsk(p), t = GEO.rtk ? '' : '≈ '; return `${t}WGS 84: ${w[0].toFixed(6)}, ${w[1].toFixed(6)}<br>${t}S-JTSK: Y ${nf(j[0], 1)} · X ${nf(j[1], 1)}`; })() : ''; };
    canvas.addEventListener('pointermove', e => {
      if (!picker || e.buttons || e.pointerType === 'touch' || document.pointerLockElement || (!GEO && !(draw && draw.pts.length))) return;
      const r = canvas.getBoundingClientRect(); hn = [e.clientX - r.left, e.clientY - r.top];
      if (hb) return; hb = true;
      const run = async () => {
        while (hn) {
          const [x, y] = hn; hn = null; const p = await pickAt(x, y);
          showPos(p);
          if (draw && draw.pts.length && p) { hover = p; live(); dirty = true; }
          await new Promise(r => setTimeout(r, draw ? 30 : 90));
        }
        hb = false;
      };
      run().catch(() => { hb = false; });
    });
    canvas.addEventListener('pointerleave', () => { hn = null; setTimeout(() => showPos(null), 150); });
    // dotyk: souřadnice ťuknutého místa
    let posT = 0;
    const touchPos = p => { showPos(p); clearTimeout(posT); posT = setTimeout(() => showPos(null), 8000); };
    window.addEventListener('keydown', e => { // Enter = hotovo, Esc = zrušit, Backspace = zpět bod
      if (!draw || (e.target.closest && e.target.closest('input,textarea'))) return;
      if (e.key === 'Enter') queue.then(() => stop(true));
      else if (e.key === 'Escape') stop(false);
      else if (e.key === 'Backspace') { draw.pts.pop(); msg = ''; rebuild(); render(); }
      else return;
      e.preventDefault(); e.stopImmediatePropagation();
    }, true);
  };
  if (window.jgsViewer) connect(window.jgsViewer);
  else window.addEventListener('jgs:viewer', e => connect(e.detail), { once: true });
  render();
})();
