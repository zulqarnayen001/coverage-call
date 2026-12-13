/* The side effect on the coverage call: one script for the hub, the lesson, the plan and the storyboard.
   Lazy practice frames, full screen, status lines from the frames' messages, the warm-up, the checklist,
   the done list and the step nav. Pictures that haven't arrived yet fall back to their placeholder. */
(function () {
  'use strict';
  var byId = function (id) { return document.getElementById(id); };
  var all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- pictures: a missing file shows the designed placeholder behind it, not a broken image ---------- */
  all('img').forEach(function (img) {
    var miss = function () { img.classList.add('missing'); };
    if (img.complete && img.naturalWidth === 0 && img.currentSrc) miss();
    img.addEventListener('error', miss);
    img.addEventListener('load', function () { img.classList.remove('missing'); });
  });

  /* ---------- frames load when they come near the screen ---------- */
  var frames = all('iframe[data-src]');
  function load(f) { if (f && !f.getAttribute('src')) f.setAttribute('src', f.getAttribute('data-src')); }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { load(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '600px 0px' });
    frames.forEach(function (f) { io.observe(f); });
  } else {
    frames.forEach(load);
  }

  /* ---------- full screen: the frame's box goes full screen; if the browser can't, open it in a new tab ---------- */
  all('[data-fs]').forEach(function (b) {
    b.addEventListener('click', function () {
      var box = byId(b.getAttribute('data-fs'));
      if (!box) return;
      var f = box.querySelector('iframe');
      load(f);
      var open = function () { window.open(f.getAttribute('data-src'), '_blank', 'noopener'); };
      var req = box.requestFullscreen || box.webkitRequestFullscreen;
      if (req) {
        try { var p = req.call(box); if (p && p.catch) p.catch(open); } catch (e) { open(); }
      } else { open(); }
      setTimeout(function () { try { f.focus(); } catch (e) { /* frame not ready */ } }, 150);
    });
  });

  /* ---------- progress, kept for this visit ---------- */
  var KEY_DONE = 'psaLessonDone';
  var state = { watch: false, 'try': false, 'do': false, score: null };
  try { var saved = JSON.parse(sessionStorage.getItem(KEY_DONE) || '{}'); ['watch', 'try', 'do', 'score'].forEach(function (k) { if (k in saved) state[k] = saved[k]; }); } catch (e) { /* storage blocked */ }
  function saveState() { try { sessionStorage.setItem(KEY_DONE, JSON.stringify(state)); } catch (e) { /* storage blocked */ } }

  function setStatus(id, text, ok) {
    var s = byId(id);
    if (!s || s.textContent === text) return;
    s.textContent = text;
    s.className = 'status' + (ok ? ' ok' : '');
  }
  function scoreLine(n) { return 'Your score: ' + n + ' of 100.'; }

  /* ---------- messages from the practice frames ----------
     Accepts {film:'ended'}, {mode:'watch', ended:true}, {mode:'try', started|done}, {mode:'do', done, score} and
     {mode:'live', done}, with or without a source tag, but only from one of this page's own frames. */
  var frameFor = { watch: 'simWatch', 'try': 'simTry', 'do': 'simDo', live: 'simLive' };
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || typeof d !== 'object') return;
    var mode = d.mode || (d.film ? 'watch' : null);
    if (!mode || !frameFor[mode]) return;
    var f = byId(frameFor[mode]);
    if (!f || !e.source || !f.contentWindow || e.source !== f.contentWindow) return;
    if (mode === 'watch') {
      if (d.film === 'ended' || d.ended || d.done) { state.watch = true; setStatus('stWatch', 'Film finished. Carry on below when you\'re ready.', true); }
    } else if (mode === 'try') {
      if (d.done) { state['try'] = true; setStatus('stTry', 'Practice finished. Carry on below.', true); }
      else if (d.started && !state['try']) setStatus('stTry', 'Practice started.', false);
    } else if (mode === 'do') {
      if (d.done) {
        var n = Number(d.score);
        state['do'] = true;
        if (isFinite(n)) state.score = Math.round(n);
        setStatus('stDo', scoreLine(state.score === null ? 0 : state.score), true);
      }
    } else if (mode === 'live') {
      if (d.done) setStatus('stLive', 'You\'ve seen the whole pattern. You can run it again inside the frame.', true);
    }
    if (isLesson) { saveState(); drawDone(); }
  });

  var isLesson = !!byId('done');
  if (!isLesson) return;

  /* ---------- one section at a time: Continue reveals the next one and is never locked ----------
     The step bar and deep links (#try and so on) jump anywhere and show everything up to that point. */
  var ORDER = ['start', 'watch', 'try', 'do', 'shift', 'end'];
  var NEXT_LABEL = { start: 'Continue to the film', watch: 'Continue to Try it', 'try': 'Continue to On your own', 'do': 'Continue to On your shift', shift: 'Finish the lesson' };
  var KEY_REV = 'psaReveal';
  var shown = 0;
  try { shown = Math.max(0, Math.min(ORDER.length - 1, parseInt(sessionStorage.getItem(KEY_REV) || '0', 10) || 0)); } catch (e) { shown = 0; }
  var hashAt = ORDER.indexOf((location.hash || '').slice(1));
  if (hashAt > shown) shown = hashAt;
  function reveal(upTo) {
    if (upTo > shown) shown = upTo;
    ORDER.forEach(function (id, i) {
      var sec = byId(id);
      if (sec) sec.hidden = i > shown;
      var c = byId('cont-' + id);
      if (c) c.hidden = i < shown;
    });
    try { sessionStorage.setItem(KEY_REV, String(shown)); } catch (e) { /* storage blocked */ }
  }
  ORDER.slice(0, -1).forEach(function (id, i) {
    var sec = byId(id);
    if (!sec) return;
    var cols = sec.querySelectorAll(':scope > .col');
    var host = cols.length ? cols[cols.length - 1] : sec;
    var wrap = document.createElement('div');
    wrap.className = 'cont'; wrap.id = 'cont-' + id;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn ghost';
    b.innerHTML = NEXT_LABEL[id] + ' <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12l7 7 7-7"/></svg>';
    b.addEventListener('click', function () {
      reveal(i + 1);
      var nxt = byId(ORDER[i + 1]);
      if (!nxt) return;
      nxt.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      var h = nxt.querySelector('h2');
      if (h) setTimeout(function () { h.focus({ preventScroll: true }); }, reduce ? 0 : 450);
    });
    wrap.appendChild(b);
    host.appendChild(wrap);
  });
  all('.steps a').forEach(function (a) {
    a.addEventListener('click', function () { var at = ORDER.indexOf(a.getAttribute('href').slice(1)); if (at >= 0) reveal(at); });
  });
  window.addEventListener('hashchange', function () { var at = ORDER.indexOf((location.hash || '').slice(1)); if (at >= 0) reveal(at); });
  reveal(shown);

  /* ---------- the warm-up shows one statement at a time, with Previous and Next (never locked) ---------- */
  (function () {
    var items = all('.wu > li');
    if (items.length < 2) return;
    var at = 0;
    var nav = document.createElement('div'); nav.className = 'wu-nav';
    var prev = document.createElement('button'); prev.type = 'button'; prev.className = 'btn ghost sm'; prev.textContent = 'Previous';
    var count = document.createElement('span'); count.className = 'wu-count'; count.setAttribute('aria-live', 'polite');
    var next = document.createElement('button'); next.type = 'button'; next.className = 'btn ghost sm'; next.textContent = 'Next';
    nav.appendChild(prev); nav.appendChild(count); nav.appendChild(next);
    items[0].parentNode.parentNode.insertBefore(nav, items[0].parentNode.nextSibling);
    function draw() {
      items.forEach(function (li, i) { li.hidden = i !== at; });
      count.textContent = 'Statement ' + (at + 1) + ' of ' + items.length;
      prev.disabled = at === 0;
      next.disabled = at === items.length - 1;
    }
    prev.addEventListener('click', function () { if (at > 0) { at--; draw(); } });
    next.addEventListener('click', function () { if (at < items.length - 1) { at++; draw(); } });
    items.forEach(function (li) {
      all('button[data-a]', li).forEach(function (b) {
        b.addEventListener('click', function () { if (at < items.length - 1) next.classList.add('pulse'); });
      });
    });
    next.addEventListener('click', function () { next.classList.remove('pulse'); });
    draw();
  })();

  /* ---------- before you start: three statements, the answer shows after each choice, no score ---------- */
  all('.wu > li').forEach(function (li) {
    var ok = li.getAttribute('data-ok'), ans = li.querySelector('.ans');
    var btns = all('button[data-a]', li);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var pick = b.getAttribute('data-a');
        btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        var same = pick === ok;
        ans.className = 'ans' + (same ? '' : ' diff');
        ans.innerHTML = '';
        var mk = document.createElement('span'); mk.className = 'mk'; mk.textContent = same ? '✓ That\'s right' : 'Not quite';
        var a = document.createElement('b'); a.textContent = ans.getAttribute('data-ans');
        ans.appendChild(mk); ans.appendChild(a); ans.appendChild(document.createTextNode(' ' + ans.getAttribute('data-why')));
      });
    });
  });

  /* ---------- the two-week checklist, remembered on this device ---------- */
  var KEY = 'psaShiftChecklist';
  var boxes = all('#checklist input[type="checkbox"]');
  var ticked = {};
  try { ticked = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { ticked = {}; }
  boxes.forEach(function (b) {
    b.checked = !!ticked[b.value];
    b.addEventListener('change', function () {
      ticked[b.value] = b.checked;
      try { localStorage.setItem(KEY, JSON.stringify(ticked)); } catch (e) { /* storage blocked */ }
      drawDone();
    });
  });

  var pl = byId('printList');
  if (pl) pl.addEventListener('click', function () {
    var root = document.documentElement;
    root.classList.add('print-list');
    var off = function () { root.classList.remove('print-list'); window.removeEventListener('afterprint', off); };
    window.addEventListener('afterprint', off);
    window.print();
    setTimeout(off, 1500);
  });

  /* ---------- the done list, the end paragraph and the step nav ---------- */
  var links = all('.steps a');
  function drawDone() {
    all('#done li').forEach(function (li) {
      var on = !!state[li.getAttribute('data-k')];
      li.classList.toggle('ok', on);
      var st = li.querySelector('.st');
      if (st) st.textContent = on ? ' · done' : ' · not yet';
    });
    var allDone = state.watch && state['try'] && state['do'];
    var p = byId('endP');
    var txt = allDone
      ? 'You\'ve watched the film and finished both practices. You\'re ready for your first calls.'
      : 'Once you\'ve watched the film and finished both practices, you\'re ready for your first calls.';
    if (p && p.textContent !== txt) p.textContent = txt;
    var ok = { watch: state.watch, 'try': state['try'], 'do': state['do'], shift: boxes.length && boxes.every(function (b) { return b.checked; }) };
    links.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      a.classList.toggle('ok', !!ok[id]);
      var sr = a.querySelector('.sr');
      if (!sr) { sr = document.createElement('span'); sr.className = 'sr'; a.appendChild(sr); }
      sr.textContent = ok[id] ? ' (done)' : '';
    });
  }
  if (state.watch) setStatus('stWatch', 'Film finished. Carry on below when you\'re ready.', true);
  if (state['try']) setStatus('stTry', 'Practice finished. Carry on below.', true);
  if (state['do']) setStatus('stDo', scoreLine(state.score === null ? 0 : state.score), true);
  drawDone();

  /* the step nav shows where you are, and moving with it puts focus on the section heading */
  if ('IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) {
          if (a.getAttribute('href') === '#' + e.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    ['start', 'watch', 'try', 'do', 'shift', 'end'].forEach(function (id) { var s = byId(id); if (s) so.observe(s); });
  }
  links.forEach(function (a) {
    a.addEventListener('click', function () {
      var h = document.querySelector(a.getAttribute('href') + ' h2');
      if (h) setTimeout(function () { h.focus({ preventScroll: true }); }, reduce ? 0 : 450);
    });
  });
})();
