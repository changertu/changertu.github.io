"""Items of the Level test → docs/data/placement.json (course/DESIGN.md 水平测试). Follows the course plan as it is now.
  python3 scripts/build_placement.py [--tts <voice-model-folder>]     --tts also makes the clips that are missing
Every character of a level is listed (levels skipped are checked character by character). What is asked:
  hear a character (大，大小的大) → pick it, at every level (since 2026-12-25: the recognizer mishears too many two-character words
  read aloud, so good readers would be placed too low). Characters in the app use the app's hint; the others the hint their own
  lesson will have, so the clip made for the lesson is used; a missing clip is made here (docs/audio/, named as in build_course.py).
  Levels above PICK (none now) would be asked by reading a two-character word aloud.
d = difficulty on the 0–7 scale (one unit per level): half the character's place in the plan, half its combined rank
from course/char_ease.json (speech frequency, HSK, textbook grade); a word is as hard as its harder character."""
import argparse, hashlib, json, os, re, sys, unicodedata
from pathlib import Path
ap = argparse.ArgumentParser(); ap.add_argument('--tts', default=''); a = ap.parse_args()
ROOT = Path(__file__).resolve().parent.parent
load = lambda p: json.load(open(ROOT / p, encoding='utf-8'))
P, C, EASE = load('course/plan.json'), load('docs/data/course.json'), load('course/char_ease.json')
SKIP = {w for line in open(ROOT / 'course/skip_words.txt', encoding='utf-8') if not line.startswith('#') for w in line.split()}
PICK = 6                                               # the highest level tested by listening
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
cues = {}                                              # characters not in the app yet: the hint of their own lesson
CUE_WORD = load('course/cue_words.json'); HAN = re.compile('[\u4e00-\u9fff]')
long_hint = lambda c, w: f'{c}，{w}' if w.endswith('的') else f'{c}，{w}的{c}'               # the same rule as cue() in build_course.py
# how each clip is to be read (得, 转, 长 … have more than one reading)
KPY = {x['key']: x['py'] for f in ('course/speech_texts.json', 'course/speech_queue.json') for x in load(f) if x.get('py')}
for L in P['lessons']:
    if L['level'] > PICK: continue
    for g in L['chars']:
        c, y = g['c'], g['py'].split('/')[0]
        if c in app: continue
        w = next((w for w in L['words'] if c in w['w']), None)                             # its lesson's word, else one from cue_words.json
        word = w['w'] if w else CUE_WORD.get(c) if isinstance(CUE_WORD, dict) else None
        if not word or word == c: continue
        k = long_hint(c, word); cues[c] = {'cue': k, 'py': y}
        wp = (w or {}).get('py', '').split()
        if k not in KPY and len(wp) == len(HAN.findall(word)): KPY[k] = ' '.join([y, *wp] + ([] if word.endswith('的') else ['de', y]))
if a.tts:
    sys.path.insert(0, str(ROOT / 'scripts'))
    import tts_core as T
    todo = [v['cue'] for v in cues.values() if not (ROOT / 'docs/audio' / clip(v['cue'])).exists()]
    print('clips to make:', len(todo), flush=True)
    if todo: T.init(a.tts)
    for k in todo:
        got = T.synth(k, T.saved_voices()['narrator'], KPY.get(k))
        if got is None or got[0] > 0:
            alt = T.synth(k, T.FALLBACK_VOICE, KPY.get(k))
            if alt is not None and (got is None or alt[0] < got[0]): got = alt
        if got is None or got[0] > 0: print('not clear enough, left out:', k, got and round(got[0], 2), flush=True); continue
        T.encode(got[1], got[2], str(ROOT / 'docs/audio' / clip(k)))
# Is every clip clear? The app's recognizer listens to it (with --tts); clips it mostly mishears (error over CLEAR) are made again
# with more takes, and if that doesn't help the character is not asked by listening. A person's recordings are never replaced
# and always asked. Results: course/cue_check.json {clip: [size, error]}, so without --tts the last results are used.
CLEAR = 0.34
human = load('docs/data/human-audio.json')
CHECK = load('course/cue_check.json') if (ROOT / 'course/cue_check.json').exists() else {}
def human_cue(c):                       # the long hint if a person recorded it: with the character (older ones) or on its own
    old = human.get(c, {}).get('cue')
    k = old or (cues[c]['cue'] if c in cues else app[c]['cue'] if c in app else None)
    return k if old or k in human else None
def clip_of(c):
    if human_cue(c): return None
    k = cues[c]['cue'] if c in cues else app[c]['cue'] if c in app else None
    return (k, clip(k)) if k and (ROOT / 'docs/audio' / clip(k)).exists() else (k, None)
