// "The professor's traps" (SAM, 24 Dec 2026): what each professor asks again, the wrong options they use, a series on them (#/traps).
// The sources are checked by build/traps/build.js (every example is a real option of that professor's papers); here: the page.
// Run: python3 -m http.server 8765 from the repo root, then: node traps.js  (needs playwright)
const { chromium, devices } = require('playwright'), { execFileSync } = require('child_process'), path = require('path'), fs = require('fs');
const URL = 'http://localhost:8765/efm2/index.html', ROOT = path.join(__dirname, '../..');
const STUB = `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
const results = [], check = (name, ok, info) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info === undefined ? '' : info); };
async function open(b, opt, hash) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...opt }), p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.goto(URL + (hash || '')); await p.waitForTimeout(700); return p;
}
const go = async (p, h, w) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(w || 400); };
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
(async () => {
  // the files of the site are those of the sources, and the sources are valid
  const dir = path.join(ROOT, 'traps'), read = () => fs.readdirSync(dir).sort().map(f => f + fs.readFileSync(path.join(dir, f), 'utf8')).join('\n'), was = read();
  let msg = ''; try { execFileSync('node', [path.join(ROOT, 'build/traps/build.js')], { stdio: 'pipe' }); } catch (e) { msg = String(e.stderr).slice(0, 400); }
  check('the sources are valid and the site has their last version', !msg && read() === was, msg);

  const b = await chromium.launch(), p = await open(b, { viewport: { width: 1440, height: 900 } }, '#/');
  await p.click('#side [data-fly="tools"]'); check('the menu has the page', await p.isVisible('#side a[href="#/traps"]'));
  await go(p, '#/traps');
  const ix = await p.evaluate(() => window.EFM2_TRAP_I), all = Object.entries(ix).flatMap(([m, l]) => l.map(x => [m, x]));
  check('every professor is listed', (await p.$$('.tp-i li')).length === all.length, all.length);
  for (const [m, x] of all) {
    await go(p, `#/traps/${m}/${x[0]}`, 500);
    const r = await p.evaluate(([m, k]) => {
      const T = EFM2TRAP._t, d = T.D(m).find(o => o.k === k), miss = [];
      for (const t of d.tr) for (const id of t.x.map(e => e.q)) if (!EFM2._t.q(id)) miss.push(id);
      for (const t of d.top) for (const id of t.q) if (!EFM2._t.q(id)) miss.push(id);
      return { h: document.querySelector('h1').textContent, who: d.who, cards: document.querySelectorAll('.tp-c').length, ex: document.querySelectorAll('.tp-x li').length, want: d.tr.reduce((a, t) => a + t.x.length, 0), top: document.querySelectorAll('.tp-l li').length, tw: d.top.length, bad: [...document.querySelectorAll('.tp')].some(e => /undefined|NaN|\bnull\b/.test(e.innerText)), mock: [...document.querySelectorAll('.tp-s')].some(e => /mock/i.test(e.textContent)), src: [...document.querySelectorAll('.tp-s')].every(e => e.textContent.trim()), miss };
    }, [m, x[0]]);
    check(`${m} ${x[0]}: ${x[2]} traps, their examples and topics`, r.h.includes(r.who) && r.cards === x[2] && r.ex === r.want && r.top === r.tw && !r.bad && !r.mock && r.src && !r.miss.length, r.miss.join(' ') || `${r.ex} examples, ${r.top} topics`);
  }
  // every AI question chosen by hand exists on the site
  const lost = await p.evaluate(async () => { await EFM2._t.needAll(); const out = []; for (const m in EFM2TRAP._t.IX) for (const o of EFM2TRAP._t.D(m)) for (const t of o.tr) for (const id of t.ai) if (!EFM2._t.q(id)) out.push(id); return out; });
  check('every AI question of the series is on the site', !lost.length, lost.join(' '));
  // a part of the site opens the professor who teaches it; an unknown part goes back
  await go(p, '#/traps/phy2/bio'); check('bioenergetics opens Pr Dinh-Xuan', /Dinh-Xuan/.test(await p.textContent('h1')));
  await go(p, '#/traps/hist/art'); check('Art and Medicine has its own page since the mock of January 2027', /10 /.test(await p.textContent('#app')) && /#\/traps\/hist\/art$/.test(await p.evaluate(() => location.hash)));
  await go(p, '#/s3/sem1/car'); check('the page of a part has the door', await p.isVisible('#app a[href="#/traps/sem1/car"]'));
  // the series: 10 questions, only of this professor, the trap in the correction
  await go(p, '#/traps/sem1/car'); await p.click('[data-all]'); await p.waitForTimeout(900);
  const s = await p.evaluate(() => { const g = [...document.querySelectorAll('.qgrid .grid > *')].length, T = EFM2TRAP._t.D('sem1').find(o => o.k === 'car'); return { g, ok: EFM2TRAP._t.round(T.tr).every(id => T.tr.some(t => EFM2TRAP._t.every(t).includes(id))) }; });
  check('"Practise 10 questions" opens 10 questions', s.g === 10 && s.ok, s.g);
  let seen = 0;
  for (let i = 0; i < 10; i++) {
    await p.evaluate(() => document.querySelectorAll('.opt')[0].click()); await p.waitForTimeout(60);
    check(`question ${i + 1}: no trap shown before the answer`, !(await p.$('.tp-n')));
    await p.evaluate(() => document.querySelector('[data-check]').click()); await p.waitForTimeout(90);
    // "Option B" must be the option of the example, wherever the site has put it
    const r = await p.evaluate(() => { const n = document.querySelector('.tp-n'); if (!n) return 0; const L = [...n.querySelectorAll('span')].map(e => /^Option ([A-D]): (.*)$/.exec(e.textContent)).filter(Boolean); if (!L.length) return 1;
      const T = EFM2TRAP._t.D('sem1').find(o => o.k === 'car').tr.flatMap(t => t.x), q = document.querySelector('.stem').textContent;
      return L.every(([, l, w]) => { const e = T.find(e => e.w === w && q.includes(EFM2._t.q(e.q).q.slice(0, 30))), o = document.querySelectorAll('.opt')['ABCD'.indexOf(l)]; return e && o.querySelector('.ot').textContent === EFM2._t.q(e.q).o[e.o]; }) ? 1 : -1; });
    if (r === 1) seen++; else console.log('   question', i + 1, r);
    if (i < 9) { await p.evaluate(() => (document.querySelector('[data-next]') || [...document.querySelectorAll('.evbtn')].pop()).click()); await p.waitForTimeout(90); }
  }
  check('the correction names the trap and the right option, 10 times out of 10', seen === 10, seen);
  await go(p, '#/traps/sem1/car'); check('the cards count what was answered', /right out of/.test(await p.textContent('.tp-g')));
  // questions already right come after the others
  const late = await p.evaluate(() => { const T = EFM2TRAP._t, D = T.D('bioc')[0].tr, S = JSON.parse(JSON.stringify(D[0])), ids = T.every(S); return { n: ids.length, first: T.round([S]).length }; });
  check('a round on one trap has all its questions', late.first === Math.min(10, late.n), JSON.stringify(late));
  await go(p, '#/traps/anat3/ent'); await p.click('[data-top]'); await p.waitForTimeout(700);
  check('"Practise these topics" opens only real questions', await p.evaluate(() => /PROF QUESTION/i.test(document.querySelector('.evq').innerText)));
  check('no page error on the computer', !p.errs.length, p.errs.join(' | '));
  for (const [tag, o] of [['iPhone 13', devices['iPhone 13']], ['iPad', devices['iPad (gen 7)']], ['small phone', { viewport: { width: 320, height: 640 } }]]) {
    const q = await open(b, o, '#/traps'); let w = await wide(q);
    for (const h of ['#/traps/sem1/dig', '#/traps/bioc', '#/traps/phy2/ren']) { await go(q, h, 600); await q.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true)); w = Math.max(w, await wide(q)); }
    const small = await q.evaluate(() => [...document.querySelectorAll('.tp-c summary,.tp-b button')].filter(e => e.getBoundingClientRect().height < 32).length);
    check(`${tag}: nothing wider than the screen, buttons easy to touch`, w <= 0 && !small && !q.errs.length, `${w} ${small} ${q.errs.join(' ')}`);
  }
  await b.close(); const bad = results.filter(x => !x).length;
  console.log(bad ? `${bad} FAILED of ${results.length}` : `ALL PASS (${results.length})`); process.exit(bad ? 1 : 0);
})();
