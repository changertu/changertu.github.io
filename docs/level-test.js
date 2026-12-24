// Level test page (For parents → Level test). course/DESIGN.md 水平测试. The rules live in placement.js; the items in data/placement.json.
// Three parts: the adaptive test → the result (start level) → checking the characters of the levels skipped.
let P, app;
// view = the block under the parents' tabs; a test or a check takes the whole page (app.view)
export async function levelTestPage(view, a, q) {
  app = a; P ||= await import('./placement.js' + q);
  const { S } = app, R = S.placement?.v === 2 ? S.placement : null;                 // results of the first version (never above L1) are ignored
  // pages (in the address, so Back goes one page back): the result, if there is one → /ask the question to the parents → /start what the test is
  const page = location.hash.split('/')[2];
  if (page === 'start' && parent) return intro(view);
  if (!R || page) return ask(view);
  view.innerHTML = `${resultHtml(R)}<button class="btn ghost" id="ltAgain">Test again</button>`;
  app.$('#ltAgain').onclick = () => app.go('#family/test/ask');
  bindResult(app.view);
}
let parent = null;                                                                    // the parents' answer (one of P.PARENT)
let ver = '1';
const data = () => fetch('data/placement.json', { cache: 'no-cache' }).then(r => r.json()).then(d => { ver = d.v || '1'; return d; });
const appTop = () => Math.max(...app.C.lessons.map(L => L.level));                    // the highest level with lessons in the app today
const here = view => () => view.isConnected && /^#family\/test/.test(location.hash) && !!view.querySelector('.lt-run');
const clipOf = it => it.a ? () => app.playFile('audio/' + it.a + '?v=' + ver, app.S.settings.rate) : () => app.speak(app.cueFor(it.c));
const cueOf = it => it.cue || (app.charPy[it.c] ? app.cueFor(it.c) : '');
const canHear = it => !it.no && (!!it.a || !!(app.charPy[it.c] && app.AUDIO[app.cueFor(it.c)]));

// hear a character → tap it: 6 choices and "I don't know". Neutral: no stars, no right answer shown.
function pick(view, it, pool, top) {
  const { esc, tzg, ICON, shuffle, toneless } = app;
  const play = clipOf(it), cue = cueOf(it);
  // 5 wrong answers that make the child look twice: up to 2 homophones, look-alikes, and only then characters of the same level
  const h = shuffle([...(it.h || '')]).slice(0, 2), s = shuffle([...(it.s || '')].filter(c => !h.includes(c))).slice(0, 5 - h.length);
  const rest = shuffle(pool.filter(x => x.c !== it.c && !cue.includes(x.c) && !h.includes(x.c) && !s.includes(x.c) && toneless(x.py) !== toneless(it.py)).map(x => x.c));
  const opts = shuffle([it.c, ...h, ...s, ...rest].slice(0, 6));
  return new Promise(res => {
    view.innerHTML = `<div class="lt-run">${top}<div class="duo qduo"><div class="duo-a q-look"><button class="round huge listen" id="again" aria-label="Hear it again">${ICON.speaker}</button></div>
      <div class="duo-b"><div class="quiz tiles n6">${opts.map(o => `<button data-o="${esc(o)}" aria-label="${esc(o)}">${tzg(o)}</button>`).join('')}</div>
      <p class="q-hint">Tap what you hear</p><button class="btn ghost" id="idk">I don’t know</button></div></div></div>`;
    let end = false;
    const done = (ok, el) => { if (end) return; end = true; app.stopSound(); el?.classList.add('picked'); setTimeout(() => res(ok), 350); };
    app.$('#again').onclick = play; app.$('#idk').onclick = () => done(false);
    view.querySelectorAll('.quiz button').forEach(b => b.onclick = () => done(b.dataset.o === it.c, b));
    play();
  });
}
// read a word aloud (L3+): two tries, tones not judged
function read(view, it, top, sound) {
  const { esc, $ } = app;
  return new Promise(res => {
    view.innerHTML = `<div class="lt-run">${top}</div><div class="duo"><section class="card lt-card"><div class="lt-word zh">${esc(it.w)}</div><p class="q-hint">Read it out loud</p></section></div>${app.recDock({ hear: false, me: false, next: true, nextLabel: 'I don’t know', nextAria: 'I don’t know' })}`;
    let tries = 0, end = false;
    const done = ok => { if (!end) { end = true; res(ok); } };
    $('#nx').onclick = () => { app.stopRecording(); done(false); };
    $('#mic').onclick = async () => {
      const r = await app.listenOnce({ mic: $('#mic'), hint: { set textContent(t) { if (/blocked|No microphone|could not|failed/.test(t)) app.toast(t); } }, pg: $('#pg'), maxSecs: 3, prompt: '' });
      if (end || !$('.lt-card')) return;
      if (!r) return app.nudge($('#mic'));
      app.keepTake(r.take); tries++;
      if (sound(r.text).includes(sound(it.w))) { $('.lt-card').classList.add('good'); setTimeout(() => done(true), 500); }
      else if (tries >= 2) done(false);
      else { $('.lt-card').classList.add('shake'); setTimeout(() => $('.lt-card')?.classList.remove('shake'), 400); app.nudge($('#mic')); }
    };
    app.nudge($('#mic'));
  });
}

