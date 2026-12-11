/* حجوزات فنادق — search panel. No hotel inventory is wired in yet, so the panel
   collects the request and hands it to WhatsApp as one message. */
(function () {
  var WA = 'https://wa.me/905392917965?text=';
  var form = document.getElementById('hotelSearch');
  if (!form) { return; }

  var ci = document.getElementById('hCi');
  var co = document.getElementById('hCo');
  var hint = document.getElementById('hNights');
  var agesBox = document.getElementById('hKidsAges');
  var go = document.getElementById('hotelGo');
  var sum = document.getElementById('hotelSum');
  var destInput = document.getElementById('destInput');
  var destBox = document.getElementById('destBox');
  var destList = document.getElementById('destList');

  var state = { dest: '', rooms: 1, adults: 2, kids: 0 };

  function iso(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function parse(s) { var p = (s || '').split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; }
  function fmt(s) { var p = (s || '').split('-'); return p.length === 3 ? (p[2] + '.' + p[1] + '.' + p[0]) : ''; }
  function nights() {
    var a = parse(ci.value), b = parse(co.value);
    return (a && b) ? Math.round((b - a) / 86400000) : 0;
  }
  function norm(s) {
    return (s || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim().toLowerCase();
  }

  /* ---------- destination combobox ---------- */
  function openList() {
    destList.parentNode.classList.add('is-open');
    destInput.setAttribute('aria-expanded', 'true');
  }
  function closeList() {
    destList.parentNode.classList.remove('is-open');
    destInput.setAttribute('aria-expanded', 'false');
  }
  function filterList() {
    var q = norm(destInput.value);
    var any = false;
    [].forEach.call(destList.querySelectorAll('[data-dest]'), function (b) {
      var hit = !q || norm(b.getAttribute('data-dest')).indexOf(q) > -1;
      b.hidden = !hit;
      if (hit) { any = true; }
    });
    [].forEach.call(destList.querySelectorAll('.cbox__grp'), function (g) {
      var n = g.nextElementSibling, vis = false;
      while (n && !n.classList.contains('cbox__grp')) {
        if (n.hasAttribute('data-dest') && !n.hidden) { vis = true; }
        n = n.nextElementSibling;
      }
      g.hidden = !vis;
    });
    return any;
  }

  destInput.addEventListener('focus', function () { filterList(); openList(); });
  destInput.addEventListener('input', function () {
    state.dest = destInput.value.trim();
    filterList();
    openList();
    update();
  });
  destInput.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeList(); }
    if (e.key === 'Enter') {
      e.preventDefault();
      var first = destList.querySelector('[data-dest]:not([hidden])');
      if (first) { first.click(); }
    }
  });
  destList.addEventListener('click', function (e) {
    var b = e.target.closest('[data-dest]');
    if (!b) { return; }
    state.dest = b.getAttribute('data-dest');
    destInput.value = state.dest;
    closeList();
    update();
  });
  document.addEventListener('click', function (e) {
    if (!destBox.contains(e.target)) { closeList(); }
  });

  /* ---------- dates ---------- */
  function dayAfter(s) { var d = parse(s); if (!d) { return ''; } d.setDate(d.getDate() + 1); return iso(d); }
  ci.addEventListener('change', function () {
    if (!ci.value) { return; }
    co.setAttribute('min', dayAfter(ci.value));
    if (co.value && co.value <= ci.value) { co.value = ''; }
    update();
  });
  co.addEventListener('change', update);

  function nightsText() {
    var n = nights();
    if (n > 0) { hint.textContent = n + (n === 1 ? ' ليلة واحدة' : (n === 2 ? ' ليلتان' : ' ليالٍ')); }
    else if (ci.value && !co.value) { hint.textContent = 'اختار تاريخ الخروج.'; }
    else { hint.textContent = 'اختار التاريخين ومنحسب لك عدد الليالي.'; }
  }

  /* ---------- steppers ---------- */
  [].forEach.call(form.querySelectorAll('[data-step]'), function (step) {
    var key = step.getAttribute('data-step');
    var min = +step.getAttribute('data-min'), max = +step.getAttribute('data-max');
    var out = step.querySelector('[data-out]');
    step.addEventListener('click', function (e) {
      var b = e.target.closest('[data-d]');
      if (!b) { return; }
      var v = state[key] + (+b.getAttribute('data-d'));
      if (v < min) { v = min; }
      if (v > max) { v = max; }
      state[key] = v;
      out.textContent = v;
      if (key === 'kids') { buildAges(); }
      update();
    });
  });

  /* ---------- child ages ---------- */
  function buildAges() {
    var have = [].map.call(agesBox.querySelectorAll('select'), function (s) { return s.value; });
    agesBox.innerHTML = '';
    for (var i = 0; i < state.kids; i++) {
      var w = document.createElement('div');
      w.className = 'csearch__age';
      var id = 'hKid' + (i + 1);
      var html = '<label for="' + id + '">عمر الطفل ' + (i + 1) + '</label><select class="fsel" id="' + id + '">';
      html += '<option value="">اختار العمر</option><option value="0">أقل من سنة</option>';
      for (var a = 1; a <= 11; a++) { html += '<option value="' + a + '">' + a + '</option>'; }
      html += '</select>';
      w.innerHTML = html;
      if (have[i]) { w.querySelector('select').value = have[i]; }
      agesBox.appendChild(w);
    }
    update();
  }
  agesBox.addEventListener('change', update);

  /* ---------- message ---------- */
  function kidAges() {
    return [].map.call(agesBox.querySelectorAll('select'), function (s) {
      return s.value === '' ? '' : (s.value === '0' ? 'أقل من سنة' : s.value);
    }).filter(function (v) { return v !== ''; });
  }

  function message() {
    var L = ['مرحبًا، بدي أحجز فندق.'];
    L.push('الوجهة: ' + (state.dest || 'ما حددت — بترشح لي'));
    if (ci.value && co.value) {
      L.push('الدخول: ' + fmt(ci.value) + ' — الخروج: ' + fmt(co.value) + ' (' + nights() + ' ليالٍ)');
    } else if (ci.value) {
      L.push('الدخول: ' + fmt(ci.value) + ' — الخروج: لسا ما حددت');
    } else {
      L.push('التواريخ: مرنة — بنتفق على التاريخ');
    }
    L.push('الغرف: ' + state.rooms);
    var g = 'البالغون: ' + state.adults;
    if (state.kids > 0) {
      var ages = kidAges();
      g += ' — الأطفال: ' + state.kids + (ages.length ? ' (أعمارهم: ' + ages.join('، ') + ')' : '');
    }
    L.push(g);
    return L.join('\n');
  }

  function summary() {
    var p = [state.dest || 'كل الوجهات'];
    if (ci.value && co.value) { p.push(fmt(ci.value) + ' – ' + fmt(co.value)); p.push(nights() + ' ليالٍ'); }
    else if (ci.value) { p.push('من ' + fmt(ci.value)); }
    p.push(state.rooms + (state.rooms === 1 ? ' غرفة' : ' غرف'));
    p.push(state.adults + (state.adults === 1 ? ' بالغ' : ' بالغين'));
    if (state.kids > 0) { p.push(state.kids + (state.kids === 1 ? ' طفل' : ' أطفال')); }
    return p.join(' · ');
  }

  function update() {
    nightsText();
    go.href = WA + encodeURIComponent(message());
    sum.textContent = summary();
  }

  var results = document.getElementById('hotelResults');
  if (results) {
    results.innerHTML = '<p class="cresults__note">ما عنا لائحة فنادق معروضة على الموقع — بنرشح لك 2-3 فنادق حسب تاريخك وميزانيتك، وبنبعتلك الأسعار والتوفر مكتوبة على واتساب.</p>';
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); });
  update();
})();
