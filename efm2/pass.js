/* EFM2 · "Next pass" (#/pass/<module>/<part>[/<chapter>[+<chapter>…]]), asked by SAM on 26 Dec 2026: "every time I train, for the 1st, the
   2nd or the 3rd pass, the questions change, so that I really go through the whole chapter".
   A pass = 10 to 40 questions of a chapter, prof and AI together:
   - what was missed comes back first (a third of the pass at most, while there are new questions; not in the 3 hours after the miss);
   - then questions never seen, taken all along the lecture (the unseen ones are put in the order of the slides and cut in slices: one per
     slice), so that each pass goes from the first slide to the last;
   - when everything was seen: the answers that fade, the oldest first.
   The mix of questions with 1, 2 or 3 right options is the one of the prof's real papers (`r` of finals.js).
   Progress: S.ps["<module>-<chapter>"] = { n: passes finished, t: when }. A pass counts once 8 questions out of 10 are answered; it also ticks
   the chapter's 2nd, 3rd or 4th pass of the calendar (calDone in app.js). The size chosen stays on the device.
   app.js calls EFM2PASS.init() with its helpers. Test: build/tests/pass.js */
window.EFM2PASS = (() => {
  let X = null;
  const $ = s => document.querySelector(s), NS = [10, 20, 30, 40], HOUR = 36e5, KEY = 'efm2-pass';
  const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const size = () => { let n = 0; try { n = +localStorage.getItem(KEY); } catch (e) { } return NS.includes(n) ? n : 20; };
  const part = (mid, sid) => (X.FIN.CFG[mid] || []).find(p => p.subs.includes(sid));

  // the questions a pass can ask: prof questions and AI questions of these chapters; no TD (they go together), no mock paper
  function bank(mid, sid, chs) {
    const m = X.DATA[mid]; if (!m) return [];
    return m.q.filter(q => q.cat !== 'other').concat(m.gq || [], m.cq || []).filter(q => q.sub === sid && chs.includes(q.ch) && q.a.length && q.a.length < q.o.length);
  }
  const rec = q => { const r = X.S().q[q.id]; return r && r.a ? r : null; };
  const missed = r => !!r && !r.l;
  function count(qs) {
    const c = { n: qs.length, seen: 0, miss: 0 };
    for (const q of qs) { const r = rec(q); if (r) { c.seen++; if (missed(r)) c.miss++; } }
    return c;
  }
  // the first slide of a question: its place in the lecture
  function slideOf(q) {
    const p = q.img && q.img.sls && q.img.sls[0] && /(\d+)\.\w+$/.exec(q.img.sls[0].p); if (p) return +p[1];
    const e = /\bslides?\s+(\d+)/i.exec((q.e || '') + ' ' + (q.src || []).join(' ')); return e ? +e[1] : null;
  }

  /* One pass. qs: the bank. n: questions wanted. r: [% with 1, 2, 3 right options] of the prof. Returns the ids, mixed. */
  function pick(qs, n, r, now) {
    now = now || Date.now(); n = Math.min(n, qs.length);
    const want = (r || [34, 33, 33]).map(x => x * n / 100), out = [], got = new Set();
    // the questions of one patient case stay together
    const units = [], by = {};
    for (const q of qs) { const k = q.case ? q.ch + q.case : q.id; if (!by[k]) units.push(by[k] = { l: [], cas: !!q.case }); by[k].l.push(q); }
    const state = u => { const rs = u.l.map(rec); return rs.some(x => missed(x)) ? 'miss' : rs.some(x => !x) ? 'new' : 'known'; };
    const last = u => Math.max(...u.l.map(q => (rec(q) || {}).t || 0));
    let cases = 0; const maxCases = Math.max(1, Math.round(n / 10));
    const twin = u => u.l.some(q => out.some(o => !(o.case && o.case === q.case) && o.sub === q.sub && X.FIN.twin(o, q)));
    const add = u => { if (got.has(u) || out.length + u.l.length > n) return false; got.add(u); if (u.cas) cases++; for (const q of u.l) { out.push(q); want[Math.min(3, q.a.length) - 1]--; } return true; };
    const ok = u => !got.has(u) && (!u.cas || cases < maxCases) && !twin(u);
    // how much a new question is wanted: the prof's mix of right options first, then the prof's own questions, then chance
    const score = u => (want[Math.min(3, u.l[0].a.length) - 1] > .3 ? 1.5 : 0) + (X.FIN.isProf(u.l[0]) ? .45 : 0) + Math.random();

    const miss = units.filter(u => state(u) === 'miss').sort((a, b) => last(a) - last(b)), cold = miss.filter(u => now - last(u) > 3 * HOUR);
    const fresh = units.filter(u => state(u) === 'new'), nFresh = fresh.reduce((t, u) => t + u.l.length, 0);
    const room = Math.max(Math.floor(n * .3), n - nFresh);
    for (const u of cold) { if (out.length >= room) break; if (!u.cas || cases < maxCases) add(u); }
    // never seen: chapter by chapter, the same number from each, all along its slides
    const chs = mix([...new Set(fresh.map(u => u.l[0].ch))]), quota = {}, cap = {};
    for (const c of chs) { quota[c] = 0; cap[c] = fresh.filter(u => u.l[0].ch === c).reduce((t, u) => t + u.l.length, 0); }
    for (let left = n - out.length, go = true; left > 0 && go;) { go = false; for (const c of chs) if (left > 0 && quota[c] < cap[c]) { quota[c]++; left--; go = true; } }
    for (const c of chs) {
      const l = fresh.filter(u => u.l[0].ch === c), at = new Map(), k = quota[c]; if (!k) continue;
      const top = Math.max(1, ...l.map(u => slideOf(u.l[0]) || 0));
      l.forEach(u => at.set(u, slideOf(u.l[0]) || Math.random() * top)); l.sort((a, b) => at.get(a) - at.get(b));
      const cuts = mix([...Array(k).keys()]), had = out.length;
      for (const s of cuts) {
        if (out.length - had >= k) break;
        const slice = l.slice(Math.floor(s * l.length / k), Math.max(Math.floor(s * l.length / k) + 1, Math.floor((s + 1) * l.length / k))).filter(ok).map(u => [score(u), u]).sort((a, b) => b[0] - a[0]);
        if (slice.length) add(slice[0][1]);
      }
      for (const u of l.filter(ok).map(u => [score(u), u]).sort((a, b) => b[0] - a[0]).map(x => x[1])) { if (out.length - had >= k) break; if (ok(u)) add(u); }
    }
    // still room: the new ones left (too close to another one, or a case too many), what was just missed, then what fades, the oldest first
    const fade = units.filter(u => state(u) === 'known').sort((a, b) => X.strength(rec(a.l[0]), now) - X.strength(rec(b.l[0]), now) || last(a) - last(b));
    for (const u of [...fade.filter(u => now - last(u) > 20 * HOUR && X.isDue(rec(u.l[0]), now)), ...mix(fresh), ...fade.filter(u => now - last(u) > 3 * HOUR), ...miss, ...fade]) { if (out.length >= n) break; add(u); }
    const g = []; for (const u of mix([...got])) g.push(...u.l.map(q => q.id));
    return g;
  }

  /* ---------- passes finished ---------- */
  const doneN = (mid, chs) => { const P = X.S().ps || {}; return chs.length ? Math.min(...chs.map(c => (P[mid + '-' + c] || {}).n || 0)) : 0; };
  const doneAt = (mid, c) => ((X.S().ps || {})[mid + '-' + c] || {}).t || 0;
  // called after each answer: the pass counts once 8 questions out of 10 are answered
  function answered(sess) {
    const p = sess && sess.ps; if (!p || p.d || sess.rv) return;
    if (sess.ids.filter(id => sess.chk[id]).length < Math.ceil(.8 * sess.ids.length)) return;
    p.d = 1; const P = X.S().ps = X.S().ps || {};
    for (const c of p.c) { const k = sess.mod + '-' + c; P[k] = { n: ((P[k] || {}).n || 0) + 1, t: Date.now() }; }
  }

  const link = (mid, sid, chs) => `#/pass/${mid}/${sid}${chs && chs.length ? '/' + chs.map(encodeURIComponent).join('+') : ''}`;
  const ORD = ['1st', '2nd', '3rd'], nth = n => ORD[n - 1] || n + 'th';
  const say = r => { const on = r.map((x, i) => [x, i + 1]).filter(x => x[0] >= 15).sort((a, b) => b[0] - a[0]).map(x => x[1]); return on.length === 1 ? (on[0] === 1 ? 'one right option' : on[0] + ' right options') : on.slice().sort().join(on.length === 2 ? ' or ' : ', ').replace(/, (\d)$/, ' or $1') + ' right options, most often ' + on[0]; };

  function view(mid, sid, chp) {
    const m = X.DATA[mid], s = m && m.subs.find(x => x.id === sid); if (!s) return X.home();
    const all = m.chapters.filter(c => c.sub === sid && !(X.skip(mid)).includes(c.id));
    const ask = (chp || '').split('+').filter(Boolean), chs = ask.length ? m.chapters.filter(c => c.sub === sid && ask.includes(c.id)) : all;
    if (!chs.length) return X.home();
    const ids = chs.map(c => c.id), mm = X.modMeta(mid), qs = bank(mid, sid, ids), c = count(qs), base = X.subLink(mid, sid), p = part(mid, sid), one = chs.length === 1;
    X.setNav('home'); X.crumbs((m.subs.length > 1 ? [X.C_S3, [mm.title, '#/s3/' + mid], [s.title, base]] : [X.C_S3, [s.title, base]]).concat([['Next pass', link(mid, sid, ask.length ? ids : null)]]));
    const back = link(mid, sid, ask.length ? ids : null), k = doneN(mid, ids) + 1, who = one ? chs[0].id + ' ' + chs[0].t : ask.length ? ids.join(' + ') : 'every chapter';
    const draw = () => {
      const n = Math.min(size(), qs.length), un = c.n - c.seen, sess = X.sess(), live = sess && !sess.done && sess.ps && sess.back === back;
      const nMiss = Math.min(c.miss, Math.max(Math.floor(n * .3), n - un)), nNew = Math.min(un, n - nMiss), nOld = Math.max(0, n - nMiss - nNew);
      const w = x => (c.n ? 100 * x / c.n : 0).toFixed(1);
      $('#app').innerHTML = `<header class="phead sub" style="--mc:${X.tc(s.color)}"><p class="when">${X.esc(s.title)} · ${X.esc(who)}</p><h1>${ask.length ? nth(k) + ' pass' : 'New questions'}</h1><p>The questions change at each pass, from the first slide to the last. What you missed comes back.</p></header>
        ${qs.length ? `<section class="ps-go" style="--cc:${X.tc(s.color)}">
          <div class="ps-c"><p><b>${c.seen}</b> of ${many(c.n, 'question')} seen</p>
            <span class="ps-b" role="img" aria-label="${c.seen - c.miss} right, ${c.miss} missed, ${un} never seen"><i class="ok" style="width:${w(c.seen - c.miss)}%"></i><i class="ko" style="width:${w(c.miss)}%"></i></span>
            <ul class="ps-k"><li class="ok">${c.seen - c.miss} right</li><li class="ko">${c.miss} missed</li><li>${un} never seen</li></ul></div>
          <div class="ps-o"><div class="ps-set"><span id="ps-n">Questions</span><div class="seg" role="group" aria-labelledby="ps-n">${NS.map(x => `<button type="button" data-n="${x}" class="${x === size() ? 'on' : ''}" aria-pressed="${x === size()}">${x}</button>`).join('')}</div></div>
            <p class="ps-w">In this pass: ${[nNew && nNew + ' new', nMiss && nMiss + ' missed before', nOld && nOld + ' to keep in memory'].filter(Boolean).join(', ')}.</p></div>
          <div class="ps-a">${live ? `<a class="btn go" href="#/q">Continue <span class="small">${sess.i + 1}/${sess.ids.length}</span></a>` : ''}<button class="btn${live ? '' : ' go'}" type="button" id="psgo">${live ? 'Start another pass' : `Start · ${many(n, 'question')}`}</button></div>
          ${p ? `<p class="ps-r">Written and mixed like the papers of ${X.esc(p.by)}: ${say(p.r)}.</p>` : ''}</section>
        <p class="ps-l"><a href="${base}/exam${one ? '/' + encodeURIComponent(ids[0]) : ''}">Only the prof questions</a><a href="${base}/practice${one ? '/' + encodeURIComponent(ids[0]) : ''}">Only the AI questions</a></p>` : '<p class="nomatch">No question on this chapter yet.</p>'}`;
      document.querySelectorAll('.ps-set [data-n]').forEach(b => b.onclick = () => { try { localStorage.setItem(KEY, b.dataset.n); } catch (e) { } draw(); const x = $(`.ps-set [data-n="${b.dataset.n}"]`); if (x) x.focus(); });
      const g = $('#psgo'); if (g) g.onclick = () => go(mid, sid, ask.length ? ids : null, ids, qs, n, p, who, k);
    };
    draw();
  }
  function go(mid, sid, ask, ids, qs, n, p, who, k) {
    X.start(mid, pick(qs, n, p && p.r), 'practice', `${ask ? nth(k) + ' pass' : 'New questions'} · ${who}`, 0, link(mid, sid, ask), false, null, { ps: { c: ask ? ids : [] } });
  }
  return { init(x) { X = x; }, view, link, answered, doneAt, count: (mid, sid, chs) => count(bank(mid, sid, chs)), _t: { pick, bank, slideOf } };
})();
