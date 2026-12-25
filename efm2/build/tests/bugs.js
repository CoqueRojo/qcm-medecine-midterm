// The small bugs found in the check of 25 Dec 2026, one check each, so that they do not come back.
// Run: python3 -m http.server 8765 from the repo root, then: node bugs.js [word of one check]  (needs playwright)
const { chromium } = require('playwright');
const URL0 = 'http://localhost:8765/efm2/', only = (process.argv[2] || '').startsWith('/') ? process.argv[3] : process.argv[2];
const FAKE = `window.EFM2Account={init(c,onUser){this._u=onUser;setTimeout(()=>onUser(window.__out?null:{uid:'u1',name:'Sam',email:'sam@example.com',photo:''}),30)},signIn(){},
 signOut(){window.__outs=(window.__outs||0)+1;this._u(null)},
 async load(uid){return await window.__load(uid)},async save(uid,d){await window.__save(uid,JSON.parse(JSON.stringify(d)))},
 async ping(uid,d){(window.__ping=window.__ping||[]).push(d)}};`;
let bad = 0; const check = (n, ok, i) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + n, i == null ? '' : i); };
const wait = (p, ms) => p.waitForTimeout(ms);
const T = {};
async function site(b, o = {}) {
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: o.vp || { width: 1300, height: 850 }, hasTouch: !!o.touch }), net = { off: false, doc: o.doc || null, saves: 0 };
  await ctx.exposeFunction('__load', () => { if (net.off) throw new Error('offline'); return net.doc; });
  await ctx.exposeFunction('__save', (uid, d) => { if (net.off) throw new Error('offline'); net.doc = d; net.saves++; });
  await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={projectId:"x"};' }));
  await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
  await ctx.route('**fonts.g**', r => r.abort());
  const p = await ctx.newPage(); p.net = net; p.on('pageerror', e => check('no script error', false, e.message));
  if (o.date) await p.clock.install({ time: new Date(o.date) });
  if (o.route) await o.route(p);
  await p.goto(URL0 + (o.at || '#/')); await wait(p, o.date ? 100 : 900); if (o.date) { await p.clock.runFor(1500); await wait(p, 700); }
  return p;
}
const go = async (p, h, ms = 500) => { await p.evaluate(x => { location.hash = x; }, h); await wait(p, ms); };
const h1 = p => p.textContent('#app h1').catch(() => '');
const sess = p => p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')));

