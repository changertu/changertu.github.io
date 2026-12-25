// What the daily review asks from Level 3 on (course/DESIGN.md 每日复习 · 形式随级别变化, 2026-12-25). No page code here.
//   L3+    every second due character is asked inside a word: hear a word and pick it, or a "Pick the right word" question of a
//          finished lesson, in turn. The answer counts for the character, on the same schedule as always.
//   L5–L6  also 2 sentence patterns (linking words / find the mistake) and 1 "What happened first?" a day, from finished lessons.
//          Patterns have review cards like characters: pats[key] = { box, due, t, last: [lesson ids asked, newest last] }.
const HAN = /[㐀-鿿]/, LINKS = ['因为', '虽然', '如果', '只要', '只有', '即使', '不管', '不是', '不但'];

/** The pattern a practice question is about: 因为, 虽然 … / 其他 (rare linking words) / 把被 / 的地得 / 介词; null for other questions. */
export function patternOf(q) {
  const a = q.options?.[q.answer - 1] || '';
  if (q.t === 'connector') return LINKS.find(w => a.startsWith(w)) || '其他';
  if (q.t !== 'fixError') return null;
  return /^[把被]$/.test(a) ? '把被' : /^[的地得]$/.test(a) ? '的地得' : '介词';
}

/** Words that can be heard and picked: [{ w, py }] of finished lessons and of levels below this one, learned characters only, with a voice. */
export function wordList(lessons, { done, learned, level, audio }) {
  const seen = new Set(), out = [];
  for (const L of lessons) if (done[L.id] || L.level < level) for (const w of L.words || [])
    if (w.w.length > 1 && audio[w.w] && !seen.has(w.w) && [...w.w].every(c => !HAN.test(c) || learned.has(c))) { seen.add(w.w); out.push({ w: w.w, py: w.py || '' }); }
  return out;
}

const plain = p => p.normalize('NFD').replace(/[̀-ͯ\s]/g, '').toLowerCase();
/** Three other words to choose from: same length first, with a character in common or one that looks alike; never one that sounds the same. */
export function otherWords(x, words, looks, shuffle) {
  const near = new Set([...x.w].flatMap(c => [c, ...(looks(c) || '')]));
  const score = o => (o.w.length === x.w.length ? 4 : 0) + ([...o.w].some(c => x.w.includes(c)) ? 2 : 0) + ([...o.w].some(c => near.has(c)) ? 1 : 0);
  const ok = shuffle(words.filter(o => o.w !== x.w && plain(o.py) !== plain(x.py) && !o.w.includes(x.w) && !x.w.includes(o.w)));
  return ok.map(o => [score(o), o.w]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(r => r[1]);
}

/** The items for the due characters: { t: 'c' } the character alone, { t: 'w', w } heard word, { t: 'p', lid, k } fill-in question.
 *  isNew(c): not met yet (asked alone). fills: may "Pick the right word" be used? */
export function charItems(chars, { lessons, done, words, isNew, fills, plainItem, shuffle }) {
  const fill = {};
  if (fills) for (const L of lessons) if (done[L.id]) (L.practice || []).forEach((q, k) => { if (q.t === 'fillWord') for (const c of new Set(q.options[q.answer - 1])) (fill[c] ||= []).push({ lid: L.id, k }); });
  let turn = 0, asWord = false, n = 0; const used = new Set();
  return chars.map(c => {
    const alone = () => plainItem(c, n++);
    if (isNew(c)) return alone();
    asWord = !asWord; if (!asWord) return alone();
    const ws = words.length > 3 ? shuffle(words.filter(x => x.w.includes(c) && !used.has(x.w))) : [], fs = shuffle((fill[c] || []).filter(f => !used.has(f.lid + '/' + f.k)));
    if (!ws.length && !fs.length) { asWord = false; return alone(); }                    // no word yet: the next character gets the turn
    if (fs.length && (turn++ % 2 || !ws.length)) { used.add(fs[0].lid + '/' + fs[0].k); return { t: 'p', c, ...fs[0] }; }
    used.add(ws[0].w); return { t: 'w', c, w: ws[0].w };
  });
}

/** L5–L6: up to n pattern questions + one sentence order: [{ t: 'g', key, lid, k }, …, { t: 's', lid, k }].
 *  Due patterns first (new ones are due at once); when fewer are due, the ones not asked for the longest time. */
export function patternItems({ lessons, done, pats, today, n = 2, shuffle }) {
  const by = {}, orders = [];
  for (const L of lessons) if (done[L.id]) (L.practice || []).forEach((q, k) => {
    if (q.t === 'sentenceOrder') orders.push({ lid: L.id, k }); else { const p = patternOf(q); if (p) (by[p] ||= []).push({ lid: L.id, k, kind: q.t }); }
  });
  const fresh = (list, last = []) => { const age = x => last.lastIndexOf(x.lid); return shuffle(list).sort((a, b) => age(a) - age(b))[0]; };   // never asked first, then the longest ago
  const card = p => pats[p] || { box: 1, due: '', t: 0 }, isDue = p => card(p).due <= today;
  const queue = shuffle(Object.keys(by)).sort((a, b) => isDue(b) - isDue(a) || (isDue(a) ? card(a).box - card(b).box || card(a).due.localeCompare(card(b).due) : 0) || (card(a).t || 0) - (card(b).t || 0));
  const out = [];
  while (out.length < n && queue.length) {
    const kinds = new Set(out.map(x => x.kind)), at = Math.max(0, queue.findIndex(p => isDue(p) === isDue(queue[0]) && !kinds.has(by[p][0].kind)));   // one of each kind when it can be
    const p = queue.splice(at, 1)[0]; out.push({ t: 'g', key: p, ...fresh(by[p], pats[p]?.last) });
  }
  const s = orders.length ? fresh(orders, pats.order?.last) : null;
  return [...out.map(({ kind, ...x }) => x), ...(s ? [{ t: 's', key: 'order', ...s }] : [])];
}

/** A pattern was answered. A right answer before its day changes nothing on the schedule; a wrong one brings it back tomorrow. */
export function markPattern(card, ok, { lid, ivl, grad, never, addDays, today, now }) {
  const r = { box: 1, due: today, ...card };
  if (!ok) { r.box = 1; r.due = addDays(1); }
  else if (r.due <= today) { r.box = Math.min(grad, r.box + 1); r.due = r.box === grad ? never : addDays(ivl[r.box]); }
  r.last = [...(r.last || []).filter(x => x !== lid), lid].slice(-60); r.t = now;
  return r;
}
