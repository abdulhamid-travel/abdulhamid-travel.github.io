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
  var BAG_TR = {big: 'büyük çanta', small: 'küçük çanta', stroller: 'bebek arabası', wheel: 'tekerlekli sandalye'};

  /* Arrival greeting. Istanbul airports (IST, SAW) have no name board: a host receives the guest
     and leads him to the driver. Every other airport uses the name board.
     point: fill in when he tells us where the host waits, e.g. 'عند مخرج ٨ في صالة الوصول'. */
  var GREET = {
    IST: 'ممنوع تابلوه باسم الزبون بمطار إسطنبول. المستقبل بيستقبلك عند نقطة اللقاء بتابلوه باسم الشركة، بيتأكد من اسمك، وبيضل معك على الواتساب، وبيرافقك للسائق.',
    SAW: 'ممنوع تابلوه باسم الزبون بمطار صبيحة. المستقبل بيستقبلك عند نقطة اللقاء بتابلوه باسم الشركة، بيتأكد من اسمك، وبيضل معك على الواتساب، وبيرافقك للسائق.',
    other: 'السائق بينتظرك في صالة الوصول بلوحة تحمل اسمك.',
    meetIst: 'منخبرك فيها بعد تثبيت الحجز',
    meetOther: 'صالة الوصول — بلوحة باسمك'
  };

  var S = {cls: '', kind: '', airport: '', pax: 1, names: [''], pps: [''], nats: [''], big: 0, small: 0, stroller: 0, wheel: 0, addDep: false};

  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e ? e.value.trim() : ''; }
  function dmy(d) { return d.split('-').reverse().join('.'); }
  function tod(t) {
    var h = parseInt(t.split(':')[0], 10);
    return (h >= 5 && h < 12) ? 'sabah' : (h >= 12 && h < 18) ? 'öğleden sonra' : (h >= 18 && h < 22) ? 'akşam' : 'gece';
  }

  function legCount() {
    return (S.kind === 'arr' && S.addDep) ? 2 : 1;
  }

  function quote() {
    if (!PRICE.on) { return null; }
    var base = PRICE.base[S.airport];
    if (!base) { return null; }
    var d = (S.cls && PRICE.clsDelta[S.cls]) || 0;
    var n = legCount();
    return {base: base, delta: d, legs: n, total: (base + d) * n};
  }

  function paintPrice() {
    if (!$('priceBox')) { return; }
    var q = quote();
    $('prBaseL').textContent = S.airport ? ('الأساس — ' + (AIR[S.airport] || S.airport)) : 'الأساس';
    if (q) {
      $('prBase').textContent = (q.base * q.legs) + '$';
      if ($('prLegs')) { $('prLegs').textContent = q.legs === 2 ? 'استقبال + توديع' : 'رحلة واحدة'; }
      $('prAddL').textContent = S.cls ? ('فئة ' + S.cls) : 'الفئة';
      $('prAdd').textContent = !S.cls ? 'اختار الفئة' : (q.delta ? ('+' + (q.delta * q.legs) + '$') : '0$');
      $('prTotal').textContent = S.cls ? (q.total + '$') : ('من ' + q.total + '$');
      $('priceHint').textContent = 'السعر شامل مناطق: فاتح، شيشلي، كاغيتهانة، تقسيم، كاراكوي، سركجي، سلطان أحمد.' +
        (PRICE.sameDirection ? ' الرايح والجاي بنفس السعر.' : '') + ' السعر النهائي منثبتة على واتساب قبل الحجز.';
    } else {
      $('prBase').textContent = '—';
      if ($('prLegs')) { $('prLegs').textContent = legCount() === 2 ? 'استقبال + توديع' : 'رحلة واحدة'; }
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
      var l2 = document.createElement('label'); l2.textContent = 'رقم جواز السفر ' + (i + 1) + ' *';
      l2.setAttribute('for', 'pp' + i);
      var i2 = document.createElement('input'); i2.id = 'pp' + i; i2.className = 'ltr pp'; i2.value = S.pps[i] || '';
      var l3 = document.createElement('label'); l3.textContent = 'الجنسية ' + (i + 1) + ' (اختياري)';
      l3.setAttribute('for', 'nt' + i);
      var i3 = document.createElement('input'); i3.id = 'nt' + i; i3.className = 'ltr nt'; i3.value = S.nats[i] || '';
      i3.setAttribute('placeholder', 'سوري / Syrian');
      i1.addEventListener('input', function () { collect(); upd(); });
      i2.addEventListener('input', function () { collect(); upd(); });
      i3.addEventListener('input', function () { collect(); upd(); });
      w.appendChild(l1); w.appendChild(i1); w.appendChild(l2); w.appendChild(i2); w.appendChild(l3); w.appendChild(i3);
      box.appendChild(w);
    }
  }

  function collect() {
    var nm = [], pp = [], nt = [];
    var a = document.querySelectorAll('#paxBox .nm'), b = document.querySelectorAll('#paxBox .pp'),
        c = document.querySelectorAll('#paxBox .nt');
    for (var i = 0; i < a.length; i++) { nm.push(a[i].value); }
    for (var j = 0; j < b.length; j++) { pp.push(b[j].value); }
    for (var k = 0; k < c.length; k++) { nt.push(c[k].value); }
    if (nm.length) { S.names = nm; S.pps = pp; S.nats = nt; }
  }

  function legLines(kind, date, time, flight, hotel) {
    var L = [];
    if (date) { L.push('*' + dmy(date) + '*'); }
    if (time) { L.push(time + ' ' + tod(time)); }
    L.push('*' + (kind === 'dep' ? 'Uğurlama' : 'Karşılama') + '*');
    if (flight) { L.push('Uçuş: ' + flight.toUpperCase()); }
    if (hotel) { L.push(kind === 'dep' ? (hotel + ' → ' + S.airport) : (S.airport + ' → ' + hotel)); }
    return L;
  }

  /* The passport block. It lives in the page only; the guest copies it and pastes it into the
     WhatsApp chat after the message opens. Nothing sensitive is ever put in the wa.me link. */
  function ppText() {
    var rows = [];
    for (var i = 0; i < S.pax; i++) {
      var n = (S.names[i] || '').trim().toUpperCase();
      var p = (S.pps[i] || '').trim().toUpperCase();
      var t3 = (S.nats[i] || '').trim().toUpperCase();
      if (n || p) { rows.push((i + 1) + ') ' + n + (p ? ' - ' + p : '') + (t3 ? ' - ' + t3 : '')); }
    }
    return '*بيانات الجوازات*\n' + rows.join('\n');
  }

  function paintPP() {
    var box = $('ppPanel'), pre = $('ppPanelText');
    if (!box || !pre || box.hidden) { return; }
    pre.textContent = ppText();
  }

  function openPP() {
    var box = $('ppPanel'), pre = $('ppPanelText');
    if (!box || !pre) { return; }
    pre.textContent = ppText();
    box.hidden = false;
    if (box.scrollIntoView) { box.scrollIntoView({block: 'nearest', behavior: 'smooth'}); }
  }

  function copyPP() {
    var pre = $('ppPanelText'), ok = $('ppPanelOk');
    if (!pre) { return; }
    var txt = ppText();
    pre.textContent = txt;
    function done() { if (ok) { ok.hidden = false; } }
    function fallback() {
      var r = document.createRange(); r.selectNodeContents(pre);
      var sel = window.getSelection();
      if (sel) { sel.removeAllRanges(); sel.addRange(r); }
      try { document.execCommand('copy'); done(); } catch (e) {}
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, fallback);
    } else { fallback(); }
  }

  function build() {
    var hotel = val('hotel');
    var L = [];
    if (S.kind === 'dep') {
      L = legLines('dep', val('ddate'), val('dpick'), val('dflight'), hotel);
    } else {
      L = legLines('arr', val('adate'), val('atime'), val('aflight'), hotel);
      if (S.addDep) { L = L.concat(legLines('dep', val('ddate'), val('dpick'), val('dflight'), hotel)); }
    }
    if (S.cls) { L.push('*' + (CLS_TR[S.cls] || S.cls) + '*'); }
    /* Travellers by name only. Passport numbers never enter the link: the guest copies
       the block below and pastes it into the chat himself. */
    var rows = [];
    for (var i = 0; i < S.pax; i++) {
      var n = (S.names[i] || '').trim().toUpperCase();
      var t3 = (S.nats[i] || '').trim().toUpperCase();
      if (n) { rows.push('- ' + n + (t3 ? ' - ' + t3 : '')); }
    }
    if (rows.length) { L.push(rows.join('\n')); }
    var bags = [];
    if (S.big > 0) { bags.push(S.big + ' ' + BAG_TR.big); }
    if (S.small > 0) { bags.push(S.small + ' ' + BAG_TR.small); }
    if (S.stroller > 0) { bags.push(S.stroller + ' ' + BAG_TR.stroller); }
    if (S.wheel > 0) { bags.push(S.wheel + ' ' + BAG_TR.wheel); }
    if (bags.length) { L.push(bags.join(' ')); }
    var mp = val('map'); if (mp) { L.push('موقع الفندق: ' + mp); }
    L.push('*Tahsilat :*');
    var out = L.join('\n\n');
    var tail = [];
    var q = quote();
    tail.push(q ? ('السعر التقديري: ' + q.total + '$') : 'السعر: طلب عرض سعر');
    tail.push('بيانات الجوازات: منبعتلك ياها هون بالشات من بعد هالرسالة.');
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
        : (ist ? GREET.meetIst : GREET.meetOther);
    }
  }

  function upd() {
    paintPP();
    paintPrice();
    paintArrival();
    var dep = S.kind === 'dep';
    var arrOk = val('adate') && val('aflight');
    var depOk = val('ddate') && val('dpick');
    var namesOk = S.pax > 0;
    for (var i = 0; i < S.pax; i++) {
      if (!(S.names[i] || '').trim() || !(S.pps[i] || '').trim()) { namesOk = false; }
    }

    /* Offer the departure leg once the arrival details are in. */
    var offer = $('depOffer');
    if (offer) {
      var canOffer = S.kind === 'arr' && arrOk && val('hotel');
      if (!canOffer && S.addDep) { S.addDep = false; }
      offer.hidden = !canOffer;
      var btn = $('addDepBtn');
      if (btn) {
        btn.textContent = S.addDep ? 'شيل التوديع' : 'أضف التوديع';
        btn.className = 'btn btn--outline btn--sm';
      }
      var hint = offer.querySelector('.fhint');
      if (hint) {
        hint.textContent = S.addDep
          ? 'منضيف التوديع بنفس الطلب: نفس الفندق، والمطار نفسه. عبّي تاريخ المغادرة وساعة السيارة.'
          : 'بدك التوديع كمان بنفس الطلب؟ منضيفه هلق وبتوصلك رسالة وحدة بالرايح والجاي.';
      }
    }
    if ($('depFields')) { $('depFields').hidden = !(dep || (S.kind === 'arr' && S.addDep)); }
    if ($('depHead')) { $('depHead').hidden = !(S.kind === 'arr' && S.addDep); }

    var ready = !!(S.cls && S.kind && S.airport && namesOk && val('hotel') &&
      (dep ? depOk : (arrOk && (!S.addDep || depOk))));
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
    var pl = $('planLink');
    if (pl) {
      var qs = [];
      if (S.airport) { qs.push('ap=' + S.airport); }
      if (val('adate')) { qs.push('from=' + val('adate')); }
      var to = (dep || S.addDep) ? val('ddate') : '';
      if (to) { qs.push('to=' + to); }
      if (S.pax) { qs.push('pax=' + S.pax); }
      if (S.cls === 'حجم كبير') { qs.push('car=' + encodeURIComponent('Sprinter / Crafter')); }
      else if (S.cls) { qs.push('cls=' + encodeURIComponent(S.cls)); }
      pl.setAttribute('href', 'tours.html' + (qs.length ? ('?' + qs.join('&')) : '') + '#planner');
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
    if (k === 'dep') { S.addDep = false; }
    if ($('arrFields')) { $('arrFields').hidden = k !== 'arr'; }
    if ($('depFields')) { $('depFields').hidden = k !== 'dep'; }
    if ($('depOffer')) { $('depOffer').hidden = k !== 'arr'; }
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
    if (t.id === 'addDepBtn') {
      e.preventDefault();
      S.addDep = !S.addDep;
      upd();
      if (S.addDep && $('ddate')) { $('ddate').focus(); }
      return;
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target.id === 'adate' || e.target.id === 'ddate') { syncDates(e.target.id); }
    upd();
  });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'adate' || e.target.id === 'ddate') { syncDates(e.target.id); upd(); }
  });

  function todayISO() {
    var d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }
  /* No date before today, and the departure date can't be earlier than the arrival date. */
  function syncDates(changed) {
    var t = todayISO();
    var ad = $('adate'), dd = $('ddate');
    /* The field the guest just touched wins; the other one is pulled back to match it. */
    if (ad && dd && ad.value && dd.value && dd.value < ad.value) {
      if (changed === 'ddate') { ad.value = dd.value; } else { dd.value = ad.value; }
    }
    if (ad) { ad.min = t; ad.max = (dd && dd.value) ? dd.value : ''; }
    if (dd) {
      var m = [t, ad && ad.value].filter(Boolean).sort();
      dd.min = m[m.length - 1] || t;
    }
    [ad, dd].forEach(function (e) {
      if (!e) { return; }
      if (e.value && e.value < t) { e.value = t; }
      if (e.min && e.value && e.value < e.min) { e.value = e.min; }
      if (e.max && e.value && e.value > e.max) { e.value = e.max; }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var steps = document.querySelectorAll('[data-step]');
    for (var i = 0; i < steps.length; i++) { stepper(steps[i]); }
    var sb = $('send');
    if (sb) {
      sb.addEventListener('click', function () {
        if (sb.getAttribute('aria-disabled') !== 'true') { openPP(); }
      });
    }
    var cb = $('ppPanelCopy');
    if (cb) { cb.addEventListener('click', copyPP); }
    paxFields(); reflect(); reflectSeg('kindSeg', 'kind'); reflectSeg('airportSeg', 'airport'); syncDates(); upd();
  });
})();
