// Audio lessons (SAM, 22 Dec 2026): #/audio, the player that follows from page to page, the button of the summaries, the downloads.
// Run: python3 -m http.server 8765 from the repo root, then: node audio.js [shots dir]  (needs playwright)
const { chromium, devices } = require('playwright'), fs = require('fs'), path = require('path');
const URL = 'http://localhost:8765/efm2/index.html', DIR = path.join(__dirname, '../../audio'), SHOTS = process.argv[2];
const STUB = `let cb,cur={uid:'U1',name:'Test',email:'t@x.com'};window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f(cur),10)},signIn(){return Promise.resolve()},signOut(){cur=null;cb(null);return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
const results = []; const check = (n, ok, i) => { results.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + n, i === undefined ? '' : i); };
// python's server does not send a part of a file, GitHub Pages does
async function mp3(r) {
  const f = path.join(DIR, decodeURIComponent(r.request().url().split('?')[0].split('/').pop())); if (!fs.existsSync(f)) return r.fulfill({ status: 404 });
  const b = fs.readFileSync(f), m = /bytes=(\d+)-(\d*)/.exec(r.request().headers().range || '');
  if (!m) return r.fulfill({ status: 200, body: b, headers: { 'content-type': 'audio/mpeg', 'accept-ranges': 'bytes' } });
  const s = +m[1], e = m[2] ? +m[2] : b.length - 1;
  return r.fulfill({ status: 206, body: b.subarray(s, e + 1), headers: { 'content-type': 'audio/mpeg', 'accept-ranges': 'bytes', 'content-range': `bytes ${s}-${e}/${b.length}` } });
}
async function open(b, opt, hash, sw) {
  const ctx = await b.newContext({ serviceWorkers: sw ? 'allow' : 'block', ...opt }), p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
  await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
  await ctx.route('**fonts.g**', r => r.abort()); if (!sw) await ctx.route('**/audio/*.mp3*', mp3);
  await p.goto(URL + (hash || '')); await p.waitForTimeout(700); return p;
}
const go = async (p, h, w) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(w || 450); };
const wide = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const T = p => p.evaluate(() => { const { au, cur } = window.EFM2AUD._t; return { t: au.currentTime, on: !au.paused, key: cur() && cur().key, rate: au.playbackRate }; });
const bar = p => p.evaluate(() => { const b = document.querySelector('.au-bar'); return !!b && !b.hidden && getComputedStyle(b).display !== 'none'; });
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] });
  const ix = eval(fs.readFileSync(path.join(DIR, 'index.js'), 'utf8').replace('window.EFM2_AUD_I=', 'global.IX=')) || global.IX, mid = Object.keys(ix)[0], sid = ix[mid].neuro ? 'neuro' : Object.keys(ix[mid])[0], chs = Object.keys(ix[mid][sid]), k0 = `${mid}-${sid}-${chs[0]}`, k1 = `${mid}-${sid}-${chs[1]}`;
  await Promise.all([
  // ---- computer ----
  (async () => {
    // the files: every lesson of the index has its sound and its text, and the text matches the summary titles
    let miss = 0, order = 0; for (const [m, P] of Object.entries(ix)) for (const [s, C] of Object.entries(P)) for (const [c, [d, by]] of Object.entries(C)) { const f = path.join(DIR, `${m}-${s}-${c}`); if (!fs.existsSync(f + '.mp3') || fs.statSync(f + '.mp3').size !== by) { miss++; continue; } const j = JSON.parse(fs.readFileSync(f + '.json')); if (j.L.some((x, i) => i && x[2] < j.L[i - 1][2]) || j.L[j.L.length - 1][2] >= d) order++; }
    check('every lesson has its sound', miss === 0, miss); check('the lines follow each other in time', order === 0, order);
    const p = await open(b, { viewport: { width: 1440, height: 900 } }, '#/');
    await p.click('#side [data-fly="tools"]'); check('the menu has the page', await p.isVisible('#side a[href="#/audio"]'));
    await p.click('#side a[href="#/audio"]'); await p.waitForTimeout(500);
    check('#/audio opens a module', /^#\/audio\/\w+/.test(await p.evaluate(() => location.hash)));
    for (const m of Object.keys(ix)) { await go(p, '#/audio/' + m); const want = Object.values(ix[m]).reduce((t, s) => t + Object.keys(s).length, 0), got = (await p.$$('.au-i li')).length; check(`${m}: every lesson is listed`, got === want, `${got}/${want}`);
      check(`${m}: titles`, !(await p.evaluate(() => [...document.querySelectorAll('.au-i .t b')].some(x => /^[A-Z]+\d*[a-z]?$/.test(x.textContent.trim()))))); }
    await go(p, '#/audio/' + mid); check('no small bar before anything plays', !(await bar(p)));
    if (SHOTS) await p.screenshot({ path: SHOTS + '/list-computer.png' });
    await p.click('.au-go .au-pp'); await p.waitForTimeout(1500); let t = await T(p);
    check('play starts the first lesson', t.on && t.t > .5 && t.key === k0, t); check('the small bar shows', await bar(p));
    await go(p, '#/stats', 800); const t2 = await T(p); check('it plays on another page', t2.on && t2.t > t.t && await bar(p));
    await p.click('.au-tt'); await p.waitForTimeout(700);
    check('the bar opens the lesson', (await p.evaluate(() => location.hash)) === `#/audio/${mid}/${sid}-${chs[0]}`); check('no small bar beside the large player', !(await bar(p)));
    const L = JSON.parse(fs.readFileSync(path.join(DIR, k0 + '.json'))).L; check('the whole text is there', (await p.$$('#autext [data-i]')).length === L.length - 1);
    await p.click('#autext [data-i="12"]'); await p.waitForTimeout(500); t = await T(p); check('a tap on a line plays it', Math.abs(t.t - L[12][2]) < 1.6, [t.t, L[12][2]]);
    check('the line spoken is marked', (await p.getAttribute('#autext .now', 'data-i')) === '12');
    if (SHOTS) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: SHOTS + '/lesson-computer.png' }); }
    await p.evaluate(() => scrollTo(0, 2500)); await p.waitForTimeout(400); check('scrolled down, the small bar comes back', await bar(p)); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
    await p.click('.au-big [data-k="15"]'); await p.waitForTimeout(300); const t3 = await T(p); check('+15 s', t3.t - t.t > 14, t3.t - t.t);
    await p.selectOption('.au-big select', '1.5'); check('speed', (await T(p)).rate === 1.5);
    await p.click('.au-big [data-p]'); await p.waitForTimeout(200); t = await T(p); check('pause', !t.on);
    const sv = await p.evaluate(k => JSON.parse(localStorage['efm2-v1']).aud[k], k0); check('the place is kept', sv && Math.abs(sv.p - t.t) < 2, sv);
    await p.reload(); await p.waitForTimeout(900); await p.click('.au-big [data-p]'); await p.waitForTimeout(900); const t4 = await T(p); check('after a reload it starts where it stopped, at the same speed', t4.on && t4.t >= t.t - 1.5 && t4.t < t.t + 4 && t4.rate === 1.5, [t.t, t4.t, t4.rate]);
    // the end: heard, and the next lesson with its page
    await p.evaluate(() => { const a = window.EFM2AUD._t.au; a.currentTime = a.duration - .6; }); await p.waitForTimeout(2500); t = await T(p);
    check('at the end the next lesson starts, with its page', t.on && t.key === k1 && (await p.evaluate(() => location.hash)).endsWith(`${sid}-${chs[1]}`), t);
    check('the first one is marked as heard', await p.evaluate(k => { const o = JSON.parse(localStorage['efm2-v1']).aud[k]; return o.d === 1 && o.p === 0; }, k0));
    await go(p, '#/audio/' + mid); check('the list says it', /Heard/.test(await p.textContent('.au-i li')));
    // not to go on by itself
    await go(p, `#/audio/${mid}/${sid}-${chs[1]}`); await p.uncheck('.au-big [data-a]'); await p.evaluate(() => { const a = window.EFM2AUD._t.au; a.currentTime = a.duration - .4; }); await p.waitForTimeout(1500); t = await T(p); check('it stops after the lesson if asked', !t.on && t.key === k1);
    // summary and hub pages
    await go(p, `#/s3/${mid}/${sid}/summary/${chs[0]}`, 1500); check('a summary has the button', await p.isVisible('.au-in [data-au]')); await p.click('.au-in [data-au]'); await p.waitForTimeout(700); t = await T(p); check('it plays from the summary', t.on && t.key === k0 && await bar(p));
    if (SHOTS) await p.screenshot({ path: SHOTS + '/summary-computer.png' });
    await p.click('.au-bar [data-x]'); await p.waitForTimeout(200); check('the bar closes', !(await bar(p)) && !(await T(p)).key);
    await go(p, '#/s3/' + mid); check('module page links to it', await p.isVisible(`a.au-lk[href^="#/audio/${mid}"]`)); await go(p, `#/s3/${mid}/${sid}`); check('part page links to it', await p.isVisible('a.au-lk'));
    // no sound during a QCM
    await go(p, '#/audio/' + mid); await p.click('.au-go .au-pp'); await p.waitForTimeout(500); await go(p, `#/s3/${mid}/${sid}/exam`, 900); await p.click('[data-go="practice"]'); await p.waitForTimeout(600); check('a QCM stops the lesson and hides the bar', !(await T(p)).on && !(await bar(p)));
    // a file that does not come
    await p.context().unroute('**/audio/*.mp3*'); await p.context().route('**/audio/*.mp3*', r => r.abort()); await go(p, `#/audio/${mid}/${sid}-${chs[2]}`); await p.click('.au-big [data-p]'); await p.waitForTimeout(700); check('no network: it says so', /did not load/.test(await p.textContent('.au-e')));
    await p.context().unroute('**/audio/*.mp3*'); await p.context().route('**/audio/*.mp3*', mp3); await p.click('.au-big [data-p]'); await p.waitForTimeout(900); check('play tries again', (await T(p)).on && !(await p.textContent('.au-e')));
    await go(p, '#/audio/zz'); check('a wrong address goes to a module', /^#\/audio\/\w+$/.test(await p.evaluate(() => location.hash)));
    check('no script error (computer)', !p.errs.length, p.errs.join(' | ') || undefined);
  })(),
  // ---- phone and tablet: sizes ----
  ...['iPhone 13', 'iPad (gen 7)', 'iPhone SE'].map(async d => {
    const p = await open(b, { ...devices[d], ...(d === 'iPhone SE' ? { colorScheme: 'dark' } : {}) }, '#/audio/' + mid), n = d.replace(/\W/g, '');
    check(d + ': list fits', (await wide(p)) <= 0); await p.tap('.au-i .au-pp'); await p.waitForTimeout(700); check(d + ': plays', (await T(p)).on);
    const over = await p.evaluate(() => { const a = document.querySelector('.au-bar').getBoundingClientRect(), t = document.querySelector('#tabbar').getBoundingClientRect(); return t.height ? a.bottom - Math.min(t.top, document.querySelector('#tabbar .mid svg').getBoundingClientRect().top) : a.bottom - innerHeight; }); check(d + ': the bar is above the tabs', over <= 0, over);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/list-${n}.png` });
    await go(p, `#/audio/${mid}/${sid}-${chs[0]}`, 900); check(d + ': lesson fits', (await wide(p)) <= 0); if (SHOTS) await p.screenshot({ path: `${SHOTS}/lesson-${n}.png` });
    const small = await p.evaluate(() => [...document.querySelectorAll('.au button:not(#autext button),.au-bar button,.au a.tnext')].filter(x => x.offsetWidth && (x.offsetHeight < 40 || x.offsetWidth < 40)).map(x => x.outerHTML.slice(0, 60))); check(d + ': buttons are large enough', !small.length, small.join(' ') || undefined);
    await go(p, `#/s3/${mid}/${sid}/summary/${chs[0]}`, 1500); check(d + ': summary fits', (await wide(p)) <= 0); if (SHOTS) await p.screenshot({ path: `${SHOTS}/summary-${n}.png` });
    check(d + ': no script error', !p.errs.length, p.errs.join(' | ') || undefined);
  }),
  // ---- downloads: with the real service worker, then without network ----
  (async () => {
    const p = await open(b, devices['Pixel 5'], `#/audio/${mid}/${sid}-${chs[0]}`, true); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(1500);
    await p.click('#aubox [data-g]'); await p.waitForFunction(() => /plays without internet/.test(document.querySelector('#aubox').textContent), null, { timeout: 15000 }); check('a lesson is downloaded', await p.isVisible('#aubox [data-r]'));
    check('only once', await p.evaluate(async () => (await (await caches.open('efm2-core')).keys()).every(r => !/\.mp3/.test(r.url))));
    await p.context().setOffline(true); await p.click('.au-big [data-p]'); await p.waitForTimeout(900); check('it plays without network', (await T(p)).on && (await T(p)).t > .3, await T(p));
    await p.evaluate(() => window.EFM2AUD._t.seek(300)); await p.waitForTimeout(700); const t = await T(p); check('and one can move in it', t.on && t.t > 299 && t.t < 303, t.t);
    await go(p, `#/audio/${mid}/${sid}-${chs[1]}`, 700); await p.click('.au-big [data-p]'); await p.waitForTimeout(900); check('another one says that it did not load', /did not load/.test(await p.textContent('.au-e')));
    await p.context().setOffline(false); await go(p, '#/audio/' + mid, 700); check('the list shows what is on the device', (await p.$$('[data-dl]:not([hidden])')).length === 1);
    await p.click('#aubox [data-r]'); await p.waitForTimeout(500); check('it can be removed', (await p.$$('[data-dl]:not([hidden])')).length === 0 && await p.evaluate(async () => (await (await caches.open('efm2-audio')).keys()).length === 0));
    check('no script error (downloads)', !p.errs.length, p.errs.join(' | ') || undefined);
  })()]);
  await b.close(); const ko = results.filter(x => !x).length; console.log(`${results.length - ko}/${results.length}`); process.exit(ko ? 1 : 0);
})();
