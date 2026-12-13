/* model.js: the document behind the site (pages > sections > items), wires (links),
   undo/redo, saving in this browser, and the edits.js export. */
(function () {
  'use strict';
  var W = window.W = {};
  var KEY = 'scp-wiki-doc-v2';
  var n = 0;
  W.uid = function (p) { n++; return p + Date.now().toString(36).slice(-4) + n.toString(36) + Math.random().toString(36).slice(2, 4); };
  W.esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var L = {};
  W.on = function (e, f) { (L[e] = L[e] || []).push(f); };
  W.emit = function (e, a) { (L[e] || []).forEach(function (f) { f(a); }); };
  W.mode = { edit: false, preview: false };
  W.isEditing = function () { return W.mode.edit && !W.mode.preview; };
  W.today = function () { return new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); };

  W.FONTS = [
    ['Barlow Condensed', '"Barlow Condensed", "Arial Narrow", sans-serif'], ['IBM Plex Sans', '"IBM Plex Sans", system-ui, sans-serif'],
    ['IBM Plex Mono', '"IBM Plex Mono", ui-monospace, monospace'], ['Inter', '"Inter", system-ui, sans-serif'],
    ['Oswald', '"Oswald", "Arial Narrow", sans-serif'], ['Rajdhani', '"Rajdhani", system-ui, sans-serif'],
    ['Orbitron', '"Orbitron", system-ui, sans-serif'], ['Space Grotesk', '"Space Grotesk", system-ui, sans-serif'],
    ['Playfair Display', '"Playfair Display", Georgia, serif'], ['Roboto Slab', '"Roboto Slab", Georgia, serif'],
    ['Arial', 'Arial, Helvetica, sans-serif'], ['Georgia', 'Georgia, serif'], ['Courier New', '"Courier New", monospace']
  ];
  W.fontCss = function (name) { var f = W.FONTS.filter(function (x) { return x[0] === name; })[0]; return f ? f[1] : null; };
  W.THEME_DEFAULT = { accent: '#2ee06b', bg: '#07090a', surface: '', text: '', muted: '', fd: 'Barlow Condensed', fb: 'IBM Plex Sans', radius: 10, btnR: 6, topH: 62, topOpacity: 94, topColor: '', topFont: '', topSize: 12, navStyle: 'underline', topSticky: true, width: 1180 };
  W.THEMES = [
    { name: 'Foundation green', accent: '#2ee06b', bg: '#07090a', surface: '', text: '', muted: '' },
    { name: 'Ocean blue', accent: '#3fa9f5', bg: '#060b12', surface: '', text: '', muted: '' },
    { name: 'Alert red', accent: '#ff4b3e', bg: '#0b0707', surface: '', text: '', muted: '' },
    { name: 'Amber', accent: '#e0a526', bg: '#0b0905', surface: '', text: '', muted: '' },
    { name: 'Violet', accent: '#b48cff', bg: '#09070e', surface: '', text: '', muted: '' },
    { name: 'Light', accent: '#0a8f3c', bg: '#f1f4f2', surface: '#ffffff', text: '#101614', muted: '#56635e' },
    { name: 'Paper warm', accent: '#c2410c', bg: '#faf5ee', surface: '#ffffff', text: '#1f1b16', muted: '#6b6257' }
  ];
  W.ACCENTS = ['#2ee06b', '#3fd8e0', '#e5372e', '#e0a526', '#ff8a3d', '#b48cff'];

  W.TYPES = {
    title: { label: 'Title', desc: 'A page or section heading', icon: 'text' },
    text: { label: 'Text', desc: 'A heading with a paragraph', icon: 'page' },
    cards: { label: 'Cards', desc: 'A grid of cards, like SCPs or teams', icon: 'grid' },
    table: { label: 'Table', desc: 'Rows and columns, like the armory', icon: 'table' },
    faq: { label: 'Questions', desc: 'Click-to-open question and answer list', icon: 'list' },
    news: { label: 'News list', desc: 'Dated updates', icon: 'news' },
    banner: { label: 'Alert banner', desc: 'Picture banner with a button', icon: 'banner' },
    hero: { label: 'Hero', desc: 'Big picture, title and stats', icon: 'image' },
    picture: { label: 'Picture', desc: 'A single image with a caption', icon: 'image' },
    button: { label: 'Button', desc: 'A button you can wire anywhere', icon: 'button' },
    gallery: { label: 'Gallery', desc: 'A grid of pictures', icon: 'image' },
    slides: { label: 'Rotating pictures', desc: 'Pictures that fade in and out on their own', icon: 'image' },
    embed: { label: 'Video / embed', desc: 'YouTube or any web page', icon: 'play' },
    links: { label: 'Link buttons', desc: 'A row of buttons, e.g. Discord and Roblox', icon: 'link' },
    poll: { label: 'Poll', desc: 'Visitors vote and see live results', icon: 'list' },
    comments: { label: 'Comments and reactions', desc: 'Visitors react and leave comments', icon: 'page' },
    guestbook: { label: 'Guestbook', desc: 'Visitors sign a short message', icon: 'page' },
    qa: { label: 'Questions and answers', desc: 'Visitors ask, anyone can reply, staff answers stand out', icon: 'page' },
    reviews: { label: 'Reviews and star rating', desc: 'Visitors give 1 to 5 stars and an optional review', icon: 'page' },
    helpful: { label: 'Was this helpful?', desc: 'A thumbs up and thumbs down with live counts', icon: 'page' },
    divider: { label: 'Divider', desc: 'A thin line', icon: 'divider' },
    spacer: { label: 'Space', desc: 'Empty space', icon: 'spacer' }
  };
  W.TYPE_ORDER = ['title', 'text', 'cards', 'table', 'faq', 'news', 'banner', 'hero', 'picture', 'gallery', 'slides', 'embed', 'links', 'poll', 'comments', 'guestbook', 'qa', 'reviews', 'helpful', 'button', 'divider', 'spacer'];
  W.ITEM_NAME = { cards: 'card', table: 'row', faq: 'question', news: 'post', hero: 'stat', gallery: 'picture', slides: 'picture', links: 'link', poll: 'option' };

  W.makeItem = function (s) {
    var id = W.uid('i'), t = s.type;
    if (t === 'cards') return { id: id, tag: '', tagColor: '#2ee06b', swatch: '', img: '', title: 'New card', sub: '', text: 'Describe it here.', meta: '', bg: '', details: '', tips: [], banner: '', base: '', slots: '', cost: '', access: '', ranks: '', gear: '', tags: '' };
    if (t === 'faq') return { id: id, title: 'New question', body: 'Write the answer here.', tags: '' };
    if (t === 'news') return { id: id, date: W.today(), title: 'New post', body: 'Write your update here.', tags: '' };
    if (t === 'hero') return { id: id, num: '0', label: 'Label' };
    if (t === 'gallery' || t === 'slides') return { id: id, img: '', alt: '', caption: '' };
    if (t === 'links') return { id: id, label: 'New link', url: '' };
    if (t === 'poll') return { id: id, label: 'Option' };
    if (t === 'table') { var r = { id: id }; s.cols.forEach(function (c, i) { r[c.id] = i === 0 ? 'New row' : ''; }); return r; }
    return null;
  };
  W.makeSection = function (type) {
    var s = { id: W.uid('s'), type: type, name: W.TYPES[type].label, st: {}, bg: '', padT: null, padB: null };
    var add = function (k) { for (var i = 0; i < k; i++) { var it = W.makeItem(s); if (s.type === 'cards') it.title = 'Card ' + (i + 1); s.items.push(it); } };
    if (type === 'hero') { Object.assign(s, { img: 'img/hero.jpg', alt: '', h1a: 'Page', h1b: 'Title', lede: 'Write a short introduction here.', upd: '', hgt: 300, items: [] }); add(3); }
    else if (type === 'title') Object.assign(s, { size: 'page', h: 'New title', p: 'A short line that explains this page.', link: '' });
    else if (type === 'text') Object.assign(s, { h: 'Heading', body: 'Write something here. Click this text to change it.', align: '' });
    else if (type === 'cards') { Object.assign(s, { items: [], filter: false, minw: 260 }); add(3); }
    else if (type === 'table') { s.cols = [{ id: W.uid('c'), label: 'Name' }, { id: W.uid('c'), label: 'Detail' }, { id: W.uid('c'), label: 'Notes' }]; s.items = []; add(2); }
    else if (type === 'faq') { s.items = []; add(2); }
    else if (type === 'news') { s.items = []; add(2); }
    else if (type === 'banner') Object.assign(s, { img: 'img/breach.jpg', alt: '', status: 'Alert', h: 'Big announcement', p: 'Tell visitors what is happening.', btn: 'Learn more', tone: 'red' });
    else if (type === 'picture') Object.assign(s, { img: '', alt: '', caption: '', w: 'wide' });
    else if (type === 'button') Object.assign(s, { label: 'Click here', align: 'left', look: 'filled' });
    else if (type === 'spacer') s.h = 48;
    else if (type === 'gallery') { Object.assign(s, { minw: 280, items: [] }); add(3); }
    else if (type === 'slides') { Object.assign(s, { w: 'wide', ratio: '16:9', fit: 'cover', fx: 'fade', inMs: 1200, outMs: 1200, holdMs: 4000, gapMs: 0, startMs: 0, shuf: false, kb: false, arrows: true, dots: true, hov: true, auto: true, items: [] }); add(3); }
    else if (type === 'poll') { Object.assign(s, { h: 'Poll', q: 'Which team should we cover next?', show: 'after', need: 'none', change: true, closes: '', items: [] }); add(3); s.items.forEach(function (it, i) { it.label = ['Security', 'Medical', 'Engineering'][i] || 'Option ' + (i + 1); }); }
    else if (type === 'comments') Object.assign(s, { h: 'What do you think?', reacts: true, emojis: '👍 ❤️ 😮 😂 🔥', comments: true, need: 'none', maxLen: 400, noLinks: true });
    else if (type === 'guestbook') Object.assign(s, { h: 'Sign the guestbook', reacts: false, comments: true, need: 'none', maxLen: 160, noLinks: true, ph: 'Say hello', btn: 'Sign' });
    else if (type === 'qa') Object.assign(s, { h: 'Questions and answers', reacts: false, comments: true, need: 'none', maxLen: 300, noLinks: true, ph: 'Ask a question', btn: 'Ask' });
    else if (type === 'reviews') Object.assign(s, { h: 'Reviews', reacts: false, comments: true, need: 'none', maxLen: 300, noLinks: true, ph: 'Write a review (optional)', btn: 'Post review' });
    else if (type === 'helpful') Object.assign(s, { h: 'Was this helpful?', reacts: true, emojis: '👍 👎', comments: false, need: 'none' });
    else if (type === 'embed') Object.assign(s, { url: '', ratio: '16:9', title: '' });
    else if (type === 'links') { Object.assign(s, { align: 'left', look: 'filled', items: [] }); add(2); s.items[0].label = 'Discord'; s.items[1].label = 'Play on Roblox'; }
    return s;
  };
  /* things in a section that can be clicked, and so can have a wire */
  W.outputs = function (s) {
    if (s.type === 'links') return s.items.map(function (i) { return { k: i.id, label: i.label || 'Link' }; });
    if (s.type === 'cards') return s.items.map(function (i) { return { k: i.id, label: i.title || 'Card' }; });
    if (s.type === 'title') return [{ k: '_', label: s.link || 'Link text' }];
    if (s.type === 'banner') return [{ k: '_', label: s.btn || 'Button' }];
    if (s.type === 'button') return [{ k: '_', label: s.label || 'Button' }];
    if (s.type === 'picture') return [{ k: '_', label: 'Picture' }];
    return [];
  };

  /* ---------- seed from data.js ---------- */
  function seed() {
    var S = window.SITE, d = { theme: Object.assign({}, W.THEME_DEFAULT),
      g: { brand: S.name, tag: 'WIKI', foot: 'Fan-made wiki for ' + S.name + '.', credit: 'SCP Foundation content is available under CC BY-SA 3.0 from scp-wiki.wikidot.com.', announce: '', announceOn: false }, st: {}, pages: [], secs: {}, links: {}, extras: {}, nodes: {} };
    var clsCol = { safe: '#2ee06b', euclid: '#e0a526', keter: '#e5372e' };
    function pg(id, title) { var p = { id: id, title: title, nav: true, sections: [] }; d.pages.push(p); return p; }
    function put(p, s) { d.secs[s.id] = s; p.sections.push(s.id); return s; }
    function ttl(p, size, h, para, link) { var s = W.makeSection('title'); Object.assign(s, { size: size, h: h, p: para || '', link: link || '', name: h + ' heading' }); return put(p, s); }
    function scpCards(list, name) {
      var s = W.makeSection('cards'); s.name = name; s.items = list.map(function (x) {
        var it = W.makeItem(s); Object.assign(it, { tag: x.cls, tagColor: clsCol[x.cls.toLowerCase()] || '#2ee06b', title: x.id + ' · ' + x.name, text: x.summary, meta: x.zone, details: x.details, tips: x.tips || [] }); return it; }); return s; }
    function teamCards(list, name) {
      var s = W.makeSection('cards'); s.name = name; s.look = 'file'; s.minw = 340; s.items = list.map(function (t) {
        var it = W.makeItem(s); Object.assign(it, { swatch: t.color, title: t.name, sub: t.role, text: t.blurb, details: t.blurb }); return it; }); return s; }
    var home = pg('home', 'Home'), scps = pg('scps', 'SCPs'), teams = pg('teams', 'Teams'), arm = pg('armory', 'Armory'), gd = pg('guides', 'Guides'), nw = pg('news', 'News');
    var hero = W.makeSection('hero'); Object.assign(hero, { name: 'Hero', h1a: 'SCP: Site', h1b: 'Management', alt: 'A masked agent in a hat aims a pistol in a dark corridor, with the foundation emblem glowing green and red behind them.',
      lede: 'The fan reference for SCP: Site Management on Roblox. SCPs, teams, the armory, guides and news in one place.', upd: 'Last updated: ' + S.updated });
    hero.items = [[S.scps.length, 'SCPs documented'], [S.teams.length, 'Teams'], [S.armory.length, 'Armory items'], [S.guides.length, 'Guides']].map(function (a) { return { id: W.uid('i'), num: String(a[0]), label: a[1] }; });
    put(home, hero);
    var t1 = ttl(home, 'section', 'Featured SCPs', '', 'See all SCPs'); d.links[t1.id + '|_'] = 'p:scps';
    put(home, scpCards(S.scps.slice(0, 3), 'Featured SCPs'));
    var t2 = ttl(home, 'section', 'Teams', '', 'See all teams'); d.links[t2.id + '|_'] = 'p:teams';
    put(home, teamCards(S.teams.slice(0, 3), 'Featured teams'));
    var ban = W.makeSection('banner'); Object.assign(ban, { name: 'Breach banner', status: 'Containment breach', h: 'Know the protocol before the alarm sounds', p: 'When an SCP escapes, every second counts. Read what each team should do and where to go.', btn: 'Read the breach guide' });
    put(home, ban); d.links[ban.id + '|_'] = 'p:guides';
    ttl(scps, 'page', 'SCPs', 'Every anomaly in the game. Select one for containment notes and tips.');
    var sc = scpCards(S.scps, 'All SCPs'); sc.filter = true; put(scps, sc);
    ttl(teams, 'page', 'Teams', 'Pick a role and learn what it can do.'); put(teams, teamCards(S.teams, 'All teams'));
    ttl(arm, 'page', 'Armory', 'Weapons, gadgets and gear, with the clearance each one needs.');
    var tb = W.makeSection('table'); tb.name = 'Armory table'; tb.cols = ['Item', 'Type', 'Access', 'Notes'].map(function (l) { return { id: W.uid('c'), label: l }; }); tb.cols[2].mono = true;
    tb.items = S.armory.map(function (a) { var r = { id: W.uid('i') }; r[tb.cols[0].id] = a.name; r[tb.cols[1].id] = a.type; r[tb.cols[2].id] = a.access; r[tb.cols[3].id] = a.note; return r; }); put(arm, tb);
    ttl(gd, 'page', 'Guides', 'New to the site? Start here.');
    var fq = W.makeSection('faq'); fq.name = 'Guide list'; fq.items = S.guides.map(function (g) { return { id: W.uid('i'), title: g.title, body: g.body }; }); put(gd, fq);
    ttl(nw, 'page', 'News', 'Updates and events.');
    var nl = W.makeSection('news'); nl.name = 'News list'; nl.items = S.news.map(function (x) { return { id: W.uid('i'), date: x.date, title: x.title, body: x.body }; }); put(nw, nl);
    return d;
  }

  /* ---------- lookups ---------- */
  W.page = function (id) { return W.doc.pages.filter(function (p) { return p.id === id; })[0]; };
  W.pageOf = function (sid) { return W.doc.pages.filter(function (p) { return p.sections.indexOf(sid) >= 0; })[0]; };
  W.targets = function () {
    var d = W.doc, out = { pages: [], secs: [], extras: [] };
    d.pages.forEach(function (p) {
      out.pages.push({ ref: 'p:' + p.id, label: 'Page: ' + p.title });
      p.sections.forEach(function (sid) { var s = d.secs[sid]; if (s && s.type !== 'divider' && s.type !== 'spacer') out.secs.push({ ref: 's:' + sid, label: p.title + ' › ' + s.name }); });
    });
    Object.keys(d.extras).forEach(function (id) { var x = d.extras[id]; out.extras.push({ ref: 'x:' + id, label: (x.kind === 'url' ? 'Web link: ' : 'Popup: ') + x.title }); });
    return out;
  };
  W.targetLabel = function (ref) {
    if (!ref) return '';
    var all = W.targets(), a = all.pages.concat(all.secs, all.extras).filter(function (t) { return t.ref === ref; })[0]; return a ? a.label : '';
  };
  W.cleanLinks = function () {
    var d = W.doc, valid = { 'g|announce': 1 }, ok = {};
    Object.keys(d.secs).forEach(function (sid) { if (!W.pageOf(sid)) return; valid[sid + '|_'] = 1; (d.secs[sid].items || []).forEach(function (i) { valid[sid + '|' + i.id] = 1; valid[sid + '|' + i.id + '~b'] = 1; }); });
    W.targets().pages.concat(W.targets().secs, W.targets().extras).forEach(function (t) { ok[t.ref] = 1; });
    Object.keys(d.links).forEach(function (k) { if (!valid[k] || !ok[d.links[k]]) delete d.links[k]; });
    Object.keys(d.nodes).forEach(function (k) { if (!ok[k]) delete d.nodes[k]; });
  };

  /* ---------- editing operations ---------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  W.slug = function (t) {
    var b = String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'page', id = b, i = 2;
    while (W.page(id)) id = b + '-' + (i++); return id;
  };
  W.ops = {
    addSection: function (type, pageId, index) {
      var p = W.page(pageId), s = W.makeSection(type);
      if (type === 'title' && p.sections.length) { s.size = 'section'; s.h = 'New heading'; s.p = ''; }
      W.doc.secs[s.id] = s; p.sections.splice(index == null ? p.sections.length : index, 0, s.id); return s;
    },
    moveSection: function (sid, dir) {
      var p = W.pageOf(sid), i = p.sections.indexOf(sid), j = i + dir; if (j < 0 || j >= p.sections.length) return false;
      p.sections.splice(i, 1); p.sections.splice(j, 0, sid); return true;
    },
    dupSection: function (sid) {
      var d = W.doc, p = W.pageOf(sid), o = d.secs[sid], c = clone(o), map = {};
      c.id = W.uid('s'); c.name = o.name + ' copy';
      (c.items || []).forEach(function (it, k) { var nid = W.uid('i'); map[it.id] = nid; Object.keys(c.st).forEach(function (key) { if (key.indexOf(it.id + '.') === 0) { c.st[nid + key.slice(it.id.length)] = c.st[key]; delete c.st[key]; } }); it.id = nid; });
      Object.keys(d.links).slice().forEach(function (k) { var a = k.split('|'); if (a[0] === sid) d.links[c.id + '|' + (a[1] === '_' ? '_' : (map[a[1].replace(/~b$/, '')] ? map[a[1].replace(/~b$/, '')] + (/~b$/.test(a[1]) ? '~b' : '') : a[1]))] = d.links[k]; });
      d.secs[c.id] = c; p.sections.splice(p.sections.indexOf(sid) + 1, 0, c.id); return c;
    },
    delSection: function (sid) { var p = W.pageOf(sid); p.sections.splice(p.sections.indexOf(sid), 1); delete W.doc.secs[sid]; W.cleanLinks(); },
    addItem: function (sid) { var s = W.doc.secs[sid], it = W.makeItem(s); s.items.push(it); return it; },
    moveItem: function (sid, iid, dir) {
      var a = W.doc.secs[sid].items, i = a.findIndex(function (x) { return x.id === iid; }), j = i + dir; if (j < 0 || j >= a.length) return false;
      var t = a[i]; a[i] = a[j]; a[j] = t; return true;
    },
    dupItem: function (sid, iid) {
      var s = W.doc.secs[sid], i = s.items.findIndex(function (x) { return x.id === iid; }), c = clone(s.items[i]); c.id = W.uid('i');
      Object.keys(s.st).slice().forEach(function (k) { if (k.indexOf(iid + '.') === 0) s.st[c.id + k.slice(iid.length)] = s.st[k]; });
      var lk = W.doc.links[sid + '|' + iid]; if (lk) W.doc.links[sid + '|' + c.id] = lk;
      var lk2 = W.doc.links[sid + '|' + iid + '~b']; if (lk2) W.doc.links[sid + '|' + c.id + '~b'] = lk2;
      s.items.splice(i + 1, 0, c); return c;
    },
    delItem: function (sid, iid) {
      var s = W.doc.secs[sid]; s.items = s.items.filter(function (x) { return x.id !== iid; });
      Object.keys(s.st).slice().forEach(function (k) { if (k.indexOf(iid + '.') === 0) delete s.st[k]; }); W.cleanLinks();
    },
    addPage: function (title) {
      var p = { id: W.slug(title), title: title, nav: true, sections: [] }; W.doc.pages.push(p);
      var s = W.makeSection('title'); s.h = title; s.name = title + ' heading'; W.doc.secs[s.id] = s; p.sections.push(s.id); return p;
    },
    dupPage: function (id) {
      var o = W.page(id), p = { id: W.slug(o.title + ' copy'), title: o.title + ' copy', nav: false, sections: [] };
      W.doc.pages.splice(W.doc.pages.indexOf(o) + 1, 0, p);
      o.sections.forEach(function (sid) { var c = W.ops.dupSection(sid); var q = W.pageOf(c.id); q.sections.splice(q.sections.indexOf(c.id), 1); c.name = W.doc.secs[sid].name; p.sections.push(c.id); });
      return p;
    },
    delPage: function (id) {
      var d = W.doc; if (d.pages.length < 2) return false; var p = W.page(id);
      p.sections.forEach(function (sid) { delete d.secs[sid]; }); d.pages.splice(d.pages.indexOf(p), 1); W.cleanLinks(); return true;
    },
    movePage: function (id, dir) {
      var a = W.doc.pages, i = a.findIndex(function (p) { return p.id === id; }), j = i + dir; if (j < 0 || j >= a.length) return false;
      var t = a[i]; a[i] = a[j]; a[j] = t; return true;
    },
    addExtra: function (kind) {
      var id = W.uid('x'); W.doc.extras[id] = kind === 'url' ? { id: id, kind: 'url', title: 'Web link', url: 'https://' } : { id: id, kind: 'popup', title: 'New popup', text: 'Write what visitors should see.' }; return W.doc.extras[id];
    },
    delExtra: function (id) { delete W.doc.extras[id]; W.cleanLinks(); },
    setLink: function (key, ref) { if (ref) W.doc.links[key] = ref; else delete W.doc.links[key]; }
  };

  /* ---------- text fields addressed by key (data-k in the page) ---------- */
  W.resolve = function (k) {
    var d = W.doc;
    if (k.indexOf('g:') === 0) { var f = k.slice(2); return { get: function () { return d.g[f] || ''; }, set: function (v) { d.g[f] = v; }, holder: d.st, key: k }; }
    if (k.indexOf('pg:') === 0) { var p = W.page(k.slice(3)); return p && { get: function () { return p.title; }, set: function (v) { p.title = v; }, holder: d.st, key: k }; }
    var a = k.split('|'), s = d.secs[a[0]]; if (!s) return null;
    if (a.length === 2) return { sec: s, get: function () { return s[a[1]] || ''; }, set: function (v) { s[a[1]] = v; }, holder: s.st, key: a[1] };
    if (a[1] === '_c') { var c = s.cols.filter(function (x) { return x.id === a[2]; })[0]; return c && { sec: s, col: c, get: function () { return c.label; }, set: function (v) { c.label = v; }, holder: s.st, key: '_c.' + a[2] }; }
    var it = s.items.filter(function (x) { return x.id === a[1]; })[0]; if (!it) return null;
    return { sec: s, item: it, get: function () { return it[a[2]] || ''; }, set: function (v) { it[a[2]] = v; }, holder: s.st, key: a[1] + '.' + a[2] };
  };

  /* ---------- history, saving, loading ---------- */
  var H = { s: [], i: -1 }, saveT, lastJ = '';
  W.rev = 0; W.saveState = 'saved';
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify({ rev: W.rev, doc: W.doc })); W.saveState = 'saved'; } catch (e) { W.saveState = 'failed'; }
    W.emit('savestate');
  }
  W.commit = function () {
    var j = JSON.stringify(W.doc); if (j === lastJ) return; lastJ = j;
    H.s.splice(H.i + 1); H.s.push(j); H.i = H.s.length - 1;
    var tot = 0; while (H.s.length > 2 && (H.s.length > 80 || (tot = H.s.reduce(function (a, b) { return a + b.length; }, 0)) > 30e6)) { H.s.shift(); H.i--; }
    W.rev = Date.now(); W.saveState = 'saving'; W.emit('savestate'); clearTimeout(saveT); saveT = setTimeout(persist, 350); W.emit('history');
  };
  function restore() { W.doc = JSON.parse(H.s[H.i]); lastJ = H.s[H.i]; W.rev = Date.now(); clearTimeout(saveT); saveT = setTimeout(persist, 350); W.emit('restore'); W.emit('history'); }
  W.undo = function () { if (H.i > 0) { H.i--; restore(); return true; } return false; };
  W.redo = function () { if (H.i < H.s.length - 1) { H.i++; restore(); return true; } return false; };
  W.canUndo = function () { return H.i > 0; }; W.canRedo = function () { return H.i < H.s.length - 1; };
  W.flush = function () { clearTimeout(saveT); persist(); };

  function fix(d) {
    d.theme = Object.assign({}, W.THEME_DEFAULT, d.theme || {});
    d.g = d.g || {}; if (d.g.credit == null) d.g.credit = 'SCP Foundation content is available under CC BY-SA 3.0 from scp-wiki.wikidot.com.';
    d.settings = d.settings || {}; d.settings.discord = Object.assign({ clientId: '', modIds: [], allowCode: true }, d.settings.discord || {}); d.settings.github = Object.assign({ owner: '', repo: '', branch: 'main', path: 'edits.js' }, d.settings.github || {});
    if (!Array.isArray(d.roles) || !d.roles.length) d.roles = [
      { id: 'owner', name: 'Owner', icon: '👑', c1: '#ffd54a', c2: '#ff9f1a', ang: 90 },
      { id: 'editor', name: 'Editor', icon: '✏️', c1: '#4ad8ff', c2: '#2e7bff', ang: 90 },
      { id: 'mod', name: 'Community mod', icon: '🛡️', c1: '#2ee06b', c2: '#14a8a0', ang: 90 },
      { id: 'vip', name: 'VIP', icon: '⭐', c1: '#ff7ad9', c2: '#9a6bff', ang: 90 } ];
    if (!d.roleOf) d.roleOf = {};
    d.g = d.g || {}; d.st = d.st || {}; d.links = d.links || {}; d.extras = d.extras || {}; d.nodes = d.nodes || {};
    if (!d.pages || !d.pages.length) return seed();
    return d;
  }
  W.load = function () {
    var file = window.SITE_EDITS && window.SITE_EDITS.doc ? window.SITE_EDITS : null, draft = null;
    try { draft = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (draft && draft.doc && (!file || (draft.rev || 0) > (file.rev || 0))) { W.doc = fix(draft.doc); W.rev = draft.rev || 0; W.hasDraft = !!file; }
    else if (file) { W.doc = fix(file.doc); W.rev = file.rev || 0; }
    else W.doc = fix(seed());
    W.cleanLinks(); lastJ = JSON.stringify(W.doc); H.s = [lastJ]; H.i = 0;
  };
  W.fix = fix;
  W.adopt = function (doc, rev) { W.doc = fix(doc); W.rev = rev || Date.now(); W.cleanLinks(); lastJ = JSON.stringify(W.doc); H.s = [lastJ]; H.i = 0; clearTimeout(saveT); W.emit('history'); };
  W.published = function () { return window.SITE_EDITS && window.SITE_EDITS.doc ? window.SITE_EDITS : null; };
  W.discardDraft = function () { try { localStorage.removeItem(KEY); } catch (e) {} };
  W.resetAll = function () { W.discardDraft(); window.SITE_EDITS = {}; W.doc = fix(seed()); W.cleanLinks(); lastJ = ''; W.commit(); W.emit('restore'); };
  W.exportText = function () {
    return '/* Saved by mod edit mode. Upload this file to your host in place of the old edits.js. */\nwindow.SITE_EDITS = ' + JSON.stringify({ rev: W.rev || Date.now(), doc: W.doc }) + ';\n';
  };
})();
