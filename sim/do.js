/* Do: "On your own: Wednesday morning". Same app and stage as Try, no coach, no rings unless the learner asks for a hint.
   Three calls, four decisions, ten checks worth 10 points (5 with a hint, 0 for a slip), three badges (shown at the end), then the morning after.
   Every call is heard from both sides: the caller's lines and yours (CALLERS) play in the call bar and the speech bubble, one at a time,
   and while they play the case screen waits ("On the call"). Then the narrator reads the next step (DO.tasks), which lights up on the right.
   After a decision: your line, then the caller's reply or what it leads to, then the feedback; the score moves after that, the outcomes
   when the card closes. Copy is in lines.js DO, CALLERS and OUTCOMES. Phases:
     g       9:10 AM  Lisa calls about her father, Gordon; decision 1 when his Consent tab has been open 2 s,
                      or when the learner tries Coverage first (checks 1 and 2). The call then ends.
     v0      10:05 AM open Victor's case and call; v0v verify (not scored); then decision 2 (check 3)
     vrep             the safety report (checks 4 to 6); decision 3 when the form is complete, before it's sent (check 7)
     vsend            send it (on time after A, late after B or C)
     vtask            a nurse callback (check 8)
     vrenew           the renewal, End call, Save log (not scored)
     j0      11:30 AM call Joan; j0v verify; decision 4 (check 9)
     jbridge          Request bridging extension (check 10)
     jend             End call, Save log, then the morning after. */
