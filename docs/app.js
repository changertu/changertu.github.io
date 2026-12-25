// 长耳兔跟读 · LongEars Shadow Reading (repo formerly Shadow Chinese). L1 web demo. Plain ES module, no build step.
const $ = (s, el = document) => el.querySelector(s);
const view = $('#view');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HAN = /[一-鿿]/;
const ICON = {
  puzzle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h4v2.5a1.5 1.5 0 0 0 3 0V3h3a2 2 0 0 1 2 2v4h-2.5a1.5 1.5 0 0 0 0 3H21v7a2 2 0 0 1-2 2h-4v-2.5a1.5 1.5 0 0 0-3 0V21H5a2 2 0 0 1-2-2v-4h2.5a1.5 1.5 0 0 0 0-3H3V5a2 2 0 0 1 2-2z"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>',
  flame: '<svg viewBox="0 0 24 24"><path d="M12 22c4 0 7-2.8 7-6.8 0-4.4-3.6-6.7-4.4-11.2-2.6 1.6-4.1 4.2-3.9 7-1.3-.6-2.2-1.9-2.4-3.4C6.6 9.4 5 12 5 15.2 5 19.2 8 22 12 22z"/></svg>',
  speaker: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  stop: '<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/></svg>',
  check: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="currentColor" stroke="none"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',   // a finished step / lesson
  play: '<svg viewBox="0 0 24 24"><path d="M8.5 5.8v12.4a.8.8 0 0 0 1.2.7l9.6-6.2a.8.8 0 0 0 0-1.4L9.7 5.1a.8.8 0 0 0-1.2.7z" fill="currentColor" stroke="none"/></svg>',   // play a video (Watch the strokes)
  replay: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M10 9l5 3-5 3z" fill="currentColor"/></svg>',
  gem: '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>',   // spendable stars (data still lives in S.gems)
  map: '<svg viewBox="0 0 24 24"><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/></svg>',
  pencil: '<svg viewBox="0 0 24 24"><path d="M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="M14 6.5l3 3"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  target: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21a2 2 0 0 1 2-2h13"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/></svg>',
  parent: '<svg viewBox="0 0 24 24"><circle cx="9" cy="7" r="3"/><circle cx="17" cy="9" r="2.3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M14.5 20c0-2.6 1.1-4.6 3.5-4.6S21.5 17.4 21.5 20"/></svg>',
};
const starRow = (n, max = 3) => `<span class="stars" aria-label="${n} of ${max} stars">${Array.from({ length: max }, (_, i) => `<span class="${i < n ? 'on' : ''}">${ICON.star}</span>`).join('')}</span>`;
const tzg = (c, cls = '') => `<span class="tzg ${cls}"><span>${esc(c)}</span></span>`;

/* ---------- state ---------- */
// 2026-12-24: the new course (614 lessons planned) replaced the old one and every record starts again from zero
// (course/DESIGN.md 新课程上线). COURSE marks which course a record belongs to; cloud.js ignores records of an older one.
// Test mode (Admin → Settings): a record of its own, and now() can run some days ahead (test-mode.js).
const TM = await import('./test-mode.js' + new URL(import.meta.url).search);
const { TEST, now } = TM;
const COURSE = 2, KEY = 'shadowchinese.v2' + TM.suffix;
try { localStorage.removeItem('shadowchinese.v1'); } catch (e) { /* storage blocked */ }
const today = () => new Date(now()).toLocaleDateString('en-CA');
const blank = () => ({ course: COURSE, mic: { ok: false }, settings: { pinyin: true, goal: 2, rate: 0.8, meaning: true, review: true, strokes: true, skipRecording: false }, sv: 3, srs: {}, reviewDay: '', done: {}, days: {}, learned: [], learnedOn: {}, misses: {}, streak: { n: 0, last: '', best: 0 },
  gems: { balance: 0, total: 0 }, badges: { owned: [], worn: null }, ...(TEST ? { test: 1 } : {}) });   // test: this record (and its account) belongs to test mode
const SM = await import('./sync-merge.js' + new URL(import.meta.url).search);
let S, S0 = {}, lastText = null;        // S0: what was stored on this device; lastText: the stored record as this window last read or wrote it
try { lastText = localStorage.getItem(KEY); S0 = JSON.parse(lastText || '{}') || {}; } catch (e) { /* none */ }
S = Object.assign(blank(), S0);
// Settings of 2026-12-21 (sv 2): pinyin, English and writing are on by default; daily review is a switch (it was a number, 0 = off);
// Skip recording moved to the admin Settings page and starts off. Applied once to devices that were used before.
if (S.settings && S.settings.pyFade == null) S.settings.pyFade = true;
if (S0.settings && !S0.sv) S.settings = { ...blank().settings, goal: S0.settings.goal ?? 2, rate: S0.settings.rate ?? 0.8, review: S0.settings.review !== 0 };
// 2026-12-24 (sv 3): two lessons a day by default again (the new course has 4–5 new characters a lesson). Whoever still has the 1 of that morning gets 2.
if (S0.settings && (S0.sv || 0) < 3) { if (S.settings.goal === 1) S.settings.goal = 2; S.sv = 3; }
S.srs ||= {};
// The words the speech checker heard used to be kept, and nothing read them (removed 2026-12-26; sync-merge.js drops them from the account).
delete S.heard;
for (const r of [S.cur, S.tcur, ...Object.values(S.runs || {})]) for (const b of r?.best || []) if (b) delete b.heard;
// A device with a parent account sends each change to it a little later (cloud.js; course/DESIGN.md 账号与同步).
let cloudDirty = null, frozen = false;                 // frozen: the page is about to reload with another record
const save = () => { if (frozen) return; catchUp(); try { const t = JSON.stringify(S); localStorage.setItem(KEY, t); lastText = t; } catch (e) { /* private mode */ } cloudDirty?.(); };
// Two windows of one browser (the Android app and Chrome share the storage) each hold the record: before this window writes, sends or
// shows it, what another one stored meanwhile is merged in, like a second device's (2026-12-26). True when something came in.
function catchUp() {
  if (frozen) return false;
  let t = null, theirs = null;
  try { t = localStorage.getItem(KEY); if (t == null || t === lastText) return false; theirs = JSON.parse(t); } catch (e) { return false; }
  if (theirs?.course !== COURSE) return false;
  let base = {}; try { base = JSON.parse(lastText || '{}') || {}; } catch (e) { /* unreadable: as if nothing was shared */ }
  const m = SM.mergeState(base, S, theirs);
  for (const k of SM.DEVICE_KEYS) { const v = JSON.stringify(S[k]) === JSON.stringify(base[k]) ? theirs[k] : S[k]; if (v !== undefined && k !== 'heard') m[k] = v; }
  putIn(m); lastText = t;
  return true;
}
// Replace the record in place. The pages hold parts of it (the lesson in progress): merged parts of S itself stay the same objects.
function putIn(m) { for (const k of Object.keys(S)) delete S[k]; Object.assign(S, blank(), m); S.srs ||= {}; S.learnedOn ||= {}; }
const dayRec = (d = today()) => (S.days[d] ||= { lessons: 0, secs: 0, scores: [] });

/* ---------- course ---------- */
const { renderScene, renderWordPic, KIT, toneSvg, toneColor } = await import('./scene-kit.js' + new URL(import.meta.url).search);
// The data files are asked for by index.html, all at once, before this script is even here (BOOT); always revalidated (cheap ETag check).
// Only the course is needed: the small ones are left out when they take too long, and nothing below may wait without an end.
const grab = f => (window.BOOT?.[f] || fetch(`data/${f}.json`, { cache: 'no-cache' })).then(r => r.ok ? r.json() : Promise.reject(new Error(`${f}.json ${r.status}`)));
const small = (f, none) => Promise.race([grab(f), new Promise(r => setTimeout(r, 4000, none))]).catch(() => none);
const SMALL = { badges: small('badges', { themes: {}, badges: [] }), ovr: small('audio-overrides', {}), human: small('human-audio', {}), shared: small('app-settings', {}) };   // side by side: 4 s at most for all of them
const C = await grab('course').catch(() => new Promise(r => setTimeout(r, 1500)).then(() => fetch('data/course.json', { cache: 'no-cache' })).then(r => r.json()));   // one more try by itself, then the start page offers one
let BADGES = await SMALL.badges;
const LOCAL = {};                  // per-clip fixes made in admin mode (version stamps / this device's fresh copy)
const OVR = await SMALL.ovr;
const HUMAN = await SMALL.human;                         // single characters recorded by a person: { 大: { v } }
// Settings the owner sets for everyone (Admin → Settings → Save). Copied into S.settings, so a device that is offline keeps the last ones.
let SHARED = await SMALL.shared;            // none: this device's copy
// Features for everyone (Admin → Settings → Features, course/DESIGN.md 功能开关, 2026-12-23): app-settings.json features[name] = false
// turns a feature off on every device; the parents' own switch for it is then hidden. Missing = on.
const FEATURES = [
  ['review', 'Daily review', 'Old characters come back on a schedule (spaced review). Off: no review at all.'],
  ['catchUp', 'Review days', 'When too many characters are due, the day is a review day and a new lesson is optional.'],
  ['wordRead', 'Read the new words', 'From Level 2: each new word on a card, with its sentence, before the story.'],
  ['practice', 'Practice', 'From Level 3: pick the word, put words or sentences in order, find the mistake. Also in the daily review.'],
  ['pyFade', 'Hide pinyin of known characters', 'Characters right in two reviews show no pinyin in the lesson text.'],
  ['order', 'Put it in order', 'Up to Level 4: one sentence a day in the review, tap the word tiles in order.'],
  ['friends', 'Find the friends', 'Up to Level 4: one round a day in the review, tap the characters that share a part.'],
  ['also', 'More words', 'After a right answer in the review: other words with the same character.'],
  ['parts', 'Parts of a character', 'Parts button on new-character pages: the character splits into its parts.'],
  ['writing', 'Practise writing', 'Watch, then write each new character stroke by stroke.'],
  ['tips', 'Rabbit points the way', 'The first time a child meets something new, the rabbit points at what to tap.'],
];
const on = k => SHARED.features?.[k] !== false;
const useShared = () => { if (SHARED.rate != null) S.settings.rate = SHARED.rate; S.settings.skipRecording = TEST; };   // recordings can be skipped in test mode only (2026-12-25)
useShared(); save();
let ALIKE = {};                         // quiz choices that make a child look twice: { 字: [look-alikes, homophones] } (scripts/build_placement.py)
grab('alike').then(j => { ALIKE = j; }).catch(() => { /* random choices */ });         // big and not needed to open the app
let PARTS = {};                         // how a character splits into two parts (scripts/build_parts.py; data LGPL-3, docs/data/parts/)
fetch('data/char-parts.json').then(r => r.json()).then(j => { PARTS = j; }).catch(() => {});
const { stepsHtml } = await import('./install-guide.js' + new URL(import.meta.url).search);
const ADM = await import('./admin-mode.js' + new URL(import.meta.url).search);
const PX = await import('./practice.js' + new URL(import.meta.url).search);
const MIX = await import('./review-mix.js' + new URL(import.meta.url).search);
const { menuHtml, bindMenu } = await import('./admin-menu.js' + new URL(import.meta.url).search);
const sceneSvg = L => L.scene ? renderScene(L.scene, C.artStyle || 'flat') : '';
const lessonById = Object.fromEntries(C.lessons.map(L => [L.id, L]));
// Topic lessons (course/DESIGN.md 主题课): free-choice reading beside the course, open to everyone from the start; each card shows the
// recommended level ("Best after L1") and "Ready" once the child has finished it (or skipped it after the Level test). They have their own records (S.tcur, S.tdone) and never count as the day's lessons.
const topicById = Object.fromEntries((C.topics || []).flatMap(t => t.lessons.map(L => [L.id, Object.assign(L, { isTopic: true, topicEn: t.en, topicZh: t.zh, newChars: [], preview: [] })])));
const topicOpen = () => true;   // free choice from day one, not opened by level (2026-12-22)
const topicReady = L => C.lessons.every(x => x.level > L.after || S.done[x.id] || x.level < (S.startAt || 0));   // the recommended level is reached
const openTopics = () => Object.values(topicById).filter(topicOpen);
const todoLessons = () => C.lessons.filter(L => !S.done[L.id] && L.level >= (S.startAt || 0));   // S.startAt: the level chosen after the Level test
const charPy = Object.fromEntries(C.chars.map(c => [c.c, c.py]));
const wordTokens = (w, py) => { const p = py.split(' '); let k = 0; return [...w].map(ch => HAN.test(ch) ? { c: ch, py: p[k++] } : { c: ch }); };
for (const L of C.lessons) for (const w of L.words || []) w.tokens = wordTokens(w.w, w.py);
for (const L of C.lessons) for (const ln of L.lines) {
  const py = ln.py.split(' '); let k = 0, pv = new Set(L.preview || []);
  ln.tokens = [...ln.zh].map(ch => HAN.test(ch) ? { c: ch, py: py[k++], pv: pv.has(ch) } : { c: ch });
  for (const t of ln.tokens) if (t.py && !charPy[t.c]) charPy[t.c] = t.py;
}
// topic texts and words: tokens only (a character met only here is not a course character: no quizzes, no review)
const toTokens = (zh, py) => { const p = py.split(' '); let k = 0; return [...zh].map(ch => HAN.test(ch) ? { c: ch, py: p[k++] } : { c: ch }); };
for (const L of Object.values(topicById)) { L.lines.forEach(ln => { ln.tokens = toTokens(ln.zh, ln.py); }); L.words.forEach(w => { w.tokens = toTokens(w.w, w.py); }); }


// S.learnedOn: the day each character was collected (for the Learning report). Older records: the first day its lesson was done.
// Characters known already at the Level test have no day: they count as collected, not as collected this week.
function learn(c) { if (S.learned.includes(c)) return; S.learned.push(c); S.learnedOn[c] = today(); }
if (!S0.learnedOn) {
  const on = (id, day) => (lessonById[id]?.newChars || []).forEach(([c]) => { if (S.learned.includes(c)) S.learnedOn[c] ??= day; });
  for (const day of Object.keys(S.days).sort()) (S.days[day].ids || []).forEach(id => on(id, day));
  for (const [id, r] of Object.entries(S.done)) if (r.ts) on(id, new Date(r.ts).toLocaleDateString('en-CA'));
}

/* ---------- characters: distinct silhouettes (Mia: two buns · Leo: yellow cap · Mom: top bun, long hair, earrings · Dad: short hair, glasses) ---------- */
const SKIN = '#ffd9c2', INK = '#2b1b3d';
const face = (eyesY = 38) => `<circle cx="32" cy="37" r="13.5" fill="${SKIN}"/>
  <circle cx="26.5" cy="${eyesY}" r="1.9" fill="${INK}"/><circle cx="37.5" cy="${eyesY}" r="1.9" fill="${INK}"/>
  <circle cx="23" cy="42.5" r="2.4" fill="#ff9a8a" opacity=".7"/><circle cx="41" cy="42.5" r="2.4" fill="#ff9a8a" opacity=".7"/>`;
const AVATAR = {
  mia: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#e8503a"/>
    <circle cx="13" cy="21" r="8.5" fill="${INK}"/><circle cx="51" cy="21" r="8.5" fill="${INK}"/>
    <path d="M10 15l5 4M54 15l-5 4" stroke="#ffc21a" stroke-width="3" stroke-linecap="round"/>
    <path d="M16 40a16 17 0 0 1 32 0v3H16z" fill="${INK}"/>${face()}
    <path d="M18.5 35c1.5-8.5 7-13 13.5-13s12 4.5 13.5 13c-5-1.5-9.5-4.5-11-8.5-3 4.5-9 7.5-16 8.5z" fill="${INK}"/>
    <path d="M28 44q4 3 8 0" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="M15 64c2-8 8.5-11 17-11s15 3 17 11z" fill="#fff"/></svg>`,
  leo: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#2f6fe4"/>
    <path d="M18.5 36c0-9 6-14 13.5-14s13.5 5 13.5 14z" fill="#6b3b1e"/>${face(39)}
    <path d="M17 31.5c0-9.5 6.5-15.5 15-15.5s15 6 15 15.5z" fill="#ffc21a"/>
    <path d="M44 30.5h11.5c2 0 2 2.6 0 3.2L44 34.5z" fill="#e39400"/><circle cx="32" cy="16.5" r="2" fill="#e39400"/>
    <path d="M26.5 43.5q5.5 4.5 11 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M15 64c2-8 8.5-11 17-11s15 3 17 11z" fill="#17946a"/></svg>`,
  mom: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#8a4fd8"/>
    <circle cx="32" cy="12.5" r="7.5" fill="#5a2e1a"/>
    <path d="M14.5 41c0-14.5 7.5-22 17.5-22s17.5 7.5 17.5 22v12h-35z" fill="#5a2e1a"/>${face()}
    <path d="M19 34c3-8 8.5-11.5 15-11.5 5.5 0 9.5 3 11.5 9-6.5-.5-13-3-16.5-6.5-2 4-5.5 7-10 9z" fill="#5a2e1a"/>
    <circle cx="18.3" cy="44" r="2.2" fill="#ffc21a"/><circle cx="45.7" cy="44" r="2.2" fill="#ffc21a"/>
    <path d="M28 44.5q4 2.5 8 0" stroke="#c93a26" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M15 64c2-8 8.5-11 17-11s15 3 17 11z" fill="#ffc9d6"/></svg>`,
  teacher: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#2fa6a0"/>
    <path d="M15.5 44V33c0-10 7-16.5 16.5-16.5S48.5 23 48.5 33v11z" fill="#3b2a20"/>${face()}
    <path d="M18.5 33c1.5-8 7-12.5 13.5-12.5s12 4.5 13.5 12.5c-5-4-10-5.5-13.5-5.5S23.5 29 18.5 33z" fill="#3b2a20"/>
    <path d="M27.5 44.5q4.5 3 9 0" stroke="#c93a26" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M15 64c2-8 8.5-11 17-11s15 3 17 11z" fill="#ffffff"/></svg>`,
  nainai: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#c9543f"/><circle cx="32" cy="13" r="7" fill="#b9bec6"/><path d="M16 40c0-14 7-21 16-21s16 7 16 21v5H16z" fill="#b9bec6"/><circle cx="32" cy="37" r="13.5" fill="#ffd9c2"/><circle cx="26.5" cy="38.5" r="1.9" fill="#2b1b3d"/><circle cx="37.5" cy="38.5" r="1.9" fill="#2b1b3d"/><circle cx="23" cy="43" r="2.4" fill="#ff9a8a" opacity=".7"/><circle cx="41" cy="43" r="2.4" fill="#ff9a8a" opacity=".7"/><g fill="none" stroke="#2b1b3d" stroke-width="1.6"><circle cx="26.5" cy="38.5" r="4.4"/><circle cx="37.5" cy="38.5" r="4.4"/><path d="M30.9 38.5h2.2"/></g><path d="M20.5 34.5l-1.5-1M43.5 34.5l1.5-1M22 46q1 1.5 2.2 2M42 46q-1 1.5-2.2 2" stroke="#d99a7c" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M27 45q5 3.5 10 0" stroke="#c93a26" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M19 33c3-7 8-10.5 13-10.5S42 26 45 33c-5-1-9.5-3-13-6-3.5 3-8 5-13 6z" fill="#c9cdd3"/><circle cx="18.5" cy="45" r="2" fill="#ffc21a"/><circle cx="45.5" cy="45" r="2" fill="#ffc21a"/><path d="M15 64c2-8 8.5-11 17-11s15 3 17 11z" fill="#f2c4a0"/></svg>`,
  yeye: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#7a6a55"/><path d="M17.5 40c-1-6 0-12 2-14l3 6v9zM46.5 40c1-6 0-12-2-14l-3 6v9z" fill="#c9cdd3"/><circle cx="32" cy="37" r="13.5" fill="#ffd9c2"/><circle cx="26.5" cy="38.5" r="1.9" fill="#2b1b3d"/><circle cx="37.5" cy="38.5" r="1.9" fill="#2b1b3d"/><circle cx="23" cy="43" r="2.4" fill="#ff9a8a" opacity=".7"/><circle cx="41" cy="43" r="2.4" fill="#ff9a8a" opacity=".7"/><g fill="none" stroke="#2b1b3d" stroke-width="1.6"><circle cx="26.5" cy="38.5" r="4.4"/><circle cx="37.5" cy="38.5" r="4.4"/><path d="M30.9 38.5h2.2"/></g><path d="M20.5 34.5l-1.5-1M43.5 34.5l1.5-1M22 46q1 1.5 2.2 2M42 46q-1 1.5-2.2 2" stroke="#d99a7c" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M27 45q5 3.5 10 0" stroke="#c93a26" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M20 29c2-6 6.5-8.5 12-8.5S42 23 44 29c-3.5-3-7.5-4-12-4s-8.5 1-12 4z" fill="#c9cdd3"/><path d="M26 43.5q3-2.5 6-.5 3-2 6 .5-3 1.5-6 .8-3 .7-6-.8z" fill="#c9cdd3"/><path d="M15 64c2-8 8.5-11 17-11s15 3 17 11z" fill="#e9dcc0"/></svg>`,
  shushu: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#4cb866"/><path d="M17.5 36c0-11 6.5-17 14.5-17s14.5 6 14.5 17z" fill="#6b3b1e"/><circle cx="32" cy="37" r="13.5" fill="#ffd9c2"/><circle cx="26.5" cy="38.5" r="1.9" fill="#2b1b3d"/><circle cx="37.5" cy="38.5" r="1.9" fill="#2b1b3d"/><circle cx="23" cy="43" r="2.4" fill="#ff9a8a" opacity=".7"/><circle cx="41" cy="43" r="2.4" fill="#ff9a8a" opacity=".7"/><path d="M26.5 44q5.5 6 11 0z" fill="#c93a26"/><path d="M18.5 32c0-7 5-13 12-13 8 0 14 5 15 13-3-2-5.5-4.5-7-7-4 4-12 6-20 7z" fill="#6b3b1e"/><path d="M15 64c2-8 8.5-11 17-11s15 3 17 11z" fill="#3b4a63"/></svg>`,
  waipo: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#2f7fa8"/><path d="M15.5 42c-1-15 7-23 16.5-23s17.5 8 16.5 23c0 4-4 6-6 5V35H21.5v12c-2 1-6-1-6-5z" fill="#e6e8ec"/><circle cx="32" cy="37" r="13.5" fill="#ffd9c2"/><circle cx="26.5" cy="38.5" r="1.9" fill="#2b1b3d"/><circle cx="37.5" cy="38.5" r="1.9" fill="#2b1b3d"/><circle cx="23" cy="43" r="2.4" fill="#ff9a8a" opacity=".7"/><circle cx="41" cy="43" r="2.4" fill="#ff9a8a" opacity=".7"/><path d="M20.5 34.5l-1.5-1M43.5 34.5l1.5-1M22 46q1 1.5 2.2 2M42 46q-1 1.5-2.2 2" stroke="#d99a7c" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M27 45q5 3.5 10 0" stroke="#c93a26" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M19 33c2-8 7-11 13-11s11 3 13 11c-2.5-3.5-5-5-8-6-5 .5-13 1.5-18 6z" fill="#e6e8ec"/><circle cx="41.5" cy="24" r="3" fill="#e8503a"/><path d="M15 64c2-8 8.5-11 17-11s15 3 17 11z" fill="#d8c2ea"/></svg>`,
  gugu: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#e39400"/><path d="M15.5 46V33c0-10 7-16.5 16.5-16.5S48.5 23 48.5 33v13c0 4-3 6-6 6H21.5c-3 0-6-2-6-6z" fill="#7a4b2a"/><circle cx="32" cy="37" r="13.5" fill="#ffd9c2"/><circle cx="26.5" cy="38.5" r="1.9" fill="#2b1b3d"/><circle cx="37.5" cy="38.5" r="1.9" fill="#2b1b3d"/><circle cx="23" cy="43" r="2.4" fill="#ff9a8a" opacity=".7"/><circle cx="41" cy="43" r="2.4" fill="#ff9a8a" opacity=".7"/><path d="M26.5 44q5.5 6 11 0z" fill="#c93a26"/><path d="M18.5 35c0-9 6-14.5 13.5-14.5S45.5 26 45.5 35c-3-2-6-6-7-9.5-4 5-12 8-20 9.5z" fill="#7a4b2a"/><path d="M15 64c2-8 8.5-11 17-11s15 3 17 11z" fill="#fff0c9"/></svg>`,
  jiujiu: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#8a4fd8"/><path d="M17.5 37c0-11 6.5-17 14.5-17s14.5 6 14.5 17z" fill="#1f1a2e"/><circle cx="32" cy="37" r="13.5" fill="#ffd9c2"/><circle cx="26.5" cy="38.5" r="1.9" fill="#2b1b3d"/><circle cx="37.5" cy="38.5" r="1.9" fill="#2b1b3d"/><circle cx="23" cy="43" r="2.4" fill="#ff9a8a" opacity=".7"/><circle cx="41" cy="43" r="2.4" fill="#ff9a8a" opacity=".7"/><path d="M26.5 44q5.5 6 11 0z" fill="#c93a26"/><path d="M20 24.5h24l-1.5-15h-21z" fill="#1f1a2e"/><path d="M20.5 22h23l-.3-3.5h-22.4z" fill="#e8503a"/><rect x="14.5" y="23.5" width="35" height="4" rx="2" fill="#1f1a2e"/><path d="M26.5 43.3q2.7-1.8 5.5-.2 2.8-1.6 5.5.2" stroke="#1f1a2e" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M15 64c2-8 8.5-11 17-11s15 3 17 11z" fill="#ffffff"/></svg>`,
  didi: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#f08a24"/>
    <circle cx="32" cy="38" r="14" fill="${SKIN}"/><circle cx="26.5" cy="40" r="2.1" fill="${INK}"/><circle cx="37.5" cy="40" r="2.1" fill="${INK}"/>
    <circle cx="22.5" cy="44.5" r="2.7" fill="#ff9a8a" opacity=".75"/><circle cx="41.5" cy="44.5" r="2.7" fill="#ff9a8a" opacity=".75"/>
    <path d="M17.5 37c0-10 6-15.5 14.5-15.5S46.5 27 46.5 37c-3-4-5-6.5-6.5-9.5-2 2.5-5 3.5-8 3.5s-6-1-8-3.5c-1.5 3-3.5 5.5-6.5 9.5z" fill="#3b2a20"/>
    <path d="M32 22c-1-4 1-7 4-7.5-1 2.5 0 5-1 7.5z" fill="#3b2a20"/><path d="M26 45.5q6 6 12 0z" fill="#c93a26"/>
    <path d="M15 64c2-8 8.5-11 17-11s15 3 17 11z" fill="#ffb020"/></svg>`,
  dad: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#3d6fb6"/>
    <path d="M17.5 36c0-11 6.5-17 14.5-17s14.5 6 14.5 17z" fill="${INK}"/>${face()}
    <path d="M18.5 32c1-8 6.5-12 13.5-12s12.5 4 13.5 12c-4-4-9-5.5-13.5-5.5S22.5 28 18.5 32z" fill="${INK}"/>
    <g fill="none" stroke="${INK}" stroke-width="1.8"><circle cx="26.5" cy="38" r="4.3"/><circle cx="37.5" cy="38" r="4.3"/><path d="M30.8 38h2.4"/></g>
    <path d="M27 44.5q5 3.5 10 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M15 64c2-8 8.5-11 17-11s15 3 17 11z" fill="#4a4a68"/></svg>`,
};
const speakerByName = Object.fromEntries(Object.entries(C.speakers).map(([k, v]) => [v.name, k]));
const who = (k, cls = '') => k === 'narrator' ? '' : `<span class="who ${cls}">${AVATAR[k] || ''}<small>${esc(C.speakers[k]?.name || k)}</small></span>`;

/* ---------- sound: speech (placeholder until real recordings) + effects ---------- */
let actx = null;
const audioCtx = () => { actx ||= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; };
function chime(ok) {
  try {
    const ctx = audioCtx(), t = ctx.currentTime;
    (ok ? [660, 990] : [220, 180]).forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = ok ? 'triangle' : 'sawtooth'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + i * 0.11); g.gain.exponentialRampToValueAtTime(ok ? 0.25 : 0.08, t + i * 0.11 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.11 + 0.25);
      o.connect(g).connect(ctx.destination); o.start(t + i * 0.11); o.stop(t + i * 0.11 + 0.3);
    });
  } catch (e) { /* no audio */ }
}
let zhVoice = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices().filter(v => /^zh(-|_)?(CN|Hans)?/i.test(v.lang) && !/HK|TW|yue/i.test(v.lang));
  zhVoice = vs.find(v => /Xiaoxiao|Tingting|Ting-Ting|Google 普通话|普通话|Mandarin/i.test(v.name)) || vs.find(v => /zh.CN/i.test(v.lang)) || vs[0] || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
// Clips: course.json "audio" maps the exact spoken text to a file in audio/ (real recordings or pre-made voice).
// Files play in every browser (WeChat included); the browser's own speech is only a fallback.
const AUDIO = C.audio || {};
const CHAR = Object.fromEntries((C.chars || []).map(x => [x.c, x]));
// a person's recording always wins over synthesis. HUMAN: a character { v } (older ones also hold the whole hint they were cut from:
// cue, file -w), or a word / long hint recorded on its own { of: character, v }, under its text
const humanFile = (key, kind) => 'human/h' + [...key].map(ch => ch.codePointAt(0).toString(16)).join('_') + (kind === 'w' ? '-w' : '') + '.mp3';
const HUMAN_TEXTS = new Set();
let AHEAD = new Set();                 // clips of lessons not published yet (admin pages only: loadAhead)
function applyHuman(key, h) {
  HUMAN_TEXTS.add(key); if (h.cue) HUMAN_TEXTS.add(h.cue);
  if (h.cue && !HUMAN[h.cue]) { AUDIO[h.cue] = humanFile(key, 'w'); OVR[h.cue] = h.v; }
  AUDIO[key] = humanFile(key, 'c'); OVR[key] = h.v;
}
for (const [key, h] of Object.entries(HUMAN)) applyHuman(key, h);
const cueFor = c => HUMAN[c]?.cue || CHAR[c]?.cue || (C.lessons.flatMap(L => L.newChars).find(n => n[0] === c) || [])[2] || c;
const player = new Audio();
const FILE_RATE = r => r < 0.7 ? 0.8 : r < 0.9 ? 0.92 : 1;
let unlocked = false;
document.addEventListener('pointerdown', () => {   // iOS: an audio element must first play inside a tap
  if (unlocked) return; unlocked = true;
  player.src = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YSADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=='; player.play().catch(() => {});
}, true);
function stopSound() { playTok++; player.pause(); window.speechSynthesis?.cancel(); }
// Clips are fetched ahead of time (per step), so "Play all" never waits on the network between items.
const CLIP_CACHE = new Map();                       // url -> Promise<blob url>
function preloadClips(urls) {
  urls.filter(u => u && !u.startsWith('blob:') && !CLIP_CACHE.has(u)).forEach(u => {
    const p = fetch(u).then(r => r.ok ? r.blob() : Promise.reject()).then(b => URL.createObjectURL(b));
    p.catch(() => CLIP_CACHE.delete(u)); CLIP_CACHE.set(u, p);
  });
}
async function clipSrc(src) {
  const p = CLIP_CACHE.get(src); if (!p) return src;
  try { return await Promise.race([p, new Promise((_, no) => setTimeout(no, 8000))]); } catch { return src; }
}
function playFile(src, rate) {
  return new Promise(async res => {
    stopSound();
    const tok = ++playTok, url = src; src = await clipSrc(src); if (tok !== playTok) return res();
    player.src = src; player.playbackRate = FILE_RATE(rate); player.preservesPitch = true;
    let tm;
    const done = () => { clearTimeout(tm); player.onended = player.onerror = player.onplaying = null; res(); };
    const arm = ms => { clearTimeout(tm); tm = setTimeout(done, ms); };
    arm(8000);                                     // nothing started at all
    player.onplaying = () => { if (isFinite(player.duration)) arm((player.duration - player.currentTime) / player.playbackRate * 1000 + 1500); };   // some phones skip 'ended'
    player.onended = done;
    // A lost download gets one more try from the network, so one bad request does not leave a character or word silent.
    let tried = false;
    player.onerror = () => {
      if (tried || tok !== playTok) return done();
      tried = true; CLIP_CACHE.delete(url); arm(8000);
      player.src = url + (url.startsWith('blob:') ? '' : (url.includes('?') ? '&' : '?') + 'again=1'); player.playbackRate = FILE_RATE(rate);
      player.play().catch(e => { if (e.name !== 'NotSupportedError') done(); });
    };
    player.play().catch(e => { if (e.name !== 'NotSupportedError') done(); });      // NotSupportedError = could not load: onerror handles it
  });
}
let playTok = 0;
// a clip's file name, the same as build_course.py: sha1 of the key, 12 hex digits
async function clipFile(k) { const d = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(k)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 12) + '.mp3'; }
// Meeting a new character: say it alone, then its example word (下 … 下来), lighting up what is being said, so the child
// knows what each sound is; saying either one counts (course/DESIGN.md 每课流程 1). Quizzes use the long hint (下，下来的下).
// Until the word clips exist (made on the next rebuild) the long hint plays as before.
async function sayCharWord(c, w, h, bigEl, wordEl) {
  const lit = (el, on) => el && el.classList.toggle('hl', on);
  if (w && w !== c && !(AUDIO[c] && AUDIO[w])) return speak(h);
  lit(bigEl, true); await speak(c); lit(bigEl, false);
  if (!w || w === c) return;
  await new Promise(r => setTimeout(r, 300));
  lit(wordEl, true); await speak(w); lit(wordEl, false);
}
const clipUrl = k => LOCAL[k] || ('audio/' + AUDIO[k] + '?v=' + (OVR[k] || C.audioVersion || '1'));
const speakKey = (k, text) => AUDIO[k] ? playFile(clipUrl(k), S.settings.rate) : speak(text || k);
const speakLine = (ln, rate) => AUDIO[`${ln.s}|${ln.zh}`] ? playFile(clipUrl(`${ln.s}|${ln.zh}`), rate ?? S.settings.rate) : speak(ln.zh, rate);
function speak(text, rate = S.settings.rate) {
  if (AUDIO[text]) return playFile(clipUrl(text), rate);
  return new Promise(res => {
    if (!('speechSynthesis' in window)) { toast('Sound for this is not ready yet'); return res(); }
    stopSound();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN'; if (zhVoice) u.voice = zhVoice; u.rate = rate;
    const done = () => { clearTimeout(tm); res(); };
    const tm = setTimeout(done, 2500 + text.length * 450 / rate);
    u.onend = done; u.onerror = done;
    speechSynthesis.speak(u);
  });
}

