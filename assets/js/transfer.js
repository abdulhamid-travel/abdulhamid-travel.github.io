/* Transfer request form. Builds a WhatsApp message; nothing is stored or posted anywhere. */
(function () {
  var WA = '905392917965';

  /* Prices from the owner. Flip a flag here if he changes his mind. */
  var PRICE = {
    on: true,
    base: {IST: 45, SAW: 50},                       // flat, for the seven central districts
    clsDelta: {'ستاندرد': 0, 'VIP': 10, 'حجم كبير': 20},
    sameDirection: true                             // departure priced like arrival
  };
  var CLSLINE = {'ستاندرد': 'ستاندرد — مرسيدس Vito', 'VIP': 'VIP', 'حجم كبير': 'حجم كبير — سبرنتر / كرافتر'};
  var AIR = {IST: 'مطار إسطنبول', SAW: 'مطار صبيحة', BJV: 'مطار بودروم (ميلاس)', TZX: 'مطار طرابزون', AYT: 'مطار أنطاليا', NAV: 'مطار كبادوكيا (نوشهير)', ASR: 'مطار قيصري (كبادوكيا)'};
  /* Driver message, Turkish, same layout as his old form. */
  var CLS_TR = {'ستاندرد': 'Standard vito', 'VIP': 'VIP vito', 'حجم كبير': 'Büyük araç Sprinter/Crafter'};
  var TOUR_TR = {'tarihi yerler': 'Tarihi yerler', 'Boğaz turu': 'Boğaz turu', 'Sapanca ve doğa': 'Sapanca ve doğa', 'Bursa': 'Bursa', 'alışveriş': 'Alışveriş', 'yemek': 'Yemek', 'Adalar': 'Adalar'};
  var BAG_TR = {big: 'büyük çanta', small: 'küçük çanta', stroller: 'bebek arabası', wheel: 'tekerlekli sandalye'};

  /* Arrival greeting. Istanbul airports (IST, SAW) have no name board: a host receives the guest
     and leads him to the driver. Every other airport uses the name board.
     point: fill in when he tells us where the host waits, e.g. 'عند مخرج ٨ في صالة الوصول'. */
  var GREET = {
    IST: 'ممنوع تابلوه باسم الزبون بمطار إسطنبول. المستقبل بيستقبلك عند بوابات 9 و13 بتابلوه باسم الشركة، بيتأكد من اسمك، وبيرافقك للسائق.',
    SAW: 'ممنوع تابلوه باسم الزبون بمطار صبيحة. المستقبل بيستقبلك عند نقطة لقاء TÜRSAB بتابلوه باسم الشركة، بيتأكد من اسمك، وبيرافقك للسائق.',
    other: 'السائق بينتظرك في صالة الوصول بلوحة تحمل اسمك.',
    meetIST: 'بوابات 9 و13',
    meetSAW: 'نقطة لقاء TÜRSAB',
    meetOther: 'صالة الوصول — بلوحة باسمك'
  };

  var S = {cls: '', kind: '', airport: '', pax: 1, names: [''], pps: [''], big: 0, small: 0, stroller: 0, wheel: 0, tour: false, tourDays: 1, tourInt: []};

  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e ? e.value.trim() : ''; }
  function dmy(d) { return d.split('-').reverse().join('.'); }
  function tod(t) {
    var h = parseInt(t.split(':')[0], 10);
    return (h >= 5 && h < 12) ? 'sabah' : (h >= 12 && h < 18) ? 'öğleden sonra' : (h >= 18 && h < 22) ? 'akşam' : 'gece';
  }

  function quote() {
    if (!PRICE.on) { return null; }
    var base = PRICE.base[S.airport];
    if (!base) { return null; }
    var d = (S.cls && PRICE.clsDelta[S.cls]) || 0;
    return {base: base, delta: d, total: base + d};
  }

  function paintPrice() {
    if (!$('priceBox')) { return; }
    var q = quote();
    $('prBaseL').textContent = S.airport ? ('الأساس — ' + (AIR[S.airport] || S.airport)) : 'الأساس';
    if (q) {
      $('prBase').textContent = q.base + '$';
      $('prAddL').textContent = S.cls ? ('فئة ' + S.cls) : 'الفئة';
      $('prAdd').textContent = !S.cls ? 'اختار الفئة' : (q.delta ? ('+' + q.delta + '$') : '0$');
      $('prTotal').textContent = S.cls ? (q.total + '$') : ('من ' + q.total + '$');
      $('priceHint').textContent = 'السعر شامل مناطق: فاتح، شيشلي، كاغيتهانة، تقسيم، كاراكوي، سركجي، سلطان أحمد.' +
        (PRICE.sameDirection ? ' الرايح والجاي بنفس السعر.' : '') + ' السعر النهائي منثبتة على واتساب قبل الحجز.';
    } else {
      $('prBase').textContent = '—';
      $('prAddL').textContent = 'الفئة';
      $('prAdd').textContent = '—';
      $('prTotal').textContent = 'طلب عرض سعر';
      $('priceHint').textContent = S.airport
        ? 'سعر هالمطار عند الطلب — منأكد لك على واتساب. السعر شامل مناطق: فاتح، شيشلي، كاغيتهانة، تقسيم، كاراكوي، سركجي، سلطان أحمد.'
        : 'اختار المطار وبيطلع لك السعر. السعر شامل مناطق: فاتح، شيشلي، كاغيتهانة، تقسيم، كاراكوي، سركجي، سلطان أحمد.';
    }
  }

  function reflect() {
    var opts = document.querySelectorAll('[data-cls]');
    for (var i = 0; i < opts.length; i++) {
      var on = opts[i].getAttribute('data-cls') === S.cls;
      opts[i].classList.toggle('on', on);
      opts[i].classList.toggle('is-picked', on);
      opts[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var labels = document.querySelectorAll('[data-vehicle-label]');
    for (var k = 0; k < labels.length; k++) { labels[k].textContent = S.cls || 'لم تُختر بعد'; }
    var hint = $('cathint');
    if (hint) { hint.hidden = !((S.pax > 7 || S.big + S.small > 6) && S.cls !== 'حجم كبير'); }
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
    if (time) { L.push(time + ' ' + tod(time)); }
    L.push('*' + (dep ? 'Uğurlama' : 'Karşılama') + '*');
    if (flight) { L.push('Uçuş: ' + flight.toUpperCase()); }
    if (hotel) { L.push(dep ? (hotel + ' → ' + S.airport) : (S.airport + ' → ' + hotel)); }
    if (S.cls) { L.push('*' + (CLS_TR[S.cls] || S.cls) + '*'); }
    var rows = [];
    for (var i = 0; i < S.pax; i++) {
      var n = (S.names[i] || '').trim().toUpperCase();
      var p = (S.pps[i] || '').trim().toUpperCase();
      if (n || p) { rows.push('- ' + n + (p ? ' - ' + p : '')); }
    }
    if (rows.length) { L.push(rows.join('\n')); }
    var bags = [];
    if (S.big > 0) { bags.push(S.big + ' ' + BAG_TR.big); }
    if (S.small > 0) { bags.push(S.small + ' ' + BAG_TR.small); }
    if (S.stroller > 0) { bags.push(S.stroller + ' ' + BAG_TR.stroller); }
    if (S.wheel > 0) { bags.push(S.wheel + ' ' + BAG_TR.wheel); }
    if (bags.length) { L.push(bags.join(' ')); }
    if (S.tour) {
      var t = '*Tur isteği:* ' + S.tourDays + ' gün';
      if (S.tourInt.length) {
        var tr = [];
        for (var k = 0; k < S.tourInt.length; k++) { tr.push(TOUR_TR[S.tourInt[k]] || S.tourInt[k]); }
        t += '\nİlgi alanları: ' + tr.join(', ');
      }
      L.push(t);
    }
    L.push('*Tahsilat :*');
    var out = L.join('\n\n');
    var tail = [];
    var q = quote();
    tail.push(q ? ('السعر التقديري: ' + q.total + '$') : 'السعر: طلب عرض سعر');
    var ph = val('phone'); if (ph) { tail.push('الهاتف: ' + ph); }
    var nt = val('notes'); if (nt) { tail.push('ملاحظات: ' + nt); }
    return out + '\n\n' + tail.join('\n');
  }

  function paintArrival() {
    var a = $('arriveCopy'), m = $('meetPoint');
    var known = !!S.airport;
    var ist = S.airport === 'IST' || S.airport === 'SAW';
    if (a) {
      var line = !known
        ? 'بمطارات إسطنبول ممنوع التابلوه باسم الزبون — المستقبل بيستقبلك عند نقطة اللقاء وبيرافقك للسائق. وبباقي المطارات السائق بينتظرك بلوحة باسمك.'
        : (ist ? GREET[S.airport] : GREET.other);
      a.textContent = 'نطلب منك رقم الرحلة ووقت الوصول، ونتابع الرحلة قبل هبوطها. ' + line;
    }
    if (m) {
      m.textContent = !known ? 'منأكدها معك على واتساب'
        : (S.airport === 'IST' ? GREET.meetIST : S.airport === 'SAW' ? GREET.meetSAW : GREET.meetOther);
    }
  }

  function upd() {
    paintPrice();
    paintArrival();
    var dep = S.kind === 'dep';
    var date = val(dep ? 'ddate' : 'adate');
    var flight = val(dep ? 'dflight' : 'aflight');
    var time = val(dep ? 'dpick' : 'atime');
    var namesOk = S.pax > 0;
    for (var i = 0; i < S.pax; i++) {
      if (!(S.names[i] || '').trim() || !(S.pps[i] || '').trim()) { namesOk = false; }
    }
    var ready = !!(S.cls && S.kind && S.airport && namesOk && val('hotel') && date && (dep ? time : flight));
    var a = $('send'); if (!a) { return; }
    if (ready) {
      a.className = 'btn btn--wa btn--block';
      a.textContent = 'أرسل الطلب على واتساب';
      a.setAttribute('href', 'https://wa.me/' + WA + '?text=' + encodeURIComponent(build()));
      a.removeAttribute('aria-disabled');
    } else {
      a.className = 'btn btn--wa btn--block off';
      a.textContent = 'كمّل الحقول المطلوبة أول';
      a.setAttribute('href', '#request');
      a.setAttribute('aria-disabled', 'true');
    }
    var extra = document.querySelectorAll('a[data-wa-base]');
    for (var j = 0; j < extra.length; j++) {
      var m = extra[j].getAttribute('data-wa-base');
      if (S.cls) { m += '\nالفئة: ' + CLSLINE[S.cls]; }
      var qq = quote();
      m += qq ? ('\nالسعر التقديري: ' + qq.total + '$') : '\nالسعر: طلب عرض سعر';
      extra[j].setAttribute('href', 'https://wa.me/' + WA + '?text=' + encodeURIComponent(m));
    }
  }

  function setKind(k) {
    S.kind = k;
    reflectSeg('kindSeg', 'kind');
    if ($('apSec')) { $('apSec').hidden = !k; }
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
      reflect(); upd();
    });
    paint();
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    var opt = t.closest ? t.closest('[data-cls]') : null;
    if (opt) { e.preventDefault(); S.cls = opt.getAttribute('data-cls'); reflect(); upd(); return; }
    var kv = t.closest ? t.closest('#kindSeg button') : null;
    if (kv) { e.preventDefault(); setKind(kv.getAttribute('data-v')); return; }
    var av = t.closest ? t.closest('#airportSeg button') : null;
    if (av) { e.preventDefault(); S.airport = av.getAttribute('data-v'); reflectSeg('airportSeg', 'airport'); upd(); return; }
    if (t.id === 'cathintBtn') { e.preventDefault(); S.cls = 'حجم كبير'; reflect(); upd(); return; }
    var tc = t.closest ? t.closest('.fchip.tc') : null;
    if (tc) {
      e.preventDefault();
      var tv = tc.getAttribute('data-t'), ti = S.tourInt.indexOf(tv);
      if (ti >= 0) { S.tourInt.splice(ti, 1); } else { S.tourInt.push(tv); }
      tc.classList.toggle('on', ti < 0);
      upd(); return;
    }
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
    paxFields(); reflect(); reflectSeg('kindSeg', 'kind'); reflectSeg('airportSeg', 'airport'); upd();
  });
})();
