// Admin "Course plan": review and edit the whole course plan (course/plan.json, first made by scripts/plan_draft.py).
// Read: plan by level, one lesson's targets, exercises, text and checks; search any character, word or grammar point.
// Edit: change pinyin / English, remove, move or add characters, words, patterns and grammar points. Every change is kept
// in this browser until saved; "Review and save" shows what the changes do to the whole course before saving to GitHub.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tag = g => `${g.hsk ? `<i class="pr-hsk">HSK ${esc(g.hsk)}</i>` : ''}${g.tb ? `<i class="pr-tb">统编${esc(g.tb)}</i>` : ''}`;
const HANRE = /[一-鿿]/;
// One plan (2026-12-24): the new course replaced the old one; levels still being written are drafts in it.
const dkey = () => 'shadowchinese.planDraft.2';
// Exercise types. auto = made by the app from the lesson's characters / words / text (nothing to write);
// fields = what one question of this type needs. built = the app can show it today (others can be written now, used later).
export const TYPES = {
  meet:         { zh: '认识生字 + 找字', en: 'New characters + Quick check', built: true, auto: 'the lesson’s new characters' },
  check:        { zh: '听音选字 / 看字选读音', en: 'Character check', built: true, auto: 'the lesson’s new characters' },
  shadow:       { zh: '影子跟读', en: 'Shadow the text', built: true, auto: 'the lesson text' },
  wordRead:     { zh: '词语认读', en: 'Read the new words', built: true, auto: 'the lesson’s new words' },
  newSound:     { zh: '新读音', en: 'A new sound of a known character', built: true, auto: 'course/new_sounds.json, in the first lesson that uses the sound' },
  question:     { zh: '理解题（单选）', en: 'Comprehension: pick one', built: true, fields: [['q', 'Question (English)'], ['options', 'Options, one per line', 'list'], ['answer', 'Right option (number)', 'num']] },
  match:        { zh: '理解题（配对）', en: 'Comprehension: match pairs', built: true, fields: [['q', 'Question (English)'], ['pairs', 'Pairs, one per line: left = right', 'pairs']] },
  wordMatch:    { zh: '词语配对 / 连线', en: 'Match the words', built: true, auto: 'the new words and their English (a review story: words of the whole unit)' },
  wordBuild:    { zh: '看字说词（组词）', en: 'See a character, say a word with it', fields: [['c', 'Character'], ['answers', 'Accepted words, one per line', 'list']] },
  fillWord:     { zh: '选词填空', en: 'Pick the word for the gap', fields: [['s', 'Sentence, gap as ＿'], ['options', 'Options, one per line', 'list'], ['answer', 'Right option (number)', 'num']] },
  reorder:      { zh: '连词成句', en: 'Put the words in order', fields: [['pieces', 'Words in the right order, one per line', 'list']] },
  connector:    { zh: '选关联词', en: 'Pick the linking words', fields: [['s', 'Sentence, gaps as ＿'], ['options', 'Options, one per line', 'list'], ['answer', 'Right option (number)', 'num']] },
  makeSentence: { zh: '造句', en: 'Make a sentence with the pattern', fields: [['pattern', 'Pattern, e.g. 因为……所以……'], ['prompt', 'Prompt for the child'], ['sample', 'A good answer']] },
  fixError:     { zh: '改错', en: 'Find and fix the mistake', fields: [['wrong', 'Sentence with a mistake'], ['right', 'Corrected sentence'], ['why', 'Why (short)']] },
  sentenceOrder:{ zh: '句子排序', en: 'Put the sentences in order', fields: [['sentences', 'Sentences in the right order, one per line', 'list']] },
  reading:      { zh: '段落阅读理解', en: 'Reading comprehension', fields: [['q', 'Question'], ['options', 'Options, one per line', 'list'], ['answer', 'Right option (number)', 'num']] },
  freeTalk:     { zh: '根据主题自由表达', en: 'Talk freely about the topic', fields: [['topic', 'Topic / prompt'], ['hints', 'Helpful words, one per line', 'list']] },
};
const qformHtml = (T, f) => `<div class="pr-qform card">${(T.fields || []).map(([k, label, kind]) => {
  const v = f.q[k]; const val = kind === 'list' ? (v || []).join('\n') : kind === 'pairs' ? (v || []).map(p => p.join(' = ')).join('\n') : (v ?? '');
  return `<label>${esc(label)}${kind === 'list' || kind === 'pairs' ? `<textarea data-f="${k}" data-kind="${kind}" rows="4">${esc(val)}</textarea>` : `<input data-f="${k}" data-kind="${kind || 'text'}" value="${esc(val)}">`}</label>`; }).join('')}
  <div class="row"><button class="btn ghost" id="qX">Cancel</button><button class="btn" id="qOk">Apply</button></div></div>`;
const SPEAKERS = ['mia', 'leo', 'mom', 'dad', 'teacher', 'narrator'];
const textEditor = T => `<div class="pr-ted card">
  <div class="pr-tedh"><label>Title <input data-tt="title" value="${esc(T.title)}"></label><label>Pinyin <input data-tt="titlePinyin" value="${esc(T.titlePinyin)}"></label><label>English <input data-tt="en" value="${esc(T.en)}"></label><label>Preview characters (max 2) <input data-tt="preview" value="${esc((T.preview || []).join(''))}"></label></div>
  ${T.lines.map((ln, k) => `<div class="pr-tl" data-ln="${k}">
    <select data-lf="s">${SPEAKERS.map(x => `<option ${x === ln.s ? 'selected' : ''}>${x}</option>`).join('')}</select>
    <input class="zh" data-lf="zh" value="${esc(ln.zh)}" placeholder="中文">
    <span class="pr-tlpy"><input data-lf="py" value="${esc(ln.py)}" placeholder="pinyin"><button class="pr-qbtn" data-lauto="${k}" title="Make pinyin from the Chinese">Auto</button></span>
    <input data-lf="en" value="${esc(ln.en)}" placeholder="English">
    <span class="pr-tlb"><button class="pr-qbtn" data-lmv="${k}:-1" aria-label="Up">↑</button><button class="pr-qbtn" data-lmv="${k}:1" aria-label="Down">↓</button><button class="pr-qbtn" data-ldel="${k}" aria-label="Remove line">✕</button></span></div>`).join('')}
  <div class="row"><button class="pill" id="lAdd">+ Line</button></div></div>`;
const typeOf = e => TYPES[e.type] || { zh: e.zh || e.type, en: e.en || '', fields: [] };
const qText = (T, q) => (T.fields || []).map(([k, , kind]) => { const v = q[k]; if (v == null || v === '') return '';
  return kind === 'list' ? v.join(' / ') : kind === 'pairs' ? v.map(p => p.join(' = ')).join(' · ') : kind === 'num' ? `✓ ${v}` : v; }).filter(Boolean).join(' — ');
// PLAN = the plan as last saved to GitHub (PLANSHA = its file fingerprint); DRAFT = what the page shows, with CHANGES not saved yet.
// editSec = the part of the open lesson being edited ('text' | 'targets' | 'exercises'); panel = 'review' while reviewing.
import { makeTodos, newSounds, usesClip, WHERE, TODO_ST } from './plan-todo.js';
let TODOS = null, todoBusy = 0, todoSave = Promise.resolve(), todoAdd = false, todoDone = false, onlyTodos = false, jumpTo = null;
let PLAN = null, PLANSHA = null, DRAFT = null, CHANGES = [], filter = 'all', query = '', todo = false, railOpen = true,
  editSec = null, sel = null, qform = null, panel = null, reviewAns = null, ADM = null, APP = null;   // qform = { ei, qi } (qi = -1: new)
let saving = null, saveErr = null, saveTimer = null, savedAt = '', job = null;

