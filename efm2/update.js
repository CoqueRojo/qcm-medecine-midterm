/* EFM2 · the newest version for everybody (SAM, 29 Dec 2026: "force each person to refresh the page").
   Opening the site always gives the newest page (sw.js asks the network first). This file is for the site left open in a tab or on
   the home screen of a phone: when the person comes back to it, it reads the version of index.html and reloads if a newer one is out.
   Never in the middle of something (X.calm): then it waits for the next page. Once per version, so that a slow server cannot make a loop.
   Pages opened before this file existed are reloaded by sw.js. Nothing to do when publishing: it reads the EFM2_V of index.html. */
window.EFM2UPD = (() => {
  let X = null, want = '', last = Date.now();
  const KEY = 'efm2-upd', EVERY = 5 * 60e3, mine = () => window.EFM2_V || '';
  const tried = v => { try { return sessionStorage.getItem(KEY) === v; } catch (e) { return true; } };
  function reload(moved) {
    if (!want || !X || !X.calm(moved)) return;
    try { sessionStorage.setItem(KEY, want); } catch (e) { return; }
    location.reload();
  }
  function found(v) { if (!v || v <= mine() || tried(v)) return; want = v; reload(); }
  async function check() {
    if (want) return reload();
    if (!navigator.onLine || Date.now() - last < EVERY) return;
    last = Date.now();
    try { const r = await fetch('index.html?fresh=' + last, { cache: 'no-store' }), m = r.ok && /EFM2_V='([\w-]+)'/.exec(await r.text()); if (m) found(m[1]); } catch (e) { }
  }
  function init(x) {
    X = x;
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    addEventListener('pageshow', e => { if (e.persisted) check(); });
    addEventListener('hashchange', () => setTimeout(() => want ? reload(true) : check(), 0));
    // the worker of a newer version asks each open page which one it has (sw.js)
    if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => {
      const d = e.data || {}; if (d.t !== 'ver') return;
      if (e.source) e.source.postMessage({ t: 'ver', v: mine() }); found(d.v);
    });
  }
  return { init, _t: { check: () => { last = 0; return check(); }, want: () => want } };
})();
