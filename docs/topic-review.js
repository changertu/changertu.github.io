// Admin "Course plan → Topics": the topic lessons (course/topics.json, course/DESIGN.md 主题课).
// Same flow as course lessons — draft saved by itself → Review (checks + the owner's checklist) → Publish — but a topic
// lesson stands alone: no order, no new characters, and its words may use characters the course has not taught yet.
const { CHECKLIST, changesCard, clone, eq, fnv, clipMark, redoBtn } = await import('./plan-review.js' + new URL(import.meta.url).search);
const { makeTodos, todoBoard, loadTodoItems, courseUses, usesClip, flash } = await import('./plan-todo.js' + new URL(import.meta.url).search);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HAN = /[\u4e00-\u9fff]/g, han = s => s.match(HAN) || [];
const SNAP = ['after', 'title', 'titlePinyin', 'en', 'words', 'lines', 'question', 'scene'];
export const snapOf = X => clone(Object.fromEntries(SNAP.map(k => [k, X[k]])));
// fingerprint of everything but the picture (the picture is compared itself)
export const topicHash = X => fnv(JSON.stringify([X.after, X.title, X.titlePinyin, X.en, X.words.map(w => [w.w, w.py, w.en, w.pic, ...(w.rule ? [w.rule, w.ex] : [])]), X.lines.map(l => [l.s, l.zh, l.py, l.en]), [X.question.q, X.question.options, X.question.answer]]));
const reviewed = X => !!X.reviewed && X.reviewed.hash === topicHash(X) && eq(X.reviewed.scene, X.scene);
export const topicState = X => X.published && eq(X.published.snap, snapOf(X)) ? 'published' : reviewed(X) ? 'reviewed' : X.published ? 'changed' : 'draft';
const rePub = X => topicState(X) === 'published' && reviewed(X) && X.reviewed.at > X.published.at;
const ST = { draft: 'Draft', reviewed: 'Reviewed', published: 'Published', changed: 'Changed since publishing' };
// the same checks as scripts/topics_check.py; level = { character: the level that teaches it }
export function topicChecks(X, level) {
  const out = [], ok = c => (level[c] ?? 99) <= X.after, text = X.title + X.lines.map(l => l.zh).join(''), words = X.words.map(w => w.w);
  const inWords = new Set(words.join('')); let rest = text; for (const w of words) rest = rest.split(w).join('');
  const bad = [...new Set(han(text))].filter(c => !ok(c) && !inWords.has(c)), loose = [...new Set(han(rest))].filter(c => !ok(c) && inWords.has(c));
  if (bad.length) out.push(`Characters not taught by the end of L${X.after} and not in a topic word: ${bad.join('')}`);
  if (loose.length) out.push(`New characters used outside their topic word: ${loose.join('')}`);
  if (words.length < 1 || words.length > 5) out.push(`${words.length} topic words (3–5, at most 5)`);
  for (const w of words) if (!text.includes(w)) out.push(`Topic word not in the text: ${w}`);
  for (const [zh, py] of [[X.title, X.titlePinyin], ...X.lines.map(l => [l.zh, l.py]), ...X.words.map(w => [w.w, w.py])])
    if (han(zh).length !== py.split(/[\s,.!?]+/).filter(Boolean).length && !/儿/.test(zh)) out.push(`Pinyin does not match the characters: ${zh}`);
  if (X.lines.some(l => !l.zh || !l.py || !l.en)) out.push('A line is missing its Chinese, pinyin or English.');
  const marks = X.after <= 1 ? [...new Set(X.lines.flatMap(l => [...l.zh].filter(c => !/[\u4e00-\u9fff，。！？]/.test(c))))] : [];
  if (marks.length) out.push(`L0–L1 texts use only ，。！？ — found: ${marks.join(' ')}`);
  const qb = [...new Set(han(X.question.options.join('')))].filter(c => !ok(c));
  if (qb.length) out.push(`The question's options use characters not taught: ${qb.join('')}`);
  if (!(X.question.answer >= 1 && X.question.answer <= X.question.options.length)) out.push('The right option is not set.');
  return out;
}
let DATA = null, SHA = null, level = null, dirty = [], timer = null, saving = null, err = null, savedAt = '', editing = false, panel = false, ans = null, job = null, last = null, ADM = null;
addEventListener('beforeunload', e => { if (dirty.length || saving) { e.preventDefault(); e.returnValue = ''; } });
const paintSave = () => { const el = document.getElementById('tpSave'); if (!el) return; el.className = 'wb-save' + (err ? ' err' : '');
  el.textContent = err ? `Not saved: ${err.message}` : saving ? 'Saving draft…' : dirty.length ? 'Saving draft soon…' : savedAt ? `Draft saved ${savedAt}` : 'All changes saved'; };
