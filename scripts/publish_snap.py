"""Published snapshots (course/DESIGN.md 课文状态与发布).

When a lesson is published, the Course plan page keeps a copy of what children see in
text.published.snap = {chars, words, exercises, text (without its status records)}.
scripts/build_course.py builds the app from these snapshots, so editing a published lesson
never changes (or removes) what children see until the new version is published.

This file holds the Python side of the snapshot (same fields as snapOf() in docs/plan-review.js) and a
one-off migration for lessons published before snapshots existed:

  python3 scripts/publish_snap.py migrate <git-commit-of-the-publish>

It copies each published lesson from that commit's course/plan.json (where its text fingerprint matched)
into the current plan, in course/plan.json and docs/data/plan.json.

  python3 scripts/publish_snap.py publish <level> [<level> …] --by "<who decided, when>"

publishes all the drafts of these levels at once when the owner asks for it in chat (then run rebuild.yml). A lesson whose
text changed since its independent review stops everything.

  python3 scripts/publish_snap.py exercises <level> [<level> …] --by "<who decided, when>"

puts the current exercises of already published lessons into what children see (nothing else of the lesson; a lesson
with any other unpublished change stops everything)."""
import json, subprocess, sys
from text_hash import text_hash

STATUS = ('reviewed', 'confirmed', 'published', 'picture', 'aiReviewed')

def snap_of(L):
    T = {k: v for k, v in L['text'].items() if k not in STATUS}
    return {'chars': L['chars'], 'words': L['words'], 'exercises': L.get('exercises') or [], 'text': T}

def live(L):
    """The version of a lesson children see, or None if it is not published."""
    T = L.get('text') or {}
    P = T.get('published') or {}
    if P.get('snap'):
        return {**L, **P['snap']}
    if P.get('hash') and P['hash'] == text_hash(T):       # published before snapshots existed
        return L
    return None

if __name__ == '__main__' and sys.argv[1:2] == ['migrate']:
    old = json.loads(subprocess.check_output(['git', 'show', f'{sys.argv[2]}:course/plan.json']))
    old_by = {L['id']: L for L in old['lessons']}
    plan = json.load(open('course/plan.json', encoding='utf-8'))
    n = 0
    for L in plan['lessons']:
        P = (L.get('text') or {}).get('published')
        if not P or P.get('snap'): continue
        O = old_by.get(L['id'])
        if not O or not O.get('text') or text_hash(O['text']) != P['hash']:
            print('no matching published version for', L['id']); continue
        P['snap'] = snap_of(O); n += 1
    json.dump(plan, open('course/plan.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(plan, open('docs/data/plan.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('snapshots added:', n)

if __name__ == '__main__' and sys.argv[1:2] in (['publish'], ['exercises']):
    import datetime
    def fnv(t):
        h = 0x811c9dc5
        for b in t.encode('utf-8'): h = ((h ^ b) * 0x01000193) & 0xffffffff
        return f'{h:08x}'
    i = sys.argv.index('--by'); levels, by = {int(x) for x in sys.argv[2:i]}, sys.argv[i + 1]
    plan = json.load(open('course/plan.json', encoding='utf-8'))
    if sys.argv[1] == 'exercises':
        todo = [L for L in plan['lessons'] if L['level'] in levels and live(L) and live(L)['exercises'] != (L.get('exercises') or [])]
        bad = [L['id'] for L in todo if {**snap_of(L), 'exercises': 0} != {**snap_of(live(L)), 'exercises': 0}]
        if bad: raise SystemExit('other unpublished changes: ' + ' '.join(bad))
    else:
        todo = [L for L in plan['lessons'] if L['level'] in levels and not live(L)]
    bad = [L['id'] for L in todo if not L.get('text') or not L['text'].get('scene') or (L['text'].get('aiReviewed') or {}).get('hash') != text_hash(L['text'])]
    if bad: raise SystemExit('no text, no picture, or changed since the review: ' + ' '.join(bad))
    at = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.000Z')
    for L in todo:
        L['text']['published'] = {'hash': text_hash(L['text']), 'qhash': fnv(json.dumps(L.get('exercises') or [], ensure_ascii=False, separators=(',', ':'))),
                                  'at': at, 'by': by, 'issues': [], 'forced': False, 'snap': snap_of(L)}
    json.dump(plan, open('course/plan.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(plan, open('docs/data/plan.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('published:', len(todo))
