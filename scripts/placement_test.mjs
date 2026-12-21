// Checks the Level test rules (docs/placement.js) with simulated children: node scripts/placement_test.mjs
// Children know the easiest N characters, in an order that is half the plan's and half the outside sources', with random holes.
import fs from 'fs';
import * as P from '../docs/placement.js';
const D = JSON.parse(fs.readFileSync(new URL('../docs/data/placement.json', import.meta.url))), LV = D.levels.map(l => l.chars), levels = LV.map(a => a.map(x => x.d));
let seed = 7; const R = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296, G = () => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.283 * R());
const all = LV.flat(), share = (K, l) => LV[l].filter(x => K.has(x.c)).length / LV[l].length;
function run(K, top) {
  const A = [];
  while (!P.finished(A, levels, top)) {
    const l = P.nextLevel(A, top), x = LV[l][Math.floor(R() * LV[l].length)], mode = l <= D.pick ? 'pick' : 'read';
    A.push({ level: l, d: x.d, mode, ok: K.has(x.c) ? R() < .96 : R() < (mode === 'pick' ? .1 : .04) });
  }
  return { ...P.estimate(A, levels, top), n: A.length };
}
let n = 0, exact = 0, near = 0, len = 0, up = 0, holes = 0;
for (const noise of [.5, 1]) for (let k = 0; k <= all.length; k += 80) for (let j = 0; j < 8; j++) {
  const K = new Set(all.map(x => [x.c, x.d + G() * noise]).sort((a, b) => a[1] - b[1]).slice(0, k).map(x => x[0]));
  let t = LV.findIndex((_, l) => share(K, l) < P.RULES.KNOWN); if (t < 0) t = LV.length;
  const r = run(K, LV.length - 1); n++; exact += r.level === t; near += Math.abs(r.level - t) <= 1; len += r.n;
  if (r.level >= 2) { up++; holes += share(K, 0) < .8; }
}
const pc = x => Math.round(x * 100) + '%';
console.log(`${n} children · right level ${pc(exact / n)} · within one level ${pc(near / n)} · ${(len / n).toFixed(1)} questions · start above L1 while L0 has 20%+ holes ${pc(holes / up)}`);
const all1 = run(new Set(all.map(x => x.c)), 6).level, none = run(new Set(), 6);
if (all1 < 6 || none.level !== 0 || near / n < .9 || holes / up > .05) { console.log('FAILED', { all1, none: none.level }); process.exit(1); }
console.log('ok');