if a.tts:
    import subprocess, numpy as np
    fixed = load('docs/data/audio-overrides.json')
    def error(k, f):
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(f), '-f', 'f32le', '-ar', '16000', '-ac', '1', '-'], capture_output=True).stdout
        return round(T.sound_err(k, T.recog(np.frombuffer(raw, np.float32), 16000), KPY.get(k)), 2)
    if T.asr is None: T.init(a.tts)
    redone = []
    for c, lv, _ in chars:
        got = clip_of(c) if lv <= PICK else None
        if not got or not got[1] or '，' not in got[0]: continue
        k, name = got; f = ROOT / 'docs/audio' / name; size = f.stat().st_size
        if CHECK.get(name, [0])[0] == size: continue
        e = error(k, f)
        if e > CLEAR and k not in fixed:                # not a clip fixed by hand in the workbench
            T.A.takes = 12; old = f.read_bytes()
            for sid in (T.saved_voices()['narrator'], T.FALLBACK_VOICE):
                n = T.synth(k, sid, KPY.get(k))
                if n is None or n[0] >= e: continue
                keep = f.read_bytes(); T.encode(n[1], n[2], str(f)); e2 = error(k, f)
                if e2 < e: e = e2; redone.append(k)
                else: f.write_bytes(keep)
                if e == 0: break
            size = f.stat().st_size
        CHECK[name] = [size, e]
    json.dump(CHECK, open(ROOT / 'course/cue_check.json', 'w', encoding='utf-8'), separators=(',', ':'), sort_keys=True)
    print('made again:', len(redone), ' '.join(redone))
def clear(c):
    if human_cue(c): return True
    k, name = clip_of(c) or ('', None)
    return bool(name) and '，' in k and CHECK.get(name, [0, 0])[1] <= CLEAR
# Wrong answers that make a child look twice (course/char_alike.json): look-alikes `s` and homophones `h`. A homophone must not
# fit the example word (他们 / 她们, 买菜 / 卖菜 would give two right answers), nor belong to a pair even adults mix up.
from pypinyin.phrases_dict import phrases_dict
ALIKE = load('course/char_alike.json')
MIXED = ['他她它', '的地得', '作做', '象像', '坐座', '那哪', '在再', '吗嘛么', '啊阿呀', '带戴', '分份', '园圆', '已以', '和合', '须需']
plan_words = {w['w'] for L in P['lessons'] for w in L['words']}
def fits(c, cue):                                       # may x stand next to c when this hint is heard?
    word = cue.split('，')[-1][:len(cue.split('，')[-1]) - 2] if cue.endswith('的' + c) else cue.split('，')[-1]
    bad = set(cue) | {x for g in MIXED if c in g for x in g}
    return bad, lambda x: x not in bad and (w2 := word.replace(c, x)) not in phrases_dict and w2 not in plan_words
def wrong(c, cue, lv):
    if c not in ALIKE: return '', ''                    # run scripts/char_alike.py
    bad, ok = fits(c, cue)
    near = lambda xs: [x for x in xs if LV.get(x, 9) <= lv + 2] + [x for x in xs if LV.get(x, 9) > lv + 2]   # characters of about this level first
    h = [x for x in near(ALIKE[c]['h']) if ok(x)][:4]
    return ''.join([x for x in near(ALIKE[c]['s']) if x not in bad and (x not in ALIKE[c]['h'] or ok(x))][:6]), ''.join(h)
levels, missing = [], []
for l in range(top + 1):
    cs = []
    for c, lv, py in chars:
        if lv != l: continue
        it = {'c': c, 'd': D[c], 'py': app[c]['py'] if c in app else cues[c]['py'] if c in cues else py}
        if c in cues and (ROOT / 'docs/audio' / clip(cues[c]['cue'])).exists(): it.update(cue=cues[c]['cue'], a=clip(cues[c]['cue']))
        if l <= PICK and (c in app or 'a' in it) and not clear(c): it['no'] = 1         # the clip is not clear: never asked by listening
        if l <= PICK and not it.get('no') and (c in app or 'a' in it):
            it['s'], it['h'] = wrong(c, human_cue(c) or it.get('cue') or app[c]['cue'], l)
        cs.append(it)
        if l <= PICK and 's' not in it: missing.append(c)
    ws = sorted({(w['w'], w['py']) for L in P['lessons'] if L['level'] == l for w in L['words'] if len(w['w']) == 2 and w['w'] not in SKIP and any(LV.get(c) == l for c in w['w'])}) if l > PICK else []
    levels.append({'level': l, 'chars': cs, 'words': [{'w': w, 'd': max(D.get(c, l + .5) for c in w)} for w, _ in ws]})
    ask = len(ws) if l > PICK else sum(not x.get('no') and bool(x.get('a') or (x['c'] in app and app[x['c']]['cue'] in C['audio'])) for x in cs)
    if l <= PICK: print('  not asked (unclear):', ''.join(x['c'] for x in cs if x.get('no')))
    print(f'L{l}: {len(cs)} characters, {ask} items to ask')
    if ask < 20: raise SystemExit(f'L{l} has only {ask} items to ask: the Level test needs at least 20')
json.dump({'v': C.get('audioVersion', '1'), 'pick': PICK, 'levels': levels}, open(ROOT / 'docs/data/placement.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
# The quizzes in lessons and in the daily review (docs/app.js charQuestion): for every character in the app, the look-alikes and
# homophones among the app's characters, best first. The app picks from these only what the child has learned.
print('not asked in all:', len(missing), ''.join(missing))
quiz = {}
for c in app:
    if c not in ALIKE: continue
    bad, ok = fits(c, human_cue(c) or app[c]['cue'])
    same = set(ALIKE[c]['H'])
    quiz[c] = [''.join(x for x in ALIKE[c]['l'] if x in app and x not in bad and x not in same)[:30], ''.join(x for x in ALIKE[c]['H'] if x in app and ok(x))]
json.dump(quiz, open(ROOT / 'docs/data/alike.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('quiz options for', len(quiz), 'characters')
