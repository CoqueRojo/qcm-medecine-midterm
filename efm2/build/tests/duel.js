// Duel with a friend (SAM, 22 Dec 2026): the same questions for two people, by link only (rules of the server not published),
// then with the results on the server. Run: python3 -m http.server 8765 from the repo root, then: node duel.js [folder for screenshots]
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', SHOTS = process.argv[2];
const AXE = process.env.AXE || ['/tmp/axe/node_modules/axe-core/axe.min.js'].find(f => require('fs').existsSync(f));   // axe-core, optional
let DENY = true, DB = {}, CLOUD = {};
const STUB = `
  let cb, cur = JSON.parse(localStorage.getItem('stub-u') || 'null'); const no = () => { const e = new Error('no'); e.code = 'permission-denied'; throw e; };
  window.EFM2Account = {
    init(c, f) { cb = f; setTimeout(() => f(cur), 10); },
    signIn() { cur = window.NEXT; localStorage.setItem('stub-u', JSON.stringify(cur)); cb(cur); return Promise.resolve(); },
    signOut() { cur = null; cb(null); return Promise.resolve(); },
    load(uid) { return window.dbLoad(uid); }, save(uid, d) { return window.dbSave(uid, d); },
    duelPut(id, uid, d) { return window.duPut(id, uid, d).then(r => { if (r === 'DENY') no(); }); },
    duelGet(id) { return window.duGet(id).then(r => { if (r === 'DENY') no(); return r; }); } };`;
