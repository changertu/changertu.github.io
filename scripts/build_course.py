"""Build docs/data/course.json from course/ sources.

Inputs:
  course/L1_chars.csv      300 L1 characters, 10 units (made by scripts/l1.py)
  course/L1_lessons.json   authored lessons (zh text + per-character pinyin)
  --dict PATH              chinese-dictionary char_common_base.json (pinyin readings
                           used to judge homophones when scoring speech)
Checks: every lesson character is taught in its unit or earlier; pinyin count matches.
"""
import csv, json, re, sys, argparse, unicodedata, hashlib, os

# Word tiles for "Put it in order" in the daily review (course/DESIGN.md 句子排序, 2026-12-23): jieba's words, with a pronoun,
# 不 and a final 了/的/着/过 split off, so a tile is one thing a child can place. None when the sentence would not make a good
# puzzle (fewer than 3 or more than 7 tiles, or a tile of 4+ characters such as a counted run 一二三四五).
try:
    import jieba; jieba.setLogLevel(60)
except ImportError:
    jieba = None
def tiles(zh):
    if not jieba or re.search(r'[。！？].', re.sub('[“”‘’]', '', zh).rstrip('。！？')): return None     # one sentence only
    out = []
    for t in jieba.lcut(re.sub(r'[^\u4e00-\u9fff]', '', zh), HMM=False):
        parts = [t]
        if len(t) > 1 and t[0] in '我你他她它' and t[1] not in '们': parts = [t[0], t[1:]]
        if len(parts[-1]) > 1 and parts[-1][0] == '不': parts[-1:] = ['不', parts[-1][1:]]
        if len(parts[-1]) > 1 and parts[-1][-1] in '了的着过' and parts[-1] not in ('为了', '除了', '目的', '接着', '跟着', '随着'): parts[-1:] = [parts[-1][:-1], parts[-1][-1]]
        out += parts
    return out if 3 <= len(out) <= 7 and all(len(t) <= 3 for t in out) else None

ap = argparse.ArgumentParser()
ap.add_argument('--dict', default='course/char_common_base.json', help='chinese-dictionary char_common_base.json (MIT)')
ap.add_argument('--root', default='.')
a = ap.parse_args()
R = a.root

HAN = re.compile(r'[一-鿿]')
units = {}
chars = []
for row in csv.DictReader(open(f'{R}/course/L1_chars.csv', encoding='utf-8-sig')):
    u = int(row['unit'])
    units.setdefault(u, []).append(row['char'])
    chars.append({'c': row['char'], 'u': u, 'py': row['pinyin'].split('/')[0]})

src = json.load(open(f'{R}/course/L1_lessons.json', encoding='utf-8'))