export const clone = o => JSON.parse(JSON.stringify(o));
// Text status (course/DESIGN.md 课文状态): a fingerprint of what the child sees; any edit changes it, so an edited text
// drops back to Draft by itself. Same function as scripts/text_hash.py.
export const textHash = T => {
  const s = [T.title, T.titlePinyin, T.en, (T.preview || []).join('')].join('|') + '\n' + T.lines.map(l => [l.s, l.zh, l.py, l.en].join('\t')).join('\n');
  let h = 0x811c9dc5; for (const b of new TextEncoder().encode(s)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
};
// Status flow (course/DESIGN.md 课文状态与发布): Draft → Review (automatic checks + the owner's checklist) → Publish.
// text.reviewed = { hash, qhash, at, by, checks, issues }  — what was reviewed: the text and the exercises (qhash)
// text.picture = { at, scene }                              — the picture was marked done for exactly this scene
// text.published = { hash, at, issues, forced, picture, snap } — snap is what children see (scripts/publish_snap.py)
const STATUS_KEYS = ['reviewed', 'confirmed', 'published', 'picture', 'aiReviewed'];
export const fnv = s => { let h = 0x811c9dc5; for (const b of new TextEncoder().encode(s)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const qHash = L => fnv(JSON.stringify(L.exercises || []));
export const eq = (a, b) => { if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined);
  return ka.length === kb.length && ka.every(k => eq(a[k], b[k])); };
// what children see of a lesson: same fields as snap_of() in scripts/publish_snap.py
const snapOf = L => clone({ chars: L.chars, words: L.words, exercises: L.exercises || [], text: Object.fromEntries(Object.entries(L.text).filter(([k]) => !STATUS_KEYS.includes(k))) });
const ST = { draft: 'Draft', reviewed: 'Reviewed', published: 'Published', changed: 'Changed since publishing' };
// "What changed": the draft beside the version children see, only the parts that differ. was / now have the same shape:
// { title, titlePinyin, en, lines, chars, words, preview, qs: [{ q, options, answer }], scene }; at = when it was published
export function changesCard(was, now, at, sceneSvg) {
  const out = [], sec = (h, x) => x && out.push(`<h4>${h}</h4>${x}`);
  const row = (k, a, b = '') => `<li class="${k}"><b aria-label="${{ del: 'before', add: 'now', same: 'not changed' }[k]}">${{ del: '−', add: '+', same: '' }[k]}</b><div>${a}${b ? `<small>${b}</small>` : ''}</div></li>`;
  const list = x => x ? `<ul class="wb-diff">${x}</ul>` : '', z = t => `<span class="zh">${esc(t)}</span>`;
  const head = ['title', 'titlePinyin', 'en'].filter(k => was[k] !== now[k]);
  sec('Title', list(head.map(k => row('del', k === 'title' ? z(was[k]) : esc(was[k])) + row('add', k === 'title' ? z(now[k]) : esc(now[k]))).join('')));
  // the text: longest common run of same sentences, so an added sentence does not mark everything after it
  const A = was.lines, B = now.lines, same = (a, b) => a.s === b.s && a.zh === b.zh;
  const t = Array.from({ length: A.length + 1 }, () => Array(B.length + 1).fill(0));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) t[i][j] = same(A[i], B[j]) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  let i = 0, j = 0, h = '', kept = 0; const say = l => `<i>${esc(l.s)}</i> ${z(l.zh)}`;
  while (i < A.length || j < B.length) {
    if (i < A.length && j < B.length && same(A[i], B[j])) {
      const f = ['py', 'en'].filter(k => A[i][k] !== B[j][k]);
      h += row('same', say(B[j]), f.map(k => `<del>${esc(A[i][k])}</del> → <ins>${esc(B[j][k])}</ins>`).join('<br>')); if (!f.length) kept++; i++; j++;
    } else if (i < A.length && (j >= B.length || t[i + 1][j] >= t[i][j + 1])) h += row('del', say(A[i++]));
    else { h += row('add', say(B[j]), esc(B[j].en)); j++; }
  }
  if (kept < A.length || A.length !== B.length) sec(`Text <small>${kept} of ${B.length} sentences not changed</small>`, list(h));
  const group = (name, a = [], b = [], key) => {
    const gone = a.filter(x => !b.some(y => y[key] === x[key])), come = b.filter(y => !a.some(x => x[key] === y[key]));
    const edit = b.filter(y => { const x = a.find(q => q[key] === y[key]); return x && !eq(x, y); });
    sec(name, list(gone.map(x => row('del', z(x[key]))).join('') + come.map(x => row('add', z(x[key]))).join('') + edit.map(x => row('same', z(x[key]), 'pinyin, meaning or tags edited')).join(''))
      || (!eq(a, b) ? '<p class="sub">Only the order changed.</p>' : ''));
  };
  group('New characters', was.chars, now.chars, 'c'); group('Words', was.words, now.words, 'w');
  group('Preview characters', (was.preview || []).map(c => ({ c })), (now.preview || []).map(c => ({ c })), 'c');
  const q = x => `${esc(x.q || '')}<br>${(x.options || []).map((o, k) => z(o) + (k + 1 === x.answer ? ' ✓' : '')).join(' · ')}`;
  if (!eq(was.qs, now.qs)) sec('Questions', list(was.qs.filter(x => !now.qs.some(y => eq(x, y))).map(x => row('del', q(x))).join('') + now.qs.filter(x => !was.qs.some(y => eq(x, y))).map(x => row('add', q(x))).join('')) || '<p class="sub">Only the order changed.</p>');
  if (!eq(was.scene, now.scene)) sec('Picture', `<div class="wb-pics"><figure>${sceneSvg({ scene: was.scene })}<figcaption>− Before</figcaption></figure><figure>${sceneSvg({ scene: now.scene })}<figcaption>+ Now</figcaption></figure></div>`);
  return `<details class="card wb-card wb-changes" open><summary>What changed <small>since publishing${at ? ` on ${esc(at.slice(0, 10))}` : ''}</small></summary>
    ${out.join('') || '<p class="sub">Only small settings of the exercises or text changed.</p>'}</details>`;
}
const sideOf = S => ({ ...S.text, chars: S.chars, words: S.words, qs: (S.exercises || []).flatMap(e => e.qs || []) });
const isLive = L => !!L.text?.published;                       // children see a published version (maybe an older one)
// the owner's review (Review button) of exactly this text and these exercises; older 'reviewed' records came from the
// independent reviewer before the Review button existed and do not count
const reviewedNow = L => { const R = L.text.reviewed; return !!(R && R.by === 'owner' && R.qhash && R.hash === textHash(L.text) && R.qhash === qHash(L)); };
const textState = L => { const T = L.text; if (!T) return null; const P = T.published;
  if (P && (P.snap ? eq(P.snap, snapOf(L)) : P.hash === textHash(T))) return 'published';
  if (reviewedNow(L)) return 'reviewed';
  return P ? 'changed' : 'draft'; };
const pictureOk = L => { const T = L.text, s = T.scene;
  return !!((T.picture && eq(T.picture.scene, s)) || (T.published?.snap && eq(T.published.snap.text.scene, s))); };
const pubIssues = L => L.text?.published?.issues || [];
// The owner's checklist (course/TEXT_REVIEW.md): what a script cannot judge.
export const CHECKLIST = [
  ['natural', '自然', 'Would a child or parent of 8–12 really say each line in this scene? Nothing forced to fit the characters.'],
  ['standalone', '不靠图也能懂', 'Every line makes sense without the picture: 大的 / 这个 / 那儿 refer to something already named.'],
  ['collocation', '搭配成立', 'Measure words, verb–object and adjective–noun pairs all work (not 大的水).'],
  ['logic', '逻辑连贯', 'One small complete story; clear who says what and why; no sudden jumps.'],
  ['repeat', '不机械重复', 'No lines echoed just to repeat characters.'],
  ['positive', '内容积极', 'Sharing, politeness, caring, honesty; conflicts end well.'],
  ['english', '英文忠实', 'The English says what the Chinese says — nothing added or missing — and reads naturally.'],
  ['pinyin', '拼音准确', 'Tones, 一/不 tone changes, light tones and 儿 by word (see the pinyin hints above).'],
  ['picture', '插图', 'The picture is drawn and fits the text (it shows what the text needs; the text does not depend on it). If it needs changing, mark a problem: the lesson cannot be published until it is fixed and reviewed again.'],
  ['question', '理解题', 'Tests understanding, not memory of a line; one right answer from the text alone; options are readable.'],
];
// Extra automatic checks on the text and its questions, on top of derive()'s checks.
// Returns [kind, message]: 'bad' / 'warn' are problems; 'hint' is only a hint (pinyin differs from the dictionary).
async function textChecks(L, i, D) {
  const out = [...D.checks[i].filter(([k, t]) => (k === 'bad' || k === 'warn') && !t.startsWith('Not brought back')),
    ...D.checks[i].filter(([k, t]) => k === 'info' && (t.startsWith('New characters only once') || t.startsWith('New words not'))).map(([, t]) => ['hint', t])];
  const T = L.text, bare = s => s.replace(/[^\u4e00-\u9fff]/g, '');
  // mechanical repetition: the same line twice, or a line that only echoes the line before
  const seenL = new Map();
  T.lines.forEach((ln, k) => { const b = bare(ln.zh); if (!b) return;
    if (seenL.has(b)) out.push(['warn', `Line ${k + 1} repeats line ${seenL.get(b) + 1}: ${ln.zh}`]); else seenL.set(b, k);
    const p = k ? bare(T.lines[k - 1].zh) : ''; if (p && b !== p && b.length >= 4 && p.length >= 4 && (p.includes(b) || b.includes(p))) out.push(['warn', `Line ${k + 1} echoes line ${k}: ${T.lines[k - 1].zh} / ${ln.zh}`]); });
  // preview characters must really be used in the text (or the title)
  const inText = T.title + T.lines.map(l => l.zh).join('');
  const unusedPre = (T.preview || []).filter(c => !inText.includes(c));
  if (unusedPre.length) out.push(['bad', `Preview characters not used in the text: ${unusedPre.join('')} (remove them from the preview list)`]);
  // comprehension questions: there is one, options use only characters taught by the end of this lesson
  const qx = (L.exercises || []).filter(e => e.type === 'question' || e.type === 'match');
  if (!qx.some(e => (e.qs || []).length)) out.push(['warn', 'No comprehension question written.']);
  const known = D.known[i];
  for (const e of qx) (e.qs || []).forEach((q, k) => {
    const opts = [...(q.options || []), ...(q.pairs || []).map(p => p[1])];
    const bad = [...new Set(opts.join('').match(/[\u4e00-\u9fff]/g) || [])].filter(c => !known.has(c));
    if (bad.length) out.push(['bad', `Question ${k + 1}: options use characters not taught by here: ${bad.join('')}`]);
    if (e.type === 'question' && !(q.answer >= 1 && q.answer <= (q.options || []).length)) out.push(['bad', `Question ${k + 1}: the right option is not set`]);
  });
  // pinyin against the dictionary (pinyin-pro): only hints — polyphonic characters and light tones can differ
  try {
    const { pinyin } = await import('./vendor/pinyin-pro/index.mjs');
    const norm = p => p.normalize('NFC').toLowerCase().replace(/v/g, 'ü');
    for (const [k, ln] of T.lines.entries()) {
      const hz = [...bare(ln.zh)], dict = pinyin(hz.join(''), { toneType: 'symbol', type: 'array' }).map(norm);
      const given = norm(ln.py).replace(/[^a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüńňǹ\s]/g, ' ').split(/\s+/).filter(Boolean);
      const diff = []; let j = 0;
      for (let c = 0; c < hz.length; c++, j++) {
        if (hz[c + 1] === '儿' && given[j] === dict[c] + 'r') { c++; continue; }
        // a light tone in running text (谢谢 xiè xie, 里 li) is fine: only other letters or two different tones are hinted
        const g = given[j] || '', d = dict[c], base = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ü/g, 'v'), toned = x => base(x) !== x.normalize('NFD').replace(/ü/g, 'v').replace(/\u0308/g, '');
        if (g !== d && (base(g) !== base(d) || (toned(g) && toned(d)))) diff.push(`${hz[c]} ${g || '—'} (dictionary ${d})`);
      }
      if (j !== given.length) diff.push(`${given.length} syllables for ${hz.length} characters`);
      if (diff.length) out.push(['hint', `Pinyin, line ${k + 1}: ${diff.join(' · ')}`]);
    }
  } catch (e) { out.push(['hint', 'Pinyin check could not run: ' + (e.message || e)]); }
  return out;
}
// Unsaved changes are kept in this browser too (until saved), tied to the plan version they were made on.
const keep = () => { try { if (CHANGES.length) localStorage.setItem(dkey(), JSON.stringify({ base: PLANSHA, plan: DRAFT, changes: CHANGES })); else localStorage.removeItem(dkey()); } catch (e) { /* full */ } };
// Every edit is saved to GitHub as a draft by itself, a few seconds after the last change (children see only published lessons).
const change = text => { CHANGES.push(text); keep(); scheduleSave(); paintSave(); };
function scheduleSave(ms = 2500) { clearTimeout(saveTimer); if (saveErr?.code !== 'stale') saveTimer = setTimeout(() => flush().catch(() => {}), ms); }
function flush(head = 'Course plan draft') {
  clearTimeout(saveTimer);
  if (saving) return saving.then(() => flush(head), () => flush(head));   // after the save in progress, save what came since
  if (!CHANGES.length) return Promise.resolve();
  if (saveErr?.code === 'stale') return Promise.reject(saveErr);
  const n = CHANGES.length, msgs = CHANGES.slice(0, n), out = clone(DRAFT);
  out.savedAt = new Date().toISOString(); out.stats = statsOf(out); saveErr = null;
  saving = ADM.savePlan(out, `${head}: ${n} change${n > 1 ? 's' : ''}\n\n${msgs.slice(0, 40).join('\n')}`, PLANSHA)
    .then(sha => { PLAN = out; PLANSHA = sha; DRAFT.savedAt = out.savedAt; DRAFT.stats = out.stats; CHANGES = CHANGES.slice(n); keep();
      savedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); })
    .catch(e => { saveErr = e; throw e; })
    .finally(() => { saving = null; paintSave(); if (CHANGES.length && !saveErr) scheduleSave(); });
  paintSave();
  return saving;
}
function paintSave() {
  const el = document.getElementById('prSave'); if (!el) return;
  el.className = 'wb-save' + (saveErr ? ' err' : '');
  el.innerHTML = saveErr ? `Not saved: ${esc(saveErr.message)}${saveErr.code === 'stale' ? '' : ' <button class="link" id="prRetry">Try again</button>'}`
    : saving ? 'Saving draft…' : CHANGES.length ? 'Saving draft soon…' : savedAt ? `Draft saved ${esc(savedAt)}` : 'All changes saved';
  el.querySelector('#prRetry')?.addEventListener('click', () => { saveErr = null; flush().catch(() => {}); });
}
addEventListener('beforeunload', e => { if (CHANGES.length || saving) { flush().catch(() => {}); e.preventDefault(); e.returnValue = ''; } });
const statsOf = P => { const stats = {};
  for (const L of P.lessons) {
    const v = stats[String(L.level)] ||= { lessons: 0, chars: 0, words: 0, patterns: 0, grammar: 0 };
    v.lessons++; v.chars += L.chars.length; v.words += L.words.length; v.patterns += L.patterns.filter(p => !p.review).length; v.grammar += L.grammar.length;
  }
  return stats; };

