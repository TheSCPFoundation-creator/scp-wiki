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

  var G = W.gate = { unlocked: false, key: '', starter: false, staffPlain: '', staffNew: null, role: 'owner', name: '', me: '', mk: '', pass: '', env: null, v2: false, vaultOn: !!(window.SITE_EDITS && window.SITE_EDITS.vault), seal: seal, unseal: unseal };

  /* ---------- the public "coming soon" page that goes in place of your real pages ---------- */
  function stub(real) {
    var h = W.makeSection('hero'); Object.assign(h, { name: 'Hero', h1a: 'SCP: Site', h1b: 'Management', lede: 'The wiki is being prepared. Check back soon.', upd: '', img: '', hgt: 260, items: [] });
    var d = { stub: true, theme: real.theme, g: {}, st: {}, links: {}, extras: {}, nodes: {}, pages: [{ id: 'home', title: 'Home', nav: true, sections: [h.id] }], secs: {}, events: (real.events || []).filter(function (e) { return e.on; }) };
    d.secs[h.id] = h;
    d.settings = { discord: { clientId: (real.settings && real.settings.discord && real.settings.discord.clientId) || '', modIds: [], allowCode: true }, github: {} };
    if (real.community) d.community = real.community; d.roles = real.roles || [];
    d.notifs = real.notifs || []; d.notifCfg = real.notifCfg || {};
    return d;
  }
  var HEAD = '/* Saved by the mod editor. Upload this file in place of the old edits.js. */\n';
  /* sections marked "only this role" are scrambled with that role's access code; the public file only carries a locked box */
  async function publicDoc() {
    var d = W.doc, by = {};
    Object.keys(d.secs || {}).forEach(function (id) { var x = d.secs[id]; if (x && x.vis && x.type !== 'vip') (by[x.vis] = by[x.vis] || {})[id] = x; });
    var rs = Object.keys(by), hasOld = d.vip && Object.keys(d.vip).length;
    if (!rs.length && !hasOld) return d;
    if (rs.length && !G.v2) throw new Error('VIP sections need your own staff key first (Security tab, Staff key). Nothing was published.');
    var c = JSON.parse(JSON.stringify(d)), keep = {}; c.vip = {};
    Object.keys(c.secs).forEach(function (id) { var x = c.secs[id]; if (x && x.type === 'vip' && x.role) keep[x.role] = 1; });
    for (var i = 0; i < rs.length; i++) {
      var r = rs[i], key = await G.vipKey(r), nm = ((d.roles || []).filter(function (q) { return q.id === r; })[0] || {}).name || 'VIP';
      c.vip[r] = await seal(JSON.stringify(by[r]), key);
      Object.keys(by[r]).forEach(function (id) { c.secs[id] = { id: id, type: 'vip', name: nm + ' area', role: r }; });
    }
    Object.keys(keep).forEach(function (r) { if (!c.vip[r] && d.vip && d.vip[r]) c.vip[r] = d.vip[r]; });
    if (!Object.keys(c.vip).length) delete c.vip;
    return c;
  }
  G.exportText = async function () {
    var rev = W.rev || Date.now();
    if (!G.vaultOn || !G.key) return HEAD + 'window.SITE_EDITS = ' + JSON.stringify({ rev: rev, doc: await publicDoc() }) + ';\n';
    var vault = await seal(JSON.stringify({ rev: rev, doc: W.doc }), G.key);
    return HEAD + 'window.SITE_EDITS = ' + JSON.stringify({ rev: rev, doc: W.fix(stub(W.doc)), vault: vault }) + ';\n';
  };
  /* ---------- staff accounts: one random master key opens the tools; each person has their own key that unlocks a copy of it ---------- */
  function rand(n) { return crypto.getRandomValues(new Uint8Array(n)); }
  function rid() { var al = 'abcdefghjkmnpqrstuvwxyz23456789', r = rand(6), k = ''; for (var i = 0; i < r.length; i++) k += al[r[i] % al.length]; return k; }
  function genKey() { var al = 'abcdefghjkmnpqrstuvwxyz23456789', r = rand(20), k = ''; for (var i = 0; i < r.length; i++) k += al[r[i] % al.length]; return k.replace(/(.{5})(?=.)/g, '$1-'); }
  function mkKey(mk) { return crypto.subtle.importKey('raw', unb64(mk), 'AES-GCM', false, ['encrypt', 'decrypt']); }
  async function openEnv(o, pass) {
    if (o.v !== 2) return { plain: await unseal(o, pass), role: 'owner', name: '', id: '', mk: '' };
    var dk = await kdf(pass, unb64(o.s), o.i || ITER), hit = null, sl = o.slots || [];
    for (var i = 0; i < sl.length && !hit; i++) { try { hit = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(sl[i].n) }, dk, unb64(sl[i].c)))); hit.id = sl[i].id; } catch (e) { hit = null; } }
    if (!hit && o.root) {
      try {
        var pk = await crypto.subtle.importKey('pkcs8', unb64(await unseal(o.root.priv, pass)), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
        var raw = new Uint8Array(await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, pk, unb64(o.root.wrap))); hit = { mk: b64(raw), role: 'owner', name: 'Owner (owner code)', id: '', root: true };
      } catch (e) { hit = null; }
    }
    if (!hit) throw new Error('bad key');
    var plain = dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.n) }, await mkKey(hit.mk), unb64(o.c)));
    return { plain: plain, role: hit.role || 'editor', name: hit.name || '', id: hit.id, mk: hit.mk, root: !!hit.root, bypass: !!hit.bypass, exp: hit.exp || 0 };
  }
  async function mkSlot(pass, id, role, name, mk, extra) {
    var dk = await kdf(pass, unb64(G.env.s), G.env.i || ITER), iv = rand(12), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, dk, enc.encode(JSON.stringify(Object.assign({ mk: mk, role: role, name: name }, extra || {}))));
    return { id: id, n: b64(iv), c: b64(new Uint8Array(ct)) };
  }
  async function pack() {
    var iv = rand(12), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, await mkKey(G.mk), enc.encode(G.staffPlain));
    var out = { v: 2, i: G.env.i || ITER, s: G.env.s, n: b64(iv), c: b64(new Uint8Array(ct)), slots: G.env.slots };
    if (G.env.root) { var pub = await crypto.subtle.importKey('spki', unb64(G.env.root.pub), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']); out.root = { pub: G.env.root.pub, priv: G.env.root.priv, wrap: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, unb64(G.mk)))) }; }
    return out;
  }
  function plainObj() { return JSON.parse(G.staffPlain); }
  async function commit(p) { G.staffPlain = JSON.stringify(p); var o = await pack(); G.env = o; G.staffNew = JSON.stringify(o); }
  G.roster = function () { try { var r = plainObj().roster || {}; return Object.keys(r).map(function (id) { return { id: id, name: r[id].name, role: r[id].role }; }); } catch (e) { return []; } };
  G.PERMS = [['pages', 'Edit pages and sections'], ['wires', 'Wires tab'], ['events', 'Events'], ['lang', 'Languages'], ['pics', 'Pictures and image tools'], ['settings', 'Site settings'], ['publish', 'Update site (publish)'], ['comm', 'See the Community tab'], ['notify', 'Write notifications'], ['cmod', 'Moderate: ban people, delete comments'], ['sec', 'See the Security tab'], ['roles', 'Manage roles and who has them'], ['accounts', 'Manage the staff list (Discord IDs and roles)'], ['logs', 'See the activity log and live watcher'], ['notes', 'Staff notes and page review']];
  G.perms = [];
  /* generic staff-only store (notes, log key) kept inside the encrypted payload */
  G.pget = function (k) { try { return plainObj()[k]; } catch (e) { return undefined; } };
  G.pset = async function (k, v) { var p = plainObj(); p[k] = v; await commit(p); };
  /* activity log key pair: the private half lives only in the encrypted staff payload */
  G.ensureLog = async function () {
    if (!G.can('logs')) throw new Error('Your role cannot use the activity log.');
    var p = plainObj(); if (p.logPriv && p.logPub) return p.logPub;
    var kp = await crypto.subtle.generateKey({ name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt']);
    p.logPub = b64(new Uint8Array(await crypto.subtle.exportKey('spki', kp.publicKey))); p.logPriv = b64(new Uint8Array(await crypto.subtle.exportKey('pkcs8', kp.privateKey))); await commit(p); return p.logPub;
  };
  G.logPriv = async function () { var p = plainObj(); if (!p.logPriv || !G.can('logs')) return null; return crypto.subtle.importKey('pkcs8', unb64(p.logPriv), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']); };
  /* the owner code is made when staff.dat is built (not on the website). It is a separate lock that is re-wrapped whenever the master key changes. */
  G.root = false; G.freshOwner = '';
  G.rank = function (id) { if (id === 'owner') return 0; var rs = (W.doc && W.doc.roles) || [], i = rs.map(function (r) { return r.id; }).indexOf(id); return i < 0 ? 999 : i + 1; };
  G.myRank = function () { return G.root ? -1 : G.rank(G.role); };
  G.below = function (id) { return G.rank(id) > G.myRank(); };
  function need(id) { if (!G.below(id)) throw new Error('That role is at or above yours. Only the owner code can change it.'); }
  G.can = function (k) { return G.role === 'owner' || G.perms.indexOf(k) >= 0; };
  G.setRolePerms = async function (id, list) { if (!G.v2) throw new Error('Set your own staff key first.'); need(id); var p = plainObj(); p.rolePerms = p.rolePerms || {}; p.rolePerms[id] = list; await commit(p); };
  G.rolePerms = function (id) { try { return (plainObj().rolePerms || {})[id] || []; } catch (e) { return []; } };
  G.vipKey = async function (id) { var p = plainObj(); p.vipKeys = p.vipKeys || {}; if (!p.vipKeys[id]) { p.vipKeys[id] = genKey(); await commit(p); } return p.vipKeys[id]; };
  G.newVipKey = async function (id) { need(id); var p = plainObj(); p.vipKeys = p.vipKeys || {}; p.vipKeys[id] = genKey(); await commit(p); return p.vipKeys[id]; };
  G.vipKeys = function () { try { return plainObj().vipKeys || {}; } catch (e) { return {}; } };
  function discordOn() { var d = W.doc && W.doc.settings && W.doc.settings.discord; return !!(d && d.clientId); }
  function myId() { return W.user && /^\d{15,22}$/.test(String(W.user.id)) ? String(W.user.id) : ''; }
  /* the one shared access code. Everyone types the same code; their Discord ID decides their role. */
  G.setKey = async function (k) {
    if (!G.v2) throw new Error('This staff.dat is too old. Upload the newest one from the zip first.');
    if (!G.can('sec')) throw new Error('Your role cannot change the access code.');
    var p = plainObj(); p.starter = false; p.roster = p.roster || {}; p.bypass = [];
    if (!Object.keys(p.roster).length && discordOn() && !G.root) {
      if (!myId()) throw new Error('Log in with Discord on the site first (top right). Your Discord ID is then put on the staff list as the owner.');
      p.roster[myId()] = { name: W.user.name || 'Owner', role: 'owner' };
    }
    G.mk = b64(rand(32)); G.env.slots = [await mkSlot(k, 'acc', 'owner', 'Staff', G.mk)]; try { if (W.act) W.act.log('staff', 'Changed the access code'); } catch (e) {}
    G.pass = k; G.key = G.mk; G.starter = false; await commit(p);
  };
  /* secret bypass keys: a spare key that opens the tools without a Discord login. Each is its own slot in staff.dat, so it can be taken away on its own. */
  G.bypassList = function () { try { return plainObj().bypass || []; } catch (e) { return []; } };
  G.makeBypass = async function (label, role, hours) {
    if (!G.v2 || !G.can('sec')) throw new Error('Your role cannot make bypass keys.'); need(role);
    var key = genKey() + '-' + genKey().slice(0, 5), id = 'byp:' + rid(), exp = hours ? Date.now() + hours * 3600000 : 0, nm = 'Bypass: ' + (label || 'guest');
    var p = plainObj(); p.bypass = p.bypass || []; p.bypass.push({ id: id, label: label || 'guest', role: role, by: G.name || 'staff', t: Date.now(), exp: exp });
    G.env.slots = (G.env.slots || []).concat([await mkSlot(key, id, role, nm, G.mk, { bypass: 1, exp: exp })]); await commit(p);
    try { if (W.act) W.act.log('staff', 'Made a bypass key: ' + (label || 'guest') + ' (' + role + ')'); } catch (e) {}
    return key;
  };
  G.revokeBypass = async function (id) {
    if (!G.v2 || !G.can('sec')) throw new Error('Not allowed.');
    var p = plainObj(), b = (p.bypass || []).filter(function (x) { return x.id === id; })[0]; if (b) need(b.role);
    p.bypass = (p.bypass || []).filter(function (x) { return x.id !== id; }); G.env.slots = (G.env.slots || []).filter(function (s) { return s.id !== id; }); await commit(p);
    try { if (W.act) W.act.log('staff', 'Removed bypass key: ' + (b ? b.label : id)); } catch (e) {}
  };
  G.setPerson = async function (id, name, role) {
    if (!G.v2 || !G.can('accounts')) throw new Error('Not allowed.'); if (!/^\d{15,22}$/.test(id)) throw new Error('That does not look like a Discord ID (15 to 22 numbers).'); need(role);
    var p = plainObj(); p.roster = p.roster || {}; if (p.roster[id]) need(p.roster[id].role); p.roster[id] = { name: name, role: role }; await commit(p); try { if (W.act) W.act.log('staff', 'Staff list: set ' + (name || id) + ' to ' + role); } catch (e) {}
  };
  G.removePerson = async function (id) {
    if (!G.v2 || !G.can('accounts')) throw new Error('Not allowed.'); if (id === G.me && !G.root) throw new Error('You cannot remove yourself.');
    var p = plainObj(), r = (p.roster || {})[id]; if (!r) return; need(r.role); delete p.roster[id]; await commit(p); try { if (W.act) W.act.log('staff', 'Staff list: removed ' + (r.name || id)); } catch (e) {}
  };
  G.strength = function (p) {
    var n = String(p).length, c = (/[a-z]/.test(p) ? 1 : 0) + (/[A-Z]/.test(p) ? 1 : 0) + (/\d/.test(p) ? 1 : 0) + (/[^A-Za-z0-9]/.test(p) ? 1 : 0), spaces = (String(p).match(/\s+\S/g) || []).length;
    return n >= 16 && (c >= 2 || spaces >= 3) ? 'strong' : n >= 12 ? 'ok' : 'weak';
  };

  /* ---------- lockout (slows guessing; the real protection is the strong key) ---------- */
  function lock() { try { return JSON.parse(ls('scp-sec-lock') || '{}'); } catch (e) { return {}; } }
  function note(w) { try { if (W.act) W.act.log('sec', w, 1); } catch (e) {} try { var l = JSON.parse(ls('scp-sec-log') || '[]'); l.unshift({ t: Date.now(), w: w }); ls('scp-sec-log', JSON.stringify(l.slice(0, 60))); } catch (e) {} }
  function lim() { return (W.doc && W.doc.security) || {}; }

  /* ---------- load the staff tools ---------- */
  function run(code) { return new Promise(function (ok, no) { var s = document.createElement('script'), u = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })); s.src = u; s.onload = function () { URL.revokeObjectURL(u); s.remove(); ok(); }; s.onerror = function () { no(new Error('A staff tool would not start.')); }; document.head.appendChild(s); }); }
  var loading = null;
  async function unlock(key, ckey) {
    var L = lock(), now = Date.now(), n = lim().lockN || 5, mins = lim().lockMin || 15;
    if (L.until && L.until > now) return 'Too many wrong tries. Locked for ' + Math.ceil((L.until - now) / 60000) + ' more minute(s).';
    var res; try { res = await fetch('staff.dat?cb=' + Date.now(), { cache: 'no-store' }); } catch (e) { return 'Could not reach the site files. Check your internet and try again.'; }
    if (!res.ok) return 'staff.dat is missing from the site. Upload it next to index.html.';
    var plain, o, info; try { o = JSON.parse(await res.text()); info = await openEnv(o, key); plain = info.plain; } catch (e) {
      var c = (L.n || 0) + 1; if (c >= n) { ls('scp-sec-lock', JSON.stringify({ n: 0, until: now + mins * 60000 })); note('Locked out after ' + c + ' wrong keys'); return 'Too many wrong tries. Locked for ' + mins + ' minutes.'; }
      ls('scp-sec-lock', JSON.stringify({ n: c })); note('Wrong access code (' + c + ' of ' + n + ')'); return 'That code is not right. ' + (n - c) + ' tries left.';
    }
    ls('scp-sec-lock', null); note('Access code accepted');
    var p = JSON.parse(plain);
    /* who is this? the code opens the door, the Discord ID decides the role */
    var ro = p.roster || {}, rootIn = !!info.root || o.v !== 2, uid = myId(), who = { role: 'owner', name: rootIn ? 'Owner (owner code)' : '' };
    if (info.bypass) {
      if (info.exp && info.exp < Date.now()) { note('Expired bypass key used'); return 'That bypass key has expired. Ask for a new one.'; }
      who = { role: info.role, name: info.name }; note('Bypass key used: ' + info.name);
    } else if (!rootIn && Object.keys(ro).length) {
      if (!uid) return 'DISCORD:The code is right. Now log in with Discord so the site knows who you are.';
      if (!ro[uid]) { note('Not on the staff list: ' + uid); return 'The code is right, but this Discord account is not on the staff list. Ask the owner to add you.'; }
      who = ro[uid];
    }
    /* content lock: swap the coming-soon page for the real pages */
    if (window.SITE_EDITS && window.SITE_EDITS.vault && W.doc.stub) {
      try { var real = null, ks = info.mk ? [info.mk, ckey || key] : [ckey || key]; for (var q = 0; q < ks.length && !real; q++) { try { real = JSON.parse(await unseal(window.SITE_EDITS.vault, ks[q])); } catch (z) {} } if (!real) throw new Error('vault'); W.adopt(real.doc, real.rev); } catch (e) { return ckey ? 'That content code is not right either.' : 'NEED:Staff tools opened, but your pages are locked with a different key (the one you set before the tools were updated). Type that key below.'; }
    }
    G.staffPlain = plain; G.key = info.mk || ckey || key; G.starter = !!p.starter;
    if (o.v === 2) { G.v2 = true; G.env = o; G.mk = info.mk; G.pass = key; } G.root = !!info.root || o.v !== 2; G.role = who.role; G.name = who.name || ''; G.me = uid;
    G.perms = G.role === 'owner' ? G.PERMS.map(function (x) { return x[0]; }) : (p.rolePerms && p.rolePerms[G.role]) || [];
    G.PERMS.forEach(function (x) { if (!G.can(x[0])) document.body.classList.add('np-' + x[0]); });
    /* put the VIP sections back so staff see and keep the real content */
    try { var vk = p.vipKeys || {}, dd = W.doc, ch = false; for (var vi = 0; vi < Object.keys(dd.secs).length; vi++) { var sx = dd.secs[Object.keys(dd.secs)[vi]]; if (sx && sx.type === 'vip' && dd.vip && dd.vip[sx.role] && vk[sx.role]) { var real = JSON.parse(await unseal(dd.vip[sx.role], vk[sx.role])); Object.keys(real).forEach(function (id) { dd.secs[id] = real[id]; }); ch = true; } } if (ch) W.adopt(dd, W.rev); } catch (e) {}
    if (p.css) { var st = document.createElement('style'); st.id = 'staff-css'; st.textContent = p.css; document.head.appendChild(st); }
    for (var i = 0; i < p.js.length; i++) await run(p.js[i].t);
    G.unlocked = true; try { if (W.act) W.act.staffIn(); } catch (e) {} return '';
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
    if (h) h.hidden = true; if (er) er.hidden = true; var dc0 = $('#mod-dc'); if (dc0) dc0.hidden = true; if (i) i.value = ''; if (d.showModal && !d.open) d.showModal(); if (i) i.focus();
  }
  W.enterEdit = function () { ask(); }; W.enterEdit.isStub = true;
  document.addEventListener('click', function (e) { if (e.target.closest('#mod-open')) { if (W.mode.edit) return; ask(); } });
  var form = $('#mod-form'); if (form && !$('#mod-dc')) { var dcb = document.createElement('button'); dcb.type = 'button'; dcb.id = 'mod-dc'; dcb.hidden = true; dcb.textContent = 'Log in with Discord'; dcb.onclick = function () { if (W.account && W.account.login) W.account.login(); }; var er0 = $('#mod-err'); if (er0) er0.insertAdjacentElement('afterend', dcb); }
  if (form && !$('#mod-input2')) { var x = document.createElement('input'); x.id = 'mod-input2'; x.type = 'password'; x.hidden = true; x.placeholder = 'Your content key'; x.autocomplete = 'off'; $('#mod-input').insertAdjacentElement('afterend', x); } if (form) form.addEventListener('submit', async function (e) {
    e.preventDefault(); var i = $('#mod-input'), i2 = $('#mod-input2'), er = $('#mod-err'), b = form.querySelector('button.primary'), v = i.value; if (!v) return;
    if (b) { b.disabled = true; b.textContent = 'Unlocking…'; }
    var m = ''; try { m = await start(v, i2 && !i2.hidden ? i2.value : ''); } catch (x) { m = 'Something went wrong while unlocking. Reload the page and try again.'; }
    if (b) { b.disabled = false; b.textContent = 'Unlock'; }
    if (m.indexOf('DISCORD:') === 0) { er.textContent = m.slice(8); er.hidden = false; var dc = $('#mod-dc'); if (dc) dc.hidden = false; return; }
    if (m.indexOf('NEED:') === 0) { i2.hidden = false; i2.value = ''; er.textContent = m.slice(5); er.hidden = false; i2.focus(); return; }
    if (m) { er.textContent = m; er.hidden = false; (i2 && !i2.hidden ? i2 : i).select(); } else { $('#mod-dlg').close(); i.value = ''; if (i2) { i2.value = ''; i2.hidden = true; } }
  });
  var cn = $('#mod-cancel'); if (cn) cn.addEventListener('click', function () { $('#mod-dlg').close(); });
  var dg = $('#mod-dlg'); if (dg) dg.addEventListener('click', function (e) { if (e.target === dg) dg.close(); });
  /* the old Discord "Edit site" button asks for the key too */
})();
