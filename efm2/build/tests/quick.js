// "Quick fire" (SAM, 24 Dec 2026): short questions against the clock (#/quick).
// Run: python3 -m http.server 8765 from the repo root, then: node quick.js [folder for screenshots]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', SHOT = process.argv[2];
const STUB = `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
const results = [];
const check = (name, ok, info) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info === undefined ? '' : info); };
async function open(b, opt, hash) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...(opt) }); const p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.goto(URL + (hash || '')); await p.waitForTimeout(700);
  return p;
}
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const go = async (p, h, w) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(w || 450); };
const shot = (p, n) => SHOT ? p.screenshot({ path: `${SHOT}/${n}.png` }) : 0;
// the question on the screen: its code, and the place of the right answer
const read = p => p.evaluate(() => {
  const dec = t => { const d = document.createElement('div'); d.innerHTML = t; return d.textContent; }, t = document.querySelector('.qf-q').textContent, o = [...document.querySelectorAll('[data-o] span')].map(x => x.textContent);
  for (const m of Object.values(window.EFM2_QUICK_D)) for (const s of Object.values(m)) for (const c of Object.values(s)) for (const q of c) if (dec(q[1]) === t && o.includes(dec(q[2][0])) && o.includes(dec(q[2][1]))) return { id: q[0], at: o.indexOf(dec(q[2][0])), n: o.length };
  return null;
});
const next = p => p.waitForFunction(() => !document.querySelector('.qf-y'), null, { timeout: 3000 }).then(() => p.waitForTimeout(40));
const qf = p => p.evaluate(() => JSON.parse(localStorage.getItem('efm2-v1')).qf);
(async () => {
  const b = await chromium.launch();
  const p = await open(b, { viewport: { width: 1440, height: 900 } }, '#/');
  const ix = await p.evaluate(() => window.EFM2_QUICK_I), mids = Object.keys(ix), M = mids[0], sub = Object.keys(ix[M])[0], ch = Object.keys(ix[M][sub])[0], N = ix[M][sub][ch], K = `${M}-${sub}-${ch}`;
  await p.click('#side [data-fly="tools"]'); await p.click('#side a[href="#/quick"]'); await p.waitForTimeout(500);
  check('the menu opens it on a module', new RegExp('^#/quick/\\w+').test(await p.evaluate(() => location.hash)), await p.evaluate(() => location.hash));
  await shot(p, 'pc-1-list');
  for (const mid of mids) {
    await go(p, '#/quick/' + mid);
    const want = Object.values(ix[mid]).reduce((t, s) => t + Object.keys(s).length, 0), got = (await p.$$('.qf-i li')).length;
    check(`${mid}: every chapter is listed`, got === want, `${got}/${want}`);
    const bad = await p.evaluate(m => { let n = 0; const ids = new Set(); for (const [s, S] of Object.entries(window.EFM2_QUICK_D[m])) for (const [c, C] of Object.entries(S)) for (const q of C) { if (q.length < 4 || q.length > 5 || new Set(q[2]).size !== 4 || ids.has(s + c + q[0])) n++; ids.add(s + c + q[0]); } return n; }, mid);
    check(`${mid}: 4 different options, one code each`, bad === 0, bad);
    const dead = await p.evaluate(() => [...document.querySelectorAll('.qf-i .t b')].filter(x => /^[A-Z]+\d+[a-z]?$/.test(x.textContent.trim())).length);
    check(`${mid}: titles`, dead === 0, dead);
  }
  await go(p, `#/s3/${M}`); check('module page links to it', await p.isVisible(`a.qf-lk[href="#/quick/${M}"]`));
  await go(p, `#/s3/${M}/${sub}`); check('part page links to it', await p.isVisible(`a.qf-lk[href="#/quick/${M}/${sub}"]`));
  await go(p, `#/s3/${M}/${sub}/summary/${ch}`, 1200); check('chapter summary links to it', !!(await p.$(`a.qf-lk[href="#/quick/${M}/${sub}-${ch}"]`)));
  await go(p, `#/quick/${M}/${sub}-Z9`); check('unknown chapter', await p.evaluate(() => location.hash) === '#/quick/' + M);
  await go(p, '#/'); check('home: a door in the chapter', !!(await p.$('.hd-d a[href^="#/quick/"]')));

  // a round, all right
  await go(p, `#/quick/${M}/${sub}-${ch}`); await p.click('[data-n="10"]'); await p.click('[data-go]');
  const seen = new Set(), at = new Set(); let twice = 0, lost = 0, n = 0;
  await shot(p, 'pc-2-question');
  while (await p.$('.qf-q')) {
    const q = await read(p); if (!q || q.n !== 4) { lost++; break; } if (seen.has(q.id)) twice++; seen.add(q.id); at.add(q.at);
    if (n % 2) await p.keyboard.press(String(q.at + 1)); else await p.click(`[data-o="${q.at}"]`);
    if (n === 3) await p.waitForTimeout(60), await shot(p, 'pc-3-right');
    await next(p); if (++n > 12) break;
  }
  check('10 different questions, answered by tap and by key', n === 10 && !twice && !lost, `${n}, twice ${twice}`);
  check('the right answer changes place', at.size >= 2, [...at].join(','));
  check('result 10 / 10', /^10 \/ 10/.test((await p.textContent('.qf-sc')).trim()));
  let r = (await qf(p))[K]; check('each question is remembered at level 2', Object.keys(r.q).length === 10 && Object.values(r.q).every(x => x[0] === 2));
  // the new ones come first
  await p.click('[data-a]'); let old = 0; const news = Math.min(10, N - 10);
  for (let i = 0; i < news; i++) { const q = await read(p); if (seen.has(q.id)) old++; await p.keyboard.press(String(q.at + 1)); await next(p); if (!(await p.$('.qf-q'))) break; }
  check('the second round brings the new questions', old <= 10 - news, `${old} old in ${news}`);
  await go(p, `#/quick/${M}/${sub}-${ch}`);
  // one miss: the answer, the reason, and it comes back, elsewhere
  await go(p, '#/quick/' + M); await p.click('[data-go]');
  let q = await read(p); const miss = q.id, wrong = (q.at + 1) % 4;
  await p.keyboard.press(String(wrong + 1));
  check('a miss shows the answer and why', await p.isVisible('.qf-o .ok') && await p.isVisible('.qf-o .ko') && (await p.textContent('.qf-f')).length > 25);
  await shot(p, 'pc-4-wrong');
  await p.waitForTimeout(1100); check('it waits after a miss', await p.isVisible('.qf-z'));
  await p.keyboard.press('Enter'); let back = 0, place = -1;
  for (let i = 1; i <= 6; i++) { q = await read(p); if (q.id === miss) { back = i; place = q.at; break; } await p.keyboard.press(String(q.at + 1)); await next(p); }
  check('the missed one comes back after 3 others, in another place', back === 4 && place !== wrong - 1, `after ${back - 1}`);
  check('it says so', await p.isVisible('.qf-w em')); await p.keyboard.press(String(q.at + 1)); await next(p);
  const lv = Object.values(await qf(p)).flatMap(x => Object.entries(x.q)).find(x => x[0] === miss); check('it returns tomorrow (level 1)', lv && lv[1][0] === 1, JSON.stringify(lv));
  await p.click('[data-x]'); check('Stop shows the result and the missed one', (await p.$$('.qf-l li')).length === 1, await p.textContent('.qf-sc b')); await shot(p, 'pc-5-result');
  // the slide of the answer: after a miss, after a right answer, in the list
  const [dm, ds, dc] = await p.evaluate(() => { for (const [m, S] of Object.entries(window.EFM2_QUICK_D)) for (const [s, C] of Object.entries(S)) for (const [c, L] of Object.entries(C)) if (L.every(x => x[4] && !/:/.test(x[4])) && Object.values(window.EFM2_DECKS).some(d => d.c.includes(`${m}-${s}-${c}`))) return [m, s, c]; });
  const said = () => p.evaluate(() => { const b = document.querySelector('.qf-f [data-qfs]'); return b && b.dataset.qfs.split('|')[3]; }), sheet = () => p.evaluate(() => { const o = document.querySelector('.svfs'); return o && /\d+/.exec(o.querySelector('.svfs-n').textContent)[0]; });
  await go(p, `#/quick/${dm}/${ds}-${dc}`); await p.click('[data-go]'); q = await read(p); await p.keyboard.press(String((q.at + 1) % 4 + 1));
  let no = await said(); await p.click('.qf-f [data-qfs]'); await p.waitForTimeout(500); check('a miss: its slide opens full screen', no && await sheet() === no, no); await shot(p, 'pc-6-slide');
  await p.keyboard.press('Escape'); check('closing it: the round is still there', !(await sheet()) && await p.isVisible('.qf-z')); await p.click('[data-n]');
  q = await read(p); await p.keyboard.press(String(q.at + 1)); no = await said(); await p.click('.qf-f [data-qfs]'); await p.waitForTimeout(1200);
  check('right: the slide opens too, the round waits', no && await sheet() === no && (await p.isVisible('.qf-y'))); await p.keyboard.press('Escape'); await p.click('[data-n]'); check('then it goes on', !(await p.$('.qf-y')) && !!(await p.$('.qf-q')));
  await p.click('[data-x]'); check('the slide is in the list of missed questions', !!(await p.$('.qf-l [data-qfs]')));
  // the clock
  await p.click('[data-b]'); await p.click('[data-sp="fast"]'); await p.click('[data-go]');
  const t = +(await p.textContent('.qf-n')); await p.waitForSelector('.qf-z', { timeout: 20000 });
  check('too late counts as a miss', /Too late/.test(await p.textContent('.qf-z')) && t >= 5 && t <= 13, t + ' s');
  await go(p, '#/'); await p.waitForTimeout(300); check('leaving the page stops the round', !(await p.$('.qf-q')) && p.errs.length === 0, p.errs.join('|'));
  check('the speed is kept', await (async () => { await go(p, '#/quick/' + M); return p.getAttribute('[data-sp="fast"]', 'aria-pressed'); })() === 'true');
  // two devices, and a reset
  const mg = await p.evaluate(() => { const A = { k: { t: 1, q: { a: [2, 10], b: [0, 50] } } }; EFM2QUICK.merge(A, { k: { t: 2, q: { a: [0, 20], b: [3, 40], c: [1, 5] } }, z: { t: 1, q: { d: [1, 1] } } }); const m = JSON.stringify(A); EFM2QUICK.drop(A, 30 * 6e4); return [m, JSON.stringify(A)]; });
  check('two devices: the last answer of each question wins', mg[0] === '{"k":{"t":2,"q":{"a":[0,20],"b":[0,50],"c":[1,5]}},"z":{"t":1,"q":{"d":[1,1]}}}', mg[0]);
  check('a reset drops the older answers', mg[1] === '{"k":{"t":2,"q":{"b":[0,50]}}}', mg[1]);
  check('no script error', p.errs.length === 0, p.errs.join(' | '));
  // screens: nothing wider than the screen, the 4 options and the button are reachable
  for (const [name, opt] of [['small', { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } }], ['phone', devices['iPhone 13']], ['tablet', { viewport: { width: 820, height: 1180 } }], ['pc', { viewport: { width: 1280, height: 720 } }]]) {
    const z = await open(b, opt, '#/quick/' + M); let w = await wide(z); await shot(z, name + '-list');
    for (const mid of mids) { await go(z, '#/quick/' + mid, 300); w = Math.max(w, await wide(z)); }
    await z.click('[data-go]'); w = Math.max(w, await wide(z));
    const low = await z.evaluate(() => { const bar = document.querySelector('#tabbar'), h = bar && bar.offsetHeight ? bar.getBoundingClientRect().top : innerHeight; return Math.max(...[...document.querySelectorAll('[data-o]')].map(x => x.getBoundingClientRect().bottom)) - h; });
    check(`${name}: the 4 options are on the screen`, low <= 0, Math.round(low)); await shot(z, name + '-question');
    const y = await read(z); await z.click(`[data-o="${(y.at + 1) % 4}"]`); await z.waitForTimeout(700);
    const nb = await z.evaluate(() => { const bar = document.querySelector('#tabbar'), h = bar && bar.offsetHeight ? bar.getBoundingClientRect().top : innerHeight; return document.querySelector('.qf-f [data-n]').getBoundingClientRect().bottom - h; });
    check(`${name}: Next is on the screen after a miss`, nb <= 0, Math.round(nb)); await shot(z, name + '-wrong'); w = Math.max(w, await wide(z));
    check(`${name}: no sideways scroll`, w <= 0, w); check(`${name}: no script error`, z.errs.length === 0, z.errs[0]); await z.context().close();
  }
  if (SHOT) { const z = await open(b, { ...devices['iPhone 13'], colorScheme: 'dark' }, '#/quick/' + M); await shot(z, 'dark-list'); await z.click('[data-go]'); const y = await read(z); await z.click(`[data-o="${(y.at + 1) % 4}"]`); await z.waitForTimeout(600); await shot(z, 'dark-wrong'); }
  await b.close();
  console.log(`${results.filter(Boolean).length}/${results.length}`); process.exit(results.every(Boolean) ? 0 : 1);
})();
