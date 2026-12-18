/* Travel in Türkiye · ABDULHAMID — shared photo & video protection.
   One script for the whole site: loaded on every page, not repeated per page. */
(function () {
  'use strict';
  if (window.pwProtectOn) { return; }
  window.pwProtectOn = true;

  var FIELD = 'input,textarea,select,[contenteditable],[contenteditable="true"]';

  function inField(t) {
    try { return !!(t && t.closest && t.closest(FIELD)); } catch (e) { return false; }
  }

  /* 1. No right-click / long-press menu and no drag-to-save anywhere.
     Typing fields keep their own menu, so pasting a booking detail still works. */
  document.addEventListener('contextmenu', function (e) {
    if (inField(e.target)) { return; }
    e.preventDefault();
    return false;
  }, false);

  document.addEventListener('dragstart', function (e) {
    e.preventDefault();
    return false;
  }, false);

  document.addEventListener('selectstart', function (e) {
    if (inField(e.target)) { return; }
    var t = e.target;
    if (t && t.closest && t.closest('.pw-ph,.vc-ph,figure,.card-media,.pkg-media,.dp-media,.hero__media,.lb')) {
      e.preventDefault();
    }
  }, false);

  /* 2. Videos: no download, no speed menu, no picture-in-picture. */
  function hardenVideo(v) {
    if (!v || v.getAttribute('data-pw') === '1') { return; }
    v.setAttribute('data-pw', '1');
    var list = (v.getAttribute('controlslist') || '').split(/\s+/).filter(Boolean);
    if (list.indexOf('nodownload') < 0) { list.push('nodownload'); }
    if (list.indexOf('noplaybackrate') < 0) { list.push('noplaybackrate'); }
    v.setAttribute('controlslist', list.join(' '));
    v.setAttribute('disablepictureinpicture', '');
    try { v.disablePictureInPicture = true; } catch (e) {}
    if (!v.hasAttribute('playsinline')) { v.setAttribute('playsinline', ''); }
    v.addEventListener('contextmenu', function (e) { e.preventDefault(); }, false);
  }

  /* 3. Safety net: a photo that still arrives as an <img> becomes the same
     background-image box as the rest of the site, so nothing stays pickable. */
  function hardenImg(img) {
    if (!img || img.getAttribute('data-pw') === '1') { return; }
    img.setAttribute('data-pw', '1');
    img.setAttribute('draggable', 'false');
    if (img.closest && img.closest('.lb')) { img.classList.add('pw-img'); return; }
    var src = img.getAttribute('src');
    if (!src) { return; }
    var box = document.createElement('div');
    box.className = 'pw-ph ' + (img.className || '');
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', img.getAttribute('alt') || '');
    box.setAttribute('data-photo', src);
    var w = parseInt(img.getAttribute('width'), 10);
    var h = parseInt(img.getAttribute('height'), 10);
    if (w > 0 && h > 0) { box.style.aspectRatio = w + ' / ' + h; }
    box.style.backgroundImage = 'url("' + src.replace(/"/g, '%22') + '")';
    if (img.parentNode) { img.parentNode.replaceChild(box, img); }
  }

  function scan(root) {
    var r = root || document;
    if (!r.querySelectorAll) { return; }
    var imgs = r.querySelectorAll('img'), vids = r.querySelectorAll('video'), i;
    for (i = 0; i < imgs.length; i++) { hardenImg(imgs[i]); }
    for (i = 0; i < vids.length; i++) { hardenVideo(vids[i]); }
  }

  function boot() {
    scan(document);
    if (window.MutationObserver) {
      var mo = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var added = muts[i].addedNodes || [];
          for (var j = 0; j < added.length; j++) {
            var n = added[j];
            if (n.nodeType !== 1) { continue; }
            if (n.tagName === 'IMG') { hardenImg(n); }
            else if (n.tagName === 'VIDEO') { hardenVideo(n); }
            else { scan(n); }
          }
        }
      });
      mo.observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
