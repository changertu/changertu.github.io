// The practice step from Level 3 (course/DESIGN.md 每课流程 4b, 2026-12-25): one question a page, tapping only, Chinese only.
//   fillWord      pick the word for the gap            { s: '…＿＿…', options, answer }
//   connector     pick the linking words (two gaps)    { s: '＿＿…，…＿＿…', options: ['因为……所以', …], answer }
//   reorder       put the words in order               { pieces, end: '。', also: [other right sentences] }
//   fixError      tap the wrong word, pick the right   { pieces, bad, options, answer }
//   sentenceOrder what happened first?                 { sentences }
// answer and bad count from 1. The options are shuffled here. First try right: 1 star; any mistake loses it, and the child goes on
// until it is right (word order: the right answer is shown after 3 tries).
export const KINDS = ['fillWord', 'connector', 'reorder', 'fixError', 'sentenceOrder'];
export const itemsOf = ex => (ex || []).filter(e => KINDS.includes(e.type)).flatMap(e => (e.qs || []).map(q => ({ t: e.type, ...q })));
const GAP = /＿+/, TITLE = {                     // only where the page does not show what to do (2026-12-25)
  fixError: 'One word is wrong. Tap it.', sentenceOrder: 'What happened first? Tap in order.' };
const TAIL = /[，。！？、：；]+$/, bare = s => s.replace(/[，。！？、：；\s]/g, '');

