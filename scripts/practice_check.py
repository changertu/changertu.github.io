"""Checks the practice questions of the lessons (docs/practice.js; course/DESIGN.md 每课流程 4b). Used by build_course.py for the
published lessons, and by hand for the drafts:  python3 scripts/practice_check.py [lesson …]   (no lesson: all that have questions)
Mechanical checks only: characters taught, gaps, answers, options, no sentence copied from the text. Whether an answer is the only
right one and a sentence is natural is for the independent review (course/TEXT_REVIEW.md 练习)."""
import json, re, sys
KINDS = ('fillWord', 'connector', 'reorder', 'fixError', 'sentenceOrder')
HZ = re.compile('[\u4e00-\u9fff]'); bare = lambda s: ''.join(HZ.findall(s))
def items(L): return [{'t': e['type'], **q} for e in L.get('exercises') or [] if e['type'] in KINDS for q in e.get('qs') or []]
def full(q):
    """The sentence(s) the child reads in the end."""
    o = (q.get('options') or [''])[int(q.get('answer') or 1) - 1] if q.get('options') else ''
    if q['t'] == 'fillWord': return [re.sub('＿+', o, q['s'])]
    if q['t'] == 'connector':
        ws = iter(re.split('…+', o)); return [re.sub('＿+', lambda m: next(ws, ''), q['s'])]
    if q['t'] == 'fixError': return [''.join(o + re.sub('^[\u4e00-\u9fff]+', '', p) if i == q['bad'] - 1 else p for i, p in enumerate(q['pieces']))]
    if q['t'] == 'reorder': return [''.join(q['pieces']) + q.get('end', '。')]
    return q['sentences']
def check(L, known):
    err = []; text = [bare(x) for l in L['text']['lines'] for x in re.split('[，。！？：；]', l['zh'])]; whole = bare(''.join(l['zh'] for l in L['text']['lines']))
    for n, q in enumerate(items(L), 1):
        at = lambda m: err.append(f"{L['id']} practice {n} ({q['t']}): {m}")
        try:
            said = ''.join(str(v) if isinstance(v, str) else ''.join(v) for k, v in q.items() if k in ('s', 'options', 'pieces', 'sentences'))
            new = sorted({c for c in HZ.findall(said) if c not in known})
            if new: at('characters not taught yet: ' + ''.join(new))
            if 'options' in q or q['t'] in ('fillWord', 'connector', 'fixError'):
                if len(q['options']) < 3 or len(set(q['options'])) != len(q['options']): at('needs 3 different options')
                if not 1 <= int(q['answer']) <= len(q['options']): at('no such answer')
            if q['t'] == 'fillWord' and len(re.findall('＿+', q['s'])) != 1: at('needs one gap ＿')
            if q['t'] == 'connector' and (len(re.findall('＿+', q['s'])) != 2 or any(len(re.split('…+', x)) != 2 for x in q['options'])): at('needs two gaps and options like 因为……所以')
            if q['t'] == 'fixError':
                if not 1 <= int(q['bad']) <= len(q['pieces']): at('no such wrong piece')
                elif bare(q['pieces'][q['bad'] - 1]) in q['options']: at('the wrong word is among the options')
                if len(q['pieces']) < 3: at('too few pieces')
            if q['t'] == 'reorder':
                if not 4 <= len(q['pieces']) <= 7: at('needs 4–7 pieces')
                for x in q.get('also') or []:
                    if sorted(bare(x)) != sorted(bare(''.join(q['pieces']))): at('another right order uses other words: ' + x)
            if q['t'] == 'sentenceOrder' and not 3 <= len(q['sentences']) <= 5: at('needs 3–5 sentences')
            for s in full(q) if q['t'] != 'sentenceOrder' else []:                      # the events of the story may use its words
                if len(bare(s)) >= 7 and bare(s) in whole: at('copied from the text: ' + s)
        except (KeyError, ValueError, TypeError, IndexError) as e: at(f'not filled in ({e!r})')
    return err
if __name__ == '__main__':
    P = json.load(open('course/plan.json', encoding='utf-8')); known, bad, n = set(), [], 0
    for L in P['lessons']:
        known |= {g['c'] for g in L['chars']}
        if (not sys.argv[1:] or L['id'] in sys.argv[1:]) and items(L): n += len(items(L)); bad += check(L, known)
    print('\n'.join(bad)); print(n, 'questions,', len(bad), 'problems'); sys.exit(bool(bad))
