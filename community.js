/* community.js: the visitor side of Community stats.
   A plain website cannot count visitors by itself, so this sends small anonymous counts to a free Firebase Realtime Database that you own.
   No names, no accounts, no IP addresses. The Community tab that shows the numbers lives inside the locked staff tools. */
(function () {
  'use strict';
  var W = window.W;
  function D() { return W.doc; }
  function CFG() { var d = D(); if (!d.community) d.community = { dbUrl: '', on: true }; return d.community; }
  var OK = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(firebaseio\.com|firebasedatabase\.app)\/?$/i;
  function base() { var u = String(CFG().dbUrl || '').trim(); return OK.test(u) ? u.replace(/\/$/, '') : ''; }
  function key(s) { s = String(s == null ? '' : s).replace(/[.$#\[\]\/\u0000-\u001f]/g, '_').trim().slice(0, 40); return s || '_'; }
  function ss(k, v) { try { var s = window.sessionStorage; if (v === undefined) return s.getItem(k); s.setItem(k, v); } catch (e) {} return null; }
  function ls(k, v) { try { var s = window.localStorage; if (v === undefined) return s.getItem(k); if (v === null) s.removeItem(k); else s.setItem(k, v); } catch (e) {} return null; }
  function day(t) { return new Date(t).toISOString().slice(0, 10); }
  function send(method, path, body) { var b = base(); if (!b) return; try { return fetch(b + '/' + path + '.json', { method: method, body: body === undefined ? undefined : JSON.stringify(body), keepalive: true, cache: 'no-store' }).catch(function () {}); } catch (e) {} }
  function inc(n) { return { '.sv': { increment: n || 1 } }; }
  function opt(name) { return CFG()[name] !== false; }
  function active() {
    return !!base() && CFG().on !== false && !W.mode.edit && !(W.gate && W.gate.unlocked) && navigator.doNotTrack !== '1' && ls('scp-cm-skip') !== '1';
  }
  W.cm = { base: base, cfg: CFG, key: key, send: send, OK: OK, day: day, ls: ls };

  /* ---------- what kind of visitor (broad groups only) ---------- */
  var ua = navigator.userAgent || '';
  var dev = /ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(ua) ? 'tablet' : /mobi|iphone|ipod|android/i.test(ua) ? 'mobile' : 'desktop';
  var br = /edg\//i.test(ua) ? 'Edge' : /opr\/|opera/i.test(ua) ? 'Opera' : /firefox|fxios/i.test(ua) ? 'Firefox' : /chrome|crios/i.test(ua) ? 'Chrome' : /safari/i.test(ua) ? 'Safari' : 'Other';
  var os = /windows/i.test(ua) ? 'Windows' : /android/i.test(ua) ? 'Android' : /iphone|ipad|ipod/i.test(ua) ? 'iOS' : /mac os|macintosh/i.test(ua) ? 'macOS' : /cros/i.test(ua) ? 'ChromeOS' : /linux/i.test(ua) ? 'Linux' : 'Other';
  var lang = String(navigator.language || 'en').slice(0, 2).toLowerCase();
  var region = 'Other'; try { region = String(Intl.DateTimeFormat().resolvedOptions().timeZone || '').split('/')[0] || 'Other'; } catch (e) {}
  var sw = Math.min(window.screen ? screen.width : 1000, window.innerWidth || 1000), scr = sw < 480 ? 'Under 480' : sw < 768 ? '480 to 767' : sw < 1200 ? '768 to 1199' : sw < 1600 ? '1200 to 1599' : '1600 and up';
  function refHost() { var r = document.referrer || ''; if (!r) return 'Direct'; try { var h = new URL(r).hostname.replace(/^www\./, ''); if (h === location.hostname) return ''; return /discord/.test(h) ? 'discord.com' : h; } catch (e) { return 'Direct'; } }

  /* ---------- counting ---------- */
  var me = ss('scp-cm-id'), lastPage = null, hb = null, t0 = Date.now(), pagesSeen = 0, ended = false, clicks = 0, errs = 0;
  if (!me) { me = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); ss('scp-cm-id', me); }
  function pid() { return key(W.curPageId ? W.curPageId() : 'home'); }
  function beat() {
    if (!active()) return; var rec = { t: Date.now(), p: lastPage || pid(), d: dev, b: br, o: os, s: t0, n: pagesSeen };
    if (W.act && W.act.on()) { W.act.seal(W.act.who()).then(function (c) { if (c) rec.c = c; send('PUT', 'presence/' + me, rec); }); } else send('PUT', 'presence/' + me, rec);
  }
  W.cm.beat = beat;
  function loadBucket() {
    try { var n = performance.getEntriesByType('navigation')[0]; if (!n) return; var s = (n.loadEventEnd || n.domContentLoadedEventEnd) / 1000; if (!(s > 0)) return; send('PUT', 'stats/load/' + (s < 1 ? 'Under 1s' : s < 2 ? '1 to 2s' : s < 4 ? '2 to 4s' : '4s or more'), inc()); } catch (e) {}
  }
  function track() {
    if (!active()) return; var p = pid(), now = Date.now(), d = new Date(now);
    if (!ss('scp-cm-v')) {
      ss('scp-cm-v', '1'); t0 = now;
      send('PUT', 'stats/total', inc()); send('PUT', 'stats/days/' + day(now), inc()); send('PUT', 'stats/months/' + day(now).slice(0, 7), inc());
      send('PUT', 'stats/hours/' + d.getUTCHours(), inc()); send('PUT', 'stats/dow/' + d.getUTCDay(), inc());
      send('PUT', 'stats/dev/' + dev, inc()); send('PUT', 'stats/br/' + br, inc()); send('PUT', 'stats/os/' + os, inc()); send('PUT', 'stats/lang/' + key(lang), inc());
      send('PUT', 'stats/tz/' + key(region), inc()); send('PUT', 'stats/scr/' + key(scr), inc());
      var seen = ls('scp-cm-seen'); send('PUT', 'stats/ret/' + (seen ? 'returning' : 'new'), inc()); if (!seen) ls('scp-cm-seen', String(now));
      var rf = refHost(); if (rf) send('PUT', 'stats/ref/' + key(rf), inc());
      send('PUT', 'stats/entry/' + p, inc()); setTimeout(loadBucket, 1500);
    }
    if (p !== lastPage) { lastPage = p; pagesSeen++; send('PUT', 'stats/pages/' + p, inc()); send('PUT', 'stats/pv', inc()); beat(); }
    if (W.user && !ss('scp-cm-l')) { ss('scp-cm-l', '1'); send('PUT', 'stats/logins', inc()); }
    if (!hb) hb = setInterval(beat, 25000);
  }
  function bye() {
    if (ended || !base() || !lastPage) return; ended = true;
    var secs = Math.max(1, Math.round((Date.now() - t0) / 1000)), s = secs < 10 ? 'Under 10s' : secs < 30 ? '10 to 30s' : secs < 60 ? '30 to 60s' : secs < 180 ? '1 to 3 min' : secs < 600 ? '3 to 10 min' : '10 min or more';
    send('PUT', 'stats/dur/' + s, inc()); send('PUT', 'stats/pps/' + (pagesSeen < 4 ? 'p' + pagesSeen : pagesSeen < 6 ? 'p4-5' : 'p6+'), inc());
    send('PUT', 'stats/bounce/' + (pagesSeen <= 1 ? 'yes' : 'no'), inc()); send('PUT', 'stats/exit/' + lastPage, inc());
    send('PUT', 'stats/ses', inc()); send('PUT', 'stats/secs', inc(Math.min(secs, 7200))); send('DELETE', 'presence/' + me);
  }
  W.on('rendered', track); window.addEventListener('hashchange', function () { setTimeout(track, 50); });
  window.addEventListener('pagehide', function () { if (active() || ss('scp-cm-v')) bye(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { ended = false; t0 = Date.now(); pagesSeen = 0; lastPage = null; ss('scp-cm-v', ''); track(); } });
  setTimeout(track, 800);

  /* what people click: card titles and outside links (only the words on the card, nothing about the person) */
  document.addEventListener('click', function (e) {
    if (!active() || clicks > 40) return;
    var a = e.target.closest && e.target.closest('a[href^="http"]');
    if (a && opt('clicks')) { try { var h = new URL(a.href).hostname.replace(/^www\./, ''); if (h && h !== location.hostname) { clicks++; send('PUT', 'stats/out/' + key(h), inc()); } } catch (x) {} return; }
    var c = e.target.closest && e.target.closest('[data-iid]'); if (!c || !opt('clicks')) return;
    var h4 = c.querySelector('h3,h4,b,strong'), t = (h4 ? h4.textContent : c.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 36);
    if (t) { clicks++; send('PUT', 'stats/clicks/' + key(t), inc()); }
  }, true);

  /* what people search for in the site search (words only, can be switched off) */
  var st = null, lastQ = '';
  document.addEventListener('input', function (e) {
    if (!e.target || e.target.id !== 'search-input') return; clearTimeout(st);
    st = setTimeout(function () { var q = String(e.target.value || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 30); if (active() && opt('searches') && q.length >= 3 && q !== lastQ && !/[@\d]{5,}/.test(q)) { lastQ = q; send('PUT', 'stats/search/' + key(q), inc()); } }, 1500);
  });

  /* pages that break for visitors (so you hear about it) */
  window.addEventListener('error', function (e) {
    if (!active() || errs >= 3 || !opt('errs') || !e || !e.message || e.message === 'Script error.') return; errs++;
    send('PUT', 'stats/err/' + key(String(e.message).slice(0, 36) + ' @' + String(e.filename || '').split('/').pop().slice(0, 14)), inc());
  });
})();
