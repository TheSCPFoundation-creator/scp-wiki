/* events.js: site events. Lockdown, maintenance, coming soon, event banners, alerts and pop-ups.
   Events are saved inside the site (W.doc.events) so "Update site" publishes them. */
(function () {
  'use strict';
  var W = window.W, esc = W.esc;
  function $(s, r) { return (r || document).querySelector(s); }
  function D() { return W.doc; }
  function evs() { var d = D(); if (!d.events) d.events = []; return d.events; }
  function toast(m, l, f) { if (W.toast) W.toast(m, l, f); }

  var KINDS = {
    lockdown: { label: 'Lockdown', desc: 'Locks the whole site. Visitors only see your lock screen.', mode: 'full', accent: '#e5372e', tag: 'Status: locked', title: 'SITE LOCKDOWN', text: 'The wiki is locked while staff deal with an incident. Please check back soon.', img: 'img/breach.jpg', cdLabel: 'Unlocks in', autoEnd: true, name: 'Lockdown' },
    maintenance: { label: 'Maintenance', desc: 'Closes the site while you update it.', mode: 'full', accent: '#e0a526', tag: 'Status: maintenance', title: 'DOWN FOR MAINTENANCE', text: 'We are updating the wiki. It will be back shortly.', img: 'img/hero.jpg', cdLabel: 'Back in', autoEnd: true, name: 'Maintenance' },
    soon: { label: 'Coming soon', desc: 'A launch screen with a countdown.', mode: 'full', accent: '#2ee06b', tag: 'Opening soon', title: 'COMING SOON', text: 'Something new is on the way to the wiki.', img: 'img/hero.jpg', cdLabel: 'Opens in', autoEnd: true, name: 'Coming soon' },
    event: { label: 'Event announcement', desc: 'A banner across the top: “Event in …” with a countdown.', mode: 'banner', accent: '#3fa9f5', tag: 'Event', title: 'Event in SCP: Site Management', text: 'Join us for a special event.', cdLabel: 'Starts in', btn: 'Learn more', name: 'Event' },
    breach: { label: 'Containment breach alert', desc: 'A flashing red alert banner.', mode: 'banner', accent: '#ff3b30', tag: 'Alert', title: 'CONTAINMENT BREACH', text: 'An SCP has escaped. Read the protocol and follow your team’s orders.', cdLabel: 'Ends in', btn: 'Read the guide', pulse: true, name: 'Breach alert' },
    popup: { label: 'Pop-up message', desc: 'A message in the middle of the screen, shown once.', mode: 'popup', accent: '#2ee06b', tag: 'News', title: 'Big news', text: 'Tell visitors what is happening.', img: 'img/hero.jpg', cdLabel: 'Starts in', btn: 'Find out more', name: 'Pop-up' },
    custom: { label: 'Custom event', desc: 'Start from blank and choose how it shows.', mode: 'banner', accent: '#b48cff', tag: 'Notice', title: 'Your title', text: 'Your message.', cdLabel: 'Starts in', name: 'My event' }
  };
  var KORDER = ['lockdown', 'maintenance', 'soon', 'event', 'breach', 'popup', 'custom'];
  var MODES = { full: 'Full screen (hides the site)', banner: 'Banner across the top', popup: 'Pop-up in the middle' };

  function newEvent(kind) {
    var k = KINDS[kind];
    return { id: W.uid('e'), kind: kind, name: k.name, on: false, mode: k.mode, accent: k.accent, tag: k.tag, title: k.title, text: k.text, img: k.img || '', start: '', end: '', cd: '', cdLabel: k.cdLabel || '', autoEnd: !!k.autoEnd, btn: k.btn || '', go: '', url: '', closable: true, staff: true, pulse: !!k.pulse, v: Date.now() };
  }
  function ms(iso) { var t = Date.parse(iso || ''); return isNaN(t) ? null : t; }
  function status(e, now) {
    if (!e.on) return 'off';
    var s = ms(e.start), en = ms(e.end), cd = ms(e.cd);
    if (s != null && now < s) return 'scheduled';
    if (en != null && now >= en) return 'ended';
    if (e.autoEnd && cd != null && now >= cd) return 'ended';
    return 'live';
  }
  function safeImg(u) { return /^(data:image\/|img\/|https:\/\/)/.test(u || '') ? u : ''; }
  function fmtCd(to, now) {
    var t = ms(to); if (t == null) return ''; var s = Math.floor((t - now) / 1000); if (s <= 0) return 'any moment now';
    var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = function (n) { return ('0' + n).slice(-2); };
    return (d ? d + (d === 1 ? ' day ' : ' days ') : '') + p(h) + ':' + p(m) + ':' + p(x);
  }
  function go(ev) {
    var g = ev.go || '';
    if (g === 'url') { var u = String(ev.url || '').trim(); if (/^https:\/\//i.test(u)) window.open(u, '_blank', 'noopener'); return; }
    if (g.indexOf('p:') === 0) { location.hash = g.slice(2); return; }
    if (g.indexOf('s:') === 0) { var p = W.pageOf(g.slice(2)); if (p) { location.hash = p.id; setTimeout(function () { var el = $('#page [data-sid="' + g.slice(2) + '"]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120); } }
  }
  function hasBtn(ev) { return !!(ev.btn && ev.go && (ev.go !== 'url' || /^https:\/\//i.test(ev.url || ''))); }
  function ss(k, v) { try { var s = window.sessionStorage; if (v === undefined) return s.getItem(k); s.setItem(k, v); } catch (e) {} return null; }
  function ls(k, v) { try { var s = window.localStorage; if (v === undefined) return s.getItem(k); s.setItem(k, v); } catch (e) {} return null; }

  /* ---------- what visitors see ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '.evl.ev-fullc{position:fixed;inset:0;height:100vh;height:100dvh;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;display:grid;padding:max(64px,calc(env(safe-area-inset-top,0px) + 56px)) max(20px,env(safe-area-inset-right,0px)) max(28px,env(safe-area-inset-bottom,0px)) max(20px,env(safe-area-inset-left,0px));background:#050707;color:#f2f6f4;font-family:var(--font-body)}',
    '.ev-fullc .ev-bg{position:absolute;inset:0;background-size:cover;background-position:center;opacity:.42;filter:saturate(.9)}',
    '.ev-fullc .ev-shade{position:absolute;inset:0;background:radial-gradient(90% 80% at 50% 45%,color-mix(in srgb,var(--ev) 22%,transparent),rgba(4,6,6,.88) 70%),linear-gradient(rgba(0,0,0,.35),rgba(0,0,0,.6))}',
    '.ev-fullc .ev-card{position:relative;margin:auto;width:100%;max-width:760px;text-align:center;display:grid;gap:18px;justify-items:center}',
    '.ev-tag{display:inline-flex;align-items:center;gap:9px;padding:7px 14px;border:1px solid color-mix(in srgb,var(--ev) 70%,transparent);border-radius:999px;font:600 13px var(--font-mono);letter-spacing:.14em;text-transform:uppercase;color:var(--ev);background:color-mix(in srgb,var(--ev) 12%,transparent)}',
    '.ev-tag i{width:9px;height:9px;border-radius:50%;background:var(--ev);animation:evp 1.4s ease-in-out infinite}',
    '.ev-fullc h1{overflow-wrap:anywhere;margin:0;font:700 clamp(44px,10vw,112px)/.95 var(--font-display);letter-spacing:.01em;text-transform:uppercase;text-wrap:balance;text-shadow:0 0 40px color-mix(in srgb,var(--ev) 55%,transparent)}',
    '.ev-fullc p.ev-msg{margin:0;font-size:clamp(17px,2.4vw,22px);line-height:1.5;color:#d6dfdb;white-space:pre-line;max-width:60ch}',
    '.ev-cd{font:600 clamp(22px,4vw,34px) var(--font-mono);font-variant-numeric:tabular-nums;color:var(--ev)}',
    '.ev-cd small{display:block;font:500 13px var(--font-body);letter-spacing:.12em;text-transform:uppercase;color:#9fb0aa;margin-bottom:4px}',
    '.ev-btn{padding:13px 24px;font:600 16px var(--font-body);border:0;border-radius:999px;background:var(--ev);color:#06100a;cursor:pointer}',
    '.ev-btn:hover{filter:brightness(1.1)}',
    '.ev-fullc .ev-staff{position:fixed;right:max(14px,env(safe-area-inset-right,0px));top:max(14px,env(safe-area-inset-top,0px));display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;z-index:2}',
    '.ev-fullc .ev-staff button{padding:9px 14px;font:500 14px var(--font-body);color:#e9f0ed;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.25);border-radius:999px;cursor:pointer;backdrop-filter:blur(10px)}',
    '.ev-fullc .ev-staff button:hover{background:rgba(255,255,255,.2)}',
    'body.ev-lock{overflow:hidden}',
    '#ev-banner:empty{display:none}',
    '.ev-b{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px 14px;padding:10px 46px 10px 16px;position:relative;background:color-mix(in srgb,var(--ev) 20%,#070a0a);border-bottom:2px solid var(--ev);color:#f2f6f4;font:15px/1.4 var(--font-body);text-align:center}',
    '.ev-b.pulse{animation:evb 1.2s ease-in-out infinite}',
    '.ev-b .ev-t{font:700 12px var(--font-mono);letter-spacing:.14em;text-transform:uppercase;color:var(--ev)}',
    '.ev-b .ev-cd{font-size:16px}.ev-b .ev-cd small{display:inline;margin:0 6px 0 0;font-size:12px}',
    '.ev-b .ev-btn{padding:6px 14px;font-size:14px}',
    '.ev-x{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:32px;height:32px;border:0;border-radius:50%;background:transparent;color:inherit;font-size:22px;cursor:pointer}',
    '.ev-x:hover{background:rgba(255,255,255,.15)}',
    '.ev-b .ev-x{width:38px;height:38px;touch-action:manipulation}@media (max-width:640px){.ev-b .ev-x{top:6px;transform:none}}',
    '.ev-b.editnote{--ev:#e0a526;animation:none}',
    '.ev-b.editnote button{font:600 14px var(--font-body);padding:5px 12px;border-radius:999px;border:1px solid var(--ev);background:transparent;color:inherit;cursor:pointer}',
    '.ev-pop{position:fixed;inset:0;height:100vh;height:100dvh;display:grid;place-items:center;overflow:auto;overscroll-behavior:contain;padding:max(16px,env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) max(16px,env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px));background:rgba(0,0,0,.66);backdrop-filter:blur(3px)}',
    '.ev-pop .ev-pc{position:relative;display:flex;flex-direction:column;width:min(520px,100%);max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow:hidden;margin:auto;border:1px solid color-mix(in srgb,var(--ev) 55%,#fff 0%);border-radius:16px;background:#0c1110;color:#f2f6f4;box-shadow:0 20px 70px rgba(0,0,0,.6)}',
    '.ev-pop .ev-ps{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}',
    '.ev-pop .ev-pi{height:170px;background-size:cover;background-position:center}',
    '.ev-pop .ev-pb{padding:22px;display:grid;gap:12px;justify-items:start}',
    '.ev-pop h2{margin:0;font:700 34px/1.05 var(--font-display);text-transform:uppercase}',
    '.ev-pop p{margin:0;color:#d0dad6;white-space:pre-line}',
    '.ev-pop .ev-x{top:10px;right:10px;transform:none;width:40px;height:40px;z-index:5;background:rgba(10,14,13,.88);border:1px solid rgba(255,255,255,.35);color:#fff;font-size:24px;line-height:1;display:grid;place-items:center;padding:0;touch-action:manipulation}.ev-pop .ev-x:hover,.ev-pop .ev-x:focus-visible{background:#fff;color:#000}.ev-pop .ev-pb{padding-top:26px}',
    '@keyframes evp{50%{opacity:.25}}@keyframes evb{50%{background:color-mix(in srgb,var(--ev) 34%,#070a0a)}}',
    '@media (max-width:520px){.ev-fullc h1{font-size:clamp(36px,12vw,64px)}.ev-pop .ev-pb{padding:18px}.ev-pop h2{font-size:28px}.ev-b{padding:10px 44px 10px 12px}.ev-b .ev-btn{padding:8px 16px}.ev-fullc .ev-staff button{padding:10px 14px}.ev-btn{min-height:44px}}',
    '@media (max-height:480px){.evl.ev-fullc{padding-top:56px}.ev-fullc h1{font-size:clamp(30px,9vh,56px)}.ev-pop .ev-pi{height:90px}.ev-fullc .ev-card{gap:10px}}',
    '#ev-prevtog{max-width:calc(100vw - 24px);flex-wrap:wrap;justify-content:center;bottom:calc(84px + env(safe-area-inset-bottom,0px))}',
    '@media (prefers-reduced-motion:reduce){.ev-tag i,.ev-b.pulse{animation:none}}',
    '.ev-b.ev-fixed{position:fixed;top:0;left:0;right:0}',
    '#ev-prevtog{position:fixed;z-index:150;left:50%;transform:translateX(-50%);bottom:74px;display:flex;gap:12px;align-items:center;padding:8px 8px 8px 16px;background:#0d1819;color:#e9f0ed;border:1px solid #2c4743;border-radius:999px;font:500 14px var(--font-body);box-shadow:0 8px 30px rgba(0,0,0,.5)}',
    '#ev-prevtog button{font:600 14px var(--font-body);padding:7px 14px;border-radius:999px;border:1px solid #2c4743;background:#142021;color:#e9f0ed;cursor:pointer}',
    '#prevbar,#toast{z-index:160!important}'
  ].join('\n');
  document.head.appendChild(css);

  function banner() { var b = $('#ev-banner'); if (!b) { b = document.createElement('div'); b.id = 'ev-banner'; var s = $('#site'); s.insertBefore(b, s.firstChild); } return b; }
  function byB(e) { return e && e.showBy && e.by && W.badge ? '<span class="ev-by" style="display:inline-block;margin:0 8px 6px 0">' + W.badge(e.by) + '</span>' : ''; }
  function cdHtml(e) { return e.cd ? '<span class="ev-cd" data-to="' + esc(e.cd) + '"><small>' + esc(e.cdLabel || '') + '</small><span></span></span>' : ''; }
  function setImg(el, u) { var s = safeImg(u); if (s) el.style.backgroundImage = 'url("' + s.replace(/"/g, '%22') + '")'; }

  var sig = '';
  function tick(force) {
    if (!W.mode.preview && W.events && W.events.hide) W.events.hide = false;
    if (!W.mode.preview && $('#ev-prevtog')) syncPrev();
    var now = Date.now(), editing = W.mode.edit && !W.mode.preview, list = evs(), live = list.filter(function (e) { return status(e, now) === 'live'; });
    var key = JSON.stringify([!!(W.events && W.events.hide), live.map(function (e) { return [e.id, e.v]; }), editing, !!W.user, W.mode.preview, !!(W.isDiscordMod && W.isDiscordMod()), list.map(function (e) { return e.id + e.on + e.mode + e.title + e.text + e.tag + e.btn + e.go + e.url + e.accent + e.cd + e.cdLabel + e.img.length + e.pulse + e.staff + e.closable + e.layer; }).join('|')]);
    if (force || key !== sig) { sig = key; draw(live, editing, now); }
    document.querySelectorAll('.ev-cd[data-to]').forEach(function (el) { var t = $('span', el); if (t) t.textContent = fmtCd(el.getAttribute('data-to'), now); });
  }
  var closed = {};
  function layerOf(e) { return e.layer != null && e.layer !== '' ? +e.layer : ({ full: 1, banner: 2, popup: 3 })[e.mode] || 1; }
  function buildBanner(e) {
    var d = document.createElement('div'); d.className = 'ev-b' + (e.pulse ? ' pulse' : ''); d.style.setProperty('--ev', e.accent || '#2ee06b');
    d.innerHTML = byB(e) + (e.tag ? '<span class="ev-t">' + esc(e.tag) + '</span>' : '') + '<span><b>' + esc(e.title) + '</b>' + (e.text ? ' ' + esc(e.text) : '') + '</span>' + cdHtml(e) + (hasBtn(e) ? '<button type="button" class="ev-btn">' + esc(e.btn) + '</button>' : '') + (e.closable ? '<button type="button" class="ev-x" aria-label="Close">×</button>' : '');
    var bb = $('.ev-btn', d); if (bb) bb.onclick = function () { go(e); }; var x = $('.ev-x', d); if (x) x.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); closed['b' + e.id + e.v] = 1; ss('scp-ev-x-' + e.id + e.v, '1'); d.remove(); };
    return d;
  }
  function buildFull(full) {
    var o = document.createElement('div'); o.className = 'evl ev-fullc'; o.id = 'ev-full-' + full.id; o.style.setProperty('--ev', full.accent || '#e5372e'); o.setAttribute('role', 'alert');
    o.innerHTML = '<div class="ev-bg"></div><div class="ev-shade"></div><div class="ev-card">' + byB(full) + (full.tag ? '<div class="ev-tag"><i></i>' + esc(full.tag) + '</div>' : '') + '<h1>' + esc(full.title) + '</h1>' + (full.text ? '<p class="ev-msg">' + esc(full.text) + '</p>' : '') + cdHtml(full) + (hasBtn(full) ? '<button type="button" class="ev-btn">' + esc(full.btn) + '</button>' : '') + '</div>' + (full.staff !== false ? '<div class="ev-staff"></div>' : '');
    setImg($('.ev-bg', o), full.img); var fb = $('.ev-btn', o); if (fb) fb.onclick = function () { go(full); };
    var st = $('.ev-staff', o);
    if (st) {
      var dc = W.doc.settings && W.doc.settings.discord || {};
      st.innerHTML = '<button type="button" data-s="edit">Staff log in</button>' + (dc.clientId && !W.user ? '<button type="button" data-s="login">Log in with Discord</button>' : '');
      st.onclick = function (ev) {
        var t = ev.target.closest('[data-s]'); if (!t) return; var a = t.getAttribute('data-s');
        if (a === 'edit' && W.enterEdit) W.enterEdit(); else if (a === 'login' && W.account) W.account.login();
      };
    }
    return o;
  }
  function buildPop(pop) {
    var p = document.createElement('div'); p.className = 'evl ev-pop'; p.id = 'ev-pop-' + pop.id; p.style.setProperty('--ev', pop.accent || '#2ee06b');
    p.innerHTML = '<div class="ev-pc" role="dialog" aria-modal="true"><div class="ev-ps">' + (safeImg(pop.img) ? '<div class="ev-pi"></div>' : '') + '<div class="ev-pb">' + byB(pop) + (pop.tag ? '<span class="ev-tag"><i></i>' + esc(pop.tag) + '</span>' : '') + '<h2>' + esc(pop.title) + '</h2>' + (pop.text ? '<p>' + esc(pop.text) + '</p>' : '') + cdHtml(pop) + (hasBtn(pop) ? '<button type="button" class="ev-btn">' + esc(pop.btn) + '</button>' : '') + '</div></div><button type="button" class="ev-x" aria-label="Close">×</button></div>';
    var pi = $('.ev-pi', p); if (pi) setImg(pi, pop.img);
    function closeP() { closed['p' + pop.id + pop.v] = 1; ls('scp-ev-seen-' + pop.id + pop.v, '1'); p.remove(); }
    var cx = $('.ev-x', p); cx.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); closeP(); }); cx.addEventListener('touchend', function (ev) { ev.preventDefault(); closeP(); }, { passive: false }); p.addEventListener('click', function (ev) { if (ev.target === p) closeP(); }); var pb = $('.ev-btn', p); if (pb) pb.onclick = function () { closeP(); go(pop); };
    return p;
  }
  function draw(live, editing, now) {
    document.querySelectorAll('.evl').forEach(function (n) { n.remove(); }); document.body.classList.remove('ev-lock');
    var b = banner(); b.innerHTML = ''; var all = evs();
    if (editing) {
      var pend = all.filter(function (e) { return status(e, now) === 'live' && e.mode === 'full'; });
      if (pend.length) { var n = document.createElement('div'); n.className = 'ev-b editnote'; n.innerHTML = '<span><b>' + esc(pend[0].name) + '</b> is ON. Visitors see the ' + esc((KINDS[pend[0].kind] || {}).label || 'lock') + ' screen, not the site. You can still edit.</span><button type="button" data-v="live">See what visitors see</button><button type="button" data-v="mod">Mod preview</button>'; n.onclick = function (ev) { var t = ev.target.closest('[data-v]'); if (t) startPreview(t.getAttribute('data-v') === 'mod'); }; b.appendChild(n); }
    }
    if (!editing && W.events.hide) return;
    var fulls = live.filter(function (e) { return e.mode === 'full'; }), topFull = fulls.reduce(function (m, e) { return Math.max(m, layerOf(e)); }, 0);
    live.filter(function (e) { return e.mode === 'banner' && !(!editing && (closed['b' + e.id + e.v] || ss('scp-ev-x-' + e.id + e.v))); }).forEach(function (e) {
      var d = buildBanner(e);
      if (!editing && fulls.length && layerOf(e) > topFull) { d.classList.add('evl', 'ev-fixed'); d.style.zIndex = 110 + layerOf(e) * 2; document.body.appendChild(d); } else b.appendChild(d);
    });
    if (editing) return;
    var ovs = live.filter(function (e) { return e.mode === 'full' || (e.mode === 'popup' && !closed['p' + e.id + e.v] && !(ls('scp-ev-seen-' + e.id + e.v) && !W.mode.preview)); }).sort(function (x, y) { return layerOf(x) - layerOf(y); });
    ovs.forEach(function (e) { var el = e.mode === 'full' ? buildFull(e) : buildPop(e); el.style.zIndex = 110 + layerOf(e) * 2; document.body.appendChild(el); });
    if (fulls.length) document.body.classList.add('ev-lock');
  }
  function startPreview(mod) { closed = {}; W.events.hide = !!mod; if (!W.mode.preview) { if (W.editor) W.editor.cmd('preview'); } else tick(true); syncPrev(); }
  function syncPrev() {
    var bar = $('#ev-prevtog'); if (!W.mode.preview) { if (bar) bar.remove(); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'ev-prevtog'; document.body.appendChild(bar); bar.onclick = function (e) { var t = e.target.closest('button'); if (!t) return; closed = {}; W.events.hide = !W.events.hide; tick(true); syncPrev(); }; }
    bar.innerHTML = '<span>' + (W.events.hide ? 'Mod preview: events are hidden' : 'Visitor preview: events are showing') + '</span><button type="button">' + (W.events.hide ? 'Show events' : 'Hide events') + '</button>';
  }
  W.on('rendered', function () { tick(true); });
  W.on('restore', function () { tick(true); if (dlg.open) view(); });
  setInterval(function () { tick(false); }, 1000);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var ps = document.querySelectorAll('.ev-pop .ev-x'); if (ps.length) ps[ps.length - 1].click(); } });

  /* ---------- the Events window (edit mode) ---------- */
  var dlg = document.createElement('dialog'); dlg.id = 'ev-dlg'; dlg.className = 'xdlg'; dlg.style.width = 'min(780px, calc(100vw - 24px))';
  dlg.innerHTML = '<div class="x-h"><b id="ev-title">Events</b><button class="x-x" aria-label="Close">×</button></div><div class="x-b" id="ev-body"></div>';
  document.body.appendChild(dlg); $('.x-x', dlg).onclick = function () { dlg.close(); }; dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  var cur = null, commitT;
  function changed() { cur && (cur.v = cur.v); clearTimeout(commitT); commitT = setTimeout(function () { W.commit(); }, 400); tick(true); }
  function chip(s) { var m = { live: ['ON', '#1f5a36', '#7dffa8'], scheduled: ['Scheduled', '#3a3a14', '#ffe07a'], ended: ['Ended', '#333', '#bbb'], off: ['Off', '#262c2b', '#9aa9a4'] }[s]; return '<span class="lvl" style="background:' + m[1] + ';color:' + m[2] + '">' + m[0] + '</span>'; }
  function toLocal(iso) { var t = ms(iso); if (t == null) return ''; var d = new Date(t), p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function fromLocal(v) { if (!v) return ''; var d = new Date(v); return isNaN(d) ? '' : d.toISOString(); }
  var FS = 'width:100%;box-sizing:border-box;padding:9px 10px;font:15px var(--font-body);color:#e9f0ed;background:#101c1c;border:1px solid #2c4743;border-radius:8px';
  function lab(t, inner, hint) { return '<label style="display:grid;gap:5px;margin-top:12px"><span style="font-weight:600">' + t + '</span>' + inner + (hint ? '<small style="color:#8d9d99">' + hint + '</small>' : '') + '</label>'; }
  function view() {
    var body = $('#ev-body'), now = Date.now(), list = evs();
    if (!cur || !list.some(function (e) { return e === cur; })) cur = null;
    if (!cur) {
      $('#ev-title').textContent = 'Events';
      body.innerHTML = '<p>Events change what visitors see: lock the whole site, show an announcement, or pop up a message. Turn one on, then press <b>Update site</b>. Nothing changes for visitors until you do.</p>' +
        '<h4 style="margin:14px 0 4px">Add an event</h4><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px">' + KORDER.map(function (k) { return '<button class="x-btn" data-add="' + k + '" style="text-align:left;padding:12px"><b style="display:block;color:' + KINDS[k].accent + '">' + KINDS[k].label + '</b><small style="color:#9aa9a4">' + KINDS[k].desc + '</small></button>'; }).join('') + '</div>' +
        '<h4 style="margin:18px 0 0">Your events</h4>' + (list.length ? list.map(function (e) { return '<div class="xrow" data-id="' + e.id + '">' + chip(status(e, now)) + '<div><b>' + esc(e.name) + '</b><small>' + esc(MODES[e.mode] || '') + '</small></div><label style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" data-on="' + e.id + '"' + (e.on ? ' checked' : '') + ' style="width:20px;height:20px;accent-color:#2ee06b">On</label><button class="x-btn" data-edit="' + e.id + '">Edit</button><button class="x-btn danger" data-del="' + e.id + '">Delete</button></div>'; }).join('') : '<p style="color:#8d9d99">No events yet. Pick one above to start. Each comes with ready-made text and a picture you can change.</p>');
      return;
    }
    var e = cur, full = e.mode === 'full', pops = e.mode !== 'banner', targets = W.targets().pages.concat(W.targets().secs);
    $('#ev-title').textContent = 'Edit event';
    body.innerHTML = '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between"><button class="x-btn" id="ev-back">‹ All events</button><label style="display:flex;gap:8px;align-items:center;font-weight:600;cursor:pointer"><input type="checkbox" id="f-on" ' + (e.on ? 'checked' : '') + ' style="width:22px;height:22px;accent-color:#2ee06b">This event is ON</label><button class="x-btn" id="ev-prev">See what visitors see</button></div>' +
      '<p style="color:#9aa9a4;margin:8px 0 0">Status now: ' + chip(status(e, now)) + ' Press <b>Update site</b> afterwards so visitors get it.</p>' +
      lab('Name (only you see this)', '<input id="f-name" style="' + FS + '" value="' + esc(e.name) + '">') +
      lab('How it shows', '<select id="f-mode" style="' + FS + '">' + Object.keys(MODES).map(function (m) { return '<option value="' + m + '"' + (m === e.mode ? ' selected' : '') + '>' + MODES[m] + '</option>'; }).join('') + '</select>') +
      lab('Small label above the title', '<input id="f-tag" style="' + FS + '" value="' + esc(e.tag) + '">') +
      lab('Title', '<input id="f-title" style="' + FS + '" value="' + esc(e.title) + '">') +
      lab('Message', '<textarea id="f-text" rows="3" style="' + FS + ';resize:vertical">' + esc(e.text) + '</textarea>') +
      lab('Layer: which one sits on top', '<select id="f-layer" style="' + FS + '">' + [1, 2, 3, 4, 5].map(function (n) { return '<option value="' + n + '"' + (n === layerOf(e) ? ' selected' : '') + '>' + n + (n === 1 ? ' (bottom)' : n === 5 ? ' (top)' : '') + '</option>'; }).join('') + '</select>', 'Higher numbers sit on top. Pop-ups start above full-screen events, so a pop-up can show over a lockdown. Give a banner 2 or more to show it over a lockdown too.') +
      lab('Colour', '<input id="f-accent" type="color" value="' + esc(e.accent) + '" style="width:64px;height:38px;padding:2px;background:#101c1c;border:1px solid #2c4743;border-radius:8px">') +
      (pops ? lab('Picture', '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' + (safeImg(e.img) ? '<img src="' + esc(e.img) + '" alt="" style="width:96px;height:56px;object-fit:cover;border-radius:6px;border:1px solid #2c4743">' : '<span style="color:#8d9d99">None</span>') + '<button class="x-btn" id="f-pic">Choose a picture</button><button class="x-btn" id="f-nopic">Remove</button><button class="x-btn" id="f-defpic">Use the default</button></div>') + '<input type="file" id="f-file" accept="image/*" hidden>' : '') +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0 14px">' +
      lab('Countdown to (optional)', '<input id="f-cd" type="datetime-local" style="' + FS + '" value="' + toLocal(e.cd) + '">') + lab('Countdown label', '<input id="f-cdl" style="' + FS + '" value="' + esc(e.cdLabel) + '" placeholder="Starts in">') +
      lab('Start showing at (optional)', '<input id="f-start" type="datetime-local" style="' + FS + '" value="' + toLocal(e.start) + '">', 'Leave empty to show as soon as it is ON and published.') + lab('Stop showing at (optional)', '<input id="f-end" type="datetime-local" style="' + FS + '" value="' + toLocal(e.end) + '">') + '</div>' +
      '<label style="display:flex;gap:8px;align-items:center;margin-top:12px;cursor:pointer"><input type="checkbox" id="f-auto" ' + (e.autoEnd ? 'checked' : '') + ' style="width:20px;height:20px;accent-color:#2ee06b">Turn off by itself when the countdown reaches zero</label>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0 14px">' + lab('Button text (optional)', '<input id="f-btn" style="' + FS + '" value="' + esc(e.btn) + '">') +
      lab('Button goes to', '<select id="f-go" style="' + FS + '"><option value="">Nowhere (no button)</option>' + targets.map(function (t) { return '<option value="' + esc(t.ref) + '"' + (t.ref === e.go ? ' selected' : '') + '>' + esc(t.label) + '</option>'; }).join('') + '<option value="url"' + (e.go === 'url' ? ' selected' : '') + '>A web address…</option></select>') + '</div>' +
      (e.go === 'url' ? lab('Web address', '<input id="f-url" style="' + FS + '" value="' + esc(e.url) + '" placeholder="https://">') : '') +
      '<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-top:12px"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="f-showby" ' + (e.showBy ? 'checked' : '') + ' style="width:20px;height:20px;accent-color:#2ee06b">Show a role label on this event</label>' + (e.showBy && W.doc.roles ? '<select id="f-by" style="' + FS + ';width:auto">' + W.doc.roles.map(function (r) { return '<option value="' + esc(r.id) + '"' + (r.id === e.by ? ' selected' : '') + '>' + esc(r.name) + '</option>'; }).join('') + '</select>' : '') + '</div>' +
      '<div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:12px">' + (e.mode !== 'full' ? '<label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="f-close" ' + (e.closable ? 'checked' : '') + ' style="width:20px;height:20px;accent-color:#2ee06b">Visitors can close it</label>' : '<label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="f-staff" ' + (e.staff !== false ? 'checked' : '') + ' style="width:20px;height:20px;accent-color:#2ee06b">Show staff log in buttons on the lock screen</label>') +
      (e.mode === 'banner' ? '<label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="f-pulse" ' + (e.pulse ? 'checked' : '') + ' style="width:20px;height:20px;accent-color:#2ee06b">Flash like an alarm</label>' : '') + '</div>';
  }
  function readImg(f, cb) {
    var fr = new FileReader(); fr.onload = function () { var im = new Image(); im.onload = function () { var r = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * r); c.height = Math.round(im.height * r); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', .82)); }; im.onerror = function () { toast('That file is not a picture this browser can open.'); }; im.src = fr.result; }; fr.readAsDataURL(f);
  }
  var body = $('#ev-body');
  body.addEventListener('click', function (ev) {
    var t = ev.target.closest('button'); if (!t) return; var list = evs();
    if (t.getAttribute('data-add')) { var e = newEvent(t.getAttribute('data-add')); e.label = KINDS[e.kind].label; list.push(e); cur = e; W.commit(); view(); return; }
    if (t.getAttribute('data-edit')) { cur = list.filter(function (e) { return e.id === t.getAttribute('data-edit'); })[0]; view(); return; }
    if (t.getAttribute('data-del')) { var i = list.map(function (e) { return e.id; }).indexOf(t.getAttribute('data-del')); if (i >= 0) { list.splice(i, 1); W.commit(); tick(true); view(); toast('Event deleted.', 'Undo', function () { W.undo(); }); } return; }
    if (t.id === 'ev-back') { cur = null; view(); return; }
    if (t.id === 'ev-prev') { dlg.close(); if (!W.mode.preview && W.editor) W.editor.cmd('preview'); return; }
    if (!cur) return;
    if (t.id === 'f-pic') $('#f-file').click();
    if (t.id === 'f-nopic') { cur.img = ''; cur.v = Date.now(); changed(); view(); }
    if (t.id === 'f-defpic') { cur.img = KINDS[cur.kind].img || ''; cur.v = Date.now(); changed(); view(); }
  });
  body.addEventListener('change', function (ev) {
    var t = ev.target; if (!cur) { if (t.getAttribute('data-on')) { var e0 = evs().filter(function (e) { return e.id === t.getAttribute('data-on'); })[0]; if (e0) { e0.on = t.checked; e0.v = Date.now(); W.commit(); tick(true); view(); } } return; }
    if (t.id === 'f-file' && t.files[0]) { readImg(t.files[0], function (u) { cur.img = u; cur.v = Date.now(); changed(); view(); }); t.value = ''; return; }
    var map = { 'f-on': function () { cur.on = t.checked; }, 'f-mode': function () { cur.mode = t.value; }, 'f-go': function () { cur.go = t.value; }, 'f-auto': function () { cur.autoEnd = t.checked; }, 'f-close': function () { cur.closable = t.checked; }, 'f-staff': function () { cur.staff = t.checked; }, 'f-pulse': function () { cur.pulse = t.checked; }, 'f-layer': function () { cur.layer = +t.value; }, 'f-showby': function () { cur.showBy = t.checked; if (t.checked && !cur.by) cur.by = (W.gate && W.gate.role) || 'owner'; }, 'f-by': function () { cur.by = t.value; } };
    if (map[t.id]) { map[t.id](); cur.v = Date.now(); changed(); if (['f-on', 'f-mode', 'f-go', 'f-showby'].indexOf(t.id) >= 0) view(); }
  });
  body.addEventListener('input', function (ev) {
    var t = ev.target; if (!cur) return;
    var map = { 'f-name': 'name', 'f-tag': 'tag', 'f-title': 'title', 'f-text': 'text', 'f-accent': 'accent', 'f-cdl': 'cdLabel', 'f-btn': 'btn', 'f-url': 'url' };
    if (map[t.id]) { cur[map[t.id]] = t.value; changed(); return; }
    var dm = { 'f-cd': 'cd', 'f-start': 'start', 'f-end': 'end' }; if (dm[t.id]) { cur[dm[t.id]] = fromLocal(t.value); changed(); }
  });
  function open() { cur = null; view(); if (!dlg.open) dlg.showModal(); }
  var tabs = $('.tabs'), ab = $('#ai-btn'), btn = document.createElement('button'); btn.type = 'button'; btn.id = 'ev-btn'; btn.className = 'tbx'; btn.title = 'Lock the site, show an event banner, a breach alert or a pop-up'; btn.innerHTML = '<span>Events</span>';
  if (tabs) { tabs.insertBefore(btn, ab || null); btn.onclick = open; }
  var tbr = $('.tb-right'), pb0 = $('#preview-btn');
  if (tbr && pb0) { var mb = document.createElement('button'); mb.type = 'button'; mb.className = 'tb-btn'; mb.id = 'modprev-btn'; mb.textContent = 'Mod preview'; mb.title = 'See the site as normal, without any events covering it'; tbr.insertBefore(mb, pb0); mb.onclick = function () { startPreview(true); }; pb0.addEventListener('click', function () { if (!W.mode.preview) { W.events.hide = false; } setTimeout(syncPrev, 50); }); pb0.title = 'See what visitors see right now, events included'; }
  (W.cmdHooks = W.cmdHooks || []).push(function () { return ([{ t: 'Events: lock the site, banners, alerts, pop-ups', h: 'Tool', run: open }, { t: 'Mod preview (no events covering the site)', h: 'View', run: function () { startPreview(true); } }]); });
  W.events = { liveList: function () { var n = Date.now(); return evs().filter(function (e) { return status(e, n) === 'live'; }); }, go: go, open: open, make: newEvent, hide: false, tick: function () { tick(true); } };
  tick(true);
})();
