// Horní lišta pro splatviewer.html: Zpět · název scény · přepínač nebe.
// Do exportu z LichtFeld Studia se vkládá jediným řádkem před </body>:
//   <script src="viewer-topbar.js"></script>
// Pro viewer v podsložce (viewer2/) se přidá data-root="../": odkaz Zpět i nebe se berou
// z kořene webu a pravidla pro canvas starého vieweru se nepoužijí (nový viewer má vlastní #stage).
(() => {
  const ROOT = document.currentScript?.dataset.root ?? '';
  // favicon webu (špendlík se splatem) i ve viewerech
  if (!document.querySelector('link[rel="icon"]')) {
    const ic = document.createElement('link'); ic.rel = 'icon'; ic.type = 'image/svg+xml'; ic.href = ROOT + 'favicon.svg';
    document.head.appendChild(ic);
  }
  // statistika návštěv (Umami, bez cookies, jen na jongold83.github.io) – viewery nemají vlastní <head> pod kontrolou
  if (!document.querySelector('script[data-website-id]')) {
    const u = document.createElement('script'); u.defer = true; u.src = 'https://cloud.umami.is/script.js';
    u.dataset.websiteId = 'dd579e3c-1abd-4ba5-bb3b-7b4e7224e8c7'; u.dataset.domains = 'jongold83.github.io';
    document.head.appendChild(u);
  }
  const INTERIOR = new URLSearchParams(location.search).has('interior');
  // bez přepínače nebe: stránka s mapou (data-nosky) a interiéry (?interior – nebe by prosvítalo v rozích)
  const NOSKY = !!document.currentScript?.dataset.nosky || INTERIOR;
  if (INTERIOR && new URLSearchParams(location.search).has('skybox')) {   // interiér nikdy s nebem
    const p = new URLSearchParams(location.search); p.delete('skybox');
    location.replace(location.pathname + '?' + p.toString().replace(/=(?=&|$)/g, ''));
    return;
  }
  const BAR = 48;                 // výška lišty v px
  // tlačítko „Jak měřit“ (okno s návodem, help-overlay.js se načte až po kliknutí): jen tam, kde se měří = mapa a viewer2 (data-root), ne ve starém vieweru
  const HELP = !!ROOT && !new URLSearchParams(location.search).has('noui');
  const HELP_MODE = /map\.html$/.test(location.pathname) ? '2d' : '3d';
  const SKYBOX = ROOT + 'nebe_4k.jpg';   // stejná panorama jako v indexu
  const KEY = 'skybox';           // sdílené s indexem (localStorage)

  const params = new URLSearchParams(location.search);
  const file = params.get('content') || '';
  const fileName = file.split('/').pop();
  const title = params.get('title') || fileName.replace(/\.sog$/i, '').replace(/_/g, ' ');
  const skyOn = params.has('skybox');
  // jazyk: ?lang= (předává index), jinak volba z indexu (localStorage), jinak jazyk prohlížeče
  const lang = (() => {
    const p = params.get('lang');
    if (p === 'cs' || p === 'en') return p;
    try { const s = localStorage.getItem('lang'); if (s === 'cs' || s === 'en') return s; } catch (e) {}
    return (navigator.languages || [navigator.language || '']).some(l => /^(cs|sk)\b/i.test(l)) ? 'cs' : 'en';
  })();
  const L = lang === 'en'
    ? { back: 'Back', backTitle: 'Back to the list of splats', sky: 'Sky', skyTitle: 'Sky background', site: 'Drone Gaussian Splats', help: 'How to measure', helpTitle: 'Guide: measuring and annotating in the map and in 3D', langTitle: 'Language' }
    : { back: 'Zpět', backTitle: 'Zpět na seznam splatů', sky: 'Nebe', skyTitle: 'Zobrazení nebe', site: 'Gaussian Splaty z dronu', help: 'Jak měřit', helpTitle: 'Návod: měření a anotace v mapě i ve 3D', langTitle: 'Jazyk' };

  const css = `
    :root { --topbar:${BAR}px; }
    #topbar { position:fixed; top:0; left:0; right:0; height:var(--topbar); z-index:1000;
      display:flex; align-items:center; gap:14px; padding:0 max(14px, env(safe-area-inset-right)) 0 max(14px, env(safe-area-inset-left));
      background:#000; border-bottom:1px solid #1f2125; color:#e6e3e0;
      font-family:system-ui,-apple-system,"Segoe UI",sans-serif; font-size:14px; }
    #topbar * { pointer-events:auto; touch-action:manipulation; }
    #topbar .back { display:inline-flex; align-items:center; gap:6px; color:#e6e3e0; text-decoration:none;
      padding:6px 12px 6px 9px; border:1px solid #2a2d32; border-radius:8px; flex:none; transition:border-color .15s, color .15s; }
    #topbar .back:hover { border-color:#ffaf50; color:#ffaf50; }
    #topbar .title { min-width:0; flex:1; display:flex; flex-direction:column; line-height:1.2; }
    #topbar .title b { font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    #topbar .title small { color:#8a8f96; font-size:11px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    #topbar .switch { display:inline-flex; align-items:center; gap:9px; cursor:pointer; color:#8a8f96; user-select:none; flex:none; }
    #topbar .switch input { position:absolute; opacity:0; width:0; height:0; }
    #topbar .track { width:38px; height:22px; border-radius:11px; background:#26292e; position:relative; transition:background .15s; }
    #topbar .track::after { content:''; position:absolute; top:3px; left:3px; width:16px; height:16px; border-radius:50%;
      background:#8a8f96; transition:transform .15s, background .15s; }
    #topbar .switch input:checked + .track { background:rgba(255,175,80,.35); }
    #topbar .switch input:checked + .track::after { transform:translateX(16px); background:#ffaf50; }
    #topbar .switch input:focus-visible + .track { outline:2px solid #ffaf50; outline-offset:2px; }
    #topbar .help { display:inline-flex; align-items:center; gap:6px; flex:none; font:inherit; color:#e6e3e0; background:none; cursor:pointer;
      padding:6px 11px 6px 8px; border:1px solid #2a2d32; border-radius:8px; transition:border-color .15s, color .15s; }
    #topbar .help:hover { border-color:#ffaf50; color:#ffaf50; }
    #topbar .help:focus-visible { outline:2px solid #ffaf50; outline-offset:2px; }
    #topbar .lang { display:inline-flex; align-items:center; flex:none; font-size:12px; border:1px solid #2a2d32; border-radius:8px; padding:5px 4px; color:#8a8f96; }
    #topbar .lang button { font:inherit; color:inherit; background:none; border:0; cursor:pointer; padding:0 5px; }
    #topbar .lang button:hover { color:#e6e3e0; }
    #topbar .lang button[aria-pressed=true] { color:#ffaf50; font-weight:700; cursor:default; }
    #topbar .lang button:focus-visible { outline:2px solid #ffaf50; outline-offset:1px; border-radius:4px; }
    @media (max-width:520px) { #topbar .back .lbl, #topbar .switch .lbl, #topbar .title small, #topbar .help .lbl { display:none; } #topbar .help { padding:6px 8px; } }

    html, body { height:100%; background:#000; }
  ` + (ROOT ? '' : `
    /* scéna a UI vieweru začínají pod lištou (velikost renderu se bere z canvas.clientWidth/Height) */
    pc-app canvas { position:fixed; top:var(--topbar); left:0;
      width:100vw !important; height:calc(100% - var(--topbar)) !important; }
    #ui, #infoPanel { top:var(--topbar) !important; height:calc(100% - var(--topbar)) !important; }
  `);
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const esc = s => s.replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
  const bar = document.createElement('div');
  bar.id = 'topbar';
  bar.innerHTML = `
    <a class="back" href="${ROOT || './'}" title="${L.backTitle}">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
      <span class="lbl">${L.back}</span>
    </a>
    <div class="title"><b>${esc(title)}</b>${fileName ? `<small>${esc(fileName)}</small>` : ''}</div>
    ${HELP ? `<span class="lang" role="group" aria-label="${L.langTitle}" title="${L.langTitle}">
      <button type="button" data-l="cs" aria-pressed="${lang === 'cs'}">CZ</button><span aria-hidden="true">/</span><button type="button" data-l="en" aria-pressed="${lang === 'en'}">EN</button></span>` : ''}
    ${HELP ? `<button type="button" class="help" title="${L.helpTitle}" aria-label="${L.helpTitle}">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.5-1.2 1-1.2 1.9"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>
      <span class="lbl">${L.help}</span></button>` : ''}
    ${NOSKY ? '' : `<label class="switch" title="${L.skyTitle}">
      <span class="lbl">${L.sky}</span>
      <input type="checkbox" ${skyOn ? 'checked' : ''}>
      <span class="track"></span>
    </label>`}`;
  document.body.appendChild(bar);
  // Zpět vede tam, odkud uživatel přišel (např. prezentace s portfoliem), ne vždy na úvodní seznam.
  // Bez referreru nebo z cizího webu zůstává odkaz na kořen webu.
  bar.querySelector('.back').addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    try {
      const ref = new URL(document.referrer);
      if (ref.origin === location.origin && ref.pathname !== location.pathname && history.length > 1) {
        e.preventDefault();
        history.back();
      }
    } catch (err) { /* bez referreru: výchozí odkaz */ }
  });
  document.title = `${title} – ${L.site}`;

  bar.querySelector('.help')?.addEventListener('click', () => {
    const open = () => { window.jgsHelp.open({ lang, mode: HELP_MODE }); try { window.umami && umami.track('napoveda-mereni', { rezim: HELP_MODE }); } catch (e) {} };
    if (window.jgsHelp) return open();
    const sc = document.createElement('script'); sc.src = ROOT + 'help-overlay.js'; sc.onload = open;
    document.head.appendChild(sc);
  });

  // Přepínač jazyka: uloží volbu (sdílený klíč 'lang' s indexem a portfoliem) a znovu načte stránku s ?lang=.
  // Zachová se stav: ve 3D přesný záběr (#v= z viewer-nav.js), v mapě verze (?v=) a poloha/přiblížení (sessionStorage).
  bar.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => {
    const next = b.dataset.l; if (next === lang) return;
    try { localStorage.setItem('lang', next); } catch (err) {}
    try { window.umami && umami.track('jazyk-' + (HELP_MODE === '2d' ? 'mapa' : 'viewer'), { lang: next }); } catch (err) {}
    let u = new URL(location.href);
    if (HELP_MODE === '3d' && window.jgsViewUrl) { try { u = new URL(window.jgsViewUrl()); } catch (err) {} }
    if (HELP_MODE === '2d' && window.jgsMapState) {
      try {
        const st = window.jgsMapState();
        u.searchParams.set('v', st.v);
        sessionStorage.setItem('jgs-lang-map', JSON.stringify({ id: st.id, c: [st.c.lat, st.c.lng], z: st.z }));
      } catch (err) {}
    }
    u.searchParams.set('lang', next);
    location.href = u.toString();
  }));

  // Přepnutí nebe = znovunačtení s/bez parametru skybox (model se většinou vezme z cache prohlížeče)
  bar.querySelector('input')?.addEventListener('change', e => {
    const on = e.target.checked;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (err) {}
    const p = new URLSearchParams(location.search);
    if (on) p.set('skybox', SKYBOX); else p.delete('skybox');
    location.replace(`${location.pathname}?${p.toString()}`);
  });

  window.dispatchEvent(new Event('resize'));
})();
