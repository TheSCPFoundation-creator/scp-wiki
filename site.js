/* site.js: draws the site from the document and runs wires for visitors (and Preview). */
(function () {
  'use strict';
  var W = window.W, esc = W.esc;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var D = function () { return W.doc; };
  var E = function () { return W.isEditing(); };
  W.filter = {};

  function stCss(st) {
    if (!st) return '';
    var c = '';
    if (st.ff) c += 'font-family:' + st.ff + ';';
    if (st.fs) c += 'font-size:' + st.fs + 'px;';
    if (st.b != null) c += 'font-weight:' + (st.b ? 700 : 400) + ';';
    if (st.i != null) c += 'font-style:' + (st.i ? 'italic' : 'normal') + ';';
    if (st.u != null) c += 'text-decoration:' + (st.u ? 'underline' : 'none') + ';';
    if (st.al) c += 'text-align:' + st.al + ';';
    if (st.c) c += 'color:' + st.c + ';';
    return c;
  }
  /* editable text: key is "sectionId|field" or "sectionId|itemId|field" */
  function T(s, f, tag, cls, ph, o) {
    o = o || {};
    return '<' + tag + ' class="' + (cls || '') + (o.opt ? ' opt' : '') + (o.ml ? ' ml' : '') + '" data-k="' + s.id + '|' + f + '" data-ph="' + esc(ph || '') + '" style="' + esc(stCss(s.st[f])) + '">' + esc(s[f]) + '</' + tag + '>';
  }
  function TI(s, it, f, tag, cls, ph, o) {
    o = o || {};
    return '<' + tag + ' class="' + (cls || '') + (o.opt ? ' opt' : '') + (o.ml ? ' ml' : '') + '" data-k="' + s.id + '|' + it.id + '|' + f + '" data-ph="' + esc(ph || '') + '" style="' + esc(stCss(s.st[it.id + '.' + f])) + '"' + (o.attr || '') + '>' + esc(it[f]) + '</' + tag + '>';
  }
  function linkAttr(s, iid) {
    var key = s.id + '|' + (iid || '_'), has = !!D().links[key];
    return { key: key, has: has, attr: ' data-link="' + key + '"' + (has && !E() ? ' role="button" tabindex="0"' : '') };
  }

  W.T = T; W.TI = TI; W.linkAttr = linkAttr; W.stCss = stCss;
  /* ---------- section renderers ---------- */
  var R = {};
  R.hero = function (s) {
    var edit = E();
    var st = s.items.map(function (it) { return '<div class="stat" data-iid="' + it.id + '">' + TI(s, it, 'num', 'b', '', '0') + TI(s, it, 'label', 'span', '', 'Label') + '</div>'; }).join('');
    if (edit) st += '<button class="addtile" data-additem="' + s.id + '">＋ Add stat</button>';
    var more = (s.imgs || []).filter(Boolean), bg = more.length && s.img ? '<div class="slides bgstage fxs-' + esc(s.fx || 'fade') + (s.kb ? ' kb' : '') + '"' + rotAttrs(s) + '>' + [s.img].concat(more).map(function (u, i) { return '<figure class="slide' + (i ? '' : ' on') + '"><img class="bgimg" src="' + esc(u) + '" alt="' + (i ? '' : esc(s.alt)) + '"></figure>'; }).join('') + '</div>' : (s.img ? '<img class="bgimg" src="' + esc(s.img) + '" alt="' + esc(s.alt) + '">' : '');
    return bg +
      '<div class="wrap" style="padding-top:' + (s.hgt || 300) + 'px"><h1>' + T(s, 'h1a', 'span', '', 'First line') + T(s, 'h1b', 'span', 'h1b', 'Second line') + '</h1>' +
      T(s, 'lede', 'p', 'lede', 'Introduction', { opt: 1, ml: 1 }) + '<div class="stats">' + st + '</div>' + T(s, 'upd', 'div', 'updated', 'Last updated', { opt: 1 }) + '</div>';
  };
  R.title = function (s) {
    var la = linkAttr(s);
    if (s.size === 'section') return '<div class="wrap"><div class="section-title">' + T(s, 'h', 'h3', '', 'Heading') + T(s, 'link', 'a', 'more' + (la.has ? ' linked' : ''), 'Link text', { opt: 1 }).replace('<a ', '<a' + la.attr + ' ') + '</div>' + (s.p ? T(s, 'p', 'p', 'sub', '', { opt: 1 }) : '') + '</div>';
    return '<div class="wrap"><div class="page-head">' + T(s, 'h', 'h2', '', 'Title') + T(s, 'p', 'p', '', 'Description', { opt: 1, ml: 1 }) + '</div></div>';
  };
  R.text = function (s) { return '<div class="wrap" style="text-align:' + esc(s.align || 'left') + '">' + T(s, 'h', 'h3', 'tx-h', 'Heading', { opt: 1 }) + T(s, 'body', 'p', 'tx-p', 'Write something', { ml: 1 }) + '</div>'; };
  function lines(v) { return String(v || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  R.cards = function (s) {
    if (s.look === 'file') return R.teamfiles(s);
    var edit = E(), f = W.filter[s.id] || 'All', tags = [];
    s.items.forEach(function (i) { if (i.tag && tags.indexOf(i.tag) < 0) tags.push(i.tag); });
    var chips = s.filter && tags.length ? '<div class="filters">' + ['All'].concat(tags).map(function (c) { return '<button class="chip" data-cls="' + esc(c) + '" data-fsec="' + s.id + '" aria-pressed="' + (c === f || (edit && c === 'All')) + '">' + esc(c) + '</button>'; }).join('') + '</div>' : '';
    var items = s.items.filter(function (i) { return edit || !s.filter || f === 'All' || i.tag === f; });
    var cards = items.map(function (it) {
      var la = linkAttr(s, it.id), clickable = la.has || it.details;
      var bk = s.id + '|' + it.id + '~b', bhas = !!D().links[bk] || !!it.url || !!it.details, imgst = s.imgR ? ' style="aspect-ratio:' + esc(String(s.imgR).replace(':', ' / ')) + ';object-fit:cover;height:auto"' : '',
        btnH = (it.btn || edit) ? TI(s, it, 'btn', 'span', 'btn look-' + esc(s.btnLook || 'filled') + (bhas ? ' linked' : ''), 'Button text', { opt: 1, attr: ' data-link="' + bk + '"' + (bhas && !edit ? ' role="button" tabindex="0"' : '') }) : '';
      return '<div class="card' + (s.clear ? ' clear' : '') + (clickable ? ' clickable' : '') + '" data-iid="' + it.id + '"' + la.attr + (clickable && !edit && !la.has ? ' role="button" tabindex="0"' : '') + ' style="' + (it.bg ? 'background:' + esc(it.bg) + ';' : '') + '">' +
        (it.img ? '<img class="cardimg" src="' + esc(it.img) + '" alt=""' + imgst + '>' : (edit ? '<div class="gal-empty cardadd"><span><b>＋ Add picture</b></span></div>' : '')) + (it.swatch ? '<span class="swatch" style="background:' + esc(it.swatch) + '"></span>' : '') +
        (it.tag ? '<span class="tag" style="color:' + esc(it.tagColor) + ';' + esc(stCss(s.st[it.id + '.tag'])) + '" data-k="' + s.id + '|' + it.id + '|tag">' + esc(it.tag) + '</span>' : '') +
        TI(s, it, 'title', 'h4', '', 'Title') + TI(s, it, 'sub', 'span', 'meta', 'Subtitle', { opt: 1 }) + TI(s, it, 'text', 'p', '', 'Text', { opt: 1, ml: 1 }) + TI(s, it, 'meta', 'span', 'meta', 'Small line', { opt: 1 }) + btnH + '</div>';
    }).join('');
    if (edit) cards += '<button class="addtile" data-additem="' + s.id + '">＋ Add card</button>';
    else if (!cards) cards = '<div class="empty">No entries here yet.</div>';
    return '<div class="wrap">' + chips + '<div class="grid" style="--minw:' + (s.minw || 260) + 'px">' + cards + '</div></div>';
  };
  R.teamfiles = function (s) {
    var edit = E(), f = W.filter[s.id] || 'All', tags = [];
    s.items.forEach(function (i) { if (i.tag && tags.indexOf(i.tag) < 0) tags.push(i.tag); });
    var chips = s.filter && tags.length ? '<div class="filters">' + ['All'].concat(tags).map(function (c) { return '<button class="chip" data-cls="' + esc(c) + '" data-fsec="' + s.id + '" aria-pressed="' + (c === f || (edit && c === 'All')) + '">' + esc(c) + '</button>'; }).join('') + '</div>' : '';
    var cards = s.items.map(function (it, n) {
      if (!edit && s.filter && f !== 'All' && it.tag !== f) return '';
      var la = linkAttr(s, it.id), gear = lines(it.gear).slice(0, 3), ini = esc((it.title || '?').trim().charAt(0).toUpperCase());
      return '<div class="tfc" data-iid="' + it.id + '"' + la.attr + (!edit && !la.has ? ' role="button" tabindex="0"' : '') + ' style="--tc:' + esc(it.swatch || '#2ee06b') + ';' + (it.bg ? 'background:' + esc(it.bg) + ';' : '') + '">' +
        '<div class="tf-top"><span class="tf-no">FILE ' + pad2(n + 1) + '</span>' + (it.tag ? '<span class="tf-tag" style="' + esc(stCss(s.st[it.id + '.tag'])) + '" data-k="' + s.id + '|' + it.id + '|tag">' + esc(it.tag) + '</span>' : '') + '</div>' +
        '<div class="tf-main">' + (it.img ? '<img class="tf-em" src="' + esc(it.img) + '" alt="">' : '<span class="tf-em tf-ini" aria-hidden="true">' + ini + '</span>') +
        '<div class="tf-names">' + TI(s, it, 'title', 'h4', '', 'Team name') + TI(s, it, 'sub', 'span', 'tf-role', 'What they do', { opt: 1 }) + '</div></div>' +
        TI(s, it, 'text', 'p', 'tf-text', 'Short description', { opt: 1, ml: 1 }) +
        (gear.length ? '<ul class="tf-gear">' + gear.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>' : '') +
        '<div class="tf-foot"><span>' + esc([it.base, it.slots ? it.slots + ' slots' : ''].filter(Boolean).join(' · ')) + '</span><b class="tf-open">Open file <i aria-hidden="true">→</i></b></div></div>';
    }).join('');
    if (edit) cards += '<button class="addtile" data-additem="' + s.id + '">＋ Add team</button>';
    else if (!cards) cards = '<div class="empty">No teams here yet.</div>';
    return '<div class="wrap">' + chips + '<div class="grid tfgrid" style="--minw:' + (s.minw || 340) + 'px">' + cards + '</div></div>';
  };
  R.poll = function (s) {
    var edit = E(), opts = s.items.map(function (it) { return '<div class="gwrap" data-iid="' + it.id + '"><div class="po" data-opt="' + it.id + '"><span class="po-top">' + TI(s, it, 'label', 'span', 'po-l', 'Option') + '<b class="po-n"></b></span><div class="po-bar"><i></i></div></div></div>'; }).join('');
    if (edit) opts += '<button class="addtile" data-additem="' + s.id + '">＋ Add option</button>';
    return '<div class="wrap"><div class="poll" data-soc="poll" data-sid="' + s.id + '">' + T(s, 'h', 'h3', 'tx-h', 'Poll title', { opt: 1 }) + T(s, 'q', 'p', 'poll-q', 'Your question', { ml: 1 }) + '<div class="po-list">' + opts + '</div><p class="po-msg" data-msg></p></div></div>';
  };
  R.comments = function (s) {
    return '<div class="wrap"><div class="socc" data-soc="comments" data-sid="' + s.id + '">' + T(s, 'h', 'h3', 'tx-h', 'Heading', { opt: 1 }) + (s.reacts !== false ? '<div class="rx" data-rx></div>' : '') + (s.type === 'reviews' ? '<div class="rv-sum" data-sum></div>' : '') + (s.comments !== false ? '<div class="cmt-form" data-form></div><div class="cmt-list" data-list></div>' : '') + '</div></div>';
  };
  R.guestbook = R.qa = R.reviews = R.helpful = R.comments;
  W.R = R;
  R.table = function (s) {
    var edit = E();
    var th = s.cols.map(function (c) { return '<th data-k="' + s.id + '|_c|' + c.id + '" data-ph="Heading" style="' + esc(stCss(s.st['_c.' + c.id])) + '">' + esc(c.label) + '</th>'; }).join('') + (edit ? '<th class="addcol"><button data-addcol="' + s.id + '">＋ Column</button></th>' : '');
    var rows = s.items.map(function (r) {
      return '<tr data-iid="' + r.id + '">' + s.cols.map(function (c) { return '<td class="' + (c.mono ? 'mono' : '') + '" data-k="' + s.id + '|' + r.id + '|' + c.id + '" data-ph="" style="' + esc(stCss(s.st[r.id + '.' + c.id])) + '">' + esc(r[c.id]) + '</td>'; }).join('') + '</tr>';
    }).join('');
    if (edit) rows += '<tr><td colspan="' + (s.cols.length + 1) + '"><button class="addtile slim" data-additem="' + s.id + '">＋ Add row</button></td></tr>';
    return '<div class="wrap"><div class="table-wrap"><table><thead><tr>' + th + '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  };
  R.faq = function (s) {
    var edit = E();
    var h = s.items.map(function (it, i) {
      if (edit) return '<div class="gwrap" data-iid="' + it.id + '"><div class="faqbox"><div class="faq-q">' + TI(s, it, 'title', 'span', '', 'Question') + '</div>' + TI(s, it, 'body', 'p', 'faq-a', 'Answer', { ml: 1 }) + '</div></div>';
      return '<div class="gwrap" data-iid="' + it.id + '"><details' + (i === 0 ? ' open' : '') + '><summary>' + TI(s, it, 'title', 'span', '', 'Question') + '</summary>' + TI(s, it, 'body', 'p', '', 'Answer', { ml: 1 }) + '</details></div>';
    }).join('');
    if (edit) h += '<button class="addtile" data-additem="' + s.id + '">＋ Add question</button>';
    return '<div class="wrap">' + h + '</div>';
  };
  R.news = function (s) {
    var h = s.items.map(function (it) {
      return '<div class="news-item" data-iid="' + it.id + '">' + TI(s, it, 'date', 'time', '', 'Date') + '<div>' + (it.by && W.badge ? '<span class="by">' + W.badge(it.by) + '</span>' : '') + TI(s, it, 'title', 'h4', '', 'Headline') + TI(s, it, 'body', 'p', '', 'Details', { ml: 1 }) + '</div></div>';
    }).join('');
    if (E()) h += '<button class="addtile" data-additem="' + s.id + '">＋ Add post</button>';
    return '<div class="wrap">' + h + '</div>';
  };
  R.banner = function (s) {
    var la = linkAttr(s);
    return '<div class="wrap"><div class="band tone-' + esc(s.tone) + '">' + (s.img ? '<img src="' + esc(s.img) + '" alt="' + esc(s.alt) + '">' : '') + '<div class="band-inner"><div class="status"><i data-obj="dot"' + (s.dotOff ? ' hidden' : '') + (s.dotColor ? ' style="background:' + esc(s.dotColor) + ';box-shadow:0 0 10px ' + esc(s.dotColor) + '"' : '') + '></i>' + T(s, 'status', 'span', '', 'Label', { opt: 1 }) + '</div>' +
      T(s, 'h', 'h3', '', 'Headline') + T(s, 'p', 'p', '', 'Text', { opt: 1, ml: 1 }) + T(s, 'btn', 'span', 'btn' + (la.has ? ' linked' : ''), 'Button', { opt: 1 }).replace('<span ', '<span' + la.attr + ' ') + '</div></div></div>';
  };
  R.picture = function (s) {
    var la = linkAttr(s);
    var im = s.img ? '<img src="' + esc(s.img) + '" alt="' + esc(s.alt) + '">' : (E() ? '<div class="pic-empty"><b>＋ Click here to add a picture</b><br>or use Replace picture in the ribbon</div>' : '');
    return '<div class="wrap"><figure class="pic w-' + esc(s.w) + (la.has ? ' linked' : '') + '"' + la.attr + '>' + im + T(s, 'caption', 'figcaption', '', 'Caption', { opt: 1 }) + '</figure></div>';
  };
  R.button = function (s) {
    var la = linkAttr(s);
    return '<div class="wrap" style="text-align:' + esc(s.align) + '">' + T(s, 'label', 'span', 'btn look-' + esc(s.look) + (la.has ? ' linked' : ''), 'Button').replace('<span ', '<span' + la.attr + ' ') + '</div>';
  };
  function embedUrl(u) {
    u = String(u || '').trim(); var m;
    if ((m = u.match(/^https?:\/\/(?:www\.)?youtube\.com\/watch\?(?:[^#]*&)?v=([\w-]{6,})/i)) || (m = u.match(/^https?:\/\/youtu\.be\/([\w-]{6,})/i)) || (m = u.match(/^https?:\/\/(?:www\.)?youtube\.com\/embed\/([\w-]{6,})/i))) return 'https://www.youtube-nocookie.com/embed/' + m[1];
    return /^https:\/\//i.test(u) ? u : '';
  }
  /* rotating pictures: shared by the Rotating pictures section and the hero */
  function rotAttrs(o) {
    return ' data-in="' + (o.inMs != null ? o.inMs : 1200) + '" data-out="' + (o.outMs != null ? o.outMs : 1200) + '" data-hold="' + (o.holdMs || 4000) + '" data-gap="' + (o.gapMs || 0) + '" data-start="' + (o.startMs || 0) + '" data-shuf="' + (o.shuf ? 1 : 0) + '" data-hov="' + (o.hov === false ? 0 : 1) + '" data-auto="' + (o.auto === false ? 0 : 1) + '"';
  }
  R.slides = function (s) {
    var edit = E(), pics = s.items.filter(function (it) { return it.img; }), n = pics.length, ar = { '16:9': '16 / 9', '21:9': '21 / 9', '4:3': '4 / 3', '1:1': '1 / 1', '3:4': '3 / 4' }[s.ratio] || '16 / 9';
    var ui = n > 1 ? '<div class="sl-ui">' + (s.arrows !== false ? '<button type="button" class="sl-prev" aria-label="Previous picture">‹</button><button type="button" class="sl-next" aria-label="Next picture">›</button>' : '') + (s.dots !== false ? '<div class="sl-dots">' + pics.map(function (it, i) { return '<button type="button" data-i="' + i + '" aria-label="Picture ' + (i + 1) + '"></button>'; }).join('') + '</div>' : '') + '</div>' : '';
    var stage = n ? '<div class="slides fxs-' + esc(s.fx || 'fade') + (s.kb ? ' kb' : '') + ' fit-' + esc(s.fit || 'cover') + '" style="aspect-ratio:' + ar + '"' + rotAttrs(s) + '>' + pics.map(function (it, i) { return '<figure class="slide' + (i ? '' : ' on') + '"><img src="' + esc(it.img) + '" alt="' + esc(it.alt) + '">' + (it.caption ? '<figcaption>' + esc(it.caption) + '</figcaption>' : '') + '</figure>'; }).join('') + ui + '</div>'
      : (edit ? '<div class="pic-empty"><b>＋ Add pictures below</b><br>They will fade in and out one after another.</div>' : '');
    var strip = edit ? '<div class="sl-strip">' + s.items.map(function (it) { return '<figure data-iid="' + it.id + '">' + (it.img ? '<img src="' + esc(it.img) + '" alt="' + esc(it.alt) + '">' : '<div class="gal-empty"><span><b>＋ Add picture</b></span></div>') + '</figure>'; }).join('') + '<button class="addtile" data-additem="' + s.id + '">＋ Add picture</button></div><p class="sl-hint">These are the pictures in the rotation, in order. Click one to replace it or move it.</p>' : '';
    return '<div class="wrap"><div class="slides-wrap sw-' + esc(s.w || 'wide') + '">' + stage + strip + '</div></div>';
  };
  R.gallery = function (s) {
    var edit = E();
    var h = s.items.filter(function (it) { return edit || it.img; }).map(function (it) {
      return '<figure data-iid="' + it.id + '">' + (it.img ? '<img src="' + esc(it.img) + '" alt="' + esc(it.alt) + '">' : '<div class="gal-empty"><span><b>＋ Click here to add a picture</b><br>or use Replace picture in the ribbon</span></div>') + TI(s, it, 'caption', 'figcaption', '', 'Caption', { opt: 1 }) + '</figure>';
    }).join('');
    if (edit) h += '<button class="addtile" data-additem="' + s.id + '">＋ Add picture</button>';
    return '<div class="wrap"><div class="gallery" style="--minw:' + (s.minw || 280) + 'px">' + h + '</div></div>';
  };
  R.embed = function (s) {
    var u = embedUrl(s.url), rc = { '16:9': 'r169', '4:3': 'r43', '1:1': 'r11' }[s.ratio] || 'r169';
    return '<div class="wrap"><div class="embed ' + rc + '">' + (u ? '<iframe src="' + esc(u) + '" title="' + esc(s.title || 'Embedded content') + '" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"></iframe>' : (E() ? '<div class="emb-empty">Paste a YouTube link or a https:// web address in the Properties panel.</div>' : '')) + '</div></div>';
  };
  R.links = function (s) {
    var edit = E(), jc = { left: 'flex-start', center: 'center', right: 'flex-end' }[s.align] || 'flex-start';
    var h = s.items.map(function (it) {
      var key = s.id + '|' + it.id, has = !!D().links[key] || !!it.url;
      return TI(s, it, 'label', 'span', 'btn look-' + esc(s.look) + (has ? ' linked' : ''), 'Label', { attr: ' data-iid="' + it.id + '" data-link="' + key + '"' + (has && !edit ? ' role="button" tabindex="0"' : '') });
    }).join('');
    if (edit) h += '<button class="addtile slim" data-additem="' + s.id + '">＋ Add button</button>';
    return '<div class="wrap"><div class="linkrow" style="justify-content:' + jc + '">' + h + '</div></div>';
  };
  R.divider = function () { return '<div class="wrap"><hr></div>'; };
  R.spacer = function (s) { return '<div style="height:' + (+s.h || 0) + 'px"></div>'; };

  function renderSection(s) {
    var css = (s.padT != null ? 'padding-top:' + s.padT + 'px;' : '') + (s.padB != null ? 'padding-bottom:' + s.padB + 'px;' : '') + (s.bg ? 'background:' + esc(s.bg) + ';' : '') + (s.bgImg ? 'background-image:linear-gradient(rgba(0,0,0,' + ((s.bgDim == null ? 55 : s.bgDim) / 100) + '),rgba(0,0,0,' + ((s.bgDim == null ? 55 : s.bgDim) / 100) + ')),url("' + String(s.bgImg).replace(/["\\\n]/g, '') + '");' : '');
    var cls = 'sec sec-' + s.type + (s.type === 'title' ? ' size-' + s.size : '');
    var a = s.anim || {}, fa = '';
    if (a.in) fa += ' data-fx-in="' + esc(a.in) + '"'; if (a.text) fa += ' data-fx-text="' + esc(a.text) + '"'; if (a.loop) fa += ' data-fx-loop="' + esc(a.loop) + '" data-fx-tgt="' + esc(a.tgt || 'img') + '"'; if (a.hover) fa += ' data-fx-hover="' + esc(a.hover) + '"'; if (a.par) fa += ' data-fx-par="' + (+a.par || 0) + '"';
    if (fa) { fa += ' data-fx-dur="' + (a.dur || 700) + '" data-fx-tdur="' + (a.tdur || 1200) + '" data-fx-delay="' + (a.delay || 0) + '" data-fx-stg="' + (a.stg || 0) + '" data-fx-once="' + (a.again ? 0 : 1) + '"'; css += '--fx-dur:' + (a.dur || 700) + 'ms;--fx-delay:' + (a.delay || 0) + 'ms;--fx-stg:' + (a.stg || 0) + 'ms;--fx-loop:' + (a.speed || 3000) + 'ms;'; }
    return '<section class="' + cls + '" data-sid="' + s.id + '"' + fa + (s.bgImg ? ' data-bgimg' : '') + ' style="' + css + '">' + (R[s.type] ? R[s.type](s) : '') + '</section>';
  }

  /* ---------- page, header, footer ---------- */
  W.curPageId = function () { var id = decodeURIComponent((location.hash || '').slice(1)); return (W.page(id) || D().pages[0]).id; };
  var LOGO = '<svg viewBox="0 0 64 64" fill="none" stroke="var(--green)" stroke-width="3.5" stroke-linejoin="round" aria-hidden="true"><circle cx="32" cy="34" r="17"/><path d="M32 6v13M32 6l-5 7M32 6l5 7"/><path d="M9 50l13-8M9 50l9-1M9 50l4-8"/><path d="M55 50l-13-8M55 50l-9-1M55 50l-4-8"/></svg>';
  var NI = { home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>', scp: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M12 8v4M12 15v.5"/>', team: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.5 0 4 2 4 5"/>', arm: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>', guide: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5M9 8h6"/>', news: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>', event: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>', doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>' };
  function navIcon(p) {
    var k = (p.icon && NI[p.icon] ? p.icon : '') || (function (t) { return /home|start|main|welcome/.test(t) ? 'home' : /scp|anomal|object|contain/.test(t) ? 'scp' : /team|role|class|staff|crew/.test(t) ? 'team' : /armo|item|gear|weapon|shop|store|loot/.test(t) ? 'arm' : /guide|how|learn|help|wiki|rule|faq/.test(t) ? 'guide' : /news|update|change|blog|log/.test(t) ? 'news' : /event|calendar|date|season/.test(t) ? 'event' : 'doc'; })((p.id + ' ' + p.title).toLowerCase());
    return '<svg class="ni" viewBox="0 0 24 24" aria-hidden="true">' + NI[k] + '</svg>';
  }
  function renderHeader() {
    var d = D(), cur = W.curPageId(), ed = E();
    var nav = d.pages.filter(function (p) { return p.nav; }).map(function (p) {
      return '<a href="#' + esc(p.id) + '"' + (p.id === cur ? ' aria-current="page"' : '') + '>' + navIcon(p) + '<span data-k="pg:' + esc(p.id) + '" data-dbl style="' + esc(stCss(d.st['pg:' + p.id])) + '">' + esc(p.title) + '</span></a>';
    }).join('');
    var hd = $('#site-header'); hd.className = 'top nav-' + (d.theme.navStyle || 'underline') + (d.theme.topSticky === false ? ' not-sticky' : ''); hd.setAttribute('data-obj', 'topbar');
    var g = d.g, lsz = g.logoSize || 34, logo = g.logoHide ? (ed ? '<span class="logo ghost" data-obj="logo">＋ Logo</span>' : '') : '<span class="logo" data-obj="logo" style="width:' + lsz + 'px;height:' + lsz + 'px">' + (g.logoImg ? '<img src="' + esc(g.logoImg) + '" alt="">' : LOGO.replace('stroke="var(--green)"', 'stroke="' + esc(g.logoColor || 'var(--green)') + '"')) + '</span>';
    var inner = logo + '<span><b data-k="g:brand" style="' + esc(stCss(d.st['g:brand'])) + '">' + esc(d.g.brand) + '</b><small data-k="g:tag" style="' + esc(stCss(d.st['g:tag'])) + '">' + esc(d.g.tag) + '</small></span>';
    $('#site-header').innerHTML = '<div class="wrap">' + (ed ? '<div class="brand">' + inner + '</div>' : '<a class="brand" href="#' + esc(d.pages[0].id) + '" aria-label="Home">' + inner + '</a>') +
      '<nav class="nav" aria-label="Main">' + nav + '</nav>' +
      '<button class="search-btn" id="search-open" aria-label="Search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><span>' + esc(d.g.search || 'Search') + '</span><kbd>Ctrl K</kbd></button>' +
      (ed ? '' : (W.account ? W.account.html() : '')) +
      '<button class="menu-btn" id="menu-btn" aria-expanded="false" aria-label="Menu">Menu</button></div>';
  }
  function renderFooter() {
    var d = D(), g = d.g, ft = $('#site-footer'), credit = esc(g.credit || '');
    if (!E()) credit = credit.replace('CC BY-SA 3.0', '<a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>').replace('scp-wiki.wikidot.com', '<a href="https://scp-wiki.wikidot.com" target="_blank" rel="noopener">scp-wiki.wikidot.com</a>');
    ft.hidden = !!g.footHide && !E(); ft.setAttribute('data-obj', 'footer');
    ft.innerHTML = '<div class="wrap"><span data-k="g:foot" class="ml" data-ph="Footer text" style="' + esc(stCss(d.st['g:foot'])) + '">' + esc(g.foot) + '</span><span data-k="g:credit" class="ml" data-ph="Credit line" style="' + esc(stCss(d.st['g:credit'])) + '">' + credit + '</span></div>';
  }
  function renderAnnounce() {
    var d = D(), g = d.g, el = $('#site-announce'), ed = E(), has = !!d.links['g|announce'];
    el.style.background = g.announceBg || ''; el.style.color = g.announceFg || '';
    if (g.announceOn) { el.className = ''; el.hidden = !(ed || g.announce); el.innerHTML = (g.announceBy && W.badge ? W.badge(g.announceBy) : '') + '<span data-k="g:announce" data-ph="Announcement" style="' + esc(stCss(d.st['g:announce'])) + '"' + (has && !ed ? ' data-link="g|announce"' : '') + '>' + esc(g.announce) + '</span>'; }
    else if (ed) { el.className = 'ghost'; el.hidden = false; el.innerHTML = '<span data-obj="announce">＋ Add an announcement bar</span>'; }
    else el.hidden = true;
  }
  W.secVisible = function (s) { var n = Date.now(), a = Date.parse(s.showFrom || ''), b = Date.parse(s.showUntil || ''); return !((!isNaN(a) && n < a) || (!isNaN(b) && n >= b)); };
  function renderPage() {
    var p = W.page(W.curPageId()), ed = E(), h = '';
    p.sections.forEach(function (sid, i) {
      if (!D().secs[sid]) return;
      if (!ed && !W.secVisible(D().secs[sid])) return;
      if (ed) h += '<button class="addbar" data-addat="' + i + '">＋ Add a section here</button>';
      h += renderSection(D().secs[sid]);
    });
    if (ed) h += (p.sections.length ? '' : '<div class="emptypage">This page is empty.</div>') + '<button class="addbar big" data-addat="' + p.sections.length + '">＋ Add a section</button>';
    $('#page').innerHTML = h;
  }
  function lum(h) { var x = parseInt(h.slice(1), 16); return .299 * ((x >> 16) & 255) + .587 * ((x >> 8) & 255) + .114 * (x & 255); }
  function mix(a, b, k) {
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), o = '#';
    [16, 8, 0].forEach(function (s) { o += ('0' + Math.round(((x >> s) & 255) * k + ((y >> s) & 255) * (1 - k)).toString(16)).slice(-2); }); return o;
  }
  W.applyTheme = function () {
    var t = D().theme, r = document.documentElement.style, light = lum(t.bg) > 150, base = light ? '#000000' : '#ffffff';
    var surf = t.surface || mix(base, t.bg, .05), set = function (k, v) { r.setProperty(k, v); };
    set('--green', t.accent); set('--green-dim', mix(t.accent, t.bg, .2)); set('--bg', t.bg); set('--surface', surf); set('--surface-2', mix(base, surf, .06)); set('--line', mix(base, surf, .14));
    set('--fg', t.text || (light ? '#101614' : '#e9f0ed')); set('--muted', t.muted || (light ? '#56635e' : '#8d9d99'));
    set('--radius', t.radius + 'px'); set('--btn-r', t.btnR + 'px'); set('--top-h', t.topH + 'px'); set('--nav-size', t.topSize + 'px'); set('--wrap-w', t.width + 'px');
    var tc = parseInt((t.topColor || t.bg).slice(1), 16); set('--top-bg', 'rgba(' + ((tc >> 16) & 255) + ',' + ((tc >> 8) & 255) + ',' + (tc & 255) + ',' + (t.topOpacity / 100) + ')');
    var fd = W.fontCss(t.fd), fb = W.fontCss(t.fb), tf = W.fontCss(t.topFont); if (fd) set('--font-display', fd); if (fb) set('--font-body', fb); set('--nav-font', tf || 'var(--font-body)');
    set('--foot-bg', D().g.footBg || 'transparent'); r.colorScheme = light ? 'light' : 'dark';
  };
  function makeEditable() {
    if (!E()) return;
    $$('#site [data-k]').forEach(function (el) {
      if (el.hasAttribute('data-dbl')) return;
      el.setAttribute('contenteditable', 'plaintext-only');
      if (el.contentEditable !== 'plaintext-only') el.setAttribute('contenteditable', 'true');
      el.setAttribute('spellcheck', 'false');
    });
  }
  W.render = function () {
    W.applyTheme(); renderAnnounce(); renderHeader(); renderPage(); renderFooter(); makeEditable();
    document.title = D().g.brand + ' Wiki';
    W.emit('rendered');
  };

  /* ---------- wires: going places ---------- */
  function flash(sid) {
    var el = $('[data-sid="' + sid + '"]'); if (!el) return;
    var top = el.getBoundingClientRect().top + window.scrollY - 90; window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 1800);
  }
  function safeUrl(u) { u = String(u || '').trim(); if (/^(https?:|mailto:)/i.test(u)) return u; if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return ''; return u ? 'https://' + u : ''; }
  W.go = function (ref) {
    if (!ref) return;
    var t = ref.slice(0, 2), id = ref.slice(2);
    if (t === 'p:') { if (id === W.curPageId()) window.scrollTo({ top: 0, behavior: 'smooth' }); else location.hash = id; }
    else if (t === 's:') {
      var pg = W.pageOf(id); if (!pg) return; W.pending = id;
      if (pg.id === W.curPageId()) { W.pending = null; flash(id); } else location.hash = pg.id;
    } else if (t === 'x:') {
      var x = D().extras[id]; if (!x) return;
      if (x.kind === 'url') { var u = safeUrl(x.url); if (u) window.open(u, '_blank', 'noopener'); }
      else popup('<button class="close" id="popup-close">Close</button><h3>' + esc(x.title) + '</h3><p class="pre">' + esc(x.text) + '</p>');
    }
  };
  function popup(html, wide) { $('#popup-body').innerHTML = html; var d = $('#popup-dlg'); d.classList.toggle('wide', !!wide); if (!d.open) d.showModal(); }
  function openTeam(s, it) {
    var idx = s.items.indexOf(it) + 1, ranks = lines(it.ranks).map(function (l) { var p = l.split('|'); return [p[0].trim(), (p[1] || '').trim()]; }), gear = lines(it.gear),
      facts = [['Base', it.base], ['Slots', it.slots], ['Cost', it.cost], ['Access', it.access]].filter(function (x) { return x[1]; }), about = txf(s, it, it.details ? 'details' : 'text'), tips = it.tips || [];
    var h = '<div class="tf" style="--tc:' + esc(it.swatch || '#2ee06b') + '"><button class="close tf-x" id="popup-close">Close</button>' +
      '<div class="tf-ban"' + (it.banner ? ' style="background-image:url(\'' + esc(it.banner).replace(/'/g, '%27') + '\')"' : '') + '><div class="tf-ban-in"><span class="tf-no">TEAM FILE ' + pad2(idx) + (it.tag ? ' · ' + esc(it.tag) : '') + '</span><h3>' + esc(txf(s, it, 'title')) + '</h3>' + (it.sub ? '<p class="tf-role">' + esc(txf(s, it, 'sub')) + '</p>' : '') + '</div></div>' +
      '<div class="tf-body"><div class="tf-col">' +
      (about ? '<h5>About this team</h5><p class="pre">' + esc(about) + '</p>' : '') +
      (gear.length ? '<h5>Standard kit</h5><ul class="tf-kit">' + gear.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>' : '') +
      (tips.length ? '<h5>Good to know</h5><ul class="tf-tips">' + tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') +
      (ranks.length ? '<h5>Rank ladder</h5><ol class="tf-ladder">' + ranks.map(function (r, i) { return '<li><i>' + (i + 1) + '</i><b>' + esc(r[0]) + '</b>' + (r[1] ? '<em>' + esc(r[1]) + '</em>' : '') + '</li>'; }).join('') + '</ol>' : '') +
      '</div><aside class="tf-side">' + (it.img ? '<img class="tf-em big" src="' + esc(it.img) + '" alt="">' : '') + (facts.length ? '<dl>' + facts.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' : '<p class="meta">More details coming soon.</p>') + '</aside></div>' + (related(s, it) ? '<div class="tf-rel">' + related(s, it) + '</div>' : '') + '</div>';
    popup(h, true);
  }
  function txf(s, it, f) { return W.tx ? W.tx(s.id + '|' + it.id + '|' + f, it[f]) : it[f]; }
  function related(s, it) {
    var mine = tagList(it.tags), out = []; if (!mine.length && !it.tag) return '';
    Object.keys(D().secs).forEach(function (k) { var o = D().secs[k]; if (o.type !== 'cards') return; o.items.forEach(function (x) { if (x === it) return; var sh = tagList(x.tags).filter(function (t) { return mine.indexOf(t) >= 0; }).length + (o === s && it.tag && x.tag === it.tag ? 0.5 : 0); if (sh) out.push({ s: o, x: x, n: sh }); }); });
    out.sort(function (a, b) { return b.n - a.n; }); out = out.slice(0, 4);
    return (mine.length ? '<div class="rel-tags">' + mine.map(function (t) { return '<span>#' + esc(t) + '</span>'; }).join('') + '</div>' : '') + (out.length ? '<div class="rel"><h5>Related</h5>' + out.map(function (r) { return '<button type="button" data-rel="' + r.s.id + '|' + r.x.id + '">' + esc(r.x.title) + '</button>'; }).join('') + '</div>' : '');
  }
  function openCard(s, it) {
    if (s.look === 'file') return openTeam(s, it);
    var meta = [it.sub, it.meta].filter(Boolean).join(' · ');
    popup('<button class="close" id="popup-close">Close</button>' + (it.tag ? '<span class="tag" style="color:' + esc(it.tagColor) + '">' + esc(it.tag) + '</span>' : '') + '<h3>' + esc(txf(s, it, 'title')) + '</h3>' + (meta ? '<div class="meta">' + esc(meta) + '</div>' : '') +
      (it.text ? '<p class="pre">' + esc(txf(s, it, 'text')) + '</p>' : '') + (it.details ? '<p class="pre">' + esc(txf(s, it, 'details')) + '</p>' : '') +
      (it.tips && it.tips.length ? '<ul>' + it.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') + related(s, it));
  }
  function activate(el) {
    var key = el.getAttribute('data-link'), a = key.split('|'), s = D().secs[a[0]];
    if (key === 'g|announce') return W.go(D().links[key]);
    if (!s) return;
    var ref = D().links[key];
    if (ref) return W.go(ref);
    if (a[1] === '_' && s.url) { var su = safeUrl(s.url); if (su) window.open(su, '_blank', 'noopener'); return; }
    var btnHit = /~b$/.test(a[1]); a[1] = String(a[1]).replace(/~b$/, '');
    var it = s.items && s.items.filter(function (x) { return x.id === a[1]; })[0];
    if (it && it.url) { var u = safeUrl(it.url); if (u) window.open(u, '_blank', 'noopener'); return; }
    if (it && (it.details || s.look === 'file') && !(btnHit && !it.details)) openCard(s, it);
  }
  W.activate = activate; W.openCard = openCard;

  /* ---------- search ---------- */
  var idx = [], sFilter = '';
  function tagList(v) { return String(v || '').split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean); }
  function buildIndex() {
    idx = [];
    D().pages.forEach(function (p) {
      idx.push({ label: p.title, kind: 'Page', type: 'Page', tags: [], text: p.title.toLowerCase(), go: function () { W.go('p:' + p.id); } });
      p.sections.forEach(function (sid) {
        var s = D().secs[sid]; if (!s) return;
        if (s.type === 'cards') s.items.forEach(function (it) { idx.push({ label: it.title, kind: it.tag || 'Card', type: 'Cards', tags: tagList(it.tags), text: [it.title, it.tag, it.sub, it.text, it.meta, it.details, it.tags].join(' ').toLowerCase(), go: function () { if ((it.details || s.look === 'file') && !D().links[sid + '|' + it.id]) { W.go('s:' + sid); openCard(s, it); } else W.go('s:' + sid); } }); });
        else if (s.type === 'table') s.items.forEach(function (r) { var v = s.cols.map(function (c) { return r[c.id] || ''; }); idx.push({ label: v[0], kind: p.title, type: 'Tables', tags: [], text: v.join(' ').toLowerCase(), go: function () { W.go('s:' + sid); } }); });
        else if (s.type === 'faq' || s.type === 'news') s.items.forEach(function (it) { idx.push({ label: it.title, kind: p.title, type: s.type === 'faq' ? 'Questions' : 'News', tags: tagList(it.tags), text: (it.title + ' ' + it.body + ' ' + (it.tags || '')).toLowerCase(), go: function () { W.go('s:' + sid); } }); });
        else if (s.type === 'text') idx.push({ label: s.h || s.name, kind: p.title, type: 'Text', tags: [], text: ((s.h || '') + ' ' + s.body).toLowerCase(), go: function () { W.go('s:' + sid); } });
      });
    });
  }
  /* forgiving match: allows a small typo per word */
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1; var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { var prev = p[0], rowMin; p[0] = i; rowMin = p[0]; for (j = 1; j <= b.length; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)); prev = t; if (p[j] < rowMin) rowMin = p[j]; } if (rowMin > max) return max + 1; }
    return p[b.length];
  }
  function score(it, words) {
    var total = 0, lab = it.label.toLowerCase(), tw = null;
    for (var k = 0; k < words.length; k++) {
      var w = words[k], sc = 0;
      if (lab === w) sc = 100; else if (lab.indexOf(w) === 0) sc = 80; else if (lab.indexOf(w) >= 0) sc = 60; else if (it.tags.indexOf(w) >= 0) sc = 50; else if (it.text.indexOf(w) >= 0) sc = 30;
      else if (w.length >= 4) { if (!tw) tw = (lab + ' ' + it.tags.join(' ') + ' ' + it.text).split(/[^a-z0-9]+/).filter(function (x) { return x.length >= 3; }); var mx = w.length >= 7 ? 2 : 1; for (var j = 0; j < tw.length; j++) { if (lev(w, tw[j], mx) <= mx) { sc = lab.indexOf(tw[j]) >= 0 ? 24 : 14; break; } } }
      if (!sc) return 0; total += sc;
    }
    return total;
  }
  function runSearch() {
    var raw = $('#search-input').value.trim().toLowerCase(), tagQ = '', q = raw;
    if (raw.charAt(0) === '#') { tagQ = raw.slice(1).trim(); q = ''; }
    var words = q.split(/\s+/).filter(Boolean), pool = idx.filter(function (i) { return !sFilter || (sFilter.charAt(0) === '#' ? i.tags.indexOf(sFilter.slice(1)) >= 0 : i.type === sFilter); });
    if (tagQ) pool = pool.filter(function (i) { return i.tags.some(function (t) { return t.indexOf(tagQ) === 0; }); });
    var hits = words.length ? pool.map(function (i) { return { i: i, s: score(i, words) }; }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; }).map(function (x) { return x.i; }) : pool;
    hits = hits.slice(0, 14);
    var types = [], tags = {}; idx.forEach(function (i) { if (types.indexOf(i.type) < 0) types.push(i.type); i.tags.forEach(function (t) { tags[t] = (tags[t] || 0) + 1; }); });
    var tl = Object.keys(tags).sort(function (a, b) { return tags[b] - tags[a]; }).slice(0, 8), f = $('#search-filters');
    if (f) f.innerHTML = types.length > 1 ? ['All'].concat(types).concat(tl.map(function (t) { return '#' + t; })).map(function (c) { var v = c === 'All' ? '' : c; return '<button type="button" class="chip" data-sf="' + esc(v) + '" aria-pressed="' + (v === sFilter) + '">' + esc(c) + '</button>'; }).join('') : '';
    $('#search-results').innerHTML = hits.length ? hits.map(function (h, n) { return '<li><button data-hit="' + n + '"><span>' + esc(h.label) + '</span><small>' + esc(h.kind) + '</small></button></li>'; }).join('') : '<li class="empty">Nothing matches “' + esc(raw) + '”. Try a name, a team or an item. Tip: type # then a tag to browse by tag.</li>';
    $('#search-results').hits = hits;
  }
  W.openSearch = function () { buildIndex(); sFilter = ''; var d = $('#search-dlg'); if (!d.open) d.showModal(); $('#search-input').value = ''; runSearch(); $('#search-input').focus(); };

  /* ---------- visitor events ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('#search-open')) return W.openSearch();
    var sf = t.closest('[data-sf]'); if (sf) { sFilter = sf.dataset.sf; runSearch(); return; }
    var rl = t.closest('[data-rel]'); if (rl) { var ra = rl.dataset.rel.split('|'), rs = D().secs[ra[0]], ri = rs && rs.items.filter(function (x) { return x.id === ra[1]; })[0]; if (ri) openCard(rs, ri); return; }
    if (t.closest('#menu-btn')) { var o = $('.nav').classList.toggle('open'); $('#menu-btn').setAttribute('aria-expanded', String(o)); return; }
    if (t.closest('.nav a')) $('.nav').classList.remove('open');
    var hit = t.closest('[data-hit]');
    if (hit) { var h = $('#search-results').hits[+hit.getAttribute('data-hit')]; $('#search-dlg').close(); if (h) h.go(); return; }
    if (t.closest('#popup-close') || t === $('#popup-dlg')) return $('#popup-dlg').close();
    if (t === $('#search-dlg')) return $('#search-dlg').close();
    if (E()) return;
    var chip = t.closest('[data-cls]');
    if (chip) { W.filter[chip.getAttribute('data-fsec')] = chip.getAttribute('data-cls'); var y = window.scrollY; W.render(); window.scrollTo(0, y); return; }
    var lk = t.closest('[data-link]'); if (lk) activate(lk);
  });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); W.openSearch(); return; }
    var lk = e.target.closest && e.target.closest('[data-link]');
    if (lk && !E() && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); activate(lk); }
  });
  $('#search-input').addEventListener('input', runSearch);
  $('#search-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') { var f = $('#search-results button'); if (f) f.click(); } });
  window.addEventListener('hashchange', function () {
    W.render(); W.emit('navigated');
    if (W.pending) { var id = W.pending; W.pending = null; setTimeout(function () { flash(id); }, 30); } else window.scrollTo(0, 0);
  });

  W.load();
  W.render();
})();