/* ---------- speech recognition (on-device, open-source) ---------- */
let worker = null, asrState = 'idle', asrWaiters = [], reqId = 0;
const pending = new Map();
function asrInit(onProgress) {
  if (asrState === 'ready') return Promise.resolve();
  return new Promise((res, rej) => {
    asrWaiters.push({ res, rej, onProgress });
    if (asrState === 'loading') return;
    asrState = 'loading';
    worker = new Worker(new URL('./asr-worker.js' + new URL(import.meta.url).search, import.meta.url), { type: 'module' });  // same ?v= as app.js
    worker.onmessage = e => {
      const m = e.data;
      if (m.type === 'progress') asrWaiters.forEach(w => w.onProgress && w.onProgress(m.value));
      else if (m.type === 'ready') { asrState = 'ready'; asrWaiters.forEach(w => w.res()); asrWaiters = []; }
      else if (m.type === 'result') { pending.get(m.id)?.res(m); pending.delete(m.id); }
      else if (m.type === 'error') {
        if (pending.has(m.id)) { pending.get(m.id).rej(new Error(m.message)); pending.delete(m.id); }
        else { asrState = 'idle'; worker.terminate(); worker = null; asrWaiters.forEach(w => w.rej(new Error(m.message))); asrWaiters = []; }
      }
    };
    worker.onerror = e => { asrState = 'idle'; asrWaiters.forEach(w => w.rej(new Error(e.message || 'Speech engine failed to start'))); asrWaiters = []; };
    worker.postMessage({ type: 'init' });
  });
}
function recognize(samples, sampleRate) {
  const id = ++reqId;
  return new Promise((res, rej) => { pending.set(id, { res, rej }); const copy = samples.slice(); worker.postMessage({ type: 'recognize', id, samples: copy, sampleRate }, [copy.buffer]); });
}

// Record until the child stops talking (or taps stop). Mic is released after each take (keeps iOS playback loud).
let recording = null;
async function record({ maxSecs, onLevel }) {
  const ctx = audioCtx();
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const src = ctx.createMediaStreamSource(stream);
  const proc = ctx.createScriptProcessor(4096, 1, 1);
  const mute = ctx.createGain(); mute.gain.value = 0;
  const chunks = []; let n = 0, floor = 1, peak = 0, speech = false, lastVoice = 0, t0 = ctx.currentTime;
  return new Promise(resolve => {
    const finish = (why) => {
      if (!recording) return; recording = null;
      proc.disconnect(); src.disconnect(); mute.disconnect(); stream.getTracks().forEach(t => t.stop());
      const out = new Float32Array(n); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
      resolve({ samples: out, sampleRate: ctx.sampleRate, heard: speech, peak, why });
    };
    recording = { stop: () => finish('tap') };
    proc.onaudioprocess = e => {
      const d = e.inputBuffer.getChannelData(0); chunks.push(new Float32Array(d)); n += d.length;
      let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i];
      const rms = Math.sqrt(s / d.length), t = ctx.currentTime - t0;
      peak = Math.max(peak, rms);
      if (t < 0.6) floor = Math.min(floor, rms);            // quietest moment at the start = room noise
      const thr = Math.max(0.006, floor * 3);               // quiet laptop mics speak at ~0.01–0.03
      if (rms > thr && t > 0.1) { speech = true; lastVoice = t; }
      onLevel && onLevel(Math.min(1, rms / (thr * 4)));
      if (speech && t - lastVoice > 1.2) finish('silence');
      else if (!speech && t > 8) finish('nothing');
      else if (t > maxSecs) finish('max');
    };
    src.connect(proc); proc.connect(mute); mute.connect(ctx.destination);
  });
}

// Play back the child's own take (quiet mics are boosted so it can be heard).
let takeSrc = null;
function playTake(take) {
  const ctx = audioCtx(); stopSound(); try { takeSrc?.stop(); } catch (e) { /* already stopped */ }
  let mx = 0; for (let i = 0; i < take.samples.length; i++) mx = Math.max(mx, Math.abs(take.samples[i]));
  const buf = ctx.createBuffer(1, take.samples.length, take.sampleRate); buf.copyToChannel(take.samples, 0);
  const g = ctx.createGain(); g.gain.value = mx > 0 ? Math.min(10, 0.9 / mx) : 1;
  takeSrc = ctx.createBufferSource(); takeSrc.buffer = buf; takeSrc.connect(g).connect(ctx.destination); takeSrc.start();
}

/* ---------- scoring: align recognized text with the target, character by character ---------- */
const DIG = { 0: '零', 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九' };
const toneless = p => p.normalize('NFD').replace(/[̀-ͯ]/g, '').replace('ü', 'v');
function cost(target, py, got) {
  if (got === target) return 0;
  const r = C.readings[got] || [];
  if (r.includes(py)) return 0.15;                                     // homophone: the engine wrote a different character for the same sound
  if (r.some(x => toneless(x) === toneless(py))) return 0.5;          // right syllable, other tone (or engine guessed)
  return 1;
}
function score(tokens, text) {
  const T = tokens.filter(t => t.py);
  const inLine = new Set(T.map(t => t.c));
  const R = [...text.replace(/10/g, '十').replace(/\d/g, d => DIG[d])]
    .filter(c => HAN.test(c) && (inLine.has(c) || !'嗯呃额哦噢唔'.includes(c)));   // ignore hesitation sounds
  const n = T.length, m = R.length;
  const D = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => i + j));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
    D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 0.6, D[i - 1][j - 1] + cost(T[i - 1].c, T[i - 1].py, R[j - 1]));
  const marks = new Array(n).fill('miss');
  let extra = 0;                                                        // characters said that are not in the line
  for (let i = n, j = m; i > 0 || j > 0;) {
    if (i === 0) { extra++; j--; continue; }
    if (j > 0 && D[i][j] === D[i - 1][j - 1] + cost(T[i - 1].c, T[i - 1].py, R[j - 1])) {
      const c = cost(T[i - 1].c, T[i - 1].py, R[j - 1]); marks[i - 1] = c <= 0.15 ? 'good' : c <= 0.5 ? 'ok' : 'miss'; i--; j--;
    } else if (j > 0 && D[i][j] === D[i][j - 1] + 0.6) { extra++; j--; }
    else i--;
  }
  T.forEach((t, i) => { if (t.py === 'r' && marks[i] === 'miss' && i) marks[i] = marks[i - 1]; });   // erhua 儿 (nǎr): speech often drops it
  const pts = marks.reduce((a, k) => a + (k === 'good' ? 1 : k === 'ok' ? 0.5 : 0), 0);
  const pct = n ? Math.round(pts / (n + 0.5 * extra) * 100) : 0;     // saying lots of other words lowers the score
  return { marks, pct, stars: pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0 };
}

/* ---------- small UI helpers ---------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600); }
// Characters with pinyin above. Punctuation never starts a line: closing marks stick to the character
// before them, opening quotes to the character after them.
const CLOSE = '，。！？；：、”’）》…', OPEN = '“‘（《';
// Pinyin fades (course/DESIGN.md 拼音渐隐, 2026-12-23): a character answered right in two reviews (box 3+) shows no pinyin
// in lesson text and shadowing, so the child reads the character, not the pinyin. Tap the text to see it; a character
// read wrong gets its pinyin back. Parents' Settings: "Hide pinyin of known characters" (on by default).
const knownPy = c => on('pyFade') && S.settings.pyFade !== false && (S.srs[c]?.box || 0) >= 3;
function zhHtml(tokens, marks) {
  let k = 0;
  const groups = [];
  let pendingOpen = '';
  for (const t of tokens) {
    const html = t.py
      ? `<span class="c ${marks ? marks[k++] : ''}${t.w ? ' nw' : ''}${t.pv ? ' pv' : knownPy(t.c) ? ' kn' : ''}"><i>${esc(t.py)}</i><b>${esc(t.c)}</b></span>`
      : `<span class="p">${esc(t.c)}</span>`;
    if (!t.py && OPEN.includes(t.c)) pendingOpen += html;
    else if ((t.py ? '么们'.includes(t.c) && !pendingOpen : CLOSE.includes(t.c)) && groups.length) groups[groups.length - 1] += html;   // 什么, 我们 are never cut in two either
    else { groups.push(pendingOpen + html); pendingOpen = ''; }
  }
  if (pendingOpen) groups.push(pendingOpen);
  return `<span class="zh">${groups.map(g => `<span class="g">${g}</span>`).join('')}</span>`;
}
const badgeById = id => BADGES.badges.find(b => b.id === id);
const wornBadge = () => { const b = badgeById(S.badges.worn); return b ? `<a class="worn" href="#progress" title="${esc(b.name)}"><img src="${esc(b.img)}" alt="${esc(b.name)} badge"></a>` : ''; };

/* ---------- stars (2026-12-21): all earned stars fly to the counter together, with a "bling~"; where they land,
   glitter falls from the counter. A star lost by a wrong answer turns grey at once (loseStar). ---------- */
const FLY_SVG = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="#ffc83d" stroke="#e0a100" stroke-width="1.2"/></svg>';
const FLY_MS = 650;                         // pages that move on after an award wait about this + the glitter
function award(srcs) {                     // srcs: the star elements earned; one star each
  srcs = [...srcs].filter(Boolean); const n = srcs.length; if (!n) return;
  S.gems.balance += n; S.gems.total += n; save();
  const target = $('#gemStat'), num = $('#gemNum');
  if (!target || matchMedia('(prefers-reduced-motion: reduce)').matches) { if (num) num.textContent = S.gems.balance; fitSoon(); bling(); return; }
  const t = target.getBoundingClientRect(), tx = t.left + 12, ty = t.top + t.height / 2;
  bling();
  let left = n;
  const land = () => { if (--left) return;
    if (num) num.textContent = S.gems.balance; fitSoon();
    target.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 300 });
    glitter(tx, ty, n);
  };
  srcs.forEach((el, i) => {
    if (!el.isConnected) return land();
    const a = el.getBoundingClientRect(), sx = a.left + a.width / 2, sy = a.top + a.height / 2;
    const g = document.createElement('div'); g.className = 'gem-fly'; g.innerHTML = FLY_SVG;
    g.style.left = sx + 'px'; g.style.top = sy + 'px'; g.style.width = g.style.height = Math.max(20, a.width) + 'px'; document.body.appendChild(g);
    el.classList.add('flown');                                            // the star leaves its place
    g.animate([
      { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)' },
      { transform: 'translate(-50%,-50%) scale(1.5) rotate(-15deg)', offset: .18 },
      { transform: `translate(calc(-50% + ${tx - sx}px), calc(-50% + ${ty - sy}px)) scale(.6) rotate(${200 + i * 40}deg)` },
    ], { duration: FLY_MS, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' }).onfinish = () => { g.remove(); land(); };
  });
}
// glitter falling from the star counter
function glitter(x, y, n = 1) {
  const cols = ['#ffd54a', '#ffc83d', '#fff3b0', '#ffffff', '#ffb3c7', '#ffe27a'];
  const k = 14 + 8 * Math.min(n, 3);
  for (let i = 0; i < k; i++) {
    const d = document.createElement('i'); d.className = 'glit';
    const sz = 4 + Math.random() * 5;
    d.style.cssText = `left:${x}px;top:${y}px;width:${sz}px;height:${sz}px;background:${cols[i % cols.length]};border-radius:${i % 3 ? '1px' : '50%'}`;
    document.body.appendChild(d);
    const dx = (Math.random() - .5) * 110, up = 10 + Math.random() * 26, fall = 70 + Math.random() * 120, spin = (Math.random() - .5) * 720;
    d.animate([
      { transform: 'translate(-50%,-50%) scale(.4) rotate(0deg)', opacity: 1 },
      { transform: `translate(calc(-50% + ${dx * .45}px), calc(-50% - ${up}px)) scale(1) rotate(${spin * .3}deg)`, opacity: 1, offset: .22 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${fall}px)) scale(.7) rotate(${spin}deg)`, opacity: 0 },
    ], { duration: 900 + Math.random() * 600, easing: 'cubic-bezier(.3,.1,.6,1)', delay: Math.random() * 120, fill: 'forwards' }).onfinish = () => d.remove();
  }
}
// "bling~~~": two bright rising notes (B5 → E6) that ring on with a little shimmer, plus tiny sparkle pings
function bling() {
  try {
    const ctx = audioCtx(), t = ctx.currentTime, out = ctx.createGain(); out.gain.value = .16; out.connect(ctx.destination);
    const tone = (f, at, dur, peak, type = 'sine') => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t + at); g.gain.exponentialRampToValueAtTime(peak, t + at + .008); g.gain.exponentialRampToValueAtTime(.0001, t + at + dur);
      o.connect(g).connect(out); o.start(t + at); o.stop(t + at + dur + .05); return g;
    };
    tone(987.77, 0, .12, .7, 'triangle');                                      // "bl-"
    const ring = ctx.createGain(); ring.connect(out);                          // "-ing~~~" with a shimmer
    const lfo = ctx.createOscillator(), depth = ctx.createGain(); lfo.frequency.value = 11; depth.gain.value = .35;
    lfo.connect(depth).connect(ring.gain); lfo.start(t + .07); lfo.stop(t + 1.7);
    [[1318.5, 1], [2637, .35], [3955.5, .12]].forEach(([f, v]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t + .07); g.gain.exponentialRampToValueAtTime(v, t + .08); g.gain.exponentialRampToValueAtTime(.0001, t + 1.6);
      o.connect(g).connect(ring); o.start(t + .07); o.stop(t + 1.65);
    });
    [3136, 3520, 4186, 3729].forEach((f, i) => tone(f, .16 + i * .07, .18, .12));   // sparkle
  } catch (e) { /* no audio */ }
}
// a wrong answer: the star(s) at stake turn grey straight away
function loseStar(box) {
  box?.querySelectorAll('.stars .on').forEach(s => { s.classList.remove('on'); s.classList.add('lost'); });
}

const totalStars = () => Object.values(S.done).reduce((a, d) => a + (d.stars || 0), 0);
function renderStats() {
  $('#stats').innerHTML = (ADM.isAdmin() ? menuHtml() : '') + wornBadge() + `<a class="stat" href="#progress" title="Day streak">${ICON.flame}${streakNow()}</a><a class="stat" id="gemStat" href="#progress" title="Stars">${ICON.gem}<b id="gemNum">${S.gems.balance}</b></a>`;
  fitSoon();
}
// Top banner on narrow phones (2026-12-22): the name 长耳兔跟读 keeps its size; the numbers on the right give way first —
// ① short numbers (12.3k) in a smaller font, ② then the day streak is hidden (stars only), ③ only then the name gets smaller.
const shortNum = n => n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n);
function fitBrand() {
  const sp = document.querySelector('.brand span'), st = $('#stats'); if (!sp || !st) return;
  const streak = st.querySelector('a.stat[title="Day streak"]'), num = $('#gemNum');
  const over = () => sp.scrollWidth > sp.clientWidth + 1;
  sp.style.fontSize = ''; st.classList.remove('tight'); if (streak) streak.hidden = false; if (num) num.textContent = S.gems.balance;
  if (!over()) return;
  st.classList.add('tight'); if (num) num.textContent = shortNum(S.gems.balance);
  if (!over()) return;
  if (streak) streak.hidden = true;
  let px = parseFloat(getComputedStyle(sp).fontSize);
  while (over() && px > 14) sp.style.fontSize = (--px) + 'px';
}
let fitQ = 0; const fitSoon = () => { cancelAnimationFrame(fitQ); fitQ = requestAnimationFrame(fitBrand); };
addEventListener('resize', fitSoon); document.fonts?.ready.then(fitSoon);
if (window.ResizeObserver) { const ro = new ResizeObserver(fitSoon); for (const id of ['stats', 'backBtn', 'famBtn']) { const el = document.getElementById(id); if (el) ro.observe(el); } }
function adminOut() { ADM.signOut(); cloud().then(m => m.adminSignOut()).catch(() => {}); renderStats(); toast('Signed out'); }
bindMenu({ signOut() { adminOut(); route(); },
  onOpen() { const m = location.hash.match(/lesson-([0-9]+-[0-9]+)/), a = $('#admPlan'); a.href = m ? '#plan/' + m[1] : '#plan'; a.textContent = m ? `Course plan: lesson ${m[1]}` : 'Course plan'; } });
/* ---------- show, don't tell: nudge the next thing to tap; a locked button shakes and says why only when tried ---------- */
// The next thing to tap jumps three times, then once more every 8 s until it is tapped (2026-12-26). Only the latest one does, and never
// while something sounds, is recorded or was just tapped, nor behind a sheet or the rabbit's hint.
let nudgeT = 0, touched = 0;
addEventListener('pointerdown', () => { touched = Date.now(); }, true);
function nudge(el, once) {
  if (!el) return; el.classList.remove('nudge', 'once'); void el.offsetWidth; el.classList.add('nudge'); if (once) el.classList.add('once');
  clearTimeout(nudgeT);
  const wait = ms => { nudgeT = setTimeout(() => {
    if (!el.isConnected || !el.classList.contains('nudge')) return;
    const sheet = document.querySelector('.sheet-wrap');
    const busy = recording || !player.paused || window.speechSynthesis?.speaking || document.hidden || Date.now() - touched < 8000
      || el.disabled || !el.getClientRects().length || document.querySelector('.coach') || (sheet && !sheet.contains(el));
    if (busy) wait(2000); else nudge(el, true);
  }, ms); };
  wait(once ? 8000 : 12800);                                               // three jumps take 4.8 s
}
// 长耳兔 points the way (course/DESIGN.md 长耳兔第一次指路, 2026-12-23): the first time this child meets an operation, a red ring
// round the place to tap and a bubble beside it with the pointing rabbit and one short line. Shown once per child (S.tips goes
// with the account); any tap, a page change or 9 seconds take it away. Text only, no voice.
function tip(key, el, line, waited = -1) {
  if (!on('tips') || !el || !el.isConnected || (S.tips ||= {})[key]) return;
  if (waited < 0) return setTimeout(() => tip(key, el, line, 0), 1000);         // a sheet (the mic check) may open just after the page
  if (document.querySelector('.sheet-wrap')) { if (waited < 120) setTimeout(() => tip(key, el, line, waited + 1), 500); return; }   // wait until a sheet on top closes
  S.tips[key] = now(); save();
  document.querySelector('.coach')?.remove();
  const w = document.createElement('div'); w.className = 'coach'; w.setAttribute('role', 'status');
  w.innerHTML = `<div class="coach-ring"></div><div class="coach-bub"><img src="guide/point.svg" alt="" width="252" height="555"><p>${line}</p><i class="coach-tail"></i></div>`;
  document.body.append(w);
  const ring = w.firstChild, bub = w.lastChild, tail = bub.lastChild;
  const place = () => {
    if (!el.isConnected) return gone();
    const r = el.getBoundingClientRect(), vw = innerWidth, vh = innerHeight, pad = 6;
    const br = getComputedStyle(el).borderTopLeftRadius;                         // the ring follows the target's shape (round buttons get a round ring)
    Object.assign(ring.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + 2 * pad + 'px', height: r.height + 2 * pad + 'px',
      borderRadius: br.endsWith('%') ? br : Math.max(12, parseFloat(br) + pad) + 'px' });
    const bw = bub.offsetWidth, bh = bub.offsetHeight, gap = 18;
    const below = vh - r.bottom > bh + gap + 8 || r.top < bh + gap + 8;         // below when there is room (or no room above either)
    const cx = r.left + r.width / 2, x = Math.max(8, Math.min(vw - bw - 8, cx - bw / 2));
    const y = below ? Math.min(vh - bh - 8, r.bottom + pad + gap) : Math.max(8, r.top - pad - gap - bh);
    Object.assign(bub.style, { left: x + 'px', top: y + 'px' });
    bub.classList.toggle('up', below);                                           // tail on top, pointing up at the target
    tail.style.left = Math.max(18, Math.min(bw - 18, cx - x)) + 'px';
  };
  const gone = () => { w.remove(); removeEventListener('resize', place); removeEventListener('scroll', place, true); removeEventListener('hashchange', gone); document.removeEventListener('pointerdown', gone, true); clearTimeout(t); };
  addEventListener('resize', place); addEventListener('scroll', place, true); addEventListener('hashchange', gone);
  setTimeout(() => document.addEventListener('pointerdown', gone, true), 300);
  const t = setTimeout(gone, 9000);
  requestAnimationFrame(place);
}
document.addEventListener('pointerdown', e => e.target.closest?.('.nudge')?.classList.remove('nudge'), true);
function lock(btn, why) { if (!btn) return; btn.classList.add('locked'); btn.setAttribute('aria-disabled', 'true'); btn.dataset.why = why || ''; }
function unlock(btn) { if (!btn || !btn.classList.contains('locked')) return; btn.classList.remove('locked'); btn.removeAttribute('aria-disabled'); nudge(btn); }
document.addEventListener('click', e => {
  const b = e.target.closest?.('.locked'); if (!b) return;
  e.preventDefault(); e.stopImmediatePropagation();
  b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
  if (b.dataset.why) {
    document.querySelectorAll('.why').forEach(x => x.remove());
    const w = document.createElement('span'); w.className = 'why'; w.textContent = b.dataset.why;
    b.parentElement.appendChild(w); setTimeout(() => w.remove(), 2200);
  }
}, true);
function setPy() { document.body.classList.toggle('nopy', !S.settings.pinyin); }
function go(hash) { location.hash = hash; }


/* ---------- spaced review: each learned character has a box; right answers push it further out ---------- */
const IVL = [0, 1, 3, 7, 14, 30, 60];                  // days until the next review, by box
// A character right again after the 60 days has graduated (box 7, 2026-12-23): no more reviews, or old characters would fill every
// day's review after about 1,000 of them and leave no room for new lessons. Misread in shadowing, it comes back the next day (once: the
// listening can be wrong); wrong in the review, it starts again at box 1.
const GRAD = IVL.length, NEVER = '9999-12-31';
const addDays = n => new Date(now() + n * 864e5).toLocaleDateString('en-CA');
function srsInit() { for (const c of S.learned) S.srs[c] ||= { box: 1, due: today() }; }
function srsAdd(c) { S.srs[c] ||= { box: 1, due: addDays(1) }; }
function srsMark(c, ok) {
  const r = S.srs[c] ||= { box: 1, due: today() };
  if (ok) r.box = Math.min(GRAD, r.box + 1); else { r.box = 1; S.misses[c] = (S.misses[c] || 0) + 1; }
  r.due = r.box === GRAD ? NEVER : addDays(IVL[r.box]); r.t = now(); save();   // t: which device marked it last (sync-merge.js)
}
const dueChars = () => { srsInit(); return Object.entries(S.srs).filter(([, r]) => r.due <= today()).sort((a, b) => a[1].box - b[1].box || a[1].due.localeCompare(b[1].due)).map(([c]) => c); };
// Level test, levels skipped (course/DESIGN.md 水平测试): characters the child can't read are learned in the daily review, GAP_DAY new
// ones a day (S.gapNew: not met yet, so the review shows them before asking); the others count as known and come back once, far apart, to make sure.
// Characters of levels not in the app yet have no sound: they wait in S.gaps and join when their level is published.
const GAP_DAY = 5;
function gapsIn() {
  const ready = (S.gaps || []).filter(c => charPy[c]); if (!ready.length) return;
  S.gapNew ||= {}; let n = Object.keys(S.gapNew).length;
  for (const c of ready) { if (!S.learned.includes(c)) { S.gapNew[c] = 1; S.srs[c] = { box: 1, due: addDays(Math.floor(n++ / GAP_DAY)) }; } else srsMark(c, false); }
  S.gaps = S.gaps.filter(c => !charPy[c]); save();
}
function addGaps(cs) { S.gaps = [...new Set([...(S.gaps || []), ...cs.filter(c => !S.gapNew?.[c])])]; gapsIn(); }
function dropGaps(cs) { for (const c of cs) if (S.gapNew?.[c]) { delete S.gapNew[c]; delete S.srs[c]; } S.gaps = (S.gaps || []).filter(c => !cs.includes(c));
  Object.keys(S.gapNew || {}).forEach((c, k) => { S.srs[c] = { box: 1, due: addDays(Math.floor(k / GAP_DAY)) }; }); save(); }   // the ones left move up
function addKnown(cs) {
  for (const c of cs) if (charPy[c] && !S.learned.includes(c) && !S.gapNew?.[c]) { S.learned.push(c); S.srs[c] = { box: 4, due: addDays(14 + Math.floor(Math.random() * 60)) }; }
  save();
}
gapsIn();
// how many old characters a day: by the level the child is at (low L0–L2, middle L3–L4, high L5–L6)
// Daily review (course/DESIGN.md 学和复习平衡, 2026-12-23): up to 30 characters a day (about 3–4 minutes). With 5 a day most
// characters were never reviewed on time: a lesson a day brings about 7 new ones, and each needs 5–6 reviews in two months.
const reviewN = () => 30;
// A review day: when more characters are due than one review holds (+15), today's goal is the review alone; a new lesson
// stays possible (One more lesson) but is not one of today's tasks. Decided once, at the start of the day.
const CATCH_UP = 15;
const dayGoal = () => { const d = dayRec(); if (d.catchUp == null) { d.catchUp = on('catchUp') && on('review') && !!S.settings.review && S.reviewDay !== today() && dueChars().length > reviewN() + CATCH_UP; save(); } return d.catchUp ? 0 : S.settings.goal; };
// The streak to show: over once a whole day was missed (the number itself starts again with the next lesson).
const streakNow = () => S.streak.last >= new Date(now() - 864e5).toLocaleDateString('en-CA') ? S.streak.n : 0;
// Today counts for the day streak: a lesson was finished, or the review on a review day.
function streakDay() {
  const t = today();
  if (S.streak.last !== t) {
    const y = new Date(now() - 864e5).toLocaleDateString('en-CA');
    S.streak.n = S.streak.last === y ? S.streak.n + 1 : 1; S.streak.last = t;
  }
  S.streak.best = Math.max(S.streak.best || 0, S.streak.n);
}
// Learning time (the parents' report): the time really spent on a lesson, topic lesson or review page, in steps of 5 s. The clock stops when the
// app is put away, on a finished page, and after 2 minutes without a tap, a sound or a recording (2026-12-26; it was end minus start).
let lively = 0, clockAt = Date.now();
setInterval(() => {
  const t = Date.now(), dt = Math.min(10, (t - clockAt) / 1000); clockAt = t;
  if (recording || !player.paused || window.speechSynthesis?.speaking) lively = t;
  const h = location.hash, run = h.startsWith('#lesson-') ? S.cur : h.startsWith('#topic-') ? S.tcur : h.startsWith('#review') ? S.rv : null;
  if (!run || run.finished || (h.startsWith('#review') && S.reviewDay === today()) || document.visibilityState !== 'visible' || t - Math.max(lively, touched) > 120000) return;
  const d = dayRec(); d.secs = Math.round((d.secs || 0) + dt);
}, 5000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && /^#(lesson-|topic-|review)/.test(location.hash)) save(); });
// (a review begun today stays a task until its last page: after the characters come the patterns and sentences)
const needReview = () => on('review') && S.settings.review && S.reviewDay !== today() && (S.rv?.day === today() || dueChars().length > 0);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- compact step header: [progress ········ lesson tag] / [Title  hint] ---------- */
// Today's tasks stay on top everywhere in a lesson or review; the steps inside are small dots (like Shadow's line dots).
// Today bar: one segment per task today (the review, each lesson). Inside a lesson or the review, that task's segment
// is split into flat blocks, one per step (2026-12-21; this replaced the step dots next to the title).
// Every segment is split into its steps (2026-12-21): a lesson 5, or 6 with warm-up characters; the review one per item.
// Its width follows its number of steps, so all the blocks are the same size.
// When every task today is done the bar turns gold and ends with a tick (2026-12-22).
// A review of up to 30 items is drawn as 8 blocks, so it stays about the size of a lesson (2026-12-23).
const squeeze = b => b.length <= 8 ? b : Array.from({ length: 8 }, (_, i) => { const g = b.slice(Math.floor(i * b.length / 8), Math.floor((i + 1) * b.length / 8));
  return g.includes('now') ? 'now' : g.every(y => y === 'done') ? 'done' : ''; });
const todayBar = (active, sub) => { const segs = todaySegs(active, sub).map(x => ({ ...x, b: squeeze(x.b) })), all = segs.length && segs.every(x => x.c === 'done');
  return `<div class="today ${all ? 'alldone' : ''}" aria-label="${all ? "Today's tasks: all done" : "Today's tasks"}"><span>Today's tasks</span><div class="steps">${segs.map(x =>
  `<i class="seg ${x.c}" style="flex-grow:${x.b.length}"${x.c === 'now' && x.b.includes('now') ? ` aria-label="Step ${x.b.indexOf('now') + 1} of ${x.b.length}"` : ''}>${x.b.map(y => `<b class="${y}"></b>`).join('')}</i>`).join('')}</div>${all ? `<span class="tick">${ICON.check}</span>` : ''}</div>`; };
// today's goal lessons are done and nothing is waiting (no review due, no lesson half-way)
// The new lesson in progress, for home and today's tasks. A finished lesson opened again (from the planet) never takes its place:
// the new lesson then waits in S.runs (2026-12-26).
const openRun = () => { const c = S.cur; if (c && !c.finished && lessonById[c.id] && !S.done[c.id]) return c;
  const n = todoLessons()[0]; return n && S.runs?.['cur' + n.id] || null; };
const dayDone = () => dayRec().lessons >= dayGoal() && !needReview() && !openRun();
// a topic lesson is not one of today's tasks: its bar shows only its own steps
const topicBar = (L, s) => `<div class="today" aria-label="${esc(L.topicEn)}"><span>${esc(L.topicEn)}</span><div class="steps"><i class="seg now" style="flex-grow:4">${[0, 1, 2, 3].map(i => `<b class="${i < s ? 'done' : i === s ? 'now' : ''}"></b>`).join('')}</i></div></div>`;
// states null: active is the bar itself (topic lessons)
const stepHead = (states, tag, title, sub, active) => (states ? todayBar(active, states) : active) + `<div class="stephead"><h1 class="step-title">${title}${sub ? ` <span class="sub">${sub}</span>` : ''}</h1>
  <span class="lessontag">${tag}</span></div>`;

/* ---------- microphone check (3 steps): 1 microphone + speech checker details, 2 listen to a short line, 3 say it back.
   Opens by itself the first time on a device, from the home bar until it has passed, from Settings,
   and when recording keeps going wrong. ---------- */
const MIC_SAY = '中文', MIC_KEY = 'mia|中文';        // Mia's voice (scripts/build_course.py adds this clip)
const MODEL_MB = 26.8;                                            // same number as asr-worker.js
// which speech engine checks the child: 'app' = the model the app downloads (open-source sherpa-onnx, the only one today),
// 'device' = the device/browser's built-in engine (not used yet)
const ASR_ENGINE = 'app';
/* ---------- Meet the family (course/DESIGN.md 人物设定): before the very first lesson, and any time from All lessons.
   Each character introduces itself; the child listens (the lines are not for reading yet). ---------- */
// The cards of the story people: a tap plays the hello. Used by the page before a lesson and under the learning planet.
const pplCards = P => `<div class="ppl">${P.map(([k, v], i) => `<button class="card ppl-card" data-i="${i}">
      <span class="ppl-av">${AVATAR[k]}</span><span class="ppl-t"><b>${esc(v.name)}</b><small>${esc(v.role)}${v.age ? ' · ' + v.age : ''}</small>
      <span class="zh ppl-zh">${esc(v.intro.zh)}</span>${S.settings.pinyin ? `<small class="ppl-py">${esc(v.intro.py)}</small>` : ''}<small class="ppl-en">${esc(v.intro.en)}</small></span>
      <span class="ppl-play">${ICON.play || '▶'}</span></button>`).join('')}</div>`;
function pplBind(P) {
  const cards = [...view.querySelectorAll('.ppl-card')];
  const say = async i => { const [k, v] = P[i]; cards.forEach(c => c.classList.toggle('now', c === cards[i])); await speakKey(`${k}|${v.intro.zh}`, v.intro.zh); cards[i]?.classList.remove('now'); };
  return { cards, say };
}
// Everybody met so far: the first family card was seen, or a finished (or skipped) lesson brought them in.
const metPeople = () => { const seen = new Set(Object.keys(S.metP || {}));
  for (const L of C.lessons) if (S.done[L.id] || L.level < (S.startAt || 0)) (L.newPeople || []).forEach(k => seen.add(k));
  return Object.entries(C.people || {}).filter(([k, v]) => AVATAR[k] && (v.later ? seen.has(k) : S.met || Object.keys(S.done).length > 0)); };
function people(then, only) {
  const P = Object.entries(C.people || {}).filter(([k, v]) => AVATAR[k] && (only ? only.includes(k) : !v.later));
  let run = 0;
  view.innerHTML = (only ? `<h1>Meet ${esc(P.map(([, v]) => v.name).join(' and '))}</h1><p class="sub">${esc(P.map(([, v]) => v.name).join(' and '))} ${P.length > 1 ? 'are' : 'is'} in today's story. Listen to the hello.</p>`
    : `<h1>Meet the family</h1><p class="sub">Leo, Mia and Mom are in every story. Listen to them say hello.</p>`) + `
    ${pplCards(P)}
    <div class="actionbar"><button class="btn wide big" id="pplGo">${then ? 'Start the lesson' : 'Done'}</button></div>`;
  const { cards, say } = pplBind(P);
  cards.forEach((c, i) => c.onclick = () => { run++; stopSound(); say(i); });
  (async () => { const my = ++run; for (let i = 0; i < P.length && run === my && view.contains(cards[i]); i++) { await say(i); await new Promise(r => setTimeout(r, 350)); } })();
  $('#pplGo').onclick = () => { run++; stopSound(); if (only) { S.metP ||= {}; only.forEach(k => S.metP[k] = true); } else S.met = true; save(); then ? location.replace('#' + then) : go('#home'); };
}
// into: show the same three steps inside a page (the parents' Mic check tab) instead of a pop-up
// How to allow a blocked microphone, for the device in hand (a web page can't undo the block itself).
function unblockHtml() {
  const li = a => `<ol>${a.map(x => `<li>${x}</li>`).join('')}</ol>`, site = `<b>${esc(location.hostname)}</b>`;
  if (IS_IOS) return li(['Close this app or page completely and open it again.', 'Tap <b>Allow microphone</b>, then <b>Allow</b>.', 'Still blocked? Open the iPhone or iPad <b>Settings</b> → <b>Apps</b> → <b>Safari</b> → <b>Microphone</b>, and choose <b>Ask</b> or <b>Allow</b>.']);
  const icon = [`${IS_PHONE ? 'Tap' : 'Click'} the icon on the left of the web address.`, 'Turn on <b>Microphone</b>.'];
  // The app has no address bar: the same steps in Chrome, which shares the permission (the owner tried it on a phone, 2026-12-26).
  if (IS_PHONE && FROM_ICON()) return li([`Copy the web address: <b class="mfix-url">${esc(location.host)}</b> <button class="pill" id="mCopy">Copy</button>`, 'Open <b>Chrome</b>, paste it in the address bar and open it.', ...icon, 'Close this app and open it again.']);
  return li([...icon, 'Come back here.']);
}
function micCheck({ first = false, into = null } = {}) {
  if (!into && $('.mc-wrap')) return;
  if (recording) recording.stop(); stopSound();
  const w = document.createElement('div'); w.className = into ? 'mc-page' : 'sheet-wrap mc-wrap';
  w.innerHTML = `<div class="${into ? 'card mcheck minline' : 'sheet mcheck'}"${into ? '' : ' role="dialog" aria-modal="true" aria-labelledby="mcT"'}>
    ${into ? '' : `<h2 id="mcT">${first ? 'Let’s get ready' : 'Microphone check'}</h2>`}
    <div class="mstep" id="mStep1"><span class="mnum">1</span><div><b>Microphone check</b>
      <dl class="minfo"><dt>Microphone</dt><dd id="mPerm">Checking…</dd></dl><div class="mfix" id="mFix" hidden></div></div></div>
    <div class="mstep" id="mStep2"><span class="mnum">2</span><div><b>Sound check</b>
      <div class="mhear"><button class="round listen" id="mHear" aria-label="Hear it">${ICON.speaker}</button>
        <span id="mHearHint" class="mhint">← Tap the yellow button</span></div></div></div>
    <div class="mstep" id="mStep3"><span class="mnum">3</span><div><b>Speech check</b>
      <dl class="minfo"><dt>Speech model</dt><dd><span id="mModel">Downloading… (first time only)</span><div class="progress"><i></i></div></dd></dl>
      <div class="mrow"><button class="mic" id="mMic" aria-label="Record"><span class="lvl"></span>${ICON.mic}</button>
        <div class="mres"><small id="mOut">← Tap the red button then say what you just heard</small></div>
        <button class="round mine" id="mMe" disabled aria-label="Hear my voice">${ICON.replay}<small>Me</small></button></div></div></div>
    ${into ? '' : `<div class="row"><button class="btn ${S.mic?.ok ? '' : 'ghost'}" id="mDone">${S.mic?.ok ? (first ? 'Start' : 'Done') : first ? 'Later' : 'Close'}</button></div>`}</div>`;
  (into || document.body).appendChild(w);
  const q = sel => w.querySelector(sel), out = q('#mOut'), mic = q('#mMic');
  let ready = asrState === 'ready', take = null, heard = false;
  const close = () => { if (recording) recording.stop(); w.remove(); route(); };
  if (!into) {
    q('#mDone').onclick = close;
  }
  // Step 1 gets the microphone permission. The browser asks only after a tap on "Allow microphone" (2026-12-26): Chrome counts every
  // message that is left unanswered or closed, and after 3 or 4 of them blocks the microphone by itself for days, without a message.
  let perm = '', asking = false;
  const showMic = () => {
    if (!w.isConnected) return;
    const at = asking ? 'asking' : perm, bad = at === 'denied' || at === 'none';
    const txt = { granted: 'Allowed', asking: 'Tap “Allow” in the browser’s message.', denied: 'Blocked', none: 'No microphone found on this device.' };
    q('#mPerm').innerHTML = txt[at] ? esc(txt[at]) : '<button class="pill" id="mAsk">Allow microphone</button>';
    q('#mPerm').className = at === 'granted' ? 'mstat ok' : bad ? 'mstat bad' : '';
    q('#mStep1').classList.toggle('bad', bad);
    const fix = q('#mFix'); fix.hidden = !bad;
    fix.innerHTML = !bad ? '' : (at === 'denied' ? unblockHtml() : '') + '<button class="pill" id="mAgain">Try again</button>';
    if (q('#mAsk')) { q('#mAsk').onclick = askMic; nudge(q('#mAsk')); } else if (at === 'granted' && !heard) nudge(q('#mHear'));
    if (q('#mAgain')) q('#mAgain').onclick = askMic;
    if (q('#mCopy')) q('#mCopy').onclick = e => { const b = e.currentTarget;
      navigator.clipboard.writeText(location.origin + '/').then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 2000); })
        .catch(() => getSelection().selectAllChildren(q('.mfix-url'))); };                                    // can't copy: select it, to copy by hand
    step1();
  };
  const askMic = async () => {
    if (asking || perm === 'granted') return;
    asking = true; showMic();
    try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach(t => t.stop()); perm = 'granted'; }
    catch (e) {
      if (perm === 'granted') return;                                       // allowed in the settings meanwhile
      perm = e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'denied' : e.name === 'NotFoundError' ? 'none' : 'prompt';
      // the message was only closed, not answered: still "prompt", so offer the button again
      if (perm === 'denied') perm = await navigator.permissions?.query({ name: 'microphone' }).then(p => p.state === 'prompt' ? 'prompt' : 'denied').catch(() => 'denied') ?? 'denied';
    }
    asking = false; showMic();
  };
  // Allowed in the browser's settings meanwhile: seen at once, or when this page is looked at again.
  const look = () => navigator.permissions?.query({ name: 'microphone' }).then(p => { if (p.state === 'granted') asking = false; if (!asking && !(perm === 'none' && p.state !== 'denied')) { perm = p.state; showMic(); } return p; }).catch(() => {});
  const again = () => { if (!w.isConnected) return document.removeEventListener('visibilitychange', again); if (document.visibilityState === 'visible') look(); };
  document.addEventListener('visibilitychange', again);
  showMic(); look()?.then(p => { if (p) p.onchange = () => look(); });
  const activated = () => { ready = true; q('#mModel').textContent = 'Ready'; q('#mStep3 .progress').hidden = true; };
  function step1() { q('#mStep1').classList.toggle('ok', perm === 'granted'); q('#mStep1').classList.toggle('faded', perm === 'granted'); }
  const model = () => asrInit(v => { q('#mStep3 .progress i').style.width = (v * 100).toFixed(0) + '%'; q('#mModel').textContent = `Downloading… ${(v * MODEL_MB).toFixed(1)} of ${MODEL_MB} MB (first time only)`; })
    .then(activated)
    .catch(e => { q('#mStep3').classList.add('bad'); q('#mModel').innerHTML = `Could not load: ${esc(e.message)} <button class="pill" id="mRetry">Try again</button>`; q('#mRetry').onclick = () => { q('#mStep3').classList.remove('bad'); model(); }; });
  if (ready) activated(); else model();
  q('#mMe').onclick = () => take && playTake(take);
  const sayIt = () => speak(AUDIO[MIC_KEY] ? MIC_KEY : MIC_SAY);       // children may not read it yet: they hear it and say it back
  q('#mHear').onclick = () => {
    sayIt();
    if (heard) return;
    heard = true;
    q('#mHearHint').outerHTML = `<label class="mswitch"><input type="checkbox" id="mCanHear"><span class="track"></span><span>I can hear it</span></label>`;
    q('#mCanHear').onchange = e => { const on = e.target.checked; q('#mStep2').classList.toggle('ok', on); q('#mStep2').classList.toggle('faded', on); if (on) nudge(mic); };
  };
  mic.onclick = async () => {
    if (recording) { recording.stop(); return; }
    audioCtx(); stopSound();
    if (!ready) { out.textContent = 'Wait for the speech model to finish downloading…'; return; }
    if (!heard) { out.textContent = 'Tap the yellow button in step 2 first.'; nudge(q('#mHear')); return; }
    out.textContent = 'Listening… say what you heard.'; q('#mStep3').classList.remove('ok', 'bad');
    try {
      mic.classList.add('rec'); mic.innerHTML = `<span class="lvl"></span>${ICON.stop}`;
      take = await record({ maxSecs: 5, onLevel: v => mic.style.setProperty('--l', 1 + v * 0.35) });
    } catch (e) {
      q('#mStep3').classList.add('bad');
      if (e.name === 'NotAllowedError') look();
      out.textContent = e.name === 'NotAllowedError' ? 'The microphone is not allowed yet. See step 1.' : 'No microphone found: ' + e.message;
      showMic(); step1();
      return;
    } finally { mic.classList.remove('rec'); mic.innerHTML = `<span class="lvl"></span>${ICON.mic}`; }
    if (perm !== 'granted') { perm = 'granted'; showMic(); }   // a take worked, so the mic is allowed
    q('#mMe').disabled = false;
    out.textContent = 'Checking…';
    const r = await recognize(take.samples, take.sampleRate).catch(() => ({ text: '' }));
    const hit = [...new Set(MIC_SAY)].filter(c => r.text.includes(c)).length;
    const good = take.peak >= 0.004 && hit >= 1;
    q('#mStep3').classList.add(good ? 'ok' : 'bad');
    out.textContent = good ? `Heard: ${r.text}. Your microphone works!`
      : take.peak < 0.004 ? 'Very quiet. Move closer to the device, or check that the right microphone is chosen, then try again.'
      : `Heard: ${r.text || '(nothing)'}. Listen again in step 2, then try once more.`;
    chime(good);
    if (good) { S.mic = { ok: true, ts: now() }; micIssue.n = 0; save(); document.dispatchEvent(new Event('sc-micok')); const d = q('#mDone'); if (d) { d.classList.remove('ghost'); d.textContent = first ? 'Start' : 'Done'; nudge(d); } }
    playTake(take);
  };
  nudge(q('#mHear'));
}
// Recording keeps going wrong → offer the check (once per visit). One silent take alone says nothing.
// Any time recognition fails 3 times in a row (heard no words, or the check itself failed), offer the microphone check —
// even if it passed before. Counts across pages; a good result resets it; after the warning it starts again from 0.
const micWhy = e => e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'blocked' : 'none';
// Three takes in a row that did not work, whatever the reason: "No recording today" appears under the button (the owner, 2026-12-26).
// Tapped, Next shows on every page with recording for the rest of the day; what is not recorded wins no star.
const NOT_REC = () => S.noRec === today();
function offerNoRec() {
  const b = $('#noRec'); if (!b || (S.micFails || 0) < 3 || NOT_REC()) return;
  b.hidden = false; b.onclick = () => { S.noRec = today(); save(); b.hidden = true; stopSound(); if (S.settings.skipRecording) return; const n = $('#nx'); if (n) { n.hidden = false; nudge(n); } };
}
// The take was heard but not recognised: not the child's mistake, so no "wrong" sound, only a word under the button.
const sayAgain = () => { const h = $('.rd-hint'); if (h) h.textContent = 'Listen, then say it once more'; };
function micIssue(kind) {
  S.micFails = (S.micFails || 0) + 1; save(); offerNoRec();
  if (kind === 'silent' && ++micIssue.n < 3) return;
  micIssue.n = 0;
  if ($('.micwarn') || $('.mcheck')) return;          // the warning or a check is already on screen (pop-up or the parents' tab)
  const msg = { blocked: 'The microphone is not allowed.', none: 'No microphone was found.', engine: 'The speech checker did not start.', silent: 'I can’t hear you well.' }[kind];
  const c = document.createElement('div'); c.className = 'micwarn'; c.setAttribute('role', 'alert');
  c.innerHTML = `${ICON.mic}<span>${msg}</span><button class="btn" id="mwGo">Check microphone</button><button class="mwx" aria-label="Close">×</button>`;
  document.body.appendChild(c);
  c.querySelector('#mwGo').onclick = () => { c.remove(); micCheck(); };
  c.querySelector('.mwx').onclick = () => c.remove();
  setTimeout(() => c.remove(), 15000);
}
micIssue.n = 0;
const micGood = () => { micIssue.n = 0; if (S.micFails || S.noRec) { S.micFails = 0; delete S.noRec; save(); } if (!S.mic?.ok) { S.mic = { ok: true, ts: now() }; save(); } };

