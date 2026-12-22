// Admin "Record characters": up to three recordings per character, each made on its own (2026-12-22): the character alone
// (always by a person), its example word and the long hint (both optional: synthetic until recorded). A recording is cleaned
// (RNNoise noise removal, silence trimmed, loudness evened out), checked with the speech
// recognizer, encoded to MP3 and saved. These recordings are never replaced by synthesis.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- audio helpers ---------- */
let rnnP = null;
const rnnoise = () => (rnnP ||= import('./vendor/rnnoise/rnnoise.js').then(m => m.Rnnoise.load()));
async function resample(x, from, to) {
  if (from === to) return x;
  const ctx = new OfflineAudioContext(1, Math.max(1, Math.ceil(x.length * to / from)), to);
  const b = ctx.createBuffer(1, x.length, from); b.copyToChannel(x, 0);
  const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start();
  return (await ctx.startRendering()).getChannelData(0);
}
let actx = null, stopRec = null;
const audioCtx = () => (actx ||= new (window.AudioContext || window.webkitAudioContext)());
// Raw recording (the browser's own noise suppression and auto-gain are off: RNNoise and our own levelling do it better).
async function record(onLevel) {
  const ctx = audioCtx(); await ctx.resume();
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  const src = ctx.createMediaStreamSource(stream), proc = ctx.createScriptProcessor(4096, 1, 1), mute = ctx.createGain(); mute.gain.value = 0;
  const chunks = []; let n = 0, floor = 1, speech = false, last = 0; const t0 = ctx.currentTime;
  return new Promise(resolve => {
    const fin = () => {
      if (!stopRec) return; stopRec = null;
      proc.disconnect(); src.disconnect(); mute.disconnect(); stream.getTracks().forEach(t => t.stop());
      const out = new Float32Array(n); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
      resolve({ samples: out, sampleRate: ctx.sampleRate });
    };
    stopRec = fin;
    proc.onaudioprocess = e => {
      const d = e.inputBuffer.getChannelData(0); chunks.push(new Float32Array(d)); n += d.length;
      let s = 0; for (const v of d) s += v * v; const rms = Math.sqrt(s / d.length), t = ctx.currentTime - t0;
      if (t < 0.4) floor = Math.min(floor, rms);
      const thr = Math.max(0.004, floor * 3);
      if (rms > thr && t > 0.1) { speech = true; last = t; }
      onLevel?.(Math.min(1, rms / (thr * 4)));
      if ((speech && t - last > 0.9) || t > 4) fin();
    };
    src.connect(proc); proc.connect(mute); mute.connect(ctx.destination);
  });
}
// Clean a take: denoise → trim → level. Returns null if no voice was found.
async function clean(take) {
  const R = await rnnoise(), N = R.frameSize, SR = 48000;
  const x = await resample(take.samples, take.sampleRate, SR);
  const st = R.createDenoiseState(), len = Math.floor(x.length / N) * N, y = new Float32Array(len), vad = [], rms = [];
  for (let i = 0; i < len; i += N) {
    const f = new Float32Array(N); for (let k = 0; k < N; k++) f[k] = x[i + k] * 32768;
    vad.push(st.processFrame(f));
    let s = 0; for (let k = 0; k < N; k++) { y[i + k] = f[k] / 32768; s += y[i + k] ** 2; }
    rms.push(Math.sqrt(s / N));
  }
  st.destroy();
  const top = Math.max(...rms, 1e-9);
  const voiced = rms.map((r, k) => vad[k] > 0.5 && r > top * 0.06);
  const first = voiced.indexOf(true), lastV = voiced.lastIndexOf(true);
  if (first < 0) return null;
  const a = Math.max(0, first * N - 0.12 * SR), b = Math.min(len, (lastV + 1) * N + 0.22 * SR);
  const z = y.slice(a, b), fade = Math.round(0.012 * SR);
  for (let k = 0; k < fade && k < z.length; k++) { z[k] *= k / fade; z[z.length - 1 - k] *= k / fade; }
  // level: the voiced part to about -20 dBFS, never clipping
  let s = 0, m = 0, peak = 0;
  for (let f = first; f <= lastV; f++) if (voiced[f]) { s += rms[f] ** 2; m++; }
  for (const v of z) peak = Math.max(peak, Math.abs(v));
  const g = Math.min(0.1 / Math.sqrt(s / Math.max(1, m)), 0.95 / Math.max(peak, 1e-6));
  for (let k = 0; k < z.length; k++) z[k] *= g;
  const f0 = Math.floor(a / N);
  return { y48: z, dur: z.length / SR, voiced: voiced.slice(f0, Math.ceil(b / N)), skip: a - f0 * N, N, SR };
}
// "大，大小的大": the character is the first stretch of voice, followed by a pause of at least 0.1 s and then more speech.
function splitFirst(c) {
  const { y48, voiced, skip, N, SR } = c;
  const first = voiced.indexOf(true); if (first < 0) return null;
  let end = first, gap = 0;
  for (let f = first; f < voiced.length; f++) {
    if (voiced[f]) { if (gap >= 10) break; end = f; gap = 0; } else gap++;
  }
  if (gap < 10 || !voiced.slice(end + 1).includes(true)) return null;          // no clear pause after the character
  const stop = Math.min(y48.length, (end + 1) * N - skip + Math.round(0.12 * SR));
  const ch = y48.slice(0, stop), fade = Math.round(0.015 * SR);
  for (let k = 0; k < fade && k < ch.length; k++) ch[ch.length - 1 - k] *= k / fade;
  const dur = ch.length / SR, rest = (y48.length - stop) / SR;
  if (dur < 0.15 || dur > 1.2 || rest < 0.3) return null;
  return ch;
}
async function toMp3(y48, lame) {
  const y = await resample(y48, 48000, 22050), enc = new lame.Mp3Encoder(1, 22050, 48), out = [];
  const pcm = new Int16Array(y.length); for (let k = 0; k < y.length; k++) pcm[k] = Math.max(-1, Math.min(1, y[k])) * 32767;
  for (let k = 0; k < pcm.length; k += 1152) { const b = enc.encodeBuffer(pcm.subarray(k, k + 1152)); if (b.length) out.push(b); }
  const f = enc.flush(); if (f.length) out.push(f);
  const bytes = new Uint8Array(out.reduce((n, b) => n + b.length, 0)); let o = 0; for (const b of out) { bytes.set(b, o); o += b.length; }
  return bytes;
}
function playBuf(y, sr) {
  const ctx = audioCtx(); const b = ctx.createBuffer(1, y.length, sr); b.copyToChannel(y, 0);
  const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start();
}

