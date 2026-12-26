// The course under an answered question: one small button (a number per slide), and it opens the right slide.
// Run: python3 -m http.server 8765 from the repo root, then: node slidebtn.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright'), fs = require('fs'), path = require('path');
const URL_ = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp', ROOT = path.join(__dirname, '../../..');
const STUB = `let cb,cur={uid:'T',name:'Tester',email:'t@example.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
// question, module, what the button says, the picture its first number opens
const CASES = [
  ['a3050', 'anat3', 'Slide 4', 'sl/q28.jpg', 'the slide with the answer framed'],
  ['a3102', 'anat3', 'Slide 15', 'sl/q61.jpg', 'the note counts another version (slide 11)'],
  ['a3005', 'anat3', 'Slide 14', 'sl/q0.jpg', 'a lecture that is not on the site: its slide alone'],
  ['a3241', 'anat3', 'Slide 22', 'sl/q145.jpg', 'a slide of another lecture'],
  ['pc31', 'phy2', 'Slide 11', '/11.webp', 'note corrected (it said 81)'],
  ['pr22', 'phy2', 'Slide 11', '/11.webp', 'Renal 3, from a chapter of Renal 5'],
  ['aibiocC1-04', 'bioc', 'Slide 31 32 35', '/31.webp', 'three slides, one button'],
  ['td3-2-01', 'bioc', 'TD slide 8 10 Slide 59 60', 'slides/td/3-8.webp', 'TD correction, then the lecture'],
  ['vg000', 'vf', 'Slide 7', '/7.webp', 'practice question'],
  ['aihistA0-01', 'hist', null, 'slides/hist-art/', 'a booklet page'],
];
// every question of the site, by module (the data files, read here)
const ALL = {}, DATA = path.join(ROOT, 'efm2/data');
{
  const add = (m, l) => { ALL[m] = (ALL[m] || []).concat(l.filter(q => q.a.length < q.o.length).map(q => q.id)); };
  const EFM2 = { add: m => add(m.id, m.q), more: add };
  const files = fs.readdirSync(DATA).filter(f => f.endsWith('.js') && !f.startsWith('why-'));
  files.forEach(f => new Function('EFM2', 'window', fs.readFileSync(path.join(DATA, f), 'utf8'))(EFM2, { EFM2 }));
}
(async () => {
  const b = await chromium.launch();
  for (const [dev, tag] of [['iPhone 13', 'phone'], [null, 'pc']]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 }) });
    const p = await ctx.newPage(); const errs = [], miss = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400) miss.push(r.url()); });
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    // a practice session on given questions, answered or not
    const open = async (ids, mod, chk = true) => {
      await p.goto(URL_ + '#/s3/' + mod); await p.waitForTimeout(700);
      await p.evaluate(([ids, mod, chk]) => {
        localStorage.setItem('efm2-sess', JSON.stringify({ mode: 'practice', title: 'Practice · test', mod, ids, i: 0, perm: {}, sel: {}, chk: chk ? Object.fromEntries(ids.map(x => [x, 1])) : {}, t: Date.now() }));
      }, [ids, mod, chk]);
      await p.reload(); await p.waitForTimeout(700); await p.evaluate(() => { location.hash = '#/q'; }); await p.waitForSelector('.qcard', { timeout: 15000 }); await p.waitForTimeout(300);
    };
    const said = () => p.$$eval('.slbtn button', x => x.map(e => e.textContent.trim()).join(' '));
    const pic = () => p.evaluate(() => { const i = document.querySelector('#course .sv-stage img'); return i && i.complete && i.naturalWidth ? new URL(i.src).pathname : ''; });
    for (const [id, mod, text, file, why] of CASES) {
      await open([id], mod);
      const n = await p.evaluate(() => [document.querySelectorAll('.slbtn').length, document.querySelectorAll('details.im').length]), t = await said();
      if (id === 'aibiocC1-04') { await p.evaluate(() => scrollTo(0, document.querySelector('.slbtn').getBoundingClientRect().top + scrollY - innerHeight * .7)); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/slbtn-${tag}-button.png` }); }
      await p.click('.slbtn button'); await p.waitForTimeout(900);
      const got = await pic();
      ok(n[0] === 1 && !n[1] && (text == null || t === text) && got.includes(file), `${tag} ${id}: "${t}" opens ${got.split('/').slice(-3).join('/')} (${why})`);
      if (id === 'a3050' || id === 'aibiocC1-04') { await p.locator('.slbtn').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${OUT}/slbtn-${tag}-${id}.png` }); }
    }
    await open(['aibiocC1-04'], 'bioc'); await p.click('.slbtn [aria-label="Slide 35"]'); await p.waitForTimeout(900);
    ok((await pic()).endsWith('/35.webp'), tag + ' the last number opens its own slide');
    // before the answer the panel must not give it away: no framed slide, no TD correction
    await open(['a3050'], 'anat3', false); await p.click('[data-course]'); await p.waitForTimeout(900);
    ok(/slides\/.*\/4\.webp$/.test(await pic()) && !(await p.$('.slbtn')), tag + ' before the answer: the plain slide, no button');
    await p.evaluate(() => { document.querySelector('.opt').click(); document.querySelector('[data-check]').click(); }); await p.waitForTimeout(900);
    ok((await pic()).endsWith('sl/q28.jpg'), tag + ' after Check the open slide shows the framed answer');
    if (tag === 'pc') {   // every question of the site: one button at most, four numbers at most
      let btn = 0, tot = 0; const wrong = [];
      for (const mod of Object.keys(ALL)) {
        const ids = ALL[mod]; await open(ids, mod);
        const r = await p.evaluate(n => {
          const out = [];
          for (let i = 0; i < n; i++) { document.querySelector(`[data-go="${i}"]`).click(); out.push([document.querySelectorAll('.slbtn').length, document.querySelectorAll('.slbtn button').length, document.querySelectorAll('details.im').length]); }
          return out;
        }, ids.length);
        tot += ids.length; r.forEach((x, i) => { btn += x[0]; if (x[0] > 1 || x[1] > 4 || x[2]) wrong.push(ids[i]); });
      }
      ok(!wrong.length && btn > 2500, `${tot} questions: one button at most (${btn} have one) ${wrong.slice(0, 5)}`);
    }
    ok(!errs.length, tag + ' no page error ' + errs.slice(0, 3).join('; ')); ok(!miss.length, tag + ' no missing file ' + miss.slice(0, 3).join(' '));
    await ctx.close();
  }
  // the hand-kept list: every slide and framed picture is there
  const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'efm2/slides/refs.js'), 'utf8'))(w);
  const lost = Object.entries(w.EFM2_SLREFS).flatMap(([id, l]) => l.filter(([d, i, f]) => !fs.existsSync(path.join(ROOT, `efm2/slides/${d}/${i}.webp`)) || (f && !fs.existsSync(path.join(ROOT, f)))).map(() => id));
  ok(!lost.length, `refs.js: ${Object.keys(w.EFM2_SLREFS).length} questions, every picture exists ${lost}`);
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
