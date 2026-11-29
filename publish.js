/* publish.js: press "Update site" and your changes go live. No file to replace.
   Targets: GitHub (commits edits.js, so GitHub Pages / Netlify / Cloudflare redeploy by themselves)
   and the Claude preview (shared live data). If neither is set up, you can still download edits.js. */
(function () {
  'use strict';
  var W = window.W, esc = W.esc, $ = function (s) { return document.querySelector(s); };
  var TK = 'scp-wiki-gh-token', CH = 180000;
  function token() { try { return localStorage.getItem(TK) || ''; } catch (e) { return ''; } }
  function gh() { return W.doc.settings.github; }
  function ghReady() { var g = gh(); return !!(g.owner && g.repo && token()); }
  function ready() { return ghReady() || !!P.db; }

  /* ---------- GitHub ---------- */
  function b64(txt) { var b = new TextEncoder().encode(txt), s = ''; for (var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
  async function ghUpdate(txt) {
    var g = gh(), path = (g.path || 'edits.js').split('/').map(encodeURIComponent).join('/'), br = g.branch || 'main';
    var url = 'https://api.github.com/repos/' + encodeURIComponent(g.owner) + '/' + encodeURIComponent(g.repo) + '/contents/' + path;
    var h = { Authorization: 'Bearer ' + token(), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    var r, j;
    for (var attempt = 0; attempt < 3; attempt++) {
      var sha;
      r = await fetch(url + '?ref=' + encodeURIComponent(br) + '&_=' + Date.now(), { headers: h, cache: 'no-store' });
      if (r.status === 200) sha = (await r.json()).sha; else if (r.status === 401) throw new Error('GitHub did not accept the token.'); else if (r.status !== 404) throw new Error('GitHub said ' + r.status + ' when looking for ' + (g.path || 'edits.js') + '.');
      var body = { message: 'Update site from the mod editor', content: b64(txt), branch: br }; if (sha) body.sha = sha;
      r = await fetch(url, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, h), body: JSON.stringify(body), cache: 'no-store' });
      if (r.ok) return;
      if ((r.status === 409 || r.status === 422) && attempt < 2) { await new Promise(function (ok) { setTimeout(ok, 700); }); continue; }
      break;
    }
    j = {}; try { j = await r.json(); } catch (e) {}
    var gm = j.message ? ' (GitHub says: ' + j.message + ')' : '', rn = g.owner + '/' + g.repo;
    if (r.status === 401) throw new Error('GitHub did not accept the token. It may be mistyped or expired. Make a new one.' + gm);
    if (r.status === 403 || r.status === 404) {
      var rr = await fetch('https://api.github.com/repos/' + encodeURIComponent(g.owner) + '/' + encodeURIComponent(g.repo), { headers: h });
      if (rr.status === 404) throw new Error('GitHub cannot find ' + rn + ' with this token. Check the Owner and Repository spelling, and that the token was given this repository under "Repository access".' + gm);
      if (rr.ok) throw new Error('The token can see ' + rn + ' but is not allowed to change it. On the token page set Repository permissions, Contents, to "Read and write" (not "Read-only"), then save.' + gm);
      throw new Error('GitHub refused the update (' + r.status + '). Check the token has Contents: Read and write for ' + rn + '.' + gm);
    }
    if (r.status === 422 || r.status === 409) throw new Error('GitHub says the file changed while saving, even after retrying. Wait 10 seconds and press Update site again. If it keeps happening, check the Branch box says the right branch name (main or master).' + gm);
    throw new Error(j.message || 'GitHub error ' + r.status);
  }

  /* ---------- Claude preview: shared live data ---------- */
  async function dbWrite() {
    var db = P.db, json = JSON.stringify({ rev: W.rev, doc: W.doc }), n = Math.ceil(json.length / CH);
    for (var i = 0; i < n; i++) await db.doc('site/c' + i).set({ i: i, part: json.slice(i * CH, (i + 1) * CH) });
    await db.doc('site/meta').set({ rev: W.rev, n: n, at: new Date().toISOString() });
  }
  async function dbRead(meta) {
    var parts = await Promise.all(Array.from({ length: meta.n }, function (_, i) { return P.db.doc('site/c' + i).get(); }));
    return JSON.parse(parts.map(function (p) { return p.exists ? p.data().part : ''; }).join(''));
  }
  var P = W.publish = { db: null };
  function startLive() {
    if (!window.claude || !window.claude.use) return;
    window.claude.use('db').then(function (db) {
      if (!db) return; P.db = db; var busy = false;
      db.doc('site/meta').onSnapshot(function (snap) {
        if (!snap.exists || busy) return; var m = snap.data(); if (!m || !(m.rev > (W.rev || 0)) || W.mode.edit) return;
        busy = true; dbRead(m).then(function (o) { if (o && o.doc && o.rev > (W.rev || 0)) { W.adopt(o.doc, o.rev); W.render(); } }).catch(function () {}).then(function () { busy = false; });
      }, function () {});
    }).catch(function () {});
  }

  /* ---------- the button ---------- */
  var running = false;
  P.run = async function () {
    if (running) return { done: [], fails: ['An update is already running. Wait a few seconds.'] }; running = true;
    try { return await P.run2(); } finally { running = false; }
  };
  P.run2 = async function () {
    W.flush(); if (!W.rev) W.rev = Date.now(); var txt = W.exportText(), done = [], fails = [];
    if (ghReady()) { try { await ghUpdate(txt); done.push('GitHub'); } catch (e) { fails.push(e.message || 'GitHub failed.'); } }
    if (P.db) { try { await dbWrite(); done.push('the live preview'); } catch (e) { fails.push('Only editors of this preview can update it.'); } }
    return { done: done, fails: fails };
  };
  P.button = async function () {
    if (!ready()) return P.openDialog();
    W.toast('Updating the site…'); var r;
    try { r = await P.run(); } catch (e) { r = { done: [], fails: [(e && e.message) || 'Something went wrong.'] }; }
    if (r.fails.length) { P.lastErr = r.fails.join(' '); W.toast('The update did not work. Opening the settings so you can fix it.'); P.openDialog(); return; }
    P.lastErr = '';
    W.toast('Updated ' + r.done.join(' and ') + '. ' + (r.done.indexOf('GitHub') >= 0 ? 'Your host may take a minute to show it.' : 'Everyone sees it now.'));
    if ($('#pub-dlg').open) P.openDialog();
  };

  P.openDialog = function () {
    W.flush(); var g = gh(), txt = W.exportText(), d = $('#pub-dlg'), b = $('#pub-body'), ic = W.ic;
    b.innerHTML = '<button class="close" id="pub-close">Close</button><h3>Update the live site</h3>' +
      '<p class="meta">Set this up once. After that, press <b>Update site</b> and visitors get your changes. No file to replace.</p>' +
      '<div class="pub-t"><h4>GitHub (for GitHub Pages, Netlify, Cloudflare Pages) <span class="chip-s ' + (ghReady() ? 'ok' : '') + '">' + (ghReady() ? 'Ready' : 'Needs setup') + '</span></h4>' +
      '<div class="pub-grid"><label>Owner<input type="text" data-g="owner" value="' + esc(g.owner) + '" placeholder="your-username"></label><label>Repository<input type="text" data-g="repo" value="' + esc(g.repo) + '" placeholder="my-wiki"></label><label>Branch<input type="text" data-g="branch" value="' + esc(g.branch) + '"></label><label>File<input type="text" data-g="path" value="' + esc(g.path) + '"></label></div>' +
      '<label class="pub-tok">Access token<input type="password" id="pub-token" autocomplete="off" placeholder="' + (token() ? 'Saved in this browser. Paste a new one to replace it.' : 'Paste a token here') + '"></label>' +
      '<p class="meta"><button id="pub-forget" class="pbtn">Remove the saved token</button></p><p class="meta">Make a token at github.com/settings/personal-access-tokens: choose <b>only this repository</b> and give it <b>Contents: Read and write</b>. The token is kept only in this browser and is never put on your site.</p></div>' +
      (P.db ? '<div class="pub-t"><h4>Claude live preview <span class="chip-s ok">Connected</span></h4><p class="meta">Update shares your changes with everyone who opens this preview, live.</p></div>' : '') +
      '<div class="dlg-actions left"><button class="primary" id="pub-go"' + (ready() ? '' : ' disabled') + '>' + ic('save', 18) + ' Update now</button></div><p class="meta" id="pub-status" role="status"></p>' +
      '<details class="pub-man"><summary>Or do it by hand</summary><p class="meta">Download the file and upload it in place of the old <code>edits.js</code>.</p><div class="dlg-actions left"><button id="pub-dl">' + ic('save', 18) + ' Download edits.js</button><button id="pub-copy">Copy instead</button></div></details>';
    if (!d.open) d.showModal();
    var st = function (m) { $('#pub-status').textContent = m; };
    if (P.lastErr) { st(P.lastErr); P.lastErr = ''; }
    $('#pub-close').onclick = function () { d.close(); };
    b.querySelectorAll('[data-g]').forEach(function (i) { i.addEventListener('input', function () { g[i.getAttribute('data-g')] = i.value.replace(/\s+/g, ''); W.commit(); $('#pub-go').disabled = !ready(); }); });
    $('#pub-token').addEventListener('input', function (e) { try { if (e.target.value.trim()) localStorage.setItem(TK, e.target.value.replace(/^\s*Bearer\s+/i, '').replace(/\s+/g, '')); } catch (x) {} $('#pub-go').disabled = !ready(); });
    $('#pub-forget').onclick = function () { try { localStorage.removeItem(TK); } catch (x) {} $('#pub-token').value = ''; $('#pub-token').placeholder = 'Paste a token here'; $('#pub-go').disabled = !ready(); st('Token removed. Paste the new one above.'); };
    $('#pub-go').onclick = async function () { st('Updating…'); var r; try { r = await P.run(); } catch (e) { r = { done: [], fails: [(e && e.message) || 'Something went wrong.'] }; } st(r.fails.length ? r.fails.join(' ') : 'Done. Updated ' + r.done.join(' and ') + '.'); };
    $('#pub-dl').onclick = function () { var a = document.createElement('a'), u = URL.createObjectURL(new Blob([txt], { type: 'text/javascript' })); a.href = u; a.download = 'edits.js'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); st('Downloaded. Upload edits.js to your site.'); };
    $('#pub-copy').onclick = function () { try { navigator.clipboard.writeText(txt).then(function () { st('Copied. Paste over everything in edits.js.'); }, function () { st('Could not copy. Use Download.'); }); } catch (x) { st('Could not copy. Use Download.'); } };
  };
  startLive();
})();
