/* Travel in Türkiye — small progressive enhancements */
(function () {
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  // scroll reveal with light stagger inside the same grid/list
  var items = document.querySelectorAll('.reveal');
  var STATIC = /[?&]static=1/.test(location.search);
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var groups = [];
  items.forEach(function (el) {
    var p = el.parentElement, i = groups.indexOf(p);
    if (i === -1) { groups.push(p); i = groups.length - 1; }
    el.style.setProperty('--d', (el.dataset.i ? 0 : 0) + 'ms');
  });
  // stagger siblings
  groups.forEach(function (parent) {
    var kids = parent ? parent.querySelectorAll(':scope > .reveal') : [];
    for (var k = 0; k < kids.length; k++) {
      kids[k].style.setProperty('--d', Math.min(k, 6) * 90 + 'ms');
    }
  });

  if (STATIC || reduce) { items.forEach(function (el) { el.classList.add('in'); }); }
  else if ('IntersectionObserver' in window && items.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  // header state + scroll progress hairline
  var header = document.querySelector('.site-header');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY || document.documentElement.scrollTop;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      if (header) {
        header.classList.toggle('scrolled', y > 24);
        header.style.setProperty('--sp', h > 0 ? Math.min(y / h, 1).toFixed(4) : 0);
      }
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // year
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