// a chapter that comes late must not be drawn over the page opened meanwhile
T.late = async b => {
  const p = await site(b, { at: '#/s3/anat3', route: q => q.route('**/sum/anat3-neuro-N1.js*', async r => { await new Promise(k => setTimeout(k, 1500)); r.continue().catch(() => { }); }) });
  await go(p, '#/s3/anat3/neuro/summary/N1', 300); await go(p, '#/stats', 2200);
  check('late chapter: the page opened meanwhile stays', /vitals/i.test(await h1(p)), await h1(p));
  const q = await site(b, { at: '#/s3/anat3', route: q => q.route('**/sum/anat3-neuro-N1.js*', async r => { await new Promise(k => setTimeout(k, 1200)); r.abort(); }) });
  await go(q, '#/s3/anat3/neuro/summary/N1', 300); await go(q, '#/stats', 1800);
  check('late failure: the page opened meanwhile stays', /vitals/i.test(await h1(q)), await h1(q));
  await q.unroute('**/sum/anat3-neuro-N1.js*'); await q.route('**/sum/anat3-neuro-N1.js*', r => r.abort());
  await go(q, '#/s3/anat3/neuro/summary/N1', 900);
  await q.unroute('**/sum/anat3-neuro-N1.js*'); await q.click('#app .btn.go', { timeout: 1500 }).catch(() => { }); await wait(q, 900);
  check('chapter that failed: Try again opens it', !!(await q.$('.sum')));
};
// signing out without a connection keeps the answers
T.signout = async b => {
  const p = await site(b, { at: '#/s3/bioc/bc/exam/C1' });
  await p.click('[data-go="practice"]'); await wait(p, 400); p.net.off = true;
  await p.click('.opt >> nth=0'); await p.click('[data-check]'); await wait(p, 200);
  const n = () => p.evaluate(() => Object.values((JSON.parse(localStorage.getItem('efm2-progress') || localStorage.getItem(Object.keys(localStorage).find(k => /"q":/.test(localStorage.getItem(k) || '')) || '') || '{}').q) || {}).filter(r => r.a).length);
  check('sign out: one answer to keep', await n() === 1);
  await p.click('#me'); await p.click('#me'); await wait(p, 700);
  check('sign out offline: the answer is still on the device', await n() === 1 && !(await p.evaluate(() => window.__outs)));
  check('sign out offline: it says why', /not saved/i.test(await p.textContent('#toast').catch(() => '')));
  p.net.off = false; await wait(p, 3600); await p.click('#me'); await p.click('#me'); await wait(p, 900);
  check('sign out online: saved, then signed out', await p.evaluate(() => window.__outs) === 1 && Object.values(JSON.parse(p.net.doc.J).q).filter(r => r.a).length === 1);
};
// a new theme or answers from another device do not send the reader back to the top
T.scroll = async b => {
  const p = await site(b, { at: '#/s3/anat3/neuro/summary/N2a' }); await wait(p, 600);
  const y = () => p.evaluate(() => Math.round(scrollY));
  await p.evaluate(() => scrollTo(0, 2400)); await wait(p, 200); const y0 = await y();
  await p.click('#themebtn'); await wait(p, 900);
  check('theme: the chapter stays where it was', y0 > 2000 && Math.abs(await y() - y0) < 120, y0 + ' → ' + await y());
  const d = JSON.parse(p.net.doc.J); d.q['zz-other'] = { a: 1, c: 1, l: 1, t: Date.now() }; p.net.doc = { ...p.net.doc, J: JSON.stringify(d), t: Date.now() };
  await p.evaluate(() => scrollTo(0, 2400)); await wait(p, 100);
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await wait(p, 900);
  check('answers of another device: the chapter stays where it was', Math.abs(await y() - y0) < 120, y0 + ' → ' + await y());
  await go(p, '#/s3/anat3/neuro/summary/N3', 900); check('another page starts at the top', await y() < 5, await y());
};
// the course panel closes with the last question
T.panel = async b => {
  const p = await site(b, { at: '#/s3/bioc/bc/exam/C1' }); await p.click('[data-go="practice"]'); await wait(p, 400);
  await p.click('[data-course]'); await wait(p, 300); check('panel open next to the question', !!(await p.$('#course')));
  await p.click('[data-grid]'); await p.click('#gridbox .grid button:last-child'); await wait(p, 200);
  await p.click('.opt >> nth=0'); await p.click('[data-check]'); await wait(p, 200); await p.click('[data-finish]'); await wait(p, 400);
  check('end of the QCM: the panel is closed', !!(await p.$('.endmon')) && !(await p.$('#course')) && !(await p.evaluate(() => document.body.classList.contains('with-course'))));
};
// the keyboard: a button in focus does its own work, the video keeps its arrows, Alt + arrow stays with the browser
T.keys = async b => {
  const p = await site(b, { at: '#/s3/bioc/bc/exam/C1' }); await p.click('[data-go="practice"]'); await wait(p, 400);
  const at = async () => (await sess(p)).i, id = async () => { const s = await sess(p); return s.ids[s.i]; };
  await p.focus('[data-star]'); await p.keyboard.press('Enter'); await wait(p, 200);
  let s = await sess(p); check('Enter on the star does not check the question', !s.chk[s.ids[s.i]]);
  check('Enter on the star stars it', await p.getAttribute('[data-star]', 'aria-pressed') === 'true');
  await p.focus('.opt >> nth=1'); await p.keyboard.press('Space'); await wait(p, 150);
  check('Space ticks an option and the focus stays on it', await p.evaluate(() => { const a = document.activeElement; return a.classList.contains('opt') && a.dataset.o === '1' && a.getAttribute('aria-checked') === 'true'; }));
  await p.keyboard.press('Enter'); await wait(p, 200); s = await sess(p); check('Enter on an option checks the question', !!s.chk[s.ids[s.i]]);
  await p.keyboard.press('Alt+ArrowRight'); await wait(p, 150); check('Alt + arrow is left to the browser', await at() === 0, await at());
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  await p.keyboard.press('Enter'); await wait(p, 150); check('Enter goes to the next question', await at() === 1);
  await p.keyboard.press('ArrowLeft'); await wait(p, 150); check('the arrow goes back', await at() === 0);
  await p.click('[data-course]'); await wait(p, 500); const i0 = await at();
  await p.evaluate(() => { const b = document.querySelector('#course button'); b.focus(); }); await p.keyboard.press('ArrowRight'); await wait(p, 150);
  check('arrows in the course panel do not change the question', await at() === i0);
  // the end screen: Enter on "Redo" works
  await p.click('#gridbox .grid button:last-child', { timeout: 500 }).catch(async () => { await p.click('[data-grid]'); await p.click('#gridbox .grid button:last-child'); });
  await wait(p, 200); await p.keyboard.press('Escape'); await p.click('.opt >> nth=0'); await p.click('[data-check]'); await wait(p, 200); await p.click('[data-finish]'); await wait(p, 400);
  const r = await p.$('.evcard2'); await r.focus(); const u = p.url(), t = (await sess(p)).title; await p.keyboard.press('Enter'); await wait(p, 500);
  check('end screen: Enter works on its buttons', p.url() !== u || (await sess(p)).title !== t);
};
// "1 day", never "1 days"
T.day = async b => {
  const p = await site(b, { date: '2027-01-03T09:00:00Z' }); const out = [];
  for (const h of ['#/', '#/s3', '#/s3/anat3', '#/m/anat3', '#/radar/anat3', '#/stats', '#/dates', '#/cal', '#/final', '#/final/anat3', '#/mark', '#/eve', '#/weak', '#/cards']) {
    await p.evaluate(x => { location.hash = x; }, h); await p.clock.runFor(900); await wait(p, 350);
    const t = await p.evaluate(() => document.querySelector('#app').innerText.replace(/\s+/g, ' ')); const m = /.{0,25}\b1 (days|questions|cards|minutes|modules|parts|answers)\b.{0,15}/i.exec(t); if (m) out.push(h + ': ' + m[0]);
  }
  check('the day before an exam: "1 day" everywhere', !out.length, out.join(' | '));
};
// the revision time and "Who is online" know every page
T.where = async b => {
  const p = await site(b, { date: '2026-12-28T09:00:00Z' });
  const PG = [['#/final/bioc', 'bioc'], ['#/lab/anat3', 'anat3'], ['#/mix/sem1', 'sem1'], ['#/eve/phy2', 'phy2'], ['#/mark/vf', 'vf'], ['#/patient', 'sem1'], ['#/quick/hist', 'hist'], ['#/videos/anat3', 'anat3']];
  const tot = () => p.evaluate(() => { const k = Object.keys(localStorage).find(x => /"tm":/.test(localStorage.getItem(x) || '')), o = {}; if (k) for (const D of Object.values(JSON.parse(localStorage.getItem(k)).tm)) for (const X of Object.values(D)) for (const [m, v] of Object.entries(X)) o[m] = (o[m] || 0) + v; return o; });
  const miss = []; for (const [h, m] of PG) { const a = await tot(); await p.evaluate(x => { location.hash = x; }, h); await p.clock.runFor(500); await wait(p, 250); await p.mouse.move(5, 5); await p.keyboard.press('Shift'); await p.clock.runFor(16000); await wait(p, 50); const z = await tot(); if (!((z[m] || 0) > (a[m] || 0))) miss.push(h); }
  check('revision time goes to the module of the page', !miss.length, miss.join(' '));
  const no = []; for (const h of ['#/quick', '#/weak', '#/mix/sem1', '#/patient', '#/videos/anat3']) { await p.evaluate(x => { window.__ping = []; location.hash = x; }, h); await p.clock.runFor(35000); await wait(p, 100); const w = await p.evaluate(() => (window.__ping.slice(-1)[0] || {}).w); if (!w || w === 'Home') no.push(h + '=' + w); }
  check('Who is online names every page', !no.length, no.join(' '));
};
// the correction of an exam read to the end: a blank stays a blank
T.review = async b => {
  const p = await site(b, { at: '#/m/bioc' });
  await p.evaluate(() => { const D = window.EFM2_DATA || {}; });
  await go(p, '#/s3/bioc/bc/exam/C1', 700); await p.click('[data-go="practice"]'); await wait(p, 400);
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('efm2-sess')); s.ids = s.ids.slice(0, 3); Object.assign(s, { mode: 'exam', title: 'Exam · Try', done: false, dur: 0, i: 0, sel: { [s.ids[0]]: [0, 1, 2, 3] } }); localStorage.setItem('efm2-sess', JSON.stringify(s)); window.__out = 1; });
  p.net.doc = null; await p.reload(); await wait(p, 1000); await go(p, '#/q', 500);
  await p.click('[data-submit]'); await p.click('[data-submit]'); await wait(p, 300); await p.click('#rev'); await wait(p, 300);
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await wait(p, 200); await p.click('[data-finish]'); await wait(p, 300);
  const t = await p.evaluate(() => [...document.querySelectorAll('.evtiles > div')].map(x => x.innerText.replace(/\s+/g, ' ')).join(' | ')), r = await p.textContent('#redo').catch(() => '');
  check('correction read to the end: blanks are not mistakes', /2 Blank/i.test(t) && /Redo the 1 mistake\b/.test(r), t + ' / ' + r.trim());
};
// the AI questions missed on a bad Wi-Fi come at the next visit of the page
T.retry = async b => {
  let ko = true; const p = await site(b, { at: '#/', route: q => q.route('**/data/ai-hist.js*', r => ko ? r.abort() : r.continue()) });
  await go(p, '#/s3/hist', 900); ko = false; await go(p, '#/', 300); await wait(p, 5200); await go(p, '#/s3/hist/his/practice', 1200);
  check('AI questions: asked for again after a failure', !!(await p.$('[data-go="practice"], .chl, [data-go]')) && !/not (yet|ready)|soon/i.test(await p.textContent('#app')), (await h1(p)));
};
(async () => {
  const b = await chromium.launch(), L = Object.keys(T).filter(k => !only || k === only);
  await Promise.all([0, 1, 2].map(async w => { for (let i = w; i < L.length; i += 3) { try { await T[L[i]](b); } catch (e) { check(L[i] + ' ran to the end', false, e.message.split('\n')[0]); } } }));
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
})();
