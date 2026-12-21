"""Move characters of L2–L6 that are taught two or more levels too late for how easy they are (course/char_ease.json:
speech frequency, HSK, textbook grade) to the level they fit, in exchange for characters taught too early there.
L0–L1 are published and never touched; level and lesson sizes stay. Then the words, patterns, grammar and exercises of
L2–L6 are worked out again. Sound words and foreign-name characters (EXCL) stay at the end on purpose.
  python3 scripts/plan_ease.py <metarial-folder>          (only while L2–L6 have no texts)"""
import collections, copy, datetime, json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import plan_lib as PL
M = Path(sys.argv[1]); ROOT = Path(__file__).resolve().parent.parent
P = json.load(open(ROOT / 'course/plan.json', encoding='utf-8')); Ls = P['lessons']; before = copy.deepcopy(Ls)
EASE = json.load(open(ROOT / 'course/char_ease.json', encoding='utf-8'))
EXCL = set('哦哎哈啦丁汪哇嘛咕阿欧克德佩呃嗯嘿呜咪迪莱罗乔呦斯')       # same list as plan_draft.py
KEEP = next(i for i, L in enumerate(Ls) if L['level'] >= 2)
if any(L.get('text') for L in Ls[KEEP:]): raise SystemExit('L2–L6 already have texts: move characters by hand on the Course plan page')
PROTECT = set('剩狐狸狮狼蜜蜂聪泥鳄喵豚猎墨梅雕')              # animals and other things children know well: not pushed later
TOGETHER = [set('左右'), set('南北')]                   # taught in the same lesson
pos = {g['c']: (i, k) for i, L in enumerate(Ls) for k, g in enumerate(L['chars'])}
lv = lambda c: Ls[pos[c][0]]['level']
later = [c for c, (i, _) in pos.items() if i >= KEEP and c not in EXCL]
size = collections.Counter(lv(c) for c in later); fit = {}; at = 0; order = sorted(later, key=lambda c: EASE[c])
for l in sorted(size):
    for c in order[at:at + size[l]]: fit[c] = l
    at += size[l]
def swap(a, b):
    (i, k), (j, m) = pos[a], pos[b]
    Ls[i]['chars'][k], Ls[j]['chars'][m] = Ls[j]['chars'][m], Ls[i]['chars'][k]; pos[a], pos[b] = (j, m), (i, k)
# very easy characters (they would belong to L0–L1, which are full) go to L2 even when only one level late
whole = sorted(pos, key=lambda c: EASE[c]); easy = set(whole[:sum(len(L['chars']) for L in Ls[:KEEP])])
moved = []
def move(c, lesson=None):
    """swap c into a lesson of its level: with the character there that is hardest for that level (and whose own level fits c's old place best)"""
    src = lv(c)
    opts = [x for x in later if lv(x) == fit[c] and x not in done and x not in PROTECT and x not in easy and fit[x] > fit[c] and (lesson is None or pos[x][0] == lesson)]
    if not opts: return None
    b = min(opts, key=lambda x: (abs(fit[x] - src), -EASE[x]))
    swap(c, b); done.update((c, b)); moved.append((c, b, src, fit[c])); return pos[c][0]
done = set()
late = [c for c in order if lv(c) - fit[c] >= 2 or (c in easy and lv(c) > 2)]
for c in late:
    if c in easy: fit[c] = 2
for c in late:
    if c in done: continue
    grp = next((g for g in TOGETHER if c in g), {c})
    if len(grp) > 1:                                    # a lesson with room for all of them
        n = collections.Counter(pos[x][0] for x in later if lv(x) == fit[c] and x not in done and x not in PROTECT and x not in easy and fit[x] > fit[c])
        t = next((i for i, k in n.most_common() if k >= len(grp)), None)
        if t is not None:
            for x in sorted(grp): fit[x] = fit[c]; move(x, t)
            continue
    move(c)
