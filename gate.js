/* gate.js: the staff door.
   Visitors only ever get the public site. The editing tools live in staff.dat, which is scrambled (AES-256).
   Typing the staff key unscrambles it in your browser. With the content lock on, your real pages are scrambled too
   and visitors only see a "coming soon" page. Nothing secret is stored in this file. */
(function () {
  'use strict';
  var W = window.W, ITER = 400000, enc = new TextEncoder(), dec = new TextDecoder();
  function $(s) { return document.querySelector(s); }
  function ls(k, v) { try { var s = window.localStorage; if (v === undefined) return s.getItem(k); if (v === null) s.removeItem(k); else s.setItem(k, v); } catch (e) {} return null; }
  function b64(u) { var s = ''; for (var i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(t) { var s = atob(t), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  async function kdf(pass, salt, iter) { var k = await crypto.subtle.importKey('raw', enc.encode(String(pass)), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  async function seal(text, pass) { var salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), key = await kdf(pass, salt, ITER); var ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, enc.encode(text)); return { v: 1, i: ITER, s: b64(salt), n: b64(iv), c: b64(new Uint8Array(ct)) }; }
  async function unseal(o, pass) { var key = await kdf(pass, unb64(o.s), o.i || ITER); return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.n) }, key, unb64(o.c))); }

  var G = W.gate = { unlocked: false, key: '', starter: false, staffPlain: '', staffNew: null, vaultOn: !!(window.SITE_EDITS && window.SITE_EDITS.vault), seal: seal, unseal: unseal };

  /* ---------- the public "coming soon" page that goes in place of your real pages ---------- */
  function stub(real) {
    var h = W.makeSection('hero'); Object.assign(h, { name: 'Hero', h1a: 'SCP: Site', h1b: 'Management', lede: 'The wiki is being prepared. Check back soon.', upd: '', img: '', hgt: 260, items: [] });
    var d = { stub: true, theme: real.theme, g: {}, st: {}, links: {}, extras: {}, nodes: {}, pages: [{ id: 'home', title: 'Home', nav: true, sections: [h.id] }], secs: {}, events: (real.events || []).filter(function (e) { return e.on; }) };
    d.secs[h.id] = h;
    d.settings = { discord: { clientId: (real.settings && real.settings.discord && real.settings.discord.clientId) || '', modIds: [], allowCode: true }, github: {} };
    if (real.community) d.community = real.community;
    return d;
  }
  var HEAD = '/* Saved by the mod editor. Upload this file in place of the old edits.js. */\n';
  G.exportText = async function () {
    if (!G.vaultOn || !G.key) return W.exportText();
    var rev = W.rev || Date.now(), vault = await seal(JSON.stringify({ rev: rev, doc: W.doc }), G.key);
    return HEAD + 'window.SITE_EDITS = ' + JSON.stringify({ rev: rev, doc: W.fix(stub(W.doc)), vault: vault }) + ';\n';
  };
  /* a new staff key re-scrambles the editing tools; Update site then uploads staff.dat */
  G.setKey = async function (k) {
    var p = JSON.parse(G.staffPlain); p.starter = false; G.staffPlain = JSON.stringify(p);
    G.staffNew = JSON.stringify(await seal(G.staffPlain, k)); G.key = k; G.starter = false;
  };
  G.strength = function (p) {
    var n = String(p).length, c = (/[a-z]/.test(p) ? 1 : 0) + (/[A-Z]/.test(p) ? 1 : 0) + (/\d/.test(p) ? 1 : 0) + (/[^A-Za-z0-9]/.test(p) ? 1 : 0), spaces = (String(p).match(/\s+\S/g) || []).length;
    return n >= 16 && (c >= 2 || spaces >= 3) ? 'strong' : n >= 12 ? 'ok' : 'weak';
  };

  /* ---------- lockout (slows guessing; the real protection is the strong key) ---------- */
  function lock() { try { return JSON.parse(ls('scp-sec-lock') || '{}'); } catch (e) { return {}; } }
  function note(w) { try { var l = JSON.parse(ls('scp-sec-log') || '[]'); l.unshift({ t: Date.now(), w: w }); ls('scp-sec-log', JSON.stringify(l.slice(0, 60))); } catch (e) {} }
  function lim() { return (W.doc && W.doc.security) || {}; }

  /* ---------- load the staff tools ---------- */
  function run(code) { return new Promise(function (ok, no) { var s = document.createElement('script'), u = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })); s.src = u; s.onload = function () { URL.revokeObjectURL(u); s.remove(); ok(); }; s.onerror = function () { no(new Error('A staff tool would not start.')); }; document.head.appendChild(s); }); }
  var loading = null;
  async function unlock(key, ckey) {
    var L = lock(), now = Date.now(), n = lim().lockN || 5, mins = lim().lockMin || 15;
    if (L.until && L.until > now) return 'Too many wrong tries. Locked for ' + Math.ceil((L.until - now) / 60000) + ' more minute(s).';
    var res; try { res = await fetch('staff.dat?cb=' + Date.now(), { cache: 'no-store' }); } catch (e) { return 'Could not reach the site files. Check your internet and try again.'; }
    if (!res.ok) return 'staff.dat is missing from the site. Upload it next to index.html.';
    var plain, o; try { o = JSON.parse(await res.text()); plain = await unseal(o, key); } catch (e) {
      var c = (L.n || 0) + 1; if (c >= n) { ls('scp-sec-lock', JSON.stringify({ n: 0, until: now + mins * 60000 })); note('Locked out after ' + c + ' wrong keys'); return 'Too many wrong tries. Locked for ' + mins + ' minutes.'; }
      ls('scp-sec-lock', JSON.stringify({ n: c })); note('Wrong staff key (' + c + ' of ' + n + ')'); return 'That key is not right. ' + (n - c) + ' tries left.';
    }
    ls('scp-sec-lock', null); note('Staff key accepted');
    var p = JSON.parse(plain);
    /* content lock: swap the coming-soon page for the real pages */
    if (window.SITE_EDITS && window.SITE_EDITS.vault && W.doc.stub) {
      try { var real = JSON.parse(await unseal(window.SITE_EDITS.vault, ckey || key)); W.adopt(real.doc, real.rev); } catch (e) { return ckey ? 'That content key is not right either.' : 'NEED:Staff tools opened, but your pages are locked with a different key (the one you set before the tools were updated). Type that key below.'; }
    }
    G.staffPlain = plain; G.key = ckey || key; G.starter = !!p.starter;
    if (p.css) { var st = document.createElement('style'); st.id = 'staff-css'; st.textContent = p.css; document.head.appendChild(st); }
    for (var i = 0; i < p.js.length; i++) await run(p.js[i].t);
    G.unlocked = true; return '';
  }
  async function start(key, ckey) {
    if (G.unlocked) { if (W.enterEdit && !W.enterEdit.isStub) W.enterEdit(); return ''; }
    if (!loading) loading = unlock(key, ckey).finally(function () { loading = null; });
    var err = await loading; if (err) return err;
    W.render(); if (W.enterEdit && !W.enterEdit.isStub) W.enterEdit(); return '';
  }

  /* ---------- the little login window ---------- */
  function ask() {
    var d = $('#mod-dlg'), h = $('#mod-hint'), i = $('#mod-input'), er = $('#mod-err'); if (!d) return;
    if (h) h.hidden = true; if (er) er.hidden = true; if (i) i.value = ''; if (d.showModal && !d.open) d.showModal(); if (i) i.focus();
  }
  W.enterEdit = function () { ask(); }; W.enterEdit.isStub = true;
  document.addEventListener('click', function (e) { if (e.target.closest('#mod-open')) { if (W.mode.edit) return; ask(); } });
  var form = $('#mod-form'); if (form && !$('#mod-input2')) { var x = document.createElement('input'); x.id = 'mod-input2'; x.type = 'password'; x.hidden = true; x.placeholder = 'Your content key'; x.autocomplete = 'off'; $('#mod-input').insertAdjacentElement('afterend', x); } if (form) form.addEventListener('submit', async function (e) {
    e.preventDefault(); var i = $('#mod-input'), i2 = $('#mod-input2'), er = $('#mod-err'), b = form.querySelector('button.primary'), v = i.value; if (!v) return;
    if (b) { b.disabled = true; b.textContent = 'Unlocking…'; }
    var m = ''; try { m = await start(v, i2 && !i2.hidden ? i2.value : ''); } catch (x) { m = 'Something went wrong while unlocking. Reload the page and try again.'; }
    if (b) { b.disabled = false; b.textContent = 'Unlock'; }
    if (m.indexOf('NEED:') === 0) { i2.hidden = false; i2.value = ''; er.textContent = m.slice(5); er.hidden = false; i2.focus(); return; }
    if (m) { er.textContent = m; er.hidden = false; (i2 && !i2.hidden ? i2 : i).select(); } else { $('#mod-dlg').close(); i.value = ''; if (i2) { i2.value = ''; i2.hidden = true; } }
  });
  var cn = $('#mod-cancel'); if (cn) cn.addEventListener('click', function () { $('#mod-dlg').close(); });
  var dg = $('#mod-dlg'); if (dg) dg.addEventListener('click', function (e) { if (e.target === dg) dg.close(); });
  /* the old Discord "Edit site" button asks for the key too */
})();