# The course plan (course/plan.json, reviewed in the admin Course plan page) replaces the sample lessons once lessons
# are published there (the Publish button keeps a snapshot of each published lesson).
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from text_hash import text_hash
plan_mode = False
if os.path.exists(f'{R}/course/plan.json'):
    PLAN = json.load(open(f'{R}/course/plan.json', encoding='utf-8'))
    # what children see is each lesson's published snapshot (scripts/publish_snap.py), so a lesson edited after
    # publishing keeps its published version here until the new one is published.
    # Only a run of published lessons from the very first one: a gap would leave characters untaught.
    from publish_snap import live
    pub = []
    for L in PLAN['lessons']:
        x = live(L)
        if x is None: break
        pub.append(x)
    if pub:
        plan_mode = True
        HZ = re.compile(r'[一-鿿]')
        # warm-up (course/DESIGN.md 复现规则): characters whose recurrence window closes and no part of the lesson brings back
        WIN, WARM = [(1, 2), (3, 5), (6, 10)], 3      # 3 at most: the new course has 4–5 new characters a lesson (2026-12-24; was 6)
        at_ = {}
        for i, L in enumerate(pub):
            for g in L['chars']: at_.setdefault(g['c'], i)
        back = {}
        for i, L in enumerate(pub):
            part = ''.join(l['zh'] for l in L['text']['lines']) + ''.join(w['w'] for w in L['words']) + \
                   ''.join(''.join(e.get('targets') or []) + json.dumps(e.get('qs') or [], ensure_ascii=False) for e in L.get('exercises') or [])
            for c in set(HZ.findall(part)): back.setdefault(c, []).append(i)
        warm = [[] for _ in pub]
        for i in range(len(pub)):
            if not pub[i]['chars']: continue                 # a review story: no warm-up, the story itself brings characters back
            cand = []
            for c, f in at_.items():
                if f >= i: continue
                k = i - f; w = next((w for w in WIN if w[0] <= k <= w[1]), None)
                if w and not any(f + w[0] <= j <= i for j in back.get(c, [])): cand.append((f + w[1], c))
            for end, c in sorted(cand, key=lambda x: x[0])[:WARM]:
                warm[i].append(c); back.setdefault(c, []).append(i)
        seen_sp = set(); lessons = []
        import practice_check
        taught_so_far, practice_errors = set(), []
        def er_split(zh, py):
            # erhua: 哪儿 is written nǎr over two characters; the app needs one syllable per character, so nǎ + r
            hz, sy, out, i = HZ.findall(zh), re.sub(r'[,.!?;:，。！？、“”‘’《》"]', ' ', py).split(), [], 0   # the app shows one syllable per character, no punctuation
            need = len(hz) - len(sy)
            for t in sy:
                if need > 0 and i + 1 < len(hz) and hz[i + 1] == '儿' and hz[i] != '儿' and t.endswith('r') and t[:-1] not in ('e', 'é', 'è', 'ě', 'ē'):
                    out += [t[:-1], 'r']; i += 2; need -= 1
                else:
                    out.append(t); i += 1
            return ' '.join(out)
        def question_of(q):          # zh, py: the question in Chinese (read aloud; from Level 3 the child reads it)
            if q.get('zh') and len(HZ.findall(q['zh'])) != len(er_split(q['zh'], q.get('py', '')).split()): practice_errors.append(f"question pinyin count: {q['zh']} | {q.get('py')}")
            return {'type': 'choice', 'q': q['q'], **({'zh': q['zh'], 'py': er_split(q['zh'], q['py'])} if q.get('zh') else {}), 'options': q['options'], 'answer': q['answer'] - 1}
        units = {}; chars = []
        for i, L in enumerate(pub):
            T = L['text']; u = int(L['id'].split('-')[0])
            used = {}                                   # the reading a new character has in its own text (的 de, not dí)
            for ln in T['lines']:
                for c, y in zip(HZ.findall(ln['zh']), er_split(ln['zh'], ln['py']).split()): used.setdefault(c, y)
            for g in L['chars']:
                y = used.get(g['c'], g['py'].split('/')[0])
                if y == 'r': y = g['py'].split('/')[0]
                own, flat = g['py'].split('/')[0], lambda p: ''.join(ch for ch in unicodedata.normalize('NFD', p) if unicodedata.category(ch) != 'Mn' or ch == '\u0308')
                if own != y and flat(own) == flat(y) == unicodedata.normalize('NFD', y): y = own       # light only inside a word (喜欢 xǐ huan): alone it keeps its tone, huān
                if g['c'] in '一不': y = {'一': 'yī', '不': 'bù'}[g['c']]         # alone they keep their own tone (一天 yì tiān, 不要 bú yào)
                units.setdefault(u, []).append(g['c']); chars.append({'c': g['c'], 'u': u, 'py': y})
            def cue_word(c):
                ws = [w['w'] for w in L['words'] if c in w['w'] and len(w['w']) > 1]
                return ws[0] if ws else c
            q = next((e for e in L.get('exercises') or [] if e['type'] == 'question' and e.get('qs')), None)
            sp = [ln['s'] for ln in T['lines'] if ln['s'] not in seen_sp and ln['s'] not in ('leo', 'mia', 'mom', 'narrator')]
            seen_sp.update(ln['s'] for ln in T['lines'])
            taught_so_far |= {g['c'] for g in L['chars']}
            practice_errors += practice_check.check(L, taught_so_far)            # the practice step (docs/practice.js)
            lessons.append({'id': L['id'], 'unit': u, 'level': L['level'], 'title': T['title'], 'titlePinyin': T['titlePinyin'], 'en': T['en'],
                            'lines': [{**{k: ln[k] for k in ('s', 'zh', 'py', 'en')}, 'py': er_split(ln['zh'], ln['py']), **({'w': tiles(ln['zh'])} if tiles(ln['zh']) else {})} for ln in T['lines']],
                            'newChars': [[g['c'], cue_word(g['c'])] for g in L['chars']],
                            'newEn': {g['c']: re.sub(r'\s*\([^)]*\)', '', g['en']).split(';')[0].strip()[:28] for g in L['chars'] if g.get('en')},
                            'question': question_of(q['qs'][0]) if q else None,
                            'scene': T.get('scene'), 'preview': T.get('preview') or [], 'warm': warm[i], 'newPeople': list(dict.fromkeys(sp)),
                            'words': [{'w': w['w'], 'py': er_split(w['w'], w['py']), 'en': w['en']} for w in L['words']],
                            **({'practice': pr} if (pr := practice_check.items(L)) else {})})
        src = {**src, 'lessons': lessons}
