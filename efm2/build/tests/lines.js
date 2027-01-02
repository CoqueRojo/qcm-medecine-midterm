// SAM, 2 Jan 2027: a button has one line, a text of the interface two lines at most, and nothing has to be scrolled sideways.
// Left out: the content of the courses (summaries, questions, answers, tables, traps, signs, sheets, history of the changes).
// Run: python3 -m http.server 8765 from the repo root, then: node lines.js [page...]   (needs playwright and fonts.googleapis.com)
const { chromium } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html';
const STUB = `let cb;window.EFM2Account={init(c,f){cb=f;setTimeout(()=>f({uid:'U1',name:'Test Person',email:'t@x.com'}),10)},signIn(){return Promise.resolve()},signOut(){return Promise.resolve()},load(){return Promise.resolve(null)},save(){return Promise.resolve()}};`;
const WIDTHS = [360, 390, 768, 1024, 1366];
const ALL = ['#/', '#/s3', '#/s3/anat3', '#/s3/vf', '#/s3/phy2', '#/s3/sem1', '#/s3/bioc', '#/s3/hist', '#/s3/anat3/neuro', '#/s3/sem1/end', '#/s3/anat3/neuro/exam/N1', '#/s3/anat3/neuro/exam', '#/s3/anat3/neuro/practice', '#/s3/anat3/neuro/cases', '#/s3/bioc/bc/td', '#/s3/phy2/ren/summary', '#/s3/phy2/ren/summary/R1', '#/s3/anat3/neuro/summary/N4', '#/radar', '#/patient', '#/patient/copd', '#/cal', '#/duel', '#/final', '#/final/sem1', '#/final/anat3', '#/mt/anat3-final-mx', '#/mock', '#/mock/anat3', '#/videos', '#/videos/anat3/neuro/N1', '#/quick', '#/pass/anat3/neuro', '#/weak', '#/mix', '#/mix/anat3/neuro/N4', '#/signs', '#/signs/sem1', '#/guide', '#/guide/anat3', '#/traps', '#/traps/anat3', '#/photos', '#/lab', '#/cards', '#/fav', '#/need', '#/need/sem1', '#/sheet/bioc', '#/eve', '#/eve/anat3', '#/dates', '#/tools', '#/stats'];
const PAGES = process.argv.length > 2 ? process.argv.slice(2) : ALL;
const scan = () => {
  const BTN = '.btn,.lk,.evbtn,.gbtn,.mini,.chip,.seg button,.tabs button,.snav a,.tl-row b,.tl b,.pt-d a,.rail>*,.tabbar a,.tools button,summary>b,.go,.dpc-c,.vpart,.hc,.hd-d a>span,.st-a a>span,.drs b,.sw-b,.pass,:is(.cf-subs,.qf-subs,.lbx-subs,.vp-subs) a';
  const COURSE = '.sum .sec,#s,#u,.stem,.opt,.opts,.expl,.case,.cf-t,.tp-c,.tp-k,.ks-c,.ks-all,.evv,.kvs,.chain,.hot,.memo,.trap,.pic,.fcard,.fcardx,.stp,.cya,.radm .t,.tl-new,.vp-l,.vp-q,.dpc,.gd-s,.ev-ch,.tdcase,.es-l,.mo-q,figcaption,dialog,.prof,.in3,table,.fpart,.what,.small,.sum p:not(.lead,.subt,.src),.gd,.tp-l,.tp-note,.vp-open,.login';
  const out = [], vw = document.documentElement.clientWidth, rg = document.createRange(), name = e => (e.tagName.toLowerCase() + '.' + (e.className && e.className.baseVal === undefined ? e.className : '').toString().split(' ')[0]);
  const lines = e => { rg.selectNodeContents(e); const t = [], low = (e.nodeType === 3 ? e.parentElement : e).getBoundingClientRect().bottom + 3; for (const r of rg.getClientRects()) if (r.width > 1 && r.height > 6 && r.bottom < low && !t.some(y => Math.abs(y - r.bottom) < 9)) t.push(r.bottom); return t.length; };
  if (document.documentElement.scrollWidth > vw + 1) out.push('WIDE the page is wider than the screen');
  const seen = e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('.vh,#boot,script,style');
  for (const e of document.querySelectorAll('#app *')) { const s = getComputedStyle(e); if (/auto|scroll/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 2 && seen(e)) out.push('SCROLL ' + name(e)); }
  for (const e of document.querySelectorAll(BTN)) if (seen(e) && !e.closest('.opts')) { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n; n = w.nextNode();) if (n.data.trim()) { const k = lines(n); if (k > 1) { out.push(`BUTTON ${name(e)} "${n.data.trim().slice(0, 50)}"`); break; } } }
  for (const e of document.querySelectorAll('#app :is(h1,h2,h3,p,li,b,small,span,button,a,label,summary)')) {
    if (!seen(e) || e.closest(COURSE) || [...e.children].some(c => getComputedStyle(c).display !== 'inline') || getComputedStyle(e).display === 'inline') continue;
    const k = lines(e); if (k > 2) out.push(`${k} LINES ${name(e.parentElement)}>${name(e)} "${e.textContent.trim().slice(0, 70)}"`);
  }
  return [...new Set(out)];
};
(async () => {
  const b = await chromium.launch(), todo = PAGES.slice(), found = {}; let bad = 0;
  await Promise.all([0, 1, 2, 3].map(async () => {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 850 } });
    await ctx.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await ctx.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB })); await ctx.route('**youtube**', r => r.abort());
    await ctx.addInitScript(T => { const R = Date.now(), now = Date.now.bind(Date); Date.now = () => T + (now() - R); }, Date.parse('2027-01-02T12:00:00+01:00'));
    const p = await ctx.newPage(); await p.goto(URL + '#/'); await p.waitForTimeout(1200); await p.evaluate(() => document.fonts.ready);
    for (let h; h = todo.shift();) {
      await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(450); await p.waitForFunction(() => !document.querySelector('#app .ld'));
      for (const w of WIDTHS) { await p.setViewportSize({ width: w, height: 850 }); await p.waitForTimeout(60); for (const l of await p.evaluate(scan)) { const k = l.replace(/^\d+ (?=LINES)/, ''); ((found[h] = found[h] || {})[k] = found[h][k] || []).push(w); } }
    }
  }));
  for (const h of PAGES) { const l = Object.entries(found[h] || {}); if (l.length) bad++; console.log((l.length ? 'FAIL ' : 'PASS ') + h); l.forEach(([k, w]) => console.log('     ' + w.join(',') + '  ' + k)); }
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
