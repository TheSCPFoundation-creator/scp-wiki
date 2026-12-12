/* activity.js: the private activity log.
   Every entry is scrambled in the visitor's browser with a public key before it is sent. Only the staff tools (which hold the private key
   inside the locked staff.dat) can unscramble it, so the database itself shows nothing readable. Needs the Community database. */
(function () {
  'use strict';
  var W = window.W, C = W.cm; if (!W || !C) return;
  var enc = new TextEncoder();
  function b64(u) { var s = ''; for (var i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
  function ss(k, v) { try { var s = window.sessionStorage; if (v === undefined) return s.getItem(k); s.setItem(k, v); } catch (e) {} return null; }
  var sid = ss('scp-cm-id'); if (!sid) { sid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); ss('scp-cm-id', sid); }
  var ua = navigator.userAgent || '', dev = /ipad|tablet/i.test(ua) ? 'tablet' : /mobi|iphone|android/i.test(ua) ? 'mobile' : 'desktop';
  var pubKey = null, pubFor = '', recent = [], lastSig = '', lastAt = 0, staffOn = false, hbT = null;
  function cfg() { return C.cfg(); }
  function isStaff() { return !!(W.gate && W.gate.unlocked); }
  function on() { var c = cfg(); return !!(C.base() && c.logPub && c.log !== false && navigator.doNotTrack !== '1' && C.ls('scp-cm-skip') !== '1'); }
  async function pub() { var s = cfg().logPub; if (!s) return null; if (pubFor !== s) { var r = atob(s), u = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); pubKey = await crypto.subtle.importKey('spki', u, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']); pubFor = s; } return pubKey; }
  async function seal(o) {
    try {
      var k = await pub(); if (!k) return '';
      var ak = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
      var ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, ak, enc.encode(JSON.stringify(o))));
      var wk = new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, k, await crypto.subtle.exportKey('raw', ak)));
      return b64(wk) + '.' + b64(iv) + '.' + b64(ct);
    } catch (e) { return ''; }
  }
  function who() {
    var c = cfg(), o = { s: sid.slice(0, 4), dv: dev };
    if (isStaff()) { o.u = W.gate.name || 'Staff'; o.id = W.gate.me || ''; o.r = W.gate.role; o.st = 1; }
    else if (W.user && c.logNames !== false) { o.u = W.user.name || ''; o.id = String(W.user.id || ''); }
    else if (W.act && W.act._ov && c.logNames !== false) { o.u = W.act._ov.u; o.id = W.act._ov.id; }
    return o;
  }
  function pid() { return W.curPageId ? W.curPageId() : 'home'; }
  function post(rec) { var b = C.base(); if (!b) return; seal(rec).then(function (c) { if (!c) return; try { fetch(b + '/log.json', { method: 'POST', body: JSON.stringify({ t: rec.t, c: c }), keepalive: true, cache: 'no-store' }).catch(function () {}); } catch (e) {} }); }
  /* kind: view login logout search link comment vote react staff staff-in staff-out sec */
  function log(kind, d, staffKind) {
    var staffy = /^(staff|sec)/.test(kind) || staffKind; if (!on()) return;
    if (!staffy && (W.mode.edit || isStaff())) return;
    d = String(d == null ? '' : d).slice(0, 140); var sig = kind + '|' + d, now = Date.now(); if (sig === lastSig && now - lastAt < 2500) return; lastSig = sig; lastAt = now;
    var rec = Object.assign(who(), { k: kind, d: d, p: pid(), t: now }); recent.push({ k: kind, d: d, t: now }); if (recent.length > 6) recent.shift(); post(rec);
  }
  W.act = {
    on: on, log: log, seal: seal, who: function () { var w = who(); w.a = recent.slice(-5); w.p = pid(); return w; },
    staffIn: function () { staffOn = true; log('staff-in', (W.gate.name || 'Staff') + ' (' + W.gate.role + ')'); staffBeat(); if (!hbT) hbT = setInterval(staffBeat, 25000); },
    staffOut: function () { log('staff-out', (W.gate.name || 'Staff') + ' left the editor'); }
  };
  function staffBeat() {
    if (!staffOn || !on()) return; var b = C.base(); if (!b) return;
    seal(Object.assign(who(), { a: recent.slice(-5), p: 'editing' })).then(function (c) { if (c) fetch(b + '/presence/st-' + sid + '.json', { method: 'PUT', body: JSON.stringify({ t: Date.now(), x: 1, p: 'editing', d: dev, c: c }), keepalive: true }).catch(function () {}); });
  }
  /* page views and who is logged in */
  var lastPage = null;
  W.on('rendered', function () {
    var p = pid(); if (p !== lastPage) { lastPage = p; var pg = (W.doc.pages || []).filter(function (x) { return x.id === p; })[0]; log('view', pg ? pg.title : p); }
    var cur = W.user ? String(W.user.id) : '', was = ss('scp-act-u') || '';
    if (cur !== was) {
      ss('scp-act-u', cur);
      if (cur) { ss('scp-act-n', JSON.stringify({ u: W.user.name || '', id: cur })); log('login', 'Logged in with Discord as ' + (W.user.name || cur)); if (C.beat) C.beat(); } else if (was) { try { W.act._ov = JSON.parse(ss('scp-act-n') || 'null'); } catch (x) {} log('logout', 'Logged out'); W.act._ov = null; if (C.beat) C.beat(); }
    }
  });
  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'search-input') { clearTimeout(W.act._st); W.act._st = setTimeout(function () { var v = e.target.value.trim(); if (v.length > 1) log('search', v); }, 1200); }
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="http"]'); if (!a) return;
    try { var u = new URL(a.href); if (u.hostname !== location.hostname) log('link', u.hostname + u.pathname.slice(0, 40)); } catch (x) {}
  });
  /* watch our own writes to the database and the repository so posts, votes and publishes show up without touching other files */
  var of = window.fetch;
  window.fetch = function (u, o) {
    var p = of.apply(this, arguments);
    try {
      var url = String(u && u.url || u), m = String((o && o.method) || 'GET').toUpperCase(), b = C.base();
      if (m !== 'GET' && m !== 'DELETE' && m !== 'OPTIONS') {
        if (b && url.indexOf(b + '/') === 0) {
          var rest = url.slice(b.length + 1).replace(/\.json.*$/, '').split('/');
          if (rest[0] === 'comments') log('comment', 'Posted on ' + rest[1]);
          else if (rest[0] === 'polls') log('vote', 'Voted in a poll (' + rest[1] + ')');
          else if (rest[0] === 'react') log('react', 'Reacted ' + decodeURIComponent(rest[2] || '') + ' on ' + rest[1]);
        } else if (/api\.github\.com\/repos\/.+\/contents\//.test(url) && m === 'PUT') {
          var f = decodeURIComponent(url.split('/contents/')[1] || '').split('?')[0]; p.then(function (r) { if (r && r.ok) log('staff', 'Published ' + f, 1); }).catch(function () {});
        }
      }
    } catch (e) {}
    return p;
  };
  window.addEventListener('pagehide', function () { if (staffOn) W.act.staffOut(); });
})();
