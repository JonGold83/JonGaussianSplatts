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
    miss: 'No surface here, try elsewhere.', del: 'Delete', clear: 'Delete all', clearQ: 'Delete all measurements of this model?', csv: 'Export CSV', empty: 'Nothing measured yet.', name: 'Name',
    far: 'Zoom in to the points for a more precise result.', nadir: 'Trained from vertical photos only: heights are approximate.', calib: 'Calibrate scale…', real: 'True length', use: 'Apply', reset: 'reset', scale: 'Scale', color: 'Colour', gps: 'Model scale estimated from photo GPS (±2 %).', approx: 'Position from standard GPS, about ±3 m',
    edit: TOUCH ? 'Drag a point to move it, long-press deletes it.' : 'Drag a point to move it, right-click deletes it.', loading: 'Loading the model…', close: 'Close', cols: ['Name', 'Type', 'Length m', 'Horizontal m', 'Elevation difference m', 'Area m2', 'Plan area m2', 'Perimeter m', 'Points (model x y z)', 'Points (S-JTSK Y X)'],
  } : {
    open: 'Měřit', line: 'Délka', area: 'Plocha', total: 'Délka', horiz: 'Vodorovně', dh: 'Převýšení', a3: 'Plocha', plan: 'Půdorys', perim: 'Obvod', slope: 'Sklon',
    hintLine: 'Klikej body na modelu. Ukončíš dvojklikem nebo Hotovo.', hintArea: 'Klikej rohy plochy. Ukončíš dvojklikem nebo Hotovo.', done: 'Hotovo', undo: 'Zpět bod', cancel: 'Zrušit',
    miss: 'Tady není povrch, zkus to vedle.', del: 'Smazat', clear: 'Smazat vše', clearQ: 'Smazat všechna měření tohoto modelu?', csv: 'Export CSV', empty: 'Zatím nic nezměřeno.', name: 'Název',
    far: 'Pro přesnější výsledek se k bodům přibliž.', nadir: 'Model jen z kolmých snímků: výšky jsou orientační.', calib: 'Kalibrovat měřítko…', real: 'Skutečná délka', use: 'Použít', reset: 'zrušit', scale: 'Měřítko', color: 'Barva', gps: 'Měřítko modelu je odhad podle GPS fotek (±2 %).', approx: 'Poloha z běžné GPS, přibližně ±3 m',
    edit: TOUCH ? 'Bod posuneš tažením, smažeš dlouhým podržením.' : 'Bod posuneš tažením, smažeš pravým tlačítkem.', loading: 'Načítám model…', close: 'Zavřít', cols: ['Název', 'Typ', 'Délka m', 'Vodorovně m', 'Převýšení m', 'Plocha m2', 'Půdorys m2', 'Obvod m', 'Body (model x y z)', 'Body (S-JTSK Y X)'],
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
  const SCALE0 = (GEO && GEO.scale) || 1; // měřítko modelu, který není v metrech

  // ---------- uložení ----------
  const KEY = 'jgs-mereni-' + file;
  const COL = { line: '#ffaf50', area: '#4da3ff' }, COLORS = ['#ffaf50', '#4da3ff', '#7bd88f', '#ff6b8a', '#c792ea', '#ffffff']; // stejné jako v mapě
  let items = [], scale = SCALE0; // items: { kind: 'line'|'area', name, color, pts: [[x,y,z]], far }
  const isPt = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s) {
      items = (s.items || []).filter(i => (i.kind === 'line' || i.kind === 'area') && Array.isArray(i.pts) && i.pts.every(isPt)).map(i => ({ kind: i.kind, name: String(i.name || ''), color: COLORS.includes(i.color) ? i.color : COL[i.kind], pts: i.pts, far: !!i.far }));
      if (s.scale > 0 && Number.isFinite(s.scale) && s.scale !== 1) scale = s.scale;
    }
  } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ scale, items: items.map(({ kind, name, color, pts, far }) => ({ kind, name, color, pts, far })) })); } catch (e) {} };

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
  const main = it => { const c = calc(it); return it.kind === 'line' ? fLen(c.len) : fArea(c.area); };
  const details = it => {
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
    <button type="button" class="open" aria-expanded="false" disabled title="${L.loading}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/></svg>${L.open}</button>
    <div class="box" hidden></div></div>`;
  stage.appendChild(root);
  const svg = root.querySelector('svg.ov'), lbs = root.querySelector('.lbs'), openBtn = root.querySelector('.open'), box = root.querySelector('.box'), panel = root.querySelector('.panel'), posEl = root.querySelector('.pos');
  // psaní v panelu nesmí ovládat kameru (viewer poslouchá klávesy na window), kliknutí nesmí projít do scény
  for (const t of ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'dblclick', 'wheel']) panel.addEventListener(t, e => e.stopPropagation());

  let app, state, events, picker, cam, canvas, V;   // rozhraní vieweru
  let isOpen = false, draw = null, sel = null, msg = '', calOpen = false; // draw = rozkreslené měření { kind, pts, far }
  let hover = null, dirty = true;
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
      box.innerHTML = `<div class="m">${msg || (draw.kind === 'line' ? L.hintLine : L.hintArea)}</div><div class="r live"></div>
        <div class="row w"><button data-a="done">${L.done}</button><button data-a="undo">${L.undo}</button><button data-a="cancel">${L.cancel}</button></div>`;
      live(); return;
    }
    box.innerHTML = `<div class="row w"><button data-a="line">${L.line}</button><button data-a="area">${L.area}</button></div>` +
      (items.length ? items.map((it, i) => `<div class="it${sel === it ? ' sel' : ''}" data-i="${i}" style="--c:${it.color}">
        <div class="hd"><i></i><input maxlength="60" value="${esc(it.name)}" placeholder="${esc(label({ ...it, name: '' }, i))}" aria-label="${L.name}"><b>${main(it)}</b><button class="x" data-a="del" title="${L.del}" aria-label="${L.del}">×</button></div>` +
        (sel === it ? details(it) + `<div class="cl">${COLORS.map(c => `<button data-a="col" data-c="${c}" style="background:${c}" aria-label="${L.color} ${c}" aria-pressed="${c === it.color}"></button>`).join('')}</div>` + (it.far ? `<div class="m">${L.far}</div>` : '') + (it.kind === 'line'
          ? (calOpen ? `<div class="cal"><span>${L.real}</span><input inputmode="decimal" class="calv"><span>m</span><button data-a="cal">${L.use}</button></div>` : `<button class="lnk" data-a="calo">${L.calib}</button>`) : '') : '') +
        '</div>').join('') + `<div class="m">${L.edit}</div>` : `<div class="m">${L.empty}</div>`) +
      (scale !== SCALE0 ? `<div class="m">${L.scale} ×${nf(scale / SCALE0, 4)} – <button class="lnk" data-a="calr">${L.reset}</button></div>` : '') +
      (SCALE0 !== 1 && scale === SCALE0 ? `<div class="m">${L.gps}</div>` : '') +
      (parseFloat(params.get('minpitch')) >= 50 ? `<div class="m">${L.nadir}</div>` : '') +
      (items.length ? `<div class="row"><button data-a="csv">${L.csv}</button><button data-a="clear">${L.clear}</button></div>` : '');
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
    const a = e.target.closest('[data-a]')?.dataset.a, host = e.target.closest('.it'), it = host && items[+host.dataset.i];
    if (a === 'line' || a === 'area') start(a);
    else if (a === 'done') queue.then(() => stop(true));
    else if (a === 'undo') { draw.pts.pop(); msg = ''; rebuild(); render(); }
    else if (a === 'cancel') stop(false);
    else if (a === 'del') { items.splice(items.indexOf(it), 1); if (sel === it) sel = null; changed(); }
    else if (a === 'col') { it.color = e.target.dataset.c; changed(); }
    else if (a === 'calo') { calOpen = true; render(); box.querySelector('.calv')?.focus(); }
    else if (a === 'cal') {
      const v = parseFloat(box.querySelector('.calv').value.replace(/\s/g, '').replace(',', '.')), now = calc(it).len;
      if (v > 0 && now > 0) { scale *= v / now; calOpen = false; changed(); }
    } else if (a === 'calr') { scale = SCALE0; changed(); }
    else if (a === 'clear') { if (confirm(L.clearQ)) { items = []; sel = null; changed(); } }
    else if (a === 'csv') csv();
    else if (it && e.target.tagName !== 'INPUT') { sel = sel === it ? null : it; calOpen = false; rebuild(); render(); }
  });
  box.addEventListener('input', e => { const h = e.target.closest('.it'); if (h && !e.target.classList.contains('calv')) { items[+h.dataset.i].name = e.target.value; save(); rebuild(); } });
  box.addEventListener('keydown', e => { if (e.key === 'Enter') { if (e.target.classList.contains('calv')) box.querySelector('[data-a="cal"]').click(); else e.target.blur(); } });
  const changed = () => { save(); rebuild(); render(); };

  const csv = () => {
    const n = v => v == null ? '' : lang === 'en' ? v.toFixed(3) : v.toFixed(3).replace('.', ',');
    const q = s => /^[=+\-@]/.test(s) ? `"'${s.replace(/"/g, '""')}"` : `"${s.replace(/"/g, '""')}"`;
    const rows = items.map((it, i) => { const c = calc(it);
      return [q(label(it, i)), q(L[it.kind]), n(c.len), n(c.hor), n(c.dh), n(c.area), n(c.plan), n(c.per), `"${it.pts.map(p => p.map(v => v.toFixed(3)).join(' ')).join(' | ')}"`, GEO ? `"${it.pts.map(p => sjtsk(p).map(v => v.toFixed(2)).join(' ')).join(' | ')}"` : ''].join(';'); });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + [L.cols.join(';'), ...rows].join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = file.replace(/\.[^.]+$/, '') + (lang === 'en' ? '-measurements.csv' : '-mereni.csv');
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    track('splat-mereni-export');
  };

  // ---------- kreslení ----------
  const start = kind => {
    draw = { kind, pts: [], far: false }; sel = null; msg = ''; hover = null;
    if (state.gamingControls) state.gamingControls = false; // zamčená myš by nešla klikat
    if (state.cameraMode === 'anim') state.cameraMode = 'orbit'; // oblet by ujížděl pod rukou
    rebuild(); render();
  };
  const stop = ok => {
    if (!draw) return;
    const d = draw; draw = null; hover = null; msg = '';
    if (ok && d.pts.length >= (d.kind === 'area' ? 3 : 2)) { const it = { kind: d.kind, name: '', color: COL[d.kind], pts: d.pts, far: d.far }; items.push(it); sel = it; save(); track('splat-mereni', { typ: d.kind }); }
    rebuild(); render();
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
  const rebuild = () => { // prvky se zakládají znovu jen při změně měření, při pohybu kamery se jen posouvají
    svg.innerHTML = ''; lbs.innerHTML = ''; shapes = []; dirty = true;
    [...items, ...(draw ? [draw] : [])].forEach((it, i) => {
      const g = mk('g', '', svg); g.style.setProperty('--c', it.color || COL[it.kind]);
      const s = { it, i, g, fl: it.kind === 'area' ? mk('polygon', 'fl', g) : null, cs: mk('path', 'case', g), ln: mk('path', 'ln', g), rub: it === draw ? mk('path', 'rub', g) : null, pt: [], lb: [] };
      it.pts.forEach((p, j) => { const c = mk('circle', 'pt', g); c.setAttribute('r', TOUCH ? 10 : 6); if (it !== draw) handle(c, it, j); s.pt.push(c); });
      shapes.push(s); labels(s);
    });
  };
  const labels = s => { // popisky: hodnota měření, u vybraného i délky jednotlivých úseků
    const { it } = s; s.lb.forEach(l => l.el.remove()); s.lb = [];
    const add = (html, at, small) => { const el = document.createElement('div'); el.className = 'lb' + (small ? ' s' : ''); el.innerHTML = html; lbs.appendChild(el); s.lb.push({ el, at }); };
    const p = it.pts; if (it === draw || p.length < 2) return;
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
      if (sel !== it) { sel = it; render(); shapes.forEach(labels); dirty = true; }
      const go = async () => { if (busy || !next) return; busy = true; const [x, y] = next; next = null;
        const p = await pickAt(x, y); if (p) { it.pts[j] = p; labels(shapes.find(s => s.it === it)); dirty = true; } busy = false; if (next) go(); };
      const mv = ev => { if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return; const r = canvas.getBoundingClientRect(); moved = true; next = [ev.clientX - r.left, ev.clientY - r.top]; go(); };
      const end = ev => { clearTimeout(hold); c.removeEventListener('pointermove', mv); c.removeEventListener('pointerup', end); c.removeEventListener('pointercancel', end);
        if (ev.type === 'pointercancel') it.pts[j] = was;
        if (moved) setTimeout(changed, busy ? 120 : 0); };
      c.addEventListener('pointermove', mv); c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    });
    let gone = false; // dlouhé podržení může vyvolat i contextmenu – bod se smí smazat jen jednou
    const remove = () => { if (!gone && it.pts.length > (it.kind === 'area' ? 3 : 2)) { gone = true; it.pts.splice(j, 1); changed(); } };
    c.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); if (e.pointerType !== 'touch') remove(); });
  };
  const place = () => {
    svg.style.display = lbs.style.display = isOpen ? '' : 'none';
    if (!isOpen) return;
    const P = q => `${q[0].toFixed(1)},${q[1].toFixed(1)}`;
    for (const s of shapes) {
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
        if (dbl) { if (cur.pts.length >= (cur.kind === 'area' ? 3 : 2)) stop(true); return; }
        const f = cur.kind === 'area' && cur.pts.length > 2 && project(cur.pts[0]); // klik na první roh = uzavření plochy
        if (f && Math.hypot(f[0] - x, f[1] - y) < 12) { stop(true); return; }
        const p = await pickAt(x, y); if (draw !== cur) return;
        if (!p) { msg = L.miss; render(); return; }
        if (GEO && e.pointerType === 'touch') touchPos(p);
        msg = ''; cur.pts.push(p); if (pxSize(p) > 0.04) cur.far = true;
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