default_py = {ch['c']: ch['py'] for ch in chars}
TONED = set('āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ')
def bare(p): return ''.join(ch for ch in unicodedata.normalize('NFD', p) if unicodedata.category(ch) != 'Mn').replace('ü', 'v')
def neutral(p): return not (set(p) & TONED)
def norm_reading(c, p):
    """The dictionary reading behind a reading in running text: 不要 bú → bù, 一个 yí → yī, 这个 ge → gè (light tone in context)."""
    if c == '一' and p in ('yí', 'yì'): return 'yī'
    if c == '不' and p == 'bú': return 'bù'
    d = default_py.get(c)
    if d and neutral(p) and bare(p) == bare(d): return d
    return p
human = json.load(open(f'{R}/docs/data/human-audio.json', encoding='utf-8')) if os.path.exists(f'{R}/docs/data/human-audio.json') else {}
cue_words = json.load(open(f'{R}/course/cue_words.json', encoding='utf-8')) if os.path.exists(f'{R}/course/cue_words.json') else {}
taught = {}            # char -> readings taught so far (in lesson order)
new_readings = []      # readings met in a lesson before they were taught
errors = list(practice_errors) if plan_mode else []
# The second reading of a character (只 zhī → zhǐ) gets a "new sound" card before the text of the lesson that uses it first
# (course/DESIGN.md 每课流程 1b); the words come from course/new_sounds.json.
NEW_SOUNDS = {(x['c'], x['py']): x for x in json.load(open(f'{R}/course/new_sounds.json', encoding='utf-8'))}
NOT_NEW = {('儿', 'r'), ('呀', 'yā'), ('哦', 'ó')}      # 哪儿, 哎呀, 哦？: the same sound for a child
seen = set()
cum = set()
for L in src['lessons']:
    allowed = set(c for u in range(1, L['unit'] + 1) for c in units[u]) | set(L.get('preview') or [])
    cues = {c: w for c, w in L.get('newChars', [])}
    order = []
    if plan_mode: cum.update(c for c, w in L['newChars'])
    for ln in L['lines']:
        hz = HAN.findall(ln['zh'])
        py = ln['py'].split()
        if len(hz) != len(py):
            errors.append(f"{L['id']} pinyin count {len(py)} != {len(hz)}: {ln['zh']}")
        for c, p in zip(hz, py):
            r = norm_reading(c, p)
            here = taught.get(c) or ({default_py.get(c)} if plan_mode and c in cues else None)
            if here and (c, r) in NEW_SOUNDS and r not in here:
                x = NEW_SOUNDS[(c, r)]; L.setdefault('sounds', []).append({k: x[k] for k in ('c', 'py', 'w', 'wpy', 'en', 'old')})
                taught.setdefault(c, {default_py.get(c)}).add(r)
                late = [z for z in x['w'] + x['old']['w'] if HAN.match(z) and z not in cum and z not in allowed]
                if late: errors.append(f"{L['id']} new sound {c} {r}: {''.join(late)} is not taught yet (course/new_sounds.json)")
            if (c, r) in NOT_NEW: continue
            if c in taught and r not in taught[c] and r != default_py.get(c):
                new_readings.append(f"{L['id']}: {c} read {p} in {ln['zh']} (taught so far: {'/'.join(sorted(taught[c]))})")
        for c in hz:
            if c not in allowed:
                errors.append(f"{L['id']} uses {c} (not taught by unit {L['unit']})")
            if c not in seen and c not in order and c not in (L.get('preview') or []) and not plan_mode:
                order.append(c)
    if plan_mode: order = [c for c, w in L['newChars']]       # the plan's own new characters, in the plan's order
    seen.update(order)
    for c in order: taught.setdefault(c, set()).add(default_py.get(c, ''))
    for c, w, *rest in L.get('newChars', []):              # an explicit reading: ["还", "还书", "huán"] teaches a new reading
        if rest and rest[0]: taught.setdefault(c, set()).add(rest[0])
    q = L.get('question') or {}
    qtext = q.get('options', []) + [x for pr in q.get('pairs', []) for x in pr]
    for c in HAN.findall(''.join(qtext)):
        if c not in seen:
            errors.append(f"{L['id']} question uses {c}, which is not taught by the end of this lesson")
    if q.get('type') == 'match':
        prs = q.get('pairs', [])
        if len(prs) < 2 or any(len(pr) != 2 or not pr[0].strip() or not pr[1].strip() for pr in prs):
            errors.append(f"{L['id']} match question needs at least two filled-in pairs")
        if len({pr[0] for pr in prs}) != len(prs) or len({pr[1] for pr in prs}) != len(prs):
            errors.append(f"{L['id']} match question has a repeated item")
    for c in order:
        if plan_mode: continue                              # plan lessons: a character without a lesson word uses cue_words.json
        if c not in cues or cues[c] == c:
            errors.append(f"{L['id']}: new character {c} needs an example word in newChars (e.g. [\"{c}\", \"...{c}...\"])")
    readings_given = {c: rest[0] for c, w, *rest in L.get('newChars', []) if rest and rest[0]}
    L['newChars'] = [[c, cues.get(c, c)] + ([readings_given[c]] if c in readings_given else []) for c in order] + \
                    [[c, cues[c], readings_given[c]] for c in readings_given if c not in order]