const change = msg => { dirty.push(msg); if (err?.code !== 'stale') err = null; clearTimeout(timer); timer = setTimeout(() => flush().catch(() => {}), 2500); paintSave(); };
async function flush(head = 'Topic lessons draft') {
  clearTimeout(timer);
  if (saving) await saving.catch(() => {});
  if (!dirty.length) return;
  if (err?.code === 'stale') throw err;
  const n = dirty.length, out = clone(DATA); err = null;
  saving = ADM.saveTopics(out, `${head}\n\n${dirty.join('\n')}`, SHA).then(sha => { SHA = sha; dirty = dirty.slice(n); savedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); })
    .catch(e => { err = e; throw e; }).finally(() => { saving = null; paintSave(); });
  paintSave(); await saving;
  if (dirty.length) return flush(head);
}
const SPEAKERS = ['mia', 'leo', 'mom', 'dad', 'teacher', 'narrator'];

// ----- to-do items (docs/plan-todo.js): a topic lesson in the shape of a course lesson -----
const asLesson = X => ({ id: X.id, X, chars: [], words: X.words, exercises: [{ type: 'question', qs: [X.question] }], text: { title: X.title, titlePinyin: X.titlePinyin, en: X.en, lines: X.lines, scene: X.scene, reviewed: X.reviewed } });
const boardOf = (app, adm, redraw) => { const lessons = DATA.topics.flatMap(t => t.lessons).map(asLesson);
  return { lessons, ...todoBoard({ adm, app, redraw, lessons, esc, fnv, checks: A => topicChecks(A.X, level), uses: usesClip, alsoIn: clip => courseUses(app.course(), clip),
    TD: makeTodos({ fnv, qHash: A => fnv(JSON.stringify(A.X.question)), textState: A => topicState(A.X), reviewedNow: A => reviewed(A.X), soundVersion: app.soundVersion }) }) }; };
async function load(adm, app) {
  if (DATA) return;
  const [t, p] = await Promise.all([adm.loadTopics(), fetch('data/plan.json', { cache: 'no-cache' }).then(r => r.json()), loadTodoItems(adm), app.loadAhead()]);
  if (DATA) return;                                     // the other page asked at the same time
  level = {}; for (const L of p.lessons) for (const g of L.chars) level[g.c] = Math.min(level[g.c] ?? 99, L.level);
  DATA = t.data; SHA = t.sha;
}
// how many items wait in the topic lessons: shown on the course page's link "Topics"
export async function topicTodos(app, adm) { await load(adm, app); const b = boardOf(app, adm, () => {}); return new Set(b.lessons.flatMap(A => b.waiting(A)).map(it => it.id)).size; }
let jumpTo = null;

