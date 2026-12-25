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

// ----- the list above a lesson's text, the same on the course page and the topic page -----
const S = { items: null, busy: 0, save: Promise.resolve(), add: false, showOld: false };
export const loadTodoItems = async adm => { S.items ??= (await adm.loadTodos()).items; };
const LIVE = ['open', 'draft', 'reviewed'], OVER = ['done', 'skipped'];
// where a clip plays in the other half of the course (published lessons): one fix counts there too
export const topicUses = (C, clip) => (C.topics || []).flatMap(t => t.lessons).filter(X => X.lines.some(l => `${l.s}|${l.zh}` === clip) || X.words.some(w => w.w === clip)).map(X => `topic ${X.title}`);
export const courseUses = (C, clip) => C.lessons.filter(L => L.lines.some(l => `${l.s}|${l.zh}` === clip) || L.newChars.some(n => n.slice(0, 3).includes(clip)) || (L.words || []).some(w => w.w === clip)).map(L => L.id);
export function flash(el) { if (!el) return; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('td-flash'); setTimeout(() => el.classList.remove('td-flash'), 2600); el.querySelector('input:not([type=checkbox]),textarea')?.focus({ preventScroll: true }); }

// lessons: the lessons of this page, in the shape of the course plan (id, chars, words, exercises, text); an item of a lesson
// that is not among them belongs to the other page and is never touched. checks(X): texts of failed automatic checks.
export function todoBoard({ adm, app, redraw, TD, lessons, esc, fnv, checks, uses, alsoIn }) {
  const at = Object.fromEntries(lessons.map(X => [X.id, X]));
  const clipIn = {}; for (const it of S.items) if (it.at.k === 'sound' && !it.done) clipIn[it.at.clip] ??= lessons.filter(X => uses(X, it.at.clip)).map(X => X.id);
  const stOf = it => it.at.k === 'check' ? (it.skip ? 'skipped' : 'open') : it.done ? 'done' : it.at.k !== 'sound' && !at[it.lesson]?.text ? null : TD.state(it, at[it.lesson]);
  // a failed automatic check is an item by itself, open until the check passes; the file keeps only that it was called "not needed"
  const byLesson = {}; for (const it of S.items) if (it.at.k !== 'check') for (const id of it.lesson ? [it.lesson] : clipIn[it.at.clip] || []) (byLesson[id] ||= []).push(it);
  const todosOf = X => [...checks(X).map(t => { const id = `check:${X.id}:${fnv(t)}`; return S.items.find(x => x.id === id) || { id, lesson: X.id, at: { k: 'check' }, what: t, by: 'check' }; }), ...byLesson[X.id] || []];
  const inState = (X, st) => todosOf(X).filter(it => st.includes(stOf(it))), waiting = X => inState(X, LIVE);
  // change items here at once, then in the file; items whose fix reached the children get their date
  const saveTodo = (fn, msg) => { const stamp = items => { fn(items); for (const it of items) if (!it.done && it.at.k !== 'check' && stOf(it) === 'done') it.done = new Date().toISOString(); };
    stamp(S.items); S.busy++; S.save = S.save.catch(() => {}).then(() => adm.saveTodos(stamp, msg)).then(d => { if (S.busy === 1) S.items = d.items; }, e => app.toast('To-do not saved: ' + e.message)).finally(() => { S.busy--; }); redraw(); };
  const finish = msg => { if (S.items.some(it => !it.done && it.at.k !== 'check' && stOf(it) === 'done')) saveTodo(() => {}, msg); };
  // The lesson's own to-do list, above the text. A tap on an item opens the place to change (jump); buttons move its state on.
  const card = L => {
    const all = todosOf(L), live = all.filter(it => LIVE.includes(stOf(it))), old = all.filter(it => OVER.includes(stOf(it)));
    const row = it => { const s = stOf(it), a = it.at, others = a.k === 'sound' ? [...(clipIn[a.clip] || []).filter(x => x !== L.id), ...alsoIn(a.clip)] : [];
      const over = s === 'done' || s === 'skipped';
      return `<li class="td-${s}"><span class="td-st">${TODO_ST[s]}</span>
        <button class="td-go" data-tdgo="${esc(it.id)}" ${over ? 'disabled' : ''}><b>${WHERE(a)}${a.text || a.zh || a.c || a.w ? ` · <span class="zh">${esc(a.text || a.zh || a.c || a.w)}</span>` : ''}</b> ${esc(it.what)}${it.fix ? `<small>${esc(it.fix)}</small>` : ''}${others.length ? `<small>Also heard in ${others.slice(0, 6).map(esc).join(', ')}${others.length > 6 ? ' …' : ''}: one fix counts for all.</small>` : ''}</button>
        <span class="td-btns">${a.k === 'sound' ? `<button class="pr-say" data-clip="${esc(a.clip)}" data-text="${esc(a.text)}" aria-label="Hear">▶</button>` : ''}
        ${a.k === 'whole' && s === 'open' ? `<button class="pill sm" data-tdset="fixed" data-id="${esc(it.id)}">Fixed</button>` : ''}
        ${s === 'draft' ? `<button class="pill sm" data-tdset="ok" data-id="${esc(it.id)}">${a.k === 'sound' ? 'Sounds right' : 'Looks right'}</button>` : ''}
        ${s === 'open' ? `<button class="pill sm" data-tdset="skip" data-id="${esc(it.id)}">Not needed</button>` : ''}
        ${s === 'skipped' ? `<button class="link" data-tdset="back" data-id="${esc(it.id)}">Put back</button>` : ''}</span></li>`; };
    const opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
    return `<section class="td-card ${live.length ? 'has' : ''}"><div class="wb-sec"><h3>To-do ${live.length ? `<small>${live.length}</small>` : '<small>nothing to fix</small>'}</h3><button class="pill sm" id="tdNew">${S.add ? 'Close' : '+ Add'}</button></div>
      ${S.add ? `<div class="td-form"><select id="tdAt" aria-label="Where">${opt('whole', 'Whole lesson')}${opt('picture', 'Picture')}${opt('title', 'Title')}${L.text.lines.map((l, i) => opt('line:' + i, `Line ${i + 1}: ${l.zh}`)).join('')}${L.text.lines.map((l, i) => opt('sline:' + i, `Sound of line ${i + 1}: ${l.zh}`)).join('')}${L.chars.map(g => opt('char:' + g.c, `Character ${g.c}`)).join('')}${L.words.map(w => opt('word:' + w.w, `Word ${w.w}`)).join('')}${L.words.map(w => opt('sword:' + w.w, `Sound of ${w.w}`)).join('')}${opt('questions', 'Question')}</select>
        <input id="tdWhat" placeholder="What is wrong"><button class="btn" id="tdOk">Add</button></div>` : ''}
      ${live.length ? `<ul class="td-list">${live.map(row).join('')}</ul>` : ''}
      ${old.length ? `<details ${S.showOld ? 'open' : ''} id="tdOld"><summary>Finished <small>${old.length}</small></summary><ul class="td-list">${old.map(row).join('')}</ul></details>` : ''}</section>`;
  };
  // Buttons and taps; open(at) opens the place an item points at.
  const wire = (view, L, open) => {
    const edit = (id, fn, msg) => saveTodo(items => { const it = items.find(x => x.id === id); if (it) fn(it); }, `To-do ${L.id}: ${msg}`);
    view.querySelector('#tdNew')?.addEventListener('click', () => { S.add = !S.add; redraw(); });
    view.querySelector('#tdOld')?.addEventListener('toggle', e => { S.showOld = e.target.open; });
    view.querySelector('#tdOk')?.addEventListener('click', () => {
      const what = view.querySelector('#tdWhat').value.trim(); if (!what) { view.querySelector('#tdWhat').focus(); return; }
      const [k, ...r] = view.querySelector('#tdAt').value.split(':'), v = r.join(':'), ln = L.text.lines[+v];
      const at = k === 'line' ? { k, i: +v, zh: ln.zh } : k === 'char' ? { k, c: v } : k === 'word' ? { k, w: v }
        : k === 'sline' ? { k: 'sound', clip: `${ln.s}|${ln.zh}`, text: ln.zh, role: ln.s } : k === 'sword' ? { k: 'sound', clip: v, text: v, role: 'narrator' } : { k };
      const made = new Date().toISOString(), it = { id: 'o' + Date.now().toString(36), ...(at.k === 'sound' ? {} : { lesson: L.id }), at, what, by: 'owner', made, was: TD.now(at, L) };
      S.add = false; saveTodo(items => { items.push(JSON.parse(j(it))); }, `To-do ${L.id}: ${what}`);
    });
    view.querySelectorAll('[data-tdset]').forEach(b => b.onclick = () => {
      const id = b.dataset.id, how = b.dataset.tdset, it0 = todosOf(L).find(x => x.id === id), t = new Date().toISOString();
      if (it0.at.k === 'check') return saveTodo(items => { const i = items.findIndex(x => x.id === id); if (how === 'back') { if (i >= 0) items.splice(i, 1); } else if (i < 0) items.push({ ...it0, skip: t }); }, `To-do ${L.id}: check ${how === 'back' ? 'put back' : 'not needed'}`);
      const cur = TD.fp(it0, at[it0.lesson]);
      edit(id, it => { if (how === 'skip') it.skip = cur; else if (how === 'back') delete it.skip; else if (how === 'fixed') it.fixed = t; else it.ok = cur; }, { skip: 'not needed', back: 'put back', fixed: 'fixed', ok: 'looks right' }[how]);
    });
    view.querySelectorAll('[data-tdgo]').forEach(b => b.onclick = () => open(todosOf(L).find(x => x.id === b.dataset.tdgo).at));
  };
  // After a review: problems of the checklist become items; one answered OK now is settled.
  const saveReview = (L, ans, checklist) => {
    const K = { picture: { k: 'picture' }, question: { k: 'questions' } }, t = L.text.reviewed.at, mine = x => x.lesson === L.id && x.cl && !x.done;
    const bad = checklist.filter(([id]) => typeof ans[id] === 'string'), was = Object.fromEntries(bad.map(([id]) => [id, TD.now(K[id] || { k: 'whole' }, L)]));
    if (!bad.length && !S.items.some(mine)) return redraw();
    saveTodo(items => {
      for (const [id, zh] of bad) { const old = items.find(x => mine(x) && x.cl === id);
        if (old) Object.assign(old, { what: `${zh}：${ans[id]}`, was: was[id], fixed: undefined, ok: undefined, skip: undefined });
        else items.push({ id: `r${Date.parse(t).toString(36)}${id}`, lesson: L.id, at: K[id] || { k: 'whole' }, what: `${zh}：${ans[id]}`, by: 'owner', made: t, was: was[id], cl: id }); }
      for (const x of items) if (mine(x) && ans[x.cl] === true) x.fixed ||= t;
    }, `To-do ${L.id}: from the review`);
  };
  const note = L => { const n = inState(L, ['open', 'draft']).length; return n ? `<p class="sub"><b>${n} to-do${n > 1 ? 's' : ''}</b> of this lesson still open or not checked (list above the text).</p>` : ''; };
  const chip = X => { const n = waiting(X).length; return n ? `<i class="td" title="${n} to-do${n > 1 ? 's' : ''}">${n}</i>` : ''; };
  return { waiting, saveReview, finish, card, wire, note, chip };
}
