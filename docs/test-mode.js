// Test mode (course/DESIGN.md 测试模式, 2026-12-25): the admin runs the whole app from zero, on this browser only.
// It uses storage of its own (KEY below, and cloud.js's link), so the real record is never read or changed while it is on.
// sc.test = { shift: days added to today by "Next day", accounts: [uids of parent accounts made in this test] }; missing = off.
const FLAG = 'sc.test';
const read = () => { try { return JSON.parse(localStorage.getItem(FLAG) || 'null'); } catch (e) { return null; } };
const T = read();

export const TEST = !!T;
export const suffix = TEST ? '.test' : '';                          // added to the storage keys
/** The time the app works with: the real time, or some days later in test mode. */
export const now = () => Date.now() + (T?.shift || 0) * 864e5;
export const day = () => (T?.shift || 0) + 1;

const KEYS = ['shadowchinese.v2.test', 'shadowchinese.cloud.test'];
const wipe = () => KEYS.forEach(k => localStorage.removeItem(k));
const write = v => localStorage.setItem(FLAG, JSON.stringify(v));

/** On, or a new round: empty test record, day 1. */
export function begin() { wipe(); write({ shift: 0, accounts: [] }); }
/** Off: the test record goes, the real one is used again. */
export function end() { wipe(); localStorage.removeItem(FLAG); }
export function nextDay() { const v = read() || {}; write({ ...v, shift: (v.shift || 0) + 1 }); }
export const addAccount = uid => { const v = read(); if (v) write({ ...v, accounts: [...(v.accounts || []), uid] }); };
export const madeHere = uid => !!read()?.accounts?.includes(uid);
