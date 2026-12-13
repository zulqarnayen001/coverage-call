/* Live: the in-app guidance concept. The live case screen on Thu Dec 17 at 2:15 PM, with no lesson open: a delivery check call
   with Marc Gagnon, already verified, on his Notes tab. A guidance layer sits on the real screen:
     1 the call note helper: a scenario strip, call notes with three "Add to notes" chips, and a tip beside the notes when they
       contain a trigger phrase (Report it now opens the safety form prefilled from the notes; Not a safety event asks "Are you sure?")
     2 a help drawer from the Help button, 3 a first-week checklist launcher, 4 a one-question pulse after the send.
   The card on the right logs what each action would send to the learning dashboard, newest on top. Text is in lines.js LIVE. */
(function () {
  'use strict';
  const K = window.Kit; if (K.MODE !== 'live') return;
  const A = window.App, LN = window.LINES, T = LN.LIVE, $ = K.$, el = K.el, IC = K.IC, stage = K.stage, hud = K.hud, Voice = K.Voice;

  document.body.classList.add('prac', 'live'); stage.classList.add('prac');
  document.body.appendChild(el('rot', `<p><b>${LN.UI.rotate[0]}</b>${LN.UI.rotate[1]}</p>`));

  /* ---------- state of the guidance layer ---------- */
  const G = { notes: '', tip: 'none', sure: false, tipAt: 0, sent: false, ck: T.checklist.map((c) => !!c[1]), ckOpen: false, helpOpen: false, pulse: 'none', ended: false, started: false };
  const triggered = (s) => { const x = s.toLowerCase().replace(/[’‘]/g, "'"); return T.triggers.some((t) => x.includes(t)); };
  const tipHTML = () => (G.tip !== 'open' ? '' : `<div class="gl-card tipc${K.reduced() ? '' : ' in'}" role="region" aria-labelledby="tipT"><span class="pill" id="tipT">${T.tipPill}</span><p>${T.tipText}</p>
    ${G.sure ? `<div class="sure" role="alert"><p>${T.sure}</p><div class="gb"><button class="btn" type="button" data-t="tip:sure">${T.sureReport}</button><button class="btn sec" type="button" data-t="tip:close">${T.sureClose}</button></div></div>`
      : `<div class="gb"><button class="btn" type="button" data-t="tip:report">${T.tipReport}</button><button class="btn sec" type="button" data-t="tip:no">${T.tipDismiss}</button></div>`}</div>`);
  A.cfg.notesTop = (cid) => (cid !== 'marc' ? '' : `<p class="scen"><b>${T.scenarioLabel}</b><span>${T.scenario}</span></p>
    <div class="notes"><div class="nbox"><label class="lb" for="lNotes">${T.notesLabel}</label><textarea id="lNotes" class="in" rows="3" data-t="lnote">${A.esc(G.notes)}</textarea>
      <div class="adds" role="group" aria-label="${T.addLabel}"><span class="al">${T.addLabel}:</span>${T.add.map((a, j) => `<button class="addc" type="button" data-t="ladd:${j}"${G.notes.includes(a) ? ' disabled' : ''}>${A.IC.plus}${a}</button>`).join('')}</div></div>
      <div class="tipslot" id="tipSlot" aria-live="polite">${tipHTML()}</div></div>`);
  A.cfg.avoid = () => Array.from(document.querySelectorAll('#app .rh-b, #app .nbox, #app .tipc, #app .launch, #app .cklist, #app .pulsecard'));
  A.mount($('#app')); A.reset(A.SCN.thu());
  window.addEventListener('resize', K.fit); K.fit();
  K.bar(T.barTitle, null);

  /* ---------- the report card: what each action would send ---------- */
  const card = el('side-card', `<div class="rep-h"><h2 id="repT">${T.reportTitle}</h2><p>${T.reportSub}</p></div>
    <div class="c-body"><p class="log-empty" id="logEmpty">${T.reportEmpty}</p><ol class="log" id="log" aria-live="polite" aria-relevant="additions" aria-labelledby="repT"></ol></div>
    <div class="rep-f"><button class="btn sec" type="button" id="lFinish">${T.finish}</button></div>`, 'aside');
  card.setAttribute('aria-labelledby', 'repT'); hud.appendChild(card);
  const logEl = card.querySelector('#log'), events = [];
  let t0 = 0;
  const now = () => { const s = Math.floor((performance.now() - t0) / 1000 * K.SPEED), m = A.toMin('2:15 PM') + Math.floor(s / 60); return A.fmt(m).replace(' ', ':' + String(s % 60).padStart(2, '0') + ' '); };
  function log(label) {
    events.push(label); card.querySelector('#logEmpty').hidden = true;
    const li = el(K.reduced() ? '' : 'new', `<time>${t0 ? now() : '2:15 PM'}</time><span>${label}</span>`, 'li');
    logEl.insertBefore(li, logEl.firstChild);
  }

  /* ---------- the layer's own pieces inside the app window: checklist launcher, checklist, pulse, help drawer ---------- */
  const gl = el('glhost'); $('#app').appendChild(gl);
  const ckCount = () => G.ck.filter(Boolean).length;
  function drawGl() {
    gl.innerHTML = `${G.started && !G.ended ? `<button class="launch${G.flash ? ' flash' : ''}" type="button" id="lLaunch" aria-expanded="${G.ckOpen}" aria-controls="lCk"><i aria-hidden="true">${ckCount()}</i><span>${T.ckTitle}<span class="sr"> · </span><span class="lt2">${ckCount()} of ${G.ck.length}</span></span></button>` : ''}
      ${G.ckOpen ? `<div class="gl-card cklist" id="lCk" role="region" aria-labelledby="ckT"><h2 id="ckT">${T.ckTitle}</h2><button class="x" type="button" id="ckX">${T.close}</button>
        <ul>${T.checklist.map((c, j) => `<li class="${G.ck[j] ? 'ok' : ''}${G.newCk === j ? ' new' : ''}"><i aria-hidden="true">${G.ck[j] ? '✓' : ''}</i><span>${c[0]}<span class="sr">${G.ck[j] ? ', done' : ', not done yet'}</span></span></li>`).join('')}</ul>
        <p><a href="../lesson.html" target="_blank" rel="noopener" id="ckLesson">${T.lessonLink}<span class="sr"> (opens in a new tab)</span></a></p></div>` : ''}
      ${G.pulse !== 'none' ? `<div class="gl-card pulsecard" role="region" aria-labelledby="puT"><span class="pill">${T.tipPill}</span>${G.pulse === 'ask' ? `<h2 id="puT">${T.pulseQ}</h2><div class="gb"><button class="btn sec" type="button" data-p="Yes">${T.yes}</button><button class="btn sec" type="button" data-p="No">${T.no}</button></div>` : `<h2 id="puT" tabindex="-1">${T.pulseThanks}</h2>`}</div>` : ''}
      ${G.helpOpen ? `<div class="drawer${K.reduced() ? '' : ' in'}" role="dialog" aria-modal="false" aria-labelledby="hT"><h2 id="hT" tabindex="-1">${T.helpTitle}</h2><button class="btn sec sm x" type="button" id="hX">${T.close}</button>
        <label for="hQ">${T.helpSearch}</label><input id="hQ" type="search" value="${T.helpQuery}">
        <ul id="hList">${T.help.map((h) => `<li><a href="${h[1]}" target="_blank" rel="noopener" data-h="${A.esc(h[0])}">${h[0]}<span class="sr"> (opens in a new tab)</span></a></li>`).join('')}</ul></div>` : ''}`;
    gl.toggleAttribute('inert', !!A.st.dlg);
  }
  gl.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('#lLaunch')) { A.hideBubble(); G.ckOpen = !G.ckOpen; G.flash = false; G.newCk = -1; drawGl(); if (G.ckOpen) { log('Checklist opened'); const h = gl.querySelector('#ckT'); if (h) h.setAttribute('tabindex', '-1'), h.focus({ preventScroll: true }); } return; }
    if (t.closest('#ckX')) { G.ckOpen = false; drawGl(); gl.querySelector('#lLaunch').focus({ preventScroll: true }); return; }
    if (t.closest('#ckLesson')) { log('Checklist: lesson opened'); return; }
    const p = t.closest('[data-p]'); if (p) { pulseAnswer(p.dataset.p); return; }
    if (t.closest('#hX')) { closeHelp(); return; }
    const a = t.closest('a[data-h]'); if (a) log('Help: ' + a.dataset.h + ' opened');
  });
  gl.addEventListener('keydown', (e) => { if (e.key === 'Escape' && G.helpOpen) { e.preventDefault(); closeHelp(); } });
  gl.addEventListener('input', (e) => {
    if (e.target.id !== 'hQ') return;
    const q = e.target.value.trim().toLowerCase(), ul = gl.querySelector('#hList');
    const hits = T.help.filter((h) => !q || h[0].toLowerCase().includes(q) || 'side effect safety report adverse event'.includes(q));
    ul.innerHTML = hits.length ? hits.map((h) => `<li><a href="${h[1]}" target="_blank" rel="noopener" data-h="${A.esc(h[0])}">${h[0]}<span class="sr"> (opens in a new tab)</span></a></li>`).join('') : '<li class="none">No results. Try “side effect”.</li>';
  });
  function openHelp() { A.hideBubble(); G.helpOpen = true; drawGl(); log('Help opened'); gl.querySelector('#hT').focus({ preventScroll: true }); }
  function closeHelp() { G.helpOpen = false; drawGl(); const h = A.el('help'); if (h) h.focus({ preventScroll: true }); }
  A.on('dialog', () => drawGl());

  /* ---------- 1 the call note helper ---------- */
  let tipT = 0;
  function notesChanged() {
    if (G.tip !== 'none' || G.sent || !triggered(G.notes)) return;
    clearTimeout(tipT);
    tipT = setTimeout(() => {
      if (G.tip !== 'none' || !triggered(G.notes)) return;
      G.tip = 'open'; G.tipAt = performance.now(); A.hideBubble(); setTip(); log('Tip shown: possible safety event');
    }, 600 / K.SPEED);
  }
  function setTip() { const s = document.querySelector('#tipSlot'); if (s) s.innerHTML = tipHTML(); }
  function addNote(j) {
    const a = T.add[j]; if (G.notes.includes(a)) return;
    G.notes = (G.notes.trim() ? G.notes.trim().replace(/\.?$/, '. ') : '') + a + '.';
    const ta = document.querySelector('#lNotes'); if (ta) ta.value = G.notes;
    const b = A.el('ladd:' + j); if (b) { b.disabled = true; const n = Array.from(document.querySelectorAll('#app .addc')).find((x) => !x.disabled); if (n) n.focus({ preventScroll: true }); else if (ta) ta.focus({ preventScroll: true }); }
    log('Note added: ' + a); notesChanged();
  }
  function reportFromTip(how) {
    G.tip = 'used'; G.sure = false; setTip(); log(how);
    const chipList = T.add.slice(0, 2).filter((a) => G.notes.includes(a));
    const prefill = { prod: 'corvela', chipList, chips: chipList.map(() => true), extra: [], types: T.types.slice(), banner: T.banner, text: chipList.length ? '' : G.notes.trim(), fromTip: true };
    A.exec('report', { prefill });
  }
  A.on('act', (act, info) => {
    if (!G.started || G.ended) return false;
    const c = act.indexOf(':'), k = c < 0 ? act : act.slice(0, c), v = c < 0 ? '' : act.slice(c + 1);
    if (k === 'lnote') { G.notes = info.value || ''; const b = document.querySelectorAll('#app .addc'); b.forEach((x, j) => { x.disabled = G.notes.includes(T.add[j]); }); notesChanged(); return false; }
    if (k === 'ladd') { addNote(+v); return false; }
    if (k === 'tip') {
      if (v === 'report') reportFromTip('Tip: Report it now');
      else if (v === 'no') { G.sure = true; setTip(); log('Tip: Not a safety event'); const b = document.querySelector('[data-t="tip:sure"]'); if (b) b.focus({ preventScroll: true }); }
      else if (v === 'sure') reportFromTip('Tip: Report it (after Are you sure?)');
      else if (v === 'close') { G.tip = 'dismissed'; G.sure = false; setTip(); log('Tip dismissed'); const ta = document.querySelector('#lNotes'); if (ta) ta.focus({ preventScroll: true }); }
      return false;
    }
    if (k === 'help') { if (G.helpOpen) closeHelp(); else openHelp(); return false; }
    if (k === 'endcall') { log('End call selected: not part of this demo'); A.toast('Ending the call isn’t part of this demo.'); return false; }
    if ((k === 'report' || k === 'report2') && !A.st.dlg) log('Safety report opened without the tip');
    if (k === 'call' || k === 'nav' || k === 'callstart' || k === 'newtask' || k === 'ship') { A.toast('Not part of this demo. Marc’s Notes tab is where it happens.'); return false; }
    return true;
  });
  A.on('sent', (rep) => {
    if (rep.cid !== 'marc' || G.sent) return;
    G.sent = true;
    const f = rep.form, secs = Math.round((performance.now() - (G.tipAt || performance.now())) / 1000 * K.SPEED);
    if (f.fromTip) {
      const n = 2 + (f.chipList || []).length, kept = (f.prod === 'corvela' ? 1 : 0) + (f.chipList || []).filter((_, j) => f.chips[j]).length + (f.types ? 1 : 0);
      log(`Report sent on Day 0, 0:${String(Math.min(59, secs)).padStart(2, '0')} after the tip`);
      log(`Prefilled fields kept: ${kept} of ${n}`);
    } else log('Report sent on Day 0');
    G.ck[3] = true; G.newCk = 3; G.flash = !K.reduced(); log(`Checklist: ${ckCount()} of ${G.ck.length}`);
    setTimeout(() => { G.pulse = 'ask'; drawGl(); log('Pulse shown'); }, 1400 / K.SPEED);
    drawGl();
  });
  function pulseAnswer(a) {
    G.pulse = 'thanks'; drawGl(); log('Pulse answer: ' + a);
    const h = gl.querySelector('#puT'); if (h) h.focus({ preventScroll: true });
    setTimeout(finish, 1800 / K.SPEED);
  }
  card.querySelector('#lFinish').onclick = () => finish();
  function finish() {
    if (G.ended) return; G.ended = true; drawGl(); log('Demo finished');
    K.report({ done: true });
    const o = K.overlay(`<p class="eyebrow">${T.eyebrow}</p><h2 id="ovT">${T.endTitle}</h2><p>${T.endText}</p>
      <div class="btns"><button class="go" type="button" id="again">${T.again}</button>${K.EMBED ? '' : `<a class="go alt" href="../index.html#pieces">${T.back}</a>`}</div>
      <p class="fine">${LN.UI.disclaimer}</p>`);
    o.querySelector('#again').onclick = () => { Voice.stop(); location.reload(); };
  }

  /* ---------- start ---------- */
  const start = K.overlay(`<div class="hello">${A.avatar('marc')}<div><p class="eyebrow">${T.eyebrow}</p><h2 id="ovT">${T.title}</h2><p>${T.intro}</p>
    <div class="btns"><button class="go" type="button" id="start">${T.start}</button></div><p class="fine">${LN.UI.practice} ${LN.UI.disclaimer}</p></div></div>`);
  start.querySelector('#start').onclick = () => {
    start.close(false); G.started = true; t0 = performance.now(); K.report({ started: true });
    drawGl(); log('Live screen opened: Marc Gagnon, delivery check call');
    const ta = document.querySelector('#lNotes'); if (ta) ta.focus({ preventScroll: true });
    A.say('marc', 'm1');
  };
  drawGl();

  /* ---------- QA (?qa=1) ---------- */
  K.qa({
    state: () => ({ mode: 'live', tip: G.tip, sent: G.sent, pulse: G.pulse, ended: G.ended, events: events.slice(), dialog: A.st.dlg }),
    async autoplay() {
      let n = 0; const c = async (s) => { await K.click(s); n++; await K.wait(150); };
      await c('#start');
      await c(A.sel('help')); await K.until(() => $('#hList a'), 3000, 'the help drawer');
      if ($('#hQ').value !== T.helpQuery) throw new Error('QA: the help search is not prefilled');
      await c('#hX');
      await c('#lLaunch'); await K.until(() => $('#lCk'), 2000, 'the checklist');
      if (!/3 of 5/.test($('#lLaunch').textContent)) throw new Error('QA: the launcher does not read 3 of 5');
      await c('#ckX');
      await c(A.sel('ladd:2'));
      await K.wait(900); if (G.tip !== 'none') throw new Error('QA: the tip showed for "Delivery on time"');
      await c(A.sel('ladd:0'));
      await K.until(() => $('[data-t="tip:no"]'), 3000, 'the tip');
      await c(A.sel('tip:no')); await K.until(() => $('[data-t="tip:sure"]'), 2000, 'Are you sure?');
      await c(A.sel('ladd:1'));
      await c(A.sel('tip:sure'));
      await K.until(() => A.st.dlg === 'report', 3000, 'the prefilled report');
      const f = A.st.f;
      if (!(f.prod === 'corvela' && f.chips.every(Boolean) && f.chipList.length === 2 && f.types.length === 2 && $('.dlg .banner'))) throw new Error('QA: the report is not prefilled from the notes');
      await c(A.sel('rsend'));
      await K.until(() => $('.pulsecard [data-p="Yes"]'), 4000, 'the pulse');
      if (!/4 of 5/.test($('#lLaunch').textContent)) throw new Error('QA: the launcher does not read 4 of 5');
      await c('.pulsecard [data-p="Yes"]');
      await K.until(() => $('.ov #again'), 4000, 'the end overlay');
      const need = [/Tip shown: possible safety event/, /Report sent on Day 0, 0:\d\d after the tip/, /Prefilled fields kept: 4 of 4/, /Checklist: 4 of 5/, /Pulse answer: Yes/, /Help opened/];
      need.forEach((r) => { if (!events.some((e) => r.test(e))) throw new Error('QA: missing event ' + r); });
      return { ok: true, steps: n, events: events.length };
    }
  });
})();
