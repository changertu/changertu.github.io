// Level test logic (no page code, so it can be tested on its own: scripts/placement_test.mjs). course/DESIGN.md 水平测试.
// 1. Which level to ask next: a staircase. RUN_UP right in a row at a level → one level up; DOWN wrong (in a row or added up
//    since coming to the level) → one level down.
// 2. Where the child stands: every answer counts together. Each item has a place on the difficulty scale 0–7 (`d`, one unit
//    per level, from course/char_ease.json); the child's place θ is the one that explains all the answers best.
// 3. Start level: the first level where the child is expected to know less than KNOWN of the characters.
export const RULES = { RUN_UP: 3, DOWN: 2, MIN: 12, MAX: 36, SURE: 0.8, KNOWN: 0.8, SLOPE: 1.7, SLIP: 0.04, GUESS: { pick: 0.12, read: 0.04 } };

const GRID = Array.from({ length: 101 }, (_, i) => -2 + i * 0.1);            // θ from −2 (knows nothing yet) to 8
const know = (th, d) => 1 / (1 + Math.exp(-RULES.SLOPE * (th - d)));          // chance of knowing an item of difficulty d
const pRight = (th, a) => { const g = RULES.GUESS[a.mode] ?? 0.1; return g + (1 - g - RULES.SLIP) * know(th, a.d); };

// answers: [{ level, d, mode: 'pick' | 'read', ok }] in order; top = the highest level that can be asked
export function nextLevel(answers, top) {
  let lv = 0, run = 0, bad = 0, badRun = 0;
  for (const a of answers) {
    if (a.ok) { run++; badRun = 0; } else { run = 0; bad++; badRun++; }
    if (run >= RULES.RUN_UP) { if (lv < top) { lv++; bad = 0; } run = 0; badRun = 0; }
    else if (badRun >= RULES.DOWN || bad > RULES.DOWN) { if (lv > 0) lv--; run = bad = badRun = 0; }
  }
  return lv;
}

function belief(answers) {
  const w = GRID.map(th => answers.reduce((s, a) => { const p = pRight(th, a); return s + Math.log(a.ok ? p : 1 - p); }, 0));
  const m = Math.max(...w), e = w.map(x => Math.exp(x - m)), t = e.reduce((a, b) => a + b, 0);
  return e.map(x => x / t);
}
// levels: [[d, d, …], …] the difficulty of every character of each level
export function estimate(answers, levels, top) {
  const b = belief(answers);
  const part = GRID.map(th => levels.map(ds => ds.reduce((s, d) => s + know(th, d), 0) / ds.length));       // share known, per θ and level
  const startAt = part.map(p => { const i = p.findIndex(x => x < RULES.KNOWN); return i < 0 || i > top ? top + 1 : i; });   // top + 1 = above every level asked
  const chance = {}; startAt.forEach((l, i) => { chance[l] = (chance[l] || 0) + b[i]; });
  const [level, sure] = Object.entries(chance).sort((x, y) => y[1] - x[1])[0];
  return { level: +level, sure, known: levels.map((_, l) => b.reduce((s, x, i) => s + x * part[i][l], 0)) };
}
export function finished(answers, levels, top) {
  if (answers.length >= RULES.MAX) return true;
  if (answers.length >= 6 && answers.slice(0, 6).every(a => !a.ok)) return true;           // clearly the very beginning: don't go on
  return answers.length >= RULES.MIN && estimate(answers, levels, top).sure >= RULES.SURE;
}

// Checking the levels skipped: hardest characters first, page by page. L0–L1 are the base of everything: every character is looked at.
// From level EARLY on, CLEAR pages in a row with nothing unknown = the rest is fine.
export const GAP = { PAGE: 12, CHECK: 2, CLEAR: 3, EARLY: 2 };
export const gapPages = chars => { const s = [...chars].sort((a, b) => b.d - a.d), out = []; for (let i = 0; i < s.length; i += GAP.PAGE) out.push(s.slice(i, i + GAP.PAGE)); return out; };
export const gapDone = (counts, pages, level) => counts.length >= pages || (level >= GAP.EARLY && counts.length >= GAP.CLEAR && counts.slice(-GAP.CLEAR).every(n => n === 0));
