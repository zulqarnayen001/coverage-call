/* Watch: a real-time film player, not a video file, so wording and screens can change without re-recording.
   Each beat = one voice clip (lines.js FILM for the narrator, CALLERS for Nadia), its captions and a picture.
   f1 to f6 are an edited opening: each line cuts between two or three shots (cuts: [start as a fraction of the beat, picture,
   pan/zoom [s0, s1, x0, x1, y0, y1], 'v' for a moving shot]). Stills pan and zoom; a 'v' shot plays vid/<id>.mp4 muted over its own
   first frame (still when motion is reduced). Angles vary on purpose: outside, overhead, from behind, details, close-ups.
   f6 ends on the case manager's screens and cross-fades to the app.
   w1 to w10 play the real Practice CaseDesk with a pointer, a ring on the control in use and a gentle zoom (1.35 at most).
   Nadia's beats (n1, n2, n3, n_ae, n_dose) put her line in the speech bubble under the live call bar.
   Beat timing: a clip's length comes from audio/manifest.js; with no clip the caption holds max(3 s, words x 0.38 s).
   Act times are fractions of the spoken part of the beat. Seeking to a beat rebuilds the app state from the beats before it.
   Act shapes:  ['move', p, target, seconds]   ['click', p, action, pointer target]   ['ring', p0, p1, target, tag]
                ['cam', p, target or null, zoom, seconds]   ['ask', p0, p1]  (the four open questions)
   A target is a data-t key ("call:nadia") or a CSS selector starting with # . or [ */
