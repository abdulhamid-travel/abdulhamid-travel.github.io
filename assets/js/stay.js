/* أكواخ تركيا — one page per listing.
   stay.html?id=<row id> renders a single row from assets/data/cabins.json:
   the photo, the specs, the region and the WhatsApp request for that exact
   property. The hand-built pages (villa-92, cabin-07, cabin-08) keep their own
   files; this page redirects to them when a row carries a `u`. */
(function () {
  'use strict';
  var WA = 'https://wa.me/905392917965?text=';
  var root = document.getElementById('stayRoot');
  if (!root) { return; }

  function q(name) {
    var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  }
  function digits(s) { return (s || '').replace(/[^\d]/g, ''); }
  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function viewText(lk) {
    if (lk === 4) { return 'إطلالة جزئية على البحيرة'; }
    if (lk === 3) { return 'إطلالة بانورامية على البحيرة'; }
    if (lk === 2) { return 'على ساحل البحيرة'; }
    if (lk === 1) { return 'إطلالة بحيرة'; }
    return 'بدون إطلالة بحيرة';
  }

  function specs(r) {
    var L = [];
    if (r.bd !== undefined) {
      L.push(r.bd === 1 ? 'غرفة نوم' : (r.bd === 2 ? 'غرفتا نوم' : (r.bd <= 10 ? r.bd + ' غرف نوم' : r.bd + ' غرفة')));
    }
    if (r.pl === 1) { L.push('مسبح خاص'); }
    else if (r.pl === 0) { L.push('بدون مسبح'); }
    if (r.hp === 1) { L.push('مسبح مدفأ'); }
    if (r.jc) { L.push('جاكوزي'); }
    if (r.lk) { L.push(viewText(r.lk)); }
    return L;
  }

  function checks(r) {
    var L = [];
    L.push((r.t === 'كوخ' ? 'كوخ كامل' : 'فيلا كاملة') + ' في ' + r.ar + '.');
    if (r.bd !== undefined) {
      L.push(r.bd === 1 ? 'غرفة نوم واحدة.' : (r.bd === 2 ? 'غرفتا نوم.' : r.bd + ' غرف نوم.'));
    }
    if (r.pl === 1) { L.push('مسبح خاص داخل المنشأة.'); }
    else if (r.pl === 0) { L.push('بدون مسبح.'); }
    if (r.hp === 1) { L.push('المسبح مدفأ.'); }
    if (r.jc) { L.push('جاكوزي داخلي.'); }
    if (r.lk) { L.push(viewText(r.lk) + '.'); }
    L.push('مفهوم عائلي، والمنشأة خالية من الكحول.');
    return L;
  }

  function message(r) {
    var L = ['مرحبًا، بدي تفاصيل ' + r.a + ' (' + r.ar + ').'];
    var s = specs(r);
    if (s.length) { L.push('المواصفات: ' + s.join('، ') + '.'); }
    L.push('بدي الصور كاملة، والتواريخ المتاحة، والسعر.');
    return L.join('\n');
  }

  function photoUrl(r) { return r.ph ? ('assets/img/' + r.ph) : ''; }

  function render(r) {
    document.title = r.a + ' — Travel in Türkiye';
    var ph = photoUrl(r);
    var hero = ph
      ? '<div class="stay-hero"><div class="pw-ph" role="img" aria-label="' + esc(r.a + ' — ' + r.ar) + '" data-photo="' + esc(ph) + '" style="background-image:url(\'' + esc(ph) + '\')"></div>' +
        '<span class="stay-hero__tag">' + esc(r.ar) + '</span>' +
        '<span class="stay-hero__n">' + esc(r.a) + '</span></div>'
      : '<div class="stay-hero"><div class="pw-ph pw-ph--none" role="img" aria-label="' + esc(r.a) + '"></div><span class="stay-hero__tag">' + esc(r.ar) + '</span></div>';

    var chips = specs(r).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');

    var facts = '<div class="stay-facts">' +
      '<div class="stay-fact"><svg aria-hidden="true"><use href="#i-cabin"/></svg><small>النوع</small><b>' + (r.t === 'كوخ' ? 'كوخ كامل' : 'فيلا كاملة') + '</b></div>' +
      '<div class="stay-fact"><svg aria-hidden="true"><use href="#i-users"/></svg><small>غرف النوم</small><b>' + (r.bd === undefined ? '—' : (r.bd === 1 ? 'غرفة' : (r.bd === 2 ? 'غرفتان' : r.bd + ' غرف'))) + '</b></div>' +
      '<div class="stay-fact"><svg aria-hidden="true"><use href="#i-pool"/></svg><small>المسبح</small><b>' + (r.pl === 1 ? 'خاص' : 'بدون') + (r.hp === 1 ? ' — مدفأ' : '') + '</b></div>' +
      '<div class="stay-fact"><svg aria-hidden="true"><use href="#i-pin"/></svg><small>المنطقة</small><b>' + esc(r.ar) + '</b></div>' +
      '</div>';

    var list = checks(r).map(function (t) {
      return '<li><span class="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M4 12.5 9.5 18 20 6.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>' + esc(t) + '</span></li>';
    }).join('');

    var msg = WA + encodeURIComponent(message(r));

    root.innerHTML = hero +
      '<div class="stay-head"><h1>' + esc(r.a) + '</h1>' +
      '<p>' + esc(r.t === 'كوخ' ? 'كوخ كامل' : 'فيلا كاملة') + ' في ' + esc(r.ar) + ' — ' + esc(specs(r).join(' · ')) + '.</p>' +
      '<ul class="stay-chips">' + chips + '</ul></div>' +
      facts +
      '<section class="stay-sec"><h2>المواصفات</h2><ul class="stay-specs">' + list + '</ul>' +
      '<p class="stay-note">' + (ph
        ? 'الصور المتوفرة لهذا الخيار صورة واحدة على الموقع — باقي الصور منبعتها لك على واتساب مع السعر والتواريخ المتاحة.'
        : 'صور هذا الخيار منبعتها لك على واتساب مع السعر والتواريخ المتاحة.') +
      ' المدفأة وعدد الحمامات منأكدهم لك على واتساب مع كل خيار.</p></section>' +
      '<section class="stay-sec"><h2>الموقع</h2><ul class="stay-specs"><li><span class="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M4 12.5 9.5 18 20 6.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>' + esc(r.ar) + ' — العنوان الكامل وطريقة الوصول بنبعتها على واتساب بعد تأكيد الحجز.</span></li></ul></section>' +
      '<section class="stay-cta"><div class="cta-band"><div>' +
      '<h2>بدك تحجز ' + esc(r.a) + ' أو تشوف باقي الصور؟</h2>' +
      '<p>ابعتلنا التواريخ وعدد الأشخاص، وبنرد عليك بالصور كاملة والتوفر والسعر مكتوب قبل أي دفعة.</p>' +
      '</div><div class="cta-actions">' +
      '<a class="btn btn--wa" href="' + msg + '" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-wa"/></svg>اطلب ' + esc(r.a) + ' على واتساب</a>' +
      '<a class="btn btn--ghost" href="tel:+905392917965"><svg aria-hidden="true"><use href="#i-phone"/></svg><bdi>+90 539 291 79 65</bdi></a>' +
      '</div></div></section>' +
      '<section class="stay-sec"><a class="btn btn--outline btn--block" href="cabins.html"><svg aria-hidden="true"><use href="#i-arrow"/></svg>رجوع إلى كل الأكواخ والفلل</a></section>';

    root.setAttribute('data-listing', r.a);
    root.setAttribute('data-id', r.id);
  }

  function missing() {
    root.innerHTML = '<div class="stay-missing"><h1>الخيار غير موجود</h1>' +
      '<p>يمكن الرابط قديم أو الرقم مش صح. كل الخيارات المتوفرة موجودة على صفحة الأكواخ، وبنساعدك تختار على واتساب.</p>' +
      '<a class="btn btn--wa" href="' + WA + encodeURIComponent('مرحبًا، بدي أسأل عن خيار كوخ أو فيلا.') + '" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-wa"/></svg>اسأل على واتساب</a> ' +
      '<a class="btn btn--outline" href="cabins.html">كل الأكواخ والفلل</a></div>';
  }

  function find(DATA, key) {
    if (!key) { return null; }
    var i, k = digits(key);
    for (i = 0; i < DATA.length; i++) { if (String(DATA[i].id) === String(key)) { return DATA[i]; } }
    if (k) {
      for (i = 0; i < DATA.length; i++) { if (digits(DATA[i].a) === k) { return DATA[i]; } }
    }
    return null;
  }

  var key = q('id');
  fetch('assets/data/cabins.json', { cache: 'no-cache' })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (DATA) {
      if (!DATA || !DATA.length) { missing(); return; }
      var row = find(DATA, key);
      if (!row) { missing(); return; }
      if (row.u) { location.replace(row.u); return; }
      render(row);
    })
    .catch(function () { missing(); });
})();
