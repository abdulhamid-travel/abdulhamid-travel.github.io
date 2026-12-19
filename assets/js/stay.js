/* أكواخ تركيا — one page per listing, on the same page design as villa-92 /
   cabin-07 / cabin-08. stay.html?id=<row id> renders a single row from
   assets/data/cabins.json: hero band with the name, the chips, the facts and the
   photo, then the specs, the two boxes and the WhatsApp request.
   Rows that carry a `u` (the hand-built pages) redirect to their own file. */
(function () {
  'use strict';
  var WA = 'https://wa.me/905392917965?text=';
  var TEL = 'tel:+905392917965';
  var TICK = '<span class="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 12.5 9.5 18 20 6.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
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

  function kindOf(r) { return r.t === 'كوخ' ? 'كوخ كامل' : 'فيلا كاملة'; }

  function bedText(r, short) {
    if (r.bd === undefined) { return '—'; }
    if (r.bd === 1) { return short ? 'غرفة' : 'غرفة نوم واحدة'; }
    if (r.bd === 2) { return short ? 'غرفتان' : 'غرفتا نوم'; }
    return r.bd + (short ? ' غرف' : ' غرف نوم');
  }

  function specs(r) {
    var L = [];
    if (r.bd !== undefined) {
      L.push(r.bd === 1 ? 'غرفة نوم' : (r.bd === 2 ? 'غرفتا نوم' : r.bd + ' غرف نوم'));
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
    L.push(kindOf(r) + ' في ' + r.ar + '.');
    if (r.bd !== undefined) { L.push(bedText(r, false) + '.'); }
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

  function fact(icon, label, value) {
    return '<div class="dp-fact"><svg aria-hidden="true"><use href="#' + icon + '"/></svg><small>' + label + '</small><b>' + value + '</b></div>';
  }

  function render(r) {
    document.title = r.a + ' — Travel in Türkiye';
    var ph = photoUrl(r);
    var sp = specs(r);
    var msg = WA + encodeURIComponent(message(r));
    var route = sp.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
    var lead = kindOf(r) + ' في ' + r.ar + (sp.length ? ' — ' + sp.join(' · ') : '') + '. معك على واتساب من أول سؤال لآخر يوم.';

    var media = ph
      ? '<div class="dp-media"><div class="pw-ph" role="img" aria-label="' + esc(r.a + ' — ' + r.ar) + '" data-photo="' + esc(ph) + '" style="background-image:url(\'' + esc(ph) + '\')"></div>' +
        '<span class="card-tag">' + esc(r.ar) + '</span></div>'
      : '<div class="dp-media"><div class="pw-ph pw-ph--none" role="img" aria-label="' + esc(r.a) + '"></div>' +
        '<span class="card-tag">' + esc(r.ar) + '</span></div>';

    var facts = '<div class="dp-facts">' +
      fact('i-cabin', 'النوع', kindOf(r)) +
      fact('i-clock', 'غرف النوم', bedText(r, true)) +
      fact('i-pool', 'المسبح', (r.pl === 1 ? 'خاص' : 'بدون') + (r.hp === 1 ? ' — مدفأ' : '')) +
      fact('i-pin', 'المنطقة', esc(r.ar)) +
      '</div>';

    var list = checks(r).map(function (t) {
      return '<li>' + TICK + '<span>' + esc(t) + '</span></li>';
    }).join('');

    var photoNote = ph
      ? 'الصور المتوفرة لهذا الخيار صورة واحدة على الموقع — باقي الصور منبعتها لك على واتساب مع السعر والتواريخ المتاحة.'
      : 'صور هذا الخيار منبعتها لك على واتساب مع السعر والتواريخ المتاحة.';

    root.innerHTML =
      '<section class="page-hero page-hero--villa" id="dpHero"><div class="container"><div class="dp-hero">' +
        '<div>' +
          '<div class="dp-head"><h1>' + esc(r.a) + '</h1><p>' + esc(lead) + '</p></div>' +
          '<div class="dp-route">' + route + '</div>' +
          facts +
        '</div>' +
        '<div>' + media + '</div>' +
      '</div></div></section>' +

      '<section class="dp-section"><div class="container">' +
        '<div class="dp-sub"><h2>المواصفات</h2></div>' +
        '<ul class="checks vc-specs">' + list + '</ul>' +
        '<p class="vc-note">' + photoNote + ' المدفأة وعدد الحمامات منأكدهم لك على واتساب مع كل خيار.</p>' +
      '</div></section>' +

      '<section class="dp-section" style="padding-top:0"><div class="container"><div class="dp-two">' +
        '<div class="dp-box"><h3><svg aria-hidden="true"><use href="#i-pin"/></svg>الموقع</h3>' +
          '<ul><li>' + TICK + '<span>' + esc(r.ar) + ' — قريبة من الأسواق والمطاعم والخدمات.</span></li></ul>' +
          '<p class="pkg-note" style="margin-top:10px">العنوان الكامل وطريقة الوصول بنبعتها على واتساب بعد تأكيد الحجز.</p>' +
        '</div>' +
        '<div class="dp-box"><h3><svg aria-hidden="true"><use href="#i-check"/></svg>الخدمات والشروط</h3>' +
          '<ul>' +
            '<li>' + TICK + '<span>' + esc(kindOf(r)) + ' — ' + esc(bedText(r, false)) + '.</span></li>' +
            '<li>' + TICK + '<span>' + (r.pl === 1 ? 'مسبح خاص' : 'بدون مسبح') + (r.hp === 1 ? ' مدفأ' : '') + (r.jc ? ' وجاكوزي داخلي' : '') + '.</span></li>' +
            '<li>' + TICK + '<span>مفهوم عائلي، والمنشأة خالية من الكحول.</span></li>' +
          '</ul>' +
        '</div>' +
      '</div></div></section>' +

      '<section class="dp-section" style="padding-top:0"><div class="container">' +
        '<div class="cta-band"><div>' +
          '<h2>بدك تحجز ' + esc(r.a) + ' أو تسأل عن تاريخ؟</h2>' +
          '<p>ابعتلنا التواريخ وعدد الأشخاص، وبنرد عليك بالصور كاملة والتوفر والسعر مكتوب قبل أي دفعة.</p>' +
        '</div><div class="cta-actions">' +
          '<a class="btn btn--wa" href="' + msg + '" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-wa"/></svg>اطلب ' + esc(r.a) + ' على واتساب</a>' +
          '<a class="btn btn--ghost" href="' + TEL + '"><svg aria-hidden="true"><use href="#i-phone"/></svg><bdi>+90 539 291 79 65</bdi></a>' +
        '</div></div>' +
        '<div class="dp-buy" style="margin-top:16px">' +
          '<div class="pkg-price"><span>السعر</span><b>حسب تاريخك</b><small>حسب الليالي وعدد الأشخاص — بيوصلك مكتوب على واتساب قبل أي دفعة</small></div>' +
          '<a class="btn btn--outline" href="' + TEL + '"><svg aria-hidden="true"><use href="#i-phone"/></svg><bdi>+90 539 291 79 65</bdi></a>' +
          '<a class="btn btn--wa" href="' + msg + '" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-wa"/></svg>اسأل عن التواريخ المتاحة</a>' +
          '<p class="pkg-note">التواريخ المتاحة بتتأكد قبل أي دفعة.</p>' +
        '</div>' +
      '</div></section>';

    var bar = document.getElementById('stayBar');
    if (bar) {
      var b = bar.querySelector('a.btn--wa');
      if (b) { b.setAttribute('href', msg); }
    }
    root.setAttribute('data-listing', r.a);
    root.setAttribute('data-id', r.id);
  }

  function missing() {
    root.innerHTML = '<section class="dp-section"><div class="container"><div class="dp-box">' +
      '<h3>الخيار غير موجود</h3>' +
      '<p class="pkg-note" style="margin:10px 0 16px">يمكن الرابط قديم أو الرقم مش صح. كل الخيارات المتوفرة موجودة على صفحة الأكواخ، وبنساعدك تختار على واتساب.</p>' +
      '<a class="btn btn--wa" href="' + WA + encodeURIComponent('مرحبًا، بدي أسأل عن خيار كوخ أو فيلا.') + '" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-wa"/></svg>اسأل على واتساب</a> ' +
      '<a class="btn btn--outline" href="cabins.html">كل الأكواخ والفلل</a>' +
      '</div></div></section>';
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
