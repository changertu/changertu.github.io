"""Add sound to-dos to course/todos.json (shown above the lesson text in the Course plan).
    python3 scripts/add_todos.py FILE.json      # [{"clip": key, "text": .., "role": .., "what": .., "fix": ..}]
A clip that already has an open item is left alone; a finished one gets a new item."""
import datetime, json, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
load = lambda p, d: json.load(open(R + p, encoding='utf-8')) if os.path.exists(R + p) else d
D, O, H = load('course/todos.json', {'items': []}), load('docs/data/audio-overrides.json', {}), load('docs/data/human-audio.json', {})
now = datetime.datetime.now(datetime.timezone.utc); t = now.isoformat(timespec='milliseconds').replace('+00:00', 'Z')
n = 0
for x in json.load(open(sys.argv[1], encoding='utf-8')):
    if any(i['at'].get('clip') == x['clip'] and 'done' not in i for i in D['items']): continue
    n += 1
    D['items'].append({'id': f"c{int(now.timestamp()):x}-{n}", 'at': {'k': 'sound', 'clip': x['clip'], 'text': x['text'], 'role': x['role']}, 'what': x['what'], 'fix': x['fix'],
                       'by': 'claude', 'made': t, 'was': (H.get(x['clip']) or {}).get('v') or O.get(x['clip'], '')})
json.dump(D, open(R + 'course/todos.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print('added', n, 'items', len(D['items']))