/* ---------- one take with the mic: returns the recognition result, or null (the hint says why) ---------- */
const micHtml = () => `<button class="mic" id="mic" aria-label="Record"><span class="lvl"></span>${ICON.mic}</button>`;
// The recording dock (DESIGN 原则 21–23), the same on every page with recording: floating at the bottom centre
// (right half in landscape). Red mic = the page's main action; Tutor (hear the example again) on its left, Me (hear
// my last recording) on its right; a small Next in the bottom-right corner, hidden until the child has recorded —
// always shown when the Skip recording switch (Admin → Settings) is on.
const skipRec = () => !!S.settings.skipRecording || NOT_REC();
// hint: one short line under the row saying what to say (like "Tap what you hear" under the options).
const recDock = ({ hear = true, me = true, hearWhy = '', next = false, nextLabel = 'Next', nextAria = 'Next', hint = '' } = {}) => `<div class="rec-dock"><div class="rd-in">
  <div class="progress" id="pg" hidden><i></i></div>
  <div class="rd-row">${hear ? `<button class="round listen ${hearWhy ? 'locked' : ''}" id="say" ${hearWhy ? `aria-disabled="true" data-why="${esc(hearWhy)}"` : ''} aria-label="Hear the tutor again">${ICON.speaker}<small>Tutor</small></button>`
    : '<span class="round" aria-hidden="true"></span>'}${micHtml()}${me ? `<button class="round mine" id="me" disabled aria-label="Hear my voice">${ICON.replay}<small>Me</small></button>` : '<span class="round" aria-hidden="true"></span>'}</div>
  ${hint ? `<p class="q-hint rd-hint">${esc(hint)}</p>` : ''}
  <button class="linkbtn rd-norec" id="noRec" hidden>No recording today</button>
  <button class="rd-next" id="nx" aria-label="${esc(nextAria)}" ${next ? '' : 'hidden'}>${esc(nextLabel)}${ICON.chev}</button></div></div>`;
// Landscape: the dock fills the right half below the step title, its row centred both ways (Next stays bottom-right).
const wideLand = matchMedia('(orientation:landscape) and (min-width:640px)');
// Landscape, any page split into left | right: both sides centred up and down in the space below the step title.
// Pages with recording: the left block lines up with the recording row (the whole block moves down); other split pages:
// the split block fills the free space and each column is centred in it. Only free space is used — never extra space
// or scrolling (anything below the block, like a Next bar, keeps its room); portrait untouched.
const splitOf = () => [...view.querySelectorAll('.duo, .meet-duo, .pr-duo')].find(e => (e.parentElement === view || e.parentElement.parentElement === view)
  && getComputedStyle(e).gridTemplateColumns.split(' ').length >= 2);
const boxOf = el => el && (el.parentElement === view ? el : el.parentElement);   // the page's own block (a direct child of the page)
// Shadow it and Read it yourself: a long sentence gets smaller characters (down to 24 px), so that it ends above the recording buttons.
const fitSentence = () => {
  const t = view.querySelector('.shadow-card.solo #txt'), d = view.querySelector('.rec-dock'); if (!t || !d) return;
  t.style.removeProperty('--fz');
  const z = t.querySelector('.zh'); if (!z) return;
  const card = t.closest('.shadow-card'), end = () => card.getBoundingClientRect().height;
  const head = view.querySelector('.stephead'), top = head ? head.getBoundingClientRect().bottom : view.getBoundingClientRect().top;
  const foot = wideLand.matches ? innerHeight - 12 : d.querySelector('.rd-next').getBoundingClientRect().height && matchMedia('(max-width:439px)').matches
    ? d.querySelector('.rd-next').getBoundingClientRect().top - 2 : d.querySelector('.rd-row').getBoundingClientRect().top - 8;
  for (let f = parseFloat(getComputedStyle(z).fontSize) - 2; end() > foot - top - 10 && f >= 24; f -= 2) t.style.setProperty('--fz', f + 'px');
};
const placeDock = () => {
  offerNoRec(); fitSentence();
  const d = view.querySelector('.rec-dock'), el = splitOf() || view.querySelector(':scope>.shadow-card'), box = boxOf(el);
  if (box) box.style.marginTop = '';
  if (el) { el.style.minHeight = ''; el.classList.remove('vcenter'); }
  if (!wideLand.matches) { if (d) d.style.top = ''; return; }
  const head = view.querySelector('.stephead'), top = Math.round((head || view).getBoundingClientRect()[head ? 'bottom' : 'top']);
  if (d) d.style.top = top + 'px';
  if (!el) return;
  const padB = parseFloat(getComputedStyle(view).paddingBottom);
  if (!d) {                                                               // fill the free space, centre both columns in it
    if (el.matches('.think-duo')) return;                                // the question page already fills the screen
    let after = parseFloat(getComputedStyle(el).marginBottom);
    for (let n = box.nextElementSibling; n; n = n.nextElementSibling) {
      const cs = getComputedStyle(n); if (/fixed|absolute/.test(cs.position) || !n.getClientRects().length) continue;
      after += n.getBoundingClientRect().height + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
    }
    const avail = Math.floor(innerHeight - padB - after - el.getBoundingClientRect().top);
    if (avail > el.getBoundingClientRect().height + 1) { el.style.minHeight = avail + 'px'; el.classList.add('vcenter'); }
    return;
  }
  // pages with recording: the left block (the card and its list, the sentence card, the word card) on the recording row's line
  const parts = el.classList.contains('meet-duo') ? [...el.querySelectorAll('#mc, .mc-list')]
    : el.classList.contains('shadow-card') ? [el] : [el.querySelector('.lt-card') || el.firstElementChild];
  const rs = parts.filter(Boolean).map(e => e.getBoundingClientRect()).filter(r => r.height); if (!rs.length) return;
  const t0 = Math.min(...rs.map(r => r.top)), h = Math.max(...rs.map(r => r.bottom)) - t0;
  const row = d.querySelector('.rd-row').getBoundingClientRect();
  const move = Math.min((row.top + row.bottom) / 2 - h / 2 - t0, innerHeight - h - t0);
  if (move <= 1) return;
  // margins between siblings collapse, so measure the gap from the element above rather than adding to the margin
  const prev = box.previousElementSibling, bTop = box.getBoundingClientRect().top + move;
  box.style.marginTop = Math.round(prev ? bTop - prev.getBoundingClientRect().bottom : parseFloat(getComputedStyle(box).marginTop) + move) + 'px';
};
const dockRO = new ResizeObserver(() => requestAnimationFrame(placeDock));
new MutationObserver(() => { placeDock(); dockRO.disconnect(); const el = splitOf() || view.querySelector(':scope>.shadow-card'); if (el) { dockRO.observe(el); [...el.children].forEach(c => dockRO.observe(c)); } })
  .observe(view, { childList: true, subtree: true });
addEventListener('resize', placeDock);
const showNext = () => { const n = $('#nx'); if (n?.hidden) { n.hidden = false; nudge(n); } };
let myTake = null;                                                       // the last recording, for "Me"
const keepTake = take => { myTake = take || null; const b = $('#me'); if (b && take) { b.disabled = false; b.onclick = () => playTake(myTake); } };
async function listenOnce({ mic, hint, pg, maxSecs, prompt }) {
  if (recording) { recording.stop(); return null; }
  audioCtx(); stopSound();
  try {
    if (asrState !== 'ready') {
      pg.hidden = false; hint.textContent = 'Getting the listening robot ready (first time only)…';
      await asrInit(v => { pg.querySelector('i').style.width = (v * 100).toFixed(0) + '%'; });
      pg.hidden = true;
    }
  } catch (e) { pg.hidden = true; hint.textContent = 'The speech checker could not start: ' + e.message; micIssue('engine'); return null; }
  let take;
  try {
    mic.classList.add('rec'); mic.innerHTML = `<span class="lvl"></span>${ICON.stop}`; hint.textContent = prompt;
    take = await record({ maxSecs, onLevel: v => mic.style.setProperty('--l', 1 + v * 0.35) });
  } catch (e) {
    hint.textContent = '';
    micIssue(micWhy(e)); return null;
  } finally { mic.classList.remove('rec'); mic.innerHTML = `<span class="lvl"></span>${ICON.mic}`; }
  hint.textContent = 'Checking…';
  try {
    const r = await recognize(take.samples, take.sampleRate); r.take = take;
    if (![...r.text].some(c => HAN.test(c) || /\d/.test(c))) {
      hint.textContent = take.peak < 0.004 ? 'Your microphone sounds very quiet. Move closer and try again.' : "I couldn't hear any words. Try again a little louder!";
      micIssue('silent'); return null;
    }
    micGood(); return r;
  } catch (e) { hint.textContent = 'Checking failed: ' + e.message; micIssue('silent'); return null; }
}
// did the child say character c? (any homophone the engine wrote counts)
const saidChar = (c, text) => [...text].some(x => cost(c, charPy[c] || '', x) <= 0.5);

