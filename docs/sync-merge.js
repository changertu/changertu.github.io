// Merging two copies of a child's learning record (course/DESIGN.md 账号与同步, 2026-12-22).
// "local" is this device's record, "remote" the copy in the parent's account, "base" the last copy both agreed on
// (null when this device has never synced with this account: then the two are separate histories and add up).
// A part changed on one side only takes that side; a part changed on both sides is merged by the rules below.

// About this device, never sent to the account. (heard: the words the speech checker heard, no longer kept since 2026-12-26; listed so that it leaves the accounts too.)
export const DEVICE_KEYS = ['mic', 'homeInstalled', 'homeTipShown', 'onb', 'obResume', 'heard', 'micFails', 'noRec'];

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

// Counters that both devices add to: base + what each side added.
const COUNTER = /^(gems\.(balance|total)|days\.[^.]+\.(lessons|secs)|misses\.[^.]+)$/;
const add = (b, l, r) => (l ?? 0) + (r ?? 0) - (b ?? 0);

// A finished lesson: more stars, then the higher score, then the later one.
const better = (l, r) => {
  if (!l || !r) return l || r;
  const k = x => [x.stars || 0, x.best ?? x.shadow ?? 0, x.ts || 0];
  const [a, b] = [k(l), k(r)];
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i] ? l : r;
  return l;
};
// A lesson left in the middle: the one further on, then the later one.
const furtherRun = (l, r) => {
  if (!l || !r) return l || r;
  if ((l.max || 0) !== (r.max || 0)) return (l.max || 0) > (r.max || 0) ? l : r;
  return (r.started || 0) > (l.started || 0) ? r : l;
};
// Review card of one character (srs) or sentence pattern (pats): the one marked last (t, set by srsMark); older records without t: the later due day.
const newerCard = (l, r) => {
  if (!l || !r) return l || r;
  if ((l.t || 0) !== (r.t || 0)) return (l.t || 0) > (r.t || 0) ? l : r;
  return (r.due || '') > (l.due || '') ? r : l;
};

// Lists. Scores of a day: both sides' new scores are kept. Other lists are sets (characters, lesson ids, badges):
// what was there, plus what either side added, minus what either side took out.
function mergeList(b, l, r, path) {
  const base = Array.isArray(b) ? b : [];
  if (/\.scores$/.test(path) && base.every((x, i) => same(x, l[i]) && same(x, r[i])))
    return [...base, ...l.slice(base.length), ...r.slice(base.length)];
  const key = x => JSON.stringify(x);
  const gone = new Set(base.map(key).filter(k => !l.some(x => key(x) === k) || !r.some(x => key(x) === k)));
  const out = [], seen = new Set();
  for (const x of [...l, ...r]) { const k = key(x); if (!gone.has(k) && !seen.has(k)) { seen.add(k); out.push(x); } }
  return out;
}

function merge3(b, l, r, path, noBase) {
  if (same(l, r)) return l;
  if (!noBase) { if (same(l, b)) return r; if (same(r, b)) return l; }
  // both changed (or no common copy)
  if (COUNTER.test(path)) return noBase ? (l ?? 0) + (r ?? 0) : add(b, l, r);
  if (/^(done|tdone)\.[^.]+$/.test(path)) return better(l, r);
  if (/^runs\.[^.]+$/.test(path)) return furtherRun(l, r);
  if (/^(srs|pats)\.[^.]+$/.test(path)) return newerCard(l, r);
  if (path === 'cur' || path === 'tcur') return l ?? r;          // the lesson open on this device stays open (the other one is parked, see mergeState)
  if (path === 'streak') return !l || !r ? l || r : (r.last || '') > (l.last || '') ? r : (r.last === l.last && (r.n || 0) > (l.n || 0) ? r : l);
  if (path === 'placement') return !l || !r ? l || r : (r.ts || 0) > (l.ts || 0) ? r : l;
  if (Array.isArray(l) && Array.isArray(r)) return mergeList(noBase ? [] : b, l, r, path);
  if (isObj(l) && isObj(r)) {
    const o = {}, bb = isObj(b) ? b : {};
    for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) {
      const v = merge3(bb[k], l[k], r[k], path ? `${path}.${k}` : k, noBase || !(k in bb));
      if (v !== undefined) o[k] = v;
    }
    return o;
  }
  if (l === undefined || r === undefined) {                           // one side took it out, the other changed it: keep the change
    if (!noBase) return l === undefined ? r : l;
    return l ?? r;
  }
  // a single value changed on both sides: settings follow the account when this device has never synced; otherwise this device
  return noBase && /^settings\./.test(path) ? r : l;
}

const sansDevice = s => { const o = { ...s }; for (const k of DEVICE_KEYS) delete o[k]; return o; };

// Has this record any learning in it? (A new device has none: it simply takes the account's copy.)
export const hasProgress = s => !!s && !!(Object.keys(s.done || {}).length || (s.learned || []).length || s.placement || s.cur || s.tcur
  || Object.keys(s.tdone || {}).length || s.gems?.total);

export function mergeState(base, local, remote) {
  const l = sansDevice(local), r = sansDevice(remote || {});
  if (!remote) return l;
  if (!base && !hasProgress(l)) return r;
  if (!base && !hasProgress(r)) return l;
  const m = merge3(base ? sansDevice(base) : undefined, l, r, '', !base);
  // a lesson left open on the other device is parked, so it can be picked up here (app.js lesson(): S.runs)
  for (const [slot, other] of [['cur', r.cur], ['tcur', r.tcur]]) {
    if (other && !other.finished && m[slot] && m[slot].id !== other.id && !(base && same(base[slot], other))) {
      m.runs = { ...(m.runs || {}) }; m.runs[slot + other.id] = furtherRun(m.runs[slot + other.id], other);
    }
  }
  if (m.runs) for (const slot of ['cur', 'tcur']) if (m[slot]) delete m.runs[slot + m[slot].id];
  return m;
}