// Page 1, the parent's own guess: a soft correction of the result; "none" needs no test at all (placement.js PARENT).
function ask(view) {
  const { S, esc } = app;
  view.innerHTML = `<h2 class="lt-q">What can your child read alone?</h2>
    <p class="sub">Listed from easy to hard. Tap the last one your child can read without pinyin.</p>
    <div class="lt-ask">${P.PARENT.map(o => `<button data-k="${o.k}" class="${o.zh ? '' : 'plain'}"><b>${esc(o.label)}</b>${o.chars ? `<small>${o.chars}<i> chars</i></small>` : ''}${o.zh ? `<span class="zh">${esc(o.zh)}</span>` : ''}${app.ICON.chev}</button>`).join('')}</div>`;
  view.querySelectorAll('.lt-ask button').forEach(b => b.onclick = () => {
    parent = P.PARENT.find(x => x.k === b.dataset.k);
    if (!parent.skip) return app.go('#family/test/start');
    S.placement = { v: 2, level: 0, top: 6, n: 0, right: 0, known: [], parent: parent.k, ts: Date.now() }; S.gapRun = null; S.startAt = 0;
    app.save(); history.replaceState(history.state, '', '#family/test'); app.reload();
  });
}
// Page 2: what the test is. Start is the main action; Skip goes home and saves nothing.
function intro(view) {
  const { S, $, ICON } = app, row = (ic, t, d) => `<li><span>${ic}</span><div><b>${t}</b><small>${d}</small></div></li>`;
  view.innerHTML = `<div class="lt-intro"><section class="card">
      <h2>Find the right level</h2><p class="lt-time">3–6 minutes · up to ${P.RULES.MAX} questions</p>
      <ul>${row(ICON.speaker, 'Listen and tap', 'Hear a character, then tap it.')}
        ${row(ICON.mic, 'Read out loud', S.mic?.ok ? 'Words, at higher levels only.' : 'Words, at higher levels only. The microphone is not set up yet (see Mic check).')}
        ${row(ICON.chart, 'Harder or easier', 'Adapts to your child’s answers.')}</ul>
      <p class="lt-tip"><b>Let your child answer alone.</b> “I don’t know” is a good answer too.</p></section>
    <div class="lt-ops2"><button class="btn big wide" id="ltGo">Start the test</button><button class="btn ghost wide" id="ltSkip">Skip for now</button></div></div>`;
  $('#ltGo').onclick = () => run(app.view, parent); $('#ltSkip').onclick = () => app.go('#home');
  app.nudge($('#ltGo'));
}