/** a: helpers from app.js { esc, starRow, loseStar, chime, shuffle, nudge, win(stars) → ms to wait }; o: { head, lost (this one was missed before), miss(), next() } */
export function practicePage(view, q, a, o) {
  const { esc } = a, $ = s => view.querySelector(s);
  let over = false, lost = !!o.lost;
  const star = () => `<div class="qstar">${a.starRow(lost ? 0 : 1, 1)}</div>`, tag = TITLE[q.t] ? `<p class="mc-tag" id="pxT">${TITLE[q.t]}</p>` : '';
  const miss = () => { a.chime(false); if (!lost) { lost = true; a.loseStar($('.qstar')); o.miss(); } };
  const right = () => { over = true; a.chime(true); o.right?.(); const ms = lost ? 0 : a.win($('.qstar').querySelectorAll('.stars .on')); const el = view.firstElementChild; setTimeout(() => { if (el.isConnected) o.next(); }, 1500 + ms); };
  const deal = n => { const d = a.shuffle(Array.from({ length: n }, (_, i) => i)); return n > 1 && d.every((v, i) => v === i) ? [...d.slice(1), d[0]] : d; };
  const options = ops => a.shuffle(ops.map((t, i) => i)).map(i => `<button class="opt" data-i="${i + 1}"><span class="zh">${esc(ops[i])}</span></button>`).join('');
  const bindOptions = onRight => view.querySelectorAll('.opt').forEach(b => b.onclick = () => {
    if (over || b.classList.contains('wrong')) return;
    if (+b.dataset.i !== +q.answer) { b.classList.add('wrong'); return miss(); }
    b.classList.add('right'); onRight(q.options[q.answer - 1]); right();
  });

  if (q.t === 'fillWord' || q.t === 'connector') {
    const parts = q.s.split(GAP);
    view.innerHTML = o.head + `<div class="duo think-duo px"><section class="card qprompt">${tag}${star()}<p class="px-s zh">${parts.map(esc).join('<span class="px-gap"></span>')}</p></section>
      <div class="opts">${options(q.options)}</div></div>`;
    return bindOptions(w => { const ws = q.t === 'connector' ? w.split(/…+/) : [w]; view.querySelectorAll('.px-gap').forEach((g, i) => { g.textContent = ws[i] ?? ''; g.classList.add('ok'); }); });
  }

  if (q.t === 'fixError') {
    view.innerHTML = o.head + `<div class="duo think-duo px"><section class="card qprompt">${tag}${star()}<p class="px-s zh px-fix">${q.pieces.map((p, i) => `<button data-p="${i + 1}">${esc(p)}</button>`).join('')}</p></section><div class="opts" id="pxO"></div></div>`;
    let tries = 0, found = false;
    const pick = b => {
      found = true; b.classList.add('bad'); $('#pxT').textContent = 'Now pick the right word';
      $('#pxO').innerHTML = options(q.options);
      bindOptions(w => { b.textContent = w + (q.pieces[q.bad - 1].match(TAIL)?.[0] || ''); b.classList.remove('bad'); b.classList.add('ok'); });
    };
    view.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
      if (found) return;
      if (+b.dataset.p === +q.bad) return pick(b);
      miss(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
      if (++tries >= 2) pick(view.querySelector(`[data-p="${q.bad}"]`));                  // two wrong taps: show where it is
    });
    return;
  }

  if (q.t === 'reorder') {
    const P = q.pieces, good = [P.join(''), ...(q.also || []).map(bare)].map(bare), end = q.end || '。';
    view.innerHTML = o.head + `<section class="card order-card solo px">${tag}${star()}<div class="ord-slots" id="slots" aria-label="Your sentence"></div>
      <div class="ord-pool" id="pool">${deal(P.length).map(i => `<button class="ord-t" data-i="${i}"><b>${esc(P[i])}</b></button>`).join('')}</div><div class="actionbar" id="pxN" hidden><button class="btn wide big">Next</button></div></section>`;
    const slots = $('#slots'), pool = $('#pool'); let tries = 0; a.tipOrder?.(pool);
    const text = () => [...slots.children].map(b => P[+b.dataset.i]);
    view.querySelectorAll('.ord-t').forEach(b => b.onclick = () => {
      if (over || slots.querySelector('.wrong')) return;
      if (b.parentNode === slots) { pool.append(b); return; }
      slots.append(b); if (slots.children.length < P.length) return;
      const got = text();
      if (good.includes(bare(got.join('')))) { slots.classList.add('right'); slots.insertAdjacentHTML('beforeend', `<b class="px-end">${esc(end)}</b>`); return right(); }
      // the pieces from the first wrong one go back (compared with the right sentence they agree with the longest)
      const keep = Math.max(...good.map(g => { let s = '', n = 0; for (const w of got) { s += bare(w); if (!g.startsWith(s)) break; n++; } return n; }));
      miss(); tries++; const off = [...slots.children].slice(keep); off.forEach(x => x.classList.add('wrong'));
      setTimeout(() => {
        if (!slots.isConnected) return;
        if (tries < 3) return off.forEach(x => { x.classList.remove('wrong'); pool.append(x); });
        over = true; pool.innerHTML = ''; slots.innerHTML = P.map(p => `<span class="ord-t"><b>${esc(p)}</b></span>`).join('') + `<b class="px-end">${esc(end)}</b>`;
        $('#pxN').hidden = false; $('#pxN button').onclick = o.next; a.nudge($('#pxN button'));
      }, 1000);
    });
    return;
  }

  // sentenceOrder: the sentences stay where they are; tapping gives them their number
  const N = q.sentences.length, picked = []; let tries = 0, wait = false;
  view.innerHTML = o.head + `<section class="card px px-so">${tag}${star()}<div class="px-list">${deal(N).map(i => `<button class="px-l" data-i="${i}"><i></i><span class="zh">${esc(q.sentences[i])}</span></button>`).join('')}</div>
    <div class="actionbar" id="pxN" hidden><button class="btn wide big">Next</button></div></section>`;
  const el = i => view.querySelector(`.px-l[data-i="${i}"]`);
  const draw = () => view.querySelectorAll('.px-l').forEach(b => { const n = picked.indexOf(+b.dataset.i); b.firstElementChild.textContent = n < 0 ? '' : n + 1; b.classList.toggle('on', n >= 0); });
  const settle = () => { const L = $('.px-list'); q.sentences.forEach((_, i) => L.append(el(i))); picked.splice(0, N, ...q.sentences.keys()); draw(); view.querySelectorAll('.px-l').forEach(b => b.classList.add('ok')); };
  view.querySelectorAll('.px-l').forEach(b => b.onclick = () => {
    if (over || wait) return;
    const i = +b.dataset.i, at = picked.indexOf(i);
    if (at >= 0) { picked.splice(at); return draw(); }                                   // tapped again: undo from here
    picked.push(i); if (picked.length === N - 1) picked.push([...q.sentences.keys()].find(x => !picked.includes(x)));   // the last one is clear
    draw(); if (picked.length < N) return;
    const bad = picked.findIndex((x, n) => x !== n);
    if (bad < 0) { settle(); return right(); }
    miss(); tries++; wait = true; picked.slice(bad).forEach(x => el(x).classList.add('no'));
    setTimeout(() => {
      if (!b.isConnected) return;
      view.querySelectorAll('.px-l.no').forEach(x => x.classList.remove('no')); wait = false;
      if (tries < 3) { picked.splice(bad); return draw(); }
      over = true; settle(); $('#pxN').hidden = false; $('#pxN button').onclick = o.next; a.nudge($('#pxN button'));
    }, 1000);
  });
}
