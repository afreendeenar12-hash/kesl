/* KESL motion layer: scroll reveals, the hero's settle and parallax, page transitions, a scroll-progress line.
   Everything here is added by script, so with scripts off or "reduce motion" on, every word and picture
   simply shows. Reveals use the individual `translate` / `scale` properties, so they never fight the kit's
   hover transforms (cards lift, photos zoom). js/app.js calls KESLAnim.reveal(root) after each page it draws. */
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var html = document.documentElement;

  /* what rises into view; never inside the hero, the nav, the map or the kit's own moments */
  var RISE = [
    '.section-head', '.tile', '.rows > li', '.visit__col', '.visit__rows > li',
    '.closing__cta > *', '.footer__col', '.closing__links .stack-4',
    '.page-head__text > *', '.stack-5 > *', '.stack-6 > *:not(.section-head)', '.doc-meta', '.doc-toc', '.prose > section',
    '.job h3', '.job ul.plain', '.team .tile', '.btn-row', '.mv-card',
    '.about-story__head', '.about-story__body > *', '.quote-card__text > *', '.journey__item', '.values__item'
  ].join(',');
  /* pictures that unveil: a soft wipe up and a slow zoom out */
  var UNVEIL = ['.frame--photo', '.page-head__media', '.view-photo', '.gallery__main', '.tile__media', '.quote-card'].join(',');
  var SKIP = '.hero, .nav, .leaflet-container, [data-moment], .nav__menu, template';

  var io = null;
  function observer() {
    if (io || !('IntersectionObserver' in window)) return io;
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('rv-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    return io;
  }

  function mark(root, selector, cls) {
    var seen = new Map();
    root.querySelectorAll(selector).forEach(function (el) {
      if (el.closest(SKIP) || el.classList.contains('rv')) return;
      /* a stagger among siblings of one parent: 70ms apart, the sixth and later together */
      var parent = el.parentElement;
      var i = seen.get(parent) || 0;
      seen.set(parent, i + 1);
      el.style.setProperty('--rv-d', Math.min(i, 6) * 70 + 'ms');
      el.classList.add('rv', cls);
      observer().observe(el);
    });
  }

  function reveal(root) {
    if (reduced || !('IntersectionObserver' in window)) return;
    root = root || document;
    mark(root, UNVEIL, 'rv-media');
    mark(root, RISE, 'rv-rise');
  }

  /* a page drawn by the router fades up as it opens */
  function enter(el) {
    if (reduced || !el) return;
    el.classList.remove('view-enter');
    void el.offsetWidth;
    el.classList.add('view-enter');
  }

  /* the hero photograph settles from a slight zoom, then drifts a little slower than the page as you scroll */
  function hero() {
    var img = document.querySelector('.hero--product .hero__stage > img');
    if (!img || reduced) return;
    img.classList.add('hero-settle');
    var stage = img.parentElement, ticking = false;
    function update() {
      ticking = false;
      if (document.getElementById('top').hidden) return;
      var r = stage.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      /* at most 4% of the stage, inside the 8% the photograph is scaled up by, so no edge ever shows */
      var shift = Math.max(0, Math.min(-r.top * 0.12, r.height * 0.04));
      img.style.setProperty('--hero-shift', shift.toFixed(1) + 'px');
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  }

  /* a thin line under the nav that fills as you read down the page */
  function progress() {
    if (reduced) return;
    var bar = document.createElement('div');
    bar.className = 'read-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var ticking = false;
    function update() {
      ticking = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.setProperty('--p', max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : 0);
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
    return update;
  }

  var refreshProgress = function () {};
  function start() {
    if (reduced) return;
    html.classList.add('anim');
    hero();
    refreshProgress = progress() || refreshProgress;
    reveal(document.getElementById('top'));
    reveal(document.querySelector('footer.closing'));
  }

  window.KESLAnim = {
    reveal: function (root) { reveal(root); refreshProgress(); },
    enter: function (el) { enter(el); refreshProgress(); },
    reduced: reduced
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
