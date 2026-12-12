// Kompas, minimapa, odkaz na pohled a export PNG v novém vieweru (viewer2/). Samostatný soubor, vkládá se přes
// viewer2-patches/body-extras.html. Rozhraní vieweru dostane událostí 'jgs:viewer'; polohu kamery čte a nastavuje
// funkcemi jgsView / jgsGoto / jgsSet (doplňuje je viewer2-patches/apply.py). Sever a poloha modelu: geo.js.
(() => {
  const params = new URLSearchParams(location.search);

  // ---------- odkaz na pohled: #v=px,py,pz,tx,ty,tz,fov,režim (o = orbit, f = let, w = chůze) ----------
  const parse = () => {
    const a = (/^#v=([-\d.,]+),([ofw])$/.exec(location.hash) || [])[1]?.split(',').map(Number);
    if (!a || a.length !== 7 || !a.every(Number.isFinite) || !(a[6] >= 5 && a[6] <= 150)) return null;
    const p = a.slice(0, 3), t = a.slice(3, 6);
    return Math.hypot(...p.map((v, i) => v - t[i])) > 1e-4 ? { p, t, fov: a[6], mode: { o: 'orbit', f: 'fly', w: 'walk' }[location.hash.slice(-1)] } : null;
  };
  const link = parse();
  // index.html předá nastavení scény; s odkazem se výchozí kamera nahradí pohledem z odkazu a oblet se nespustí
  window.jgsStart = settings => !link ? {} : {
    noanim: true,
    settings: Promise.resolve(settings).then(s => {
      const c = { position: link.p, target: link.t, fov: link.fov };
      return s.version === 2 ? { ...s, cameras: [{ initial: c }], startMode: 'default' } : { ...s, camera: { ...s.camera, ...c, startAnim: 'none' } };
    })
  };
  if (params.has('noui')) return;

  const stage = document.getElementById('stage');
  const file = (params.get('content') || '').split('/').pop();
  const lang = (() => {
    const p = params.get('lang');
    if (p === 'cs' || p === 'en') return p;
    try { const s = localStorage.getItem('lang'); if (s === 'cs' || s === 'en') return s; } catch (e) {}
    return (navigator.languages || [navigator.language || '']).some(l => /^(cs|sk)/i.test(l)) ? 'cs' : 'en';
  })();
  const L = lang === 'en'
    ? { north: 'Compass – click to face north', map: 'Mini map', link: 'Link to this view', png: 'Save view as PNG', copied: 'Link to this view copied', prompt: 'Link to this view:', busy: 'Rendering image…', fail: 'The image could not be saved.', N: 'N', go: 'Click to move there', name: 'view' }
    : { north: 'Kompas – kliknutím k severu', map: 'Minimapa', link: 'Odkaz na tento pohled', png: 'Uložit pohled jako PNG', copied: 'Odkaz na tento pohled je ve schránce', prompt: 'Odkaz na tento pohled:', busy: 'Připravuji snímek…', fail: 'Snímek se nepodařilo uložit.', N: 'S', go: 'Kliknutím se tam přesuneš', name: 'pohled' };
  const TOUCH = matchMedia('(pointer:coarse)').matches, SMALL = matchMedia('(max-width:900px)').matches;
  const track = (n, d) => { try { window.umami?.track(n, d); } catch (e) {} };

  // ---------- poloha v terénu ----------
  const G = window.JGS_GEO, GEO = G && G.sites[G.files[file]];
  const lin = (a, p) => a[0] + a[1] * p[0] + a[2] * p[1] + a[3] * p[2];
  const ll = p => GEO.wgs.map(a => lin(a, p));
  const NORTH = (() => { // směr k severu v rovině xz vieweru
    const n = GEO ? [GEO.wgs[0][1], GEO.wgs[0][3]] : G && G.north && G.north[file];
    if (!n) return null;
    const k = Math.hypot(...n); return n.map(v => v / k);
  })();
  const EAST = NORTH && [-NORTH[1], NORTH[0]];

  // ---------- vzhled ----------
  const css = document.createElement('style');
  css.textContent = `
    #jgsn { position:absolute; top:12px; right:12px; z-index:3; display:flex; flex-direction:column; gap:6px; font:13px system-ui,-apple-system,"Segoe UI",sans-serif; }
    #jgsn button { width:36px; height:36px; padding:0; display:grid; place-items:center; color:#e6e3e0; background:rgba(14,15,17,.88); border:1px solid #2a2d32; border-radius:8px; cursor:pointer; touch-action:manipulation; }
    #jgsn button:hover:not(:disabled) { border-color:#ffaf50; color:#ffaf50; }
    #jgsn button:disabled { opacity:.45; cursor:default; }
    #jgsn button.on { background:#ffaf50; border-color:#ffaf50; color:#0e0f11; }
    #jgsn button svg { width:19px; height:19px; }
    #jgsn .north { border-radius:50%; } #jgsn .north svg { width:34px; height:34px; }
    #jgsmap { position:absolute; top:12px; right:56px; z-index:3; width:210px; height:210px; border:1px solid #2a2d32; border-radius:10px; overflow:hidden; background:#16181b; }
    #jgsmap[hidden] { display:none; }
    #jgsmap .leaflet-container { width:100%; height:100%; background:#16181b; cursor:pointer; font:9px system-ui,sans-serif; }
    #jgsmap .leaflet-control-attribution { background:rgba(14,15,17,.6); color:#b9bec6; font-size:9px; padding:0 4px; }
    #jgsmap .cam { pointer-events:none; } #jgsmap .cam svg { display:block; overflow:visible; }
    #jgsn-toast { position:absolute; left:50%; bottom:72px; transform:translateX(-50%); z-index:5; max-width:calc(100vw - 40px); background:rgba(14,15,17,.92); color:#e6e3e0; border:1px solid #2a2d32; border-radius:8px; padding:7px 12px; font:13px system-ui,sans-serif; opacity:0; transition:opacity .2s; pointer-events:none; }
    #jgsn-toast.on { opacity:1; }
    @media (max-width:520px) { #jgsn button { width:38px; height:38px; } #jgsm .pos { right:60px !important; } #jgsmap { top:auto; right:auto; left:12px; bottom:100px; width:130px; height:130px; } }
  `;
  document.head.appendChild(css);
  const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const btn = (cls, title, html) => `<button type="button" class="${cls}" title="${title}" aria-label="${title}" disabled>${html}</button>`;
  const needle = `<g class="ndl"><path d="M17 4.5 21 17h-8z" fill="#ff5a4d"/><path d="M17 29.5 13 17h8z" fill="#d7dade"/></g>`;
  const root = document.createElement('div'); root.id = 'jgsn';
  root.innerHTML = (NORTH ? btn('north', L.north, `<svg viewBox="0 0 34 34">${needle}</svg>`) : '') +
    (GEO ? btn('map', L.map, ic('<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>')) : '') +
    btn('link', L.link, ic('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>')) +
    btn('png', L.png, ic('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'));
  stage.appendChild(root);
  const toastEl = document.createElement('div'); toastEl.id = 'jgsn-toast'; stage.appendChild(toastEl);
  let toastT = 0;
  const toast = (s, ms = 2500) => { toastEl.textContent = s; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), ms); };
  const $ = c => root.querySelector('.' + c);
  // klik na tlačítko nesmí projít do scény ani nechat klávesy (WASD) viset na tlačítku
  for (const t of ['pointerdown', 'pointerup', 'dblclick', 'wheel']) root.addEventListener(t, e => e.stopPropagation());
  root.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
  root.addEventListener('click', e => { if (e.detail) e.target.closest('button')?.blur(); });

  let viewer, app, state, events, cam, canvas;
  const view = () => viewer.jgsView(); // { p: poloha kamery, t: bod pohledu, fov }
  // vodorovný směr pohledu (z vektoru „vpravo“, takže platí i při pohledu kolmo dolů) a azimut od severu
  const heading = () => { const r = cam.entity.right, f = [r.z, -r.x]; return Math.atan2(f[0] * EAST[0] + f[1] * EAST[1], f[0] * NORTH[0] + f[1] * NORTH[1]); };

  // ---------- kompas ----------
  let spin = 0;
  const faceNorth = () => { // otočení kolem bodu pohledu (v letu a chůzi na místě), kratší stranou
    if (state.cameraMode === 'anim') state.cameraMode = 'orbit';
    const orbit = state.cameraMode === 'orbit', v = view(), h = heading(), t0 = performance.now(), id = ++spin;
    const c = orbit ? v.t : v.p, o = orbit ? v.p : v.t, dx = o[0] - c[0], dz = o[2] - c[2];
    const stopSpin = () => { spin++; };
    canvas.addEventListener('pointerdown', stopSpin, { once: true }); canvas.addEventListener('wheel', stopSpin, { once: true });
    const step = now => {
      if (id !== spin) return;
      const k = Math.min(1, (now - t0) / 600), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, a = -h * e; // azimut roste po směru hodin = od severu k východu
      const s = Math.sin(a), q = Math.cos(a), m = [c[0] + dx * q - dz * s, o[1], c[2] + dx * s + dz * q];
      if (orbit) viewer.jgsSet(m, c, v.fov); else viewer.jgsSet(c, m, v.fov);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step); track('splat-sever');
  };

  // ---------- odkaz ----------
  const viewUrl = () => {
    const v = view(), n = x => String(+x.toFixed(3)), m = { fly: 'f', walk: 'w' }[state.cameraMode] || 'o';
    return `${location.origin}${location.pathname}${location.search}#v=${[...v.p, ...v.t].map(n).join(',')},${+v.fov.toFixed(1)},${m}`;
  };
  window.jgsViewUrl = viewUrl;   // pro přepínač jazyka v horní liště (po přepnutí zůstane stejný záběr)
  const share = async () => {
    const url = viewUrl(); track('splat-odkaz');
    if (TOUCH && navigator.share) { try { await navigator.share({ title: document.title, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast(L.copied); } catch (e) { prompt(L.prompt, url); }
  };
  const goLink = l => { if (l) viewer.jgsGoto(l.p, l.t, l.fov); };

  // ---------- PNG ----------
  const drawOverlay = (c, k) => { // měření (viewer-measure.js) do snímku tak, jak jsou právě na obrazovce
    const ov = document.querySelector('#jgsm svg.ov');
    if (ov && ov.style.display !== 'none') {
      c.save(); c.scale(k, k);
      for (const el of ov.querySelectorAll('polygon, path, circle')) {
        const s = getComputedStyle(el); if (s.display === 'none' || el.classList.contains('rub')) continue;
        const p = new Path2D();
        if (el.tagName === 'path') { const d = el.getAttribute('d'); if (!d) continue; p.addPath(new Path2D(d)); }
        else if (el.tagName === 'circle') { if (!el.hasAttribute('cx')) continue; p.arc(+el.getAttribute('cx'), +el.getAttribute('cy'), +el.getAttribute('r') * .7, 0, 7); }
        else { const d = el.getAttribute('points'); if (!d) continue; p.addPath(new Path2D('M' + d.split(' ').join('L') + 'Z')); }
        c.lineJoin = c.lineCap = 'round';
        if (s.fill !== 'none') { c.globalAlpha = +s.fillOpacity; c.fillStyle = s.fill; c.fill(p); c.globalAlpha = 1; }
        if (s.stroke !== 'none') { c.strokeStyle = s.stroke; c.lineWidth = parseFloat(s.strokeWidth); c.stroke(p); }
      }
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const st = stage.getBoundingClientRect();
      for (const el of document.querySelectorAll('#jgsm .lb')) {
        if (el.style.display === 'none') continue;
        const r = el.getBoundingClientRect(), x = r.left - st.left, y = r.top - st.top;
        c.fillStyle = 'rgba(14,15,17,.88)'; c.beginPath(); c.roundRect ? c.roundRect(x, y, r.width, r.height, 6) : c.rect(x, y, r.width, r.height); c.fill();
        c.fillStyle = '#e6e3e0'; c.font = `600 ${getComputedStyle(el).fontSize} system-ui,sans-serif`; c.fillText(el.textContent, x + r.width / 2, y + r.height / 2 + .5);
      }
      c.restore();
    }
    if (NORTH) { // směrovka k severu vpravo nahoře
      c.save(); c.scale(k, k); c.translate(canvas.clientWidth - 34, 34);
      c.beginPath(); c.arc(0, 0, 20, 0, 7); c.fillStyle = 'rgba(14,15,17,.7)'; c.fill();
      c.rotate(-heading());
      const tri = (pts, col) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.fillStyle = col; c.fill(); };
      tri([[0, -15], [5, 0], [-5, 0]], '#ff5a4d'); tri([[0, 15], [-5, 0], [5, 0]], '#d7dade');
      c.restore();
    }
  };
  let busy = false;
  const png = async () => {
    if (busy) return; busy = true; $('png').disabled = true; toast(L.busy, 20000);
    const wasPaused = state.animationPaused;
    try {
      if (state.cameraMode === 'anim') state.animationPaused = true; // oblet po dobu snímku stojí
      const w = canvas.clientWidth, h = canvas.clientHeight, k = Math.max(1, Math.min(3840 / Math.max(w, h), TOUCH ? 3 : 2));
      const W = Math.round(w * k), H = Math.round(h * k);
      const shot = await viewer.captureFrame({ width: W, height: H, supersample: W * H < 2.6e6 ? 2 : 1 });
      const raw = atob(shot.data), px = new Uint8ClampedArray(raw.length);
      for (let i = 0; i < raw.length; i++) px[i] = i % 4 === 3 ? 255 : raw.charCodeAt(i);
      const cv = document.createElement('canvas'); cv.width = shot.width; cv.height = shot.height;
      const c = cv.getContext('2d'); c.putImageData(new ImageData(px, shot.width, shot.height), 0, 0);
      drawOverlay(c, shot.width / w);
      const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
      const d = new Date(), z = n => String(n).padStart(2, '0');
      const name = `${file.replace(/\.[^.]+$/, '')}-${L.name}-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.png`;
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
      toast(`PNG ${cv.width} × ${cv.height} px`); track('splat-png');
    } catch (e) { console.error(e); toast(L.fail, 4000); }
    state.animationPaused = wasPaused; busy = false; $('png').disabled = false;
  };

  // ---------- minimapa ----------
  const LF = '../vendor/leaflet/leaflet.min.';   // Leaflet je hostovaný lokálně (vendor/), žádné CDN
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  let box, map, mk, cone, sight, mapOn = false, loading = null;
  const buildMap = async () => {
    const st = document.createElement('link'); st.rel = 'stylesheet'; st.href = LF + 'css'; document.head.appendChild(st);
    await Promise.all([window.L ? 0 : load(LF + 'js'), window.MAPS ? 0 : load('../maps.js').catch(() => {})]);
    const F = window.L, o = ll([0, 0, 0]), inB = b => b && o[0] > b[0][0] && o[0] < b[1][0] && o[1] > b[0][1] && o[1] < b[1][1];
    const vers = m => m.layers || [m], has = x => (x.files || []).includes(file);
    const M = (window.MAPS || []).find(m => has(m) || vers(m).some(has)) || (window.MAPS || []).find(m => inB(m.bounds) || vers(m).some(v => inB(v.bounds)));
    const v = M && (vers(M).find(has) || vers(M)[0]);
    map = F.map(box, { zoomControl: false, attributionControl: true, zoomSnap: .25, maxZoom: 22, keyboard: false, doubleClickZoom: false });
    map.attributionControl.setPrefix(false);
    F.tileLayer('https://ags.cuzk.gov.cz/arcgis1/rest/services/ORTOFOTO_WM/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 20, maxZoom: 22, attribution: '© ČÚZK' }).addTo(map);
    if (v && v.bounds && v.maxz) F.tileLayer(v.tiles ? `${/^https?:/.test(v.tiles) ? '' : window.MAPS_TILES}${v.tiles}ortho/{z}/{x}/{y}.webp` : window.mmeTiles(v.id), { tms: !v.tiles, bounds: v.bounds, minZoom: 12, maxNativeZoom: v.maxz, maxZoom: 22 }).addTo(map);
    const focus = M && (M.focus || (v && v.bounds));
    map.fitBounds(focus && inB(M.focus || v.bounds) ? focus : F.latLng(o).toBounds(140));
    map.setZoom(map.getZoom() - .75, { animate: false }); // kolem objektu zbude místo na značku kamery
    sight = F.polyline([], { color: '#ffaf50', weight: 1.5, dashArray: '3 4', interactive: false }).addTo(map);
    mk = F.marker(o, { interactive: false, keyboard: false, icon: F.divIcon({ className: 'cam', iconSize: [60, 60], html: '<svg width="60" height="60" viewBox="-30 -30 60 60"><g><path d="M0 0-17-27A32 32 0 0 1 17-27Z" fill="#ffaf50" fill-opacity=".45"/><circle r="5.5" fill="#ffaf50" stroke="#0e0f11" stroke-width="1.5"/></g></svg>' }) }).addTo(map);
    cone = mk.getElement().querySelector('g');
    map.on('click', e => moveTo(e.latlng)); map.on('move', () => { key = ''; });
    key = ''; update();
  };
  const moveTo = g => { // posun pohledu na místo v mapě, výška a směr zůstanou
    if (state.cameraMode === 'anim') state.cameraMode = 'orbit';
    const orbit = state.cameraMode === 'orbit', w = view(), c = orbit ? w.t : w.p, [A, B] = GEO.wgs;
    const u = g.lat - A[0] - A[2] * c[1], s = g.lng - B[0] - B[2] * c[1], det = A[1] * B[3] - A[3] * B[1];
    const dx = (u * B[3] - s * A[3]) / det - c[0], dz = (s * A[1] - u * B[1]) / det - c[2];
    const sh = q => [q[0] + dx, q[1], q[2] + dz];
    (orbit ? viewer.jgsGoto : viewer.jgsSet)(sh(w.p), sh(w.t), w.fov); track('splat-minimapa-klik');
  };
  const setMap = (on, user) => {
    mapOn = on; $('map').classList.toggle('on', on); $('map').setAttribute('aria-pressed', String(on));
    if (!box) {
      box = document.createElement('div'); box.id = 'jgsmap'; box.title = L.go; stage.appendChild(box);
      const inner = document.createElement('div'); box.appendChild(inner); const outer = box; box = inner; box.outer = outer;
      for (const t of ['pointerdown', 'pointerup', 'pointermove', 'dblclick', 'wheel', 'click', 'keydown']) outer.addEventListener(t, e => e.stopPropagation());
    }
    box.outer.hidden = !on;
    if (on && !loading) loading = buildMap().catch(e => { console.warn('minimapa', e); setMap(false); loading = null; });
    if (on && map) { map.invalidateSize(); key = ''; update(); }
    if (user) { try { localStorage.setItem('jgs-minimapa', on ? '1' : '0'); } catch (e) {} if (on) track('splat-minimapa'); }
  };

  // ---------- překreslení při pohybu kamery ----------
  let key = '', ndl;
  const update = () => {
    const p = cam.entity.getPosition(), h = NORTH ? heading() : 0, k = [p.x, p.y, p.z].map(x => x.toFixed(3)).join() + h.toFixed(4);
    if (k === key) return; key = k;
    if (ndl) ndl.setAttribute('transform', `rotate(${(-h * 180 / Math.PI).toFixed(2)} 17 17)`);
    if (map && mapOn && mk) {
      const g = window.L.latLng(ll([p.x, p.y, p.z])), z = map.getSize(), q = map.latLngToContainerPoint(g), e = 9; // kamera mimo výřez: značka na okraji
      mk.setLatLng(map.containerPointToLatLng([Math.max(e, Math.min(z.x - e, q.x)), Math.max(e, Math.min(z.y - e, q.y))]));
      cone.setAttribute('transform', `rotate(${(h * 180 / Math.PI).toFixed(1)})`);
      const m = state.cameraMode; sight.setLatLngs(m === 'orbit' || m === 'anim' ? [g, ll(view().t)] : []);
    }
  };

  const connect = h => {
    viewer = h; ({ app, state, events } = h); canvas = app.graphicsDevice.canvas;
    events.on('picker:ready', () => {
      cam = app.root.findComponent('camera'); ndl = root.querySelector('.ndl');
      root.querySelectorAll('button').forEach(b => { b.disabled = false; });
      $('north')?.addEventListener('click', faceNorth);
      $('link').addEventListener('click', share); $('png').addEventListener('click', png);
      $('map')?.addEventListener('click', () => setMap(!mapOn, true));
      app.on('frameend', update); update();
      if (link) { if (link.mode !== 'walk' && state.cameraMode !== link.mode) state.cameraMode = link.mode; }
      addEventListener('hashchange', () => goLink(parse()));
      if (GEO) { let s = null; try { s = localStorage.getItem('jgs-minimapa'); } catch (e) {} if (s ? s === '1' && !SMALL : !SMALL) setMap(true); }
    });
  };
  if (window.jgsViewer) connect(window.jgsViewer);
  else window.addEventListener('jgs:viewer', e => connect(e.detail), { once: true });
})();
