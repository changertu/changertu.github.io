// To-do items of the Course plan workbench (course/DESIGN.md 待办清单): what is wrong, where, and how far the fix is.
// course/todos.json, apart from the plan, so a new item never collides with an edit of a text:
//   { id, lesson, at, what, fix, by, made, was, [fixed], [ok], [skip], [done], [cl] }
//   at    { k: 'line', i, zh } · { k: 'title' } · { k: 'char', c } · { k: 'word', w } · { k: 'questions' } · { k: 'picture' } · { k: 'whole' }
//         { k: 'sound', clip, text, role }: no lesson needed, it shows in every lesson that plays this clip
//   was   the part as it was when the problem was found: the item is Draft as soon as that part (not something else) has changed
//   ok / skip  "looks right" / "not needed", for the part as it was then; done = date it was finished (hidden from then on)
const j = JSON.stringify;
export const lineFp = l => j([l.s, l.zh, l.py, l.en]);

export function makeTodos({ fnv, qHash, textState, reviewedNow, soundVersion }) {
  const fp = (it, L) => {
    const a = it.at, T = L?.text;
    if (a.k === 'sound') return soundVersion(a.clip);
    if (!L) return '';
    if (a.k === 'line') return (T?.lines || []).map(lineFp).includes(it.was) ? it.was : 'x' + fnv(lineFp(T?.lines?.[Math.min(a.i, T.lines.length - 1)] || {}));
    if (a.k === 'title') return j([T?.title, T?.titlePinyin, T?.en]);
    if (a.k === 'char') { const g = L.chars.find(g => g.c === a.c); return g ? j([g.c, g.py, g.en]) : 'gone'; }
    if (a.k === 'word') { const w = L.words.find(w => w.w === a.w); return w ? j([w.w, w.py, w.en]) : 'gone'; }
    if (a.k === 'questions') return qHash(L);
    if (a.k === 'picture') return fnv(j(T?.scene || null));
    return 'whole';
  };
  // the part as it is now, to remember in a new item (a line: the line itself)
  const now = (at, L) => at.k === 'line' ? lineFp(L.text.lines[at.i]) : fp({ at }, L);
  // open → draft (changed) → reviewed (looked right) → done (children have it); a sound is heard at once, so checked = done
  const state = (it, L) => {
    if (it.done) return 'done';
    const cur = fp(it, L);
    if (it.skip !== undefined && it.skip === cur) return 'skipped';
    if (cur === it.was && !it.fixed) return 'open';
    if (it.at.k === 'sound') return it.ok === cur ? 'done' : 'draft';
    if (textState(L) === 'published') return 'done';
    return it.ok === cur || (reviewedNow(L) && (!it.fixed || L.text.reviewed.at >= it.fixed)) ? 'reviewed' : 'draft';
  };
  return { fp, now, state };
}

// The second sounds a lesson teaches, from its exercise "newSound" (只 zhǐ 只有), with the three clips of each.
export const newSounds = L => (L.exercises || []).filter(e => e.type === 'newSound').flatMap(e => e.targets || []).map(t => { const [c, py, w] = t.split(' '); return { c, py, w, key: `${c}|${py}`, hint: `${c}，${w}的${c}` }; });
export const usesClip = (L, clip, example = () => '') => (L.text?.lines || []).some(l => `${l.s}|${l.zh}` === clip) || L.words.some(w => w.w === clip)
  || newSounds(L).some(n => [n.key, n.hint, n.w].includes(clip))
  || L.chars.some(g => g.c === clip || example(L, g.c) === clip || (clip.startsWith(g.c + '，') && !clip.includes('|')));

export const WHERE = at => ({ line: `Line ${at.i + 1}`, title: 'Title', char: 'Character', word: 'Word', questions: 'Question', picture: 'Picture', whole: 'Whole lesson', sound: 'Sound', check: 'Check' })[at.k];
export const TODO_ST = { open: 'Open', draft: 'Draft', reviewed: 'Reviewed', done: 'Done', skipped: 'Not needed' };
