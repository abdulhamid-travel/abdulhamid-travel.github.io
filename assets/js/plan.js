/* Tours page: day-by-day planner, then vehicle choice, then one WhatsApp message.
   Nothing is stored or posted anywhere. */
(function () {
  var WA = '905392917965';
  /* [value printed in the message, long label shown in the picker] */
  var TOURS = [
    ['المدينة القديمة', ''],
    ['غلطة ودولمة بهجة', ''],
    ['أورتاكوي وإميرغان', ''],
    ['أيوب سلطان', ''],
    ['الجانب الآسيوي', ''],
    ['بورصة — يوم كامل', ''],
    ['سبانجا — يوم كامل', 'سبانجا — يوم كامل مع مبيت، أو يوم واحد ذهاب وعودة من اسطنبول أو من بورصة أو من أي مدينة هو مقيم فيها'],
    ['سبانجا والعودة إلى اسطنبول', 'سبانجا والعودة إلى اسطنبول (أو إلى بورصة أو يلوا أو أبانت)، يعني من مدينة لعدة مدن إذا كان البرنامج متعدد المدن'],
    ['يوم البحر — الأربعاء', '']
  ];
  var TOUR_LONG = {};
  TOURS.forEach(function (t) { if (t[1]) { TOUR_LONG[t[0]] = t[1]; } });
  /* Which cars belong to which class. A car that contradicts the class is never printed. */
  var CARS_OF = {'ستاندرد': ['Standard Vito'], 'VIP': ['Vito VIP'], 'VIP كامل': ['Vito VIP'], 'حجم كبير': ['Sprinter / Crafter']};
  var CLASS_OF_CAR = {'Standard Vito': 'ستاندرد', 'Sprinter / Crafter': 'حجم كبير'};
  var TYPES = [
    ['arr', 'استقبال فقط'],
    ['arr_tour', 'استقبال + جولة'],
    ['tour', 'جولة'],
    ['car', 'سيارة مع سائق طول اليوم'],
    ['rest', 'راحة بدون شي'],
    ['dep', 'توديع فقط']
  ];
  var MAXD = 21;
  var days = [], cls = '', car = '', ap = '', pax = '';

  function $(id) { return document.getElementById(id); }
  function dmy(d) { return d.split('-').reverse().join('.'); }
  function fmt(d) {
    var dt = new Date(d + 'T12:00:00');
    try {
      return new Intl.DateTimeFormat('ar-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }).format(dt);
    } catch (e) { return dmy(d); }
  }
  function needTour(t) { return t === 'tour' || t === 'arr_tour'; }
  function labelOf(t) {
    for (var i = 0; i < TYPES.length; i++) { if (TYPES[i][0] === t) { return TYPES[i][1]; } }
    return '';
  }

  function buildDays() {
    var a = $('from').value, b = $('to').value;
    var box = $('days'); if (!box) { return; }
    days = [];
    box.innerHTML = '';
    if (!a || !b) {
      box.innerHTML = '<p class="fhint">اختار تاريخ الوصول والمغادرة، وبنعرض لك الأيام واحد واحد.</p>';
      upd(); return;
    }
    var s = new Date(a + 'T12:00:00'), e = new Date(b + 'T12:00:00');
    if (e < s) { box.innerHTML = '<p class="fhint">تاريخ المغادرة قبل تاريخ الوصول.</p>'; upd(); return; }
    var n = Math.round((e - s) / 86400000) + 1;
    if (n > MAXD) { box.innerHTML = '<p class="fhint">أكثر من ' + MAXD + ' يوم — راسلنا على واتساب ونرتبها معك.</p>'; upd(); return; }
    for (var i = 0; i < n; i++) {
      var d = new Date(s.getTime() + i * 86400000);
      var iso = d.toISOString().slice(0, 10);
      days.push({ date: iso, type: '', tour: '' });
      box.appendChild(row(iso, i));
    }
    if ($('fillbar')) { $('fillbar').hidden = false; }
    upd();
  }

  function row(iso, i) {
    var w = document.createElement('div'); w.className = 'drow';
    var d = document.createElement('div'); d.className = 'drow__d';
    d.innerHTML = '<b>' + fmt(iso) + '</b><small>يوم ' + (i + 1) + '</small>';
    var sel = document.createElement('select'); sel.className = 'fsel dsel';
    sel.setAttribute('aria-label', 'اختيار اليوم ' + (i + 1));
    sel.innerHTML = '<option value="">— اختر —</option>' + TYPES.map(function (t) {
      return '<option value="' + t[0] + '">' + t[1] + '</option>';
    }).join('');
    sel.addEventListener('change', function () { days[i].type = sel.value; sync(i); upd(); });
    var tsel = document.createElement('select'); tsel.className = 'fsel dtsel';
    tsel.setAttribute('aria-label', 'الجولة في اليوم ' + (i + 1));
    tsel.innerHTML = '<option value="suggest">اقترحوا عليّ</option>' + TOURS.map(function (t) {
      return '<option value="' + t[0] + '">' + t[0] + '</option>';
    }).join('');
    tsel.hidden = true;
    var desc = document.createElement('small'); desc.className = 'drow__desc'; desc.hidden = true;
    tsel.addEventListener('change', function () {
      days[i].tour = tsel.value;
      var long = TOUR_LONG[tsel.value] || '';
      desc.textContent = long;
      desc.hidden = !long;
      upd();
    });
    w.appendChild(d); w.appendChild(sel); w.appendChild(tsel); w.appendChild(desc);
    w._sel = sel; w._tsel = tsel;
    return w;
  }

  function sync(i) {
    var rows = document.querySelectorAll('#days .drow');
    var w = rows[i]; if (!w) { return; }
    var on = needTour(days[i].type);
    w._tsel.hidden = !on;
    if (on && !days[i].tour) { days[i].tour = 'suggest'; w._tsel.value = 'suggest'; }
    var ds = w.querySelector('.drow__desc');
    if (ds) {
      var long = on ? (TOUR_LONG[days[i].tour] || '') : '';
      ds.textContent = long;
      ds.hidden = !long;
    }
  }

  function fillAll(type) {
    for (var i = 0; i < days.length; i++) {
      days[i].type = type;
      days[i].tour = needTour(type) ? 'suggest' : '';
    }
    var rows = document.querySelectorAll('#days .drow');
    for (var j = 0; j < rows.length; j++) {
      rows[j]._sel.value = type;
      rows[j]._tsel.value = days[j].tour || 'suggest';
      rows[j]._tsel.hidden = !needTour(type);
    }
    upd();
  }

  function reflectCar() {
    var cards = document.querySelectorAll('[data-vehicle]');
    for (var i = 0; i < cards.length; i++) {
      var on = cards[i].getAttribute('data-vehicle') === car;
      cards[i].classList.toggle('is-picked', on);
      cards[i].classList.toggle('on', on);
      cards[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var cl = document.querySelectorAll('[data-cls]');
    for (var m = 0; m < cl.length; m++) {
      cl[m].classList.toggle('on', cl[m].getAttribute('data-cls') === cls);
    }
    var labels = document.querySelectorAll('[data-vehicle-label]');
    for (var j = 0; j < labels.length; j++) { labels[j].textContent = car || 'لم تُختر بعد'; }
  }

  function upd() {
    var a = $('send'); if (!a) { return; }
    var allSet = days.length > 0;
    for (var i = 0; i < days.length; i++) { if (!days[i].type) { allSet = false; } }
    if (allSet && !cls) {
      a.className = 'btn btn--wa btn--block off';
      a.textContent = 'اختار الفئة أول';
      a.setAttribute('href', '#car');
      a.setAttribute('aria-disabled', 'true');
      return;
    }
    if (!allSet) {
      a.className = 'btn btn--wa btn--block off';
      a.textContent = days.length ? 'حدّد كل الأيام أول' : 'اختار تاريخ الوصول والمغادرة أول';
      a.setAttribute('href', '#planner');
      a.setAttribute('aria-disabled', 'true');
      return;
    }
    var L = ['*خطة الجولات*', 'من ' + dmy(days[0].date) + ' إلى ' + dmy(days[days.length - 1].date)];
    var count = 0;
    for (var j = 0; j < days.length; j++) {
      var dd = days[j];
      var line = '*' + dmy(dd.date) + '* — ' + labelOf(dd.type);
      if (needTour(dd.type)) {
        var tv = dd.tour === 'suggest' ? 'اقترحوا عليّ' : (dd.tour || '');
        line += '\nجولة: ' + (tv || 'لسا ما اناختارت');
        count++;
      }
      L.push(line);
    }
    if (count) { L.push('عدد أيام الجولات: ' + count); }
    if (ap) { L.push('المطار: ' + ap); }
    if (pax) { L.push('عدد المسافرين: ' + pax); }
    if (cls) { L.push('الفئة: ' + cls); }
    var carOut = (car && (!cls || !CARS_OF[cls] || CARS_OF[cls].indexOf(car) >= 0)) ? car : '';
    if (carOut) { L.push('السيارة: ' + carOut); }
    a.className = 'btn btn--wa btn--block';
    a.textContent = 'أرسل الخطة على واتساب';
    a.setAttribute('href', 'https://wa.me/' + WA + '?text=' + encodeURIComponent(L.join('\n\n')));
    a.removeAttribute('aria-disabled');
    var extra = document.querySelectorAll('a[data-wa-base]');
    for (var k = 0; k < extra.length; k++) {
      var base = extra[k].getAttribute('data-wa-base');
      var m = base;
      if (ap) { m += '\nالمطار: ' + ap; }
      if (pax) { m += '\nعدد المسافرين: ' + pax; }
      if (cls) { m += '\nالفئة: ' + cls; }
      if (carOut) { m += '\nالسيارة: ' + carOut; }
      extra[k].setAttribute('href', 'https://wa.me/' + WA + '?text=' + encodeURIComponent(m));
    }
  }

  document.addEventListener('input', function (e) {
    if (e.target.id === 'from' || e.target.id === 'to') { buildDays(); }
  });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'from' || e.target.id === 'to') { buildDays(); }
  });
  document.addEventListener('click', function (e) {
    var f = e.target.closest ? e.target.closest('[data-fill]') : null;
    if (f) { e.preventDefault(); fillAll(f.getAttribute('data-fill')); return; }
    var c = e.target.closest ? e.target.closest('[data-vehicle]') : null;
    if (c) {
      e.preventDefault();
      var v = c.getAttribute('data-vehicle');
      car = (car === v) ? '' : v;
      if (car) {
        if (CLASS_OF_CAR[car]) { cls = CLASS_OF_CAR[car]; }
        else if (!cls || CARS_OF[cls].indexOf(car) < 0) { cls = 'VIP'; }
      }
      reflectCar(); upd(); return;
    }
    var q = e.target.closest ? e.target.closest('[data-cls]') : null;
    if (q) {
      e.preventDefault();
      cls = q.getAttribute('data-cls');
      if (car && CARS_OF[cls] && CARS_OF[cls].indexOf(car) < 0) { car = ''; }
      reflectCar(); upd();
    }
  });
  /* Coming from the transfer form: carry the airport, the dates, the passengers and the class. */
  function carry() {
    var P;
    try { P = new URLSearchParams(window.location.search); } catch (e) { return; }
    ap = P.get('ap') || '';
    pax = P.get('pax') || '';
    if (P.get('cls')) { cls = P.get('cls'); }
    if (P.get('car')) { car = P.get('car'); }
    if (car && cls && CARS_OF[cls] && CARS_OF[cls].indexOf(car) < 0) { car = ''; }
    if (P.get('from') && $('from')) { $('from').value = P.get('from'); }
    if (P.get('to') && $('to')) { $('to').value = P.get('to'); }
    var note = $('carryNote');
    if (note) {
      if (ap || pax || cls || car || P.get('from')) {
        var bits = [];
        if (ap) { bits.push('المطار ' + ap); }
        if (P.get('from')) { bits.push('الوصول ' + dmy(P.get('from'))); }
        if (P.get('to')) { bits.push('المغادرة ' + dmy(P.get('to'))); }
        if (pax) { bits.push(pax + ' مسافر'); }
        if (cls) { bits.push('الفئة ' + cls); }
        if (car) { bits.push(car); }
        note.textContent = 'جاي من طلب الترانسفير: ' + bits.join(' · ') + '. كمّل الأيام.';
        note.hidden = false;
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () { carry(); buildDays(); reflectCar(); upd(); });
})();
