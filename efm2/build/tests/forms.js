// Every field of the site (SAM, 2 Jan 2027): when it is filled in wrongly, the page says what is wrong and what to write, beside the field,
// the cursor goes back into it, and the message goes away at the next letter. A right answer is saved.
// Run: python3 -m http.server 8765 from the repo root, then: node forms.js   (needs playwright)
const { chromium } = require('playwright'), fs = require('fs');
const STUB = eval(fs.readFileSync(__dirname + '/lines.js', 'utf8').match(/const STUB = (`.*?`);/s)[1]);
(async () => {
  const b = await chromium.launch(); let bad = 0; const check = (t, ok, x) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t + (ok ? '' : ' -> ' + JSON.stringify(x))); };
  const page = async w => { const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 850 } }); ctx.setDefaultTimeout(6000); await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB })); await ctx.route('**youtube**', r => r.abort());
    await ctx.addInitScript(T => { const R = Date.now(), now = Date.now.bind(Date); Date.now = () => T + (now() - R); }, Date.parse('2027-01-02T13:00:00+01:00'));
    const p = await ctx.newPage(); p.on('pageerror', e => check('no script error', false, e.message)); await p.goto('http://localhost:8765/efm2/index.html#/'); await p.waitForTimeout(1200); return p; };
  const go = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(600); await p.waitForFunction(() => !document.querySelector('#app .ld')); };
  // what a person sees: the text beside the field, its colour mark, the cursor, and that it fits on the screen
  const see = (p, f, e) => p.evaluate(([f, e]) => { const i = document.querySelector(f), m = document.querySelector(e), r = m.getBoundingClientRect(); return { t: m.textContent.trim(), inv: i.getAttribute('aria-invalid'), foc: document.activeElement === i, by: (i.getAttribute('aria-describedby') || '') === m.id, vis: r.height > 10 && r.left >= 0 && r.right <= innerWidth }; }, [f, e]);
  const said = (x, re) => re.test(x.t) && x.inv === 'true' && x.foc && x.by && x.vis;
  await Promise.all([390, 1280].map(async w => {
    const p = await page(w), T = t => w + ': ' + t; let x;
    // a card of my own
    await go(p, '#/s3/anat3/neuro/summary/N4'); await p.click('[data-add]'); await p.click('.myc-f [type=submit]');
    x = await see(p, '.myc-f [name=f]', '#myc-e1'); check(T('card, both empty: the front is named'), said(x, /front is empty/), x);
    check(T('card: the back is named too'), /back is empty/.test(await p.textContent('#myc-e2')));
    await p.fill('.myc-f [name=f]', 'What is the pons?'); check(T('card: the message goes away'), await p.textContent('#myc-e1') === '');
    await p.click('.myc-f [type=submit]'); x = await see(p, '.myc-f [name=a]', '#myc-e2'); check(T('card: only the back is missing'), said(x, /back is empty/), x);
    await p.fill('.myc-f [name=a]', 'Part of the brainstem'); await p.click('.myc-f [type=submit]'); check(T('card: saved'), /What is the pons/.test(await p.textContent('.myc-l')));
    // the CC mark
    await go(p, '#/mark/anat3'); const cc = '[data-cc=anat3]', er = '[data-ccr=anat3]'; await p.focus(cc);
    for (const [v, re] of [['25', /25 is above 20/], ['abc', /“abc” is not a number/], ['-2', /below 0/]]) { await p.fill(cc, v); x = await see(p, cc, er); check(T('CC mark ' + v), said(x, re), x); }
    await p.fill(cc, '13,5'); x = await see(p, cc, er); check(T('CC mark 13,5 is taken'), x.inv === 'false' && !/above|number/.test(x.t), x);
    // a task of my own in the calendar
    await go(p, '#/cal'); const mk = p.locator('#app .btn.go').first(); if (!await p.locator('#caltx').count()) { await mk.click(); await p.waitForTimeout(600); }
    await p.click('#caladd [type=submit]'); x = await see(p, '#caltx', '#caler'); check(T('task without a name'), said(x, /no name/), x);
    await p.fill('#caltx', 'TD 3'); check(T('task: the message goes away'), await p.textContent('#caler') === ''); await p.click('#caladd [type=submit]'); check(T('task: added'), /TD 3/.test(await p.textContent('#app')));
    // report a mistake
    await go(p, '#/s3/anat3/neuro/exam'); await p.click('[data-go=practice]'); await p.waitForTimeout(500); await p.click('[data-flag]'); await p.click('.fl-d [type=submit]');
    check(T('report: nothing picked'), /Nothing is picked/.test(await p.textContent('#fl-e'))); await p.check('.fl-r input[value="4"]'); check(T('report: the message goes away'), await p.textContent('#fl-e') === '');
    await p.click('.fl-d [type=submit]'); x = await see(p, '#fl-x', '#fl-e'); check(T('report: something else, no words'), said(x, /write in the box/), x);
    await p.fill('#fl-x', 'wrong slide'); await p.click('.fl-d [type=submit]'); await p.waitForTimeout(300); check(T('report: sent'), await p.locator('.fl-d').count() === 0);
    // the private code
    if (w < 761) { await go(p, '#/'); await p.click('#sidebtn'); } await p.waitForTimeout(300); if (!await p.locator('#deskbtn').count()) await p.click('[data-fly=tools]'); await p.click('#deskbtn'); await p.click('#deskform [type=submit]');
    await p.waitForTimeout(200); x = await see(p, '#deskcode', '#deskerr'); check(T('code: empty'), said(x, /box is empty/), x);
    await p.fill('#deskcode', 'hello'); await p.click('#deskform [type=submit]'); await p.waitForTimeout(200); x = await see(p, '#deskcode', '#deskerr'); check(T('code: not the right one'), said(x, /not the right one/), x);
    if (w < 761) await p.keyboard.press('Escape');
    // no chapter ticked, a search with no result
    await go(p, '#/s3/anat3/neuro/exam'); await p.click('[data-none]'); await p.waitForTimeout(300); check(T('no chapter ticked'), /No chapter is ticked/.test(await p.textContent('.nomatch')));
    await go(p, '#/'); await p.fill('#hmq', 'zzzz'); check(T('search: nothing found, says what to try'), /Try one word/.test(await p.textContent('#hmr')));
  }));
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });
