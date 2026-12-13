/* Practice CaseDesk: an original practice design for the PSP onboarding sample. Every patient, drug, plan and date is made up.
   One window.App object that the four modes (Watch, Try, Do, Live) drive and read.
     App.mount(el)            build the app inside #app
     App.reset(opts)          fresh state: { date, clock, view, cid, tab, calls, sub, tasks, verified, call, times }
     App.go(view)             'calls' | 'case' | 'tasks' | 'cases' | 'reports'
     App.openCase(id)         open a case record (nadia, gordon, victor, joan, marc have full records)
     App.setClock('10:41 AM') the scenario time in the top bar (App.setDate('Wed Dec 16') for the day)
     App.startCall(o)         put a call on the call bar: { cid, pid, name, phone, dir }
     App.say(personId, id)    play a caller's clip (lines.js CALLERS) and show their speech bubble; resolves when it's done
     App.exec(act, opts)      run a control's action directly (the same path a click takes); opts.quiet: no toast
     App.on(event, fn)        'act' (act, info): return false to stop the default action; 'did' (act) after any action;
                              'view', 'dialog' (name, was), 'callstart', 'verified', 'shipped', 'sent', 'drafted', 'task', 'logged',
                              'bridged', 'renewed', 'form' (after a field changes in a dialog), 'render'
   Every control has a stable data-t hook ("call:nadia", "callstart", "vdob", "vpost", "tab:coverage", "ship", "saddr", "sdate:dec18",
   "sconfirm", "report", "rprod", "rchip:0", "rser:no", "rsend", "nav:tasks", "newtask", "ttype:nurse", "twhen:0", "tcreate",
   "endcall", "logsave", "bridge", "bsubmit", "renew" ...). Read-only spots the modes point at use data-k ("verify", "consent",
   "plan", "shipcard", "day0", "due", "rows", "tasklist", "callbar", "logsum"). */
