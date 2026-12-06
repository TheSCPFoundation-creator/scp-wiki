/* notify.js: the bell in the top bar.
   Shows live events automatically, plus any notifications you write in the Community tab. A red dot means something new. */
(function () {
  'use strict';
  var W = window.W, esc = W.esc;
  function $(s, r) { return (r || document).querySelector(s); }
  function ls(k, v) { try { var s = window.localStorage; if (v === undefined) return s.getItem(k); if (v === null) s.removeItem(k); else s.setItem(k, v); } catch (e) {} return null; }
  function cfg() { var d = W.doc || {}; return Object.assign({ on: true, auto: true }, d.notifCfg || {}); }
  function readSet() { try { return JSON.parse(ls('scp-nread') || '[]'); } catch (e) { return []; } }
  function firstMap() { try { return JSON.parse(ls('scp-nfirst') || '{}'); } catch (e) { return {}; } }
  function ago(t) { var s = Math.max(0, Math.floor((Date.now() - t) / 1000)); if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; var d = Math.floor(s / 86400); return d < 30 ? d + (d === 1 ? ' day ago' : ' days ago') : new Date(t).toLocaleDateString('en-GB'); }

  /* everything the bell can show right now */
  function items() {
    var d = W.doc || {}, c = cfg(), now = Date.now(), out = [], fm = firstMap(), dirty = false;
    (d.notifs || []).forEach(function (n) { if (!n || !n.id || !n.title) return; if (n.exp && now > n.exp) return; if (n.at && now < n.at) return; out.push({ id: n.id, t: n.at || n.t || 0, title: n.title, text: n.text || '', link: n.link || '', kind: n.kind || 'news' }); });
    if (c.auto && W.events && W.events.liveList) {
      W.events.liveList().forEach(function (e) {
        var id = 'ev-' + e.id + '-' + (e.v || 0) + (e.start || ''); if (!fm[id]) { fm[id] = Date.parse(e.start || '') || now; dirty = true; }
        out.push({ id: id, t: fm[id], title: e.title || e.name || 'Event', text: String(e.text || '').slice(0, 140), link: 'ev:' + e.id, kind: 'event', ev: e });
      });
    }
    if (dirty) { var k = Object.keys(fm); if (k.length > 60) k.sort(function (a, b) { return fm[a] - fm[b]; }).slice(0, k.length - 60).forEach(function (x) { delete fm[x]; }); ls('scp-nfirst', JSON.stringify(fm)); }
    return out.sort(function (a, b) { return b.t - a.t; }).slice(0, 25);
  }
  function unread() { var r = readSet(); return items().filter(function (i) { return r.indexOf(i.id) < 0; }); }
  function markAll() { var r = readSet(), n = items().map(function (i) { return i.id; }); n.forEach(function (id) { if (r.indexOf(id) < 0) r.push(id); }); ls('scp-nread', JSON.stringify(r.slice(-150))); }

  var css = document.createElement('style');
  css.textContent = [
    '#bell-btn{position:relative;flex:none;display:grid;place-items:center;width:40px;height:40px;margin-left:8px;color:var(--fg);background:var(--surface);border:1px solid var(--line);border-radius:var(--btn-r);cursor:pointer}',
    '#bell-btn:hover{border-color:var(--green);color:var(--green)}#bell-btn svg{width:18px;height:18px}',
    '#bell-btn .dot{position:absolute;top:-5px;right:-5px;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;display:grid;place-items:center;font:600 11px/1 var(--font-body);color:#fff;background:#e5372e;border:2px solid var(--bg);border-radius:99px}',
    '#bell-btn .dot[hidden]{display:none}',
    '#bell-pop{position:fixed;z-index:90;width:min(380px,calc(100vw - 20px));max-height:min(520px,calc(100vh - 90px));overflow:auto;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);box-shadow:0 18px 50px rgba(0,0,0,.55)}',
    '#bell-pop[hidden]{display:none}#bell-pop header{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-bottom:1px solid var(--line);font:600 14px var(--font-body)}',
    '#bell-pop header button{font:inherit;font-size:12px;color:var(--muted);background:none;border:0;cursor:pointer}#bell-pop header button:hover{color:var(--green)}',
    '#bell-pop .nb{display:grid;grid-template-columns:auto 1fr;gap:10px;width:100%;text-align:left;padding:12px 14px;color:var(--fg);background:transparent;border:0;border-bottom:1px solid var(--line);cursor:pointer;font:inherit}',
    '#bell-pop .nb:last-child{border-bottom:0}#bell-pop .nb:hover{background:var(--surface-2)}#bell-pop .nb.new{background:color-mix(in srgb,var(--green) 8%,transparent)}',
    '#bell-pop .nb i{width:8px;height:8px;margin-top:6px;border-radius:50%;background:transparent}#bell-pop .nb.new i{background:#e5372e}',
    '#bell-pop .nb b{display:block;font:600 14px/1.3 var(--font-body)}#bell-pop .nb span{display:block;margin-top:2px;font-size:13px;line-height:1.4;color:var(--muted)}#bell-pop .nb small{display:block;margin-top:4px;font-size:11px;color:var(--muted);opacity:.8}',
    '#bell-pop .empty{padding:26px 14px;text-align:center;color:var(--muted);font-size:14px}'
  ].join('\n');
  document.head.appendChild(css);

  var BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0112 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 004 0"/></svg>';
  var pop = document.createElement('div'); pop.id = 'bell-pop'; pop.hidden = true; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Notifications'); document.body.appendChild(pop);
  function dot() { var b = $('#bell-btn'); if (!b) return; var n = unread().length, d = $('.dot', b); d.hidden = !n; d.textContent = n > 9 ? '9+' : String(n); b.setAttribute('aria-label', n ? 'Notifications, ' + n + ' new' : 'Notifications'); }
  function mount() {
    var hd = $('#site-header .wrap'), old = $('#bell-btn');
    if (!hd || W.mode.edit || !cfg().on) { if (old) old.remove(); pop.hidden = true; return; }
    if (!old) { var b = document.createElement('button'); b.id = 'bell-btn'; b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog'); b.innerHTML = BELL + '<span class="dot" hidden></span>'; var s = $('#search-open', hd); if (s && s.nextSibling) hd.insertBefore(b, s.nextSibling); else if (s) hd.appendChild(b); else hd.insertBefore(b, $('#menu-btn', hd)); }
    dot();
  }
  function draw() {
    var r = readSet(), list = items(), fresh = list.map(function (i) { return r.indexOf(i.id) < 0; });
    pop.innerHTML = '<header><span>Notifications</span><button type="button" data-n="clear">Mark all as read</button></header>' + (list.length ? list.map(function (i, k) { return '<button type="button" class="nb' + (fresh[k] ? ' new' : '') + '" data-n="go" data-i="' + k + '"><i></i><div><b>' + esc(i.title) + '</b>' + (i.text ? '<span>' + esc(i.text) + '</span>' : '') + '<small>' + esc(ago(i.t)) + '</small></div></button>'; }).join('') : '<div class="empty">Nothing new right now.</div>');
    pop._items = list;
  }
  function place() { var b = $('#bell-btn'); if (!b) return; var r = b.getBoundingClientRect(), w = Math.min(380, window.innerWidth - 20); pop.style.top = (r.bottom + 8) + 'px'; pop.style.left = Math.max(10, Math.min(window.innerWidth - w - 10, r.right - w)) + 'px'; }
  function show(on) { pop.hidden = !on; if (on) { draw(); place(); markAll(); dot(); } }
  function follow(n) {
    var l = n.link || ''; show(false);
    if (l.indexOf('ev:') === 0 && W.events && W.events.go) { var ev = (W.doc.events || []).filter(function (e) { return e.id === l.slice(3); })[0]; if (ev) W.events.go(ev); return; }
    if (/^https:\/\//i.test(l)) { window.open(l, '_blank', 'noopener'); return; }
    if (l && W.doc.pages.some(function (p) { return p.id === l; })) location.hash = l;
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('#bell-btn')) { show(pop.hidden); return; }
    var a = t.closest('#bell-pop [data-n]');
    if (a) { if (a.dataset.n === 'clear') { markAll(); draw(); dot(); } else { var n = pop._items[+a.dataset.i]; if (n) follow(n); } return; }
    if (!pop.hidden && !t.closest('#bell-pop')) show(false);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) show(false); });
  window.addEventListener('resize', function () { if (!pop.hidden) place(); });
  W.on('rendered', function () { setTimeout(mount, 0); });
  setInterval(function () { if (!W.mode.edit) dot(); }, 30000);
  W.notify = { items: items, unread: unread, mount: mount };
  mount();
})();
