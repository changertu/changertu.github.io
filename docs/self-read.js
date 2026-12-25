// "Read it yourself" (course/DESIGN.md 自己读, 2026-12-26): one text a unit from Level 3, only characters already learned, no pinyin,
// no sound; then a few questions in Chinese. The text can be opened again while answering. Data: course/self_read.json → data/self-read.json.
// For now only in Admin → Read it yourself, for the owner to try. Nothing is recorded there.
/** a: helpers of app.js { esc, starRow, loseStar, chime, shuffle }; o: { head, k (0 = the text, 1… = a question), go(k), end(), win(stars) → ms } */
export function selfReadPage(view, t, a, o) {
  const { esc } = a, text = `<article class="sr-text ${esc(t.kind)}" lang="zh-Hans"><h2>${esc(t.title)}</h2>${t.head ? `<p class="sr-head">${esc(t.head)}</p>` : ''}${
    t.paras.map(p => `<p>${esc(p)}</p>`).join('')}${(t.sign || []).map(s => `<p class="sr-sign">${esc(s)}</p>`).join('')}</article>`;
  scrollTo(0, 0);
  if (!o.k) {
    view.innerHTML = `${o.head}<h1 class="step-title">Read it yourself</h1><section class="card sr-card">${text}</section><button class="btn wide big" id="srGo">I’ve read it</button>`;
    view.querySelector('#srGo').onclick = () => o.go(1);
    return;
  }
  const q = t.qs[o.k - 1]; let lost = false, over = false;
  view.innerHTML = `${o.head}<div class="duo think-duo"><section class="card qprompt"><div class="qstar">${a.starRow(1, 1)}</div><h1 class="qtext sr-q" lang="zh-Hans">${esc(q.q)}</h1>
      <button class="linkbtn" id="srBack">Look at the text again</button></section>
    <div class="opts">${a.shuffle(q.options.map((x, i) => i)).map(i => `<button class="opt" data-i="${i + 1}"><span class="zh">${esc(q.options[i])}</span></button>`).join('')}</div></div>`;
  view.querySelector('#srBack').onclick = () => {
    const w = document.createElement('div'); w.className = 'sheet-wrap';
    w.innerHTML = `<div class="sheet sr-sheet" role="dialog" aria-modal="true">${text}<div class="row"><button class="btn" data-n>Close</button></div></div>`;
    document.body.appendChild(w); w.querySelector('[data-n]').onclick = () => w.remove();
  };
  view.querySelectorAll('.opt').forEach(b => b.onclick = () => {
    if (over || b.classList.contains('wrong')) return;
    const ok = +b.dataset.i === q.answer; b.classList.add(ok ? 'right' : 'wrong'); a.chime(ok);
    if (!ok) { if (!lost) { lost = true; a.loseStar(view.querySelector('.qstar')); } return; }
    over = true; const ms = lost ? 0 : o.win?.(view.querySelectorAll('.qstar .on')) || 0;
    setTimeout(() => { if (b.isConnected) (o.k < t.qs.length ? o.go(o.k + 1) : o.end()); }, 1200 + ms);
  });
}
