"""Wrong answers that make a child look twice, for every course character → course/char_alike.json {char: {"s": look-alikes, "h": homophones}}.
Used by the Level test and the quizzes (scripts/build_placement.py). Lists best first; l and H are the long versions of s and h
(the quizzes pick only among characters the child has learned, so they need more to choose from).
  s  look-alikes: PAIRS (well-known confusions, by hand) first, then how much the drawn characters overlap (stroke data,
     docs/data/strokes), helped by a shared sound part or radical.
  h  homophones: same syllable, same tone first (which of them fit a question is decided there: it depends on the example word).
  python3 scripts/char_alike.py      (needs: numpy, opencv-python-headless)"""
import json, re, unicodedata, sys
from pathlib import Path
import numpy as np, cv2
ROOT = Path(__file__).resolve().parent.parent; load = lambda p: json.load(open(ROOT / p, encoding='utf-8'))
PAIRS = '''人入八大个 大太天夫犬 土士王工干 王玉主五 日目白自百 日曰田由甲电 木本术未末 木林森休 己已巳 刀力刃九 小少水 口回四 手毛 牛午生 上土下止 于干千 我找 你他们 他她地池也 妈吗骂码 那哪 这过进还近远运 买卖头实 问间闻门闪们 见贝觉现 见儿几 云去会 天无元 月用朋明 开井并 问同向 东车乐练 西四酒要 来米 米木 鸟乌岛 马鸟 儿几九 心必 看着 看目眼 爸爷爬 哥可歌 弟第 朵多 花化草 草早 早旱晚 晴睛请清情青 跑抱包饱泡炮 河何可 红江工 住往主注 拉站位 课棵颗果 话活说语 听近新 吃吹次喝 喝渴 右石左 左在有友 右古若 名各 外处冬 冬图 名多夕 分公 今令 全金 会合 兔免 飞气 风几凤 衣农 书长 长张 竹个 虫中 中口 鱼田 石右 山出 电申 走是足 足跑 快块决 找我 打扫 拿盒 园圆元 体休本 作昨 坐座 坏怀环 没设 睡眼 往住 得很 很恨 都者 都部 放方房 故做 教数 午年牛 年午 半米平 平乎 夏复 复夏 边力 边这 送关 关美 关开 笑竹 第弟 等第 答第 直真 真具其 其甚 且目 看春 春香 香看 秋和 种和 和种 吧爸 把爬 拍怕伯 怕拍 静净争 净静 贵责 员贵 货贷 问闷 间问 听所 所诉 告先 先告洗 洗先 冷令 今冷 名岁 岁多 岛鸟 船般 般船 被皮波破 跳桃逃 桃跳 护户 户护房 尸户 找战 战站 站战占 住佳 低底 底低 纸低 奶仍 扔奶 场扬汤 汤场 奇骑 狗够句 够狗 跟很银根 银跟 根跟很 饭反返 反友 饿我 饺校交 校饺 较校 猫描 猪著 都猪 黑墨 墨黑 里黑 理里 果里 雪雷雨 雷雪 雨两 两雨 再两 用同 同用 周同 干千 千干 禾木 来禾 己几 吗吧 吧把 呀牙 牙呀 哈给 给拾 拾给 真直 能熊 熊能 然燃 热熟 熟热 照热 点热 京凉 凉京 高京 亮高 高亮 爱受 受爱 觉学 学字觉 字学子 子了字 了子 安字家 家安 定宝 宝玉定 宝家 完定 它宝 安女 女好安 好妈女 妹姐 姐妹 姑妹 奶妈 始妈 莓梅每海 阱井讲进 淇其期棋 呱瓜孤狐'''
FAM = {}
for g in PAIRS.split():
    for c in g: FAM.setdefault(c, []).extend(x for x in g if x != c)
P = load('course/plan.json'); chars = [(g['c'], g['py'].split('/')[0]) for L in P['lessons'] for g in L['chars']]
base = {}
for line in open(ROOT / 'course/char_common_base.json', encoding='utf-8'):
    line = line.strip().rstrip(',')
    if line.startswith('{'): d = json.loads(line); base[d['char']] = d