/* ---------- read-along: light up each character while its line plays ---------- */
function speakLineHL(ln, box, rate) {
  const p = speakLine(ln, rate);
  const cs = box ? [...box.querySelectorAll('.c')] : [];
  if (!cs.length || !AUDIO[`${ln.s}|${ln.zh}`]) return p;
  let on = true, mine = '';
  const clear = () => { cs.forEach(c => c.classList.remove('hl')); box.classList.remove('reading'); };
  box.classList.add('reading');
  p.then(() => { on = false; clear(); });
  const tick = () => {
    if (!on) return;
    if (!player.paused && player.currentSrc && player.currentTime > 0) {
      if (!mine) mine = player.currentSrc;
      if (player.currentSrc !== mine) { on = false; clear(); return; }
      const d = player.duration;
      if (isFinite(d) && d > 0) {
        const lead = Math.min(0.15, d * 0.08), k = Math.floor((player.currentTime - lead) / Math.max(0.1, d - 2 * lead) * cs.length);
        cs.forEach((c, i) => c.classList.toggle('hl', i === Math.max(0, Math.min(cs.length - 1, k))));
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return p;
}

// Characters a quiz may use as choices: the ones learned, plus this lesson's; a child with very few gets those of the lessons before.
function quizPool(L) {
  const p = new Set([...S.learned.filter(c => charPy[c]), ...(L ? L.newChars.map(n => n[0]) : [])]);
  for (let i = (L ? C.lessons.indexOf(L) : 1) ; p.size < 6 && i >= 0; i--) C.lessons[i].newChars.forEach(n => p.add(n[0]));
  return [...p];
}

/* ---------- one character question, two directions: hear → pick the character, or see → pick the sound ---------- */
// host: element to fill; returns a promise of true (right) / false (wrong). One answer only; a wrong one shows the right answer.
// One character question. hear: big listen button (left/top) + up to 4 character tiles (right/bottom).
// see: the character (left/top) + three numbered sound cards (right/bottom) that play 1→2→3 by themselves; tap a card to answer.
// One answer; feedback right on the answers (green + pinyin / red shake). Resolves true or false.
// onAnswer(ok): told at once, so an answer counts even if the child leaves before the page moves on; the promise resolves only while the page is still there.
function charQuestion(host, c, dir, pool, { star = true, onAnswer } = {}) {
  return new Promise(resolve => {
    const py = charPy[c] || '', cue = cueFor(c);
    // Wrong answers, only from the pool (characters the child has learned): look-alikes first; when a character is picked by ear
    // also one homophone, which the example word tells apart (小狗的狗: 够). Then any others.
    const need = dir === 'hear' ? 3 : 2, inPool = new Set(pool.filter(x => x !== c && !cue.includes(x) && (dir === 'hear' || AUDIO[x])));
    const [looks, sounds] = (ALIKE[c] || ['', '']).map(s => [...s].filter(x => inPool.has(x)));
    const homo = dir === 'hear' ? shuffle(sounds.slice(0, 4)).slice(0, 1) : [];
    const alike = shuffle(looks.slice(0, need + 1)).slice(0, need - homo.length);          // the closest few, not always the same ones
    const rest = shuffle([...inPool].filter(x => !homo.includes(x) && !alike.includes(x) && toneless(charPy[x] || '') !== toneless(py)));
    const others = [...homo, ...alike, ...rest].slice(0, need);
    const opts = shuffle([c, ...others]);                                 // never more than 4 choices
    const starEl = `<div class="qstar ${star ? '' : 'again'}" id="qstar">${star ? starRow(1, 1) : `<span class="again-tag">Try again</span>${starRow(0, 1)}`}</div>`;   // a second try wins no star
    let locked = false, cycling = 0;
    const reveal = el => { if (!el.querySelector('.py')) el.insertAdjacentHTML('beforeend', `<small class="py">${esc(py)}</small>`); };
    const finish = (ok, el) => {
      locked = true; cycling++; chime(ok); onAnswer?.(ok);
      el.classList.add(ok ? 'right' : 'wrong');
      const good = host.querySelector(`[data-o="${CSS.escape(c)}"]`); good.classList.add('right'); reveal(good);
      if (ok && star) award(host.querySelectorAll('#qstar .stars .on'));
      if (!ok && star) loseStar(host.querySelector('#qstar'));
      if (!ok) setTimeout(() => el.isConnected && speak(cue), 350);  // show the right one and say it
      setTimeout(() => { if (el.isConnected) resolve(ok); }, ok ? (star ? 1400 : 800) : 2400);
    };
    if (dir === 'hear') {
      host.innerHTML = `<div class="duo qduo"><div class="duo-a q-look">${starEl}
          <button class="round huge listen" id="again" aria-label="Hear it again">${ICON.speaker}</button></div>
        <div class="duo-b"><div class="quiz tiles n${opts.length}">${opts.map(o => `<button data-o="${esc(o)}" aria-label="${esc(o)}">${tzg(o)}</button>`).join('')}</div><p class="q-hint">Tap what you hear</p></div></div>`;
      host.querySelector('#again').onclick = () => speak(cue);
      host.querySelectorAll('.quiz button').forEach(b => b.onclick = () => { if (!locked) finish(b.dataset.o === c, b); });
      speak(cue); tip('hear', host.querySelector('.quiz'), 'Tap the character you hear!');
    } else {
      host.innerHTML = `<div class="duo qduo"><div class="duo-a q-look">${starEl}<div class="seechar">${tzg(c, 'xl')}</div>
          <button class="round listen" id="again" aria-label="Play the sounds again">${ICON.speaker}</button></div>
        <div class="duo-b"><div class="sounds">${opts.map((o, i) => `<button class="snd" data-o="${esc(o)}" aria-label="Sound ${i + 1}"><b>${i + 1}</b><span class="wave"><i></i><i></i><i></i><i></i></span></button>`).join('')}</div><p class="q-hint">Pick the right sound</p></div></div>`;
      const cards = [...host.querySelectorAll('.snd')];
      tip('see', host.querySelector('.sounds'), 'Listen, then tap the right sound!');
      const cycle = async () => {                                         // play 1 → 2 → 3, lighting up each card while it speaks
        const my = ++cycling;
        for (const d of cards) {
          if (my !== cycling || !d.isConnected) return;
          cards.forEach(x => x.classList.toggle('playing', x === d));
          await speak(cueFor(d.dataset.o));                               // with its word: 大，大小的大
          await new Promise(r => setTimeout(r, 250));
        }
        if (my === cycling) cards.forEach(x => x.classList.remove('playing'));
      };
      host.querySelector('#again').onclick = () => { if (!locked) { stopSound(); cycle(); } };
      cards.forEach(d => d.onclick = () => { if (locked) return; stopSound(); cards.forEach(x => x.classList.remove('playing')); finish(d.dataset.o === c, d); });
      setTimeout(cycle, 400);
    }
  });
}

/* ---------- home ---------- */
// active: 'review' / 'lesson' while doing one — its segment is the "now" one (an extra lesson beyond the goal gets
// a segment of its own); elsewhere the first unfinished task is "now".
// where a lesson is in the course: on today's card and at the top right in the lesson
const placeOf = L => { const [u, n] = L.id.split('-'); return `L${L.level} · Unit ${u} · Lesson ${n}`; };
// steps of a lesson: Warm-up (only when it has warm-up characters), Characters, Listen, Shadow, Character check, Question
const warmOf = L => (L?.warm || []).filter(c => charPy[c]);
// a review story at the end of a unit has no new characters: Listen, Shadow, Question only
const isStory = L => !L.isTopic && !L.newChars.length;
// Read the new words (course/DESIGN.md 每课流程 1b, 2026-12-24): first the new sounds of known characters (只 zhī → zhǐ), any
// level; then, from Level 2, each new word (one just said as a new sound is not repeated).
const wordCards = L => [...(L.sounds || []), ...(L.level >= 2 && on('wordRead') ? (L.words || []).filter(w => !(L.sounds || []).some(x => x.w === w.w)) : [])];
const lessonParts = L => [...(isStory(L) ? [] : ['meet']), ...(wordCards(L).length ? ['newWords'] : []), 'listen', 'shadow',
  ...(isStory(L) ? [] : ['check']), ...(L.practice?.length && on('practice') ? ['practice'] : []), 'question', 'done'];
const baseSteps = L => lessonParts(L).length - 1;
const lessonSteps = L => baseSteps(L) + (warmOf(L).length ? 1 : 0);
// the blocks of lesson L at step s (0–4; 5 = finished); onWarm: on a warm-up page of step 0
function lessonBlocks(L, s, onWarm) {
  const w = warmOf(L).length ? 1 : 0, n = baseSteps(L) + w, at = s >= baseSteps(L) ? n : s === 0 && onWarm ? 0 : s + w;
  return Array.from({ length: n }, (_, i) => i < at ? 'done' : i === at ? 'now' : '');
}
// items in today's review
function reviewCount() {
  if (S.rv?.day === today()) return S.rv.items.filter(x => !x.again).length;
  return newReview().items.length;
}
// active: 'review' / 'lesson' while doing one — its segment is the "now" one, with sub = its blocks (an extra lesson
// beyond the goal gets a segment of its own); elsewhere the first unfinished task is "now".
function todaySegs(active, sub) {
  const d = dayRec(), goal = dayGoal(), segs = [], ids = d.ids || [];
  const live = openRun();
  const up = [...new Set([live && lessonById[live.id], ...todoLessons()].filter(Boolean))];   // the lessons still to do, in order
  if (S.settings.review && (needReview() || S.reviewDay === today())) segs.push({ k: 'review', c: needReview() ? '' : 'done', n: Math.max(1, reviewCount()) });
  for (let i = 0; i < Math.max(goal, d.lessons); i++) {
    const L = i < d.lessons ? lessonById[ids[i]] : up[i - d.lessons];
    segs.push({ k: 'lesson', c: i < d.lessons ? 'done' : '', n: L ? lessonSteps(L) : 5, L });
  }
  let at = segs.findIndex(x => x.c === '' && (!active || x.k === active));
  if (active && at < 0) { segs.push({ k: active, c: '', n: sub?.length || 5 }); at = segs.length - 1; }
  if (!active && at < 0 && live) { const L = lessonById[live.id]; segs.push({ k: 'lesson', c: '', n: lessonSteps(L), L }); at = segs.length - 1; }   // home: an extra lesson in progress
  if (at >= 0) segs[at].c = 'now';
  return segs.map(x => {
    let b;
    if (x.c === 'now' && sub) b = sub;
    else if (x.c === 'now' && x.k === 'lesson' && live && x.L?.id === live.id)          // home: how far the lesson in progress has got
      b = lessonBlocks(x.L, live.step, live.step === 0 && (live.st.meet?.pos || 0) < warmOf(x.L).length);
    else if (x.c === 'now' && x.k === 'review' && S.rv?.day === today())
      { const k = S.rv.items.slice(0, S.rv.at).filter(y => !y.again).length; b = Array.from({ length: x.n }, (_, i) => i < k ? 'done' : i === k ? 'now' : ''); }
    else b = Array.from({ length: x.n }, (_, i) => x.c === 'done' ? 'done' : x.c === 'now' && i === 0 ? 'now' : '');
    return { c: x.c, b };
  });
}
const HOME_SVG = '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/></svg>';
// 长耳兔, the guide (course/DESIGN.md 长耳兔当指导者, 2026-12-22): one short line at turning points only (home, all tasks done,
// lesson done), never while the child listens, records or answers. Always on sky blue: the cream rabbit fades on white or pink.
// Home (2026-12-23): no rabbit on today's card (a sky-blue band made the page longer and clashed with the lesson picture);
// it only points at Start lesson the first time (tip()).
const GUIDE_PIC = { read: ['mascot.svg', 196, 545], point: ['guide/point.svg', 252, 555], happy: ['guide/happy.svg', 280, 581], wave: ['guide/wave.svg', 252, 555] };
const guide = (pose, line, tag = 'p', cls = '') => { const [src, w, h] = GUIDE_PIC[pose];
  return `<div class="guide g-${pose} ${cls}"><img src="${src}" alt="" width="${w}" height="${h}"><${tag} class="say${pose === 'happy' ? ' pop' : ''}">${line}</${tag}></div>`; };
// Home once today's tasks are done: today's characters, "See you tomorrow!" and a quiet button for one more lesson.
// Every lesson is finished (2026-12-26): a cheer, and what is left to do: old lessons again, the daily review, the topic lessons.
function homeAll() {
  view.innerHTML = `
    <article class="hero-card day-done"><div class="dd-look"><h1 class="cheer pop">You finished every lesson!</h1>
        <p class="dd-n">${C.lessons.length} lessons · ${S.learned.length} characters</p></div>
      <div class="dd-side">${guide('happy', 'You did it! Come back each day for your review.')}
        <div class="hc-body"><button class="btn" data-go="#progress">Do a lesson again</button></div></div>
    </article>
    ${topicsHtml()}`;
}
function homeDone() {
  const d = dayRec(), next = todoLessons()[0];
  const ids = new Set(d.ids || []), t = today();
  const chars = S.learned.filter(c => S.learnedOn?.[c] === t || C.lessons.some(L => ids.has(L.id) && L.newChars.some(n => n[0] === c) && !S.learnedOn?.[c]));
  view.innerHTML = `
    ${todayBar()}
    ${S.mic?.ok ? '' : `<button class="micbar" id="micBar">${ICON.mic}<span>Set up the microphone</span>${ICON.chev}</button>`}
    <article class="hero-card day-done">
      <div class="dd-look"><h1 class="cheer pop">Today's tasks are done!</h1>
        ${chars.length ? `<div class="collected">${chars.map(c => `<button data-c="${esc(c)}" aria-label="${esc(c)}">${tzg(c)}</button>`).join('')}</div>
        <p class="dd-n">${chars.length} new ${chars.length === 1 ? 'character' : 'characters'} today</p>` : ''}</div>
      <div class="dd-side">${guide('wave', 'See you tomorrow!')}
        ${next ? `<div class="hc-body"><button class="btn ghost more" data-go="#lesson-${next.id}">One more lesson ${ICON.chev}</button></div>` : ''}</div>
    </article>
    ${topicsHtml()}`;
  view.querySelectorAll('.collected button').forEach(b => b.onclick = () => speak(cueFor(b.dataset.c)));
  $('#micBar')?.addEventListener('click', () => micCheck());
}
function home() {
  if (!todoLessons().length && !openRun() && !needReview()) return homeAll();
  if (dayDone()) return homeDone();
  const d = dayRec(), goal = dayGoal();
  const cur = openRun();
  const next = cur ? lessonById[cur.id] : todoLessons()[0] || C.lessons[0];
  const prev = S.done[next.id];
  // One big button, and it always says the next thing to do: today's review first, then the lesson.
  const [label, to] = needReview() ? ['Review first', `#review/lesson-${next.id}`]
    : cur ? ['Continue', `#lesson-${next.id}`] : [prev ? 'Practise again' : 'Start lesson', `#lesson-${next.id}`];
  // Today's tasks as segments (like the lesson steps): review first if there is one today, then the goal lessons.
  view.innerHTML = `
    ${todayBar()}
    ${S.mic?.ok ? '' : `<button class="micbar" id="micBar">${ICON.mic}<span>Set up the microphone</span>${ICON.chev}</button>`}
    <article class="hero-card">
      <div class="scene" data-go="${to}">${sceneSvg(next).replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ')}</div>
      <div class="hc-body">
        <p class="hc-place">${needReview() ? 'After the review: ' : ''}${placeOf(next)}</p>
        <h1 class="hz-title"><small>${esc(next.titlePinyin || '')}</small>${esc(next.title)}</h1>
        <p class="en-title">${esc(next.en)}</p>
        ${prev ? `<p class="prev">${starRow(prev.stars)}</p>` : ''}
        ${d.catchUp ? '<p class="catchup">Review day: lots of characters to bring back today, so the review is today’s task. A new lesson can wait.</p>' : ''}
        <button class="btn wide big ${needReview() ? 'review' : ''}" id="heroGo" data-go="${to}">${label}</button>
      </div>
    </article>
    ${topicsHtml()}`;
  $('#micBar')?.addEventListener('click', () => micCheck());
  nudge($('#heroGo'));
  tip('start', $('#heroGo'), 'Tap here to start!');
}

/* ---------- for parents: one door, a few rooms (no gate) ---------- */
// For parents: tabs on one page; Learning report is open first. Switching tabs does not add Back steps.
// All lessons and All characters are pages of their own (#lessons, #chars), opened from the Admin menu (2026-12-21).
const FTABS = [['report', ICON.chart, 'Learning report', () => parent()], ['test', ICON.target, 'Level test', () => levelTest()],
  ['mic', ICON.mic, 'Mic check', () => { view.innerHTML = `<h1>Mic check</h1><p class="sub">Check the microphone and the speech checker on this device: listen to a short sentence, then say it back.</p>`; micCheck({ into: view }); }], ['settings', ICON.gear, 'Settings', () => settings()], ['account', ICON.user, 'Account', () => accountPage(view)], ['about', ICON.info, 'About', () => about()]];
/* ---------- level test: its own file (level-test.js; rules in placement.js) ---------- */
// base: its address, #family/test for the parents or #setup/test as the last step of the first run (setup: true).
function levelTest(base = '#family/test') {
  const TEST_APP = { base, setup: base.startsWith('#setup'), kid: kidName, micCheck: () => micCheck(), $, view, go, S, C, esc, tzg, ICON, shuffle, toneless, charPy, cueFor, AUDIO, speak, playFile, stopSound, chime, nudge, toast, recDock, listenOnce, keepTake,
    save, stopRecording: () => { if (recording) recording.stop(); }, addGaps, dropGaps, addKnown, now, reload: () => { base === '#family/test' ? family('test') : setup('test'); window.scrollTo(0, 0); } };
  const box = document.createElement('div'); if (!TEST_APP.setup) view.innerHTML = ''; view.append(box); box.className = 'lt-host';
  const q = new URL(import.meta.url).search;
  import('./level-test.js' + q).then(m => m.levelTestPage(box, TEST_APP, q));
}
function family(tab = 'report') {
  if (LOCKED()) { about(); return; }                                       // without an account only About, no tabs (route())
  if (tab === 'lessons' || tab === 'chars') { history.replaceState(history.state, '', '#' + tab); return tab === 'lessons' ? lessonsPage() : chars(); }   // old links
  const T = FTABS.find(t => t[0] === tab) || FTABS[0];
  T[3]();                                                                 // the tab's own content, then the tab bar on top
  view.querySelector('h1')?.remove();
  view.insertAdjacentHTML('afterbegin', `<h1 class="fam-title">For parents</h1><div class="ftabs" role="tablist">${FTABS.map(([k, ic, name]) =>
    `<button role="tab" class="ftab ${k === T[0] ? 'on' : ''}" aria-selected="${k === T[0]}" data-tab="${k}">${ic}<span>${name}</span></button>`).join('')}</div>`);
  view.querySelectorAll('.ftab').forEach(b => b.onclick = () => {
    if (b.classList.contains('on')) return;
    history.replaceState(history.state, '', b.dataset.tab === 'report' ? '#family' : `#family/${b.dataset.tab}`);
    family(b.dataset.tab); window.scrollTo(0, 0);
  });
  homeTip();
}

/* ---------- course map (all lessons) ---------- */
function lessonsPage() {
  const lit = new Set(S.learned);
  const next = todoLessons()[0] || C.lessons[0];
  view.innerHTML = `<h1>All lessons</h1>${C.people ? `<button class="micbar ppl-link" data-go="#people">${AVATAR.leo}${AVATAR.mia}<span>Meet the family: Leo, Mia and Mom</span>${ICON.chev}</button>` : ''}` + C.units.map(u => {
    const ls = C.lessons.filter(L => L.unit === u.n);
    return `<section class="card unit ${ls.length ? '' : 'locked'}">
      <div class="unit-head"><h2>Unit ${u.n}</h2><span class="sub">${u.chars.filter(c => lit.has(c)).length}/${u.chars.length}</span></div>
      <div class="chips" aria-hidden="true">${u.chars.map(c => `<span class="${lit.has(c) ? 'lit' : ''}">${esc(c)}</span>`).join('')}</div>
      ${ls.length ? ls.map(L => `<button class="lesson ${L === next ? 'is-next' : ''}" data-go="#lesson-${L.id}">
          ${tzg(L.title[0])}<span class="t"><b>${esc(L.title)}</b><small>${esc(L.id)} · ${esc(L.en)}</small></span>${starRow(S.done[L.id]?.stars || 0)}
        </button>`).join('') : `<p class="sub soon-line">${ICON.lock}</p>`}
    </section>`;
  }).join('');
  requestAnimationFrame(() => setTimeout(() => view.querySelector('.lesson.is-next')?.scrollIntoView({ block: 'center' }), 0));   // hundreds of lessons: start at the next one
}

/* ---------- topics: the topic lessons a child can read now ---------- */
// Topic lessons are listed on the home page under today's lesson (2026-12-22); #topics (old links) goes home.
function topicsHtml() {
  const all = C.topics || []; if (!all.some(t => t.lessons.some(topicOpen))) return '';
  return '<h2 class="tp-sec">Read for fun</h2>' + all.map(t => { const ls = t.lessons.filter(topicOpen); if (!ls.length) return '';
    return `<h2 class="tp-title"><span class="zh">${esc(t.zh)}</span> <small>${esc(t.en)}</small></h2>
      <div class="tp-grid">${ls.map(L => `<button class="tp-card" data-go="#topic-${esc(L.id)}"><span class="scene">${sceneSvg(L)}</span>
        <span class="tp-t"><b>${esc(L.title)}</b><small>${esc(L.en)}</small><span class="tp-lv${topicReady(L) ? ' ok' : ''}">${topicReady(L) ? `${ICON.check}Ready · ` : ''}Best after L${L.after}</span></span>${S.tdone?.[L.id] ? starRow(S.tdone[L.id].stars) : ''}</button>`).join('')}</div>`; }).join('');
}

/* ---------- lesson player ----------
   Each step is a page in the browser history (#lesson-1-1/2), so Back goes one step back.
   The run is saved in S.cur, so leaving and coming back continues where the child stopped. */
// Topic lessons (#topic-spring-1/2) run here too: topic words → listen → shadow → question; their run is S.tcur.
// The parts of a character (course/DESIGN.md 拆字动画, 2026-12-23): its strokes in two colours slide apart, each part with
// one word for its meaning, or a speaker and its sound; no sentences (2026-12-25), then back together.
async function playParts(card, c) {
  const X = PARTS[c], big = card.querySelector('.mc-big'); if (!X || !big || card.querySelector('.parts')) return;
  let data; try { data = await (await fetch(`data/strokes/${c.codePointAt(0).toString(16)}.json`)).json(); } catch (e) { return; }
  const side = X.d === '⿰', col = k => k === X.s ? '#e8503a' : '#2f6fe4';            // red: the meaning
  const mine = (a, k) => a.filter((_, i) => X.m[i] === k);
  const g = k => `<g class="pg pg${k}" fill="${col(k)}">${mine(data.strokes, k).map(d => `<path d="${d}"/>`).join('')}</g>`;
  // One chip a part: its word, or a speaker and its sound (only when it still helps, scripts/build_parts.py), or nothing.
  // It stands under the middle of its part (beside it when one is above the other).
  const chip = k => { const t = X.y[k] || X.w[k]; if (!t) return '';
    const v = mine(data.medians, k).flat().map(p => side ? p[0] : 900 - p[1]), mid = (Math.min(...v) + Math.max(...v)) / 2;
    const at = side ? (mid + (k ? 230 : -230) + 280) / 1584 : (mid + (k ? 150 : -150) + 200) / 1424;
    return `<span class="pc" style="--c:${col(k)};${side ? 'left' : 'top'}:${(at * 100).toFixed(1)}%">${X.y[k] ? ICON.speaker : ''}${esc(t)}</span>`; };
  const box = document.createElement('div'); box.className = `parts ${side ? 'lr' : 'tb'}`;
  (S.tips ||= {}).parts ||= now(); save();                       // used it: no need to point at it
  document.querySelector('.coach')?.remove();
  box.innerHTML = `<svg class="pv" viewBox="${side ? '-280 -60 1584 1144' : '-60 -200 1144 1424'}" aria-hidden="true"><g transform="scale(1,-1) translate(0,-900)">${g(0)}${g(1)}</g></svg><div class="pcs">${chip(0)}${chip(1)}</div>`;
  big.hidden = true; big.after(box);
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('apart')));
  const back = () => { if (!box.isConnected) return; box.classList.remove('apart'); setTimeout(() => { box.remove(); big.hidden = false; }, 600); };
  const t = setTimeout(back, 6000); box.onclick = () => { clearTimeout(t); back(); };
}
const pxHelp = { esc, starRow, loseStar, chime, shuffle, nudge, tipOrder: el => { if (!S.tips?.order) tip('reorder', el, 'Tap the words in the right order!'); } };
// Punctuation marks met for the first time (from Level 3, course/DESIGN.md 标点): a small card before the story that brings them.
const MARKS = [['“', '：“ ”', 'What is between these marks is what somebody says.'], ['、', '、', 'A small comma between the things of a list.'],
  ['《', '《 》', 'The name of a book, a song, a play or a picture.'], ['‘', '‘ ’', 'Somebody’s words inside somebody else’s words.']];
function lesson(id, stepArg, subArg, topic = false) {
  const L = (topic ? topicById : lessonById)[id]; if (!L) return go('#home');
  const slot = topic ? 'tcur' : 'cur', base = `#${topic ? 'topic' : 'lesson'}-${id}`;
  const STEPS = topic ? ['words', 'listen', 'shadow', 'question', 'done'] : lessonParts(L);
  if (topic) { const f = new Set(L.faint); [...L.lines, ...L.words].forEach(x => x.tokens.forEach(t => { t.pv = f.has(t.c) && !S.learned.includes(t.c); })); }
  // Every lesson keeps its own place (2026-12-22): the one open now is S[slot]; one left in the middle waits in S.runs.
  let cur = S[slot]?.id === id ? S[slot] : S.runs?.[slot + id] || null;
  if (cur?.finished && stepArg !== STEPS.length - 1) cur = null;                    // finished: a new visit starts again; the done page itself stays
  if (!cur) cur = { id, step: 0, max: 0, started: now(), g0: S.gems.total,
      st: { lineIdx: 0, best: L.lines.map(() => null), quizRight: 0, quizTotal: 0, quizPts: 0, qRight: false, qTries: 0, got: [], takes: {}, meet: null } };
  // The steps can change between visits (an update, a switch in the admin page): keep the child at the same step by name.
  const was = cur.parts || (topic ? STEPS : isStory(L) ? ['listen', 'shadow', 'question', 'done'] : ['meet', 'listen', 'shadow', 'check', 'question', 'done']);
  if (was.join() !== STEPS.join()) {
    const to = i => { for (let k = Math.min(i, was.length - 1); k >= 0; k--) { const n = STEPS.indexOf(was[k]); if (n >= 0) return n; } return 0; };
    cur.step = to(cur.step); cur.max = to(cur.max); stepArg = null; subArg = null;
  }
  cur.parts = STEPS;
  if (S[slot] !== cur) {
    if (S[slot] && !S[slot].finished) (S.runs ||= {})[slot + S[slot].id] = S[slot];   // park the lesson that was open
    S[slot] = cur;
  }
  if (S.runs) delete S.runs[slot + id];
  save();
  if (stepArg == null || stepArg > cur.max) { stepArg = stepArg == null ? cur.step : cur.max; history.replaceState(history.state, '', `${base}/${stepArg}`); }
  cur.step = stepArg; save();
  const st = cur.st;
  // each new character: the character alone, its example word and the long hint (Meet plays the first two)
  preloadClips([...new Set([...L.newChars.flatMap(n => [n[0], n[1], n[2]]), ...(topic ? L.words : wordCards(L)).flatMap(w => [w.old?.w, w.key, w.w]), ...L.lines.map(l => `${l.s}|${l.zh}`)])].filter(k => AUDIO[k]).map(clipUrl));
  const head = (title, sub, onWarm) => topic ? stepHead(null, esc(L.title), title, sub, topicBar(L, cur.step)) : stepHead(lessonBlocks(L, cur.step, onWarm), `<small>${placeOf(L)}</small>${esc(L.title)}`, title, sub, 'lesson');
  const bar = (label, why) => `<div class="actionbar"><button class="btn wide big ${why ? 'locked' : ''}" id="nx" ${why ? `aria-disabled="true" data-why="${esc(why)}"` : ''}>${label}</button></div>`;
  const qHead = () => head('').replace(/<h1 class="step-title">.*?<\/h1>/s, '');
  const got = new Set(st.got); const gotAdd = k => { got.add(k); st.got = [...got]; save(); };
  const next = () => { stopSound(); const n = cur.step + 1; cur.max = Math.max(cur.max, n); save(); go(`${base}/${n}`); };
  // Pages inside a step (each character in Meet, each line in Shadow) are history entries too: Back = the previous page.
  const subPage = (at, maxAt) => {
    let k = subArg == null ? at : Math.max(0, Math.min(subArg, maxAt));
    if (subArg !== k) history.replaceState(history.state, '', `${base}/${cur.step}/${k}`);
    return k;
  };
  const goSub = k => { stopSound(); go(`${base}/${cur.step}/${k}`); };
  ({ words, meet, newWords, listen, shadow, check, practice, question, done: topic ? topicDone : done })[STEPS[cur.step]](); view.focus();

  // Topic words: one word at a time, with its picture — hear it, say it (no score, not tested, not reviewed later).
  function words() {
    const W = L.words, m = st.words ||= { pos: 0, maxP: 0 };
    const k = m.pos = subPage(m.pos, m.maxP), w = W[k]; save();
    const big = x => `<span class="tw-chars">${x.tokens.map(t => `<span class="${t.pv ? 'pv' : ''}">${tzg(t.c)}<small>${esc(t.py)}</small></span>`).join('')}</span>`;
    // A word with a rule (theme 中文小秘密): its tones as arrows over the characters and one line about the change, in place of the picture.
    const rule = w.rule && w.rule.split('*').map((t, i) => i % 2 ? `<b style="color:${toneColor(w.tokens[0].py)}">${esc(t)}</b>` : esc(t)).join('');
    const tones = `<span class="tw-chars tw-tones">${w.tokens.map(t => `<span class="${t.pv ? 'pv' : ''}">${toneSvg(t.py)}${tzg(t.c)}<small style="color:${toneColor(t.py)}">${esc(t.py)}</small></span>`).join('')}</span>`;
    view.innerHTML = head(rule ? 'Hear the change' : 'Topic words', `${k + 1}/${W.length}`) + `<div class="duo meet-duo topic-duo"><section class="card meet-card" id="mc">${rule ? tones : `<div class="tw-pic">${renderWordPic(w.pic, C.artStyle || 'flat')}</div>
        ${big(w)}`}${rule ? `<p class="tw-rule">${rule}</p><p class="tw-en">${esc(w.ex || '')}</p>` : S.settings.meaning ? `<p class="tw-en">${esc(w.en)}</p>` : ''}</section><div class="mc-ops" id="ops"></div></div>${recDock({ next: skipRec() || k < m.maxP, hint: rule ? 'Say it' : 'Say the word' })}`;
    const card = $('#mc'), say = async () => { const el = card.querySelector('.tw-chars'); el.classList.add('hl'); await speak(w.w); el.classList.remove('hl'); };
    const ahead = () => { if (k + 1 < W.length) { m.pos = k + 1; m.maxP = Math.max(m.maxP, k + 1); save(); goSub(k + 1); } else next(); };
    $('#say').onclick = say; $('#nx').onclick = () => { if (recording) recording.stop(); ahead(); };
    $('#mic').onclick = async () => {
      const r = await listenOnce({ mic: $('#mic'), hint: { set textContent(t) { if (/blocked|No microphone|could not|failed/.test(t)) toast(t); } }, pg: $('#pg'), maxSecs: 4, prompt: '' });
      if (!r) { nudge($('#mic')); return; }
      keepTake(r.take); showNext();
      const ok = score(w.tokens, r.text).stars >= 2; ok ? chime(true) : sayAgain(); card.classList.toggle('good', ok);
      if (ok) setTimeout(() => { if (card.isConnected) $('#nx').click(); }, 900); else { await say(); nudge($('#mic')); }
    };
    say().then(() => { nudge($('#mic')); tip('say', $('#mic'), 'Tap the red button and say it!'); });
  }

  // Read the new words: one card each. Hear it, say it; said right = 1 star; Next leaves it, nothing is lost and it is not asked
  // again. Below: the sentence of the story with the word lit; a tap plays it (only to look and hear: it is read in Shadow it).
  function newWords() {
    const W = wordCards(L), m = st.nw ||= { pos: 0, maxP: 0 }; m.maxP = Math.min(m.maxP, W.length - 1);
    const k = m.pos = subPage(Math.min(m.pos, W.length - 1), m.maxP), w = W[k], sound = !!w.old; save();
    const big = (ts, cls = '', only) => `<span class="tw-chars ${cls} ${ts.length > 3 ? 'long' : ''}">${ts.map(t => `<span class="${only && t.c !== only ? 'dim' : ''}">${tzg(t.c)}<small>${esc(t.py || '')}</small></span>`).join('')}</span>`;
    // the sentence with the word; for a new sound the one where the character has this sound
    const hit = ln => { if (sound) { const i = ln.tokens.findIndex(t => t.c === w.c && t.py === w.py); return i < 0 ? null : [i, 1]; }
      const i = [...ln.zh].join('').indexOf(w.w); return i < 0 ? null : [[...ln.zh.slice(0, i)].length, [...w.w].length]; };
    const li = L.lines.findIndex(hit), ln = L.lines[li], [at, len] = ln ? hit(ln) : [];
    const canWin = !got.has('r' + w.w), en = S.settings.meaning ? `<p class="tw-en">${esc(w.en)}</p>` : '';
    view.innerHTML = head(sound ? 'A new sound' : 'New words', `${k + 1}/${W.length}`) + `<div class="duo meet-duo nw-duo"><section class="card meet-card" id="mc">
        <div class="qstar">${starRow(canWin ? 0 : 1, 1)}</div>
        ${sound ? `<div class="ns-pair"><div class="ns-old"><small class="ns-tag">You know</small>${big(wordTokens(w.old.w, w.old.wpy), 'sm', w.c)}</div>
          <div class="ns-new"><small class="ns-tag">New sound</small>${big(wordTokens(w.w, w.wpy), 'sm', w.c)}${en}</div></div>` : big(w.tokens) + en}
        ${ln ? `<button class="nw-line" id="nwLine" aria-label="Hear the sentence">${zhHtml(ln.tokens.map((t, i) => i >= at && i < at + len ? { ...t, w: 1 } : t))}</button>` : ''}</section><div class="mc-ops" id="ops"></div></div>
      ${recDock({ next: skipRec() || k < m.maxP || !canWin, hint: sound ? 'Say the new word' : 'Say the word' })}`;
    const card = $('#mc'), lit = async (sel, text) => { const el = card.querySelector(sel); el?.classList.add('hl'); await speak(text); el?.classList.remove('hl'); };
    let run = 0;
    const say = async both => { const my = ++run; stopSound(); if (sound && both) { await lit('.ns-old .tw-chars', w.old.w); if (my !== run || !card.isConnected) return; await new Promise(r => setTimeout(r, 300)); if (my !== run || !card.isConnected) return; }
      // the character alone in its new sound (its own clip, 只|zhǐ), then the word
      if (sound && both && AUDIO[w.key]) { await lit('.ns-new .tw-chars span:not(.dim)', w.key); if (my !== run || !card.isConnected) return; await new Promise(r => setTimeout(r, 300)); if (my !== run || !card.isConnected) return; }
      await lit(sound ? '.ns-new .tw-chars' : '.tw-chars', w.w); };
    const forward = () => { stopSound(); if (k + 1 < W.length) { m.pos = k + 1; m.maxP = Math.max(m.maxP, k + 1); save(); goSub(k + 1); } else next(); };
    $('#say').onclick = () => say(true); $('#nx').onclick = () => { if (recording) recording.stop(); forward(); };
    if (ln) $('#nwLine').onclick = () => { run++; stopSound(); $('#nwLine').classList.add('showpy'); speakLineHL(ln, $('#nwLine')); };
    $('#mic').onclick = async () => {
      run++;
      const r = await listenOnce({ mic: $('#mic'), hint: { set textContent(t) { if (/blocked|No microphone|could not|failed/.test(t)) toast(t); } }, pg: $('#pg'), maxSecs: 4, prompt: '' });
      if (!card.isConnected) return;
      if (!r) { nudge($('#mic')); return; }
      keepTake(r.take); showNext();
      const ok = score(sound ? wordTokens(w.w, w.wpy) : w.tokens, r.text).stars >= 2; ok ? chime(true) : sayAgain(); card.classList.toggle('good', ok);
      if (!ok) { await say(false); nudge($('#mic')); return; }
      const win = !got.has('r' + w.w);
      if (win) { gotAdd('r' + w.w); card.querySelector('.qstar').innerHTML = starRow(1, 1); award(card.querySelectorAll('.qstar .stars .on')); }
      setTimeout(() => { if (card.isConnected) $('#nx').click(); }, win ? FLY_MS + 500 : 900);
    };
    say(true).then(() => { if (card.isConnected && !recording) { nudge($('#mic')); tip('say', $('#mic'), 'Tap the red button and say it!'); } });
  }
  // Practice (course/DESIGN.md 每课流程 4b, docs/practice.js): from Level 3, one question a page.
  function practice() {
    const Q = L.practice, m = st.px ||= { max: 0, lost: {} }, k = subPage(m.max < Q.length ? m.max : 0, m.max);
    PX.practicePage(view, Q[k], { ...pxHelp, win: on => { if (got.has('x' + k)) return 0; gotAdd('x' + k); award(on); return FLY_MS; } },
      { head: head('Practice', Q.length > 1 ? `${k + 1}/${Q.length}` : ''), lost: !!m.lost[k], miss: () => { m.lost[k] = 1; save(); },
        next: () => { stopSound(); m.max = Math.max(m.max, k + 1); save(); if (k + 1 < Q.length) goSub(k + 1); else { m.max = Q.length - 1; next(); } } });
  }

  // The end of a topic lesson: stars, then home or another topic lesson. Not a lesson of the day; the minutes count in the Learning report.
  function topicDone() {
    if (!cur.result) {
      const pct = Math.round(st.best.reduce((a, b) => a + (b?.pct ?? 0), 0) / st.best.length), total = pct * 0.9 + (st.qRight ? 10 : 0);
      const stars = total >= 85 ? 3 : total >= 60 ? 2 : 1, prev = (S.tdone ||= {})[id];
      S.tdone[id] = { stars: Math.max(stars, prev?.stars || 0), shadow: pct, ts: now() };
      cur.result = { stars, earned: Math.max(0, S.gems.total - cur.g0) }; cur.finished = true; save(); renderStats(); chime(true);
    }
    const { stars, earned } = cur.result, ls = openTopics(), more = ls.find(x => x.id !== id && !S.tdone[x.id]);
    view.innerHTML = topicBar(L, 4) + `<div class="duo done-duo"><section class="card done has-guide">${guide('happy', ['', 'Good job!', 'Great job!', 'Amazing!'][stars], 'h1', 'cheers')}
        <div class="tw-row">${L.words.map((w, k) => `<button data-k="${k}" aria-label="${esc(w.w)}">${renderWordPic(w.pic, C.artStyle || 'flat')}<span class="zh">${esc(w.w)}</span></button>`).join('')}</div></section>
      <div class="done-ops"><p class="done-mark">${ICON.check}<b>${esc(L.title)}</b></p>
        <ul class="achv"><li>${ICON.star}<b>+${earned}</b><small>stars</small></li></ul>
        <div class="done-btns"><button class="btn ghost" data-go="#home">Home</button>${more ? `<button class="btn" id="nextL" data-go="#topic-${esc(more.id)}">${esc(more.title)} ${ICON.chev}</button>` : ''}</div></div></div>`;
    view.querySelectorAll('.tw-row button').forEach(b => b.onclick = () => speak(L.words[+b.dataset.k].w));
    nudge($('#nextL'));
  }

  // Meet: one character at a time — hear it, say it (no score, just speaking); every few characters "Find it!".
  function meet() {
    const NC = L.newChars.map(x => [x[0], x[1], HUMAN[x[0]]?.cue || x[2]]), n = NC.length;
    const G = Math.max(1, Math.floor(n / 4)), groups = [];
    for (let g = 0, at = 0; g < G; g++) { const len = Math.floor(n / G) + (g < n % G ? 1 : 0); groups.push(NC.slice(at, at + len)); at += len; }
    const W = (L.warm || []).filter(c => charPy[c]);                  // warm-up (course/DESIGN.md 复现规则): old characters to bring back
    const P = W.map((c, wi) => ({ warm: wi }));                          // the pages: warm-up, each character, then "Find it" after each group
    // After each group: "Find it" once for every character of the group (each right first try = 1 star).
    const WR = !!S.settings.strokes && on('writing');                                     // parents' Settings: Practise writing on = a Write page after each character
    groups.forEach((g, gi) => { g.forEach((_, ci) => { P.push({ gi, ci }); if (WR) P.push({ gi, ci, write: true }); }); if (g.length > 1) g.forEach((_, fi) => P.push({ gi, find: true, fi })); });
    P.push({ all: true });
    const m = st.meet ||= { pos: 0, maxP: 0 };
    m.said ||= []; m.finds ||= {}; m.order ||= {}; m.wrote ||= {};                                     // for the summary: characters said right; Find it right first time
    if (m.pos == null) Object.assign(m, { pos: 0, maxP: 0 });           // older saved runs
    m.maxP = Math.min(m.maxP, P.length - 1); m.pos = subPage(Math.min(m.pos, P.length - 1), m.maxP); save();
    const idxOf = p => groups.slice(0, p.gi).reduce((a, g) => a + g.length, 0) + p.ci;
    m.seen = P.slice(0, m.maxP).filter(p => p.ci != null && !p.write).length;       // characters already passed
    const ahead = () => { const k = m.pos + 1; m.maxP = Math.max(m.maxP, k); save(); goSub(k); };
    // The new characters of this lesson, met ones lit: one row that scrolls sideways (no scrollbar), the current one
    // slid to the middle, both ends fading out while there is more that way.
    // warm-up characters as [c, word, cue], like NC (the word: the lesson's word, else the word in the cue "这，这个的这")
    const WI = W.map(c => { const h = HUMAN[c]?.cue || C.chars.find(x => x.c === c)?.cue || c;
      return [c, C.lessons.flatMap(L => L.newChars).find(x => x[0] === c)?.[1] || (h.split('，')[1] || h).replace(new RegExp('的' + c + '$'), ''), h]; });
    const list = (cur, warm) => `<div class="mc-list"><div class="meet mini" id="mlist">${(warm ? WI : NC).map(([c, , h], k) => {
      const lit = warm ? k <= Math.min(m.maxP, W.length - 1) || k === cur : k < m.seen || k === cur;
      return `<button data-k="${k}" class="${k === cur ? 'cur' : lit ? '' : 'off'}" ${lit ? '' : 'disabled'} aria-label="${esc(c)}">${tzg(c)}<small>${esc(charPy[c] || '')}</small></button>`; }).join('')}</div></div>`;
    const fitList = () => {
      const box = $('#mlist'); if (!box) return;
      const ends = () => { const x = box.scrollLeft, max = box.scrollWidth - box.clientWidth;
        box.classList.toggle('fl', x > 1); box.classList.toggle('fr', x < max - 1); };
      if (!box.__on) { box.__on = 1;
        box.addEventListener('scroll', () => { ends(); window.__mlx = box.scrollLeft; }, { passive: true });
        box.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && box.scrollWidth > box.clientWidth) { e.preventDefault(); box.scrollLeft += e.deltaY; } }, { passive: false }); }
      box.scrollLeft = window.__mlx || 0;                                  // start where the last page left it, then slide
      const c = box.querySelector('.cur');
      if (c) { const br = box.getBoundingClientRect(), cr = c.getBoundingClientRect();
        box.scrollTo({ left: box.scrollLeft + (cr.left - br.left) - (br.width - cr.width) / 2, behavior: 'smooth' }); }
      ends();
    };
    // One Next only: the big bar. On a character page it goes to the next page; on the summary page, on to Listen.
    // noBar: Find it moves on by itself after the answer, so it has no Next (a button that never works is a fake one).
    // foot: undefined = the big Next bar; '' = none; else e.g. the recording dock.
    const frame = (look, ops, doneAll, cur = -1, foot) => {
      // which character: a character's page (or its Write page) k/n; summary n/n; warm-up: none
      const pg = P[m.pos] || {}, k = pg.all ? n : pg.warm != null ? 0 : idxOf(pg) + 1;
      view.innerHTML = (pg.warm != null ? head('Warm-up', `${pg.warm + 1}/${W.length}`, true)
        : head('New characters', `${k}/${n}`)) +
        `<div class="duo meet-duo"><section class="card meet-card" id="mc">${look}</section>
         <div class="mc-ops" id="ops">${ops || ''}</div>${doneAll ? '' : pg.warm != null ? list(pg.warm, true) : list(cur)}</div>${foot ?? bar('Next')}`;
      // on warm-up pages the list shows the characters being reviewed (the current one lit), not the new ones
      view.querySelectorAll('#mlist button').forEach(b => b.onclick = () => { const [c, w, h] = (pg.warm != null ? WI : NC)[+b.dataset.k]; sayCharWord(c, w, h); });
      requestAnimationFrame(fitList);
      if ($('#nx')) $('#nx').onclick = () => { if (recording) recording.stop(); if (doneAll) next(); else ahead(); };
      if (doneAll) nudge($('#nx'));
    };
    window.__mfit = fitList;
    if (!window.__mfitOn) { window.__mfitOn = 1; addEventListener('resize', () => requestAnimationFrame(() => $('#mlist') && window.__mfit())); }
    const show = p => {
      const [c, w, h] = groups[p.gi][p.ci], idx = idxOf(p);
      frame(`${PARTS[c] && on('parts') ? `<button class="pill parts-btn" id="partsBtn" aria-label="See the parts of ${esc(c)}">${ICON.puzzle}Parts</button>` : ''}<div class="mc-big">${tzg(c, 'xl')}<small>${esc(charPy[c] || '')}</small>${S.settings.meaning && L.newEn?.[c] ? `<em class="mc-en">${esc(L.newEn[c])}</em>` : ''}</div>
        <p class="mc-cue"><span class="zh">${esc(w || h)}</span></p>`,
        '', false, idx, recDock({ next: skipRec() || m.pos < m.maxP, hint: 'Say the big character' }));
      const card = $('#mc'), say = () => sayCharWord(c, w, h, card.querySelector('.mc-big'), card.querySelector('.mc-cue'));
      $('#say').onclick = say;
      $('#mic').onclick = async () => {
        const r = await listenOnce({ mic: $('#mic'), hint: { set textContent(t) { if (/blocked|No microphone|could not|failed/.test(t)) toast(t); } }, pg: $('#pg'), maxSecs: 4, prompt: '' });
        if (!r) { nudge($('#mic')); return; }
        keepTake(r.take); showNext();
        const ok = saidChar(c, r.text);
        if (ok && !m.said.includes(c)) { m.said.push(c); save(); }
        ok ? chime(true) : sayAgain(); card.classList.toggle('good', ok);
        if (ok) setTimeout(() => { if (card.isConnected) $('#nx').click(); }, 900);
        else { await say(); nudge($('#mic')); }                           // not quite: hear it again, then try
      };
      say().then(() => { nudge($('#mic')); tip('say', $('#mic'), 'Tap the red button and say it!');
        if (S.tips?.say && $('#partsBtn') && !card.querySelector('.parts')) tip('parts', $('#partsBtn'), 'Tap to see the parts of this character!'); });
      if ($('#partsBtn')) $('#partsBtn').onclick = () => playParts(card, c);
    };
    const findIt = p => {
      const grp = groups[p.gi], key = `${p.gi}-${p.fi}`;
      const order = m.order[p.gi] ||= shuffle(grp.map((_, i) => i)); save();     // every character of the group once, in a fixed random order
      const [c] = grp[order[p.fi]], h = cueFor(c);                      // a quiz: the long hint (下，下来的下)
      const opts = shuffle([c, ...shuffle(grp.map(x => x[0]).filter(x => x !== c)).slice(0, 3)]);   // at most 4 choices
      const canWin = !(key in m.finds) && !got.has('f' + c);
      // titled "Quick check", k/n = the question of this round; the same page as the Character check (charQuestion, 2026-12-25)
      view.innerHTML = head('Quick check', `${p.fi + 1}/${grp.length}`) + `<div class="duo qduo"><div class="duo-a q-look"><div class="qstar ${canWin ? '' : 'again'}" id="qstar">${canWin ? starRow(1, 1) : `<span class="again-tag">Try again</span>${starRow(0, 1)}`}</div>
          <button class="round huge listen" id="again" aria-label="Hear it again">${ICON.speaker}</button></div>
        <div class="duo-b" id="ops"><div class="quiz tiles n${opts.length}">${opts.map(o => `<button data-o="${esc(o)}" aria-label="${esc(o)}">${tzg(o)}</button>`).join('')}</div><p class="q-hint">Tap what you hear</p></div></div>`;
      $('#again').onclick = () => speak(h);
      tip('hear', view.querySelector('#ops .quiz'), 'Tap the character you hear!');
      let locked = false;
      view.querySelectorAll('#ops .quiz button').forEach(b => b.onclick = () => {
        if (locked) return; locked = true;
        const ok = b.dataset.o === c; chime(ok);
        if (!(key in m.finds)) { m.finds[key] = ok; save(); }
        if (ok && canWin) { gotAdd('f' + c); award($('#qstar').querySelectorAll('.stars .on')); }
        if (!ok && canWin) loseStar($('#qstar'));
        b.classList.add(ok ? 'right' : 'wrong');
        const good = view.querySelector(`#ops [data-o="${CSS.escape(c)}"]`); good.classList.add('right');
        good.insertAdjacentHTML('beforeend', `<small class="py">${esc(charPy[c] || '')}</small>`);
        if (!ok) { S.misses[c] = (S.misses[c] || 0) + 1; save(); setTimeout(() => speak(h), 300); }
        setTimeout(() => { if (b.isConnected) ahead(); }, ok ? (canWin ? 1400 : 900) : 2200);
      });
      speak(h);
    };
    // All met: every character on the left (tap one to hear it); on the right the cheer and what was done. Next goes on to Listen.
    const finished = () => {
      frame(`<h2 class="cheer pop">${m.said.length >= n / 2 ? 'Great start!' : 'Nice work!'}</h2><div class="mc-all">${NC.map(([c], k) => `<button data-k="${k}" aria-label="${esc(c)}">${tzg(c)}<small>${esc(charPy[c] || '')}</small></button>`).join('')}</div>`,
        `<p class="done-mark">${ICON.check}<b>New characters done!</b></p>
         <ul class="achv">
           <li>${ICON.book}<b>${n}</b><small>new characters met</small></li>
           <li>${ICON.mic}<b>${m.said.length}</b><small>said out loud</small></li>
           ${WR ? `<li>${ICON.pencil}<b>${Object.values(m.wrote).filter(Boolean).length}/${n}</b><small>written well</small></li>` : ''}
           ${Object.keys(m.finds).length ? `<li>${ICON.target}<b>${Object.values(m.finds).filter(Boolean).length}/${Object.keys(m.finds).length}</b><small>found first time</small></li>` : ''}
         </ul>`, true);
      const btns = [...view.querySelectorAll('.mc-all button')];
      let run = 0;
      const one = async (b, my) => { btns.forEach(x => x.classList.toggle('playing', x === b)); const [c, w, h] = NC[+b.dataset.k]; await sayCharWord(c, w, h); if (run === my) b.classList.remove('playing'); };
      btns.forEach(b => b.onclick = () => one(b, ++run));
    };
    // Write page (only when the parents' "Practise writing" setting is on): watch the strokes once, then write them
    // with a finger or the mouse. The first finished try decides the star: at most 2 wrong strokes.
    const writeIt = async p => {
      const [c, w, h] = groups[p.gi][p.ci], idx = idxOf(p);
      const canWin = !(c in m.wrote) && !got.has('w' + c);
      frame(`<div class="tzg wr" id="wr"></div><p class="mc-cue wr-msg" id="wrMsg">Watch the strokes</p>`,
        `<div class="qstar ${canWin ? '' : 'again'}" id="qstar">${canWin ? starRow(1, 1) : `<span class="again-tag">Try again</span>${starRow(0, 1)}`}</div>
         <div class="controls"><button class="round listen" id="watch" aria-label="Watch again">${ICON.play}<small>Watch</small></button>
           <button class="round" id="redo" aria-label="Write again">${ICON.pencil}<small>Write</small></button></div>`, false, idx);
      const box = $('#wr'), msg = $('#wrMsg'), say = t => { if (msg.isConnected) msg.textContent = t; };
      let HW;
      try { HW = (await import('./vendor/hanzi-writer/hanzi-writer.mjs')).default; } catch (e) { say('Could not load the writing pad.'); return; }
      if (!box.isConnected) return;
      const size = Math.round(box.clientWidth);
      const W = HW.create(box, c, { width: size, height: size, padding: Math.round(size * 0.06), showCharacter: false, showOutline: true,
        strokeColor: '#2b1b3d', outlineColor: '#e9dfd2', highlightColor: '#ffc21a', drawingColor: '#2b1b3d',
        drawingWidth: Math.max(14, size / 18), strokeAnimationSpeed: 1, delayBetweenStrokes: 350, showHintAfterMisses: 2,
        markStrokeCorrectAfterMisses: 4, leniency: 1.2,
        charDataLoader: (ch, ok, bad) => fetch(`data/strokes/${ch.codePointAt(0).toString(16)}.json`).then(r => r.ok ? r.json() : Promise.reject(new Error(r.status))).then(ok, bad),
        onLoadCharDataError: () => say('No stroke data for this character yet.') });
      let run = 0;
      const trace = () => {
        const my = ++run;
        say('Your turn: write it stroke by stroke'); tip('write', box, 'Trace it with your finger!');
        W.hideCharacter(); W.quiz({
          onComplete: ({ totalMistakes }) => {
            if (my !== run || !box.isConnected) return;
            const good = totalMistakes <= 2;
            if (!(c in m.wrote)) { m.wrote[c] = good; save(); if (good && canWin) { gotAdd('w' + c); award($('#qstar').querySelectorAll('.stars .on')); } if (!good && canWin) loseStar($('#qstar')); }
            chime(good); $('#mc').classList.toggle('good', good);
            say(good ? 'Well done!' : 'All done. Watch again and try once more?');
            if (good) setTimeout(() => { if (box.isConnected && run === my) nudge($('#nx')); }, 600); else nudge($('#watch'));
          } });
      };
      const watch = () => {
        const my = ++run; W.cancelQuiz(); W.hideCharacter(); say('Watch the strokes');
        W.animateCharacter({ onComplete: () => { if (my === run && box.isConnected) setTimeout(() => { if (my === run) trace(); }, 500); } });
      };
      $('#watch').onclick = watch;
      $('#redo').onclick = trace;
      sayCharWord(c, w, h); watch();
    };
    // Warm-up page: a character met before; hear it, say it. Saying it right counts as a review.
    const warmUp = p => {
      const c = W[p.warm], h = HUMAN[c]?.cue || C.chars.find(x => x.c === c)?.cue || c;
      // show only the example word (like the character pages): the lesson's word, else the word in the cue "这，这个的这"
      const w = C.lessons.flatMap(L => L.newChars).find(n => n[0] === c)?.[1] || (h.split('，')[1] || h).replace(new RegExp('的' + c + '$'), '');
      frame(`<div class="mc-big">${tzg(c, 'xl')}<small>${esc(charPy[c] || '')}</small></div>
        <p class="mc-cue"><span class="zh">${esc(w || h)}</span></p>`,
        '', false, -1, recDock({ next: skipRec() || m.pos < m.maxP, hint: 'Say the big character' }));
      const card = $('#mc'), say = () => sayCharWord(c, w, h, card.querySelector('.mc-big'), card.querySelector('.mc-cue'));
      $('#say').onclick = say;
      $('#mic').onclick = async () => {
        const r = await listenOnce({ mic: $('#mic'), hint: { set textContent(t) { if (/blocked|No microphone|could not|failed/.test(t)) toast(t); } }, pg: $('#pg'), maxSecs: 4, prompt: '' });
        if (!r) { nudge($('#mic')); return; }
        keepTake(r.take); showNext();
        const ok = saidChar(c, r.text);
        m.warmed ||= {}; if (!(c in m.warmed)) { m.warmed[c] = ok; if (S.srs[c]) srsMark(c, ok); save(); }
        ok ? chime(true) : sayAgain(); card.classList.toggle('good', ok);
        if (ok) setTimeout(() => { if (card.isConnected) $('#nx').click(); }, 900); else { await say(); nudge($('#mic')); }
      };
      say().then(() => { nudge($('#mic')); tip('say', $('#mic'), 'Tap the red button and say it!'); });
    };
    const p = P[m.pos];
    if (p.all) finished(); else if (p.warm != null) warmUp(p); else if (p.find) findIt(p); else if (p.write) writeIt(p); else show(p);
  }

  function lineHtml(ln, i) {
    return `<div class="line" data-i="${i}" role="button" tabindex="0">${who(ln.s)}
      <span class="zh">${zhHtml(ln.tokens)}</span>
      ${S.settings.meaning ? `<span class="en">${esc(ln.en)}</span>` : ''}</div>`;
  }

  // Listen: the picture to look at; a reel of lines to the right (below in portrait).
  // The whole story plays by itself; the line being read sits in the middle, read lines float up and fade.
  // Tap a line to hear just that line. No switches here: pinyin and English are in the parents' Settings.
  function newMarks(then) {
    const list = topic ? [] : MARKS.filter(([m]) => !(S.tips ||= {})['mark' + m] && L.lines.some(l => l.zh.includes(m)));
    if (!list.length) return false;
    const w = document.createElement('div'); w.className = 'sheet-wrap';
    w.innerHTML = `<div class="sheet marks" role="dialog" aria-modal="true"><h2>${list.length > 1 ? 'New marks' : 'A new mark'}</h2><div class="mks">${list.map(([m, show, en]) => {
      const ln = L.lines.find(l => l.zh.includes(m));
      return `<div class="mk"><b class="zh">${esc(show)}</b><p>${esc(en)}</p><p class="mk-ex">${zhHtml(ln.tokens)}</p></div>`; }).join('')}</div><div class="row"><button class="btn" data-n>Got it</button></div></div>`;
    document.body.appendChild(w);
    w.querySelector('[data-n]').onclick = () => { list.forEach(([m]) => { S.tips['mark' + m] = now(); }); save(); w.remove(); then(); };
    return true;
  }

  function listen() {
    if (newMarks(listen)) { view.innerHTML = head('Listen first'); return; }
    view.innerHTML = head('Listen first') +
      `<div class="duo listen-duo"><div class="duo-a">${L.scene ? `<div class="scene small">${sceneSvg(L)}</div>` : ''}</div>
       <div class="duo-b lt-ops">
         <div class="reel" id="reel"><div class="reel-in">${L.lines.map(lineHtml).join('')}</div></div></div></div>
       ${bar('Next')}`;
    const lines = [...view.querySelectorAll('.line')], reel = $('#reel'), inner = reel.querySelector('.reel-in');
    let run = 0, at = 0, off = 0;                                        // off: how far a line taller than the reel is moved up
    // A long line: smaller characters first (down to 22 px); if it is still taller than the reel, it moves up with the reading.
    const room = () => reel.clientHeight * 0.86 - 8;                     // the bottom of the reel fades out
    const fitLine = l => { const z = l.querySelector('.zh'); z.style.fontSize = ''; for (let f = parseFloat(getComputedStyle(z).fontSize) - 2; l.offsetHeight > room() && f >= 22; f -= 2) z.style.fontSize = f + 'px'; };
    const over = () => Math.max(0, lines[at].offsetHeight - room());
    const slide = v => { off = Math.max(0, Math.min(over(), v)); setCur(at, off); };
    const follow = l => {
      if (!l.isConnected || !l.classList.contains('playing') || l !== lines[at]) return;
      const c = l.querySelector('.c.hl');
      if (c) { const y = c.getBoundingClientRect(), t = l.getBoundingClientRect().top, want = y.bottom - t + y.height * 0.6 - room(); if (want > off + 2) slide(want); }
      setTimeout(() => follow(l), 200);
    };
    const setCur = (i, keep = 0) => {
      off = keep; at = Math.max(0, Math.min(lines.length - 1, i));
      lines.forEach((l, k) => { l.classList.toggle('past', k < at - 1); l.classList.toggle('prev', k === at - 1); l.classList.toggle('cur', k === at); l.classList.toggle('next', k > at); });
      const l = lines[at];
      // Room for exactly one line above (the one just read, faded); in a very short reel the current line wins.
      const H = reel.clientHeight, prev = lines[at - 1], above = prev ? prev.offsetHeight + 12 : 8;
      const y = Math.max(l.offsetHeight / 2 + 4, Math.min(above + l.offsetHeight / 2 + 4, H * (over() ? 1 : 0.9) - l.offsetHeight / 2 - 4)) - off;
      inner.style.transform = `translateY(${Math.round(y - (l.offsetTop + l.offsetHeight / 2))}px)`;
    };
    const mark = l => lines.forEach(x => x.classList.toggle('playing', x === l));
    const say = async (l, my) => { setCur(lines.indexOf(l)); mark(l); if (over()) follow(l); await speakLineHL(L.lines[l.dataset.i], l); if (run === my) mark(null); };
    const playAll = async () => {
      const my = ++run;
      for (const l of lines) { if (run !== my) return; await say(l, my); await new Promise(r => setTimeout(r, 350)); }
      if (run === my) { mark(null); nudge($('#nx')); }
    };
    lines.forEach((l, k) => l.onclick = async () => {
      l.classList.add('showpy');
      const my = ++run; await say(l, my);
      if (run === my && k < lines.length - 1) setTimeout(() => { if (run === my) setCur(k + 1); }, 300);
    });
    const turn = d => { if (d > 0 ? off < over() - 2 : off > 0) slide(off + d * room() * 0.5); else setCur(at + d); };   // through a long line first, then to the next
    let wheelLock = 0;
    reel.addEventListener('wheel', e => { e.preventDefault(); if (Date.now() < wheelLock) return; wheelLock = Date.now() + 350; turn(Math.sign(e.deltaY)); }, { passive: false });
    let ty = null;
    reel.addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
    reel.addEventListener('touchend', e => { if (ty == null) return; const d = ty - e.changedTouches[0].clientY; if (Math.abs(d) > 30) turn(Math.sign(d)); ty = null; });
    const refit = () => { if (lines[0]?.isConnected) { lines.forEach(fitLine); setCur(at); } };
    addEventListener('resize', refit); document.fonts?.ready.then(refit);
    $('#nx').onclick = () => { run++; next(); };
    lines.forEach(fitLine); inner.style.transition = 'none'; setCur(0); requestAnimationFrame(() => { inner.style.transition = ''; });
    const auto = () => setTimeout(() => { if (lines[0]?.isConnected && !run) playAll(); }, 500);      // the story plays by itself
    // Page opened or refreshed right here: browsers block sound until the first tap, so start then (a tap on a line plays that line).
    if (navigator.userActivation?.hasBeenActive === false) document.addEventListener('click', auto, { once: true }); else auto();
  }

  // Shadow: the line, its colours and stars on the left; Listen / Record / My voice on the right.
  function shadow() {
    const reach = st.best.findIndex(x => !x);
    st.lineIdx = subPage(st.lineIdx, reach < 0 ? L.lines.length - 1 : reach); save();
    const i = st.lineIdx, ln = L.lines[i], b = st.best[i];
    // The recording dock: Next appears after recording (always, with the Skip recording switch on; a skipped line scores nothing).
    const nextLbl = i + 1 < L.lines.length ? 'Next line' : 'Next';
    view.innerHTML = head('Shadow it', `${i + 1}/${L.lines.length}`) +
      `<section class="card shadow-card solo">
        <div class="sc-l"><div class="lineno">${who(ln.s, 'inline')}</div>
        <div id="txt">${zhHtml(ln.tokens, b?.marks)}</div>
        ${S.settings.meaning ? `<div class="en">${esc(ln.en)}</div>` : ''}
        <div class="score" id="sc">${b && !b.skipped ? starRow(b.stars) : ''}</div>
        <div class="legend" id="lg" hidden><span class="good">✓</span><span class="ok">~</span><span class="miss">✗</span></div></div>
      </section>
      ${recDock({ next: !!b || skipRec(), nextAria: nextLbl, hint: 'Say the whole sentence' })}`;
    const mic = $('#mic');
    const note = t => toast(t);                                         // only problems are spelled out
    const say = () => speakLineHL(ln, $('#txt'));
    $('#say').onclick = say;
    $('#txt').onclick = () => $('#txt').classList.toggle('showpy');
    if ($('#txt .kn')) tip('pyfade', $('#txt'), 'Tap the sentence to see the pinyin.');
    const advance = () => { stopSound(); if (i + 1 < L.lines.length) { st.lineIdx = i + 1; save(); goSub(i + 1); } else next(); };
    $('#nx').onclick = () => { if (recording) recording.stop(); if (!st.best[i]) { st.best[i] = { pct: 0, stars: 0, marks: null, skipped: true }; save(); } advance(); };
    mic.onclick = async () => {
      if (recording) { recording.stop(); return; }
      audioCtx(); stopSound();
      try {
        if (asrState !== 'ready') { $('#pg').hidden = false; await asrInit(v => { $('#pg i').style.width = (v * 100).toFixed(0) + '%'; }); $('#pg').hidden = true; }
      } catch (e) { $('#pg').hidden = true; micIssue('engine'); return; }
      let take;
      try {
        mic.classList.add('rec'); mic.innerHTML = `<span class="lvl"></span>${ICON.stop}`;
        take = await record({ maxSecs: 3 + ln.tokens.length * 0.6, onLevel: v => mic.style.setProperty('--l', 1 + v * 0.35) });
      } catch (e) {
        micIssue(micWhy(e));
        mic.classList.remove('rec'); mic.innerHTML = `<span class="lvl"></span>${ICON.mic}`; return;
      }
      mic.classList.remove('rec'); mic.innerHTML = `<span class="lvl"></span>${ICON.mic}`;
      keepTake(take);
      let r;
      try { r = await recognize(take.samples, take.sampleRate); } catch (e) { note('Checking failed: ' + e.message); micIssue('silent'); return; }
      console.info('[asr]', JSON.stringify(r.text), r.ms + 'ms', 'peak', take.peak.toFixed(4), take.why);
      if (![...r.text].some(c => HAN.test(c) || /\d/.test(c))) { mic.classList.add('shake'); setTimeout(() => mic.classList.remove('shake'), 500); nudge(mic); micIssue('silent'); return; }
      micGood();   // heard nothing: not the child's fault, try again
      const res = score(ln.tokens, r.text);
      if (!st.best[i] || res.pct >= st.best[i].pct) st.best[i] = res;
      $('#txt').innerHTML = zhHtml(ln.tokens, res.marks);
      $('#sc').innerHTML = `<span class="pop">${starRow(res.stars)}</span>`;
      if (!S.seenLegend) { $('#lg').hidden = false; S.seenLegend = true; }
      if (res.stars && (st.takes[i] || 0) < 3) { st.takes[i] = (st.takes[i] || 0) + 1; const won = [...$('#sc').querySelectorAll('.stars .on')]; setTimeout(() => award(won), 450); }   // kept even if the child taps Next at once
      chime(res.stars >= 2);
      const missed = ln.tokens.filter(t => t.py).filter((t, k) => res.marks[k] === 'miss' && !(topic && !charPy[t.c]) && !t.pv).map(t => t.c);
      missed.forEach(c => { S.misses[c] = (S.misses[c] || 0) + 1; const g = S.srs[c]; if (g?.box === GRAD) { g.box = GRAD - 2; g.due = addDays(1); g.t = now(); } });   // graduated but misread: check it again tomorrow
      ln.tokens.filter(t => t.py).forEach((t, k) => { if (res.marks[k] !== 'miss' && S.srs[t.c] && S.srs[t.c].due <= today()) srsMark(t.c, true); });
      save();
      showNext();
      if (res.stars < 3) nudge($('#say'));
    };
    if (!b) say().then(() => { nudge(mic); tip('shadow', mic, 'Tap the red button and read it all!'); });
  }

  // Check: every new character once, both directions mixed; one answer each; a wrong one comes back at the end.
  // Check: every new character once, both directions mixed; a wrong one comes back at the end.
  // Each question is a page (Back shows the one before); a question already answered can be tried again but scores nothing.
  function check() {
    const pool = quizPool(L);
    const q = st.chk ||= { items: shuffle(L.newChars.map(n => n[0])).map((c, k) => ({ c, dir: k % 2 && AUDIO[c] ? 'see' : 'hear', again: false })), max: 0, at: 0 };
    const total = q.items.filter(x => !x.again).length;
    const k = q.at = subPage(q.at, q.max); save();
    const it = q.items[k];
    const firstN = Math.min(total, q.items.slice(0, k + 1).filter(x => !x.again).length);
    view.innerHTML = head('Character check', `${firstN}/${total}`) + '<div id="cq"></div>';
    charQuestion($('#cq'), it.c, it.dir, pool, { star: !it.again && it.ok == null, onAnswer: ok => {
      if (it.ok == null) {
        it.ok = ok;
        if (!it.again) {
          st.quizTotal++;
          if (ok) { st.quizPts += 1; st.quizRight++; }
          else { S.misses[it.c] = (S.misses[it.c] || 0) + 1; q.items.push({ c: it.c, dir: it.dir === 'see' || !AUDIO[it.c] ? 'hear' : 'see', again: true }); }
        } else if (ok) st.quizPts += 0.5;
        save();
      }
    } }).then(() => {
      const n2 = k + 1; q.max = Math.max(q.max, n2); save();
      if (n2 >= q.items.length) next(); else goSub(n2);
    });
  }

  function question() {
    if (L.question.type === 'match') return matchQ();
    const q = L.question;
    let left = 1, qdone = false;                 // one star: a wrong answer greys it, no star
    // From Level 3 the child reads the question in Chinese (English small below); before that it is in English and a speaker reads it in Chinese.
    const zhQ = q.zh && !topic && L.level >= 3, sayQ = () => speakKey(`narrator|${q.zh}`, q.zh);
    // The question is what the child must look at: big, on the left (top in portrait); the answers on the right.
    view.innerHTML = qHead() + `<div class="duo think-duo"><section class="card qprompt"><div class="qstar" id="tries"></div>${zhQ ? `<h1 class="qtext zhq">${zhHtml(toTokens(q.zh, q.py))}</h1><p class="q-en">${esc(q.q)}</p>` : `<h1 class="qtext">${esc(q.q)}</h1>`}${
      q.zh ? `<button class="round listen" id="qSay" aria-label="Hear the question">${ICON.speaker}</button>` : ''}</section>
      <div class="opts ${q.options.every(o => speakerByName[o]) ? 'people' : ''}">${q.options.map((o, i) => `<button class="opt" data-i="${i}">${
        speakerByName[o] ? who(speakerByName[o], 'big') : HAN.test(o) ? `<span class="zh">${esc(o)}</span>` : esc(o)}</button>`).join('')}</div></div>`;
    const showLeft = () => { const on = $('#tries .stars') ? [...$('#tries').querySelectorAll('.stars .on')] : null;
      if (!on) { $('#tries').innerHTML = starRow(left, 1); return; }
      on.slice(left).forEach(x => { x.classList.remove('on'); x.classList.add('lost'); }); };
    showLeft();
    if (q.zh) { $('#qSay').onclick = sayQ; if (!zhQ) { const b = $('#qSay'); setTimeout(() => { if (b.isConnected && !qdone && player.paused) sayQ(); }, 500); } }
    tip('question', view.querySelector('.opts'), 'Tap the right answer!');
    view.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      if (b.classList.contains('wrong') || qdone) return;
      const ok = +b.dataset.i === q.answer;
      b.classList.add(ok ? 'right' : 'wrong'); chime(ok);
      if (ok) { qdone = true; if (!st.qTries) st.qRight = true; save(); if (!got.has('q')) { gotAdd('q'); award($('#tries').querySelectorAll('.stars .on')); } setTimeout(() => { if (b.isConnected) next(); }, 1100 + (left ? FLY_MS + 400 : 0)); }
      else { st.qTries++; left = Math.max(0, left - 1); showLeft(); }
    });
  }

  // Match: tap a picture/word on the left, then its partner on the right (either order). Right pairs get a line.
  function matchQ() { matchBoard(L.question, { key: 'q', miss: () => { st.qTries++; }, all: () => { if (!st.qTries) st.qRight = true; } }); }
  function matchBoard(q, { key, miss, right, all }) {
    const P = q.pairs;
    let left = 1, sel = null, matched = 0;       // one star: a wrong pair greys it, no star
    const item = (x, side, k) => `<button class="mt-i ${speakerByName[x] ? 'pic' : ''}" data-side="${side}" data-k="${k}">${
      speakerByName[x] ? who(speakerByName[x], 'big') : HAN.test(x) ? `<span class="zh">${esc(x)}</span>` : esc(x)}</button>`;
    let order = P.map((_, k) => k); do order.sort(() => Math.random() - 0.5); while (P.length > 1 && order.every((k, i) => k === i));
    view.innerHTML = qHead() + `<section class="qprompt wide"><h1 class="qtext">${esc(q.q)}</h1><div class="qstar" id="tries"></div></section>
      <div class="match" id="mt"><svg class="mt-lines" aria-hidden="true"></svg>
        <div class="mt-col">${P.map((p, k) => item(p[0], 'l', k)).join('')}</div>
        <div class="mt-col">${order.map(k => item(P[k][1], 'r', k)).join('')}</div>
        ${S.seenMatchHint ? '' : '<span class="hand" aria-hidden="true">👆</span>'}</div>`;
    const box = $('#mt'), svg = box.querySelector('svg');
    const showLeft = () => { const on = $('#tries .stars') ? [...$('#tries').querySelectorAll('.stars .on')] : null;
      if (!on) { $('#tries').innerHTML = starRow(left, 1); return; }
      on.slice(left).forEach(x => { x.classList.remove('on'); x.classList.add('lost'); }); };
    const el = (side, k) => box.querySelector(`[data-side="${side}"][data-k="${k}"]`);
    const draw = () => {
      if (!box.isConnected) return removeEventListener('resize', draw);
      const r0 = box.getBoundingClientRect(); svg.setAttribute('viewBox', `0 0 ${r0.width} ${r0.height}`);
      svg.innerHTML = [...box.querySelectorAll('[data-side="l"].ok')].map(a => {
        const b = el('r', a.dataset.k), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        return `<line x1="${ra.right - r0.left}" y1="${ra.top + ra.height / 2 - r0.top}" x2="${rb.left - r0.left}" y2="${rb.top + rb.height / 2 - r0.top}"/>`;
      }).join('');
    };
    addEventListener('resize', draw);
    showLeft();
    const hand = box.querySelector('.hand');
    if (hand) {                                                           // first time only: a finger shows "this one … then that one"
      const a = el('l', 0), b2 = el('r', 0), r0 = box.getBoundingClientRect(), ra = a.getBoundingClientRect(), rb = b2.getBoundingClientRect();
      hand.animate([
        { transform: `translate(${ra.left - r0.left + ra.width / 2}px, ${ra.top - r0.top + ra.height / 2}px)`, opacity: 0 },
        { transform: `translate(${ra.left - r0.left + ra.width / 2}px, ${ra.top - r0.top + ra.height / 2}px)`, opacity: 1, offset: .2 },
        { transform: `translate(${rb.left - r0.left + rb.width / 2}px, ${rb.top - r0.top + rb.height / 2}px)`, opacity: 1, offset: .8 },
        { transform: `translate(${rb.left - r0.left + rb.width / 2}px, ${rb.top - r0.top + rb.height / 2}px)`, opacity: 0 }], { duration: 1800, iterations: 2 }).onfinish = () => hand.remove();
      S.seenMatchHint = true; save();
    }
    box.querySelectorAll('.mt-i').forEach(b => b.onclick = () => {
      if (b.classList.contains('ok')) return;
      box.querySelector('.hand')?.remove();
      const side = b.dataset.side, k = +b.dataset.k;
      if (!sel || sel.side === side) { box.querySelectorAll('.mt-i.sel').forEach(x => x.classList.remove('sel')); sel = { side, k }; b.classList.add('sel'); return; }
      const other = el(sel.side, sel.k); other.classList.remove('sel');
      if (sel.k === k) {
        b.classList.add('ok'); other.classList.add('ok'); sel = null; matched++; chime(true); draw(); right?.(k);
        if (matched === P.length) {
          all?.(); save();
          if (!got.has(key)) { gotAdd(key); award($('#tries').querySelectorAll('.stars .on')); }
          setTimeout(() => { removeEventListener('resize', draw); next(); }, 1300 + (left ? FLY_MS + 400 : 0));
        }
      } else {
        sel = null; chime(false); miss(); left = Math.max(0, left - 1); showLeft();
        [b, other].forEach(x => { x.classList.remove('bad'); void x.offsetWidth; x.classList.add('bad'); });
      }
    });
  }

  // Done: stars and the new characters on the left; next lesson / home on the right. Numbers for adults go to the parent report.
  function done() {
    if (!cur.result) {
      const lines = st.best.map(b => b?.pct ?? 0);
      const shadowPct = Math.round(lines.reduce((a, b) => a + b, 0) / lines.length);
      const quizPct = st.quizTotal ? Math.round(st.quizPts / st.quizTotal * 100) : 0;
      const total = Math.round((st.quizTotal ? shadowPct * 0.6 + quizPct * 0.3 : shadowPct * 0.9) + (st.qRight ? 10 : 0));   // a review story has no quiz
      const stars = total >= 85 ? 3 : total >= 60 ? 2 : 1;
      const prev = S.done[L.id];
      S.done[L.id] = { stars: Math.max(stars, prev?.stars || 0), best: Math.max(total, prev?.best || 0), last: total, ts: now(), shadow: shadowPct, check: st.quizTotal ? quizPct : null };
      const newOnes = L.newChars.map(([c]) => c).filter(c => !S.learned.includes(c));
      newOnes.forEach(learn); L.newChars.forEach(([c]) => srsAdd(c));
      const d = dayRec(); d.lessons++; (d.ids ||= []).push(L.id); d.scores.push(shadowPct);
      streakDay();
      cur.result = { stars, newOnes, goalJustMet: d.lessons === dayGoal() };
      cur.finished = true; save(); renderStats(); chime(true);
    }
    const { stars, newOnes } = cur.result;
    const earned = cur.result.earned ??= Math.max(0, S.gems.total - (cur.g0 ?? S.gems.total)); save();
    const after = C.lessons[C.lessons.indexOf(L) + 1], nextL = after && S.done[after.id] ? todoLessons()[0] : after;   // an old lesson done again: on to the next new one
    // Today's goal met: allowed to go on, not pushed — Home is the main button (2026-12-22).
    const goalMet = dayRec().lessons >= dayGoal();
    const row = (ic, big, small) => `<li>${ic}<b>${big}</b><small>${small}</small></li>`;
    view.innerHTML = todayBar() + `<div class="duo done-duo"><section class="card done has-guide">
        ${guide('happy', ['', 'Good job!', 'Great job!', 'Amazing!'][stars], 'h1', 'cheers')}
        ${newOnes.length ? `<div class="collected">${newOnes.map(c => `<button data-c="${esc(c)}" aria-label="${esc(c)}">${tzg(c)}</button>`).join('')}</div>` : ''}
      </section>
      <div class="done-ops"><p class="done-mark">${ICON.check}<b>Lesson done!</b></p>
        ${cur.result.goalJustMet ? `<p class="goal-done pop">${ICON.star}<b>All of today's tasks are done!</b></p>` : ''}
        <ul class="achv">
          ${isStory(L) ? row(ICON.book, S.learned.length, 'characters in all') : row(ICON.book, `+${newOnes.length}`, `new characters · ${S.learned.length} in all`)}
          ${row(ICON.star, `+${earned}`, 'stars')}
          ${row(ICON.flame, S.streak.n, S.streak.n === 1 ? 'day in a row' : 'days in a row')}
        </ul>
        ${goalMet ? `<div class="done-btns">${nextL ? `<button class="btn ghost more" data-go="#lesson-${nextL.id}">One more lesson ${ICON.chev}</button>` : ''}
          <button class="btn" id="homeGo" data-go="#home">${HOME_SVG}Home</button></div>`
        : `<div class="done-btns"><button class="btn ghost" data-go="#home">${HOME_SVG}Home</button>
          ${nextL ? `<button class="btn" id="nextL" data-go="#lesson-${nextL.id}">${esc(nextL.title)} ${ICON.chev}</button>` : ''}</div>`}</div></div>`;
    view.querySelectorAll('.collected button').forEach(b => b.onclick = () => speak(cueFor(b.dataset.c)));
    nudge($('#nextL') || $('#homeGo'));
  }
}


/* ---------- daily review: due characters (spaced), then read 1–2 old sentences on your own before hearing them ---------- */
// One character, more words (course/DESIGN.md 一字多词, 2026-12-23): learned words with this character that have a voice clip,
// not the word of its usual hint (大，大小的大). Shown after a right answer in the daily review.
function wordsWith(c) {
  const learned = new Set(S.learned), cue = cueFor(c), seen = new Set();
  return C.lessons.filter(L => S.done[L.id]).flatMap(L => [...L.newChars.map(n => n[1]), ...(L.words || []).map(w => w.w)])
    .filter(w => w && w.length > 1 && w.includes(c) && !cue.includes(w) && AUDIO[w] && [...w].every(x => learned.has(x) || !HAN.test(x)) && !seen.has(w) && seen.add(w)).slice(0, 3);
}
// Find the friends (course/DESIGN.md 找朋友, 2026-12-23): a part (女) and six learned characters; tap every one that has it.
function friendsItem(due) {
  const learned = S.learned.filter(c => PARTS[c]); if (S.learned.length < 8 || learned.length < 4) return null;
  const by = {};
  for (const c of learned) for (const p of new Set(PARTS[c].p)) if (PARTS[c].w[PARTS[c].p.indexOf(p)]) (by[p] ||= []).push(c);          // parts with a word only
  const parts = shuffle(Object.keys(by).filter(p => by[p].length >= 2)).sort((a, b) => by[b].filter(c => due.has(c)).length - by[a].filter(c => due.has(c)).length);
  const p = parts[0]; if (!p) return null;
  const ok = shuffle(by[p]).slice(0, 4), others = shuffle(S.learned.filter(c => !ok.includes(c) && !(PARTS[c]?.p || []).includes(p) && !c.includes(p))).slice(0, 6 - ok.length);
  if (ok.length + others.length < 5) return null;
  const k = PARTS[ok[0]].p.indexOf(p);
  return { t: 'f', p, w: PARTS[ok[0]].w[k], ok, all: shuffle([...ok, ...others]) };
}
function friendsPage(it, headR, ahead) {
  view.innerHTML = headR() + `<section class="card friends-card solo">
      <div class="qstar" id="qstar">${it.missed ? `<span class="again-tag">Try again</span>${starRow(0, 1)}` : starRow(1, 1)}</div>
      <div class="fr-part"><b class="zh">${esc(it.p)}</b><span>${esc(it.w)}</span></div>
      <p class="q-hint">Tap every character that has this part</p>
      <div class="fr-grid">${it.all.map(c => `<button data-c="${esc(c)}" aria-label="${esc(c)}">${tzg(c)}</button>`).join('')}</div></section>`;
  const found = new Set(); let lost = false;
  view.querySelectorAll('.fr-grid button').forEach(b => b.onclick = () => {
    const c = b.dataset.c; if (found.has(c) || b.classList.contains('wrong')) return;
    if (it.ok.includes(c)) {
      found.add(c); b.classList.add('right'); speak(cueFor(c));
      if (found.size === it.ok.length) {
        chime(true); if (!it.missed && !it.won) { it.won = true; save(); award($('#qstar').querySelectorAll('.stars .on')); }
        setTimeout(() => { if (b.isConnected) ahead(); }, 1500);
      }
    } else {
      chime(false); b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 600);
      if (!lost) { lost = true; it.missed = true; save(); loseStar($('#qstar')); }
    }
  });
  tip('friends', view.querySelector('.fr-grid'), 'Tap every character that has this part!');
}
// Put it in order (course/DESIGN.md 句子排序, 2026-12-23): hear a sentence from a finished lesson, then tap its word tiles in
// order. A wrong answer sends back everything from the first wrong tile; after three wrong tries the right order is shown.
// Pinyin under a tile follows the same rule as the text (none for known characters). One star for a first-try answer.
function orderPage(it, headR, ahead) {
  const ln = lessonById[it.lid]?.lines[it.li]; if (!ln?.w) return ahead();
  const pyOf = []; let k = 0; for (const t of ln.tokens) if (t.py) pyOf.push(t.py);
  const tiles = ln.w.map(w => { const p = pyOf.slice(k, k + w.length); k += w.length;
    [...w].forEach((c, j) => { if (c === '儿' && p[j] === 'r' && j) { p[j - 1] += 'r'; p[j] = ''; } });   // 哪儿: nǎr over 哪
    return { w, p }; });
  let deal = shuffle(tiles.map((t, i) => i)); if (deal.every((v, i) => v === i)) deal = [...deal.slice(1), deal[0]];
  const tile = i => `<button class="ord-t" data-i="${i}">${[...tiles[i].w].map((c, j) => `<span class="c${knownPy(c) ? ' kn' : ''}"><i>${esc(tiles[i].p[j] || '')}</i><b>${esc(c)}</b></span>`).join('')}</button>`;
  view.innerHTML = headR() + `<section class="card order-card solo"><div class="lineno">${who(ln.s, 'inline')}<button class="round listen" id="again" aria-label="Hear it again">${ICON.speaker}</button></div>
      <div class="qstar" id="qstar">${it.tries ? `<span class="again-tag">Try again</span>${starRow(0, 1)}` : starRow(1, 1)}</div>
      <div class="ord-slots" id="slots" aria-label="Your sentence"></div><div class="ord-pool" id="pool">${deal.map(tile).join('')}</div>
      ${S.settings.meaning ? `<p class="en">${esc(ln.en)}</p>` : ''}<div class="actionbar" id="ordNext" hidden><button class="btn wide big" id="nx">Next</button></div></section>`;
  const slots = $('#slots'), pool = $('#pool'), hear = () => speakLineHL(ln, document.createElement('div'));
  $('#again').onclick = hear; $('#nx').onclick = ahead;
  let done = false;
  const check = () => {
    const got = [...slots.children].map(b => tiles[+b.dataset.i].w);
    if (got.length < tiles.length) return;
    const bad = got.findIndex((w, i) => w !== tiles[i].w);
    if (bad < 0) {
      done = true; chime(true); slots.classList.add('right');
      if (!it.tries && !it.ok) { it.ok = true; save(); award($('#qstar').querySelectorAll('.stars .on')); }
      return setTimeout(() => { if (slots.isConnected) ahead(); }, 1400);
    }
    chime(false); it.tries = (it.tries || 0) + 1; save();
    if (it.tries === 1) loseStar($('#qstar'));
    [...slots.children].slice(bad).forEach(b => b.classList.add('wrong'));
    setTimeout(() => {
      if (!slots.isConnected) return;
      if (it.tries >= 3) {                                                   // show the right order
        done = true; slots.innerHTML = tiles.map((_, i) => tile(i)).join(''); pool.innerHTML = ''; slots.classList.add('shown');
        $('#ordNext').hidden = false; nudge($('#nx')); return hear();
      }
      [...slots.children].slice(bad).forEach(b => { b.classList.remove('wrong'); pool.append(b); });
      hear();
    }, 1100);
  };
  view.querySelector('.order-card').addEventListener('click', e => {
    const b = e.target.closest('.ord-t'); if (!b || done) return;
    (b.parentElement === pool ? slots : pool).append(b); check();
  });
  hear().then(() => tip('order', pool, 'Tap the words in the order you hear them!'));
}
// Today's review, built once a day (S.rv). Its form follows the level the child is at (docs/review-mix.js): from Level 3 half of the
// characters are asked in a word; from Level 5 sentence patterns take the place of Put it in order and Find the friends.
const reviewLevel = () => todoLessons()[0]?.level ?? C.lessons[C.lessons.length - 1].level;
const wordsNow = () => MIX.wordList(C.lessons, { done: S.done, learned: new Set(S.learned), level: reviewLevel(), audio: AUDIO });
function newReview() {
  const chars = dueChars().slice(0, reviewN()), lv = reviewLevel(), px = on('practice');
  const learned = new Set(S.learned), dueSet = new Set(chars), isNew = c => !!S.gapNew?.[c];
  // sentences from finished lessons that use only learned characters; prefer ones with characters due today
  const lines = C.lessons.filter(L => S.done[L.id]).flatMap(L => L.lines.map((l, li) => ({ l, lid: L.id, li }))).filter(x => x.l.tokens.every(t => !t.py || learned.has(t.c)));
  const hits = x => x.l.tokens.filter(t => dueSet.has(t.c)).length, byDue = ls => shuffle(ls).sort((a, b) => hits(b) - hits(a));
  const reads = byDue(lines).slice(0, lines.length > 3 ? 2 : 1);
  const alone = (c, k) => ({ t: 'c', c, dir: k % 2 && AUDIO[c] && !isNew(c) ? 'see' : 'hear', again: false });
  const asked = lv < 3 ? chars.map(alone) : MIX.charItems(chars, { lessons: C.lessons, done: S.done, words: wordsNow(), isNew, fills: px, plainItem: alone, shuffle });
  const pats = lv >= 5 && px ? MIX.patternItems({ lessons: C.lessons, done: S.done, pats: S.pats || {}, today: today(), shuffle }) : [];
  // Put it in order (course/DESIGN.md 句子排序): one sentence with word tiles (course.json lines[].w), not one of the reads
  const order = pats.length || !on('order') ? null : byDue(lines.filter(x => x.l.w && !reads.some(r => r.lid === x.lid && r.li === x.li)))[0];
  const friends = pats.length || !on('friends') ? null : friendsItem(dueSet);
  return { day: today(), chars, right: 0, max: 0, at: 0,
    items: [...asked.flatMap(x => isNew(x.c) ? [{ t: 'm', c: x.c }, x] : [x]), ...(order ? [{ t: 'o', lid: order.lid, li: order.li }] : []), ...(friends ? [friends] : []), ...pats, ...reads.map(x => ({ t: 'r', lid: x.lid, li: x.li }))] };
}
// Hear a word, pick it (from Level 3). Same rules as charQuestion: one answer, a wrong one shows the right word.
function wordQuestion(host, x, words, { star = true, onAnswer } = {}) {
  return new Promise(resolve => {
    const w = x.w, opts = shuffle([w, ...MIX.otherWords(words.find(o => o.w === w) || { w, py: '' }, words, c => (ALIKE[c] || [''])[0], shuffle)]);
    const say = () => speak(w); let locked = false;
    host.innerHTML = `<div class="duo qduo wq"><div class="duo-a q-look"><div class="qstar ${star ? '' : 'again'}" id="qstar">${star ? starRow(1, 1) : `<span class="again-tag">Try again</span>${starRow(0, 1)}`}</div>
        <button class="round huge listen" id="again" aria-label="Hear it again">${ICON.speaker}</button></div>
      <div class="duo-b"><div class="opts">${opts.map(o => `<button class="opt" data-o="${esc(o)}"><span class="zh">${esc(o)}</span></button>`).join('')}</div><p class="q-hint">Tap the word you hear</p></div></div>`;
    host.querySelector('#again').onclick = say;
    host.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      if (locked) return; locked = true; const ok = b.dataset.o === w; chime(ok); onAnswer?.(ok);
      b.classList.add(ok ? 'right' : 'wrong'); host.querySelector(`[data-o="${CSS.escape(w)}"]`).classList.add('right');
      if (ok && star) award(host.querySelectorAll('#qstar .stars .on'));
      if (!ok) { if (star) loseStar(host.querySelector('#qstar')); setTimeout(() => b.isConnected && say(), 350); }
      setTimeout(() => { if (b.isConnected) resolve(ok); }, ok ? (star ? 1400 : 800) : 2400);
    });
    say();
  });
}
function review(then, subArg) {
  then = then || 'home';
  const base = `#review/${then}`;
  let R = S.rv;
  if (!R || R.day !== today()) {
    R = S.rv = newReview();
    save();
  }
  const pool = quizPool();
  if (!R.items.length) { S.reviewDay = today(); save(); history.replaceState(history.state, '', '#' + then); return route(); }
  // Pages: each question, each sentence, then the finish page. Back = the page before.
  let k = subArg == null ? R.at : Math.max(0, Math.min(subArg, R.max));
  if (subArg !== k) history.replaceState(history.state, '', `${base}/${k}`);
  R.at = k; save();
  const ahead = () => { stopSound(); const n2 = k + 1; R.max = Math.max(R.max, n2); save(); go(`${base}/${n2}`); };
  const firsts = R.items.filter(x => !x.again), total = firsts.length;
  const pos = Math.min(total, R.items.slice(0, k + 1).filter(x => !x.again).length);
  const headR = () => stepHead(firsts.map((_, i) => i < pos - 1 ? 'done' : i === pos - 1 ? 'now' : ''), '', 'Daily review', `${pos}/${total}`, 'review');
  const toLesson = then.startsWith('lesson-');
  const it = R.items[k];
  if (!it) {                                                            // finish page
    S.reviewDay = today(); if (dayRec().lessons >= dayGoal()) streakDay();   // a review day: the review alone was today's goal (2026-12-26)
    save(); renderStats(); chime(true);
    view.innerHTML = todayBar() + `<div class="duo done-duo"><section class="card done"><div class="big pop">${R.right}/${R.chars.length}</div>
        <div class="collected">${R.chars.map(c => `<button data-c="${esc(c)}" aria-label="${esc(c)}">${tzg(c)}</button>`).join('')}</div></section>
      <div class="done-ops"><button class="btn wide big" id="rvGo" data-go="#${then}">${toLesson ? `${esc(lessonById[then.slice(7)]?.title || 'Lesson')} ${ICON.chev}` : 'Home'}</button></div></div>`;
    view.querySelectorAll('.collected button').forEach(b => b.onclick = () => speak(cueFor(b.dataset.c)));
    return nudge($('#rvGo'));
  }
  if (it.t === 'm') {                                                   // a character from a level that was skipped: meet it first
    const w = CHAR[it.c]?.cue || it.c, word = (w.split('，')[1] || '').replace(new RegExp(`的${it.c}$`), '');
    view.innerHTML = headR() + `<div class="duo"><section class="card meet-card"><div class="mc-big">${tzg(it.c, 'xl')}<small>${esc(charPy[it.c] || '')}</small></div>
        <p class="mc-cue"><span class="zh">${esc(word)}</span></p></section>
      <div class="done-ops"><button class="round huge listen" id="again" aria-label="Hear it again">${ICON.speaker}</button><button class="btn wide" id="nx">Next</button></div></div>`;
    const say = () => speak(cueFor(it.c));
    $('#again').onclick = say; $('#nx').onclick = () => { if (S.gapNew?.[it.c]) { delete S.gapNew[it.c]; learn(it.c); save(); } ahead(); };
    say().then(() => nudge($('#nx'))); return;
  }
  // the answer about a character (alone or in a word): its card moves; a wrong one is asked once more, alone, before the sentences
  const marked = ok => {
    if (it.ok != null) return;
    it.ok = ok;
    if (!it.again) { srsMark(it.c, ok); if (ok) R.right++; else R.items.splice(R.items.findIndex(x => x.t === 'r') < 0 ? R.items.length : R.items.findIndex(x => x.t === 'r'), 0, { t: 'c', c: it.c, dir: 'hear', again: true }); }
    save();
  };
  if (it.t === 'w') {
    view.innerHTML = headR() + '<div id="cq"></div>';
    wordQuestion($('#cq'), it, wordsNow(), { star: it.ok == null, onAnswer: marked }).then(ahead);
    return;
  }
  if (it.t === 'p' || it.t === 'g' || it.t === 's') {                    // a practice question of a finished lesson (docs/practice.js)
    const q = lessonById[it.lid]?.practice?.[it.k]; if (!q) return ahead();
    const note = () => {
        if (it.t === 'p') marked(!it.missed);
        else if (it.ok == null) { it.ok = !it.missed; (S.pats ||= {})[it.key] = MIX.markPattern(S.pats[it.key], it.ok, { lid: it.lid, ivl: IVL, grad: GRAD, never: NEVER, addDays, today: today(), now: now() }); save(); }
    };
    return PX.practicePage(view, q, { ...pxHelp, win: el => { if (it.won) return 0; it.won = true; save(); award(el); return FLY_MS; } },
      { head: headR(), lost: !!it.missed, miss: () => { it.missed = true; save(); }, right: note, next: () => { note(); ahead(); } });
  }
  if (it.t === 'c') {
    view.innerHTML = headR() + '<div id="cq"></div>';
    charQuestion($('#cq'), it.c, it.dir, pool, { star: !it.again && it.ok == null, onAnswer: marked }).then(ok => {
      const ws = ok && on('also') ? wordsWith(it.c) : [];
      if (!ws.length) return ahead();
      $('#cq').insertAdjacentHTML('beforeend', `<div class="also pop"><small>${esc(it.c)} is also in</small>${ws.map(w => `<button class="pill" data-w="${esc(w)}"><span class="zh">${esc(w)}</span></button>`).join('')}<button class="btn" id="alsoNx" hidden>Next</button></div>`);
      const box = $('#cq'); let wait = setTimeout(() => { if (box.isConnected) ahead(); }, 2600);
      $('#cq').querySelectorAll('.also [data-w]').forEach(b => b.onclick = () => { clearTimeout(wait); $('#alsoNx').hidden = false; speak(b.dataset.w); });
      $('#alsoNx').onclick = ahead;
    });
    return;
  }
  if (it.t === 'o') return orderPage(it, headR, ahead);
  if (it.t === 'f') return friendsPage(it, headR, ahead);
  // Cold read: read it yourself first (mic), and only then may you hear it.
  const ln = lessonById[it.lid]?.lines[it.li]; if (!ln) return ahead();
  view.innerHTML = headR() + `<section class="card shadow-card cold solo">
      <div class="sc-l"><div class="lineno">${who(ln.s, 'inline')}<button class="tog" id="pyH" aria-pressed="false" aria-label="Show pinyin">pīn</button></div>
      <div id="txt" class="hidepy">${zhHtml(ln.tokens)}</div>
      <div class="score" id="sc"></div></div></section>
    ${recDock({ hearWhy: it.read ? '' : 'Read it yourself first', next: !!it.read || skipRec(), hint: 'Read it on your own' })}`;
  let helped = false;
  $('#pyH').onclick = e => { helped = true; $('#txt').classList.remove('hidepy'); e.currentTarget.setAttribute('aria-pressed', 'true'); };
  $('#say').onclick = () => { if (!$('#say').classList.contains('locked')) speakLineHL(ln, $('#txt')); };
  $('#nx').onclick = () => { if (recording) recording.stop(); ahead(); };
  $('#mic').onclick = async () => {
    const r = await listenOnce({ mic: $('#mic'), hint: { set textContent(t) { if (/blocked|No microphone|could not|failed/.test(t)) toast(t); } }, pg: $('#pg'), maxSecs: 3 + ln.tokens.length * 0.6, prompt: '' });
    if (!r) { nudge($('#mic')); return; }
    keepTake(r.take); if (!it.read) { it.read = true; save(); }
    const res = score(ln.tokens, r.text);
    $('#txt').innerHTML = zhHtml(ln.tokens, res.marks); $('#txt').classList.remove('hidepy');
    $('#sc').innerHTML = `<span class="pop">${starRow(res.stars)}</span>`;
    chime(res.stars >= 2);
    if (!it.scored && res.stars && !helped) { it.scored = true; save(); const won = [...$('#sc').querySelectorAll('.stars .on')]; setTimeout(() => award(won), 450); }
    // A word marked wrong here does not send its characters back to box 1: the checker mishears a few in a hundred. Only the questions about one character do (2026-12-26).
    unlock($('#say'));
    setTimeout(() => speakLineHL(ln, $('#txt')).then(() => { if ($('#nx')) { showNext(); nudge($('#nx')); } }), 700);
  };
  nudge($('#mic'));
}

