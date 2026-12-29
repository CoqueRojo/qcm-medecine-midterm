// "Everyone's progress" (#/people, SAM 21 Dec 2026), with a stubbed Firebase: summaries board/<uid> kept here in Node.
// Run: python3 -m http.server 8765 from the repo root, then: node people.js [folder for screenshots]  (needs playwright)
const { chromium } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', SHOTS = process.argv[2];
let BOARD = {}, DENY = true, CLOUD = {}, SLOW = {};
const STUB = `
  let cb, cur = null; const no = () => { const e = new Error('no'); e.code = 'permission-denied'; throw e; };
  window.EFM2Account = {
    init(c, f) { cb = f; setTimeout(() => f(cur), 10); },
    signIn() { cur = { uid: window.NEXT_UID, name: window.NEXT_NAME, email: window.NEXT_UID.toLowerCase() + '@gmail.com' }; cb(cur); return Promise.resolve(); },
    signOut() { cur = null; cb(null); return Promise.resolve(); },
    load(uid) { return window.prLoad(uid); }, save() { return Promise.resolve(); },
    ping() { return Promise.resolve(); }, seen() { return Promise.resolve([]); },
    share(uid, d) { return window.prShare(uid, d).then(r => { if (r === 'DENY') no(); }); },
    board() { return window.prBoard().then(r => { if (r === 'DENY') no(); return r; }); } };`;