const results = [], check = (n, ok, info) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n, ok ? '' : info || ''); };
async function open(b, u, url, o) {
  const ctx = await b.newContext(Object.assign({ serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] }, o)), p = await ctx.newPage(); p.setDefaultTimeout(6000);
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.exposeFunction('dbLoad', async uid => CLOUD[uid] || null); await p.exposeFunction('dbSave', async (uid, d) => { CLOUD[uid] = d; });
  await p.exposeFunction('duPut', async (id, uid, d) => { if (DENY) return 'DENY'; (DB[id] = DB[id] || {})[uid] = d; return 'ok'; });
  await p.exposeFunction('duGet', async id => DENY ? 'DENY' : Object.entries(DB[id] || {}).map(([uid, d]) => Object.assign({ uid }, d)));
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.route('**/fonts.g*/**', r => r.abort());
  await p.goto(url || URL); await p.waitForSelector('#gsign'); p.gate = await p.textContent('.signin');
  await p.evaluate(x => { window.NEXT = x; }, u); await p.click('#gsign'); await p.waitForFunction(() => !document.body.classList.contains('gate')); await p.waitForTimeout(500);
  return p;
}
const go = async (p, h, w = 400) => { await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(w); };
const sess = p => p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')));
const shot = async (p, n) => { if (SHOTS) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(350); await p.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: true }); } };
// plays the exam open on the page: right on the questions of `good`, wrong on the others, blank on the question `skip`
async function run(p, good, skip) {
  await p.click('#evgo');
  const n = (await sess(p)).ids.length;
  for (let k = 0; k < n; k++) {
    if (k === skip) continue;
    const s = await sess(p), id = s.ids[k], ds = await p.evaluate(([id, pm, ok]) => { const q = EFM2._t.q(id); return ok ? q.a.map(x => pm.indexOf(x)) : [pm.findIndex(x => !q.a.includes(x))]; }, [id, s.perm[id], good(k)]);
    for (const d of ds) await p.click(`#evq${k} .opt[data-o="${d}"]`);
  }
  await p.click('[data-submit]'); if (skip != null) await p.waitForTimeout(100); await p.click('[data-submit]');
  await p.waitForSelector('#du-res');
}
const copied = async p => { await p.click('[data-duc]'); await p.waitForTimeout(150); const t = await p.evaluate(() => navigator.clipboard.readText()); return { text: t, url: (/https?:\S+$/.exec(t) || [])[0] }; };
(async () => {
  const b = await chromium.launch(), big = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: SHOTS ? 2 : 1 }, ph = Object.assign({}, devices['iPhone 13']);
  const A = { uid: 'UA', name: 'Adam Benali', email: 'adam@example.com' }, L = { uid: 'UL', name: 'Lina <b>x</b> Çelik', email: 'lina@example.com' };
  const a = await open(b, A, URL, big);

  /* 1. the questions: every module, every part */
  const d = await a.evaluate(async () => {
    await EFM2._t.needAll(); const D = EFM2DUEL._t, C = EFM2_FINALS.CFG, bad = [], seen = {};
    for (const m in C) for (const w of ['all', ...(C[m].length > 1 ? C[m].map(p => p.id) : [])]) for (const k of ['mix', 'prof']) for (let i = 0; i < 6; i++) {
      const ids = D.draw(m, w, k), qs = ids.map(EFM2._t.q), ch = new Set(C[m].filter(p => w === 'all' || p.id === w).flatMap(p => Object.keys(p.ch)));
      if (ids.length !== 20 || new Set(ids).size !== 20 || qs.some(q => q.ks === 'warn' || q.o.length > 4 || q.mod !== m || !ch.has(q.ch))) bad.push(m + w + k + ids.length);
    }
    return { bad };
  });
  check('20 fair questions for every module and part', !d.bad.length, d.bad.join());
  const cut = await a.evaluate(() => { const D = EFM2DUEL._t, at = (m, w) => { const c = ['abcd1234', m, w, '0', D.draw(m, 'all', 'mix').map(D.h6).join('')].join('-'); return D.decode(c + '-' + D.h6(c).slice(1)); }; return [at('anat3', 'mx'), at('phy2', 'dx'), at('phy2', 'cov'), at('anat3', 'eye')].map(x => !!x).concat(!!at('anat3', 'xx')).join(); });
  check('a link made before a part was cut in two still opens, an unknown part does not', cut === 'true,true,true,true,false', cut);
  const vm = require('vm'), fs = require('fs'), path = require('path'), ids = {}, put = (m, qs) => (ids[m] = ids[m] || new Set(), qs.forEach(q => ids[m].add(q.id))), box = { EFM2: { add: m => put(m.id, m.q), more: put } }; box.window = box;
  for (const f of fs.readdirSync(path.join(__dirname, '../../data')).filter(x => !x.startsWith('why-'))) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../data', f), 'utf8'), box);
  const clash = await a.evaluate(o => Object.entries(o).filter(([, l]) => new Set(l.map(EFM2DUEL._t.h6)).size !== l.length).map(x => x[0]), Object.fromEntries(Object.entries(ids).map(([k, s]) => [k, [...s]])));
  check('no two questions of a module share a hash', !clash.length && Object.keys(ids).length === 6, clash.join());

  /* 2. Adam makes a duel, plays, sends the link; the server refuses everything */
  await go(a, '#/duel'); await a.click('[data-du="mod"][data-v="sem1"]'); await shot(a, 'ordinateur-nouveau-duel');
  await a.click('[data-du="part"][data-v="car"]'); await a.click('#dumake'); await a.waitForSelector('#duplay');
  const id = (await a.evaluate(() => location.hash)).split('/')[2];
  await a.click('#duplay'); await a.waitForSelector('#evgo'); await run(a, k => k % 4 !== 0, 1);
  const s1 = await sess(a), aPts = s1.pts;
  await shot(a, 'ordinateur-fin'); const l1 = await copied(a);
  check('the link: short, only safe characters, no e-mail or full name', l1.url && l1.url.length < 330 && /\?duel=[a-z0-9-]+$/.test(l1.url) && !/Benali|adam@/.test(l1.text), l1.text);
  check('the message does not give the score away', !new RegExp(`\\b${aPts}\\b`).test(l1.text.replace(l1.url, '')), l1.text);

  /* 3. Lina opens it on a phone, not signed in */
  const l = await open(b, L, l1.url, ph);
  check('sign-in page says who challenges', /Adam B\. challenges you to a duel/.test(l.gate) && /20 questions/.test(l.gate), l.gate);
  let t = await l.textContent('#app');
  check('before playing: who has played, no score', /Adam B\. challenges you/.test(t) && /has played/.test(t) && !t.includes(aPts + ' / ') && !(await l.$('.du-board')), t);
  check('the address becomes short', (await l.evaluate(() => location.search + location.hash)) === '#/duel/' + id);
  await shot(l, 'telephone-invitation');
  await go(l, '#/'); check('home page: the challenge is there', /Adam B\. challenges you/.test(await l.textContent('.hm-now'))); await go(l, '#/duel/' + id);
  await l.click('#duplay'); await l.waitForSelector('#evgo'); await run(l, k => k % 4 !== 1, -1);
  const s2 = await sess(l);
  check('the same questions, options in the same order', JSON.stringify(s1.ids) === JSON.stringify(s2.ids) && JSON.stringify(s1.perm) === JSON.stringify(s2.perm));
  check('a duel is saved like any exam', await l.evaluate(() => { const S = JSON.parse(localStorage.getItem('efm2-v1')); return S.ex.length === 1 && Object.keys(S.q).length === 20; }));
  await shot(l, 'telephone-fin');
  await l.click('#du-res p a'); await l.waitForSelector('.du-board');
  const board = p => p.evaluate(() => [...document.querySelectorAll('.du-board li')].map(x => [x.querySelector('b').textContent, x.querySelector('strong').textContent.split(' /')[0], x.querySelectorAll('.du-strip i').length]));
  const lb = await board(l), h1 = await l.textContent('.phead h1');
  const win = s2.pts > aPts ? 'You win' : s2.pts < aPts ? 'Adam B. wins' : 'Same points';
  check('Lina: scores side by side', lb.length === 2 && lb.some(x => x[0] === 'You' && +x[1] === s2.pts && x[2] === 20) && lb.some(x => x[0] === 'Adam B.' && +x[1] === aPts) && h1.startsWith(win), JSON.stringify([lb, h1, aPts, s2.pts]));
  await shot(l, 'telephone-scores');
  await l.click('[data-duk]'); await l.waitForSelector('.du-pick');
  check('correction: what the other person ticked', /Adam B\. (ticked [A-D]|left it blank)/.test(await l.textContent('.du-pick')) && !(await l.$('[data-check]')));
  const over = await l.evaluate(() => [document.documentElement.scrollWidth, [...document.querySelectorAll('#app *')].filter(e => e.getBoundingClientRect().right > 392).slice(0, 4).map(e => e.className || e.tagName)]); check('correction on a phone: no sideways scroll', over[0] <= 390, JSON.stringify(over));
  await shot(l, 'telephone-correction'); await go(l, '#/duel/' + id);

  /* 4. the link back gives Adam the result, once */
  const l2 = await copied(l); await a.goto(l2.url); await a.waitForSelector('.du-board li:nth-child(2)');
  const ab = await board(a), ah = await a.textContent('.phead h1');
  check('Adam: same scores, opposite result', ab.some(x => x[0] === 'You' && +x[1] === aPts) && ab.some(x => x[0] === 'Lina Ç.' && +x[1] === s2.pts) && ah !== h1, JSON.stringify([ab, ah]));
  check('no second attempt', !(await a.$('#duplay'))); await shot(a, 'ordinateur-scores');
  await a.goto(l1.url); await a.waitForTimeout(500); check('an old link changes nothing', (await board(a)).length === 2);
  await a.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await shot(a, 'ordinateur-sombre'); await a.evaluate(() => { delete document.documentElement.dataset.theme; });

  /* 5. broken and hostile links */
  await a.goto(l1.url.slice(0, -9)); await a.waitForTimeout(400); check('a cut link: clear message', /not complete/.test(await a.textContent('#app')));
  const hx = s => Buffer.from(s).toString('hex'), hostile = await a.evaluate(([n]) => { const D = EFM2DUEL._t, h = D.draw('anat3', 'all', 'mix').map(D.h6).join(''), c = ['zzzzzzzz', 'anat3', 'all', n, h, 'k3k3k3', 'f'.repeat(20), 'zz', n].join('-'); return c + '-' + D.h6(c).slice(1); }, [hx('<img src=x onerror=HACK=1>')]);
  await a.goto(URL + '?duel=' + hostile); await a.waitForSelector('#duplay'); await go(a, '#/duel'); await go(a, '#/');
  check('a name with code in it is only text', !(await a.evaluate(() => window.HACK)) && !(await a.$('#app img[src="x"]')));

  /* 6. with the rules published: the result arrives by itself, on the home page too */
  await a.waitForTimeout(1600); DENY = false;   // the account is saved a second after a change
  const a2 = await open(b, A, URL, big); await go(a2, '#/duel');
  check('my duels follow my account', (await a2.$$('.du-mine li')).length === 2, await a2.textContent('#app')); await shot(a2, 'ordinateur-mes-duels');
  await a2.click('[data-du="mod"][data-v="anat3"]'); await a2.click('#dumake'); await a2.waitForSelector('#duplay'); const id2 = (await a2.evaluate(() => location.hash)).split('/')[2];
  const l3 = await copied(a2); await a2.click('#duplay'); await a2.waitForSelector('#evgo'); await run(a2, k => k < 10, -1); await a2.waitForTimeout(300);
  check('result on the server: only name, answers, time', DB[id2] && Object.keys(DB[id2].UA).sort().join() === 'a,n,s,t' && DB[id2].UA.n === 'Adam B.', JSON.stringify(DB));
  await go(a2, '#/duel/' + id2, 500); check('waiting: says the score comes by itself', /appear on this page by itself/.test(await a2.textContent('#app')));
  await l.goto(l3.url); await l.waitForSelector('#duplay'); await l.waitForTimeout(300); await l.reload(); await l.waitForSelector('.du-in'); 
  await l.click('#duplay'); await l.waitForSelector('#evgo'); await run(l, k => k < 15, -1); await l.waitForTimeout(300);
  check('the friend needs no link back', /can see your result/.test(await l.textContent('#du-res')), await l.textContent('#du-res'));
  await a2.goto(URL); await a2.waitForSelector('.du-c:has-text("has played")').catch(() => { }); check('home page: a friend has played', /has played/.test(await a2.textContent('.du-c')));
  await shot(a2, 'ordinateur-accueil'); await a2.click('.du-c'); await a2.waitForSelector('.du-board li:nth-child(2)'); check('and the winner', /Lina.* wins by 5 points/.test(await a2.textContent('.phead h1')), await a2.textContent('.phead h1'));

  /* 7. a third friend, phone width, black mode */
  const c = await open(b, { uid: 'UC', name: 'Chadi', email: 'c@example.com' }, l3.url, ph); await c.click('#duplay'); await c.waitForSelector('#evgo'); await run(c, k => k < 12, 3); await go(c, '#/duel/' + id2, 600);
  check('three people: ranking', (await board(c)).length === 3 && /You are 2nd of 3/.test(await c.textContent('.phead h1')), await c.textContent('.phead h1'));
  const wide = [];
  for (const th of ['light', 'dark']) for (const h of ['#/duel', '#/duel/' + id2, '#/']) { await c.evaluate(t => localStorage.setItem('efm2-theme', t), th); await go(c, h); await c.reload(); await c.waitForFunction(() => window.EFM2Account && !document.body.classList.contains('gate') && !document.querySelector('.splash')); await c.waitForTimeout(500); const w = await c.evaluate(() => document.documentElement.scrollWidth); if (w > 390) wide.push(h + w); if (AXE && h !== '#/') { await c.addScriptTag({ path: AXE }); const v = await c.evaluate(async () => (await axe.run('#app', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } })).violations.map(v => v.id + ' ' + v.nodes.slice(0, 3).map(n => n.target[0] + ' ' + (n.any[0] || {}).message).join(' | '))), s = await c.evaluate(() => [...document.querySelectorAll('#app button, #app .du a')].filter(e => e.offsetHeight && e.offsetHeight < 44).map(e => e.textContent)); check(`accessible: ${th} ${h}`, !v.length && !s.length, v.concat(s).join(' ; ')); } if (th === 'dark' && h !== '#/') await shot(c, 'telephone-sombre-' + (h === '#/duel' ? 'liste' : 'trois')); }
  check('phone: no sideways scroll', !wide.length, wide.join());
  for (const p of [a, a2, l, c]) check('no page error', !p.errs.length, p.errs.join(' | '));
  await b.close(); console.log(results.filter(Boolean).length + '/' + results.length); process.exit(results.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
