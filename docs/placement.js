// Level test logic (no page code, so it can be tested on its own: scripts/placement_test.mjs). course/DESIGN.md 水平测试.
// 1. Which level to ask next: a staircase. RUN_UP right in a row at a level → one level up; DOWN wrong (in a row or added up
//    since coming to the level) → one level down.
// 2. Where the child stands: every answer counts together. Each item has a place on the difficulty scale 0–7 (`d`, one unit
//    per level, from course/char_ease.json); the child's place θ is the one that explains all the answers best.
//    What the parents say first (PARENT) is a soft starting guess: it counts about as much as a few answers, so many clear
//    answers outweigh it but a lucky or helped run alone does not.
// 3. Start level: the first level where the child is expected to know less than KNOWN of the characters.
// What a parent can say instead of the test, or before it (three choices since 2026-12-25). start = the level the lessons begin at
// if the parent takes it without the test: the last level whose earlier levels the child surely knows (L2 begins after 332
// characters, L4 after 1,059). For the test: m = the place on the scale it stands for, from = the level it begins at (one below, so
// it is checked too). zh: an example that stands for the amount: never shorten it for the layout.
export const PARENT = [
  { k: 'few', label: 'Under 400 characters', zh: '大山　小鸟　爸爸', start: 0, m: 1, from: 0 },
  { k: 'books', label: '400–1,000 characters', zh: '小兔子跑进森林，找到了丢掉的苹果。', start: 2, m: 2.6, from: 1 },
  { k: 'many', label: 'Over 1,000 characters', zh: '春天来了，池塘边的柳树长出了嫩绿的叶子。', start: 4, m: 5, from: 3 },
];
export const UNSURE = { k: 'unsure', from: 0 };                               // the test without any guess
export const RULES = { RUN_UP: 3, DOWN: 2, MIN: 12, MAX: 36, SURE: 0.8, KNOWN: 0.8, SLOPE: 1.7, SLIP: 0.04, GUESS: { pick: 0.12, read: 0.04 }, SPREAD: 1.2, FAR: 2, MIN_FAR: 24, REDO: 0.2 };

const GRID = Array.from({ length: 101 }, (_, i) => -2 + i * 0.1);            // θ from −2 (knows nothing yet) to 8
const know = (th, d) => 1 / (1 + Math.exp(-RULES.SLOPE * (th - d)));          // chance of knowing an item of difficulty d
const pRight = (th, a) => { const g = RULES.GUESS[a.mode] ?? 0.1; return g + (1 - g - RULES.SLIP) * know(th, a.d); };

// answers: [{ level, d, mode: 'pick' | 'read', ok }] in order; top = the highest level that can be asked
export function nextLevel(answers, top, from = 0) {
  let lv = Math.min(from, top), run = 0, bad = 0, badRun = 0;
  for (const a of answers) {
    if (a.ok) { run++; badRun = 0; } else { run = 0; bad++; badRun++; }
    if (run >= RULES.RUN_UP) { if (lv < top) { lv++; bad = 0; } run = 0; badRun = 0; }
    else if (badRun >= RULES.DOWN || bad > RULES.DOWN) { if (lv > 0) lv--; run = bad = badRun = 0; }
  }
  return lv;
}

function belief(answers, m) {
  const w = GRID.map(th => (m == null ? 0 : -((th - m) ** 2) / (2 * RULES.SPREAD ** 2)) + answers.reduce((s, a) => { const p = pRight(th, a); return s + Math.log(a.ok ? p : 1 - p); }, 0));
  const hi = Math.max(...w), e = w.map(x => Math.exp(x - hi)), t = e.reduce((a, b) => a + b, 0);
  return e.map(x => x / t);
}
// levels: [[d, d, …], …] the difficulty of every character of each level
export function estimate(answers, levels, top, m) {
  const b = belief(answers, m);
  const part = GRID.map(th => levels.map(ds => ds.reduce((s, d) => s + know(th, d), 0) / ds.length));       // share known, per θ and level
  const startAt = part.map(p => { const i = p.findIndex(x => x < RULES.KNOWN); return i < 0 || i > top ? top + 1 : i; });   // top + 1 = above every level asked
  const chance = {}; startAt.forEach((l, i) => { chance[l] = (chance[l] || 0) + b[i]; });
  const [level, sure] = Object.entries(chance).sort((x, y) => y[1] - x[1])[0];
  return { level: +level, sure, known: levels.map((_, l) => b.reduce((s, x, i) => s + x * part[i][l], 0)) };
}
// The answers alone say a level RULES.FAR or more away from what the parent said: ask more before believing it, and tell the parent.
export const far = (answers, levels, top, m) => m != null && Math.abs(estimate(answers, levels, top).level - Math.floor(Math.min(m, top + 1))) >= RULES.FAR;
export function finished(answers, levels, top, m) {
  if (answers.length >= RULES.MAX) return true;
  if (answers.length >= 6 && answers.every(a => !a.ok) && answers.filter(a => a.level === 0).length >= 4) return true;   // clearly the very beginning: don't go on
  return answers.length >= (far(answers, levels, top, m) ? RULES.MIN_FAR : RULES.MIN) && estimate(answers, levels, top, m).sure >= RULES.SURE;
}
// After checking the levels skipped: a level with REDO or more of its characters unknown was not really known → start there instead.
// miss: unknown characters per level, size: characters per level
export const tooMany = (miss, size) => miss >= size * RULES.REDO;

// Checking the levels skipped: hardest characters first, page by page. L0–L1 are the base of everything: every character is looked at.
// From level EARLY on, CLEAR pages in a row with nothing unknown = the rest is fine.
export const GAP = { PAGE: 12, CHECK: 2, CLEAR: 3, EARLY: 2 };
export const gapPages = chars => { const s = [...chars].sort((a, b) => b.d - a.d), out = []; for (let i = 0; i < s.length; i += GAP.PAGE) out.push(s.slice(i, i + GAP.PAGE)); return out; };
export const gapDone = (counts, pages, level) => counts.length >= pages || (level >= GAP.EARLY && counts.length >= GAP.CLEAR && counts.slice(-GAP.CLEAR).every(n => n === 0));