for c in sorted(later, key=lambda c: -EASE[c]):          # hard characters still far too early: exchange with one that fits here
    if c in done or c in PROTECT or fit[c] - lv(c) < 2: continue
    opts = [x for x in later if lv(x) == fit[c] and x not in done and fit[x] < fit[c]]
    if opts: b = min(opts, key=lambda x: (abs(fit[x] - lv(c)), EASE[x])); a = lv(b); swap(b, c); done.update((b, c)); moved.append((b, c, a, lv(b)))
# family notes that no longer hold: a moved character's own, a mate now taught later, a radical group broken up
touched = {pos[c][0] for x in moved for c in x[:2]}
for i, L in enumerate(Ls[KEEP:], KEEP):
    fam = collections.Counter(g.get('family') for g in L['chars'])
    for g in L['chars']:
        f = g.get('family')
        if not f: continue
        mate = re.search(r'（(.)）', f) or re.search(r'声旁 (.)$', f)
        if g['c'] in done or (mate and mate[1] in pos and pos[mate[1]][0] > i) or (i in touched and f.startswith('部首') and fam[f] < 2): g.pop('family')
D = PL.Dicts(M)
PL.pick_words(Ls, D, P['config']['words'], keep=KEEP)
new = copy.deepcopy(Ls); PL.place_grammar(new, PL.load_grammar(M), set(pos), P['config']['grammar'])
for L, N in zip(Ls[KEEP:], new[KEEP:]): L['patterns'], L['grammar'] = N['patterns'], N['grammar']
have = lambda k: {g['id'] for L in Ls for g in L[k] if not g.get('review')}
for k in ('patterns', 'grammar'):                        # L0–L1 kept theirs: nothing twice, nothing lost
    early = {g['id'] for L in Ls[:KEEP] for g in L[k] if not g.get('review')}
    for L in Ls[KEEP:]: L[k] = [g for g in L[k] if g.get('review') or g['id'] not in early]
    lost = [g for L in before for g in L[k] if not g.get('review') and g['id'] not in have(k)]
    print(k, 'put back:', len(lost), [g['name'][:20] for g in lost])
    for g in lost: min(Ls[KEEP:KEEP + 26], key=lambda L: len(L[k]))[k].append(g)
last = None
for i, L in enumerate(Ls):                               # every lesson has a pattern: a new one, or the latest one again
    if i >= KEEP and not L['patterns'] and last: L['patterns'].append({**last, 'review': True})
    last = next((p for p in reversed(L['patterns']) if not p.get('review')), last)
for L in Ls[KEEP:]: L['exercises'] = PL.merge_exercises(L.get('exercises'), PL.exercises(L))
stats = {}
for L in Ls:
    v = stats.setdefault(str(L['level']), {'lessons': 0, 'chars': 0, 'words': 0, 'patterns': 0, 'grammar': 0})
    v['lessons'] += 1; v['chars'] += len(L['chars']); v['words'] += len(L['words'])
    v['patterns'] += len([p for p in L['patterns'] if not p.get('review')]); v['grammar'] += len(L['grammar'])
P['stats'] = stats; P['savedAt'] = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')
# checks
assert Ls[:KEEP] == before[:KEEP], 'L0–L1 must not change'
assert sorted(pos) == sorted(g['c'] for L in before for g in L['chars']) and [len(L['chars']) for L in Ls] == [len(L['chars']) for L in before]
known = set()
for L in Ls:
    known |= {g['c'] for g in L['chars']}
    assert all(c in known for w in L['words'][:] for c in w['w']) or L['level'] < 2, L['id']
for k in ('patterns', 'grammar'):
    a, b = [collections.Counter(g['id'] for L in X for g in L[k] if not g.get('review')) for X in (before, Ls)]; assert set(a) == set(b), k; assert max(b.values()) == 1 or a == b, k
json.dump(P, open(ROOT / 'course/plan.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(P, open(ROOT / 'docs/data/plan.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(moved), 'exchanges (easy one earlier ↔ hard one later):', ' '.join(f'{a}L{s}→L{t}↔{b}' for a, b, s, t in moved))
print('still 2+ levels late:', ''.join(c for c in later if lv(c) - fit[c] >= 2), '| early:', ''.join(c for c in later if fit[c] - lv(c) >= 2))
for k, v in stats.items(): print('L' + k, v)
