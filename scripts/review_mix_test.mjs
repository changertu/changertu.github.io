// Run: node scripts/review_mix_test.mjs  (rules of docs/review-mix.js, on the real course: a child doing 2 lessons a day)
import * as M from '../docs/review-mix.js';
import fs from 'node:fs'; import assert from 'node:assert/strict';
const C = JSON.parse(fs.readFileSync(new URL('../docs/data/course.json', import.meta.url))), A = JSON.parse(fs.readFileSync(new URL('../docs/data/alike.json', import.meta.url)));
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const IVL = [0, 1, 3, 7, 14, 30, 60], iso = n => new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10);
const byId = Object.fromEntries(C.lessons.map(L => [L.id, L])), HAN = /[㐀-鿿]/;
const done = {}, learned = new Set(), stat = {}; let pats = {}, day = 0, lessonsLeft = [...C.lessons], repeat = 0, asked = 0, lastAsk = {}, gaps = [], fam = {};
while (lessonsLeft.length) {
  const lv = lessonsLeft[0].level, due = shuffle([...learned]).slice(0, 30), st = stat[lv] ||= { days: 0, c: 0, w: 0, p: 0, g: 0, s: 0 };
  if (lv >= 3) {
    st.days++;
    const words = M.wordList(C.lessons, { done, learned, level: lv, audio: C.audio });
    const items = M.charItems(due, { lessons: C.lessons, done, words, isNew: () => false, fills: true, plainItem: c => ({ t: 'c', c }), shuffle });
    assert.deepEqual(items.map(x => x.c), due);
    for (const x of items) {
      st[x.t]++;
      if (x.t === 'w') { assert.ok(x.w.includes(x.c) && C.audio[x.w]); const o = M.otherWords(words.find(w => w.w === x.w), words, c => (A[c] || [''])[0], shuffle); assert.equal(new Set([x.w, ...o]).size, 4); for (const y of o) for (const c of y) assert.ok(!HAN.test(c) || learned.has(c)); }
      if (x.t === 'p') { const q = byId[x.lid].practice[x.k]; assert.ok(done[x.lid] && q.t === 'fillWord' && q.options[q.answer - 1].includes(x.c)); }
    }
    if (lv >= 5) {
      const g = M.patternItems({ lessons: C.lessons, done, pats, today: iso(day), shuffle });
      assert.ok(g.filter(x => x.t === 'g').length <= 2 && new Set(g.map(x => x.key)).size === g.length);
      for (const x of g) { st[x.t]++; assert.ok(done[x.lid]); const id = x.lid + '/' + x.k; if (id in lastAsk) { repeat++; gaps.push(day - lastAsk[id]); } lastAsk[id] = day; asked++; fam[x.key] = (fam[x.key] || 0) + 1;
        pats[x.key] = M.markPattern(pats[x.key], rnd() < 0.85, { lid: x.lid, ivl: IVL, grad: 7, never: '9999-12-31', addDays: n => iso(day + n), today: iso(day), now: day + 1 }); }
    }
  }
  for (const L of lessonsLeft.splice(0, 2)) { done[L.id] = 1; L.newChars.forEach(n => learned.add(n[0])); }
  day++;
}
for (const lv of [3, 4, 5, 6]) { const s = stat[lv], n = s.c + s.w + s.p; assert.ok(Math.abs((s.w + s.p) / n - 0.5) < 0.05, 'half in words'); console.log(`L${lv}: ${s.days} days, a day: ${(s.c / s.days).toFixed(1)} alone, ${(s.w / s.days).toFixed(1)} heard words, ${(s.p / s.days).toFixed(1)} fill-in, ${(s.g / s.days).toFixed(1)} patterns, ${(s.s / s.days).toFixed(1)} sentence order`); }
gaps.sort((a, b) => a - b); console.log('patterns + orders asked', asked, 'the same question again', repeat, 'after at least', gaps[0], 'days, median', gaps[gaps.length >> 1]); console.log(fam);
// a wrong answer comes back tomorrow; a right one before its day does not move the card
const o = { lid: 'a', ivl: IVL, grad: 7, never: 'N', addDays: n => '+' + n, today: '5', now: 1 };
assert.equal(M.markPattern({ box: 4, due: '4', last: [] }, false, o).due, '+1'); assert.equal(M.markPattern({ box: 3, due: '4', last: [] }, true, o).due, '+14'); assert.equal(M.markPattern({ box: 3, due: '9', last: [] }, true, o).box, 3);
console.log('review mix ok');
