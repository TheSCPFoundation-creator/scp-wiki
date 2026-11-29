/* community.js: the Community tab (visits, who is online, what people are looking at).
   A plain website cannot count visitors by itself, so this uses a free Firebase Realtime Database that you own.
   Visitors send anonymous counts (no names, no personal data) and the Community tab reads them back. */
(function () {
  'use strict';
  var W = window.W, esc = W.esc;
  function $(s, r) { return (r || document).querySelector(s); }
  function D() { return W.doc; }
  function CFG() { var d = D(); if (!d.community) d.community = { dbUrl: '', on: true }; return d.community; }
  var OK = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(firebaseio\.com|firebasedatabase\.app)\/?$/i;
  function base() { var u = String(CFG().dbUrl || '').trim(); return OK.test(u) ? u.replace(/\/$/, '') : ''; }
  function key(s) { return String(s).replace(/[.$#\[\]\/]/g, '_'); }
  function ss(k, v) { try { var s = window.sessionStorage; if (v === undefined) return s.getItem(k); s.setItem(k, v); } catch (e) {} return null; }
  function day(t) { return new Date(t).toISOString().slice(0, 10); }

  /* ---------- the visitor side: send anonymous counts ---------- */
  var INC = { '.sv': { increment: 1 } }, me = ss('scp-cm-id'), lastPage = null, hb = null;
  if (!me) { me = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); ss('scp-cm-id', me); }
  function active() { return !!base() && CFG().on !== false && !W.mode.edit && navigator.doNotTrack !== '1'; }
  function send(method, path, body) { try { return fetch(base() + '/' + path + '.json', { method: method, body: body === undefined ? undefined : JSON.stringify(body), keepalive: true, cache: 'no-store' }).catch(function () {}); } catch (e) {} }
  function beat() { if (!active()) return; var p = key(W.curPageId ? W.curPageId() : 'home'); send('PUT', 'presence/' + me, { t: Date.now(), p: p }); }
  function track() {
    if (!active()) return; var p = key(W.curPageId ? W.curPageId() : 'home');
    if (!ss('scp-cm-v')) { ss('scp-cm-v', '1'); send('PUT', 'stats/total', INC); send('PUT', 'stats/days/' + day(Date.now()), INC); }
    if (p !== lastPage) { lastPage = p; send('PUT', 'stats/pages/' + p, INC); send('PUT', 'stats/pv', INC); beat(); }
    if (!hb) hb = setInterval(beat, 25000);
  }
  W.on('rendered', track); window.addEventListener('hashchange', function () { setTimeout(track, 50); });
  window.addEventListener('pagehide', function () { if (base() && lastPage) send('DELETE', 'presence/' + me); });
  setTimeout(track, 800);

  /* ---------- the Community tab (for mods) ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '#comm{position:fixed;z-index:76;left:0;right:0;bottom:0;top:var(--rib-h,120px);overflow:auto;background:#0a1112;color:#e9f0ed;font:16px/1.5 var(--font-body);padding:22px max(16px,env(safe-area-inset-right,0px)) 60px max(16px,env(safe-area-inset-left,0px))}',
    '#comm[hidden]{display:none!important}',
    '#comm .cm-in{max-width:1000px;margin:0 auto;display:grid;gap:18px}',
    '#comm h2{margin:0;font:700 30px/1.1 var(--font-display);text-transform:uppercase;letter-spacing:.02em}',
    '#comm h3{margin:0 0 10px;font-size:16px;color:#9fb0aa;text-transform:uppercase;letter-spacing:.08em;font-weight:600}',
    '#comm .cm-card{background:#0f1b1c;border:1px solid #1f3331;border-radius:12px;padding:16px}',
    '#comm .cm-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}',
    '#comm .cm-t{background:#0f1b1c;border:1px solid #1f3331;border-radius:12px;padding:14px 16px}',
    '#comm .cm-t b{display:block;font:600 34px/1.1 var(--font-mono);font-variant-numeric:tabular-nums;color:#e9f0ed}',
    '#comm .cm-t span{color:#9fb0aa;font-size:14px}#comm .cm-t.live b{color:#2ee06b}',
    '#comm .cm-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#2ee06b;margin-right:7px;animation:cmp 1.4s infinite}',
    '@keyframes cmp{50%{opacity:.25}}',
    '#comm .cm-row{display:grid;grid-template-columns:minmax(80px,170px) 1fr auto;gap:10px;align-items:center;margin-top:8px;font-size:15px}',
    '#comm .cm-bar{height:12px;background:#16292a;border-radius:99px;overflow:hidden}#comm .cm-bar i{display:block;height:100%;background:#2ee06b;border-radius:99px}',
    '#comm .cm-days{display:flex;align-items:flex-end;gap:6px;height:120px;margin-top:6px}',
    '#comm .cm-d{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px;height:100%;font-size:11px;color:#8d9d99}',
    '#comm .cm-d i{display:block;width:100%;background:#2ee06b;border-radius:4px 4px 0 0;min-height:2px}',
    '#comm input[type=text]{width:100%;box-sizing:border-box;padding:11px 12px;font:15px var(--font-body);color:#e9f0ed;background:#101c1c;border:1px solid #2c4743;border-radius:8px}',
    '#comm button{font:inherit;font-size:14px;padding:8px 13px;color:#e9f0ed;background:#142021;border:1px solid #2c4743;border-radius:8px;cursor:pointer}',
    '#comm button:hover{border-color:#2ee06b;background:#1b2d2d}#comm button.go{background:#2ee06b;color:#04130a;border-color:#2ee06b;font-weight:600}',
    '#comm pre{margin:8px 0 0;padding:12px;background:#07100f;border:1px solid #1f3331;border-radius:8px;overflow:auto;font:13px/1.5 var(--font-mono)}',
    '#comm ol{margin:8px 0 0;padding-left:22px;display:grid;gap:6px}#comm a{color:#2ee06b}',
    '#comm .cm-note{color:#9fb0aa;font-size:14px}#comm .cm-ok{color:#2ee06b}#comm .cm-bad{color:#ff8a80}',
    'body.comm-open #ribbon,body.comm-open #leftp,body.comm-open #rightp,body.comm-open #rs-l,body.comm-open #rs-r,body.comm-open #lp-tog,body.comm-open #rp-tog,body.comm-open #seltools,body.comm-open #ev-btn{display:none!important}',
    'body.comm-open .tabs button[data-tab]{color:#8d9d99;border-bottom-color:transparent!important}',
    '.tabs #comm-tab{font:inherit;padding:14px 22px;background:transparent;border:0;border-bottom:3px solid transparent;color:inherit;cursor:pointer}',
    'body.comm-open .tabs #comm-tab{color:var(--green);border-bottom-color:var(--green)}'
  ].join('\n');
  document.head.appendChild(css);

  var pane = document.createElement('div'); pane.id = 'comm'; pane.hidden = true; document.body.appendChild(pane);
  var tabs = $('.tabs'), wt = $('.tabs [data-tab="wires"]'), tb = document.createElement('button'); tb.type = 'button'; tb.id = 'comm-tab'; tb.setAttribute('role', 'tab'); tb.textContent = 'Community';
  if (tabs) { if (wt && wt.nextSibling) tabs.insertBefore(tb, wt.nextSibling); else tabs.appendChild(tb); }
  var timer = null, data = null, msg = '';
  function open(on) {
    pane.hidden = !on; document.body.classList.toggle('comm-open', on); tb.setAttribute('aria-selected', String(on));
    window.dispatchEvent(new Event('resize')); clearInterval(timer);
    if (on) { draw(); refresh(); timer = setInterval(refresh, 15000); }
  }
  tb.onclick = function () { open(true); };
  if (tabs) tabs.addEventListener('click', function (e) { if (e.target.closest('[data-tab]') && !pane.hidden) open(false); });
  W.on('rendered', function () { if (!W.mode.edit && !pane.hidden) open(false); });

  async function get(path) { var r = await fetch(base() + '/' + path + '.json', { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return r.json(); }
  async function refresh() {
    if (!base() || pane.hidden) return;
    try {
      var res = await Promise.all([get('stats'), get('presence')]); data = { stats: res[0] || {}, pres: res[1] || {}, at: Date.now() }; msg = '';
      var stale = Object.keys(data.pres).filter(function (k) { return Date.now() - (data.pres[k].t || 0) > 600000; }).slice(0, 20);
      stale.forEach(function (k) { send('DELETE', 'presence/' + k); });
    } catch (e) { msg = 'Could not read the stats (' + (e && e.message || 'offline') + '). Check the database address and that the rules from the setup steps are published.'; }
    draw();
  }
  function pname(id) { var p = D().pages.filter(function (x) { return key(x.id) === id; })[0]; return p ? p.title : id; }
  var RULES = '{\n  "rules": {\n    "presence": { ".read": true, "$id": { ".write": true } },\n    "stats": { ".read": true, ".write": true }\n  }\n}';
  function draw() {
    var c = CFG(), h = '<div class="cm-in"><div><h2>Community</h2><p class="cm-note" style="margin:6px 0 0">See how many people visit the wiki and what they look at. Counts are anonymous: no names, no accounts.</p></div>';
    if (data && base()) {
      var now = Date.now(), pres = data.pres, on = Object.keys(pres).filter(function (k) { return now - (pres[k].t || 0) < 70000; }), by = {};
      on.forEach(function (k) { var p = pres[k].p || '?'; by[p] = (by[p] || 0) + 1; });
      var st = data.stats, days = st.days || {}, ds = [], i; for (i = 13; i >= 0; i--) { var k2 = day(now - i * 86400000); ds.push([k2, days[k2] || 0]); }
      var today = ds[13][1], wk = ds.slice(7).reduce(function (s, x) { return s + x[1]; }, 0), mx = Math.max.apply(null, ds.map(function (x) { return x[1]; }).concat([1]));
      var pages = Object.keys(st.pages || {}).map(function (k) { return [k, st.pages[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8), pm = pages.length ? pages[0][1] : 1;
      h += '<div class="cm-tiles"><div class="cm-t live"><b><span class="cm-dot"></span>' + on.length + '</b><span>Online right now</span></div><div class="cm-t"><b>' + today + '</b><span>Visits today</span></div><div class="cm-t"><b>' + wk + '</b><span>Visits, last 7 days</span></div><div class="cm-t"><b>' + (st.total || 0) + '</b><span>Visits, all time</span></div><div class="cm-t"><b>' + (st.pv || 0) + '</b><span>Pages viewed, all time</span></div></div>';
      h += '<div class="cm-card"><h3>What people are looking at now</h3>' + (on.length ? Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).map(function (p) { return '<div class="cm-row"><span>' + esc(pname(p)) + '</span><div class="cm-bar"><i style="width:' + Math.round(by[p] / on.length * 100) + '%"></i></div><b>' + by[p] + '</b></div>'; }).join('') : '<p class="cm-note" style="margin:0">Nobody is on the site right now.</p>') + '</div>';
      h += '<div class="cm-card"><h3>Visits per day, last 14 days (UTC)</h3><div class="cm-days">' + ds.map(function (x) { return '<div class="cm-d" title="' + x[0] + ': ' + x[1] + '"><span>' + (x[1] || '') + '</span><i style="height:' + Math.round(x[1] / mx * 90) + '%"></i><span>' + x[0].slice(8) + '</span></div>'; }).join('') + '</div></div>';
      h += '<div class="cm-card"><h3>Most viewed pages</h3>' + (pages.length ? pages.map(function (p) { return '<div class="cm-row"><span>' + esc(pname(p[0])) + '</span><div class="cm-bar"><i style="width:' + Math.round(p[1] / pm * 100) + '%"></i></div><b>' + p[1] + '</b></div>'; }).join('') : '<p class="cm-note" style="margin:0">No page views yet.</p>') + '</div>';
      h += '<p class="cm-note">Updated ' + new Date(data.at).toLocaleTimeString('en-GB') + '. Refreshes by itself every 15 seconds. Pages you view while editing are not counted.</p>';
    } else if (base()) h += '<div class="cm-card">' + (msg ? '<p class="cm-bad">' + esc(msg) + '</p>' : '<p class="cm-note">Loading…</p>') + '</div>';
    if (msg && data) h += '<p class="cm-bad">' + esc(msg) + '</p>';
    h += '<div class="cm-card"><h3>' + (base() ? 'Connection' : 'Turn this on (one-time, free, about 10 minutes)') + '</h3>';
    if (!base()) h += '<p style="margin:0 0 6px">A plain website cannot count visitors by itself, so the counts are kept in a free database that you own.</p><ol><li>Go to <a href="https://console.firebase.google.com" target="_blank" rel="noopener">console.firebase.google.com</a> and sign in with a Google account. Click <b>Create a project</b>, give it a name, and turn Google Analytics off.</li><li>In the left menu open <b>Build</b>, then <b>Realtime Database</b>, then <b>Create Database</b>. Pick any location and choose <b>locked mode</b>.</li><li>Open the <b>Rules</b> tab, replace everything with the rules below, and click <b>Publish</b>.</li><li>Open the <b>Data</b> tab and copy the address at the top. It looks like <code>https://your-project-default-rtdb.firebaseio.com</code>. Paste it below.</li><li>Press <b>Save and test</b>, then press <b>Update site</b> so visitors start being counted.</li></ol><pre id="cm-rules">' + esc(RULES) + '</pre><p style="margin:8px 0 0"><button id="cm-copy">Copy the rules</button></p>';
    h += '<p style="margin:' + (base() ? '0' : '12px') + ' 0 6px"><label for="cm-url"><b>Database address</b></label></p><input id="cm-url" type="text" value="' + esc(c.dbUrl || '') + '" placeholder="https://your-project-default-rtdb.firebaseio.com"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center"><button class="go" id="cm-save">Save and test</button><label style="display:flex;gap:7px;align-items:center;cursor:pointer"><input type="checkbox" id="cm-on" ' + (c.on !== false ? 'checked' : '') + ' style="width:18px;height:18px;accent-color:#2ee06b">Count visitors</label><span id="cm-status" class="cm-note"></span></div>';
    if (base()) h += '<p class="cm-note" style="margin:10px 0 0">Visitors who have “Do Not Track” turned on are not counted. Anyone can technically send fake counts, so treat the numbers as a guide, not an audit.</p><p style="margin:8px 0 0"><button id="cm-reset">Reset all counts</button></p>';
    h += '</div></div>';
    var keep = $('#cm-url', pane) && document.activeElement === $('#cm-url', pane) ? $('#cm-url', pane).value : null;
    pane.innerHTML = h; if (keep !== null) { var u = $('#cm-url', pane); u.value = keep; u.focus(); }
  }
  pane.addEventListener('click', async function (e) {
    var t = e.target.closest('button'); if (!t) return; var st = $('#cm-status', pane);
    if (t.id === 'cm-copy') { try { await navigator.clipboard.writeText(RULES); t.textContent = 'Copied'; } catch (x) { var r = document.createRange(); r.selectNodeContents($('#cm-rules')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); } }
    if (t.id === 'cm-save') {
      var v = $('#cm-url', pane).value.trim(); if (!OK.test(v)) { st.className = 'cm-bad'; st.textContent = 'That does not look like a Firebase database address. It should end in firebaseio.com or firebasedatabase.app.'; return; }
      CFG().dbUrl = v.replace(/\/$/, ''); CFG().on = $('#cm-on', pane).checked; st.className = 'cm-note'; st.textContent = 'Testing…';
      try { await get('stats'); W.commit(); st.className = 'cm-ok'; st.textContent = 'Connected. Press Update site so visitors start being counted.'; if (W.toast) W.toast('Community stats connected. Press Update site.'); data = null; refresh(); }
      catch (x) { st.className = 'cm-bad'; st.textContent = 'Could not connect (' + (x && x.message) + '). Check the address, and that the rules are published.'; }
    }
    if (t.id === 'cm-reset') { if (t.dataset.s !== '1') { t.dataset.s = '1'; t.textContent = 'Press again to delete all counts'; return; } await send('DELETE', 'stats'); await send('DELETE', 'presence'); data = null; setTimeout(refresh, 500); }
  });
  pane.addEventListener('change', function (e) { if (e.target.id === 'cm-on') { CFG().on = e.target.checked; W.commit(); } });

  var prev = W.extras && W.extras.more;
  if (W.extras) W.extras.more = function () { return (prev ? prev() : []).concat([{ t: 'Community: visits and who is online', h: 'Tab', run: function () { open(true); } }]); };
  W.community = { open: open };
})();
