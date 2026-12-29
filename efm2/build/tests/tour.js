// The tour of the site (SAM, 29 Dec 2026): opens by itself once for each person, every stop shows its page and lights what it explains,
// a QCM in progress is not touched, and an old page left open gets the new version.
// Run: python3 -m http.server 8765 from the repo root, then: node tour.js [folder for a picture of each stop]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html', SHOTS = process.argv[2];
const FAKE = `let cb;window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f({uid:'U1',name:'Test Person',email:'t@x.com'}),10)},signIn(){return Promise.resolve()},signOut(){cb(null);return Promise.resolve()},load(){return window.__load()},save(u,d){return window.__save(JSON.parse(JSON.stringify(d)))}};`;
let bad = 0; const ok = (c, m, i) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + m, c || i === undefined ? '' : i); };
const T = '2026-12-29T20:00:00+01:00';
async function open(b, opt, o) {
  o = o || {}; const cloud = o.cloud || { d: null }, ctx = o.ctx || await b.newContext({ serviceWorkers: 'block', ...opt }), p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.cloud = cloud;
  if (!o.ctx) {
    await ctx.exposeFunction('__load', () => cloud.d); await ctx.exposeFunction('__save', d => { cloud.d = d; });
    await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
    await ctx.addInitScript(x => { const R = Date.now(), now = Date.now.bind(Date), t = () => +(sessionStorage.getItem('T') || x.t); Date.now = () => t() + (now() - R); if (x.on) window.EFM2_TOUR_ON = 1; if (x.sess && !localStorage.getItem('efm2-sess')) localStorage.setItem('efm2-sess', x.sess); }, { t: Date.parse(o.t || T), on: o.on !== false, sess: o.sess });
  }
  await p.goto(URL + (o.h || '#/')); await p.waitForSelector('#app > *'); await p.waitForTimeout(700); return p;
}
const text = (p, s) => p.$eval(s, x => x.textContent).catch(() => '');
const click = (p, s) => p.click('.tu-card ' + s);
const walk = async (b, tag, opt, o) => {
  const p = await open(b, opt, Object.assign({}, o)), n = await p.evaluate(() => EFM2TOUR._t.stops().length), low = [], miss = [];
  ok(/See everything/.test(await text(p, '#tu-t')), `${tag}: the tour opens by itself, ${n} stops`);
  await p.screenshot({ path: SHOTS ? `${SHOTS}/${tag}-00.png` : undefined }); await click(p, '.tu-go');
  for (let i = 0; i < n; i++) {
    let v; for (let k = 0; k < 24; k++) {
      await p.waitForTimeout(k < 3 ? 150 : 250);
      v = await p.evaluate(i => { const s = EFM2TOUR._t.stops()[i], sp = document.querySelector('.tu-spot'), c = document.querySelector('.tu-card').getBoundingClientRect(), r = sp.getBoundingClientRect(), nx = document.querySelector('.tu-go').getBoundingClientRect();
        return { i, t: s.t, at: EFM2TOUR._t.at(), h: (location.hash + '/').startsWith(s.h.replace(/\/$/, '') + '/'), w: Math.round(r.width), hh: Math.round(r.height), top: Math.round(r.top), over: Math.round(r.bottom - c.top), first: !!document.querySelector(s.on[0]), nx: nx.bottom <= innerHeight && nx.height >= 44, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }; }, i);
      v.good = v.at === i && v.h && v.w >= 60 && v.hh >= 34 && v.top >= 0 && (v.over <= 0 || /menu/.test(v.t)) && v.nx && v.wide === 0 && v.first; if (v.good && k > 1) break;
    }
    if (!v.good) miss.push(JSON.stringify(v));
    if (SHOTS) { await p.waitForTimeout(350); await p.screenshot({ path: `${SHOTS}/${tag}-${String(i + 1).padStart(2, '0')}.png` }); }
    await click(p, '.tu-go');
  }
  ok(!miss.length, `${tag}: each stop is on its page, with what it explains in the light above the card`, '\n  ' + miss.join('\n  '));
  ok(/seen everything/.test(await text(p, '#tu-t')), `${tag}: the last card`); await click(p, '.tu-go'); await p.waitForTimeout(1700);
  const s = JSON.parse(p.cloud.d.J);
  ok(await p.evaluate(() => location.hash === '#/' && !document.querySelector('#tour') && !document.querySelector('[inert]') && !!document.querySelector('.hm')) && s.tour.d === 1, `${tag}: it closes on the home page and is kept in the account`, JSON.stringify(s.tour));
  ok(!s.cal && !Object.keys(s.q).length, `${tag}: the tour makes no calendar and answers no question`, JSON.stringify(Object.keys(s)));
  ok(!p.errs.length, `${tag}: no error`, p.errs); return p;
};
(async () => {
  const b = await chromium.launch(), pc = { viewport: { width: 1280, height: 800 } };
  const SESS = JSON.stringify({ mod: 'anat3', ids: ['a3257', 'a3232'], i: 1, mode: 'practice', title: 'Practice · Mine', perm: {}, sel: { a3257: [1] }, chk: { a3257: true }, start: Date.parse(T) - 6e5, made: 1, t: Date.parse(T) - 6e5, dur: 0, done: false, back: '#/' });
  await Promise.all([
    (async () => {
      const p = await walk(b, 'computer', pc, { sess: SESS });
      const l = await p.evaluate(() => JSON.parse(localStorage.getItem('efm2-sess'))), x = JSON.parse(p.cloud.d.X);
      ok(l.ids.length === 2 && l.sel.a3257[0] === 1 && x.ids.length === 2 && /Mine/.test(await text(p, '.resume')), 'the QCM in progress is still there, on the device and in the account', JSON.stringify([l.ids, x.ids]));
      await p.reload(); await p.waitForTimeout(1200); ok(!await p.$('#tour'), 'finished: it does not open again');
      await p.evaluate(() => { location.hash = '#/tour'; }); await p.waitForTimeout(500); ok(/See everything/.test(await text(p, '#tu-t')), 'Tools opens it again');
      await p.keyboard.press('Escape'); await p.waitForTimeout(400); ok(!await p.$('#tour') && await p.evaluate(() => location.hash) === '#/', 'Escape closes it');
      const q = await open(b, devices['iPhone 13'], { cloud: p.cloud }); ok(!await q.$('#tour'), 'seen on one device: it stays closed on the other');
    })(),
    walk(b, 'phone', devices['iPhone 13']),
    walk(b, 'small phone', { ...devices['iPhone 13'], viewport: { width: 320, height: 568 } }),
    walk(b, 'after Anatomy', { viewport: { width: 820, height: 1180 }, colorScheme: 'dark' }, { t: '2027-01-07T10:00:00+01:00' }),
    (async () => {   // stopped half way, then the next days
      const p = await open(b, pc, { h: '#/s3/bioc' }); await click(p, '.tu-go'); for (let i = 0; i < 9; i++) await click(p, '.tu-go'); await p.waitForTimeout(500);
      await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(200); ok(await p.evaluate(() => EFM2TOUR._t.at()) === 8, 'the arrows of the keyboard move the tour');
      await click(p, '[data-tu="x"]'); await p.waitForTimeout(500); ok(!await p.$('#tour') && await p.evaluate(() => location.hash) === '#/s3/bioc/bc', 'Stop: back to the page where the person was', await p.evaluate(() => location.hash + ' ' + !!document.querySelector('#tour')));
      await p.reload(); await p.waitForTimeout(1000); ok(!await p.$('#tour'), 'not twice the same day');
      const day = async d => { await p.evaluate(t => sessionStorage.setItem('T', t), Date.parse(d + 'T12:00:00+01:00')); await p.reload(); await p.waitForTimeout(1100); return text(p, '#tu-t'); };
      ok(/Go on/.test(await day('2026-12-30')) && /9 of/.test(await text(p, '#tu-x')), 'the next day it offers to go on from there');
      await click(p, '.tu-go'); await p.waitForTimeout(300); ok(await p.evaluate(() => EFM2TOUR._t.at()) === 8, 'and it does');
      await day('2026-12-31'); ok(!await day('2027-01-01'), 'after three days it no longer opens by itself');
    })(),
    (async () => {
      const p = await open(b, pc, { h: '#/q', sess: SESS }); ok(!await p.$('#tour'), 'never on a question'); await p.evaluate(() => { location.hash = '#/'; }); await p.waitForTimeout(400); ok(await p.$('#tour'), 'it opens on the next page');
      const r = await open(b, pc, { on: false }); ok(!await r.$('#tour'), 'closed for the other tests');
    })(),
    (async () => {   // a page left open: the new version
      const ctx = await b.newContext({ ...pc, serviceWorkers: 'block' }); let v = '';
      await ctx.route('**/efm2/index.html*', async r => { const x = await r.fetch(); let t = await x.text(); if (v) t = t.replace(/EFM2_V='[^']+'/, `EFM2_V='${v}'`); await r.fulfill({ response: x, body: t }); });
      await ctx.exposeFunction('__load', () => null); await ctx.exposeFunction('__save', () => { });
      await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' })); await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
      const p = await open(b, pc, { ctx, h: '#/s3/anat3/neuro/summary/N4' }), ver = () => p.evaluate(() => EFM2_V); v = '20991231a';
      await p.evaluate(() => EFM2UPD._t.check()); await p.waitForTimeout(500); ok(await ver() !== v, 'a new version is out: a summary being read is not cut');
      await p.evaluate(() => { location.hash = '#/s3/anat3'; }); await p.waitForTimeout(2000); ok(await ver() === v && await p.evaluate(() => location.hash) === '#/s3/anat3', 'the next page comes with the new version', await ver());
      v = ''; await p.evaluate(() => EFM2UPD._t.check()); await p.waitForTimeout(800); ok(await ver() === '20991231a', 'an older answer of the server changes nothing');
    })()
  ]);
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
