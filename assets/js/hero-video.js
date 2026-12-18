/* page header video: play the place's own footage, wide on desktop and tall on phones.
   Reduced-motion visitors keep the still poster and download nothing. */
(function () {
  var v = document.querySelector('video.ph-video');
  if (!v) return;
  var tall = window.matchMedia('(max-width:760px)').matches;
  var poster = tall ? v.getAttribute('data-poster-tall') : v.getAttribute('data-poster-wide');
  if (poster) v.setAttribute('poster', poster);
  if (window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  var src = tall ? v.getAttribute('data-tall') : v.getAttribute('data-wide');
  if (!src) return;
  v.setAttribute('src', src);
  var p = v.play();
  if (p && p.catch) p.catch(function () {});
})();
