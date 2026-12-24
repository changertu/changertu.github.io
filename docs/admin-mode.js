// Admin mode: on after signing in at #admin with the admin user name and password (cloud.js adminSignIn). The workbench saves
// and publishes with a GitHub fine-grained token (this repo only; Contents + Actions read/write), kept in Firestore where only
// the admin can read it (admin/config) and copied to this browser's localStorage while signed in; it is used only with api.github.com.
// Used by the Course plan workbench: load and save the plan, publish (rebuild), fix one clip, record characters.
const TOKEN_KEY = 'shadowchinese.admin.token';
// Which repository serves this page: a project site is owner.github.io/<repo>/ (the old dogdad317.github.io/shadowchinese/);
// the organization site changertu.github.io is served at the root by the repository changertu.github.io (2026-12-22).
const ON_GH = location.hostname.endsWith('.github.io'), PATH_REPO = location.pathname.split('/')[1];
const OWNER = ON_GH ? location.hostname.split('.')[0] : 'changertu';
const REPO = ON_GH && PATH_REPO === 'shadowchinese' ? PATH_REPO : `${OWNER}.github.io`;
const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
let token = null;
try { token = localStorage.getItem(TOKEN_KEY); } catch (e) { /* storage blocked */ }
let app = null;
const sheetAudio = new Audio();                                   // helpers handed over by app.js
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const isAdmin = () => !!token;
export const repoUrl = `https://github.com/${OWNER}/${REPO}`;
export function init(helpers) { app = helpers; }