def strip_tone(p):
    return ''.join(ch for ch in unicodedata.normalize('NFD', p) if unicodedata.category(ch) != 'Mn').replace('ü', 'v')

readings = {}
for line in open(a.dict, encoding='utf-8'):
    line = line.strip().rstrip(',')
    if line.startswith('{'):
        d = json.loads(line)
        readings[d['char']] = [p.replace('\u0261', 'g') for p in d['pinyin']]  # data uses U+0261 'ɡ' for g
for ch in chars:
    readings.setdefault(ch['c'], [ch['py']])

if errors:
    print('\n'.join(errors)); sys.exit(1)

# Everything the app says aloud. Lesson lines are spoken by their character (role = mia/leo/mom, key "role|text");
# character cues and single characters by the narrator (key = text). Clip file = sha1(key)[:12] + .mp3
def cue(c, w, py=None):                 # long hint for quizzes: "这，这个的这"; a word ending in 的: "我，我的" (never "我的的我")
    if w == c: return c
    return f'{c}，{w}' if c == '的' or w.endswith('的') else f'{c}，{w}的{c}'
def rec_key(c, py): return c if py == default_py.get(c) else f'{c}|{py}'
def word_for(c, py, lesson_word=None):    # a person's recording > the lesson's word > suggested word
    h = human.get(rec_key(c, py))
    return (h or {}).get('word') or lesson_word or cue_words.get(c if py == default_py.get(c) else f'{c}|{py}') or c