(function () {
  'use strict';
  const ART = window.ART || {};
  const LN = window.LINES || {};
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
  const IC = {
    calls: svg('M6.600 10.800a15.100 15.100 0 0 0 6.600 6.600l2.200-2.200a1 1 0 0 1 1-.250 11.400 11.400 0 0 0 3.600.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.500a1 1 0 0 1 1 1c0 1.250.2 2.450.6 3.600a1 1 0 0 1-.250 1z'),
    cases: svg('M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8zm-6 4h16v10H4z'),
    tasks: svg('M19 3h-4.200A3 3 0 0 0 12 1a3 3 0 0 0-2.800 2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm-2 14-4-4 1.400-1.400L10 14.200l6.600-6.600L18 9z'),
    reports: svg('M5 21V3h14v18zm2-2h10V5H7zm2-2v-5h2v5zm4 0V8h2v9z'),
    phone: svg('M6.600 10.800a15.100 15.100 0 0 0 6.600 6.600l2.200-2.200a1 1 0 0 1 1-.250 11.400 11.400 0 0 0 3.600.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.500a1 1 0 0 1 1 1c0 1.250.2 2.450.6 3.600a1 1 0 0 1-.250 1z'),
    headset: svg('M12 2a9 9 0 0 0-9 9v6a3 3 0 0 0 3 3h2v-8H5v-1a7 7 0 0 1 14 0v1h-3v8h3v1h-6v2h6a2 2 0 0 0 2-2v-10a9 9 0 0 0-9-9z'),
    shield: svg('M12 2 4 5v6c0 5.100 3.400 9.700 8 11 4.600-1.300 8-5.900 8-11V5zm-1.200 14.200-3.600-3.600 1.400-1.400 2.200 2.200 4.800-4.800 1.400 1.400z'),
    check: svg('M9 16.200 4.800 12l-1.400 1.400L9 19 21 7l-1.400-1.400z'),
    lock: svg('M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z'),
    clock: svg('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 5h-2v6.400l5 3 1-1.700-4-2.300z'),
    cal: svg('M7 2h2v2h6V2h2v2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2zM5 9v11h14V9z'),
    box: svg('M21 7.500 12 3 3 7.500v9L12 21l9-4.500zM12 5.200l5.800 2.900L12 11 6.200 8.100zM5 9.700l6 3v5.800l-6-3zm8 8.800v-5.800l6-3v5.800z'),
    warn: svg('M1 21h22L12 2zm12-3h-2v-2h2zm0-4h-2v-4h2z'),
    plus: svg('M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z'),
    back: svg('M15.400 7.400 14 6l-6 6 6 6 1.400-1.400L10.800 12z'),
    note: svg('M4 4h16v12H8l-4 4zm3 4v2h10V8zm0 4h7v-2H7z')
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- scenario time ---------- */
  const toMin = (s) => { const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(s).trim()); if (!m) return 0; let h = +m[1] % 12; if (m[3].toUpperCase() === 'PM') h += 12; return h * 60 + +m[2]; };
  const fmt = (n) => { n = ((Math.round(n) % 1440) + 1440) % 1440; let h = Math.floor(n / 60); const mm = n % 60, ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${String(mm).padStart(2, '0')} ${ap}`; };

  /* ---------- the made-up program: people ---------- */
  const P = {
    nadia: { first: 'Nadia', last: 'Haddad', phone: '(905) 555-0148', photo: 'nadia', c: 0 },
    karim: { first: 'Karim', last: 'Haddad', c: 1 },
    lisa: { first: 'Lisa', last: '', ini: 'L', phone: '(613) 555-0119', photo: 'lisa', c: 3 },
    gordon: { first: 'Gordon', last: 'Wilkes', phone: '(613) 555-0176', photo: 'gordon', c: 2 },
    victor: { first: 'Victor', last: 'Santos', phone: '(905) 555-0193', photo: 'victor', c: 1 },
    joan: { first: 'Joan', last: 'Mackenzie', phone: '(705) 555-0162', photo: 'joan', c: 3 },
    marc: { first: 'Marc', last: 'Gagnon', phone: '(450) 555-0137', photo: 'marc', c: 2 },
    owen: { first: 'Owen', last: 'Fraser', c: 4 }, priya: { first: 'Priya', last: 'Raman', c: 5 }, luc: { first: 'Luc', last: 'Bergeron', c: 1 },
    renee: { first: 'Renée', last: 'Tremblay', photo: 'renee', c: 0 },
    you: { first: 'You', last: '', ini: 'Y', photo: 'you', c: 0 }
  };
  const nameOf = (id) => (P[id] ? (P[id].first + (P[id].last ? ' ' + P[id].last : '')) : id);
  const initials = (id) => (P[id] ? (P[id].ini || (P[id].first[0] + (P[id].last ? P[id].last[0] : ''))) : '?');
  function avatar(id, cls) {
    const p = P[id] || {};
    if (p.photo && ART[p.photo]) return `<img class="av ${cls || ''}" src="img/${p.photo}.jpg" alt="">`;
    return `<span class="av c${p.c || 0} ${cls || ''}" aria-hidden="true">${initials(id)}</span>`;
  }

  /* ---------- cases ---------- */
  const DRUG = 'Corvela 150 mg autoinjector, every 4 weeks';
  const PROD = [['', 'Choose…'], ['corvela', 'Corvela (corvelimab) 150 mg autoinjector'], ['other', 'Other or not sure']];
  const CS = {
    nadia: { pid: 'nadia', age: 46, sex: 'Female', city: 'Mississauga, ON', no: 'CA-20417', status: ['ok', 'Coverage approved'], dob: 'Mar 3, 1980', postal: 'L5M 2B7',
      sum: [['Drug', DRUG], ['Prescriber', 'Dr. Helen Leung, dermatology'], ['First dose', 'Dec 1 (bridging supply)'], ['Next dose due', 'Dec 29', ['due', 'In 14 days']], ['Enrolled', 'Nov 24']],
      consent: { signed: 'Consent signed Nov 24 by e-signature', people: [['nadia', 'patient'], ['karim', 'spouse']], md: 'Yes' },
      cov: [{ t: 'Northway Life group plan', rows: ['Prior authorization: Approved Dec 14', 'Coverage: 80% for 12 months', 'Co-pay card: active, covers remaining 20%'], chip: ['ok', 'Approved'] }],
      ship: { addr: '2215 Erin Centre Blvd, Unit 8, Mississauga ON L5M 2B7', dates: [['dec18', 'Fri Dec 18'], ['dec22', 'Tue Dec 22'], ['dec30', 'Wed Dec 30'], ['jan4', 'Mon Jan 4']] },
      rep: { day0: 'Tue Dec 15', due: 'Wed Dec 16, 10:40 AM', dueAt: 1440 + toMin('10:40 AM'), pt: 'N.H. · Female · 46',
        chips: ['Red, hot patch on her thigh, the day after the dose', 'Fever for two days', 'Saw a walk-in clinic Dec 5, given a cream', 'Feels better now', 'Delivery booked for Dec 18'], need: [0, 1], extra: [4] },
      log: [['Dec 14', 'Prior authorization approved by Northway Life. Outbound call scheduled.'], ['Dec 1', 'First dose from the bridging supply, at a program clinic.'], ['Nov 24', 'Enrolled. Consent signed by e-signature.']] },
    gordon: { pid: 'gordon', age: 71, sex: 'Male', city: 'Kingston, ON', no: 'CA-20388', status: ['due', 'Waiting for insurer'], dob: 'Aug 12, 1955', postal: 'K7L 3N6',
      sum: [['Drug', DRUG], ['Prescriber', 'Dr. Anita Shah, dermatology'], ['First dose', 'Dec 7 (bridging supply)'], ['Next dose due', 'Jan 4'], ['Enrolled', 'Dec 2']],
      consent: { signed: 'Consent signed Dec 2 on paper', people: [['gordon', 'patient'], ['diane', 'spouse']], md: 'Yes' },
      cov: [{ t: 'Prior authorization', rows: ['Prior authorization: submitted Dec 9, waiting for the insurer'], chip: ['due', 'Waiting'] }],
      log: [['Dec 9', 'Prior authorization submitted to the insurer.'], ['Dec 2', 'Enrolled. Consent signed on paper.']] },
    victor: { pid: 'victor', age: 58, sex: 'Male', city: 'Hamilton, ON', no: 'CA-19902', status: ['due', 'Renewal due Jan 8'], dob: 'Jul 19, 1968', postal: 'L8P 4R5',
      sum: [['Drug', DRUG], ['Prescriber', 'Dr. Samir Ahmed, dermatology'], ['Last dose', 'Nov 24'], ['Next dose due', 'Dec 22'], ['Enrolled', 'Jan 6']],
      consent: { signed: 'Consent signed Jan 6 by e-signature', people: [['victor', 'patient']], md: 'Yes' },
      cov: [{ t: 'Northway Life', rows: ['Prior authorization renewal due Jan 8', 'Coverage: 80% until Jan 8', 'Co-pay card: active'], chip: ['due', 'Renewal due'], renew: true }],
      rep: { day0: 'Wed Dec 16', due: 'Thu Dec 17, 10:05 AM', dueAt: 1440 + toMin('10:05 AM'), pt: 'V.S. · Male · 58',
        chips: ['Pneumonia, cough from about Nov 10', 'Three nights in Hamilton General, antibiotics', 'Pushed his dose back one week', 'Renewal due Jan 8'], need: [0, 1, 2], extra: [3] },
      log: [['Dec 1', 'Renewal reminder sent to Dr. Ahmed’s office.'], ['Jan 6', 'Enrolled. Consent signed by e-signature.']] },
    joan: { pid: 'joan', age: 63, sex: 'Female', city: 'Sudbury, ON', no: 'CA-20051', status: ['late', 'Coverage ended'], dob: 'Feb 8, 1963', postal: 'P3E 2C6',
      sum: [['Drug', DRUG], ['Prescriber', 'Dr. Paul Osei, dermatology'], ['Last dose', 'Nov 24 (bridging supply)'], ['Next dose due', 'Dec 22', ['due', 'In 6 days']], ['Enrolled', 'Mar 3']],
      consent: { signed: 'Consent signed Mar 3 by e-signature', people: [['joan', 'patient']], md: 'Yes' },
      cov: [{ t: 'Northway Life group plan', rows: ['Ended Nov 30 (retired)'], chip: ['late', 'Ended'] }, { t: 'Bridging supply', rows: ['1 dose left, next dose Dec 22'], chip: ['due', '1 dose left'], bridge: true }],
      log: [['Dec 15', 'Letter from Northway Life: group plan ended Nov 30.'], ['Mar 3', 'Enrolled. Consent signed by e-signature.']] },
    marc: { pid: 'marc', age: 39, sex: 'Male', city: 'Laval, QC', no: 'CA-20240', status: ['ok', 'Covered'], dob: 'May 21, 1987', postal: 'H7N 4K2',
      sum: [['Drug', DRUG], ['Prescriber', 'Dr. Claire Fortin, dermatology'], ['Last dose', 'Dec 14'], ['Next dose due', 'Jan 11'], ['Enrolled', 'Sep 9']],
      consent: { signed: 'Consent signed Sep 9 by e-signature', people: [['marc', 'patient']], md: 'Yes' },
      cov: [{ t: 'Public drug plan', rows: ['Coverage: approved to Sep 2027', 'Co-pay card: active'], chip: ['ok', 'Approved'] }],
      rep: { day0: 'Thu Dec 17', due: 'Fri Dec 18, 2:15 PM', dueAt: 1440 + toMin('2:15 PM'), pt: 'M.G. · Male · 39', chips: [], need: [], extra: [] },
      log: [['Dec 15', 'Shipment delivered by Lakeshore Specialty Pharmacy.'], ['Sep 9', 'Enrolled. Consent signed by e-signature.']] }
  };
  P.diane = { first: 'Diane', last: 'Wilkes', c: 4 };
  const TABS = [['summary', 'Summary'], ['consent', 'Consent'], ['coverage', 'Coverage'], ['safety', 'Safety'], ['notes', 'Notes']];
  const TTYPE = [['nurse', 'Nurse callback'], ['pharm', 'Pharmacy follow-up'], ['renew', 'Coverage renewal']];
  const TWHEN = ['Today 2:00 PM', 'Today 4:00 PM', 'Tomorrow 10:00 AM'];
  const OUTS = [['reached', 'Reached patient'], ['vm', 'Voicemail'], ['none', 'No answer']];
  const CORR = '<span class="corr">Corrected for the practice</span>';

  /* ---------- the three practice days ---------- */
  const SCN = {
    tue: () => ({ date: 'Tue Dec 15', clock: '10:40 AM', view: 'calls', sub: 'Tuesday, Dec 15 · 4 calls',
      calls: [{ id: 'nadia', cid: 'nadia', time: '10:40 AM', dir: 'Outbound', why: 'Coverage approved: arrange first covered shipment', chip: 'Corvela' },
        { id: 'owen', time: '11:15 AM', dir: 'Outbound', why: 'Welcome call', chip: 'Corvela' },
        { id: 'priya', time: '11:45 AM', dir: 'Inbound callback', why: 'Question about co-pay card' },
        { id: 'luc', time: '1:30 PM', dir: 'Outbound', why: 'Injection training follow-up' }],
      tasks: [{ type: 'pharm', when: 'Today 3:00 PM', pid: 'owen', note: 'Confirm the welcome kit shipped.' }, { type: 'renew', when: 'Fri Dec 18', pid: 'luc', note: 'Annual prior authorization.' }],
      times: { verified: '10:41 AM', report: '10:50 AM', sent: '10:52 AM', task: '10:55 AM', ended: '10:58 AM' } }),
    wed: () => ({ date: 'Wed Dec 16', clock: '9:10 AM', view: 'calls', sub: 'Wednesday, Dec 16 · 3 calls',
      calls: [{ id: 'gordon', cid: 'gordon', time: '9:10 AM', dir: 'Inbound', why: 'Caller asking about application status', chip: 'Corvela' },
        { id: 'victor', cid: 'victor', time: '10:05 AM', dir: 'Outbound', why: 'Coverage renewal: annual prior authorization', chip: 'Corvela' },
        { id: 'joan', cid: 'joan', time: '11:30 AM', dir: 'Outbound', why: 'Coverage letter received', chip: 'Corvela' },
        { id: 'nadia', cid: 'nadia', time: 'Tue 10:40 AM', dir: 'Outbound', why: 'Coverage approved: arrange first covered shipment', done: true, doneLabel: 'Done yesterday' }],
      tasks: [{ type: 'pharm', when: 'Fri Dec 18', pid: 'nadia', note: 'Check the first covered delivery arrived.' }, { type: 'renew', when: 'Today 10:05 AM', pid: 'victor', note: 'Annual prior authorization renewal.' }] }),
    thu: () => ({ date: 'Thu Dec 17', clock: '2:15 PM', view: 'case', cid: 'marc', tab: 'notes', sub: 'Thursday, Dec 17 · 3 calls',
      calls: [{ id: 'marc', cid: 'marc', time: '2:15 PM', dir: 'Outbound', why: 'Delivery check', chip: 'Corvela' },
        { id: 'owen', time: '3:00 PM', dir: 'Outbound', why: 'Second shipment', chip: 'Corvela' },
        { id: 'priya', time: '3:45 PM', dir: 'Inbound callback', why: 'Co-pay card question' }],
      tasks: [{ type: 'pharm', when: 'Today 3:30 PM', pid: 'owen', note: 'Confirm the second shipment date.' }],
      verified: { marc: '2:13 PM' }, call: { cid: 'marc', at: '2:12 PM' } })
  };

  /* ---------- state and events ---------- */
  let st = null, root = null, toastT = 0;
  const L = {}, cfg = { noFocus: false, canEnd: null, notesTop: null, avoid: null, repTop: null, lateText: 'Send it now (late)', speed: 1 };
  const on = (n, fn) => { (L[n] = L[n] || []).push(fn); };
  const emit = (n, a, b) => { let ok = true; (L[n] || []).forEach((f) => { if (f(a, b) === false) ok = false; }); return ok; };

  function reset(o) {
    o = o || {};
    st = { date: o.date || 'Tue Dec 15', clock: o.clock || '10:40 AM', view: o.view || 'calls', cid: o.cid || null, tab: o.tab || 'summary',
      calls: (o.calls || []).map((c) => Object.assign({}, c)), sub: o.sub || '', tasks: (o.tasks || []).map((t) => Object.assign({}, t)),
      call: null, vf: {}, verified: Object.assign({}, o.verified || {}), ship: {}, reports: {}, drafts: {}, bridged: {}, renewed: {}, seen: {},
      notes: {}, dlg: null, f: null, err: '', opener: null, times: Object.assign({}, o.times || {}), clockAt: performance.now() };
    if (o.call) startCall(o.call, true);
    if (o.view === 'case' && o.cid) st.view = 'case';
    bub.hide(true);
    if (root) { chrome(); render(); }
    return st;
  }
  const C = () => CS[st.cid];
  const live = () => !!(st.call && st.call.state === 'live');
  const inCall = (cid) => live() && st.call.cid === cid;
  const isVerified = (cid) => !!st.verified[cid];
  const locked = (cid, tab) => tab !== 'consent' && !isVerified(cid);
  function note(cid, text) { (st.notes[cid] = st.notes[cid] || []).unshift([st.clock, text]); }
  function stamp(key) { const t = st.times[key]; if (t) setClockQuiet(t); }
  function setClockQuiet(s) { st.clock = s; st.clockAt = performance.now(); }

  /* ---------- the window: chrome is built once, the content, call bar and dialog are redrawn ---------- */
  const WAVE = Array.from({ length: 34 }, (_, i) => `<i style="--d:${((i * 37) % 11) * 0.07}s;--h:${0.35 + ((i * 53) % 13) / 20}"></i>`).join('');
  function chrome() {
    root.innerHTML = `<header class="top"><span class="nm">Practice CaseDesk</span><span class="prog">Corvela Access Program</span>
      <div class="rt"><span class="clock" id="aClock">${IC.clock}<span class="sr">Scenario time: </span><span id="aClockT"></span></span>
      <button class="help" type="button" data-t="help"><b aria-hidden="true">?</b>Help</button><span class="me">${ART.you ? '<img src="img/you.jpg" alt="">' : ''}You<span class="sr">, case manager</span></span></div></header>
      <div class="strip">Practice copy. Every patient, drug and plan is made up.</div>
      <div class="callbar" id="callbar" data-k="callbar" hidden><span class="cb-ic">${IC.headset}</span>
        <div class="cb-who"><b id="cbName"></b><span id="cbSub"></span></div><span class="cb-time" id="cbTime" aria-label="Call time"></span>
        <div class="wave" id="wave" aria-hidden="true">${WAVE}<span class="wlbl">Speaking</span></div><span class="sr" id="cbSay" aria-live="polite"></span>
        <div class="cb-act"><button class="cbb" type="button" data-t="hold" disabled title="Not part of this practice" aria-describedby="holdN">Hold</button><span class="sr" id="holdN">Not part of this practice</span>
        <button class="cbb end" type="button" data-t="endcall">${IC.phone}End call</button></div></div>
      <div class="abody"><nav class="side" aria-label="Practice CaseDesk">
        <button class="nv" type="button" data-t="nav:calls">${IC.calls}<span>Call list</span><span class="badge" id="bCalls" aria-hidden="true"></span><span class="sr" id="bCallsSr"></span></button>
        <button class="nv" type="button" data-t="nav:cases">${IC.cases}<span>Cases</span></button>
        <button class="nv" type="button" data-t="nav:tasks">${IC.tasks}<span>Tasks</span><span class="badge" id="bTasks" aria-hidden="true"></span><span class="sr" id="bTasksSr"></span></button>
        <button class="nv" type="button" data-t="nav:reports">${IC.reports}<span>Reports</span></button>
      </nav><main id="content"></main></div>
      <div id="dlgHost"></div><div id="bubHost" class="bubhost" aria-live="polite"></div><div id="toast" role="status" aria-live="polite"></div><div id="alive" class="sr" aria-live="polite"></div>`;
    bub.host = root.querySelector('#bubHost');
  }
  function chromeUpdate() {
    const t = root.querySelector('#aClockT'), s = `${st.date} · ${st.clock}`; if (t && t.textContent !== s) t.textContent = s;
    const nc = st.calls.filter((c) => !c.done).length, nt = st.tasks.filter((x) => !x.done).length;
    [['bCalls', nc, 'to make'], ['bTasks', nt, 'open']].forEach(([id, n, w]) => { const b = root.querySelector('#' + id), sr = root.querySelector('#' + id + 'Sr'); b.textContent = n ? String(n) : ''; b.hidden = !n; sr.textContent = n ? `, ${n} ${w}` : ''; });
    const cur = st.view === 'case' ? 'calls' : st.view;
    root.querySelectorAll('.nv').forEach((e) => { if (e.dataset.t === 'nav:' + cur) e.setAttribute('aria-current', 'page'); else e.removeAttribute('aria-current'); });
    [root.querySelector('.top'), root.querySelector('.strip'), root.querySelector('#callbar'), root.querySelector('.side'), root.querySelector('#content')].forEach((e) => { if (st.dlg) e.setAttribute('inert', ''); else e.removeAttribute('inert'); });
    drawCallbar();
  }
  function drawCallbar() {
    const b = root.querySelector('#callbar'), c = st.call;
    b.hidden = !c;
    if (!c) return;
    b.classList.toggle('ended', c.state !== 'live');
    const nm = root.querySelector('#cbName'), sub = root.querySelector('#cbSub');
    if (nm.textContent !== c.name) nm.textContent = c.name;
    const s = c.state === 'live' ? `${c.dir} · ${c.phone}` : `Call ended ${c.endedAt}`;
    if (sub.textContent !== s) sub.textContent = s;
    const end = root.querySelector('[data-t="endcall"]'), can = c.state === 'live' && !st.dlg && (!cfg.canEnd || cfg.canEnd());
    end.disabled = !can; end.hidden = c.state !== 'live'; root.querySelector('[data-t="hold"]').hidden = c.state !== 'live';
    timer();
  }
  function timer() {
    const c = st && st.call, e = root && root.querySelector('#cbTime'); if (!c || !e) return;
    let secs;
    if (c.state === 'live') { const real = Math.min(59, Math.floor((performance.now() - st.clockAt) / 1000 * (cfg.speed || 1))); secs = Math.max(0, (toMin(st.clock) - c.startMin) * 60 + real); }
    else secs = Math.max(0, (toMin(c.endedAt) - c.startMin) * 60);
    const s = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`; if (e.textContent !== s) e.textContent = s;
  }
  setInterval(timer, 1000);

  /* ---------- the views ---------- */
  const chip = (c, label, ic) => `<span class="cp ${c}">${ic || (c === 'ok' ? IC.check : c === 'due' ? IC.clock : c === 'late' ? IC.warn : '')}${label}</span>`;
  function viewCalls() {
    return `<h2 tabindex="-1">Today's calls</h2><p class="sub">${st.sub}</p>
      <ul class="rows">${st.calls.map((r) => `<li><button class="rowbtn${r.done ? ' isdone' : ''}" type="button" data-t="call:${r.id}">${avatar(r.id)}
        <span class="who"><b>${nameOf(r.id)}</b><span>${r.time} · ${r.dir}</span></span><span class="why">${r.why}</span>
        <span class="chips">${r.chip ? `<span class="tag">${r.chip}</span>` : ''}${r.done ? chip('ok', r.doneLabel || 'Done') : st.call && st.call.state === 'live' && st.call.cid === r.cid ? chip('call', 'In call', IC.phone) : ''}</span><span class="chev" aria-hidden="true"></span></button></li>`).join('')}</ul>`;
  }
  function viewCase() {
    const id = st.cid, c = CS[id], callHere = inCall(id), ver = st.verified[id];
    const tab = st.tab, lk = locked(id, tab);
    let panel = '';
    if (lk) panel = `<div class="lockp">${IC.lock}<div><b>Verify the caller first</b><span>${callHere ? 'Tick both identifiers above when they match. The Consent tab stays open so you can check who may call.' : 'Select Call, then confirm two identifiers with the caller. The Consent tab stays open so you can check who may call.'}</span></div></div>`;
    else if (tab === 'summary') panel = `<div class="card"><dl class="kv">${c.sum.map((r) => `<div><dt>${r[0]}</dt><dd>${r[1]}${r[2] ? ' ' + chip(r[2][0], r[2][1]) : ''}</dd></div>`).join('')}</dl></div>`;
    else if (tab === 'consent') panel = `<div class="card" data-k="consent"><p class="signed">${IC.check}<span>${c.consent.signed}</span></p><h3>People the program may speak with</h3>
      <ul class="ppl">${c.consent.people.map((p) => `<li>${avatar(p[0], 'sm')}<span><b>${nameOf(p[0])}</b> (${p[1]})</span></li>`).join('')}</ul>
      <p class="kvl"><span>Permission to contact prescriber:</span> <b>${c.consent.md}</b></p></div>`;
    else if (tab === 'coverage') panel = `<div class="covg">${c.cov.map((v, j) => `<div class="card cov" data-k="plan${j ? j : ''}"><div class="ch"><h3>${v.t}</h3>${chip(v.chip[0], v.chip[1])}</div><ul class="lines">${v.rows.map((x) => `<li>${x}</li>`).join('')}</ul>
        ${v.renew ? (st.renewed[id] ? `<p class="done-l">${chip('ok', 'Renewal form sent to Dr. Ahmed’s office')}</p>` : `<button class="btn sec" type="button" data-t="renew">Start renewal</button>`) : ''}
        ${v.bridge ? (st.bridged[id] ? `<p class="done-l">${chip('ok', 'Extension requested: 2 doses')}</p>` : `<button class="btn" type="button" data-t="bridge">Request bridging extension</button>`) : ''}</div>`).join('')}
      ${c.ship ? `<div class="card cov" data-k="shipcard"><div class="ch"><h3>First covered shipment</h3>${st.ship[id] ? chip('ok', 'Booked') : chip('due', 'Not scheduled')}</div>
        ${st.ship[id] ? `<p class="shipd">${IC.box}<span>Shipment booked with Lakeshore Specialty Pharmacy · Delivery ${st.ship[id].label}</span></p>` : `<ul class="lines"><li>Ships from Lakeshore Specialty Pharmacy</li><li>Next dose due Dec 29</li></ul><button class="btn" type="button" data-t="ship">${IC.box}Schedule shipment</button>`}</div>` : ''}</div>`;
    else if (tab === 'safety') {
      const reps = st.reports[id] || [], dr = st.drafts[id];
      panel = reps.length || dr ? `<ul class="reps">${reps.map((r) => `<li class="card" data-k="rep"><div class="ch"><h3>${IC.shield}Safety report</h3>${r.late ? chip('late', 'Sent late') : chip('ok', 'Sent on Day 0')}</div>
          <p>Sent to Halden drug safety · ${r.date}, ${r.at} · Day 0 was ${r.day0}</p><p class="ev"><span>Event:</span> ${esc(r.event)}</p>${r.corr ? `<p>${CORR}</p>` : ''}</li>`).join('')}
        ${dr ? `<li class="card"><div class="ch"><h3>${IC.shield}Safety report</h3>${chip('due', 'Draft, not sent')}</div><p>Saved ${dr.savedAt}. Day 0 was ${CS[id].rep.day0}.</p><button class="btn" type="button" data-t="report2">Open the draft</button></li>` : ''}</ul>`
        : `<div class="card empty"><p>No safety reports on this case yet.</p><button class="btn sec" type="button" data-t="report2">${IC.shield}Report safety event</button></div>`;
    } else if (tab === 'notes') {
      const ns = (st.notes[id] || []).concat(c.log);
      panel = `${cfg.notesTop ? cfg.notesTop(id) : ''}<div class="card"><h3 class="nh">Call log</h3><ul class="hist">${ns.map((n) => `<li><time>${n[0]}</time><span>${n[1]}</span></li>`).join('')}</ul></div>`;
    }
    const verPanel = !ver ? `<section class="verify" data-k="verify" aria-labelledby="vT"><div class="vh">${IC.lock}<h3 id="vT">Verify before you discuss the case</h3>${callHere ? '' : '<span class="vn">Starts with the call</span>'}</div>
      <div class="vrow"><label class="chk${callHere ? '' : ' off'}"><input type="checkbox" data-t="vdob"${(st.vf[id] || {}).dob ? ' checked' : ''}${callHere ? '' : ' disabled'}> Date of birth matches (${c.dob})</label>
      <label class="chk${callHere ? '' : ' off'}"><input type="checkbox" data-t="vpost"${(st.vf[id] || {}).post ? ' checked' : ''}${callHere ? '' : ' disabled'}> Postal code matches (${c.postal})</label></div></section>` : '';
    return `<div class="rhead">${avatar(c.pid, 'lg')}<div class="rh-t"><h2 tabindex="-1">${nameOf(c.pid)}</h2><p>${c.age} · ${c.city} · Case ${c.no}</p>
        <p class="rh-c">${chip(c.status[0], c.status[1])}${ver ? ` <span data-k="verified">${chip('ok', 'Identity verified ' + ver)}</span>` : ''}</p></div>
      <div class="rh-b"><button class="btn sec sm" type="button" data-t="report">${IC.shield}Report safety event</button>
        <button class="btn sm" type="button" data-t="callstart"${callHere ? ' disabled' : ''}>${IC.phone}${callHere ? 'In call' : 'Call'}</button></div></div>
      ${verPanel}
      <div class="tabs" role="tablist" aria-label="Case record">${TABS.map((t) => { const l = locked(id, t[0]);
        return `<button type="button" role="tab" id="tab-${t[0]}" aria-controls="tpanel" aria-selected="${tab === t[0]}" tabindex="${tab === t[0] ? 0 : -1}" class="tab${l ? ' lk' : ''}" data-t="tab:${t[0]}">${l ? IC.lock : ''}${t[1]}${l ? '<span class="sr">, locked until the caller is verified</span>' : ''}</button>`; }).join('')}</div>
      <div role="tabpanel" id="tpanel" aria-labelledby="tab-${tab}" tabindex="0">${panel}</div>`;
  }
  function viewTasks() {
    const open = st.tasks.filter((t) => !t.done);
    return `<div class="vhead"><div><h2 tabindex="-1">Tasks</h2><p class="sub">Open tasks · ${open.length}</p></div><button class="btn" type="button" data-t="newtask">${IC.plus}New task</button></div>
      <ul class="rows tasks" data-k="tasklist">${open.map((t) => `<li class="trow${t.isNew ? ' new' : ''}"${t.isNew ? ' data-k="newtask-row"' : ''}><span class="tic">${t.type === 'nurse' ? IC.headset : t.type === 'renew' ? IC.cal : IC.box}</span>
        <span class="who"><b>${TTYPE.find((x) => x[0] === t.type)[1]} · ${nameOf(t.pid)}</b><span>${esc(t.note || '')}</span></span><span class="when">${IC.clock}${t.when}</span>${t.isNew ? chip('ok', 'New') : ''}${t.corr ? CORR : ''}</li>`).join('')}</ul>`;
  }
  const viewPlace = (t) => `<h2 tabindex="-1">${t}</h2><div class="ph-panel">Not part of this practice.</div>`;

  /* ---------- dialogs ---------- */
  const radios = (name, list, val, label, pre) => `<div class="rg" role="radiogroup" aria-labelledby="${label}">${list.map((x, j) => { const v = Array.isArray(x) ? x[0] : String(j), l = Array.isArray(x) ? x[1] : x;
    return `<button type="button" class="rb" role="radio" aria-checked="${val === v}" tabindex="${(val == null ? j === 0 : val === v) ? 0 : -1}" data-t="${pre}:${v}">${l}</button>`; }).join('')}</div>`;
  function dueLeft() { const r = CS[st.f.cid].rep, now = toMin(st.clock) + (performance.now() - st.f.openedAt) / 60000 * (cfg.speed || 1); const m = Math.max(0, Math.round(r.dueAt - now)); return `${Math.floor(m / 60)} h ${m % 60} min left`; }
  function rowsDone(f) { const r = CS[f.cid].rep; return { pt: true, rp: true, pr: !!f.prod, ev: (f.chipList || r.chips).length ? r.need.every((i) => f.chips[i]) && (r.need.length || f.chips.some(Boolean)) : !!f.text.trim() }; }
  function dialog() {
    const f = st.f; if (!st.dlg || !f) return '';
    const head = (t, s) => `<h2 id="dlgT" tabindex="-1">${t}</h2>${s ? `<p class="sum">${s}</p>` : ''}`;
    const err = st.err ? `<p class="err" role="alert">${st.err}</p>` : '';
    if (st.dlg === 'ship') {
      const c = CS[f.cid];
      return `<div class="dlg"><div class="dlg-box" role="dialog" aria-modal="true" aria-labelledby="dlgT">${head('Schedule the first covered shipment', nameOf(c.pid) + ' · Lakeshore Specialty Pharmacy')}
        <div class="fl"><span class="lb">Ship to</span><p class="addr">${c.ship.addr}</p><label class="chk"><input type="checkbox" data-t="saddr"${f.addr ? ' checked' : ''}> Address confirmed with the patient</label></div>
        <div class="fl" data-k="dates"><span class="lb" id="lbDate">Delivery date</span>${radios('d', c.ship.dates, f.date, 'lbDate', 'sdate')}<p class="hintl">Next dose due Dec 29.</p></div>
        ${err}<div class="dact"><button class="btn sec" type="button" data-t="scancel">Cancel</button><button class="btn" type="button" data-t="sconfirm"${f.addr && f.date ? '' : ' disabled'}>Confirm</button></div></div></div>`;
    }
    if (st.dlg === 'report') {
      const c = CS[f.cid], r = c.rep, rd = rowsDone(f), chips = f.chipList || r.chips, extra = chips.some((_, i) => f.chips[i] && (f.extra || r.extra).includes(i));
      const can = rd.pr && rd.ev;
      const tick = (ok) => `<span class="rtk ${ok ? 'on' : ''}">${ok ? IC.check : ''}<span class="sr">${ok ? 'complete' : 'not complete yet'}</span></span>`;
      return `<div class="dlg"><div class="dlg-box rep" role="dialog" aria-modal="true" aria-labelledby="dlgT">
        <div class="rp-h">${head('Report a safety event', 'Send to Halden drug safety')}</div>
        ${f.banner ? `<p class="banner">${IC.note}<span>${f.banner}</span></p>` : ''}
        ${f.late ? `<p class="lateb" role="alert">${IC.warn}<span>${cfg.lateBanner || ''}</span></p>` : ''}
        <div class="band"><div class="fact" data-k="day0"><b>Day 0: ${r.day0}</b><span>The day the program first heard about it</span></div>
          <div class="fact${f.late ? ' late' : ''}" data-k="due"><b>Due: ${r.due}</b><span id="cdown">${f.late ? 'Late. Send it now.' : dueLeft()}</span></div></div>
        <div class="rp-cols" data-k="rows"><div class="rp-l">
          <div class="rrow" data-k="row:pt">${tick(true)}<div><span class="lb">1. Patient</span><p class="pv">${r.pt}</p></div></div>
          <div class="rrow" data-k="row:rp">${tick(true)}<div><span class="lb">2. Reporter</span><p class="pv">Patient, by phone, to case manager (you)</p></div></div>
          <div class="rrow" data-k="row:pr">${tick(rd.pr)}<div><label class="lb" for="rProd">3. Product</label><select id="rProd" data-t="rprod">${PROD.map((p) => `<option value="${p[0]}"${f.prod === p[0] ? ' selected' : ''}>${p[1]}</option>`).join('')}</select>${f.corrProd ? CORR : ''}</div></div>
          <div class="rrow ser"><span class="rtk none" aria-hidden="true"></span><div><span class="lb" id="lbSer">Serious?</span>${radios('s', [['yes', 'Yes: hospital stay, life-threatening, disability or death'], ['no', 'No, or not known']], f.ser, 'lbSer', 'rser')}${f.corrSer ? CORR : ''}</div></div>
        </div><div class="rp-r">
          <div class="rrow ev" data-k="row:ev">${tick(rd.ev)}<div><span class="lb" id="lbEv">4. Event, in the patient's words</span>
            ${f.types ? `<p class="types"><span class="tl">Type:</span>${f.types.map((t) => `<span class="tag">${t}</span>`).join('')}</p>` : ''}
            ${chips.length ? `<div class="echips" role="group" aria-labelledby="lbEv">${chips.map((x, i) => `<button type="button" class="ech" aria-pressed="${!!f.chips[i]}" data-t="rchip:${i}">${x}</button>`).join('')}</div>` : ''}
            ${extra ? '<p class="xnote">That one isn\'t part of the event.</p>' : ''}${f.corrChips ? CORR : ''}
            <label class="lb sm" for="rText">More in the patient's words <small>(optional)</small></label><textarea id="rText" class="in" rows="2" data-t="rtext">${esc(f.text)}</textarea></div></div>
        </div></div>
        ${err}${f.confirm ? `<div class="confirm" role="alert"><p>Close without sending?</p><button class="btn sec" type="button" data-t="rkeep">Keep editing</button><button class="btn warn" type="button" data-t="rclose">Close without sending</button></div>`
          : `<div class="dact"><button class="btn sec" type="button" data-t="rcancel">Cancel</button><button class="btn sec" type="button" data-t="rdraft">Save as draft</button><button class="btn" type="button" data-t="rsend"${can ? '' : ' disabled'}>${f.late ? cfg.lateText : 'Send to drug safety now'}</button></div>`}</div></div>`;
    }
    if (st.dlg === 'task') {
      return `<div class="dlg"><div class="dlg-box" role="dialog" aria-modal="true" aria-labelledby="dlgT">${head('New task', 'For ' + nameOf(f.pid))}
        <div class="fl"><span class="lb" id="lbTy">Type</span>${radios('t', TTYPE, f.type, 'lbTy', 'ttype')}</div>
        <div class="fl"><span class="lb" id="lbWh">When</span>${radios('w', TWHEN, f.when, 'lbWh', 'twhen')}</div>
        <div class="fl"><label class="lb" for="tNote">Note</label><textarea id="tNote" class="in" rows="2" data-t="tnote">${esc(f.note)}</textarea></div>
        ${err}<div class="dact"><button class="btn sec" type="button" data-t="tcancel">Cancel</button><button class="btn" type="button" data-t="tcreate"${f.type && f.when != null ? '' : ' disabled'}>Create</button></div></div></div>`;
    }
    if (st.dlg === 'log') {
      const items = summary(f.cid);
      return `<div class="dlg"><div class="dlg-box" role="dialog" aria-modal="true" aria-labelledby="dlgT">${head('Log the call', `${nameOf(CS[f.cid].pid)} · ${st.call.dir} · started ${fmt(st.call.startMin)}`)}
        <div class="fl"><span class="lb" id="lbOut">Outcome</span>${radios('o', OUTS, f.out, 'lbOut', 'logout')}</div>
        <div class="fl" data-k="logsum"><span class="lb">Summary <small>(fills in from what happened on the call)</small></span><ul class="sumlist">${items.map((x) => `<li class="${x[1] ? 'ok' : ''}"><i aria-hidden="true">${x[1] ? IC.check : ''}</i><span>${x[0]}<span class="sr">${x[1] ? ', done' : ', not done'}</span></span></li>`).join('')}</ul></div>
        ${err}<div class="dact"><button class="btn sec" type="button" data-t="logcancel">Cancel</button><button class="btn" type="button" data-t="logsave">Save log</button></div></div></div>`;
    }
    if (st.dlg === 'bridge') {
      return `<div class="dlg"><div class="dlg-box" role="dialog" aria-modal="true" aria-labelledby="dlgT">${head('Request bridging extension', nameOf(CS[f.cid].pid) + ' · Corvela Access Program')}
        <dl class="kv tight"><div><dt>Doses</dt><dd>2 (8 weeks)</dd></div><div><dt>Reason</dt><dd>Private coverage ended. Public application in progress</dd></div><div><dt>Ships from</dt><dd>Lakeshore Specialty Pharmacy</dd></div></dl>
        <div class="dact"><button class="btn sec" type="button" data-t="bcancel">Cancel</button><button class="btn" type="button" data-t="bsubmit">Submit</button></div></div></div>`;
    }
    return '';
  }
  function summary(cid) {
    const c = CS[cid], out = [['Identity verified', isVerified(cid)]];
    if (c.ship) out.push(['Coverage explained', !!st.seen[cid + ':coverage']], ['Shipment booked', !!st.ship[cid]]);
    if (c.rep && c.rep.chips.length || st.reports[cid]) out.push(['Safety event reported', !!(st.reports[cid] || []).length]);
    if (cid === 'nadia' || cid === 'victor') out.push(['Nurse callback booked', st.tasks.some((t) => t.cid === cid && t.type === 'nurse')]);
    if (c.cov.some((v) => v.renew)) out.push(['Renewal started', !!st.renewed[cid]]);
    if (c.cov.some((v) => v.bridge)) out.push(['Bridging extension requested', !!st.bridged[cid]]);
    return out;
  }

  /* ---------- the caller's speech bubble and the waveform ---------- */
  const bub = {
    host: null, el: null, t: 0, raf: 0,
    show(pid, text) {
      clearTimeout(this.t); if (!this.host) return;
      const k = this.host;
      k.innerHTML = `<div class="bub${pid === 'you' ? ' me' : ''}" data-k="bubble">${avatar(pid, 'bav')}<div class="bt"><b>${nameOf(pid)}</b><p>${esc(text)}</p></div></div>`;
      this.el = k.firstChild; this.el.style.visibility = 'hidden'; this.place(true);
      if (!this.raf) { const loop = () => { this.raf = this.el ? requestAnimationFrame(loop) : 0; if (this.el) this.place(); }; this.raf = requestAnimationFrame(loop); }
    },
    hold(ms) { clearTimeout(this.t); this.t = setTimeout(() => this.hide(), ms); },
    hide(now) { clearTimeout(this.t); if (this.host) this.host.innerHTML = ''; this.el = null; if (now && this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; } },
    place(first) {
      const b = this.el; if (!b || !root) return;
      const cont = root.querySelector('#content'); if (!cont) return;
      const R = root.getBoundingClientRect(), k = R.width / root.offsetWidth || 1, cr = cont.getBoundingClientRect();
      const L0 = (cr.left - R.left) / k, T0 = (cr.top - R.top) / k, W0 = cr.width / k, H0 = cr.height / k;
      const w = b.offsetWidth, h = b.offsetHeight;
      const rh = root.querySelector('#content .rhead'), rb = rh ? (rh.getBoundingClientRect().bottom - R.top) / k + 6 : T0 + 12;
      const cand = [[L0 + W0 - w - 18, T0 + 12], [L0 + 18, T0 + 12], [L0 + W0 - w - 18, rb], [L0 + 18, rb], [L0 + W0 - w - 18, T0 + H0 - h - 70], [L0 + 18, T0 + H0 - h - 70]];
      /* faces count fifty times over: a bubble never sits on a person's picture */
      const faces = Array.from(root.querySelectorAll('#content .av, .dlg-box [data-t]:focus')).map((e) => [e, 50]);
      if (root.querySelector('.dlg-box')) {          // a form is open: over the top bar first, never on the form's controls
        const RW = root.offsetWidth; cand.unshift([RW - w - 12, 8], [12, 8]);
        root.querySelectorAll('.dlg-box [data-t], .dlg-box select, .dlg-box textarea').forEach((e) => faces.push([e, 5]));
      }
      const av = (cfg.avoid ? cfg.avoid() : []).filter(Boolean).map((e) => [e, 1]).concat(faces);
      const boxes = av.map(([e, wt]) => { const r = e.getBoundingClientRect(); return r.width ? { x: (r.left - R.left) / k - 10, y: (r.top - R.top) / k - 10, w: r.width / k + 20, h: r.height / k + 20, wt } : null; }).filter(Boolean);
      const over = (c) => boxes.reduce((s, r) => s + r.wt * Math.max(0, Math.min(c[0] + w, r.x + r.w) - Math.max(c[0], r.x)) * Math.max(0, Math.min(c[1] + h, r.y + r.h) - Math.max(c[1], r.y)), 0) + (c[1] + h > T0 + H0 ? 1e9 : 0);
      let best = cand[0], bo = Infinity;
      const prev = b.dataset.p ? +b.dataset.p : -1;
      if (prev >= 0 && over(cand[prev]) === 0) best = cand[prev], bo = 0;
      else cand.forEach((c, i) => { const o = over(c); if (o < bo) { bo = o; best = c; b.dataset.p = i; } });
      b.style.left = Math.round(best[0]) + 'px'; b.style.top = Math.round(best[1]) + 'px';
      if (first) b.style.visibility = '';
    }
  };
  function speaking(onOff, pid) {
    const w = root && root.querySelector('#wave'), s = root && root.querySelector('#cbSay');
    if (w) w.classList.toggle('on', !!onOff);
    bub.talking = !!onOff;
    if (s) s.textContent = onOff ? (pid === 'you' ? 'You are speaking.' : `${nameOf(pid)} is speaking.`) : '';
  }
  function say(pid, id, o) {
    o = o || {};
    const K = window.Kit, text = (LN.CALLERS || {})[id] || id, sp = (K && K.SPEED) || 1;
    bub.show(pid, text); speaking(true, pid);
    const p = K ? K.Voice.say(id, { wait: true, text }) : new Promise((r) => setTimeout(r, Math.max(2200, text.split(/\s+/).length * 380) / sp));
    return p.then(() => { speaking(false); bub.hold((st.dlg ? 1500 : o.hold || 8000) / sp); });
  }

  /* ---------- drawing, with focus kept where it was ---------- */
  let wantFocus = null;
  function render() {
    if (!root) return;
    const a = document.activeElement, inApp = a && root.contains(a) && a !== document.body;
    const key = wantFocus || (inApp && a.dataset ? a.dataset.t : null), inContent = inApp && !!a.closest('#content'), inDlg = inApp && !!a.closest('#dlgHost');
    const c = root.querySelector('#content'), sy = c.scrollTop, prevKey = c.dataset.v;
    const vkey = st.view + ':' + (st.cid || '') + ':' + st.tab;
    c.innerHTML = st.view === 'calls' ? viewCalls() : st.view === 'case' ? viewCase() : st.view === 'tasks' ? viewTasks() : viewPlace(st.view === 'cases' ? 'Cases' : 'Reports');
    c.dataset.v = vkey; c.scrollTop = prevKey === vkey ? sy : 0;
    const host = root.querySelector('#dlgHost'), had = !!host.firstChild, ta = host.querySelector('textarea'), taSel = ta && document.activeElement === ta ? [ta.selectionStart, ta.selectionEnd] : null;
    host.innerHTML = dialog();
    chromeUpdate();
    emit('render');
    if (cfg.noFocus) { wantFocus = null; return; }
    wantFocus = null;
    const fx = (e) => { e.focus({ preventScroll: true }); return true; };
    if (st.dlg && !had) { const h = host.querySelector('#dlgT'); if (h) fx(h); return; }
    if (!inApp || (a.isConnected && document.activeElement === a)) return;
    const e = key ? root.querySelector(`[data-t="${CSS.escape(key)}"]`) : null;
    if (e && !e.disabled) { fx(e); if (taSel && e.tagName === 'TEXTAREA') e.setSelectionRange(taSel[0], taSel[1]); return; }
    if (inDlg && st.dlg) { const h = host.querySelector('#dlgT'); if (h) fx(h); return; }
    if (inDlg && st.opener) { const o = root.querySelector(`[data-t="${CSS.escape(st.opener)}"]`); if (o && !o.disabled) { fx(o); return; } }
    if (inContent || inDlg) focusHead();
  }
  function focusHead() { const h = root.querySelector('#content h2'); if (h) h.focus({ preventScroll: true }); }
  function announce(t) { const e = root && root.querySelector('#alive'); if (!e) return; e.textContent = ''; setTimeout(() => { e.textContent = t; }, 60); }
  function toast(t) {
    const e = root.querySelector('#toast'); clearTimeout(toastT);
    e.innerHTML = t ? `${IC.check}<span>${esc(t)}</span>` : ''; e.classList.remove('in'); void e.offsetWidth; if (t) e.classList.add('in');
    if (t) toastT = setTimeout(() => { e.innerHTML = ''; }, 4200 / ((window.Kit && window.Kit.SPEED) || 1));
  }
  setInterval(() => { const e = root && root.querySelector('#cdown'); if (e && st.f && st.dlg === 'report' && !st.f.late) { const s = dueLeft(); if (e.textContent !== s) e.textContent = s; } }, 1000);

  /* ---------- actions ---------- */
  function go(v) { st.view = v; st.dlg = null; st.f = null; st.err = ''; render(); emit('view', v); }
  function openCase(id) {
    if (!CS[id]) { toast('Not this one for this practice.'); return false; }
    st.view = 'case'; st.cid = id; st.tab = 'summary'; st.dlg = null; render(); emit('view', 'case'); return true;
  }
  function startCall(o, silent) {
    const c = CS[o.cid], pid = o.pid || c.pid;
    st.call = { cid: o.cid, pid, name: o.name || nameOf(pid), phone: o.phone || (P[pid] && P[pid].phone) || '', dir: o.dir || 'Outbound', startMin: toMin(o.at || st.clock), state: 'live', endedAt: '' };
    st.clockAt = performance.now();
    if (!silent) { note(o.cid, `${st.call.dir} call started with ${st.call.name}.`); emit('callstart', st.call); }
  }
  function closeDlg() { const was = st.dlg; st.dlg = null; st.f = null; st.err = ''; render(); emit('dialog', null, was); }
  function openDlg(name, f, act) { if (!bub.talking) bub.hide(); st.opener = act; st.dlg = name; st.err = ''; st.f = f; render(); emit('dialog', name); }
  function exec(act, o) {
    o = o || {};
    const i = act.indexOf(':'), k = i < 0 ? act : act.slice(0, i), v = i < 0 ? '' : act.slice(i + 1);
    const f = st.f;
    switch (k) {
      case 'nav': go(v); break;
      case 'call': { const r = st.calls.find((x) => x.id === v); if (!r || !r.cid) { if (!o.quiet) toast('Not this one for this practice.'); return false; } return openCase(r.cid); }
      case 'callstart': { if (!st.cid || inCall(st.cid)) return false; startCall({ cid: st.cid }); render(); break; }
      case 'vdob': case 'vpost': {
        const id = st.cid; if (!id || !inCall(id) || isVerified(id)) return false;
        const vf = st.vf[id] = st.vf[id] || {}, key = k === 'vdob' ? 'dob' : 'post';
        vf[key] = o.checked != null ? !!o.checked : !vf[key];
        if (vf.dob && vf.post) { stamp('verified'); st.verified[id] = st.clock; note(id, 'Identity verified: date of birth and postal code.'); wantFocus = 'tab:summary'; render(); emit('verified', id); if (!o.quiet) announce('Identity verified. The case tabs are open.'); }
        else render();
        break;
      }
      case 'tab': {
        if (!st.cid) return false;
        if (locked(st.cid, v)) { if (!o.quiet) toast('Verify the caller first.'); return false; }
        st.tab = v; if (inCall(st.cid)) st.seen[st.cid + ':' + v] = true; render(); break;
      }
      case 'ship': if (!st.cid || !CS[st.cid].ship || st.ship[st.cid]) return false; openDlg('ship', { kind: 'ship', cid: st.cid, addr: false, date: null }, act); break;
      case 'saddr': if (!f || f.kind !== 'ship') return false; f.addr = o.checked != null ? !!o.checked : !f.addr; st.err = ''; render(); emit('form', act); break;
      case 'sdate': if (!f || f.kind !== 'ship') return false; f.date = v; st.err = ''; render(); emit('form', act); break;
      case 'scancel': if (st.dlg !== 'ship') return false; closeDlg(); break;
      case 'sconfirm': {
        if (!f || f.kind !== 'ship') return false;
        if (!f.addr || !f.date) { st.err = 'Tick Address confirmed and choose a delivery date.'; render(); announce(st.err); return false; }
        const label = CS[f.cid].ship.dates.find((d) => d[0] === f.date)[1];
        st.ship[f.cid] = { date: f.date, label }; note(f.cid, `First covered shipment booked with Lakeshore Specialty Pharmacy. Delivery ${label}.`);
        const cid = f.cid; closeDlg(); if (!o.quiet) toast('Shipment booked.'); emit('shipped', cid); break;
      }
      case 'report': case 'report2': {
        const id = st.cid; if (!id || !CS[id].rep) { if (!o.quiet) toast('Not this one for this practice.'); return false; }
        if ((st.reports[id] || []).length && !st.drafts[id]) { st.tab = 'safety'; render(); if (!o.quiet) toast('This report has already been sent.'); return false; }
        stamp('report');
        const r = CS[id].rep, d = st.drafts[id];
        const f0 = d ? Object.assign({}, d, { chips: d.chips.slice(), confirm: false }) : { kind: 'report', cid: id, prod: '', chips: r.chips.map(() => false), text: '', ser: null, late: false, confirm: false };
        f0.openedAt = performance.now(); if (o.prefill) Object.assign(f0, o.prefill);
        delete st.drafts[id];
        openDlg('report', f0, act); break;
      }
      case 'rprod': if (!f || f.kind !== 'report') return false; f.prod = o.value != null ? o.value : v; st.err = ''; render(); emit('form', act); break;
      case 'rchip': if (!f || f.kind !== 'report') return false; f.chips[+v] = !f.chips[+v]; st.err = ''; render(); emit('form', act); break;
      case 'rtext': if (!f || f.kind !== 'report') return false; f.text = o.value != null ? o.value : f.text; return true;     // typing never redraws
      case 'rser': if (!f || f.kind !== 'report') return false; f.ser = v; render(); emit('form', act); break;
      case 'rcancel': if (st.dlg !== 'report') return false; f.confirm = true; render(); { const b = root.querySelector('[data-t="rkeep"]'); if (b && !cfg.noFocus) b.focus({ preventScroll: true }); } break;
      case 'rkeep': if (!f || !f.confirm) return false; f.confirm = false; wantFocus = 'rcancel'; render(); break;
      case 'rclose': if (st.dlg !== 'report') return false; closeDlg(); break;
      case 'rdraft': {
        if (!f || f.kind !== 'report') return false;
        st.drafts[f.cid] = Object.assign({}, f, { chips: f.chips.slice(), savedAt: st.clock }); note(f.cid, 'Safety report saved as a draft. Not sent.');
        const cid = f.cid; st.tab = 'safety'; closeDlg(); if (!o.quiet) toast("Saved as a draft. It hasn't been sent."); emit('drafted', cid); break;
      }
      case 'rsend': {
        if (!f || f.kind !== 'report') return false;
        const rd = rowsDone(f); if (!rd.pr || !rd.ev) { st.err = 'Fill in the product and the event before you send.'; render(); announce(st.err); return false; }
        stamp('sent');
        const r = CS[f.cid].rep, chips = f.chipList || r.chips, extra = f.extra || r.extra;
        const ev = chips.filter((_, j) => f.chips[j] && !extra.includes(j)).concat(f.text.trim() ? [f.text.trim()] : []).join('. ');
        const rep = { cid: f.cid, date: st.date, at: st.clock, day0: r.day0, late: !!f.late, prod: f.prod, chips: f.chips.slice(), ser: f.ser, event: ev || f.text, form: f, corr: false };
        (st.reports[f.cid] = st.reports[f.cid] || []).push(rep);
        note(f.cid, `Safety report sent to Halden drug safety${f.late ? ', late' : ' on Day 0'}.`);
        st.tab = 'safety'; const cid = f.cid; closeDlg();
        if (!o.quiet) toast(`Sent to Halden drug safety · ${rep.date}, ${rep.at} · ${rep.late ? 'Late' : 'Day 0 met'}`);
        emit('sent', rep); break;
      }
      case 'newtask': { const pid = st.call ? st.call.cid && CS[st.call.cid].pid : st.cid ? CS[st.cid].pid : 'nadia'; openDlg('task', { kind: 'task', pid, cid: st.call ? st.call.cid : st.cid, type: null, when: null, note: '' }, act); break; }
      case 'ttype': if (!f || f.kind !== 'task') return false; f.type = v; st.err = ''; render(); emit('form', act); break;
      case 'twhen': if (!f || f.kind !== 'task') return false; f.when = +v; st.err = ''; render(); emit('form', act); break;
      case 'tnote': if (!f || f.kind !== 'task') return false; f.note = o.value != null ? o.value : f.note; return true;
      case 'tcancel': if (st.dlg !== 'task') return false; closeDlg(); break;
      case 'tcreate': {
        if (!f || f.kind !== 'task') return false;
        if (!f.type || f.when == null) { st.err = 'Choose a type and a time.'; render(); return false; }
        stamp('task');
        st.tasks.forEach((t) => { t.isNew = false; });
        const t = { type: f.type, when: TWHEN[f.when], note: f.note.trim(), pid: f.pid, cid: f.cid, isNew: true };
        st.tasks.unshift(t); note(f.cid, `${TTYPE.find((x) => x[0] === t.type)[1]} booked for ${t.when}.`);
        closeDlg(); if (!o.quiet) toast(`${TTYPE.find((x) => x[0] === t.type)[1]} booked for ${t.when}.`); emit('task', t); break;
      }
      case 'endcall': { if (!live() || st.dlg) return false; if (cfg.canEnd && !cfg.canEnd()) return false; openDlg('log', { kind: 'log', cid: st.call.cid, out: 'reached' }, act); break; }
      case 'logout': if (!f || f.kind !== 'log') return false; f.out = v; render(); break;
      case 'logcancel': if (st.dlg !== 'log') return false; closeDlg(); break;
      case 'logsave': {
        if (!f || f.kind !== 'log') return false;
        stamp('ended');
        const c = st.call; c.state = 'ended'; c.endedAt = st.clock;
        const row = st.calls.find((r) => r.cid === c.cid); if (row) { row.done = true; row.doneLabel = 'Done'; }
        note(c.cid, `Call logged: ${OUTS.find((x) => x[0] === f.out)[1]}.`);
        const cid = c.cid; closeDlg(); speaking(false); bub.hide(); if (!o.quiet) toast('Call logged.'); emit('logged', cid); break;
      }
      case 'bridge': if (!st.cid || st.bridged[st.cid]) return false; openDlg('bridge', { kind: 'bridge', cid: st.cid }, act); break;
      case 'bcancel': if (st.dlg !== 'bridge') return false; closeDlg(); break;
      case 'bsubmit': { if (!f || f.kind !== 'bridge') return false; st.bridged[f.cid] = true; note(f.cid, 'Bridging extension requested: 2 doses (8 weeks).'); const cid = f.cid; closeDlg(); if (!o.quiet) toast('Bridging extension requested. Next shipment before Dec 22.'); emit('bridged', cid); break; }
      case 'renew': { if (!st.cid || st.renewed[st.cid]) return false; st.renewed[st.cid] = true; note(st.cid, 'Renewal form sent to Dr. Ahmed’s office.'); render(); if (!o.quiet) toast('Renewal form sent to Dr. Ahmed’s office'); emit('renewed', st.cid); break; }
      case 'help': if (!o.quiet) toast("Help isn't part of this practice."); break;
      case 'hold': return false;
      default: return false;
    }
    emit('did', act);
    return true;
  }
  function handle(act, info) { if (emit('act', act, info || {}) === false) return; exec(act, info); }

  /* ---------- input: clicks, radio groups and tabs with arrow keys, Esc, and Tab kept inside a dialog ---------- */
  function wire() {
    root.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-t]'); if (!b || !root.contains(b) || b.disabled) return;
      handle(b.dataset.t, { kbd: e.detail === 0, x: e.clientX, y: e.clientY });
    });
    root.addEventListener('change', (e) => {
      const t = e.target;
      if (t.matches('input[type="checkbox"][data-t]')) handle(t.dataset.t, { checked: t.checked, kbd: false });
      else if (t.matches('select[data-t]')) handle(t.dataset.t + ':' + t.value, { value: t.value });
    });
    root.addEventListener('input', (e) => { const t = e.target; if (t.matches('textarea[data-t]')) handle(t.dataset.t, { value: t.value }); });
    root.addEventListener('keydown', (e) => {
      const t = e.target;
      if (t.matches && t.matches('[role="radio"], [role="tab"]')) {
        const grp = t.closest('[role="radiogroup"], [role="tablist"]'), items = Array.from(grp.querySelectorAll(t.getAttribute('role') === 'tab' ? '[role="tab"]' : '[role="radio"]'));
        let j = items.indexOf(t);
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (j + 1) % items.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (j - 1 + items.length) % items.length;
        else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = items.length - 1;
        else return;
        e.preventDefault(); const n = items[j]; wantFocus = n.dataset.t; n.focus({ preventScroll: true });
        if (t.getAttribute('role') === 'radio') handle(n.dataset.t, { kbd: true });
        else if (!locked(st.cid, n.dataset.t.slice(4))) handle(n.dataset.t, { kbd: true });
        if (document.activeElement !== n && root.contains(n)) n.focus({ preventScroll: true });
      }
    });
    document.addEventListener('keydown', (e) => {
      if (!st || !st.dlg || cfg.noFocus) return;
      if (e.key === 'Escape') { e.preventDefault(); const m = { ship: 'scancel', report: st.f && st.f.confirm ? 'rkeep' : 'rcancel', task: 'tcancel', log: 'logcancel', bridge: 'bcancel' }[st.dlg]; if (m) handle(m, { kbd: true }); return; }
      if (e.key === 'Tab') {
        const box = root.querySelector('.dlg-box'); if (!box) return;
        const fl = Array.from(box.querySelectorAll('button, input, textarea, select, a[href], [tabindex="0"]')).filter((x) => !x.disabled && x.offsetParent !== null && x.tabIndex >= 0);
        if (!fl.length) return;
        const first = fl[0], last = fl[fl.length - 1], a = document.activeElement;
        if (!box.contains(a)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && (a === first || a.id === 'dlgT')) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  window.App = {
    P, CS, IC, SCN, TTYPE, TWHEN, toMin, fmt, nameOf, avatar, initials, esc, cfg, CORR,
    get st() { return st; },
    mount(el) { root = el; if (!st) reset(); chrome(); wire(); render(); },
    reset, render, go, openCase, exec, handle, on, toast, announce, say, speaking, startCall: (o) => { startCall(o); render(); }, rowsDone, summary,
    bubble: (pid, text) => bub.show(pid, text), hideBubble: () => bub.hide(), holdBubble: (ms) => bub.hold(ms),
    setClock(s) { setClockQuiet(s); const c = root && root.querySelector('#aClock'); if (c) { c.classList.remove('tick'); void c.offsetWidth; c.classList.add('tick'); } render(); },
    setDate(s) { st.date = s; render(); },
    endCall(out) { if (!st.call) return; st.call.state = 'ended'; st.call.endedAt = st.clock; const row = st.calls.find((r) => r.cid === st.call.cid); if (row) { row.done = true; row.doneLabel = 'Done'; } if (out) note(st.call.cid, out); speaking(false); bub.hide(); render(); },
    el: (key) => root && root.querySelector(`[data-t="${CSS.escape(key)}"]`),
    sel: (key) => `#app [data-t="${key}"]`
  };
})();
