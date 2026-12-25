"""Checks course/self_read.json: only characters taught by the end of the text's unit; answers in range; lengths. python3 scripts/self_read_check.py"""
import json, re
P = json.load(open('course/plan.json', encoding='utf-8')); H = re.compile('[\u4e00-\u9fff]'); bad = 0
for t in json.load(open('course/self_read.json', encoding='utf-8'))['texts']:
    known = {g['c'] for l in P['lessons'] if int(l['id'].split('-')[0]) <= t['unit'] for g in l['chars']}
    text = ''.join([t['title'], t.get('head', ''), *t['paras'], *t.get('sign', [])]); new = sorted(set(H.findall(text)) - known)
    qnew = sorted({c for q in t['qs'] for c in H.findall(q['q'] + ''.join(q['options']))} - known)
    rng = [q['q'] for q in t['qs'] if not 1 <= q['answer'] <= len(q['options']) or len(set(q['options'])) < len(q['options'])]
    print(t['unit'], t['title'], len(H.findall(''.join(t['paras']))), 'characters', 'not taught:', ''.join(new) or '-', 'in questions:', ''.join(qnew) or '-', rng or ''); bad += bool(new or qnew or rng)
raise SystemExit(bad)
