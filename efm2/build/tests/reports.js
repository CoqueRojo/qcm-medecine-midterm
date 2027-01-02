// "Report a mistake" on every question and the owner's page #/reports (SAM, 25 Dec 2026), with a stubbed Firebase: board/<uid> kept here in Node.
// Run: python3 -m http.server 8765 from the repo root, then: node reports.js [folder for screenshots]  (needs playwright)
const { chromium } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', SHOTS = process.argv[2];
let BOARD = {}, DENY = false, CLOUD = {};
const STUB = `
  let cb, cur = null; const no = () => { const e = new Error('no'); e.code = 'permission-denied'; throw e; };
  window.EFM2Account = {
    init(c, f) { cb = f; setTimeout(() => f(cur), 10); },
    signIn() { cur = { uid: window.NEXT_UID, name: window.NEXT_NAME, email: 'x@example.com' }; cb(cur); return Promise.resolve(); },
    signOut() { cur = null; cb(null); return Promise.resolve(); },
    load(uid) { return window.prLoad(uid); }, save(uid, d) { return window.prSave(uid, d); },
    ping() { return Promise.resolve(); }, seen() { return Promise.resolve([]); },
    share(uid, d) { return window.prShare(uid, d).then(r => { if (r === 'DENY') no(); }); },
    board() { return window.prBoard().then(r => { if (r === 'DENY') no(); return r; }); } };`;