/* ---------- character collection ---------- */
function chars() {
  const lit = new Set(S.learned);
  view.innerHTML = `<h1>All characters <small class="count">${lit.size}/${C.chars.length}</small></h1>
    ${C.units.map(u => `<h2>Unit ${u.n}</h2>${bookHtml(u.chars, lit)}`).join('')}`;
  bindBook();
}
const bookHtml = (cs, lit) => `<div class="book">${cs.map(c => `<button class="${lit.has(c) ? '' : 'off'}" data-c="${esc(c)}" aria-label="${esc(c)}">${tzg(c)}<small class="py">${esc(charPy[c] || '')}</small></button>`).join('')}</div>`;
function bindBook() {
  view.querySelectorAll('.book button').forEach(b => b.onclick = () => { speak(cueFor(b.dataset.c)); b.classList.remove('say'); void b.offsetWidth; b.classList.add('say'); });
}

// One unit of the learning planet (#unit/3, course/DESIGN.md 学习星球, 2026-12-26): only what the child has learned there,
// the characters (tap to hear) and the finished lessons (tap to do one again).
const unitLearned = u => u.chars.filter(c => S.learned.includes(c));
const unitDone = u => C.lessons.filter(L => L.unit === u.n && S.done[L.id]);
function unitPage(n) {
  const u = C.units.find(x => x.n === n), cs = u ? unitLearned(u) : [], ls = u ? unitDone(u) : [];
  if (!cs.length && !ls.length) { history.replaceState(history.state, '', '#progress'); return progress(); }
  view.innerHTML = `<h1>Unit ${u.n} <small class="count">${cs.length} character${cs.length === 1 ? '' : 's'}</small></h1>
    ${cs.length ? bookHtml(cs, new Set(cs)) : ''}
    ${ls.length ? `<h2 class="again-h">Do a lesson again</h2><div class="again-ls">${ls.map(L => `<button class="lesson" data-go="#lesson-${L.id}">
      <span class="t"><b>${esc(L.title)}</b><small>${esc(L.en)}</small></span>${starRow(S.done[L.id].stars || 0)}</button>`).join('')}</div>` : ''}`;
  bindBook();
}

