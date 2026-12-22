// Parent account and online copy of the learning record (course/DESIGN.md 账号与同步, 2026-12-22).
// Firebase (project changertu): Authentication with email and password; Firestore keeps one document per child,
// users/{uid}/kids/main = { name, state (the record as JSON text), rev, updated }. Rules: firebase/firestore.rules.
// The SDK is loaded only on devices that have an account, or when a parent opens the account page.
// The SDK file holds only: initializeApp, initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, connectAuthEmulator,
// onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendEmailVerification,
// sendPasswordResetEmail, reauthenticateWithCredential, EmailAuthProvider, deleteUser, reload, getFirestore,
// connectFirestoreEmulator, doc, runTransaction, deleteDoc, serverTimestamp (vendor/firebase/README.txt).
const { mergeState, DEVICE_KEYS } = await import('./sync-merge.js' + new URL(import.meta.url).search);

const CONFIG = {                       // public settings of the web app (not secret)
  apiKey: 'AIzaSyAlTlnA562btzWM0hiEyVj3wY2JCyov7xs',
  authDomain: 'changertu.firebaseapp.com',
  projectId: 'changertu',
  storageBucket: 'changertu.firebasestorage.app',
  messagingSenderId: '201421675616',
  appId: '1:201421675616:web:afe8b1b3fdd748536b3705'
};
const SDK = './vendor/firebase/firebase-13.5.1.js';
const CK = 'shadowchinese.cloud';      // this device's link to an account: { uid, email, name, rev, base, synced }
const WAIT = 20000;                     // after a change, send it this long after the last one (and at once when the app is put away)
const TIMEOUT = 15000;

const readCK = () => { try { return JSON.parse(localStorage.getItem(CK) || 'null'); } catch (e) { return null; } };
const writeCK = v => { try { if (v) localStorage.setItem(CK, JSON.stringify(v)); else localStorage.removeItem(CK); } catch (e) { /* storage blocked */ } };

/** Does this device keep its record in an account? (Read without loading Firebase.) */
export const linked = () => !!readCK()?.uid;

let fb = null, auth = null, db = null, user = null, A = null, ready = null, timer = 0, busy = null;
let status = { state: 'idle', msg: '' };            // idle | syncing | ok | offline | error | signedOut
const listeners = new Set();
const tell = () => listeners.forEach(f => { try { f(info()); } catch (e) { /* page gone */ } });
const set = (state, msg = '') => { status = { state, msg }; tell(); };

/** What the account page shows. */
export function info() {
  const ck = readCK();
  return { email: user?.email || ck?.email || '', verified: !!user?.emailVerified, signedIn: !!user, linked: !!ck?.uid, name: ck?.name || '',
    synced: ck?.synced || 0, ...status };
}
export const onChange = f => { listeners.add(f); return () => listeners.delete(f); };

const withTimeout = (p, ms = TIMEOUT) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(new Error('timeout'), { code: 'timeout' })), ms))]);

/** Load Firebase and learn who is signed in. app: { getS, apply(record), blankLearning() } from app.js. */
export function start(app) {
  A = app;
  return ready ||= (async () => {
    fb = await import(SDK);
    const fapp = fb.initializeApp(CONFIG);
    auth = fb.initializeAuth(fapp, { persistence: [fb.indexedDBLocalPersistence, fb.browserLocalPersistence] });
    db = fb.getFirestore(fapp);
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && localStorage.getItem('sc.emu')) {   // tests only
      fb.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      fb.connectFirestoreEmulator(db, '127.0.0.1', +localStorage.getItem('sc.emu') || 8081);
    }
    await new Promise(res => { const off = fb.onAuthStateChanged(auth, u => { user = u; off(); res(); }); });
    fb.onAuthStateChanged(auth, u => {
      user = u;
      if (!u && linked()) set('signedOut', 'Signed out on this device. Sign in again to keep saving progress online.');
      tell();
    });
    if (user && linked() && readCK().uid === user.uid) { sync(); watch(); }
    else if (linked()) set('signedOut', 'Signed out on this device. Sign in again to keep saving progress online.');
  })();
}

let watching = false;
function watch() {
  if (watching) return; watching = true;
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (timer) sync(); } else sync(); });
  addEventListener('online', () => sync());
}

/** app.js calls this after every save: the change goes to the account a little later. */
export function dirty() {
  if (!linked()) return;
  clearTimeout(timer); timer = setTimeout(() => sync(), WAIT);
}

const ref = () => fb.doc(db, 'users', user.uid, 'kids', 'main');
const learning = s => { const o = { ...s }; for (const k of DEVICE_KEYS) delete o[k]; return o; };