const KEY = 'test-key', HASH = require('crypto').createHash('sha256').update(KEY).digest('hex');
async function open(b, uid, name, o) {
  const ctx = await b.newContext(Object.assign({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 }, deviceScaleFactor: SHOTS ? 2 : 1, permissions: ['clipboard-read', 'clipboard-write'] }, o || {})), p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.exposeFunction('prShare', async (u, d) => { if (DENY) return 'DENY'; BOARD[u] = d; return 'ok'; });
  await p.exposeFunction('prBoard', async () => DENY ? 'DENY' : Object.entries(BOARD).map(([u, d]) => Object.assign({ uid: u }, d)));
  await p.exposeFunction('prLoad', async u => CLOUD[u] || null); await p.exposeFunction('prSave', async (u, d) => { CLOUD[u] = d; });
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.route('**/app.js*', async r => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace(/const DESK = '[0-9a-f]{64}'/, `const DESK = '${HASH}'`) }); });
  await p.goto(URL); await p.waitForTimeout(400);
  await p.evaluate(([u, n]) => { window.NEXT_UID = u; window.NEXT_NAME = n; }, [uid, name]); await p.click('#gsign'); await p.waitForTimeout(700);
  return p;
}
const go = async (p, h, w = 500) => { await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(w); };
const results = [], check = (n, ok, info) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n, ok ? '' : info || ''); };
const rp = u => { try { return JSON.parse(BOARD[u].J).rp || []; } catch (e) { return []; } };
const start = (p, ids, mode = 'practice', ev) => p.evaluate(([ids, mode, ev]) => { EFM2._t.startSession('sem1', ids, mode, 'Test', 60, '#/', ev); location.hash = '#/q'; }, [ids, mode, ev]);
const report = async (p, why, text) => { await p.locator('[data-flag]').first().click(); if (why != null) await p.check(`.fl-r input[value="${why}"]`); if (text != null) await p.fill('#fl-x', text); await p.click('.fl-d [type=submit]'); await p.waitForTimeout(400); };
(async () => {
  const b = await chromium.launch();
  const lina = await open(b, 'LINA', 'Lina <b>K</b>'), sam = await open(b, 'SAM', 'Sam B');
  await go(lina, '#/s3/sem1', 900);
  const ids = await lina.evaluate(async () => { await EFM2._t.need('sem1'); const r = await (await fetch('data/sem1.js')).text(); let m; (0, eval)(r.replace('EFM2.add(', '(x=>{window._m=x})(')); return window._m.q.filter(q => q.a.length < q.o.length && q.cat === 'exam').slice(0, 3).map(q => q.id); });
  // 1. practice: the button is there before and after the answer, and the form keeps the keys to itself
  await start(lina, ids); await lina.waitForTimeout(500);
  check('practice: a button under the question', await lina.locator('.evc [data-flag]').count() === 1);
  await lina.click('[data-flag]'); await lina.focus('.fl-r input'); await lina.keyboard.press('a'); await lina.keyboard.press('Enter'); await lina.waitForTimeout(200);
  check('keys in the form do not answer the question, a reason is asked', await lina.evaluate(() => !document.querySelector('.opt.sel') && !document.querySelector('.verdict') && /Nothing is picked/.test(document.querySelector('#fl-e').textContent)));
  await lina.check('.fl-r input[value="4"]'); await lina.click('.fl-d [type=submit]'); check('"Something else" needs a few words', await lina.locator('.fl-d').count() === 1);
  if (SHOTS) await lina.screenshot({ path: SHOTS + '/ordinateur-formulaire.png' });
  await lina.keyboard.press('Escape'); await lina.waitForTimeout(100); check('Escape closes it, nothing is sent', await lina.locator('.fl-d').count() === 0 && !rp('LINA').length);
  const shown = await lina.evaluate(() => [...document.querySelectorAll('.opt .ot')].map(x => x.textContent));
  await report(lina, 0, 'It should be B <img src=x onerror=window.HACK=1>');
  check('the report is in the summary at once, thanks shown', rp('LINA').length === 1 && rp('LINA')[0][0] === ids[0] && /Thank you/.test(await lina.textContent('#toast')) && /Mistake reported/.test(await lina.textContent('[data-flag]')), JSON.stringify(rp('LINA')));
  check('same five fields as the published rules, under 40 000 characters', Object.keys(BOARD.LINA).sort().join() === 'J,e,n,ph,t' && BOARD.LINA.J.length < 40000);
  // 2. the exam in the Evalbox style hides it, its correction shows it
  await start(lina, ids, 'exam', { on: 1 }); await lina.waitForTimeout(500);
  check('Evalbox exam: no button during the exam', await lina.locator('[data-flag]').count() === 0);
  // 3. offline or rules missing: it waits, then leaves by itself
  DENY = true; const omar = await open(b, 'OMAR', 'Omar T'); await go(omar, '#/s3/sem1', 700); await start(omar, ids); await omar.waitForTimeout(500);
  await report(omar, 2, ''); check('refused: the person is told that it waits', /saved/.test(await omar.textContent('#toast')) && !BOARD.OMAR, await omar.textContent('#toast'));
  DENY = false; await omar.waitForTimeout(1500); await omar.reload(); await omar.waitForTimeout(500); await omar.evaluate(() => { window.NEXT_UID = 'OMAR'; window.NEXT_NAME = 'Omar T'; }); await omar.click('#gsign'); await omar.waitForTimeout(3500);
  check('it leaves at the next visit', rp('OMAR').length === 1, JSON.stringify(rp('OMAR')));
  // 4. quick fire, look-alikes, diagrams, patients, pictures
  const other = async (name, h, act) => { await go(lina, h, 1100); try { await act(); await lina.waitForTimeout(400); await report(lina, 1, 'test ' + name); } catch (e) { check(name, false, e.message.slice(0, 300)); return; } const r = rp('LINA').find(x => x[2] === 'test ' + name); check(name + ': reported', r && r[3] && r[5] && r[8], JSON.stringify(r)); if (r) { await go(lina, r[8], 900); check(name + ': its link opens a page', !(await lina.$('.hm-stage')), r[8]); } };
  await other('quick', '#/quick/sem1', async () => { await lina.click('[data-go]'); await lina.click('[data-o="0"]'); });
  await other('mix', '#/mix/sem1', async () => { await lina.click('[data-cq]'); await lina.waitForTimeout(300); await lina.click('.cf-o [data-o="0"]'); });
  await other('lab', '#/lab/anat3', async () => { const h = await lina.getAttribute('.lbx-grid a', 'href'); await go(lina, h, 900); await lina.click('[data-md="mem"]'); await lina.click('#lbxup'); await lina.click('[data-kn="1"]'); await lina.click('#lbxck'); });
  await other('patient', '#/patient/lhf', async () => { await lina.click('[data-dx]'); for (let k = 0; k < 2; k++) { const x = lina.locator('.vp-dx [data-p]'); if (await x.count()) await x.first().click(); await lina.waitForTimeout(300); } });
  await other('photos', '#/photos', async () => { await lina.click('[data-show]'); });
  // 5. the owner
  BOARD.EVIL = { n: '<img src=x onerror=window.HACK=1>', e: '', ph: '', t: Date.now(), J: JSON.stringify({ rp: [['"><img src=x onerror=window.HACK=1>', 9, '<img src=x onerror=window.HACK=1>', '<i>', 5, 'zz', {}, '99', 'javascript:alert(1)', '<b>', 'x'], 7, null] }) };
  await go(sam, '#/reports'); check('without the private link: home page', !(await sam.$('#flr')));
  await go(sam, '#/desk/' + KEY, 1500); check('"Who is online" says how many are new', /Mistakes reported \(\d+ new\)/.test(await sam.textContent('#onlfl')), await sam.textContent('#onlfl'));
  await sam.click('#onlfl'); await sam.waitForTimeout(1500);
  const n = rp('LINA').length + rp('OMAR').length + 1;
  const o = await sam.evaluate(id => ({ n: document.querySelectorAll('.fl-c').length, c: [...document.querySelectorAll('.fl-c')].filter(x => x.dataset.key.endsWith('|' + id)).map(x => x.innerText), opts: [...[...document.querySelectorAll('.fl-c')].find(x => x.dataset.key === 'LINA|' + id).querySelectorAll('.fl-o li span')].map(x => x.textContent), hack: window.HACK, js: document.querySelectorAll('a[href^=javascript]').length }), ids[0]);
  check('every report is listed', o.n === n, o.n + ' / ' + n);
  check('names and messages are shown as text, nothing runs', !o.hack && !o.js && o.c.some(t => t.includes('Lina <b>K</b>') && t.includes('It should be B <img')), JSON.stringify(o.c));
  check('the options are in the order that person had', JSON.stringify(o.opts) === JSON.stringify(shown), JSON.stringify([o.opts, shown]));
  check('two people on one question: said on the card', o.c.every(t => /1 other person reported it too/.test(t)));
  await sam.click('#flcopy'); await sam.waitForTimeout(200); const clip = await sam.evaluate(() => navigator.clipboard.readText());
  check('the copied list has the id, the message and their letters, no name', clip.includes(ids[0]) && clip.includes('It should be B') && /Their letters: A = /.test(clip) && !/Lina|Omar/.test(clip), clip.slice(0, 600));
  await sam.click(`[data-key="LINA|${ids[0]}"] [data-d]`); await sam.waitForTimeout(1600);
  check('done: leaves the new ones, kept in the account', await sam.locator('.fl-c').count() === n - 1 && JSON.parse(CLOUD.SAM.J).rpd[`LINA|${ids[0]}`].d > 0);
  // sent again after a correction: new again
  await start(lina, ids); await lina.waitForTimeout(500); await report(lina, 1, 'Still wrong'); await sam.evaluate(() => EFM2PEOPLE.forget()); await go(sam, '#/online', 900); await go(sam, '#/reports', 900);
  check('reported again: back in the new ones', /Still wrong/.test(await sam.textContent('#flr')));
  await lina.click('[data-flag]'); await lina.click('[data-u]'); await lina.waitForTimeout(500); check('taken back: gone from the summary', !rp('LINA').some(r => r[0] === ids[0]) && /Report a mistake/.test(await lina.textContent('[data-flag]')));
  // 6. phone, light and dark
  delete BOARD.EVIL; BOARD.LINA.n = 'Lina K';
  for (const th of ['light', 'dark']) {
    await sam.setViewportSize({ width: 390, height: 844 }); await lina.setViewportSize({ width: 390, height: 844 });
    for (const p of [sam, lina]) await p.evaluate(t => { localStorage.setItem('efm2-theme', t); document.documentElement.dataset.theme = t; }, th);
    await sam.evaluate(() => EFM2PEOPLE.forget()); await go(sam, '#/online'); await go(sam, '#/reports', 900);
    const w = await sam.evaluate(() => document.documentElement.scrollWidth); check(`phone ${th}: the list is not wider than the screen`, w <= 390, w);
    if (SHOTS) await sam.screenshot({ path: `${SHOTS}/telephone-liste-${th}.png` });
    await lina.locator('[data-flag]').scrollIntoViewIfNeeded(); if (SHOTS) await lina.screenshot({ path: `${SHOTS}/telephone-bouton-${th}.png` });
    await lina.click('[data-flag]'); const r = await lina.evaluate(() => { const x = document.querySelector('.fl-d').getBoundingClientRect(); return [x.left, x.right, x.top, x.bottom]; });
    check(`phone ${th}: the form fits`, r[0] >= 0 && r[1] <= 390 && r[2] >= 0 && r[3] <= 844, r.join()); if (SHOTS) await lina.screenshot({ path: `${SHOTS}/telephone-formulaire-${th}.png` });
    await lina.click('.fl-d [data-x]');
  }
  if (SHOTS) { await sam.setViewportSize({ width: 1280, height: 900 }); await sam.evaluate(() => { document.documentElement.dataset.theme = 'light'; }); await sam.waitForTimeout(200); await sam.screenshot({ path: SHOTS + '/ordinateur-liste.png' }); }
  DENY = true; await sam.evaluate(() => EFM2PEOPLE.forget()); await go(sam, '#/online'); await go(sam, '#/reports', 700); check('refused by Firebase: the rules to paste are shown', !!(await sam.$('#onlrules')));
  for (const [k, p] of Object.entries({ lina, omar, sam })) check('no page error, ' + k, !p.errs.length, p.errs.join(' | '));
  await b.close(); process.exit(results.every(Boolean) ? 0 : 1);
})();
