// Google sign-in + progress saved per account (Firebase Auth + Firestore lite).
// Bundled into ../vendor/account.js with: npx esbuild account-src.js --bundle --minify --format=iife --outfile=../vendor/account.js
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore/lite';

let auth = null, db = null;
window.EFM2Account = {
  init(cfg, onUser) {
    const app = initializeApp(cfg);
    auth = getAuth(app);
    db = getFirestore(app);
    setPersistence(auth, browserLocalPersistence).catch(() => {});
    getRedirectResult(auth).catch(() => {});
    onAuthStateChanged(auth, u => onUser(u ? { uid: u.uid, name: u.displayName || '', email: u.email || '', photo: u.photoURL || '' } : null));
  },
  async signIn() {
    const p = new GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    try { await signInWithPopup(auth, p); }
    catch (e) {
      if (e && /popup-blocked|operation-not-supported/.test(e.code || '')) return signInWithRedirect(auth, p);
      if (e && /popup-closed|cancelled-popup/.test(e.code || '')) return;
      throw e;
    }
  },
  signOut() { return signOut(auth); },
  async load(uid) { const s = await getDoc(doc(db, 'progress', uid)); return s.exists() ? s.data() : null; },
  save(uid, data) { return setDoc(doc(db, 'progress', uid), data); },
};
