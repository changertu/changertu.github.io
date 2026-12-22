// "Use as an APP": how to put 长耳兔跟读 (LongEars) on the home screen, browser by browser: [{ t: text, p: picture }].
// Pictures are simple drawings of the browser (made here), except Chrome's install box, which is a real screenshot.
// Always light, like a screenshot. The words say everything too, so the pictures are hidden from screen readers.
const G = {
  share: '<path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/>',
  dotsV: '<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="4"/>', dotsH: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/>',
  lines: '<path d="M4 6h16M4 12h16M4 18h16"/>', back: '<path d="M15 5l-7 7 7 7"/>', tabs: '<rect x="4" y="4" width="16" height="16" rx="4"/>',
  plus: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>', star: '<path d="M12 4l2.4 5 5.6.7-4 3.9 1 5.4-5-2.7-5 2.7 1-5.4-4-3.9 5.6-.7z"/>',
  copy: '<rect x="4" y="8" width="12" height="12" rx="2"/><path d="M8 8V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-3"/>', phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  install: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M12 7v7M9 11l3 3 3-3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
};
const ic = (n, x, y, s = 20, c = '#3c3c43') => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${G[n]}</svg>`;
const tx = (s, x, y, o = '') => `<text x="${x}" y="${y}" font-size="14" fill="#1c1c1e" ${o}>${s}</text>`;
const ring = (x, y, w, h, r = 10) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="#e8503a" stroke-width="3"/>`;
const pic = (h, body) => `<svg class="ig-pic" viewBox="0 0 260 ${h}" aria-hidden="true"><rect x="1" y="1" width="258" height="${h - 2}" rx="14" fill="#f4f1ee" stroke="#d8d0ca"/>${body}</svg>`;
const page = (y, h) => `<rect x="12" y="${y}" width="236" height="${h}" rx="8" fill="#fff"/><image href="icon.svg" x="24" y="${y + 12}" width="28" height="28"/><rect x="62" y="${y + 21}" width="110" height="10" rx="5" fill="#ecdfd9"/>`;
// the browser with its bar on top or at the bottom and the button to tap (the last one) ringed; share: an extra Share button inside the address box
const bar = (g, at = 'top', o = {}) => {
  const y = at === 'top' ? 12 : 72, row = o.row;
  const inside = row ? row.map((n, i) => { const x = 28 + i * (204 / (row.length - 1)) - 10; return ic(n, x, y + 7) + (n === g ? ring(x - 7, y, 34, 34) : ''); }).join('')
    : `<rect x="14" y="${y + 2}" width="${o.inBox ? 232 : 192}" height="30" rx="15" fill="#fff"/><text x="28" y="${y + 22}" font-size="12" fill="#8a8a8e">${location.hostname}</text>${ic(g, 217, y + 7)}${ring(210, y, 34, 34)}`;
  return pic(118, page(at === 'top' ? 54 : 12, 52) + inside);
};
// a menu or share list with the row to tap ringed (pick)
const menu = (rows, pick) => pic(rows.length * 34 + 20, `<rect x="24" y="10" width="212" height="${rows.length * 34}" rx="10" fill="#fff"/>` + rows.map(([g, s], i) =>
  ic(g, 36, 17 + i * 34) + (s ? tx(s, 66, 32 + i * 34, s.length > 22 ? 'style="font-size:12.5px"' : '') : `<rect x="66" y="${22 + i * 34}" width="${90 + i % 2 * 30}" height="9" rx="4.5" fill="#e6e2df"/>`) + (i === pick ? ring(26, 11.5 + i * 34, 208, 31) : '')).join(''));
const iosAdd = web => pic(web ? 148 : 108, `<rect x="12" y="10" width="236" height="${web ? 128 : 88}" rx="12" fill="#fff"/>${tx('Add to Home Screen', 122, 34, 'text-anchor="middle" font-weight="700" style="font-size:13px"')}${tx('Add', 220, 34, 'text-anchor="middle" font-weight="700" style="fill:#2f7cf6"')}${ring(200, 16, 40, 27)}
  <image href="icon.svg" x="26" y="52" width="34" height="34"/>${tx('长耳兔跟读', 72, 74)}
  ${web ? `<path d="M26 98h208" stroke="#e6e2df"/>${tx('Open as Web App', 26, 123)}<rect x="196" y="107" width="38" height="22" rx="11" fill="#34c759"/><circle cx="223" cy="118" r="9" fill="#fff"/>` : ''}`);
const SHARE = '<svg viewBox="0 0 24 24" class="shareic" aria-label="Share">' + G.share + '</svg>';
const shot = '<span class="ig-shot"><img src="install-chrome2.png" width="266" height="199" alt="" class="ig-pic"></span>';
const sheet = { t: 'Scroll down and tap <b>Add to Home Screen</b>.', p: menu([['copy'], ['star'], ['plus', 'Add to Home Screen']], 2) };