export async function topicPage(view, app, id, adm) {
  ADM = adm;
  if (!DATA) {
    view.innerHTML = '<p class="sub">Loading the topic lessons from GitHub…</p>';
    await load(adm, app);
    if (!location.hash.startsWith('#plan/topic')) return;
  }
  if (id !== last) { editing = false; panel = false; last = id; }
  const all = DATA.topics.flatMap(t => t.lessons), X = all.find(x => x.id === id) || all[0];
  const redraw = () => location.hash.startsWith('#plan/topic') && topicPage(view, app, location.hash.split('/')[1].replace(/^topics?-?/, ''), adm);
  const st = topicState(X), checks = topicChecks(X, level), rp = rePub(X), P = X.published;
  const faint = new Set(X.words.flatMap(w => [...w.w]).filter(c => (level[c] ?? 99) > X.after));
  const zh = s => [...s].map(c => faint.has(c) ? `<i class="pr-pre">${esc(c)}</i>` : esc(c)).join('');
  const snd = (key, text, role) => { const m = clipMark(app, key); return `<span class="wb-lbtn">${m.mark}<button class="pr-say" data-clip="${esc(key)}" data-text="${esc(text)}" aria-label="Hear" title="${esc(m.title)}">▶</button>${redoBtn(key, text, role)}</span>`; };
  const board = boardOf(app, adm, redraw), A = board.lessons.find(a => a.X === X);
  const inp = (path, v, ph, cls = '') => `<input class="${cls}" data-p="${path}" value="${esc(v)}" placeholder="${ph}" aria-label="${ph}">`;

  const rail = `<aside class="wb-rail"><div class="wb-railbody"><div class="wb-levels"><a class="wb-topics" href="#plan">‹ Course lessons</a></div><div class="wb-list">${DATA.topics.map(t =>
    `<div class="wb-unit"><span class="zh">${esc(t.zh)}</span> · ${esc(t.en)}</div>${t.lessons.map(L => { const s = rePub(L) ? 'reviewed' : topicState(L), n = L.published?.issues?.length; return `<button class="wb-row ${L === X ? 'on' : ''}" data-id="${esc(L.id)}"><b>L${L.after}</b><span class="zh">${esc(L.title)}</span><span class="pr-st st-${s}">${ST[s].split(' ')[0]}</span><span class="pr-flag">${board.chip(board.lessons.find(a => a.X === L))}${n ? `<i class="pub" title="Published with open problems">⚠${n}</i>` : ''}</span></button>`; }).join('')}`).join('')}</div></div></aside>`;
  const main = editing ? `<div class="pr-ted">
      <div class="pr-tedh"><label>Title ${inp('title', X.title, 'Title', 'zh')}</label><label>Pinyin ${inp('titlePinyin', X.titlePinyin, 'Pinyin')}</label><label>English ${inp('en', X.en, 'English')}</label></div>
      <h3>Text</h3>${X.lines.map((l, k) => `<div class="pr-tl" data-ln="${k}"><select data-p="lines.${k}.s" aria-label="Speaker">${SPEAKERS.map(s => `<option ${s === l.s ? 'selected' : ''}>${s}</option>`).join('')}</select>${inp(`lines.${k}.zh`, l.zh, '中文', 'zh')}${inp(`lines.${k}.py`, l.py, 'Pinyin')}${inp(`lines.${k}.en`, l.en, 'English')}<span class="pr-tlb"><button class="pr-qbtn" data-del="${k}" aria-label="Remove line">✕</button></span></div>`).join('')}
      <div class="row"><button class="pill" id="tpAdd">+ Line</button></div>
      <h3>Topic words</h3>${X.words.map((w, k) => `<div class="pr-tl tp-w" data-w="${esc(w.w)}">${inp(`words.${k}.w`, w.w, '词', 'zh')}${inp(`words.${k}.py`, w.py, 'Pinyin')}${inp(`words.${k}.en`, w.en, 'English')}${w.rule ? inp(`words.${k}.rule`, w.rule, 'Rule (*coloured*)') + inp(`words.${k}.ex`, w.ex, 'Example', 'zh') : ''}</div>`).join('')}
      <h3>Question</h3><div class="pr-tedh tp-q"><label>Question ${inp('question.q', X.question.q, 'Question')}</label>${X.question.options.map((o, k) => `<label>Option ${k + 1} ${inp(`question.options.${k}`, o, 'Option', 'zh')}</label>`).join('')}<label>Right option (number) ${inp('question.answer', X.question.answer, 'Number')}</label></div></div>`
    : `<p class="sub">${esc(X.titlePinyin)} · ${esc(X.en)} · appears after L${X.after}</p>
      <h3>Text</h3><ol class="pr-lines">${X.lines.map(l => `<li>${app.who(l.s)}<div><span class="zh">${zh(l.zh)}</span><small>${esc(l.py)}</small><small>${esc(l.en)}</small></div>${snd(`${l.s}|${l.zh}`, l.zh, l.s)}</li>`).join('')}</ol>
      <h3>Topic words <small>${X.words.length}</small></h3><div class="tp-words">${X.words.map(w => `<div class="tp-wc">${app.wordPic(w.pic)}<span class="zh">${zh(w.w)}</span><small>${esc(w.py)}</small><small>${esc(w.en)}</small>${w.rule ? `<small>${esc(w.rule.replace(/\*/g, ''))} ${esc(w.ex || '')}</small>` : ''}${snd(w.w, w.w, 'narrator')}</div>`).join('')}</div>
      <p class="sub wb-small">Faded = not taught by the end of L${X.after}: read as a whole word, never tested or reviewed.</p>
      <h3>Question</h3><p>${esc(X.question.q)}</p><ol class="pr-qs">${X.question.options.map((o, k) => `<li><span class="zh">${esc(o)}${k + 1 === X.question.answer ? ' ✓' : ''}</span></li>`).join('')}</ol>`;
  const canPub = st === 'reviewed' || rp, open = X.reviewed?.issues || [], picBad = X.reviewed?.checks.picture !== true;
  const steps = ['draft', 'reviewed', 'published'], at = rp ? 1 : st === 'changed' ? 0 : steps.indexOf(st);
  const ul = (a, k) => a.length ? `<ul class="pr-checks">${a.map(t => `<li class="${k}">${esc(t)}</li>`).join('')}</ul>` : '';
  const status = `<div class="card wb-card"><ol class="wb-steps">${steps.map((k, j) => `<li class="${j < at ? 'done' : j === at ? 'now' : ''}">${ST[k]}</li>`).join('')}</ol>
    ${P?.issues?.length ? `<div class="pr-pubwarn"><b>⚠ Published with open problems</b><ul>${P.issues.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
    ${job?.id === X.id ? '' : board.note(A)}${job?.id === X.id ? `<p class="wb-job">Publishing… ${esc(job.msg)}</p>`
      : canPub ? `<p class="sub">${open.length ? 'Reviewed with open problems:' : 'Reviewed, no open problems.'}</p>${ul(open, 'warn')}
        ${picBad ? ul(['The picture needs work: fix it, then review again.'], 'bad') : `${open.length ? '<label class="pr-force"><input type="checkbox" id="tpForce"> Publish anyway — it stays marked ⚠ until fixed and published again.</label>' : ''}<button class="btn wide" id="tpPub" ${job ? 'disabled' : ''}>Publish</button><p class="sub">Publishing makes the voice clips and updates the app (a few minutes).</p>`}<button class="link" id="tpRev">Review again</button>`
      : st === 'published' ? `<p class="sub">✓ This is the version children see.</p><a class="link" href="#topic-${esc(X.id)}">Open it as a child sees it</a>${P.issues?.length ? ' · <button class="link" id="tpRev">Review again</button>' : ''}`
      : `<p class="sub">${st === 'changed' ? 'Changed since it was published. Children still see the published version.' : 'Not published yet. Edits are saved as a draft automatically.'}</p><button class="btn wide" id="tpRev">Review</button>`}
    ${P && st !== 'published' && job?.id !== X.id ? '<button class="link" id="tpUndo">Undo all changes (back to the published version)</button>' : ''}</div>`;
  const review = `<div class="card wb-card"><h3>Review</h3><h4>1 · Automatic checks</h4>${checks.length ? ul(checks, 'bad') : '<p class="pr-ok">✓ No problems found</p>'}
    <h4>2 · Your check</h4>${X.textApproved?.hash === topicHash(X) ? `<p class="sub">You approved this text in chat on ${esc(X.textApproved.at)}. Check the picture.</p>` : '<p class="sub">Everything starts at OK. Tap Problem where something is wrong. The picture always needs your own answer.</p>'}
    <ol class="pr-cl">${CHECKLIST.map(([k, z, en]) => `<li data-cl="${k}"><div><b class="zh">${z}</b> <span class="sub">${esc(en)}</span></div><div class="pr-clb"><button class="pill" data-v="ok">OK</button><button class="pill" data-v="bad">Problem</button></div><input class="pr-clnote" placeholder="What is wrong (one line)" hidden></li>`).join('')}</ol>
    <div class="row"><button class="btn ghost" id="rvBack">Cancel</button><button class="btn" id="rvSave" disabled>Save review</button></div></div>`;
  view.innerHTML = `<div class="wb"><div class="wb-head"><h1>Topic lessons</h1><span id="tpSave" class="wb-save"></span><span class="wb-jobhead" id="tpJob">${job ? `Publishing ${esc(job.id)}… ${esc(job.msg)}` : ''}</span></div>
    <div class="wb-grid">${rail}<section class="wb-main card"><div class="pr-dh"><h2 class="wb-title"><span class="zh">${esc(X.title)}</span></h2><button class="pill sm ${editing ? 'on' : ''}" id="tpEdit">${editing ? 'Done' : 'Edit'}</button></div>${board.card(A)}${main}
      <div class="wb-sec"><h3>Picture</h3><button class="pill sm" id="tpPic">Edit picture</button></div><div class="pr-scene">${app.sceneSvg({ scene: X.scene })}</div><p class="sub">${esc(X.scene.alt || '')}</p></section>
      <aside class="wb-ops">${panel ? review : status}${P?.snap && st !== 'published' ? changesCard({ ...P.snap, qs: [P.snap.question] }, { ...X, qs: [X.question] }, P.at, app.sceneSvg) : ''}${panel ? '' : `<div class="card wb-card">${checks.length ? `<h4>Checks</h4>${ul(checks, 'bad')}` : '<p class="pr-ok">✓ Checks: no problems</p>'}</div>`}</aside></div></div>`;
  paintSave();
  const $ = s => view.querySelector(s), on = (s, fn) => $(s)?.addEventListener('click', fn);
  view.querySelectorAll('.wb-row').forEach(b => b.onclick = () => { location.hash = '#plan/topic-' + b.dataset.id; });
  view.querySelectorAll('[data-clip]').forEach(b => b.onclick = () => app.playKey(b.dataset.clip, b.dataset.text));
  view.querySelectorAll('[data-redo]').forEach(b => b.onclick = () => adm.openFix({ key: b.dataset.redo, text: b.dataset.text, role: b.dataset.role, onSaved: redraw }));
  board.wire(view, A, a => {                             // open the place an item points at
    if (a.k === 'sound') return app.recordItems().some(r => r.key === a.clip) ? void (location.hash = '#record/' + encodeURIComponent(a.clip)) : adm.openFix({ key: a.clip, text: a.text, role: a.role, onSaved: redraw });
    panel = false; editing = a.k !== 'picture';
    const i = X.lines.findIndex(l => l.zh === a.zh);
    jumpTo = a.k === 'line' ? `.pr-tl[data-ln="${i >= 0 ? i : Math.min(a.i, X.lines.length - 1)}"]` : a.k === 'word' ? `.tp-w[data-w="${CSS.escape(a.w)}"]` : { title: '.pr-tedh', questions: '.tp-q', picture: '.pr-scene' }[a.k] || '.pr-tl';
    redraw();
  });
  if (jumpTo) { const q = jumpTo; jumpTo = null; flash($(q) || $('.tp-w')); }
  on('#tpEdit', () => { editing = !editing; panel = false; redraw(); });
  view.querySelectorAll('[data-p]').forEach(el => el.onchange = () => {
    const path = el.dataset.p.split('.'), k = path.pop(), o = path.reduce((a, x) => a[x], X), v = el.dataset.p === 'question.answer' ? parseInt(el.value, 10) || null : el.value.trim();
    if (o[k] === v) return; o[k] = v; change(`${X.id}: ${el.dataset.p} → ${v}`); redraw(); });
  view.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const l = X.lines.splice(+b.dataset.del, 1)[0]; change(`${X.id}: line removed (${l.zh})`); redraw(); });
  on('#tpAdd', () => { X.lines.push({ s: 'mia', zh: '', py: '', en: '' }); change(`${X.id}: line added`); redraw(); });
  on('#tpPic', () => app.editScene({ id: X.id, title: X.title, en: X.en, lines: X.lines, scene: X.scene }, async sc => { X.scene = sc; change(`${X.id}: picture edited`); }, redraw));
  on('#tpUndo', () => { if (!confirm(`Undo all changes to ${X.title} since it was published?`)) return; Object.assign(X, clone(P.snap)); change(`${X.id}: back to the published version`); redraw(); });
  on('#tpRev', () => {
    const same = X.reviewed?.hash === topicHash(X) ? X.reviewed.checks : {}, picOk = X.reviewed && eq(X.reviewed.scene, X.scene);
    ans = Object.fromEntries(CHECKLIST.map(([k]) => [k, k === 'picture' ? (picOk ? same[k] ?? null : null) : same[k] ?? true])); editing = false; panel = true; redraw(); });
  if (panel) {
    const paint = () => { view.querySelectorAll('[data-cl]').forEach(li => { const v = ans[li.dataset.cl], n = li.querySelector('.pr-clnote');
        li.querySelector('[data-v="ok"]').classList.toggle('on', v === true); li.querySelector('[data-v="bad"]').classList.toggle('on', typeof v === 'string'); n.hidden = typeof v !== 'string'; if (typeof v === 'string' && n.value !== v) n.value = v; });
      $('#rvSave').disabled = Object.values(ans).some(v => v === null || v === ''); };
    view.querySelectorAll('[data-cl]').forEach(li => { const k = li.dataset.cl, n = li.querySelector('.pr-clnote');
      li.querySelector('[data-v="ok"]').onclick = () => { ans[k] = true; paint(); };
      li.querySelector('[data-v="bad"]').onclick = () => { if (typeof ans[k] !== 'string') ans[k] = ''; paint(); n.focus(); };
      n.oninput = () => { ans[k] = n.value.trim(); $('#rvSave').disabled = Object.values(ans).some(v => v === null || v === ''); }; });
    paint();
    on('#rvBack', () => { panel = false; redraw(); });
    on('#rvSave', () => { X.reviewed = { hash: topicHash(X), scene: clone(X.scene), at: new Date().toISOString(), by: 'owner', checks: { ...ans }, issues: [...checks, ...CHECKLIST.filter(([k]) => typeof ans[k] === 'string').map(([k, z]) => `${z}: ${ans[k]}`)] };
      change(`${X.id}: reviewed`); panel = false; app.toast('Review saved.'); A.text.reviewed = X.reviewed; board.saveReview(A, ans, CHECKLIST); });
  }
  on('#tpPub', async () => {
    const f = $('#tpForce'); if (f && !f.checked) return app.toast('Tick “Publish anyway” to publish with open problems.');
    const old = X.published ? clone(X.published) : null, back = () => { if (old) X.published = old; else delete X.published; };
    X.published = { at: new Date().toISOString(), by: 'owner', issues: [...open], snap: snapOf(X) }; dirty.push(`${X.id}: published`);
    job = { id: X.id, msg: 'saving' }; redraw();
    const fail = (t, d = '') => { job = null; redraw(); const w = document.createElement('div'); w.className = 'sheet-wrap mc-wrap'; w.innerHTML = `<div class="sheet pr-review" role="dialog" aria-modal="true"><p>${esc(t)}</p><pre>${esc(d)}</pre><div class="row"><button class="btn">Close</button></div></div>`; document.body.append(w); w.querySelector('button').onclick = () => w.remove(); };
    try { await flush(`Publish topic lesson ${X.id}`); }
    catch (e) { back(); dirty = dirty.filter(d => d !== `${X.id}: published`); return fail('Not published: the change could not be saved.', e.message); }
    try {
      const t0 = Date.now(), nonce = await adm.rebuild();
      const r = await adm.waitRebuild(nonce, () => { job.msg = `rebuilding the app and making voice clips, ${Math.round((Date.now() - t0) / 1000)} s`; const c = document.querySelector('.wb-job') , h = document.getElementById('tpJob'); if (c) c.textContent = `Publishing… ${job.msg}`; if (h) h.textContent = `Publishing ${job.id}… ${job.msg}`; });
      if (!r.ok) { back(); change(`${X.id}: publish undone (the app could not be rebuilt)`); await flush('Publish undone').catch(() => {}); return fail('Not published: the app could not be rebuilt, so children still see what they saw before. Send this to Claude:', r.error); }
      job = null; board.finish(`To-do: finished with ${X.id}`); redraw(); app.toast(`Published ${X.title}. The site updates in about a minute.`);
    } catch (e) { fail('Something went wrong while publishing. Reload the page and check the status; ask Claude if it looks wrong.', e.message || String(e)); }
  });
}
