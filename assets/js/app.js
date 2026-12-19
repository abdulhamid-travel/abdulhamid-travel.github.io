/* Travel in Türkiye · ABDULHAMID — interactions */
(function () {
  'use strict';
  var WA = 'https://wa.me/905392917965';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  function track(name, data) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: 'cta', cta: name }, data || {}));
  }
  window.track = track;

  var header = $('.site-header');
  function onScroll() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  var sheet = $('.sheet'), burger = $('.burger'), sheetClose = $('.sheet__close'), lastFocus = null;
  function openSheet() {
    if (!sheet) return;
    lastFocus = document.activeElement;
    sheet.setAttribute('data-open', 'true');
    document.body.style.overflow = 'hidden';
    (sheetClose || sheet).focus();
  }
  function closeSheet() {
    if (!sheet) return;
    sheet.setAttribute('data-open', 'false');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  if (burger) burger.addEventListener('click', openSheet);
  if (sheetClose) sheetClose.addEventListener('click', closeSheet);
  if (sheet) {
    $$('a', sheet).forEach(function (a) { a.addEventListener('click', closeSheet); });
    sheet.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = $$('a,button', sheet).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  $$('[data-acc]').forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      panel.setAttribute('data-open', String(!open));
    });
  });

  var form = $('[data-quote]');
  if (form) {
    var step = 1, stepEls = $$('.qs__step', form);
    var nextBtn = $('[data-q-next]', form), backBtn = $('[data-q-back]', form);
    function showStep(n) {
      step = n;
      stepEls.forEach(function (el, i) { el.hidden = (i !== n - 1); });
      if (nextBtn) nextBtn.hidden = (n === stepEls.length);
      if (backBtn) backBtn.hidden = (n === 1);
    }
    /* Airport transfer has its own full form: hand off instead of staying in the quick quote. */
    var TRANSFER = 'ترانسفير المطار', TRANSFER_HREF = 'transfers.html#request';
    $$('select[name="service"]', form).forEach(function (sel) {
      sel.addEventListener('change', function () {
        if (sel.value === TRANSFER) { window.location.href = TRANSFER_HREF; }
      });
    });

    if (nextBtn) nextBtn.addEventListener('click', function () { showStep(Math.min(step + 1, stepEls.length)); });
    if (backBtn) backBtn.addEventListener('click', function () { showStep(Math.max(step - 1, 1)); });
    showStep(1);

    $$('input[data-date]', form).forEach(function (inp) {
      inp.addEventListener('input', function () {
        var v = inp.value.replace(/[^\d]/g, '').slice(0, 8), out = v.slice(0, 2);
        if (v.length > 2) out += '/' + v.slice(2, 4);
        if (v.length > 4) out += '/' + v.slice(4, 8);
        inp.value = out;
      });
      inp.addEventListener('blur', function () {
        inp.setAttribute('aria-invalid', /^\d{2}\/\d{2}\/\d{4}$/.test(inp.value) || !inp.value ? 'false' : 'true');
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = new FormData(form);
      var picked = d.getAll('service').map(function (x) { return String(x).trim(); }).filter(Boolean);
      if (!picked.length) {
        var sel = $('select[name="service"]', form), st = sel && sel.closest ? sel.closest('.qs__step') : null;
        if (sel && (!st || !st.hidden)) { sel.focus(); }
        return;
      }
      if (picked[picked.length - 1] === TRANSFER) {
        track('quote_form_transfer_handoff', {});
        window.location.href = TRANSFER_HREF;
        return;
      }
      var lines = ['مرحبا، أرغب بطلب عرض سعر:'];
      var map = { service: 'الخدمة', date: 'التاريخ', pax: 'عدد الركاب', dest: 'الوجهة أو رقم الرحلة' };
      Object.keys(map).forEach(function (k) {
        var vals = d.getAll(k).map(function (x) { return String(x).trim(); }).filter(Boolean);
        var v = vals.length ? vals[vals.length - 1] : '';
        if (v) lines.push(map[k] + ': ' + v);
      });
      var url = WA + '?text=' + encodeURIComponent(lines.join('\n'));
      track('quote_form', { service: d.get('service') || '' });
      window.open(url, '_blank', 'noopener');
      var ok = $('[data-q-ok]', form);
      if (ok) { ok.hidden = false; ok.focus(); }
    });
  }

  var lb = $('.lb');
  if (lb) {
    var lbImg = $('img', lb), lbCap = $('.lb__cap', lb), figs = $$('[data-lb]');
    var idx = 0, lbLast = null;
    function render(i) {
      idx = (i + figs.length) % figs.length;
      var fig = figs[idx], img = fig.querySelector('.pw-ph, img');
      lbImg.src = img.getAttribute('data-full') || img.getAttribute('data-photo') || (img.tagName === 'IMG' ? img.src : '');
      lbImg.alt = img.getAttribute('aria-label') || img.getAttribute('alt') || '';
      if (lbCap) lbCap.textContent = fig.getAttribute('data-cap') || '';
    }
    function openLb(i) {
      lbLast = document.activeElement;
      render(i);
      lb.setAttribute('data-open', 'true');
      document.body.style.overflow = 'hidden';
      $('.lb__close', lb).focus();
    }
    function closeLb() {
      lb.setAttribute('data-open', 'false');
      document.body.style.overflow = '';
      if (lbLast) lbLast.focus();
    }
    figs.forEach(function (fig, i) {
      fig.addEventListener('click', function () { openLb(i); });
      fig.setAttribute('tabindex', '0');
      fig.setAttribute('role', 'button');
      fig.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(i); }
      });
    });
    $('.lb__close', lb).addEventListener('click', closeLb);
    $('.lb__prev', lb).addEventListener('click', function () { render(idx - 1); });
    $('.lb__next', lb).addEventListener('click', function () { render(idx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    var tx = 0;
    lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 48) render(idx + (dx > 0 ? -1 : 1));
    }, { passive: true });
    document.addEventListener('keydown', function (e) {
      if (lb.getAttribute('data-open') !== 'true') {
        if (e.key === 'Escape' && sheet && sheet.getAttribute('data-open') === 'true') closeSheet();
        return;
      }
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') render(idx + 1);
      if (e.key === 'ArrowRight') render(idx - 1);
      if (e.key === 'Tab') {
        e.preventDefault();
        var f = $$('button', lb);
        var i = f.indexOf(document.activeElement);
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
  }

  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('[data-reveal]').forEach(function (el, i) {
      el.style.transitionDelay = Math.min(i % 4, 3) * 70 + 'ms';
      io.observe(el);
    });
  } else {
    $$('[data-reveal]').forEach(function (el) { el.classList.add('is-in'); });
  }

  $$('[data-cta]').forEach(function (a) {
    a.addEventListener('click', function () { track(a.getAttribute('data-cta')); });
  });

  /* client-share mode: ?client=1 opens one listing with no way to any other page.
     CSS hides the menu and the footer; this also keeps the page out of search and
     strips any remaining in-site link so a client cannot wander off the listing. */
  (function () {
    if (!/[?&]client=1(?:&|$)/.test(window.location.search)) { return; }
    document.documentElement.classList.add('client-mode');
    var m = document.createElement('meta');
    m.setAttribute('name', 'robots');
    m.setAttribute('content', 'noindex,nofollow');
    document.head.appendChild(m);

    function lockLinks() {
      $$('a[href]').forEach(function (a) {
        var h = a.getAttribute('href');
        if (!h) { return; }
        if (/^(https?:|tel:|mailto:|sms:|#)/i.test(h)) { return; }
        a.removeAttribute('href');
        a.setAttribute('role', 'text');
        a.style.pointerEvents = 'none';
      });
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', lockLinks);
    } else {
      lockLinks();
    }
    /* listing pages draw their content with a script, so links can appear after
       load: sweep again, then keep watching for new ones. */
    setTimeout(lockLinks, 400);
    setTimeout(lockLinks, 1200);
    if ('MutationObserver' in window) {
      new MutationObserver(function () { lockLinks(); })
        .observe(document.body, { childList: true, subtree: true });
    }
  })();
})();