async function gh(path, opts = {}) {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), opts.timeout || 60000);   // never wait forever
  let res;
  try { res = await fetch(path.startsWith('http') ? path : API + path, {
    cache: 'no-store', ...opts, signal: ctl.signal,   // no-store: the same address answers differently by Accept; never reuse one for the other
    headers: { Accept: opts.accept || 'application/vnd.github+json', Authorization: `Bearer ${opts.token || token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
  }); }
  catch (e) { clearTimeout(timer); throw new Error(e.name === 'AbortError' ? `GitHub did not answer in ${Math.round((opts.timeout || 60000) / 1000)} s (${path.split('?')[0]})` : `Could not reach GitHub (${e.message})`); }
  if (res.status === 204) { clearTimeout(timer); return null; }
  const data = await res.json().catch(() => ({}));
  clearTimeout(timer);
  if (res.status === 401 && !opts.token && app?.freshKey) {       // the key was replaced on another device: take the new one, once
    const k = await app.freshKey().catch(() => null);
    if (k && k !== token) { keep(k); return gh(path, opts); }
    throw Object.assign(new Error('The GitHub key no longer works. Open #admin and paste a new one.'), { status: 401 });
  }
  if (!res.ok) { const e = new Error(data.message || `GitHub error ${res.status}`); e.status = res.status; throw e; }
  return data;
}
const b64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = str => Uint8Array.from(atob(str.replace(/\n/g, '')), c => c.charCodeAt(0));
async function getFile(path) {
  try { const d = await gh(`/contents/${encodeURI(path)}?ref=main`); return { sha: d.sha, bytes: unb64(d.content || '') }; }
  catch (e) { if (e.status === 404) return null; throw e; }
}
async function putFile(path, bytes, message) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const cur = await getFile(path);
    try { return await gh(`/contents/${encodeURI(path)}`, { method: 'PUT', body: JSON.stringify({ message, content: b64(bytes), branch: 'main', ...(cur ? { sha: cur.sha } : {}) }) }); }
    catch (e) { if (e.status !== 409 || attempt) throw e; }          // someone else just wrote: retry once
  }
}
async function deleteFile(path, message) {
  const cur = await getFile(path); if (!cur) return;
  await gh(`/contents/${encodeURI(path)}`, { method: 'DELETE', body: JSON.stringify({ message, sha: cur.sha, branch: 'main' }) });
}
async function markOverride(key) {                    // tells every browser to fetch the new file for this clip
  const path = 'docs/data/audio-overrides.json';
  const cur = await getFile(path);
  const map = cur ? JSON.parse(new TextDecoder().decode(cur.bytes) || '{}') : {};
  map[key] = String(Date.now());
  await putFile(path, new TextEncoder().encode(JSON.stringify(map, null, 1)), `Audio redone: ${key}`);
  return map[key];
}
/* ---------- several files in ONE commit (Git Data API), retried if someone else commits first ---------- */
async function commitFiles(files, message) {            // files: [{ path, bytes }]
  for (let attempt = 0; attempt < 3; attempt++) {
    const ref = await gh('/git/ref/heads/main');
    const base = await gh(`/git/commits/${ref.object.sha}`);
    const blobs = await Promise.all(files.map(f => gh('/git/blobs', { method: 'POST', body: JSON.stringify({ content: b64(f.bytes), encoding: 'base64' }) })));
    const tree = await gh('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: base.tree.sha, tree: files.map((f, i) => ({ path: f.path, mode: '100644', type: 'blob', sha: blobs[i].sha })) }) });
    const commit = await gh('/git/commits', { method: 'POST', body: JSON.stringify({ message, tree: tree.sha, parents: [ref.object.sha] }) });
    try { await gh('/git/refs/heads/main', { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) }); return commit.sha; }
    catch (e) { if (e.status !== 422 || attempt === 2) throw e; }   // main moved on: rebuild on top of it
  }
}
// Save one person-recorded sound (the character alone, its example word, or the long hint) and its entry in human-audio.json,
// in one commit. A character's older entry may hold a recorded hint (cue, word): it stays.
export async function saveHuman(key, entry, mp3, label) {
  const path = 'docs/data/human-audio.json';
  const cur = await getFile(path);
  const map = cur ? JSON.parse(new TextDecoder().decode(cur.bytes) || '{}') : {};
  const h = { ...map[key], ...entry, v: String(Date.now()) };
  map[key] = h;
  const sorted = Object.fromEntries(Object.entries(map).sort());
  await commitFiles([{ path: 'docs/audio/' + app.humanFile(key, 'c'), bytes: mp3 }, { path, bytes: new TextEncoder().encode(JSON.stringify(sorted, null, 1)) }], `Recorded: ${label}`);
  return h;
}
export { loadLame };
const dispatch = (workflow, inputs) => gh(`/actions/workflows/${workflow}/dispatches`, { method: 'POST', body: JSON.stringify({ ref: 'main', inputs }) });

/* ---------- the GitHub key ---------- */
const keep = t => { token = t; try { localStorage.setItem(TOKEN_KEY, t); } catch (e) { /* session only */ } };
/** Check a key with GitHub, then turn admin mode on with it. */
export async function useKey(t) {
  t = t.trim();
  const repo = await gh('', { token: t });
  if (!repo.permissions?.push) throw new Error('This key cannot write to the repository.');
  await gh('/actions/workflows', { token: t });      // needs Actions permission
  keep(t);
}
export const localKey = () => token;
export function signOut() { token = null; try { localStorage.removeItem(TOKEN_KEY); } catch (e) { /* ignore */ } }

export const signInHtml = () => `<h1>Admin sign-in</h1>
  <section class="card" style="margin-top:14px"><form id="adminForm" class="adm-in">
    <input id="admU" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="User name" aria-label="User name" value="admin" required>
    <input id="admP" type="password" autocomplete="current-password" placeholder="Password" aria-label="Password" required>
    <p class="status" id="admS" role="alert"></p><button class="btn wide">Sign in</button></form></section>`;
export const keyHtml = (why, has) => `<h1>${has ? 'Replace the GitHub key' : 'One last step: the GitHub key'}</h1>
  <p class="sub">${why || 'Course plan saves and publishes lessons with this key. You do this once: after that, every device needs only your user name and password.'}</p>
  <section class="card" style="margin-top:14px">
    ${token && !has ? '<button class="btn wide big" id="keyHere">Use the key already on this device</button><p class="sub" style="margin:14px 0 6px">Or make a new one:</p>' : ''}
    <ol class="steps-list">
      <li>Open <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub → new fine-grained token</a>. Choose a long expiry.</li>
      <li>Resource owner: <b>${esc(OWNER)}</b>. Repository access: <b>Only select repositories → ${esc(REPO)}</b>.</li>
      <li>Repository permissions: <b>Contents: Read and write</b> and <b>Actions: Read and write</b>.</li>
      <li>Generate it, copy it and paste it here.</li>
    </ol>
    <form id="keyForm" class="adm-in"><input id="tok" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_…" aria-label="GitHub key" required>
      <button class="btn wide">Save the key</button></form>
    <p class="status" id="admS" role="alert"></p>
    <p class="note" style="text-align:left">The key is kept in your Firebase database, where only the admin account can read it, and on devices where you are signed in.</p>
  </section>`;
/* ---------- course plan (admin Course plan page) ---------- */
// The plan is read straight from the repository (not the site copy, which lags a minute behind a save), with the
// fingerprint (blob sha) of course/plan.json. Saving checks that nobody changed the file since: a stale page never
// overwrites newer work.
const PLAN_PATH = 'course/plan.json';
export async function loadPlan() {
  const meta = await gh(`/contents/${PLAN_PATH}?ref=main`, { accept: 'application/vnd.github.object' });
  const plan = await gh(`/contents/${PLAN_PATH}?ref=main`, { accept: 'application/vnd.github.raw' });
  if (!Array.isArray(plan?.lessons)) throw new Error(`GitHub sent something that is not the course plan (${Object.keys(plan || {}).slice(0, 6).join(', ') || 'empty'})`);
  return { plan, sha: meta.sha };
}
async function blobSha(bytes) {                         // git's blob id of these bytes, the same as GitHub reports
  const head = new TextEncoder().encode(`blob ${bytes.length}\0`), all = new Uint8Array(head.length + bytes.length);
  all.set(head); all.set(bytes, head.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1', all))].map(b => b.toString(16).padStart(2, '0')).join('');
}
export async function savePlan(plan, message, baseSha) {
  if (baseSha) {
    const meta = await gh(`/contents/${PLAN_PATH}?ref=main`, { accept: 'application/vnd.github.object' });
    if (meta.sha !== baseSha) { const e = new Error('The course plan was changed somewhere else. Reload this page to get the newest version; your unsaved edits stay in this browser only until then.'); e.code = 'stale'; throw e; }
  }
  const enc = o => new TextEncoder().encode(o), bytes = enc(JSON.stringify(plan, null, 1));
  await commitFiles([{ path: PLAN_PATH, bytes }, { path: 'docs/data/plan.json', bytes: enc(JSON.stringify(plan)) }], message);
  return blobSha(bytes);
}

/* ---------- topic lessons (course/topics.json, Course plan → Topics) ---------- */
const TOPIC_PATH = 'course/topics.json';
// The to-do items (course/todos.json). Every save starts from the file as it is on GitHub now, so items added meanwhile stay.
const TODO_PATH = 'course/todos.json';
const readTodos = f => f ? JSON.parse(new TextDecoder().decode(f.bytes)) : { items: [] };
export async function loadTodos() { return readTodos(await getFile(TODO_PATH)); }
export async function saveTodos(change, message) {
  for (let attempt = 0; ; attempt++) {
    const cur = await getFile(TODO_PATH), data = readTodos(cur); change(data.items);
    try { await gh(`/contents/${TODO_PATH}`, { method: 'PUT', body: JSON.stringify({ message, content: b64(new TextEncoder().encode(JSON.stringify(data, null, 1))), branch: 'main', ...(cur ? { sha: cur.sha } : {}) }) }); return data; }
    catch (e) { if (![409, 422].includes(e.status) || attempt === 3) throw e; await new Promise(r => setTimeout(r, 400 * (attempt + 1))); }
  }
}
export async function loadTopics() {
  const meta = await gh(`/contents/${TOPIC_PATH}?ref=main`, { accept: 'application/vnd.github.object' });
  return { data: await gh(`/contents/${TOPIC_PATH}?ref=main`, { accept: 'application/vnd.github.raw' }), sha: meta.sha };
}
export async function saveTopics(data, message, baseSha) {
  const meta = await gh(`/contents/${TOPIC_PATH}?ref=main`, { accept: 'application/vnd.github.object' });
  if (meta.sha !== baseSha) { const e = new Error('The topic lessons were changed somewhere else. Reload this page to get the newest version, then make your last edits again.'); e.code = 'stale'; throw e; }
  const bytes = new TextEncoder().encode(JSON.stringify(data, null, 1));
  await commitFiles([{ path: TOPIC_PATH, bytes }], message);
  return blobSha(bytes);
}

/* ---------- settings for everyone (Admin → Settings) ---------- */
export const saveAppSettings = data => putFile('docs/data/app-settings.json', new TextEncoder().encode(JSON.stringify(data, null, 1) + '\n'), 'App settings changed in the app');

/* ---------- badges ---------- */
// uploads: [{ path: 'docs/badges/x.png', bytes }]
export async function saveBadges(data, uploads) {
  for (const u of uploads) await putFile(u.path, u.bytes, 'New badge image');
  await putFile('docs/data/badges.json', new TextEncoder().encode(JSON.stringify(data, null, 1) + '\n'), 'Badges updated in the app');
}

// rebuild the app from the saved course (Course plan → Publish): returns the request id for waitRebuild
export async function rebuild() {
  const nonce = 'pub-' + Math.random().toString(36).slice(2, 10);
  await dispatch('rebuild.yml', { nonce });
  return nonce;
}
export async function waitRebuild(nonce, onTick) {
  const t0 = Date.now();
  for (;;) {
    onTick && onTick();
    try {
      const f = await getFile('docs/data/rebuild-status.json');
      if (f) { const st = JSON.parse(new TextDecoder().decode(f.bytes)); if (st.nonce === nonce) return { ok: st.ok, error: st.error || '', newClips: st.newClips || [] }; }
    } catch (e) { /* keep waiting */ }
    if (Date.now() - t0 > 60 * 60e3) throw new Error('No result after 60 minutes. Check the job on GitHub.');
    await new Promise(r => setTimeout(r, 6000));
  }
}
export async function playRepoAudio(file) {
  const f = await getFile('docs/audio/' + file);
  if (f) playBytes(f.bytes);
}

/* ---------- fix one clip ---------- */
let lame = null;
function loadLame() {
  if (lame) return lame;
  lame = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = new URL('./vendor/lamejs/lame.min.js', import.meta.url).href;
    s.onload = () => res(window.lamejs); s.onerror = () => rej(new Error('Could not load the MP3 encoder'));
    document.head.appendChild(s);
  });
  return lame;
}
function tidy(samples, sr) {                          // trim silence, normalise to a clear level
  let peak = 0; for (const v of samples) peak = Math.max(peak, Math.abs(v));
  const thr = Math.max(0.01, peak * 0.06);
  let a = 0, b = samples.length - 1;
  while (a < b && Math.abs(samples[a]) < thr) a++;
  while (b > a && Math.abs(samples[b]) < thr) b--;
  a = Math.max(0, a - Math.round(0.12 * sr)); b = Math.min(samples.length, b + Math.round(0.2 * sr));
  const g = peak > 0 ? 0.89 / peak : 1;
  return samples.slice(a, b).map(v => v * g);
}
async function toMp3(samples, sr) {
  const L = await loadLame();
  const enc = new L.Mp3Encoder(1, sr, 64);
  const pcm = Int16Array.from(samples, v => Math.max(-32768, Math.min(32767, Math.round(v * 32767))));
  const parts = [];
  for (let i = 0; i < pcm.length; i += 1152) { const o = enc.encodeBuffer(pcm.subarray(i, i + 1152)); if (o.length) parts.push(new Uint8Array(o)); }
  const end = enc.flush(); if (end.length) parts.push(new Uint8Array(end));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

function playBytes(bytes) { sheetAudio.pause(); sheetAudio.src = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' })); sheetAudio.play().catch(() => {}); }

// Redo sound: new takes from the voice model (or your own recording) for one clip. Works for a clip in the app and for a
// draft line not in the app yet (the take is made ahead with the file name the build will use; publishing then uses it).
export async function openFix({ key, text, role, onSaved }) {
  let item = app.clipInfo(key);
  const draft = !item;
  if (draft) item = { file: await app.clipFile(key), human: false };
  if (item.human) { app.toast('This is a person’s recording. Re-record it on the recording page.'); location.hash = '#record/' + encodeURIComponent(item.recordKey || key) + '/' + (item.recordPart || 'c'); return; }
  const stem = item.file.replace(/\.mp3$/, '');
  const roleVoice = app.voiceOf(role);
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  const st = app.clipState(key);
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="Redo sound">
    <div class="sheet-head"><div><p class="kicker">Redo sound · ${esc(role)} · voice ${roleVoice}</p><h2 class="sheet-zh">${esc(text)}</h2></div>
      <button class="iconx" data-x aria-label="Close">✕</button></div>
    <button class="pill" data-cur>▶ ${st === 'new' ? 'Version made for the draft' : draft ? 'No clip yet: browser voice' : 'Current sound'}</button>
    ${draft ? '<p class="note left">This line is not in the app yet. The version you pick is used when the lesson is published; lines you leave alone get a voice made then.</p>' : ''}
    <h3>Make new versions</h3>
    <div class="fixrow"><label>Say it as <input id="sayAs" placeholder="${esc(text)}" autocomplete="off"></label>
      <label>Voice <input id="fxVoice" inputmode="numeric" placeholder="${roleVoice}" autocomplete="off"></label></div>
    <p class="note left">“Say it as”: type a homophone or other wording to fix a wrong reading; the app still shows the original text.</p>
    <button class="btn" data-gen>Make 3 new versions</button>
    <div id="cands" class="cands"></div>
    <h3>Or record your own</h3>
    <div class="row"><button class="btn ghost" data-rec>● Record</button><button class="btn ghost" data-play disabled>▶ Play back</button><button class="btn" data-save disabled>Save recording</button></div>
    <p class="status" id="fxStatus"></p>
  </div>`;
  document.body.appendChild(wrap);
  const $ = s => wrap.querySelector(s);
  const status = t => { $('#fxStatus').textContent = t; };
  let closed = false, take = null, mp3 = null;
  // Any version can be played, and swapped for another, as long as the panel is open (2026-12-22). inUse: the bytes children hear now.
  let inUse = null, before = null, saving = null, cands = [];
  const mark = () => $('#cands').querySelectorAll('[data-u]').forEach(b => { const on = cands[+b.dataset.u] === inUse; b.disabled = !!saving || on; b.textContent = on ? '✓ In use' : 'Use this'; });
  // the candidate files on GitHub are only a hand-over: removed when the panel closes after a choice
  const tidyUp = async () => { try { await saving; const d = await getFile(`docs/candidates/${stem}.json`); if (!d) return;
    for (const c of JSON.parse(new TextDecoder().decode(d.bytes)).candidates) await deleteFile(`docs/candidates/${c.file}`, 'Remove used candidates');
    await deleteFile(`docs/candidates/${stem}.json`, 'Remove used candidates'); } catch (e) { /* the next new versions overwrite them */ } };
  const close = () => { if (closed) return; if (cands.includes(inUse) || saving) tidyUp(); closed = true; sheetAudio.pause(); if (app.isRecording()) app.stopRecording(); wrap.remove(); };
  wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-x]')) close(); });
  $('[data-cur]').onclick = () => app.playKey(key, text);

  const useBytes = async (bytes, label) => {
    status('Saving…');
    await putFile(`docs/audio/${item.file}`, bytes, `Audio redone (${label}): ${key}`);
    const v = await markOverride(key);
    app.setOverride(key, v, bytes); inUse = bytes; $('[data-cur]').textContent = '▶ Current sound'; mark();
    status(draft ? 'Saved. It is used when this lesson is published.' : 'Saved. Everyone hears the new sound after the site updates (about 1 minute).');
    onSaved && onSaved();
  };

  $('[data-gen]').onclick = async (e) => {
    const btn = e.currentTarget; btn.disabled = true;
    const nonce = Math.random().toString(36).slice(2, 10);
    try {
      await dispatch('clip.yml', { key, say_as: $('#sayAs').value.trim(), voice: $('#fxVoice').value.trim(), nonce });
    } catch (err) { status('Could not start the job: ' + err.message); btn.disabled = false; return; }
    const t0 = Date.now();
    const tick = async () => {
      if (closed) return;
      status(`Making 3 versions on GitHub… ${Math.round((Date.now() - t0) / 1000)} s (usually 1–2 min)`);
      let info = null;
      try { const f = await getFile(`docs/candidates/${stem}.json`); if (f) info = JSON.parse(new TextDecoder().decode(f.bytes)); } catch (err) { /* keep polling */ }
      if (info && info.nonce === nonce) return showCands(info);
      if (Date.now() - t0 > 8 * 60e3) { status('No result after 8 minutes. Check the job on GitHub.'); btn.disabled = false; return; }
      setTimeout(tick, 6000);
    };
    tick();
    async function showCands(info) {
      btn.disabled = false;
      status(`Ready${info.sayAs !== info.text ? ` (read as “${info.sayAs}”)` : ''}. Listen and pick one.`);
      const [old, ...files] = await Promise.all([before ? null : getFile(`docs/audio/${item.file}`).catch(() => null), ...info.candidates.map(c => getFile(`docs/candidates/${c.file}`))]);
      if (!before && old) { before = old.bytes; inUse ??= before; }                  // the sound from before: also a choice, to go back
      cands = [...files.map(f => f.bytes), ...(before ? [before] : [])];
      const row = (i, name, note) => `<div class="cand"><button class="pill" data-p="${i}">▶ ${name}</button><small>${note}</small><button class="btn" data-u="${i}">Use this</button></div>`;
      $('#cands').innerHTML = info.candidates.map((c, i) => row(i, `Version ${i + 1}`, c.soundError === 0 ? 'checker heard it exactly' : 'checker: ' + Math.round((1 - c.soundError) * 100) + '% match')).join('')
        + (before ? row(files.length, 'Sound before', 'as it was when you opened this') : '');
      mark();
      $('#cands').querySelectorAll('[data-p]').forEach(b => b.onclick = () => playBytes(cands[+b.dataset.p]));
      $('#cands').querySelectorAll('[data-u]').forEach(b => b.onclick = async () => {
        if (saving) return;
        saving = useBytes(cands[+b.dataset.u], 'new take'); mark(); btn.disabled = true;
        try { await saving; } catch (err) { status('Saving failed: ' + err.message); }
        saving = null; btn.disabled = false; mark();
      });
    }
  };

  $('[data-rec]').onclick = async (e) => {
    const btn = e.currentTarget;
    if (app.isRecording()) { app.stopRecording(); return; }
    btn.textContent = '■ Stop'; status('Recording… read it clearly.');
    try {
      const t = await app.record({ maxSecs: 15 });
      const clean = tidy(t.samples, t.sampleRate);
      take = { samples: clean, sampleRate: t.sampleRate };
      mp3 = await toMp3(clean, t.sampleRate);
      $('[data-play]').disabled = false; $('[data-save]').disabled = false;
      status(`Recorded ${(clean.length / t.sampleRate).toFixed(1)} s. Play it back, then save.`);
    } catch (err) { status('Recording failed: ' + err.message); }
    btn.textContent = '● Record again';
  };
  $('[data-play]').onclick = () => mp3 && playBytes(mp3);
  $('[data-save]').onclick = async (e) => {
    const sb = e.currentTarget; sb.disabled = true;
    try { await useBytes(mp3, 'recording'); } catch (err) { status('Saving failed: ' + err.message); sb.disabled = false; }
  };
}
