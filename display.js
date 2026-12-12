/* display.js: the "Aa" button in the top bar. Visitors pick a look for themselves: light or high contrast, bigger text, calmer motion.
   Their choice is saved only in their own browser. Staff can switch options off in Community > Settings. */
(function () {
  'use strict';
  var W = window.W; if (!W) return;
  var K = 'scp-disp', OPTS = [['theme', 'Colours'], ['size', 'Text size'], ['calm', 'Calm motion'], ['font', 'Easy-read font'], ['space', 'Roomier text'], ['links', 'Underline links']];
  function ls(v) { try { if (v === undefined) return window.localStorage.getItem(K); window.localStorage.setItem(K, v); } catch (e) {} return null; }
  var st = {}; try { st = JSON.parse(ls() || '{}') || {}; } catch (e) { st = {}; }
  function cfg() { var a = W.doc && W.doc.a11y; return a || {}; }
  function allowed(k) { var a = cfg(); return a.on !== false && !(a.off && a.off[k]); }
  var css = document.createElement('style');
  css.textContent = [
    'body[data-th="light"]{--bg:#f4f6f2;--surface:#fff;--surface-2:#eaeee8;--line:#c3ccc4;--fg:#121c17;--muted:#46544d;--green:#0b7d37;--green-dim:#d5efdf;--top-bg:rgba(244,246,242,.96);color-scheme:light}',
    'body[data-th="contrast"]{--bg:#000;--surface:#000;--surface-2:#0b0b0b;--line:#fff;--fg:#fff;--muted:#eee;--green:#ffe600;--green-dim:#2b2b00;--cyan:#6df;--red:#ff6b6b;--top-bg:#000}',
    'body[data-th="cb"]{--green:#4aa8ff;--green-dim:#10304f;--red:#ffa31a;--amber:#ffd400;--cyan:#b9a4ff}',
    'body[data-th="light"] .sec-hero,body[data-th="light"] .stat{--fg:#e9f0ed}',
    'body[data-th="contrast"] *{text-shadow:none!important}body[data-th="contrast"] a{text-decoration:underline}',
    'body.dz #page,body.dz #site-footer{zoom:var(--dz,1)}',
    'body.dz .sec-hero{zoom:calc(1 / var(--dz,1))}',
    'body.d-calm *,body.d-calm *::before,body.d-calm *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}body.d-calm canvas{display:none!important}',
    'body.d-font{--font-body:"Atkinson Hyperlegible",Verdana,system-ui,sans-serif;--font-display:"Atkinson Hyperlegible",Verdana,system-ui,sans-serif}',
    'body.d-space #page{line-height:1.85;letter-spacing:.02em;word-spacing:.1em}body.d-space #page p{margin-bottom:1.1em}',
    'body.d-links #page a{text-decoration:underline!important;text-underline-offset:3px}',
    '#disp-btn{position:relative;flex:none;display:grid;place-items:center;width:40px;height:40px;margin-left:8px;color:var(--fg);background:var(--surface);border:1px solid var(--line);border-radius:var(--btn-r,6px);cursor:pointer;font:700 15px var(--font-body)}#disp-btn:hover{border-color:var(--green);color:var(--green)}',
    '#disp-pop{position:fixed;z-index:90;width:min(330px,calc(100vw - 20px));max-height:calc(100vh - 90px);overflow:auto;background:var(--surface);color:var(--fg);border:1px solid var(--line);border-radius:12px;box-shadow:0 14px 40px rgba(0,0,0,.45);padding:14px 16px;font:14px/1.45 var(--font-body)}#disp-pop[hidden]{display:none}',
    '#disp-pop h4{margin:0 0 10px;font:600 14px var(--font-body)}#disp-pop .dp-r{margin:0 0 14px}#disp-pop .dp-r>b{display:block;margin-bottom:6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}',
    '#disp-pop .dp-c{display:flex;gap:6px;flex-wrap:wrap}#disp-pop button{font:inherit;padding:7px 11px;min-height:36px;border-radius:8px;border:1px solid var(--line);background:var(--surface-2);color:var(--fg);cursor:pointer}#disp-pop button[aria-pressed="true"]{border-color:var(--green);color:var(--green);font-weight:600}',
    '#disp-pop label{display:flex;gap:10px;align-items:center;padding:5px 0;cursor:pointer}#disp-pop input{width:19px;height:19px}#disp-pop small{color:var(--muted);display:block;margin-top:8px}'
  ].join('\n');
  document.head.appendChild(css);
  var fontLoaded = false;
  function apply() {
    var b = document.body; if (!b) return;
    var th = allowed('theme') ? st.th || '' : '', sz = allowed('size') ? +st.sz || 100 : 100;
    if (th) b.setAttribute('data-th', th); else b.removeAttribute('data-th');
    b.classList.toggle('dz', sz !== 100); b.style.setProperty('--dz', String(sz / 100));
    b.classList.toggle('d-calm', allowed('calm') && !!st.calm); b.classList.toggle('d-space', allowed('space') && !!st.space); b.classList.toggle('d-links', allowed('links') && !!st.links);
    var f = allowed('font') && !!st.font; b.classList.toggle('d-font', f);
    if (f && !fontLoaded) { fontLoaded = true; var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap'; document.head.appendChild(l); }
  }
  function save() { ls(JSON.stringify(st)); apply(); }
  var pop = document.createElement('div'); pop.id = 'disp-pop'; pop.hidden = true; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Display options'); document.body.appendChild(pop);
  function btn(k, v, label, on) { return '<button type="button" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + label + '</button>'; }
  function tog(k, label) { return allowed(k) ? '<label><input type="checkbox" data-t="' + k + '"' + (st[k] ? ' checked' : '') + '>' + label + '</label>' : ''; }
  function draw() {
    var th = st.th || '', sz = +st.sz || 100, h = '<h4>Display options</h4>';
    if (allowed('theme')) h += '<div class="dp-r"><b>Colours</b><div class="dp-c">' + btn('th', '', 'Standard', !th) + btn('th', 'light', 'Light', th === 'light') + btn('th', 'contrast', 'High contrast', th === 'contrast') + btn('th', 'cb', 'Colour-blind friendly', th === 'cb') + '</div></div>';
    if (allowed('size')) h += '<div class="dp-r"><b>Text size</b><div class="dp-c">' + [[100, 'Normal'], [115, 'Large'], [130, 'Larger'], [150, 'Huge']].map(function (a) { return btn('sz', a[0], a[1], sz === a[0]); }).join('') + '</div></div>';
    h += '<div class="dp-r">' + tog('calm', 'Calm motion (stop animations)') + tog('font', 'Easy-read font') + tog('space', 'Roomier text') + tog('links', 'Underline links') + '</div>';
    h += '<div class="dp-c"><button type="button" data-reset="1">Reset</button></div><small>Saved on this device only.' + (W.act && W.act.on && W.act.on() ? ' This site keeps a private activity log that only its staff can read.' : '') + '</small>';
    pop.innerHTML = h;
  }
  function place(b) { var r = b.getBoundingClientRect(); pop.style.top = Math.min(r.bottom + 8, window.innerHeight - 120) + 'px'; pop.style.left = Math.max(10, Math.min(r.right - pop.offsetWidth, window.innerWidth - pop.offsetWidth - 10)) + 'px'; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#disp-btn');
    if (b) { if (pop.hidden) { draw(); pop.hidden = false; place(b); } else pop.hidden = true; return; }
    if (pop.hidden) return;
    var x = e.target.closest('#disp-pop'); if (!x) { pop.hidden = true; return; }
    var t = e.target.closest('button'); if (!t) return;
    if (t.dataset.reset) { st = {}; save(); draw(); return; }
    if (t.dataset.k) { st[t.dataset.k] = t.dataset.k === 'sz' ? +t.dataset.v : t.dataset.v; save(); draw(); }
  });
  document.addEventListener('change', function (e) { var c = e.target.closest && e.target.closest('#disp-pop input[data-t]'); if (c) { st[c.dataset.t] = c.checked; save(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) { pop.hidden = true; var b = document.getElementById('disp-btn'); if (b) b.focus(); } });
  function mount() {
    apply(); var hd = document.getElementById('site-header'); if (!hd || document.getElementById('disp-btn')) return;
    var anyOn = OPTS.some(function (o) { return allowed(o[0]); }); if (!anyOn || W.mode.edit) return;
    var b = document.createElement('button'); b.id = 'disp-btn'; b.type = 'button'; b.setAttribute('aria-label', 'Display options'); b.setAttribute('aria-haspopup', 'dialog'); b.title = 'Display options'; b.textContent = 'Aa';
    var bell = document.getElementById('bell-btn'), s = document.getElementById('search-open'), at = bell || s; if (at && at.parentNode) at.insertAdjacentElement('afterend', b); else hd.appendChild(b);
  }
  W.on('rendered', function () { mount(); pop.hidden = true; });
  if (document.body) apply();
})();
