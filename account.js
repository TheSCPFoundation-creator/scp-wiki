/* account.js: "Log in with Discord". Mods whose Discord ID is on the list get an Edit site button.
   Uses Discord's browser login (no server). It only reads your Discord name, ID and avatar. */
(function () {
  'use strict';
  var W = window.W, esc = W.esc, K = 'scp-wiki-dc', S = 'scp-wiki-dc-state', B = 'scp-wiki-dc-back';
  W.user = null;
  function ss() { try { return window.sessionStorage; } catch (e) { return null; } }
  function loadUser() { var s = ss(); if (!s) return; try { var o = JSON.parse(s.getItem(K)); if (o && o.user && o.exp > Date.now()) W.user = o.user; } catch (e) {} }
  loadUser();

  /* coming back from Discord: the answer is in the address after the # */
  var pending = null, problem = '';
  (function () {
    var h = location.hash || ''; if (h.indexOf('access_token=') < 0 && h.indexOf('error=') < 0) return;
    var p = new URLSearchParams(h.slice(1)), s = ss(), st = s && s.getItem(S), back = (s && s.getItem(B)) || '';
    try { history.replaceState(null, '', location.pathname + location.search + (back ? '#' + back : '')); } catch (e) { location.hash = back; }
    if (p.get('error')) { problem = 'Discord login was cancelled.'; return; }
    if (!p.get('access_token') || !st || p.get('state') !== st) { problem = 'Discord login could not be checked. Please try again.'; return; }
    pending = { tok: p.get('access_token'), exp: Date.now() + (+p.get('expires_in') || 3600) * 1000 };
    s.removeItem(S);
  })();

  function cfg() { return (W.doc && W.doc.settings && W.doc.settings.discord) || { clientId: '', modIds: [], allowCode: true }; }
  /* Only the numeric Discord ID counts. Usernames can be taken over by someone else, so they are ignored. */
  function norm(x) { return String(x).trim(); }
  W.isDiscordMod = function () {
    if (!W.user || !/^\d{15,22}$/.test(String(W.user.id))) return false;
    return (cfg().modIds || []).map(norm).indexOf(norm(W.user.id)) >= 0;
  };
  function avatar(u) { return u.avatar ? 'https://cdn.discordapp.com/avatars/' + encodeURIComponent(u.id) + '/' + encodeURIComponent(u.avatar) + '.png?size=64' : 'https://cdn.discordapp.com/embed/avatars/0.png'; }

  var MOD = '<button class="mod-btn" id="mod-open" aria-label="Mod login" title="Mod login"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg><span>Mod</span></button>';
  W.account = {
    html: function () {
      var c = cfg(), h = '';
      if (c.clientId) {
        if (W.user) h += '<span class="account"><img src="' + esc(avatar(W.user)) + '" alt=""><span class="acc-name" title="' + esc(W.user.name) + '">' + esc(W.user.name) + '</span>' + (W.isDiscordMod() ? '<button class="acc-btn mod" id="dc-edit">Edit site</button>' : '') + '<button class="acc-btn" id="dc-logout">Log out</button></span>';
        else h += '<button class="acc-btn discord" id="dc-login">Log in<span class="acc-more"> with Discord</span></button>';
      }
      else h += '<button class="acc-btn discord" id="dc-login">Log in<span class="acc-more"> with Discord</span></button>';
      if (c.clientId && c.allowCode) h += MOD;
      return h;
    },
    redirectUri: function () { return location.origin + location.pathname; },
    login: function () {
      var c = cfg();
      if (!c.clientId) {
        var d = document.getElementById('mod-dlg'), h = document.getElementById('mod-hint'), i = document.getElementById('mod-input'), er = document.getElementById('mod-err');
        if (h) { h.hidden = false; h.textContent = 'Discord is not connected to this site yet. Site owner: unlock with the mod code, then go to File, Site settings to connect it.'; }
        if (er) er.hidden = true; if (i) i.value = ''; if (d && d.showModal && !d.open) d.showModal(); if (i) i.focus(); return;
      }
      var s = ss(), st = Math.random().toString(36).slice(2) + Date.now().toString(36);
      if (s) { s.setItem(S, st); s.setItem(B, (location.hash || '').slice(1)); }
      location.href = 'https://discord.com/oauth2/authorize?client_id=' + encodeURIComponent(c.clientId) + '&response_type=token&scope=identify&redirect_uri=' + encodeURIComponent(W.account.redirectUri()) + '&state=' + encodeURIComponent(st);
    },
    logout: function () { var s = ss(); if (s) s.removeItem(K); W.user = null; if (W.render) W.render(); }
  };

  document.addEventListener('click', function (e) {
    if (e.target.closest('#dc-login')) W.account.login();
    else if (e.target.closest('#dc-logout')) W.account.logout();
    else if (e.target.closest('#dc-edit')) { if (W.isDiscordMod() && W.enterEdit) W.enterEdit(); }
  });

  /* finish the login once the site has drawn */
  window.addEventListener('load', function () {
    if (problem && W.toast) W.toast(problem);
    if (!pending) return;
    fetch('https://discord.com/api/v10/users/@me', { headers: { Authorization: 'Bearer ' + pending.tok } }).then(function (r) { if (!r.ok) throw new Error('bad'); return r.json(); }).then(function (u) {
      W.user = { id: u.id, name: u.global_name || u.username, username: u.username || '', avatar: u.avatar || '' };
      var s = ss(); if (s) s.setItem(K, JSON.stringify({ user: W.user, exp: pending.exp })); pending = null;
      if (W.render) W.render(); if (W.toast) W.toast('Logged in as ' + W.user.name + (W.isDiscordMod() ? '. You can edit the site.' : '.'));
    }).catch(function () { if (W.toast) W.toast('Could not reach Discord. Please try again.'); });
  });
})();
