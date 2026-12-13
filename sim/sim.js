/* Try: guided practice with Renée Tremblay, the program trainer. The practice case screen is on the left; the coach card is on the right.
   One step at a time: the step's text (word for word from lines.js COACH) and its clip, a ring on the target when asked for or after a slip,
   a gentle marker and the hint on a wrong click, never a dead end. Both sides of the call (CALLERS: Nadia's n_ lines and your y_ lines)
   play in the call bar and the speech bubble: pre = the lines before a step, say = your reply after the right answer to a question.
   Steps (S below): id = the COACH line and clip id; kind 'do' = act in the case screen, 'ask' = answer on the card.
   want() = the data-t the step waits for next (it can change as the learner works through a dialog), ok(act) = acts that move it on,
   done() = the step is complete. ph = the part shown in the bar. */
(function () {
  'use strict';
  const K = window.Kit; if (K.MODE !== 'try') return;
  const A = window.App, LN = window.LINES, C = LN.COACH, TR = LN.TRY, $ = K.$, el = K.el, IC = K.IC, stage = K.stage, hud = K.hud, Voice = K.Voice;
  const PH = TR.phases, NP = PH.length;
  const st = () => A.st, f = () => A.st.f || {};
  const vf = () => A.st.vf.nadia || {};
  const chipsOk = () => { const c = f().chips || []; return c[0] && c[1] && c[2] && c[3] && !c[4]; };
  const S = [
    { id: 't1', ph: 0, want: () => 'call:nadia', done: () => st().view === 'case' && st().cid === 'nadia' },
    { id: 't2', ph: 0, want: () => 'callstart', done: () => !!st().call },
    { id: 't3', ph: 1, pre: ['n1', 'y_hi', 'n2'], want: () => (vf().dob ? 'vpost' : 'vdob'), ok: (a) => a === 'vdob' || a === 'vpost', done: () => !!st().verified.nadia },
    { id: 't4', ph: 1, want: () => 'tab:consent', done: () => st().tab === 'consent' },
    { id: 't5', ph: 1, pre: ['n_karim'], say: ['y_karim'], kind: 'ask', opts: TR.t5_opts, ok: 'yes', good: 't5_good', bad: 't5_bad', read: [['[data-k="consent"] .ppl', 'Karim Haddad, spouse']] },
    { id: 't6', ph: 2, want: () => 'tab:coverage', done: () => st().tab === 'coverage' },
    { id: 't7', ph: 2, pre: ['y_news', 'n3'], want: () => 'ship', done: () => st().dlg === 'ship' },
    { id: 't8', ph: 2, pre: ['y_addr', 'n_addr'], want: () => (!f().addr ? 'saddr' : !f().date ? 'sdate:dec18' : 'sconfirm'), ok: (a) => ['saddr', 'sdate:dec18', 'sdate:dec22', 'sconfirm'].includes(a), done: () => !!st().ship.nadia },
    { id: 't9', ph: 3, pre: ['n_ae'], say: ['y_ask', 'n_more'], kind: 'ask', opts: TR.t9_opts, ok: 'now', good: 't9_good', bad: 't9_bad' },
    { id: 't10', ph: 3, want: () => 'report', ok: (a) => a === 'report' || a === 'report2', done: () => st().dlg === 'report' },
    { id: 't11', ph: 3, want: () => 'rprod', ok: (a) => a === 'rprod:corvela', done: () => f().prod === 'corvela' },
    { id: 't12', ph: 3, want: () => { const c = f().chips || []; if (c[4]) return 'rchip:4'; const j = [0, 1, 2, 3].find((x) => !c[x]); return 'rchip:' + (j == null ? 0 : j); },
      ok: (a) => /^rchip:[0-3]$/.test(a), done: chipsOk },
    { id: 't13', ph: 3, want: () => (f().ser !== 'no' ? 'rser:no' : 'rsend'), ok: (a) => a === 'rser:no' || (a === 'rsend' && f().ser === 'no'), done: () => (st().reports.nadia || []).length > 0 },
    { id: 't14', ph: 3, pre: ['y_sent', 'n_dose'], say: ['y_nurse'], kind: 'ask', opts: TR.t14_opts, ok: 'nurse', good: 't14_good', bad: 't14_bad' },
    { id: 't15', ph: 3, want: () => (st().dlg !== 'task' ? (st().view !== 'tasks' ? 'nav:tasks' : 'newtask') : f().type !== 'nurse' ? 'ttype:nurse' : f().when !== 0 ? 'twhen:0' : 'tcreate'),
      ok: (a) => ['nav:tasks', 'newtask', 'ttype:nurse', 'twhen:0'].includes(a) || (a === 'tcreate' && f().type === 'nurse' && f().when === 0),
      done: () => st().tasks.some((t) => t.type === 'nurse' && t.cid === 'nadia') },
    { id: 't16', ph: 4, pre: ['y_close', 'n_bye', 'y_bye'], want: () => (st().dlg !== 'log' ? 'endcall' : 'logsave'), ok: (a) => a === 'endcall' || a === 'logsave', done: () => !!(st().call && st().call.state === 'ended') }
  ];
  S.forEach((s) => { s.kind = s.kind || 'do'; if (!s.ok) s.ok = (a) => a === s.want(); else if (s.kind === 'do' && typeof s.ok !== 'function') s.ok = (a) => a === s.ok; });
  const idx = (id) => S.findIndex((s) => s.id === id);
  const who = (id) => (id.indexOf('y_') === 0 ? 'you' : 'nadia');

  document.body.classList.add('prac'); stage.classList.add('prac');
  document.body.appendChild(el('rot', `<p><b>${LN.UI.rotate[0]}</b>${LN.UI.rotate[1]}</p>`));
  A.mount($('#app')); A.reset(A.SCN.tue());
  window.addEventListener('resize', K.fit); K.fit();
  K.bar(TR.title, PH);

  /* ---------- rings that follow their targets, the scroll hint and the wrong-click marker ---------- */
  let rings = [];
  const ringEls = []; let dirEl = null;
  const setRings = (list) => { rings = list || []; };
  const ringTargets = () => rings.map((r) => document.querySelector(typeof r.sel === 'function' ? r.sel() : r.sel)).filter(Boolean);
  A.cfg.avoid = () => { const s = S[i], t = s && s.kind === 'do' ? A.el(s.want()) : null; return ringTargets().concat(t ? [t] : []); };
  function tick() {
    if (!dirEl) { dirEl = el('chipdir'); dirEl.setAttribute('aria-hidden', 'true'); hud.appendChild(dirEl); }
    while (ringEls.length < rings.length) { const e = el('ring', '<span class="tg"></span>'); e.setAttribute('aria-hidden', 'true'); hud.appendChild(e); ringEls.push(e); }
    let dir = '', dirBox = null;
    ringEls.forEach((e, j) => {
      const r0 = rings[j], t = r0 ? document.querySelector(typeof r0.sel === 'function' ? r0.sel() : r0.sel) : null; let vis = false;
      if (t && t.getClientRects().length) {
        const r = K.rectOf(t), box = t.closest('#content, .dlg-box'), v = box ? K.rectOf(box) : null;
        if (!v || (r.y + r.h > v.y + 6 && r.y < v.y + v.h - 6)) {
          vis = true;
          const top = v ? Math.max(r.y, v.y) : r.y, bot = v ? Math.min(r.y + r.h, v.y + v.h) : r.y + r.h;
          Object.assign(e.style, { left: r.x - 6 + 'px', top: top - 6 + 'px', width: r.w + 12 + 'px', height: bot - top + 12 + 'px' });
          const tg = e.firstChild, txt = r0.tag || '';
          if (tg.textContent !== txt) tg.textContent = txt;
          tg.style.display = txt ? 'block' : 'none'; tg.className = 'tg' + (r0.pos === 'below' || (v && top - 40 < v.y) ? ' below' : '');
        } else if (!dir) { dir = r.y >= v.y + v.h - 6 ? 'down' : 'up'; dirBox = v; }
      }
      e.style.display = vis ? 'block' : 'none';
    });
    dirEl.style.display = dir ? 'flex' : 'none';
    if (dir) {
      if (dirEl.dataset.d !== dir) { dirEl.dataset.d = dir; dirEl.className = 'chipdir ' + dir; dirEl.innerHTML = `<span>${dir === 'down' ? 'Scroll down ↓' : 'Scroll up ↑'}</span>`; }
      Object.assign(dirEl.style, { left: dirBox.x + 'px', width: dirBox.w + 'px', top: (dir === 'down' ? dirBox.y + dirBox.h - 72 : dirBox.y) + 'px' });
    }
    requestAnimationFrame(tick);
  }
  function missAt(info) {
    if (!info || info.kbd || info.x == null) return;
    const s = stage.getBoundingClientRect(), k = K.scale(), m = el('missdot'); m.setAttribute('aria-hidden', 'true');
    m.style.left = (info.x - s.left) / k + 'px'; m.style.top = (info.y - s.top) / k + 'px'; hud.appendChild(m); setTimeout(() => m.remove(), 800);
  }

  /* ---------- the coach card ---------- */
  const soundBtn = () => `<button class="c-ic" type="button" id="cSound" aria-pressed="${Voice.on}" aria-label="Voice" title="${Voice.on ? 'Turn the voice off' : 'Turn the voice on'}">${Voice.on ? IC.on : IC.off}</button>`;
  const card = el('side-card', `<div class="c-head">${K.portrait('renee', 'Renée Tremblay')}<div class="who"><b>Renée Tremblay</b><span>Program trainer · your coach</span></div>${soundBtn()}
    <button class="c-ic" type="button" id="cReplay" aria-label="Hear it again" title="Hear it again">${IC.replay}</button></div>
    <div class="c-body"><button class="sblock" type="button" id="cBlocked" hidden>Sound is blocked. Select here to turn it on.</button><div id="cLive" aria-live="polite"></div></div>`, 'aside');
  card.setAttribute('aria-label', 'Your coach');
  hud.appendChild(card);
  const body = card.querySelector('.c-body'), live = card.querySelector('#cLive');
  function wireSound() {
    card.querySelector('#cSound').onclick = () => { Voice.set(!Voice.on); card.querySelector('#cSound').outerHTML = soundBtn(); wireSound(); if (Voice.on) Voice.replay(); card.querySelector('#cSound').focus(); };
  }
  wireSound();
  card.querySelector('#cReplay').onclick = () => { if (!Voice.on) { Voice.set(true); card.querySelector('#cSound').outerHTML = soundBtn(); wireSound(); } Voice.replay(); };
  const blockedBtn = card.querySelector('#cBlocked');
  Voice.onBlocked((v) => { blockedBtn.hidden = !v; });
  blockedBtn.onclick = () => { Voice.unblock(); card.querySelector('#cSound').outerHTML = soundBtn(); wireSound(); };
  function pulse() { if (K.reduced()) return; card.classList.remove('pulse'); void card.offsetWidth; card.classList.add('pulse'); }
  /* where to look: when it's time to answer on the card, the card lights up, the case screen dims a little and an arrow points right;
     when the next step is back in the case screen, the screen flashes once and the arrow on the card points left */
  const tint = el('ask-tint'), cue = el('ask-cue', `<span>${TR.askCue}</span><i aria-hidden="true">${IC.left}</i>`), turn = el('do-cue', `<i aria-hidden="true">${IC.left}</i><span>${TR.doCue}</span>`);
  tint.hidden = cue.hidden = turn.hidden = true; hud.appendChild(tint); hud.appendChild(cue); hud.appendChild(turn);
  let asking = false;
  cue.addEventListener('click', () => { wiggle(); const b = live.querySelector('.rowb .btn:not(:disabled)'); if (b) b.focus({ preventScroll: true }); });
  function placeCue() {
    const o = live.querySelector('.rowb .btn') || live.querySelector('.c-do'); if (!o || cue.hidden) return;
    const r = K.rectOf(o); cue.style.top = Math.max(70, r.y + r.h / 2 - 26) + 'px';
  }
  function setAsk(on) {
    if (on === asking) { if (on) placeCue(); return; }
    asking = on; card.classList.toggle('asking', on); tint.hidden = cue.hidden = !on;
    if (on) { turn.hidden = true; placeCue(); }
  }
  function wiggle() {
    if (K.reduced()) { pulse(); return; }
    [card, cue].forEach((x) => { x.classList.remove('wig'); void x.offsetWidth; x.classList.add('wig'); });
  }
  function backToScreen() {
    if (K.reduced()) return;
    const w = $('#win'); w.classList.remove('turn'); void w.offsetWidth; w.classList.add('turn');
    turn.hidden = false; turn.classList.remove('show'); void turn.offsetWidth; turn.classList.add('show');
    clearTimeout(backToScreen.t); backToScreen.t = setTimeout(() => { turn.hidden = true; }, 2600 / K.SPEED);
  }
  const setFb = (msg, cls) => { const b = live.querySelector('.fbx'); if (b) b.innerHTML = msg ? `<div class="fb ${cls || ''}">${msg}</div>` : ''; };

  /* ---------- the steps ---------- */
  let i = -1, slips = 0, done = false, started = false, t1 = 0, answered = false, pend = [], token = 0;
  function draw() {
    const s = S[i];
    const wait = s.kind === 'ask' && s.pre && !s.preDone;          // a question about what she said waits until she has said it
    const mode = s.kind === 'ask' ? (wait ? `<p class="c-mode" id="cMode">${A.IC.headset}${TR.listening}</p>` : `<p class="c-mode ans">${IC.down}${TR.answerHere}</p>`) : `<p class="c-mode">${IC.left}${TR.doThis}</p>`;
    const btns = s.kind === 'ask' ? s.opts.map((o) => `<button class="btn opt" type="button" data-ans="${o[0]}"${wait ? ' disabled' : ''}>${o[1]}</button>`).join('') + (s.read ? `<button class="btn lnk" type="button" data-show="1">${TR.showLook}</button>` : '')
      : `<button class="btn sec" type="button" data-show="1">${TR.showMe}</button>`;
    live.innerHTML = `<p class="c-part">Part ${s.ph + 1} of ${NP} · ${PH[s.ph]}</p>${mode}<h2 class="c-do" tabindex="-1">${C[s.id]}</h2><div class="fbx"></div><div class="rowb">${btns}</div>
      <p class="c-nudge" hidden>${TR.nudge}</p>`;
    body.classList.remove('enter'); void body.offsetWidth; body.classList.add('enter');
    body.scrollTop = 0;
    K.setPhase(s.ph);
    setAsk(s.kind === 'ask' && !wait);
  }
  function arm() {
    clearTimeout(t1); const s = S[i]; if (!s || done || s.kind !== 'do') return;
    t1 = setTimeout(() => {
      if (rings.length) return;                                   // already showing where
      const b = live.querySelector('[data-show]'), p = live.querySelector('.c-nudge'); if (b) b.classList.add('nudge'); if (p) p.hidden = false;
    }, 14000 / K.SPEED);
  }
  /* Nadia's lines for this step first, then the coach's voice; the card is ready at once, so nobody waits */
  async function speak(s, quiet) {
    const my = ++token;
    let spoke = false;
    for (const id of s.pre && !s.preDone ? s.pre : []) { if (my !== token) return; await A.say(who(id), id); spoke = true; if (Voice.on) await K.wait(350); }
    s.preDone = true;
    if (spoke && Voice.on) await new Promise((r) => setTimeout(r, 1000 / K.SPEED));   /* a breath between Nadia and Renée */
    if (my === token && s.kind === 'ask') {
      live.querySelectorAll('[data-ans]').forEach((b) => { b.disabled = false; });
      const m = live.querySelector('#cMode'); if (m) { m.className = 'c-mode ans'; m.innerHTML = IC.down + TR.answerHere; }
      setAsk(true);
    }
    if (my !== token || quiet || done) return;
    Voice.say(s.id); if (S[i + 1]) Voice.warm(S[i + 1].id);
  }
  function go(k, quiet) {
    clearTimeout(t1); i = k; answered = false;
    if (i >= S.length) return finish();
    const s = S[i];
    if (s.kind === 'do' && s.done()) return go(k + 1, quiet);
    const wasAsk = asking;
    draw(); pulse();
    if (wasAsk && s.kind === 'do') backToScreen();
    pend = s.kind === 'do' ? [{ sel: () => A.sel(s.want()) }] : (s.read || []).map((r) => ({ sel: r[0], tag: r[1], pos: r[2] }));
    setRings([]);                                                   // the learner looks first; the ring comes on request or after a slip
    speak(s, quiet);
    arm();
  }
  function reveal() { if (!rings.length && pend.length) setRings(pend); const b = live.querySelector('[data-show]'); if (b) b.classList.remove('nudge'); }
  function slip(msg, sayId, info) {
    slips++; setFb(msg || C.s_generic, ''); pulse(); missAt(info); reveal();
    Voice.say(sayId || 's_generic', { once: !sayId || sayId === 's_generic' ? false : true });
    body.scrollTop = body.scrollHeight; arm();
  }
  /* the right answer: you say it on the call first (and Nadia answers), then Renée's feedback and Continue */
  async function answer(a) {
    const s = S[i];
    if (a === s.ok) {
      answered = true; const my = ++token;
      live.querySelectorAll('[data-ans]').forEach((b) => { b.disabled = true; b.classList.toggle('picked', b.dataset.ans === a); });
      setAsk(false); setFb('');
      for (const id of s.say || []) { if (my !== token) return; await A.say(who(id), id); if (Voice.on) await K.wait(350); }
      if (my !== token || done) return;
      setFb(C[s.good], 'good'); live.querySelector('.rowb').innerHTML = `<button class="btn" type="button" id="cNext">${TR.cont}</button>`;
      Voice.say(s.good); const b = live.querySelector('#cNext'); if (b) b.focus({ preventScroll: true }); body.scrollTop = body.scrollHeight;
    } else {
      slips++; setFb(C[s.bad], ''); pulse(); reveal(); Voice.say(s.bad, { once: true });
      const b = live.querySelector(`[data-ans="${a}"]`); if (b) b.disabled = true; body.scrollTop = body.scrollHeight;
    }
  }
  function show() {
    reveal(); clearTimeout(t1);
    const s = S[i], t = s.kind === 'do' ? A.el(s.want()) : (s.read && document.querySelector(s.read[0][0]));
    if (t && t.closest('#content, .dlg-box')) t.scrollIntoView({ block: 'center', behavior: K.reduced() ? 'auto' : 'smooth' });
    ringEls.forEach((e) => { e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; });
  }
  live.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || done) return;
    if (b.id === 'cNext') go(i + 1);
    else if (b.dataset.ans && !answered) answer(b.dataset.ans);
    else if (b.dataset.show) show();
    else if (b.id === 'cReady') go(0);
  });

  /* ---------- what the case screen does when the learner acts: the right step goes on, anything else gets the hint ---------- */
  function after() { const s = S[i]; if (s && s.kind === 'do' && s.done()) go(i + 1); }
  A.on('act', (act, info) => {
    if (!started || done || i < 0) { if (act === 'vdob' || act === 'vpost') setTimeout(A.render); return false; }
    const s = S[i], c = act.indexOf(':'), k = c < 0 ? act : act.slice(0, c), v = c < 0 ? '' : act.slice(c + 1);
    const block = () => { if (k === 'vdob' || k === 'vpost' || k === 'saddr') setTimeout(A.render); };     // a blocked checkbox goes back to what the record says
    /* always fine: typing, the log outcome, keeping a form open */
    if (k === 'rtext' || k === 'tnote' || k === 'logout' || k === 'rkeep') { A.exec(act, info); return false; }
    /* backing out of a dialog: the step before it comes back, quietly */
    if (k === 'scancel' && st().dlg === 'ship') { A.exec(act); go(idx('t7'), true); return false; }
    if (k === 'rcancel' && st().dlg === 'report') { A.exec(act); return false; }
    if (k === 'rclose' && st().dlg === 'report') { A.exec(act); go(idx('t10'), true); return false; }
    if ((k === 'tcancel' && st().dlg === 'task') || (k === 'logcancel' && st().dlg === 'log')) { A.exec(act); return false; }
    /* step by step */
    if (s.kind === 'do') {
      if (s.id === 't8' && k === 'sdate' && (v === 'dec30' || v === 'jan4')) { slip(C.t8_bad, 't8_bad', info); return false; }
      if (k === 'rprod' && st().dlg === 'report') {
        A.exec(act, info);
        if (s.id === 't11') { if (v === 'corvela') after(); else slip(null, null, info); }
        else if (v !== 'corvela') { go(idx('t11'), true); slip(null, null, info); }
        return false;
      }
      if (k === 'rchip' && st().dlg === 'report' && (s.id === 't12' || s.id === 't13')) {
        A.exec(act, info);
        if (v === '4' && f().chips[4]) { if (s.id === 't13') go(idx('t12'), true); slip(C.t12_bad, 't12_bad', info); return false; }
        if (s.id === 't13' && !chipsOk()) go(idx('t12'), true); else if (s.id === 't12' && chipsOk()) after();
        else if (s.id === 't12' && v === '4') { const b = live.querySelector('.fbx'); if (b) b.innerHTML = ''; }
        return false;
      }
      if (k === 'rser' && st().dlg === 'report' && s.id === 't13') {
        A.exec(act, info); if (v === 'yes') slip(C.t13_bad, 't13_bad', info); else setFb('');
        return false;
      }
      if (s.id === 't13' && k === 'rsend' && f().ser !== 'no') { slip(f().ser === 'yes' ? C.t13_bad : null, f().ser === 'yes' ? 't13_bad' : null, info); return false; }
      if (s.id === 't15' && st().dlg === 'task' && (k === 'ttype' || k === 'twhen')) {
        A.exec(act, info); if (!s.ok(act)) slip(null, null, info); else setFb('');
        return false;
      }
      if (s.ok(act)) {
        A.exec(act, info);
        after(); return false;
      }
    }
    if (s.kind === 'ask') { block(); wiggle(); return false; }     // a click in the case screen while a question waits: point at the card, no penalty
    block(); slip(null, null, info);
    return false;
  });

  function finish() {
    done = true; clearTimeout(t1); setRings([]); setAsk(false); K.setPhase(NP); token++;
    live.innerHTML = `<p class="c-part">${TR.complete}</p><h2 class="c-do" tabindex="-1">${TR.doneTitle}</h2>`;
    K.report({ done: true, slips });
    const fin = () => {
      Voice.say('done');
      const o = K.overlay(`<div class="hello">${K.portrait('renee', 'Renée Tremblay')}<div><p class="eyebrow">${TR.complete}</p><h2 id="ovT">${TR.doneTitle}</h2>
        <p>${C.done}</p><p>${slips ? TR.slipsN.replace('{n}', slips === 1 ? 'once' : slips + ' times') : TR.slips0}</p>
        ${K.EMBED ? `<p>${TR.scroll}</p>` : ''}
        <div class="btns"><button class="go" type="button" id="again">${TR.replay}</button></div><p class="fine">${LN.UI.disclaimer}</p></div></div>`);
      o.querySelector('#again').onclick = () => { Voice.stop(); location.reload(); };
    };
    setTimeout(fin, 2600 / K.SPEED);           // a beat to see the call end and hear Nadia's goodbye
  }

  /* ---------- start ---------- */
  live.innerHTML = `<p class="c-part">${TR.before}</p><h2 class="c-do" tabindex="-1">${TR.beforeText}</h2>`;
  const start = K.overlay(`<div class="hello">${K.portrait('renee', 'Renée Tremblay')}<div><p class="eyebrow">${TR.eyebrow}</p><h2 id="ovT">${TR.startTitle}</h2>
    <p>${TR.startText}</p><p>${TR.startText2}</p>
    <div class="btns"><button class="go" type="button" id="start">${TR.start}</button>${K.canFs ? `<button class="go alt" type="button" id="startFs">${TR.startFs}</button>` : ''}</div>
    <p class="fine">${LN.UI.practice} ${LN.UI.disclaimer}</p></div></div>`);
  function begin(fs) {
    if (fs) K.goFs();
    start.close(false); started = true; K.report({ started: true });
    live.innerHTML = `<p class="c-part">${TR.before}</p><h2 class="c-do" tabindex="-1">${C.intro}</h2><div class="rowb"><button class="btn" type="button" id="cReady">${TR.ready}</button></div>`;
    Voice.say('intro'); Voice.warm('t1');
    const ready = live.querySelector('#cReady'); if (ready) ready.focus({ preventScroll: true });
    const a = el('otag', TR.otag[0]), b = el('otag', TR.otag[1]);
    a.style.left = '500px'; a.style.top = '46%'; b.style.left = (K.W - 180) + 'px'; b.style.bottom = '40px';
    [a, b].forEach((x) => { x.setAttribute('aria-hidden', 'true'); hud.appendChild(x); });
    setTimeout(() => { a.remove(); b.remove(); }, 5400);
    if (ready) ready.addEventListener('click', () => { a.remove(); b.remove(); });
  }
  start.querySelector('#start').onclick = () => begin(false);
  const sf = start.querySelector('#startFs'); if (sf) sf.onclick = () => begin(true);
  requestAnimationFrame(tick);

  /* ---------- QA (?qa=1): a full run with two deliberate slips (a late delivery date and the delivery chip) ---------- */
  K.qa({
    state: () => ({ mode: 'try', step: done ? 'done' : i < 0 ? (started ? 'intro' : 'start') : S[i].id, view: A.st.view, dialog: A.st.dlg, clock: A.st.clock, slips }),
    async autoplay() {
      let n = 0; const seen = new Set();
      await K.click('#start'); n++;
      await K.click(await K.until(() => $('#cReady'), 4000, 'the I’m ready button')); n++;
      let tried8 = false, tried12 = false;
      while (!done) {
        if (n > 80) throw new Error('QA: Try did not finish in 80 actions; stuck at ' + S[i].id);
        const s = S[i];
        if (s.kind === 'do') {
          if (!seen.has(s.id)) {
            seen.add(s.id);
            if (rings.length) throw new Error('QA: the ring showed before Show me where at ' + s.id);
            await K.click('[data-show]'); n++;
          }
          if (s.id === 't8' && !tried8 && f().addr) { tried8 = true; await K.click(A.sel('sdate:dec30')); n++; if (!/after her next dose/.test(live.textContent)) throw new Error('QA: Dec 30 did not get t8_bad'); if (f().date) throw new Error('QA: Dec 30 was accepted'); continue; }
          if (s.id === 't12' && !tried12 && f().chips[0]) { tried12 = true; await K.click(A.sel('rchip:4')); n++; if (!/delivery isn't part/.test(live.textContent)) throw new Error('QA: the delivery chip did not get t12_bad'); continue; }
          const want = s.want();
          await K.until(() => A.el(want) && ringEls[0] && ringEls[0].style.display === 'block', 4000, 'the ring on ' + want);
          if (want === 'rprod') await K.pick(A.sel('rprod'), 'corvela'); else await K.click(A.sel(want));
        }
        else { await K.click(await K.until(() => { const b = $(`[data-ans="${s.ok}"]`); return b && !b.disabled && b; }, 8000, 'the answers')); await K.click(await K.until(() => $('#cNext'), 20000, 'Continue')); n++; }
        n++; await K.wait(160);
      }
      await K.until(() => $('.ov #again'), 6000, 'the end overlay');
      const z = A.st;
      if (!(z.ship.nadia && z.ship.nadia.date === 'dec18')) throw new Error('QA: the Dec 18 delivery was not booked');
      const r = (z.reports.nadia || [])[0];
      if (!r || r.late || r.prod !== 'corvela' || r.ser !== 'no' || r.chips[4]) throw new Error('QA: the report was not sent as expected');
      if (!z.tasks.some((t) => t.type === 'nurse' && t.when === 'Today 2:00 PM')) throw new Error('QA: no nurse callback at 2:00 PM');
      if (z.call.state !== 'ended') throw new Error('QA: the call was not logged');
      return { ok: true, steps: n, slips };
    }
  });
})();
