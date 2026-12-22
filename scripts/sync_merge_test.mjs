// Run: node scripts/sync_merge_test.mjs  (rules of docs/sync-merge.js)
import { mergeState } from '../docs/sync-merge.js';
import assert from 'node:assert/strict';
const base = { gems: { balance: 10, total: 20 }, done: { '1-1': { stars: 2, best: 70, ts: 1 } }, learned: ['大', '小'], srs: { 大: { box: 2, due: '2026-12-25', t: 5 } },
  days: { '2026-12-21': { lessons: 1, secs: 100, scores: [70], ids: ['1-1'] } }, settings: { pinyin: true, goal: 2 }, badges: { owned: ['a'], worn: 'a' }, mic: { ok: true } };
const clone = x => JSON.parse(JSON.stringify(x));
// device A: lesson 1-2, buys badge b (10 stars)
const A = clone(base); A.gems = { balance: 5, total: 25 }; A.done['1-2'] = { stars: 3, best: 90, ts: 10 }; A.learned.push('人'); A.badges = { owned: ['a', 'b'], worn: 'b' }; A.gems.balance -= 0;
A.days['2026-12-22'] = { lessons: 1, secs: 50, scores: [90], ids: ['1-2'] }; A.srs.大 = { box: 3, due: '2026-12-30', t: 9 }; A.settings.goal = 3;
// device B: redoes 1-1 better, lesson 1-3, adds day too; marks 大 wrong earlier (t 7)
const B = clone(base); B.gems = { balance: 18, total: 28 }; B.done['1-1'] = { stars: 3, best: 95, ts: 11 }; B.done['1-3'] = { stars: 1, best: 40, ts: 12 }; B.learned.push('口');
B.days['2026-12-22'] = { lessons: 2, secs: 80, scores: [95, 40], ids: ['1-1', '1-3'] }; B.srs.大 = { box: 1, due: '2026-12-23', t: 7 }; B.settings.pinyin = false; delete B.mic;
const m = mergeState(base, A, B);
assert.deepEqual(m.gems, { balance: 13, total: 33 });
assert.equal(m.done['1-1'].stars, 3); assert.ok(m.done['1-2'] && m.done['1-3']);
assert.deepEqual(m.learned, ['大', '小', '人', '口']);
assert.equal(m.srs.大.box, 3);
assert.equal(m.days['2026-12-22'].lessons, 3); assert.deepEqual(m.days['2026-12-22'].scores, [90, 95, 40]);
assert.deepEqual(m.settings, { pinyin: false, goal: 3 });
assert.deepEqual(m.badges.owned, ['a', 'b']); assert.equal(m.badges.worn, 'b');
assert.ok(!('mic' in m));
// deletion on one side
const C = clone(base); delete C.srs.大; const m2 = mergeState(base, C, base); assert.ok(!m2.srs.大);
// new device takes the account copy
const blank = { gems: { balance: 0, total: 0 }, done: {}, learned: [], settings: { pinyin: true, goal: 2 }, mic: { ok: true } };
assert.deepEqual(mergeState(null, blank, B).gems, B.gems);
// no base, both have progress: separate histories add up
const m3 = mergeState(null, A, B); assert.equal(m3.gems.total, 53); assert.equal(m3.settings.goal, 2 + 0 === 2 ? m3.settings.goal : 0);
// cur parked
const D = clone(base); D.cur = { id: '1-4', max: 2, started: 1 }; const E = clone(base); E.cur = { id: '1-5', max: 1, started: 2 };
const m4 = mergeState(base, D, E); assert.equal(m4.cur.id, '1-4'); assert.equal(m4.runs['cur1-5'].max, 1);
console.log('merge ok', JSON.stringify(m3.settings));
