// "Key signs" (SAM, 25 Dec 2026): for each disease, what makes you recognise it at once, apart from the common signs (#/signs).
// The sources are checked by build/signs/build.js; here: the pages, the hidden signs, the quiz, the summaries, the corrections.
// Run: python3 -m http.server 8765 from the repo root, then: node signs.js [folder for screenshots]
const { chromium, devices } = require('playwright'), { execFileSync } = require('child_process'), path = require('path'), fs = require('fs');
const URL = 'http://localhost:8765/efm2/index.html', ROOT = path.join(__dirname, '../..'), SHOTS = process.argv[2];
const STUB = `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
const results = [], check = (name, ok, info) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info === undefined ? '' : info); };
async function open(b, opt, hash, dark) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...opt }), p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  if (dark) await p.addInitScript(() => localStorage.setItem('efm2-theme', 'dark'));
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.goto(URL + (hash || '')); await p.waitForTimeout(700); return p;
}
const go = async (p, h, w) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(w || 400); };
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const shot = (p, n) => SHOTS ? p.screenshot({ path: path.join(SHOTS, n + '.png') }) : 0;
(async () => {
  const dir = path.join(ROOT, 'signs'), read = () => fs.readdirSync(dir).sort().map(f => f + fs.readFileSync(path.join(dir, f), 'utf8')).join('\n'), was = read();
  let msg = ''; try { execFileSync('node', [path.join(ROOT, 'build/signs/build.js')], { stdio: 'pipe' }); } catch (e) { msg = String(e.stderr).slice(0, 400); }
  check('the sources are valid and the site has their last version', !msg && read() === was, msg);

  const b = await chromium.launch(), p = await open(b, { viewport: { width: 1440, height: 900 } }, '#/');
  await p.click('#side [data-fly="tools"]'); check('the menu has the page', await p.isVisible('#side a[href="#/signs"]'));
  const ix = await p.evaluate(() => window.EFM2_SIGN_I);
  for (const m of Object.keys(ix)) {
    await go(p, '#/signs/' + m, 700);
    const r = await p.evaluate(m => ({ n: document.querySelectorAll('.ks-c').length, want: EFM2SIGN.count(m), bad: /undefined|NaN|\bnull\b/.test(document.querySelector('#app').innerText), mark: [...document.querySelectorAll('.ks-c')].every(c => c.querySelector('mark').textContent.trim()) }), m);
    check(`${m}: every sign is on the page`, r.n === r.want && r.n > 0 && !r.bad && r.mark, r.n);
    // every sign asked in the quiz has three other names, all different, none of them declared "right too"
    const q = await p.evaluate(m => { const T = EFM2SIGN._t, bad = []; for (const x of T.pool(m, '')) for (let i = 0; i < 6; i++) { const o = T.offers(m, x), all = T.pool(m, x.s).map(y => y.x); if (o.length !== 4 || new Set(o).size !== 4 || !o.includes(x.x.n) || o.some(n => n !== x.x.n && (x.x.o || []).includes(n)) || o.some(n => n !== x.x.n && !all.some(y => y.n === n && T.apart(x.x, y)))) bad.push(x.c + ' ' + x.x.n + ': ' + o.join(' / ')); } return bad; }, m);
    check(`${m}: four different names for every sign`, !q.length, q.slice(0, 3).join(' ; '));
    const parts = Object.keys(ix[m]);
    for (const s of parts) { await go(p, `#/signs/${m}/${s}`, 250); const n = await p.$$eval('.ks-c', l => l.length); check(`${m} ${s}: the page of the part`, n === await p.evaluate(([m, s]) => EFM2SIGN.count(m, s), [m, s]), n); }
  }
  const m0 = 'sem1', c0 = 'res-R3a';
  await go(p, '#/signs/' + m0 + '/res'); await shot(p, 'computer-part');
  // only what the professor asked
  await p.click('[data-ko="1"]'); let a = await p.evaluate(() => ({ n: document.querySelectorAll('.ks-c').length, t: document.querySelectorAll('.ks-c.ks-top').length }));
  check('"Already asked" keeps only those', a.n > 0 && a.n === a.t, a.n);
  await go(p, '#/signs/' + m0 + '/car'); check('the choice is kept on the next page', await p.evaluate(() => document.querySelectorAll('.ks-c').length === document.querySelectorAll('.ks-c.ks-top').length));
  await p.click('[data-ko="0"]');
  // hidden signs
  await go(p, `#/signs/${m0}/${c0}`); await p.click('[data-kh]');
  const inkOf = () => p.evaluate(() => { const c = document.querySelector('.ks-c'); return { col: getComputedStyle(c.querySelector('mark')).color, x: c.querySelector('.ks-x') ? getComputedStyle(c.querySelector('.ks-x')).display : 'none' }; });
  let k = await inkOf(); check('hidden: the signs cannot be read', /^rgba.*, 0\)$/.test(k.col) && k.x === 'none', k.col);
  await p.focus('.ks-k'); await p.keyboard.press('Enter'); k = await inkOf(); check('the keyboard opens one', !/^rgba.*, 0\)$/.test(k.col));
  await p.click('[data-kh]'); check('and they all come back', await p.evaluate(() => !document.querySelector('.hid')));
  // the quiz of a chapter: all right, saved
  await p.click('[data-kq]');
  const N = +(await p.textContent('.cf-c')).split('/')[1]; await shot(p, 'computer-quiz');
  for (let i = 0; i < N; i++) {
    const j = await p.evaluate(([m, f]) => { const k = document.querySelector('.cf-qv').textContent, x = EFM2SIGN._t.pool(m, f).find(q => { const d = document.createElement('p'); d.innerHTML = q.x.k; return d.textContent === k; }); return [...document.querySelectorAll('[data-o]')].findIndex(b => { const d = document.createElement('p'); d.innerHTML = x.x.n; return d.textContent === b.textContent; }); }, [m0, c0]);
    await p.keyboard.press(String(j + 1)); if (i === 0) await shot(p, 'computer-quiz-answer'); await p.waitForTimeout(40); await p.click('[data-n]');
  }
  const sv = await p.evaluate(k => JSON.parse(localStorage.getItem('efm2-v1')).sg[k], m0 + '-' + c0);
  check('all right, and the score is saved', /You recognise them all/.test(await p.textContent('.cf-sc')) && sv && sv.ok === N && sv.b === 100, JSON.stringify(sv));
  // a mistake comes back
  await p.click('[data-a]'); for (let i = 0; i < N; i++) { await p.evaluate(() => { const right = document.querySelector('.cf-qv').textContent; const B = [...document.querySelectorAll('[data-o]')]; const s = EFM2SIGN._t.pool('sem1', 'res-R3a').find(q => { const d = document.createElement('p'); d.innerHTML = q.x.k; return d.textContent === right; }); B.find(b => b.innerHTML !== s.x.n).click(); }); await p.click('[data-n]'); }
  check('the missed ones are listed and asked again', (await p.$$('.cf-e .ks-c')).length === N && await p.isVisible('[data-m]'));
  // the summary: at the top, also in Essentials
  await go(p, `#/s3/${m0}/res/summary/R3a`, 1500);
  const o = await p.evaluate(() => { const k = document.querySelector('#k'), u = document.querySelector('#u'); return { n: k.querySelectorAll('.ks-c').length, before: !!(k.compareDocumentPosition(u) & 4), nav: !!document.querySelector('.snav [data-j="k"]') }; });
  check('the summary opens on its key signs', o.n === ix[m0].res.R3a[0] && o.before && o.nav, JSON.stringify(o));
  if (SHOTS) { await p.evaluate(() => document.querySelector('#k').scrollIntoView()); await p.waitForTimeout(300); await shot(p, 'computer-summary'); }
  await p.click('[data-es="1"]'); check('Essentials keeps the key signs', await p.isVisible('#k .ks-c')); await p.click('[data-es="0"]');
  // the correction of a professor's question names the sign, never before the answer
  await p.evaluate(() => { location.hash = '#/s3/sem1/res/exam/R3a'; }); await p.waitForTimeout(500);
  const vm = require('vm'), all = {}, cx = vm.createContext({ EFM2: { add: m => m.q.forEach(q => { all[q.id] = q; }), more: (m, l) => l.forEach(q => { all[q.id] = q; }) } });
  for (const f of ['anat3', 'vf', 'phy2', 'sem1', 'bioc', 'hist', 'mid25']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', f + '.js'), 'utf8'), cx);
  const four = id => !!all[id] && all[id].a.length > 3;
  const qs = await p.evaluate(() => { const l = []; for (const m in EFM2SIGN._t.IX) if (EFM2SIGN._t.D(m)) for (const s of Object.values(EFM2SIGN._t.D(m))) for (const c of Object.values(s)) for (const x of c) for (const id of x.q || []) if (!EFM2._t.q(id)) l.push(id); return l; });
  check('the questions named by the signs are on the site (the ones with four right options are not shown)', qs.every(four), qs.filter(id => !four(id)).join(' '));
  const nt = await p.evaluate(() => { const q = EFM2._t.q('sz12'); return EFM2SIGN.note(q); }); check('a correction has the line "To know by heart"', /To know by heart/.test(nt) && /hyperresonant/.test(nt));
  check('no page is too wide', (await wide(p)) <= 0); check('no error', !p.errs.length, p.errs.join(' | '));
  // phone, light and dark
  for (const dark of [0, 1]) {
    const q = await open(b, { ...devices['iPhone 13'] }, '#/signs/sem1/car', dark); await q.waitForTimeout(500);
    check(`phone${dark ? ', dark' : ''}: the page fits`, (await wide(q)) <= 0 && !q.errs.length, q.errs.join('|')); await shot(q, 'phone-part' + (dark ? '-dark' : ''));
    const small = await q.evaluate(() => [...document.querySelectorAll('.ks-box button,.ks-mods a')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => e.textContent)); check('phone: buttons are at least 44 px high', !small.length, small.join(' | '));
    await q.click('[data-kq]'); await q.waitForTimeout(200); await shot(q, 'phone-quiz' + (dark ? '-dark' : '')); await go(q, '#/s3/sem1/car/summary/C2', 1500); check('phone: the summary fits', (await wide(q)) <= 0);
    if (SHOTS) { await q.evaluate(() => document.querySelector('#k').scrollIntoView()); await q.waitForTimeout(300); await shot(q, 'phone-summary' + (dark ? '-dark' : '')); }
  }
  await b.close(); const bad = results.filter(x => !x).length; console.log(bad ? `${bad} of ${results.length} FAILED` : `all ${results.length} passed`); process.exit(bad ? 1 : 0);
})();
