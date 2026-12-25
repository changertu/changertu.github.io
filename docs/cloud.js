// Parent account and online copy of the learning record (course/DESIGN.md 账号与同步, 2026-12-22).
// Firebase (project changertu): Authentication with email and password; Firestore keeps one document per child,
// users/{uid}/kids/main = { name, state (the record as JSON text), rev, updated }. Rules: firebase/firestore.rules.
// The SDK is loaded only on devices that have an account, or when a parent opens the account page.
// The SDK file holds only: initializeApp, initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, connectAuthEmulator,
// onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendEmailVerification,
// sendPasswordResetEmail, reauthenticateWithCredential, EmailAuthProvider, deleteUser, reload, getFirestore,
// connectFirestoreEmulator, doc, runTransaction, deleteDoc, serverTimestamp, writeBatch, increment, collection, getDocs (vendor/firebase/README.txt).
const { mergeState, DEVICE_KEYS } = await import('./sync-merge.js' + new URL(import.meta.url).search);

const { TEST, suffix, addAccount, madeHere } = await import('./test-mode.js' + new URL(import.meta.url).search);

const CONFIG = {                       // public settings of the web app (not secret)
  apiKey: 'AIzaSyAlTlnA562btzWM0hiEyVj3wY2JCyov7xs',
  authDomain: 'changertu.firebaseapp.com',
  projectId: 'changertu',
  storageBucket: 'changertu.firebasestorage.app',
  messagingSenderId: '201421675616',
  appId: '1:201421675616:web:afe8b1b3fdd748536b3705'
};
const SDK = './vendor/firebase/firebase-13.5.1.js';
const COURSE = 2;                       // records of an older course (or without a number) are ignored and replaced (2026-12-24)
const CK = 'shadowchinese.cloud' + suffix;      // this device's link to an account: { uid, email, name, rev, base, synced }
const WAIT = 20000;                     // after a change, send it this long after the last one (and at once when the app is put away)
const TIMEOUT = 15000;

const readCK = () => { try { const v = JSON.parse(localStorage.getItem(CK) || 'null');
  return v && v.base && v.base.course !== COURSE ? { ...v, base: null, rev: -1 } : v; } catch (e) { return null; } };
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
    const fapp = TEST ? fb.initializeApp(CONFIG, 'test') : fb.initializeApp(CONFIG);   // test mode has a login of its own: the real one stays signed in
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
      let remote = d?.state ? JSON.parse(d.state) : null;
      if (remote && remote.course !== COURSE) remote = null;                       // the old course's record: start again from zero
      rev = d?.rev || 0;
      merged = !remote ? local : rev === ck.rev && ck.base ? local : mergeState(ck.base, local, remote);
      name = ck.nameSet || !d ? ck.name || '' : d.name || ck.name || '';           // the child's name: changed here, or the account's
      const text = JSON.stringify(merged);
      if (text.length > 900000) throw Object.assign(new Error('too big'), { code: 'too-big' });
      if (!remote || text !== d.state || (d.name || '') !== name) { rev += 1; tx.set(ref(), { name, state: text, rev, updated: fb.serverTimestamp() }); }
    }));
    const changedHere = JSON.stringify(merged) !== JSON.stringify(local);
    writeCK({ ...readCK(), name, nameSet: false, base: merged, rev, synced: Date.now() });
    if (changedHere) A.apply(merged, local);
    set('ok');
    report(merged).catch(() => { /* counted next time */ });
    listing = listMe().catch(() => { /* listed next time (or the rules are not published yet) */ });
    return changedHere;
  })().catch(e => {
    set(e.code === 'timeout' || e.code === 'unavailable' || !navigator.onLine ? 'offline' : 'error', message(e));
    return false;
  }).finally(() => { busy = null; });
  return busy;
}

