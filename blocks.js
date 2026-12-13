/* blocks.js: extra building pieces (picture tiles, big tile and 20 more). Each piece is described once here:
   what it is, what it starts with, how it is drawn, and which settings the editor shows for it. */
(function () {
  'use strict';
  var W = window.W, esc = W.esc, R = W.R, T = W.T, TI = W.TI, LA = W.linkAttr;
  if (!R || !T) return;
  var D = function () { return W.doc; }, E = function () { return W.isEditing(); };
  var B = W.BLOCKS = {};
  var clone = function (o) { return JSON.parse(JSON.stringify(o || {})); };
  var ar = function (r) { return r && r !== 'auto' ? ' style="aspect-ratio:' + esc(String(r).replace(':', ' / ')) + '"' : ''; };
  var lines = function (v) { return String(v || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); };

  function def(type, o) {
    B[type] = o;
    W.TYPES[type] = { label: o.label, desc: o.desc, icon: o.icon || 'page' };
    var i = W.TYPE_ORDER.indexOf('divider'); if (i < 0) i = W.TYPE_ORDER.length; W.TYPE_ORDER.splice(i, 0, type);
    if (o.item) W.ITEM_NAME[type] = o.item;
    R[type] = o.r;
  }
  /* a button inside a tile / card / section. key: wire key; text field name */
  function btn(s, it, f, look, key, hasUrl) {
    var has = !!D().links[key] || !!hasUrl, text = (it || s)[f];
    if (!text && !E()) return '';
    var attr = ' data-link="' + key + '"' + (has && !E() ? ' role="button" tabindex="0"' : '');
    var cls = 'btn look-' + esc(look || 'filled') + (has ? ' linked' : '');
    return it ? TI(s, it, f, 'span', cls, 'Button text', { opt: 1, attr: attr }) : T(s, f, 'span', cls, 'Button text', { opt: 1 }).replace('<span ', '<span' + attr + ' ');
  }
  function addBtn(s, label) { return E() ? '<button class="addtile" data-additem="' + s.id + '">＋ ' + label + '</button>' : ''; }
  function emptyPic(cls, st) { return E() ? '<div class="gal-empty ' + cls + '"' + (st || '') + '><span><b>＋ Add picture</b></span></div>' : ''; }

  /* ---- make items and sections from the descriptions ---- */
  var mi = W.makeItem;
  W.makeItem = function (s) {
    var b = B[s.type]; if (!b || !b.item) return mi(s);
    var it = clone(b.idef); it.id = W.uid('i'); if (b.iinit) b.iinit(it, s); return it;
  };
  var ms = W.makeSection;
  W.makeSection = function (type) {
    var b = B[type]; if (!b) return ms(type);
    var s = Object.assign({ id: W.uid('s'), type: type, name: b.label, st: {}, bg: '', padT: null, padB: null }, clone(b.def));
    if (b.item) { s.items = []; for (var i = 0; i < (b.n || 3); i++) { var it = W.makeItem(s); if (b.seed) b.seed(it, i); s.items.push(it); } }
    return s;
  };
  var wo = W.outputs;
  W.outputs = function (s) {
    var b = B[s.type];
    if (b && b.outs === 'sec') return [{ k: '_', label: s[b.outBtn] || 'Button' }];
    if (b && b.outs) {
      var o = []; s.items.forEach(function (i) { o.push({ k: i.id, label: i.title || b.item }); if (i.btn) o.push({ k: i.id + '~b', label: (i.title || b.item) + ' button' }); }); return o;
    }
    var r = wo(s); if (s.type === 'cards') s.items.forEach(function (i) { if (i.btn) r.push({ k: i.id + '~b', label: (i.title || 'Card') + ' button' }); }); return r;
  };

  /* ================= the two tile pieces ================= */
  def('tiles', {
    label: 'Picture tiles', desc: 'Small tiles, each with a picture and a button. Loads like cards', icon: 'grid', item: 'tile', n: 4, outs: 'items',
    def: { minw: 170, ratio: '1:1', clear: false, btnLook: 'filled', filter: false },
    idef: { img: '', alt: '', title: 'Tile', btn: 'Open', url: '', bg: '' },
    seed: function (it, i) { it.title = 'Tile ' + (i + 1); },
    fields: [['minw', 'Tile size', 'sel', [[130, 'Tiny'], [170, 'Small'], [240, 'Medium'], [320, 'Large']]], ['ratio', 'Picture shape', 'sel', [['1:1', 'Square'], ['4:3', 'Classic (4:3)'], ['16:9', 'Wide (16:9)'], ['3:4', 'Tall'], ['auto', 'As the picture is']]], ['clear', 'See-through tiles (no box behind them)', 'tog'], ['btnLook', 'Button style', 'sel', [['filled', 'Filled'], ['outline', 'Outline']]]],
    ifields: [['img', 'Picture', 'pic', 'item'], ['alt', 'Picture description (for screen readers)', 'text'], ['btn', 'Button text (empty = no button)', 'text'], ['url', 'Button web address', 'text'], ['bg', 'Tile fill', 'color']],
    r: function (s) {
      var edit = E(), h = s.items.map(function (it) {
        var la = LA(s, it.id), bk = s.id + '|' + it.id + '~b', clickable = la.has || it.url;
        return '<div class="card tile' + (s.clear ? ' clear' : '') + (clickable ? ' clickable' : '') + '" data-iid="' + it.id + '"' + la.attr + (clickable && !edit && !la.has ? ' role="button" tabindex="0"' : '') + (it.bg ? ' style="background:' + esc(it.bg) + '"' : '') + '>' +
          (it.img ? '<img class="tile-img" src="' + esc(it.img) + '" alt="' + esc(it.alt) + '"' + ar(s.ratio) + '>' : emptyPic('tile-img', ar(s.ratio))) +
          TI(s, it, 'title', 'h4', '', 'Title', { opt: 1 }) + btn(s, it, 'btn', s.btnLook, bk, it.url) + '</div>';
      }).join('') + addBtn(s, 'Add tile');
      return '<div class="wrap"><div class="grid tilegrid" style="--minw:' + (+s.minw || 170) + 'px">' + h + '</div></div>';
    }
  });
  def('bigtile', {
    label: 'Big tile', desc: 'One large tile with a picture, words and a button. Can be see-through', icon: 'banner', outs: 'sec', outBtn: 'btn',
    def: { img: '', alt: '', h: 'Big tile', p: 'Say something about it here.', btn: 'Find out more', url: '', layout: 'over', hgt: 340, clear: false, align: 'left', btnLook: 'filled', fill: '' },
    fields: [['img', 'Picture', 'pic', 'sec'], ['alt', 'Picture description (for screen readers)', 'text'], ['layout', 'Layout', 'sel', [['over', 'Words on top of the picture'], ['left', 'Picture on the left'], ['right', 'Picture on the right']]], ['hgt', 'Height', 'sel', [[240, 'Short'], [340, 'Medium'], [480, 'Tall'], [640, 'Very tall']]], ['align', 'Words sit', 'sel', [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']]], ['clear', 'See-through (no box behind it)', 'tog'], ['fill', 'Tile fill', 'color'], ['btn', 'Button text (empty = no button)', 'text'], ['url', 'Button web address', 'text'], ['btnLook', 'Button style', 'sel', [['filled', 'Filled'], ['outline', 'Outline']]]],
    r: function (s) {
      var im = s.img ? '<img class="bt-img" src="' + esc(s.img) + '" alt="' + esc(s.alt) + '">' : emptyPic('bt-img');
      var body = '<div class="bt-body" style="text-align:' + esc(s.align || 'left') + '">' + T(s, 'h', 'h3', '', 'Heading', { opt: 1 }) + T(s, 'p', 'p', '', 'Text', { opt: 1, ml: 1 }) + btn(s, null, 'btn', s.btnLook, s.id + '|_', s.url) + '</div>';
      return '<div class="wrap"><div class="bigtile bt-' + esc(s.layout || 'over') + (s.clear ? ' clear' : '') + '" style="min-height:' + (+s.hgt || 340) + 'px' + (s.fill && !s.clear ? ';background:' + esc(s.fill) : '') + '">' + im + body + '</div></div>';
    }
  });

  /* ================= 20 more pieces ================= */
  def('stats', {
    label: 'Number strip', desc: 'Big numbers with labels, like players or SCPs', icon: 'grid', item: 'number', n: 3, def: { minw: 160 },
    idef: { num: '0', label: 'Label' }, seed: function (it, i) { it.num = ['120', '15', '9'][i] || '0'; it.label = ['Items', 'SCPs', 'Teams'][i] || 'Label'; },
    fields: [['minw', 'Box size', 'sel', [[120, 'Small'], [160, 'Medium'], [240, 'Large']]]], ifields: [],
    r: function (s) { return '<div class="wrap"><div class="grid bk-stats" style="--minw:' + (+s.minw || 160) + 'px">' + s.items.map(function (it) { return '<div class="bk-stat" data-iid="' + it.id + '">' + TI(s, it, 'num', 'b', '', '0') + TI(s, it, 'label', 'span', '', 'Label') + '</div>'; }).join('') + addBtn(s, 'Add number') + '</div></div>'; }
  });
  def('timeline', {
    label: 'Timeline', desc: 'Dated steps down the page, like a history or roadmap', icon: 'news', item: 'event', n: 3, def: {},
    idef: { date: '', title: 'Event', body: 'What happened.' }, seed: function (it, i) { it.date = ['2026', 'Spring', 'Summer'][i] || ''; },
    r: function (s) { return '<div class="wrap"><div class="bk-tl">' + s.items.map(function (it) { return '<div class="bk-tl-i" data-iid="' + it.id + '"><i aria-hidden="true"></i>' + TI(s, it, 'date', 'time', '', 'When', { opt: 1 }) + TI(s, it, 'title', 'h4', '', 'Title') + TI(s, it, 'body', 'p', '', 'Details', { opt: 1, ml: 1 }) + '</div>'; }).join('') + addBtn(s, 'Add event') + '</div></div>'; }
  });
  def('steps', {
    label: 'Numbered steps', desc: 'A how-to with 1, 2, 3', icon: 'list', item: 'step', n: 3, def: {},
    idef: { title: 'Step', body: 'Explain what to do.' }, seed: function (it, i) { it.title = 'Step ' + (i + 1); },
    r: function (s) { return '<div class="wrap"><ol class="bk-steps">' + s.items.map(function (it) { return '<li data-iid="' + it.id + '">' + TI(s, it, 'title', 'h4', '', 'Step title') + TI(s, it, 'body', 'p', '', 'Details', { opt: 1, ml: 1 }) + '</li>'; }).join('') + '</ol>' + addBtn(s, 'Add step') + '</div>'; }
  });
  def('callout', {
    label: 'Notice box', desc: 'A highlighted tip, warning or note', icon: 'banner',
    def: { tone: 'info', h: 'Good to know', body: 'Write the note here.' },
    fields: [['tone', 'Kind', 'sel', [['info', 'Information'], ['tip', 'Tip'], ['warn', 'Warning'], ['bad', 'Danger']]]],
    r: function (s) { var ic = { info: 'i', tip: '✓', warn: '!', bad: '×' }[s.tone] || 'i'; return '<div class="wrap"><div class="bk-co co-' + esc(s.tone || 'info') + '"><span class="co-i" aria-hidden="true">' + ic + '</span><div>' + T(s, 'h', 'h4', '', 'Heading', { opt: 1 }) + T(s, 'body', 'p', '', 'Text', { ml: 1 }) + '</div></div></div>'; }
  });
  def('quote', {
    label: 'Quote', desc: 'A big quotation with who said it', icon: 'text',
    def: { body: 'Write the quote here.', by: 'Someone', role: '', align: 'center' },
    fields: [['align', 'Alignment', 'sel', [['left', 'Left'], ['center', 'Centre']]]],
    r: function (s) { return '<div class="wrap"><blockquote class="bk-q" style="text-align:' + esc(s.align || 'center') + '">' + T(s, 'body', 'p', 'q-t', 'The quote', { ml: 1 }) + '<footer>' + T(s, 'by', 'b', '', 'Name', { opt: 1 }) + T(s, 'role', 'span', '', 'Role', { opt: 1 }) + '</footer></blockquote></div>'; }
  });
  def('checklist', {
    label: 'Checklist', desc: 'Ticked and unticked lines', icon: 'list', item: 'line', n: 3, def: {},
    idef: { title: 'Item', done: false }, seed: function (it, i) { it.title = ['Done thing', 'Next thing', 'Later thing'][i]; it.done = i === 0; },
    ifields: [['done', 'Ticked', 'tog']],
    r: function (s) { return '<div class="wrap"><ul class="bk-chk">' + s.items.map(function (it) { return '<li class="' + (it.done ? 'on' : '') + '" data-iid="' + it.id + '"><i aria-hidden="true">' + (it.done ? '✓' : '') + '</i>' + TI(s, it, 'title', 'span', '', 'Item') + '</li>'; }).join('') + '</ul>' + addBtn(s, 'Add line') + '</div>'; }
  });
  def('features', {
    label: 'Feature grid', desc: 'Small icon, title and a line of text, in a grid', icon: 'grid', item: 'feature', n: 3, def: { minw: 240 },
    idef: { icon: '★', title: 'Feature', body: 'What it does.' }, seed: function (it, i) { it.icon = ['★', '⚙', '✦'][i]; },
    fields: [['minw', 'Box size', 'sel', [[180, 'Small'], [240, 'Medium'], [320, 'Large']]]],
    r: function (s) { return '<div class="wrap"><div class="grid" style="--minw:' + (+s.minw || 240) + 'px">' + s.items.map(function (it) { return '<div class="bk-ft" data-iid="' + it.id + '">' + TI(s, it, 'icon', 'span', 'ft-i', '★') + TI(s, it, 'title', 'h4', '', 'Title') + TI(s, it, 'body', 'p', '', 'Text', { opt: 1, ml: 1 }) + '</div>'; }).join('') + addBtn(s, 'Add feature') + '</div></div>'; }
  });
  def('people', {
    label: 'People', desc: 'Round photo, name and role', icon: 'image', item: 'person', n: 3, def: { minw: 190 },
    idef: { img: '', alt: '', title: 'Name', sub: 'Role', body: '' }, seed: function (it, i) { it.title = 'Person ' + (i + 1); },
    ifields: [['img', 'Photo', 'pic', 'item'], ['alt', 'Photo description', 'text']],
    r: function (s) { return '<div class="wrap"><div class="grid" style="--minw:' + (+s.minw || 190) + 'px">' + s.items.map(function (it) { return '<div class="bk-pp" data-iid="' + it.id + '">' + (it.img ? '<img src="' + esc(it.img) + '" alt="' + esc(it.alt) + '">' : (E() ? '<div class="gal-empty pp-e"><span><b>＋</b></span></div>' : '<div class="pp-e"></div>')) + TI(s, it, 'title', 'h4', '', 'Name') + TI(s, it, 'sub', 'span', 'meta', 'Role', { opt: 1 }) + TI(s, it, 'body', 'p', '', 'About', { opt: 1, ml: 1 }) + '</div>'; }).join('') + addBtn(s, 'Add person') + '</div></div>'; }
  });
  def('countdown', {
    label: 'Countdown', desc: 'Counts down to a date, like a release', icon: 'play',
    def: { h: 'Coming soon', to: '', after: 'It is here!' },
    fields: [['to', 'Counts down to', 'date'], ['after', 'Words when it reaches zero', 'text']],
    r: function (s) { return '<div class="wrap"><div class="bk-cd" data-to="' + esc(s.to || '') + '" data-after="' + esc(s.after || '') + '">' + T(s, 'h', 'h3', '', 'Heading', { opt: 1 }) + '<div class="cd-n">' + ['d:Days', 'h:Hours', 'm:Minutes', 's:Seconds'].map(function (x) { var p = x.split(':'); return '<div><b data-u="' + p[0] + '">--</b><span>' + p[1] + '</span></div>'; }).join('') + '</div><p class="cd-done" hidden></p>' + (s.to ? '' : (E() ? '<p class="hint">Choose a date in the settings on the right.</p>' : '')) + '</div></div>'; }
  });
  def('tabs', {
    label: 'Tabs', desc: 'Click a tab to switch between short pages of text', icon: 'table', item: 'tab', n: 3, def: {},
    idef: { title: 'Tab', body: 'Write this tab here.' }, seed: function (it, i) { it.title = 'Tab ' + (i + 1); },
    r: function (s) {
      var edit = E(), cur = Math.min((W.bkTab && W.bkTab[s.id]) || 0, Math.max(0, s.items.length - 1));
      return '<div class="wrap"><div class="bk-tabs" data-sid2="' + s.id + '"><div class="tb-row" role="tablist">' + s.items.map(function (it, i) { return '<button type="button" role="tab" class="tb-b' + (i === cur ? ' on' : '') + '" data-bktab="' + i + '" data-iid="' + it.id + '">' + (edit ? TI(s, it, 'title', 'span', '', 'Tab') : esc(it.title)) + '</button>'; }).join('') + (edit ? '<button class="addtile slim" data-additem="' + s.id + '">＋ Add tab</button>' : '') + '</div>' +
        s.items.map(function (it, i) { return '<div class="tb-p" role="tabpanel" data-pn="' + i + '"' + (!edit && i !== cur ? ' hidden' : '') + '>' + TI(s, it, 'body', 'p', '', 'Text', { ml: 1 }) + '</div>'; }).join('') + '</div></div>';
    }
  });
  def('tags', {
    label: 'Tag pills', desc: 'A cloud of small labels that can link somewhere', icon: 'link', item: 'tag', n: 4, outs: 'items', def: { align: 'left' },
    idef: { title: 'Tag', url: '', c: '' }, seed: function (it, i) { it.title = ['Security', 'Medical', 'Engineering', 'Research'][i]; },
    fields: [['align', 'Alignment', 'sel', [['left', 'Left'], ['center', 'Centre']]]], ifields: [['url', 'Web address (optional)', 'text'], ['c', 'Colour', 'color']],
    r: function (s) { var jc = s.align === 'center' ? 'center' : 'flex-start'; return '<div class="wrap"><div class="bk-tags" style="justify-content:' + jc + '">' + s.items.map(function (it) { var la = LA(s, it.id), cl = la.has || it.url; return '<span class="bk-tag' + (cl ? ' linked' : '') + '" data-iid="' + it.id + '" data-link="' + s.id + '|' + it.id + '"' + (cl && !E() ? ' role="button" tabindex="0"' : '') + ' style="' + (it.c ? '--tg:' + esc(it.c) + ';' : '') + esc(W.stCss(s.st[it.id + '.title'])) + '" data-k="' + s.id + '|' + it.id + '|title" data-ph="Tag">' + esc(it.title) + '</span>'; }).join('') + addBtn(s, 'Add tag') + '</div></div>'; }
  });
  def('bars', {
    label: 'Progress bars', desc: 'Bars that show how far along something is', icon: 'list', item: 'bar', n: 3, def: {},
    idef: { title: 'Bar', pct: 50 }, seed: function (it, i) { it.title = ['Build', 'Art', 'Testing'][i]; it.pct = [80, 55, 30][i]; },
    ifields: [['pct', 'How full (0 to 100)', 'num']],
    r: function (s) { return '<div class="wrap"><div class="bk-bars">' + s.items.map(function (it) { var p = Math.max(0, Math.min(100, +it.pct || 0)); return '<div class="bk-bar" data-iid="' + it.id + '"><div class="b-t">' + TI(s, it, 'title', 'span', '', 'Name') + '<b>' + p + '%</b></div><div class="b-r"><i style="width:' + p + '%"></i></div></div>'; }).join('') + addBtn(s, 'Add bar') + '</div></div>'; }
  });
  def('split', {
    label: 'Picture and words', desc: 'A picture beside a heading, text and button', icon: 'image', outs: 'sec', outBtn: 'btn',
    def: { img: '', alt: '', h: 'Heading', body: 'Write about it here.', btn: '', url: '', side: 'left', ratio: '4:3', btnLook: 'filled' },
    fields: [['img', 'Picture', 'pic', 'sec'], ['alt', 'Picture description (for screen readers)', 'text'], ['side', 'Picture sits', 'sel', [['left', 'Left'], ['right', 'Right']]], ['ratio', 'Picture shape', 'sel', [['4:3', 'Classic (4:3)'], ['1:1', 'Square'], ['16:9', 'Wide (16:9)'], ['3:4', 'Tall']]], ['btn', 'Button text (empty = no button)', 'text'], ['url', 'Button web address', 'text'], ['btnLook', 'Button style', 'sel', [['filled', 'Filled'], ['outline', 'Outline']]]],
    r: function (s) { return '<div class="wrap"><div class="bk-sp sp-' + esc(s.side || 'left') + '"><div class="sp-pic">' + (s.img ? '<img src="' + esc(s.img) + '" alt="' + esc(s.alt) + '"' + ar(s.ratio) + '>' : emptyPic('sp-e', ar(s.ratio))) + '</div><div class="sp-tx">' + T(s, 'h', 'h3', '', 'Heading', { opt: 1 }) + T(s, 'body', 'p', '', 'Text', { opt: 1, ml: 1 }) + btn(s, null, 'btn', s.btnLook, s.id + '|_', s.url) + '</div></div></div>'; }
  });
  def('ticker', {
    label: 'Scrolling line', desc: 'One line of text that scrolls across, like a news ticker', icon: 'banner',
    def: { text: 'NEW UPDATE LIVE NOW  ·  JOIN THE DISCORD  ·  CHECK THE NEWS PAGE', speed: 30 },
    fields: [['speed', 'Seconds for one pass', 'sel', [[15, 'Fast'], [30, 'Medium'], [60, 'Slow']]]],
    r: function (s) { var t = esc(s.text || ''); return '<div class="bk-tick' + (E() ? ' ed' : '') + '">' + (E() ? T(s, 'text', 'span', 'tk-e', 'Scrolling text') : '<div class="tk-in" style="animation-duration:' + (+s.speed || 30) + 's">' + [0, 1, 2, 3].map(function () { return '<span>' + t + '</span>'; }).join('') + '</div>') + '</div>'; }
  });
  def('terminal', {
    label: 'Terminal box', desc: 'A dark box with green computer-style text', icon: 'page',
    def: { title: 'SITE-OS', body: '> access granted\n> loading file…\n> welcome, researcher' },
    r: function (s) { return '<div class="wrap"><div class="bk-term"><div class="tm-b"><i></i><i></i><i></i>' + T(s, 'title', 'span', '', 'Title', { opt: 1 }) + '</div>' + T(s, 'body', 'pre', 'tm-t', 'Type here', { ml: 1 }) + '</div></div>'; }
  });
  def('cta', {
    label: 'Call to action', desc: 'A wide band with a heading and one big button', icon: 'banner', outs: 'sec', outBtn: 'btn',
    def: { h: 'Ready to join?', p: 'One line that tells people why.', btn: 'Join now', url: '', tone: 'green', btnLook: 'filled' },
    fields: [['tone', 'Colour', 'sel', [['green', 'Green'], ['red', 'Red'], ['dark', 'Dark']]], ['btn', 'Button text', 'text'], ['url', 'Button web address', 'text'], ['btnLook', 'Button style', 'sel', [['filled', 'Filled'], ['outline', 'Outline']]]],
    r: function (s) { return '<div class="wrap"><div class="bk-cta cta-' + esc(s.tone || 'green') + '"><div>' + T(s, 'h', 'h3', '', 'Heading') + T(s, 'p', 'p', '', 'Text', { opt: 1, ml: 1 }) + '</div>' + btn(s, null, 'btn', s.btnLook, s.id + '|_', s.url) + '</div></div>'; }
  });
  def('bullets', {
    label: 'Bullet list', desc: 'A simple list with a mark you choose', icon: 'list', item: 'bullet', n: 3, def: { mark: '•' },
    idef: { title: 'Point', body: '' }, seed: function (it, i) { it.title = 'Point ' + (i + 1); },
    fields: [['mark', 'Mark', 'sel', [['•', 'Dot'], ['✓', 'Tick'], ['→', 'Arrow'], ['★', 'Star'], ['▸', 'Triangle']]]],
    r: function (s) { return '<div class="wrap"><ul class="bk-bl">' + s.items.map(function (it) { return '<li data-iid="' + it.id + '"><i aria-hidden="true">' + esc(s.mark || '•') + '</i><div>' + TI(s, it, 'title', 'b', '', 'Point') + TI(s, it, 'body', 'span', 'bl-s', 'More (optional)', { opt: 1, ml: 1 }) + '</div></li>'; }).join('') + '</ul>' + addBtn(s, 'Add point') + '</div>'; }
  });
  def('glossary', {
    label: 'Glossary', desc: 'Words and what they mean', icon: 'table', item: 'word', n: 3, def: {},
    idef: { title: 'Word', body: 'What it means.' }, seed: function (it, i) { it.title = ['Safe', 'Euclid', 'Keter'][i]; it.body = ['Easy to contain.', 'Hard to predict.', 'Very hard to contain.'][i]; },
    r: function (s) { return '<div class="wrap"><dl class="bk-gl">' + s.items.map(function (it) { return '<div data-iid="' + it.id + '">' + TI(s, it, 'title', 'dt', '', 'Word') + TI(s, it, 'body', 'dd', '', 'Meaning', { ml: 1 }) + '</div>'; }).join('') + '</dl>' + addBtn(s, 'Add word') + '</div>'; }
  });
  def('redacted', {
    label: 'Redacted text', desc: 'File-style text where [[marked words]] are blacked out', icon: 'text',
    def: { h: 'FILE: CLASSIFIED', body: 'Subject was last seen in [[Sector 7]] carrying [[a keycard]].', reveal: 'hover' },
    fields: [['reveal', 'Blacked-out words', 'sel', [['hover', 'Show when the mouse is over them'], ['click', 'Show when clicked'], ['never', 'Never show']]]],
    r: function (s) {
      var edit = E(), body = edit ? T(s, 'body', 'p', 'rd-t', 'Put [[double brackets]] around words to black them out', { ml: 1 }) : '<p class="rd-t">' + esc(s.body || '').replace(/\[\[([\s\S]*?)\]\]/g, '<span class="rd" tabindex="0">$1</span>') + '</p>';
      return '<div class="wrap"><div class="bk-rd rv-' + esc(s.reveal || 'hover') + '">' + T(s, 'h', 'h4', 'rd-h', 'Heading', { opt: 1 }) + body + '</div></div>';
    }
  });
  def('compare', {
    label: 'Compare columns', desc: 'Side-by-side boxes, like ranks or plans, with a button each', icon: 'table', item: 'column', n: 3, outs: 'items', def: { minw: 240, btnLook: 'filled' },
    idef: { title: 'Option', sub: '', body: 'First point\nSecond point', btn: '', url: '', hl: false },
    seed: function (it, i) { it.title = ['Basic', 'Standard', 'Pro'][i]; it.hl = i === 1; },
    fields: [['minw', 'Column size', 'sel', [[200, 'Small'], [240, 'Medium'], [320, 'Large']]], ['btnLook', 'Button style', 'sel', [['filled', 'Filled'], ['outline', 'Outline']]]],
    ifields: [['hl', 'Highlight this one', 'tog'], ['btn', 'Button text (empty = no button)', 'text'], ['url', 'Button web address', 'text']],
    r: function (s) {
      var edit = E();
      return '<div class="wrap"><div class="grid" style="--minw:' + (+s.minw || 240) + 'px">' + s.items.map(function (it) {
        var ls = lines(it.body);
        return '<div class="card bk-cmp' + (it.hl ? ' hl' : '') + '" data-iid="' + it.id + '">' + TI(s, it, 'title', 'h4', '', 'Name') + TI(s, it, 'sub', 'span', 'cmp-s', 'Price or small line', { opt: 1 }) +
          (edit ? TI(s, it, 'body', 'div', 'cmp-l ml', 'One point per line', { ml: 1 }) : '<ul class="cmp-l">' + ls.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>') + btn(s, it, 'btn', s.btnLook, s.id + '|' + it.id + '~b', it.url) + '</div>';
      }).join('') + addBtn(s, 'Add column') + '</div></div>';
    }
  });

  /* ================= small behaviours ================= */
  W.bkTab = W.bkTab || {};
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-bktab]');
    if (t && !E()) {
      var box = t.closest('.bk-tabs'), i = +t.getAttribute('data-bktab'); W.bkTab[box.getAttribute('data-sid2')] = i;
      box.querySelectorAll('.tb-b').forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', String(k === i)); });
      box.querySelectorAll('.tb-p').forEach(function (p, k) { p.hidden = k !== i; });
    }
    var rd = e.target.closest && e.target.closest('.rv-click .rd'); if (rd) rd.classList.toggle('on');
  });
  function cd() {
    var all = document.querySelectorAll('.bk-cd'); if (!all.length) return;
    all.forEach(function (el) {
      var t = Date.parse(el.getAttribute('data-to') || ''), n = el.querySelector('.cd-n'), d = el.querySelector('.cd-done');
      if (isNaN(t)) { el.querySelectorAll('[data-u]').forEach(function (b) { b.textContent = '--'; }); return; }
      var left = Math.max(0, t - Date.now()), done = left === 0 && !!el.getAttribute('data-after');
      var v = { d: Math.floor(left / 86400000), h: Math.floor(left / 3600000) % 24, m: Math.floor(left / 60000) % 60, s: Math.floor(left / 1000) % 60 };
      el.querySelectorAll('[data-u]').forEach(function (b) { var k = b.getAttribute('data-u'); b.textContent = k === 'd' ? v[k] : ('0' + v[k]).slice(-2); });
      if (d) { d.hidden = !done; d.textContent = el.getAttribute('data-after') || ''; } if (n) n.hidden = done;
    });
  }
  setInterval(cd, 1000); W.on('rendered', cd);

  W.render();
})();
