"""Copy stroke-order data (github.com/chanind/hanzi-writer-data, Arphic Public License) for every
character in the course plan into docs/data/strokes/<codepoint hex>.json, e.g. 6211.json = 我.
Usage: python3 scripts/strokes.py <hanzi-writer-data>/data
(the data comes from metarial/hanzi-writer-data.tar.xz). Run again after the plan gains characters."""
import json, os, re, sys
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
    d = json.load(open(f, encoding='utf-8'))
    json.dump(d, open(out + '%x.json' % ord(c), 'w', encoding='utf-8'), separators=(',', ':'))
print(len(chars) - len(miss), 'characters written; no data for:', ''.join(miss) or 'none')