# the characters of the levels still being written (not in the plan yet) count too
have = {c for c, _ in chars}
chars += [(c, base[c]['pinyin'][0]) for L in load('course/L0-L6_proposal.json')['lessons'] for c in L['chars'] if c in base and c not in have]
bare = lambda p: ''.join(x for x in unicodedata.normalize('NFD', p) if unicodedata.category(x) != 'Mn').replace('ü', 'v')
app = {x['c']: x['py'] for x in load('docs/data/course.json')['chars']}
py = {c: app.get(c, p) for c, p in chars}
def pts(path):                                          # an SVG outline (M L Q C Z) → polygon points
    out = []; cur = None
    for cmd, args in re.findall(r'([MLQCZ])([^MLQCZ]*)', path):
        v = [float(x) for x in re.findall(r'-?[\d.]+', args)]
        if cmd in 'ML': cur = v[-2:]; out.append(cur)
        elif cmd == 'Q':
            a, b, c = cur, v[:2], v[2:4]
            out += [[(1 - t) ** 2 * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i] for i in (0, 1)] for t in (.25, .5, .75, 1)]; cur = c
        elif cmd == 'C':
            a, b, c, d = cur, v[:2], v[2:4], v[4:6]
            out += [[(1 - t) ** 3 * a[i] + 3 * t * (1 - t) ** 2 * b[i] + 3 * t * t * (1 - t) * c[i] + t ** 3 * d[i] for i in (0, 1)] for t in (.25, .5, .75, 1)]; cur = d
    return out
N = 64; V = []; names = []; ns = []
for c, _ in chars:
    f = ROOT / f'docs/data/strokes/{ord(c):x}.json'
    if not f.exists(): continue
    im = np.zeros((N * 4, N * 4), np.uint8); st = json.load(open(f))['strokes']
    for s in st:
        q = np.array([[x / 1024 * N * 4, (900 - y) / 1024 * N * 4] for x, y in pts(s)], np.int32)
        if len(q) > 2: cv2.fillPoly(im, [q], 255)
    im = cv2.GaussianBlur(im, (0, 0), 7); v = cv2.resize(im, (N, N), interpolation=cv2.INTER_AREA).astype(np.float32).ravel()
    v -= v.mean(); V.append(v / np.linalg.norm(v)); names.append(c); ns.append(len(st))
V = np.stack(V); S = V @ V.T; ns = np.array(ns); at = {c: i for i, c in enumerate(names)}
rad = [base.get(c, {}).get('radicals', '') for c in names]
fam = {g['c']: m[1] for L in P['lessons'] for g in L['chars'] if (m := re.match(r'声旁 (.)', g.get('family') or ''))}
out = {}
allc = [c for c, _ in chars]; known = set(allc)
for c, _ in chars:
    s = [x for x in dict.fromkeys(FAM.get(c, [])) if x in known]
    if c in at:
        i = at[c]; sc = S[i] - 0.012 * np.abs(ns - ns[i])
        sc = sc + np.array([0.08 * bool(rad[i] and rad[i] == r) + 0.12 * bool(c == fam.get(n) or n == fam.get(c) or (c in fam and fam.get(n) == fam[c])) for n, r in zip(names, rad)])
        sc[i] = -9
        s += [names[j] for j in np.argsort(-sc)[:14] if names[j] not in s and sc[j] > 0.45]
    h = sorted((x for x in allc if x != c and bare(py[x]) == bare(py[c])), key=lambda x: (py[x] != py[c], allc.index(x)))
    more = [names[j] for j in np.argsort(-sc)[:120] if names[j] not in s and sc[j] > 0.2] if c in at else []
    out[c] = {'s': ''.join(s[:12]), 'h': ''.join(h[:10]), 'l': ''.join((s + more)[:90]), 'H': ''.join(h)}
json.dump(out, open(ROOT / 'course/char_alike.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if __name__ == '__main__':
    for c in sys.argv[1] if len(sys.argv) > 1 else '人大日木书雨饭洗山黑口云草鸟牛火电买外笑晴跑课您给家看妈读城情绿': print(c, out.get(c))
    print('characters with fewer than 3 look-alikes:', ''.join(c for c, v in out.items() if len(v['s']) < 3))