items, used_in = [], {}
# The pinyin of each clip's text (speech_texts.json "py"): the voice engine reads 得 always dé and 转 always zhuǎn, so
# scripts/tts_core.py is told how to read every character. A word without written pinyin gets it from pypinyin.
from pypinyin import pinyin as _pp, Style as _St
clip_py, word_py = {}, {}
for L in src['lessons']:
    for w in L.get('words') or []:
        if isinstance(w, dict): word_py.setdefault(w['w'], w['py'])
for x in NEW_SOUNDS.values(): word_py[x['w']] = x['wpy']; word_py[x['old']['w']] = x['old']['wpy']
def py_of(w, c=None, py=None):
    hz = HAN.findall(w); p = (word_py.get(w) or '').split()
    if len(p) != len(hz): p = [y[0] for y in _pp(''.join(hz), style=_St.TONE)]
    if c and py and c in hz:                              # the character being taught keeps its taught reading
        i = hz.index(c)
        if not neutral(p[i]) or bare(p[i]) != bare(py): p[i] = {'一': p[i], '不': p[i]}.get(c, py)
    return p
said = {}
def put_py(k, py, where):          # one clip = one reading: the same text with two readings would play the wrong one somewhere
    full = lambda p: [y for y in p.split()]
    for a, b in zip(full(said.get(k, (py,))[0]), full(py)):
        if a != b and not (bare(a) == bare(b) and (neutral(a) or neutral(b))): errors.append(f'{where}: {k} is read {py} here and {said[k][0]} in {said[k][1]}; one clip cannot be both')
    said.setdefault(k, (py, where)); clip_py[k] = said[k][0]
def cue_py(cue_text, c, py):                        # 转，转一转的转
    head, _, tail = cue_text.partition('，')
    if head != c or not tail: return ' '.join(py_of(cue_text, c, py))
    if tail.endswith('的' + c) and len(tail) > 3: return ' '.join([py] + py_of(tail[:-2], c, py) + ['de', py])
    return ' '.join([py] + py_of(tail, c, py))
def qItem(L):                          # the comprehension question, read by the narrator
    q = L.get('question') or {}
    if not q.get('zh'): return []
    k = f"narrator|{q['zh']}"; clip_py.setdefault(k, q['py']); return [('narrator', k, q['zh'])]
for L in src['lessons']:
    L['newChars'] = [[c, word_for(c, rest[0] if rest else default_py.get(c), w if w != c else None), cue(c, word_for(c, rest[0] if rest else default_py.get(c), w if w != c else None), rest[0] if rest else None)] + ([rest[0]] if rest else [])
                     for c, w, *rest in L['newChars']]
    # new words are said on their own from L2 (Read the new words, course/DESIGN.md 每课流程 1b), by the narrator
    wordItems = [('narrator', w['w'], w['w']) for w in L.get('words', [])] if L.get('level', 0) >= 2 else []
    wordItems += [('narrator', w, w) for x in L.get('sounds', []) for w in (x['old']['w'], x['w'])]
    # meeting a character says it alone, then its example word (course/DESIGN.md 每课流程 1): the word is a clip of its own
    exWords = [('narrator', n[1], n[1]) for n in L['newChars'] if n[1] != n[0]]
    for k in [(ln['s'], f"{ln['s']}|{ln['zh']}", ln['zh']) for ln in L['lines']] + [('narrator', n[2], n[2]) for n in L['newChars']] + exWords + wordItems + qItem(L):
        items.append(k); used_in.setdefault(k[1], []).append(L['id'])
    for ln in L['lines']: put_py(f"{ln['s']}|{ln['zh']}", ln['py'], L['id'])
    for n in L['newChars']:
        y = n[3] if len(n) > 3 else default_py.get(n[0], '')
        clip_py.setdefault(n[2], cue_py(n[2], n[0], y)); clip_py.setdefault(n[1], ' '.join(py_of(n[1], n[0], y)))
    for w in L.get('words') or []: put_py(w['w'], w['py'], L['id'])
    for x in L.get('sounds') or []:
        x['key'] = rec_key(x['c'], x['py'])          # the character alone in this sound: its own clip (只|zhǐ), never the one of 只 zhī
        put_py(x['w'], x['wpy'], L['id']); put_py(x['old']['w'], x['old']['wpy'], L['id'])
