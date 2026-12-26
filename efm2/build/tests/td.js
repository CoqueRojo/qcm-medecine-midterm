// TD clinical cases (Clinical Biochemistry): door, TD page with one line per tutorial, a case with results step by step,
// the TD key in the answer, lecture slide button, shuffle keeps each patient's questions together.
// Run: python3 -m http.server 8765 from the repo root, then: node td.js [outdir]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', OUT = process.argv[2] || '/tmp';
const STUB = `let cb,cur={uid:'T',name:'Tester',email:'t@example.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
let bad = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch();
  for (const [dev, tag] of [['iPhone 13', 'phone'], [null, 'pc']]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...(dev ? { ...devices[dev] } : { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 }) });
    const p = await ctx.newPage(); const errs = [], miss = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('response', r => { if (r.status() >= 400) miss.push(r.url()); });
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    const go = async h => { await p.goto(URL + h); await p.waitForTimeout(600); };
    await go('#/s3/bioc/bc');
    ok((await p.$$eval('.dr b', x => x.map(e => e.textContent))).includes('TD · clinical cases'), tag + ' door "TD · clinical cases" on the sub-module');
    await p.screenshot({ path: `${OUT}/${tag}-td-door.png` });
    await go('#/s3/bioc/bc/td');
    const tds = await p.$$eval('.tdl li', x => x.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
    ok(tds.length === 6, tag + ' 6 tutorials listed: ' + tds.join(' | '));
    ok(/Start · 77 questions/.test(await p.textContent('[data-go=practice]')), tag + ' start the 77 of the chapters on the final');
    await p.click('[data-all]'); await p.waitForTimeout(200); ok(/Start · 117 questions/.test(await p.textContent('[data-go=practice]')), tag + ' all chapters: 117');
    await p.screenshot({ path: `${OUT}/${tag}-td-page.png`, fullPage: true });
    // TD 2 from its line: case 4 has results given step by step
    await p.click('.tdl [data-td="1"]'); await p.waitForTimeout(500);
    ok((await p.textContent('.qtitle')).includes('TD 2'), tag + ' TD 2 session');
    const n = await p.$$eval('.grid button', x => x.length);
    ok(n === 21, tag + ' TD 2 has 21 questions (' + n + ')');
    await p.click('[data-grid]'); await p.click('.grid button[data-go="10"]'); await p.waitForTimeout(400);
    ok(!!(await p.$('.tdcase .tdm.new')), tag + ' a new result is highlighted in the case');
    ok((await p.textContent('.tdcase b')).includes('TD 2 · Case 4'), tag + ' case label TD 2 · Case 4');
    await p.screenshot({ path: `${OUT}/${tag}-td-question.png`, fullPage: true });
    await p.click('.opt >> nth=0'); await p.click('[data-check]'); await p.waitForTimeout(400);
    ok(!!(await p.$('.tdkey')), tag + ' TD correction box after Check');
    ok((await p.$$('ul.why li')).length === 4, tag + ' one reason per option');
    ok(/^TD slide \d+/.test((await p.textContent('.slbtn')).trim()) && !(await p.$('details.im')), tag + ' one button, on the TD slide');
    await p.click('.slbtn button'); await p.waitForTimeout(900);
    ok(await p.$eval('#course .sv-stage img', i => i.complete && i.naturalWidth > 0 && /slides\/td\/2-/.test(i.src)), tag + ' the TD slide opens in the panel');
    await p.click('#course [data-close]'); await p.waitForTimeout(200);
    await p.screenshot({ path: `${OUT}/${tag}-td-answer.png`, fullPage: true });
    await p.click('[data-prev]'); await p.waitForTimeout(300);
    await p.click('.opt >> nth=0'); await p.click('[data-check]'); await p.waitForTimeout(300);
    await p.click('.slbtn [aria-label="Slide 36"]'); await p.waitForTimeout(800);
    ok(/Slide 36 \//.test(await p.textContent('#course .sv-n')) && /Thyroid/.test(await p.$eval('#course .sv-stage img', i => i.alt)), tag + ' its other number opens lecture slide 36');
    await p.screenshot({ path: `${OUT}/${tag}-td-course.png` });
    // TD 4: a graph figure loads
    await go('#/s3/bioc/bc/td'); await p.click('.tdl [data-td="3"]'); await p.waitForTimeout(400);
    let figs = 0;
    for (let i = 0; i < 18; i++) {
      const f = await p.$('.fig img');
      if (f) { await p.waitForTimeout(300); figs++; ok(await f.evaluate(i => i.complete && i.naturalWidth > 0), tag + ' TD 4 figure loads, q' + (i + 1)); break; }
      await p.click('[data-check]'); await p.click('[data-next]'); await p.waitForTimeout(150);
    }
    ok(figs, tag + ' TD 4 has a figure');
    // shuffled: each patient's questions stay together and in order
    await go('#/s3/bioc/bc/td'); await p.click('#fbox summary'); await p.click('[data-order=rand]'); await p.waitForTimeout(300);
    await p.click('[data-go=practice]'); await p.waitForTimeout(400);
    const ids = await p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess')).ids);
    const seen = {}; let prev = null, split = 0;
    ids.forEach(id => { const c = /^(td\d-\d)-/.exec(id); const key = c ? c[1] : id; if (key !== prev) { if (seen[key]) split++; seen[key] = 1; } prev = key; });
    const inOrder = ids.every((id, k) => { const nx = ids[k + 1]; if (!nx) return true; const a = /^(td\d-\d)-(\d+)/.exec(id), c = /^(td\d-\d)-(\d+)/.exec(nx); return !(a && c && a[1] === c[1]) || +c[2] > +a[2]; });
    ok(ids.length === 117 && !split && inOrder, tag + ' shuffle keeps each patient together, in order');
    await go('#/s3/bioc/bc');
    if (tag === 'pc') { await p.click('#side [data-fly="bioc"]'); await p.waitForTimeout(300); ok(await p.isVisible('#side a[href="#/s3/bioc/bc/td"]'), tag + ' menu: TD cases in Biochemistry'); }
    ok(!errs.length, tag + ' no page errors ' + errs.join('; '));
    ok(!miss.length, tag + ' no missing files ' + miss.join(' '));
    await ctx.close();
  }
  await b.close();
  process.exit(bad ? 1 : 0);
})();