/* ---------- parent report: data for adults ---------- */
// characters most likely to be forgotten: missed in review two times or more and not yet right again, or overdue by 3+ days
function atRisk() {
  const t = today(), late = c => S.srs[c] && S.srs[c].due < t ? (Date.parse(t) - Date.parse(S.srs[c].due)) / 864e5 : 0;
  return S.learned.filter(c => ((S.misses[c] || 0) >= 2 && (S.srs[c]?.box || 1) <= 1) || late(c) >= 3)
    .sort((a, b) => (S.misses[b] || 0) - (S.misses[a] || 0) || late(b) - late(a)).slice(0, 24);
}
function parent() {
  const days = [...Array(7)].map((_, i) => new Date(now() - (6 - i) * 864e5).toLocaleDateString('en-CA'));
  const recs = days.map(d => S.days[d] || { lessons: 0, secs: 0, scores: [] });
  const maxS = Math.max(60, ...recs.map(r => r.secs));
  const allScores = recs.flatMap(r => r.scores);
  const avg = allScores.length ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length) : '–';
  const mins = Math.round(recs.reduce((a, r) => a + r.secs, 0) / 60);
  const doneL = C.lessons.filter(L => S.done[L.id]);
  const weekL = doneL.filter(L => new Date(S.done[L.id].ts).toLocaleDateString('en-CA') >= days[0]);
  const weekC = S.learned.filter(c => S.learnedOn[c] >= days[0]);
  const since = (all, week) => `<p class="since"><b>Since the beginning</b><span>${all}</span></p><p class="since"><b>Last 7 days</b><span>${week}</span></p>`;
  const topicRows = Object.values(topicById).filter(L => S.tdone?.[L.id]).map(L => { const r = S.tdone[L.id]; return `<tr><td>${esc(L.title)}</td><td>${starRow(r.stars)}</td><td>${r.shadow}%</td><td>${new Date(r.ts).toLocaleDateString()}</td></tr>`; }).join('');
  view.innerHTML = `<h1>Learning report</h1>${CLOUD_LINKED() ? '' : `<button class="micbar acc-nudge" data-go="#family/account">${ICON.user}<span>Progress is saved on this device only. <b>Create a free parent account</b> to keep it safe.</span>${ICON.chev}</button>`}<p class="sub">Last 7 days${CLOUD_LINKED() ? '' : ' on this device'}.</p>
    <div class="kpis"><div><b>${recs.reduce((a, r) => a + r.lessons, 0)}</b><small>lessons</small></div><div><b>${mins}</b><small>minutes</small></div><div><b>${avg}${avg === '–' ? '' : '%'}</b><small>avg shadowing</small></div><div><b>${S.streak.n}</b><small>day streak (best ${S.streak.best || S.streak.n})</small></div></div>
    <h2>Learning time</h2><section class="card"><div class="bars">${recs.map((r, i) => `<div class="bar"><span>${new Date(days[i] + 'T12:00').toLocaleDateString('en', { weekday: 'short' })}${i === 6 ? ' (Today)' : ''}</span><div><i style="width:${(r.secs / maxS * 100).toFixed(0)}%"></i></div><span>${r.lessons} · ${Math.round(r.secs / 60)} min</span></div>`).join('')}</div></section>
    ${S.placement?.v === 2 ? `<h2>Level test</h2><p class="sub">${S.placement.level > S.placement.top ? `L${S.placement.top} or above` : `Start at level L${S.placement.level}`} · ${new Date(S.placement.ts).toLocaleDateString()}${S.gapRun?.unknown.length ? ` · ${S.gapRun.unknown.length} characters of earlier levels to learn` : ''}</p>` : ''}
    <h2>Characters</h2>${since(`${S.learned.length} of ${C.chars.length} collected`, `${weekC.length} collected`)}${weekC.length ? `<p class="weak">${esc(weekC.join(''))}</p>` : ''}
    ${(r => r.length ? `<h2>Characters to practise</h2><p class="sub">Missed in review or not reviewed in time. Tap one to hear it; the daily review brings them back.</p><section class="card"><div class="collected">${r.map(c => `<button data-c="${esc(c)}" aria-label="${esc(c)}">${tzg(c)}</button>`).join('')}</div></section>` : '')(atRisk())}
    ${topicRows ? `<h2>Topics</h2><section class="card"><table class="rep"><thead><tr><th>Text</th><th>Stars</th><th>Shadowing</th><th>Last</th></tr></thead><tbody>${topicRows}</tbody></table></section>` : ''}
    <h2>Lessons learned</h2>${since(`${doneL.length} ${doneL.length === 1 ? 'lesson' : 'lessons'}`, `${weekL.length} ${weekL.length === 1 ? 'lesson' : 'lessons'}`)}
    ${weekL.length ? `<section class="card"><table class="rep"><thead><tr><th>Lesson</th><th>Stars</th><th>Shadowing</th><th>Character check</th><th>Last</th></tr></thead><tbody>
      ${weekL.map(L => { const r = S.done[L.id]; return `<tr><td>${esc(L.id)} ${esc(L.title)}</td><td>${starRow(r.stars)}</td><td>${r.shadow ?? '–'}${r.shadow == null ? '' : '%'}</td><td>${r.check ?? '–'}${r.check == null ? '' : '%'}</td><td>${new Date(r.ts).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' })}</td></tr>`; }).join('')}
      </tbody></table></section>` : ''}
    <p class="note">Audio is never uploaded.</p>`;
  view.querySelectorAll('.collected button').forEach(b => b.onclick = () => speak(cueFor(b.dataset.c)));
}

/* ---------- Use as an APP: add to the home screen (last row of Settings; phones only, hidden when the app was opened from its icon).
   Android Chrome: the browser's own install box. iPhone/iPad: no install API, so the taps are described. Steps with pictures, per browser: install-guide.js. ---------- */
const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const IS_PHONE = IS_IOS || /Android/i.test(navigator.userAgent);
// Android: the app is a downloadable APK (a Trusted Web Activity wrapping this site, made with PWABuilder, 2026-12-25), because
// "Add to Home screen" fails on some phones (Xiaomi). Until the APK is on the release page (APK_READY), Android keeps the old way.
// The app opens this site in Chrome, so it shares this browser's storage; it says so with an android-app:// referrer.
const IS_ANDROID = /Android/i.test(navigator.userAgent);
const APK_READY = false;
const APK_URL = 'https://github.com/changertu/changertu.github.io/releases/latest/download/LongEars.apk';
try { if (document.referrer.startsWith('android-app://')) sessionStorage.setItem('sc.inApk', '1'); } catch (e) { /* storage blocked */ }
const IN_APK = () => { try { return sessionStorage.getItem('sc.inApk') === '1'; } catch (e) { return false; } };
const USE_APK = () => IS_ANDROID && APK_READY;
const APK_STEPS = () => `<ol class="apk-steps">
  <li><a class="btn apk-dl" id="apkDl" href="${APK_URL}" download>Download the Android app</a></li>
  <li>When the phone asks, allow <b>Chrome</b> to install apps (<b>Install unknown apps → Allow</b>), then tap <b>Install</b>. If it warns that the app comes from outside the store, or (phones bought in China) that <b>ICP registration info</b> can’t be found, tap <b>Install</b> anyway.</li>
  <li>Open <b>长耳兔跟读</b> from the app list or the home screen.</li></ol>`;
const FROM_ICON = () => IN_APK() || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; document.dispatchEvent(new Event('sc-installable')); });
addEventListener('appinstalled', () => { installEvt = null; S.homeInstalled = true; save(); document.dispatchEvent(new Event('sc-installed')); });
// what adding it gets you; said before the steps
const homeResult = () => `Add 长耳兔跟读 (LongEars) to the home screen and open it from its icon: it starts full screen, like an app.${IS_IOS ? ' (Stars and progress from the browser don’t move over, so add it before your child starts.)' : ''}`;
// Added, but no icon to be seen (2026-12-25): where to look, and the phone setting that blocks it.
const NO_ICON = () => `<details class="noicon"><summary>Can’t find the icon?</summary><ul>
  <li>It may take a minute to appear.</li>
  <li>Look in the list of all apps (swipe up on the home screen), or search for <b>长耳兔跟读</b>.</li>
  <li>Xiaomi, Redmi and POCO phones: open <b>Settings → Apps → Chrome → Other permissions</b>, turn on <b>Home screen shortcuts</b>, then add it again: Chrome menu <b>⋮ → Add to home screen</b>.</li>
</ul></details>`;
const homeSteps = () => (installEvt && !IS_IOS ? '<p>Tap <b>Add</b>, or use the browser menu:</p>' : '')
  + stepsHtml({ ua: navigator.userAgent, ios: IS_IOS, ipad: /iPad|Macintosh/.test(navigator.userAgent) });
// Once per device: the first time the parents' page opens on a phone (not from the icon), show the same steps
// as a pop-up. After it is closed, the steps live only in Settings.
function homeTip() {
  if (!IS_PHONE || FROM_ICON() || S.homeInstalled || S.homeTipShown || $('.sheet-wrap')) return;
  S.homeTipShown = true; save();
  const w = document.createElement('div'); w.className = 'sheet-wrap';
  w.innerHTML = `<div class="sheet home-tip" role="dialog" aria-modal="true" aria-labelledby="htT"><h2 id="htT">Use as an APP</h2>
    <p class="sub" id="htWhy"></p><div id="htHow"></div>
    <p class="sub">You can find this again in <b>Settings</b>.</p>
    <div class="row"><button class="btn ghost" id="htClose">Close</button></div></div>`;
  document.body.appendChild(w);
  const draw = () => {
    if (!w.isConnected) return;
    w.querySelector('#htHow').innerHTML = S.homeInstalled ? '<span class="mstat ok">Added. Open it from the home screen from now on.</span>' : homeSteps();
    w.querySelector('#htWhy').hidden = !!S.homeInstalled; w.querySelector('#htWhy').textContent = homeResult();
    const row = w.querySelector('.row');
    row.querySelector('#htAdd')?.remove();
    if (!S.homeInstalled && installEvt && !IS_IOS) {
      row.insertAdjacentHTML('beforeend', '<button class="btn" id="htAdd">Add</button>');
      row.querySelector('#htAdd').onclick = async () => { const ev = installEvt; installEvt = null; ev.prompt(); const { outcome } = await ev.userChoice.catch(() => ({})); if (outcome === 'accepted') { S.homeInstalled = true; save(); } draw(); };
    }
  };
  draw();
  w.querySelector('#htClose').onclick = () => w.remove();
  document.addEventListener('sc-installable', draw);
  document.addEventListener('sc-installed', draw);
}
function homeRow(row, bare = false) {                      // bare: in the set-up, where the page's title already says it
  const draw = () => {
    if (!row.isConnected) return;
    if (USE_APK()) {
      row.innerHTML = FROM_ICON() ? '<span><b>Android app</b><br><span class="sub"><span class="mstat ok">You are using the app.</span></span></span>'
        : `<span><b>Android app</b><br><span class="sub">Install the app: it opens full screen with its own icon, and keeps the progress from this browser.</span>${APK_STEPS()}</span>`;
      return;
    }
    row.innerHTML = `<span>${bare ? '' : '<b>Use as an APP</b><br>'}<span class="sub">${S.homeInstalled ? `<span class="mstat ok">Added. Open it from the home screen from now on.</span>${FROM_ICON() ? '' : NO_ICON()}` : bare ? 'It opens full screen from its own icon, like an app.' : homeResult()}</span></span>`
      + (!S.homeInstalled && installEvt && !IS_IOS ? '<button class="pill" id="homeAdd">Add</button>' : '')
      + (S.homeInstalled ? '' : `<div class="ig-row">${homeSteps()}</div>`);
    const add = row.querySelector('#homeAdd');
    if (add) add.onclick = async () => { const ev = installEvt; installEvt = null; ev.prompt(); const { outcome } = await ev.userChoice.catch(() => ({})); if (outcome === 'accepted') { S.homeInstalled = true; save(); } draw(); };
  };
  draw();
  document.addEventListener('sc-installable', draw);
  document.addEventListener('sc-installed', draw);
}

