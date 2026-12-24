"""Make candidate takes for ONE clip (Redo sound in the Course plan workbench), also for a draft line not in the app yet.

  python3 scripts/make_clip.py <model-dir> --key "leo|不要，我要大的！" [--say-as 孩] [--voice 183] [--n 3] [--nonce abc]

--say-as: text the voice should read instead (e.g. a homophone to fix a wrong reading); the app still shows the original.
Writes docs/candidates/<stem>-1.mp3 … and docs/candidates/<stem>.json (the app polls for the matching nonce).
"""
import argparse, json, os, time
import tts_core as T

ap = argparse.ArgumentParser()
ap.add_argument('model_dir')
ap.add_argument('--key', required=True)
ap.add_argument('--say-as', default='')
ap.add_argument('--voice', default='')
ap.add_argument('--n', type=int, default=3)
ap.add_argument('--nonce', default='')
a = ap.parse_args()
items = {i['key']: i for i in json.load(open(T.ROOT + 'course/speech_texts.json', encoding='utf-8'))}
it = items.get(a.key)
if not it:   # a clip of a coming level: its text and pinyin are in the queue
    try: it = next((i for i in json.load(open(T.ROOT + 'course/speech_queue.json', encoding='utf-8')) if i['key'] == a.key), None)
    except FileNotFoundError: pass
if not it:   # not in the app yet (a draft in the course plan): the same role and file name the build will use
    import hashlib
    role, text = a.key.split('|', 1) if '|' in a.key else ('narrator', a.key)
    if not text.strip() or len(text) > 80: raise SystemExit(f'Bad clip key: {a.key}')
    it = {'key': a.key, 'role': role, 'text': text, 'file': hashlib.sha1(a.key.encode('utf-8')).hexdigest()[:12] + '.mp3'}
import os
_hp = T.ROOT + 'docs/data/human-audio.json'
_h = json.load(open(_hp, encoding='utf-8')) if os.path.exists(_hp) else {}
if a.key in _h or a.key in {v.get('cue') for v in _h.values()}:
    raise SystemExit(f'{a.key} has a human recording; re-record it on the admin "Record characters" page instead.')
voices = T.saved_voices()
sid = int(a.voice) if a.voice.strip().isdigit() else voices[it['role']]
if not 0 <= sid <= 186: raise SystemExit('Voice must be 0-186')
text = a.say_as.strip() or it['text']
if len(text) > 80: raise SystemExit('say-as text is too long')
T.init(a.model_dir)
stem = it['file'][:-4]
os.makedirs(T.ROOT + 'docs/candidates', exist_ok=True)
out = []
for k in range(1, max(1, min(a.n, 5)) + 1):
    got = T.synth(text, sid, None if a.say_as.strip() else it.get('py'))
    if got is None: raise SystemExit(f'Voice {sid} could not say: {text}')
    e, x, sr = got
    name = f'{stem}-{k}.mp3'
    T.encode(x, sr, T.ROOT + 'docs/candidates/' + name)
    out.append({'file': name, 'soundError': round(e, 2)})
    print(f'{name} sound error {e:.2f}', flush=True)
json.dump({'key': a.key, 'target': it['file'], 'text': it['text'], 'sayAs': text, 'voice': sid, 'nonce': a.nonce,
           'created': int(time.time()), 'candidates': out},
          open(T.ROOT + f'docs/candidates/{stem}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('done', stem)