# Topic lessons (course/topics.json, course/DESIGN.md 主题课): only published ones, from their snapshots.
# faint = characters of the topic words the course has not taught by the end of the lesson's level: never tested, shown in a faded colour.
topics = []
if plan_mode and os.path.exists(f'{R}/course/topics.json'):
    lv = {}
    for L in PLAN['lessons']:
        for g in L['chars']: lv[g['c']] = min(lv.get(g['c'], 99), L['level'])
    for t in json.load(open(f'{R}/course/topics.json', encoding='utf-8'))['topics']:
        out_l = []
        for X in t['lessons']:
            Z = (X.get('published') or {}).get('snap')
            if not Z: continue
            lines = [{**{k: ln[k] for k in ('s', 'zh', 'en')}, 'py': er_split(ln['zh'], ln['py'])} for ln in Z['lines']]
            for ln in lines:
                if len(HAN.findall(ln['zh'])) != len(ln['py'].split()): errors.append(f"{X['id']} pinyin count: {ln['zh']}")
            for w in Z['words']:
                if len(HAN.findall(w['w'])) != len(w['py'].split()): errors.append(f"{X['id']} pinyin count: {w['w']}")
            wc = {c for w in Z['words'] for c in w['w']}
            out_l.append({'id': X['id'], 'topic': t['id'], 'after': Z['after'], 'title': Z['title'], 'titlePinyin': Z['titlePinyin'], 'en': Z['en'],
                          'words': Z['words'], 'lines': lines, 'scene': Z['scene'], 'faint': sorted(c for c in wc if lv.get(c, 99) > Z['after']),
                          'question': question_of(Z['question'])})
            for k in [(ln['s'], f"{ln['s']}|{ln['zh']}", ln['zh']) for ln in lines] + [('narrator', w['w'], w['w']) for w in Z['words']] + qItem(out_l[-1]):
                items.append(k); used_in.setdefault(k[1], []).append(X['id'])
            for ln in lines: clip_py.setdefault(f"{ln['s']}|{ln['zh']}", ln['py'])
            for w in Z['words']: clip_py.setdefault(w['w'], w['py'])
        if out_l: topics.append({'id': t['id'], 'zh': t['zh'], 'en': t['en'], 'lessons': out_l})
if errors:
    print('\n'.join(errors)); sys.exit(1)
# what a person can record: every character's main reading, plus other readings taught in lessons
record = [{'key': ch['c'], 'c': ch['c'], 'py': ch['py'], 'unit': ch['u']} for ch in chars]
for L in src['lessons']:
    for n in L['newChars']:
        if len(n) > 3 and n[3] != default_py.get(n[0]):
            record.append({'key': rec_key(n[0], n[3]), 'c': n[0], 'py': n[3], 'unit': L['unit'], 'lesson': L['id']})
for L in src['lessons']:                                      # the second sounds: only for the lesson that teaches them (and later ones)
    for x in L.get('sounds') or []: record.append({'key': x['key'], 'c': x['c'], 'py': x['py'], 'unit': L['unit'], 'lesson': L['id'], 'own': x['w']})
own_word = {n[0]: n[1] for L in src['lessons'] for n in L['newChars'] if len(n) < 5 and n[1] != n[0]}     # the hint of a quiz uses the lesson's own word
for r in record:
    r['neutral'] = neutral(r['py']); r['word'] = word_for(r['c'], r['py'], own_word.get(r['c']) if r['key'] == r['c'] else r.pop('own', None)); r['cue'] = cue(r['c'], r['word'], r['py'])
