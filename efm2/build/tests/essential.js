// "Essentials" (SAM, 25 Dec 2026): a chapter summary with only the lines that come up in the exam.
// Run: python3 -m http.server 8765 from the repo root, then: node essential.js  (needs playwright)
const { chromium, devices } = require('playwright'), { execFileSync } = require('child_process'), path = require('path'), fs = require('fs');
const URL = 'http://localhost:8765/efm2/index.html', ROOT = path.resolve(__dirname, '../..');
const STUB = `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
const results = [];
const check = (name, ok, info) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name, info === undefined ? '' : info); };
async function open(b, opt, hash) {
  const ctx = await b.newContext({ serviceWorkers: 'block', ...opt }); const p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => { if (!/localStorage/.test(e.message)) p.errs.push(e.message); });   // a blocked video frame may complain about storage
  await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await p.route('**/*youtube*/**', r => r.abort());
  await p.goto(URL + hash); await p.waitForSelector('.sum'); await p.waitForTimeout(200);
  return p;
}
const go = async (p, code, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForFunction(c => (document.querySelector('.shead .badge') || {}).textContent === c, code); };
const link = k => { const [m, s, ...c] = k.split('-'); return [c.join('-'), `#/s3/${m}/${s}/summary/${encodeURIComponent(c.join('-'))}`]; };
const seen = p => p.evaluate(() => ({
  parts: [...document.querySelectorAll('.part')].filter(x => x.offsetParent).map(x => x.id).join(''),
  lines: EFM2ESS.units(document.querySelector('.sum')).filter(u => u.el.offsetParent).length,
  secs: [...document.querySelectorAll('.sec')].filter(x => x.offsetParent).length
}));
(async () => {
  let up = ''; const file = m => fs.readFileSync(path.join(ROOT, 'essential', m + '.js'), 'utf8'), mods = ['anat3', 'vf', 'phy2', 'sem1', 'bioc', 'hist'], was = mods.map(file).join('');
  try { up = execFileSync('node', [path.join(ROOT, 'build/essential/build.js')], { encoding: 'utf8' }); } catch (e) { up = 'refused: ' + e.stdout; }
  check('every chosen line is still in its summary', /^\d+ chapters/.test(up), up.trim());
  check('essential/*.js are up to date with their sources', mods.map(file).join('') === was);

  const b = await chromium.launch();
  const p = await open(b, { viewport: { width: 1280, height: 860 } }, '#/s3/anat3/neuro/summary/N10b');
  const full = await seen(p);
  check('off by default: the whole chapter', !(await p.$('.sum.es')) && full.parts.includes('u') && full.parts.includes('s'), full.parts);
  await p.evaluate(() => { const r = document.querySelector('#recall'); r.checked = true; r.onchange(); });
  await p.click('[data-es="1"]');
  const es = await seen(p);
  check('Essentials: the key signs, the summary and the test, fewer lines', es.parts === 'kst' && es.lines < full.lines * .6 && es.lines > 5, `${es.lines} of ${full.lines}`);
  check('the lines are not blurred by the recall mode', !(await p.$('.sec.hidden')));
  check('the count on the page is the number of lines shown', (await p.textContent('.es-n')).startsWith(es.lines + ' lines out of '), await p.textContent('.es-n'));
  await p.reload(); await p.waitForSelector('.sum');
  check('remembered after a reload', !!(await p.$('.sum.es')));
  await p.click('[data-es="0"]');
  const back = await seen(p);
  check('Full chapter brings everything back', JSON.stringify(back) === JSON.stringify(full));
  await p.click('[data-es="1"]');

  const all = await p.evaluate(async () => { for (const m of ['anat3', 'vf', 'phy2', 'sem1', 'bioc', 'hist']) await new Promise(r => { const s = document.createElement('script'); s.src = 'essential/' + m + '.js'; s.onload = r; document.head.appendChild(s); }); return Object.keys(EFM2_ESS_D); });
  const OFF = ['F1', 'F2a', 'F2b', 'F3a', 'F3b', 'O1', 'O2', 'O3'].map(c => 'anat3-mx-' + c).concat(['C6', 'C9', 'C12', 'C14'].map(c => 'bioc-bc-' + c));
  const sums = fs.readdirSync(path.join(ROOT, 'sum')).filter(f => f.includes('-')).map(f => f.slice(0, -3));
  const miss = sums.filter(k => !all.includes(k) && !OFF.includes(k));
  check('every summary on the final has its essentials', !miss.length, miss.join(' ') || all.length);
  check('no essentials for a chapter off the final', !all.some(k => OFF.includes(k)));
  for (const k of ['anat3-mx-F1', 'bioc-bc-C6']) { const [c, h] = link(k); await go(p, c, h); check(k + ' (not on the final): no switch, whole page', !(await p.$('.es-bar')) && !(await p.$('.sum.es')) && (await seen(p)).parts.includes('u')); }

  // every chapter, on a phone: what is chosen shows, nothing else, no page wider than the screen
  const q = await open(b, devices['iPhone 13'], '#/s3/anat3/neuro/summary/N1');
  await q.click('[data-es="1"]');
  const bad = [];
  for (const k of all) {
    const [c, h] = link(k); await go(q, c, h);
    const r = await q.evaluate(() => {
      const art = document.querySelector('.sum'), vis = EFM2ESS.units(art).filter(u => u.el.offsetParent), w = document.documentElement;
      return { es: art.classList.contains('es'), n: vis.length, ok: vis.filter(u => u.el.matches('.es-a,.es-l')).length, all: art.querySelectorAll('.es-a,.es-l').length, extra: vis.filter(u => !u.el.matches('.es-a,.es-l,.es-c,.lbl')).map(u => EFM2ESS.text(u.el).slice(0, 60)),
        empty: [...art.querySelectorAll('.sec')].filter(s => s.offsetParent && !s.querySelector('.es-a,.es-l')).length, wide: w.scrollWidth - w.clientWidth, pic: [...art.querySelectorAll('#s img,#s svg')].filter(x => x.getBoundingClientRect().width > 90).length, note: art.querySelector('.es-n').textContent };
    });
    if (!r.es || r.ok !== r.all || !r.n || r.extra.length || r.empty || r.wide > 0 || r.pic) bad.push(k + ' ' + JSON.stringify(r));
  }
  check('phone: every chapter shows its lines and only them, and fits the screen', !bad.length, bad.length ? bad.slice(0, 6).join('\n') + '\n' + bad.length : all.length);
  const tap = await q.evaluate(() => Math.min(...[...document.querySelectorAll('.es-bar button')].map(x => x.getBoundingClientRect().height)));
  check('the switch is easy to tap', tap >= 44, tap);
  check('no error', !p.errs.length && !q.errs.length, p.errs.concat(q.errs).slice(0, 3).join(' | '));
  await b.close();
  console.log(`${results.filter(x => x).length}/${results.length}`); process.exit(results.every(x => x) ? 0 : 1);
})();