/* ---------- settings ---------- */
const field = (name, sub, ctl) => `<div class="field"><span><b>${name}</b>${sub ? `<br><span class="sub">${sub}</span>` : ''}</span>${ctl}</div>`;
const switchRow = (k, name, sub) => field(name, sub, `<button class="switch" data-set="${k}" role="switch" aria-checked="${!!S.settings[k]}" aria-label="${name}"></button>`);
function bindSwitches() {
  view.querySelectorAll('[data-set]').forEach(b => b.onclick = () => { const k = b.dataset.set; S.settings[k] = k === 'pyFade' ? S.settings[k] === false : !S.settings[k]; save(); setPy(); b.setAttribute('aria-checked', S.settings[k]); fade(); });
  // With Show pinyin off there is no pinyin to hide: this switch is grey and can't be tapped (its choice is kept)
  const fade = () => view.querySelectorAll('[data-set="pyFade"]').forEach(b => { b.setAttribute('aria-checked', S.settings.pyFade !== false); b.disabled = !S.settings.pinyin; b.closest('.field').classList.toggle('off', b.disabled); });
  fade();
}
function settings() {
  view.innerHTML = `<h1>Settings</h1>
    <section class="card">
      ${field('Daily goal', 'Lessons per day. 2 is best: lessons are short, with 4–5 new characters each. More lessons also mean a longer review.', `<select id="goal">${[1, 2, 3, 4].map(n => `<option ${n === S.settings.goal ? 'selected' : ''}>${n}</option>`).join('')}</select>`)}
      ${on('review') ? switchRow('review', 'Daily review', 'Turn off to skip reviewing old characters') : ''}
      ${switchRow('pinyin', 'Show pinyin')}
      ${!on('pyFade') ? '' : switchRow('pyFade', 'Hide pinyin of known characters', 'Known characters (right in two reviews) show no pinyin. Tap a sentence to see it.')}
      ${switchRow('meaning', 'Show English meaning')}
      ${on('writing') ? switchRow('strokes', 'Practise writing', 'Watch, then write new characters, stroke by stroke') : ''}
      ${field('Reset progress', 'Delete ALL learning record and start from zero', '<button class="pill" id="reset">Reset</button>')}
      ${IS_PHONE && !FROM_ICON() ? '<div class="field" id="homeRow"></div>' : ''}
    </section>`;
  if ($('#homeRow')) homeRow($('#homeRow'));
  bindSwitches();
  $('#goal').onchange = e => { S.settings.goal = +e.target.value; save(); };
  $('#reset').onclick = resetAsk;
}
// Reset: a grown-up's question first (2026-12-25): a three-digit number, to be tapped in formal numerals (305 → 叁零伍).
// Right: the Reset button wakes up. Wrong: a new number.
const FORMAL = [...'零壹贰叁肆伍陆柒捌玖'];
function resetAsk() {
  const w = document.createElement('div'); w.className = 'sheet-wrap';
  w.innerHTML = `<form class="sheet reset-ask" role="dialog" aria-modal="true" aria-labelledby="rsT"><h2 id="rsT">Reset progress</h2>
    <p>This deletes ALL learning record${CLOUD_LINKED() ? ', also in the parent account' : ''}. It can’t be undone. To go on, tap this number in Chinese formal numerals:</p>
    <div class="rs-num"><b id="rsQ"></b><span class="rs-slots" id="rsA" role="status" aria-label="Your answer"></span></div>
    <div class="rs-pad">${FORMAL.map((c, i) => `<button type="button" class="zh" data-n="${i}">${c}</button>`).join('')}</div>
    <p class="status" id="rsS" role="alert"></p>
    <div class="row"><button type="button" class="btn ghost" id="rsNo">Cancel</button><button class="btn" id="rsGo" disabled>Reset</button></div></form>`;
  document.body.appendChild(w);
  const q = s => w.querySelector(s); let n = '', got = '', passed = false, wait = false;
  const draw = () => { q('#rsQ').textContent = n; q('#rsA').innerHTML = [0, 1, 2].map(i => `<i class="zh">${got[i] ? FORMAL[+got[i]] : ''}</i>`).join(''); };
  const ask = () => { const old = n; do n = shuffle([...'0123456789']).slice(0, 3).join(''); while (n[0] === '0' || n === old); got = ''; draw(); q('.rs-pad').append(...shuffle([...q('.rs-pad').children])); };   // the numerals in a new order each time: no counting along
  ask();
  w.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
    if (passed || wait) return;
    got += b.dataset.n; q('#rsS').textContent = ''; draw(); if (got.length < 3) return;
    if (got === n) { passed = true; q('#rsA').classList.add('ok'); w.querySelectorAll('[data-n]').forEach(x => { x.disabled = true; }); q('#rsGo').disabled = false; return q('#rsGo').focus(); }
    wait = true; q('#rsA').classList.add('no'); q('#rsS').textContent = 'Not right. Try this one.';
    setTimeout(() => { wait = false; q('#rsA').classList.remove('no'); ask(); }, 900);
  });
  q('#rsNo').onclick = () => w.remove();
  q('form').onsubmit = e => {
    e.preventDefault(); if (!passed) return;
    const { homeTipShown, homeInstalled, onb, stats } = S;                // about this device (and what the account added to the usage totals), not the learning record
    S = Object.assign(blank(), { homeTipShown, homeInstalled, onb, stats }); useShared(); save();   // with an account, the reset goes there too
    w.remove(); renderStats(); setPy(); toast('Progress cleared'); family('settings');
  };
}
// Admin → Settings (#admin-settings): for everyone. Save writes docs/data/app-settings.json; devices read it when the app opens.
// Admin → Usage (#admin-usage, course/DESIGN.md 使用统计): anonymous totals from parent accounts only, never who.
async function adminUsage() {
  view.innerHTML = `<p class="kicker">Admin</p><h1>Usage</h1><div id="us"><p class="sub">Loading…</p></div>`;
  const box = $('#us'), note = '<p class="sub">Counted from parent accounts only: children in test mode are not in these numbers. No one can be told apart here.</p>';
  let r;
  try { const m = await cloud(); r = await m.usage(); }
  catch (e) {
    box.innerHTML = `<section class="card">${e.code === 'admin-signed-out' ? '<p>Sign in with the admin user name and password to see the totals.</p><a class="btn wide" href="#admin">Sign in</a>'
      : `<p>Could not load the totals: ${esc(e.code === 'permission-denied' ? 'publish the latest security rules (firebase/firestore.rules) in the Firebase console first.' : e.message)}</p>`}</section>`;
    return;
  }
  const D = r.docs, n = id => D[id]?.n || 0, acc = n('accounts');
  const days = [...Array(14)].map((_, i) => new Date(Date.now() - (13 - i) * 864e5).toLocaleDateString('en-CA'));
  const act = days.map(d => D[`day-${d}`]?.active || 0), maxA = Math.max(1, ...act);
  const week = act.slice(-7).reduce((a, b) => a + b, 0);
  const bar = (v, max) => `<span class="us-bar"><i style="width:${Math.round(v / Math.max(1, max) * 100)}%"></i></span>`;
  const levels = [...new Set(C.lessons.map(L => L.level))];
  const lrow = L => `<tr><td>${esc(L.id)}</td><td class="zh">${esc(L.title)}</td><td>${bar(n(`lesson-${L.id}`), acc)}</td><td>${n(`lesson-${L.id}`)}</td></tr>`;
  const topics = Object.values(topicById);
  box.innerHTML = `${note}<div class="kpis"><div><b>${acc}</b><small>parent accounts</small></div><div><b>${act.at(-1)}</b><small>learned today</small></div><div><b>${Math.round(week / 7 * 10) / 10}</b><small>accounts a day on average, last 7 days</small></div></div>
    <h2>Accounts that learned each day</h2><section class="card"><div class="bars">${days.map((d, i) => `<div class="bar"><span>${new Date(d + 'T12:00').toLocaleDateString('en', { month: 'short', day: 'numeric' })}</span>${bar(act[i], maxA)}<span>${act[i]}</span></div>`).join('')}</div></section>
    <h2>Lessons: accounts that finished each one</h2>
    ${levels.map(lv => `<h3>L${lv}</h3><section class="card"><table class="rep us-t"><tbody>${C.lessons.filter(L => L.level === lv).map(lrow).join('')}</tbody></table></section>`).join('')}
    ${topics.length ? `<h2>Topic lessons</h2><section class="card"><table class="rep us-t"><tbody>${topics.map(L => `<tr><td class="zh">${esc(L.title)}</td><td>${bar(n(`topic-${L.id}`), acc)}</td><td>${n(`topic-${L.id}`)}</td></tr>`).join('')}</tbody></table></section>` : ''}`;
}
// Admin → Accounts (#admin-accounts, course/DESIGN.md 账号名单, 2026-12-25): the parent accounts, real or test. Never a child's name or record.
async function adminAccounts() {
  view.innerHTML = `<p class="kicker">Admin</p><h1>Accounts</h1><div id="ac"><p class="sub">Loading…</p></div>`;
  const box = $('#ac'), CONSOLE = 'https://console.firebase.google.com/project/changertu';
  let m, list, uid = '';
  try { m = await cloud(); uid = await m.adminUid?.() || ''; list = await m.accounts(); }
  catch (e) {
    box.innerHTML = `<section class="card">${e.code === 'admin-signed-out' ? '<p>Sign in with the admin user name and password to see the accounts.</p><a class="btn wide" href="#admin">Sign in</a>'
      : `<p>Could not load the accounts: ${e.code === 'permission-denied' ? `publish the latest security rules (firebase/firestore.rules) in the <a href="${CONSOLE}/firestore/rules" target="_blank" rel="noopener">Firebase console</a> first.` : esc(e.message)}</p>`}</section>`;
    return;
  }
  const day = t => t ? new Date(t).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '–';
  let show = 'all';
  const draw = () => {
    if (!view.contains(box)) return;
    const nT = list.filter(a => a.test).length, rows = list.filter(a => show === 'all' || a.test === (show === 'test'));
    box.innerHTML = `<div class="tabs ac-f">${[['all', 'All', list.length], ['real', 'Real', list.length - nT], ['test', 'Test', nT]].map(([k, t, n]) => `<button class="pill" data-show="${k}" aria-pressed="${k === show}">${t} ${n}</button>`).join('')}</div>
      <section class="card ac-list">${rows.map(a => `<div class="ac-row" data-uid="${esc(a.uid)}"><div><b>${esc(a.email)}</b><span class="sub">Created ${day(a.created)}<br>Last used ${day(a.seen)}</span></div>
        <select class="ac-k ${a.test ? 'test' : ''}" aria-label="Kind of account: ${esc(a.email)}"><option value="real" ${a.test ? '' : 'selected'}>Real</option><option value="test" ${a.test ? 'selected' : ''}>Test</option></select>
        <button class="iconx" data-off aria-label="Take ${esc(a.email)} off this list">✕</button></div>`).join('') || '<p class="sub">None yet.</p>'}</section>
      <p class="status" id="acS" role="status"></p>
      ${uid ? `<p class="sub">Admin id for the security rules: <b style="user-select:all;overflow-wrap:anywhere">${esc(uid)}</b></p>` : ''}
      <p class="sub">An account appears here after it has been used once since 25 December 2026. All accounts, also the older ones: <a href="${CONSOLE}/authentication/users" target="_blank" rel="noopener">Firebase console</a>. “Last used” is noted once a day. Accounts made in test mode are Test by themselves.</p>`;
    box.querySelectorAll('[data-show]').forEach(b => b.onclick = () => { show = b.dataset.show; draw(); });
    box.querySelectorAll('.ac-row').forEach(r => {
      const a = list.find(x => x.uid === r.dataset.uid);
      r.querySelector('select').onchange = async e => {
        const test = e.target.value === 'test'; e.target.disabled = true;
        try { await m.markAccount(a.uid, test); a.test = test; draw(); toast('Saved'); }
        catch (err) { draw(); const s = $('#acS'); if (s) s.textContent = 'Saving failed: ' + m.message(err); }
      };
      r.querySelector('[data-off]').onclick = () => accSheet('Take it off this list?', `<b>${esc(a.email)}</b> is only taken off this list. The account itself is not deleted, and comes back here the next time it is used. Do this after you have deleted it in the Firebase console.`, 'Take off', null, async st => {
        try { await m.unlistAccount(a.uid); list = list.filter(x => x !== a); draw(); return true; } catch (err) { st.textContent = m.message(err); return false; }
      });
    });
  };
  draw();
}
// #try (admin): play the practice questions of any lesson as a child would, drafts too, straight from the saved plan. Nothing is
// recorded and no stars are earned. Course plan → Exercises → Try them opens one lesson.
let tryPlan = null;
// Admin → Read it yourself: the texts of course/self_read.json as a child will see them. Nothing is recorded.
async function selfReadTry(unit, k) {
  const h0 = location.hash, v = new URL(import.meta.url).search;
  const [m, D] = await Promise.all([import('./self-read.js' + v), fetch('data/self-read.json', { cache: 'no-cache' }).then(r => r.json())]);
  if (location.hash !== h0) return;
  const t = D.texts.find(x => x.unit === +unit);
  if (!t) {
    view.innerHTML = `<p class="kicker">Admin</p><h1>Read it yourself</h1><p class="sub">One text a unit from Level 3, only characters already learned, no pinyin, no sound. Children do not see these yet. Nothing is recorded.</p>
      <section class="card acc-list">${D.texts.map(x => `<button class="acc-item" data-go="#self-read/${x.unit}/0"><span>Unit ${x.unit}</span><b class="zh">${esc(x.title)}</b></button>`).join('')}</section>`;
    return;
  }
  m.selfReadPage(view, t, { esc, starRow, loseStar, chime, shuffle }, { k: Math.min(+k || 0, t.qs.length), head: `<p class="kicker px-try">Try · Unit ${t.unit}${+k ? ` · ${+k}/${t.qs.length}` : ''}</p>`,
    go: n => go(`#self-read/${t.unit}/${n}`), end: () => go('#self-read') });
}
async function tryPage(id, k) {
  if (!id) tryPlan = null;                                                  // the list always shows the newest
  if (!tryPlan) {
    view.innerHTML = '<p class="sub">Loading…</p>'; const h0 = location.hash;
    tryPlan = await ADM.loadPlan().then(r => r.plan).catch(() => fetch('data/plan.json', { cache: 'no-cache' }).then(r => r.json()));
    if (location.hash !== h0) return;
  }
  const L = id && tryPlan.lessons.find(x => x.id === id), Q = L ? PX.itemsOf(L.exercises) : [];
  if (!Q.length) {
    const Ls = tryPlan.lessons.map(x => [x, PX.itemsOf(x.exercises).length, PX.itemsOf(x.text?.published?.snap?.exercises).length]).filter(r => r[1]);
    view.innerHTML = `<p class="kicker">Admin</p><h1>Try the practice</h1><p class="sub">The questions as a child sees them. Nothing is recorded.</p>
      ${[...new Set(Ls.map(r => r[0].level))].map(lv => `<h2>L${lv}</h2><section class="card acc-list">${Ls.filter(r => r[0].level === lv).map(([x, n, live]) => `<button class="acc-item" data-go="#try/${x.id}/0"><span>${x.id} <span class="zh">${esc(x.text.title)}</span></span><small>${n} question${n > 1 ? 's' : ''}${live ? '' : ' · draft'}</small>${ICON.chev}</button>`).join('')}</section>`).join('') || '<p>No questions yet.</p>'}`;
    return;
  }
  k = Math.min(+k || 0, Q.length - 1);
  PX.practicePage(view, Q[k], { ...pxHelp, win: () => 0 }, { head: `<p class="kicker px-try">Try · ${esc(L.id)} <span>${esc(L.text.title)}</span> · ${k + 1}/${Q.length}</p>`,
    miss: () => {}, next: () => go(k + 1 < Q.length ? `#try/${L.id}/${k + 1}` : '#try') });
}
function adminSettings() {
  const v = { rate: S.settings.rate, features: Object.fromEntries(FEATURES.map(([k]) => [k, on(k)])) };
  view.innerHTML = `<p class="kicker">Admin</p><h1>Settings</h1><p class="sub" style="margin-bottom:12px">For everyone who uses the app.</p>
    <section class="card">
      ${field('Voice speed', '', `<select id="rate" aria-label="Voice speed"><option value="0.65" ${v.rate < 0.7 ? 'selected' : ''}>Slow</option><option value="0.8" ${v.rate >= 0.7 && v.rate < 0.9 ? 'selected' : ''}>Normal</option><option value="1" ${v.rate >= 0.9 ? 'selected' : ''}>Natural</option></select>`)}
    </section>
    <h2>Test mode</h2><p class="sub">Only for this browser on this device. It works at once, without Save.</p>
    <section class="card">${field('Test mode', TEST ? 'On. The TEST tab at the left edge of every page has Next day, Reset and Leave.' : 'Go through the whole app from the first page with an empty record; recordings can be skipped. Your real progress is kept and comes back when you turn it off.', `<button class="switch" id="tmS" role="switch" aria-checked="${TEST}" aria-label="Test mode"></button>`)}</section>
    <p class="sub" style="margin-top:12px"><a href="#admin/key">Replace the GitHub key</a> (when it expires)</p>
    <h2>Features</h2><p class="sub">Turn a feature off for everyone. Parents then don’t see its switch either.</p>
    <section class="card">${FEATURES.map(([k, name, sub]) => field(name, sub, `<button class="switch" data-feat="${k}" role="switch" aria-checked="${v.features[k]}" aria-label="${name}"></button>`)).join('')}</section>
    <p class="status" id="asS" role="status"></p><button class="btn wide" id="asSave" disabled>Save</button>`;
  view.querySelectorAll('[data-feat]').forEach(b => b.onclick = () => { const k = b.dataset.feat; v.features[k] = !v.features[k]; b.setAttribute('aria-checked', v.features[k]); changed(); });
  const changed = () => { $('#asSave').disabled = false; $('#asS').textContent = 'Not saved yet.'; };
  $('#tmS').onclick = () => TEST ? testAsk(false) : (TM.begin(), restart());
  $('#rate').onchange = e => { v.rate = +e.target.value; speak('你好', v.rate); changed(); };
  $('#asSave').onclick = async e => {
    const b = e.currentTarget, st = $('#asS'), sent = { ...v, features: Object.fromEntries(Object.entries(v.features).filter(([, x]) => !x)) }; b.disabled = true;   // only the ones turned off st.textContent = 'Saving…';
    try { await ADM.saveAppSettings(sent); SHARED = sent; useShared(); save(); st.textContent = 'Saved. Everyone gets it the next time they open the app (after about 1 minute).'; }
    catch (err) { st.textContent = 'Saving failed: ' + err.message; b.disabled = false; }
  };
}


/* ---------- test mode (course/DESIGN.md 测试模式, 2026-12-25): the TEST tab on every page ---------- */
function restart() { frozen = true; history.replaceState(null, '', '#home'); location.reload(); }
// Reset (again = true: a new round from zero) or leave. Signed in to a test account: it is deleted too, online record included
// (Firebase wants the password for that), or kept if the tester says so.
function testAsk(again) {
  const acc = CLOUD_LINKED(), w = document.createElement('div'); w.className = 'sheet-wrap';
  w.innerHTML = `<form class="sheet reset-ask" role="dialog" aria-modal="true" aria-labelledby="tmT"><h2 id="tmT">${again ? 'Start a new test from zero?' : 'Leave test mode?'}</h2>
    <p>The test record on this device is deleted. ${again ? 'The app opens on the welcome page again.' : 'Your real progress comes back.'}</p>
    ${acc ? `<p>The test account <b id="tmE"></b> is deleted from the database too. Enter its password:</p><input id="tmP" type="password" autocomplete="off" aria-label="Password of the test account">` : ''}
    <p class="status" id="tmM" role="alert"></p>
    <div class="row"><button type="button" class="btn ghost" id="tmNo">Cancel</button><button class="btn" id="tmGo">${again ? 'Reset' : 'Leave'}</button></div>
    ${acc ? `<button type="button" class="linkbtn" id="tmKeep">${again ? 'Reset' : 'Leave'}, but keep the account online</button>` : ''}</form>`;
  document.body.appendChild(w);
  const q = s => w.querySelector(s), st = q('#tmM');
  if (acc) { try { q('#tmE').textContent = JSON.parse(localStorage.getItem(CLOUD_KEY)).email || ''; } catch (e) { /* no name */ } q('#tmP').focus(); }
  const finish = () => { frozen = true; again ? TM.begin() : TM.end(); restart(); };
  q('#tmNo').onclick = () => w.remove();
  q('form').onsubmit = async e => {
    e.preventDefault(); if (!acc) return finish();
    const pw = q('#tmP').value; if (!pw) return q('#tmP').focus();
    const b = q('#tmGo'), k = q('#tmKeep'); b.disabled = k.disabled = true; st.textContent = 'Deleting the test account…';
    let m; try { m = await cloud(); await m.deleteTestAccount(pw); } catch (err) { st.textContent = m ? m.message(err) : 'The account service can’t be reached. Check the internet and try again.'; b.disabled = k.disabled = false; return; }
    finish();
  };
  if (acc) q('#tmKeep').onclick = async () => { try { await (await cloud()).signOut(true); } catch (e) { /* offline: only this device forgets it */ } finish(); };
}
if (TEST) {
  const box = document.createElement('div'); box.className = 'tm';
  box.innerHTML = `<button class="tm-tab" aria-expanded="false" aria-label="Test mode, day ${TM.day()}">TEST · Day ${TM.day()}</button>
    <div class="tm-menu" hidden><p><b>Test mode · Day ${TM.day()}</b><br><span class="sub">The app’s date: ${new Date(now()).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}</span></p>
      <button data-tm="day">Next day</button><button data-tm="reset">Reset: start again from zero</button><button data-tm="leave">Leave test mode</button></div>`;
  document.body.appendChild(box);
  const tab = box.querySelector('.tm-tab'), menu = box.querySelector('.tm-menu');
  const open = v => { menu.hidden = !v; tab.setAttribute('aria-expanded', v); };
  tab.onclick = () => open(menu.hidden);
  document.addEventListener('click', e => { if (!box.contains(e.target)) open(false); });
  box.querySelector('[data-tm="day"]').onclick = () => {
    save(); TM.nextDay(); restart();
  };
  box.querySelector('[data-tm="reset"]').onclick = () => { open(false); testAsk(true); };
  box.querySelector('[data-tm="leave"]').onclick = () => { open(false); testAsk(false); };
}

/* ---------- progress planet + badge shop ---------- */
const ISLES = [[110, 318], [196, 352], [286, 322], [322, 246], [292, 168], [214, 124], [128, 146], [84, 222], [156, 215], [230, 208], [238, 266], [172, 280]];   // one per unit (12)
let shopTheme = 'all', planetPg = null;                     // planetPg: which 12 units the planet shows (null = where the child is)
const planetPages = () => Math.ceil(C.units.length / ISLES.length);
const planetPage = next => planetPg ?? Math.max(0, Math.floor((next ? C.units.findIndex(u => u.n === next.unit) : C.units.length - 1) / ISLES.length));
function planetNav(next) {                 // more than 12 units: arrows to the units before and after
  const n = planetPages(), pg = planetPage(next); if (n < 2) return '';
  const us = C.units.slice(pg * ISLES.length, (pg + 1) * ISLES.length);
  return `<div class="planet-nav"><button data-pg="${pg - 1}" ${pg ? '' : 'disabled'} aria-label="Units before">${ICON.chev}</button><span>Units ${us[0].n}–${us.at(-1).n}</span><button data-pg="${pg + 1}" ${pg < n - 1 ? '' : 'disabled'} aria-label="Next units">${ICON.chev}</button></div>`;
}
function planetSvg(next) {
  const done = L => !!S.done[L.id];
  const stars = Array.from({ length: 28 }, (_, i) => `<circle cx="${(i * 137) % 400}" cy="${(i * 71) % 70 + 6}" r="${i % 3 ? 1 : 1.8}" fill="#fff" opacity="${.4 + (i % 4) * .15}"/>`).join('');
  const path = 'M' + ISLES.slice(0, C.units.length - planetPage(next) * ISLES.length).map(([x, y]) => `${x} ${y}`).join(' L');
  const pg = planetPage(next), isles = C.units.slice(pg * ISLES.length, (pg + 1) * ISLES.length).map((u, k) => {
    const [x, y] = ISLES[k];
    const ls = C.lessons.filter(L => L.unit === u.n);
    const allDone = ls.length && ls.every(done), isCur = next && next.unit === u.n;
    // Only a unit where something is learned opens, and it opens the page of what is learned there (unitPage), never a new lesson:
    // new lessons start on the home page (2026-12-26).
    const open = unitLearned(u).length > 0 || ls.some(done), go = open ? `data-go="#unit/${u.n}"` : '';
    const fill = allDone ? '#ffc21a' : open && isCur ? '#7cc95a' : open ? '#9ad66b' : '#c9c9ce';
    const dots = ls.map((L, j) => {
      const dx = (j - (ls.length - 1) / 2) * 15, cls = done(L) ? 'pd done' : 'pd off';
      return `<circle class="${cls}" cx="${x + dx}" cy="${y - 30}" r="5.5" ${done(L) ? go : ''}><title>Lesson ${L.id} ${L.title}</title></circle>`;
    }).join('');
    return `<g class="isle ${open ? 'open' : 'locked'}" ${go ? `${go} tabindex="0" role="button" aria-label="Unit ${u.n}"` : 'aria-disabled="true"'}>
      <ellipse cx="${x}" cy="${y + 5}" rx="31" ry="19" fill="${open ? '#5a9e46' : '#9a9aa3'}"/>
      <ellipse cx="${x}" cy="${y}" rx="31" ry="19" fill="${fill}"/>
      <circle cx="${x}" cy="${y}" r="11" fill="#fff" opacity=".92"/>
      <text x="${x}" y="${y + 4.5}" text-anchor="middle" font-size="13" font-weight="800" fill="${open ? '#2b1b3d' : '#7d7d86'}">${u.n}</text>
      ${open ? '' : `<path d="M${x + 18} ${y - 12}h10v8h-10zM${x + 20} ${y - 12}v-3a3 3 0 0 1 6 0v3" fill="none" stroke="#6b5d7a" stroke-width="2"/>`}
      <title>Unit ${u.n}: ${u.chars.filter(c => S.learned.includes(c)).length}/${u.chars.length} characters</title></g>${dots}`;
  }).join('');
  const at = next ? C.units.findIndex(u => u.n === next.unit) : -1, cur = at >= 0 && Math.floor(at / ISLES.length) === pg ? ISLES[at % ISLES.length] : null;
  const rocket = cur ? `<g transform="translate(${cur[0] + 24} ${cur[1] - 58})"><g class="rocket"><path d="M14 2c6 5 8 13 5 24h-10C6 15 8 7 14 2z" fill="#fff"/><circle cx="14" cy="12" r="3.5" fill="#8fd3ff"/><path d="M9 22l-5 5 2-9zM19 22l5 5-2-9z" fill="#e8503a"/><path d="M10 26h8l-4 7z" fill="#ffc21a"/></g></g>` : '';
  return `<svg viewBox="0 0 400 420" role="group" aria-label="Your learning planet">
    <defs><radialGradient id="pl" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#8fd3ff"/><stop offset=".6" stop-color="#4aa3df"/><stop offset="1" stop-color="#2f6fb0"/></radialGradient></defs>
    <rect width="400" height="420" rx="24" fill="#1d1d4f"/>${stars}
    <circle cx="350" cy="62" r="16" fill="#ffe08a"/><circle cx="356" cy="58" r="14" fill="#1d1d4f"/>
    <circle cx="200" cy="238" r="178" fill="url(#pl)"/>
    <ellipse cx="200" cy="238" rx="178" ry="178" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="6"/>
    <path d="${path}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" opacity=".8"/>
    ${isles}${rocket}</svg>`;
}
function progress() {
  const next = todoLessons()[0];
  const themes = { all: 'All', ...BADGES.themes };
  const list = BADGES.badges.filter(b => shopTheme === 'all' || b.theme === shopTheme).sort((a, b) => a.price - b.price);
  const met = metPeople();
  view.innerHTML = `<div class="duo prog-duo"><div class="planet">${planetSvg(next)}${planetNav(next)}</div>
    <div class="prog-r"><div class="pstats">
      <div><b>${ICON.flame}${streakNow()}</b><small>days</small></div>
      <div><b class="gemnum">${ICON.gem}${S.gems.balance}</b><small>stars</small></div>
      <div><b>${S.learned.length}</b><small>characters</small></div>
    </div>
    <div class="tabs" role="tablist">${Object.entries(themes).map(([k, v]) => `<button role="tab" class="pill ${shopTheme === k ? 'on' : ''}" data-th="${esc(k)}" aria-selected="${shopTheme === k}">${esc(v)}</button>`).join('')}</div>
    <div class="shop">${list.map(b => {
      const own = S.badges.owned.includes(b.id), worn = S.badges.worn === b.id, can = S.gems.balance >= b.price;
      return `<div class="bcard ${own ? 'own' : ''}" data-b="${esc(b.id)}"><img src="${esc(b.img)}" alt=""><b>${esc(b.name)}</b>
        ${own ? `<button class="mini-btn ${worn ? 'on' : ''}" data-wear="${esc(b.id)}">${worn ? 'Wearing' : 'Wear'}</button>`
              : `<button class="mini-btn buy" data-buy="${esc(b.id)}" ${can ? '' : 'disabled'}>${ICON.gem}${b.price}</button>`}</div>`;
    }).join('')}</div></div></div>
    ${met.length ? `<h2 class="ppl-h">People you’ve met</h2>${pplCards(met)}` : ''}`;
  if (met.length) { const { cards, say } = pplBind(met); cards.forEach((c, i) => c.onclick = () => { stopSound(); say(i); }); }
  view.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => { planetPg = +b.dataset.pg; progress(); });
  view.querySelectorAll('[data-th]').forEach(t => t.onclick = () => { shopTheme = t.dataset.th; progress(); });
  view.querySelectorAll('[data-wear]').forEach(btn => btn.onclick = () => {
    S.badges.worn = S.badges.worn === btn.dataset.wear ? null : btn.dataset.wear; save(); renderStats(); progress();
  });
  view.querySelectorAll('[data-buy]').forEach(btn => btn.onclick = () => {
    const b = badgeById(btn.dataset.buy); if (!b || S.gems.balance < b.price) return;
    const w = document.createElement('div'); w.className = 'sheet-wrap';
    w.innerHTML = `<div class="sheet buy-sheet" role="dialog" aria-modal="true"><img src="${esc(b.img)}" alt=""><h2>Get the ${esc(b.name)} badge?</h2>
      <p class="sub">${ICON.gem}${b.price}</p>
      <div class="row"><button class="btn ghost" data-n>Not now</button><button class="btn" data-y>Get it!</button></div></div>`;
    document.body.appendChild(w);
    w.querySelector('[data-n]').onclick = () => w.remove();
    w.querySelector('[data-y]').onclick = () => {
      S.gems.balance -= b.price; S.badges.owned.push(b.id); S.badges.worn = b.id; save(); w.remove(); renderStats(); progress(); chime(true);
      const card = view.querySelector(`[data-b="${CSS.escape(b.id)}"] img`); card?.animate([{ transform: 'scale(.4) rotate(-30deg)' }, { transform: 'scale(1.3) rotate(10deg)' }, { transform: 'scale(1)' }], { duration: 650, easing: 'ease-out' });
          };
  });
}


/* ---------- admin: manage badges ---------- */
function badgesAdmin() {
  const data = JSON.parse(JSON.stringify(BADGES));
  const uploads = [];
  const themeSel = (v, k) => `<select data-k="theme" ${k}>${Object.entries(data.themes).map(([t, n]) => `<option value="${esc(t)}" ${t === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  const render = () => {
    view.innerHTML = `<p class="kicker">Admin</p><h1 class="step-title">Manage badges</h1>
      <p class="sub">Change names and prices, remove badges, or add new ones. Children keep badges they already have.</p>
      ${data.badges.map((b, i) => `<div class="ed-row" data-i="${i}"><img class="bthumb" src="${esc(b.local || b.img)}" alt="">
        <label>Name <input data-k="name" value="${esc(b.name)}"></label>${themeSel(b.theme)}
        <label class="price">Price <input data-k="price" type="number" min="1" step="1" value="${b.price}"></label>
        <button class="iconx" data-del="${i}" aria-label="Remove ${esc(b.name)}">✕</button></div>`).join('')}
      <section class="card le-sec"><h2>Add a badge</h2>
        <label>Picture (PNG, JPG or SVG, square, up to 300 KB) <input type="file" id="bImg" accept="image/png,image/jpeg,image/svg+xml"></label>
        <div class="le-grid"><label>Name <input id="bName"></label><label>Theme ${themeSel('culture', 'id="bTheme"')}</label><label>Price <input id="bPrice" type="number" min="1" value="100"></label></div>
        <button class="pill" id="bAdd">+ Add to the list</button></section>
      <p class="status" id="bStatus"></p>
      <div class="actionbar"><button class="btn wide big" id="bSave">Save badges</button><button class="link" data-go="#progress">See the badge shop</button></div>`;
    view.querySelectorAll('.ed-row').forEach(row => {
      const b = data.badges[+row.dataset.i];
      row.querySelectorAll('[data-k]').forEach(inp => inp.onchange = () => { b[inp.dataset.k] = inp.dataset.k === 'price' ? Math.max(1, Math.round(+inp.value || 1)) : inp.value.trim() || b[inp.dataset.k]; });
    });
    view.querySelectorAll('[data-del]').forEach(x => x.onclick = () => { data.badges.splice(+x.dataset.del, 1); render(); });
    $('#bAdd').onclick = async () => {
      const f = $('#bImg').files[0], name = $('#bName').value.trim(), price = Math.round(+$('#bPrice').value);
      if (!f || !name || !(price > 0)) { $('#bStatus').textContent = 'Choose a picture, a name and a price.'; return; }
      if (f.size > 300 * 1024) { $('#bStatus').textContent = 'That picture is larger than 300 KB.'; return; }
      const ext = f.type === 'image/svg+xml' ? 'svg' : f.type === 'image/png' ? 'png' : 'jpg';
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) + '-' + Date.now().toString(36);
      const bytes = new Uint8Array(await f.arrayBuffer());
      uploads.push({ path: `docs/badges/${id}.${ext}`, bytes });
      data.badges.push({ id, name, theme: $('#bTheme').value, price, img: `badges/${id}.${ext}`, local: URL.createObjectURL(f) });
      render(); $('#bStatus').textContent = `${name} added to the list. Press Save to publish it.`;
    };
    $('#bSave').onclick = async e => {
      const btn = e.currentTarget; btn.disabled = true; $('#bStatus').textContent = 'Saving…';
      const clean = { themes: data.themes, badges: data.badges.map(({ local, ...b }) => b) };
      try { await ADM.saveBadges(clean, uploads); uploads.length = 0; BADGES = { ...clean, badges: data.badges }; renderStats(); $('#bStatus').textContent = 'Saved. Everyone sees the change after the site updates (about 1 minute).'; toast('Badges saved'); }
      catch (err) { $('#bStatus').textContent = 'Saving failed: ' + err.message; }
      btn.disabled = false;
    };
  };
  render();
}

