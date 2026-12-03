(function () {
  // Press popups
  document.querySelectorAll('[data-open]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var d = document.getElementById(btn.getAttribute('data-open'));
      if (d && d.showModal) { d.showModal(); d.querySelector('.reader-scroll').scrollTop = 0; }
    });
  });
  document.querySelectorAll('dialog.reader').forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
  });

  // Lightbox for the mosaic
  var lb = document.getElementById('lightbox');
  var tiles = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
  var cur = 0;
  function fillLb(i) {
    cur = (i + tiles.length) % tiles.length;
    var t = tiles[cur], im = t.querySelector('img');
    var big = document.getElementById('lb-img');
    big.src = im.currentSrc || im.src; big.alt = im.alt;
    document.getElementById('lb-title').textContent = t.querySelector('.tile-title').textContent;
    document.getElementById('lb-text').textContent = t.getAttribute('data-text') || '';
  }
  if (lb && lb.showModal) {
    tiles.forEach(function (t, i) { t.addEventListener('click', function () { fillLb(i); lb.showModal(); }); });
    lb.addEventListener('click', function (e) {
      if (e.target === lb) { lb.close(); return; }
      var nav = e.target.closest('[data-lb]');
      if (nav) fillLb(cur + (nav.getAttribute('data-lb') === 'next' ? 1 : -1));
      if (e.target.closest('[data-close]')) lb.close();
    });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') fillLb(cur + 1);
      if (e.key === 'ArrowLeft') fillLb(cur - 1);
    });
  }

  // Close mobile nav on link click
  var toggle = document.getElementById('nav-toggle');
  document.querySelectorAll('.site-nav a').forEach(function (a) {
    a.addEventListener('click', function () { if (toggle) toggle.checked = false; });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && toggle && toggle.checked) { toggle.checked = false; toggle.focus(); }
  });

  // Process timeline: fill line and dot follow the scroll, steps light up when reached
  var proc = document.querySelector('[data-process]');
  if (proc) {
    var pTrack = proc.querySelector('.process-track');
    var pSteps = Array.prototype.slice.call(proc.querySelectorAll('.process-step'));
    var pIcons = pSteps.map(function (s) { return s.querySelector('.process-icon'); });
    var pNarrow = window.matchMedia('(max-width: 50rem)');
    var pQueued = false;
    proc.classList.add('is-live');
    var pLayout = function () {
      var w = proc.getBoundingClientRect();
      var a = pIcons[0].getBoundingClientRect();
      var b = pIcons[pIcons.length - 1].getBoundingClientRect();
      var s = pTrack.style;
      if (pNarrow.matches) {
        s.left = (a.left + a.width / 2 - w.left) + 'px';
        s.top = (a.top + a.height / 2 - w.top) + 'px';
        s.height = (b.top - a.top) + 'px';
        s.width = '';
      } else {
        s.left = (a.left + a.width / 2 - w.left) + 'px';
        s.top = (a.top + a.height / 2 - w.top - 1) + 'px';
        s.width = (b.left - a.left) + 'px';
        s.height = '';
      }
    };
    var pUpdate = function () {
      pQueued = false;
      var vh = window.innerHeight;
      var t = pTrack.getBoundingClientRect();
      var w = proc.getBoundingClientRect();
      var vert = pNarrow.matches;
      var len = vert ? t.height : t.width;
      var p = vert ? (vh / 2 - t.top) / len : (vh * 0.75 - w.top) / (vh * 0.35 + w.height);
      p = Math.min(1, Math.max(0, p));
      pTrack.style.setProperty('--p', p.toFixed(4));
      var dot = p * len;
      var over = false;
      pSteps.forEach(function (step, i) {
        var r = pIcons[i].getBoundingClientRect();
        var rad = (vert ? r.height : r.width) / 2;
        var mid = vert ? r.top + r.height / 2 - t.top : r.left + r.width / 2 - t.left;
        if (Math.abs(dot - mid) <= rad) over = true;
        step.classList.toggle('is-active', dot >= mid - rad - 24);
      });
      pTrack.classList.toggle('is-over', over);
    };
    var pQueue = function () { if (!pQueued) { pQueued = true; requestAnimationFrame(pUpdate); } };
    var pRelayout = function () { pLayout(); pUpdate(); };
    window.addEventListener('scroll', pQueue, { passive: true });
    window.addEventListener('resize', pRelayout);
    window.addEventListener('load', pRelayout);
    if (pNarrow.addEventListener) pNarrow.addEventListener('change', pRelayout);
    pRelayout();
  }

  // Buttons for the horizontal scrollers
  document.querySelectorAll('.scroll-nav').forEach(function (nav) {
    var sc = nav.previousElementSibling;
    if (!sc) return;
    var btns = nav.querySelectorAll('[data-scroll]');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    function state() {
      var max = sc.scrollWidth - sc.clientWidth - 2;
      btns[0].disabled = sc.scrollLeft <= 2;
      btns[1].disabled = sc.scrollLeft >= max;
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var first = sc.children[0];
        var gap = parseFloat(getComputedStyle(sc).columnGap) || 0;
        var step = first.getBoundingClientRect().width + gap;
        sc.scrollBy({ left: step * Number(b.getAttribute('data-scroll')), behavior: reduce.matches ? 'auto' : 'smooth' });
      });
    });
    sc.addEventListener('scroll', state, { passive: true });
    window.addEventListener('resize', state);
    state();
  });

  // Two step form
  var form = document.querySelector('form[data-steps]');
  if (!form) return;
  form.classList.add('has-steps');
  var steps = form.querySelectorAll('.form-step');
  var bars = form.querySelectorAll('.form-progress span');
  var done = form.querySelector('.form-done');
  function show(n) {
    steps.forEach(function (s, i) { s.hidden = i !== n; });
    bars.forEach(function (b, i) { b.classList.toggle('is-on', i <= n); });
  }
  function valid(scope) {
    var ok = true, first = null;
    scope.querySelectorAll('[required]').forEach(function (f) {
      var good = f.type === 'checkbox' ? f.checked : f.checkValidity() && f.value.trim() !== '';
      f.setAttribute('aria-invalid', good ? 'false' : 'true');
      var wrap = f.closest('.flex-column, .check');
      if (wrap) wrap.classList.toggle('has-error', !good);
      if (!good) { ok = false; if (!first) first = f; }
    });
    if (first) first.focus();
    return ok;
  }
  form.addEventListener('input', function (e) {
    if (e.target.getAttribute('aria-invalid') === 'true') {
      e.target.setAttribute('aria-invalid', 'false');
      var w = e.target.closest('.flex-column, .check'); if (w) w.classList.remove('has-error');
    }
  });
  form.querySelector('[data-next]').addEventListener('click', function () {
    if (valid(steps[0])) { show(1); steps[1].querySelector('select,input,textarea').focus(); }
  });
  form.querySelector('[data-prev]').addEventListener('click', function () { show(0); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!valid(steps[1])) return;
    var btn = form.querySelector('[type=submit]'); btn.disabled = true;
    steps.forEach(function (s) { s.hidden = true; });
    form.querySelector('.form-progress').hidden = true;
    done.hidden = false; done.setAttribute('tabindex', '-1'); done.focus();
  });
  show(0);
})();