// Everything worked out from a plan: where each target is first taught, what is known by each lesson, checks, level totals.
function derive(P, written, people = {}) {
  const Ls = P.lessons, at = {}, known = [], seen = new Set();
  Ls.forEach((L, i) => {
    L.chars.forEach(g => { at[g.c] ??= i; seen.add(g.c); });
    L.words.forEach(w => { at['w:' + w.w] ??= i; });
    [...L.patterns, ...L.grammar].filter(g => !g.review).forEach(g => { at['g:' + g.id] ??= i; });
    known.push(new Set(seen));
  });
  // where each character appears in lesson texts (recurrence, course/DESIGN.md 复现规则)
  const occ = {};
  Ls.forEach((L, i) => { if (L.text) for (const c of new Set(L.text.lines.flatMap(ln => [...ln.zh]))) if (HANRE.test(c)) (occ[c] ||= []).push(i); });
  const WIN = [[1, 2], [3, 5], [6, 10]];
  // a character is brought back by any part of a lesson: text, new words, exercises; what none of them brings back
  // before its window closes goes into that lesson's warm-up (at most WARM = 3; a review story has none), worked out in lesson order
  const WARM = 3, warm = Ls.map(() => []), back = {};
  const partChars = L => new Set([...(L.text?.lines || []).map(l => l.zh), ...L.words.map(w => w.w),
    ...(L.exercises || []).flatMap(e => [...(e.targets || []), JSON.stringify(e.qs || [])])].join('').match(/[一-鿿]/g) || []);
  Ls.forEach((L, i) => { for (const c of partChars(L)) (back[c] ||= []).push(i); });
  const covered = (c, f, i, w) => (back[c] || []).some(j => j >= f + w[0] && j <= i);
  const lateAt = Ls.map(() => []);
  Ls.forEach((L, i) => {                // fill the warm-up with the characters whose window closes soonest, so they do not pile up
    const cand = [];
    for (const [c, f] of Object.entries(at)) {
      if (c.includes(':') || f >= i) continue;
      const k = i - f, w = WIN.find(([a, b]) => a <= k && k <= b);
      if (w && !covered(c, f, i, w)) cand.push([f + w[1], c]);
    }
    cand.sort((x, y) => x[0] - y[0]);
    for (const [end, c] of cand) {
      if (warm[i].length < WARM && L.chars.length) { warm[i].push(c); (back[c] ||= []).push(i); } else if (end === i) lateAt[i].push(c);
    }
  });
  const twice = {};
  Ls.forEach(L => L.chars.forEach(g => { twice[g.c] = (twice[g.c] || 0) + 1; }));
  // text length grows gradually (course/DESIGN.md 课文长度逐渐增加): target rises evenly inside each level
  const LEN = P.config?.textLen || { 0: [20, 60], 1: [60, 100], 2: [100, 140], 3: [140, 180], 4: [180, 220], 5: [220, 260], 6: [260, 300] };
  const byLv = {}; Ls.forEach(L => (byLv[L.level] ||= []).push(L.id));
  const hanN = L => L.text ? L.text.lines.reduce((n, ln) => n + [...ln.zh].filter(c => HANRE.test(c)).length, 0) : null;
  const firstSeen = {};                     // where each character first speaks: a card introduces a later character there
  Ls.forEach((L, i) => (L.text?.lines || []).forEach(l => { firstSeen[l.s] ??= i; }));
  // Work put off until a level gets its first text (course/BACKLOG.md): shown on that level's first lesson with a text
  const DUE = {
    3: 'BACKLOG 3, 4, 6 are due: sentence questions in the Level test, L3–L4 exercise types, reviews with words', 5: 'BACKLOG 5 is due: L5–L6 exercise types' };
  const firstText = {}; Ls.forEach(L => { if (L.text) firstText[L.level] ??= L.id; });
  const checks = Ls.map((L, i) => {
    const out = [];
    if (DUE[L.level] && firstText[L.level] === L.id) out.push(['warn', `${DUE[L.level]} (ask Claude)`]);
    if (i < 10 && L.chars.length > 10) out.push(['bad', `${L.chars.length} new characters (first 10 lessons: at most 10)`]);
    const dup = L.chars.filter(g => twice[g.c] > 1).map(g => g.c);
    if (dup.length) out.push(['bad', `Taught in more than one lesson: ${dup.join('')}`]);
    const late = L.words.filter(w => [...w.w].some(c => !known[i].has(c)));
    if (late.length) out.push(['bad', `Words with characters not taught yet: ${late.map(w => w.w).join(' ')}`]);
    const noPy = [...L.chars.filter(g => !g.py).map(g => g.c), ...L.words.filter(w => !w.py).map(w => w.w)];
    if (noPy.length) out.push(['warn', `No pinyin: ${noPy.join(' ')}`]);
    const noEn = [...L.chars.filter(g => !g.en).map(g => g.c), ...L.words.filter(w => !w.en).map(w => w.w)];
    if (noEn.length) out.push(['warn', `No English: ${noEn.join(' ')}`]);
    if (L.text) {
      const all = L.text.lines.flatMap(ln => [...ln.zh].filter(c => HANRE.test(c)));
      const inTitle = [...(L.text.title || '')].filter(c => HANRE.test(c) && !known[i].has(c) && !(L.text.preview || []).includes(c));
      if (inTitle.length) out.push(['bad', `The title uses characters not taught by here: ${inTitle.join('')}`]);
      const used = new Set(all), pre = new Set(L.text.preview || []);
      const notYet = [...used].filter(c => !known[i].has(c) && !pre.has(c));
      if (notYet.length) out.push(['bad', `The text uses characters not taught by here: ${notYet.join('')} (mark them as preview characters, at most 2)`]);
      if (pre.size > 2) out.push(['warn', `More than 2 preview characters: ${[...pre].join('')}`]);
      const never = [...pre].filter(c => at[c] != null && at[c] <= i);   // (not in the plan at all is fine: later levels are still being written)
      if (never.length) out.push(['bad', `Preview characters must be taught in a later lesson: ${never.join('')}`]);
      const once = L.chars.map(g => g.c).filter(c => all.filter(x => x === c).length === 1);
      if (once.length) out.push(['info', `New characters only once in the text (a hint only — naturalness comes first): ${once.join('')}`]);
      if (L.level <= 1) {
        const marks = [...new Set(L.text.lines.flatMap(ln => [...ln.zh].filter(c => !HANRE.test(c) && !'，。！？'.includes(c))))];
        if (marks.length) out.push(['bad', `L0–L1 texts use only ，。！？ — found: ${marks.join(' ')}`]);
      }
      const due = [];
      for (const [c, f] of Object.entries(at)) {
        if (c.includes(':') || f >= i) continue;
        const k = i - f, w = WIN.find(([a, b]) => a <= k && k < b); if (!w) continue;
        if (!covered(c, f, i, w)) due.push(c);
      }
      if (lateAt[i].length) out.push(['info', `Not brought back anywhere in their recurrence window (warm-up already full; the daily review covers them): ${lateAt[i].join('')}`]);
      if (warm[i].length) out.push(['info', `Warm-up before this lesson brings back: ${warm[i].join('')}`]);
      if (due.length) out.push(['info', `Good to bring back here: ${due.join('')}`]);
      const unused = L.chars.map(g => g.c).filter(c => !used.has(c));
      if (unused.length) out.push(['warn', `New characters not in the text: ${unused.join('')}`]);
      
      const unknown = [...new Set(L.text.lines.map(l => l.s))].filter(k => k !== 'narrator' && Object.keys(people).length && !people[k]);
      if (unknown.length) out.push(['bad', `Speaker not in course/characters.json: ${unknown.join(', ')}`]);
      for (const [k, f] of Object.entries(firstSeen)) if (f === i && people[k]?.later) out.push(['info', `New character: ${people[k].name} speaks here for the first time — a card introduces them before this lesson`]);
      if (L.text.lines.some(ln => !ln.zh || !ln.py || !ln.en)) out.push(['warn', 'A line is missing its Chinese, pinyin or English.']);
      const allText = L.text.lines.map(ln => ln.zh).join('');
      const wUnused = L.words.map(w => w.w).filter(w => !allText.includes(w));
      if (wUnused.length) out.push(['info', `New words not in the text: ${wUnused.join(' ')}`]);
    }
    const T = L.text ? null : written[L.id];
    if (T) {
      const used = new Set(T.lines.flatMap(ln => ln.tokens.filter(t => t.py).map(t => t.c)));
      const notYet = [...used].filter(c => !known[i].has(c));
      out.push(['warn', 'This lesson has a text written before this plan: rewrite it to the plan.']);
      if (notYet.length) out.push(['bad', `The current text uses characters not taught by here: ${notYet.join('')}`]);
    }
    return out;
  });
  return { at, known, checks, stats: statsOf(P), occ, warm };
}


const SIDEBAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>';
// what children hear for a clip key: 'human' (a person's recording), 'fixed' (changed with Fix this sound), 'made', or null (no clip yet)
export const clipMark = (app, key) => { const cs = app.clipState ? app.clipState(key) : null;
  return { cs, mark: MARK[cs] ?? MARK.none, title: TITLE[cs] ?? TITLE.none }; };
const MARK = { human: '<i class="wb-mod human">rec</i>', fixed: '<i class="wb-mod">fixed</i>', new: '<i class="wb-mod new">new</i>', made: '', ahead: '', none: '<i class="wb-mod none">no clip</i>' };
const TITLE = { human: 'a person’s recording', fixed: 'redone with Redo sound (the newest version plays)', made: 'voice made by the build', ahead: 'voice made ahead: children hear it after this lesson is published',
  new: 'made ahead with Redo sound: children hear it after this lesson is published', none: 'no clip yet: the browser voice plays; a voice is made when the lesson is published' };
export const redoBtn = (key, text, role, tag = 'button') => `<${tag} class="wb-redo" ${tag === 'span' ? 'role="button" tabindex="0"' : ''} data-redo="${esc(key)}" data-text="${esc(text)}" data-role="${esc(role)}" title="Redo sound">Redo</${tag}>`;
// one after another; any other tap stops the rest
let tapN = 0; document.addEventListener('click', () => { tapN++; }, true);
async function playThree(app, ...keys) {
  const my = tapN;
  for (const k of new Set(keys.filter(Boolean))) {
    await app.playKey(k, k); if (my !== tapN) return;
    await new Promise(r => setTimeout(r, 400)); if (my !== tapN) return;
  }
}
function exampleOf(L, c) {
  const live = APP?.course().lessons.find(x => x.id === L.id)?.newChars.find(n => n[0] === c);
  const w = live?.[1] || L.words.map(x => x.w).find(x => x.includes(c) && x.length > 1) || c;
  // the long hint is the app's (chosen per character by the build); a character not in the app yet has none until published
  return { w, h: APP?.inApp?.(c) ? APP.cueFor(c) : c };
}
const rePub = L => textState(L) === 'published' && reviewedNow(L) && L.text.reviewed.at > L.text.published.at;
const canPub = L => !!L.text && (textState(L) === 'reviewed' || rePub(L));
const isUnpub = L => !!L.text && (['draft', 'changed', 'reviewed'].includes(textState(L)) || rePub(L));