/* ---------- admin ---------- */
const ADMIN_APP = {
  toast, speakKey,
  clipInfo: k => { if (!AUDIO[k]) return null; const q = HUMAN[k] ? k : Object.keys(HUMAN).find(q => HUMAN[q].cue === k), own = q && (HUMAN[q].of || q);
    return { file: AUDIO[k], human: HUMAN_TEXTS.has(k), recordKey: own, recordPart: !own || k === own ? 'c' : k.includes('，') ? 'h' : 'w' }; },
  human: () => HUMAN, humanFile, isHuman: k => HUMAN_TEXTS.has(k),
  // what to record: every course character with the word and hint children hear, and single characters met as topic words
  recordItems: () => {
    const R = (C.record || []).map(r => { const n = C.lessons.flatMap(L => L.newChars).find(x => x[0] === r.c); return n && r.key === r.c ? { ...r, word: n[1], cue: cueFor(r.c) } : r; });
    for (const L of Object.values(topicById)) for (const w of L.words) if (w.w.length === 1 && !R.some(r => r.key === w.w)) R.push({ key: w.w, c: w.w, py: w.py, lesson: L.id, word: w.w, cue: w.w });
    return R;
  },
  // play a clip: the one in the app (newest version), one made ahead for a draft (Redo sound), or the browser voice when there is none
  playKey: async (k, text) => AUDIO[k] ? playFile(clipUrl(k), 1) : OVR[k] || AHEAD.has(k) ? playFile(LOCAL[k] || `audio/${await clipFile(k)}?v=${OVR[k] || C.audioVersion}`, 1) : speak(text || k), cueFor,
  // 'human' (a person's recording), 'fixed' (redone with Redo sound), 'made' (voice made by the build),
  // 'new' (made ahead with Redo sound for a draft; children hear it after publishing) or null (no clip yet)
  soundVersion: k => OVR[k] || '',          // which version of a clip plays: changes when it is redone or recorded
  clipState: k => AUDIO[k] ? (HUMAN_TEXTS.has(k) ? 'human' : OVR[k] ? 'fixed' : 'made') : OVR[k] ? 'new' : AHEAD.has(k) ? 'ahead' : null,
  loadAhead: async () => { if (!AHEAD.size) try { AHEAD = new Set(await (await fetch('data/ahead.json', { cache: 'no-cache' })).json()); } catch (e) { /* none */ } },
  clipFile: k => clipFile(k), inApp: c => !!CHAR[c], sayCharWord: (c, w, h) => sayCharWord(c, w, h),
  setHuman: (key, h, bytes) => { HUMAN[key] = h; applyHuman(key, h); LOCAL[key] = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' })); },
  // ASR check of a recorded cue: share of its characters heard (homophones count) and whether the character itself was heard
  checkPhrase: async (samples, sampleRate, phrase, c) => {
    await asrInit(); const r = await recognize(samples, sampleRate);
    const want = [...phrase].filter(x => HAN.test(x)), heard = [...r.text];
    let hit = 0; const left = [...heard];
    for (const w of want) { const k = left.findIndex(x => cost(w, charPy[w] || '', x) <= 0.5); if (k >= 0) { hit++; left.splice(k, 1); } }
    return { text: r.text, pct: want.length ? hit / want.length : 0, charOk: saidChar(c, r.text) };
  },
  // ASR check for a recording of one character: does what was heard contain c (or a homophone)?
  checkChar: async (samples, sampleRate, c) => { await asrInit(); const r = await recognize(samples, sampleRate); return { text: r.text, ok: saidChar(c, r.text) }; },
  charPy: c => charPy[c] || '', wordPic: n => renderWordPic(n, C.artStyle || 'flat'), units: () => C.units, course: () => C, sceneSvg, editScene: (lesson, save, back) => sceneEditor(lesson, save, back), speakText: t => speak(t), who: (k, cls) => who(k, cls),
  voiceOf: role => (C.voices || {})[role] ?? '',
  setOverride: (k, v, bytes) => { OVR[k] = v; LOCAL[k] = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' })); },
  record: opts => record(opts), isRecording: () => !!recording, stopRecording: () => recording && recording.stop(),
};
ADMIN_APP.freshKey = async () => (await cloud()).adminKey();        // the key may have been replaced on another device
ADM.init(ADMIN_APP);
// picture editor for a lesson of the course plan (opened from the Course plan workbench)
async function sceneEditor(lesson, save, back) {
  const { openSceneEditor } = await import('./scene-editor.js' + new URL(import.meta.url).search);
  openSceneEditor({ view, lesson, renderScene, KIT, style: C.artStyle || 'flat', toast, back, save, savedText: 'Saved as a draft in the course plan. Children see it when the lesson is published.' });
}
// #admin: user name and password (course/DESIGN.md 管理员登录, 2026-12-23). The GitHub key comes from the admin's place in Firestore;
// it is asked for only the first time, or when it stopped working. #admin/key replaces it.
async function adminPage(replace = false) {
  const here = () => location.hash.startsWith('#admin') && !/^#admin-/.test(location.hash), home = () => { renderStats(); toast('Admin mode is on'); go('#home'); };
  view.innerHTML = '<p class="sub">Loading…</p>';
  let m; try { m = await cloud(); } catch (e) { if (here()) view.innerHTML = '<h1>Admin sign-in</h1><p class="sub">No connection. Check the internet and open this page again.</p>'; return; }
  const st = t => { if ($('#admS')) $('#admS').textContent = t; };
  const askKey = (why, has) => {
    if (!here()) return;
    view.innerHTML = ADM.keyHtml(why, has);
    const use = async (k, b) => { b.disabled = true; st('Checking the key…');
      try { await ADM.useKey(k); await m.saveAdminKey(k.trim()); home(); } catch (e) { st(m.message(e)); b.disabled = false; } };
    $('#keyForm').onsubmit = e => { e.preventDefault(); use($('#tok').value, e.submitter || e.target.querySelector('button')); };
    if ($('#keyHere')) $('#keyHere').onclick = e => use(ADM.localKey(), e.currentTarget);
  };
  const enter = async () => {                                   // signed in: get the key and turn admin mode on
    let k;
    try { k = await m.adminKey(); }
    catch (e) {
      if (e.code !== 'permission-denied') throw e;
      await m.adminSignOut();
      throw new Error('Signed in, but this account is not the admin, or the latest security rules (firebase/firestore.rules) are not published yet.');
    }
    if (replace || !k) return askKey('', replace);
    try { await ADM.useKey(k); }
    catch (e) { if (![401, 403, 404].includes(e.status)) throw e; return askKey('The saved GitHub key no longer works (it may have expired). Paste a new one.', true); }
    if (here()) home();
  };
  const form = why => {
    if (!here()) return;
    view.innerHTML = ADM.signInHtml(); st(why || ''); $('#admP').focus();
    $('#adminForm').onsubmit = async e => {
      e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; st('Signing in…');
      try { await m.adminSignIn($('#admU').value, $('#admP').value); await enter(); }
      catch (err) { st(m.message(err).replace('The email or password', 'The user name or password')); b.disabled = false; }
    };
  };
  if (!await m.adminSignedIn()) return form();
  enter().catch(e => form(m.message(e)));
}

/* ---------- parent account (course/DESIGN.md 账号与同步, 2026-12-22) ----------
   Optional. Without it the record lives only in this browser. With it, cloud.js keeps a copy in Firebase and merges the copies
   of several devices. Firebase is loaded only on a device that has an account, or when this page is opened. */
const CLOUD_KEY = 'shadowchinese.cloud' + TM.suffix;
const CLOUD_LINKED = () => { try { return !!JSON.parse(localStorage.getItem(CLOUD_KEY) || 'null')?.uid; } catch (e) { return false; } };
const kidName = () => { try { return JSON.parse(localStorage.getItem(CLOUD_KEY) || 'null')?.name || ''; } catch (e) { return ''; } };   // the nickname in the parent account
// A parent account is needed to use the app (the owner, 2026-12-25; course/DESIGN.md 账号与同步): without one every child's page
// leads to the account page (route()). Asked of the link kept on this device, so it works offline. Test mode is free of it.
const LOCKED = () => !TEST && !CLOUD_LINKED();
const HAD_ACC = 'shadowchinese.hadAccount';                         // signed out here before: the account page opens on Sign in
const KEEP_DEVICE = ['mic', 'homeTipShown', 'homeInstalled', 'onb', 'obResume', 'micFails', 'noRec'];
const CLOUD_APP = {
  getS: () => { catchUp(); return S; },
  markStats(f) { f(S.stats ||= {}); save(); },                  // what this account has added to the usage totals (cloud.js report)
  apply(m, sent) {                                  // the merged record: replace the learning part of S in place (lessons hold parts of it)
    catchUp(); if (sent) m = SM.mergeState(sent, S, m);          // and keep what was learned here while it was being sent
    const dev = Object.fromEntries(KEEP_DEVICE.filter(k => k in S).map(k => [k, S[k]]));
    for (const k of Object.keys(S)) if (!KEEP_DEVICE.includes(k)) delete S[k];
    Object.assign(S, blank(), m, dev); S.srs ||= {}; S.learnedOn ||= {};
    const d = cloudDirty; cloudDirty = null; useShared(); save(); cloudDirty = d;
    setPy(); renderStats();
    if (!BUSY_PAGE()) route();
  },
  blankLearning() {                                 // signed out: the record stays in the account; this device starts empty
    const dev = Object.fromEntries(KEEP_DEVICE.filter(k => k in S).map(k => [k, S[k]]));
    for (const k of Object.keys(S)) delete S[k];
    Object.assign(S, blank(), dev); useShared(); save(); setPy(); renderStats();
  }
};
// Pages in the middle of something: not drawn again when the record changes under them.
const BUSY_PAGE = () => /^#(lesson-|topic-|review|setup\/|welcome|people|meet|account|admin|plan|record|try|lessons|chars|badges-admin|family\/(test|account|settings))/.test(location.hash);
const freshen = () => { if (document.visibilityState === 'visible' && catchUp()) { setPy(); renderStats(); if (!BUSY_PAGE() && !document.querySelector('.sheet-wrap')) route(); } };
addEventListener('storage', e => { if (e.key === KEY) freshen(); });
document.addEventListener('visibilitychange', freshen);
let cloudP = null;
let cloudM = null;                                                       // the module, once it is ready
const cloud = () => cloudP ||= import('./cloud.js' + new URL(import.meta.url).search)
  .then(async m => { await m.start(CLOUD_APP); cloudDirty = m.dirty; return cloudM = m; })
  .catch(e => { cloudP = null; throw e; });
if (CLOUD_LINKED()) cloud().catch(() => { /* offline, or Firebase can't be reached here: the record stays on this device */ });

const agoText = t => { if (!t) return 'not yet'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(t).toLocaleDateString(); };
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ONLY_HERE_SHORT = 'Without an account, progress is saved only in this browser on this device, and can be lost.';
const ONLY_HERE = '<p>Without an account, progress is saved <b>only in this browser on this device</b>. It is lost if the browser data is cleared or the device changes, and Safari may clear it after 7 days without use.</p>';

// The account page: For parents → Account, and step 2 of the set-up (opts.setup; opts.done when signed in).
function accountPage(box, opts = {}) {
  const inSetup = !!opts.setup;
  if (box === view) view.innerHTML = '<h1>Account</h1><div id="accBox"></div>';
  const host = box === view ? $('#accBox') : box;
  let off = null, early = !CLOUD_LINKED();
  // No account on this device: the form is there at once, and the account service loads behind it. A button pressed before it is
  // ready waits for it (20 s at most).
  const ready = () => Promise.race([cloud(), new Promise((_, no) => setTimeout(() => no(Object.assign(new Error('timeout'), { code: 'timeout' })), 20000))]);
  const SOON = { info: () => ({ state: 'idle', email: '', linked: false }), message: e => cloudM?.message(e) || 'The account service can’t be reached right now. Check the internet connection and try again.',
    ...Object.fromEntries(['signUp', 'signIn', 'resetPassword'].map(f => [f, async (...a) => (await ready())[f](...a)])) };
  if (early) signedOut(SOON, SOON.info()); else host.innerHTML = '<p class="sub">Loading…</p>';
  cloud().then(m => {
    if (!document.body.contains(host)) return;
    const draw = () => { if (!document.body.contains(host)) { off?.(); return; } const i = m.info(); (i.signedIn && i.linked ? signedIn : signedOut)(m, i); };
    off = m.onChange(() => { if (!host.querySelector('input:focus') && !(early && !m.info().linked && host.querySelector('#accForm'))) draw(); });
    if (!(early && !m.info().linked)) draw();                             // the early form stays as it is, with what was typed
  }).catch(() => {
    if (early && [...host.querySelectorAll('input:not([type=checkbox])')].some(x => x.value)) return;   // something typed: the form says it when the button is pressed
    host.innerHTML = `<section class="card ob-note"><p>The account service can’t be reached from here right now. Check the internet connection and try again${inSetup ? '.</p><button class="btn" id="accRetry">Try again</button>' : ` later.</p>${ONLY_HERE}`}</section>`;
    $('#accRetry')?.addEventListener('click', () => location.reload());
  });

  // Forgot the password (2026-12-25): its own page for the email, then "Check your email". It never says whether the email has an
  // account. host.dataset: mode 'forgot' | 'sent', email, sent (when the last email went: Send again waits 60 s).
  const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function forgotPage(m) {
    const D = host.dataset, sent = D.mode === 'sent', to = mode => { D.mode = mode; delete D.err; signedOut(cloudM || m, (cloudM || m).info()); };
    host.innerHTML = `<form class="card gate acc-form" id="accForm" novalidate>
      <h2 class="acc-h">${sent ? 'Check your email' : 'Reset your password'}</h2>
      ${sent ? `<p class="acc-p">If <b>${esc(D.email)}</b> has an account, a link to set a new password is on its way. Check the spam folder too.</p>`
        : `<p class="acc-p">We’ll email you a link to set a new password.</p>
        <label for="accEmail">Parent’s email</label><input id="accEmail" type="email" autocomplete="email" inputmode="email" spellcheck="false" required value="${esc(D.email || '')}">`}
      <p class="status" id="accS" role="alert"></p>
      <button class="btn wide" id="accGo">${sent ? 'Back to sign in' : 'Send the link'}</button>
      <button type="button" class="linkbtn" id="accAlt">${sent ? 'Send again' : 'Back to sign in'}</button></form>`;
    const st = $('#accS'), go = $('#accGo'), alt = $('#accAlt');
    const send = async b => {
      const was = b.textContent; b.disabled = true; b.textContent = 'Sending…'; st.textContent = '';
      try { await m.resetPassword(D.email).catch(e => { if (e?.code !== 'auth/user-not-found') throw e; }); }
      catch (err) {                                    // the page may have been drawn again meanwhile: the message goes on the new one
        const t = m.message(err); if (st.isConnected) { st.textContent = t; b.disabled = false; b.textContent = was; } else if ($('#accS')) $('#accS').textContent = t; return; }
      D.sent = now(); if (!host.isConnected || D.mode !== (sent ? 'sent' : 'forgot')) return;
      if (sent) toast('Email sent again'); to('sent');
    };
    if (sent) {
      const tick = () => { if (!alt.isConnected) return; const s = Math.ceil((+D.sent + 60000 - now()) / 1000);
        alt.disabled = s > 0; alt.textContent = s > 0 ? `Send again in ${s} s` : 'Send again'; if (s > 0) setTimeout(tick, 500); };
      tick(); alt.onclick = () => send(alt);
    } else {
      const inp = $('#accEmail'); inp.oninput = () => { D.email = inp.value.trim(); };
      if (!D.email) inp.focus();
      alt.onclick = () => to('in');
    }
    $('#accForm').onsubmit = e => {
      e.preventDefault(); if (sent) return to('in');
      const inp = $('#accEmail'); D.email = inp.value.trim();
      if (!MAIL.test(D.email)) { st.textContent = 'Please enter the parent’s email address.'; return inp.focus(); }
      send(go);
    };
  }

  function signedOut(m, i) {
    if (['forgot', 'sent'].includes(host.dataset.mode)) return forgotPage(m);
    const mode = host.dataset.mode || (i.linked || localStorage.getItem(HAD_ACC) ? 'in' : 'new');
    host.innerHTML = `${i.state === 'signedOut' ? `<p class="acc-note warn">${esc(i.msg)}</p>` : inSetup ? '' : `<p class="acc-note">${ONLY_HERE_SHORT}</p>`}
      <form class="card gate acc-form" id="accForm" novalidate>
      <div class="acc-seg" role="tablist"><button type="button" role="tab" class="${mode === 'new' ? 'on' : ''}" aria-selected="${mode === 'new'}" data-m="new">Create account</button><button type="button" role="tab" class="${mode === 'in' ? 'on' : ''}" aria-selected="${mode === 'in'}" data-m="in">Sign in</button></div>
        <label for="accEmail">Parent’s email</label><input id="accEmail" type="email" autocomplete="email" inputmode="email" spellcheck="false" required value="${esc(host.dataset.email || i.email)}">
        <label for="accPw">Password</label><input id="accPw" type="password" autocomplete="${mode === 'new' ? 'new-password' : 'current-password'}" minlength="8" required>
        ${mode === 'new' ? `<p class="sub acc-hint">At least 8 characters.</p>
        <label for="accName">Child’s nickname</label><input id="accName" maxlength="30" autocomplete="off" required>
        <p class="sub acc-hint">A nickname is enough, not the full name.</p>
        <label class="acc-ok"><input type="checkbox" id="accAgree"><span>I am the child’s parent or guardian, and I agree to the <a href="privacy.html" target="_blank" rel="noopener">privacy notice</a>.</span></label>` : ''}
        <p class="status" id="accS" role="alert">${esc(host.dataset.err || '')}</p>
        <button class="btn wide">${mode === 'new' ? 'Create account' : 'Sign in'}</button>
        ${mode === 'in' ? '<button type="button" class="linkbtn" id="accForgot">Forgot the password?</button>' : ''}
      </form>
      ${mode === 'in' && !i.linked && hasLearning() ? '<p class="acc-note">The progress on this device will be added to the account.</p>' : ''}`;
    host.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { host.dataset.mode = b.dataset.m; delete host.dataset.err; signedOut(m, m.info()); });
    const st = $('#accS'), form = $('#accForm');
    form.onsubmit = async e => {
      e.preventDefault();
      const email = $('#accEmail').value.trim(), pw = $('#accPw').value;
      if (!MAIL.test(email)) { st.textContent = 'Please enter the parent’s email address.'; return $('#accEmail').focus(); }
      if (pw.length < (mode === 'new' ? 8 : 1)) { st.textContent = mode === 'new' ? 'The password needs at least 8 characters.' : 'Please enter the password.'; return $('#accPw').focus(); }
      if (mode === 'new' && !$('#accName').value.trim()) { st.textContent = 'Please enter a nickname for your child.'; return $('#accName').focus(); }
      if (mode === 'new' && !$('#accAgree').checked) { st.textContent = 'Please tick the box to agree to the privacy notice.'; return; }
      delete host.dataset.err; const b = form.querySelector('.btn'); b.disabled = true; st.textContent = mode === 'new' ? 'Creating the account…' : 'Signing in…';
      try {
        if (mode === 'new') await m.signUp(email, pw, $('#accName').value); else await m.signIn(email, pw);
        delete host.dataset.mode; delete host.dataset.email;
        const after = cloudM.info();
        toast(mode === 'new' ? 'Account created' : after.state === 'ok' ? 'Signed in. Progress is up to date.' : 'Signed in');
        opts.done?.(); signedIn(cloudM, after);
      } catch (err) {                                  // the form may have been drawn again meanwhile (signed in, then out): the message goes on the new one too
        host.dataset.mode = mode; host.dataset.err = m.message(err);
        if (st.isConnected) { st.textContent = host.dataset.err; b.disabled = false; } else { signedOut(m, m.info()); $('#accEmail').value = email; }
      }
    };
    $('#accForgot') && ($('#accForgot').onclick = () => { host.dataset.email = $('#accEmail').value.trim(); host.dataset.mode = 'forgot'; delete host.dataset.err; forgotPage(m); });
  }

  function signedIn(m, i) {
    if (inSetup) {                                   // just signed up or in: nothing else to do here
      host.innerHTML = `<section class="card acc-done"><span class="acc-tick">${TICK}</span>
        <div><b>Signed in as ${esc(i.email)}</b><p class="sub">${i.name ? `${esc(i.name)}’s progress` : 'Progress'} is saved to the account automatically.</p></div></section>`;
      return;
    }
    if (!i.verified && !host.dataset.checked) { host.dataset.checked = 1; m.refresh().catch(() => {}); }   // the link may have been opened meanwhile
    const sync = { syncing: ['', 'Saving…'], offline: ['warn', 'No connection. Progress is kept on this device and sent later.'], error: ['bad', i.msg] }[i.state]
      || ['good', `Saved automatically · ${agoText(i.synced)}`];
    host.innerHTML = `<section class="card acc-card">
        <div class="acc-head"><span class="acc-av">${ICON.user}</span><div><b>${esc(i.name || 'Your child')}</b><span>${esc(i.email)}</span></div></div>
        <p class="acc-sync ${sync[0]}">${sync[0] === 'good' ? TICK : ''}<span>${esc(sync[1])}</span>${sync[0] === 'bad' || sync[0] === 'warn' ? '<button class="linkbtn" id="accSync">Try again</button>' : ''}</p>
        ${i.verified ? '' : `<p class="acc-verify">Please confirm your email address with the link we sent, so you can reset the password if you forget it. <button class="linkbtn" id="accResend">Send the link again</button></p>`}
      </section>
      <section class="card acc-list">
        <button class="acc-item" id="accRename"><span>Child’s nickname</span><small>${esc(i.name)}</small>${ICON.chev}</button>
        <button class="acc-item" id="accPwd"><span>Change password</span>${ICON.chev}</button>
        <button class="acc-item" id="accOut"><span>Sign out</span>${ICON.chev}</button>
      </section>
      <p class="acc-foot"><a href="privacy.html" target="_blank" rel="noopener">Privacy notice</a><span>·</span><button class="linkbtn acc-del" id="accDel">Delete account</button></p>`;
    $('#accSync') && ($('#accSync').onclick = () => m.sync());
    $('#accResend') && ($('#accResend').onclick = async e => { e.currentTarget.disabled = true; try { await m.resendVerify(); toast('Email sent. Check the spam folder too.'); } catch (err) { toast(m.message(err)); } });
    $('#accRename').onclick = () => accSheet('Child’s nickname', 'A nickname is enough. Please don’t use the full name.', 'Save', { type: 'text', value: i.name, label: 'Child’s nickname' }, async (st, again, v) => {
      if (!v.trim()) return false; await m.setName(v); toast('Saved'); return true;
    });
    $('#accPwd').onclick = () => accSheet('Change password?', `We’ll email a link to <b>${esc(i.email)}</b>. Open it to set a new password.`, 'Send the link', null, async st => {
      try { await m.resetPassword(i.email); toast('Email sent. Check the spam folder too.'); return true; } catch (err) { st.textContent = m.message(err); return false; }
    });
    $('#accOut').onclick = () => accSheet('Sign out on this device?', 'Your child’s progress stays in the account. On this device the app starts empty; sign in again to get it back.', 'Sign out', null, async (st, again) => {
      try { await m.signOut(again); if (!TEST) localStorage.setItem(HAD_ACC, '1'); toast('Signed out'); return true; }
      catch (err) { st.textContent = m.message(err); return err.code === 'unsynced' ? 'Sign out anyway' : false; }
    });
    $('#accDel').onclick = () => accSheet('Delete the account?', 'This deletes the account and the online copy of your child’s progress. It can’t be undone. The progress on this device stays here. Enter the password to go on.', 'Delete', { type: 'password', label: 'Password' }, async (st, again, pw) => {
      try { await m.deleteAccount(pw); localStorage.removeItem(HAD_ACC); toast('Account deleted'); return true; }
      catch (err) { st.textContent = m.message(err); return false; }
    });
  }
}
// For parents → About: the product, its slogan, privacy and contact (moved off the welcome page, 2026-12-22).
function about() {
  const v = new URL(import.meta.url).searchParams.get('v') || '';
  view.innerHTML = `<h1>About</h1><section class="card about">
    <img src="icon.svg" alt="" width="88" height="88">
    <h2><span lang="zh">长耳兔跟读</span><span>LongEars Shadow Reading</span></h2>
    <p class="about-slogan"><span lang="zh">会说，就会读</span><span>They can speak. Now they can read.</span></p>
    <p>For children who already speak Chinese at home: they listen, read along, then read on their own.</p>
  </section>
  <section class="card about-links">
    <a class="acc-item" href="privacy.html" target="_blank" rel="noopener"><span>Privacy notice</span>${ICON.chev}</a>
    <a class="acc-item" href="credits.html" target="_blank" rel="noopener"><span>Credits and licences</span>${ICON.chev}</a>
    <div class="acc-item"><span>Contact us</span><small>Email coming soon</small></div><!-- the real address goes back before launch: course/BACKLOG.md 33 -->
  </section><p class="acc-foot" id="abV">Version ${esc(v || 'dev')}</p>`;
  // The Android app has no address bar for #admin: five quick taps on the version open the admin sign-in (2026-12-25)
  let n = 0, last = 0;
  $('#abV').onclick = () => { const t = Date.now(); n = t - last < 1000 ? n + 1 : 1; last = t; if (n >= 5) { n = 0; go('#admin'); } };
}
const hasLearning = () => !!(Object.keys(S.done).length || S.learned.length || S.placement || S.cur);
// A question sheet: Cancel / the action. act(statusEl, again, input) returns true (done), false (stay), or a label for a second try.
function accSheet(title, text, label, input, act) {
  const w = document.createElement('div'); w.className = 'sheet-wrap';
  w.innerHTML = `<form class="sheet reset-ask" role="dialog" aria-modal="true" aria-labelledby="asT"><h2 id="asT">${title}</h2><p>${text}</p>
    ${input ? `<input id="asIn" type="${input.type}" ${input.type === 'password' ? 'autocomplete="current-password"' : 'maxlength="30" autocomplete="off"'} aria-label="${input.label}" value="${esc(input.value || '')}">` : ''}
    <p class="status" id="asS" role="alert"></p>
    <div class="row"><button type="button" class="btn ghost" id="asNo">Cancel</button><button class="btn" id="asGo">${label}</button></div></form>`;
  document.body.appendChild(w);
  let again = false;
  w.querySelector('#asNo').onclick = () => w.remove();
  w.querySelector('#asIn')?.focus();
  w.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const pw = w.querySelector('#asIn')?.value || '';
    if (input && !pw.trim()) return w.querySelector('#asIn').focus();
    const b = w.querySelector('#asGo'); b.disabled = true;
    const r = await act(w.querySelector('#asS'), again, pw);
    if (r === true) { w.remove(); if (location.hash.startsWith('#family')) route(); return; }
    b.disabled = false; if (typeof r === 'string') { again = true; b.textContent = r; }
  };
}

/* ---------- first run (course/DESIGN.md 首次引导, 2026-12-22): who is using the app? ----------
   The app opens on this question until a parent has pressed the button on any setup step. A child is asked to fetch a parent.
   Devices that already have progress never see it. */
if (!S.onb && (Object.keys(S.done).length || S.cur || S.placement || S.learned.length)) { S.onb = true; save(); }
if (!S.tips && (Object.keys(S.done).length || S.learned.length)) { S.tips = { old: 1, start: 1, say: 1, shadow: 1, hear: 1, see: 1, write: 1, question: 1 }; save(); }   // learners from before the tips know the way
// In a phone browser the step stays even after 'added': some phones (Xiaomi and others) report it added but show no icon.
const SETUP = () => [IS_PHONE && !FROM_ICON() ? 'home' : null, 'account', 'mic', 'settings', 'level'].filter(Boolean);
const MASCOT = '<div class="ob-stage"><img class="ob-mascot" src="mascot.svg" alt="" width="196" height="545"></div>';
function welcome(sub) {
  view.innerHTML = sub === 'child'
    ? `<div class="ob">${MASCOT}<h1>Hi there!</h1><p class="sub">Please ask a parent to set up the app for you.</p>
        <div class="ob-btns"><button class="btn wide big" data-go="#setup/${SETUP()[0]}">${ICON.parent}<span>A parent is here</span></button></div></div>`
    : `<div class="ob">${MASCOT}<h1>Welcome!</h1><p class="sub">Who is using the app now?</p>
        <div class="ob-btns"><button class="btn wide big" data-go="#setup/${SETUP()[0]}">${ICON.parent}<span>I’m a parent</span></button>
        <button class="btn wide big ghost" data-go="#welcome/child">${ICON.book}<span>I’m a child</span></button></div></div>`;
}
// One button per step (its label says whether the step was done). Pressing it, or either choice on the last step, ends the first run.
function setup(k) {
  if (k === 'test') {                                     // the level test belongs to the last step: no parents' tabs
    const n = SETUP().length; view.innerHTML = `<p class="kicker">Set-up · step ${n} of ${n}</p>`; return levelTest('#setup/test');
  }
  const steps = SETUP(); let i = steps.indexOf(k); if (i < 0) { i = 0; k = steps[0]; }
  const nextTo = i + 1 < steps.length ? `#setup/${steps[i + 1]}` : '#home';
  const head = (title, sub) => `<p class="kicker">Set-up · step ${i + 1} of ${steps.length}</p><h1>${title}</h1>${sub ? `<p class="sub ob-sub">${sub}</p>` : ''}`;
  const bar = (label, skip) => `<div class="ob-bar${skip ? ' ob-skip' : ''}"><button class="${skip ? 'linkbtn' : 'btn'}" id="obGo">${label}</button></div>`;
  const leave = to => { S.onb = true; delete S.obResume; save(); go(to); };
  const goOn = () => { delete S.obResume; save(); go(nextTo); };          // on, but the first run is not over: the account comes next
  if (k === 'home') {
    S.homeTipShown = true; save();                       // the parents' page won't pop the same steps up again
    // Once added, the set-up goes on in the app from the icon (2026-12-25). Android: the icon shares this browser's storage, so
    // it picks up at the next step (S.obResume, see route). iPhone: the icon has storage of its own; Safari can't tell it was added.
    const draw = () => {
      if (!view.contains($('#obHome'))) return document.removeEventListener('sc-installed', draw);
      if (USE_APK()) {                                  // Android: only the app download
        $('#obHome').innerHTML = `<section class="card">${APK_STEPS()}</section><p class="ob-note">The set-up carries on in the app.</p>` + bar('Skip: use it in the browser', true);
        $('#apkDl').addEventListener('click', () => { S.obResume = steps[i + 1]; save(); });
      } else if (S.homeInstalled) {
        S.obResume = steps[i + 1]; save();
        $('#obHome').innerHTML = `<section class="card acc-done"><span class="acc-tick">${TICK}</span><div><b>Added to the home screen</b>
          <p class="sub">Now close the browser and open <b>长耳兔跟读</b> from the home screen. The set-up carries on there.</p>${NO_ICON()}</div></section>`
          + bar('Or carry on in the browser', true);
      } else {
        $('#obHome').innerHTML = '<section class="card"><div class="field" id="homeRow"></div></section>'
          + (IS_IOS ? '<p class="ob-note"><b>Then close Safari and open 长耳兔跟读 from the home screen.</b> The set-up starts again there.</p>' : '')
          + bar(IS_IOS ? 'Not now: carry on in Safari' : 'Skip: use it in the browser', true);
        homeRow($('#homeRow'), true);
      }
      $('#obGo').onclick = goOn;
    };
    view.innerHTML = head(USE_APK() ? 'Install the Android app' : 'Add it to the Home Screen', IS_IOS ? 'Do this before your child starts: progress in Safari doesn’t move to the app.' : USE_APK() ? 'It opens full screen with its own icon. Free.' : '') + '<div id="obHome"></div>';
    draw(); document.addEventListener('sc-installed', draw);
  } else if (k === 'account') {
    view.innerHTML = head('Parent account', 'Keeps your child’s progress safe, and lets you use the app on more than one device. Free.') + '<div id="obAcc"></div>' + (LOCKED() ? ABOUT_LINK : '') + (CLOUD_LINKED() ? bar('Next') : bar('Skip: save on this device only', true));
    if (LOCKED()) $('.ob-bar').hidden = true;             // an account is needed; only test mode may skip (2026-12-25)
    accountPage($('#obAcc'), { setup: true, done: () => { const b = $('#obGo'); view.querySelector('.ab-link')?.remove(); if (b) { b.parentNode.hidden = false; b.className = 'btn'; b.parentNode.classList.remove('ob-skip'); b.textContent = 'Next'; nudge(b); } } });
  } else if (k === 'mic') {
    view.innerHTML = head('Check the microphone', 'Your child reads out loud and the app listens. Check it once on this device: listen to a short sentence, then say it back.')
      + '<div id="obMic"></div>' + bar(S.mic?.ok ? 'Next' : 'Skip for now', !S.mic?.ok);
    micCheck({ into: $('#obMic') });
    const ok = () => { const b = $('#obGo'); if (b && view.contains($('#obMic'))) { b.className = 'btn'; b.parentNode.classList.remove('ob-skip'); b.textContent = 'Next'; nudge(b); } };
    document.addEventListener('sc-micok', ok, { once: true });
  } else if (k === 'settings') {
    settings();
    view.querySelector('h1')?.remove(); $('#reset')?.closest('.field')?.remove(); $('#homeRow')?.remove();
    view.insertAdjacentHTML('afterbegin', head('Settings', 'These are the usual choices. You can change them any time in For parents → Settings.'));
    view.insertAdjacentHTML('beforeend', bar('Next'));
  } else {
    view.innerHTML = head('Where should your child start?')
      + `<div class="ob-pick"><button class="card ob-choice" id="obStart"><b>Start from the first lesson</b><span class="sub">For a child who reads few or no characters yet.</span></button>
         <button class="card ob-choice" id="obTest"><b>Find the right level</b><span class="sub">A short test, or choose by how much your child can read.</span></button></div>`;
    $('#obStart').onclick = () => { S.startAt = 0; leave('#home'); };                 // also after a test that found a higher level
    $('#obTest').onclick = () => leave('#setup/test/ask');                             // always the choice, never an old result
    return;
  }
  $('#obGo').onclick = k === 'home' ? goOn : () => leave(nextTo);
}

// A device that was set up before but has no account now: used before accounts were needed, signed out, or the account was deleted.
// The learning record on it is added to the account by the first sync (cloud.js link).
const ABOUT_LINK = '<p class="acc-foot ab-link"><a href="#family/about">About this app</a></p>';
function accountGate() {
  view.innerHTML = `<h1>Parent account</h1><p class="sub ob-sub">A free parent account is needed to use the app. It keeps your child’s progress safe on every device.${hasLearning() ? ' <b>The progress on this device will be added to it.</b>' : ''}</p>
    <div id="obAcc"></div>${ABOUT_LINK}`;
  accountPage($('#obAcc'), { setup: true, done: () => { if (location.hash === '#account') go('#home'); } });   // (a sync may have opened home already)
}

/* ---------- router ---------- */
function route() {
  route.ran = true;
  if (recording) recording.stop();
  stopSound();
  const h = location.hash.slice(1) || 'home';
  if (LOCKED()) {                                                         // no account: only the way to one, About, and the admin's pages
    const open = /^(admin($|\/key$|-out$)|family\/about$|try)/.test(h) || (ADM.isAdmin() && /^(admin-|record|plan|badges-admin|self-read|lessons$|chars$)/.test(h));
    const to = open ? h : S.onb ? 'account' : /^(welcome|setup\/(home|account)$)/.test(h) ? h : h.startsWith('setup/') ? 'setup/account' : S.obResume && FROM_ICON() ? 'setup/account' : 'welcome';
    if (to !== h) { history.replaceState(history.state, '', '#' + to); return route(); }
  } else if (h === 'account') { history.replaceState(history.state, '', '#home'); return route(); }
  else if (!S.onb && !/^(welcome|setup\/|admin|record|plan|family|badges)/.test(h)) { history.replaceState(history.state, '', S.obResume && FROM_ICON() ? '#setup/' + S.obResume : '#welcome'); return route(); }
  if (h === 'admin-out') { history.replaceState(history.state, '', '#home'); adminOut(); return route(); }              // Sign out on the Choose Voices page comes here
  $('#backBtn').hidden = h === 'home' || h === 'account' || h.startsWith('welcome'); fitSoon();
  $('#famBtn').hidden = h !== 'home';
  if (h.startsWith('lesson-') && needReview()) { history.replaceState(history.state, '', '#review/' + h.split('/')[0]); review(h.split('/')[0]); }   // today's review comes first
  else if (h.startsWith('lesson-') && !S.met && !Object.keys(S.done).length && !S.cur && C.people) { history.replaceState(history.state, '', '#people/' + h); people(h); }
  else if (h.startsWith('lesson-') && S.cur?.id !== h.slice(7).split('/')[0] && (lessonById[h.slice(7).split('/')[0]]?.newPeople || []).some(k => !S.metP?.[k] && C.people?.[k])) {
    const L = lessonById[h.slice(7).split('/')[0]]; history.replaceState(history.state, '', '#meet/' + h); people(h, L.newPeople.filter(k => !S.metP?.[k] && C.people?.[k]));
  }
  else if (h.startsWith('meet/')) { const t = h.slice(5), L = lessonById[t.slice(7).split('/')[0]]; people(t, L?.newPeople || []); }
  else if (h.startsWith('people')) people(h.split('/').slice(1).join('/') || '');
  else if (h.startsWith('lesson-')) { const [id, step, sub] = h.slice(7).split('/'); lesson(id, step == null ? null : +step, sub == null ? null : +sub); }
  else if (h === 'account') accountGate();
  else if (h.startsWith('welcome')) welcome(h.split('/')[1]);
  else if (h.startsWith('setup/')) setup(h.split('/')[1]);
  else if (h === 'topics') { history.replaceState(history.state, '', '#home'); return route(); }
  else if (h.startsWith('topic-')) { const [id, step, sub] = h.slice(6).split('/'); lesson(id, step == null ? null : +step, sub == null ? null : +sub, true); }
  else if (h.startsWith('review')) { const [, t, sub] = h.split('/'); review(t, sub == null || sub === '' ? null : +sub); }
  else if (h.startsWith('family')) family(h.split('/')[1]);
  else if (h === 'lessons') lessonsPage();
  else if (h === 'chars') chars();
  else if (['parent', 'settings'].includes(h)) family(h === 'parent' ? 'report' : h);
  else if (h === 'admin' || h === 'admin/key') adminPage(h === 'admin/key');                                     // no link in the app: the owner types /#admin, or taps the version on About five times
  else if (h === 'admin-settings' && ADM.isAdmin()) adminSettings();
  else if (h === 'admin-usage' && ADM.isAdmin()) adminUsage();
  else if (h === 'admin-accounts' && ADM.isAdmin()) adminAccounts();
  else if (h === 'self-read' || h.startsWith('self-read/')) { if (ADM.isAdmin()) selfReadTry(...h.split('/').slice(1)); else go('#admin'); }
  else if (h === 'try' || h.startsWith('try/')) { if (ADM.isAdmin()) tryPage(...h.split('/').slice(1)); else go('#admin'); }
  else if (h === 'progress') progress();
  else if (h.startsWith('unit/')) unitPage(+h.slice(5));
  else if (h === 'badges-admin' && ADM.isAdmin()) badgesAdmin();
  else if (h.startsWith('plan/topic') && ADM.isAdmin()) import('./topic-review.js' + new URL(import.meta.url).search).then(m => m.topicPage(view, ADMIN_APP, h.split('/')[1].replace(/^topics?-?/, ''), ADM))
    .catch(e => { view.innerHTML = `<p class="sub">The topic lessons page hit an error. Send this to Claude:</p><pre class="wb-err">${esc(String(e && (e.stack || e.message) || e))}</pre>`; });
  else if (h.startsWith('plan') && ADM.isAdmin()) import('./plan-review.js' + new URL(import.meta.url).search).then(m => m.planPage(view, ADMIN_APP, decodeURIComponent(h.split('/')[1] || ''), ADM))
    .catch(e => { view.innerHTML = `<p class="sub">The Course plan page hit an error. Send this to Claude:</p><pre class="wb-err">${esc(String(e && (e.stack || e.message) || e))}</pre><button class="btn" onclick="location.reload()">Reload</button>`; });
  else if (h.startsWith('record') && ADM.isAdmin()) import('./recorder.js' + new URL(import.meta.url).search).then(m => m.recordPage(view, ADMIN_APP, ADM, decodeURIComponent(h.split('/')[1] || ''), h.split('/')[2]));
  else home();
  window.scrollTo(0, 0);
}

document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go); });
// Keyboard: Enter or Space on things that act like buttons but are not <button>; Esc = the "no" button of the open pop-up.
document.addEventListener('keydown', e => {
  const t = e.target;
  if ((e.key === 'Enter' || e.key === ' ') && t.matches?.('[role="button"]:not(button)')) { e.preventDefault(); t.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  if (e.key === 'Escape') [...document.querySelectorAll('.sheet-wrap')].pop()?.querySelector('[data-n], .row .btn.ghost')?.click();
});
// Chinese text is marked as Chinese, so that a screen reader reads it with a Chinese voice.
const markZh = () => document.querySelectorAll('.zh:not([lang]),.tzg:not([lang]),.hz-title:not([lang])').forEach(x => { x.lang = 'zh-Hans'; });
new MutationObserver(markZh).observe(document.body, { childList: true, subtree: true });
// Back = one step back (the browser's own history: lesson steps are entries). The logo goes home.
let navN = 0;
const markNav = () => { if (history.state?.n == null) history.replaceState({ n: ++navN }, ''); else navN = history.state.n; };   // new entry: one deeper
// The page before this one, worked out from the address (used when the browser has no earlier entry,
// e.g. the app was opened on this page, or the browser dropped old entries — Chrome keeps only 50).
function prevPage(h) {
  let m = h.match(/^#lesson-([\d-]+)\/(\d+)(?:\/(\d+))?$/);
  if (m) { const [, id, st, sub] = m; if (sub > 0) return `#lesson-${id}/${st}/${sub - 1}`; return +st > 0 ? `#lesson-${id}/${st - 1}` : '#home'; }
  m = h.match(/^#topic-([\w-]+)(?:\/(\d+)(?:\/(\d+))?)?$/);
  if (m) { const [, id, st, sub] = m; if (sub > 0) return `#topic-${id}/${st}/${sub - 1}`; return +st > 0 ? `#topic-${id}/${st - 1}` : '#home'; }
  m = h.match(/^#review\/([^/]*)\/(\d+)$/);
  if (m && +m[2] > 0) return `#review/${m[1]}/${m[2] - 1}`;
  if (h.startsWith('#unit/')) return '#progress';
  return '#home';
}
$('#backBtn').onclick = () => {
  const h0 = location.hash;
  const fallback = () => location.replace(prevPage(h0));                // replace, so the browser's own Back keeps working the same way
  if ((history.state?.n || 0) > 0) { let moved = false; addEventListener('hashchange', () => { moved = true; }, { once: true });      // it worked, even if the same page is opened again at once
    history.back(); setTimeout(() => { if (!moved && location.hash === h0) fallback(); }, 400); }
  else fallback();
};
window.addEventListener('hashchange', () => { markNav(); route(); });
history.replaceState({ n: 0 }, '');
setPy(); renderStats(); route();
document.getElementById('boot')?.remove();                                  // the start picture of index.html
// The app is kept on the device (sw.js): it opens without waiting for the network. Set up a little later, so it never slows the start.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || localStorage.getItem('sc.sw'))) setTimeout(async () => {
  try {
    const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    navigator.serviceWorker.ready.then(r => r.active?.postMessage({ admin: ADM.isAdmin() }));
    let seen = Date.now();                                                   // an app left open for hours looks for a new version when it comes back
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - seen > 36e5) { seen = Date.now(); reg.update().catch(() => {}); } });
  } catch (e) { /* not possible here: the app works as before */ }
}, 3000);
if (S.onb && !LOCKED() && !S.mic?.ok && !/^#(admin|record|edit-|scene-|badges|setup)/.test(location.hash)) micCheck({ first: true });