// the private link of the owner's pages: the test puts the SHA-256 of its own key in app.js (the real key is not in the repo)
const KEY = 'test-key', HASH = require('crypto').createHash('sha256').update(KEY).digest('hex');
const desk = p => p.route('**/app.js*', async r => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace(/const DESK = '[0-9a-f]{64}'/, `const DESK = '${HASH}'`) }); });
async function open(browser, o) {
  const ctx = await browser.newContext(Object.assign({ serviceWorkers: 'block' }, o || {})), p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.exposeFunction('prShare', async (uid, d) => { if (DENY) return 'DENY'; BOARD[uid] = d; return 'ok'; });
  await p.exposeFunction('prBoard', async () => DENY ? 'DENY' : Object.entries(BOARD).map(([uid, d]) => Object.assign({ uid }, d)));
  await p.exposeFunction('prLoad', async uid => { if (SLOW[uid]) await new Promise(r => setTimeout(r, SLOW[uid])); return CLOUD[uid] || null; });
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await desk(p);
  await p.goto(URL); await p.waitForTimeout(400);
  return p;
}
const signIn = async (p, uid, name) => { await p.evaluate(([u, n]) => { window.NEXT_UID = u; window.NEXT_NAME = n; }, [uid, name]); await p.click('#gsign'); await p.waitForTimeout(700); };
const go = async (p, h, w = 400) => { await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(w); };
const leave = p => p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); });
const results = [];
const check = (name, ok, info) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, ok ? '' : info || ''); };
// a made-up progress: every `every`-th exam question of the modules done over the last days
const progress = (p, mods, every, right) => p.evaluate(([mods, every, right]) => {
  const q = {}, log = [], dq = { x: {} }, tm = { x: {} }, ex = [], now = Date.now(), key = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
  let k = 0;
  const ids = window.TEST_IDS; for (const m of mods) for (const id of ids[m]) { if (k++ % every) continue; const ok = (k % 10) / 10 < right ? 1 : 0, t = now - (k % 11) * 864e5; q[id] = { a: 1, c: ok, l: ok, p: ok, t, k: ok, f: ok }; const d = key(t); dq.x[d] = (dq.x[d] || 0) + 1; (tm.x[d] = tm.x[d] || {})[m] = (tm.x[d][m] || 0) + 55; }
  q['aianat-test-1'] = { a: 1, l: 1, p: 1, t: now };
  ex.push({ mod: mods[0], t: now - 864e5, n: 40, ok: 26, p: 27.5, title: 'Exam · Final training 1' });
  return { app: 'efm2', v: 3, J: JSON.stringify({ q, ex, pref: {}, log, dq, tm, sum: {}, cc: { [mods[0]]: { v: 13.37, t: 1 } } }), X: 'null', t: now };
}, [mods, every, right]);
(async () => {
  const b = await chromium.launch();
  // the ids of the exam questions, from the data files
  const vm = require('vm'), fs = require('fs'), path = require('path'), ids = {}, real = l => l.filter(q => q.cat !== 'other' && q.cat !== 'gen' && q.a.length < q.o.length).map(q => q.id), box = { EFM2: { add: m => { ids[m.id] = real(m.q); }, more: (id, l) => { ids[id].push(...real(l)); } } }; box.window = box;
  for (const f of ['anat3', 'vf', 'phy2', 'sem1', 'bioc', 'hist', 'mid25']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../data', f + '.js'), 'utf8'), box);
  const sam = await open(b, { viewport: { width: 1280, height: 900 }, deviceScaleFactor: SHOTS ? 2 : 1 }), fr = await open(b);
  for (const p of [sam, fr]) await p.evaluate(x => { window.TEST_IDS = x; }, ids);
  CLOUD.FRIEND = await progress(fr, ['anat3', 'sem1'], 2, .7);
  // 1. rules not published yet: refused quietly, the page says what to paste
  await signIn(sam, 'SAM', 'Sam B'); await go(sam, '#/people', 500); check('without the private link: home page', !(await sam.$('#ppl')) && !!(await sam.$('.hm-stage')));
  await go(sam, '#/desk/' + KEY, 700); await go(sam, '#/people', 600);
  const lock = await sam.evaluate(() => (document.querySelector('#onlrules') || {}).textContent || '');
  check('without the rules: box with the rules for this account', lock.includes('match /board/{uid}') && lock.includes('match /presence/{uid}') && lock.includes("== 'SAM'"), lock);
  DENY = false;
  // 2. a slow account: nothing is sent before the saved progress was read
  SLOW.FRIEND = 7500; await signIn(fr, 'FRIEND', 'Lina <b>K</b>'); await fr.waitForTimeout(6200); await leave(fr); await fr.waitForTimeout(200);
  check('nothing sent before the account is read', !BOARD.FRIEND, JSON.stringify(BOARD.FRIEND || '').slice(0, 200));
  await fr.waitForTimeout(2500); await leave(fr); await fr.waitForTimeout(400);
  const d = BOARD.FRIEND || { J: '{}' }, j = JSON.parse(d.J), want = Math.ceil(ids.anat3.length / 2);
  check('summary: questions done, days, exam', j.m && Math.abs(j.m.anat3.a - want) <= 1 && j.m.anat3.n === ids.anat3.length && j.m.anat3.ai === 1 && j.m.vf.a === 0 && Object.keys(j.d).length === 11 && j.x[0][2] === 27.5, d.J.slice(0, 500));
  check('summary: small, same fields as the rules, no CC mark', d.J.length < 20000 && Object.keys(d).sort().join() === 'J,e,n,ph,t' && !d.J.includes('13.37'), d.J.length);
  // 3. the owner: list, order, one person
  const day = 864e5, mk = async (uid, n, mods, ev, r, t) => { const x = await open(b); await x.evaluate(z => { window.TEST_IDS = z; }, ids); CLOUD[uid] = await progress(x, mods, ev, r); await signIn(x, uid, n); await leave(x); await x.waitForTimeout(300); if (BOARD[uid]) BOARD[uid].t = Date.now() - t; await x.context().close(); };
  await mk('YAS', 'Yasmine A', ['anat3', 'vf', 'phy2', 'sem1', 'bioc'], 1, .85, 3 * 36e5); await mk('OMAR', 'Omar T', ['anat3'], 5, .4, 2 * day);
  BOARD.EVIL = { n: '<img src=x onerror=window.HACK=1>', e: 'x', ph: 'javascript:1', t: Date.now() - 5 * day, J: '{"m":{"anat3":{"a":"<img src=x onerror=window.HACK=1>","n":-4}},"x":[["a","<i>",1,2,"<img src=x onerror=window.HACK=1>"],7],"c":[],"d":"z"}' };
  BOARD.BROKEN = { n: 'Broken note', e: '', ph: '', t: Date.now() - 6 * day, J: '{' };
  CLOUD.SAM = await progress(sam, ['anat3', 'vf', 'phy2'], 3, .8);
  await sam.evaluate(() => localStorage.clear()); await sam.reload(); await sam.waitForTimeout(500); await signIn(sam, 'SAM', 'Sam B'); await go(sam, '#/desk/' + KEY, 900); await go(sam, '#/people', 700);
  const l = await sam.evaluate(() => ({ rows: [...document.querySelectorAll('.ppl-l li')].map(x => x.textContent.replace(/\s+/g, ' ').trim()), link: !!document.querySelector('#side a[href="#/people"]'), hack: window.HACK, x: document.documentElement.scrollWidth - innerWidth }));
  check('list: 6 people, me included, no menu link', l.rows.length === 6 && l.rows.some(r => /Sam B you/.test(r)) && !l.link, JSON.stringify(l));
  check('names of others are shown as text, nothing runs', !l.hack && l.rows.some(r => r.includes('Lina <b>K</b>')));
  if (SHOTS) { delete BOARD.EVIL; delete BOARD.BROKEN; BOARD.FRIEND.n = 'Lina K'; await sam.evaluate(() => EFM2PEOPLE.forget()); await go(sam, '#/'); await go(sam, '#/people', 700); await sam.screenshot({ path: SHOTS + '/ordinateur-liste.png' }); }
  await sam.click('[data-ps="all"]'); const first = await sam.textContent('.ppl-l li .ppl-w b'); check('order by questions done', first === 'Yasmine A', first);
  await sam.click('.ppl-l a[href="#/people/FRIEND"]'); await sam.waitForTimeout(400);
  const o = await sam.evaluate(() => ({ h: document.querySelector('.phead h1').textContent, t: document.querySelector('#ppl').textContent.replace(/\s+/g, ' '), cells: document.querySelectorAll('.ppl-d .cell').length, part: [...document.querySelectorAll('.ppl-d .cell')].filter(c => parseFloat(c.style.getPropertyValue('--f')) > 0).length }));
  check('one person: modules, chapters, mock exam', o.h.startsWith('Lina') && o.cells > 140 && o.part > 30 && /27\.5\/40/.test(o.t) && o.t.includes(`of ${ids.anat3.length} exam questions`), JSON.stringify(o).slice(0, 600));
  await sam.evaluate(() => { document.querySelector('.ppl-d details').open = true; });
  if (SHOTS) await sam.screenshot({ path: SHOTS + '/ordinateur-personne.png', fullPage: true });
  for (const u of ['EVIL', 'BROKEN']) if (BOARD[u]) { await go(sam, '#/people/' + u, 300); }
  check('a broken or hostile note does not break the page', !(await sam.evaluate(() => window.HACK)) && !sam.errs.length, sam.errs.join());
  // 4. phone, light and black: nothing wider than the screen
  for (const th of ['light', 'dark']) for (const h of ['#/people', '#/people/FRIEND']) {
    await sam.setViewportSize({ width: 390, height: 844 }); await sam.evaluate(t => { localStorage.setItem('efm2-theme', t); document.documentElement.dataset.theme = t; }, th); await go(sam, '#/'); await go(sam, h, 500);
    const w = await sam.evaluate(() => { const y = document.querySelector('.ppl-d details'); if (y) y.open = true; return document.documentElement.scrollWidth; }); check(`phone ${th} ${h}: no sideways scroll`, w <= 390, w);
    if (SHOTS) await sam.screenshot({ path: `${SHOTS}/telephone-${h.includes('FRIEND') ? 'personne' : 'liste'}-${th}.png`, fullPage: th === 'light' });
  }
  // 5. someone else: no list, no menu link; signing out forgets the list
  DENY = true; await go(fr, '#/people', 400); const home = !!(await fr.$('.hm-stage')) && !(await fr.$('#ppl')); await go(fr, '#/desk/' + KEY, 700); await go(fr, '#/people', 600);
  const f = await fr.evaluate(() => ({ lock: !!document.querySelector('.onl-lock'), list: !!document.querySelector('.ppl-l'), link: !!document.querySelector('#side a[href="#/people"]') }));
  check('not the owner: no list, no link', home && f.lock && !f.list && !f.link, JSON.stringify(f));
  await go(fr, '#/stats', 500); check('everyone is told what the owner sees', /owner of the site can see/.test(await fr.textContent('#app')));
  for (const x of [sam, fr]) if (x.errs.length) check('no page error', false, x.errs.join(' | '));
  await b.close();
  process.exit(results.every(Boolean) ? 0 : 1);
})();