/** Send this device's changes and take the account's: one transaction (read, merge, write). */
export function sync() {
  clearTimeout(timer); timer = 0;
  if (!user || !linked() || readCK().uid !== user.uid) return Promise.resolve(false);
  if (busy) return busy.then(() => sync());
  set('syncing');
  busy = (async () => {
    const ck = readCK();
    const local = JSON.parse(JSON.stringify(learning(A.getS())));
    let merged, rev, name;
    await withTimeout(fb.runTransaction(db, async tx => {
      const snap = await tx.get(ref());
      const d = snap.exists() ? snap.data() : null;
      const remote = d?.state ? JSON.parse(d.state) : null;
      rev = d?.rev || 0;
      merged = !remote ? local : rev === ck.rev && ck.base ? local : mergeState(ck.base, local, remote);
      name = ck.nameSet || !d ? ck.name || '' : d.name || ck.name || '';           // the child's name: changed here, or the account's
      const text = JSON.stringify(merged);
      if (text.length > 900000) throw Object.assign(new Error('too big'), { code: 'too-big' });
      if (!remote || text !== d.state || (d.name || '') !== name) { rev += 1; tx.set(ref(), { name, state: text, rev, updated: fb.serverTimestamp() }); }
    }));
    const changedHere = JSON.stringify(merged) !== JSON.stringify(local);
    writeCK({ ...readCK(), name, nameSet: false, base: merged, rev, synced: Date.now() });
    if (changedHere) A.apply(merged);
    set('ok');
    return changedHere;
  })().catch(e => {
    set(e.code === 'timeout' || e.code === 'unavailable' || !navigator.onLine ? 'offline' : 'error', message(e));
    return false;
  }).finally(() => { busy = null; });
  return busy;
}

// After signing in or creating the account: remember the link, then merge (no common copy yet, so the two records add up).
async function link(u, name) {
  let old = readCK();
  if (old?.uid && old.uid !== u.uid) { A.blankLearning(); old = null; }   // this device held another account's record (it stays in that account)
  writeCK({ uid: u.uid, email: u.email, name: name ?? (old?.uid === u.uid ? old.name : ''), nameSet: name != null, rev: old?.uid === u.uid ? old.rev : -1,
    base: old?.uid === u.uid ? old.base : null, synced: 0 });
  user = u; watch();
  await sync();
  return status.state === 'ok';
}

const back = () => location.origin + location.pathname + '#family/account';

export async function signUp(email, password, name) {
  const c = await fb.createUserWithEmailAndPassword(auth, email.trim(), password);
  try { await fb.sendEmailVerification(c.user, { url: back() }); } catch (e) { /* they can ask again on the account page */ }
  await link(c.user, name.trim());
}
export async function signIn(email, password) {
  const c = await fb.signInWithEmailAndPassword(auth, email.trim(), password);
  await link(c.user, null);
}
export const resetPassword = email => fb.sendPasswordResetEmail(auth, email.trim(), { url: back() });
export const resendVerify = () => fb.sendEmailVerification(user, { url: back() });
export async function refresh() { if (user) { await fb.reload(user); user = auth.currentUser; tell(); } }
export async function setName(name) { writeCK({ ...readCK(), name: name.trim().slice(0, 30), nameSet: true }); tell(); return sync(); }

/** Sign out: send what is left, then this device starts empty (the record stays in the account).
 *  If the latest changes can't be sent, nothing happens unless force (they would be lost). */
export async function signOut(force = false) {
  if (user && linked()) { await sync(); if (status.state !== 'ok' && !force) throw Object.assign(new Error('unsynced'), { code: 'unsynced' }); }
  try { await fb.signOut(auth); } catch (e) { /* already */ }
  writeCK(null); user = null; set('idle'); A.blankLearning();
}

/** Delete the account and its online record. The record on this device stays. */
export async function deleteAccount(password) {
  await fb.reauthenticateWithCredential(user, fb.EmailAuthProvider.credential(user.email, password));
  await withTimeout(fb.deleteDoc(ref()));
  await fb.deleteUser(user);
  writeCK(null); user = null; set('idle');
}

/** Plain words for Firebase errors. */
export function message(e) {
  const c = (e && e.code || '').replace('auth/', '');
  return ({
    'email-already-in-use': 'This email already has an account. Sign in instead.',
    'invalid-email': 'That email address doesn’t look right.',
    'weak-password': 'Please use a longer password (at least 8 characters).',
    'missing-password': 'Please enter the password.',
    'invalid-credential': 'The email or password is not right.',
    'wrong-password': 'The email or password is not right.',
    'user-not-found': 'The email or password is not right.',
    'user-disabled': 'This account has been turned off.',
    'too-many-requests': 'Too many tries. Please wait a few minutes and try again.',
    'network-request-failed': 'No connection. Check the internet and try again.',
    'requires-recent-login': 'Please sign in again first.',
    'timeout': 'No answer from the server. Check the internet and try again.',
    'unavailable': 'No connection. Progress is kept on this device and sent later.',
    'permission-denied': 'The server refused this. Please sign out and in again.',
    'unsynced': 'The latest progress hasn’t reached the account yet (no connection). Signing out now would lose it on this device.',
    'too-big': 'The learning record is too big to save online.',
  })[c] || (e && e.message) || 'Something went wrong.';
}
