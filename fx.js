/* fx.js: animations everyone sees.
   1) rotating pictures (fade in / fade out / stay / gap timers)  2) entrance, looping, hover and text effects  3) parallax. */
(function () {
  'use strict';
  var W = window.W, root = document.documentElement;
  var reduce = false; try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  if (!reduce) root.classList.add('fx-on');
  function editing() { return W.mode.edit && !W.mode.preview; }
  function all(sel, r) { return [].slice.call((r || document).querySelectorAll(sel)); }

  /* ================= rotating pictures ================= */
  var shows = [];
  function Show(el) {
    var slides = all('.slide', el), n = slides.length, d = el.dataset, cur = 0, timer = 0, t2 = 0, busy = false, hov = false, seen = true, dead = false;
    var inMs = Math.max(0, +d.in || 0), outMs = Math.max(0, +d.out || 0), hold = Math.max(300, +d.hold || 4000), gap = Math.max(0, +d.gap || 0), start = Math.max(0, +d.start || 0), auto = d.auto !== '0', first = true;
    var order = slides.map(function (_, i) { return i; });
    if (d.shuf === '1' && n > 2) for (var i = n - 1; i > 0; i--) { var j = 1 + Math.floor(Math.random() * i); if (j < n) { var t = order[i]; order[i] = order[j]; order[j] = t; } }
    var pos = 0, dots = all('.sl-dots button', el);
    el.style.setProperty('--in', inMs + 'ms'); el.style.setProperty('--out', outMs + 'ms'); el.style.setProperty('--kb', (inMs + hold + outMs + gap + 400) + 'ms');
    function sync() { dots.forEach(function (b, k) { b.classList.toggle('on', +b.dataset.i === cur); b.setAttribute('aria-current', +b.dataset.i === cur ? 'true' : 'false'); }); }
    function go(to) {
      if (to === cur || n < 2 || busy || dead) return; var a = slides[cur], b = slides[to]; clearTimeout(t2);
      b.classList.remove('out'); a.classList.remove('on'); a.classList.add('out'); cur = to; sync();
      if (gap > 0) { busy = true; t2 = setTimeout(function () { b.classList.add('on'); busy = false; }, outMs + gap); } else { b.classList.add('on'); }
      setTimeout(function () { if (a !== slides[cur]) a.classList.remove('out'); }, outMs + gap + 60);
    }
    function nextIdx() { pos = (pos + 1) % n; return order[pos]; }
    function sched(ms) { clearTimeout(timer); if (dead || !auto || n < 2 || hov || !seen || document.hidden) return; timer = setTimeout(function () { go(nextIdx()); sched(inMs + hold + (gap > 0 ? outMs + gap : 0)); }, ms); }
    el.querySelectorAll('.sl-prev').forEach(function (b) { b.onclick = function () { pos = (pos - 1 + n) % n; go(order[pos]); sched(inMs + hold + 1200); }; });
    el.querySelectorAll('.sl-next').forEach(function (b) { b.onclick = function () { go(nextIdx()); sched(inMs + hold + 1200); }; });
    dots.forEach(function (b) { b.onclick = function () { pos = order.indexOf(+b.dataset.i); go(+b.dataset.i); sched(inMs + hold + 1200); }; });
    var sx = null; el.addEventListener('pointerdown', function (e) { sx = e.clientX; }); el.addEventListener('pointerup', function (e) { if (sx == null) return; var dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 45 && !e.target.closest('button')) { if (dx < 0) go(nextIdx()); else { pos = (pos - 1 + n) % n; go(order[pos]); } sched(inMs + hold + 1200); } });
    if (d.hov === '1') { el.addEventListener('mouseenter', function () { hov = true; clearTimeout(timer); }); el.addEventListener('mouseleave', function () { hov = false; sched(1200); }); }
    var io = null; if ('IntersectionObserver' in window) { io = new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen) sched(first ? start + hold + inMs : 1000); else clearTimeout(timer); first = false; }, { threshold: 0.1 }); io.observe(el); } else sched(start + hold + inMs);
    function vis() { if (!document.hidden) sched(1200); else clearTimeout(timer); } document.addEventListener('visibilitychange', vis);
    sync();
    return { kill: function () { dead = true; clearTimeout(timer); clearTimeout(t2); if (io) io.disconnect(); document.removeEventListener('visibilitychange', vis); } };
  }
  function setupShows() { shows.forEach(function (s) { s.kill(); }); shows = []; all('.slides').forEach(function (el) { if (el.querySelectorAll('.slide').length) shows.push(Show(el)); }); }

  /* ================= entrance / loop / hover / text / parallax ================= */
  var io2 = null, par = [], onScroll = null, timers = [];
  function textNodes(el) { var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), a = [], n; while ((n = w.nextNode())) if (n.nodeValue.trim()) a.push(n); return a; }
  function targets(sec) { return all('h1,h2,h3,.lede,p,figcaption', sec).filter(function (e) { return !e.closest('.sl-ui'); }); }
  var GL = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&?/\\█▓▒';
  function resetText(sec) {
    targets(sec).forEach(function (el) { el._fxKill = true; if (el._fxOrig != null) { el.innerHTML = el._fxOrig; } });
  }
  function runText(sec, delay) {
    var kind = sec.dataset.fxText; if (!kind || reduce || editing() && !sec.classList.contains('fx-demo')) return;
    var dur = +sec.dataset.fxTdur || 1200, off = delay || 0;
    targets(sec).forEach(function (el, idx) {
      if (el._fxOrig == null) el._fxOrig = el.innerHTML; else if (el.innerHTML !== el._fxOrig) el.innerHTML = el._fxOrig; el._fxKill = false;
      var start = off + idx * 160;
      if (kind === 'typewriter' || kind === 'scramble') {
        var nodes = textNodes(el), full = nodes.map(function (x) { return x.nodeValue; }), tot = full.join('').length; if (!tot) return; nodes.forEach(function (x) { x.nodeValue = ''; });
        var t0 = performance.now() + start, per = Math.max(3, dur / tot), tail = Math.min(30, 6 + Math.round(dur / 700));
        (function tick(now) {
          if (el._fxKill) return; var c = Math.max(0, Math.floor((now - t0) / per)), left = c, done = c >= tot;
          nodes.forEach(function (x, i) {
            var s = full[i], k = Math.min(s.length, left); left -= k;
            if (kind === 'typewriter') { x.nodeValue = s.slice(0, k); }
            else { var out = s.slice(0, k), rest = s.slice(k, k + tail).replace(/\S/g, function () { return GL[Math.floor(Math.random() * GL.length)]; }); x.nodeValue = out + (c >= tot ? '' : rest); }
          });
          if (!done) requestAnimationFrame(tick);
        })(performance.now());
      } else if (kind === 'words' || kind === 'letters') {
        var nn = textNodes(el), ix = 0; nn.forEach(function (x) {
          var parts = kind === 'words' ? x.nodeValue.split(/(\s+)/) : x.nodeValue.split(''), f = document.createDocumentFragment();
          parts.forEach(function (p) { if (/^\s+$/.test(p) || p === '') { f.appendChild(document.createTextNode(p)); return; } var sp = document.createElement('span'); sp.className = 'fxw'; sp.style.setProperty('--w', ix++); sp.textContent = p; f.appendChild(sp); });
          x.parentNode.replaceChild(f, x);
        });
        el.style.setProperty('--wd', start + 'ms'); el.style.setProperty('--wn', Math.max(10, Math.min(90, dur / Math.max(1, ix))) + 'ms');
      } else if (kind === 'glitch') { el.setAttribute('data-text', el.textContent); }
    });
  }
  function setupFx() {
    if (io2) io2.disconnect(); io2 = null; if (onScroll) window.removeEventListener('scroll', onScroll); onScroll = null; par = []; timers.forEach(clearTimeout); timers = [];
    var secs = all('section[data-fx-in],section[data-fx-text],section[data-fx-loop],section[data-fx-par],section[data-fx-hover]');
    secs.forEach(function (s) {
      var stg = +s.dataset.fxStg || 0;
      if (stg && s.dataset.fxIn) {
        var c = s.querySelector('.grid,.gallery,.linkrow,.stats,.faqbox,.news-list,.newslist,tbody'); var kids = c ? all(':scope > *', c) : all(':scope > .wrap > *', s);
        kids.forEach(function (k, i) { k.classList.add('fxc'); k.style.setProperty('--i', i); });
        s.classList.add('fx-stag');
      }
      if (s.dataset.fxPar) par.push(s);
    });
    if (par.length && !reduce) {
      var tick = function () {
        var vh = window.innerHeight; par.forEach(function (s) {
          if (editing()) { all('[data-fxp]', s).forEach(function (e) { e.style.transform = ''; }); return; }
          var r = s.getBoundingClientRect(); if (r.bottom < -100 || r.top > vh + 100) return; var k = (+s.dataset.fxPar || 0) / 100, off = ((r.top + r.height / 2) - vh / 2) * -k;
          var im = s.querySelector('.bgimg,.band > img,.pic img,.slides'); if (!im) return; im.setAttribute('data-fxp', '1'); im.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0) scale(' + (1 + k * 0.5 + 0.06).toFixed(3) + ')';
        });
      }; onScroll = function () { requestAnimationFrame(tick); }; window.addEventListener('scroll', onScroll, { passive: true }); tick();
    }
    if (!secs.length) return;
    if (reduce || editing()) { secs.forEach(function (s) { s.classList.add('fx-go'); }); return; }
    if (!('IntersectionObserver' in window)) { secs.forEach(function (s) { s.classList.add('fx-go'); runText(s, 0); }); return; }
    io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var s = e.target, once = s.dataset.fxOnce !== '0';
        if (e.isIntersecting) { s.classList.add('fx-go'); runText(s, +s.dataset.fxDelay || 0); if (once) io2.unobserve(s); }
        else if (!once) { s.classList.remove('fx-go'); resetText(s); }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    secs.forEach(function (s) { io2.observe(s); });
  }
  /* "Play it" button in the editor */
  function preview(sid) {
    var s = document.querySelector('section[data-sid="' + sid + '"]'); if (!s) return;
    s.classList.remove('fx-go'); s.classList.add('fx-demo'); resetText(s); void s.offsetWidth; s.classList.add('fx-go'); runText(s, +s.dataset.fxDelay || 0);
    try { s.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    clearTimeout(s._demoT); s._demoT = setTimeout(function () { s.classList.remove('fx-demo'); }, 7000);
  }
  function refresh() { setupShows(); setupFx(); }
  W.fx = { preview: preview, refresh: refresh };
  W.on('rendered', function () { setTimeout(refresh, 0); });
  if (document.querySelector("section[data-sid]")) refresh();
})();