async function run(view, parent) {
  view.innerHTML = '<div class="lt-run"></div>';                                       // leave the start page at once, before the data arrives
  const { S } = app, D = await data();
  const { pinyin } = await import('./vendor/pinyin-pro/index.mjs');
  const sound = t => ' ' + pinyin(t.replace(/[^\u4e00-\u9fff]/g, ''), { toneType: 'none', type: 'array' }).join(' ').replace(/ü/g, 'v') + ' ';
  const top = S.mic?.ok ? D.levels.length - 1 : D.pick;                                // no microphone: only the listening levels
  const levels = D.levels.map(l => l.chars.map(x => x.d)), A = [], used = new Set(), alive = here(view);
  const items = l => (l <= D.pick ? D.levels[l].chars.filter(canHear) : D.levels[l].words);
  while (!P.finished(A, levels, top, parent.m)) {
    const l = P.nextLevel(A, top, parent.from), mode = l <= D.pick ? 'pick' : 'read';
    const it = app.shuffle(items(l).filter(x => !used.has(x.c || x.w)))[0]; used.add(it.c || it.w);
    const bar = `<div class="lt-prog"><h1 class="step-title">Level test</h1><div class="progress"><i style="width:${Math.round(A.length / P.RULES.MAX * 100)}%"></i></div></div>`;
    const ok = mode === 'pick' ? await pick(view, it, items(l), bar) : await read(view, it, bar, sound);
    if (!alive()) return;                                                              // left the test
    A.push({ level: l, d: it.d, mode, ok, x: it.c || it.w });
  }
  app.stopSound();
  const E = P.estimate(A, levels, top, parent.m), asked = Math.max(...A.map(a => a.level));
  S.placement = { v: 2, level: E.level, top, max: D.levels.length - 1, sure: +E.sure.toFixed(2), n: A.length, right: A.filter(a => a.ok).length, known: E.known.slice(0, asked + 1).map(x => Math.round(x * 100)), ts: Date.now(),
    parent: parent.k, far: P.far(A, levels, top, parent.m) ? (P.estimate(A, levels, top).level > parent.m ? 'above' : 'below') : '' };
  // characters answered wrong below the start level are known gaps already: checking the levels skipped starts with them
  S.gapRun = E.level > 0 ? { wrong: A.filter(a => !a.ok && a.mode === 'pick' && a.level < E.level).map(a => a.x), lv: Math.min(E.level - 1, D.pick), page: 0, counts: [], miss: 0, from: Math.min(E.level - 1, D.pick), unknown: [], checked: 0 } : null;
  app.save(); app.chime(true);
  history.replaceState(history.state, '', '#family/test'); app.reload();
}

function resultHtml(R) {
  const { S, C, esc } = app, top = R.top ?? 6, over = R.level > top, first = C.lessons.find(L => L.level === R.level), G = S.gapRun;
  const at = (S.startAt || 0) === R.level;
  const title = over ? `Level L${top} or above` : `Start at level L${R.level}`;
  const note = over && top < 6 && !S.mic?.ok && top < (R.max ?? 6) ? 'Set up the microphone (Mic check) and test again to find the exact level.'
    : !first ? `The app has lessons up to L${appTop()} today, so this level’s lessons are not ready yet.` : '';
  return `<section class="card lt" id="ltRes"><p class="lt-res"><b>${title}</b> <span class="sub">${new Date(R.ts).toLocaleDateString()} · ${R.n ? `${R.right} of ${R.n} right` : 'no test needed'}</span></p>
    ${R.lowered != null ? `<p class="lt-warn">The test said L${R.lowered}, but too many characters of L${R.level} turned out to be unknown, so L${R.level} is the better start.</p>`
      : R.far ? `<p class="lt-warn">The answers were much ${R.far === 'above' ? 'better' : 'weaker'} than what you told us. ${R.far === 'above' ? 'If your child had help or guessed, test again, or check the earlier characters below: that corrects the level.' : 'If the sound was off or your child was tired, test again another day.'}</p>` : ''}
    ${R.known.length ? '<p class="sub">Characters known, estimated:</p>' : ''}<ul class="lt-known">${R.known.map((k, l) => `<li><span>L${l}</span><div class="progress"><i style="width:${k}%"></i></div><span>≈ ${k}%</span></li>`).join('')}</ul>
    ${note ? `<p class="sub">${note}</p>` : ''}
    ${first && R.level > 0 ? (at ? `<p>${app.ICON.check} Lessons start at L${R.level} (lesson ${esc(first.id)}). <button class="link" id="ltUndo">Start at L0 instead</button></p>`
      : `<button class="btn ${G && !G.done ? 'ghost' : ''}" id="ltUse">Start lessons at L${R.level} (lesson ${esc(first.id)})</button>`) : ''}
    ${G ? gapHtml(G) : ''}</section>`;
}
function gapHtml(G) {
  const n = G.unknown.length;
  if (G.done) return `<p>${app.ICON.check} Earlier levels checked: ${n ? `<b>${n}</b> characters to learn, added to the daily review a few at a time` : 'nothing missing'}.</p>${n ? `<p class="weak">${app.esc(G.unknown.join(''))}</p>` : ''}`;
  return `<p class="sub">A test only samples each level, so some characters of the earlier levels can still be missing. Check them together: tap the ones your child can’t read, and they go into the daily review. About ${Math.max(1, Math.round((G.from + 1) * 4))} minutes; you can stop and go on later.</p>
    <button class="btn" id="ltGap">${G.checked ? 'Go on checking' : 'Check the earlier characters'}</button>`;
}
function bindResult(view) {
  const { S, $ } = app;
  const use = l => { S.startAt = l; app.save(); app.reload(); };
  if ($('#ltUse')) $('#ltUse').onclick = () => use(S.placement.level);
  if ($('#ltUndo')) $('#ltUndo').onclick = () => use(0);
  if ($('#ltGap')) $('#ltGap').onclick = () => gaps(view);
}

