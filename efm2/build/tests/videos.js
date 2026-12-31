// Video lessons (videos.js): the Video part of a summary, and the video panel next to the questions,
// on phone, iPad (upright and sideways) and PC: the player opens, it stays the same frame from one question
// to the next (the lesson goes on), Slides / Video tabs switch without losing it, parts switch, the sheet stays above the bottom buttons.
// YouTube itself is stubbed here: the test checks the page, not the video.
// Run: python3 -m http.server 8765 from the repo root, then: node videos.js [screenshot folder]  (needs playwright)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8765/efm2/index.html';
const STUB = `let cb, cur = null; window.EFM2Account = { init(c, f) { cb = f; setTimeout(() => f(cur), 10); },
  signIn() { cur = { uid: 'U', name: 'U', email: 'u@example.com' }; cb(cur); return Promise.resolve(); }, signOut() { cur = null; cb(null); return Promise.resolve(); },
  load() { return Promise.resolve(null); }, save() { return Promise.resolve(); } };`;
const results = []; const check = (n, ok, i) => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + n, i == null ? '' : i); };
const shots = process.argv[2];
const CLIPS = {}; for (const l of require('fs').readFileSync(__dirname + '/../videos/clips.tsv', 'utf8').split('\n')) if (l && l[0] !== '#') { const m = l.split('-')[0]; CLIPS[m] = (CLIPS[m] || 0) + 1; }   // short videos of each subject
(async () => {
  const b = await chromium.launch();
  const devs = [['iPhone', devices['iPhone 13'], true], ['iPad', devices['iPad (gen 7)'], true], ['iPad sideways', devices['iPad (gen 7) landscape'], false], ['PC', { viewport: { width: 1440, height: 900 } }, false]];
  for (const [n, dev, sheet] of devs) {
    const ctx = await b.newContext({ serviceWorkers: 'block', ...({ ...dev, deviceScaleFactor: 1 }) }); const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.EFM2_FIREBASE={apiKey:"x"};' }));
    await p.route('**/vendor/account.js*', r => r.fulfill({ contentType: 'text/javascript', body: STUB }));
    await p.route('**fonts.g**', r => r.abort());
    await p.route('**youtube**', r => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0;background:#222;color:#fff;font:20px sans-serif;display:grid;place-items:center;height:100vh">YouTube video</body>' }));
    await p.goto(URL); await p.waitForTimeout(400); await p.click('#gsign'); await p.waitForTimeout(500);
    // our short video of the chapter (clips/): in the summary of each part, next to the questions; no YouTube there
    await p.goto(URL + '#/s3/anat3/neuro/summary/N2b'); await p.waitForTimeout(900);
    const clip = await p.evaluate(() => { const v = document.querySelector('#w #vview video'); return v ? { src: v.getAttribute('src'), poster: v.getAttribute('poster'), yt: !!document.querySelector('#w iframe'), w: v.getBoundingClientRect().width } : null; });
    check(n + ': short video in the summary, no YouTube', !!clip && /^clips\/anat3-neuro-N2\.mp4\?v=/.test(clip.src) && !clip.yt && clip.w > 250, clip && clip.src);
    check(n + ': the short video loads and moves', await p.evaluate(async () => { const v = document.querySelector('#w video'); v.muted = true; if (!v.canPlayType('video/mp4; codecs="avc1.64002a"')) return (await fetch(v.src, { headers: { Range: 'bytes=0-99' } })).ok && (await fetch(v.poster)).ok; await v.play(); await new Promise(r => setTimeout(r, 900)); return v.currentTime > .2 && v.videoWidth === 1280; }));
    // it opens the chapter: first part, on the first screen, with a big play button that works
    await p.goto(URL + '#/s3/anat3/neuro/summary/N9'); await p.waitForFunction(() => /anat3-neuro-N9/.test((document.querySelector('#w video') || {}).src)); await p.waitForTimeout(300);
    const top = await p.evaluate(() => { const v = document.querySelector('#w .vframe').getBoundingClientRect(); return { first: document.querySelector('.part').id, nav: document.querySelector('.snav a').textContent, y: Math.round(v.top + 60), h: innerHeight }; });
    check(n + ': the video opens the chapter, on the first screen', top.first === 'w' && /Video/.test(top.nav) && top.y < top.h, JSON.stringify(top));
    if (shots) await p.screenshot({ path: `${shots}/cliptop-${n.replace(/ /g, '_')}.png` });
    await p.click('#w .vgo'); await p.waitForTimeout(1200);
    check(n + ': the big button plays and goes away', await p.evaluate(() => { const v = document.querySelector('#w video'); return (!v.paused || !v.canPlayType('video/mp4; codecs="avc1.64002a"')) && document.querySelector('#w .vgo').hidden; }));
    // a video being watched is not stopped when the page is drawn again (a new theme, the progress of another device)
    await p.evaluate(() => { document.querySelector('#w video').dataset.mark = 'same'; dispatchEvent(new HashChangeEvent('hashchange')); }); await p.waitForTimeout(300);
    check(n + ': the video goes on when the page is drawn again', await p.evaluate(() => document.querySelector('#w video').dataset.mark === 'same'));
    // the door of the chapter, and the page with all the videos
    await p.goto(URL + '#/s3/anat3/neuro'); await p.waitForTimeout(500); await p.click('[data-cho=N9]');
    check(n + ': a Video button on the chapter', await p.getAttribute('#chd a.vd', 'href') === '#/videos/anat3/neuro/N9');
    await p.goto(URL + '#/s3/bioc/bc'); await p.waitForTimeout(700); await p.click('[data-cho=C6]');
    check(n + ': no Video button where there is no short video', !(await p.$('#chd a.vd')));
    await p.goto(URL + '#/s3/anat3'); await p.waitForTimeout(500); await p.click('.tl.vdk'); await p.waitForTimeout(600);
    const pg = await p.evaluate(() => ({ n: document.querySelectorAll('.vc').length, u: new Set([...document.querySelectorAll('.vc img')].map(x => x.getAttribute('src'))).size, over: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    check(n + ': one page with the 30 videos', pg.n === 30 && pg.u === 30 && pg.over <= 0, JSON.stringify(pg));
    if (shots) await p.screenshot({ path: `${shots}/vids-${n.replace(/ /g, '_')}.png` });
    await p.click('.vc[href="#/videos/anat3/ent/E6"]'); await p.waitForTimeout(1200);
    check(n + ': a tap on a picture opens its video on top, playing', await p.evaluate(() => { const v = document.querySelector('#vbig video'); return /anat3-ent-E6/.test(v.src) && scrollY === 0 && (!v.paused || !v.canPlayType('video/mp4; codecs="avc1.64002a"')) && document.querySelectorAll('.vc.on').length === 1; }));
    check(n + ': then the course, the questions, the next video', JSON.stringify(await p.$$eval('.vlk a', l => l.map(a => a.getAttribute('href')))) === JSON.stringify(['#/s3/anat3/ent/summary/E6', '#/s3/anat3/ent/exam/E6', '#/videos/anat3/ent/E7']), JSON.stringify(await p.$$eval('.vlk a', l => l.map(a => a.getAttribute('href')))));
    if (shots) await p.screenshot({ path: `${shots}/vid1-${n.replace(/ /g, '_')}.png` });
    // a chapter named by a letter (Vital Functions A) has one video for its parts A1 ... A6; First Aid has one per chapter
    for (const [mod, want] of Object.entries(CLIPS)) {
      await p.goto(URL + '#/videos/' + mod); await p.waitForTimeout(600);
      const g = await p.evaluate(() => ({ n: document.querySelectorAll('.vc').length, over: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
      check(n + ': the ' + want + ' videos of ' + mod, g.n === want && g.over <= 0, JSON.stringify(g));
      if (shots) await p.screenshot({ path: `${shots}/vid-${mod}-${n.replace(/ /g, '_')}.png` });
    }
    await p.goto(URL + '#/s3/vf/vf/summary/A3'); await p.waitForFunction(() => /vf-vf-A\.mp4/.test((document.querySelector('#w video') || {}).src), null, { timeout: 5000 }).catch(() => {});
    check(n + ': the video of chapter A on its part A3', /^clips\/vf-vf-A\.mp4\?v=/.test(await p.getAttribute('#w video', 'src') || ''));
    await p.goto(URL + '#/s3/anat3/neuro/summary/N2b'); await p.waitForFunction(() => /anat3-neuro-N2/.test((document.querySelector('#w video') || {}).src));
    if (shots) { await p.evaluate(() => document.getElementById('w').scrollIntoView()); await p.waitForTimeout(200); await p.screenshot({ path: `${shots}/clip-${n.replace(/ /g, '_')}.png` }); }
    await p.goto(URL + '#/s3/anat3/neuro/exam/N1'); await p.waitForTimeout(600);
    await p.click('[data-go=practice]'); await p.waitForTimeout(600); await p.click('[data-vid]'); await p.waitForTimeout(400);
    check(n + ': short video next to the questions', /^clips\/anat3-neuro-N1\.mp4/.test(await p.getAttribute('#course .vframe video', 'src') || ''));
    if (shots) await p.screenshot({ path: `${shots}/clipq-${n.replace(/ /g, '_')}.png` });
    await p.click('#course [data-close]'); await p.waitForTimeout(200);
    // our YouTube channel: under the player of a chapter, next to the questions, and on the Videos page
    const YT = 'https://www.youtube.com/@EFMMedecine', yt = s => p.evaluate(s => { const a = document.querySelector(s); return a ? [a.href, a.target, a.offsetHeight > 0].join() : ''; }, s);
    await p.goto(URL + '#/s3/anat3/neuro/exam/N1'); await p.waitForTimeout(600); await p.click('[data-go=practice]'); await p.waitForTimeout(600); await p.click('[data-vid]'); await p.waitForTimeout(400);
    check(n + ': channel link next to the questions', await yt('#course .ytl a') === YT + ',_blank,true');
    const cut = await p.evaluate(() => { const c = document.querySelector('#course').getBoundingClientRect(), l = document.querySelector('#course .ytl').getBoundingClientRect(); return Math.round(l.bottom - c.bottom); });
    check(n + ': channel line inside the panel', cut <= 0, cut);
    if (shots) await p.screenshot({ path: `${shots}/ytq-${n.replace(/ /g, '_')}.png` });
    await p.click('#course [data-close]'); await p.waitForTimeout(200);
    await p.goto(URL + '#/s3/anat3/neuro/summary/N1'); await p.waitForSelector('#w .ytl a');
    check(n + ': channel link in the chapter', await yt('#w .ytl a') === YT + ',_blank,true');
    await p.goto(URL + '#/videos/anat3'); await p.waitForSelector('.ytc');
    check(n + ': channel card on the Videos page', await yt('.ytc') === YT + ',_blank,true');
    check(n + ': the Videos page is not wider than the screen', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (shots) await p.screenshot({ path: `${shots}/ytp-${n.replace(/ /g, '_')}.png` });
    await p.goto(URL + '#/videos/anat3/neuro/N1'); await p.waitForTimeout(500);
    if (shots) await p.screenshot({ path: `${shots}/yt1-${n.replace(/ /g, '_')}.png` });
    // a chapter with YouTube lessons in several parts
    await p.goto(URL + '#/s3/bioc/bc/summary/C6'); await p.waitForTimeout(900);
    check(n + ': summary has a Video part', await p.isVisible('#w #vview iframe'));
    check(n + ': 2 parts for the lipids', (await p.$$('#w .vpart')).length === 2);
    const src0 = await p.getAttribute('#w iframe', 'src');
    await p.click('#w .vpart[data-vk="1"]'); await p.waitForTimeout(200);
    const src1 = await p.getAttribute('#w iframe', 'src');
    check(n + ': part 2 loads another video', src1 !== src0 && /youtube-nocookie\.com\/embed\/gE9cIQ9vz0k/.test(src1), src1);
    if (shots) { await p.evaluate(() => document.getElementById('w').scrollIntoView()); await p.waitForTimeout(200); await p.screenshot({ path: `${shots}/sum-${n.replace(/ /g, '_')}.png` }); }
    // questions: the Video button
    await p.goto(URL + '#/s3/bioc/bc/exam/C6'); await p.waitForTimeout(600);
    await p.click('[data-go=practice]'); await p.waitForTimeout(600);
    check(n + ': Video button on the question', await p.isVisible('[data-vid]'));
    await p.click('[data-vid]'); await p.waitForTimeout(500);
    check(n + ': video panel opens', await p.isVisible('#course .vframe iframe'));
    const geo = await p.evaluate(() => { const c = document.getElementById('course').getBoundingClientRect(), nv = document.querySelector('.nav .in').getBoundingClientRect(); return { cb: c.bottom, nt: nv.top, w: c.width, h: c.height }; });
    if (sheet) check(n + ': sheet above the bottom buttons', geo.cb <= geo.nt + 1, JSON.stringify(geo));
    else check(n + ': video on the side', geo.w < 800, JSON.stringify(geo));
    if (shots) await p.screenshot({ path: `${shots}/q-${n.replace(/ /g, '_')}.png` });
    await p.evaluate(() => { document.getElementById('course').querySelector('iframe').dataset.mark = 'same'; });
    await p.evaluate(() => document.querySelectorAll('.opt')[0].click()); await p.waitForTimeout(150);
    await p.evaluate(() => document.querySelector('[data-check]').click()); await p.waitForTimeout(250);
    await p.evaluate(() => document.querySelector('[data-next]').click()); await p.waitForTimeout(500);
    check(n + ': same player on the next question', await p.evaluate(() => { const f = document.querySelector('#course iframe'); return !!(f && f.dataset.mark === 'same'); }));
    check(n + ': Video button still on', await p.evaluate(() => document.querySelector('[data-vid]').classList.contains('on')));
    // tabs: Slides then back to Video, the player is kept
    if (await p.$('#course [data-pane=s]')) {
      await p.click('#course [data-pane=s]'); await p.waitForTimeout(500);
      check(n + ': Slides tab shows the slides', await p.isVisible('#course .sv-stage') && !(await p.isVisible('#course .vframe')));
      check(n + ': Course button on', await p.evaluate(() => document.querySelector('[data-course]').classList.contains('on')));
      await p.click('#course [data-pane=v]'); await p.waitForTimeout(300);
      check(n + ': Video tab keeps the player', await p.evaluate(() => { const f = document.querySelector('#course iframe'); return !!(f && f.dataset.mark === 'same'); }) && await p.isVisible('#course .vframe'));
    } else check(n + ': Slides/Video tabs', false, 'no tabs');
    await p.click('#course [data-close]'); await p.waitForTimeout(300);
    check(n + ': close removes the panel', !(await p.$('#course')) && !(await p.evaluate(() => document.querySelector('[data-vid]').classList.contains('on'))));
    // History and Art of Medicine have our own videos; a chapter that is not on the final keeps its YouTube lesson
    for (const [r, vid] of [['hist/his/summary/H7', 'clips/hist-his-H7.mp4'], ['hist/art/summary/A2', 'clips/hist-art-A2.mp4'], ['bioc/bc/summary/C9', 'EBf97p7AeZc']]) {
      await p.goto(URL + '#/s3/' + r); await p.waitForTimeout(900);
      check(n + ': video in ' + r, (await p.evaluate(() => (document.querySelector('#w iframe, #w video') || { getAttribute: () => '' }).getAttribute('src'))).includes(vid));
    }
    // a chapter without a video has no Video button
    await p.goto(URL + '#/s3/sem1/car/exam/CX'); await p.waitForTimeout(600);
    const st = await p.$('[data-go=practice]:not([disabled])');
    if (st) { await st.click(); await p.waitForTimeout(500); check(n + ': no Video button without a video', !(await p.$('[data-vid]'))); }
    check(n + ': no page error', errs.length === 0, errs.join('; '));
    await ctx.close();
  }
  await b.close();
  console.log(results.every(Boolean) ? 'ALL PASS' : 'SOME FAIL');
})();
