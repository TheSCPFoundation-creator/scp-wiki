/* extras.js: resizable/collapsible panels, focus mode, AI helper, command palette, site checker, restore points. */
(function () {
  'use strict';
  var W = window.W, E = W.E, esc = W.esc;
  function $(s, r) { return (r || document).querySelector(s); }
  function D() { return W.doc; }
  function toast(m, l, f) { if (W.editor && W.editor.toast) W.editor.toast(m, l, f); }
  var KEY = 'scp-wiki-ui', PK = 'scp-wiki-points';
  var ui = { lw: 270, rw: 320, lOff: false, rOff: false, ribMin: false };
  try { Object.assign(ui, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  function saveUi() { try { localStorage.setItem(KEY, JSON.stringify(ui)); } catch (e) {} }

  /* ---------- panels: resize, collapse, shrink ribbon, focus mode ---------- */
  var b = document.body;
  function mk(tag, id, cls, html) { var e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; if (html != null) e.innerHTML = html; b.appendChild(e); return e; }
  var rsL = mk('div', 'rs-l'), rsR = mk('div', 'rs-r'), tL = mk('button', 'lp-tog'), tR = mk('button', 'rp-tog');
  tL.type = tR.type = 'button';
  var pill = mk('button', 'focus-pill', '', 'Exit focus view <span style="opacity:.6">Esc</span>');
  function applyUi() {
    var lw = ui.lOff ? 0 : ui.lw, rw = ui.rOff ? 0 : ui.rw;
    b.style.setProperty('--left', lw + 'px'); b.style.setProperty('--right', rw + 'px');
    $('#leftp').style.width = ui.lw + 'px'; $('#rightp').style.width = ui.rw + 'px';
    b.classList.toggle('lp-off', ui.lOff); b.classList.toggle('rp-off', ui.rOff); b.classList.toggle('rib-min', ui.ribMin);
    tL.innerHTML = ui.lOff ? 'Pages ›' : '‹'; tL.title = ui.lOff ? 'Show the Pages list' : 'Hide the Pages list';
    tR.innerHTML = ui.rOff ? '‹ Properties' : '›'; tR.title = ui.rOff ? 'Show the Properties panel' : 'Hide the Properties panel';
    var rt = $('#rib-tog'); if (rt) rt.firstChild.textContent = ui.ribMin ? 'Show ribbon' : 'Hide ribbon';
    var ft = $('#ai-wide'); if (ft) ft.textContent = '';
    window.dispatchEvent(new Event('resize'));
  }
  function drag(h, side) {
    h.addEventListener('pointerdown', function (e) {
      e.preventDefault(); h.setPointerCapture(e.pointerId); h.classList.add('drag');
      function mv(ev) { if (side === 'l') ui.lw = Math.max(180, Math.min(520, Math.round(ev.clientX))); else ui.rw = Math.max(240, Math.min(620, Math.round(window.innerWidth - ev.clientX))); applyUi(); }
      function up() { h.classList.remove('drag'); h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); saveUi(); }
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
    });
    h.addEventListener('dblclick', function () { if (side === 'l') ui.lw = 270; else ui.rw = 320; applyUi(); saveUi(); });
  }
  drag(rsL, 'l'); drag(rsR, 'r');
  rsL.title = rsR.title = 'Drag to resize. Double-click to reset.';
  tL.onclick = function () { ui.lOff = !ui.lOff; applyUi(); saveUi(); };
  tR.onclick = function () { ui.rOff = !ui.rOff; applyUi(); saveUi(); };
  function setFocus(on) { b.classList.toggle('focus', on); if (on) { closeMenus(); } window.dispatchEvent(new Event('resize')); if (W.editor) W.editor.select(null); }
  function closeMenus() { var a = $('#addmenu'); if (a) a.hidden = true; }
  pill.onclick = function () { setFocus(false); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && b.classList.contains('focus')) { e.stopPropagation(); e.preventDefault(); setFocus(false); } }, true);

  /* extra buttons in the editor top bars */
  var tabs = $('.tabs');
  function tbx(id, label, title, first, kbd) { var x = document.createElement('button'); x.type = 'button'; x.id = id; x.className = 'tbx' + (first ? ' first' : ''); x.title = title; x.innerHTML = '<span>' + label + '</span>' + (kbd ? '<kbd>' + kbd + '</kbd>' : ''); tabs.appendChild(x); return x; }
  tbx('cmd-btn', 'Commands', 'Find any page, section or command', true, 'Ctrl K').onclick = function () { openCmd(); };
  tbx('chk-btn', 'Check site', 'Look for empty buttons, missing pictures and leftover placeholder text').onclick = function () { openCheck(); };
  tbx('pts-btn', 'Restore points', 'Save a copy of the site now, or go back to an earlier one').onclick = function () { openPoints(); };
  tbx('rib-tog', '<span>Hide ribbon</span>', 'Make the toolbar smaller so you see more of the wiki').onclick = function () { ui.ribMin = !ui.ribMin; applyUi(); saveUi(); };
  $('#rib-tog').innerHTML = '<span>Hide ribbon</span>';
  var tbr = $('.tb-right'), fb = document.createElement('button'); fb.type = 'button'; fb.className = 'tb-btn'; fb.id = 'focus-btn'; fb.textContent = 'Full screen'; fb.title = 'Hide every panel and see the whole wiki'; tbr.insertBefore(fb, $('#preview-btn')); fb.onclick = function () { setFocus(true); };
  $('.tabs').addEventListener('dblclick', function (e) { if (e.target.closest('[data-tab]')) { ui.ribMin = !ui.ribMin; applyUi(); saveUi(); } });
  W.on('rendered', function () { if (!b.dataset.xi && W.mode.edit) { b.dataset.xi = 1; applyUi(); } });
  applyUi();
  var BUILD = 'build d5'; document.documentElement.setAttribute('data-build', 'd5');
  (function () { var t = $('.tb-title'); if (t) { var s = document.createElement('small'); s.style.cssText = 'font-weight:400;opacity:.55;margin-left:8px'; s.textContent = 'build d5'; t.appendChild(s); } })();
  var _mo = new MutationObserver(function () { if (!b.classList.contains('editing') && b.classList.contains('focus')) { b.classList.remove('focus'); } }); _mo.observe(b, { attributes: true, attributeFilter: ['class'] });

  /* ---------- dialogs ---------- */
  function dlg(id, title) {
    var d = document.createElement('dialog'); d.id = id; d.className = 'xdlg'; d.innerHTML = '<div class="x-h"><b>' + esc(title) + '</b><button class="x-x" aria-label="Close">×</button></div><div class="x-b"></div>';
    document.body.appendChild(d); d.querySelector('.x-x').onclick = function () { d.close(); };
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); return d;
  }
  function show(d) { if (!d.open) d.showModal(); }
  function goSec(pid, sid) {
    if (W.curPageId() !== pid) location.hash = pid;
    setTimeout(function () { if (W.editor) W.editor.select(sid); var el = $('#page [data-sid="' + sid + '"]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 80);
  }

  /* ---------- command palette ---------- */
  var cd = dlg('cmdk', 'Find anything'), cb = $('.x-b', cd); cb.innerHTML = '<input type="text" placeholder="Type a page, a section, or something to do (like “dark”, “add faq”, “undo”)" autocomplete="off"><ul></ul>';
  var cin = $('input', cb), cul = $('ul', cb), cList = [], cSel = 0;
  function commands() {
    var c = [], ed = W.editor;
    D().pages.forEach(function (p) {
      c.push({ t: 'Go to page: ' + p.title, h: 'Page', run: function () { location.hash = p.id; } });
      p.sections.forEach(function (sid) { var s = D().secs[sid]; if (s) c.push({ t: p.title + ' › ' + s.name, h: 'Section', run: function () { goSec(p.id, sid); } }); });
    });
    W.TYPE_ORDER.forEach(function (t) { c.push({ t: 'Add a section: ' + W.TYPES[t].label, h: 'Insert', run: function () { ed.cmd('addsec:' + t); } }); });
    W.THEMES.forEach(function (p, i) { c.push({ t: 'Theme: ' + p.name, h: 'Design', run: function () { ed.cmd('theme:' + i); } }); });
    [['Undo', 'undo'], ['Redo', 'redo'], ['Preview as a visitor', 'preview'], ['Update site (publish)', 'publish'], ['New page', 'addpage'], ['Open Wires', 'openWires']].forEach(function (x) { c.push({ t: x[0], h: 'Action', run: function () { ed.cmd(x[1]); } }); });
    [['Home tab', 'home'], ['Insert tab', 'insert'], ['Design tab', 'design'], ['Wires tab', 'wires']].forEach(function (x) { c.push({ t: 'Open ' + x[0], h: 'Go', run: function () { ed.setTab(x[1]); } }); });
    c.push({ t: 'Full screen (hide all panels)', h: 'View', run: function () { setFocus(true); } });
    c.push({ t: 'Show or hide the Pages list', h: 'View', run: function () { tL.click(); } });
    c.push({ t: 'Show or hide the Properties panel', h: 'View', run: function () { tR.click(); } });
    c.push({ t: 'Show or hide the ribbon', h: 'View', run: function () { $('#rib-tog').click(); } });
    c.push({ t: 'Check my site for problems', h: 'Tool', run: openCheck });
    c.push({ t: 'Restore points', h: 'Tool', run: openPoints });
    c.push({ t: 'Site settings (Discord login)', h: 'Tool', run: function () { W.openSettings(); } });
    if (W.extras && W.extras.more) c = c.concat(W.extras.more());
    return c;
  }
  function drawCmd() {
    var q = cin.value.toLowerCase().split(/\s+/).filter(Boolean);
    var l = cList.filter(function (x) { var s = (x.t + ' ' + x.h).toLowerCase(); return q.every(function (w) { return s.indexOf(w) >= 0; }); }).slice(0, 40);
    cul.innerHTML = l.map(function (x, i) { return '<li data-i="' + i + '" class="' + (i === cSel ? 'on' : '') + '"><span>' + esc(x.t) + '</span><small>' + esc(x.h) + '</small></li>'; }).join('') || '<li><span>Nothing matches.</span></li>';
    cul._l = l;
  }
  function runCmd(i) { var x = cul._l && cul._l[i]; if (!x) return; cd.close(); setTimeout(x.run, 30); }
  function openCmd() { cList = commands(); cSel = 0; cin.value = ''; drawCmd(); show(cd); cin.focus(); }
  cin.addEventListener('input', function () { cSel = 0; drawCmd(); });
  cin.addEventListener('keydown', function (e) {
    var n = (cul._l || []).length; if (e.key === 'ArrowDown') { cSel = Math.min(n - 1, cSel + 1); drawCmd(); e.preventDefault(); } else if (e.key === 'ArrowUp') { cSel = Math.max(0, cSel - 1); drawCmd(); e.preventDefault(); } else if (e.key === 'Enter') { runCmd(cSel); e.preventDefault(); }
  });
  cul.addEventListener('click', function (e) { var li = e.target.closest('li[data-i]'); if (li) runCmd(+li.getAttribute('data-i')); });
  document.addEventListener('keydown', function (e) { if (W.mode.edit && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); e.stopPropagation(); if (cd.open) cd.close(); else openCmd(); } }, true);

  /* ---------- site checker ---------- */
  var kd = dlg('chk-dlg', 'Site check');
  var PLACE = ['New card', 'New title', 'New question', 'New post', 'New row', 'New link', 'Write the answer here.', 'Write your update here.', 'Describe it here.', 'Write something here', 'Click here', 'Big announcement', 'Tell visitors what is happening', 'Write a short introduction here'];
  function placeholder(v) { v = String(v || ''); return PLACE.some(function (p) { return v.indexOf(p) === 0; }); }
  function check() {
    var out = [], d = D();
    d.pages.forEach(function (p) {
      if (!p.sections.length) out.push({ lv: 'tip', pid: p.id, m: 'Page “' + p.title + '” is empty.', hint: 'Add a section from the Insert tab.' });
      p.sections.forEach(function (sid) {
        var s = d.secs[sid]; if (!s) return; var at = p.title + ' › ' + s.name;
        function add(lv, m, hint) { out.push({ lv: lv, pid: p.id, sid: sid, m: m, at: at, hint: hint }); }
        if (['cards', 'faq', 'news', 'gallery', 'links', 'table'].indexOf(s.type) >= 0 && !(s.items || []).length) add('tip', 'This section has nothing in it yet.', 'Use Add in the ribbon.');
        if (s.type === 'picture' && !s.img) add('fix', 'No picture chosen.', 'Select it and press Replace picture.');
        if (s.type === 'picture' && s.img && !s.alt) add('tip', 'Picture has no description (helps blind visitors and search).');
        if (s.type === 'gallery') (s.items || []).forEach(function (i) { if (!i.img) add('fix', 'A gallery picture is empty.'); });
        if (s.type === 'embed' && !s.url) add('fix', 'Video / embed has no web address.');
        var wired = function (iid) { return !!d.links[sid + '|' + iid]; };
        if (s.type === 'button' && !wired('_') && !s.url) add('fix', 'Button “' + (s.label || '') + '” goes nowhere.', 'Wire it in the Wires tab.');
        if (s.type === 'banner' && s.btn && !wired('_')) add('tip', 'Banner button “' + s.btn + '” goes nowhere.', 'Wire it in the Wires tab.');
        if (s.type === 'links') (s.items || []).forEach(function (i) { if (!i.url && !wired(i.id)) add('fix', 'Link “' + (i.label || '') + '” goes nowhere.', 'Give it a web address or wire it.'); });
        var texts = [s.h, s.h1a, s.p, s.body, s.lede].concat((s.items || []).map(function (i) { return i.title || i.body || i.text; }));
        if (texts.some(placeholder)) add('tip', 'Still has placeholder text from when you added it.');
      });
    });
    return out;
  }
  function openCheck() {
    var r = check(), body = $('.x-b', kd);
    body.innerHTML = (r.length ? '<p>' + r.length + ' thing' + (r.length > 1 ? 's' : '') + ' worth a look. Red ones are broken, yellow ones are tips.</p>' : '<p><b>Everything looks good.</b> No empty buttons, missing pictures or leftover placeholder text.</p>') +
      r.map(function (x, i) { return '<div class="xrow"><span class="lvl ' + x.lv + '">' + (x.lv === 'fix' ? 'Fix' : 'Tip') + '</span><div>' + esc(x.m) + '<small>' + esc(x.at || '') + (x.hint ? (x.at ? ' · ' : '') + esc(x.hint) : '') + '</small></div>' + (x.sid || x.pid ? '<button class="x-btn" data-i="' + i + '">Show me</button>' : '') + '</div>'; }).join('');
    body.onclick = function (e) { var bt = e.target.closest('[data-i]'); if (!bt) return; var x = r[+bt.getAttribute('data-i')]; kd.close(); if (x.sid) goSec(x.pid, x.sid); else location.hash = x.pid; };
    show(kd);
  }

  /* ---------- restore points ---------- */
  var pd = dlg('pts-dlg', 'Restore points');
  function pts() { try { return JSON.parse(localStorage.getItem(PK) || '[]'); } catch (e) { return []; } }
  function savePts(a) { try { localStorage.setItem(PK, JSON.stringify(a)); return true; } catch (e) { return false; } }
  function drawPts() {
    var a = pts(), body = $('.x-b', pd);
    body.innerHTML = '<p>A restore point is a saved copy of the whole site as it is right now. Going back to one can be undone with Undo.</p><div style="display:flex;gap:8px"><input type="text" id="pt-name" placeholder="Name it, e.g. “Before new theme”"><button class="x-btn" id="pt-save" style="white-space:nowrap">Save one now</button></div><div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="x-btn" id="pt-dl">Download a backup file</button><button class="x-btn" id="pt-up">Load a backup file…</button><input type="file" id="pt-file" accept=".json,application/json" hidden></div><p class="ai-note" style="color:#8d9d99;margin:6px 0 0;font-size:13px">A backup file is a copy of the whole site you keep on your computer. It survives clearing your browser.</p>' +
      (a.length ? a.slice().reverse().map(function (p) { return '<div class="xrow"><div><b>' + esc(p.name) + '</b><small>' + esc(new Date(p.t).toLocaleString('en-GB')) + ' · ' + Math.round(p.doc.length / 1024) + ' KB</small></div><button class="x-btn" data-r="' + p.id + '">Go back to this</button><button class="x-btn danger" data-d="' + p.id + '">Delete</button></div>'; }).join('') : '<p class="ai-note" style="color:#8d9d99">No restore points yet.</p>');
    $('#pt-save', body).onclick = function () {
      var n = $('#pt-name', body).value.trim() || ('Saved ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })), l = pts();
      l.push({ id: W.uid('r'), name: n, t: Date.now(), doc: JSON.stringify(D()) }); while (l.length > 12) l.shift();
      if (!savePts(l)) { l.shift(); if (!savePts(l)) { toast('Not enough room in this browser for another restore point. Delete an old one.'); return; } }
      toast('Restore point saved.'); drawPts();
    };
    $('#pt-dl', body).onclick = function () { try { var bl = new Blob([JSON.stringify(D())], { type: 'application/json' }), u = URL.createObjectURL(bl), a = document.createElement('a'); a.href = u; a.download = 'scp-wiki-backup-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); } catch (e) { toast('Could not make the file here.'); } };
    $('#pt-up', body).onclick = function () { $('#pt-file', body).click(); };
    $('#pt-file', body).onchange = function (e) { var f = e.target.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function () { try { var d = W.fix(JSON.parse(fr.result)); if (!d || !d.pages) throw 1; W.doc = d; W.cleanLinks(); W.commit(); W.emit('restore'); pd.close(); toast('Backup loaded.', 'Undo', function () { W.undo(); }); } catch (x) { toast('That file is not a wiki backup.'); } }; fr.readAsText(f); };
    body.onclick = function (e) {
      var r = e.target.closest('[data-r]'), x = e.target.closest('[data-d]');
      if (r) { var p = pts().filter(function (q) { return q.id === r.getAttribute('data-r'); })[0]; if (p) { W.doc = JSON.parse(p.doc); W.cleanLinks(); W.commit(); W.emit('restore'); pd.close(); toast('Went back to “' + p.name + '”.', 'Undo', function () { W.undo(); }); } }
      if (x) { savePts(pts().filter(function (q) { return q.id !== x.getAttribute('data-d'); })); drawPts(); }
    };
  }
  function openPoints() { drawPts(); show(pd); }

  W.extras = { setFocus: setFocus, check: check, openCmd: openCmd, ui: ui };
})();
