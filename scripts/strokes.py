"""Copy stroke-order data (github.com/chanind/hanzi-writer-data, Arphic Public License) for every
character in the course plan into docs/data/strokes/<codepoint hex>.json, e.g. 6211.json = 我.
Usage: python3 scripts/strokes.py <hanzi-writer-data>/data
(the data comes from metarial/hanzi-writer-data.tar.xz). Run again after the plan gains characters.
Checked 2026-12-25 (course/DESIGN.md 笔顺): all 1,919 course characters against animCJK (mainland order), Conway Stroke Data and
cnchar. Three were in another order than on the mainland; FIX puts them right each time the data is copied, with the note
in the file that the licence asks for (section 2a)."""
import json, os, re, sys
FIX = {'滚': (5, 6), '盖': (4, 5), '肠': (4, 5)}        # these two neighbouring strokes change places (from 0)
NOTE = 'Changed 2026-12-25 by LongEars Shadow Reading: strokes %d and %d swapped (mainland stroke order). Arphic Public License.'
def fixed(c, d):
    if c not in FIX or 'changed' in d: return d
    a, b = FIX[c]
    for k in ('strokes', 'medians'): d[k][a], d[k][b] = d[k][b], d[k][a]
    return {'changed': NOTE % (a + 1, b + 1), **d}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1]
chars = set(re.findall(r'[\u4e00-\u9fff]', open(ROOT + '/course/plan.json', encoding='utf-8-sig').read()))
chars |= set(re.findall(r'[\u4e00-\u9fff]', open(ROOT + '/docs/data/course.json', encoding='utf-8-sig').read()))
out = ROOT + '/docs/data/strokes/'
os.makedirs(out, exist_ok=True)
miss = []
for c in sorted(chars):
    f = os.path.join(src, c + '.json')
    if not os.path.exists(f): miss.append(c); continue
    d = fixed(c, json.load(open(f, encoding='utf-8')))
    json.dump(d, open(out + '%x.json' % ord(c), 'w', encoding='utf-8'), separators=(',', ':'))
print(len(chars) - len(miss), 'characters written; no data for:', ''.join(miss) or 'none')
