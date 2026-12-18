/* =====================================================================
   MARTINA DUARTE · movimiento: el muro del estudio (visor + cámara que
   recorre las fotos), los pasos fijos y el cursor de visor.
   Vanilla JS, cada bloque falla en silencio.
   ===================================================================== */
(function () {
  'use strict';
  var D = document, reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobile = function () { return window.matchMedia('(max-width: 900px)').matches; };
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, c) { return (c || D).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || D).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- muro: el scroll mueve la cámara en diagonal por el muro ---------- */
  var wall = $('#trabajos'), canvas = $('#wallCanvas'), finder = $('.vfinder'), prints = $$('#wallCanvas .print');
  var numEl = $('#wallNum'), tagEl = $('#wallTag'), titEl = $('#wallTitleNow'), exEl = $('#wallExif');
  var dx = 0, dy = 0, focusIdx = -1;
  function measureWall() {
    if (!wall || !canvas) return;
    if (mobile() || reduce) { wall.style.height = ''; canvas.style.transform = ''; return; }
    var pin = $('.wall__pin', wall);
    dx = Math.max(0, canvas.offsetWidth - pin.clientWidth); dy = Math.max(0, canvas.offsetHeight - pin.clientHeight);
    wall.style.height = (window.innerHeight + dx * .95) + 'px';
  }
  function updateWall() {
    if (!wall || !canvas || mobile() || reduce) return;
    var r = wall.getBoundingClientRect(), H = window.innerHeight;
    if (r.bottom < -100 || r.top > H + 100) return;
    var p = clamp(-r.top / Math.max(1, r.height - H), 0, 1);
    canvas.style.transform = 'translate3d(' + (-p * dx).toFixed(1) + 'px,' + (-p * dy).toFixed(1) + 'px,0)';
    /* enfoca la foto más cercana al centro del visor */
    var cx = window.innerWidth / 2, cy = H / 2, best = -1, bd = 1e9;
    prints.forEach(function (el, i) {
      var b = el.getBoundingClientRect(), d = Math.hypot(b.left + b.width / 2 - cx, b.top + b.height / 2 - cy);
      if (d < bd) { bd = d; best = i; }
    });
    if (bd > H * .6) best = -1;
    /* el visor sigue a la foto enfocada (como el autofoco) */
    if (finder) {
      if (best >= 0) {
        var fb = prints[best].getBoundingClientRect(), pd = H * .02;
        finder.style.left = (fb.left - pd) + 'px'; finder.style.top = (fb.top - pd) + 'px';
        finder.style.width = (fb.width + pd * 2) + 'px'; finder.style.height = (fb.height + pd * 2) + 'px'; finder.style.transform = 'none';
      } else {
        finder.style.left = ''; finder.style.top = ''; finder.style.width = ''; finder.style.height = ''; finder.style.transform = '';
      }
    }
    if (best !== focusIdx) {
      focusIdx = best;
      prints.forEach(function (el, i) { el.classList.toggle('is-focus', i === best); });
      if (best >= 0) {
        var el = prints[best], ex = (el.getAttribute('data-exif') || '').split('|');
        if (numEl) numEl.textContent = (best < 9 ? '0' : '') + (best + 1);
        if (tagEl) tagEl.textContent = $('.work-card__tag', el).textContent;
        if (titEl) titEl.textContent = $('h3', el).textContent;
        if (exEl) exEl.innerHTML = ex.map(function (t) { return '<span>' + t + '</span>'; }).join('');
        if (finder) { finder.classList.remove('is-lock'); void finder.offsetWidth; finder.classList.add('is-lock'); clearTimeout(finder.__t); finder.__t = setTimeout(function () { finder.classList.remove('is-lock'); }, 700); }
      }
    }
  }

  /* ---------- cómo trabajo: pasos que avanzan con el scroll ---------- */
  var steps = $('#proceso'), sLis = $$('#procList li'), sImgs = $$('.steps__frame img'), sNum = $('#procNum'), sIdx = -1;
  function updateSteps() {
    if (!steps) return;
    var r = steps.getBoundingClientRect(), H = window.innerHeight;
    if (r.bottom < -100 || r.top > H + 100) return;
    var p = reduce ? 0 : clamp(-r.top / Math.max(1, r.height - H), 0, .999), i = Math.min(3, Math.floor(p * 4));
    if (i === sIdx) return;
    sIdx = i;
    sLis.forEach(function (li, k) { li.classList.toggle('is-on', k === i); });
    sImgs.forEach(function (im, k) { im.classList.toggle('is-on', k === i); });
    if (sNum) sNum.textContent = '0' + (i + 1);
  }

  /* ---------- cursor: visor de cámara que se acopla a lo que tocás ---------- */
  function initViewfinderCursor() {
    if (!fine || reduce) return;
    var c = D.createElement('div'); c.className = 'vfc'; c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<i></i><i></i><i></i><i></i><span class="vfc__lab"></span>';
    D.body.appendChild(c);
    var sh = D.createElement('div'); sh.className = 'shutter'; sh.setAttribute('aria-hidden', 'true'); D.body.appendChild(sh);
    var lab = $('.vfc__lab', c);
    var mx = -100, my = -100, x = -100, y = -100, w = 38, h = 38, tw = 38, th = 38, tx = -100, ty = -100, snapEl = null, seen = false, raf = 0;
    var SNAP = 'a, button, .work-card, input, select, textarea, [data-snap]';
    function labelFor(el) {
      if (el.classList.contains('work-card')) { var n = $('.print__no', el); return 'Ver · ' + (n ? n.textContent : 'foto'); }
      if (el.matches('input, select, textarea')) return 'Escribir';
      if (el.classList.contains('nav__cta')) return 'Contacto';
      return 'Ir';
    }
    D.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      if (!seen) { seen = true; x = mx; y = my; D.documentElement.classList.add('vfc-on'); }
      var t = e.target.closest ? e.target.closest(SNAP) : null;
      snapEl = t;
      c.classList.toggle('is-snap', !!t); c.classList.toggle('has-lab', !!t);
      if (t) lab.textContent = labelFor(t);
      var light = e.target.closest ? e.target.closest('.wall, .about, .process:not(.steps), .services, .testimonials, .contact, .nav.is-scrolled') : null;
      c.classList.toggle('is-light', !!light);
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    D.addEventListener('mouseleave', function () { D.documentElement.classList.remove('vfc-on'); seen = false; });
    D.addEventListener('mousedown', function () {
      c.classList.add('is-down');
      sh.classList.remove('go'); void sh.offsetWidth; sh.classList.add('go');
    });
    D.addEventListener('mouseup', function () { c.classList.remove('is-down'); });
    function loop() {
      raf = 0;
      if (snapEl && snapEl.isConnected) {
        var r = snapEl.getBoundingClientRect(), pad = 8;
        tw = r.width + pad * 2; th = r.height + pad * 2; tx = r.left - pad; ty = r.top - pad;
      } else { tw = 38; th = 38; tx = mx - 19; ty = my - 19; }
      x += (tx - x) * (snapEl ? .28 : .42); y += (ty - y) * (snapEl ? .28 : .42);
      c.style.width = tw + 'px'; c.style.height = th + 'px';
      c.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      if (Math.abs(tx - x) > .4 || Math.abs(ty - y) > .4 || snapEl) raf = requestAnimationFrame(loop);
    }
  }

  var ticking = false;
  function onScroll() { if (ticking) return; ticking = true; requestAnimationFrame(function () { ticking = false; updateWall(); updateSteps(); }); }
  function onResize() { measureWall(); onScroll(); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  window.addEventListener('load', onResize);
  prints.forEach(function (p) { var im = $('img', p); if (im && !im.complete) im.addEventListener('load', onResize); });
  function boot() { onResize(); try { initViewfinderCursor(); } catch (e) { /* sin visor */ } }
  if (D.readyState !== 'loading') boot(); else D.addEventListener('DOMContentLoaded', boot);
})();