(function () {
  'use strict';
  const K = window.Kit; if (K.MODE !== 'watch') return;
  const A = window.App, LN = window.LINES, F = LN.FILM, CL = LN.CALLERS, WT = LN.WATCH, $ = K.$, el = K.el, IC = K.IC, stage = K.stage, hud = K.hud, VO = K.VO, ART = K.ART;
  const VID = (K.FAST ? null : window.VID) || {};          // moving opening shots (vid/manifest.js); the fast test run uses the stills
  const PW = 1350, PH = 760, WL = 115, WT0 = 20, WW = 1120, WH = 660, LEAD = 0.35;
  const CH = WT.chapters;
  const NADIA = 'nadia';
  const B = [
    { id: 'f1', ch: 0, pre: 2.5, lab: ['10:40 AM', 'Your first week on the Corvela program'], cuts: [
      [0, 'fs_ext', [1.02, 1.08, -1.6, 1.4, 0, -0.4]], [0.42, 'fs_desktop', [1.14, 1.03, 0, 0, 0, 0]], [0.7, 'f1', [1, 1, 0, 0, 0, 0], 'v']] },
    { id: 'f2', ch: 0, lab: ['Mississauga', 'Nadia Haddad, 46'], cuts: [
      [0, 'f2', [1, 1, 0, 0, 0, 0], 'v'], [0.35, 'fs_table', [1.03, 1.03, 0, 0, 1.2, -1.2]], [0.64, 'fs_nback', [1.03, 1.08, 1.4, -0.6, 0, 0]]] },
    { id: 'f3', ch: 0, lab: ['Near the end of the call', 'A red, hot patch, and a fever'], cuts: [
      [0, 'fs_ots', [1.06, 1.06, 1.8, -1.8, 0, 0]], [0.3, 'f3', [1, 1, 0, 0, 0, 0], 'v'], [0.65, 'fs_meds', [1.08, 1.08, -2, 2, 0, 0]]] },
    { id: 'f4', ch: 0, lab: ['Three calls waiting', 'Your call list'], cuts: [
      [0, 'f4', [1, 1, 0, 0, 0, 0], 'v'], [0.5, 'fs_queue', [1.0, 1.08, 0, -1, 0.8, -0.6]]] },
    { id: 'f5', ch: 0, lab: ['Day 0', 'The clock starts today'], cuts: [
      [0, 'f5', [1.06, 1.06, 1.4, -1.4, 0, 0]], [0.38, 'fs_clock', [1.0, 1.12, 0, 0, 0, 0]], [0.68, 'fs_high', [1.1, 1.0, 0, 0, 1, -0.6]]] },
    { id: 'f6', ch: 0, lab: ['Day 0', 'The clock starts today'], toApp: 1, tail: 1.5, cuts: [
      [0, 'fs_window', [1.05, 1.05, -1.8, 1.6, 0, 0]], [0.3, 'fs_door', [1.0, 1.07, 0, 0, -0.5, 0.5]], [0.56, 'f1', [1.0, 1.14, 0, -2.4, 0, -1]]] },
    { id: 'w1', ch: 1, pre: 1.4, step: 'Step 1 · Open the case and call', acts: [['ring', 0, 0.3, '#content .rows'], ['move', 0.18, 'call:nadia', 0.8], ['ring', 0.3, 0.55, 'call:nadia', 'Nadia Haddad · 10:40 AM'], ['click', 0.55, 'call:nadia'],
      ['move', 0.62, 'callstart', 0.6], ['ring', 0.66, 0.97, 'callstart'], ['click', 0.95, 'callstart']] },
    { id: 'n1', ch: 1, who: NADIA, acts: [['ring', 0, 1.3, '[data-k="callbar"]', 'Nadia is on the line']] },
    { id: 'w2', ch: 1, step: 'Step 2 · Verify two identifiers', acts: [['cam', 0, '[data-k="verify"]', 1.3, 0.9], ['ring', 0.08, 1, '[data-k="verify"]', 'Date of birth and postal code']] },
    { id: 'n2', ch: 1, who: NADIA, step: 'Step 2 · Verify two identifiers', acts: [['move', 0.05, 'vdob', 0.6], ['click', 0.38, 'vdob'], ['move', 0.48, 'vpost', 0.5], ['click', 0.82, 'vpost'], ['cam', 0.86, null, 1, 0.6], ['ring', 0.9, 1.3, '[data-k="verified"]', 'Verified']] },
    { id: 'w3', ch: 1, step: 'Step 3 · Check consent', acts: [['move', 0, 'tab:consent', 0.6], ['click', 0.14, 'tab:consent'], ['cam', 0.22, '[data-k="consent"]', 1.25, 0.9], ['ring', 0.34, 1, '[data-k="consent"] .ppl', 'Karim Haddad, spouse']] },
    { id: 'w4', ch: 1, step: 'Step 4 · Give her the news', acts: [['cam', 0, null, 1, 0.5], ['move', 0, 'tab:coverage', 0.6], ['click', 0.12, 'tab:coverage'], ['cam', 0.2, '[data-k="plan"]', 1.3, 0.9], ['ring', 0.3, 1, '[data-k="plan"]', '80% for 12 months']] },
    { id: 'n3', ch: 1, who: NADIA, step: 'Step 4 · Give her the news', acts: [['ring', 0, 1.2, '[data-k="plan"]', 'The co-pay card covers the rest']] },
    { id: 'w5', ch: 1, step: 'Step 5 · Book the first covered shipment', acts: [['cam', 0, null, 1, 0.5], ['move', 0, 'ship', 0.6], ['ring', 0, 0.15, 'ship'], ['click', 0.13, 'ship'], ['move', 0.2, 'saddr', 0.5], ['click', 0.32, 'saddr'],
      ['move', 0.38, 'sdate:dec18', 0.5], ['ring', 0.42, 0.85, 'sdate:dec18', 'Before Dec 29'], ['click', 0.62, 'sdate:dec18'], ['move', 0.76, 'sconfirm', 0.5], ['click', 0.94, 'sconfirm']] },
    { id: 'n_ae', ch: 2, pre: 1.4, who: NADIA, acts: [] },
    { id: 'w6', ch: 2, step: 'Step 6 · Slow down and ask', acts: [['ask', 0.1, 1.05]] },
    { id: 'w7', ch: 2, step: 'Step 7 · Report it on Day 0', acts: [['move', 0, 'report', 0.7], ['ring', 0, 0.2, 'report'], ['click', 0.18, 'report'], ['cam', 0.28, '[data-k="day0"]', 1.3, 0.9],
      ['ring', 0.36, 0.7, '[data-k="day0"]', 'Day 0 is today'], ['ring', 0.7, 1, '[data-k="due"]', 'Due tomorrow, 10:40 AM']] },
    { id: 'w8', ch: 2, step: 'Step 8 · Four details, then send', acts: [['cam', 0, null, 1, 0.6], ['ring', 0.02, 0.26, '[data-k="rows"]', 'Patient, reporter, drug, event'], ['move', 0.22, 'rprod', 0.5], ['click', 0.3, 'rprod:corvela', 'rprod'],
      ['move', 0.36, 'rchip:0', 0.4], ['click', 0.42, 'rchip:0'], ['move', 0.46, 'rchip:1', 0.3], ['click', 0.51, 'rchip:1'], ['move', 0.55, 'rchip:2', 0.3], ['click', 0.6, 'rchip:2'], ['move', 0.63, 'rchip:3', 0.3], ['click', 0.68, 'rchip:3'],
      ['move', 0.73, 'rser:no', 0.4], ['click', 0.8, 'rser:no'], ['move', 0.85, 'rsend', 0.4], ['ring', 0.86, 0.97, 'rsend'], ['click', 0.97, 'rsend']] },
    { id: 'n_dose', ch: 2, who: NADIA, acts: [['ring', 0, 1.3, '[data-k="rep"]', 'Sent on Day 0']] },
    { id: 'w9', ch: 2, step: 'Step 9 · Book a nurse callback', acts: [['move', 0, 'nav:tasks', 0.6], ['click', 0.12, 'nav:tasks'], ['move', 0.2, 'newtask', 0.5], ['click', 0.3, 'newtask'], ['move', 0.36, 'ttype:nurse', 0.4], ['click', 0.44, 'ttype:nurse'],
      ['move', 0.5, 'twhen:0', 0.4], ['click', 0.58, 'twhen:0'], ['move', 0.66, 'tcreate', 0.4], ['click', 0.75, 'tcreate'], ['ring', 0.8, 1, '[data-k="newtask-row"]', 'Nurse callback · Today 2:00 PM']] },
    { id: 'w10', ch: 2, tail: 1.3, step: 'Step 10 · Close the call and log it', acts: [['move', 0, 'endcall', 0.6], ['ring', 0, 0.2, 'endcall'], ['click', 0.18, 'endcall'], ['cam', 0.25, '[data-k="logsum"]', 1.2, 0.8],
      ['ring', 0.3, 0.72, '[data-k="logsum"]', 'It fills in from the call'], ['move', 0.6, 'logsave', 0.4], ['cam', 0.74, null, 1, 0.5], ['click', 0.78, 'logsave'], ['ring', 0.82, 1.25, '[data-k="callbar"]', 'Call ended 10:58 AM']] }
  ];
  const N = B.length;
  const SEL = (x) => (/^[#.[]/.test(x) ? x : `#app [data-t="${x}"]`);
  B.forEach((b) => {
    b.text = F[b.id] || CL[b.id]; b.lead = LEAD + (b.pre || 0); b.spd = VO[b.id] || Math.max(3, K.words(b.text) * 0.38); b.tail = b.tail || (b.who ? 0.7 : 0.75); b.dur = b.lead + b.spd + b.tail;
    b.cap = chunks(b.text); const tot = b.cap.reduce((n, c) => n + c.length, 0); let acc = 0;
    b.capAt = b.cap.map((c) => { const s = b.lead + (acc / tot) * b.spd; acc += c.length; return s; });
    (b.acts || []).forEach((a) => { a.t = b.lead + a[1] * b.spd; if (a[0] === 'ring' || a[0] === 'ask') a.t1 = b.lead + a[2] * b.spd; });
    if (b.who && !b.acts) b.acts = [];
  });
  const START = []; let TOTAL = 0; B.forEach((b) => { START.push(TOTAL); TOTAL += b.dur; });
  function chunks(text) {
    const sents = text.match(/[^.?!]+[.?!]+["”’]?\s*/g) || [text], parts = [];
    sents.forEach((s) => {
      s = s.trim(); if (!s) return;
      if (s.length > 90) { const mid = s.length / 2; let best = -1; for (let j = s.indexOf(', '); j >= 0; j = s.indexOf(', ', j + 1)) if (best < 0 || Math.abs(j - mid) < Math.abs(best - mid)) best = j; if (best > 0) { parts.push(s.slice(0, best + 1)); parts.push(s.slice(best + 2)); return; } }
      parts.push(s);
    });
    const out = []; parts.forEach((p) => { if (out.length && (out[out.length - 1] + ' ' + p).length <= 84) out[out.length - 1] += ' ' + p; else out.push(p); });
    return out;
  }
  const mmss = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* ---------- the picture ---------- */
  document.body.classList.add('watch'); stage.classList.add('watch');
  $('#bar').remove();
  const win = $('#win'); [stage, win, $('#app')].forEach((e) => { e.setAttribute('inert', ''); e.setAttribute('aria-hidden', 'true'); });
  const BASE = () => A.SCN.tue();
  A.cfg.noFocus = true; A.mount($('#app')); A.reset(BASE());
  const shot = el(''); shot.id = 'shot'; stage.insertBefore(shot, hud);
  const ptr = el('ptr', '<svg viewBox="0 0 26 26" width="30" height="30"><path d="M5 3v17.500l4.700-4.300 3 6.800 3-1.300-3-6.700h6.300z" fill="#fff" stroke="#12262B" stroke-width="1.600" stroke-linejoin="round"/></svg>');
  hud.appendChild(ptr);
  let shotKey = '';
  const VC = {};                           // moving shots, loaded up front so a cut never waits on the network or the decoder
  B.forEach((b) => (b.cuts || []).forEach((c) => {
    if (c[3] !== 'v' || !VID[c[1]] || !ART[c[1]] || K.reduced() || VC[c[1]]) return;
    const v = document.createElement('video'); v.src = `vid/${c[1]}.mp4`; v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.tabIndex = -1; v.setAttribute('aria-hidden', 'true'); v.load(); VC[c[1]] = v;
  }));
  const IC0 = {};                          // and the stills, decoded ahead, so a cut doesn't stall a moving shot that's fading out
  B.forEach((b) => (b.cuts || []).forEach((c) => {
    if (!ART[c[1]] || IC0[c[1]]) return;
    const im = new Image(); im.src = `img/${c[1]}.jpg`; IC0[c[1]] = im; if (im.decode) im.decode().catch(() => {});
  }));
  const cutOf = (b, tt) => { const cs = b.cuts; let i = 0; while (i + 1 < cs.length && tt >= cs[i + 1][0] * b.dur) i++; return i; };
  function setShot(b, instant, tt) {       // a 400 ms cross-fade between pictures
    const c = b.cuts[cutOf(b, tt || 0)], key = c[1]; if (key === shotKey) return; shotKey = key;
    const mov = c[3] === 'v' && VID[key] && ART[key] && !K.reduced();          // a moving shot over its own first frame; a still when motion is reduced
    const lay = el('lay' + (instant || K.reduced() ? '' : ' fadein'), ART[key] ? `<img src="img/${key}.jpg" alt="">` : `<div class="ph"><div><b>${b.lab[0]}</b><span>${b.lab[1]}</span></div></div>`);
    if (mov && ART[key] && VC[key]) { const v = VC[key]; v.pause(); try { v.currentTime = 0; } catch (e) { /* not ready */ } lay.appendChild(v); }
    shot.appendChild(lay);
    const olds = Array.from(shot.children).slice(0, -1);
    if (instant) olds.forEach((o) => o.remove()); else setTimeout(() => olds.forEach((o) => o.remove()), 450);
  }
  /* edited-film pieces: title card, chapter cards, the four open questions, lower-third step labels */
  const mk = (cls, html) => { const e = el(cls, html); e.hidden = true; hud.appendChild(e); return e; };
  const ftitle = mk('ftitle', `<span class="pill">${WT.pill}</span><p class="h">${WT.title}</p><p class="s">${WT.sub}</p>`);
  const fchap = mk('fchap', '<p class="s"></p><p class="h"></p>');
  const fask = mk('fask', `<h3>${WT.askTitle}</h3><ol>${WT.ask.map((q, j) => `<li><b>${j + 1}</b>${q}</li>`).join('')}</ol>`);
  const flt = mk('flt', '');
  const fade = (t0, t1, x) => (K.reduced() ? 1 : Math.max(0, Math.min(1, (x - t0) / 0.35, (t1 - x) / 0.35)));

  /* ---------- the player around the picture (not scaled, so it stays readable on a phone) ---------- */
  const ui = el(''); ui.id = 'ui'; document.body.appendChild(ui);
  ui.innerHTML = `<h1 class="sr">Film: ${WT.title}</h1>
    <div id="prog" aria-hidden="true"><i></i></div><div id="cc" aria-hidden="true"><p></p></div>
    <div class="poster" id="poster"><div class="pt"><p class="ttl">${WT.title}</p><p class="meta">About ${Math.round(TOTAL / 60)} minutes · captions on</p>
      <button class="big" type="button" id="pPlay">${IC.play}${WT.play}</button><p class="fine2">${LN.UI.disclaimer}</p></div></div>
    <div class="endc" id="endc" hidden><div><p class="ttl" id="endT" tabindex="-1">${WT.end}</p>
      <div class="btns"><button type="button" id="eReplay">Replay</button><button type="button" class="alt" id="eTr">Transcript</button></div></div></div>
    <button class="sblock2" type="button" id="pBlocked" hidden>Sound is blocked. Select here to turn it on.</button>
    <div id="pbar" role="group" aria-label="Film player">
      <button type="button" id="bPlay" aria-label="Play">${IC.play}</button>
      <button type="button" id="bPrev" aria-label="Back one beat">${IC.prev}</button>
      <button type="button" id="bNext" aria-label="Forward one beat">${IC.next}</button>
      <div class="seek" role="group" aria-label="Jump to a beat">${CH.map((c, ci) => { const list = B.map((b, i) => i).filter((i) => B[i].ch === ci);
        return `<div class="chs" data-ch="${ci}" style="flex:${list.length} 1 0"><span>${c}</span><div class="dots">${list.map((i) => `<button type="button" data-b="${i}" aria-label="${c}, beat ${i + 1} of ${N}: ${B[i].text.split(' ').slice(0, 6).join(' ')}…"></button>`).join('')}</div></div>`; }).join('')}</div>
      <span class="tm" id="bTime">0:00 / ${mmss(TOTAL)}</span>
      <button type="button" id="bCC" aria-pressed="true" aria-label="Captions">${IC.cc}</button>
      <button type="button" id="bTr">Transcript</button>
      <button type="button" id="bSnd" aria-pressed="${K.Voice.on}" aria-label="Sound">${K.Voice.on ? IC.on : IC.off}</button>
      ${K.canFs ? `<button type="button" id="bFs" aria-label="Full screen">${IC.full}</button>` : ''}
    </div>
    <div id="tdlg" hidden><div class="tbox" role="dialog" aria-modal="true" aria-labelledby="tT"><h2 id="tT" tabindex="-1">Transcript</h2><button class="x" type="button" id="tClose">Close</button>
      <p class="fine">${WT.fine}</p>
      ${CH.map((c, ci) => `<h3>${c}</h3>${B.filter((b) => b.ch === ci).map((b) => `<p>${b.who ? '<b>Nadia:</b> ' : ''}${b.text}</p>`).join('')}`).join('')}
      <p class="fine">${LN.UI.disclaimer}</p></div></div>`;
  const progBox = ui.querySelector('#prog'), prog = progBox.firstChild, cc = ui.querySelector('#cc'), ccP = cc.firstChild, pbar = ui.querySelector('#pbar'), poster = ui.querySelector('#poster'), endc = ui.querySelector('#endc');
  const bPlay = ui.querySelector('#bPlay'), bCC = ui.querySelector('#bCC'), bSnd = ui.querySelector('#bSnd'), bTime = ui.querySelector('#bTime'), blocked = ui.querySelector('#pBlocked'), tdlg = ui.querySelector('#tdlg');
  const dotEls = Array.from(ui.querySelectorAll('.dots button'));
  let k = 1, capRes = 80, ccOn = true;

  /* captions sit over the bottom of the picture; on a tall narrow frame (a phone held upright) they move under it */
  function fit() {
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    pbar.style.top = '0px'; const bh = pbar.offsetHeight;
    k = Math.min(vw / PW, Math.max(0.05, (vh - bh) / PH));
    const pw = PW * k, ph = PH * k, font = Math.max(15, 24 * k), capH = font * 1.38 * 3 + font * 1.1;
    const below = vh - bh - ph > capH + 8;
    const left = (vw - pw) / 2, top = below ? Math.max(0, (vh - bh - ph - capH) / 2) : Math.max(0, (vh - bh - ph) / 2);
    stage.style.transform = `translate(${left}px, ${top}px) scale(${k})`;
    pbar.style.top = (below ? top + ph + capH : top + ph) + 'px';
    Object.assign(progBox.style, { left: left + 'px', top: top + 'px', width: pw + 'px', height: Math.max(3, 6 * k) + 'px' });
    if (below) Object.assign(cc.style, { left: '0px', width: vw + 'px', top: top + ph + 'px', bottom: 'auto', height: capH + 'px', alignItems: 'flex-start', fontSize: font + 'px' });
    else Object.assign(cc.style, { left: left + 'px', width: pw + 'px', top: 'auto', height: 'auto', alignItems: '', bottom: vh - (top + ph) + 'px', fontSize: font + 'px' });
    cc.classList.toggle('below', below);
    capRes = below ? 24 : Math.max(80, (font * 1.38 * 2 + font * 0.95) / k + 6);
    [poster, endc].forEach((e) => Object.assign(e.style, { left: left + 'px', top: top + 'px', width: pw + 'px', height: ph + 'px' }));
    const big = Math.max(16, Math.min(22, 24 * k * 1.6));
    poster.querySelector('.ttl').style.cssText = `font-size:${Math.max(20, 50 * k)}px;font-weight:600;line-height:1.12;margin:0 0 .3em`;
    poster.querySelector('.meta').style.fontSize = Math.max(15, 20 * k) + 'px';
    poster.querySelector('.fine2').style.cssText = `font-size:${Math.max(12, 15 * k)}px;margin:1em 0 0;opacity:.9`;
    ui.querySelector('#pPlay').style.fontSize = big + 'px';
    endc.querySelector('.ttl').style.cssText = `font-size:${Math.max(19, 44 * k)}px;font-weight:400;line-height:1.2;margin:0 8% .8em`;
    Object.assign(blocked.style, { left: left + 10 + 'px', top: top + 10 + 'px' });
  }
  window.addEventListener('resize', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(pbar);

  /* ---------- camera: the app window zooms toward the working area, keeping it above the captions ---------- */
  let cam = { sx: WL, sy: WT0, z: 1 }, camTw = null;
  function camTarget(target, z) {
    const usable = PH - capRes;
    let fx = WW / 2, fy = WH / 2;
    const e = target ? document.querySelector(SEL(target)) : null;
    if (e) { const wr = win.getBoundingClientRect(), r = e.getBoundingClientRect(), s = wr.width / WW; fx = (r.left + r.width / 2 - wr.left) / s; fy = (r.top + r.height / 2 - wr.top) / s; }
    const cl = (v, a, b) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), v));
    return { sx: cl(PW / 2 - fx * z, WL, PW - WL - WW * z), sy: cl(usable / 2 - fy * z, WT0, usable - WH * z), z };
  }
  const applyCam = () => { win.style.transform = `translate(${(cam.sx - WL).toFixed(2)}px, ${(cam.sy - WT0).toFixed(2)}px) scale(${cam.z.toFixed(4)})`; };
  const eio = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

  /* ---------- the clock of the film ---------- */
  let bi = 0, t = 0, playing = false, started = false, ended = false, fired = new Set(), audio = null, audioFor = -1, lastNow = 0, spoke = -1;
  let pp = { x: 760, y: 560 }, mv = null;
  const ringPool = [];
  const rectS = (e) => K.rectOf(e);
  function centre(target) { const e = document.querySelector(SEL(target)); if (!e || !e.getClientRects().length) return null; const r = rectS(e); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
  A.cfg.avoid = () => ringPool.filter((g) => g.style.display === 'block' && g._el).map((g) => g._el);

  function rebuild(i) {           // the app as it is at the start of beat i
    A.reset(BASE());
    for (let j = 0; j < i; j++) (B[j].acts || []).forEach((a) => { if (a[0] === 'click') A.exec(a[2], { quiet: true }); });
    A.toast(''); A.hideBubble(); A.speaking(false);
  }
  function enter(i, seek) {
    stopAudio();
    if (!seek) (B[bi].acts || []).forEach((a, j) => { if (!fired.has(j) && a[0] === 'click') fire(a, j); });     // anything a slow frame skipped
    if (B[bi].who) { A.speaking(false); A.holdBubble(B[i].who ? 0 : 6000 / K.SPEED); }
    bi = i; t = 0; fired = new Set(); mv = null; spoke = -1;
    const b = B[i];
    if (seek) { rebuild(i); const c = $('#content'); if (c) c.scrollTop = 0; cam = camTarget(null, 1); applyCam(); camTw = null; pp = { x: 760, y: 560 }; }
    else if (b.acts && !b.who) { camTw = { from: Object.assign({}, cam), to: camTarget(null, 1), t0: 0, dur: K.reduced() ? 0 : 0.6 }; }
    if (!b.acts) setShot(b, seek, 0);
    syncDots(); draw();
  }
  function fire(a, j) {
    fired.add(j);
    if (a[0] === 'click') {
      const c = centre(a[3] || a[2]); if (c) pp = c; mv = null;
      if (!K.reduced()) { ptr.classList.add('down'); setTimeout(() => ptr.classList.remove('down'), 140); const r = el('rip'); r.style.left = pp.x + 'px'; r.style.top = pp.y + 'px'; hud.appendChild(r); setTimeout(() => r.remove(), 600); }
      A.exec(a[2]);
    } else if (a[0] === 'move') { mv = { from: Object.assign({}, pp), to: a[2], t0: a.t, dur: K.reduced() ? 0 : a[3] }; }
    else if (a[0] === 'cam') { camTw = { from: Object.assign({}, cam), to: camTarget(a[2], a[3]), t0: a.t, dur: K.reduced() ? 0 : a[4] }; }
  }
  function step() {
    const b = B[bi];
    (b.acts || []).forEach((a, j) => { if (a[0] !== 'ring' && a[0] !== 'ask' && !fired.has(j) && t >= a.t) fire(a, j); });
    if (audioFor !== bi && t >= b.lead && t < b.lead + b.spd - 0.2) startAudio(t - b.lead);
    if (b.who) {                   // Nadia's line: the bubble and the waveform
      if (spoke < 0 && t >= b.lead) { spoke = 0; A.bubble(b.who, b.text); A.speaking(true, b.who); }
      if (spoke === 0 && t >= b.lead + b.spd) { spoke = 1; A.speaking(false); }
    }
    if (t >= b.dur) { if (bi < N - 1) enter(bi + 1, false); else end(); }
  }
  function draw() {
    const b = B[bi], inApp = !!b.acts;
    /* photographs: the cut that's due, panned and zoomed across its own time */
    if (!inApp) {
      const ci = cutOf(b, t), c = b.cuts[ci], c0 = c[0] * b.dur, c1 = ci + 1 < b.cuts.length ? b.cuts[ci + 1][0] * b.dur : b.dur, lt = Math.max(0, t - c0);
      setShot(b, false, t);
      const kb = c[2], p = Math.min(1, lt / Math.max(0.1, c1 - c0)), s = K.reduced() ? 1 : kb[0] + (kb[1] - kb[0]) * p, x = K.reduced() ? 0 : kb[2] + (kb[3] - kb[2]) * p, y = K.reduced() ? 0 : kb[4] + (kb[5] - kb[4]) * p;
      const im = shot.lastChild, v = im && im.querySelector('video');
      if (v) {                // the shot runs with the beat: it follows a seek, stops on pause and holds its last frame
        const endT = (v.duration || VID[c[1]] || 99) - 0.06, want = Math.min(lt, endT);
        if (v.readyState > 0 && Math.abs(v.currentTime - want) > (playing ? 0.6 : 0.05)) { try { v.currentTime = want; } catch (e) { /* not ready */ } }
        if (playing && v.paused && want < endT) { v.playbackRate = Math.min(4, K.SPEED); const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); }
        else if (!playing && !v.paused) v.pause();
        im.style.transform = '';      // a moving shot carries its own camera move; adding one on top makes it judder
      } else if (im) im.style.transform = `scale(${s.toFixed(4)}) translate(${x.toFixed(2)}%, ${y.toFixed(2)}%)`;
      let op = 1; if (b.toApp) { const f0 = b.dur - 1.4; op = t > f0 ? Math.max(0, 1 - (t - f0) / 1.2) : 1; }
      shot.style.opacity = op; shot.style.display = op > 0 ? 'block' : 'none';
    } else shot.style.display = 'none';
    /* camera */
    if (camTw) { const p = camTw.dur ? eio(Math.min(1, Math.max(0, (t - camTw.t0) / camTw.dur))) : 1; const f = camTw.from, g = camTw.to; cam = { sx: f.sx + (g.sx - f.sx) * p, sy: f.sy + (g.sy - f.sy) * p, z: f.z + (g.z - f.z) * p }; applyCam(); if (p >= 1) camTw = null; }
    /* pointer */
    ptr.style.display = inApp ? 'block' : 'none';
    if (inApp && mv) { const to = centre(mv.to); if (to) { const p = mv.dur ? eio(Math.min(1, Math.max(0, (t - mv.t0) / mv.dur))) : 1; pp = { x: mv.from.x + (to.x - mv.from.x) * p, y: mv.from.y + (to.y - mv.from.y) * p }; if (p >= 1) mv = Object.assign(mv, { from: to, t0: -1e9, dur: 0 }); } }
    ptr.style.left = pp.x.toFixed(1) + 'px'; ptr.style.top = pp.y.toFixed(1) + 'px';
    /* rings */
    let n = 0;
    if (inApp) (b.acts || []).forEach((a) => {
      if (a[0] !== 'ring' || t < a.t || t > a.t1) return;
      const e = document.querySelector(SEL(a[3])); if (!e || !e.getClientRects().length) return;
      const r = rectS(e); let g = ringPool[n]; if (!g) { g = el('ring', '<span class="tg"></span>'); hud.appendChild(g); ringPool.push(g); }
      n++; g.style.display = 'block'; g._el = e;
      Object.assign(g.style, { left: r.x - 7 + 'px', top: r.y - 7 + 'px', width: r.w + 14 + 'px', height: r.h + 14 + 'px' });
      const tg = g.firstChild, txt = a[4] || ''; if (tg.textContent !== txt) tg.textContent = txt; tg.style.display = txt ? 'block' : 'none'; tg.className = 'tg' + (r.y < 70 ? ' below' : '');
    });
    for (let j = n; j < ringPool.length; j++) { ringPool[j].style.display = 'none'; ringPool[j]._el = null; }
    /* the four open questions */
    const ask = (b.acts || []).find((a) => a[0] === 'ask');
    fask.hidden = !(ask && t >= ask.t && t <= ask.t1); if (!fask.hidden) fask.style.opacity = fade(ask.t, ask.t1, t);
    /* title card, chapter cards, step label */
    const pre = b.pre && started && t < b.lead - 0.1;
    ftitle.hidden = !(pre && bi === 0); if (!ftitle.hidden) ftitle.style.opacity = fade(-1, b.lead - 0.1, t);
    fchap.hidden = !(pre && bi > 0);
    if (!fchap.hidden) { fchap.style.opacity = fade(0, b.lead - 0.1, t); const pt = `Part ${b.ch + 1} of 3`; if (fchap.firstChild.textContent !== pt) { fchap.firstChild.textContent = pt; fchap.lastChild.textContent = CH[b.ch]; } }
    flt.hidden = !(inApp && b.step && t >= b.lead && fask.hidden);
    if (!flt.hidden) {
      if (flt.textContent !== b.step) flt.textContent = b.step;
      const w = flt.offsetWidth, h = flt.offsetHeight, bottom = PH - capRes - 14 - h;
      const cand = [[24, bottom], [PW - 24 - w, bottom], [24, 92], [PW - 24 - w, 92]];
      const busy = ringPool.filter((g) => g.style.display === 'block').map((g) => ({ x: parseFloat(g.style.left), y: parseFloat(g.style.top) - 40, w: parseFloat(g.style.width), h: parseFloat(g.style.height) + 40 }));
      busy.push({ x: pp.x - 10, y: pp.y - 10, w: 44, h: 44 });
      const bub = document.querySelector('#app .bub'); if (bub) { const r = rectS(bub); busy.push({ x: r.x, y: r.y, w: r.w, h: r.h }); }
      const hit = (c) => busy.some((r) => c[0] < r.x + r.w && c[0] + w > r.x && c[1] < r.y + r.h && c[1] + h > r.y);
      const c = cand.find((x) => !hit(x)) || cand[0];
      flt.style.left = c[0] + 'px'; flt.style.top = c[1] + 'px';
    }
    /* captions */
    let ci = 0; b.capAt.forEach((s, j) => { if (t >= s) ci = j; });
    const txt = ccOn && poster.hidden && !(b.pre && t < b.lead - 0.1) ? b.cap[ci] : '';
    const key = (b.who ? 'N|' : '') + txt;
    if (ccP.dataset.k !== key) { ccP.dataset.k = key; ccP.innerHTML = txt ? (b.who ? `<b>Nadia:</b> ${A.esc(txt)}` : A.esc(txt)) : ''; }
    /* bar */
    const now = START[bi] + Math.min(t, b.dur);
    const s = mmss(now) + ' / ' + mmss(TOTAL); if (bTime.textContent !== s) bTime.textContent = s;
    prog.style.width = (100 * now / TOTAL).toFixed(2) + '%';
    const cur = dotEls[bi]; if (cur) cur.style.setProperty('--p', Math.round(Math.min(1, t / b.dur) * 100) + '%');
  }
  function syncDots() {
    dotEls.forEach((d) => { const i = +d.dataset.b; d.className = i < bi ? 'past' : i === bi ? 'now' : ''; if (i === bi) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
    ui.querySelectorAll('.chs').forEach((c) => c.classList.toggle('on', +c.dataset.ch === B[bi].ch));
  }
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = lastNow ? Math.min(0.1, (now - lastNow) / 1000) : 0; lastNow = now;
    if (!playing) return;
    if (audio && audioFor === bi && !audio.paused && !audio.ended && audio.currentTime > 0) t = Math.max(t, B[bi].lead + audio.currentTime);
    else t += dt * K.SPEED;
    step(); if (playing) draw();
  }

  /* ---------- sound: one clip at a time; if the browser blocks it, the film carries on with captions ---------- */
  let soundOn = K.Voice.on;
  function stopAudio() { if (audio) { audio.pause(); audio = null; } audioFor = -1; }
  function startAudio(off) {
    const b = B[bi]; audioFor = bi;
    if (!soundOn || !K.Voice.has(b.id) || off > (VO[b.id] || 0) - 0.15) return;
    const a = new Audio('audio/' + b.id + '.mp3'); audio = a;
    try { a.currentTime = off; } catch (e) { /* not seekable yet */ }
    if (off > 0.05) a.addEventListener('loadedmetadata', () => { try { a.currentTime = Math.min(off, a.duration - 0.1); } catch (e) { /* ignore */ } }, { once: true });
    const p = a.play();
    if (p && p.then) p.then(() => { blocked.hidden = true; }, (err) => { if (err && err.name === 'NotAllowedError') { blocked.hidden = false; if (audio === a) audio = null; } });
  }
  blocked.onclick = () => { blocked.hidden = true; soundOn = true; K.Voice.set(true); setSnd(); stopAudio(); if (playing && t >= B[bi].lead) startAudio(t - B[bi].lead); };
  function setSnd() { bSnd.setAttribute('aria-pressed', String(soundOn)); bSnd.innerHTML = soundOn ? IC.on : IC.off; }
  bSnd.onclick = () => { soundOn = !soundOn; K.Voice.set(soundOn); setSnd(); stopAudio(); if (soundOn && playing && t >= B[bi].lead) startAudio(t - B[bi].lead); };

  /* ---------- controls ---------- */
  function setPlayBtn() { bPlay.innerHTML = playing ? IC.pause : IC.play; bPlay.setAttribute('aria-label', playing ? 'Pause' : 'Play'); }
  function play() {
    if (ended) { replay(); return; }
    poster.hidden = true;
    if (!started) { if (bi === 0 && t === 0) setShot(B[0]); started = true; K.report({ started: true }); }
    playing = true; lastNow = 0; setPlayBtn();
    if (audio && audioFor === bi) { const p = audio.play(); if (p && p.catch) p.catch(() => {}); }
  }
  function pause() { playing = false; setPlayBtn(); if (audio) audio.pause(); draw(); }
  const toggle = () => (playing ? pause() : play());
  function seekTo(i) {
    i = Math.max(0, Math.min(N - 1, i));
    endc.hidden = true; ended = false; poster.hidden = true;
    if (!started) { started = true; K.report({ started: true }); }
    enter(i, true);
  }
  function end() {
    playing = false; ended = true; stopAudio(); setPlayBtn(); t = B[bi].dur; draw(); ccP.textContent = ''; ccP.dataset.k = '';
    const had = ui.contains(document.activeElement);
    endc.hidden = false; K.report({ film: 'ended', ended: true });
    if (had) endc.querySelector('#eReplay').focus({ preventScroll: true });
  }
  function replay() { endc.hidden = true; ended = false; shotKey = ''; enter(0, true); play(); }
  ui.querySelector('#pPlay').onclick = () => { play(); bPlay.focus({ preventScroll: true }); };
  bPlay.onclick = toggle;
  ui.querySelector('#bPrev').onclick = () => seekTo(t > 2 && !ended ? bi : bi - 1);
  ui.querySelector('#bNext').onclick = () => { if (bi < N - 1) seekTo(bi + 1); };
  dotEls.forEach((d) => { d.onclick = () => seekTo(+d.dataset.b); });
  bCC.onclick = () => { ccOn = !ccOn; bCC.setAttribute('aria-pressed', String(ccOn)); draw(); };
  const bFs = ui.querySelector('#bFs'); if (bFs) { bFs.onclick = K.toggleFs; document.addEventListener('fullscreenchange', () => { bFs.setAttribute('aria-label', document.fullscreenElement ? 'Exit full screen' : 'Full screen'); }); }
  endc.querySelector('#eReplay').onclick = replay;

  /* transcript dialog: focus moves in, Tab stays in, Esc closes, focus goes back */
  let trBack = null;
  function openTr() { trBack = document.activeElement; if (playing) pause(); tdlg.hidden = false; Array.from(ui.children).forEach((c) => { if (c !== tdlg) c.setAttribute('inert', ''); }); tdlg.querySelector('#tT').focus({ preventScroll: true }); }
  function closeTr() { tdlg.hidden = true; Array.from(ui.children).forEach((c) => c.removeAttribute('inert')); if (trBack && trBack.focus && document.contains(trBack)) trBack.focus({ preventScroll: true }); }
  ui.querySelector('#bTr').onclick = openTr; endc.querySelector('#eTr').onclick = openTr; tdlg.querySelector('#tClose').onclick = closeTr;
  tdlg.addEventListener('click', (e) => { if (e.target === tdlg) closeTr(); });

  document.addEventListener('keydown', (e) => {
    if (!tdlg.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeTr(); }
      else if (e.key === 'Tab') { const x = tdlg.querySelector('#tClose'); e.preventDefault(); x.focus(); }
      return;
    }
    const tag = e.target && e.target.tagName;
    if ((e.key === ' ' || e.key === 'Spacebar' || e.key === 'k') && tag !== 'BUTTON' && tag !== 'INPUT') { e.preventDefault(); if (ended) replay(); else toggle(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); if (bi < N - 1) seekTo(bi + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); seekTo(t > 2 && !ended ? bi : bi - 1); }
  });

  /* ---------- start: paused on the poster (photograph f2) ---------- */
  setShot(B[1], true); shot.style.display = 'block'; shot.style.opacity = 1; shotKey = '';
  bi = 0; syncDots(); fit(); applyCam(); requestAnimationFrame(loop);

  /* ---------- QA (?qa=1) ---------- */
  const idx = (id) => B.findIndex((b) => b.id === id);
  K.qa({
    state: () => ({ mode: 'watch', step: B[bi].id, beat: bi, t: +t.toFixed(2), playing, ended, view: A.st.view, dialog: A.st.dlg, clock: A.st.clock, total: +TOTAL.toFixed(1) }),
    async autoplay() {
      let n = 0; const c = async (s) => { await K.click(s); n++; };
      await c('#pPlay');
      await K.until(() => bi >= 1, 20000, 'beat 2');
      await c('#bNext'); await c('#bNext');
      if (bi !== 3) throw new Error('QA: Forward did not move two beats (beat ' + (bi + 1) + ')');
      await c('#bPrev'); if (bi !== 2) throw new Error('QA: Back did not move one beat');
      await c(`[data-b="${idx('w5')}"]`);
      const s = A.st;
      if (!(s.call && s.call.state === 'live' && s.verified.nadia && s.view === 'case' && s.tab === 'coverage' && !s.ship.nadia)) throw new Error('QA: seeking to w5 did not rebuild the app state: ' + JSON.stringify({ call: s.call && s.call.state, verified: s.verified, view: s.view, tab: s.tab }));
      if (!playing) await c('#bPlay');
      await K.until(() => ended, (TOTAL * 1000) / K.SPEED + 20000, 'the end card');
      const z = A.st;
      if (!(z.ship.nadia && z.ship.nadia.date === 'dec18')) throw new Error('QA: the film did not book the Dec 18 delivery');
      if (!((z.reports.nadia || []).length === 1 && !z.reports.nadia[0].late)) throw new Error('QA: the film did not send the report on Day 0');
      if (!z.tasks.some((x) => x.type === 'nurse' && x.when === 'Today 2:00 PM')) throw new Error('QA: no nurse callback at 2:00 PM');
      if (!(z.call.state === 'ended' && z.call.endedAt === '10:58 AM')) throw new Error('QA: the call did not end at 10:58 AM');
      if (endc.hidden) throw new Error('QA: the end card is not showing');
      return { ok: true, steps: n, beats: N, total: +TOTAL.toFixed(1) };
    }
  });
})();