export function installSteps({ ua, ios, ipad }) {
  if (/MicroMessenger|WeChat/i.test(ua)) return [
    { t: 'WeChat can’t add it. Tap <b>⋯</b> at the top.', p: bar('dotsH') },
    { t: `Tap <b>${ios ? 'Open in Safari' : 'Open in browser'}</b>. Then open this page (For parents → Settings) there and follow the steps.`, p: menu([['copy'], ['globe', ios ? 'Open in Safari' : 'Open in browser'], ['star']], 1) }];
  if (ios) {
    const web = +(ua.match(/Version\/(\d+)/)?.[1] || 0) >= 26;                      // Safari 26 moved Share behind ⋯ on iPhone and added the Web App switch
    const add = { t: `Tap <b>Add</b>.${web ? ' Leave <b>Open as Web App</b> on.' : ''}`, p: iosAdd(web) };
    if (/FxiOS/.test(ua)) return [{ t: 'Tap the menu <b>☰</b> or <b>⋯</b>.', p: bar('lines', 'bottom', { row: ['back', 'plus', 'tabs', 'lines'] }) }, { t: `Tap ${SHARE} <b>Share</b>.`, p: menu([['star'], ['share', 'Share'], ['copy']], 1) }, sheet, add];
    if (/CriOS/.test(ua)) return [{ t: `Tap ${SHARE} <b>Share</b> in the address bar.`, p: bar('share', 'top', { inBox: true }) }, sheet, add];
    if (/EdgiOS|OPiOS|OPT\/|DuckDuckGo|MQQBrowser|UCBrowser|baidu/i.test(ua)) return [{ t: `Open the browser menu and tap ${SHARE} <b>Share</b>. If there is no Share, open this page in Safari.`, p: menu([['star'], ['share', 'Share'], ['copy']], 1) }, sheet, add];
    if (ipad) return [{ t: `Tap ${SHARE} <b>Share</b> at the top right.`, p: bar('share') }, sheet, add];
    if (web) return [{ t: `Tap <b>⋯</b> next to the address. (If you see ${SHARE} there, tap that and skip step 2.)`, p: bar('dotsH', 'bottom') }, { t: `Tap ${SHARE} <b>Share</b>.`, p: menu([['share', 'Share'], ['star'], ['tabs']], 0) }, sheet, add];
    return [{ t: `Tap ${SHARE} <b>Share</b> at the bottom of the screen.`, p: bar('share', 'bottom', { row: ['back', 'share', 'star', 'tabs'] }) }, sheet, add];
  }
  if (/SamsungBrowser/.test(ua)) return [
    { t: 'Tap the menu <b>☰</b> at the bottom right.', p: bar('lines', 'bottom', { row: ['back', 'star', 'tabs', 'lines'] }) },
    { t: 'Tap <b>Add page to</b>.', p: menu([['star'], ['plus', 'Add page to'], ['copy']], 1) },
    { t: 'Tap <b>Home screen</b>, then <b>Add</b> or <b>Install</b>.', p: menu([['star'], ['phone', 'Home screen']], 1) }];
  if (/Firefox\//.test(ua)) return [
    { t: 'Tap the menu <b>⋮</b>.', p: bar('dotsV') },
    { t: 'Tap <b>Add to Home screen</b> (or <b>Install</b>).', p: menu([['star'], ['phone', 'Add to Home screen'], ['copy']], 1) }];
  if (/EdgA\//.test(ua)) return [
    { t: 'Tap the menu <b>⋯</b> or <b>☰</b> at the bottom.', p: bar('lines', 'bottom', { row: ['back', 'star', 'tabs', 'lines'] }) },
    { t: 'Tap <b>Add to phone</b>.', p: menu([['star'], ['phone', 'Add to phone'], ['copy']], 1) }];
  if (/MiuiBrowser|XiaoMi/i.test(ua)) return [
    { t: 'Tap the menu <b>☰</b>.', p: bar('lines', 'bottom', { row: ['back', 'star', 'tabs', 'lines'] }) },
    { t: 'Tap <b>添加到桌面</b> (Add to home screen).', p: menu([['star'], ['phone', '添加到桌面'], ['copy']], 1) }];
  if (/HuaweiBrowser|HONORBrowser/i.test(ua)) return [
    { t: 'Tap the menu <b>⋮</b>.', p: bar('dotsV', 'bottom', { row: ['back', 'star', 'tabs', 'dotsV'] }) },
    { t: 'Tap <b>添加至</b> (Add to).', p: menu([['star'], ['plus', '添加至'], ['copy']], 1) },
    { t: 'Tap <b>桌面</b> (Home screen).', p: menu([['star'], ['phone', '桌面']], 1) }];
  if (/UCBrowser|Quark|MQQBrowser/i.test(ua)) return [
    { t: 'Open the browser menu.', p: bar('lines', 'bottom', { row: ['back', 'star', 'lines', 'tabs'] }) },
    { t: 'Tap <b>添加到桌面</b> (Add to home screen).', p: menu([['star'], ['phone', '添加到桌面'], ['copy']], 1) }];
  if (/Chrome\//.test(ua) && !/; wv\)|Version\/4\.0|OPR\/|YaBrowser|Brave/.test(ua)) return [
    { t: 'Tap the menu <b>⋮</b> at the top right.', p: bar('dotsV') },
    { t: 'Tap <b>Install and create shortcut</b>. (Older Chrome: <b>Add to home screen</b>.)', p: menu([['star'], ['copy'], ['install', 'Install and create shortcut']], 2) },
    { t: 'Tap <b>Install</b>. If Chrome asks first, choose <b>Install</b>, not Create shortcut.', p: shot }];
  return [
    { t: 'Open the browser menu.', p: bar('dotsV') },
    { t: 'Look for <b>Add to Home screen</b> or <b>添加到桌面</b>. In <b>Via</b>: long-press <b>添加书签</b> (Add bookmark). If your browser has neither, open this page in Chrome.', p: menu([['star'], ['phone', 'Add to Home screen'], ['copy']], 1) }];
}
export const stepsHtml = env => `<ol class="ig">${installSteps(env).map(s => `<li><p>${s.t}</p>${s.p}</li>`).join('')}</ol>`;
