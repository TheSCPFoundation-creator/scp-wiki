/* editor.js: mod edit mode. Ribbon (Home / Insert / Design / Wires), Pages panel, Properties panel. */
(function () {
  'use strict';
  var W = window.W, esc = W.esc;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var D = function () { return W.doc; };

  var IC = {
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>', redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>', right: '<path d="M5 12h14M13 6l6 6-6 6"/>', play: '<path d="M7 4l13 8-13 8z"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    save: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
    page: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>', text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
    table: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M9 10v9"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    news: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>', banner: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 12h6"/>',
    button: '<rect x="3" y="8" width="18" height="8" rx="4"/>', divider: '<path d="M4 12h16"/>', spacer: '<path d="M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4"/>',
    wires: '<circle cx="6" cy="7" r="2.5"/><circle cx="18" cy="17" r="2.5"/><path d="M8.5 7h3a3 3 0 013 3v4a3 3 0 003 3"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
    minus: '<path d="M5 12h14"/>', fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', tidy: '<path d="M4 6h8M4 12h12M4 18h6"/>', popup: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 9h16"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', target: '<path d="M12 5v3M12 16v3M5 12h3M16 12h3"/><circle cx="12" cy="12" r="3"/>',
    drop: '<path d="M5 12l7-7 7 7-7 7z"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
  };
  function ic(n, s) { return '<svg width="' + (s || 22) + '" height="' + (s || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>'; }
  W.ic = ic;

  var E = W.E = { tab: 'home', view: 'page', sel: { sid: null, iid: null, key: null } };
  var pfs = [], toastT;

  /* ---------- small helpers ---------- */
  function toast(msg, label, fn) {
    var t = $('#toast'); t.innerHTML = '<span>' + esc(msg) + '</span>' + (label ? '<button>' + esc(label) + '</button>' : ''); t.hidden = false;
    if (label) $('button', t).onclick = function () { t.hidden = true; fn(); };
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 6000);
  }
  W.toast = toast;
  function sec() { return E.sel.sid ? D().secs[E.sel.sid] : null; }
  function item() { var s = sec(); return s && E.sel.iid && s.items ? s.items.filter(function (i) { return i.id === E.sel.iid; })[0] : null; }
  function pageId() { return W.curPageId(); }
  function redraw() { W.render(); applySel(); positionTools(); }
  function changed(o) {
    o = o || {};
    if (o.theme) W.applyTheme();
    if (o.canvas) redraw();
    if (o.left) renderLeft();
    if (o.panel) renderProps();
    W.commit();
  }
  var ct; function changedSoon(o) { o = o || {}; if (o.theme) W.applyTheme(); if (o.canvas) redraw(); if (o.left) renderLeft(); clearTimeout(ct); ct = setTimeout(W.commit, 500); }

  /* ---------- selection ---------- */
  function select(sid, iid, key, obj) { E.sel = { sid: sid || null, iid: iid || null, key: key || null, obj: obj || null }; afterSel(); }
  function validateSel() {
    var s = E.sel; if (s.sid && !D().secs[s.sid]) s.sid = s.iid = s.key = null;
    if (s.iid && !item()) { s.iid = null; if (s.key && s.key.split('|').length > 2) s.key = null; }
    if (s.key && !W.resolve(s.key)) s.key = null;
  }
  function afterSel() { applySel(); positionTools(); renderProps(); syncRibbon(); renderLeft(); }
  function applySel() {
    $$('.sel-sec,.sel-item,.sel-text').forEach(function (e) { e.classList.remove('sel-sec', 'sel-item', 'sel-text'); });
    if (!W.isEditing()) return; var s = E.sel, el;
    if (s.sid && (el = $('#page [data-sid="' + s.sid + '"]'))) { el.classList.add('sel-sec'); if (s.iid && (el = $('#page [data-sid="' + s.sid + '"] [data-iid="' + s.iid + '"]'))) el.classList.add('sel-item'); }
    if (s.key && (el = $('#site [data-k="' + s.key + '"]'))) el.classList.add('sel-text');
    if (s.obj) { el = s.sid ? $('#page [data-sid="' + s.sid + '"] [data-obj="' + s.obj + '"]') : $('#site [data-obj="' + s.obj + '"]'); if (el) el.classList.add('sel-text'); }
  }
  function positionTools() {
    var bar = $('#seltools'), s = sec(), it = item();
    if (!W.isEditing() || !s || E.view !== 'page') { bar.hidden = true; return; }
    var el = it ? $('#page [data-sid="' + s.id + '"] [data-iid="' + it.id + '"]') : $('#page [data-sid="' + s.id + '"]');
    if (!el) { bar.hidden = true; return; }
    var nm = it ? W.ITEM_NAME[s.type] : '';
    bar.innerHTML = '<span class="st-name">' + (it ? 'Selected ' + nm : esc(W.TYPES[s.type].label + ': ' + s.name)) + '</span>' +
      (it ? '<button data-cmd="itemUp">' + ic('left', 16) + 'Earlier</button><button data-cmd="itemDown">' + ic('right', 16) + 'Later</button><button data-cmd="itemDup">' + ic('copy', 16) + 'Duplicate</button><button data-cmd="itemDel" class="danger">' + ic('trash', 16) + 'Delete</button><button data-cmd="selSec">Select section</button>'
        : '<button data-cmd="secUp">' + ic('up', 16) + 'Move up</button><button data-cmd="secDown">' + ic('down', 16) + 'Move down</button><button data-cmd="secDup">' + ic('copy', 16) + 'Duplicate</button><button data-cmd="secDel" class="danger">' + ic('trash', 16) + 'Delete</button>');
    bar.hidden = false;
    var r = el.getBoundingClientRect(), rh = rib(), lp = leftW(), top = r.top - bar.offsetHeight - 8;
    if (top < rh + 6) top = Math.max(rh + 6, r.top + 6);
    top = Math.min(top, window.innerHeight - bar.offsetHeight - 8);
    bar.style.top = top + 'px'; bar.style.left = Math.max(lp + 8, Math.min(r.left, window.innerWidth - bar.offsetWidth - rightW() - 8)) + 'px';
  }
  function rib() { return $('#editui').offsetHeight || 0; }
  function wide() { return window.innerWidth >= 1200; }
  function leftW() { return wide() && E.view === 'page' && W.isEditing() ? 270 : 0; }
  function rightW() { return wide() && W.isEditing() ? 320 : 0; }

  /* ---------- text formatting ---------- */
  function textEl() { return E.sel.key ? $('#site [data-k="' + E.sel.key + '"]') : null; }
  function paint(el, st) {
    var s = el.style; st = st || {};
    s.fontFamily = st.ff || ''; s.fontSize = st.fs ? st.fs + 'px' : ''; s.fontWeight = st.b == null ? '' : (st.b ? '700' : '400');
    s.fontStyle = st.i == null ? '' : (st.i ? 'italic' : 'normal'); s.textDecoration = st.u == null ? '' : (st.u ? 'underline' : 'none');
    s.textAlign = st.al || ''; if (!el.classList.contains('tag')) s.color = st.c || ''; else s.color = '';
  }
  function patch(p) {
    var el = textEl(), r = E.sel.key && W.resolve(E.sel.key); if (!el || !r) return;
    r.holder[r.key] = Object.assign({}, r.holder[r.key], p); paint(el, r.holder[r.key]);
    if (el.classList.contains('tag') && p.c) { var it = item(); if (it) it.tagColor = p.c; el.style.color = p.c; }
    changed(); syncRibbon(); positionTools();
  }
  function rgb2hex(c) { var m = String(c).match(/[\d.]+/g); if (!m || m.length < 3) return '#000000'; return '#' + m.slice(0, 3).map(function (n) { return ('0' + Math.round(+n).toString(16)).slice(-2); }).join(''); }

  /* ---------- ribbon ---------- */
  function rb(cmd, icon, label, extra) { return '<button class="rb" data-cmd="' + cmd + '" ' + (extra || '') + '>' + ic(icon) + '<span>' + label + '</span></button>'; }
  function grp(name, body) { return '<div class="rg"><div class="rg-body">' + body + '</div><div class="rg-name">' + name + '</div></div>'; }
  function fontOpts() { return W.FONTS.map(function (f, i) { return '<option value="' + i + '">' + f[0] + '</option>'; }).join(''); }
  function buildRibbon() {
    var h = '';
    if (E.tab === 'home') {
      h = grp('Text', '<div class="rr"><select id="fmt-font" aria-label="Font"><option value="">Font</option>' + fontOpts() + '</select><input id="fmt-size" type="number" min="8" max="220" aria-label="Font size" placeholder="Size"><button class="rs" data-cmd="fmt:bigger" title="Bigger text">A+</button><button class="rs" data-cmd="fmt:smaller" title="Smaller text">A−</button></div>' +
        '<div class="rr"><button class="rs" data-cmd="fmt:bold" data-act="bold" title="Bold"><b>B</b></button><button class="rs" data-cmd="fmt:italic" data-act="italic" title="Italic"><i>I</i></button><button class="rs" data-cmd="fmt:underline" data-act="underline" title="Underline"><u>U</u></button><span class="sp"></span>' +
        '<button class="rs" data-cmd="fmt:left" data-act="left" title="Align left">' + '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h10M4 18h14"/></svg></button><button class="rs" data-cmd="fmt:center" data-act="center" title="Centre"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M7 12h10M5 18h14"/></svg></button><button class="rs" data-cmd="fmt:right" data-act="right" title="Align right"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M10 12h10M6 18h14"/></svg></button><span class="sp"></span>' +
        '<label class="rs colour" title="Text colour"><span class="ico">A</span><span class="bar" id="bar-text"></span><input type="color" id="fmt-color" aria-label="Text colour"></label><button class="rs wide" data-cmd="fmt:clear">Clear formatting</button></div>') +
        grp('Arrange', rb('arrUp', 'up', '<i id="lb-up">Move up</i>') + rb('arrDown', 'down', '<i id="lb-down">Move down</i>') + rb('arrDup', 'copy', 'Duplicate') + rb('arrDel', 'trash', 'Delete')) +
        grp('Fill and picture', '<label class="rb colour-big" title="Fill colour of the selected box">' + ic('drop') + '<span>Fill colour</span><input type="color" id="fmt-fill" aria-label="Fill colour"></label>' + rb('fillClear', 'close', 'Clear fill') + rb('imgReplace', 'image', 'Replace picture') + rb('imgReset', 'undo', 'Original picture')) +
        grp('Wires', rb('openWires', 'wires', 'Wire this up'));
    } else if (E.tab === 'insert') {
      h = grp('Pages', rb('addpage', 'page', 'New page')) +
        grp('Add a section to this page', W.TYPE_ORDER.map(function (t) { return rb('addsec:' + t, W.TYPES[t].icon, W.TYPES[t].label, 'title="' + esc(W.TYPES[t].desc) + '"'); }).join('')) +
        grp('Inside the selected section', rb('addInside', 'plus', '<i id="lb-inside">Add item</i>')) +
        grp('Site events', rb('events', 'banner', 'Events', 'title="Lock the site, event banners, breach alerts and pop-ups"'));
    } else if (E.tab === 'design') {
      var t = D().theme, fo = W.FONTS.map(function (f) { return '<option value="' + f[0] + '">' + f[0] + '</option>'; }).join('');
      h = grp('Ready-made themes', '<div class="presets in-rib">' + W.THEMES.map(function (p, i) { return '<button class="preset" data-cmd="theme:' + i + '" title="' + esc(p.name) + '"><i style="background:' + p.bg + '"><b style="background:' + p.accent + '"></b></i><span>' + esc(p.name) + '</span></button>'; }).join('') + '</div>') +
        grp('Accent colour', '<div class="rr sw">' + W.ACCENTS.map(function (c) { return '<button class="swatch-btn" data-cmd="accent:' + c + '" style="background:' + c + '" title="' + c + '" aria-label="Accent ' + c + '"></button>'; }).join('') + '<label class="rs colour" title="Pick any colour"><span class="ico">＋</span><span class="bar" style="background:' + t.accent + '"></span><input type="color" id="th-accent" value="' + t.accent + '"></label></div><div class="rr"><span class="cap">Buttons, links and highlights</span></div>') +
        grp('Shape', '<div class="rr"><label class="inl">Corners <input type="range" data-th="radius" min="0" max="32" value="' + t.radius + '"></label></div><div class="rr"><label class="inl">Buttons <input type="range" data-th="btnR" min="0" max="30" value="' + t.btnR + '"></label></div>') +
        grp('Top bar', '<div class="rr"><label class="inl">Height <input type="range" data-th="topH" min="40" max="130" value="' + t.topH + '"></label></div><div class="rr"><label class="inl">Font <select data-th="topFont"><option value="">Body font</option>' + fo + '</select></label></div>') +
        grp('Fonts', '<div class="rr"><label class="inl">Headings <select data-th="fd">' + fo + '</select></label></div><div class="rr"><label class="inl">Body <select data-th="fb">' + fo + '</select></label></div>') +
        grp('Site name', '<div class="rr"><label class="inl">Name <input id="th-brand" type="text" value="' + esc(D().g.brand) + '"></label></div><div class="rr"><label class="inl">Tag <input id="th-tag" type="text" value="' + esc(D().g.tag) + '"></label></div><div class="rr"><label class="inl">Search <input id="th-search" type="text" value="' + esc(D().g.search || 'Search') + '"></label></div>');
    } else {
      h = grp('Add a box', rb('w:popup', 'popup', 'Popup') + rb('w:url', 'globe', 'Web link')) +
        grp('View', rb('w:tidy', 'tidy', 'Tidy up') + rb('w:fit', 'fit', 'Fit all') + rb('w:zin', 'plus', 'Zoom in') + rb('w:zout', 'minus', 'Zoom out')) +
        grp('Selected', rb('w:unwire', 'close', 'Remove wire', 'id="wb-unwire"') + rb('w:show', 'target', 'Show on page', 'id="wb-show"') + rb('w:delnode', 'trash', 'Delete box', 'id="wb-del"'));
    }
    $('#ribbon').innerHTML = h;
    $$('#ribbon select[data-th]').forEach(function (sl) { sl.value = D().theme[sl.getAttribute('data-th')] || ''; });
    $$('.tabs [data-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-tab') === E.tab)); });
    syncRibbon();
  }
  function syncRibbon() {
    var rbn = $('#ribbon'); if (!rbn || !rbn.firstChild) return;
    var el = textEl(), r = E.sel.key && W.resolve(E.sel.key);
    var has = !!el && !el.hasAttribute('data-dbl') || (!!el && true);
    $$('#ribbon .rr button, #ribbon .rr select, #ribbon .rr input').forEach(function (c) { if (E.tab === 'home' && c.closest('.rg') === $('#ribbon .rg')) c.disabled = !el; });
    if (E.tab === 'home') {
      var arr = item() ? 'item' : (sec() ? 'sec' : null);
      $$('[data-cmd^="arr"],#fmt-fill').forEach(function (c) { c.disabled = !arr; });
      $('#lb-up').textContent = arr === 'item' ? 'Move earlier' : 'Move up'; $('#lb-down').textContent = arr === 'item' ? 'Move later' : 'Move down';
      var s = sec(), hasImg = (item() && 'img' in item()) || (s && 'img' in s); $$('[data-cmd="imgReplace"],[data-cmd="imgReset"]').forEach(function (c) { c.disabled = !hasImg; });
      $$('[data-cmd="fillClear"],[data-cmd="openWires"]').forEach(function (c) { c.disabled = !arr; });
      if (el) {
        var cs = getComputedStyle(el), fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
        $('#fmt-font').value = String(W.FONTS.map(function (x) { return x[0]; }).indexOf(fam)).replace('-1', ''); $('#fmt-size').value = Math.round(parseFloat(cs.fontSize));
        var on = function (a, v) { var b = $('[data-act="' + a + '"]'); if (b) b.setAttribute('aria-pressed', String(!!v)); };
        on('bold', parseInt(cs.fontWeight, 10) >= 600); on('italic', cs.fontStyle === 'italic'); on('underline', cs.textDecorationLine.indexOf('underline') >= 0);
        var al = cs.textAlign; if (al === 'start') al = 'left'; if (al === 'end') al = 'right'; ['left', 'center', 'right'].forEach(function (a) { on(a, al === a); });
        var col = rgb2hex(cs.color); $('#fmt-color').value = col; $('#bar-text').style.background = col;
      }
      var fe = item() ? $('#page [data-iid="' + E.sel.iid + '"]') : (sec() ? $('#page [data-sid="' + E.sel.sid + '"]') : null);
      if (fe) { var o = (item() ? item().bg : sec().bg) || rgb2hex(getComputedStyle(fe).backgroundColor); $('#fmt-fill').value = /^#/.test(o) ? o : '#0d1213'; }
    }
    if (E.tab === 'insert') {
      var ss = sec(), nm = ss && W.ITEM_NAME[ss.type]; var b = $('[data-cmd="addInside"]'); if (b) { b.disabled = !nm; $('#lb-inside').textContent = nm ? 'Add ' + nm : 'Add item'; }
    }
    $('#undo-btn').disabled = !W.canUndo(); $('#redo-btn').disabled = !W.canRedo();
    if (E.tab === 'wires' && W.wires) W.wires.syncRibbon();
  }

  /* ---------- left panel: pages and sections ---------- */
  function renderLeft() {
    var p = $('#leftp'), cur = pageId(), h = '<div class="lp-head"><b>Pages</b><button class="pbtn" data-cmd="addpage">' + ic('plus', 16) + 'New page</button></div><div class="lp-list">';
    D().pages.forEach(function (pg) {
      h += '<div class="lp-page' + (pg.id === cur ? ' on' : '') + '" data-pgrow="' + esc(pg.id) + '" draggable="true"><button class="lp-name" data-gopg="' + esc(pg.id) + '">' + esc(pg.title) + '</button>' + (pg.nav ? '' : '<small>hidden</small>') + '</div>';
      if (pg.id === cur) {
        h += '<div class="lp-secs">';
        pg.sections.forEach(function (sid) { var s = D().secs[sid]; if (!s) return; h += '<div class="lp-sec' + (sid === E.sel.sid ? ' on' : '') + '" data-secrow="' + sid + '" draggable="true"><span class="lp-ic">' + ic(W.TYPES[s.type].icon, 18) + '</span><span class="lp-t">' + esc(s.name) + '</span><small>' + W.TYPES[s.type].label + '</small></div>'; });
        h += '<button class="lp-add" data-cmd="addMenuEnd">' + ic('plus', 16) + 'Add a section</button></div>';
      }
    });
    p.innerHTML = h + '</div><p class="lp-tip">Drag a section to reorder it.</p>';
  }
  var drag = null;
  document.addEventListener('dragstart', function (e) {
    var r = e.target.closest && (e.target.closest('[data-secrow]') || e.target.closest('[data-pgrow]')); if (!r) return;
    drag = { sec: r.getAttribute('data-secrow'), pg: r.getAttribute('data-pgrow') }; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', 'x'); } catch (x) {}
  });
  document.addEventListener('dragover', function (e) { if (drag && e.target.closest && (e.target.closest('[data-secrow]') || e.target.closest('[data-pgrow]'))) e.preventDefault(); });
  document.addEventListener('drop', function (e) {
    if (!drag) return; var d = drag; drag = null;
    var r = e.target.closest && (e.target.closest('[data-secrow]') || e.target.closest('[data-pgrow]')); if (!r) return; e.preventDefault();
    if (d.sec && r.getAttribute('data-secrow')) {
      var pg = W.pageOf(d.sec), to = r.getAttribute('data-secrow'); if (to === d.sec) return;
      pg.sections.splice(pg.sections.indexOf(d.sec), 1); pg.sections.splice(pg.sections.indexOf(to), 0, d.sec);
    } else if (d.pg && r.getAttribute('data-pgrow')) {
      var a = D().pages, f = W.page(d.pg), t = W.page(r.getAttribute('data-pgrow')); if (f === t) return; a.splice(a.indexOf(f), 1); a.splice(a.indexOf(t), 0, f);
    } else return;
    redraw(); renderLeft(); W.commit();
  });

  /* ---------- right panel: properties ---------- */
  function reg(o) { pfs.push(o); return pfs.length - 1; }
  function fText(label, get, set, o) {
    o = o || {}; var i = reg({ set: set, o: o });
    return '<label class="pf"><span>' + label + '</span>' + (o.area ? '<textarea rows="' + (o.rows || 4) + '" data-pf="' + i + '">' + esc(get()) + '</textarea>' : '<input type="' + (o.num ? 'number' : 'text') + '" data-pf="' + i + '" value="' + esc(get()) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>') + (o.hint ? '<em>' + o.hint + '</em>' : '') + '</label>';
  }
  function fSel(label, opts, get, set, o) {
    var i = reg({ set: set, o: o || {}, sel: 1 });
    return '<label class="pf"><span>' + label + '</span><select data-pf="' + i + '">' + opts.map(function (a) { return '<option value="' + esc(a[0]) + '"' + (String(a[0]) === String(get()) ? ' selected' : '') + '>' + esc(a[1]) + '</option>'; }).join('') + '</select></label>';
  }
  function fColor(label, get, set, o) {
    var v = get(), i = reg({ set: set, o: o || {}, col: 1 });
    return '<div class="pf"><span>' + label + '</span><div class="pf-row"><input type="color" data-pf="' + i + '" value="' + (/^#[0-9a-f]{6}$/i.test(v) ? v : '#444444') + '"><button class="pbtn" data-pclr="' + i + '">None</button></div></div>';
  }
  function fTog(label, get, set, o) { var i = reg({ set: set, o: o || {}, tog: 1 }); return '<label class="pf tog"><input type="checkbox" data-pf="' + i + '"' + (get() ? ' checked' : '') + '><span>' + label + '</span></label>'; }
  function fBtn(label, fn, icon, cls) { var i = reg({ fn: fn }); return '<button class="pbtn ' + (cls || '') + '" data-pb="' + i + '">' + (icon ? ic(icon, 16) : '') + label + '</button>'; }
  function fLink(key, none, label) {
    var t = W.targets(), cur = D().links[key] || '', i = reg({ o: { canvas: 1, panel: 1 }, set: function (v) { W.ops.setLink(key, v); } }), own = 's:' + key.split('|')[0];
    function opts(a) { return a.filter(function (x) { return x.ref !== own; }).map(function (x) { return '<option value="' + x.ref + '"' + (x.ref === cur ? ' selected' : '') + '>' + esc(x.label) + '</option>'; }).join(''); }
    return '<label class="pf"><span>' + (label || 'When clicked, go to') + '</span><select data-pf="' + i + '" data-link-sel="1"><option value="">' + none + '</option><optgroup label="Pages">' + opts(t.pages) + '</optgroup><optgroup label="Sections">' + opts(t.secs) + '</optgroup>' +
      (t.extras.length ? '<optgroup label="Popups and web links">' + opts(t.extras) + '</optgroup>' : '') + '</select></label>';
  }
  function fRange(label, min, max, get, set, o, unit) {
    var i = reg({ set: function (v) { set(+v); }, o: o || {}, rng: 1 });
    return '<div class="pf"><span>' + label + ' <b class="rv">' + get() + '</b>' + (unit || '') + '</span><input type="range" data-pf="' + i + '" min="' + min + '" max="' + max + '" value="' + get() + '"></div>';
  }
  function pick(t) { E.imgTarget = t; $('#img-file').click(); }
  var CV = { canvas: 1 }, CVL = { canvas: 1, left: 1 }, TH = { theme: 1, canvas: 1 };
  function fontSel(label, key, blank) {
    var t = D().theme;
    return fSel(label, (blank ? [['', blank]] : []).concat(W.FONTS.map(function (f) { return [f[0], f[0]]; })), function () { return t[key]; }, function (v) { t[key] = v; }, TH);
  }
  function topbarProps() {
    var t = D().theme;
    return '<h3 class="pt">Top bar</h3>' + fRange('Height', 40, 130, function () { return t.topH; }, function (v) { t.topH = v; }, TH, ' px') +
      fontSel('Font', 'topFont', 'Same as body text') + fRange('Text size', 10, 22, function () { return t.topSize; }, function (v) { t.topSize = v; }, TH, ' px') +
      fSel('Menu highlight style', [['underline', 'Box with underline'], ['line', 'Underline only'], ['pill', 'Solid pill'], ['plain', 'Just colour']], function () { return t.navStyle; }, function (v) { t.navStyle = v; }, TH) +
      fColor('Bar colour', function () { return t.topColor; }, function (v) { t.topColor = v; }, TH) + fRange('Bar opacity', 0, 100, function () { return t.topOpacity; }, function (v) { t.topOpacity = v; }, TH, ' %') +
      fTog('Stay at the top while scrolling', function () { return t.topSticky !== false; }, function (v) { t.topSticky = v; }, TH) +
      '<p class="hint">Click the logo to change it. Click the site name or a menu word to edit it (double-click a menu word).</p>';
  }
  function footerProps() {
    var g = D().g;
    return '<h3 class="pt">Footer</h3>' + fTog('Show the footer', function () { return !g.footHide; }, function (v) { g.footHide = !v; }, TH) + fColor('Footer colour', function () { return g.footBg || ''; }, function (v) { g.footBg = v; }, TH) +
      '<p class="hint">Click either footer line to edit it. SCP Foundation content is licensed CC BY-SA 3.0, which asks you to keep a credit, so leave the credit line in place.</p>';
  }
  function announceProps() {
    var g = D().g;
    return '<h3 class="pt">Announcement bar</h3>' + fTog('Show an announcement bar at the very top', function () { return !!g.announceOn; }, function (v) { g.announceOn = v; }, { canvas: 1, panel: 1 }) +
      (g.announceOn ? fText('Message', function () { return g.announce; }, function (v) { g.announce = v; }, { area: 1, rows: 2, canvas: 1 }) + fColor('Bar colour', function () { return g.announceBg || ''; }, function (v) { g.announceBg = v; }, CV) + fColor('Text colour', function () { return g.announceFg || ''; }, function (v) { g.announceFg = v; }, CV) + fLink('g|announce', 'Nothing', 'When clicked, go to') : '<p class="hint">Good for events, updates or “server down” notices.</p>');
  }
  function themePanel() {
    var t = D().theme;
    var pre = '<div class="presets">' + W.THEMES.map(function (p, i) { return '<button class="preset" data-cmd="theme:' + i + '" title="' + esc(p.name) + '"><i style="background:' + p.bg + '"><b style="background:' + p.accent + '"></b></i><span>' + esc(p.name) + '</span></button>'; }).join('') + '</div>';
    return '<h3 class="pt">Theme</h3><p class="hint">Pick a ready-made look, then tweak anything below. Changes show instantly.</p>' + pre +
      '<h4 class="ph">Colours</h4>' + fColor('Accent colour (buttons, links, highlights)', function () { return t.accent; }, function (v) { t.accent = v || '#2ee06b'; }, TH) + fColor('Page background', function () { return t.bg; }, function (v) { t.bg = v || '#07090a'; }, TH) +
      fColor('Card and box colour', function () { return t.surface; }, function (v) { t.surface = v; }, TH) + fColor('Text colour', function () { return t.text; }, function (v) { t.text = v; }, TH) + fColor('Quiet text colour', function () { return t.muted; }, function (v) { t.muted = v; }, TH) +
      '<h4 class="ph">Shape</h4>' + fRange('Corner roundness', 0, 32, function () { return t.radius; }, function (v) { t.radius = v; }, TH, ' px') + fRange('Button roundness', 0, 30, function () { return t.btnR; }, function (v) { t.btnR = v; }, TH, ' px') + fRange('Page width', 900, 1500, function () { return t.width; }, function (v) { t.width = v; }, TH, ' px') +
      '<h4 class="ph">Fonts</h4>' + fontSel('Headings', 'fd') + fontSel('Body text', 'fb') +
      '<h4 class="ph">Top bar</h4>' + topbarProps().replace(/<h3 class="pt">Top bar<\/h3>/, '') + '<h4 class="ph">Footer</h4>' + footerProps().replace(/<h3 class="pt">Footer<\/h3>/, '') + '<h4 class="ph">Announcement bar</h4>' + announceProps().replace(/<h3 class="pt">Announcement bar<\/h3>/, '');
  }
  function areaProps(a) { return a === 'logo' ? logoProps() : a === 'topbar' ? topbarProps() : a === 'footer' ? footerProps() : announceProps(); }
  function areaOf() {
    var k = E.sel.key || '', o = E.sel.obj;
    if (o === 'logo') return 'logo'; if (o === 'topbar' || /^(g:brand|g:tag|pg:)/.test(k)) return 'topbar';
    if (o === 'footer' || /^g:(foot|credit)/.test(k)) return 'footer'; if (o === 'announce' || k === 'g:announce') return 'announce'; return null;
  }
  function imgBlock(s) {
    return '<div class="pf"><span>Picture</span><div class="pf-row">' + fBtn('Replace', function () { pick('sec'); }, 'image') + fBtn('Remove', function () { s.img = ''; changed(CV); }, 'trash') + '</div></div>' + fText('Picture description (for screen readers)', function () { return s.alt; }, function (v) { s.alt = v; }, CV);
  }
  function secProps(s) {
    var h = fText('Section name', function () { return s.name; }, function (v) { s.name = v; }, { left: 1 });
    var t = s.type;
    if (t === 'hero') h += imgBlock(s) + fSel('Height', [[160, 'Short'], [300, 'Medium'], [440, 'Tall']], function () { return s.hgt; }, function (v) { s.hgt = +v; }, CV) + fText('Intro text', function () { return s.lede; }, function (v) { s.lede = v; }, { area: 1, canvas: 1, rows: 3 }) + fText('“Last updated” line', function () { return s.upd; }, function (v) { s.upd = v; }, CV) + '<div class="pf-row">' + fBtn('Add a stat', function () { W.ops.addItem(s.id); changed(CV); }, 'plus') + '</div>';
    if (t === 'title') h += fSel('Size', [['page', 'Big page title'], ['section', 'Smaller section heading']], function () { return s.size; }, function (v) { s.size = v; }, { canvas: 1, panel: 1 }) + fText('Description', function () { return s.p; }, function (v) { s.p = v; }, { area: 1, canvas: 1, rows: 2 }) + (s.size === 'section' ? fText('Link text on the right', function () { return s.link; }, function (v) { s.link = v; }, { canvas: 1, ph: 'e.g. See all' }) : '');
    if (t === 'text') h += fText('Heading', function () { return s.h; }, function (v) { s.h = v; }, CV) + fSel('Alignment', [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']], function () { return s.align || 'left'; }, function (v) { s.align = v; }, CV);
    if (t === 'cards') h += fTog('Show filter buttons (by tag)', function () { return s.filter; }, function (v) { s.filter = v; }, CV) + fSel('Card size', [[200, 'Small'], [260, 'Medium'], [340, 'Large'], [480, 'Extra large']], function () { return s.minw; }, function (v) { s.minw = +v; }, CV) + '<div class="pf-row">' + fBtn('Add a card', function () { var it = W.ops.addItem(s.id); changed(CV); select(s.id, it.id); }, 'plus') + '</div>';
    if (t === 'table') h += '<div class="pf-row">' + fBtn('Add a row', function () { W.ops.addItem(s.id); changed(CV); }, 'plus') + fBtn('Add a column', function () { addCol(s); }, 'plus') + '</div>';
    if (t === 'faq' || t === 'news') h += '<div class="pf-row">' + fBtn('Add ' + W.ITEM_NAME[t], function () { W.ops.addItem(s.id); changed(CV); }, 'plus') + '</div>';
    if (t === 'banner') h += imgBlock(s) + fTog('Show the dot next to the label', function () { return !s.dotOff; }, function (v) { s.dotOff = !v; }, CV) + fColor('Dot colour', function () { return s.dotColor || ''; }, function (v) { s.dotColor = v; }, CV) + fSel('Colour', [['red', 'Red alert'], ['green', 'Green']], function () { return s.tone; }, function (v) { s.tone = v; }, CV) + fText('Small label', function () { return s.status; }, function (v) { s.status = v; }, CV) + fText('Text', function () { return s.p; }, function (v) { s.p = v; }, { area: 1, canvas: 1, rows: 3 }) + fText('Button text', function () { return s.btn; }, function (v) { s.btn = v; }, CV);
    if (t === 'picture') h += imgBlock(s) + fSel('Width', [['med', 'Medium'], ['wide', 'Wide'], ['full', 'Full width']], function () { return s.w; }, function (v) { s.w = v; }, CV) + fText('Caption', function () { return s.caption; }, function (v) { s.caption = v; }, CV);
    if (t === 'button') h += fText('Button text', function () { return s.label; }, function (v) { s.label = v; }, CV) + fSel('Style', [['filled', 'Filled'], ['outline', 'Outline']], function () { return s.look; }, function (v) { s.look = v; }, CV) + fSel('Alignment', [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']], function () { return s.align; }, function (v) { s.align = v; }, CV);
    if (t === 'gallery') h += fSel('Picture size', [[200, 'Small'], [280, 'Medium'], [380, 'Large']], function () { return s.minw; }, function (v) { s.minw = +v; }, CV) + '<div class="pf-row">' + fBtn('Add a picture', function () { var it = W.ops.addItem(s.id); changed(CV); select(s.id, it.id); pick('item'); }, 'plus') + '</div>';
    if (t === 'embed') h += fText('Video or web address', function () { return s.url; }, function (v) { s.url = v; }, { canvas: 1, ph: 'https://www.youtube.com/watch?v=…', hint: 'YouTube links work. Other sites must start with https:// and allow embedding.' }) + fSel('Shape', [['16:9', 'Wide (16:9)'], ['4:3', 'Classic (4:3)'], ['1:1', 'Square']], function () { return s.ratio; }, function (v) { s.ratio = v; }, CV) + fText('Description (for screen readers)', function () { return s.title; }, function (v) { s.title = v; }, {});
    if (t === 'links') h += fSel('Button style', [['filled', 'Filled'], ['outline', 'Outline']], function () { return s.look; }, function (v) { s.look = v; }, CV) + fSel('Alignment', [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']], function () { return s.align; }, function (v) { s.align = v; }, CV) + '<div class="pf-row">' + fBtn('Add a button', function () { var it = W.ops.addItem(s.id); changed(CV); select(s.id, it.id); }, 'plus') + '</div>';
    if (['hero', 'banner', 'picture', 'spacer', 'divider', 'embed'].indexOf(t) < 0) h += '<div class="pf"><span>Background picture</span><div class="pf-row">' + fBtn('Replace', function () { pick('bg'); }, 'image') + (s.bgImg ? fBtn('Remove', function () { s.bgImg = ''; changed(CV); renderProps(); }, 'trash') : '') + '</div></div>' + (s.bgImg ? fRange('Darken picture', 0, 90, function () { return s.bgDim == null ? 55 : s.bgDim; }, function (v) { s.bgDim = v; }, CV, ' %') : '');
    if (t === 'spacer') h += fText('Height (pixels)', function () { return s.h; }, function (v) { s.h = +v || 0; }, { num: 1, canvas: 1 });
    if (t !== 'spacer' && t !== 'divider') h += fColor('Background colour', function () { return s.bg; }, function (v) { s.bg = v; }, CV);
    h += fText('Space above (pixels)', function () { return s.padT == null ? '' : s.padT; }, function (v) { s.padT = v === '' ? null : +v; }, { num: 1, canvas: 1, ph: 'Automatic' }) + fText('Space below (pixels)', function () { return s.padB == null ? '' : s.padB; }, function (v) { s.padB = v === '' ? null : +v; }, { num: 1, canvas: 1, ph: 'Automatic' });
    var outs = W.outputs(s);
    if (outs.length && t !== 'cards' && t !== 'links') h += '<h4 class="ph">Wires</h4>' + fLink(s.id + '|_', 'Nothing') + '<div class="pf-row">' + fBtn('Open Wires', function () { goWires('s:' + s.id); }, 'wires') + '</div>';
    if (t === 'cards' || t === 'links') h += '<h4 class="ph">Wires</h4><p class="hint">Click a ' + (t === 'cards' ? 'card' : 'button') + ', then choose where it goes. Or use the Wires tab.</p><div class="pf-row">' + fBtn('Open Wires', function () { goWires('s:' + s.id); }, 'wires') + '</div>';
    return h + '<h4 class="ph">Section</h4><div class="pf-row wrap">' + fBtn('Move up', function () { cmd('secUp'); }, 'up') + fBtn('Move down', function () { cmd('secDown'); }, 'down') + fBtn('Duplicate', function () { cmd('secDup'); }, 'copy') + fBtn('Delete', function () { cmd('secDel'); }, 'trash', 'danger') + '</div>';
  }
  function itemProps(s, it) {
    var h = '', t = s.type;
    if (t === 'cards') {
      h += fText('Tag (small label at the top)', function () { return it.tag; }, function (v) { it.tag = v; }, { canvas: 1, ph: 'e.g. Keter' }) + (it.tag ? fColor('Tag colour', function () { return it.tagColor; }, function (v) { it.tagColor = v || '#2ee06b'; }, CV) : '') +
        fColor('Colour stripe on top', function () { return it.swatch; }, function (v) { it.swatch = v; }, CV) + fColor('Card fill', function () { return it.bg; }, function (v) { it.bg = v; }, CV) +
        fText('Subtitle', function () { return it.sub; }, function (v) { it.sub = v; }, CV) + fText('Small line at the bottom', function () { return it.meta; }, function (v) { it.meta = v; }, CV) +
        fText('Popup text', function () { return it.details; }, function (v) { it.details = v; }, { area: 1, canvas: 1, rows: 4, hint: 'Shown when a visitor clicks the card (if it is not wired somewhere else).' }) +
        fText('Popup tips (one per line)', function () { return (it.tips || []).join('\n'); }, function (v) { it.tips = v.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }, { area: 1, rows: 3 }) +
        '<h4 class="ph">Wires</h4>' + fLink(s.id + '|' + it.id, 'Nothing (open its popup)') + '<div class="pf-row">' + fBtn('Open Wires', function () { goWires('s:' + s.id); }, 'wires') + '</div>';
      h = fPicBlock(s, it, 'Card picture (shown on top)') + h;
    } else if (t === 'gallery') h += fPicBlock(s, it, 'Picture') + fText('Picture description (for screen readers)', function () { return it.alt; }, function (v) { it.alt = v; }, CV);
    else if (t === 'links') h += fText('Web address', function () { return it.url; }, function (v) { it.url = v; }, { canvas: 1, ph: 'https://discord.gg/…', hint: 'Opens in a new tab. Or leave this empty and use a wire.' }) + '<h4 class="ph">Wires</h4>' + fLink(s.id + '|' + it.id, 'Nothing (use the web address)') + '<div class="pf-row">' + fBtn('Open Wires', function () { goWires('s:' + s.id); }, 'wires') + '</div>';
    else h += '<p class="hint">Click the text on the page to change it.</p>';
    if (t === 'table') { var key = E.sel.key && E.sel.key.split('|'), cid = key && key.length === 3 ? key[2] : null, col = cid && s.cols.filter(function (c) { return c.id === cid; })[0]; if (col) h += '<h4 class="ph">Column “' + esc(col.label) + '”</h4>' + fTog('Code style (green, monospace)', function () { return col.mono; }, function (v) { col.mono = v; }, CV) + '<div class="pf-row wrap">' + fBtn('Add column', function () { addCol(s); }, 'plus') + (s.cols.length > 1 ? fBtn('Remove column', function () { delCol(s, col); }, 'trash', 'danger') : '') + '</div>'; }
    var nm = W.ITEM_NAME[t];
    return h + '<h4 class="ph">This ' + nm + '</h4><div class="pf-row wrap">' + fBtn('Earlier', function () { cmd('itemUp'); }, 'left') + fBtn('Later', function () { cmd('itemDown'); }, 'right') + fBtn('Duplicate', function () { cmd('itemDup'); }, 'copy') + fBtn('Delete', function () { cmd('itemDel'); }, 'trash', 'danger') + '</div>';
  }
  function logoProps() {
    var g = D().g;
    return '<h3 class="pt">Logo</h3><div class="pf"><span>Picture</span><div class="pf-row">' + fBtn('Replace logo', function () { pick('logo'); }, 'image') + fBtn('Original', function () { g.logoImg = ''; changed(CV); renderProps(); }, 'undo') + '</div></div>' +
      fTog('Show the logo', function () { return !g.logoHide; }, function (v) { g.logoHide = !v; }, CV) + fText('Size (pixels)', function () { return g.logoSize || 34; }, function (v) { g.logoSize = Math.max(12, Math.min(200, +v || 34)); }, { num: 1, canvas: 1 }) +
      (g.logoImg ? '' : fColor('Original logo colour', function () { return g.logoColor || ''; }, function (v) { g.logoColor = v; }, CV));
  }
  function dotProps(s) {
    return fTog('Show the dot', function () { return !s.dotOff; }, function (v) { s.dotOff = !v; }, CV) + fColor('Dot colour', function () { return s.dotColor || ''; }, function (v) { s.dotColor = v; }, CV) + '<p class="hint">“None” goes back to the banner colour.</p>';
  }
  function fPicBlock(s, it, label) { return '<div class="pf"><span>' + label + '</span><div class="pf-row">' + fBtn('Replace', function () { pick('item'); }, 'image') + (it.img ? fBtn('Remove', function () { it.img = ''; changed(CV); renderProps(); }, 'trash') : '') + '</div></div>'; }
  function addCol(s) { var c = { id: W.uid('c'), label: 'Column ' + (s.cols.length + 1) }; s.cols.push(c); s.items.forEach(function (r) { r[c.id] = ''; }); changed(CV); renderProps(); }
  function delCol(s, col) { s.cols = s.cols.filter(function (c) { return c !== col; }); s.items.forEach(function (r) { delete r[col.id]; }); E.sel.key = null; changed(CV); afterSel(); }
  function pageProps() {
    var p = W.page(pageId());
    return '<h3 class="pt">Page settings</h3><p class="hint">Click any text, card or section on the page to edit it. Use “Add a section” to build the page.</p>' +
      fText('Page name', function () { return p.title; }, function (v) { p.title = v || 'Untitled'; }, { canvas: 1, left: 1 }) + fTog('Show in the bottom menu', function () { return p.nav; }, function (v) { p.nav = v; }, { canvas: 1, left: 1 }) +
      '<div class="pf-row wrap">' + fBtn('Move earlier', function () { if (W.ops.movePage(p.id, -1)) { changed({ canvas: 1, left: 1 }); } }, 'left') + fBtn('Move later', function () { if (W.ops.movePage(p.id, 1)) { changed({ canvas: 1, left: 1 }); } }, 'right') + fBtn('Duplicate page', function () { var n = W.ops.dupPage(p.id); changed({ left: 1 }); location.hash = n.id; toast('Page duplicated.'); }, 'copy') +
      fBtn('Delete page', function () { var snap = JSON.stringify(D()); if (W.ops.delPage(p.id)) { changed({}); location.hash = D().pages[0].id; renderLeft(); toast('Page deleted.', 'Undo', function () { W.undo(); }); } else toast('You need at least one page.'); }, 'trash', 'danger') + '</div>';
  }
  function renderProps() {
    pfs = []; var p = $('#rightp'), s = sec(), it = item(), h = '';
    if (E.view === 'wires') { p.innerHTML = W.wires ? W.wires.inspector(reg, fText, fLink, fBtn, esc) : ''; return; }
    var area = !s && areaOf();
    if (area) { p.innerHTML = '<div class="crumbs"><button data-selpage>Page</button><span>›</span><button class="on">' + { logo: 'Logo', topbar: 'Top bar', footer: 'Footer', announce: 'Announcement bar' }[area] + '</button></div>' + (E.sel.key ? '<p class="tip">Text selected. Use the <b>Home</b> tab to change its font, size and colour.</p>' : '') + areaProps(area); return; }
    if (E.sel.obj === 'dot' && s) { p.innerHTML = '<div class="crumbs"><button data-selpage>Page</button><span>›</span><button data-selsec>' + esc(s.name) + '</button><span>›</span><button class="on">dot</button></div><h3 class="pt">Dot</h3>' + dotProps(s); return; }
    if (!s) { p.innerHTML = E.tab === 'design' ? themePanel() : pageProps(); return; }
    var cr = '<div class="crumbs"><button data-selpage>Page</button><span>›</span><button data-selsec' + (!it && !E.sel.key ? ' class="on"' : '') + '>' + esc(s.name) + '</button>';
    if (it) cr += '<span>›</span><button data-selitem' + (!E.sel.key ? ' class="on"' : '') + '>' + W.ITEM_NAME[s.type] + '</button>';
    if (E.sel.key) cr += '<span>›</span><button class="on">text</button>'; cr += '</div>';
    if (E.sel.key) h += '<p class="tip">Text selected. Use the <b>Home</b> tab to change its font, size and colour.</p>';
    p.innerHTML = cr + (it ? itemProps(s, it) : secProps(s));
  }
  $('#rightp').addEventListener('input', function (e) { var el = e.target, i = el.getAttribute('data-pf'); if (i == null) return; var sp = pfs[+i]; if (!sp || el.type === 'checkbox' || el.tagName === 'SELECT') return; if (sp.rng) { var rv = el.closest('.pf').querySelector('.rv'); if (rv) rv.textContent = el.value; } sp.set(el.value, el); changedSoon(sp.o); });
  $('#rightp').addEventListener('change', function (e) {
    var el = e.target, i = el.getAttribute('data-pf'); if (i == null) return; var sp = pfs[+i]; if (!sp) return;
    sp.set(el.type === 'checkbox' ? el.checked : el.value, el); changed(sp.o); syncRibbon(); positionTools();
  });
  $('#rightp').addEventListener('click', function (e) {
    var t = e.target, b;
    if ((b = t.closest('[data-pb]'))) { pfs[+b.getAttribute('data-pb')].fn(); return; }
    if ((b = t.closest('[data-pclr]'))) { var sp = pfs[+b.getAttribute('data-pclr')]; sp.set('', null); changed(sp.o); renderProps(); return; }
    if (t.closest('[data-selpage]')) return select(null); if (t.closest('[data-selsec]')) return select(E.sel.sid);
    if (t.closest('[data-selitem]')) return select(E.sel.sid, E.sel.iid);
    if (t.closest('[data-cmd]')) cmd(t.closest('[data-cmd]').getAttribute('data-cmd'));
  });

  /* ---------- commands ---------- */
  function goWires(node) { E.focusNode = node; setTab('wires'); }
  W.goWires = goWires;
  function tgt() { return item() ? 'item' : (sec() ? 'sec' : null); }
  function cmd(c) {
    var s = sec(), it = item(), fm;
    if (c.indexOf('w:') === 0) return W.wires && W.wires.cmd(c.slice(2));
    if (c.indexOf('fmt:') === 0) {
      var a = c.slice(4), el = textEl(); if (!el) return; var cs = getComputedStyle(el), fs = Math.round(parseFloat(cs.fontSize));
      if (a === 'clear') { var r = W.resolve(E.sel.key); delete r.holder[r.key]; paint(el, null); changed(); syncRibbon(); return; }
      if (a === 'bold') return patch({ b: !(parseInt(cs.fontWeight, 10) >= 600) }); if (a === 'italic') return patch({ i: cs.fontStyle !== 'italic' });
      if (a === 'underline') return patch({ u: cs.textDecorationLine.indexOf('underline') < 0 });
      if (a === 'bigger') return patch({ fs: Math.min(220, fs + 2) }); if (a === 'smaller') return patch({ fs: Math.max(8, fs - 2) });
      return patch({ al: a });
    }
    if (c.indexOf('addsec:') === 0) return addSection(c.slice(7));
    if (c.indexOf('theme:') === 0) { var p = W.THEMES[+c.slice(6)]; Object.assign(D().theme, { accent: p.accent, bg: p.bg, surface: p.surface, text: p.text, muted: p.muted }); W.applyTheme(); W.commit(); buildRibbon(); renderProps(); positionTools(); return; }
    if (c.indexOf('accent:') === 0) { D().theme.accent = c.slice(7); W.applyTheme(); W.commit(); buildRibbon(); return; }
    switch (c) {
      case 'undo': if (!W.undo()) toast('Nothing to undo.'); return;
      case 'redo': if (!W.redo()) toast('Nothing to redo.'); return;
      case 'preview': return setPreview(!W.mode.preview);
      case 'publish': return W.publish.button();
      case 'exit': return exitEdit();
      case 'drawer-left': document.body.classList.toggle('drawer-left'); document.body.classList.remove('drawer-right'); return;
      case 'drawer-right': document.body.classList.toggle('drawer-right'); document.body.classList.remove('drawer-left'); return;
      case 'addpage': { var n = W.ops.addPage('New page'); changed({}); location.hash = n.id; toast('Page added. Rename it in the Properties panel.'); return; }
      case 'addMenuEnd': return openAddMenu(W.page(pageId()).sections.length, $('.lp-add'));
      case 'addInside': if (s && W.ITEM_NAME[s.type]) { var ni = W.ops.addItem(s.id); changed(CV); select(s.id, ni.id); if (s.type === 'gallery') pick('item'); } return;
      case 'selSec': return select(E.sel.sid);
      case 'events': if (W.events) W.events.open(); return;
      case 'openWires': return goWires(s ? 's:' + s.id : null);
      case 'arrUp': return cmd(tgt() === 'item' ? 'itemUp' : 'secUp'); case 'arrDown': return cmd(tgt() === 'item' ? 'itemDown' : 'secDown');
      case 'arrDup': return cmd(tgt() === 'item' ? 'itemDup' : 'secDup'); case 'arrDel': return cmd(tgt() === 'item' ? 'itemDel' : 'secDel');
      case 'secUp': case 'secDown': if (s && W.ops.moveSection(s.id, c === 'secUp' ? -1 : 1)) { changed(CVL); afterSel(); scrollTo(s.id); } return;
      case 'secDup': if (s) { var d = W.ops.dupSection(s.id); changed(CVL); select(d.id); scrollTo(d.id); } return;
      case 'secDel': if (s) { W.ops.delSection(s.id); select(null); redraw(); renderLeft(); W.commit(); toast('Section deleted.', 'Undo', function () { W.undo(); }); } return;
      case 'itemUp': case 'itemDown': if (s && it && W.ops.moveItem(s.id, it.id, c === 'itemUp' ? -1 : 1)) { changed(CV); afterSel(); } return;
      case 'itemDup': if (s && it) { var di = W.ops.dupItem(s.id, it.id); changed(CV); select(s.id, di.id); } return;
      case 'itemDel': if (s && it) { W.ops.delItem(s.id, it.id); select(s.id); redraw(); W.commit(); toast('Deleted.', 'Undo', function () { W.undo(); }); } return;
      case 'fillClear': if (it) it.bg = ''; else if (s) s.bg = ''; changed(CV); syncRibbon(); renderProps(); return;
      case 'imgReplace': if (it && 'img' in it) pick('item'); else if (s && 'img' in s) pick('sec'); return;
      case 'imgReset': if (it && 'img' in it) { it.img = ''; changed(CV); } else if (s && 'img' in s) { s.img = s.type === 'hero' ? 'img/hero.jpg' : (s.type === 'banner' ? 'img/breach.jpg' : ''); changed(CV); } return;
      case 'bgReset': D().theme.bg = '#07090a'; W.applyTheme(); W.commit(); buildRibbon(); return;
    }
  }
  function scrollTo(sid) { var el = $('#page [data-sid="' + sid + '"]'); if (el) { var top = el.getBoundingClientRect().top + window.scrollY - rib() - 90; window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); } }
  function addSection(type, idx) {
    var pid = pageId(), p = W.page(pid);
    if (idx == null) { var cur = E.sel.sid ? p.sections.indexOf(E.sel.sid) : -1; idx = cur >= 0 ? cur + 1 : p.sections.length; }
    var s = W.ops.addSection(type, pid, idx); changed(CVL); select(s.id); setTimeout(function () { scrollTo(s.id); }, 30); closeAddMenu();
  }
  function openAddMenu(idx, anchor) {
    var m = $('#addmenu'); m.innerHTML = '<div class="am-head"><b>Add a section</b><button data-amclose aria-label="Close">' + ic('close', 18) + '</button></div><div class="am-grid">' +
      W.TYPE_ORDER.map(function (t) { return '<button data-am="' + t + '">' + ic(W.TYPES[t].icon, 26) + '<b>' + W.TYPES[t].label + '</b><small>' + W.TYPES[t].desc + '</small></button>'; }).join('') + '</div>';
    m.hidden = false; m.setAttribute('data-idx', idx);
    var r = anchor ? anchor.getBoundingClientRect() : { left: 100, bottom: 200, top: 200 }, w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + 'px'; m.style.top = Math.max(rib() + 8, Math.min(r.bottom + 6, window.innerHeight - h - 8)) + 'px';
  }
  function closeAddMenu() { $('#addmenu').hidden = true; }
  $('#addmenu').addEventListener('click', function (e) { var b = e.target.closest('[data-am]'); if (b) return addSection(b.getAttribute('data-am'), +$('#addmenu').getAttribute('data-idx')); if (e.target.closest('[data-amclose]')) closeAddMenu(); });

  /* ---------- tabs, preview, publish, file menu ---------- */
  function setTab(t) {
    E.tab = t; var toWires = t === 'wires'; if (t === 'design') { E.sel = { sid: null, iid: null, key: null, obj: null }; applySel(); positionTools(); }
    if (toWires !== (E.view === 'wires')) { E.view = toWires ? 'wires' : 'page'; document.body.classList.toggle('view-wires', toWires); $('#wires').hidden = !toWires; if (toWires && W.wires) W.wires.show(); positionTools(); }
    buildRibbon(); renderProps(); syncLayout();
  }
  function setPreview(on) {
    W.mode.preview = on; document.body.classList.toggle('previewing', on); var bar = $('#prevbar');
    if (on) {
      if (E.view === 'wires') { $('#wires').hidden = true; }
      if (!bar) { bar = document.createElement('div'); bar.id = 'prevbar'; document.body.appendChild(bar); }
      bar.innerHTML = '<span>Preview: click around like a visitor. Your wires work here.</span><button class="tb-btn primary" id="prev-back">' + ic('left', 16) + ' Back to editing</button>'; bar.hidden = false;
      $('#prev-back').onclick = function () { setPreview(false); };
    } else { if (bar) bar.hidden = true; if (E.view === 'wires') { $('#wires').hidden = false; W.wires.show(); } }
    W.render(); applySel(); positionTools(); syncLayout(); $('#preview-btn').innerHTML = ic(on ? 'stop' : 'play', 18) + (on ? 'Stop preview' : 'Preview');
  }
  function syncLayout() {
    var on = W.isEditing(), rh = rib(); document.documentElement.style.setProperty('--rib-h', rh + 'px');
    ['leftp', 'rightp'].forEach(function (id) { $('#' + id).hidden = !on; });
    $('#leftp').hidden = !on || E.view === 'wires'; document.body.classList.toggle('narrow', !wide());
  }
  function openPublish() { W.publish.openDialog(); }
  function fileMenu() {
    var m = $('#addmenu'), r = $('#file-btn').getBoundingClientRect();
    m.innerHTML = '<div class="fm"><button data-fm="pub">Update settings and options…</button>' + (W.published() ? '<button data-fm="discard">Throw away my unpublished changes</button>' : '') + '<button data-fm="settings">Site settings (Discord login)…</button><button data-fm="reset">Start over from data.js</button></div>';
    m.hidden = false; m.style.left = r.left + 'px'; m.style.top = r.bottom + 6 + 'px';
  }
  document.addEventListener('click', function (e) {
    var m = $('#addmenu'); if (!m.hidden && !e.target.closest('#addmenu') && !e.target.closest('#file-btn') && !e.target.closest('.addbar') && !e.target.closest('.lp-add') && !e.target.closest('[data-cmd="addMenuEnd"]')) closeAddMenu();
    var f = e.target.closest('[data-fm]'); if (!f) return; var k = f.getAttribute('data-fm'); closeAddMenu();
    if (k === 'pub') openPublish();
    if (k === 'settings') openSettings();
    if (k === 'discard' && confirm('Throw away everything you changed since the last published version?')) { W.discardDraft(); location.reload(); }
    if (k === 'reset' && confirm('Start over from data.js? This replaces ALL your edits in this browser (you can Undo).')) { W.resetAll(); toast('Started over.', 'Undo', function () { W.undo(); }); }
  });

  function openSettings() {
    var c = D().settings.discord, d = $('#set-dlg'), me = W.user;
    $('#set-body').innerHTML = '<button class="close" id="set-close">Close</button><h3>Site settings</h3>' +
      '<h4 class="ph">Log in with Discord</h4><p class="meta">Visitors press <b>Log in with Discord</b> and approve a read-only connection that lets the site see their Discord username. Anyone whose username is on the list below gets an <b>Edit site</b> button, no code needed.</p>' +
      '<ol class="steps small"><li>Open <b>discord.com/developers/applications</b> and create an application.</li><li>Under <b>OAuth2</b>, add this exact redirect address:<br><code id="set-redir"></code></li><li>Copy the application\'s <b>Client ID</b> into the box below.</li></ol>' +
      '<label class="pf"><span>Client ID</span><input type="text" id="set-cid" value="' + esc(c.clientId) + '" placeholder="e.g. 123456789012345678"></label>' +
      '<label class="pf"><span>Mods: Discord usernames (one per line)</span><textarea id="set-ids" rows="4" placeholder="e.g. coolmod123">' + esc((c.modIds || []).join('\n')) + '</textarea></label>' +
      (me ? '<p class="meta">You are logged in as <b>' + esc(me.name) + '</b> (username <b>' + esc(me.username || me.id) + '</b>). <button class="pbtn" id="set-addme">Add me as a mod</button></p>' : '') +
      '<label class="pf tog"><input type="checkbox" id="set-code"' + (c.allowCode ? ' checked' : '') + '><span>Also allow the mod code (from data.js)</span></label>' +
      '<p class="meta">Heads up: this decides who sees the Edit button in the browser. Your changes still only reach visitors when you publish them, so a stranger cannot change your site.</p>';
    $('#set-redir').textContent = W.account.redirectUri();
    var save = function () { c.clientId = $('#set-cid').value.trim(); c.modIds = $('#set-ids').value.split(/[\s,]+/).map(function (x) { return x.trim(); }).filter(Boolean); c.allowCode = $('#set-code').checked; W.commit(); };
    ['set-cid', 'set-ids', 'set-code'].forEach(function (id) { $('#' + id).addEventListener('input', save); $('#' + id).addEventListener('change', save); });
    var am = $('#set-addme'); if (am) am.onclick = function () { var l = $('#set-ids').value.trim(); var nm = me.username || String(me.id); if ((l.split(/\s+/)).indexOf(nm) < 0) $('#set-ids').value = (l ? l + '\n' : '') + nm; save(); };
    $('#set-close').onclick = function () { d.close(); };
    if (!d.open) d.showModal();
  }
  $('#set-dlg').addEventListener('click', function (e) { if (e.target === $('#set-dlg')) $('#set-dlg').close(); });
  $('#set-dlg').addEventListener('close', function () { W.render(); });

  /* ---------- enter / exit ---------- */
  function enterEdit() {
    W.mode.edit = true; W.mode.preview = false; document.body.classList.add('editing'); $('#editui').hidden = false;
    $('#undo-btn').innerHTML = ic('undo', 18) + 'Undo'; $('#redo-btn').innerHTML = ic('redo', 18) + 'Redo'; $('#preview-btn').innerHTML = ic('play', 18) + 'Preview'; $('#publish-btn').innerHTML = ic('save', 18) + 'Update site';
    E.view = 'page'; E.tab = 'home'; E.sel = { sid: null, iid: null, key: null }; buildRibbon(); W.render(); syncLayout(); select(null);
    if (W.hasDraft) { toast('Showing your unpublished changes from this browser.'); W.hasDraft = false; }
  }
  W.enterEdit = function () { if (!W.mode.edit) enterEdit(); };
  W.openSettings = function () { openSettings(); };
  function exitEdit() {
    W.flush(); W.mode.edit = false; W.mode.preview = false; document.body.classList.remove('editing', 'previewing', 'view-wires', 'drawer-left', 'drawer-right', 'focus');
    $('#editui').hidden = true; ['leftp', 'rightp', 'seltools', 'addmenu', 'wires'].forEach(function (i) { $('#' + i).hidden = true; }); var pb = $('#prevbar'); if (pb) pb.hidden = true;
    E.view = 'page'; E.sel = { sid: null, iid: null, key: null }; document.documentElement.style.setProperty('--rib-h', '0px'); W.render();
  }
  document.addEventListener('click', function (e) { if (e.target.closest('#mod-open')) { if (W.mode.edit) return; $('#mod-err').hidden = true; $('#mod-input').value = ''; $('#mod-dlg').showModal(); $('#mod-input').focus(); } });
  $('#mod-form').addEventListener('submit', function (e) { e.preventDefault(); if ($('#mod-input').value === String(window.SITE.modCode)) { $('#mod-dlg').close(); enterEdit(); if (!D().settings.discord.clientId) setTimeout(openSettings, 250); } else { $('#mod-err').hidden = false; $('#mod-input').select(); } });
  $('#mod-cancel').addEventListener('click', function () { $('#mod-dlg').close(); });
  $('#mod-dlg').addEventListener('click', function (e) { if (e.target === $('#mod-dlg')) $('#mod-dlg').close(); });
  $('#pub-dlg').addEventListener('click', function (e) { if (e.target === $('#pub-dlg')) $('#pub-dlg').close(); });
  $('#file-btn').addEventListener('click', fileMenu);

  /* ---------- clicks on the ribbon, tabs, tools ---------- */
  ['#editui', '#seltools', '#leftp'].forEach(function (sel) {
    $(sel).addEventListener('click', function (e) {
      var tb = e.target.closest('[data-tab]'); if (tb) return setTab(tb.getAttribute('data-tab'));
      var g = e.target.closest('[data-gopg]'); if (g) { var id = g.getAttribute('data-gopg'); if (id === pageId()) select(null); else location.hash = id; return; }
      var sr = e.target.closest('[data-secrow]'); if (sr) { select(sr.getAttribute('data-secrow')); scrollTo(sr.getAttribute('data-secrow')); return; }
      var c = e.target.closest('[data-cmd]'); if (c && !c.disabled) cmd(c.getAttribute('data-cmd'));
    });
  });
  $('#editui').addEventListener('mousedown', function (e) { if (!e.target.closest('select,input,button.rs.colour,label')) { if (e.target.closest('button')) e.preventDefault(); } });
  function thRibbon(e) {
    var t = e.target, k = t.getAttribute && t.getAttribute('data-th'); if (!k) return false;
    D().theme[k] = t.type === 'range' ? +t.value : t.value; W.applyTheme(); if (e.type === 'change') W.commit(); else changedSoon(); positionTools(); return true;
  }
  $('#ribbon').addEventListener('change', function (e) {
    if (thRibbon(e)) return; var t = e.target, id = t.id;
    if (id === 'fmt-font' && t.value !== '') patch({ ff: W.FONTS[+t.value][1] });
    else if (id === 'fmt-size') { var n = Math.round(+t.value); if (n >= 8 && n <= 220) patch({ fs: n }); else syncRibbon(); }
    else if (id === 'th-brand') { D().g.brand = t.value; redraw(); W.commit(); } else if (id === 'th-search') { D().g.search = t.value; redraw(); W.commit(); } else if (id === 'th-tag') { D().g.tag = t.value; redraw(); W.commit(); }
  });
  $('#ribbon').addEventListener('input', function (e) {
    if (thRibbon(e)) return; var t = e.target, id = t.id, v = t.value;
    if (id === 'fmt-color') { var r = W.resolve(E.sel.key), el = textEl(); if (r && el) { r.holder[r.key] = Object.assign({}, r.holder[r.key], { c: v }); if (el.classList.contains('tag')) { var it = item(); if (it) it.tagColor = v; } el.style.color = v; $('#bar-text').style.background = v; changedSoon(); } }
    else if (id === 'fmt-fill') { var tg = item() || sec(); if (tg) { tg.bg = v; var fe = item() ? $('#page [data-iid="' + E.sel.iid + '"]') : $('#page [data-sid="' + E.sel.sid + '"]'); if (fe) fe.style.background = v; changedSoon(); } }
    else if (id === 'th-accent') { D().theme.accent = v; W.applyTheme(); changedSoon(); }
  });

  /* ---------- the page itself ---------- */
  var site = $('#site');
  site.addEventListener('click', function (e) {
    if (!W.isEditing()) return; var t = e.target;
    var ob = t.closest('[data-obj]'); if (ob && !t.closest('[data-k],a,button,.addbar,[data-additem]')) { var os = t.closest('[data-sid]'); return select(os ? os.getAttribute('data-sid') : null, null, null, ob.getAttribute('data-obj')); }
    var ab = t.closest('.addbar'); if (ab) return openAddMenu(+ab.getAttribute('data-addat'), ab);
    var ai = t.closest('[data-additem]'); if (ai) { var s0 = D().secs[ai.getAttribute('data-additem')], ni = W.ops.addItem(s0.id); changed(CV); select(s0.id, ni.id); if (s0.type === 'gallery') pick('item'); return; }
    var ge = t.closest('.gal-empty,.pic-empty'); if (ge) { var gs = t.closest('[data-sid]'), gi = t.closest('[data-iid]'); if (gs) { select(gs.getAttribute('data-sid'), gi ? gi.getAttribute('data-iid') : null); pick(gi ? 'item' : 'sec'); return; } }
    var ac = t.closest('[data-addcol]'); if (ac) { addCol(D().secs[ac.getAttribute('data-addcol')]); return; }
    if (t.closest('#site-header')) { var hk = t.closest('[data-k]'); if (hk && !hk.hasAttribute('data-dbl')) select(null, null, hk.getAttribute('data-k')); else if (!t.closest('a')) select(null); return; }
    if (t.closest('#site-footer')) { var fk = t.closest('[data-k]'); select(null, null, fk ? fk.getAttribute('data-k') : null); return; }
    var k = t.closest('[data-k]'), se = t.closest('[data-sid]'), ie = t.closest('[data-iid]');
    if (!se) return select(null);
    if (t.closest('summary')) e.preventDefault();
    select(se.getAttribute('data-sid'), ie ? ie.getAttribute('data-iid') : null, k ? k.getAttribute('data-k') : null);
  });
  site.addEventListener('input', function (e) {
    var el = e.target.closest && e.target.closest('[data-k]'); if (!el || !W.isEditing()) return;
    var r = W.resolve(el.getAttribute('data-k')); if (!r) return; r.set(el.classList.contains('ml') ? el.innerText.replace(/\n$/, '') : el.textContent); changedSoon(); renderLeftSoon();
  });
  var lt; function renderLeftSoon() { clearTimeout(lt); lt = setTimeout(renderLeft, 400); }
  site.addEventListener('focusout', function (e) { var el = e.target; if (el.hasAttribute && el.hasAttribute('data-dbl')) el.removeAttribute('contenteditable'); if (el.closest && el.closest('[data-k]')) { clearTimeout(ct); W.commit(); renderLeft(); } });
  site.addEventListener('keydown', function (e) {
    var el = e.target.closest && e.target.closest('[data-k]');
    if (el && e.key === 'Enter' && !el.classList.contains('ml')) { e.preventDefault(); el.blur(); }
  });
  site.addEventListener('paste', function (e) { var el = e.target.closest && e.target.closest('[data-k]'); if (!el) return; e.preventDefault(); var t = (e.clipboardData || window.clipboardData).getData('text/plain'); if (!el.classList.contains('ml')) t = t.replace(/\s*\n\s*/g, ' '); document.execCommand('insertText', false, t); });
  site.addEventListener('dblclick', function (e) {
    var el = e.target.closest && e.target.closest('[data-dbl]'); if (!el || !W.isEditing()) return;
    el.setAttribute('contenteditable', 'plaintext-only'); if (el.contentEditable !== 'plaintext-only') el.setAttribute('contenteditable', 'true'); el.focus();
  });

  /* pictures */
  $('#img-file').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0], tg = E.imgTarget; e.target.value = ''; E.imgTarget = null; if (!f || !tg) return;
    var fr = new FileReader(); fr.onload = function () {
      var im = new Image(); im.onload = function () {
        var s = sec(), it = item(), sc = Math.min(1, (tg === 'logo' ? 256 : 1600) / im.width), c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
        var cx = c.getContext('2d'); cx.drawImage(im, 0, 0, c.width, c.height); var url = c.toDataURL(tg === 'logo' ? 'image/png' : 'image/jpeg', 0.82);
        if (tg === 'logo') D().g.logoImg = url; else if (tg === 'item' && it) it.img = url; else if (tg === 'bg' && s) s.bgImg = url; else if (tg === 'sec' && s) s.img = url; else return;
        changed(CV); renderProps(); toast('Picture added.');
      }; im.onerror = function () { toast('That file is not a picture this browser can open.'); }; im.src = fr.result;
    }; fr.readAsDataURL(f);
  });

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    if (!W.mode.edit) return;
    var typing = e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'), mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (mod && k === 's') { e.preventDefault(); return W.publish.button(); }
    if (mod && !typing && (k === 'z' || k === 'y')) { e.preventDefault(); if (k === 'y' || e.shiftKey) cmd('redo'); else cmd('undo'); return; }
    if (e.key === 'Escape') { if (!$('#addmenu').hidden) return closeAddMenu(); if (W.mode.preview) return setPreview(false); if (typing && e.target.blur) e.target.blur(); if (E.sel.key) select(E.sel.sid, E.sel.iid); else if (E.sel.iid) select(E.sel.sid); else select(null); return; }
    if (typing || E.view !== 'page') return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && sec()) { e.preventDefault(); cmd(item() ? 'itemDel' : 'secDel'); }
    else if (mod && k === 'd' && sec()) { e.preventDefault(); cmd(item() ? 'itemDup' : 'secDup'); }
    else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && sec()) { e.preventDefault(); cmd((item() ? 'item' : 'sec') + (e.key === 'ArrowUp' ? 'Up' : 'Down')); }
  });

  /* ---------- keep everything in sync ---------- */
  W.on('restore', function () { validateSel(); W.render(); if (E.view === 'wires' && W.wires) W.wires.draw(); afterSel(); buildRibbon(); });
  W.on('history', syncRibbon);
  W.on('savestate', function () { var s = $('#save-state'); if (s) { s.textContent = { saved: 'All changes saved in this browser', saving: 'Saving…', failed: 'Could not save here. Press Update site now' }[W.saveState]; s.classList.toggle('bad', W.saveState === 'failed'); } });
  W.on('navigated', function () { if (!W.mode.edit) return; E.sel = { sid: null, iid: null, key: null }; afterSel(); });
  W.on('rendered', function () { if (W.mode.edit) { applySel(); } });
  window.addEventListener('scroll', function () { if (W.mode.edit) positionTools(); }, { passive: true });
  window.addEventListener('resize', function () { if (W.mode.edit) { syncLayout(); positionTools(); } });
  if (window.ResizeObserver) new ResizeObserver(function () { if (W.mode.edit) syncLayout(); }).observe($('#editui'));
  W.editor = { cmd: cmd, setTab: setTab, select: select, setTab: setTab, renderProps: renderProps, changed: changed, ic: ic, toast: toast, redraw: redraw, renderLeft: renderLeft };
})();
