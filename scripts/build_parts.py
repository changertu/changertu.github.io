"""Build docs/data/parts.json for the character-parts animation (course/DESIGN.md 拆字动画).

Input: Make Me a Hanzi dictionary.txt (LGPL-3, see docs/data/parts/README.txt), path as the first argument
(download: https://raw.githubusercontent.com/skishore/makemeahanzi/master/dictionary.txt).
Output, for every course character that splits cleanly into two parts side by side (⿰) or one above the other (⿱),
with every stroke assigned to a part and a sound-and-meaning or meaning-only explanation:
  { 字: { d: '⿰', p: [part1, part2], m: [part index of each stroke], k: 'sound' | 'meaning',
          s: index of the meaning part, f: index of the sound part (k = sound), h: hint (k = meaning),
          w: [short English meaning of each part], y: [pinyin of each part] } }
"""
import json, os, re, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
D = {}
for line in open(sys.argv[1], encoding='utf-8'):
    d = json.loads(line); D[d['character']] = d
plan = json.load(open(f'{R}/course/plan.json', encoding='utf-8'))
chars = [g['c'] for L in plan['lessons'] for g in L['chars']]
chars = list(dict.fromkeys(chars + [c for L in json.load(open(f'{R}/course/L0-L6_proposal.json', encoding='utf-8'))['lessons'] for c in L['chars']]))   # and the levels still being written
short = lambda s: re.split(r'[;,(]', s or '')[0].strip()
# radical forms: what they mean as a part (the dictionary's own words are wrong or adult for some, e.g. 覀 "west")
RAD = {'亻': 'person', '氵': 'water', '讠': 'words', '饣': 'food', '扌': 'hand', '忄': 'heart', '艹': 'grass', '纟': 'silk', '钅': 'metal',
       '辶': 'walk', '犭': 'animal', '灬': 'fire', '礻': 'spirit', '衤': 'clothes', '冫': 'ice', '宀': 'roof', '⺮': 'bamboo', '罒': 'net',
       '覀': 'cover', '𧾷': 'foot', '⻊': 'foot', '王': 'jade', '彳': 'step', '攵': 'hit', '刂': 'knife', '阝': 'hill', '疒': 'illness',
       '穴': 'cave', '亠': 'lid', '冖': 'cover', '丬': 'bed', '牜': 'cow', '火': 'fire', '日': 'sun', '月': 'moon', '口': 'mouth', '女': 'woman',
       '木': 'tree', '子': 'child', '心': 'heart', '人': 'person', '手': 'hand', '土': 'earth', '石': 'stone', '目': 'eye', '耳': 'ear',
       '山': 'mountain', '田': 'field', '虫': 'insect', '鸟': 'bird', '马': 'horse', '鱼': 'fish', '贝': 'shell', '车': 'car', '门': 'door', '米': 'rice',
       '竹': 'bamboo', '雨': 'rain', '页': 'head', '见': 'see', '走': 'walk', '足': 'foot', '力': 'strength', '小': 'small', '大': 'big', '儿': 'child'}
mean = lambda p: RAD.get(p) or short(D[p].get('definition'))
out = {}
for c in chars:
    d = D.get(c)
    if not d: continue
    ds, et = d.get('decomposition', ''), d.get('etymology') or {}
    if len(ds) != 3 or ds[0] not in '⿰⿱' or '？' in ds or any(m is None for m in d['matches']): continue
    a, b = ds[1], ds[2]
    if a not in D or b not in D or et.get('type') not in ('pictophonetic', 'ideographic'): continue
    e = {'d': ds[0], 'p': [a, b], 'm': [m[0] for m in d['matches']], 'w': [mean(a), mean(b)],
         'y': [(D[a].get('pinyin') or [''])[0], (D[b].get('pinyin') or [''])[0]]}
    if len(set(e['m'])) != 2: continue
    if et['type'] == 'pictophonetic' and et.get('semantic') in (a, b) and et.get('phonetic') in (a, b) and a != b:
        e.update(k='sound', s=[a, b].index(et['semantic']), f=[a, b].index(et['phonetic']))
    elif et['type'] == 'ideographic' and et.get('hint'):
        e.update(k='meaning', h=et['hint'].replace('\xa0', ' '))
    else: continue
    out[c] = e
json.dump(out, open(f'{R}/docs/data/parts.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'characters with parts of', len(chars))
