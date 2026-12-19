/* أكواخ تركيا — search panel.
   Filters assets/data/cabins.json (136 rows with a photo, alias names only, no prices) and hands
   the request to WhatsApp. Region chips are built from the data so the list always
   matches the inventory. */
(function () {
  var WA = 'https://wa.me/905392917965?text=';
  var form = document.getElementById('cabinSearch');
  if (!form) { return; }

  var ci = document.getElementById('ciDate');
  var co = document.getElementById('coDate');
  var hint = document.getElementById('nightsHint');
  var agesBox = document.getElementById('kidsAges');
  var go = document.getElementById('cabinGo');
  var sum = document.getElementById('cabinSum');

  var state = { region: 'كل المناطق', adults: 2, kids: 0, ages: [], feats: [] };
  var results = document.getElementById('cabinResults');
  var DATA = null, shown = 0;

  /* ---------- helpers ---------- */
  function iso(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function parse(s) { var p = (s || '').split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; }
  function fmt(s) { var p = (s || '').split('-'); return p.length === 3 ? (p[2] + '.' + p[1] + '.' + p[0]) : ''; }
  function nights() {
    var a = parse(ci.value), b = parse(co.value);
    if (!a || !b) { return 0; }
    return Math.round((b - a) / 86400000);
  }
  function pick(el, attr, val) { return el.querySelector('[' + attr + '="' + val + '"]'); }

  /* ---------- region ---------- */
  var regionSeg = document.getElementById('regionSeg');

  function buildRegions() {
    if (!DATA || !regionSeg) { return; }
    var counts = {}, order = [];
    DATA.forEach(function (r) {
      if (!r.ar) { return; }
      if (!counts[r.ar]) { counts[r.ar] = 0; order.push(r.ar); }
      counts[r.ar]++;
    });
    order.sort(function (a, b) { return counts[b] - counts[a]; });
    ['إسطنبول', 'بورصا', 'يلوا', 'الشمال التركي'].forEach(function (name) {
      if (!counts[name]) { order.push(name); }
    });
    var html = '<button type="button" class="fchip' + (state.region === 'كل المناطق' ? ' on' : '') + '" data-region="كل المناطق">سبانجا والمناطق حولها</button>';
    order.forEach(function (name) {
      html += '<button type="button" class="fchip' + (state.region === name ? ' on' : '') + '" data-region="' + name + '">' + name + '</button>';
    });
    regionSeg.innerHTML = html;
  }
  regionSeg.addEventListener('click', function (e) {
    var b = e.target.closest('[data-region]');
    if (!b) { return; }
    state.region = b.getAttribute('data-region');
    [].forEach.call(regionSeg.querySelectorAll('[data-region]'), function (x) {
      x.classList.toggle('on', x === b);
    });
    update();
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
      var id = 'kid' + (i + 1);
      var html = '<label for="' + id + '">عمر الطفل ' + (i + 1) + '</label><select class="fsel" id="' + id + '" data-kid="' + i + '">';
      html += '<option value="">اختار العمر</option>';
      html += '<option value="0">أقل من سنة</option>';
      for (var a = 1; a <= 11; a++) { html += '<option value="' + a + '">' + a + '</option>'; }
      html += '</select>';
      w.innerHTML = html;
      if (have[i]) { w.querySelector('select').value = have[i]; }
      agesBox.appendChild(w);
    }
    agesBox.addEventListener('change', update);
    update();
  }
  agesBox.addEventListener('change', update);

  /* ---------- features ---------- */
  var featSeg = document.getElementById('featSeg');
  featSeg.addEventListener('click', function (e) {
    var b = e.target.closest('[data-feat]');
    if (!b) { return; }
    var f = b.getAttribute('data-feat');
    var on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.classList.toggle('on', on);
    var i = state.feats.indexOf(f);
    if (on && i < 0) { state.feats.push(f); }
    if (!on && i > -1) { state.feats.splice(i, 1); }
    update();
  });

  /* ---------- selects / price ---------- */
  ['fBeds', 'fSort'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) { el.addEventListener('input', update); el.addEventListener('change', update); }
  });

  /* ---------- message ---------- */
  function kidAges() {
    return [].map.call(agesBox.querySelectorAll('select'), function (s) {
      return s.value === '' ? '' : (s.value === '0' ? 'أقل من سنة' : s.value);
    }).filter(function (v) { return v !== ''; });
  }

  function message() {
    var L = [];
    L.push('مرحبًا، بدي أكواخ في تركيا.');
    L.push('المنطقة: ' + regionLabel(state.region));
    if (ci.value && co.value) {
      L.push('الدخول: ' + fmt(ci.value) + ' — الخروج: ' + fmt(co.value) + ' (' + nights() + ' ليالٍ)');
    } else if (ci.value) {
      L.push('الدخول: ' + fmt(ci.value) + ' — الخروج: لسا ما حددت');
    } else {
      L.push('التواريخ: مرنة — بنتفق على التاريخ');
    }
    var kidsLine = 'الأشخاص: ' + state.adults;
    if (state.kids > 0) {
      var ages = kidAges();
      kidsLine += ' — الأطفال: ' + state.kids + (ages.length ? ' (أعمارهم: ' + ages.join('، ') + ')' : '');
    }
    L.push(kidsLine);
    if (state.feats.length) { L.push('المواصفات: ' + state.feats.join('، ')); }
    var beds = document.getElementById('fBeds');
    if (beds.value) { L.push('غرف النوم: ' + beds.options[beds.selectedIndex].text); }
    L.push('الترتيب: ' + document.getElementById('fSort').value);
    return L.join('\n');
  }

  function regionLabel(r) { return r === 'كل المناطق' ? 'سبانجا والمناطق حولها' : r; }

  function summary() {
    var parts = [regionLabel(state.region)];
    if (ci.value && co.value) { parts.push(fmt(ci.value) + ' – ' + fmt(co.value)); parts.push(nights() + ' ليالٍ'); }
    else if (ci.value) { parts.push('من ' + fmt(ci.value)); }
    var p = state.adults + (state.adults === 1 ? ' شخص' : ' أشخاص');
    if (state.kids > 0) { p += ' + ' + state.kids + (state.kids === 1 ? ' طفل' : ' أطفال'); }
    parts.push(p);
    if (state.feats.length) { parts.push(state.feats.join('، ')); }
    return parts.join(' · ');
  }

  function update() {
    nightsText();
    var m = message();
    go.href = WA + encodeURIComponent(m);
    sum.textContent = summary();
    if (DATA) { render(); }
  }

  /* ---------- inventory ---------- */
  function rowMatches(r) {
    if (state.region !== 'كل المناطق' && r.ar !== state.region) { return false; }
    if (state.feats.indexOf('مسبح خاص') > -1 && r.pl !== 1) { return false; }
    if (state.feats.indexOf('جاكوزي') > -1 && r.jc !== 1) { return false; }
    if (state.feats.indexOf('إطلالة بحيرة') > -1 && !r.lk) { return false; }
    var b = document.getElementById('fBeds').value;
    if (b && (r.bd === undefined || r.bd < +b)) { return false; }
    return true;
  }

  function sortRows(a, b) {
    var s = document.getElementById('fSort').value;
    if (s === 'الأقل غرفًا') { return (a.bd || 99) - (b.bd || 99); }
    return (b.bd || 0) - (a.bd || 0);
  }

  function areaOf(r) { return r.ar; }

  function specs(r) {
    var L = [];
    if (r.bd !== undefined) {
      L.push(r.bd === 1 ? 'غرفة نوم' : (r.bd === 2 ? 'غرفتا نوم' : (r.bd <= 10 ? r.bd + ' غرف نوم' : r.bd + ' غرفة')));
    }
    if (r.pl === 1) { L.push('مسبح خاص'); }
    else if (r.pl === 0) { L.push('بدون مسبح'); }
    if (r.hp === 1) { L.push('مسبح مدفأ'); }
    if (r.jc) { L.push('جاكوزي'); }
    if (r.lk === 4) { L.push('إطلالة جزئية على البحيرة'); }
    else if (r.lk === 3) { L.push('إطلالة بانورامية على البحيرة'); }
    else if (r.lk === 2) { L.push('على ساحل البحيرة'); }
    else if (r.lk === 1) { L.push('إطلالة بحيرة'); }
    return L;
  }

  function card(r) {
    var msg = 'مرحبًا، بدي تفاصيل ' + r.a + ' (' + areaOf(r) + ').';
    if (ci.value && co.value) { msg += '\nالدخول: ' + fmt(ci.value) + ' — الخروج: ' + fmt(co.value); }
    msg += '\nالأشخاص: ' + state.adults;
    if (state.kids > 0) { msg += ' — الأطفال: ' + state.kids; }
    var ph = r.ph
      ? '<div class="ccard__ph"><img src="assets/img/' + r.ph + '" alt="' + r.a + ' — ' + areaOf(r) + '" loading="lazy" decoding="async"></div>'
      : '<div class="ccard__ph ccard__ph--none"><span>الصور على واتساب</span></div>';
    /* the whole card is a link: its own page when the listing has one,
       otherwise the same WhatsApp request the button sends */
    var page = r.u || '';
    var openHref = page ? page : (WA + encodeURIComponent(msg));
    var openExt = page ? '' : ' target="_blank" rel="noopener"';
    var openLabel = page ? ('صفحة ' + r.a) : ('اطلب تفاصيل ' + r.a + ' على واتساب');
    var more = page
      ? '<a class="btn btn--outline btn--sm btn--block" href="' + page + '">شوف صفحة ' + r.a + '</a>'
      : '';
    return '<article class="ccard">' +
      '<a class="ccard__open" href="' + openHref + '"' + openExt + ' aria-label="' + openLabel + '"></a>' + ph +
      '<div class="ccard__head"><b>' + r.a + '</b><span>' + areaOf(r) + '</span></div>' +
      '<ul class="ccard__specs">' + specs(r).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
      more +
      '<a class="btn btn--wa btn--sm btn--block" href="' + WA + encodeURIComponent(msg) + '" target="_blank" rel="noopener">' +
      '<svg aria-hidden="true"><use href="#i-wa"/></svg>اطلب تفاصيل ' + r.a + '</a>' +
      '</article>';
  }

  function render() {
    if (!results) { return; }
    if (!DATA) { results.innerHTML = ''; return; }
    if (state.region !== 'كل المناطق' && !DATA.some(function (r) { return r.ar === state.region; })) {
      results.innerHTML = '<div class="cresults__alt"><b>أكواخ ' + state.region + ' منجهزها لك على واتساب</b>' +
        '<p>ما عنا لائحة جاهزة لهذه المنطقة على الموقع — بنختارها لك واحدة واحدة حسب تاريخك، وبنرد عليك بالمتوفر مع الصور والسعر.</p></div>';
      return;
    }
    var list = DATA.filter(rowMatches).sort(sortRows);
    if (!list.length) {
      results.innerHTML = '<div class="cresults__alt"><b>ما في خيار مطابق لكل الفلاتر</b>' +
        '<p>خفّف فلتر أو ابعث طلبك على واتساب وبنرشح لك الأقرب لطلبك.</p></div>';
      return;
    }
    var where = state.region === 'كل المناطق' ? 'في سبانجا والمناطق حولها' : 'في ' + state.region;
    var note = 'المسبح المدفأ مكتوب على الخيارات يلي أكّدناها. المدفأة وعدد الحمامات منأكدهم لك على واتساب مع كل خيار.';
    var html = '<div class="cresults__head"><b>' + list.length + ' كوخ وفيلا ' + where + '</b>' +
      '<span>الأسعار والصور والمواعيد المتاحة نؤكدها لك على واتساب.</span></div>' +
      '<p class="cresults__note">' + note + '</p>';
    html += '<div class="cresults__grid">' + list.slice(0, shown || 9).map(card).join('') + '</div>';
    if (list.length > (shown || 9)) {
      html += '<div class="cresults__more"><button type="button" class="btn btn--outline" id="cMore">شوف المزيد (' + (list.length - (shown || 9)) + ')</button></div>';
    }
    results.innerHTML = html;
    var more = document.getElementById('cMore');
    if (more) { more.addEventListener('click', function () { shown = (shown || 9) + 9; render(); }); }
  }

  function loadData() {
    if (!window.fetch) { return; }
    fetch('assets/data/cabins.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.length) { DATA = d; shown = 9; buildRegions(); render(); } })
      .catch(function () { });
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); });
  update();
  loadData();
})();
