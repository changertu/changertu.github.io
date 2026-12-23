"""Check course/topics.json (topic lessons, course/DESIGN.md 主题课) against the current course plan.

Errors: a character that is neither taught by the end of the lesson's level nor part of a topic word; a topic word that is
not in the text; more than 5 topic words; topic-word characters in the question's options; pinyin count; punctuation (L0-L1).
"""
import json, os, re, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'course')
HAN = re.compile(r'[\u4e00-\u9fff]')
plan = json.load(open(f'{R}/plan.json', encoding='utf-8'))
level = {}
for L in plan['lessons']:
    for x in L['chars']:
        level[x['c']] = min(level.get(x['c'], 99), L['level'])
bad = 0
def syllables(zh, py):
    # erhua: 哪儿 is one syllable (nǎr) over two characters, as in scripts/build_course.py er_split
    sy, hz = re.findall(r"[^\s,.!?]+", py), HAN.findall(zh)
    return len(sy) + sum(1 for i, t in enumerate(sy) if t.endswith('r') and t[:-1] not in ('e', 'é', 'è', 'ě', 'ē') and '儿' in zh) if len(hz) > len(sy) else len(sy)
for T in json.load(open(f'{R}/topics.json', encoding='utf-8'))['topics']:
    for L in T['lessons']:
        err, text = [], ''.join(l['zh'] for l in L['lines'])
        words = [w['w'] for w in L['words']]
        ok = lambda c: level.get(c, 99) <= L['after']
        extra = {c for w in words for c in w if not ok(c)}
        for c in sorted(set(HAN.findall(L['title'] + text))):
            if not ok(c) and c not in extra: err.append(f'{c}: not taught by L{L["after"]} and not in a topic word')
        for c in sorted(extra):                                  # a new character may appear only inside its topic word
            rest = L['title'] + text
            for w in words: rest = rest.replace(w, '')
            if c in rest: err.append(f'{c}: used outside its topic word')
        if not 1 <= len(words) <= 5: err.append(f'{len(words)} topic words (at most 5)')
        err += [f'{w}: not in the text' for w in words if w not in text]
        for zh, py in [(L['title'], L['titlePinyin'])] + [(l['zh'], l['py']) for l in L['lines']] + [(w['w'], w['py']) for w in L['words']]:
            if len(HAN.findall(zh)) != syllables(zh, py): err.append(f'pinyin count: {zh}')
            if L['after'] <= 1 and re.search(r'[^\u4e00-\u9fff，。！？]', zh): err.append(f'punctuation: {zh}')
        q = L['question']
        for o in q['options']:
            err += [f'question option {o}: {c} not taught' for c in HAN.findall(o) if not ok(c)]
        if not 1 <= q['answer'] <= len(q['options']): err.append('question answer out of range')
        print(f"{L['id']} {L['title']}  after L{L['after']}  {len(HAN.findall(text))} characters, {len(L['lines'])} lines, "
              f"not taught yet: {''.join(sorted(extra)) or '-'}  {'OK' if not err else ''}")
        for e in err: print('   !', e)
        bad += len(err)
sys.exit(1 if bad else 0)
