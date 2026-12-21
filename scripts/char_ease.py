"""How easy each course character is likely to be for a child, from three outside sources: how often it is said to / by
children (CCLOOW), its HSK 3.0 level and its 统编 textbook grade (the last two are already in the plan).
Each source is turned into a rank (0 easiest – 1 hardest); the average of the three is the combined rank.
Needs the metarial folder, so its result is kept in the repository: course/char_ease.json {char: combined rank}.
  python3 scripts/char_ease.py <metarial-folder>     (run again when the character pool or the sources change)
Also prints the characters whose level in the plan is far from their combined rank (course/DESIGN.md 分级依据)."""
import csv, collections, json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent; M = Path(sys.argv[1])
P = json.load(open(ROOT / 'course/plan.json', encoding='utf-8'))
freq = collections.Counter()
for r in csv.DictReader(open(M / 'CCLOOW.csv', encoding='utf-8-sig')):
    for c in r['Word']: freq[c] += float(r['rawFreq'] or 0)
GRADE = {g: i for i, g in enumerate(['一上', '一下', '二上', '二下', '三上', '三下'])}
HSK = {**{str(i): i for i in range(1, 7)}, '7-9': 7}
ch = [(g['c'], L['level'], L['id'], freq[g['c']], GRADE.get(g.get('tb'), 6), HSK.get(g.get('hsk'), 8)) for L in P['lessons'] for g in L['chars']]
n = len(ch)
def rank(v):                                           # ties share their middle rank
    s = sorted(range(n), key=lambda i: v[i]); out = [0] * n; i = 0
    while i < n:
        j = i
        while j < n and v[s[j]] == v[s[i]]: j += 1
        for k in range(i, j): out[s[k]] = (i + j - 1) / 2 / (n - 1)
        i = j
    return out
parts = [rank([-x[3] for x in ch]), rank([x[4] for x in ch]), rank([x[5] for x in ch])]
total = rank([sum(p) for p in zip(*parts)])
json.dump({x[0]: round(t, 4) for x, t in zip(ch, total)}, open(ROOT / 'course/char_ease.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
size = collections.Counter(x[1] for x in ch); fit = {}; at = 0
order = sorted(range(n), key=lambda i: total[i])
for lv in sorted(size):
    for i in order[at:at + size[lv]]: fit[i] = lv
    at += size[lv]
late = [i for i in order if ch[i][1] - fit[i] >= 2]; early = [i for i in order if ch[i][1] - fit[i] <= -2]
print('same level', sum(ch[i][1] == fit[i] for i in range(n)), 'one apart', sum(abs(ch[i][1] - fit[i]) == 1 for i in range(n)), 'of', n)
print('taught late for how easy they are:', ' '.join(f'{ch[i][0]}L{ch[i][1]}→L{fit[i]}' for i in late))
print('taught early for how hard they are:', ' '.join(f'{ch[i][0]}L{ch[i][1]}→L{fit[i]}' for i in early))
