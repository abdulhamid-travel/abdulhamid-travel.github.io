/* Date fields marked .dtext open a small calendar of our own, so past days (and days
   outside the field's min/max) can never be tapped. The field keeps its ISO value
   (YYYY-MM-DD), so the rest of the page reads it exactly like a native date input. */
(function () {
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var WD = ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
  var pop = null, cur = null, vy = 0, vm = 0, justClosed = 0;

  function iso(d) {
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }
  function parse(s) {
    var p = (s || '').split('-');
    return (p.length === 3) ? new Date(+p[0], +p[1] - 1, +p[2]) : null;
  }
  function todayISO() { return iso(new Date()); }

  function bounds() {
    var t = todayISO();
    var lo = cur.getAttribute('min') || t;
    var hi = cur.getAttribute('max') || '';
    if (lo < t) { lo = t; }
    return { lo: lo, hi: hi };
  }

  function build() {
    pop = document.createElement('div');
    pop.className = 'dp';
    pop.hidden = true;
    pop.innerHTML =
      '<div class="dp__box" role="dialog" aria-modal="true" aria-label="اختيار التاريخ">' +
        '<div class="dp__head">' +
          '<button type="button" class="dp__nav" data-nav="1" aria-label="الشهر التالي">‹</button>' +
          '<b class="dp__t"></b>' +
          '<button type="button" class="dp__nav" data-nav="-1" aria-label="الشهر السابق">›</button>' +
        '</div>' +
        '<div class="dp__grid"></div>' +
        '<div class="dp__foot"><button type="button" class="dp__x">إلغاء</button></div>' +
      '</div>';
    document.body.appendChild(pop);
    pop.addEventListener('click', function (e) {
      if (e.target === pop || (e.target.closest && e.target.closest('.dp__x'))) { close(); return; }
      var nav = e.target.closest ? e.target.closest('[data-nav]') : null;
      if (nav) {
        e.preventDefault();
        vm += parseInt(nav.getAttribute('data-nav'), 10);
        if (vm < 0) { vm = 11; vy -= 1; }
        if (vm > 11) { vm = 0; vy += 1; }
        render(); return;
      }
      var d = e.target.closest ? e.target.closest('[data-day]') : null;
      if (d && !d.disabled) {
        e.preventDefault();
        pick(d.getAttribute('data-day'));
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && pop && !pop.hidden) { close(); }
    });
  }

  function render() {
    var b = bounds();
    var lo = parse(b.lo), hi = b.hi ? parse(b.hi) : null;
    var head = pop.querySelector('.dp__t');
    var grid = pop.querySelector('.dp__grid');
    head.textContent = MONTHS[vm] + ' ' + vy;
    var navs = pop.querySelectorAll('[data-nav]');
    var prevY = vy, prevM = vm - 1; if (prevM < 0) { prevM = 11; prevY -= 1; }
    var nextY = vy, nextM = vm + 1; if (nextM > 11) { nextM = 0; nextY += 1; }
    navs[1].disabled = (prevY < lo.getFullYear()) || (prevY === lo.getFullYear() && prevM < lo.getMonth());
    navs[0].disabled = !!hi && ((nextY > hi.getFullYear()) || (nextY === hi.getFullYear() && nextM > hi.getMonth()));

    var html = WD.map(function (w) { return '<span class="dp__wd">' + w + '</span>'; }).join('');
    var first = new Date(vy, vm, 1);
    var lead = first.getDay();
    for (var i = 0; i < lead; i++) { html += '<span></span>'; }
    var days = new Date(vy, vm + 1, 0).getDate();
    var t = todayISO();
    var sel = cur.value || '';
    for (var d = 1; d <= days; d++) {
      var di = iso(new Date(vy, vm, d));
      var off = (di < b.lo) || (b.hi && di > b.hi);
      var cl = 'dp__d' + (off ? '' : '') + (di === t ? ' is-today' : '') + (di === sel ? ' is-sel' : '');
      html += '<button type="button" class="' + cl + '" data-day="' + di + '"' + (off ? ' disabled' : '') + '>' + d + '</button>';
    }
    grid.innerHTML = html;
  }

  function pick(v) {
    cur.value = v;
    cur.dispatchEvent(new Event('input', { bubbles: true }));
    cur.dispatchEvent(new Event('change', { bubbles: true }));
    close();
  }

  function open(input) {
    if (!pop) { build(); }
    cur = input;
    var base = parse(input.value) || parse(input.getAttribute('min')) || new Date();
    vy = base.getFullYear(); vm = base.getMonth();
    pop.hidden = false;
    document.body.classList.add('dp-open');
    render();
  }
  function close() {
    if (pop) { pop.hidden = true; }
    document.body.classList.remove('dp-open');
    justClosed = Date.now();
    cur = null;
  }

  /* The field shows 11.12.2026 but hands the page an ISO value, like a native date input. */
  var NATIVE = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  function fmt(iso) {
    var p = iso.split('-');
    return (p.length === 3) ? (p[2] + '.' + p[1] + '.' + p[0]) : iso;
  }
  function wire(input) {
    var iso = '';
    Object.defineProperty(input, 'value', {
      get: function () { return iso; },
      set: function (v) { iso = v || ''; NATIVE.set.call(input, iso ? fmt(iso) : ''); }
    });
    input.addEventListener('click', function (e) { e.preventDefault(); open(input); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(input); }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var all = document.querySelectorAll('input.dtext');
    for (var i = 0; i < all.length; i++) { wire(all[i]); }
  });
  /* Fields added later (none right now) can be upgraded too. */
  window.datePick = wire;
})();
