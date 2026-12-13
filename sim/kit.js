/* Shared pieces for the four modes: URL flags, fit-to-frame stage, stage coordinates, the one-clip-at-a-time voice,
   overlays with focus handling, postMessage to the parent page, full screen, and the QA helpers (?qa=1). */
(function () {
  'use strict';
  const q = new URLSearchParams(location.search);
  const m0 = q.get('mode');
  const MODE = ['watch', 'live', 'try', 'do'].includes(m0) ? m0 : 'try';
  const MUTE = q.get('mute') === '1', FAST = q.get('fast') === '1', QAON = q.get('qa') === '1';
  const SPEED = FAST ? 8 : 1, EMBED = window.parent !== window;
  const VO = window.VO || {}, ART = window.ART || {};
  const W = 1350, MINH = 600, MAXH = 820;
  const $ = (s, r) => (r || document).querySelector(s);
  const stage = $('#stage'), hud = $('#hud');
  const RM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  if (window.App) window.App.cfg.speed = SPEED;
  function el(cls, html, tag) { const e = document.createElement(tag || 'div'); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
  const IC = {
    on: svg('M3 9v6h4l5 4V5L7 9H3zm13.500 3a4.500 4.500 0 0 0-2.500-4v8a4.500 4.500 0 0 0 2.500-4zM14 3.200v2.100a7 7 0 0 1 0 13.400v2.100a9 9 0 0 0 0-17.600z'),
    off: svg('M3 9v6h4l5 4V5L7 9H3zm13.600-.700-1.400 1.400 2.300 2.300-2.300 2.300 1.400 1.400 2.300-2.300 2.300 2.300 1.400-1.400-2.300-2.300 2.300-2.300-1.400-1.400-2.300 2.300z'),
    replay: svg('M12 5V1.500L7 6l5 4.500V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z'),
    left: svg('M10 5l1.400 1.400L6.800 11H21v2H6.800l4.600 4.600L10 19l-7-7z'),
    down: svg('M19 10l-1.400-1.400L13 13.200V3h-2v10.200L6.400 8.600 5 10l7 7z'),
    play: svg('M8 5v14l11-7z'), pause: svg('M6 5h4v14H6zm8 0h4v14h-4z'),
    prev: svg('M6 6h2v12H6zm3.500 6L18 18V6z'), next: svg('M16 6h2v12h-2zM6 18l8.500-6L6 6z'),
    cc: svg('M19 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm-8 7H9.500v-.500h-2v3h2V13H11v1a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1zm7 0h-1.500v-.500h-2v3h2V13H18v1a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1z'),
    full: svg('M5 5h5v2H7v3H5zm9 0h5v5h-2V7h-3zM5 14h2v3h3v2H5zm12 3v-3h2v5h-5v-2z')
  };
  const words = (s) => String(s || '').split(/\s+/).filter(Boolean).length;
  const textSecs = (s) => Math.max(2.2, words(s) * 0.38);

  /* ---------- the stage: 1350 wide, as tall as the frame allows (600 to 820), scaled to fit ---------- */
  let stageH = 760;
  function fit() {
    const f = $('#fit'), vw = f.clientWidth, vh = f.clientHeight;
    const k = Math.min(vw / W, vh / MINH), H = Math.max(MINH, Math.min(MAXH, vh / k));
    stageH = Math.round(H);
    stage.style.width = W + 'px'; stage.style.height = stageH + 'px'; stage.style.transform = `scale(${k}) translate(-50%, -50%)`;
    stage.classList.toggle('short', stageH < 700);
  }
  const scale = () => stage.getBoundingClientRect().width / W;
  function rectOf(e) { const r = e.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = scale(); return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k }; }

  /* ---------- voice: one clip at a time, never queued; the text is always on screen; clips play only if listed in audio/manifest.js.
     say() returns a promise that settles when the clip ends, is cut off, or (with o.wait and no clip) after the reading time of o.text. ---------- */
  const Voice = (() => {
    let on = true; try { on = localStorage.getItem('cdSound') !== 'off'; } catch (e) { /* private mode */ }
    let cur = null, curDone = null, last = '', blocked = false; const played = {}, warm = {}, subs = [];
    const has = (id) => !!(id && VO[id]) && !MUTE && !FAST;
    function settle() { const d = curDone; curDone = null; if (d) d(); }
    function stop() { const a = cur; cur = null; settle(); if (!a) return; let v = a.volume; const t = setInterval(() => { v -= 0.25; if (v <= 0) { clearInterval(t); a.pause(); } else a.volume = v; }, 25); }
    function setBlocked(v) { if (blocked === v) return; blocked = v; subs.forEach((f) => f(v)); }
    function play(a) { const p = a.play(); if (p && p.then) p.then(() => setBlocked(false), (err) => { if (err && err.name === 'NotAllowedError') { setBlocked(true); if (a === cur) { cur = null; settle(); } } }); }
    function say(id, o) {
      o = o || {};
      if (!id) return Promise.resolve();
      last = id;
      if (o.once && played[id]) { stop(); return Promise.resolve(); }
      played[id] = 1; stop();
      const fallback = () => (o.wait ? new Promise((r) => setTimeout(r, textSecs(o.text) * 1000 / SPEED)) : Promise.resolve());
      if (!on || !has(id)) return fallback();
      const a = warm[id] || new Audio('audio/' + id + '.mp3'); delete warm[id]; a.currentTime = 0; a.volume = 1; cur = a;
      const done = new Promise((r) => { curDone = r; const fin = () => { if (cur === a) { cur = null; settle(); } }; a.addEventListener('ended', fin, { once: true }); a.addEventListener('error', fin, { once: true }); });
      play(a);
      return done;
    }
    return {
      say, stop, has,
      get on() { return on; }, get last() { return last; }, get blocked() { return blocked; },
      dur: (id, text) => (on && has(id) ? VO[id] : textSecs(text)),
      onBlocked(fn) { subs.push(fn); },
      warm(id) { if (has(id) && on && !warm[id]) { const a = new Audio(); a.preload = 'auto'; a.src = 'audio/' + id + '.mp3'; warm[id] = a; } },
      replay() { if (last) { played[last] = 0; say(last); } },
      unblock() { setBlocked(false); if (!on) this.set(true); this.replay(); },
      set(v) { on = v; try { localStorage.setItem('cdSound', v ? 'on' : 'off'); } catch (e) { /* private mode */ } if (!v) stop(); },
      play,
      /* a short two-note chime for a badge, made in the browser; quiet, and off when sound is off */
      chime() {
        if (!on || MUTE || FAST || RM.matches) return;
        try {
          const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
          const ctx = Voice._ctx || (Voice._ctx = new C()); if (ctx.state === 'suspended') ctx.resume();
          const t0 = ctx.currentTime + 0.02;
          [[880, 0], [1318.5, 0.11]].forEach(([f, d]) => {
            const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f;
            g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.09, t0 + d + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.7);
            o.connect(g).connect(ctx.destination); o.start(t0 + d); o.stop(t0 + d + 0.75);
          });
        } catch (e) { /* no audio */ }
      }
    };
  })();

  /* ---------- overlays on the stage: focus moves in, Tab stays in, focus goes back on close ---------- */
  function overlay(html, o) {
    o = o || {};
    const back = document.activeElement;
    const ov = el('ov' + (o.cls ? ' ' + o.cls : ''), `<div class="box" role="dialog" aria-modal="true"${o.label ? ` aria-label="${o.label}"` : ' aria-labelledby="ovT"'}>${html}</div>`);
    const others = Array.from(stage.children).filter((c) => !c.hasAttribute('inert'));
    others.forEach((c) => { c.setAttribute('inert', ''); c.setAttribute('aria-hidden', 'true'); });
    stage.appendChild(ov); document.body.classList.add('dim');
    ov.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const f = Array.from(ov.querySelectorAll('button, a[href]')).filter((x) => !x.disabled && x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    const first = ov.querySelector(o.focus || 'button, a[href]'); if (first) first.focus({ preventScroll: true });
    ov.close = (restore) => { ov.remove(); if (!stage.querySelector('.ov')) document.body.classList.remove('dim'); others.forEach((c) => { c.removeAttribute('inert'); c.removeAttribute('aria-hidden'); }); if (restore !== false && back && back.focus && document.contains(back)) back.focus({ preventScroll: true }); };
    return ov;
  }
  /* src stays 'prn-sim' because the lesson page's listener (assets/site.js) checks for it */
  const report = (data) => { try { window.parent.postMessage(Object.assign({ src: 'prn-sim', app: 'casedesk', mode: MODE }, data), '*'); } catch (e) { /* opened on its own */ } };
  const canFs = !!(document.documentElement.requestFullscreen && document.fullscreenEnabled !== false);
  const goFs = () => { try { const p = document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not allowed */ } };
  const toggleFs = () => { if (document.fullscreenElement) { const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); } else goFs(); };

  /* the bar above the practice window: title, the parts, Restart and Full screen */
  function bar(title, phases, onRestart) {
    const b = $('#bar');
    b.innerHTML = `<h1>${title}</h1>${phases ? `<ol class="ph" aria-label="Parts of the practice">${phases.map((p, j) => `<li><b aria-hidden="true">${j + 1}</b><span class="pl">${p}</span></li>`).join('')}</ol>` : '<span class="sp"></span>'}
      <button class="bb" type="button" id="bRestart">Restart</button>${canFs ? '<button class="bb" type="button" id="bFull">Full screen</button>' : ''}`;
    $('#bRestart').onclick = onRestart || (() => location.reload());
    const f = $('#bFull'); if (f) { f.onclick = toggleFs; document.addEventListener('fullscreenchange', () => { f.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; }); }
  }
  function setPhase(n) { document.querySelectorAll('#bar .ph li').forEach((s, i) => { s.className = i < n ? 'done' : i === n ? 'on' : ''; if (i === n) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); }); }
  /* a person's picture, or an initials disc on a soft teal gradient when the picture isn't there yet */
  function portrait(id, name, cls) {
    const ini = name.split(' ').map((w) => w[0]).join('').slice(0, 2);
    return ART[id] ? `<img class="av ${cls || ''}" src="img/${id}.jpg" alt="">` : `<span class="av c0 ${cls || ''}" aria-hidden="true">${ini}</span>`;
  }
  /* a 16:9 photograph, or an intentional placeholder: soft teal gradient, quarter-circle arc and the person's initials */
  function photo(id, o) {
    o = o || {};
    if (id && ART[id]) return `<img src="img/${id}.jpg" alt="${o.alt || ''}"${o.pos != null ? ` style="object-position:50% ${o.pos}%"` : ''}${o.cls ? ` class="${o.cls}"` : ''}>`;
    return `<span class="phf${o.cls ? ' ' + o.cls : ''}" aria-hidden="true"><b>${o.ini || ''}</b>${o.cap ? `<i>${o.cap}</i>` : ''}</span>`;
  }

  /* ---------- QA helpers (?qa=1): real clicks on real targets, after checking nothing covers them ---------- */
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function until(fn, ms, what) {
    const t0 = performance.now(); ms = ms || 10000;
    for (;;) { const v = fn(); if (v) return v; if (performance.now() - t0 > ms) throw new Error('QA: timed out waiting for ' + (what || 'a condition')); await sleep(40); }
  }
  function desc(e) {
    if (!e) return 'nothing';
    return e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).join('.') : '') + (e.dataset && e.dataset.t ? `[data-t="${e.dataset.t}"]` : '');
  }
  async function click(sel) {
    const e = typeof sel === 'string' ? document.querySelector(sel) : sel, name = typeof sel === 'string' ? sel : desc(sel);
    if (!e) throw new Error('QA: target missing: ' + name);
    if (e.disabled) throw new Error('QA: target is disabled: ' + name);
    if (e.closest('#content, .dlg-box, .c-body, .drawer, .tbox, .box, .mpanel')) { e.scrollIntoView({ block: 'nearest' }); await sleep(60); }
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) throw new Error('QA: target has no size: ' + name);
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) throw new Error('QA: target is off screen: ' + name);
    const top = document.elementFromPoint(x, y);
    if (!top || !(top === e || e.contains(top) || (e.tagName === 'INPUT' && top.tagName === 'LABEL' && top.contains(e)))) throw new Error(`QA: ${name} is covered by ${desc(top)}`);
    const o = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0, detail: 1 };
    const P = window.PointerEvent || MouseEvent;
    if (e.tagName === 'SELECT') { e.focus(); return e; }                 // a select opens a native list: the caller sets the value
    top.dispatchEvent(new P('pointerdown', o)); top.dispatchEvent(new MouseEvent('mousedown', o));
    top.dispatchEvent(new P('pointerup', o)); top.dispatchEvent(new MouseEvent('mouseup', o));
    if (e.tagName === 'INPUT' && e !== top) e.click(); else top.dispatchEvent(new MouseEvent('click', o));
    return e;
  }
  /* choose an option in a select after checking it's on top, the way a person would */
  async function pick(sel, value) { const e = await click(sel); e.value = value; e.dispatchEvent(new Event('change', { bubbles: true })); return e; }
  async function type(sel, text) { const e = typeof sel === 'string' ? document.querySelector(sel) : sel; await click(e); e.focus(); e.value = text; e.dispatchEvent(new Event('input', { bubbles: true })); return e; }
  function qa(obj) { if (!QAON) return; window.QA = Object.assign(window.QA || {}, { click, until, sleep, pick, type }, obj); }

  window.Kit = { q, MODE, MUTE, FAST, QAON, SPEED, EMBED, VO, ART, W, MINH, MAXH, RM, $, el, IC, stage, hud, fit, scale, rectOf, Voice, overlay, report, canFs, goFs, toggleFs, bar, setPhase, portrait, photo, sleep, until, click, pick, type, desc, qa, words, textSecs,
    get stageH() { return stageH; }, reduced: () => RM.matches, wait: (ms) => sleep(ms / SPEED) };
})();