// The Course plan workbench: lesson list (left), the open lesson's content (middle), its status and actions (right).
export async function planPage(view, app, sub, adm) {
  ADM = adm; APP = app;
  const TD = makeTodos({ fnv, qHash, textState, reviewedNow, soundVersion: app.soundVersion });
  if (!PLAN) {
    view.innerHTML = '<p class="sub" id="prLoad">Loading the course plan from GitHub…</p>';
    const t0 = Date.now(), tick = setInterval(() => { const el = document.getElementById('prLoad'); if (el) el.textContent = `Loading the course plan from GitHub… ${Math.round((Date.now() - t0) / 1000)} s`; }, 1000);
    try { const r = await adm.loadPlan(); PLAN = r.plan; PLANSHA = r.sha; TODOS = (await adm.loadTodos()).items; await app.loadAhead(); }
    catch (e) { view.innerHTML = `<p class="sub">Could not load the course plan from GitHub. Send this to Claude:</p><pre class="wb-err">${esc(e.message)}</pre><button class="btn" onclick="location.reload()">Try again</button>`; return; }
    finally { clearInterval(tick); }
    try {                                                   // edits from before that were not saved yet, made on this same version
      const d = JSON.parse(localStorage.getItem(dkey()) || 'null');
      if (d && d.base === PLANSHA && d.changes?.length) { DRAFT = d.plan; CHANGES = d.changes; }
    } catch (e) { /* ignore */ }
    DRAFT ||= clone(PLAN);
    if (CHANGES.length) scheduleSave(500);
  }
  if (sub !== planPage.last) { editSec = null; sel = null; qform = null; panel = null; reviewAns = null; planPage.last = sub; }
  const C = app.course(), written = Object.fromEntries(C.lessons.map(L => [L.id, L]));
  const P = DRAFT, Ls = P.lessons, PEOPLE = C.people || {}, D = derive(P, written, PEOPLE);
  const levels = [...new Set(Ls.map(L => L.level))];
  const idx = id => Ls.findIndex(L => L.id === id);
  // draw again for whatever lesson is open now (a publish can finish after the person moved on); nothing if they left the page
  const redraw = async () => { if (!location.hash.startsWith('#plan')) return; return planPage(view, app, decodeURIComponent(location.hash.split('/')[1] || ''), adm); };
  const ed = k => editSec === k;
  // ----- to-do items (docs/plan-todo.js) -----
  // where each clip plays: worked out once per page, only for the clips that have an item
  const clipIn = {}; for (const it of TODOS) if (it.at.k === 'sound' && !it.done) clipIn[it.at.clip] ??= Ls.filter(X => usesClip(X, it.at.clip, (A, c) => exampleOf(A, c).w)).map(X => X.id);
  const lessonOf = it => Ls[idx(it.lesson)];
  const stOf = it => it.at.k === 'check' ? (it.skip ? 'skipped' : 'open') : it.at.k !== 'sound' && !lessonOf(it)?.text ? 'done' : TD.state(it, lessonOf(it));
  // a failed automatic check is an item by itself, open until the check passes; TODOS keeps only that it was called "not needed"
  const byLesson = {}; for (const it of TODOS) if (it.at.k !== 'check') for (const id of it.lesson ? [it.lesson] : clipIn[it.at.clip] || []) (byLesson[id] ||= []).push(it);
  const todosOf = X => [...D.checks[idx(X.id)].filter(c => c[0] === 'bad').map(([, t]) => { const id = `check:${X.id}:${fnv(t)}`; return TODOS.find(x => x.id === id) || { id, lesson: X.id, at: { k: 'check' }, what: t, by: 'check' }; }), ...byLesson[X.id] || []];
  const waiting = X => todosOf(X).filter(it => ['open', 'draft', 'reviewed'].includes(stOf(it)));
  // change items here at once, then in the file; items whose fix reached the children get their date
  const saveTodo = (fn, msg) => { const stamp = items => { fn(items); for (const it of items) if (!it.done && it.at.k !== 'check' && stOf(it) === 'done') it.done = new Date().toISOString(); };
    stamp(TODOS); todoBusy++; todoSave = todoSave.catch(() => {}).then(() => adm.saveTodos(stamp, msg)).then(d => { if (todoBusy === 1) TODOS = d.items; }, e => app.toast('To-do not saved: ' + e.message)).finally(() => { todoBusy--; }); redraw(); };
  const i0 = idx(sub), L = Ls[i0];
  const auto = L?.text && panel === 'review' ? await textChecks(L, i0, D) : null;

  // ----- left: lesson list -----
  const flags = (L, i) => { const ck = D.checks[i], warn = ck.filter(c => c[0] === 'warn').length, pi = pubIssues(L).length;
    const nt = waiting(L).length;
    return `${nt ? `<i class="td" title="${nt} to-do${nt > 1 ? 's' : ''}">${nt}</i>` : ''}${pi ? `<i class="pub" title="Published with ${pi} open problem(s)">⚠${pi}</i>` : ''}${warn ? `<i class="warn">${warn}</i>` : ''}`; };
  const stLabel = L => { if (!L.text) return '<span class="pr-st">no text</span>'; const st = textState(L), rp = rePub(L);
    return `<span class="pr-st st-${rp ? 'reviewed' : st}">${rp ? 'Reviewed' : ST[st].split(' ')[0]}</span>`; };
  const q = query.trim();
  const matches = L => L.id === q || L.chars.some(g => q.includes(g.c)) || L.words.some(w => w.w.includes(q)) || [...L.patterns, ...L.grammar].some(g => (g.name + g.ex).includes(q));
  const shown = Ls.map((L, i) => [L, i]).filter(([L]) => (q ? matches(L) : filter === 'all' || String(L.level) === filter) && (!todo || isUnpub(L)) && (!onlyTodos || waiting(L).length));
  let lastGroup = '';
  const listHtml = shown.map(([L, i]) => { const g = filter === 'all' || q ? `L${L.level} · Unit ${L.unit}` : `Unit ${L.unit}`;
    const head = g !== lastGroup ? `<div class="wb-unit">${esc(g)}</div>` : ''; lastGroup = g;
    return `${head}<button class="wb-row ${sub === L.id ? 'on' : ''}" data-id="${esc(L.id)}"><b>${esc(L.id)}</b><span class="zh">${esc(L.chars.map(g => g.c).join('') || '复习 ' + (L.text?.title || ''))}</span>${stLabel(L)}<span class="pr-flag">${flags(L, i)}</span></button>`; }).join('')
    || `<p class="sub">${todo || onlyTodos ? 'Nothing waiting here.' : 'Nothing found.'}</p>`;
  const sumStats = Object.values(D.stats).reduce((a, v) => { for (const k in v) a[k] = (a[k] || 0) + v[k]; return a; }, {});
  const tip = (name, v = {}) => `${name}: ${v.lessons || 0} lessons · ${v.chars || 0} 字 · ${v.words || 0} 词 · ${(v.patterns || 0) + (v.grammar || 0)} 句/语法`;
  const nTodo = Ls.filter(isUnpub).length, nItems = new Set(Ls.flatMap(waiting).map(it => it.id)).size, ready = Ls.filter(canPub);
  const findInfo = () => {
    if (!q) return '';
    const parts = [];
    for (const c of new Set([...q].filter(c => HANRE.test(c)))) {
      const i = D.at[c];
      parts.push(i == null ? `<b class="zh">${esc(c)}</b> is not in the course` :
        `<b class="zh">${esc(c)}</b> taught in <a href="#plan/${Ls[i].id}">${Ls[i].id}</a>; in texts of ${(D.occ[c] || []).map(j => `<a href="#plan/${Ls[j].id}">${Ls[j].id}</a>`).join(' ') || '—'}`);
    }
    return parts.length ? `<p class="pr-find">${parts.join('<br>')}</p>` : '';
  };
  const rail = `<aside class="wb-rail"><div class="wb-railbody">
      <div class="wb-levels"><button class="${filter === 'all' ? 'on' : ''}" data-lv="all" title="${esc(tip('All levels', sumStats))}">All</button>${levels.map(l => `<button class="${filter === String(l) ? 'on' : ''}" data-lv="${l}" title="${esc(tip('L' + l, D.stats[l]))}">L${l}</button>`).join('')}<a class="wb-topics" href="#plan/topics" title="Topic lessons (主题课)">Topics</a></div>
      <div class="wb-todo"><label title="Lessons with something to fix"><input type="checkbox" id="prItems" ${onlyTodos ? 'checked' : ''}> Has to-dos (${nItems})</label>
        <label title="Drafts, reviewed lessons and lessons changed since publishing"><input type="checkbox" id="prTodo" ${todo ? 'checked' : ''}> Not published (${nTodo})</label>
        ${ready.length && !job ? `<button class="pill sm" id="prPubAll">Publish all reviewed (${ready.length})</button>` : ''}</div>
      ${findInfo()}
      <div class="wb-list" id="prL">${listHtml}</div></div></aside>`;

  // ----- middle: the lesson's content -----
  const secHead = (title, key, extra = '') => `<div class="wb-sec"><h3>${title}</h3>${extra}${key ? `<button class="pill sm ${ed(key) ? 'on' : ''}" data-sec="${key}">${ed(key) ? 'Done' : 'Edit'}</button>` : ''}</div>`;
  const editorFor = L => {
    if (!ed('targets') || !sel) return '';
    const it = L[sel.kind]?.[sel.k]; if (!it) return '';
    const label = sel.kind === 'chars' ? it.c : sel.kind === 'words' ? it.w : it.name;
    const lessonOpts = Ls.map(x => `<option value="${esc(x.id)}" ${x.id === L.id ? 'selected' : ''}>${esc(x.id)} (L${x.level})</option>`).join('');
    return `<div class="pr-edit card"><b class="${sel.kind === 'chars' || sel.kind === 'words' ? 'zh' : ''}">${esc(label)}</b>
      ${sel.kind === 'chars' || sel.kind === 'words' ? `<label>Pinyin <input id="eP" value="${esc(it.py)}"></label><label>English <input id="eE" value="${esc(it.en)}"></label>` : ''}
      <label>Move to lesson <select id="eM">${lessonOpts}</select></label>
      <div class="row"><button class="btn ghost" id="eDel">Remove</button><button class="btn ghost" id="eX">Close</button><button class="btn" id="eOk">Apply</button></div></div>`;
  };
  // The lesson's own to-do list, above the text. A tap on an item opens the place to change (jump); buttons move its state on.
  const todoCard = L => {
    const all = todosOf(L), live = all.filter(it => ['open', 'draft', 'reviewed'].includes(stOf(it))), old = all.filter(it => ['done', 'skipped'].includes(stOf(it)));
    const row = it => { const s = stOf(it), a = it.at, others = a.k === 'sound' ? (clipIn[a.clip] || []).filter(x => x !== L.id) : [];
      const over = s === 'done' || s === 'skipped';
      return `<li class="td-${s}"><span class="td-st">${TODO_ST[s]}</span>
        <button class="td-go" data-tdgo="${esc(it.id)}" ${over ? 'disabled' : ''}><b>${WHERE(a)}${a.text || a.zh || a.c || a.w ? ` · <span class="zh">${esc(a.text || a.zh || a.c || a.w)}</span>` : ''}</b> ${esc(it.what)}${it.fix ? `<small>${esc(it.fix)}</small>` : ''}${others.length ? `<small>Also heard in ${others.slice(0, 6).map(esc).join(', ')}${others.length > 6 ? ' …' : ''}: one fix counts for all.</small>` : ''}</button>
        <span class="td-btns">${a.k === 'sound' ? `<button class="pr-say" data-clip="${esc(a.clip)}" data-text="${esc(a.text)}" aria-label="Hear">▶</button>` : ''}
        ${a.k === 'whole' && s === 'open' ? `<button class="pill sm" data-tdset="fixed" data-id="${esc(it.id)}">Fixed</button>` : ''}
        ${s === 'draft' ? `<button class="pill sm" data-tdset="ok" data-id="${esc(it.id)}">${a.k === 'sound' ? 'Sounds right' : 'Looks right'}</button>` : ''}
        ${s === 'open' ? `<button class="pill sm" data-tdset="skip" data-id="${esc(it.id)}">Not needed</button>` : ''}
        ${s === 'skipped' ? `<button class="link" data-tdset="back" data-id="${esc(it.id)}">Put back</button>` : ''}</span></li>`; };
    const opt = (v, t) => `<option value="${esc(v)}">${esc(t)}</option>`;
    return `<section class="td-card ${live.length ? 'has' : ''}"><div class="wb-sec"><h3>To-do ${live.length ? `<small>${live.length}</small>` : '<small>nothing to fix</small>'}</h3><button class="pill sm" id="tdNew">${todoAdd ? 'Close' : '+ Add'}</button></div>
      ${todoAdd ? `<div class="td-form"><select id="tdAt" aria-label="Where">${opt('whole', 'Whole lesson')}${opt('picture', 'Picture')}${opt('title', 'Title')}${L.text.lines.map((l, i) => opt('line:' + i, `Line ${i + 1}: ${l.zh}`)).join('')}${L.text.lines.map((l, i) => opt('sline:' + i, `Sound of line ${i + 1}: ${l.zh}`)).join('')}${L.chars.map(g => opt('char:' + g.c, `Character ${g.c}`)).join('')}${L.words.map(w => opt('word:' + w.w, `Word ${w.w}`)).join('')}${L.words.map(w => opt('sword:' + w.w, `Sound of ${w.w}`)).join('')}${opt('questions', 'Question')}</select>
        <input id="tdWhat" placeholder="What is wrong"><button class="btn" id="tdOk">Add</button></div>` : ''}
      ${live.length ? `<ul class="td-list">${live.map(row).join('')}</ul>` : ''}
      ${old.length ? `<details ${todoDone ? 'open' : ''} id="tdOld"><summary>Finished <small>${old.length}</small></summary><ul class="td-list">${old.map(row).join('')}</ul></details>` : ''}</section>`;
  };
  const main = () => {
    if (!L) return '<p class="sub">Choose a lesson on the left.</p>';
    const i = i0, T = L.text, old = T ? null : written[L.id], prev = Ls[i - 1], next = Ls[i + 1];
    const on = (kind, k) => sel && sel.kind === kind && sel.k === k ? 'sel' : '';
    const items = (arr, kind) => arr.map((g, k) => `<li class="${on(kind, k)}" data-pick="${kind}" data-k="${k}"><b>${esc(g.name)}</b>${g.review ? ' <i class="pr-rev">practised again</i>' : ''} <small>HSK ${esc(g.hsk)} · ${esc(g.id)}</small>${g.ex ? `<div class="zh pr-ex">${esc(g.ex)}</div>` : ''}</li>`).join('');
    const add = (kind, ph) => ed('targets') ? `<div class="pr-add"><input data-add="${kind}" placeholder="${ph}"><button class="pill" data-addgo="${kind}">Add</button></div>` : '';
    const textHtml = T ? (ed('text') ? textEditor(T) : `<p class="sub"><b class="zh">${esc(T.title)}</b> ${esc(T.titlePinyin)} · ${esc(T.en)}</p>
        <ol class="pr-lines">${T.lines.map(ln => { const key = `${ln.s}|${ln.zh}`;
          return `<li>${app.who(ln.s)}<div><span class="zh">${[...ln.zh].map(c => (T.preview || []).includes(c) ? `<i class="pr-pre">${esc(c)}</i>` : esc(c)).join('')}</span><small>${esc(ln.py)}</small><small>${esc(ln.en)}</small></div>
          <span class="wb-lbtn">${(m => `${m.mark}<button class="pr-say" data-clip="${esc(key)}" data-text="${esc(ln.zh)}" aria-label="Hear" title="${esc(m.title)}">▶</button>`)(clipMark(app, key))}${redoBtn(key, ln.zh, ln.s)}</span></li>`; }).join('')}</ol>`)
      : old ? `<p class="sub">Written before this plan (to be rewritten):</p><ol class="pr-lines">${old.lines.map(ln => `<li>${app.who(ln.s)}<div><span class="zh">${esc(ln.zh)}</span><small>${esc(ln.en)}</small></div></li>`).join('')}</ol>`
      : '<p class="sub">Not written yet.</p>';
    return `<div class="pr-dh"><h2 class="wb-title"><small>L${L.level} · Unit ${L.unit} ·</small><b class="wb-id">${esc(L.id)}</b>${T ? `<span class="zh">${esc(T.title)}</span>` : ''}</h2>
        <span class="pr-nav">${prev ? `<a href="#plan/${prev.id}" aria-label="Previous lesson">‹</a>` : ''}${next ? `<a href="#plan/${next.id}" aria-label="Next lesson">›</a>` : ''}</span></div>
      ${T ? todoCard(L) : ''}
      ${secHead('Text', T ? 'text' : null)}${textHtml}
      ${secHead(`${L.review ? "Review story, no new characters" : `New characters <small>${L.chars.length}</small>`} · words <small>${L.words.length}</small>`, 'targets')}
      ${editorFor(L)}
      <div class="pr-chargrid">${L.chars.map((g, k) => { const { w, h } = exampleOf(L, g.c), st = k => app.clipState ? app.clipState(k) : null;
        // three sounds: the character alone and its example word (played when meeting it), and the long hint for quizzes
        const all = [st(g.c), w !== g.c ? st(w) : 'made', st(h)], cs = ['human', 'fixed', 'new', 'made', 'ahead'].find(x => all.includes(x)) || null;
        return `<button class="pr-c ${on('chars', k)}" data-char="${esc(g.c)}" data-w="${esc(w)}" data-h="${esc(h)}" data-pick="chars" data-k="${k}" title="Plays ${[...new Set([g.c, w, h])].map(esc).join(' … ')}. ${esc(TITLE[cs] ?? TITLE.none)}">${MARK[cs] ?? MARK.none}<span class="zh">${esc(g.c)}</span><small>${esc(g.py)}</small>${g.en ? `<span class="pr-en">${esc(g.en)}</span>` : ''}${g.family ? `<em>${esc(g.family)}</em>` : ''}<span class="pr-tags">${tag(g)}</span><span class="wb-redo" role="button" tabindex="0" data-redochar="${esc(g.c)}" data-w="${esc(w)}" data-h="${esc(h)}" title="Redo sound">Redo</span></button>`; }).join('')}</div>
      ${add('chars', 'Characters to add or move here, e.g. 青清')}
      <div class="pr-words">${L.words.map((w, k) => { const m = clipMark(app, w.w); return `<button class="wb-wordc ${on('words', k)}" data-clip="${esc(w.w)}" data-text="${esc(w.w)}" data-pick="words" data-k="${k}" title="${esc(m.title)}">${m.mark}<span class="zh">${esc(w.w)}</span><small>${esc(w.py)}</small>${w.en ? `<span class="pr-en">${esc(w.en)}</span>` : ''}<span class="pr-tags">${tag(w)}</span>${redoBtn(w.w, w.w, 'narrator', 'span')}</button>`; }).join('') || '<span class="sub">No new words.</span>'}</div>
      ${add('words', 'Words to add or move here, separated by spaces')}
      ${newSounds(L).length ? `<h3>New sounds of known characters <small>each sound has its own clips, used only for this sound</small></h3><div class="wb-ns">${newSounds(L).map(n => `<div><b class="zh">${esc(n.c)}</b> <b>${esc(n.py)}</b> ${[[n.key, n.c, 'alone'], [n.w, n.w, 'word'], [n.hint, n.hint, 'hint']].map(([k, t, l]) => `<span class="wb-nsc"><small>${l}</small> <span class="zh">${esc(t)}</span>${clipMark(app, k).mark}<button class="pr-say" data-clip="${esc(k)}" data-text="${esc(t)}" aria-label="Hear">▶</button>${redoBtn(k, t, 'narrator')}</span>`).join('')}</div>`).join('')}</div>` : ''}
      ${T ? `<p class="sub wb-pre">Preview characters: ${(T.preview || []).length ? `<span class="zh pr-pre">${esc(T.preview.join(''))}</span>` : 'none'}${ed('targets') ? ' <span class="wb-small">(change them under Text → Edit)</span>' : ''}</p>` : ''}
      <h3>Sentence patterns <small>${L.patterns.length}</small></h3><ul class="pr-g">${items(L.patterns, 'patterns') || '<li class="sub">None</li>'}</ul>
      <h3>Grammar points <small>${L.grammar.length}</small></h3><ul class="pr-g">${items(L.grammar, 'grammar') || '<li class="sub">None</li>'}</ul>
      ${add('patterns', 'Find a pattern or grammar point to move here (name or example)')}
      ${secHead(`Exercises <small>${(L.exercises || []).length}</small>`, 'exercises')}
      <ol class="pr-ex-list">${(L.exercises || []).map((e, ei) => { const Ty = typeOf(e), qs = e.qs || []; let tg;
        return `<li class="${Ty.built ? '' : 'todo'}"><b>${esc(Ty.zh)}</b> <small>${esc(Ty.en)}</small>${Ty.built ? '' : '<i class="pr-todo">not in the app yet</i>'}
          ${ed('exercises') ? `<span class="pr-exbtn"><button data-exmv="${ei}:-1" aria-label="Up">↑</button><button data-exmv="${ei}:1" aria-label="Down">↓</button><button data-exdel="${ei}" aria-label="Remove">✕</button></span>` : ''}
          ${(tg = ['meet', 'check', 'wordBuild'].includes(e.type) ? L.chars.map(g => g.c) : ['wordRead', 'wordMatch', 'fillWord'].includes(e.type) ? L.words.map(w => w.w) : (e.targets || e.items || [])).length ? `<div class="pr-ex-items">${tg.map(x => `<span class="${HANRE.test(x) && x.length < 6 ? 'zh' : ''}">${esc(x)}</span>`).join('')}</div>` : ''}
          ${Ty.auto ? `<div class="pr-auto">Made by the app from ${esc(Ty.auto)}.</div>` : `<ol class="pr-qs">${qs.map((q, qi) => `<li><span class="zh">${esc(qText(Ty, q))}</span>${ed('exercises') ? ` <button class="pr-qbtn" data-qed="${ei}:${qi}">Edit</button><button class="pr-qbtn" data-qdel="${ei}:${qi}">✕</button>` : ''}</li>`).join('')}</ol>
            ${qs.length ? '' : '<div class="pr-auto">No questions written yet.</div>'}${ed('exercises') ? `<button class="pill pr-qadd" data-qadd="${ei}">+ Question</button>` : ''}`}
          ${qform && qform.ei === ei ? qformHtml(Ty, qform) : ''}</li>`; }).join('')}</ol>
      ${ed('exercises') ? `<div class="pr-add"><select id="exAddT">${Object.entries(TYPES).map(([k, Ty]) => `<option value="${k}">${esc(Ty.zh)} · ${esc(Ty.en)}${Ty.built ? '' : ' (not in the app yet)'}</option>`).join('')}</select><button class="pill" id="exAdd">Add exercise</button></div>` : ''}
      ${D.warm[i].length ? `<p class="sub">Warm-up before the lesson (characters whose recurrence window ends here): <span class="zh">${esc(D.warm[i].join(''))}</span></p>` : ''}
      ${L.notes ? `<h3>Notes</h3><ul class="pr-notes">${L.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      ${T ? `${secHead('Picture', null, '<button class="pill sm" id="picEdit">Edit picture</button>')}<div class="pr-scene">${app.sceneSvg({ scene: T.scene })}</div><p class="sub">${esc(T.scene?.alt || '')}</p>` : ''}`;
  };

  // ----- right: status, review, publish, checks, recordings -----
  const blockers = (L, i, batch = []) => {
    const b = [], R = L.text.reviewed;
    if (R?.checks?.picture !== true) b.push('The picture needs work (or was not checked): fix it, then review again.');
    if (i > 0 && !isLive(Ls[i - 1]) && !batch.includes(Ls[i - 1].id)) b.push(`Publish ${Ls[i - 1].id} first: lessons are published in order.`);
    return b;
  };
  const statusCard = L => {
    const i = idx(L.id), T = L.text, st = textState(L), rp = rePub(L), R = T.reviewed, Pb = T.published;
    const steps = ['draft', 'reviewed', 'published'], at = rp ? 1 : st === 'changed' ? 0 : steps.indexOf(st);
    const mine = job?.ids.includes(L.id), open = R?.issues || [], bl = blockers(L, i);
    let body = '';
    if (mine) body = `<p class="wb-job">Publishing… ${esc(job.msg)}</p>`;
    else if (st === 'draft' || st === 'changed') body = `<p class="sub">${st === 'changed' ? 'Changed since it was published. Children still see the published version until you publish this one.' : 'Not published yet. Edits are saved as a draft automatically.'}</p>
      <button class="btn wide" id="txReview">Review</button>
      ${Pb?.snap ? '<button class="link" id="txUndo">Undo all changes (back to the published version)</button>' : ''}`;
    else if (canPub(L)) body = `<p class="sub">Reviewed ${esc((R.at || '').slice(0, 10))}${open.length ? ` with <b>${open.length} open problem${open.length > 1 ? 's' : ''}</b>:` : ', no open problems.'}</p>
      ${open.length ? `<ul class="pr-checks">${open.map(t => `<li class="warn">${esc(t)}</li>`).join('')}</ul>` : ''}
      ${bl.length ? `<ul class="pr-checks">${bl.map(t => `<li class="bad">${esc(t)}</li>`).join('')}</ul>`
        : `${open.length ? '<label class="pr-force"><input type="checkbox" id="pbForce"> Publish anyway — the lesson stays marked ⚠ until the problems are fixed and it is published again.</label>' : ''}
        <button class="btn wide" id="txPub">Publish</button><p class="sub">Publishing makes the voice clips and updates the app (a few minutes).</p>`}
      <button class="link" id="txReview">Review again</button>${Pb?.snap && st !== 'published' ? ' · <button class="link" id="txUndo">Undo all changes</button>' : ''}`;
    else body = `<p class="sub">✓ This is the version children see.</p><p class="sub">To change it, tap <b>Edit</b> in the middle (Text, New characters, Exercises) or Edit picture. Then Review and Publish appear here. Children keep this version until you publish again.</p><button class="link" id="txReview">Review again</button>`;
    return `<div class="card wb-card"><ol class="wb-steps">${steps.map((k, j) => `<li class="${j < at ? 'done' : j === at ? 'now' : ''}">${ST[k]}</li>`).join('')}</ol>
      ${Pb?.issues?.length ? `<div class="pr-pubwarn"><b>⚠ Published with ${Pb.issues.length} open problem${Pb.issues.length > 1 ? 's' : ''}</b><ul>${Pb.issues.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
      ${(n => n && !mine ? `<p class="sub"><b>${n} to-do${n > 1 ? 's' : ''}</b> of this lesson still open or not checked (list above the text).</p>` : '')(todosOf(L).filter(it => ['open', 'draft'].includes(stOf(it))).length)}${body}${T.aiReviewed ? `<p class="sub wb-small">AI review in chat: ${esc((T.aiReviewed.at || '').slice(0, 10))}${T.aiReviewed.hash === textHash(T) ? '' : ' (of an earlier version)'}</p>` : ''}</div>`;
  };
  const reviewPanel = L => {
    const probs = auto.filter(c => c[0] !== 'hint'), hints = auto.filter(c => c[0] === 'hint');
    return `<div class="card wb-card"><h3>Review ${esc(L.id)}</h3>
      <h4>1 · Automatic checks</h4>
      ${probs.length ? `<ul class="pr-checks">${probs.map(([k, t]) => `<li class="${k}">${esc(t)}</li>`).join('')}</ul>` : '<p class="pr-ok">✓ No problems found</p>'}
      ${hints.length ? `<ul class="pr-hints">${hints.map(([, t]) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      <h4>2 · Your check <small>read the text in the middle, Chinese first</small></h4>
      <p class="sub">Everything starts at OK. Tap Problem where something is wrong. The picture always needs your own answer.</p>
      <ol class="pr-cl">${CHECKLIST.map(([id, zh, en]) => `<li data-cl="${id}"><div><b class="zh">${zh}</b> <span class="sub">${esc(en)}</span></div>
        <div class="pr-clb"><button class="pill" data-v="ok">OK</button><button class="pill" data-v="bad">Problem</button></div>
        <input class="pr-clnote" placeholder="What is wrong (one line)" hidden></li>`).join('')}</ol>
      <p class="sub" id="rvMsg">Problems do not stop the review; they are listed when you publish.</p>
      <div class="row"><button class="btn ghost" id="rvBack">Cancel</button><button class="btn" id="rvSave" disabled>Save review</button></div></div>`;
  };
  const checksCard = i => D.checks[i].length ? `<details class="card wb-card" ${D.checks[i].some(c => c[0] === 'bad') ? 'open' : ''}><summary>Checks <small>${D.checks[i].length}</small></summary>
    <ul class="pr-checks">${D.checks[i].map(([k, t]) => `<li class="${k}">${esc(t)}</li>`).join('')}</ul></details>` : '<div class="card wb-card"><p class="pr-ok">✓ Checks: no problems</p></div>';
  const recCard = L => { const H = app.human?.() || {}, has = c => Object.keys(H).some(k => k === c || k.startsWith(c + '|'));
    return `<div class="card wb-card"><h4>Character recordings</h4><div class="wb-recs">${L.chars.map(g => has(g.c)
      ? `<span class="zh ok" title="Recorded">${esc(g.c)} ✓</span>` : `<a class="zh" href="#record/${encodeURIComponent(g.c)}" title="Record this character">${esc(g.c)} ●</a>`).join('')}</div>
      <p class="sub wb-small">● = not recorded yet: tap to record. ✓ = a person's recording.</p></div>`; };
  const ops = L ? `${L.text ? (panel === 'review' ? reviewPanel(L) : statusCard(L)) : ''}${L.text?.published?.snap && textState(L) !== 'published' ? changesCard(sideOf(L.text.published.snap), sideOf(L), L.text.published.at, app.sceneSvg) : ''}${checksCard(i0)}${recCard(L)}` : '';

  view.innerHTML = `<div class="wb ${railOpen ? '' : 'rail-closed'}"><div class="wb-head"><button class="wb-railbtn" id="wbRail" aria-expanded="${railOpen}" aria-label="${railOpen ? 'Hide' : 'Show'} the lesson list" title="${railOpen ? 'Hide' : 'Show'} the lesson list">${SIDEBAR}</button><h1>Course plan</h1><span id="prSave" class="wb-save"></span><span id="prJob" class="wb-jobhead">${job ? `Publishing ${esc(job.ids.join(' '))}… ${esc(job.msg)}` : ''}</span><input id="prQ" class="wb-search" type="search" placeholder="Find a character, word or grammar point" value="${esc(query)}"></div>
    <div class="wb-grid">${rail}<section class="wb-main card">${main()}</section><aside class="wb-ops">${ops}</aside></div></div>`;
  paintSave();

  // ----- wiring: list -----
  view.querySelectorAll('.wb-row').forEach(b => b.onclick = () => { location.hash = '#plan/' + b.dataset.id; });
  view.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { filter = b.dataset.lv; redraw(); });
  view.querySelector('#prItems').onchange = e => { onlyTodos = e.target.checked; redraw(); };
  view.querySelector('#prTodo').onchange = e => { todo = e.target.checked; redraw(); };
  view.querySelector('#wbRail').onclick = () => { railOpen = !railOpen; redraw(); };
  const qi = view.querySelector('#prQ');
  let tm; qi.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { query = qi.value; redraw().then(() => { const n = view.querySelector('#prQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }); }, 300); };
  view.querySelector('#prPubAll')?.addEventListener('click', () => publishAllSheet());
  view.querySelector('.wb-row.on')?.scrollIntoView({ block: 'nearest' });
  if (!L) return;

  // ----- wiring: middle -----
  view.querySelectorAll('[data-sec]').forEach(b => b.onclick = () => { const k = b.dataset.sec; editSec = editSec === k ? null : k; sel = null; qform = null; if (editSec) panel = null; redraw(); });
  // play what children hear: the clip in the app (newest fixed version), or the browser voice when there is none yet
  view.querySelectorAll('[data-clip]').forEach(b => b.addEventListener('click', () => { if (ed('targets') && b.dataset.pick) return; app.playKey(b.dataset.clip, b.dataset.text); }));
  // a new character plays its three sounds, as children hear them now: the character, its example word, the long hint (大，大小的大)
  view.querySelectorAll('[data-char]').forEach(b => b.addEventListener('click', () => { if (!ed('targets')) playThree(app, b.dataset.char, b.dataset.w, b.dataset.h); }));
  const recKey = k => app.recordItems().some(r => r.key === k) || /^[\u4e00-\u9fff]\|[a-zü\u00c0-\u024f]+$/.test(k);
  const redo = (key, text, role) => adm.openFix({ key, text, role, onSaved: () => redraw() });
  // ----- wiring: to-do -----
  const edit = (id, fn, msg) => saveTodo(items => { const it = items.find(x => x.id === id); if (it) fn(it); }, `To-do ${L.id}: ${msg}`);
  view.querySelector('#tdNew')?.addEventListener('click', () => { todoAdd = !todoAdd; redraw(); });
  view.querySelector('#tdOld')?.addEventListener('toggle', e => { todoDone = e.target.open; });
  view.querySelector('#tdOk')?.addEventListener('click', () => {
    const what = view.querySelector('#tdWhat').value.trim(); if (!what) { view.querySelector('#tdWhat').focus(); return; }
    const [k, ...r] = view.querySelector('#tdAt').value.split(':'), v = r.join(':'), ln = L.text.lines[+v];
    const at = k === 'line' ? { k, i: +v, zh: ln.zh } : k === 'char' ? { k, c: v } : k === 'word' ? { k, w: v }
      : k === 'sline' ? { k: 'sound', clip: `${ln.s}|${ln.zh}`, text: ln.zh, role: ln.s } : k === 'sword' ? { k: 'sound', clip: v, text: v, role: 'narrator' } : { k };
    const made = new Date().toISOString(), it = { id: 'o' + Date.now().toString(36), ...(at.k === 'sound' ? {} : { lesson: L.id }), at, what, by: 'owner', made, was: TD.now(at, L) };
    todoAdd = false; saveTodo(items => { items.push(clone(it)); }, `To-do ${L.id}: ${what}`);
  });
  view.querySelectorAll('[data-tdset]').forEach(b => b.onclick = () => {
    const id = b.dataset.id, how = b.dataset.tdset, it0 = todosOf(L).find(x => x.id === id), t = new Date().toISOString();
    if (it0.at.k === 'check') return saveTodo(items => { const i = items.findIndex(x => x.id === id); if (how === 'back') { if (i >= 0) items.splice(i, 1); } else if (i < 0) items.push({ ...it0, skip: t }); }, `To-do ${L.id}: check ${how === 'back' ? 'put back' : 'not needed'}`);
    const cur = TD.fp(it0, lessonOf(it0));
    edit(id, it => { if (how === 'skip') it.skip = cur; else if (how === 'back') delete it.skip; else if (how === 'fixed') it.fixed = t; else it.ok = cur; }, { skip: 'not needed', back: 'put back', fixed: 'fixed', ok: 'looks right' }[how]);
  });
  const flash = el => { if (!el) return; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('td-flash'); setTimeout(() => el.classList.remove('td-flash'), 2600); el.querySelector('input:not([type=checkbox]),textarea')?.focus({ preventScroll: true }); };
  view.querySelectorAll('[data-tdgo]').forEach(b => b.onclick = async () => {
    const a = todosOf(L).find(x => x.id === b.dataset.tdgo).at, T = L.text;
    if (a.k === 'sound') { if (recKey(a.clip)) location.hash = '#record/' + encodeURIComponent(a.clip); else redo(a.clip, a.text, a.role); return; }
    qform = null; sel = null; panel = null;
    if (a.k === 'line') { const i = T.lines.findIndex(l => l.zh === a.zh); editSec = 'text'; jumpTo = `.pr-tl[data-ln="${i >= 0 ? i : Math.min(a.i, T.lines.length - 1)}"]`; }
    else if (a.k === 'title') { editSec = 'text'; jumpTo = '.pr-tedh'; }
    else if (a.k === 'char' || a.k === 'word') { const kind = a.k + 's', k = L[kind].findIndex(x => (x.c || x.w) === (a.c || a.w)); editSec = 'targets'; sel = k >= 0 ? { kind, k } : null; jumpTo = k >= 0 ? '.pr-edit' : '.pr-words'; }
    else if (a.k === 'questions') { editSec = 'exercises'; jumpTo = '.pr-ex-list li:has(.pr-qs)'; }
    else if (a.k === 'picture') { editSec = null; jumpTo = '.pr-scene'; }
    else { editSec = 'text'; jumpTo = '.pr-tl'; }
    redraw();
  });
  if (jumpTo) { const s = jumpTo; jumpTo = null; flash(view.querySelector(s)); }
  const onAct = (el, fn) => { el.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); fn(); });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); fn(); } }); };
  view.querySelectorAll('[data-redo]').forEach(b => onAct(b, () => redo(b.dataset.redo, b.dataset.text, b.dataset.role)));
  view.querySelectorAll('[data-redochar]').forEach(b => onAct(b, () => {
    const c = b.dataset.redochar, wd = b.dataset.w, h = b.dataset.h, hintKnown = h !== c || app.inApp?.(c);
    const opt = (k, label, use) => `<button class="btn ghost wb-rc" data-k="${esc(k)}"><b>${label}</b> <span class="zh">${esc(k)}</span><small>${use}</small></button>`;
    const w = document.createElement('div'); w.className = 'sheet-wrap mc-wrap';
    w.innerHTML = `<div class="sheet pr-review" role="dialog" aria-modal="true"><h2>Redo sound · <span class="zh">${esc(c)}</span></h2>
      <p class="sub">A new character has three sounds.</p>
      <div class="wb-redochoice">${opt(c, 'Character alone', 'recorded by a person · meeting it, then…')}${wd !== c ? opt(wd, 'Example word', '…meeting it') : ''}
        ${hintKnown ? opt(h, 'Long hint', 'quizzes: Find it, Character check') : '<p class="sub">The long hint for quizzes is made when the lesson is published.</p>'}</div>
      <div class="row"><button class="btn ghost" id="rcX">Cancel</button></div></div>`;
    document.body.appendChild(w);
    w.querySelector('#rcX').onclick = () => w.remove();
    w.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { w.remove();
      if (x.dataset.k === c && app.recordItems().some(r => r.key === c)) { location.hash = '#record/' + encodeURIComponent(c); return; }   // the character alone: always a person's recording
      redo(x.dataset.k, x.dataset.k, 'narrator'); });
  }));
  view.querySelector('#picEdit')?.addEventListener('click', () => {
    const T = L.text;
    app.editScene({ id: L.id, title: T.title, en: T.en, lines: T.lines, scene: T.scene }, async sc => { T.scene = sc; change(`${L.id}: picture edited`); }, () => redraw());
  });
  if (ed('targets')) view.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => { sel = { kind: b.dataset.pick, k: +b.dataset.k }; redraw(); }));
  if (ed('targets') && sel && L[sel.kind]?.[sel.k]) {
    const it = L[sel.kind][sel.k], name = it.c || it.w || it.name;
    view.querySelector('#eX').onclick = () => { sel = null; redraw(); };
    view.querySelector('#eDel').onclick = () => { L[sel.kind].splice(sel.k, 1); change(`${L.id}: removed ${name}`); sel = null; redraw(); };
    view.querySelector('#eOk').onclick = () => {
      const to = view.querySelector('#eM').value, py = view.querySelector('#eP'), en = view.querySelector('#eE');
      if (py && py.value.trim() !== (it.py || '')) { change(`${L.id}: ${name} pinyin ${it.py || '—'} → ${py.value.trim()}`); it.py = py.value.trim(); }
      if (en && en.value.trim() !== (it.en || '')) { change(`${L.id}: ${name} English → ${en.value.trim()}`); it.en = en.value.trim(); }
      if (to !== L.id) { L[sel.kind].splice(sel.k, 1); Ls[idx(to)][sel.kind].push(it); change(`${name}: moved ${L.id} → ${to}`); }
      sel = null; redraw();
    };
  }
  view.querySelectorAll('[data-addgo]').forEach(b => b.onclick = () => {
    const kind = b.dataset.addgo, val = view.querySelector(`[data-add="${kind}"]`).value.trim(); if (!val) return;
    if (kind === 'chars') {
      for (const c of new Set([...val].filter(c => HANRE.test(c)))) {
        const from = Ls.find(x => x.chars.some(g => g.c === c));
        if (from === L) continue;
        if (from) { const g = from.chars.splice(from.chars.findIndex(g => g.c === c), 1)[0]; L.chars.push(g); change(`${c}: moved ${from.id} → ${L.id}`); }
        else { L.chars.push({ c, py: app.charPy(c) || '', en: '' }); change(`${L.id}: added ${c} (new to the course)`); }
      }
    } else if (kind === 'words') {
      for (const w of val.split(/[\s,，、]+/).filter(Boolean)) {
        const from = Ls.find(x => x.words.some(y => y.w === w));
        if (from === L) continue;
        if (from) { const y = from.words.splice(from.words.findIndex(y => y.w === w), 1)[0]; L.words.push(y); change(`${w}: moved ${from.id} → ${L.id}`); }
        else { L.words.push({ w, py: '', en: '' }); change(`${L.id}: added word ${w}`); }
      }
    } else {
      const hits = Ls.flatMap(x => ['patterns', 'grammar'].flatMap(k => x[k].map((g, j) => ({ x, k, j, g })))).filter(h => h.x !== L && (h.g.name + h.g.ex + h.g.id).includes(val));
      if (!hits.length) return app.toast('No pattern or grammar point matches “' + val + '”.');
      const h = hits[0]; h.x[h.k].splice(h.j, 1); L[h.k].push(h.g); change(`${h.g.name}: moved ${h.x.id} → ${L.id}`);
    }
    redraw();
  });
  if (ed('exercises')) {
    const ex = L.exercises ||= [];
    view.querySelectorAll('[data-exmv]').forEach(b => b.onclick = () => { const [i, d] = b.dataset.exmv.split(':').map(Number), j = i + d; if (j < 0 || j >= ex.length) return; [ex[i], ex[j]] = [ex[j], ex[i]]; change(`${L.id}: exercise ${typeOf(ex[j]).zh} moved ${d < 0 ? 'up' : 'down'}`); qform = null; redraw(); });
    view.querySelectorAll('[data-exdel]').forEach(b => b.onclick = () => { const e = ex.splice(+b.dataset.exdel, 1)[0]; change(`${L.id}: exercise ${typeOf(e).zh} removed`); qform = null; redraw(); });
    view.querySelector('#exAdd')?.addEventListener('click', () => { const t = view.querySelector('#exAddT').value; ex.push({ type: t, built: !!TYPES[t].built, qs: [] }); change(`${L.id}: exercise ${TYPES[t].zh} added`); redraw(); });
    view.querySelectorAll('[data-qadd]').forEach(b => b.onclick = () => { qform = { ei: +b.dataset.qadd, qi: -1, q: {} }; redraw(); });
    view.querySelectorAll('[data-qed]').forEach(b => b.onclick = () => { const [ei, qi] = b.dataset.qed.split(':').map(Number); qform = { ei, qi, q: clone(ex[ei].qs[qi]) }; redraw(); });
    view.querySelectorAll('[data-qdel]').forEach(b => b.onclick = () => { const [ei, qi] = b.dataset.qdel.split(':').map(Number); ex[ei].qs.splice(qi, 1); change(`${L.id}: ${typeOf(ex[ei]).zh} question ${qi + 1} removed`); qform = null; redraw(); });
    view.querySelector('#qX')?.addEventListener('click', () => { qform = null; redraw(); });
    view.querySelector('#qOk')?.addEventListener('click', () => {
      const q = {};
      view.querySelectorAll('.pr-qform [data-f]').forEach(f => {
        const v = f.value.trim(), kind = f.dataset.kind;
        q[f.dataset.f] = kind === 'list' ? v.split('\n').map(x => x.trim()).filter(Boolean)
          : kind === 'pairs' ? v.split('\n').map(x => x.split(/\s*[=＝]\s*/)).filter(p => p[0]).map(p => [p[0].trim(), (p[1] || '').trim()])
          : kind === 'num' ? (parseInt(v, 10) || null) : v;
      });
      const e = ex[qform.ei]; e.qs ||= [];
      if (qform.qi < 0) { e.qs.push(q); change(`${L.id}: ${typeOf(e).zh} question added`); } else { e.qs[qform.qi] = q; change(`${L.id}: ${typeOf(e).zh} question ${qform.qi + 1} edited`); }
      qform = null; redraw();
    });
  }
  if (ed('text') && L.text) {
    const T = L.text;
    view.querySelectorAll('[data-tt]').forEach(inp => inp.onchange = () => { const k = inp.dataset.tt; let v = inp.value.trim();
      if (k === 'preview') { v = [...new Set([...v].filter(c => HANRE.test(c)))]; if (v.join('') === (T.preview || []).join('')) return; }
      else if (v === T[k]) return;
      change(`${L.id}: text ${k} → ${Array.isArray(v) ? v.join('') : v}`); T[k] = v; redraw(); });
    view.querySelectorAll('.pr-tl [data-lf]').forEach(inp => inp.onchange = () => {
      const k = +inp.closest('.pr-tl').dataset.ln, f = inp.dataset.lf, v = inp.value.trim(), ln = T.lines[k];
      if (v === ln[f]) return; change(`${L.id}: line ${k + 1} ${f === 's' ? 'speaker' : f} → ${v}`); ln[f] = v; redraw();
    });
    view.querySelectorAll('[data-lauto]').forEach(b => b.onclick = async () => {
      const k = +b.dataset.lauto, ln = T.lines[k];
      const { pinyin } = await import('./vendor/pinyin-pro/index.mjs');
      const py = pinyin(ln.zh.replace(/[^\u4e00-\u9fff]/g, ''), { toneType: 'symbol' });
      if (py !== ln.py) { change(`${L.id}: line ${k + 1} pinyin → ${py}`); ln.py = py; redraw(); }
    });
    view.querySelectorAll('[data-lmv]').forEach(b => b.onclick = () => { const [i, d] = b.dataset.lmv.split(':').map(Number), j = i + d; if (j < 0 || j >= T.lines.length) return; [T.lines[i], T.lines[j]] = [T.lines[j], T.lines[i]]; change(`${L.id}: line ${i + 1} moved ${d < 0 ? 'up' : 'down'}`); redraw(); });
    view.querySelectorAll('[data-ldel]').forEach(b => b.onclick = () => { const k = +b.dataset.ldel; change(`${L.id}: line ${k + 1} removed (${T.lines[k].zh})`); T.lines.splice(k, 1); redraw(); });
    view.querySelector('#lAdd').onclick = () => { T.lines.push({ s: T.lines.at(-1)?.s === 'mia' ? 'leo' : 'mia', zh: '', py: '', en: '' }); change(`${L.id}: line ${T.lines.length} added`); redraw(); };
  }
  if (!L.text) return;

  // ----- wiring: right -----
  const T = L.text;
  view.querySelector('#txReview')?.addEventListener('click', () => {
    const prev = T.reviewed?.hash === textHash(T) ? T.reviewed.checks || {} : {};   // a review of this same text: start from its answers
    reviewAns = Object.fromEntries(CHECKLIST.map(([id]) => [id, prev[id] ?? (id === 'picture' ? null : true)]));   // everything starts at OK except the picture: change what is wrong
    panel = 'review'; editSec = null; redraw();
  });
  view.querySelector('#txUndo')?.addEventListener('click', () => {
    if (!confirm(`Undo all changes to ${L.id} since it was published? The text, picture, characters, words and exercises go back to what children see.`)) return;
    const S = clone(T.published.snap), keepSt = Object.fromEntries(STATUS_KEYS.filter(k => T[k] !== undefined).map(k => [k, T[k]]));
    L.chars = S.chars; L.words = S.words; L.exercises = S.exercises; L.text = { ...S.text, ...keepSt };
    change(`${L.id}: back to the published version`); redraw();
  });
  if (panel === 'review') {
    const w = view.querySelector('.wb-ops'), ans = reviewAns;
    const ready = () => !Object.values(ans).some(v => v === null || v === '');
    const paint = () => {
      w.querySelectorAll('[data-cl]').forEach(li => { const v = ans[li.dataset.cl], note = li.querySelector('.pr-clnote');
        li.querySelector('[data-v="ok"]').classList.toggle('on', v === true);
        li.querySelector('[data-v="bad"]').classList.toggle('on', typeof v === 'string');
        note.hidden = typeof v !== 'string'; if (typeof v === 'string' && note.value !== v) note.value = v; });
      w.querySelector('#rvSave').disabled = !ready();
    };
    w.querySelectorAll('[data-cl]').forEach(li => {
      const id = li.dataset.cl, note = li.querySelector('.pr-clnote');
      li.querySelector('[data-v="ok"]').onclick = () => { ans[id] = true; paint(); };
      li.querySelector('[data-v="bad"]').onclick = () => { ans[id] = typeof ans[id] === 'string' ? ans[id] : ''; paint(); note.focus(); };
      note.oninput = () => { ans[id] = note.value.trim(); w.querySelector('#rvSave').disabled = !ready(); };
    });
    paint();
    w.querySelector('#rvBack').onclick = () => { panel = null; redraw(); };
    w.querySelector('#rvSave').onclick = () => {
      const probs = auto.filter(c => c[0] !== 'hint');
      const issues = [...probs.map(([, t]) => t), ...CHECKLIST.filter(([id]) => typeof ans[id] === 'string').map(([id, zh]) => `${zh}: ${ans[id]}`)];
      T.reviewed = { hash: textHash(T), qhash: qHash(L), at: new Date().toISOString(), by: 'owner', checks: { ...ans }, issues };
      if (ans.picture === true) T.picture = { at: T.reviewed.at, scene: clone(T.scene) };
      change(`${L.id}: reviewed${issues.length ? ` (${issues.length} open problem${issues.length > 1 ? 's' : ''})` : ''}`);
      // Problems of the checklist become to-do items; one answered OK now is settled
      const K = { picture: { k: 'picture' }, question: { k: 'questions' } }, t = T.reviewed.at, mine = x => x.lesson === L.id && x.cl && !x.done;
      const bad = CHECKLIST.filter(([id]) => typeof ans[id] === 'string'), was = Object.fromEntries(bad.map(([id]) => [id, TD.now(K[id] || { k: 'whole' }, L)]));
      panel = null; reviewAns = null; app.toast('Review saved.');
      if (bad.length || TODOS.some(mine)) saveTodo(items => {
        for (const [id, zh] of bad) { const old = items.find(x => mine(x) && x.cl === id);
          if (old) Object.assign(old, { what: ans[id], was: was[id], fixed: undefined, ok: undefined, skip: undefined });
          else items.push({ id: `r${Date.parse(t).toString(36)}${id}`, lesson: L.id, at: K[id] || { k: 'whole' }, what: `${zh}：${ans[id]}`, by: 'owner', made: t, was: was[id], cl: id }); }
        for (const x of items) if (mine(x) && ans[x.cl] === true) x.fixed ||= t;
      }, `To-do ${L.id}: from the review`);
      else redraw();
    };
  }
  view.querySelector('#txPub')?.addEventListener('click', () => {
    const f = view.querySelector('#pbForce');
    if (f && !f.checked) { app.toast('Tick “Publish anyway” to publish with open problems.'); f.closest('label').classList.add('nudge'); return; }
    publish([L.id]);
  });

  // Publish: record what children will see (a snapshot), save, rebuild the app; undone if the rebuild fails.
  async function publish(ids) {
    const old = {}, msgs = [], now = new Date().toISOString();
    for (const id of ids) {
      const X = Ls[idx(id)], Tx = X.text, iss = Tx.reviewed?.issues || [];
      old[id] = Tx.published ? clone(Tx.published) : null;
      Tx.published = { hash: textHash(Tx), qhash: qHash(X), at: now, by: 'owner', issues: iss, forced: iss.length > 0, snap: snapOf(X) };
      const m = `${id}: published${iss.length ? ` with ${iss.length} open problem${iss.length > 1 ? 's' : ''}` : ''}`; msgs.push(m); CHANGES.push(m);
    }
    keep();
    const undo = why => { for (const id of ids) { const Tx = DRAFT.lessons.find(x => x.id === id).text; if (old[id]) Tx.published = old[id]; else delete Tx.published; } if (why) change(why); };
    job = { ids, msg: 'saving' }; redraw();
    try { await flush(`Publish ${ids.join(' ')}`); }
    catch (e) { undo(); CHANGES = CHANGES.filter(c => !msgs.includes(c)); keep(); job = null; redraw(); app.toast('Not published: ' + e.message); return; }
    try {
      const t0 = Date.now(), nonce = await adm.rebuild();
      const r = await adm.waitRebuild(nonce, () => { job.msg = `rebuilding the app and making voice clips, ${Math.round((Date.now() - t0) / 1000)} s`; const h = document.getElementById('prJob'); if (h) h.textContent = `Publishing ${ids.join(' ')}… ${job.msg}`; const c = document.querySelector('.wb-job'); if (c) c.textContent = `Publishing… ${job.msg}`; });
      if (!r.ok) {
        undo(`${ids.join(' ')}: publish undone (the app could not be rebuilt)`); await flush('Publish undone').catch(() => {});
        job = null; redraw(); errorSheet(`Not published: the app could not be rebuilt, so children still see what they saw before. Send this to Claude:`, r.error); return;
      }
      job = null; if (TODOS.some(it => !it.done && it.at.k !== 'check' && stOf(it) === 'done')) saveTodo(() => {}, `To-do: finished with ${ids.join(' ')}`); redraw(); app.toast(`Published ${ids.join(' ')}${r.newClips.length ? ` · ${r.newClips.length} new voice clip${r.newClips.length > 1 ? 's' : ''}` : ''}. The site updates in about a minute.`);
    } catch (e) { job = null; redraw(); errorSheet('Something went wrong while publishing. Reload the page and check the lesson status; ask Claude if it looks wrong.', e.message || String(e)); }
  }
  function errorSheet(text, detail) {
    const w = document.createElement('div'); w.className = 'sheet-wrap mc-wrap';
    w.innerHTML = `<div class="sheet pr-review" role="dialog" aria-modal="true"><p>${esc(text)}</p><pre>${esc(detail)}</pre><div class="row"><button class="btn" id="erX">Close</button></div></div>`;
    document.body.appendChild(w); w.querySelector('#erX').onclick = () => w.remove();
  }
  function publishAllSheet() {
    const list = Ls.filter(canPub), batch = list.map(x => x.id);
    const rows = list.map(X => ({ X, bl: blockers(X, idx(X.id), batch), iss: X.text.reviewed?.issues || [] }));
    const okRows = rows.filter(r => !r.bl.length), anyIss = okRows.some(r => r.iss.length);
    const w = document.createElement('div'); w.className = 'sheet-wrap mc-wrap';
    w.innerHTML = `<div class="sheet pr-review" role="dialog" aria-modal="true"><h2>Publish all reviewed lessons</h2>
      <ul class="wb-publist">${rows.map(r => `<li><b>${esc(r.X.id)}</b> <span class="zh">${esc(r.X.text.title)}</span> ${r.bl.length ? `<span class="bad-t">not published: ${esc(r.bl.join(' '))}</span>` : r.iss.length ? `<span class="warn-t">⚠ ${r.iss.length} open problem${r.iss.length > 1 ? 's' : ''}</span>` : '<span class="ok-t">✓</span>'}</li>`).join('')}</ul>
      ${anyIss ? '<label class="pr-force"><input type="checkbox" id="paForce"> Publish the lessons with open problems too — they stay marked ⚠ until fixed and published again.</label>' : ''}
      <p class="sub">One rebuild for all of them: voice clips are made and the app is updated (a few minutes).</p>
      <div class="row"><button class="btn ghost" id="paX">Cancel</button><button class="btn" id="paGo" ${okRows.length ? '' : 'disabled'}>Publish ${okRows.length}</button></div></div>`;
    document.body.appendChild(w);
    w.querySelector('#paX').onclick = () => w.remove();
    w.querySelector('#paGo').onclick = () => {
      const force = w.querySelector('#paForce')?.checked, ids = okRows.filter(r => force || !r.iss.length).map(r => r.X.id);
      if (!ids.length) { app.toast('Tick the box to publish lessons with open problems.'); return; }
      w.remove(); publish(ids);
    };
  }
}
