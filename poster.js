/* poster depth: the giant word and the product drift apart a little as each poster passes (transform only) */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var els = [].slice.call(document.querySelectorAll('.pst, .tile'));
  if (!els.length) return;
  var live = [], q = false;
  function tick() {
    q = false;
    var vh = innerHeight;
    live.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var p = ((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2);
      el.style.setProperty('--p', Math.max(-1, Math.min(1, p)).toFixed(3));
    });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var i = live.indexOf(e.target);
        if (e.isIntersecting && i < 0) live.push(e.target);
        else if (!e.isIntersecting && i >= 0) live.splice(i, 1);
      });
      tick();
    });
    els.forEach(function (el) { io.observe(el); });
  } else live = els;
  addEventListener('scroll', function () { if (!q) { q = true; requestAnimationFrame(tick); } }, { passive: true });
  addEventListener('resize', tick);
})();
