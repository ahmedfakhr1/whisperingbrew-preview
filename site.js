(function () {
  'use strict';
  var d = document, root = d.documentElement;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || d).querySelectorAll(s)); }
  var hasIO = 'IntersectionObserver' in window;

  /* lazy images are warmed shortly after load so scrolling never meets an empty frame */
  addEventListener('load', function () {
    setTimeout(function () { $$('img[loading="lazy"]').forEach(function (i) { i.loading = 'eager'; }); }, 1200);
  });

  /* drawer (phones and tablets) */
  var mb = $('.menu-btn'), dr = $('#drawer');
  function drawer(open) {
    if (!mb || !dr) return;
    dr.classList.toggle('open', open);
    if (open) dr.removeAttribute('inert'); else dr.setAttribute('inert', '');
    mb.setAttribute('aria-expanded', open ? 'true' : 'false');
    mb.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    root.classList.toggle('lock', open);
  }
  if (mb && dr) {
    mb.addEventListener('click', function () { drawer(!dr.classList.contains('open')); });
    $$('a', dr).forEach(function (a) { a.addEventListener('click', function () { drawer(false); }); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dr.classList.contains('open')) { drawer(false); mb.focus(); } });
    matchMedia('(min-width: 900px)').addEventListener('change', function (m) { if (m.matches) drawer(false); });
  }

  /* the one AR button: opens the pop-up */
  var ar = $('.ar'), dlg = $('#ar-dialog');
  if (ar && dlg) {
    ar.addEventListener('click', function () {
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }

  /* home: the header wordmark appears once the hero wordmark has scrolled away */
  var hero = $('.hero h1');
  if (hero && hasIO && d.body.classList.contains('home')) {
    new IntersectionObserver(function (es) {
      d.body.classList.toggle('scrolled', !es[0].isIntersecting && es[0].boundingClientRect.top < 0);
    }, { rootMargin: '-60px 0px 0px 0px' }).observe(hero);
  }

  /* phone bottom bar: hides on scroll down, over the table form and over the footer */
  var bar = $('.bar');
  if (bar) {
    var last = scrollY, down = false, inForm = false, inFoot = false, queued = false;
    var apply = function () { bar.classList.toggle('hide', down || inForm || inFoot); };
    var onScroll = function () {
      queued = false;
      var y = scrollY, dy = y - last;
      if (y < 80) down = false; else if (dy > 8) down = true; else if (dy < -8) down = false;
      if (Math.abs(dy) > 8 || y < 80) last = y;
      apply();
    };
    addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
    if (hasIO) {
      var watch = function (el, set) { if (el) new IntersectionObserver(function (es) { set(es[0].isIntersecting); apply(); }).observe(el); };
      watch($('#footer'), function (v) { inFoot = v; });
      watch($('#table'), function (v) { inForm = v; });
    }
  }

  /* menu page: chips follow the section in view */
  var chips = $$('.chips a');
  if (chips.length && hasIO) {
    var strip = $('.chips'), byId = {};
    chips.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var setOn = function (id) {
      chips.forEach(function (a) {
        var on = a === byId[id];
        a.classList.toggle('on', on);
        if (on) { a.setAttribute('aria-current', 'true'); strip.scrollTo({ left: a.offsetLeft - (strip.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' }); } else a.removeAttribute('aria-current');
      });
    };
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) setOn(e.target.id); });
    }, { rootMargin: '-' + (parseFloat(getComputedStyle(root).getPropertyValue('--hh')) + 100) + 'px 0px -60% 0px' });
    chips.forEach(function (a) { var s = $(a.getAttribute('href')); if (s) spy.observe(s); });
    chips.forEach(function (a) { a.addEventListener('click', function () { setOn(a.getAttribute('href').slice(1)); }); });
    setOn(chips[0].getAttribute('href').slice(1));
  }

  /* save us a table: validates, then shows the details to read out, with Call and WhatsApp */
  var form = $('#table-form');
  if (form) {
    var sum = $('#table-summary'), list = $('#sum-list'), dateEl = $('#tf-date');
    var msgs = { name: 'Please add your name.', date: 'Please choose a date from today.', time: 'Please choose a time.' };
    var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    dateEl.min = today.toISOString().slice(0, 10);
    function check(k) {
      var el = $('#tf-' + k), err = $('#tf-' + k + '-err'), bad = !el.value.trim();
      if (k === 'date' && el.value && el.min && el.value < el.min) bad = true;
      el.setAttribute('aria-invalid', bad ? 'true' : 'false');
      err.textContent = bad ? msgs[k] : ''; err.hidden = !bad;
      return !bad;
    }
    ['name', 'date', 'time'].forEach(function (k) { $('#tf-' + k).addEventListener('blur', function () { if (this.value || this.getAttribute('aria-invalid')) check(k); }); });
    function fmtDate(v) { var p = v.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); }
    function fmtTime(v) { var p = v.split(':'), h = +p[0], ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return h + ':' + p[1] + ' ' + ap; }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true, first = null;
      ['name', 'date', 'time'].forEach(function (k) { if (!check(k)) { ok = false; if (!first) first = $('#tf-' + k); } });
      if (!ok) { first.focus(); return; }
      var v = { Name: $('#tf-name').value.trim(), Date: fmtDate(dateEl.value), Time: fmtTime($('#tf-time').value), Guests: $('#tf-guests').value, Note: $('#tf-note').value.trim() };
      list.textContent = '';
      var text = 'Hello Whispering Brew, I would like to save a table.';
      Object.keys(v).forEach(function (k) {
        if (!v[k]) return;
        var dt = d.createElement('dt'), dd = d.createElement('dd'); dt.textContent = k; dd.textContent = v[k]; list.appendChild(dt); list.appendChild(dd);
        text += ' ' + k + ': ' + v[k] + '.';
      });
      $('#sum-wa').href = 'https://wa.me/201107582444?text=' + encodeURIComponent(text);
      form.hidden = true; sum.hidden = false; sum.focus();
    });
    $('#sum-edit').addEventListener('click', function () { sum.hidden = true; form.hidden = false; $('#tf-name').focus(); });
  }

  /* footer signature: writes itself on hover, or when it scrolls into view on touch screens */
  (function () { var a = document.querySelector('a.sig'); if (!a) return; function play() { a.classList.remove('on'); void a.getBoundingClientRect(); a.classList.add('on') } a.addEventListener('mouseenter', function () { if (!a.classList.contains('on')) play() }); if (!matchMedia('(hover: none)').matches || !('IntersectionObserver' in window)) return; var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); setTimeout(play, 400) } }, { threshold: .9 }); io.observe(a) })();
})();