// The list of accounts for the admin (Admin → Accounts, course/DESIGN.md 账号名单, 2026-12-25): accounts/{uid} { email, test, created, seen },
// written once a day by the account itself. No name and no learning record. mark is the admin's own (real or test).
let listing = null;
async function listMe() {
  const u = user, t = new Date().toLocaleDateString('en-CA'), ck = readCK();
  if (!u || ck?.uid !== u.uid || ck.listed === t) return;
  const b = fb.writeBatch(db);
  b.set(fb.doc(db, 'accounts', u.uid), { email: u.email, test: TEST, created: Date.parse(u.metadata?.creationTime) || Date.now(), seen: fb.serverTimestamp() }, { merge: true });
  await withTimeout(b.commit());
  const now = readCK(); if (now?.uid === u.uid) writeCK({ ...now, listed: t });       // still the same account
}
// c2-: counted again from zero for the new course (2026-12-24); the documents without it are the old course's.
// Usage totals for the admin (course/DESIGN.md 使用统计, 2026-12-23): anonymous counters only, never who.
// stats/accounts {n}: parent accounts; stats/lesson-<id> {n}: accounts that finished the lesson at least once;
// stats/topic-<id> {n}: the same for topic lessons; stats/day-<date> {active}: accounts that learned that day.
// Each account adds 1 for each thing once and remembers it in its record (stats), so nothing is counted twice.
// The rules allow only +1 (firebase/firestore.rules); only the admin account may read the totals.
async function report(s) {
  if (TEST || s.test) return;                                                   // tests are not counted
  const st = s.stats || {}, done = new Set(st.lessons || []), tdone = new Set(st.topics || []), t = new Date().toLocaleDateString('en-CA');
  const ops = [], add = { lessons: [], topics: [] };
  if (!st.acct) ops.push(['c2-accounts', 'n']);
  for (const id of Object.keys(s.done || {})) if (!done.has(id)) { ops.push([`c2-lesson-${id}`, 'n']); add.lessons.push(id); }
  for (const id of Object.keys(s.tdone || {})) if (!tdone.has(id)) { ops.push([`c2-topic-${id}`, 'n']); add.topics.push(id); }
  const active = s.reviewDay === t || (s.days?.[t]?.lessons || 0) > 0 || (s.days?.[t]?.secs || 0) > 0;
  if (active && !st.days?.[t]) ops.push([`c2-day-${t}`, 'active']);
  if (!ops.length) return;
  for (let i = 0; i < ops.length; i += 200) {
    const b = fb.writeBatch(db);
    for (const [id, f] of ops.slice(i, i + 200)) b.set(fb.doc(db, 'stats', id), { [f]: fb.increment(1) }, { merge: true });
    await withTimeout(b.commit());
  }
  A.markStats(x => {
    x.acct = 1; x.lessons = [...new Set([...(x.lessons || []), ...add.lessons])]; x.topics = [...new Set([...(x.topics || []), ...add.topics])];
    if (active) x.days = Object.fromEntries(Object.entries({ ...(x.days || {}), [t]: 1 }).sort().slice(-40));   // the last 40 days are enough
  });
}
// The admin (#admin: user name and password): a second Firebase login of its own, so it never touches this device's parent
// account or the child's record. It stays signed in on this device. Firebase wants an email, so the user name becomes
// <name>@changertu.github.io (no mailbox); the rules accept only admin@ (firebase/firestore.rules isAdmin).
let adm = null;
const admin = () => adm ||= (async () => {
  const app2 = fb.initializeApp(CONFIG, 'admin');
  const a2 = fb.initializeAuth(app2, { persistence: [fb.indexedDBLocalPersistence, fb.browserLocalPersistence] }), d2 = fb.getFirestore(app2);
  await new Promise(res => { const off = fb.onAuthStateChanged(a2, () => { off(); res(); }); });
  return { auth: a2, db: d2 };
})();
export const adminSignedIn = async () => !!(await admin()).auth.currentUser;
export async function adminSignIn(name, password) {
  const n = name.trim().toLowerCase(), { auth: a2 } = await admin();
  await withTimeout(fb.signInWithEmailAndPassword(a2, n.includes('@') ? n : `${n}@changertu.github.io`, password));
}
export async function adminSignOut() { const { auth: a2 } = await admin(); await fb.signOut(a2); }
/** The GitHub key kept for the admin (admin/config), or null when none is saved yet. */
export async function adminKey() {
  const { auth: a2, db: d2 } = await admin(); if (!a2.currentUser) return null;
  const snap = await withTimeout(fb.getDocs(fb.collection(d2, 'admin')));
  return snap.docs.find(d => d.id === 'config')?.data().githubKey || null;
}
export async function saveAdminKey(key) {
  const { db: d2 } = await admin(), b = fb.writeBatch(d2);
  b.set(fb.doc(d2, 'admin', 'config'), { githubKey: key }); await withTimeout(b.commit());
}
/** The admin account's id: the security rules know the admin by it (firebase/firestore.rules isAdmin). */
export const adminUid = async () => (await admin()).auth.currentUser?.uid || '';
async function adminDb() {
  const { auth: a2, db: d2 } = await admin();
  if (!a2.currentUser) throw Object.assign(new Error('admin signed out'), { code: 'admin-signed-out' });
  return d2;
}
/** Admin → Accounts: [{ uid, email, test, marked, created, seen }], the last used first. test: the admin's mark, else how it was made. */
export async function accounts() {
  const snap = await withTimeout(fb.getDocs(fb.collection(await adminDb(), 'accounts')));
  return snap.docs.map(d => { const x = d.data(); return { uid: d.id, email: x.email || '', test: x.mark ? x.mark === 'test' : !!x.test, marked: !!x.mark, created: x.created || 0, seen: x.seen?.toMillis?.() || 0 }; })
    .sort((a, b) => b.seen - a.seen);
}
export async function markAccount(uid, test) {
  const d2 = await adminDb(), b = fb.writeBatch(d2);
  b.set(fb.doc(d2, 'accounts', uid), { mark: test ? 'test' : 'real' }, { merge: true }); await withTimeout(b.commit());
}
/** Takes the line off the list only (for an account already deleted in the Firebase console). */
export async function unlistAccount(uid) { await withTimeout(fb.deleteDoc(fb.doc(await adminDb(), 'accounts', uid))); }
/** Admin → Usage: the totals. Throws code 'admin-signed-out' when the admin is not signed in here. */
export async function usage() {
  const { auth: a2, db: d2 } = await admin();
  if (!a2.currentUser) throw Object.assign(new Error('admin signed out'), { code: 'admin-signed-out' });
  const snap = await withTimeout(fb.getDocs(fb.collection(d2, 'stats')));
  return { docs: Object.fromEntries(snap.docs.filter(d => d.id.startsWith('c2-')).map(d => [d.id.slice(3), d.data()])) };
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
  if (TEST) addAccount(c.user.uid);
  await link(c.user, name.trim());
}
// A test must never mix with a real child's record: test mode opens only accounts made in test mode, and the app outside it only real ones.
async function rightKind(u) {
  const snap = await withTimeout(fb.runTransaction(db, tx => tx.get(fb.doc(db, 'users', u.uid, 'kids', 'main'))));
  const d = snap.exists() ? snap.data() : null, isTest = d?.state ? !!JSON.parse(d.state).test : madeHere(u.uid);
  if (isTest !== TEST) throw Object.assign(new Error('kind'), { code: TEST ? 'real-account' : 'test-account' });
}
export async function signIn(email, password) {
  const c = await fb.signInWithEmailAndPassword(auth, email.trim(), password);
  try { await rightKind(c.user); } catch (e) { await fb.signOut(auth).catch(() => {}); throw e; }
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
  clearTimeout(timer); timer = 0; await busy; await listing;                 // nothing on its way may bring the records back
  await withTimeout(fb.deleteDoc(ref()));
  try { await withTimeout(fb.deleteDoc(fb.doc(db, 'accounts', user.uid))); } catch (e) { if (e.code !== 'permission-denied') throw e; }   // denied: rules without the list
  await fb.deleteUser(user);
  writeCK(null); user = null; set('idle');
}

/** Test mode's Reset and Leave: delete the test account. Only ever one made in test mode. */
export async function deleteTestAccount(password) {
  if (!TEST) throw new Error('Only in test mode.');
  if (!user) await signIn(readCK()?.email || '', password);                  // signed out meanwhile: sign in again first (checks that it is a test account)
  else await rightKind(user);
  await deleteAccount(password);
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
    'real-account': 'This is a real account. Test mode opens only accounts created in test mode.',
    'test-account': 'This account was created in test mode. Create a new account, or use another one.',
    'too-big': 'The learning record is too big to save online.',
  })[c] || (e && e.message) || 'Something went wrong.';
}
