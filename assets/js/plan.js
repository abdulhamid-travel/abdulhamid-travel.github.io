/* Tours page: day-by-day planner, then vehicle choice, then the arrival/departure details,
   then one WhatsApp message. Nothing is stored or posted anywhere. */
(function () {
  var WA = '905392917965';
  var CAR = 'سيارة مع سائق طول اليوم';
  var CAR_DAY_LONG = 'يوم بسيارة وسائق داخل المدينة بدون مرشد — تختار وين تروح ووين توقف.';
  function carOpt(h) { return [CAR + ' (' + h + ' ساعات)', CAR_DAY_LONG]; }
  /* Tours per destination. [name, long description shown under the row] */
  var GROUPS = [
    ['إسطنبول', [
      ['المدينة القديمة', ''],
      ['غلطة ودولمة بهجة', ''],
      ['أورتاكوي وإميرغان', ''],
      ['أيوب سلطان', ''],
      ['الجانب الآسيوي', ''],
      ['بورصة — يوم كامل', ''],
      ['سبانجا — يوم كامل', 'سبانجا — يوم كامل مع مبيت، أو يوم واحد ذهاب وعودة من اسطنبول أو من بورصة أو من أي مدينة هو مقيم فيها'],
      ['سبانجا والعودة إلى اسطنبول', 'سبانجا والعودة إلى اسطنبول (أو إلى بورصة أو يلوا أو أبانت)، يعني من مدينة لعدة مدن إذا كان البرنامج متعدد المدن'],
      ['يوم البحر — الأربعاء', ''],
      carOpt(10)
    ]],
    ['أنطاليا', [carOpt(8), carOpt(10)]],
    ['الشمال التركي', [carOpt(10)]],
    ['كابادوكيا', [carOpt(8)]]
  ];
  /* A tour value is "destination||name", so the same option can repeat under each destination. */
  var LONG = {};
  GROUPS.forEach(function (g) {
    g[1].forEach(function (t) { if (t[1]) { LONG[t[0]] = t[1]; } });
  });
  /* Driver message, Turkish, same layout as the transfer form. */
  var CLS_TR = {'ستاندرد': 'Standard vito', 'VIP': 'VIP vito', 'VIP كامل': 'VIP vito (full)', 'حجم كبير': 'Büyük araç Sprinter/Crafter'};
  var BAG_TR = {big: 'büyük çanta', small: 'küçük çanta', stroller: 'bebek arabası', wheel: 'tekerlekli sandalye'};
  var BAGS = {big: 0, small: 0, stroller: 0, wheel: 0};
  function tod(t) {
    var h = parseInt(t.split(':')[0], 10);
    return (h >= 5 && h < 12) ? 'sabah' : (h >= 12 && h < 18) ? 'öğleden sonra' : (h >= 18 && h < 22) ? 'akşam' : 'gece';
  }
  var TYPES = [
    ['arr', 'استقبال فقط'],
    ['arr_tour', 'استقبال + جولة'],
    ['tour', 'جولة'],
    ['car', 'سيارة مع سائق طول اليوم'],
    ['rest', 'راحة بدون شي'],
    ['dep', 'توديع فقط'],
    ['tour_dep', 'جولة ثم توديع']
  ];
  /* A day only offers what it can be: arrival on day one, departure on the last day, tours everywhere. */
  function typesFor(i, n) {
    if (n === 1) { return ['arr_tour', 'dep', 'tour', 'tour_dep', 'car', 'rest']; }
    if (i === 0) { return ['arr', 'arr_tour', 'tour', 'car', 'rest']; }
    if (i === n - 1) { return ['dep', 'tour', 'tour_dep', 'car', 'rest']; }
    return ['tour', 'car', 'rest'];
  }
  var MAXD = 21;
  var days = [], cls = '', ap = '', pax = '';
  var PAX = 1, NAMES = [''], PPS = [''], NATS = [''], n = 0;
  var aTouched = false, dTouched = false;

  function $(id) { return document.getElementById(id); }
  function val(id) { var e = $(id); return e ? e.value.trim() : ''; }
  function dmy(d) { return d.split('-').reverse().join('.'); }
  function fmt(d) {
    var dt = new Date(d + 'T12:00:00');
    try {
      return new Intl.DateTimeFormat('ar-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }).format(dt);
    } catch (e) { return dmy(d); }
  }
  function needTour(t) { return t === 'tour' || t === 'arr_tour' || t === 'tour_dep'; }
  function labelOf(t) {
    for (var i = 0; i < TYPES.length; i++) { if (TYPES[i][0] === t) { return TYPES[i][1]; } }
    return '';
  }
  function tourLabel(v) {
    if (!v) { return ''; }
    if (v === 'suggest') { return 'اقترحوا عليّ'; }
    var p = v.split('||'), dest = p[0], name = p[1] || '';
    if (name.indexOf(CAR) === 0 && dest !== 'إسطنبول') { return name + ' — ' + dest; }
    return name;
  }
  function tourLong(v) {
    if (!v || v === 'suggest') { return ''; }
    var name = (v.split('||')[1] || '');
    return LONG[name] || '';
  }

  function todayISO() {
    var d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }
  /* No date before today. Arrival can't be after departure, departure can't be before arrival. */
  function syncDates() {
    var t = todayISO();
    var f = $('from'), to = $('to'), ad = $('adate'), dd = $('ddate');
    if (f) { f.min = t; f.max = (to && to.value) ? to.value : ''; }
    if (to) { to.min = (f && f.value && f.value > t) ? f.value : t; }
    if (ad) { ad.min = t; ad.max = (to && to.value) ? to.value : ((dd && dd.value) ? dd.value : ''); }
    if (dd) {
      var m = [t, f && f.value, ad && ad.value].filter(Boolean).sort();
      dd.min = m[m.length - 1] || t;
    }
  }
  /* A typed or carried value outside the picker's range is pulled back inside it. */
  function clampDates(changed) {
    var t = todayISO();
    var f = $('from'), to = $('to'), ad = $('adate'), dd = $('ddate');
    if (f && to && f.value && to.value && to.value < f.value) {
      if (changed === 'to') { f.value = to.value; } else { to.value = f.value; }
    }
    if (ad && dd && ad.value && dd.value && dd.value < ad.value) {
      if (changed === 'ddate') { ad.value = dd.value; } else { dd.value = ad.value; }
    }
    [f, to, ad, dd].forEach(function (e) {
      if (!e) { return; }
      if (e.value && e.value < t) { e.value = t; }
      if (e.min && e.value && e.value < e.min) { e.value = e.min; }
      if (e.max && e.value && e.value > e.max) { e.value = e.max; }
    });
  }

  function buildDays() {
    var a = $('from').value, b = $('to').value;
    var box = $('days'); if (!box) { return; }
    days = []; n = 0;
    box.innerHTML = '';
    if (!a || !b) {
      box.innerHTML = '<p class="fhint">اختار تاريخ الوصول والمغادرة، وبنعرض لك الأيام واحد واحد.</p>';
      upd(); return;
    }
    var s = new Date(a + 'T12:00:00'), e = new Date(b + 'T12:00:00');
    if (e < s) { box.innerHTML = '<p class="fhint">تاريخ المغادرة قبل تاريخ الوصول.</p>'; upd(); return; }
    n = Math.round((e - s) / 86400000) + 1;
    if (n > MAXD) { box.innerHTML = '<p class="fhint">أكثر من ' + MAXD + ' يوم — راسلنا على واتساب ونرتبها معك.</p>'; upd(); return; }
    for (var i = 0; i < n; i++) {
      var d = new Date(s.getTime() + i * 86400000);
      var iso = d.toISOString().slice(0, 10);
      days.push({ date: iso, type: '', tour: '' });
      box.appendChild(row(iso, i, n));
    }
    /* Arrival and departure dates follow the trip dates until the guest edits them himself. */
    aTouched = false; dTouched = false;
    if ($('adate')) { $('adate').value = a; }
    if ($('ddate')) { $('ddate').value = b; }
    syncDates();
    upd();
  }

  function row(iso, i, total) {
    var w = document.createElement('div'); w.className = 'drow';
    var d = document.createElement('div'); d.className = 'drow__d';
    var tag = total === 1 ? 'يوم واحد — وصول ومغادرة' : (i === 0 ? 'أول يوم — وصول' : (i === total - 1 ? 'آخر يوم — مغادرة' : 'يوم ' + (i + 1)));
    d.innerHTML = '<b>' + fmt(iso) + '</b><small>' + tag + '</small>';
    var sel = document.createElement('select'); sel.className = 'fsel dsel';
    sel.setAttribute('aria-label', 'اختيار اليوم ' + (i + 1));
    var allowed = typesFor(i, total);
    sel.innerHTML = '<option value="">— اختر —</option>' + allowed.map(function (t) {
      return '<option value="' + t + '">' + labelOf(t) + '</option>';
    }).join('');
    sel.addEventListener('change', function () { days[i].type = sel.value; sync(i); upd(); });
    var tsel = document.createElement('select'); tsel.className = 'fsel dtsel';
    tsel.setAttribute('aria-label', 'الجولة في اليوم ' + (i + 1));
    var opts = '<option value="suggest">اقترحوا عليّ</option>';
    GROUPS.forEach(function (g) {
      opts += '<optgroup label="' + g[0] + '">' + g[1].map(function (t) {
        return '<option value="' + g[0] + '||' + t[0] + '">' + t[0] + '</option>';
      }).join('') + '</optgroup>';
    });
    tsel.innerHTML = opts;
    tsel.hidden = true;
    var desc = document.createElement('small'); desc.className = 'drow__desc'; desc.hidden = true;
    tsel.addEventListener('change', function () {
      days[i].tour = tsel.value;
      var long = tourLong(tsel.value);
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
      var long = on ? tourLong(days[i].tour) : '';
      ds.textContent = long;
      ds.hidden = !long;
    }
  }

  function reflectAp() {
    var chips = document.querySelectorAll('[data-ap]');
    for (var i = 0; i < chips.length; i++) {
      var on = chips[i].getAttribute('data-ap') === ap;
      chips[i].classList.toggle('on', on);
      chips[i].classList.toggle('is-picked', on);
      chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function reflectCar() {
    var cl = document.querySelectorAll('[data-cls]');
    for (var m = 0; m < cl.length; m++) {
      var on = cl[m].getAttribute('data-cls') === cls;
      cl[m].classList.toggle('on', on);
      cl[m].classList.toggle('is-picked', on);
      cl[m].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  /* Travellers: same fields and same wording as the transfer form. */
  function paxFields() {
    var box = $('paxBox'); if (!box) { return; }
    box.innerHTML = '';
    for (var i = 0; i < PAX; i++) {
      var w = document.createElement('div'); w.className = 'fpax__row';
      var l1 = document.createElement('label'); l1.textContent = 'اسم المسافر ' + (i + 1) + ' (بالإنكليزي متل الجواز)';
      l1.setAttribute('for', 'nm' + i);
      var i1 = document.createElement('input'); i1.id = 'nm' + i; i1.className = 'ltr nm'; i1.value = NAMES[i] || '';
      var l2 = document.createElement('label'); l2.textContent = 'رقم جواز السفر ' + (i + 1) + ' *';
      l2.setAttribute('for', 'pp' + i);
      var i2 = document.createElement('input'); i2.id = 'pp' + i; i2.className = 'ltr pp'; i2.value = PPS[i] || '';
      var l3 = document.createElement('label'); l3.textContent = 'الجنسية ' + (i + 1) + ' (اختياري)';
      l3.setAttribute('for', 'nt' + i);
      var i3 = document.createElement('input'); i3.id = 'nt' + i; i3.className = 'ltr nt'; i3.value = NATS[i] || '';
      i3.setAttribute('placeholder', 'سوري / Syrian');
      i1.addEventListener('input', function () { collect(); upd(); });
      i2.addEventListener('input', function () { collect(); upd(); });
      i3.addEventListener('input', function () { collect(); upd(); });
      w.appendChild(l1); w.appendChild(i1); w.appendChild(l2); w.appendChild(i2); w.appendChild(l3); w.appendChild(i3);
      box.appendChild(w);
    }
    var out = document.querySelector('[data-pax-out]');
    if (out) { out.textContent = PAX; }
  }
  function collect() {
    var a = document.querySelectorAll('#paxBox .nm'), b = document.querySelectorAll('#paxBox .pp'),
        c = document.querySelectorAll('#paxBox .nt');
    var nm = [], pp = [], nt = [];
    for (var i = 0; i < a.length; i++) { nm.push(a[i].value); }
    for (var j = 0; j < b.length; j++) { pp.push(b[j].value); }
    for (var k = 0; k < c.length; k++) { nt.push(c[k].value); }
    if (nm.length) { NAMES = nm; PPS = pp; NATS = nt; }
  }

  function legLines(kind, date, time, flight, hotel) {
    var L = [];
    if (date) { L.push('*' + dmy(date) + '*'); }
    if (time) { L.push(time + ' ' + tod(time)); }
    L.push('*' + (kind === 'dep' ? 'Uğurlama' : 'Karşılama') + '*');
    if (flight) { L.push('Uçuş: ' + flight.toUpperCase()); }
    if (hotel) { L.push(kind === 'dep' ? (hotel + ' → ' + ap) : (ap + ' → ' + hotel)); }
    return L.join('\n');
  }

  function depNeeded() {
    if (!days.length) { return false; }
    var last = days[days.length - 1].type;
    return last === 'dep' || last === 'tour_dep';
  }

  /* The passport block. It lives in the page only; the guest copies it and pastes it into the
     WhatsApp chat after the message opens. Nothing sensitive is ever put in the wa.me link. */
  function ppText() {
    var rows = [];
    for (var i = 0; i < PAX; i++) {
      var n = (NAMES[i] || '').trim().toUpperCase();
      var p = (PPS[i] || '').trim().toUpperCase();
      var t3 = (NATS[i] || '').trim().toUpperCase();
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

  function upd() {
    paintPP();
    var a = $('send'); if (!a) { return; }
    var dep = depNeeded();
    if ($('depSec')) { $('depSec').hidden = !dep; }
    var allSet = days.length > 0;
    for (var i = 0; i < days.length; i++) { if (!days[i].type) { allSet = false; } }

    var namesOk = PAX > 0;
    for (var q = 0; q < PAX; q++) {
      if (!(NAMES[q] || '').trim() || !(PPS[q] || '').trim()) { namesOk = false; }
    }
    var arrOk = ap && val('aflight') && val('adate') && val('hotel');
    var depOk = !dep || (val('ddate') && val('dpick'));

    function off(txt, href) {
      a.className = 'btn btn--wa btn--block off';
      a.textContent = txt;
      a.setAttribute('href', href);
      a.setAttribute('aria-disabled', 'true');
    }
    if (!days.length) { off('اختار تاريخ الوصول والمغادرة أول', '#planner'); return; }
    if (!allSet) { off('حدّد كل الأيام أول', '#planner'); return; }
    if (!cls) { off('اختار الفئة أول', '#car'); return; }
    if (!arrOk || !namesOk || !depOk) { off('كمّل تفاصيل الوصول والمغادرة', '#details'); return; }

    var L = ['*خطة الجولات*', 'من ' + dmy(days[0].date) + ' إلى ' + dmy(days[days.length - 1].date)];
    if (days.length === 1) { L.push('(الوصول والمغادرة في نفس اليوم)'); }
    var count = 0;
    for (var j = 0; j < days.length; j++) {
      var dd = days[j];
      var line = '*' + dmy(dd.date) + '* — ' + labelOf(dd.type);
      if (needTour(dd.type)) {
        line += '\nجولة: ' + (tourLabel(dd.tour) || 'لسا ما اناختارت');
        count++;
      }
      L.push(line);
    }
    if (count) { L.push('عدد أيام الجولات: ' + count); }
    if (ap) { L.push('المطار: ' + ap); }
    L.push('عدد المسافرين: ' + PAX);
    if (cls) { L.push('الفئة: ' + cls); }

    /* Driver block: the same shape the transfer form sends, so he can forward it as is. */
    var hotel = val('hotel');
    var D = [legLines('arr', val('adate'), val('atime'), val('aflight'), hotel)];
    if (dep) { D.push(legLines('dep', val('ddate'), val('dpick'), val('dflight'), hotel)); }
    if (cls) { D.push('*' + (CLS_TR[cls] || cls) + '*'); }
    /* Travellers by name only. Passport numbers never enter the link: the guest copies the
       block below and pastes it into the chat himself. */
    var rows = [];
    for (var r = 0; r < PAX; r++) {
      var nm = (NAMES[r] || '').trim().toUpperCase();
      var nt = (NATS[r] || '').trim().toUpperCase();
      if (nm) { rows.push('- ' + nm + (nt ? ' - ' + nt : '')); }
    }
    if (rows.length) { D.push(rows.join('\n')); }
    var bags = [];
    if (BAGS.big > 0) { bags.push(BAGS.big + ' ' + BAG_TR.big); }
    if (BAGS.small > 0) { bags.push(BAGS.small + ' ' + BAG_TR.small); }
    if (BAGS.stroller > 0) { bags.push(BAGS.stroller + ' ' + BAG_TR.stroller); }
    if (BAGS.wheel > 0) { bags.push(BAGS.wheel + ' ' + BAG_TR.wheel); }
    if (bags.length) { D.push(bags.join(' ')); }
    if (val('map')) { D.push('موقع الفندق: ' + val('map')); }
    D.push('*Tahsilat :*');
    var tail = ['السعر: طلب عرض سعر', 'بيانات الجوازات: منبعتلك ياها هون بالشات من بعد هالرسالة.'];
    if (val('phone')) { tail.push('الهاتف: ' + val('phone')); }
    if (val('notes')) { tail.push('ملاحظات: ' + val('notes')); }

    a.className = 'btn btn--wa btn--block';
    a.textContent = 'أرسل الخطة على واتساب';
    a.setAttribute('href', 'https://wa.me/' + WA + '?text=' + encodeURIComponent(L.join('\n\n') + '\n\n' + D.join('\n\n') + '\n\n' + tail.join('\n')));
    a.removeAttribute('aria-disabled');

    var extra = document.querySelectorAll('a[data-wa-base]');
    for (var k = 0; k < extra.length; k++) {
      var base = extra[k].getAttribute('data-wa-base');
      var m = base;
      if (ap) { m += '\nالمطار: ' + ap; }
      m += '\nعدد المسافرين: ' + PAX;
      if (cls) { m += '\nالفئة: ' + cls; }
      extra[k].setAttribute('href', 'https://wa.me/' + WA + '?text=' + encodeURIComponent(m));
    }
  }

  document.addEventListener('input', function (e) {
    if (e.target.id === 'from' || e.target.id === 'to') { clampDates(e.target.id); buildDays(); syncDates(); return; }
    if (e.target.id === 'adate') { aTouched = true; clampDates('adate'); syncDates(); }
    if (e.target.id === 'ddate') { dTouched = true; clampDates('ddate'); syncDates(); }
    if (e.target.id === 'aflight' || e.target.id === 'adate' || e.target.id === 'atime' ||
        e.target.id === 'hotel' || e.target.id === 'map' ||
        e.target.id === 'dflight' || e.target.id === 'ddate' || e.target.id === 'dpick' ||
        e.target.id === 'phone' || e.target.id === 'notes') { upd(); }
  });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'from' || e.target.id === 'to') { clampDates(e.target.id); buildDays(); syncDates(); return; }
    if (e.target.id === 'adate') { aTouched = true; clampDates('adate'); syncDates(); }
    if (e.target.id === 'ddate') { dTouched = true; clampDates('ddate'); syncDates(); }
    if (e.target.id === 'adate' || e.target.id === 'ddate' || e.target.id === 'atime' || e.target.id === 'dpick') { upd(); }
  });
  document.addEventListener('click', function (e) {
    var apc = e.target.closest ? e.target.closest('[data-ap]') : null;
    if (apc) {
      e.preventDefault();
      var code = apc.getAttribute('data-ap');
      ap = (ap === code) ? '' : code;
      reflectAp(); upd(); return;
    }
    var bg = e.target.closest ? e.target.closest('[data-bag]') : null;
    if (bg) {
      e.preventDefault();
      var k = bg.getAttribute('data-bag');
      BAGS[k] = Math.max(0, Math.min(30, (BAGS[k] || 0) + parseInt(bg.getAttribute('data-d'), 10)));
      var out = document.querySelector('[data-bag-out="' + k + '"]');
      if (out) { out.textContent = BAGS[k]; }
      upd(); return;
    }
    var p = e.target.closest ? e.target.closest('[data-pax]') : null;
    if (p) {
      e.preventDefault();
      PAX = Math.min(20, Math.max(1, PAX + parseInt(p.getAttribute('data-pax'), 10)));
      paxFields(); upd(); return;
    }
    var q = e.target.closest ? e.target.closest('[data-cls]') : null;
    if (q) {
      e.preventDefault();
      cls = q.getAttribute('data-cls');
      reflectCar(); upd();
    }
  });
  /* Coming from the transfer form: carry the airport, the dates, the passengers and the class. */
  function carry() {
    var P;
    try { P = new URLSearchParams(window.location.search); } catch (e) { return; }
    ap = P.get('ap') || '';
    pax = P.get('pax') || '';
    if (pax) { PAX = Math.min(20, Math.max(1, parseInt(pax, 10) || 1)); }
    if (P.get('cls')) { cls = P.get('cls'); }
    if (P.get('from') && $('from')) { $('from').value = P.get('from'); }
    if (P.get('to') && $('to')) { $('to').value = P.get('to'); }
    var note = $('carryNote');
    if (note) {
      if (ap || pax || cls || P.get('from')) {
        var bits = [];
        if (ap) { bits.push('المطار ' + ap); }
        if (P.get('from')) { bits.push('الوصول ' + dmy(P.get('from'))); }
        if (P.get('to')) { bits.push('المغادرة ' + dmy(P.get('to'))); }
        if (pax) { bits.push(pax + ' مسافر'); }
        if (cls) { bits.push('الفئة ' + cls); }
        note.textContent = 'جاي من طلب الترانسفير: ' + bits.join(' · ') + '. كمّل الأيام.';
        note.hidden = false;
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var sb = $('send');
    if (sb) {
      sb.addEventListener('click', function () {
        if (sb.getAttribute('aria-disabled') !== 'true') { openPP(); }
      });
    }
    var cb = $('ppPanelCopy');
    if (cb) { cb.addEventListener('click', copyPP); }
    carry(); clampDates(); syncDates(); buildDays(); syncDates(); reflectCar(); reflectAp(); paxFields(); upd();
  });
})();