// The levels skipped, from the highest down. Each page: tap the ones not known, then GAP.CHECK of the others are checked by listening;
// a mistake there is unknown too, and the same page is checked further until a pair is right.
async function gaps(view) {
  view.innerHTML = '<div class="lt-run"></div>';
  const { S, $, esc, tzg, shuffle } = app, G = S.gapRun, D = await data(), alive = here(view);
  const next = () => { G.lv--; G.page = 0; G.counts = []; G.miss = 0; };
  while (G.lv >= 0) {
    G.miss ??= 0; const chars = D.levels[G.lv].chars, pages = P.gapPages(chars);
    if (P.gapDone(G.counts, pages.length, G.lv)) {                                            // this level is done; pages not shown count as known
      known(pages.slice(G.page).flat().map(x => x.c).filter(c => !G.wrong.includes(c)));
      miss(pages.slice(G.page).flat().map(x => x.c).filter(c => G.wrong.includes(c)));
      next(); app.save(); continue;
    }
    const pg = pages[G.page], off = new Set(pg.map(x => x.c).filter(c => G.wrong.includes(c)));
    await new Promise(res => {
      view.innerHTML = `<div class="lt-run"><div class="lt-prog"><h1 class="step-title">Tap the ones you can’t read <span class="sub">L${G.lv} · page ${G.page + 1} of ${pages.length}</span></h1></div>
        <div class="lt-grid">${pg.map(x => `<button data-c="${esc(x.c)}" aria-pressed="${off.has(x.c)}" class="${off.has(x.c) ? 'off' : ''}">${tzg(x.c)}</button>`).join('')}</div>
        <div class="lt-foot"><button class="btn wide" id="gNext">Next</button></div></div>`;
      view.querySelectorAll('.lt-grid button').forEach(b => b.onclick = () => { const c = b.dataset.c; off.has(c) ? off.delete(c) : off.add(c); b.classList.toggle('off', off.has(c)); b.setAttribute('aria-pressed', off.has(c)); });
      $('#gNext').onclick = res;
    });
    if (!alive()) return;
    const rest = shuffle(pg.filter(x => !off.has(x.c) && canHear(x)));
    for (let clean = 0; rest.length && clean < P.GAP.CHECK;) {
      const it = rest.pop();
      const ok = await pick(view, it, chars, '<div class="lt-prog"><h1 class="step-title">Quick check</h1></div>');
      if (!alive()) return;
      if (ok) clean++; else { off.add(it.c); clean = 0; }
    }
    miss([...off]); known(pg.map(x => x.c).filter(c => !off.has(c)));
    G.miss += off.size; G.counts.push(off.size); G.page++; G.checked += pg.length;
    if (P.tooMany(G.miss, chars.length)) { G.start = G.lv; next(); }                        // not really known: lessons start here, no need to look further at this level
    app.save();
  }
  if (G.start != null && G.start < S.placement.level) {                                 // these characters are taught in the lessons, not in the review
    S.placement.lowered = S.placement.level; S.placement.level = G.start; S.placement.known = []; if (S.startAt > G.start) S.startAt = G.start;
    const taught = new Set(D.levels.slice(G.start).flatMap(l => l.chars.map(x => x.c)));
    app.dropGaps(G.unknown.filter(c => taught.has(c))); G.unknown = G.unknown.filter(c => !taught.has(c));
  }
  G.done = true; app.save(); app.chime(true); app.reload();
}
function miss(cs) { const G = app.S.gapRun; for (const c of cs) if (!G.unknown.includes(c)) G.unknown.push(c); app.addGaps(cs); }
function known(cs) { app.addKnown(cs); }
