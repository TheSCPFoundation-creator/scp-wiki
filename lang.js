/* lang.js: language switcher. Translations are text you write in the editor (Languages button); nothing is machine translated. */
(function () {
  'use strict';
  var W = window.W, esc = W.esc;
  function $(s, r) { return (r || document).querySelector(s); }
  function all(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function ls(k, v) { try { var s = window.localStorage; if (v === undefined) return s.getItem(k); if (v === null) s.removeItem(k); else s.setItem(k, v); } catch (e) {} return null; }
  function D() { return W.doc || {}; }
  function langs() { return (D().langs || []).filter(function (l) { return l && l.code; }); }
  function have(c) { return langs().some(function (l) { return l.code === c; }); }
  W.lang = ls('scp-lang') || '';
  if (!ls('scp-lang') && ls('scp-lang') !== '') { var nl = String(navigator.language || '').slice(0, 2).toLowerCase(); W.lang = ''; W._autoLang = nl; }
  W.tx = function (key, val) { var t = W.lang && D().tr && D().tr[W.lang]; var v = t && t[key]; return v != null && v !== '' ? v : val; };
  function active() { return !(W.mode.edit && !W.mode.preview); }
  function apply() {
    if (W._autoLang && !ls('scp-lang') && have(W._autoLang) && active()) { W.lang = W._autoLang; W._autoLang = ''; }
    if (!W.lang || !have(W.lang) || !active()) { document.documentElement.lang = 'en'; return; }
    var t = (D().tr || {})[W.lang] || {};
    all('[data-k]').forEach(function (el) { var k = el.getAttribute('data-k'); if (t[k] != null && t[k] !== '') el.textContent = t[k]; });
    document.documentElement.lang = W.lang;
  }
  var pop = document.createElement('div'); pop.id = 'lang-pop'; pop.hidden = true; document.body.appendChild(pop);
  var GL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>';
  function mount() {
    var hd = $('#site-header .wrap'), old = $('#lang-btn');
    if (!hd || !active() && !W.mode.preview || !langs().length) { if (old) old.remove(); pop.hidden = true; return; }
    if (W.mode.edit && !W.mode.preview) { if (old) old.remove(); return; }
    if (!old) { var b = document.createElement('button'); b.id = 'lang-btn'; b.type = 'button'; b.setAttribute('aria-haspopup', 'listbox'); var prev = $('#bell-btn', hd) || $('#search-open', hd); if (prev && prev.nextSibling) hd.insertBefore(b, prev.nextSibling); else hd.appendChild(b); old = b; }
    old.innerHTML = GL + '<span>' + esc((W.lang || 'en').toUpperCase()) + '</span>'; old.setAttribute('aria-label', 'Language');
  }
  function show(on) {
    pop.hidden = !on; if (!on) return; var cur = W.lang || '';
    pop.innerHTML = [{ code: '', name: D().langDefault || 'English' }].concat(langs()).map(function (l) { return '<button type="button" data-l="' + esc(l.code) + '" class="' + (l.code === cur ? 'on' : '') + '" role="option" aria-selected="' + (l.code === cur) + '">' + esc(l.name || l.code) + '</button>'; }).join('');
    var r = $('#lang-btn').getBoundingClientRect(); pop.style.top = (r.bottom + 8) + 'px'; pop.style.left = Math.max(10, Math.min(window.innerWidth - 190, r.right - 180)) + 'px';
  }
  document.addEventListener('click', function (e) {
    var t = e.target; if (t.closest('#lang-btn')) return show(pop.hidden);
    var o = t.closest('#lang-pop [data-l]'); if (o) { W.lang = o.dataset.l; ls('scp-lang', W.lang); W._autoLang = ''; show(false); W.render(); return; }
    if (!pop.hidden && !t.closest('#lang-pop')) show(false);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) show(false); });
  W.on('rendered', function () { setTimeout(function () { apply(); mount(); }, 0); });
  var css = document.createElement('style');
  css.textContent = '#lang-btn{flex:none;display:inline-flex;align-items:center;gap:6px;height:40px;margin-left:8px;padding:0 11px;color:var(--fg);background:var(--surface);border:1px solid var(--line);border-radius:var(--btn-r);font:600 12px var(--font-mono);letter-spacing:.06em;cursor:pointer}#lang-btn:hover{border-color:var(--green);color:var(--green)}#lang-btn svg{width:17px;height:17px}' +
    '#lang-pop{position:fixed;z-index:90;width:180px;max-height:60vh;overflow:auto;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);box-shadow:0 18px 50px rgba(0,0,0,.55);padding:4px}#lang-pop[hidden]{display:none}#lang-pop button{display:block;width:100%;text-align:left;padding:10px 12px;font:500 14px var(--font-body);color:var(--fg);background:none;border:0;border-radius:6px;cursor:pointer}#lang-pop button:hover{background:var(--surface-2)}#lang-pop button.on{color:var(--green)}' +
    '@media(max-width:560px){#lang-btn span{display:none}#lang-btn{padding:0 10px}}';
  document.head.appendChild(css);
  W.langs = { apply: apply };
})();
