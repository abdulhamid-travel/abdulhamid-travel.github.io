/* Transfer request form. Builds a WhatsApp message; nothing is stored or posted anywhere. */
(function () {
  var WA = '905392917965';
  /* Prices from the owner, 11 Dec. Flip a flag here if he changes his mind. */
  var PRICE = {
    on: true,
    base: {IST: 45, SAW: 50},          // per airport, central districts
    central: ['فاتح','شيشلي','كاغيتهانة','تقسيم','كاراكوي','سركجي','سلطان أحمد'],
    clsDelta: {'ستاندرد': 0, 'VIP': 10, 'VIP كامل': 10},
    sprinter: 20,                       // its own +20
    sprinterReplacesClass: true,        // false = stack it on the class delta
    sameDirection: true                 // departure priced like arrival
  };
  var S = {area:'', cls:'', car:'', kind:'', airport:'', pax:1, names:[''], pps:[''], big:0, small:0, stroller:0, wheel:0, tour:false, tourDays:1, tourInt:[]};
  var AIR = {IST:'مطار إسطنبول', SAW:'مطار صبيحة', BJV:'مطار بودروم (ميلاس)', TZX:'مطار طرابزون', AYT:'مطار أنطاليا', NAV:'مطار كبادوكيا (نوشهير)', ASR:'مطار قيصري (كبادوكيا)'};
  var TOURV = {'tarihi yerler':'أماكن تاريخية','Boğaz turu':'رحلة البوسفور','Sapanca ve doğa':'صبنجة والطبيعة','Bursa':'بورصة','alışveriş':'تسوق','yemek':'أكل محلي','Adalar':'جزر الأميرات'};

  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e ? e.value.trim() : ''; }
  function dmy(d) { return d.split('-').reverse().join('.'); }
  function part(t) {
    var h = parseInt(t.split(':')[0], 10);
    return (h >= 5 && h < 12) ? 'صباحًا' : (h >= 12 && h < 18) ? 'بعد الظهر' : (h >= 18 && h < 22) ? 'مساءً' : 'ليلًا';
  }

  function quote() {
    if (!PRICE.on) { return null; }
    var base = PRICE.base[S.airport];
    if (!base) { return null; }
    if (!S.area || PRICE.central.indexOf(S.area) < 0) { return null; }
    var d = 0, dLabel = '';
    var sprinter = S.car === 'Sprinter / Crafter';
    if (sprinter) {
      d = PRICE.sprinter; dLabel = 'Sprinter / Crafter';
      if (!PRICE.sprinterReplacesClass) { d += (PRICE.clsDelta[S.cls] || 0); }
    } else if (S.cls) {
      d = PRICE.clsDelta[S.cls] || 0;
      dLabel = 'فئة ' + S.cls;
    }
    return { base: base, delta: d, total: base + d, dLabel: dLabel };
  }

  function paintPrice() {
    var box = $('priceBox'); if (!box) { return; }
    var q = quote();
    var airName = S.airport ? (AIR[S.airport] || S.airport) : '';
    $('prBaseL').textContent = airName ? ('الأساس — ' + airName + (S.area ? ' / ' + S.area : '')) : 'الأساس';
    if (q) {
      $('prBase').textContent = q.base + '$';
      $('prAddL').textContent = q.dLabel || 'بدون إضافة';
      $('prAdd').textContent = q.delta ? ('+' + q.delta + '$') : '0$';
      $('prTotal').textContent = q.total + '$';
      $('priceHint').textContent = 'سعر تقديري لمرة واحدة' + (PRICE.sameDirection ? '، الرايح والجاي بنفس السعر' : '') + '. السعر النهائي منثبته على واتساب قبل الحجز.';
    } else {
      $('prBase').textContent = '—';
      $('prAddL').textContent = 'الإضافة';
      $('prAdd').textContent = '—';
      $('prTotal').textContent = 'طلب عرض سعر';
      $('priceHint').textContent = (S.airport && !PRICE.base[S.airport]) || (S.area && PRICE.central.indexOf(S.area) < 0)
        ? 'هالمطار أو المنطقة سعره عند الطلب — منأكد لك على واتساب.'
        : 'اختار المطار والمنطقة وبيطلع لك السعر.';
    }
  }

  function reflectCat() {
    var cards = document.querySelectorAll('[data-vehicle]');
    for (var i = 0; i < cards.length; i++) {
      var on = cards[i].getAttribute('data-vehicle') === S.car;
      cards[i].classList.toggle('is-picked', on);
      cards[i].classList.toggle('on', on);
      cards[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var opts = document.querySelectorAll('[data-cls]');
    for (var j = 0; j < opts.length; j++) {
      opts[j].classList.toggle('on', opts[j].getAttribute('data-cls') === S.cls);
    }
    var ar = document.querySelectorAll('[data-area]');
    for (var a = 0; a < ar.length; a++) {
      ar[a].classList.toggle('on', ar[a].getAttribute('data-area') === S.area);
    }
    var labels = document.querySelectorAll('[data-vehicle-label]');
    for (var k = 0; k < labels.length; k++) { labels[k].textContent = S.car || 'لم تُختر بعد'; }
    var hint = $('cathint');
    if (hint) { hint.hidden = !((S.pax > 7 || S.big + S.small > 6) && S.car !== 'Sprinter / Crafter'); }
  }

  function reflectSeg(id, key) {
    var box = $(id); if (!box) { return; }
    var btns = box.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) { btns[i].classList.toggle('on', btns[i].getAttribute('data-v') === S[key]); }
  }

  function paxFields() {
    var box = $('paxBox'); if (!box) { return; }
    box.innerHTML = '';
    for (var i = 0; i < S.pax; i++) {
      var w = document.createElement('div'); w.className = 'fpax__row';
      var l1 = document.createElement('label'); l1.textContent = 'اسم المسافر ' + (i + 1) + ' (بالإنكليزي متل الجواز)';
      l1.setAttribute('for', 'nm' + i);
      var i1 = document.createElement('input'); i1.id = 'nm' + i; i1.className = 'ltr nm'; i1.value = S.names[i] || '';
      var l2 = document.createElement('label'); l2.textContent = 'رقم جواز السفر ' + (i + 1);
      l2.setAttribute('for', 'pp' + i);
      var i2 = document.createElement('input'); i2.id = 'pp' + i; i2.className = 'ltr pp'; i2.value = S.pps[i] || '';
      i1.addEventListener('input', function () { collect(); upd(); });
      i2.addEventListener('input', function () { collect(); upd(); });
      w.appendChild(l1); w.appendChild(i1); w.appendChild(l2); w.appendChild(i2);
      box.appendChild(w);
    }
  }

  function collect() {
    var nm = [], pp = [];
    var a = document.querySelectorAll('#paxBox .nm'), b = document.querySelectorAll('#paxBox .pp');
    for (var i = 0; i < a.length; i++) { nm.push(a[i].value); }
    for (var j = 0; j < b.length; j++) { pp.push(b[j].value); }
    if (nm.length) { S.names = nm; S.pps = pp; }
  }

  function build() {
    var dep = S.kind === 'dep';
    var date = val(dep ? 'ddate' : 'adate');
    var time = val(dep ? 'dpick' : 'atime');
    var flight = val(dep ? 'dflight' : 'aflight');
    var hotel = val('hotel');
    var L = [];
    if (date) { L.push('*' + dmy(date) + '*'); }
    if (time) { L.push(time + ' ' + part(time)); }
    L.push('*' + (dep ? 'مغادرة' : 'استقبال') + '*');
    if (flight) { L.push('رقم الرحلة: ' + flight.toUpperCase()); }
    if (hotel) { L.push(dep ? (hotel + ' ← ' + S.airport) : (S.airport + ' ← ' + hotel)); }
    if (S.cls) { L.push('الفئة: ' + S.cls); }
    if (S.car) { L.push('السيارة: ' + S.car); }
    var rows = [];
    for (var i = 0; i < S.pax; i++) {
      var n = (S.names[i] || '').trim().toUpperCase();
      var p = (S.pps[i] || '').trim().toUpperCase();
      if (n || p) { rows.push('- ' + n + (p ? ' - ' + p : '')); }
    }
    if (rows.length) { L.push(rows.join('\n')); }
    var bags = [];
    if (S.big > 0) { bags.push(S.big + ' حقيبة كبيرة'); }
    if (S.small > 0) { bags.push(S.small + ' حقيبة صغيرة'); }
    if (S.stroller > 0) { bags.push(S.stroller + ' عربة أطفال'); }
    if (S.wheel > 0) { bags.push(S.wheel + ' كرسي متحرك'); }
    if (bags.length) { L.push(bags.join('، ')); }
    if (S.tour) {
      var t = '*طلب جولات:* ' + S.tourDays + (S.tourDays > 1 ? ' أيام' : ' يوم');
      if (S.tourInt.length) {
        var ar = [];
        for (var k = 0; k < S.tourInt.length; k++) { ar.push(TOURV[S.tourInt[k]] || S.tourInt[k]); }
        t += '\nالاهتمامات: ' + ar.join('، ');
      }
      L.push(t);
    }
    var q = quote();
    L.push(q ? ('السعر التقديري: ' + q.total + '$') : 'السعر: طلب عرض سعر');
    var ph = val('phone'); if (ph) { L.push('الهاتف: ' + ph); }
    var nt = val('notes'); if (nt) { L.push('ملاحظات: ' + nt); }
    return L.join('\n\n');
  }

  function upd() {
    paintPrice();
    var dep = S.kind === 'dep';
    var date = val(dep ? 'ddate' : 'adate');
    var flight = val(dep ? 'dflight' : 'aflight');
    var time = val(dep ? 'dpick' : 'atime');
    var namesOk = S.pax > 0;
    for (var i = 0; i < S.pax; i++) {
      if (!(S.names[i] || '').trim() || !(S.pps[i] || '').trim()) { namesOk = false; }
    }
    var ready = !!(S.cls && S.kind && S.airport && S.area && namesOk && val('hotel') && date && (dep ? time : flight));
    var a = $('send'); if (!a) { return; }
    if (ready) {
      var msg = build();
      a.className = 'btn btn--wa btn--block';
      a.textContent = 'أرسل الطلب على واتساب';
      a.setAttribute('href', 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg));
      a.removeAttribute('aria-disabled');
    } else {
      a.className = 'btn btn--wa btn--block off';
      a.textContent = 'كمّل الحقول المطلوبة أول';
      a.setAttribute('href', '#request');
      a.setAttribute('aria-disabled', 'true');
    }
    var extra = document.querySelectorAll('a[data-wa-base]');
    for (var j = 0; j < extra.length; j++) {
      var base = extra[j].getAttribute('data-wa-base');
      var m = base;
      if (S.cls) { m += '\nالفئة: ' + S.cls; }
      if (S.car) { m += '\nالسيارة: ' + S.car; }
      var qq = quote();
      m += qq ? ('\nالسعر التقديري: ' + qq.total + '$') : '\nالسعر: طلب عرض سعر';
      extra[j].setAttribute('href', 'https://wa.me/' + WA + '?text=' + encodeURIComponent(m));
    }
  }

  function setKind(k) {
    S.kind = k;
    reflectSeg('kindSeg', 'kind');
    if ($('apSec')) { $('apSec').hidden = !k; }
    if ($('areaSec')) { $('areaSec').hidden = !k; }
    if ($('arrFields')) { $('arrFields').hidden = k !== 'arr'; }
    if ($('depFields')) { $('depFields').hidden = k !== 'dep'; }
    var th = $('tripHead');
    if (th) { th.textContent = k === 'dep' ? 'رحلة المغادرة' : (k === 'arr' ? 'رحلة الوصول' : 'الرحلة'); }
    upd();
  }

  function stepper(el) {
    var key = el.getAttribute('data-step');
    var min = parseInt(el.getAttribute('data-min') || '0', 10);
    var max = parseInt(el.getAttribute('data-max') || '30', 10);
    var out = el.querySelector('[data-out]');
    function paint() { out.textContent = S[key]; }
    el.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-d]') : null;
      if (!b) { return; }
      e.preventDefault();
      var n = S[key] + parseInt(b.getAttribute('data-d'), 10);
      if (n < min) { n = min; }
      if (n > max) { n = max; }
      if (n === S[key]) { return; }
      S[key] = n; paint();
      if (key === 'pax') { paxFields(); collect(); }
      reflectCat(); upd();
    });
    paint();
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    var card = t.closest ? t.closest('[data-vehicle]') : null;
    if (card) {
      e.preventDefault();
      var v = card.getAttribute('data-vehicle');
      S.car = (S.car === v) ? '' : v;
      reflectCat(); upd(); return;
    }
    var opt = t.closest ? t.closest('[data-cls]') : null;
    if (opt) { e.preventDefault(); S.cls = opt.getAttribute('data-cls'); reflectCat(); upd(); return; }
    var kv = t.closest ? t.closest('#kindSeg button') : null;
    if (kv) { e.preventDefault(); setKind(kv.getAttribute('data-v')); return; }
    var arv = t.closest ? t.closest('#areaSeg button') : null;
    if (arv) { e.preventDefault(); S.area = arv.getAttribute('data-area'); reflectCat(); upd(); return; }
    var av = t.closest ? t.closest('#airportSeg button') : null;
    if (av) { e.preventDefault(); S.airport = av.getAttribute('data-v'); reflectSeg('airportSeg', 'airport'); upd(); return; }
    if (t.id === 'cathintBtn') { e.preventDefault(); S.car = 'Sprinter / Crafter'; reflectCat(); upd(); return; }
  });

  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el.id === 'tourOn') {
      S.tour = el.checked;
      if ($('tourBox')) { $('tourBox').hidden = !S.tour; }
      upd(); return;
    }
    if (el.classList && el.classList.contains('tc')) {
      var v = el.getAttribute('data-t'), i = S.tourInt.indexOf(v);
      if (i >= 0) { S.tourInt.splice(i, 1); } else { S.tourInt.push(v); }
      el.classList.toggle('on', i < 0);
      upd(); return;
    }
    upd();
  });

  document.addEventListener('DOMContentLoaded', function () {
    var steps = document.querySelectorAll('[data-step]');
    for (var i = 0; i < steps.length; i++) { stepper(steps[i]); }
    paxFields(); reflectCat(); reflectSeg('kindSeg', 'kind'); reflectSeg('airportSeg', 'airport'); upd();
  });
})();
