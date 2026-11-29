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
  tbx('ai-btn', 'AI helper', 'Rewrite text or write a new section with AI').onclick = function () { toggleAi(); };
  tbx('chk-btn', 'Check site', 'Look for empty buttons, missing pictures and leftover placeholder text').onclick = function () { openCheck(); };
  tbx('pts-btn', 'Restore points', 'Save a copy of the site now, or go back to an earlier one').onclick = function () { openPoints(); };
  tbx('rib-tog', '<span>Hide ribbon</span>', 'Make the toolbar smaller so you see more of the wiki').onclick = function () { ui.ribMin = !ui.ribMin; applyUi(); saveUi(); };
  $('#rib-tog').innerHTML = '<span>Hide ribbon</span>';
  var tbr = $('.tb-right'), fb = document.createElement('button'); fb.type = 'button'; fb.className = 'tb-btn'; fb.id = 'focus-btn'; fb.textContent = 'Full screen'; fb.title = 'Hide every panel and see the whole wiki'; tbr.insertBefore(fb, $('#preview-btn')); fb.onclick = function () { setFocus(true); };
  $('.tabs').addEventListener('dblclick', function (e) { if (e.target.closest('[data-tab]')) { ui.ribMin = !ui.ribMin; applyUi(); saveUi(); } });
  W.on('rendered', function () { if (!b.dataset.xi && W.mode.edit) { b.dataset.xi = 1; applyUi(); } });
  applyUi();
  var BUILD = 'build d4: glass dock + exit fix'; document.documentElement.setAttribute('data-build', 'd4');
  (function () { var t = $('.tb-title'); if (t) { var s = document.createElement('small'); s.style.cssText = 'font-weight:400;opacity:.55;margin-left:8px'; s.textContent = 'build d4'; t.appendChild(s); } })();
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
    c.push({ t: 'Events: lock the site, banners, alerts, pop-ups', h: 'Tool', run: function () { if (W.events) W.events.open(); } });
    c.push({ t: 'AI helper', h: 'Tool', run: function () { toggleAi(true); } });
    c.push({ t: 'Check my site for problems', h: 'Tool', run: openCheck });
    c.push({ t: 'Restore points', h: 'Tool', run: openPoints });
    c.push({ t: 'Site settings (Discord login)', h: 'Tool', run: function () { W.openSettings(); } });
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
    body.innerHTML = '<p>A restore point is a saved copy of the whole site as it is right now. Going back to one can be undone with Undo.</p><div style="display:flex;gap:8px"><input type="text" id="pt-name" placeholder="Name it, e.g. “Before new theme”"><button class="x-btn" id="pt-save" style="white-space:nowrap">Save one now</button></div>' +
      (a.length ? a.slice().reverse().map(function (p) { return '<div class="xrow"><div><b>' + esc(p.name) + '</b><small>' + esc(new Date(p.t).toLocaleString('en-GB')) + ' · ' + Math.round(p.doc.length / 1024) + ' KB</small></div><button class="x-btn" data-r="' + p.id + '">Go back to this</button><button class="x-btn danger" data-d="' + p.id + '">Delete</button></div>'; }).join('') : '<p class="ai-note" style="color:#8d9d99">No restore points yet.</p>');
    $('#pt-save', body).onclick = function () {
      var n = $('#pt-name', body).value.trim() || ('Saved ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })), l = pts();
      l.push({ id: W.uid('r'), name: n, t: Date.now(), doc: JSON.stringify(D()) }); while (l.length > 12) l.shift();
      if (!savePts(l)) { l.shift(); if (!savePts(l)) { toast('Not enough room in this browser for another restore point. Delete an old one.'); return; } }
      toast('Restore point saved.'); drawPts();
    };
    body.onclick = function (e) {
      var r = e.target.closest('[data-r]'), x = e.target.closest('[data-d]');
      if (r) { var p = pts().filter(function (q) { return q.id === r.getAttribute('data-r'); })[0]; if (p) { W.doc = JSON.parse(p.doc); W.cleanLinks(); W.commit(); W.emit('restore'); pd.close(); toast('Went back to “' + p.name + '”.', 'Undo', function () { W.undo(); }); } }
      if (x) { savePts(pts().filter(function (q) { return q.id !== x.getAttribute('data-d'); })); drawPts(); }
    };
  }
  function openPoints() { drawPts(); show(pd); }

  /* ---------- AI helper ---------- */
  var ai = mk('div', 'aidock'); ai.hidden = true;
  ai.innerHTML = '<div class="ai-h" id="ai-h"><b>AI helper</b><button id="ai-min" title="Shrink">–</button><button id="ai-x" title="Close">×</button></div><div class="ai-b">' +
    '<div><h4>Selected text</h4><div class="ai-sel none" id="ai-sel">Click some text on the page first.</div><div class="ai-row">' +
    ['Fix spelling|Fix spelling and grammar only.', 'Shorter|Make it shorter and punchier.', 'Longer|Expand it a little with more detail.', 'Dramatic|Make it more dramatic, like an SCP Foundation briefing.', 'Friendlier|Make it warmer and friendlier.'].map(function (x) { var p = x.split('|'); return '<button class="chip" data-rw="' + esc(p[1]) + '">' + p[0] + '</button>'; }).join('') +
    '</div></div><div><h4>Write a new section</h4><select id="ai-type"><option value="auto">Pick the best kind</option><option value="text">Text</option><option value="faq">Questions</option><option value="news">News list</option><option value="cards">Cards</option><option value="title">Title</option></select>' +
    '<textarea id="ai-brief" placeholder="Describe it, e.g. “how new players become a Class-D, as a question list”" style="margin-top:6px"></textarea><div class="ai-row"><button class="ai-go primary" id="ai-write">Write and add it</button><button class="ai-go" id="ai-ideas">Suggest what to add</button></div></div>' +
    '<div id="ai-res" hidden></div><div class="ai-note" id="ai-note"></div></div>';
  var aiSel = $('#ai-sel'), aiRes = $('#ai-res'), aiNote = $('#ai-note'), samp = null, sampTried = false;
  function toggleAi(force) { var on = force != null ? force : ai.hidden; ai.hidden = !on; if (on) { ai.classList.remove('min'); updSel(); initAi(); } }
  $('#ai-x').onclick = function () { ai.hidden = true; }; $('#ai-min').onclick = function () { ai.classList.toggle('min'); };
  (function () { var h = $('#ai-h'), sx, sy, ox, oy, on = false;
    h.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) return; on = true; h.setPointerCapture(e.pointerId); var r = ai.getBoundingClientRect(); ox = r.left; oy = r.top; sx = e.clientX; sy = e.clientY; h.style.cursor = 'grabbing'; });
    h.addEventListener('pointermove', function (e) { if (!on) return; ai.style.right = 'auto'; ai.style.bottom = 'auto'; ai.style.left = Math.max(0, Math.min(window.innerWidth - 120, ox + e.clientX - sx)) + 'px'; ai.style.top = Math.max(0, Math.min(window.innerHeight - 50, oy + e.clientY - sy)) + 'px'; });
    h.addEventListener('pointerup', function () { on = false; h.style.cursor = ''; }); })();
  function initAi() {
    if (sampTried) return; sampTried = true;
    try { if (window.claude && window.claude.use) window.claude.use('sample').then(function (s) { samp = s || null; note(); }, function () { note(); }); else note(); } catch (e) { note(); }
  }
  function note() { aiNote.textContent = samp ? 'Uses Claude through this page. The first time, you will be asked to allow it. You always see the result before it is used.' : 'AI is only built in when this site is open in its Claude preview. Here, the buttons copy a ready-made prompt that you can paste into Claude, then paste the answer back.'; }
  function curKey() { return E.sel && E.sel.key; }
  function selText() { var k = curKey(), r = k && W.resolve(k); return r ? r.get() : ''; }
  function updSel() { var t = selText(); aiSel.textContent = t ? t : 'Click some text on the page first.'; aiSel.classList.toggle('none', !t); }
  document.addEventListener('click', function () { if (!ai.hidden) setTimeout(updSel, 60); }, true);
  W.on('rendered', function () { if (!ai.hidden) updSel(); });
  function ctx() { var d = D(); return 'Site: ' + (d.g.brand || 'SCP wiki') + ' (a fan wiki for the Roblox game SCP: Site Management). Pages: ' + d.pages.map(function (p) { return p.title; }).join(', ') + '.'; }
  function show2(html, onUse, label) {
    aiRes.hidden = false; aiRes.innerHTML = '<h4>Result</h4><div class="ai-out"></div>' + (onUse ? '<div class="ai-row"><button class="ai-go primary" id="ai-use">' + (label || 'Use this') + '</button><button class="ai-go" id="ai-no">Discard</button></div>' : '<div class="ai-row"><button class="ai-go" id="ai-no">Close</button></div>');
    $('.ai-out', aiRes).textContent = html; var u = $('#ai-use', aiRes); if (u) u.onclick = function () { onUse(); aiRes.hidden = true; }; $('#ai-no', aiRes).onclick = function () { aiRes.hidden = true; };
  }
  async function run(prompt) {
    if (!samp) { try { await navigator.clipboard.writeText(prompt); toast('Prompt copied. Paste it into Claude.'); } catch (e) { show2(prompt); toast('Copy the prompt from the helper and paste it into Claude.'); } return null; }
    aiRes.hidden = false; aiRes.innerHTML = '<div class="ai-busy">Thinking…</div>';
    try { var r = await samp(prompt); return (r && r.text || '').trim(); } catch (e) { aiRes.innerHTML = ''; aiRes.hidden = true; toast(e && e.code === 'not_granted' ? 'AI was not allowed. You can allow it from the page permissions.' : 'The AI did not answer. Try again in a moment.'); return null; }
  }
  ai.addEventListener('click', async function (e) {
    var rw = e.target.closest('[data-rw]'); if (rw) {
      var k = curKey(), t = selText(); if (!k || !t) { toast('Click some text on the page first.'); return; }
      var out = await run(ctx() + '\nRewrite the text below for this website. Instruction: ' + rw.getAttribute('data-rw') + '\nKeep the same language. Do not add quotes or commentary. Reply with only the new text.\n\nTEXT:\n' + t);
      if (out) { out = out.replace(/^["“]|["”]$/g, ''); show2(out, function () { var r = W.resolve(k); if (r) { r.set(out); W.editor.changed({ canvas: 1 }); toast('Text replaced.', 'Undo', function () { W.undo(); }); } }); }
    }
    if (e.target.id === 'ai-ideas') {
      var o = await run(ctx() + '\nSuggest 5 specific pages or sections this wiki should add next, one line each with a short reason. Plain text, no markdown.'); if (o) show2(o);
    }
    if (e.target.id === 'ai-write') {
      var br = $('#ai-brief').value.trim(); if (!br) { toast('Describe what to write first.'); return; } var ty = $('#ai-type').value;
      var shape = '{"type":"text|faq|news|cards|title","name":"short section name","h":"heading","body":"paragraph (text type)","p":"one line (title type)","items":[{"title":"","body":"","text":"","sub":""}]}';
      var o2 = await run(ctx() + '\nWrite a new section for this wiki. Request: ' + br + '\nKind: ' + (ty === 'auto' ? 'choose the best of text, faq, news, cards, title' : ty) + '.\nReply with ONLY JSON in this shape (use only the fields that fit the kind; faq items use title and body; news items use title and body; cards items use title, sub and text; 3 to 6 items): ' + shape);
      if (!o2) return;
      var j; try { j = JSON.parse(o2.replace(/^```(?:json)?|```$/g, '').trim()); } catch (er) { var m = o2.match(/\{[\s\S]*\}/); try { j = JSON.parse(m && m[0]); } catch (e3) { j = null; } }
      if (!j || ['text', 'faq', 'news', 'cards', 'title'].indexOf(j.type) < 0) { aiRes.hidden = true; toast('The AI answer was not in a shape I can use. Try again.'); return; }
      show2((j.name || j.h || j.type) + '\n\n' + (j.body || j.p || '') + (j.items || []).map(function (i) { return '\n• ' + (i.title || '') + (i.body || i.text ? ': ' + (i.body || i.text) : ''); }).join(''), function () { addAiSection(j); }, 'Add to the page');
    }
  });
  function addAiSection(j) {
    var pid = W.curPageId(), p = W.page(pid), cur = E.sel.sid ? p.sections.indexOf(E.sel.sid) : -1, idx = cur >= 0 ? cur + 1 : p.sections.length;
    var s = W.ops.addSection(j.type, pid, idx); s.name = j.name || s.name;
    if (j.type === 'text') { s.h = j.h || s.h; s.body = j.body || s.body; } else if (j.type === 'title') { s.h = j.h || s.h; s.p = j.p || j.body || ''; }
    else { s.items = (j.items || []).slice(0, 8).map(function (x) { var it = W.makeItem(s); it.title = x.title || it.title; if ('body' in it) it.body = x.body || x.text || ''; if ('text' in it) it.text = x.text || x.body || ''; if ('sub' in it) it.sub = x.sub || ''; return it; }); }
    W.editor.changed({ canvas: 1, left: 1 }); W.editor.select(s.id); setTimeout(function () { var el = $('#page [data-sid="' + s.id + '"]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 40);
    toast('Section added.', 'Undo', function () { W.undo(); });
  }
  W.extras = { setFocus: setFocus, check: check, openCmd: openCmd, toggleAi: toggleAi, ui: ui };
})();
