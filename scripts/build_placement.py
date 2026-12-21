"""Items of the Level test → docs/data/placement.json (course/DESIGN.md 水平测试). Follows the course plan as it is now.
  python3 scripts/build_placement.py [--tts <voice-model-folder>]     --tts also makes the clips that are missing
Every character of a level is listed (levels skipped are checked character by character). What is asked:
  L0–L2: hear a character (大，大小的大) → pick it. L0–L1 use the course's clips; L2 characters that have a word of their own
         in the plan get a clip here (docs/audio/, same naming as build_course.py).
  L3+:   read a two-character word aloud.
d = difficulty on the 0–7 scale (one unit per level): half the character's place in the plan, half its combined rank
from course/char_ease.json (speech frequency, HSK, textbook grade); a word is as hard as its harder character."""
import argparse, hashlib, json, os, re, sys, unicodedata
from pathlib import Path
ap = argparse.ArgumentParser(); ap.add_argument('--tts', default=''); a = ap.parse_args()
ROOT = Path(__file__).resolve().parent.parent
load = lambda p: json.load(open(ROOT / p, encoding='utf-8'))
P, C, EASE = load('course/plan.json'), load('docs/data/course.json'), load('course/char_ease.json')
# not for a children's test (some are still target words in the plan: course/BACKLOG.md)
SKIP = set('自杀 凶手 死亡 伤亡 胸部 诱人 高潮 食欲 恋爱 喝酒 抽烟 炒股 股票 炒作 坐牢 子弹 炸弹 爆炸 战争 仇人 减肥 屁股 尿床 残酷 瞎子 小鬼 老婆 马丁 啊哈 啊哦 哇哦 哎哎 哇哇 哎呀 汪汪 喵喵 豆丁 峰会'.split())
PICK = 2                                               # the highest level tested by listening
top = max(L['level'] for L in P['lessons'])
chars = [(g['c'], L['level'], g['py'].split('/')[0]) for L in P['lessons'] for g in L['chars']]
n = [sum(lv == l for _, lv, _ in chars) for l in range(top + 1)]
start = [sum(n[:l]) for l in range(top + 1)]
def scale(rank):                                       # a rank among all the characters → 0–7
    l = next((l for l in range(top, -1, -1) if rank >= start[l]), 0)
    return l + (rank - start[l]) / n[l]
D = {c: round((scale(i) + scale(min(len(chars) - 1, EASE.get(c, i / len(chars)) * (len(chars) - 1)))) / 2, 2) for i, (c, _, _) in enumerate(chars)}
LV = {c: lv for c, lv, _ in chars}
app = {x['c']: x for x in C['chars']}
clip = lambda k: hashlib.sha1(k.encode('utf-8')).hexdigest()[:12] + '.mp3'
bare = lambda p: ''.join(x for x in unicodedata.normalize('NFD', p) if unicodedata.category(x) != 'Mn')
cues = {}                                              # L2 characters not in the app yet: the hint made from a plan word
for L in P['lessons']:
    if L['level'] > PICK: continue
    for w in sorted(L['words'], key=lambda w: max(D.get(c, 9) for c in w['w'])):
        syl = (w.get('py') or '').split()
        if w['w'] in SKIP or len(w['w']) != 2 or len(syl) != 2 or w['w'][0] == w['w'][1]: continue
        for c, y in zip(w['w'], syl):
            if LV.get(c) == L['level'] and c not in app and c not in cues: cues[c] = {'cue': f"{c}，{w['w']}的{c}", 'py': y}
if a.tts:
    sys.path.insert(0, str(ROOT / 'scripts'))
    import tts_core as T
    todo = [v['cue'] for v in cues.values() if not (ROOT / 'docs/audio' / clip(v['cue'])).exists()]
    print('clips to make:', len(todo), flush=True)
    if todo: T.init(a.tts)
    for k in todo:
        got = T.synth(k, T.saved_voices()['narrator'])
        if got is None or got[0] > 0:
            alt = T.synth(k, T.FALLBACK_VOICE)
            if alt is not None and (got is None or alt[0] < got[0]): got = alt
        if got is None or got[0] > 0: print('not clear enough, left out:', k, got and round(got[0], 2), flush=True); continue
        T.encode(got[1], got[2], str(ROOT / 'docs/audio' / clip(k)))
levels = []
for l in range(top + 1):
    cs = []
    for c, lv, py in chars:
        if lv != l: continue
        it = {'c': c, 'd': D[c], 'py': app[c]['py'] if c in app else cues[c]['py'] if c in cues else py}
        if c in cues and (ROOT / 'docs/audio' / clip(cues[c]['cue'])).exists(): it.update(cue=cues[c]['cue'], a=clip(cues[c]['cue']))
        cs.append(it)
    ws = sorted({(w['w'], w['py']) for L in P['lessons'] if L['level'] == l for w in L['words'] if len(w['w']) == 2 and w['w'] not in SKIP and any(LV.get(c) == l for c in w['w'])}) if l > PICK else []
    levels.append({'level': l, 'chars': cs, 'words': [{'w': w, 'd': max(D.get(c, l + .5) for c in w)} for w, _ in ws]})
    ask = len(ws) if l > PICK else sum(bool(x.get('a') or (x['c'] in app and app[x['c']]['cue'] in C['audio'])) for x in cs)
    print(f'L{l}: {len(cs)} characters, {ask} items to ask')
    if ask < 20: raise SystemExit(f'L{l} has only {ask} items to ask: the Level test needs at least 20')
json.dump({'pick': PICK, 'levels': levels}, open(ROOT / 'docs/data/placement.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
