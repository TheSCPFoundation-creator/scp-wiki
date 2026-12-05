/* site-extras.js: small touches every visitor gets (bottom bar centering, back to top, tap a picture to zoom). */
(function () {
  'use strict';
  var W = window.W;
  function $(s, r) { return (r || document).querySelector(s); }
  function mk(tag, id, cls, txt) { var e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; if (txt) e.textContent = txt; document.body.appendChild(e); return e; }
  /* bottom bar: keep the current page in view when the bar scrolls */
  function centerNav() { var n = $('.top nav.nav'), a = n && n.querySelector('[aria-current="page"]'); if (a) n.scrollLeft = a.offsetLeft - (n.clientWidth - a.offsetWidth) / 2; }
  W.on('rendered', function () { setTimeout(centerNav, 30); }); window.addEventListener('hashchange', function () { setTimeout(centerNav, 60); });
  /* back to top */
  var tt = mk('button', 'to-top', '', '↑'); tt.type = 'button'; tt.setAttribute('aria-label', 'Back to top'); tt.onclick = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); };
  window.addEventListener('scroll', function () { tt.classList.toggle('on', window.scrollY > 700); }, { passive: true });
  /* tap a gallery picture to see it big */
  document.addEventListener('click', function (e) {
    var im = e.target.closest('.gallery figure img'); if (!im || (W.mode.edit && !W.mode.preview)) return;
    var lb = document.createElement('div'); lb.id = 'lightbox'; lb.innerHTML = '<img alt=""><button type="button" aria-label="Close">×</button>'; lb.firstChild.src = im.src; lb.firstChild.alt = im.alt || '';
    function close() { lb.remove(); document.body.classList.remove('lb-open'); document.removeEventListener('keydown', esc2, true); } function esc2(k) { if (k.key === 'Escape') { k.stopPropagation(); close(); } }
    lb.onclick = close; document.addEventListener('keydown', esc2, true); document.body.classList.add('lb-open'); document.body.appendChild(lb);
  });
})();
