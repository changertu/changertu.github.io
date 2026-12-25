// Run: node scripts/score_test.mjs  (how shadowing is scored: cost() and score() of docs/app.js). The sentences are written here, not
// taken from the course, so changing the course can't break it.
import fs from 'node:fs'; import assert from 'node:assert/strict';
const src = fs.readFileSync(new URL('../docs/app.js', import.meta.url), 'utf8'), C = JSON.parse(fs.readFileSync(new URL('../docs/data/course.json', import.meta.url), 'utf8'));
const HAN = /[㐀-鿿]/, grab = name => { const i = src.indexOf(name); assert.ok(i >= 0, name + ' not found in app.js'); return src.slice(i, src.indexOf('\n}\n', i) + 2); };
const line = re => src.match(re)[0].replace('const', 'var');
const score = new Function('C', 'HAN', line(/const DIG = .*\n/) + line(/const toneless = .*\n/) + grab('function cost(') + grab('function score(') + 'return score;')(C, HAN);
const tok = (zh, py) => { const p = py.split(' '); let k = 0; return [...zh].map(c => HAN.test(c) ? { c, py: p[k++] } : { c }); };
const mine = tok('这是我的。', 'zhè shì wǒ de'), nums = tok('一二三四五六七八九十。', 'yī èr sān sì wǔ liù qī bā jiǔ shí'), she = tok('他还没来。', 'tā hái méi lái');
const run = (t, heard, stars, lo, hi) => { const r = score(t, heard); console.log(t.map(x => x.c).join(''), '|', heard, '=>', r.pct, r.stars, r.marks.join(',')); assert.ok(r.pct >= lo && r.pct <= hi, `score ${r.pct}, expected ${lo}–${hi}`); assert.ok([].concat(stars).includes(r.stars), `stars ${r.stars}, expected ${stars}`); };
run(mine, '这是我的', 3, 100, 100);
run(mine, '这是我得', 3, 90, 100);                                    // the engine wrote a character that sounds the same
run(mine, '这是', [0, 1], 40, 60);                                    // half of it
run(mine, '', 0, 0, 0);
run(nums, '一二三四五六七八九十', 3, 100, 100); run(nums, '12345678910', 3, 90, 100);   // digits count as the words
run(she, '她还没来', 3, 90, 100);
run(mine, '嗯这是我的', [2, 3], 70, 100);                             // one extra word costs little
run(mine, '对我做了介绍那么我想说的是呢大家如果对我的研究感兴趣呢', 0, 0, 40);          // other talk scores low
console.log('score ok');
