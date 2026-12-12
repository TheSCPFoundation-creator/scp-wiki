/* social.js: polls, reactions and comments.
   Everything is stored in your own free Firebase database (the same one the Community tab uses). No account needed to react or vote,
   unless you turn on "Discord sign-in required" for that section. */
(function () {
  'use strict';
  var W = window.W, esc = W.esc, C = W.cm;
  function $(s, r) { return (r || document).querySelector(s); }
  function all(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function ls(k, v) { try { var s = window.localStorage; if (v === undefined) return s.getItem(k); if (v === null) s.removeItem(k); else s.setItem(k, v); } catch (e) {} return null; }
  function base() { return C && C.base ? C.base() : ''; }
  function editing() { return W.mode.edit && !W.mode.preview; }
  function sec(sid) { return W.doc.secs[sid]; }
  function dev() { var d = ls('scp-dev'); if (!d) { d = 'g' + Math.random().toString(36).slice(2, 12); ls('scp-dev', d); } return d; }
  function voter() { return W.user && W.user.id ? 'd' + String(W.user.id).replace(/[^0-9]/g, '') : dev(); }
  function mkey(s) { return String(s).replace(/[.$#\[\]\/\u0000-\u001f]/g, '_').slice(0, 40); }
  function call(method, path, body) {
    return fetch(base() + '/' + path + '.json', { method: method, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function ago(t) { var s = Math.max(0, Math.floor((Date.now() - t) / 1000)); if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; var d = Math.floor(s / 86400); return d < 30 ? d + (d === 1 ? ' day ago' : ' days ago') : new Date(t).toLocaleDateString('en-GB'); }
  var banned = null, banAt = 0;
  function loadBans() { if (banned && Date.now() - banAt < 60000) return Promise.resolve(banned); return call('GET', 'mod/ban').then(function (b) { banned = b || {}; banAt = Date.now(); return banned; }).catch(function () { banned = banned || {}; return banned; }); }
  function needLogin(s) { return s.need === 'discord' && !W.user; }
  function signIn() { return '<button type="button" class="soc-btn" data-act="login">Sign in with Discord</button>'; }

  /* ---------------- polls ---------------- */
  function pollDraw(el, s, votes, msg) {
    var tally = {}, total = 0, mine = null, v = voter(), closed = s.closes && Date.parse(s.closes) && Date.now() > Date.parse(s.closes) + 86399000;
    Object.keys(votes || {}).forEach(function (k) { tally[votes[k]] = (tally[votes[k]] || 0) + 1; total++; if (k === v) mine = votes[k]; });
    var show = closed || s.show === 'always' || mine != null || editing();
    all('.po', el).forEach(function (o) {
      var id = o.dataset.opt, n = tally[id] || 0, p = total ? Math.round(n / total * 100) : 0; if (editing()) { n = [5, 3, 2][all('.po', el).indexOf(o)] || 1; p = Math.round(n / 10 * 100); }
      o.classList.toggle('res', show); o.classList.toggle('mine', mine === id); o.classList.toggle('can', !show || (!closed && s.change !== false && !editing()));
      $('.po-bar i', o).style.width = show ? p + '%' : '0'; $('.po-n', o).textContent = show ? p + '%  (' + n + ')' : '';
    });
    var m = $('[data-msg]', el);
    m.innerHTML = editing() ? 'Preview only. Your visitors vote here and the bars are live. Needs the Community database (Community tab).' : esc(msg || '') + (needLogin(s) ? ' ' + signIn() : '') || '';
    if (!editing() && !msg) m.textContent = closed ? 'This poll is closed. ' + total + ' vote' + (total === 1 ? '' : 's') + '.' : (mine != null ? 'Thanks for voting. ' : '') + total + ' vote' + (total === 1 ? '' : 's') + (needLogin(s) ? '. ' : '');
    if (!editing() && !msg && needLogin(s) && !closed) m.innerHTML = esc(m.textContent) + ' ' + signIn();
  }
  function pollInit(el) {
    var s = sec(el.dataset.sid); if (!s) return;
    if (!base()) { if (!editing()) el.closest('section').hidden = true; else pollDraw(el, s, {}); return; }
    if (editing()) { pollDraw(el, s, {}); return; }
    call('GET', 'polls/' + s.id + '/v').then(function (v) { el._v = v || {}; pollDraw(el, s, el._v); }).catch(function () { pollDraw(el, s, {}, 'Could not load the results right now.'); });
  }
  function pollVote(opt) {
    var el = opt.closest('[data-soc="poll"]'), s = sec(el.dataset.sid); if (!s || editing() || !opt.classList.contains('can')) return;
    if (needLogin(s)) return pollDraw(el, s, el._v || {}, 'Sign in to vote.');
    var closed = s.closes && Date.parse(s.closes) && Date.now() > Date.parse(s.closes) + 86399000; if (closed) return;
    loadBans().then(function (b) {
      if (b[voter()]) return pollDraw(el, s, el._v || {}, 'You cannot vote here.');
      var id = opt.dataset.opt; call('PUT', 'polls/' + s.id + '/v/' + voter(), id).then(function () { el._v = el._v || {}; el._v[voter()] = id; pollDraw(el, s, el._v); pollInit(el); }).catch(function () { pollDraw(el, s, el._v || {}, 'Your vote did not go through. Try again.'); });
    });
  }

  /* ---------------- reactions and comments ---------------- */
  function rxDraw(el, s, data) {
    var box = $('[data-rx]', el); if (!box) return; var v = voter(), em = String(s.emojis || '👍 ❤️ 😮 😂 🔥').split(/\s+/).filter(Boolean).slice(0, 8);
    box.innerHTML = em.map(function (e) { var k = mkey(e), d = (data || {})[k] || {}, n = Object.keys(d).length; return '<button type="button" class="rx-b' + (d[v] ? ' on' : '') + '" data-act="rx" data-e="' + esc(k) + '" aria-pressed="' + !!d[v] + '"><span>' + esc(e) + '</span><b>' + (n || '') + '</b></button>'; }).join('');
  }
  var DASH = '–';
  function starStr(n) { n = Math.max(0, Math.min(5, Math.round(+n || 0))); return '<span class="stars" aria-label="' + n + ' of 5 stars">' + '★★★★★'.slice(0, n) + '<i>' + '★★★★★'.slice(n) + '</i></span>'; }
  function formDraw(el, s, bans) {
    var f = $('[data-form]', el); if (!f) return;
    if (editing()) { f.innerHTML = '<p class="po-msg">Preview only. Visitors write here. Needs the Community database (Community tab).</p>'; return; }
    if (bans && bans[voter()]) { f.innerHTML = '<p class="po-msg">You cannot post here.</p>'; return; }
    if (needLogin(s)) { f.innerHTML = '<p class="po-msg">Sign in with Discord to post. ' + signIn() + '</p>'; return; }
    var nm = W.user ? '' : '<input type="text" class="cmt-n" maxlength="24" placeholder="Your name" value="' + esc(ls('scp-cname') || '') + '">';
    var st = s.type === 'reviews' ? '<div class="rv-pick" data-stars role="radiogroup" aria-label="Your rating">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-act="star" data-n="' + n + '" aria-label="' + n + ' star' + (n > 1 ? 's' : '') + '">★</button>'; }).join('') + '</div>' : '';
    f.innerHTML = st + nm + '<textarea class="cmt-t" maxlength="' + (+s.maxLen || 400) + '" rows="' + (s.type === 'guestbook' ? 2 : 3) + '" placeholder="' + esc(s.ph || 'Write a comment') + (W.user && !s.ph ? ' as ' + esc(W.user.name) : '') + '"></textarea><div class="cmt-row"><span class="po-msg" data-fm></span><button type="button" class="soc-btn go" data-act="post">' + esc(s.btn || 'Post comment') + '</button></div>';
  }
  function cmtHtml(k, c, s, v, re) {
    var rid = W.roleFor && W.roleFor(c.id), txt = c.x === DASH && c.s ? '' : '<p>' + esc(c.x) + '</p>';
    return '<div class="cmt' + (re ? ' re' : '') + '" data-id="' + esc(k) + '"><div class="cmt-h">' + (rid ? W.badge(rid) : '') + '<b' + (rid ? ' style="' + W.nameCss(rid) + '"' : '') + '>' + esc(c.n || 'Visitor') + '</b>' + (String(c.id || '').charAt(0) === 'd' ? '<em title="Signed in with Discord">Discord</em>' : '') + (c.s ? starStr(c.s) : '') + '<span>' + esc(ago(c.t || 0)) + '</span>' + (c.id === v ? '<button type="button" class="cmt-x" data-act="del" aria-label="Delete your post">Delete</button>' : '') + '</div>' + txt + (s.type === 'qa' && !re ? '<button type="button" class="cmt-re" data-act="reply">Reply</button><div class="cmt-rf" hidden></div>' : '') + '</div>';
  }
  function listDraw(el, s, data) {
    var l = $('[data-list]', el), sm = $('[data-sum]', el), v = voter(), keys = Object.keys(data || {}), ty = s.type;
    if (sm) { var rs = keys.map(function (k) { return +(data[k] || {}).s || 0; }).filter(Boolean), n = rs.length, avg = n ? rs.reduce(function (a, b) { return a + b; }, 0) / n : 0; sm.innerHTML = n ? '<div class="rv-big"><b>' + avg.toFixed(1) + '</b>' + starStr(avg) + '<small>' + n + ' review' + (n === 1 ? '' : 's') + '</small></div><div class="rv-bars">' + [5, 4, 3, 2, 1].map(function (q) { var c = rs.filter(function (x) { return x === q; }).length; return '<div><span>' + q + '★</span><i><u style="width:' + Math.round(c / n * 100) + '%"></u></i><em>' + c + '</em></div>'; }).join('') + '</div>' : ''; }
    if (!l) return; var out = '';
    if (ty === 'qa') {
      var tops = keys.filter(function (k) { return data[k] && data[k].x && !data[k].p; }).sort().reverse(), rep = {};
      keys.forEach(function (k) { var c = data[k]; if (c && c.x && c.p) (rep[c.p] = rep[c.p] || []).push(k); });
      out = tops.map(function (k) { var rl = (rep[k] || []).sort(), ans = rl.some(function (r) { return W.roleFor && W.roleFor(data[r].id); }); return '<div class="qa">' + cmtHtml(k, data[k], s, v, false).replace('<div class="cmt-h">', '<div class="cmt-h">' + (ans ? '<em class="ok">Answered</em>' : '')) + rl.map(function (r) { return cmtHtml(r, data[r], s, v, true); }).join('') + '</div>'; }).join('');
    } else {
      var ks = keys.filter(function (k) { return data[k] && data[k].x; }).sort(function (a, b) { return (data[b].t || 0) - (data[a].t || 0); });
      out = ks.map(function (k) { return cmtHtml(k, data[k], s, v, false); }).join('');
    }
    l.innerHTML = out || '<p class="po-msg">' + (ty === 'qa' ? 'No questions yet. Ask the first one.' : ty === 'reviews' ? 'No reviews yet.' : ty === 'guestbook' ? 'Nobody has signed yet. Be the first.' : 'No comments yet. Be the first.') + '</p>';
  }
  function socInit(el) {
    var s = sec(el.dataset.sid); if (!s) return;
    if (!base()) { if (!editing()) el.closest('section').hidden = true; else { rxDraw(el, s, {}); formDraw(el, s); } return; }
    rxDraw(el, s, {}); formDraw(el, s); if (editing()) return;
    loadBans().then(function (b) { formDraw(el, s, b); });
    if (s.reacts !== false) call('GET', 'react/' + s.id).then(function (d) { el._rx = d || {}; rxDraw(el, s, el._rx); }).catch(function () {});
    if (s.comments !== false) call('GET', 'comments/' + s.id + '?orderBy=%22%24key%22&limitToLast=' + (s.type === 'reviews' ? 200 : 60)).then(function (d) { el._cm = d || {}; listDraw(el, s, el._cm); }).catch(function () { var l = $('[data-list]', el); if (l) l.innerHTML = '<p class="po-msg">Comments could not load right now.</p>'; });
  }
  function post(btn, parent) {
    var el = btn.closest('[data-soc]'), s = sec(el.dataset.sid), box = parent ? btn.closest('.cmt-rf') : el, t = $('.cmt-t', box), nI = $('.cmt-n', box), fm = $('[data-fm]', box); if (!s || editing()) return;
    var x = String(t.value || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, +s.maxLen || 400), name = (W.user ? W.user.name : (nI ? nI.value : '')).replace(/[<>]/g, '').trim().slice(0, 24) || 'Visitor', rv = s.type === 'reviews' && !parent, star = rv ? +el._star || 0 : 0;
    if (rv && !star) { fm.textContent = 'Pick a star rating first.'; return; }
    if (!rv && x.length < 2) { fm.textContent = 'Write something first.'; return; }
    if (s.noLinks !== false && /(https?:\/\/|www\.|discord\.gg)/i.test(x)) { fm.textContent = 'Links are not allowed here.'; return; }
    var last = +ls('scp-clast') || 0; if (Date.now() - last < 20000) { fm.textContent = 'Please wait a few seconds between posts.'; return; }
    var rec = { n: name, id: voter(), t: Date.now(), x: x || DASH }; if (rv) rec.s = star; if (parent) rec.p = parent;
    btn.disabled = true; fm.textContent = 'Posting…';
    loadBans().then(function (b) {
      if (b[voter()]) { fm.textContent = 'You cannot post here.'; btn.disabled = false; return; }
      var req = rv ? call('PUT', 'comments/' + s.id + '/' + mkey(voter()), rec).then(function () { return { name: mkey(voter()) }; }) : call('POST', 'comments/' + s.id, rec);
      req.then(function (r) { ls('scp-clast', String(Date.now())); if (nI) ls('scp-cname', name); t.value = ''; el._cm = el._cm || {}; el._cm[r.name] = rec; listDraw(el, s, el._cm); if (!parent) { var fm2 = $('[data-fm]', el); if (fm2) fm2.textContent = rv ? 'Thanks for your review.' : 'Posted.'; } btn.disabled = false; })
        .catch(function () { fm.textContent = 'Could not post. Try again in a moment.'; btn.disabled = false; });
    });
  }
  function react(btn) {
    var el = btn.closest('[data-soc]'), s = sec(el.dataset.sid), k = btn.dataset.e, v = voter(); if (!s || editing()) return;
    if (needLogin(s)) return; el._rx = el._rx || {}; var on = !!(el._rx[k] && el._rx[k][v]);
    loadBans().then(function (b) { if (b[v]) return; el._rx[k] = el._rx[k] || {}; if (on) delete el._rx[k][v]; else el._rx[k][v] = 1; rxDraw(el, s, el._rx); call(on ? 'DELETE' : 'PUT', 'react/' + s.id + '/' + k + '/' + v, on ? undefined : 1).catch(function () {}); });
  }

  document.addEventListener('click', function (e) {
    var o = e.target.closest('.po'); if (o && o.closest('[data-soc="poll"]')) return pollVote(o);
    var b = e.target.closest('[data-act]'); if (!b || !b.closest('[data-soc]')) return;
    var a = b.dataset.act, el = b.closest('[data-soc]');
    if (a === 'login' && W.account && W.account.login) W.account.login();
    else if (a === 'post') post(b); else if (a === 'rx') react(b);
    else if (a === 'star') { el._star = +b.dataset.n; all('[data-act="star"]', el).forEach(function (x) { x.classList.toggle('on', +x.dataset.n <= el._star); }); }
    else if (a === 'reply') { var rf = b.parentNode.querySelector('.cmt-rf'); if (!rf) return; if (!rf.hidden) { rf.hidden = true; return; } var sx = sec(el.dataset.sid); rf.innerHTML = (W.user ? '' : '<input type="text" class="cmt-n" maxlength="24" placeholder="Your name" value="' + esc(ls('scp-cname') || '') + '">') + '<textarea class="cmt-t" maxlength="' + (+sx.maxLen || 300) + '" rows="2" placeholder="Write a reply"></textarea><div class="cmt-row"><span class="po-msg" data-fm></span><button type="button" class="soc-btn go" data-act="sendreply">Reply</button></div>'; rf.hidden = false; }
    else if (a === 'sendreply') post(b, b.closest('.cmt').dataset.id);
    else if (a === 'del') { var c = b.closest('.cmt'); if (c && el._cm) { call('DELETE', 'comments/' + el.dataset.sid + '/' + c.dataset.id).catch(function () {}); delete el._cm[c.dataset.id]; listDraw(el, sec(el.dataset.sid), el._cm); } }
  });
  function hydrate() { all('[data-soc]').forEach(function (el) { if (el.dataset.soc === 'poll') pollInit(el); else socInit(el); }); }
  W.on('rendered', function () { setTimeout(hydrate, 0); });
  if ($('[data-soc]')) hydrate();
  W.social = { refresh: hydrate };
})();
