/* wires.js: the Wires workspace. Boxes for pages, sections, popups and web links.
   Drag from a dot on the right of a card or button to a box to connect them. */
(function () {
  'use strict';
  var W = window.W, esc = W.esc;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var D = function () { return W.doc; };
  var Z = 1, PX = 40, PY = 30, selNode = null, selWire = null, tempDrag = null;
  var canvas = $('#wv-canvas'), world = $('#wv-world'), svg = $('#wv-svg');

  function list() {
    var out = [];
    D().pages.forEach(function (p) {
      out.push({ id: 'p:' + p.id, kind: 'page', page: p });
      p.sections.forEach(function (sid) { var s = D().secs[sid]; if (s && s.type !== 'divider' && s.type !== 'spacer') out.push({ id: 's:' + sid, kind: 'sec', sec: s, page: p }); });
    });
    Object.keys(D().extras).forEach(function (id) { out.push({ id: 'x:' + id, kind: 'extra', x: D().extras[id] }); });
    return out;
  }
  function nodeEl(id) { return $('[data-nid="' + id + '"]', world); }
  function nodeHtml(n) {
    var h = '<div class="wn k-' + n.kind + (n.id === selNode ? ' sel' : '') + '" data-nid="' + esc(n.id) + '"><div class="wn-head">';
    if (n.kind === 'page') h += '<span class="wn-in" title="Connect to this page"></span><span class="wn-kind">Page</span><b>' + esc(n.page.title) + '</b></div><div class="wn-body"><div class="wn-note">Visitors land here.</div>' + n.page.sections.slice(0, 6).map(function (sid) { var s = D().secs[sid]; return s ? '<div class="wn-line">' + esc(s.name) + '</div>' : ''; }).join('') + (n.page.sections.length > 6 ? '<div class="wn-line">+ ' + (n.page.sections.length - 6) + ' more</div>' : '') + '</div>';
    else if (n.kind === 'sec') {
      var outs = W.outputs(n.sec);
      h += '<span class="wn-in" title="Connect to this section"></span><span class="wn-kind">' + esc(W.TYPES[n.sec.type].label) + '</span><b>' + esc(n.sec.name) + '</b><small>' + esc(n.page.title) + '</small></div><div class="wn-body">' +
        (outs.length ? outs.map(function (o) { var key = n.sec.id + '|' + o.k, ref = D().links[key]; return '<div class="wn-row' + (ref ? ' on' : '') + '" title="' + esc(ref ? 'Goes to: ' + W.targetLabel(ref) : 'Not connected') + '"><span>' + esc(o.label) + '</span><i class="wn-out' + (ref ? ' on' : '') + '" data-out="' + esc(key) + '"></i></div>'; }).join('') : '<div class="wn-note">Nothing to click here. You can still send other things to it.</div>') + '</div>';
    } else {
      h += '<span class="wn-in" title="Connect to this box"></span><span class="wn-kind">' + (n.x.kind === 'url' ? 'Web link' : 'Popup') + '</span><b>' + esc(n.x.title) + '</b></div><div class="wn-body"><div class="wn-note">' + esc(n.x.kind === 'url' ? n.x.url : n.x.text).slice(0, 90) + '</div></div>';
    }
    return h + '</div>';
  }
  function build() {
    var ns = list(), keep = svg; world.innerHTML = ''; world.appendChild(keep);
    world.insertAdjacentHTML('beforeend', ns.map(nodeHtml).join(''));
    if (selNode && !nodeEl(selNode)) selNode = null;
    layout(false); ns.forEach(function (n) { var el = nodeEl(n.id), p = D().nodes[n.id]; if (el && p) { el.style.left = p[0] + 'px'; el.style.top = p[1] + 'px'; } });
    applyView(); drawWires(); W.wires.syncRibbon();
  }
  function layout(force) {
    var d = D(), cols = d.pages.map(function (p) { return ['p:' + p.id].concat(p.sections.map(function (s) { return 's:' + s; })); });
    cols.push(Object.keys(d.extras).map(function (x) { return 'x:' + x; }));
    var changed = false;
    cols.forEach(function (ids, ci) {
      var y = 40;
      ids.forEach(function (id) {
        var el = nodeEl(id); if (!el) return; var p = d.nodes[id];
        if (force || !p) { d.nodes[id] = [40 + ci * 340, y]; changed = true; el.style.left = d.nodes[id][0] + 'px'; el.style.top = d.nodes[id][1] + 'px'; y += el.offsetHeight + 26; }
        else y = Math.max(y, p[1] + el.offsetHeight + 26);
      });
    });
    return changed;
  }
  function applyView() { world.style.transform = 'translate(' + PX + 'px,' + PY + 'px) scale(' + Z + ')'; }
  function sockPos(el, nodeEl_) {
    var r = el.getBoundingClientRect(), w = world.getBoundingClientRect(), x = (r.left + r.width / 2 - w.left) / Z, y = (r.top + r.height / 2 - w.top) / Z;
    if (nodeEl_) { var t = nodeEl_.offsetTop, hgt = nodeEl_.offsetHeight; y = Math.max(t + 14, Math.min(t + hgt - 10, y)); }
    return [x, y];
  }
  function curve(a, b) { var dx = Math.max(50, Math.abs(b[0] - a[0]) * .5); return 'M' + a[0] + ' ' + a[1] + ' C' + (a[0] + dx) + ' ' + a[1] + ' ' + (b[0] - dx) + ' ' + b[1] + ' ' + b[0] + ' ' + b[1]; }
  function drawWires() {
    var h = '';
    Object.keys(D().links).forEach(function (key) {
      var sid = key.split('|')[0], ref = D().links[key], out = $('[data-out="' + key + '"]', world), tn = nodeEl(ref);
      if (!out || !tn) return;
      var inn = $('.wn-in', tn), a = sockPos(out, nodeEl('s:' + sid)), b = sockPos(inn);
      var d = curve(a, b); h += '<path class="wire-hit" d="' + d + '" data-wk="' + esc(key) + '"/><path class="wire' + (key === selWire ? ' sel' : '') + '" d="' + d + '"/>';
    });
    svg.innerHTML = h + '<path id="wire-temp" class="wire temp" d="" style="display:none"/>';
  }
  W.wires = {
    show: function () {
      try { if (localStorage.getItem('wv-help-off')) $('#wv-help').hidden = true; } catch (e) {}
      if (E().focusNode && !selNode) selNode = null;
      build();
      var f = E().focusNode; E().focusNode = null;
      if (f && nodeEl(f)) { selNode = f; build(); center(f); }
      else if (!Object.keys(D().nodes).length || Z === 1 && PX === 40) fit();
      W.editor.renderProps();
    },
    draw: build, build: build,
    cmd: function (c) {
      if (c === 'tidy') { layout(true); build(); W.commit(); fit(); }
      else if (c === 'fit') fit();
      else if (c === 'zin') zoomAt(1.2, canvas.clientWidth / 2, canvas.clientHeight / 2); else if (c === 'zout') zoomAt(1 / 1.2, canvas.clientWidth / 2, canvas.clientHeight / 2);
      else if (c === 'popup' || c === 'url') { var x = W.ops.addExtra(c), id = 'x:' + x.id; var vp = [(-PX + 60) / Z, (-PY + 60) / Z]; D().nodes[id] = [Math.round(vp[0]), Math.round(vp[1])]; selNode = id; selWire = null; W.commit(); build(); W.editor.renderProps(); }
      else if (c === 'unwire') { if (selWire) { W.ops.setLink(selWire, ''); selWire = null; W.commit(); build(); } }
      else if (c === 'delnode') { if (selNode && selNode.indexOf('x:') === 0) { W.ops.delExtra(selNode.slice(2)); selNode = null; W.commit(); build(); W.editor.renderProps(); W.toast('Box deleted.', 'Undo', function () { W.undo(); }); } }
      else if (c === 'show') showOnPage();
    },
    syncRibbon: function () {
      var u = $('#wb-unwire'), s = $('#wb-show'), d = $('#wb-del'); if (u) u.disabled = !selWire; if (s) s.disabled = !selNode || selNode.indexOf('x:') === 0; if (d) d.disabled = !selNode || selNode.indexOf('x:') !== 0;
    },
    inspector: function (reg, fText, fLink, fBtn) {
      var n = selNode && list().filter(function (x) { return x.id === selNode; })[0];
      if (!n) return '<h3 class="pt">Wires</h3><p class="hint">Click a box to see its details here.</p><p class="hint"><b>To connect:</b> drag from a dot on the right of a card or button onto another box. Dropping on empty space cancels.</p><p class="hint"><b>To remove a wire:</b> click it, then press Delete or use “Remove wire” in the ribbon.</p><p class="hint"><b>Popup</b> and <b>Web link</b> boxes (ribbon) are extra places a wire can go.</p>';
      var h = '';
      if (n.kind === 'page') h = '<h3 class="pt">Page: ' + esc(n.page.title) + '</h3><p class="hint">Any wire dropped on this box sends visitors to this page.</p><div class="pf-row">' + fBtn('Show on page', showOnPage, 'target') + '</div>';
      else if (n.kind === 'sec') {
        h = '<h3 class="pt">' + esc(n.sec.name) + '</h3><p class="hint">' + esc(W.TYPES[n.sec.type].label) + ' on “' + esc(n.page.title) + '”</p>';
        var outs = W.outputs(n.sec);
        outs.forEach(function (o) { h += fLink(n.sec.id + '|' + o.k, 'Nothing', 'When “' + esc(o.label).slice(0, 40) + '” is clicked, go to'); });
        h += '<div class="pf-row">' + fBtn('Show on page', showOnPage, 'target') + '</div>';
      } else {
        var x = n.x;
        h = '<h3 class="pt">' + (x.kind === 'url' ? 'Web link' : 'Popup') + '</h3>' + fText('Name', function () { return x.title; }, function (v) { x.title = v; }, {}) +
          (x.kind === 'url' ? fText('Web address', function () { return x.url; }, function (v) { x.url = v; }, { ph: 'https://example.com', hint: 'Opens in a new tab.' }) : fText('Popup text', function () { return x.text; }, function (v) { x.text = v; }, { area: 1, rows: 5 })) +
          '<div class="pf-row">' + fBtn('Delete this box', function () { W.wires.cmd('delnode'); }, 'trash', 'danger') + '</div>';
      }
      return h;
    }
  };
  function E() { return W.E; }
  function showOnPage() {
    var n = selNode; if (!n || n.indexOf('x:') === 0) return; W.editor.setTab('home');
    if (n.indexOf('p:') === 0) { location.hash = n.slice(2); return; }
    var sid = n.slice(2); W.go(n); setTimeout(function () { W.editor.select(sid); }, 120);
  }
  function center(id) { var p = D().nodes[id]; if (p) { PX = canvas.clientWidth / 2 - (p[0] + 120) * Z; PY = canvas.clientHeight / 2 - (p[1] + 60) * Z; applyView(); drawWires(); } }
  function fit() {
    var ps = Object.keys(D().nodes).map(function (k) { var el = nodeEl(k); return el ? [D().nodes[k][0], D().nodes[k][1], el.offsetWidth, el.offsetHeight] : null; }).filter(Boolean);
    if (!ps.length) return; var x0 = Math.min.apply(0, ps.map(function (p) { return p[0]; })), y0 = Math.min.apply(0, ps.map(function (p) { return p[1]; })), x1 = Math.max.apply(0, ps.map(function (p) { return p[0] + p[2]; })), y1 = Math.max.apply(0, ps.map(function (p) { return p[1] + p[3]; }));
    var cw = canvas.clientWidth || 800, ch = canvas.clientHeight || 500; Z = Math.max(.6, Math.min(1, (cw - 80) / (x1 - x0), (ch - 80) / (y1 - y0))); PX = 40 - x0 * Z + (cw - 80 - (x1 - x0) * Z) / 2; PY = 40 - y0 * Z; applyView(); drawWires();
  }
  function zoomAt(f, cx, cy) { var nz = Math.max(.25, Math.min(1.8, Z * f)), k = nz / Z; PX = cx - (cx - PX) * k; PY = cy - (cy - PY) * k; Z = nz; applyView(); drawWires(); }

  /* ---------- pointer handling ---------- */
  var ptrs = {}, mode = null, pinch = null;
  function cpt(e) { var r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function wpt(e) { var r = world.getBoundingClientRect(); return [(e.clientX - r.left) / Z, (e.clientY - r.top) / Z]; }
  function selectNode(id) { selNode = id; selWire = id ? null : selWire; $$('.wn', world).forEach(function (n) { n.classList.toggle('sel', n.getAttribute('data-nid') === id); }); drawWires(); syncRibbonAll(); W.editor.renderProps(); }
  function syncRibbonAll() { W.wires.syncRibbon(); }
  canvas.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return; ptrs[e.pointerId] = [e.clientX, e.clientY]; var t = e.target;
    if (Object.keys(ptrs).length === 2) { var p = Object.keys(ptrs).map(function (k) { return ptrs[k]; }); pinch = { d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), z: Z }; mode = { type: 'pinch' }; return; }
    var out = t.closest('.wn-out');
    if (out) {
      var key = out.getAttribute('data-out'), a = sockPos(out, nodeEl('s:' + key.split('|')[0])); mode = { type: 'wire', key: key, a: a }; selWire = null; canvas.setPointerCapture(e.pointerId); e.preventDefault(); return;
    }
    var hit = t.closest('.wire-hit'); if (hit) { selWire = hit.getAttribute('data-wk'); selNode = null; $$('.wn', world).forEach(function (n) { n.classList.remove('sel'); }); drawWires(); syncRibbonAll(); W.editor.renderProps(); return; }
    var head = t.closest('.wn-head'), node = t.closest('.wn');
    if (head && node && !t.closest('.wn-in')) {
      var id = node.getAttribute('data-nid'); selectNode(id); var p0 = D().nodes[id] || [0, 0], w0 = wpt(e);
      mode = { type: 'node', id: id, el: node, ox: p0[0], oy: p0[1], sx: w0[0], sy: w0[1], moved: false }; canvas.setPointerCapture(e.pointerId); e.preventDefault(); return;
    }
    if (node) { selectNode(node.getAttribute('data-nid')); return; }
    selWire = null; if (selNode) selectNode(null); else { drawWires(); syncRibbonAll(); W.editor.renderProps(); }
    mode = { type: 'pan', sx: e.clientX, sy: e.clientY, px: PX, py: PY }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('panning');
  });
  canvas.addEventListener('pointermove', function (e) {
    if (ptrs[e.pointerId]) ptrs[e.pointerId] = [e.clientX, e.clientY];
    if (!mode) return;
    if (mode.type === 'pinch') { var p = Object.keys(ptrs).map(function (k) { return ptrs[k]; }); if (p.length === 2 && pinch) { var d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), c = cpt({ clientX: (p[0][0] + p[1][0]) / 2, clientY: (p[0][1] + p[1][1]) / 2 }); zoomAt(pinch.z * d / pinch.d / Z, c[0], c[1]); } return; }
    if (mode.type === 'pan') { PX = mode.px + e.clientX - mode.sx; PY = mode.py + e.clientY - mode.sy; applyView(); }
    else if (mode.type === 'node') { var w = wpt(e), x = Math.round(mode.ox + w[0] - mode.sx), y = Math.round(mode.oy + w[1] - mode.sy); D().nodes[mode.id] = [x, y]; mode.el.style.left = x + 'px'; mode.el.style.top = y + 'px'; mode.moved = true; drawWires(); }
    else if (mode.type === 'wire') {
      var b = wpt(e), tp = $('#wire-temp'); tp.style.display = ''; tp.setAttribute('d', curve(mode.a, b));
      var under = document.elementFromPoint(e.clientX, e.clientY), n = under && under.closest && under.closest('.wn');
      $$('.wn.drop', world).forEach(function (x) { x.classList.remove('drop'); }); if (n) n.classList.add('drop');
    }
  });
  function end(e) {
    delete ptrs[e.pointerId]; if (!mode) return; var m = mode; if (Object.keys(ptrs).length === 0 || m.type !== 'pinch') mode = null; if (Object.keys(ptrs).length < 2) pinch = null;
    canvas.classList.remove('panning'); $$('.wn.drop', world).forEach(function (x) { x.classList.remove('drop'); });
    if (m.type === 'node' && m.moved) W.commit();
    if (m.type === 'wire') {
      var under = document.elementFromPoint(e.clientX, e.clientY), n = under && under.closest && under.closest('.wn'), tp = $('#wire-temp'); if (tp) tp.style.display = 'none';
      if (n) {
        var ref = n.getAttribute('data-nid');
        if (ref === 's:' + m.key.split('|')[0]) W.toast('A section cannot be wired to itself.');
        else { W.ops.setLink(m.key, ref); W.commit(); build(); W.editor.renderProps(); }
      }
    }
  }
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('wheel', function (e) { e.preventDefault(); var c = cpt(e); zoomAt(e.deltaY < 0 ? 1.1 : 1 / 1.1, c[0], c[1]); }, { passive: false });
  canvas.addEventListener('scroll', function () {}, true);
  world.addEventListener('scroll', drawWires, true);
  document.addEventListener('keydown', function (e) {
    if (!W.mode.edit || W.E.view !== 'wires' || e.target.closest('input,textarea,select')) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && selWire) { e.preventDefault(); W.wires.cmd('unwire'); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && selNode && selNode.indexOf('x:') === 0) { e.preventDefault(); W.wires.cmd('delnode'); }
  });
  $('#wv-help-x').addEventListener('click', function () { $('#wv-help').hidden = true; try { localStorage.setItem('wv-help-off', '1'); } catch (e) {} });
  window.addEventListener('resize', function () { if (W.E.view === 'wires') drawWires(); });
  W.on('history', function () { if (W.mode.edit && W.E.view === 'wires') build(); });
})();
