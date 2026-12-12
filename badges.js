/* badges.js: roles you can see (icon + gradient name) and VIP-only sections.
   Roles are cosmetic labels (Owner, Mod, VIP...). A VIP section is scrambled in the public file and opens with that role's access code. */
(function () {
  'use strict';
  var W = window.W, esc = W.esc;
  function ls(k, v) { try { var s = window.localStorage; if (v === undefined) return s.getItem(k); if (v === null) s.removeItem(k); else s.setItem(k, v); } catch (e) {} return null; }
  function roles() { return (W.doc && W.doc.roles) || []; }
  W.role = function (id) { return roles().filter(function (r) { return r.id === id; })[0] || null; };
  W.roleFor = function (voter) { var m = (W.doc && W.doc.roleOf) || {}, id = m[voter]; return id && W.role(id) ? id : ''; };
  function grad(r) { return 'linear-gradient(' + (r.ang == null ? 90 : +r.ang) + 'deg,' + esc(r.c1 || '#2ee06b') + ',' + esc(r.c2 || r.c1 || '#2ee06b') + ')'; }
  W.nameCss = function (id) { var r = W.role(id); return r ? 'background:' + grad(r) + ';-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent' : ''; };
  function ico(r) { var i = String(r.icon || ''); return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(i) ? '<img src="' + i + '" alt="">' : esc(i.slice(0, 4)); }
  /* the little label: icon + name in the role's gradient */
  W.badge = function (id, extra) { var r = W.role(id); if (!r) return ''; return '<span class="rb" title="' + esc(r.name) + '"><i>' + ico(r) + '</i><b style="' + W.nameCss(id) + '">' + esc(extra || r.name) + '</b></span>'; };

  /* ---------- custom badges (earned for doing things, or given by staff) ---------- */
  function cbs() { return (W.doc && W.doc.cbadges) || []; }
  function stats() { var o = {}; try { o = JSON.parse(ls('scp-bstat') || '{}') || {}; } catch (e) {} return o; }
  W.bump = function (k) { var o = stats(); o[k] = (+o[k] || 0) + 1; if (!o.f) o.f = Date.now(); ls('scp-bstat', JSON.stringify(o)); };
  try { if (!window.sessionStorage.getItem('scp-bv')) { window.sessionStorage.setItem('scp-bv', '1'); W.bump('v'); } } catch (e) {}
  var RULE = { visits: 'v', posts: 'p', reacts: 'r', votes: 'o', reviews: 'rv' };
  /* the badges this device has earned (stamped onto its posts) */
  W.myBadges = function () {
    var o = stats(), days = o.f ? Math.floor((Date.now() - o.f) / 86400000) : 0;
    return cbs().filter(function (b) { if (b.rule === 'manual') return false; if (b.rule === 'days') return days >= (+b.n || 1); if (b.rule === 'discord') return !!W.user; return (+o[RULE[b.rule]] || 0) >= (+b.n || 1); }).map(function (b) { return b.id; });
  };
  W.cbadge = function (b) { var g = 'linear-gradient(90deg,' + esc(b.c1 || '#2ee06b') + ',' + esc(b.c2 || b.c1 || '#2ee06b') + ')'; return '<span class="rb cb" title="' + esc(b.name) + '"><i>' + esc(String(b.icon || '').slice(0, 4)) + '</i><b style="background:' + g + ';-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent">' + esc(b.name) + '</b></span>'; };
  W.badgesFor = function (c) {
    var ids = {}; ((c && c.b) || []).forEach(function (i) { ids[i] = 1; }); (((W.doc && W.doc.badgeOf) || {})[c && c.id] || []).forEach(function (i) { ids[i] = 1; });
    return cbs().filter(function (b) { return ids[b.id]; }).map(W.cbadge).join('');
  };

  var css = document.createElement('style');
  css.textContent = [
    '.rb{display:inline-flex;align-items:center;gap:5px;max-width:100%;padding:1px 9px 1px 6px;border:1px solid var(--line);border-radius:99px;background:color-mix(in srgb,var(--surface) 80%,transparent);font:600 12px/1.6 var(--font-body);vertical-align:middle;white-space:nowrap}',
    '.rb i{font-style:normal;display:inline-grid;place-items:center;width:16px;height:16px;font-size:12px;line-height:1}.rb i img{width:16px;height:16px;object-fit:cover;border-radius:3px}.rb i:empty{display:none}',
    '.rb b{font-weight:600;overflow:hidden;text-overflow:ellipsis}',
    '.news-item .by,#site-announce .rb{margin-right:8px}.news-item .by{display:block;margin:2px 0 4px}',
    '.vipbox{max-width:560px;margin:34px auto;padding:22px 20px;text-align:center;border:1px dashed var(--line);border-radius:var(--radius);background:var(--surface)}',
    '.vipbox h3{margin:10px 0 4px;font-size:20px}.vipbox p{margin:0 0 12px;color:var(--muted);font-size:14px}',
    '.vipbox form{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.vipbox input{font:inherit;padding:10px 12px;min-width:0;width:min(260px,100%);color:var(--fg);background:var(--bg);border:1px solid var(--line);border-radius:var(--btn-r)}',
    '.vipbox button{font:600 14px var(--font-body);padding:10px 16px;color:#06130b;background:var(--green);border:0;border-radius:var(--btn-r);cursor:pointer}.vipbox .err{color:#ff6a5f;margin-top:10px;font-size:13.5px}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------- the locked box visitors see where a VIP section is ---------- */
  W.R.vip = function (s) {
    var r = W.role(s.role), nm = r ? r.name : 'VIP';
    if (W.mode.edit) return '<div class="wrap"><div class="vipbox"><p>' + esc(nm) + ' area is locked here. Staff who open the editor with the right permission see the real content.</p></div></div>';
    return '<div class="wrap"><div class="vipbox" data-vip="' + esc(s.role) + '">' + (r ? W.badge(r.id) : '') + '<h3>' + esc(nm) + ' only</h3><p>This part of the wiki is for ' + esc(nm) + ' members. Enter your access code.</p><form data-vipform><input type="password" autocomplete="off" placeholder="Access code" aria-label="Access code"><button type="submit">Unlock</button></form><div class="err" role="status" hidden></div></div></div>';
  };
  var tried = {};
  async function open(role, code) {
    var blob = W.doc && W.doc.vip && W.doc.vip[role]; if (!blob || !W.gate) return false;
    try { var real = JSON.parse(await W.gate.unseal(blob, code)); Object.keys(real).forEach(function (id) { W.doc.secs[id] = real[id]; }); var m = {}; try { m = JSON.parse(ls('scp-vip') || '{}'); } catch (e) {} m[role] = code; ls('scp-vip', JSON.stringify(m)); return true; } catch (e) { return false; }
  }
  document.addEventListener('submit', async function (e) {
    var f = e.target.closest && e.target.closest('[data-vipform]'); if (!f) return; e.preventDefault();
    var box = f.closest('[data-vip]'), inp = f.querySelector('input'), er = box.querySelector('.err'), b = f.querySelector('button'); if (!inp.value) return;
    b.disabled = true; b.textContent = 'Checking…'; var ok = await open(box.dataset.vip, inp.value.trim()); b.disabled = false; b.textContent = 'Unlock';
    if (ok) W.render(); else { er.textContent = 'That code is not right.'; er.hidden = false; inp.select(); }
  });
  /* remembered codes open on their own next time */
  W.on('rendered', async function () {
    if (W.mode.edit || !W.doc.vip) return; var m = {}; try { m = JSON.parse(ls('scp-vip') || '{}'); } catch (e) {} var any = false;
    var need = Object.keys(W.doc.secs).filter(function (id) { return W.doc.secs[id].type === 'vip'; }).map(function (id) { return W.doc.secs[id].role; });
    for (var i = 0; i < need.length; i++) { var r = need[i]; if (m[r] && !tried[r]) { tried[r] = 1; if (await open(r, m[r])) any = true; } }
    if (any) W.render();
  });
  /* site.js already drew the page once before this file loaded */
  try { if (W.doc && Object.keys(W.doc.secs).some(function (id) { return W.doc.secs[id].type === 'vip'; })) W.render(); } catch (e) {}
})();
