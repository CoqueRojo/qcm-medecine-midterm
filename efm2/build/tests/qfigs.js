// The picture printed with a question (q.fig) is shown before the answer, everywhere (SAM, 2 Jan 2027: "check the QCMs that had a picture and where you did not put it").
// Run: python3 -m http.server 8765 from the repo root, then: node qfigs.js [/folder for screenshots]
const { chromium } = require('playwright');
const URL0 = 'http://localhost:8765/efm2/', SHOT = process.argv[2];
const FAKE = `window.EFM2Account={init(c,onUser){setTimeout(()=>onUser({uid:'u1',name:'Sam',email:'sam@example.com',photo:''}),30)},signIn(){},signOut(){},async load(){return null},async save(){},async ping(){}};`;
let bad = 0; const check = (n, ok, i) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + n, i == null ? '' : i); };
(async () => {
  const b = await chromium.launch();
  await Promise.all([['computer', { width: 1300, height: 850 }], ['phone', { width: 390, height: 844 }]].map(async ([tag, viewport]) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport, deviceScaleFactor: 1 });
    await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={projectId:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
    await ctx.route(/fonts\.g/, r => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => check(tag + ': no script error', false, e.message));
    await p.goto(URL0); await p.waitForFunction(() => typeof EFM2 !== 'undefined' && EFM2._t, null, { timeout: 30000 }); await p.evaluate(() => EFM2._t.needAll());
    const all = await p.evaluate(() => EFM2._t.all().map(q => ({ id: q.id, mod: q.mod, fig: q.fig || '', q: q.q })));
    const figs = all.filter(q => q.fig), by = {}; figs.forEach(q => (by[q.mod] = by[q.mod] || []).push(q.id));
    if (tag === 'computer') {
      // a text that sends to a picture needs the picture; a question never sends to a slide that is not there
      const need = all.filter(q => !q.fig && /(?:indicated|shown) by the arrow|\(arrow|in (?:the|this) (?:figure|picture|photo)\b|on (?:the|this|Guyton.s)[^.?]{0,40}\bgraph\b|according to the [^.?]*graph|(?:photo|picture|figure|graph)[^.?]* below|\bslide \d/i.test(q.q));
      check('no question speaks of a picture that is not there', !need.length, need.map(q => q.id + ' ' + q.q.slice(0, 90)).join(' | '));
      console.log(figs.length + ' questions with a picture');
    }
    for (const mode of ['practice', 'exam']) for (const mid of Object.keys(by)) {
      const ids = by[mid];
      if (mode === 'exam') {
        await p.evaluate(([m, l]) => EFM2._t.startSession(m, l, 'exam', 'Pictures', 30, '#/', true), [mid, ids]); await p.waitForSelector('#evgo'); await p.click('#evgo'); await p.waitForSelector('#evl');
        await p.waitForTimeout(600);
        const r = await p.evaluate(() => [...document.querySelectorAll('.evl-q')].map(s => { const i = s.querySelector('.fig img'); return !!i && i.complete && i.naturalWidth > 0 && i.getBoundingClientRect().right <= innerWidth; }));
        check(`${tag} exam ${mid}: ${ids.length} pictures`, r.length === ids.length && r.every(Boolean), r.every(Boolean) ? '' : ids.filter((_, k) => !r[k]));
      } else for (const id of ids) {
        await p.evaluate(([m, l]) => { EFM2._t.startSession(m, [l], 'practice', 'Pictures', 0, '#/'); }, [mid, id]);
        const ok = await p.waitForFunction(f => { const i = document.querySelector('#app .qcard .fig img'); return i && i.getAttribute('src') === f && i.complete && i.naturalWidth > 0; }, figs.find(q => q.id === id).fig, { timeout: 6000 }).then(() => 1, () => 0);
        const s = ok && await p.evaluate(() => { const i = document.querySelector('#app .qcard .fig img'), r = i.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), n: i.naturalWidth, out: r.right > innerWidth || r.left < 0, over: document.documentElement.scrollWidth > innerWidth, before: !document.querySelector('.opt.ok,.opt.miss') }; });
        check(`${tag} ${id}: picture before the answer`, ok && !s.out && !s.over && s.before && s.w > 120, s && `${s.w}x${s.h}, file ${s.n}`);
        if (SHOT && !/^td/.test(id)) await p.screenshot({ path: `${SHOT}/${tag}-${id}.png` });
      }
    }
  }));
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
