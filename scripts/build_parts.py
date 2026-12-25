"""Build docs/data/char-parts.json for the character-parts animation (course/DESIGN.md 拆字动画).

Input: Make Me a Hanzi dictionary.txt (LGPL-3, see docs/data/parts/README.txt), path as the first argument
(download: https://raw.githubusercontent.com/skishore/makemeahanzi/master/dictionary.txt).
Output, for every course character that splits cleanly into two parts side by side (⿰) or one above the other (⿱),
with every stroke assigned to a part, and what is shown under each part: one word, its sound, or nothing (2026-12-25, course/DESIGN.md 拆字动画):
  { 字: { d: '⿰', p: [part1, part2], m: [part index of each stroke], s: the red part (the one with the meaning),
          w: [the word of each part, '' = none], y: [the pinyin of a part that gives the sound, '' = none] } }
A sound is shown only when it still helps: the same syllable as the character, or one that rhymes (汤 tāng, 昜 yáng); not 说 shuō, 兑 duì.
"""
import json, os, re, sys, unicodedata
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
# parts whose dictionary word is wrong for a character's part, too hard or empty of meaning here ('' = show no word)
WORD = {'禾': 'grain', '⺼': 'body', '王': 'jade', '隹': 'bird', '欠': 'open mouth', '几': 'table', '又': 'hand', '斤': 'axe', '夂': 'foot', '可': 'can', '里': 'village', '工': 'work', '斗': 'measure',
        '歹': 'bone', '豸': 'animal', '兄': 'big brother', '今': 'now', '去': 'go', '缶': 'jar', '至': 'arrive', '凵': 'box', '上': 'up', '舛': 'feet', '多': 'many', '合': 'together', '玨': 'jade', '爫': 'hand',
        '癶': 'feet', '聿': 'brush', '乑': 'people', '角': 'horn', '攴': 'hit', '鬲': 'pot', '卉': 'grass', '氿': 'water', '翟': 'bird', '危': 'danger', '以': '', '圭': '', '走': 'walk', '止': 'foot', '立': 'stand',
        '戈': 'spear', '衣': 'clothes', '巾': 'cloth', '足': 'foot', '自': 'nose', '示': 'altar', '開': 'open', '讠': 'words', '⺗': 'heart', '云': 'cloud', '夕': 'evening', '寸': 'hand', '田': 'field'}
NONE = set('丨卜⺈厶乂彐㔾龶乚丿冗丷巳也亦寺乍而且发尤夬帀亲另故亍巴能斿六具夭丘青台咸弟弋無非敕迶⺌兀啇罙余卩龹吏並保芒酋矛乃殳丸曲孚佰兵由戎氏办急之卬丰巩臣妟任己⺊覀冖亻'.replace('亻', '')) | {'寿', '古', '昔', '士', '白'}
def mean(p, at=0):
    if p == '阝' and at: return 'town'                                       # on the right it is 邑 (都, 邮), on the left 阜 (队, 阳)
    if p in NONE: return ''
    w = WORD.get(p, RAD.get(p) or short(D[p].get('definition')))
    w = re.sub(r'^(to|a|an|the) ', '', w)
    return w if len(w) <= 11 else ''
# how close two syllables sound: the same letters, or the same rhyme (tone and glide aside)
def bare(p): return re.sub('[\u0300-\u0307\u0309-\u036f]', '', unicodedata.normalize('NFD', p)).replace('u\u0308', 'v')
def rhyme(p):
    m = re.match('(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])?(.*)', bare(p)); i, f = m[1] or '', m[2]
    for a, b in (('^yu', 'v'), ('^yi', 'i'), ('^y', 'i'), ('^wu', 'u'), ('^w', 'u')): f = re.sub(a, b, f)
    if i in ('j', 'q', 'x') and f[:1] == 'u': f = 'v' + f[1:]
    f = {'iu': 'iou', 'ui': 'uei', 'un': 'uen', 'ong': 'ueng', 'iong': 'iueng', 'in': 'ien_', 'ing': 'ieng', 'vn': 'ven'}.get(f, f)
    if i in ('zh', 'ch', 'sh', 'r', 'z', 'c', 's') and f == 'i': f = 'I'     # 是 does not rhyme with 你
    return re.sub('^[iuv](?=[aoeE])', '', f)
near = lambda a, b: bool(a and b) and (bare(a) == bare(b) or rhyme(a) == rhyme(b))
PY = {g['c']: g['py'] for L in plan['lessons'] for g in L['chars']}
out = {}
for c in chars:
    d = D.get(c)
    if not d: continue
    ds, et = d.get('decomposition', ''), d.get('etymology') or {}
    if len(ds) != 3 or ds[0] not in '⿰⿱' or '？' in ds or any(m is None for m in d['matches']): continue
    a, b = ds[1], ds[2]
    if a not in D or b not in D or et.get('type') not in ('pictophonetic', 'ideographic'): continue
    e = {'d': ds[0], 'p': [a, b], 'm': [m[0] for m in d['matches']], 's': 0, 'w': [mean(a, 0), mean(b, 1)], 'y': ['', '']}
    if len(set(e['m'])) != 2: continue
    if et['type'] == 'pictophonetic' and et.get('semantic') in (a, b) and et.get('phonetic') in (a, b) and a != b:
        e['s'] = [a, b].index(et['semantic']); f = 1 - e['s']
    elif et['type'] == 'ideographic' and et.get('hint'):
        x = re.search(r'(\S)\s+also provides the pronunciation', et['hint'].replace('\xa0', ' '))
        f = [a, b].index(x[1]) if x and x[1] in (a, b) else None
        if f is not None: e['s'] = 1 - f
    else: continue
    if f is not None:                                                       # the part that gives the sound: its sound if that still helps, no word
        e['w'][f] = ''; py = (D[[a, b][f]].get('pinyin') or [''])[0]
        py = {'罗': 'luó', '子': 'zǐ'}.get([a, b][f], py)                      # the dictionary's first reading is not the usual one
        if near(PY.get(c, ''), py) and c not in '绝贼毒献犯': e['y'][f] = py     # these five: the part does not really give the sound
    if any(e['w']) or any(e['y']): out[c] = e                              # nothing to say about either part: no Parts button
json.dump(out, open(f'{R}/docs/data/char-parts.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'characters with parts of', len(chars))
