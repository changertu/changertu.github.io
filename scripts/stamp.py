"""Cache-busting: put a content hash on style.css / app.js in docs/index.html.
GitHub Pages lets browsers cache files for 10 minutes (WeChat's browser often longer), so without
this a phone can show new HTML with old styles. Run before every commit that changes docs/."""
import hashlib, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/docs/'
h = hashlib.sha1(b''.join(open(ROOT + f, 'rb').read() for f in ('app.js', 'style.css', 'asr-worker.js', 'scene-kit.js', 'admin-mode.js', 'scene-editor.js', 'recorder.js', 'plan-review.js', 'topic-review.js', 'level-test.js', 'placement.js', 'install-guide.js', 'cloud.js', 'sync-merge.js', 'test-mode.js', 'admin-menu.js', 'practice.js', 'review-mix.js'))).hexdigest()[:8]
p = ROOT + 'index.html'
s = open(p, encoding='utf-8').read()
s = re.sub(r'href="style\.css(\?v=\w+)?"', f'href="style.css?v={h}"', s)
s = re.sub(r'src="app\.js(\?v=\w+)?"', f'src="app.js?v={h}"', s)
s = re.sub(r'(rel="modulepreload" href="[\w-]+\.js)(\?v=\w+)?"', rf'\1?v={h}"', s)
open(p, 'w', encoding='utf-8').write(s)
p = ROOT + 'admin/index.html'                          # Choose Voices shares the Admin menu
s = open(p, encoding='utf-8').read()
s = re.sub(r"admin-menu\.js(\?v=\w+)?'", f"admin-menu.js?v={h}'", s)
open(p, 'w', encoding='utf-8').write(s)
print('stamped', h)
