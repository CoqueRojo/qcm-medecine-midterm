// Google sign-in + progress saved per account (Firebase Auth + Firestore lite).
// Bundled into ../vendor/account.js with: npx esbuild account-src.js --bundle --minify --format=iife --outfile=../vendor/account.js
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore/lite';

let auth = null, db = null;
const provider = () => { const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p; };
window.EFM2Account = {
  // onUser(user|null); onError(error) for a sign-in that came back from Google with an error
  init(cfg, onUser, onError) {
    const app = initializeApp(cfg);
    auth = getAuth(app);
    db = getFirestore(app);
    setPersistence(auth, browserLocalPersistence).catch(() => {});
    getRedirectResult(auth).catch(e => { if (onError) onError(e); });
    onAuthStateChanged(auth, u => onUser(u ? { uid: u.uid, name: u.displayName || '', email: u.email || '', photo: u.photoURL || '' } : null));
  },
  // The pop-up is the only way that works on every browser: GitHub Pages cannot host Firebase's
  // sign-in helper, so a full-page redirect would come back signed out on Safari and on browsers
  // that block third-party storage. A redirect is used only where pop-ups cannot exist at all.
  async signIn() {
    try { await signInWithPopup(auth, provider()); }
    catch (e) {
      const c = (e && e.code) || '';
      if (/operation-not-supported-in-this-environment/.test(c)) return signInWithRedirect(auth, provider());
      if (/popup-closed-by-user|cancelled-popup-request|user-cancelled/.test(c)) return;
      throw e;
    }
  },
  signOut() { return signOut(auth); },
  async load(uid) { const s = await getDoc(doc(db, 'progress', uid)); return s.exists() ? s.data() : null; },
  save(uid, data) { return setDoc(doc(db, 'progress', uid), data); },
  // "who is online": each signed-in person writes a small note presence/<uid> (name, page, time) about once a minute;
  // only the site owner may read the notes (Firestore rules)
  ping(uid, data) { return setDoc(doc(db, 'presence', uid), data); },
  async seen(since) {
    const r = await getDocs(query(collection(db, 'presence'), where('t', '>=', since), orderBy('t', 'desc')));
    return r.docs.map(d => Object.assign({ uid: d.id }, d.data()));
  },
  // "everyone's progress": one small summary board/<uid> per person (people.js), read only by the site owner
  share(uid, data) { return setDoc(doc(db, 'board', uid), data); },
  async board() {
    const r = await getDocs(query(collection(db, 'board'), orderBy('t', 'desc'), limit(300)));
    return r.docs.map(d => Object.assign({ uid: d.id }, d.data()));
  },
  // duels (duel.js): the result of each person, duels/<id>/p/<uid>; whoever has the id of a duel (its link) may read its results
  duelPut(id, uid, data) { return setDoc(doc(db, 'duels', id, 'p', uid), data); },
  async duelGet(id) { const r = await getDocs(query(collection(db, 'duels', id, 'p'), limit(30))); return r.docs.map(d => Object.assign({}, d.data(), { uid: d.id })); },
};