alone = [r['c'] for r in record if r['word'] == r['c']]      # a character said alone is hardly understood: every one needs an example word
if alone: print('WARNING no example word (add to course/cue_words.json):', ' '.join(alone))
for ch in chars: ch['cue'] = next(r['cue'] for r in record if r['key'] == ch['c']); ch['neutral'] = neutral(ch['py'])
items += [('narrator', r['cue'], r['cue']) for r in record]
for r in record: clip_py.setdefault(r['cue'], cue_py(r['cue'], r['c'], r['py']))
for ch in chars: clip_py.setdefault(ch['c'], ch['py'])
for r in record: clip_py.setdefault(r['key'], r['py'])
items += [('narrator', r['key'], r['c']) for r in record if '|' in r['key']]
clip_py.setdefault('你好', 'nǐ hǎo'); clip_py.setdefault('mia|中文', 'zhōng wén')
items += [('narrator', ch['c'], ch['c']) for ch in chars] + [('narrator', '你好', '你好')]
# Meet the family / new-character cards: each character says its own introduction (course/characters.json)
people = {k: v for k, v in json.load(open(f'{R}/course/characters.json', encoding='utf-8')).items() if not k.startswith('_')}
for L in src['lessons']: L['newPeople'] = (L.get('newPeople') or []) + [k for k, v in people.items() if v.get('from') == L['id']]
for k, v in people.items():
    if k in src['speakers'] or v.get('from'):            # every character with a voice introduces themself; from = the lesson that first tells of one who never speaks (弟弟)
        key = f"{k}|{v['intro']['zh']}"; items.append((k, key, v['intro']['zh'])); used_in.setdefault(key, []).append('people')
        if v['intro'].get('py'): clip_py.setdefault(key, v['intro']['py'])
# microphone check line (docs/app.js MIC_KEY), Mia's voice
items.append(('mia', 'mia|中文', '中文')); used_in.setdefault('mia|中文', []).append('mic')
items = list({k: (r, k, t) for r, k, t in items}.values())
clip = lambda k: hashlib.sha1(k.encode('utf-8')).hexdigest()[:12] + '.mp3'
json.dump([{'role': r, 'key': k, 'text': t, **({'py': clip_py[k]} if k in clip_py else {}), 'file': clip(k), 'lessons': sorted(set(used_in.get(k, [])))} for r, k, t in items],
          open(f'{R}/course/speech_texts.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
texts = [k for _, k, _ in items]
# clips of coming levels already made (course/speech_queue.json): the Course plan plays them before their lesson is published
_q = f'{R}/course/speech_queue.json'
if os.path.exists(_q):
    json.dump([i['key'] for i in json.load(open(_q, encoding='utf-8')) if os.path.exists(f"{R}/docs/audio/{i['file']}")], open(f'{R}/docs/data/ahead.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
audio = {t: clip(t) for t in texts if os.path.exists(f'{R}/docs/audio/{clip(t)}')}

out = {
    'level': 1,
    'speakers': src['speakers'],
    'units': [{'n': u, 'chars': units[u]} for u in sorted(units)],
    'chars': chars,
    'lessons': src['lessons'],
    'topics': topics,
    'readings': readings,
    'audio': audio,
    'record': record,
    'newReadings': new_readings,
    'artStyle': src.get('artStyle', 'flat'),
    'people': people,   # A flat (chosen 2026-12-04) · outline · soft
}
if os.path.exists(f'{R}/course/voice.json'):                 # which voice made docs/audio (see make_tts.py)
    v = json.load(open(f'{R}/course/voice.json', encoding='utf-8'))
    out['audioVersion'] = v['version']; out['voices'] = v.get('voices') or {r: v.get('speaker') for r in ('mia', 'leo', 'mom', 'narrator')}
json.dump(out, open(f'{R}/docs/data/course.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if os.path.exists(f'{R}/course/self_read.json'):             # texts to read alone (docs/self-read.js)
    json.dump(json.load(open(f'{R}/course/self_read.json', encoding='utf-8')), open(f'{R}/docs/data/self-read.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if new_readings: print('NOTE readings used before they are taught (add ["char", "word", "reading"] to newChars):\n  ' + '\n  '.join(new_readings))
print('ok:', 'course plan' if plan_mode else 'sample lessons', len(src['lessons']), 'lessons;', len(readings), 'readings;', f'{len(audio)}/{len(texts)} clips;',
      {L['id']: ''.join(n[0] for n in L['newChars']) for L in src['lessons']})