(function () {
  'use strict';
  const K = window.Kit; if (K.MODE !== 'do') return;
  const A = window.App, LN = window.LINES, D = LN.DO, CL = LN.CALLERS, OU = LN.OUTCOMES, $ = K.$, el = K.el, IC = K.IC, stage = K.stage, hud = K.hud, Voice = K.Voice, ART = K.ART;
  const MT = D.meters;

  document.body.classList.add('prac'); stage.classList.add('prac');
  document.body.appendChild(el('rot', `<p><b>${LN.UI.rotate[0]}</b>${LN.UI.rotate[1]}</p>`));
  A.cfg.lateBanner = D.lateBanner; A.cfg.lateText = D.lateSend;
  A.mount($('#app')); A.reset(A.SCN.wed());
  window.addEventListener('resize', K.fit); K.fit();
  K.bar(D.barTitle, D.steps);
  const photo = (id, o) => K.photo(id, Object.assign({ pos: 24, alt: 'AI-generated photograph' }, o || {}));

  /* ---------- the ten checks, the score and the badges (the badges show at the end) ---------- */
  const CK = D.checks.map((label, j) => ({ n: j + 1, label, st: null, pts: 0 }));
  const hintUsed = {};
  const score = () => CK.reduce((s, c) => s + c.pts, 0);
  const BADGE = [[1, 2], [3, 4, 5, 6, 7], [9, 10]];
  const earned = () => BADGE.map((ns) => ns.every((n) => CK[n - 1].st === 'ok'));
  const TICK = '<path d="m8.300 12.400 2.600 2.600 4.900-5.200" fill="none" stroke="var(--mk)" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>';
  const B_ICON = [
    '<path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z" fill="currentColor"/><path d="m9.200 15.300 2 2 3.800-4" fill="none" stroke="var(--mk)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    '<path d="M12 2 4 5v6c0 5.100 3.400 9.700 8 11 4.600-1.300 8-5.900 8-11V5z" fill="currentColor"/>' + TICK,
    '<path d="M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2z" fill="currentColor"/><path d="m8.300 14.200 2.600 2.600 4.900-5.200" fill="none" stroke="var(--mk)" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>'
  ];
  const LOCK = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>';
  const medal = (j, on, pop) => `<span class="medal${on ? ' on' : ''}${pop ? ' pop' : ''}" aria-hidden="true"><svg viewBox="0 0 24 24">${B_ICON[j]}</svg>${on ? '' : LOCK}</span>`;
  const M = { safety: 'n', joan: 'due', joanShown: false };
  const soundBtn = () => `<button class="c-ic" type="button" id="dSnd" aria-pressed="${Voice.on}" aria-label="Sound" title="${Voice.on ? 'Turn the sound off' : 'Turn the sound on'}">${Voice.on ? IC.on : IC.off}</button>`;
  /* the card, top to bottom: which call, the next step (the one thing to look at), the score, and only the outcomes at stake */
  const card = el('side-card dshift', `<div class="dh"><h2 id="dT">${D.cardTitle}</h2><span class="dclock">${A.IC.clock}<span class="sr">Time: </span><span id="dClock"></span></span>${soundBtn()}</div>
    <div class="c-body"><button class="sblock" type="button" id="dBlocked" hidden>Sound is blocked. Select here to turn it on.</button>
      <p class="dcall" id="dCall"></p>
      <section class="dnext" id="dNext" aria-live="polite" aria-atomic="true"><p class="dnl" id="dNl"></p><p class="dtask" id="dTask"></p><div id="dMsg"></div></section>
      <p class="dscore"><span>${D.scoreLabel}</span><b id="dScore">0</b><span>of 100</span><i class="dplus" id="dPlus" aria-hidden="true"></i></p>
      <h3 class="dsub">${D.outcomesLabel}</h3><ul class="meters" id="dMeters"></ul></div>
    <div class="rep-f"><button class="btn sec" type="button" id="dHint">${D.hint}</button><p class="dhl">${D.hintLabel}</p></div>`, 'aside');
  card.setAttribute('aria-labelledby', 'dT'); hud.appendChild(card);
  const dMsg = card.querySelector('#dMsg'), dBl = card.querySelector('#dBlocked'), dNext = card.querySelector('#dNext');
  function wireSound() { card.querySelector('#dSnd').onclick = () => { Voice.set(!Voice.on); card.querySelector('#dSnd').outerHTML = soundBtn(); wireSound(); card.querySelector('#dSnd').focus(); }; }
  wireSound();
  dBl.onclick = () => { Voice.unblock(); card.querySelector('#dSnd').outerHTML = soundBtn(); wireSound(); };
  Voice.onBlocked((v) => { dBl.hidden = !v; });
  let shownScore = 0;
  function drawScore() {
    const v = score(), sc = card.querySelector('#dScore'), up = v - shownScore; shownScore = v;
    if (sc.textContent !== String(v)) sc.textContent = String(v);
    if (up > 0 && !K.reduced()) { const pl = card.querySelector('#dPlus'); pl.textContent = '+' + up; pl.classList.remove('go'); void pl.offsetWidth; pl.classList.add('go'); }
  }
  function drawMeters(flash) {
    const sm = { due: ['due', MT.safetyDue, A.IC.clock], ok: ['ok', MT.safetyOk, A.IC.check], late: ['bad', MT.safetyLate, A.IC.warn], sentlate: ['bad', MT.safetySentLate, A.IC.warn] }[M.safety];
    const jm = { due: ['due', MT.joanRisk, A.IC.clock], ok: ['ok', MT.joanOk, A.IC.check], bad: ['bad', MT.joanBad, A.IC.warn] }[M.joan];
    const row = (k, st, ic, name) => `<li class="meter ${st[0]}${flash === k ? ' flash' : ''}"><span class="mic">${ic}</span><span class="mt"><b>${name}</b><span class="ms">${st[2] || ''}${st[1]}</span></span></li>`;
    const rows = (sm ? row('safety', sm, A.IC.shield, MT.safety) : '') + (M.joanShown ? row('joan', jm, A.IC.cal, MT.joan) : '');
    card.querySelector('#dMeters').innerHTML = rows || `<li class="mnone">${D.none}</li>`;
  }
  /* outcome changes wait until the decision card has closed, so they don't arrive with everything else */
  let held = [];
  function meter(k, v) { if (carded) { held.push([k, v]); return; } M[k] = v; drawMeters(K.reduced() ? '' : k); }
  function release() { const h = held; held = []; h.forEach(([k, v]) => meter(k, v)); }
  function resolve(n, ok, why) {
    const c = CK[n - 1]; if (c.st) return;
    const h = !!hintUsed[n];
    c.st = ok ? (h ? 'half' : 'ok') : 'slip'; c.pts = ok ? (h ? 5 : 10) : 0;
    if (hint === n) hint = 0;
    if (!ok && why) msg(why, 'slip');
    drawScore();
  }
  /* the next step: lit up, read aloud, and the only instruction on screen */
  let taskId = '';
  function setTask(id) {
    const x = card.querySelector('#dTask'), t = D.tasks[id]; taskId = id; msg('');
    dNext.className = 'dnext go'; card.querySelector('#dNl').innerHTML = `${IC.left}${D.nextStep}`;
    x.textContent = t;
    if (!K.reduced()) { dNext.classList.remove('newtask'); void dNext.offsetWidth; dNext.classList.add('newtask'); }
    Voice.say(id, { text: t });
  }
  function setListen(who) {
    dNext.className = 'dnext listen'; card.querySelector('#dNl').innerHTML = `${A.IC.headset}${D.onCall}`;
    card.querySelector('#dTask').textContent = D.listen.replace('{who}', who); msg('');
  }
  const setCall = (n, who) => { card.querySelector('#dCall').textContent = `${D.callOf.replace('{n}', n)} · ${who}`; };
  function msg(t, cls) { dMsg.innerHTML = t ? `<p class="dmsg ${cls || ''}">${t}</p>` : ''; }
  drawScore(); drawMeters();

  /* ---------- both sides of the call, one line at a time; the case screen waits while they talk ---------- */
  let talking = false, talkWho = '', tk = 0;
  async function talk(lines, who) {
    const my = ++tk; talking = true; talkWho = who; setListen(who);
    for (const [pid, id] of lines) { if (my !== tk) return; await A.say(pid, id); await K.wait(Voice.on ? 450 : 200); }
    if (my === tk) talking = false;
  }

  /* ---------- the hint: a ring on the next control; that check can then earn 5 at most ---------- */
  let hint = 0, hintKey = '', phase = 'start', carded = false, t0 = 0;
  const S = () => A.st, F = () => A.st.f || {};
  const onCase = (cid) => S().view === 'case' && S().cid === cid;
  const openPath = (cid) => (S().view === 'calls' ? 'call:' + cid : 'nav:calls');
  function verifyPath(cid) {
    if (!onCase(cid)) return openPath(cid);
    if (!(S().call && S().call.state === 'live' && S().call.cid === cid)) return 'callstart';
    return (S().vf[cid] || {}).dob ? 'vpost' : 'vdob';
  }
  function hintNow() {          // [check number, data-t key]
    const f = F();
    switch (phase) {
      case 'g': return [1, onCase('gordon') ? 'tab:consent' : openPath('gordon')];
      case 'v0': case 'v0v': return [0, verifyPath('victor')];
      case 'j0': case 'j0v': return [0, verifyPath('joan')];
      case 'vrep': case 'vsend':
        if (S().dlg !== 'report') return [phase === 'vrep' ? 4 : 0, onCase('victor') ? (S().drafts.victor && S().tab !== 'safety' ? 'tab:safety' : S().drafts.victor ? 'report2' : 'report') : openPath('victor')];
        if (phase === 'vsend') return [CK[6].st ? 0 : 7, 'rsend'];
        if (f.prod !== 'corvela') return [5, 'rprod'];
        { const c = f.chips; if (c[3]) return [5, 'rchip:3']; const j = [0, 1, 2].find((x) => !c[x]); if (j != null) return [5, 'rchip:' + j]; }
        if (f.ser !== 'yes') return [6, 'rser:yes'];
        return [0, 'rsend'];
      case 'vtask':
        if (S().dlg === 'task') return [8, f.type !== 'nurse' ? 'ttype:nurse' : f.when == null ? 'twhen:0' : 'tcreate'];
        return [8, S().view === 'tasks' ? 'newtask' : 'nav:tasks'];
      case 'vrenew':
        if (S().dlg === 'log') return [0, 'logsave'];
        if (S().renewed.victor) return [0, 'endcall'];
        return [0, onCase('victor') ? (S().tab === 'coverage' ? 'renew' : 'tab:coverage') : openPath('victor')];
      case 'jbridge':
        if (S().dlg === 'bridge') return [10, 'bsubmit'];
        return [10, onCase('joan') ? (S().tab === 'coverage' ? 'bridge' : 'tab:coverage') : openPath('joan')];
      case 'jend': return [0, S().dlg === 'log' ? 'logsave' : 'endcall'];
    }
    return [0, null];
  }
  card.querySelector('#dHint').onclick = () => {
    if (carded) { msg(D.answerFirst, 'quiet'); return; }
    if (talking) { msg(D.waitTalk.replace('{who}', talkWho), 'quiet'); return; }
    const h = hintNow();
    if (!h[1]) { msg(D.notThis, 'quiet'); return; }
    if (h[0] && !CK[h[0] - 1].st) { if (!hintUsed[h[0]]) msg(D.hintUsed, 'quiet'); hintUsed[h[0]] = true; hint = h[0]; } else hint = -1;
    hintKey = h[1];                                                 // the ring marks this one control, and goes once it's used
    const t = A.el(h[1]); if (t && t.closest('#content, .dlg-box')) t.scrollIntoView({ block: 'nearest', behavior: K.reduced() ? 'auto' : 'smooth' });
  };
  const ring = el('ring'); ring.setAttribute('aria-hidden', 'true'); ring.style.display = 'none'; hud.appendChild(ring);
  A.cfg.avoid = () => (ring.style.display === 'block' && hintKey ? [A.el(hintKey)] : []);
  function tick() {
    let show = false;
    if (hint && !carded && !talking) {
      const h = hintNow(), t = h[1] && A.el(h[1]);
      if (h[1] !== hintKey) { hint = 0; hintKey = ''; }
      else if (t && t.getClientRects().length) {
        const r = K.rectOf(t), box = t.closest('#content, .dlg-box'), v = box ? K.rectOf(box) : null;
        const top = v ? Math.max(r.y, v.y) : r.y, bot = v ? Math.min(r.y + r.h, v.y + v.h) : r.y + r.h;
        if (bot - top > 4) { show = true; Object.assign(ring.style, { left: r.x - 6 + 'px', top: top - 6 + 'px', width: r.w + 12 + 'px', height: bot - top + 12 + 'px' }); }
      }
    }
    ring.style.display = show ? 'block' : 'none';
    const c = card.querySelector('#dClock'); if (c.textContent !== A.st.clock) c.textContent = A.st.clock;
    requestAnimationFrame(tick);
  }

  /* ---------- decision cards: they cover the app area, never the card. The question is read; after a choice you say it,
     then the caller answers (or the narrator says what it leads to), then the feedback, then the score ---------- */
  function trap(c, first) {
    c.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); return; }       // a choice is needed
      if (e.key !== 'Tab') return;
      const f = Array.from(c.querySelectorAll('button:not([disabled])'));
      if (!f.length) { e.preventDefault(); return; }
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === first)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
  }
  const nameOfPid = { lisa: 'Lisa', victor: 'Victor Santos', joan: 'Joan Mackenzie' };
  let dk = 0;
  function decide(dec, onPick) {
    return new Promise((res) => {
      carded = true; const win = $('#win'), back = document.activeElement, pid = dec.who, my = ++dk;
      const opts = dec.opts, spoken = (x) => x[6] || x[1];
      const said = dec.pre || dec.recap;                           // what the caller just said stays on the card (read aloud only for pre)
      const pre = said ? `<p class="mquote mpre">${A.avatar(said[0])}<span><b>${nameOfPid[said[0]]}</b>“${CL[said[1]]}”</span></p>` : '';
      const c = el('mc', `<div class="mpic">${photo(dec.pic, { ini: A.initials(pid) })}</div><div class="mpanel">
        <p class="mlab">${dec.label}</p>${pre}<h2 class="mq" id="mcH" tabindex="-1">${dec.q}</h2>
        <div class="mopts" role="group" aria-labelledby="mcH">${opts.map((x) => `<button class="mopt" type="button" data-o="${x[0]}"><span class="who"><b>${x[0]}</b>${dec.act ? 'You' : 'You say'}</span><span>${dec.act ? x[1] : '“' + x[1] + '”'}</span></button>`).join('')}</div>
        <div class="mout" aria-live="polite"></div><div class="mbtn"></div></div>`);
      c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-labelledby', 'mcH');
      win.setAttribute('inert', ''); stage.appendChild(c);
      const h = c.querySelector('#mcH'); trap(c, h); h.focus({ preventScroll: true });
      const out = c.querySelector('.mout'), bt = c.querySelector('.mbtn');
      let picked = false, fbShown = false;
      dNext.className = 'dnext go'; card.querySelector('#dNl').innerHTML = `${IC.left}${D.yourTurn}`; card.querySelector('#dTask').textContent = dec.act ? D.chooseDo : D.chooseSay; msg('');
      (async () => {                                               // the caller's line, if any, then the question, read aloud
        if (dec.pre) { await Voice.say(dec.pre[1], { wait: true, text: CL[dec.pre[1]] }); await K.wait(300); }
        if (!picked && my === dk) Voice.say(dec.id + '_q', { text: dec.q });
      })();
      c.querySelector('.mopts').addEventListener('click', async (e) => {
        const b = e.target.closest('.mopt'); if (!b || picked) return; picked = true;
        const x = opts.find((y) => y[0] === b.dataset.o), ok = x[0] === dec.ok, q = x[5], me = ++dk;
        c.classList.add('picked');
        out.innerHTML = `<p class="mpick mme">${A.avatar('you')}<span><b>You</b>“${spoken(x)}”</span></p>`;
        bt.innerHTML = `<button class="btn lnk" type="button" id="mSkip">${D.skip}</button>`;
        const sk = bt.querySelector('#mSkip'); sk.focus({ preventScroll: true });
        const fb = () => {
          if (fbShown) return; fbShown = true; dk++; Voice.stop();
          if (q && !out.querySelector('.mquote')) out.insertAdjacentHTML('beforeend', `<p class="mquote">${A.avatar(dec.who)}<span><b>${q[0]}</b>“${CL[q[1]]}”</span></p>`);
          if (!q && x[2] && !out.querySelector('.mplay')) out.insertAdjacentHTML('beforeend', `<p class="mplay">${x[2]}</p>`);
          if (x[4] && ART[x[4]] && !c.querySelector('.mpic .cons')) c.querySelector('.mpic').insertAdjacentHTML('beforeend', photo(x[4], { cls: 'cons' }));
          out.insertAdjacentHTML('beforeend', `<p class="mfb ${ok ? 'ok' : 'no'}"><i aria-hidden="true">${ok ? '✓' : '!'}</i><span>${x[3]}</span></p>`);
          bt.innerHTML = '<button class="btn lt" type="button" id="mNext">Continue</button>';
          const n = bt.querySelector('#mNext'); n.focus({ preventScroll: true });
          let scored = false; const doPick = () => { if (!scored) { scored = true; onPick(ok, x); } };
          setTimeout(doPick, 700 / K.SPEED);                                          // the score moves a beat after the feedback
          n.onclick = () => { doPick(); Voice.stop(); c.remove(); win.removeAttribute('inert'); carded = false; dNext.className = 'dnext'; release(); if (back && document.contains(back) && !back.closest('[inert]')) back.focus({ preventScroll: true }); res(ok); };
        };
        sk.onclick = fb;
        /* 1. you say it */
        await Voice.say(dec.id + '_' + x[0], { wait: true, text: spoken(x) });
        if (me !== dk) return; await K.wait(350);
        /* 2. the caller answers, or the narrator says what it leads to (with its picture) */
        if (me !== dk) return;
        if (x[4] && ART[x[4]]) c.querySelector('.mpic').insertAdjacentHTML('beforeend', photo(x[4], { cls: 'cons' }));
        if (q) { out.insertAdjacentHTML('beforeend', `<p class="mquote">${A.avatar(dec.who)}<span><b>${q[0]}</b>“${CL[q[1]]}”</span></p>`); await Voice.say(q[1], { wait: true, text: CL[q[1]] }); }
        else if (x[2]) { out.insertAdjacentHTML('beforeend', `<p class="mplay">${x[2]}</p>`); await Voice.say(dec.id + '_' + x[0] + '_n', { wait: true, text: x[2] }); }
        if (me !== dk) return; await K.wait(300);
        /* 3. the feedback */
        if (me === dk) fb();
      });
    });
  }
  function timeCard(t) {
    return new Promise((res) => {
      carded = true;
      const tc = el('timecard', `<div><b>${t[0]}</b><span>${t[1]}</span><button class="tcb" type="button" id="tcGo">Continue</button></div>`);
      tc.setAttribute('role', 'dialog'); tc.setAttribute('aria-modal', 'true'); tc.setAttribute('aria-label', t[0] + '. ' + t[1]);
      $('#win').setAttribute('inert', ''); stage.appendChild(tc);
      const b = tc.querySelector('#tcGo'); b.focus({ preventScroll: true });
      tc.addEventListener('keydown', (e) => { if (e.key === 'Tab') { e.preventDefault(); b.focus(); } });
      b.onclick = () => { tc.remove(); $('#win').removeAttribute('inert'); carded = false; release(); res(); };
    });
  }

  /* ---------- what the case screen allows, task by task: wrong cases and tabs are never slips ---------- */
  const callFor = { v0: 'victor', v0v: 'victor', j0: 'joan', j0v: 'joan' };
  const victorCall = ['vrep', 'vsend', 'vtask', 'vrenew'];
  A.on('act', (act, info) => {
    const c = act.indexOf(':'), k = c < 0 ? act : act.slice(0, c), v = c < 0 ? '' : act.slice(c + 1);
    if (phase === 'start' || phase === 'after' || carded) return false;
    if (talking) { msg(D.waitTalk.replace('{who}', talkWho), 'quiet'); if (k === 'vdob' || k === 'vpost') setTimeout(A.render); return false; }
    const no = (t) => { msg(t || D.notThis, 'quiet'); if (k === 'vdob' || k === 'vpost') setTimeout(A.render); return false; };
    if (k === 'call') { const r = S().calls.find((x) => x.id === v); if (r && r.done) return no(); return true; }
    if (phase === 'g' && k === 'tab' && v === 'coverage' && S().cid === 'gordon' && !gConsent) { clearTimeout(gT); resolve(1, false, D.notThis); dec1(); return false; }
    if (k === 'callstart') return (phase === 'v0' || phase === 'j0') && S().cid === callFor[phase] ? true : no();
    if (k === 'vdob' || k === 'vpost') return (phase === 'v0v' || phase === 'j0v') && S().cid === callFor[phase] ? true : no();
    if (k === 'report' || k === 'report2') return (phase === 'vrep' || phase === 'vsend') && S().cid === 'victor' ? true : no();
    if (k === 'newtask') return phase === 'vtask' ? true : no();
    if (k === 'renew') return phase === 'vrenew' ? true : no();
    if (k === 'bridge') return phase === 'jbridge' ? true : no();
    if (k === 'ship') return no();
    if (k === 'endcall') return (phase === 'vrenew' && S().renewed.victor) || phase === 'jend' ? true : no();
    if (k === 'rsend' && phase === 'vrep' && S().cid === 'victor') { form(true); return false; }
    if (k === 'tcreate' && phase === 'vtask') { taskSlip = F().type !== 'nurse'; return true; }
    return true;
  });
  let gConsent = false, gT = 0, taskSlip = false, formDone = false, dec3ok = null;
  A.on('did', (act) => {
    if (phase === 'g') {
      if (S().view === 'case' && S().cid === 'gordon' && S().tab === 'consent') {
        if (!gT) { gConsent = true; gT = setTimeout(() => { if (phase === 'g' && S().tab === 'consent' && S().cid === 'gordon' && S().view === 'case') { resolve(1, true); dec1(); } else gT = 0; }, 2000 / K.SPEED); }
      } else if (gT) { clearTimeout(gT); gT = 0; }
    }
    if (act.indexOf('call:') === 0 && S().view === 'case') { const want = { g: 'gordon', v0: 'victor', v0v: 'victor', j0: 'joan', j0v: 'joan', jbridge: 'joan', jend: 'joan' }[phase] || (victorCall.includes(phase) ? 'victor' : ''); msg(want && S().cid !== want ? D.notThis : '', 'quiet'); }
  });
  A.on('dialog', (name) => {
    if (name === 'report' && phase === 'vrep' && S().f.cid === 'victor') { resolve(4, true); if (taskId !== 'd_t2f') setTask('d_t2f'); }
    if (name === 'report' && phase === 'vsend' && !dec3ok) { S().f.late = true; A.render(); }
  });
  A.on('form', () => { if (phase === 'vrep' && S().dlg === 'report' && S().f.cid === 'victor') form(false); });
  /* the report is complete (or Send is pressed): checks 5 and 6, a correction where needed, then decision 3 */
  function form(sendPressed) {
    const f = F(), rd = A.rowsDone(f);
    if (formDone || !rd.pr || !rd.ev || (!sendPressed && !f.ser)) return;
    formDone = true;
    const okProd = f.prod === 'corvela', okChips = f.chips[0] && f.chips[1] && f.chips[2] && !f.chips[3], okSer = f.ser === 'yes';
    if (!okProd) { f.prod = 'corvela'; f.corrProd = true; }
    if (!okChips) { f.chips = [true, true, true, false]; f.corrChips = true; }
    if (!okSer) { f.ser = 'yes'; f.corrSer = true; }
    resolve(5, okProd && okChips, !okProd ? D.slipProduct : D.slipChips);
    resolve(6, okSer, D.slipSerious);
    A.render();
    setTimeout(dec3, (okProd && okChips && okSer ? 600 : 2600) / K.SPEED);       // a correction gets time to be read first
  }

  /* ---------- the morning, in order ---------- */
  function dec1() {
    phase = 'gdec'; hint = 0;
    decide(D.dec1, (ok) => { resolve(2, ok); }).then(async () => {
      A.endCall('Call with Lisa ended. Offered to call Gordon or Diane today.');
      await timeCard(D.time2);
      A.setClock(D.time2[0]); A.go('calls'); setCall(2, 'Victor Santos');
      phase = 'v0'; setTask('d_t2');
    });
  }
  A.on('callstart', async (call) => {
    if (phase === 'v0' && call.cid === 'victor') {
      phase = 'v0talk'; await talk([['victor', 'v_hi'], ['you', 'y_v_hi'], ['victor', 'v_id']], 'Victor');
      phase = 'v0v'; setTask('d_t2v');
    } else if (phase === 'j0' && call.cid === 'joan') {
      phase = 'j0talk'; await talk([['joan', 'j_hi'], ['you', 'y_j_hi'], ['joan', 'j_id']], 'Joan');
      phase = 'j0v'; setTask('d_t3v');
    }
  });
  A.on('verified', async (cid) => {
    if (phase === 'v0v' && cid === 'victor') {
      phase = 'vdec';
      await talk([['you', 'y_v_how'], ['victor', 'v1']], 'Victor');
      await decide(D.dec2, (ok) => resolve(3, ok));
      meter('safety', 'due');
      phase = 'vrep'; setTask('d_t2b');
    } else if (phase === 'j0v' && cid === 'joan') {
      phase = 'jdec';
      await talk([['you', 'y_j_how'], ['joan', 'j1']], 'Joan');
      await decide(D.dec4, (ok) => { resolve(9, ok); meter('joan', ok ? 'due' : 'bad'); });
      phase = 'jbridge'; setTask('d_t3b');
    }
  });
  async function dec3() {
    phase = 'vdec3';
    dec3ok = await decide(D.dec3, (ok) => { if (!ok) { resolve(7, false); meter('safety', 'late'); } });
    phase = 'vsend';
    if (!dec3ok && S().dlg === 'report') { S().f.late = true; A.render(); }
    setTask(dec3ok ? 'd_t2s' : 'd_t2sl');
  }
  A.on('sent', async (rep) => {
    if (rep.cid !== 'victor') return;
    if (dec3ok) { resolve(7, true); meter('safety', 'ok'); } else meter('safety', 'sentlate');
    phase = 'vtalk'; await talk([['you', 'y_v_nurse']], 'Victor');
    phase = 'vtask'; setTask('d_t2c');
  });
  A.on('task', async (t) => {
    if (phase !== 'vtask') return;
    if (taskSlip) { t.type = 'nurse'; t.corr = true; A.render(); }
    resolve(8, !taskSlip, D.slipTask);
    const keep = taskSlip;
    phase = 'vtalk'; await talk([['you', 'y_v_renew']], 'Victor');
    phase = 'vrenew'; setTask('d_t2d'); if (keep) msg(D.slipTask, 'slip');
  });
  A.on('renewed', async (cid) => {
    if (phase !== 'vrenew' || cid !== 'victor') return;
    await talk([['victor', 'v_bye']], 'Victor');
    setTask('d_t2e');
  });
  A.on('bridged', async (cid) => {
    if (phase !== 'jbridge' || cid !== 'joan') return;
    resolve(10, true); if (CK[8].st !== 'slip') meter('joan', 'ok');
    phase = 'jtalk'; await talk([['you', 'y_j_bye'], ['joan', 'j_bye']], 'Joan');
    phase = 'jend'; setTask('d_t3c');
  });
  A.on('logged', async (cid) => {
    if (phase === 'vrenew' && cid === 'victor') {
      phase = 'vwait';
      await timeCard(D.time3);
      A.setClock(D.time3[0]); A.go('calls'); setCall(3, 'Joan Mackenzie'); M.joanShown = true; drawMeters('joan');
      phase = 'j0'; setTask('d_t3');
    } else if (phase === 'jend' && cid === 'joan') { phase = 'after'; setTimeout(morningAfter, 900 / K.SPEED); }
  });

  /* ---------- the morning after: three outcomes, the score, the badges and the time ---------- */
  async function morningAfter() {
    const E = D.after, ok = (n) => CK[n - 1].st === 'ok' || CK[n - 1].st === 'half';
    const secs = Math.round((performance.now() - t0) / 1000 * K.SPEED), tt = `${Math.floor(secs / 60)} min ${String(secs % 60).padStart(2, '0')} s`;
    const e = earned(), sc = score(), passed = sc >= 80 && !!e[1];
    K.setPhase(3);
    const pidOf = ['gordon', 'victor', 'joan'];
    const a = el('after', `<div class="ah"><h2 id="aT" tabindex="-1">${E.title}</h2>
        <div class="astat"><div><span>Score</span><b>${sc} of 100</b></div><div><span>${E.time}</span><b>${tt}</b></div><div class="apass ${passed ? 'ok' : 'no'}"><span>${E.passLabel}: ${E.passRule}</span><b>${passed ? E.passed : E.notYet}</b></div></div>
        <ul class="abadges">${D.badges.map((b, j) => `<li class="${e[j] ? 'on' : ''}" title="${e[j] ? b[1] : D.badgeLocked}">${medal(j, e[j], false)}<span>${b[0]}</span><span class="sr">${e[j] ? ', earned' : ', not earned'}</span></li>`).join('')}</ul></div>
      <ul class="ocards" role="list">${E.rows.map((r, j) => { const g = ok(r.n);
        return `<li class="ocard" data-j="${j}"><div class="op">${photo(g ? r.picGood : r.picPoor, { ini: A.initials(pidOf[j]) })}</div>
          <div class="ot"><h3>${r.who}<span class="lbl ${g ? 'ok' : 'no'}">${g ? A.IC.check : A.IC.warn}${g ? E.good : E.poor}</span></h3><p>${OU[g ? r.good : r.poor]}</p></div></li>`; }).join('')}</ul>
      <div class="afoot"><p class="rq" id="aRq" aria-live="polite"></p><div class="btns" style="display:flex;gap:10px">
        <button class="btn" type="button" id="aAgain">${E.again}</button><button class="btn sec" type="button" id="aBack">${E.back}</button></div></div>`);
    a.setAttribute('role', 'dialog'); a.setAttribute('aria-modal', 'true'); a.setAttribute('aria-labelledby', 'aT');
    [$('#win'), card, $('#bar')].forEach((x) => x.setAttribute('inert', ''));
    stage.appendChild(a); a.querySelector('#aT').focus({ preventScroll: true });
    trap(a, a.querySelector('#aT'));
    a.querySelector('#aAgain').onclick = () => { Voice.stop(); location.reload(); };
    a.querySelector('#aBack').onclick = () => {
      Voice.stop();
      if (K.EMBED) { try { if (document.fullscreenElement) document.exitFullscreen(); const t = window.parent.document.getElementById('shift'); if (t) t.scrollIntoView({ behavior: 'smooth' }); } catch (err) { /* another origin: the page is right below */ } }
      else location.href = '../lesson.html#do';
    };
    K.report({ done: true, score: sc, badges: D.badges.filter((_, j) => e[j]).map((b) => b[0]), passed });
    /* each outcome in turn: its card lights up and the narrator reads it, then Renée */
    const cards = a.querySelectorAll('.ocard');
    for (let j = 0; j < cards.length; j++) {
      if (!a.isConnected) return;
      cards.forEach((x) => x.classList.remove('now')); cards[j].classList.add('seen', 'now');
      const r = E.rows[j], id = ok(r.n) ? r.good : r.poor;
      await Voice.say(id, { wait: true, text: OU[id] });
      await K.wait(700);
    }
    if (!a.isConnected) return;
    await K.wait(400);                                  /* with the 700 above: a full second before Renée speaks */
    if (!a.isConnected) return;
    cards.forEach((x) => x.classList.remove('now'));
    a.querySelector('#aRq').innerHTML = `${K.portrait('renee', 'Renée Tremblay')}<span><b>Renée Tremblay</b>“${LN.COACH.d_done}”</span>`;
    Voice.say('d_done');
  }

  /* ---------- start ---------- */
  setCall(1, 'Gordon Wilkes'); dNext.className = 'dnext'; card.querySelector('#dNl').textContent = D.nextStep;
  const start = K.overlay(`<p class="eyebrow">${D.eyebrow}</p><h2 id="ovT">${D.title}</h2><p>${D.intro}</p>
    <ul class="roster">${D.roster.map((r) => `<li>${A.avatar(r[0])}<span><b>${r[1]}</b><span>${r[2]} · ${r[3]}</span></span></li>`).join('')}</ul>
    <div class="btns"><button class="go" type="button" id="start">Start</button>${K.canFs ? '<button class="go alt" type="button" id="startFs">Start in full screen</button>' : ''}</div>
    <p class="fine">${LN.UI.practice} ${LN.UI.disclaimer}</p>`);
  async function begin(fs) {
    if (fs) K.goFs();
    start.close(false); K.report({ started: true }); t0 = performance.now();
    K.setPhase(0);
    Voice.say('d_intro', { text: LN.COACH.d_intro });               // Renée, once, while the first time card shows
    await timeCard(D.time1);
    A.startCall({ cid: 'gordon', pid: 'lisa', name: 'Lisa, calling for Gordon Wilkes', phone: '(613) 555-0119', dir: 'Inbound' }); A.render();
    phase = 'gtalk'; await talk([['lisa', 'l1'], ['you', 'y_l_hi']], 'Lisa');
    phase = 'g'; setTask('d_t1');
  }
  start.querySelector('#start').onclick = () => begin(false);
  const sf = start.querySelector('#startFs'); if (sf) sf.onclick = () => begin(true);
  A.on('view', () => { const p = { gtalk: 0, g: 0, gdec: 0, v0: 1, v0talk: 1, v0v: 1, vdec: 1, vrep: 1, vdec3: 1, vsend: 1, vtalk: 1, vtask: 1, vrenew: 1, vwait: 1, j0: 2, j0talk: 2, j0v: 2, jdec: 2, jbridge: 2, jtalk: 2, jend: 2 }[phase]; if (p != null) K.setPhase(p); });
  requestAnimationFrame(tick);

  /* ---------- QA (?qa=1): a perfect run, or { slips: true } = a wrong first choice at each decision and the renewal chip ticked ---------- */
  K.qa({
    state: () => ({ mode: 'do', phase, talking, task: taskId, score: score(), checks: CK.map((c) => c.st), view: A.st.view, dialog: A.st.dlg, clock: A.st.clock, meters: Object.assign({}, M) }),
    async autoplay(which, o) {
      o = o || {}; const slips = !!o.slips; let n = 0;
      const c = async (s) => { await K.click(s); n++; await K.wait(120); };
      const t = (key) => c(A.sel(key));
      const ready = (ph) => K.until(() => phase === ph && !talking && !carded, 30000, 'phase ' + ph);
      const next = async () => c(await K.until(() => $('.timecard #tcGo'), 30000, 'a time card'));
      const pick = async (letter) => {
        await c(await K.until(() => $(`.mc .mopt[data-o="${letter}"]`), 30000, 'decision option ' + letter));
        const sk = $('.mc #mSkip'); if (sk && which !== 'listen') await c(sk);
        await c(await K.until(() => $('.mc #mNext'), 30000, 'Continue'));
      };
      await c('#start');
      await next();                                              // 9:10 AM
      await ready('g');
      await t('call:gordon'); await t('tab:consent');
      await pick(slips ? 'A' : 'B');
      await next();                                              // 10:05 AM
      await ready('v0');
      await t('call:victor'); await t('callstart');
      await ready('v0v'); await t('vdob'); await t('vpost');
      await pick(slips ? 'A' : 'C');
      await ready('vrep');
      await t('report');
      await K.pick(A.sel('rprod'), 'corvela'); n++;
      await t('rchip:0'); await t('rchip:1'); await t('rchip:2'); if (slips) await t('rchip:3');
      await t('rser:yes');
      await pick(slips ? 'B' : 'A');
      await ready('vsend');
      if (slips && !A.st.f.late) throw new Error('QA: the report is not marked late after decision 3 B');
      await t('rsend');
      await ready('vtask');
      await t('nav:tasks'); await t('newtask'); await t('ttype:nurse'); await t('twhen:1'); await t('tcreate');
      await ready('vrenew');
      await t('nav:calls'); await t('call:victor'); await t('tab:coverage'); await t('renew');
      await K.until(() => taskId === 'd_t2e' && !talking, 30000, 'the end-call step');
      await t('endcall'); await t('logsave');
      await next();                                              // 11:30 AM
      await ready('j0');
      await t('call:joan'); await t('callstart');
      await ready('j0v'); await t('vdob'); await t('vpost');
      await pick(slips ? 'A' : 'B');
      await ready('jbridge');
      await t('tab:coverage'); await t('bridge'); await t('bsubmit');
      await ready('jend');
      await t('endcall'); await t('logsave');
      await K.until(() => $('.after #aAgain'), 8000, 'the morning after');
      const sc = score(), b = earned().filter(Boolean).length;
      const want = slips ? [50, 0] : [100, 3];
      if (sc !== want[0] || b !== want[1]) throw new Error(`QA: expected ${want[0]} points and ${want[1]} badges, got ${sc} and ${b}: ${CK.map((x) => x.st).join(',')}`);
      const labels = Array.from(document.querySelectorAll('.ocard .lbl')).map((x) => x.classList.contains('ok'));
      if (labels.some((x) => x === slips)) throw new Error('QA: the outcome cards do not match the run: ' + labels.join(','));
      const r = A.st.reports.victor[0];
      if (r.late !== slips || r.prod !== 'corvela' || r.ser !== 'yes' || r.chips[3]) throw new Error('QA: Victor’s report is wrong: ' + JSON.stringify({ late: r.late, prod: r.prod, ser: r.ser, chips: r.chips }));
      if (M.safety !== (slips ? 'sentlate' : 'ok') || M.joan !== (slips ? 'bad' : 'ok')) throw new Error('QA: the meters are wrong: ' + JSON.stringify(M));
      return { ok: true, steps: n, score: sc, badges: b };
    }
  });
})();