/* ---------- the page ---------- */
const PARTS = { c: ['Character', 'needed'], w: ['Example word', 'optional'], h: ['Long hint', 'optional'] };
const USE = { c: 'Heard when a child meets the character.', w: 'Heard right after the character.', h: 'Heard in quizzes, to tell characters with the same sound apart.' };
const textOf = (it, p) => p === 'c' ? it.c : p === 'w' ? it.word : it.cue;
const partsOf = it => ['c', ...(it.word && it.word !== it.c ? ['w'] : []), ...(it.cue && it.cue !== it.c ? ['h'] : [])];
export function recordPage(view, app, ADM, startKey, startPart) {
  const items = app.recordItems(), H = () => app.human();
  const has = (it, p) => app.isHuman(p === 'c' ? it.key : textOf(it, p));
  const groups = [...new Set(items.filter(i => !i.lesson).map(i => i.unit))].map(u => ({ unit: u, items: items.filter(i => i.unit === u && !i.lesson) }));
  const extra = items.filter(i => i.lesson); if (extra.length) groups.push({ unit: 'more', items: extra });
  let gi = Math.max(0, groups.findIndex(g => g.items.some(i => i.key === startKey)));
  let cur = groups[gi].items.find(i => i.key === startKey) || null, part = 'c', take = null, busy = false;
  const auto = { next: true };
  const firstTodo = g => g.items.find(i => !H()[i.key]) || g.items[0];
  const pick = (it, p = 'c') => { cur = it; part = partsOf(it).includes(p) ? p : 'c'; take = null; };
  pick(cur || firstTodo(groups[gi]), startPart);

  const render = () => {
    const g = groups[gi], h = H(), all = items.filter(i => h[i.key]).length, it = cur, text = textOf(it, part);
    const readings = items.filter(i => i.c === it.c).length > 1;
    view.innerHTML = `<p class="kicker">Admin · person-recorded sounds</p><h1>Record characters</h1>
      <p class="sub">${all} of ${items.length} characters recorded. Only the character has to be recorded by a person. The word and the hint use the synthetic voice; record them only if they are unclear. A recording is never replaced by voice changes or rebuilds — only by recording it again here.</p>
      <div class="rc-top"><label>Group <select id="rcU">${groups.map((x, i) => `<option value="${i}" ${i === gi ? 'selected' : ''}>${x.unit === 'more' ? 'Other readings and topics' : 'Unit ' + x.unit} (${x.items.filter(q => h[q.key]).length}/${x.items.length})</option>`).join('')}</select></label>
        <label><input type="checkbox" id="rcAuto" ${auto.next ? 'checked' : ''}> Go to the next character after saving</label></div>
      <section class="card rc-card">
        <div class="rc-char"><span class="zh">${esc(it.c)}</span><small>${esc(it.py)}${it.neutral ? ' · light tone' : ''}${readings ? ' · <b>this reading</b>' : ''}</small></div>
        <div class="rc-parts">${partsOf(it).map(p => `<div class="rc-part ${p === part ? 'on' : ''}"><button data-part="${p}" aria-pressed="${p === part}"><small>${PARTS[p][0]} · ${PARTS[p][1]}</small><b class="zh">${esc(textOf(it, p))}</b><span class="rc-src ${has(it, p) ? 'h' : ''}">${has(it, p) ? 'Person' : 'Synthetic'}</span></button><button class="pill sm" data-hear="${p}" aria-label="Hear ${PARTS[p][0]}">▶</button></div>`).join('')}</div>
        <p class="rc-say">Read only: <b class="zh">${esc(text)}</b></p>
        <div class="rc-btns">
          <button class="btn" id="rcRec">🎙 Record <kbd>Space</kbd></button>
          <button class="pill" id="rcPlay" ${take ? '' : 'disabled'}>▶ New recording</button>
          <button class="btn" id="rcSave" ${take && !busy ? '' : 'disabled'}>${take && !take.ok ? 'Save anyway' : 'Save'} <kbd>Enter</kbd></button>
          <button class="pill" id="rcNext">Next <kbd>→</kbd></button>
        </div>
        <p class="hint" id="rcHint">${take ? esc(take.msg) : USE[part] + ' Recording stops by itself when you stop speaking.'}</p>
      </section>
      <div class="rc-grid">${g.items.map(q => `<button data-k="${esc(q.key)}" class="${h[q.key] ? 'h' : ''} ${q.key === it.key ? 'on' : ''}" title="${esc(q.py)}">${esc(q.c)}${q.key !== q.c ? `<small>${esc(q.py)}</small>` : ''}</button>`).join('')}</div>
      <p class="note left">green = the character is recorded by a person. Example words come from the lesson; change them in the Course plan.</p>`;
    bind();
  };
  const hint = t => { const el = view.querySelector('#rcHint'); if (el) el.textContent = t; };
  const go = (it, p) => { if (busy) return; if (stopRec) stopRec(); pick(it, p); render(); };
  const nextItem = () => {
    if (busy) return;
    const g = groups[gi], i = g.items.indexOf(cur), h = H();
    const after = g.items.slice(i + 1).find(q => !h[q.key]) ?? g.items[i + 1];
    if (after) go(after); else if (gi < groups.length - 1) { gi++; go(firstTodo(groups[gi])); } else hint('That was the last one.');
  };
  const doRecord = async () => {
    if (stopRec) return stopRec();
    if (busy) return;
    const btn = view.querySelector('#rcRec'), it = cur, p = part, text = textOf(it, p);
    try {
      btn.classList.add('rec'); btn.innerHTML = '⏹ Listening… read it'; take = null;
      ['#rcSave', '#rcPlay'].forEach(s => { const b = view.querySelector(s); if (b) b.disabled = true; });
      const raw = await record(v => btn.style.setProperty('--l', v));
      if (!btn.isConnected) return;                                          // another character or part was opened meanwhile
      busy = true; hint('Cleaning and checking…');
      const c = await clean(raw);
      if (!c) { busy = false; render(); hint('No voice found. Try again a little louder.'); return; }
      const [lame, y16] = await Promise.all([ADM.loadLame(), resample(c.y48, 48000, 16000)]);
      const [mp3, chk] = await Promise.all([toMp3(c.y48, lame), app.checkPhrase(y16, 16000, text, it.c)]);
      const more = p === 'c' && (c.dur > 1.8 || !!splitFirst(c));           // the character and then something else
      const ok = !more && chk.pct >= 0.6 && chk.charOk;
      const msg = `Heard “${chk.text || 'nothing'}”. ` + (more ? `⚠ Read only “${text}”, once.` : ok ? `✓ Looks right. ${c.dur.toFixed(2)} s.` : `⚠ That doesn’t sound like “${text}”. Listen, then record again or save anyway.`);
      take = { y48: c.y48, mp3, ok, msg };
      busy = false; render(); playBuf(c.y48, 48000);
    } catch (e) {
      busy = false; render();
      hint(e.name === 'NotAllowedError' ? 'Microphone is blocked. Allow it in the browser settings.' : 'Recording failed: ' + e.message);
    }
  };
  const doSave = async () => {
    if (!take || busy) return;
    busy = true; const it = cur, p = part, t = take, text = textOf(it, p); view.querySelector('#rcSave').disabled = true; hint('Saving…');
    try {
      const key = p === 'c' ? it.key : text;
      const h = await ADM.saveHuman(key, p === 'c' ? { py: it.py, neutral: it.neutral } : { of: it.key }, t.mp3, text);
      app.setHuman(key, h, t.mp3); take = null; busy = false;
      app.toast(`Saved ${text}`);
      if (auto.next && p === 'c') nextItem(); else render();
    } catch (e) { busy = false; render(); hint('Saving failed: ' + e.message); }
  };
  const bind = () => {
    view.querySelector('#rcU').onchange = e => { if (busy) return render(); gi = +e.target.value; go(firstTodo(groups[gi])); };
    view.querySelector('#rcAuto').onchange = e => { auto.next = e.target.checked; };
    view.querySelectorAll('[data-part]').forEach(b => b.onclick = () => go(cur, b.dataset.part));
    view.querySelectorAll('[data-hear]').forEach(b => b.onclick = () => app.playKey(b.dataset.hear === 'c' ? cur.key : textOf(cur, b.dataset.hear), textOf(cur, b.dataset.hear)));
    view.querySelector('#rcRec').onclick = doRecord;
    view.querySelector('#rcPlay').onclick = () => take && playBuf(take.y48, 48000);
    view.querySelector('#rcSave').onclick = doSave;
    view.querySelector('#rcNext').onclick = nextItem;
    view.querySelectorAll('.rc-grid button').forEach(b => b.onclick = () => go(items.find(q => q.key === b.dataset.k)));
  };
  const keys = e => {
    if (!view.querySelector('.rc-card') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); doRecord(); }
    else if (e.key === 'Enter') { e.preventDefault(); doSave(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); nextItem(); }
  };
  document.addEventListener('keydown', keys);
  addEventListener('hashchange', () => { document.removeEventListener('keydown', keys); if (stopRec) stopRec(); }, { once: true });
  rnnoise().catch(() => {});
  render();
}

// exported for tests
export const _test = { clean, splitFirst, toMp3, resample };
