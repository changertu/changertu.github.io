// Scene kit: every lesson picture is composed from the same parts, so Mia, Leo and Mom always look the same.
// renderScene(spec, style) -> SVG string (viewBox 800 x 500).
// spec = { bg, weather?: 'grey', props: [{ type, x, y, size, facing? }], people: [{ who, x, y?, facing: 1|-1, pose, mood, dirty? }], front: [...props drawn over people] }
// style = 'flat' | 'outline' | 'soft'
const INK = '#2b1b3d', SKIN = '#ffd9c2', CHEEK = '#ff9a8a';
const GROUND = 440;
const KID = 1.12;                          // people are drawn a little larger than the base drawing

const PEOPLE = {
  mia: { hair: INK, tie: '#ffc21a', top: '#e8503a', bottom: '#e8503a', dress: true, legs: SKIN, sock: '#ffffff', shoe: INK, h: 1 },
  leo: { hair: '#6b3b1e', cap: '#ffc21a', brim: '#e39400', top: '#17946a', bottom: '#2f6fe4', legs: SKIN, sock: '#ffffff', shoe: '#e8503a', h: 1 },
  mom: { hair: '#5a2e1a', top: '#8a4fd8', bottom: '#8a4fd8', dress: true, long: true, legs: SKIN, shoe: '#5a2e1a', ear: '#ffc21a', h: 1.22, adult: true },
  dad: { hair: INK, top: '#3d6fb6', bottom: '#4a4a68', legs: '#4a4a68', shoe: INK, h: 1.3, adult: true, glasses: true },
  // more people of the new course (2026-12-24); as = whose hair shape they have
  hong: { as: 'teacher', hair: INK, top: '#ff9ab0', bottom: '#ff9ab0', dress: true, legs: SKIN, sock: '#ffffff', shoe: '#8a4fd8', h: 1 },
  boy: { as: 'dad', hair: '#3b2a20', top: '#ffb020', bottom: '#5d6878', legs: SKIN, sock: '#ffffff', shoe: INK, h: .96 },
  uncle: { as: 'dad', hair: '#6b3b1e', top: '#4cb866', bottom: '#3b4a63', legs: '#3b4a63', shoe: INK, h: 1.3, adult: true },
  aunt: { as: 'teacher', hair: '#7a4b2a', top: '#e39400', bottom: '#e39400', dress: true, long: true, legs: SKIN, shoe: INK, h: 1.2, adult: true },
  man: { as: 'dad', hair: INK, top: '#5d6878', bottom: INK, legs: INK, shoe: INK, h: 1.42, adult: true },
  grandma: { as: 'mom', hair: '#b9bec6', top: '#c9543f', bottom: '#c9543f', dress: true, long: true, legs: SKIN, shoe: INK, ear: '#ffc21a', h: 1.15, adult: true, glasses: true },
  grandpa: { as: 'dad', hair: '#c9cdd3', top: '#7a6a55', bottom: '#4a4a5a', legs: '#4a4a5a', shoe: INK, h: 1.22, adult: true, glasses: true },
  teacher: { hair: '#3b2a20', top: '#2fa6a0', bottom: '#2fa6a0', dress: true, long: true, legs: SKIN, shoe: '#3b2a20', h: 1.22, adult: true },
};

// arm end points relative to the shoulder, for a character facing right (+x); mirrored when facing left
const POSES = {
  idle:  { front: [[6, 34], [10, 70]],   back: [[-6, 34], [-10, 70]] },
  point: { front: [[34, 16], [72, 8]],   back: [[-6, 34], [-10, 70]] },
  reach: { front: [[34, 10], [70, -4]],  back: [[-8, 32], [-14, 66]] },
  hips:  { front: [[26, 26], [8, 58]],   back: [[-26, 26], [-8, 58]] },
  wave:  { front: [[30, -18], [42, -58]], back: [[-6, 34], [-10, 70]] },
  cheer: { front: [[22, -30], [34, -68]], back: [[-22, -30], [-34, -68]] },
  hold:  { front: [[22, 30], [44, 44]],  back: [[18, 32], [40, 46]] },
  cover: { front: [[34, -10], [-8, -50]], back: [[-34, -10], [8, -50]], over: true },   // hands over the eyes (hide and seek)
  ear:   { front: [[40, 0], [22, -40]],   back: [[-6, 34], [-10, 70]], over: true },     // hand cupped at the ear
  head:  { front: [[42, -30], [-6, -86]], back: [[-6, 34], [-10, 70]], over: true },     // hand on the head (ouch)
  bai:   { front: [[22, 58], [-19, 12]],  back: [[-22, 58], [19, 12]] },                   // hands together in front of the chest (New Year greeting)
  show:  { front: [[28, 20], [54, 6]],    back: [[40, 24], [44, 12]] },
  low:   { front: [[30, 40], [56, 82]],   back: [[-6, 34], [-10, 70]] },                 // one hand down in front (to something on the ground)
  up:    { front: [[26, -34], [40, -92]], back: [[-26, -34], [-40, -92]] },               // both arms straight up
  spread: { front: [[36, 6], [74, 2]],     back: [[-36, 6], [-74, 2]] },                 // both arms out to the sides (mother hen)                 // both hands held out in front                  // both hands held out, palms up
};

function shade(hex, amt) {                 // amt -1..1: darken / lighten
  if (hex.length === 4) hex = '#' + [...hex.slice(1)].map(c => c + c).join('');
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = v => Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt);
  return '#' + [f(r), f(g), f(b)].map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
}

function makePainter(style) {
  const defs = new Map();
  const fill = (c) => {
    if (style !== 'soft' || c === 'none') return `fill="${c}"`;
    const id = 'g' + c.slice(1);
    if (!defs.has(id)) defs.set(id, `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c, 0.22)}"/><stop offset="1" stop-color="${shade(c, -0.12)}"/></linearGradient>`);
    return `fill="url(#${id})"`;
  };
  const line = style === 'outline' ? ` stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"` : '';
  const P = {
    shape: (tag, attrs, c) => `<${tag} ${attrs} ${fill(c)}${line}/>`,
    // thick rounded stroke (arms, ties); the outline style draws a dark rim underneath
    limb: (d, c, w) => (style === 'outline' ? `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 7}" stroke-linecap="round" stroke-linejoin="round"/>` : '') +
      `<path d="${d}" fill="none" stroke="${style === 'soft' ? shade(c, 0.05) : c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,
    detail: (s) => s,                       // eyes, mouths: same in every style
    defs: () => [...defs.values()].join(''),
    style,
  };
  return P;
}

/* ---------- backgrounds ---------- */
function bgPark(P, spec) {
  if (spec?.weather === 'grey') return bgPark(P).replace(/#bfe7ff/g, '#b9c3cf').replace(/#ffd34d/g, '#b9c3cf').replace(/#9ad66b/g, '#8fbf72').replace(/#7cc95a/g, '#79b25a');
  const sky = P.style === 'soft'
    ? `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset="1" stop-color="#e3f6ff"/></linearGradient></defs><rect width="800" height="500" fill="url(#sky)"/>`
    : `<rect width="800" height="500" fill="#bfe7ff"/>`;
  return sky +
    P.shape('circle', 'cx="690" cy="80" r="42"', '#ffd34d') +
    P.shape('path', 'd="M90 120c0-22 30-30 44-14 10-20 46-16 48 8 22 0 26 26 6 30H96c-16 0-22-14-6-24z"', '#ffffff') +
    P.shape('path', 'd="M520 80c0-18 24-24 36-11 8-16 38-13 40 7 18 0 21 21 5 24h-75c-13 0-18-11-6-20z"', '#ffffff') +
    P.shape('path', `d="M0 ${GROUND - 110}C180 ${GROUND - 150} 330 ${GROUND - 90} 520 ${GROUND - 120}S760 ${GROUND - 140} 800 ${GROUND - 120}V500H0z"`, '#9ad66b') +
    P.shape('rect', `x="0" y="${GROUND - 70}" width="800" height="${500 - GROUND + 70}"`, '#7cc95a') +
    P.shape('rect', `x="96" y="${GROUND - 210}" width="26" height="150" rx="8"`, '#8a5a3c') +
    P.shape('circle', `cx="109" cy="${GROUND - 230}" r="70"`, '#3fa45a') +
    P.shape('circle', `cx="62" cy="${GROUND - 200}" r="44"`, '#4cb866') +
    P.shape('circle', `cx="156" cy="${GROUND - 196}" r="46"`, '#4cb866') +
    P.shape('path', `d="M250 ${GROUND - 10}L560 ${GROUND - 10}L610 ${GROUND + 40}L200 ${GROUND + 40}z"`, '#ff8f7a') +
    P.detail(`<path d="M300 ${GROUND - 10}L270 ${GROUND + 40}M380 ${GROUND - 10}L370 ${GROUND + 40}M460 ${GROUND - 10}L470 ${GROUND + 40}M540 ${GROUND - 10}L570 ${GROUND + 40}" stroke="#fff" stroke-width="7" opacity=".55"/>`);
}
function bgGarden(P, spec) {               // the park without the picnic mat: a lawn to plant flowers in
  return bgPark(P, spec).replace(/<path d="M250 [^>]*#ff8f7a[^>]*\/>/, '').replace(/<path d="M300 [^>]*opacity=".55"\/>/, '');
}
function bgHome(P) {
  return P.shape('rect', 'width="800" height="500"', '#dceaf5') +   // pale blue wall: clearly different from skin (2026-12-10)
    P.detail(`<path d="M0 60H800M0 140H800M0 220H800" stroke="#c9dcec" stroke-width="3" opacity=".8"/>`) +
    P.shape('rect', `x="0" y="${GROUND - 40}" width="800" height="${500 - GROUND + 40}"`, '#c98d5c') +
    P.detail(`<path d="M0 ${GROUND + 5}H800M0 ${GROUND + 40}H800" stroke="#b37b4d" stroke-width="3"/>`) +
    P.shape('rect', 'x="560" y="70" width="170" height="130" rx="10"', '#8fd3ff') +
    P.detail('<path d="M645 70V200M560 135H730" stroke="#fff" stroke-width="8"/>') +
    P.shape('rect', `x="60" y="110" width="130" height="${GROUND - 150}" rx="8"`, '#9b5b3a') +
    P.shape('circle', `cx="168" cy="${(GROUND + 70) / 2 + 20}" r="8"`, '#ffc21a') +
    P.shape('rect', `x="600" y="${GROUND - 120}" width="170" height="90" rx="22"`, '#2f6fe4') +
    P.shape('rect', `x="590" y="${GROUND - 150}" width="190" height="50" rx="22"`, '#3b7df0');
}
function bgSchool(P) {
  return P.shape('rect', 'width="800" height="500"', '#e6f0dc') +   // pale green wall, not skin-coloured
    P.shape('rect', `x="0" y="${GROUND - 40}" width="800" height="${500 - GROUND + 40}"`, '#d9a066') +
    P.shape('rect', 'x="190" y="60" width="420" height="190" rx="10"', '#2f6b4f') +
    P.detail('<rect x="190" y="60" width="420" height="190" rx="10" fill="none" stroke="#a8743f" stroke-width="10"/>') +
    P.detail('<text x="400" y="180" text-anchor="middle" font-size="76" fill="#f4f4e8" font-family="KaiTi,STKaiti,serif" opacity=".9">中文</text>') +
    P.shape('rect', 'x="40" y="90" width="110" height="140" rx="8"', '#8fd3ff') +
    P.detail('<path d="M95 90V230M40 160H150" stroke="#fff" stroke-width="6"/>') +
    P.shape('rect', `x="660" y="${GROUND - 130}" width="120" height="16" rx="5"`, '#b8733f') +
    P.shape('rect', `x="672" y="${GROUND - 114}" width="12" height="78"`, '#8a5a3c') + P.shape('rect', `x="756" y="${GROUND - 114}" width="12" height="78"`, '#8a5a3c');
}
function bgSchoolDoor(P) {                  // outside a Chinese school: closed double door, its name over the door
  return P.shape('rect', 'width="800" height="500"', '#bfe6ff') + P.shape('rect', `y="${GROUND - 20}" width="800" height="${520 - GROUND}"`, '#cfc7bd') +
    P.shape('rect', `x="60" y="0" width="680" height="${GROUND - 20}"`, '#f3dfb8') +
    P.shape('rect', 'x="230" y="22" width="340" height="84" rx="10"', '#2f6b4f') +
    P.detail('<text x="400" y="83" text-anchor="middle" font-size="56" letter-spacing="10" fill="#f4f4e8" font-family="KaiTi,STKaiti,serif">中文学校</text>') +
    P.shape('rect', `x="290" y="126" width="220" height="${GROUND - 146}"`, '#8a5a3c') + P.shape('rect', `x="300" y="136" width="97" height="${GROUND - 156}"`, '#c9814a') + P.shape('rect', `x="403" y="136" width="97" height="${GROUND - 156}"`, '#c9814a') +
    P.shape('circle', 'cx="384" cy="285" r="7"', '#ffd34d') + P.shape('circle', 'cx="416" cy="285" r="7"', '#ffd34d') +
    [105, 585].map(x => P.shape('rect', `x="${x}" y="140" width="110" height="110" rx="6"`, '#8fd3ff') + P.detail(`<path d="M${x + 55} 140v110M${x} 195h110" stroke="#fff" stroke-width="6"/>`)).join('');
}
function bgKitchen(P) {
  return P.shape('rect', 'width="800" height="500"', '#e6f4ea') +
    P.detail('<path d="M0 0H800V230H0z" fill="#d6ecdc"/><path d="M0 115H800M0 172H800" stroke="#c5e2cd" stroke-width="3"/>') +
    P.shape('rect', `x="0" y="${GROUND - 40}" width="800" height="${500 - GROUND + 40}"`, '#c9b6a0') +
    P.shape('rect', `x="560" y="${GROUND - 150}" width="240" height="110"`, '#f2f2f2') +
    P.shape('rect', `x="550" y="${GROUND - 162}" width="250" height="16" rx="4"`, '#9aa5b1') +
    P.shape('rect', 'x="40" y="90" width="120" height="300" rx="14"', '#ffffff') +
    P.detail('<path d="M40 200H160M140 120v40M140 230v50" stroke="#9aa5b1" stroke-width="5" stroke-linecap="round"/>') +
    P.shape('rect', 'x="600" y="70" width="150" height="110" rx="10"', '#8fd3ff');
}
function bgStreet(P) {
  return P.shape('rect', 'width="800" height="500"', '#bfe7ff') +
    P.shape('rect', 'x="20" y="90" width="230" height="270"', '#ffb36b') + P.shape('rect', 'x="20" y="80" width="230" height="30"', '#e8503a') +
    P.shape('rect', 'x="60" y="200" width="70" height="160"', '#7a4b2a') + P.shape('rect', 'x="150" y="150" width="80" height="70"', '#8fd3ff') +
    P.shape('rect', 'x="560" y="60" width="230" height="300"', '#a5d6a7') + P.shape('rect', 'x="560" y="50" width="230" height="30"', '#2f6fe4') +
    P.shape('rect', 'x="590" y="120" width="70" height="60"', '#8fd3ff') + P.shape('rect', 'x="690" y="120" width="70" height="60"', '#8fd3ff') +
    P.shape('rect', `x="0" y="${GROUND - 80}" width="800" height="${500 - GROUND + 80}"`, '#c7c7d1') +
    P.detail(`<path d="M0 ${GROUND + 30}H800" stroke="#fff" stroke-width="6" stroke-dasharray="40 30"/>`);
}
function sky(P, spec, top, bottom) {        // spec.weather: 'grey' turns any outdoor sky dull before rain
  const g = spec?.weather === 'grey';
  if (spec?.weather === 'night') return P.shape('rect', 'width="800" height="500"', '#232c58') + P.shape('circle', 'cx="700" cy="80" r="34"', '#fff3b0') + P.detail('<circle cx="520" cy="60" r="3" fill="#fff"/><circle cx="600" cy="150" r="2.5" fill="#fff"/><circle cx="760" cy="190" r="2.5" fill="#fff"/>');
  return P.shape('rect', 'width="800" height="500"', g ? '#b9c3cf' : top) +
    (bottom ? P.detail(`<rect y="200" width="800" height="300" fill="${g ? '#c9d1da' : bottom}" opacity=".6"/>`) : '');
}
function bgMountain(P, spec) {             // a big mountain with a path and tiny walkers
  const g = spec?.weather === 'grey';
  return sky(P, spec, '#bfe7ff', '#e3f6ff') +
    (g ? '' : P.shape('circle', 'cx="270" cy="62" r="34"', '#ffd34d')) +
    P.shape('path', 'd="M330 330L560 70L800 330z"', g ? '#7c9a86' : '#6fb07a') +
    P.shape('path', 'd="M520 115L560 70L604 118L585 112L566 126L548 110z"', '#ffffff') +
    P.shape('path', 'd="M180 340L360 170L520 340z"', g ? '#8fae96' : '#86c48c') +
    P.detail('<path d="M560 80C540 150 610 170 575 230S500 280 540 330" stroke="#f4e3c3" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="1 14"/>') +
    [[566, 132], [588, 196], [548, 268]].map(([x, y]) => P.detail(`<g fill="${INK}"><circle cx="${x}" cy="${y - 9}" r="3"/><rect x="${x - 2.5}" y="${y - 6}" width="5" height="9" rx="2"/></g>`)).join('') +
    P.shape('path', `d="M0 ${GROUND - 100}C200 ${GROUND - 130} 420 ${GROUND - 80} 800 ${GROUND - 110}V500H0z"`, g ? '#8fbf72' : '#9ad66b') +
    P.shape('rect', `x="0" y="${GROUND - 60}" width="800" height="${500 - GROUND + 60}"`, g ? '#79b25a' : '#7cc95a');
}
function bgNight(P) {                      // night sky with a big bright moon
  let s = P.shape('rect', 'width="800" height="500"', '#1c2350') +
    P.detail('<circle cx="610" cy="120" r="92" fill="#fff6c8" opacity=".18"/>') +
    P.shape('circle', 'cx="610" cy="120" r="66"', '#fff3b0') +
    P.detail('<circle cx="588" cy="104" r="11" fill="#efe09a"/><circle cx="628" cy="140" r="8" fill="#efe09a"/><circle cx="634" cy="98" r="5" fill="#efe09a"/>');
  for (const [x, y, r] of [[80, 60, 3], [160, 130, 2], [250, 50, 2.5], [330, 110, 2], [420, 40, 3], [480, 170, 2], [740, 60, 2.5], [720, 220, 2], [60, 200, 2]])
    s += P.detail(`<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff"/>`);
  return s + P.shape('path', `d="M0 ${GROUND - 90}C200 ${GROUND - 120} 420 ${GROUND - 70} 800 ${GROUND - 100}V500H0z"`, '#2e5a3e') +
    P.shape('rect', `x="0" y="${GROUND - 50}" width="800" height="${500 - GROUND + 50}"`, '#356b47') +
    P.shape('rect', `x="70" y="${GROUND - 200}" width="22" height="140" rx="8"`, '#4a3426') + P.shape('circle', `cx="81" cy="${GROUND - 220}" r="62"`, '#244a33');
}
function bgFarm(P, spec) {                 // a red barn, hills and a path
  return sky(P, spec, '#bfe7ff', '#e3f6ff') +
    P.shape('circle', 'cx="700" cy="70" r="36"', '#ffd34d') +
    P.shape('path', `d="M0 ${GROUND - 140}C240 ${GROUND - 190} 520 ${GROUND - 120} 800 ${GROUND - 160}V500H0z"`, '#a9dc78') +
    P.shape('rect', `x="560" y="${GROUND - 250}" width="170" height="140"`, '#d8453a') +
    P.shape('path', `d="M545 ${GROUND - 250}L645 ${GROUND - 320}L745 ${GROUND - 250}z"`, '#9b2f27') +
    P.shape('rect', `x="615" y="${GROUND - 190}" width="60" height="80"`, '#7a2420') +
    P.detail(`<path d="M615 ${GROUND - 190}l60 80M675 ${GROUND - 190}l-60 80" stroke="#fff" stroke-width="5" opacity=".8"/>`) +
    P.shape('rect', `x="0" y="${GROUND - 110}" width="800" height="${500 - GROUND + 110}"`, '#8fd16a');
}
const BACKGROUNDS = { park: bgPark, home: bgHome, school: bgSchool, schooldoor: bgSchoolDoor, kitchen: bgKitchen, street: bgStreet, mountain: bgMountain, night: bgNight, farm: bgFarm, garden: bgGarden, beach: bgBeach, field: bgField, winter: bgWinter };

/* ---------- props ---------- */
function watermelon(P, { x, y, size = 1 }) {
  const r = 48 * size;
  let s = P.shape('path', `d="M${x - r} ${y}A${r} ${r} 0 0 0 ${x + r} ${y}z"`, '#2f9e4f') +
    P.shape('path', `d="M${x - r * 0.84} ${y}A${r * 0.84} ${r * 0.84} 0 0 0 ${x + r * 0.84} ${y}z"`, '#ff5a5f');
  for (const [dx, dy] of [[-0.45, 0.25], [0, 0.45], [0.45, 0.25], [-0.2, 0.62], [0.22, 0.62]])
    s += P.detail(`<ellipse cx="${x + dx * r}" cy="${y + dy * r}" rx="${2.6 * size + 1}" ry="${4 * size + 1}" fill="${INK}"/>`);
  return s;
}
function apple(P, { x, y, size = 1 }) {
  const r = 14 * size;
  return P.shape('circle', `cx="${x}" cy="${y}" r="${r}"`, '#ef4b3f') +
    P.detail(`<path d="M${x} ${y - r}q2 -8 7 -10" stroke="#6b3b1e" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="${x + 6}" cy="${y - r - 4}" rx="6" ry="3" fill="#3fa45a"/>`);
}
function phone(P, { x, y, size = 1 }) {
  return P.shape('rect', `x="${x - 13 * size}" y="${y - 22 * size}" width="${26 * size}" height="${44 * size}" rx="${5 * size}"`, INK) +
    P.detail(`<rect x="${x - 10 * size}" y="${y - 18 * size}" width="${20 * size}" height="${32 * size}" rx="3" fill="#8fd3ff"/>`);
}
function heart(P, { x, y, size = 1 }) {
  const s = 16 * size;
  return P.shape('path', `d="M${x} ${y + s}C${x - s * 2} ${y - s * 0.2} ${x - s} ${y - s * 1.6} ${x} ${y - s * 0.5}C${x + s} ${y - s * 1.6} ${x + s * 2} ${y - s * 0.2} ${x} ${y + s}z"`, '#ff6b8b');
}
function ball(P, { x, y, size = 1 }) {
  const r = 22 * size;
  return P.shape('circle', `cx="${x}" cy="${y - r}" r="${r}"`, '#ffc21a') +
    P.detail(`<path d="M${x - r} ${y - r}h${2 * r}M${x} ${y - 2 * r}v${2 * r}" stroke="#e8503a" stroke-width="${3 * size}"/>`);
}
function book(P, { x, y, size = 1 }) {
  return P.shape('rect', `x="${x - 26 * size}" y="${y - 34 * size}" width="${52 * size}" height="${34 * size}" rx="${3 * size}"`, '#2f6fe4') +
    P.detail(`<rect x="${x - 20 * size}" y="${y - 28 * size}" width="${40 * size}" height="${8 * size}" fill="#fff" opacity=".8"/>`);
}
function cake(P, { x, y, size = 1 }) {
  return P.shape('rect', `x="${x - 34 * size}" y="${y - 40 * size}" width="${68 * size}" height="${40 * size}" rx="${8 * size}"`, '#ffb3c7') +
    P.shape('rect', `x="${x - 34 * size}" y="${y - 44 * size}" width="${68 * size}" height="${12 * size}" rx="${6 * size}"`, '#ffffff') +
    P.shape('rect', `x="${x - 3 * size}" y="${y - 64 * size}" width="${6 * size}" height="${20 * size}"`, '#8fd3ff') +
    P.detail(`<ellipse cx="${x}" cy="${y - 68 * size}" rx="${4 * size}" ry="${6 * size}" fill="#ffc21a"/>`);
}
function flower(P, { x, y, size = 1 }) {
  let s = P.detail(`<path d="M${x} ${y}v${-40 * size}" stroke="#3fa45a" stroke-width="${4 * size}"/>`);
  for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180; s += P.shape('circle', `cx="${x + Math.cos(a) * 10 * size}" cy="${y - 46 * size + Math.sin(a) * 10 * size}" r="${8 * size}"`, '#ff6b8b'); }
  return s + P.shape('circle', `cx="${x}" cy="${y - 46 * size}" r="${6 * size}"`, '#ffc21a');
}
function table(P, { x, y, size = 1 }) {
  return P.shape('rect', `x="${x - 90 * size}" y="${y - 70 * size}" width="${180 * size}" height="${14 * size}" rx="${5 * size}"`, '#b8733f') +
    P.shape('rect', `x="${x - 80 * size}" y="${y - 56 * size}" width="${12 * size}" height="${56 * size}"`, '#8a5a3c') +
    P.shape('rect', `x="${x + 68 * size}" y="${y - 56 * size}" width="${12 * size}" height="${56 * size}"`, '#8a5a3c');
}
function cat(P, { x, y, size = 1, white = false }) {
  const k = size;
  if (white) return cat(P, { x, y, size }).replace(/#f3a65a/g, '#ffffff');
  return P.shape('ellipse', `cx="${x}" cy="${y - 18 * k}" rx="${30 * k}" ry="${18 * k}"`, '#f3a65a') +
    P.shape('circle', `cx="${x + 26 * k}" cy="${y - 38 * k}" r="${15 * k}"`, '#f3a65a') +
    P.shape('path', `d="M${x + 15 * k} ${y - 48 * k}l3 -14 9 9zM${x + 29 * k} ${y - 50 * k}l8 -12 4 13z"`, '#f3a65a') +
    P.detail(`<circle cx="${x + 22 * k}" cy="${y - 39 * k}" r="${2 * k}" fill="${INK}"/><circle cx="${x + 32 * k}" cy="${y - 39 * k}" r="${2 * k}" fill="${INK}"/>`) +
    P.limb(`M${x - 28 * k} ${y - 20 * k}q-22 -10 -14 -34`, '#f3a65a', 7 * k);
}
function cup(P, { x, y, size = 1 }) {        // a glass of water (y = bottom)
  const k = size;
  return P.shape('path', `d="M${x - 16 * k} ${y - 46 * k}L${x + 16 * k} ${y - 46 * k}L${x + 12 * k} ${y}L${x - 12 * k} ${y}z"`, '#e8f6ff') +
    P.shape('path', `d="M${x - 14 * k} ${y - 32 * k}L${x + 14 * k} ${y - 32 * k}L${x + 12 * k} ${y}L${x - 12 * k} ${y}z"`, '#7cc8f2') +
    P.detail(`<path d="M${x - 16 * k} ${y - 46 * k}L${x - 12 * k} ${y}L${x + 12 * k} ${y}L${x + 16 * k} ${y - 46 * k}" stroke="#5aa9d6" stroke-width="${2.5 * k}" fill="none"/>`);
}
function snack(P, { x, y, size = 1 }) {      // a bag of crackers (y = bottom)
  const k = size;
  return P.shape('path', `d="M${x - 22 * k} ${y}L${x - 20 * k} ${y - 54 * k}L${x + 20 * k} ${y - 54 * k}L${x + 22 * k} ${y}z"`, '#ffb020') +
    P.detail(`<path d="M${x - 20 * k} ${y - 54 * k}l5 -5 5 5 5 -5 5 5 5 -5 5 5 5 -5 5 5" stroke="#e39400" stroke-width="${3 * k}" fill="none"/>`) +
    P.shape('circle', `cx="${x}" cy="${y - 28 * k}" r="${11 * k}"`, '#ffffff') +
    P.shape('circle', `cx="${x}" cy="${y - 28 * k}" r="${7 * k}"`, '#d9822b');
}
function candy(P, { x, y, size = 1, color = '#ff6b8b' }) {   // a wrapped sweet
  const k = size;
  return P.shape('path', `d="M${x - 11 * k} ${y}l-10 -8v16zM${x + 11 * k} ${y}l10 -8v16z"`, color) +
    P.shape('ellipse', `cx="${x}" cy="${y}" rx="${12 * k}" ry="${9 * k}"`, color) +
    P.detail(`<path d="M${x - 5 * k} ${y - 4 * k}q5 -3 10 0" stroke="#fff" stroke-width="${2 * k}" fill="none" opacity=".8"/>`);
}
function bush(P, { x, y, size = 1 }) {       // a round bush to hide behind (y = ground)
  const k = size;
  return [[-60, -46, 48], [0, -70, 58], [60, -46, 48], [-30, -30, 44], [34, -28, 44]].map(([dx, dy, r]) =>
    P.shape('circle', `cx="${x + dx * k}" cy="${y + dy * k}" r="${r * k}"`, dy < -60 ? '#4cb866' : '#3fa45a')).join('') +
    P.detail(`<circle cx="${x - 20 * k}" cy="${y - 80 * k}" r="${5 * k}" fill="#ff6b8b"/><circle cx="${x + 38 * k}" cy="${y - 60 * k}" r="${5 * k}" fill="#ff6b8b"/>`);
}
function rain(P, { x, y, w = 170, h = 130 }) {  // grey sky and rain inside a window (x, y = top left)
  let s = P.shape('rect', `x="${x}" y="${y}" width="${w}" height="${h}" rx="10"`, '#9fb0c2');
  for (let i = 0; i < 14; i++) { const dx = (i * 37) % w, dy = (i * 53) % (h - 24); s += P.detail(`<path d="M${x + dx + 8} ${y + dy + 4}l-6 16" stroke="#e8f6ff" stroke-width="3" stroke-linecap="round"/>`); }
  return s + P.detail(`<path d="M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}" stroke="#fff" stroke-width="8"/>`);
}
function bowl(P, { x, y, size = 1 }) {       // a bowl of rice (y = bottom)
  const k = size;
  return P.shape('ellipse', `cx="${x}" cy="${y - 26 * k}" rx="${24 * k}" ry="${12 * k}"`, '#ffffff') +
    P.shape('path', `d="M${x - 28 * k} ${y - 22 * k}H${x + 28 * k}Q${x + 26 * k} ${y} ${x} ${y}Q${x - 26 * k} ${y} ${x - 28 * k} ${y - 22 * k}z"`, '#2f6fe4') +
    P.detail(`<path d="M${x - 20 * k} ${y - 12 * k}h${40 * k}" stroke="#fff" stroke-width="${3 * k}" opacity=".7"/>`);
}
function fish(P, { x, y, size = 1 }) {       // a whole fish on a plate (y = plate)
  const k = size;
  return P.shape('ellipse', `cx="${x}" cy="${y}" rx="${84 * k}" ry="${18 * k}"`, '#ffffff') +
    P.detail(`<ellipse cx="${x}" cy="${y}" rx="${84 * k}" ry="${18 * k}" fill="none" stroke="#c9d6e3" stroke-width="${3 * k}"/>`) +
    P.shape('ellipse', `cx="${x - 6 * k}" cy="${y - 10 * k}" rx="${52 * k}" ry="${20 * k}"`, '#f08a3c') +
    P.shape('path', `d="M${x + 42 * k} ${y - 10 * k}l${30 * k} ${-18 * k}v${36 * k}z"`, '#e0702a') +
    P.detail(`<circle cx="${x - 40 * k}" cy="${y - 14 * k}" r="${4 * k}" fill="${INK}"/><path d="M${x - 14 * k} ${y - 24 * k}q8 14 0 28M${x + 4 * k} ${y - 26 * k}q8 16 0 32" stroke="#d65f20" stroke-width="${3 * k}" fill="none"/>`);
}
function lantern(P, { x, y, size = 1 }) {    // a red lantern hanging from y
  const k = size;
  return P.detail(`<path d="M${x} ${y}v${20 * k}" stroke="${INK}" stroke-width="3"/>`) +
    P.shape('rect', `x="${x - 14 * k}" y="${y + 18 * k}" width="${28 * k}" height="${8 * k}" rx="2"`, '#ffc21a') +
    P.shape('ellipse', `cx="${x}" cy="${y + 52 * k}" rx="${38 * k}" ry="${28 * k}"`, '#e8302a') +
    P.detail(`<path d="M${x} ${y + 24 * k}v56M${x - 18 * k} ${y + 28 * k}q-10 24 0 48M${x + 18 * k} ${y + 28 * k}q10 24 0 48" stroke="#ff7b55" stroke-width="2.5" fill="none" opacity=".8"/>`) +
    P.shape('rect', `x="${x - 14 * k}" y="${y + 78 * k}" width="${28 * k}" height="${8 * k}" rx="2"`, '#ffc21a') +
    P.detail(`<path d="M${x} ${y + 86 * k}v${22 * k}" stroke="#ffc21a" stroke-width="${4 * k}"/>`);
}
function grass(P, { x, y, size = 1 }) {      // a tuft of grass (y = ground)
  const k = size;
  return P.detail(`<path d="M${x - 14 * k} ${y}q2 -22 -8 -34M${x - 5 * k} ${y}q0 -30 4 -42M${x + 4 * k} ${y}q2 -26 12 -36M${x + 12 * k} ${y}q4 -16 14 -22" stroke="#2f8a45" stroke-width="${5 * k}" fill="none" stroke-linecap="round"/>`);
}
function can(P, { x, y, size = 1 }) {        // a watering can (y = bottom)
  const k = size;
  return P.shape('path', `d="M${x - 22 * k} ${y - 40 * k}l${-36 * k} ${-26 * k}l${-4 * k} ${6 * k}l${36 * k} ${30 * k}z"`, '#2fa6a0') +
    P.shape('rect', `x="${x - 26 * k}" y="${y - 50 * k}" width="${52 * k}" height="${50 * k}" rx="${8 * k}"`, '#36c1b9') +
    P.detail(`<path d="M${x - 10 * k} ${y - 50 * k}q10 -26 30 0" stroke="#2fa6a0" stroke-width="${6 * k}" fill="none"/><path d="M${x - 66 * k} ${y - 62 * k}l-8 10M${x - 70 * k} ${y - 56 * k}l-10 6" stroke="#7cc8f2" stroke-width="3" stroke-linecap="round"/>`);
}
function fence(P, { x = 0, y, size = 1, w = 800 }) {   // a wooden fence from x, w wide (y = ground)
  const k = size; let s = '';
  for (let px = x + 10; px < x + w; px += 70 * k) s += P.shape('rect', `x="${px}" y="${y - 90 * k}" width="${16 * k}" height="${90 * k}" rx="4"`, '#b8733f');
  return P.shape('rect', `x="${x}" y="${y - 72 * k}" width="${w}" height="${12 * k}" rx="4"`, '#c98d5c') +
    P.shape('rect', `x="${x}" y="${y - 36 * k}" width="${w}" height="${12 * k}" rx="4"`, '#c98d5c') + s;
}
function horse(P, { x, y, size = 1, facing = 1 }) {   // a brown horse (y = ground)
  const k = size, f = facing >= 0 ? 1 : -1, X = d => x + d * k * f;
  let s = '';
  for (const dx of [-46, -30, 30, 46]) s += P.shape('rect', `x="${X(dx) - 7 * k}" y="${y - 78 * k}" width="${14 * k}" height="${78 * k}" rx="5"`, dx === -30 || dx === 30 ? '#8a5530' : '#a8683b');
  s += P.limb(`M${X(-62)} ${y - 110 * k}q${-24 * k * f} ${10 * k} ${-20 * k * f} ${50 * k}`, '#5a3518', 12 * k);
  s += P.shape('ellipse', `cx="${x}" cy="${y - 100 * k}" rx="${70 * k}" ry="${32 * k}"`, '#a8683b');
  s += P.shape('path', `d="M${X(40)} ${y - 118 * k}L${X(78)} ${y - 178 * k}L${X(100)} ${y - 160 * k}L${X(70)} ${y - 100 * k}z"`, '#a8683b');
  s += P.shape('ellipse', `cx="${X(96)}" cy="${y - 170 * k}" rx="${32 * k}" ry="${17 * k}"`, '#a8683b');
  s += P.shape('path', `d="M${X(72)} ${y - 192 * k}l${4 * k * f} ${-14 * k}l${8 * k * f} ${12 * k}z"`, '#a8683b');
  s += P.limb(`M${X(80)} ${y - 186 * k}L${X(46)} ${y - 124 * k}`, '#5a3518', 10 * k);
  return s + P.detail(`<circle cx="${X(96)}" cy="${y - 176 * k}" r="${3.5 * k}" fill="${INK}"/><circle cx="${X(122)}" cy="${y - 166 * k}" r="${2.5 * k}" fill="${INK}" opacity=".6"/>`);
}
function cow(P, { x, y, size = 1, facing = 1 }) {     // a black-and-white cow (y = ground)
  const k = size, f = facing >= 0 ? 1 : -1, X = d => x + d * k * f;
  let s = '';
  for (const dx of [-50, -32, 32, 50]) s += P.shape('rect', `x="${X(dx) - 8 * k}" y="${y - 66 * k}" width="${16 * k}" height="${66 * k}" rx="5"`, '#f4f4f4');
  s += P.limb(`M${X(-74)} ${y - 100 * k}q${-14 * k * f} ${20 * k} ${-8 * k * f} ${46 * k}`, '#f4f4f4', 6 * k);
  s += P.shape('rect', `x="${x - 78 * k}" y="${y - 126 * k}" width="${156 * k}" height="${70 * k}" rx="${30 * k}"`, '#ffffff');
  s += P.detail(`<path d="M${X(-40)} ${y - 124 * k}q20 10 10 34q-24 4 -30 -16zM${X(20)} ${y - 80 * k}q20 -10 34 8q-10 18 -30 12z" fill="${INK}"/>`);
  s += P.shape('ellipse', `cx="${X(92)}" cy="${y - 128 * k}" rx="${30 * k}" ry="${26 * k}"`, '#ffffff');
  s += P.shape('ellipse', `cx="${X(108)}" cy="${y - 116 * k}" rx="${20 * k}" ry="${14 * k}"`, '#ffb3c0');
  s += P.detail(`<path d="M${X(76)} ${y - 150 * k}q-6 -14 -16 -16M${X(100)} ${y - 152 * k}q4 -14 14 -16" stroke="#e6d3a8" stroke-width="${6 * k}" fill="none" stroke-linecap="round"/>`);
  return s + P.detail(`<circle cx="${X(86)}" cy="${y - 136 * k}" r="${3.5 * k}" fill="${INK}"/><circle cx="${X(104)}" cy="${y - 116 * k}" r="${2 * k}" fill="${INK}"/><circle cx="${X(114)}" cy="${y - 116 * k}" r="${2 * k}" fill="${INK}"/>`);
}
function bird(P, { x, y, size = 1, facing = 1, color = '#2f6fe4' }) {    // a small bird sitting at (x, y)
  const k = size, f = facing >= 0 ? 1 : -1;
  return P.shape('ellipse', `cx="${x}" cy="${y - 10 * k}" rx="${14 * k}" ry="${10 * k}"`, color) +
    P.shape('circle', `cx="${x + 11 * k * f}" cy="${y - 20 * k}" r="${7 * k}"`, color) +
    P.shape('path', `d="M${x + 17 * k * f} ${y - 21 * k}l${8 * k * f} ${2 * k}l${-8 * k * f} ${3 * k}z"`, '#ffc21a') +
    P.shape('path', `d="M${x - 4 * k * f} ${y - 12 * k}q${-10 * k * f} ${-8 * k} ${-18 * k * f} ${2 * k}q${10 * k * f} ${6 * k} ${18 * k * f} ${-2 * k}z"`, shade(color, -0.25)) +
    P.detail(`<circle cx="${x + 13 * k * f}" cy="${y - 22 * k}" r="${1.8 * k}" fill="${INK}"/>`);
}
function darkcloud(P, { x, y, size = 1 }) {  // a heavy grey cloud
  const k = size;
  return [[-40, 6, 30], [0, -10, 40], [42, 4, 30], [-10, 14, 30], [22, 16, 28]].map(([dx, dy, r]) =>
    P.shape('circle', `cx="${x + dx * k}" cy="${y + dy * k}" r="${r * k}"`, dy < 0 ? '#6f7b8a' : '#5d6878')).join('');
}
function wind(P, { x, y, size = 1 }) {       // three gusts of wind
  const k = size;
  return P.detail(`<g stroke="#ffffff" stroke-width="${5 * k}" fill="none" stroke-linecap="round" opacity=".9"><path d="M${x} ${y}h${90 * k}q24 0 20 -18q-6 -14 -20 -4"/><path d="M${x + 30 * k} ${y + 26 * k}h${110 * k}q20 2 16 18q-6 12 -18 4"/><path d="M${x - 20 * k} ${y + 52 * k}h${70 * k}"/></g>`);
}

const K = (k, d) => d * k;
function fire(P, { x, y, size = 1 }) {        // a campfire: logs, stones and flames (y = ground)
  const k = size;
  return [-46, -24, 0, 24, 46].map(d => P.shape('ellipse', `cx="${x + d * k}" cy="${y - 6 * k}" rx="${13 * k}" ry="${9 * k}"`, '#9aa5b1')).join('') +
    P.limb(`M${x - 40 * k} ${y - 14 * k}L${x + 40 * k} ${y - 30 * k}`, '#8a5530', 12 * k) + P.limb(`M${x - 40 * k} ${y - 30 * k}L${x + 40 * k} ${y - 14 * k}`, '#7a4b2a', 12 * k) +
    P.shape('path', `d="M${x - 34 * k} ${y - 24 * k}Q${x - 30 * k} ${y - 80 * k} ${x - 6 * k} ${y - 120 * k}Q${x} ${y - 80 * k} ${x + 10 * k} ${y - 96 * k}Q${x + 36 * k} ${y - 60 * k} ${x + 34 * k} ${y - 24 * k}z"`, '#ff7a1a') +
    P.shape('path', `d="M${x - 18 * k} ${y - 24 * k}Q${x - 14 * k} ${y - 60 * k} ${x} ${y - 78 * k}Q${x + 20 * k} ${y - 50 * k} ${x + 18 * k} ${y - 24 * k}z"`, '#ffd34d');
}
function coat(P, { x, y, size = 1, color = '#e8503a' }) {   // a coat on a hook (y = hook)
  const k = size;
  return P.detail(`<circle cx="${x}" cy="${y}" r="${5 * k}" fill="#7a4b2a"/>`) +
    P.shape('path', `d="M${x - 20 * k} ${y + 8 * k}H${x + 20 * k}L${x + 34 * k} ${y + 110 * k}H${x - 34 * k}z"`, color) +
    P.detail(`<path d="M${x} ${y + 10 * k}V${y + 108 * k}" stroke="${INK}" stroke-width="${2 * k}" opacity=".35"/><circle cx="${x - 6 * k}" cy="${y + 40 * k}" r="${3 * k}" fill="#fff"/><circle cx="${x - 6 * k}" cy="${y + 66 * k}" r="${3 * k}" fill="#fff"/>`);
}
function doll(P, { x, y, size = 1, color = '#ff6b8b', boy = false }) {   // a small doll (y = bottom)
  const k = size;
  return P.shape('path', `d="M${x - 14 * k} ${y}L${x - 10 * k} ${y - 34 * k}H${x + 10 * k}L${x + 14 * k} ${y}z"`, color) +
    P.shape('circle', `cx="${x}" cy="${y - 46 * k}" r="${13 * k}"`, SKIN) +
    P.shape('path', boy ? `d="M${x - 13 * k} ${y - 48 * k}a13 13 0 0 1 ${26 * k} 0z"` : `d="M${x - 15 * k} ${y - 40 * k}V${y - 50 * k}a15 15 0 0 1 ${30 * k} 0V${y - 40 * k}z"`, boy ? '#6b3b1e' : INK) +
    P.detail(`<circle cx="${x - 4 * k}" cy="${y - 44 * k}" r="${1.6 * k}" fill="${INK}"/><circle cx="${x + 4 * k}" cy="${y - 44 * k}" r="${1.6 * k}" fill="${INK}"/>`);
}
function photo(P, { x, y, size = 1 }) {      // a framed photo of a baby (x, y = centre)
  const k = size;
  return P.shape('rect', `x="${x - 52 * k}" y="${y - 40 * k}" width="${104 * k}" height="${80 * k}" rx="${6 * k}"`, '#c98d5c') +
    P.shape('rect', `x="${x - 42 * k}" y="${y - 30 * k}" width="${84 * k}" height="${60 * k}"`, '#dff1ff') +
    P.shape('circle', `cx="${x}" cy="${y - 2 * k}" r="${18 * k}"`, SKIN) +
    P.detail(`<path d="M${x - 10 * k} ${y - 14 * k}q10 -10 20 0" stroke="#6b3b1e" stroke-width="${3 * k}" fill="none"/><circle cx="${x - 6 * k}" cy="${y - 2 * k}" r="${2 * k}" fill="${INK}"/><circle cx="${x + 6 * k}" cy="${y - 2 * k}" r="${2 * k}" fill="${INK}"/><path d="M${x - 5 * k} ${y + 7 * k}q5 4 10 0" stroke="${INK}" stroke-width="${2 * k}" fill="none"/>`);
}
function toycar(P, { x, y, size = 1, color = '#e8503a' }) {   // a toy car (y = bottom)
  const k = size;
  return P.shape('rect', `x="${x - 40 * k}" y="${y - 30 * k}" width="${80 * k}" height="${22 * k}" rx="${8 * k}"`, color) +
    P.shape('path', `d="M${x - 22 * k} ${y - 30 * k}l${8 * k} ${-16 * k}h${26 * k}l${10 * k} ${16 * k}z"`, color) +
    P.shape('path', `d="M${x - 16 * k} ${y - 30 * k}l${5 * k} ${-11 * k}h${9 * k}v${11 * k}zM${x + 4 * k} ${y - 30 * k}v${-11 * k}h${9 * k}l${7 * k} ${11 * k}z"`, '#cfeaff') +
    [-24, 24].map(d => P.shape('circle', `cx="${x + d * k}" cy="${y - 8 * k}" r="${9 * k}"`, INK)).join('');
}
function plane(P, { x, y, size = 1 }) {      // a toy plane (x, y = centre)
  const k = size;
  return P.shape('path', `d="M${x - 50 * k} ${y}Q${x - 40 * k} ${y - 10 * k} ${x + 40 * k} ${y - 6 * k}Q${x + 54 * k} ${y} ${x + 40 * k} ${y + 6 * k}Q${x - 40 * k} ${y + 10 * k} ${x - 50 * k} ${y}z"`, '#ffffff') +
    P.shape('path', `d="M${x - 6 * k} ${y - 2 * k}l${-14 * k} ${-34 * k}h${14 * k}l${22 * k} ${34 * k}zM${x - 6 * k} ${y + 2 * k}l${-14 * k} ${30 * k}h${14 * k}l${22 * k} ${-30 * k}z"`, '#2f6fe4') +
    P.shape('path', `d="M${x - 46 * k} ${y - 2 * k}l${-6 * k} ${-18 * k}h${10 * k}l${10 * k} ${16 * k}z"`, '#e8503a');
}
function blanket(P, { x, y, size = 1 }) {    // a small folded blanket (y = bottom)
  const k = size;
  return P.shape('rect', `x="${x - 34 * k}" y="${y - 40 * k}" width="${68 * k}" height="${40 * k}" rx="${10 * k}"`, '#ff9ab0') +
    P.detail(`<path d="M${x - 34 * k} ${y - 20 * k}H${x + 34 * k}" stroke="#fff" stroke-width="${3 * k}" opacity=".7"/><circle cx="${x - 14 * k}" cy="${y - 30 * k}" r="${3 * k}" fill="#fff"/><circle cx="${x + 14 * k}" cy="${y - 10 * k}" r="${3 * k}" fill="#fff"/>`);
}
function bag(P, { x, y, size = 1, color = '#2fa6a0' }) {  // a bag (y = bottom)
  const k = size;
  return P.detail(`<path d="M${x - 16 * k} ${y - 50 * k}q16 -26 32 0" stroke="${shade(color, -0.25)}" stroke-width="${6 * k}" fill="none"/>`) +
    P.shape('rect', `x="${x - 32 * k}" y="${y - 52 * k}" width="${64 * k}" height="${52 * k}" rx="${10 * k}"`, color) +
    P.shape('rect', `x="${x - 22 * k}" y="${y - 34 * k}" width="${44 * k}" height="${18 * k}" rx="${5 * k}"`, shade(color, -0.15));
}
function crown(P, { x, y, size = 1 }) {      // a paper crown (y = bottom)
  const k = size;
  return P.shape('path', `d="M${x - 30 * k} ${y}V${y - 22 * k}l${15 * k} ${12 * k}l${15 * k} ${-22 * k}l${15 * k} ${22 * k}l${15 * k} ${-12 * k}V${y}z"`, '#ffc21a') +
    P.detail(`<circle cx="${x}" cy="${y - 10 * k}" r="${4 * k}" fill="#e8503a"/>`);
}
function egg(P, { x, y, size = 1, color = '#fff4e0' }) {   // an egg (y = bottom)
  const k = size;
  return P.shape('ellipse', `cx="${x}" cy="${y - 13 * k}" rx="${10 * k}" ry="${13 * k}"`, color) +
    P.detail(`<ellipse cx="${x - 3 * k}" cy="${y - 17 * k}" rx="${2.5 * k}" ry="${4 * k}" fill="#fff" opacity=".6"/>`);
}
function dragon(P, { x, y, size = 1 }) {     // a New Year dragon dance: a long body on poles (x = head, y = ground)
  const k = size; let s = '';
  for (let i = 5; i >= 0; i--) {
    const cx = x - (40 + i * 64) * k, cy = y - (150 + (i % 2 ? 26 : -6)) * k;
    s += P.limb(`M${cx} ${cy + 26 * k}V${y - 10 * k}`, '#8a5530', 5 * k);
    s += P.shape('ellipse', `cx="${cx}" cy="${cy}" rx="${40 * k}" ry="${30 * k}"`, i % 2 ? '#e8302a' : '#d8242a');
    s += P.detail(`<path d="M${cx - 20 * k} ${cy - 20 * k}l8 -14 8 14 8 -14 8 14" stroke="#ffc21a" stroke-width="${4 * k}" fill="none"/>`);
  }
  s += P.shape('ellipse', `cx="${x}" cy="${y - 158 * k}" rx="${48 * k}" ry="${36 * k}"`, '#e8302a');
  s += P.detail(`<circle cx="${x + 10 * k}" cy="${y - 170 * k}" r="${10 * k}" fill="#fff"/><circle cx="${x + 13 * k}" cy="${y - 170 * k}" r="${5 * k}" fill="${INK}"/><path d="M${x + 20 * k} ${y - 140 * k}q20 4 30 -8M${x - 20 * k} ${y - 192 * k}q-6 -26 14 -34M${x + 4 * k} ${y - 194 * k}q4 -24 24 -26" stroke="#ffc21a" stroke-width="${5 * k}" fill="none" stroke-linecap="round"/>`);
  return s + P.limb(`M${x} ${y - 126 * k}V${y - 10 * k}`, '#8a5530', 5 * k);
}
function caterpillar(P, { x, y, size = 1 }) {   // a fuzzy caterpillar (y = ground)
  const k = size; let s = '';
  for (let i = 4; i >= 0; i--) s += P.shape('circle', `cx="${x - i * 12 * k}" cy="${y - 9 * k - (i % 2 ? 4 * k : 0)}" r="${9 * k}"`, '#57b947');
  return s + P.detail(`<circle cx="${x + 3 * k}" cy="${y - 12 * k}" r="${1.8 * k}" fill="${INK}"/><path d="M${x - 50 * k} ${y - 20 * k}h52" stroke="#2f8a45" stroke-width="${1.5 * k}" stroke-dasharray="2 4"/>`);
}
function sheep(P, { x, y, size = 1, facing = 1 }) {   // a woolly sheep (y = ground)
  const k = size, f = facing >= 0 ? 1 : -1;
  let s = [-26, 26].map(d => P.shape('rect', `x="${x + d * k - 5 * k}" y="${y - 36 * k}" width="${10 * k}" height="${36 * k}" rx="4"`, INK)).join('');
  s += [[-30, -50, 22], [0, -58, 26], [30, -50, 22], [-16, -40, 22], [16, -40, 22]].map(([dx, dy, r]) => P.shape('circle', `cx="${x + dx * k}" cy="${y + dy * k}" r="${r * k}"`, '#ffffff')).join('');
  return s + P.shape('ellipse', `cx="${x + 50 * k * f}" cy="${y - 58 * k}" rx="${14 * k}" ry="${18 * k}"`, '#3a3a48') +
    P.detail(`<circle cx="${x + 54 * k * f}" cy="${y - 62 * k}" r="${2.5 * k}" fill="#fff"/>`);
}
function stall(P, { x, y, size = 1 }) {      // a little fruit stall with a sign (y = ground)
  const k = size;
  return P.shape('rect', `x="${x - 90 * k}" y="${y - 74 * k}" width="${180 * k}" height="${16 * k}" rx="5"`, '#c98d5c') +
    P.shape('rect', `x="${x - 80 * k}" y="${y - 58 * k}" width="${12 * k}" height="${58 * k}"`, '#8a5a3c') + P.shape('rect', `x="${x + 68 * k}" y="${y - 58 * k}" width="${12 * k}" height="${58 * k}"`, '#8a5a3c') +
    P.shape('rect', `x="${x - 70 * k}" y="${y - 58 * k}" width="${140 * k}" height="${40 * k}"`, '#ffe9a8') +
    P.detail(`<path d="M${x - 70 * k} ${y - 38 * k}H${x + 70 * k}" stroke="#e8b84a" stroke-width="3"/>`);
}
function coin(P, { x, y, size = 1 }) {
  const k = size;
  return P.shape('circle', `cx="${x}" cy="${y - 8 * k}" r="${8 * k}"`, '#ffc21a') + P.detail(`<circle cx="${x}" cy="${y - 8 * k}" r="${5 * k}" fill="none" stroke="#e39400" stroke-width="1.5"/>`);
}
function teddy(P, { x, y, size = 1 }) {      // a teddy bear (y = bottom)
  const k = size, B = '#b8733f';
  return P.shape('ellipse', `cx="${x}" cy="${y - 20 * k}" rx="${20 * k}" ry="${20 * k}"`, B) +
    [-14, 14].map(d => P.shape('circle', `cx="${x + d * k}" cy="${y - 64 * k}" r="${8 * k}"`, B)).join('') +
    P.shape('circle', `cx="${x}" cy="${y - 50 * k}" r="${16 * k}"`, B) +
    P.shape('ellipse', `cx="${x}" cy="${y - 44 * k}" rx="${7 * k}" ry="${5 * k}"`, '#f1d1a8') +
    P.detail(`<circle cx="${x - 6 * k}" cy="${y - 54 * k}" r="${2 * k}" fill="${INK}"/><circle cx="${x + 6 * k}" cy="${y - 54 * k}" r="${2 * k}" fill="${INK}"/><circle cx="${x}" cy="${y - 46 * k}" r="${2 * k}" fill="${INK}"/>`);
}
function easel(P, { x, y, size = 1 }) {      // a picture on an easel: a boat on water, trees and light (y = ground)
  const k = size;
  return P.limb(`M${x - 50 * k} ${y}L${x - 30 * k} ${y - 150 * k}M${x + 50 * k} ${y}L${x + 30 * k} ${y - 150 * k}`, '#8a5530', 8 * k) +
    P.shape('rect', `x="${x - 70 * k}" y="${y - 200 * k}" width="${140 * k}" height="${110 * k}" rx="4"`, '#ffffff') +
    P.shape('rect', `x="${x - 64 * k}" y="${y - 140 * k}" width="${128 * k}" height="${44 * k}"`, '#7cc8f2') +
    P.shape('path', `d="M${x - 30 * k} ${y - 140 * k}h${56 * k}l${-10 * k} ${14 * k}h${-36 * k}z"`, '#e8503a') +
    P.shape('path', `d="M${x - 2 * k} ${y - 140 * k}v${-34 * k}l${22 * k} ${30 * k}z"`, '#ffc21a') +
    P.shape('circle', `cx="${x + 44 * k}" cy="${y - 166 * k}" r="${16 * k}"`, '#4cb866') +
    P.detail(`<path d="M${x + 44 * k} ${y - 150 * k}v10M${x + 30 * k} ${y - 192 * k}l-6 -6M${x + 58 * k} ${y - 192 * k}l6 -6" stroke="#8a5530" stroke-width="3"/><path d="M${x - 50 * k} ${y - 118 * k}q6 -4 12 0" stroke="#fff" stroke-width="3" fill="none"/>`);
}
function pig(P, { x, y, size = 1 }) {        // a toy pig (y = bottom)
  const k = size, C = '#ffb3c6';
  return [-14, 14].map(d => P.shape('rect', `x="${x + d * k - 4 * k}" y="${y - 12 * k}" width="${8 * k}" height="${12 * k}" rx="3"`, C)).join('') +
    P.shape('ellipse', `cx="${x}" cy="${y - 22 * k}" rx="${26 * k}" ry="${18 * k}"`, C) +
    P.shape('ellipse', `cx="${x + 26 * k}" cy="${y - 24 * k}" rx="${7 * k}" ry="${8 * k}"`, '#ff8fab') +
    P.detail(`<circle cx="${x + 12 * k}" cy="${y - 30 * k}" r="${2 * k}" fill="${INK}"/><path d="M${x - 10 * k} ${y - 40 * k}l4 -8 5 8M${x - 26 * k} ${y - 24 * k}q-8 -2 -6 -8" stroke="#ff8fab" stroke-width="${3 * k}" fill="none"/>`);
}
function tank(P, { x, y, size = 1 }) {       // a fish tank at the market (y = bottom)
  const k = size;
  return P.shape('rect', `x="${x - 90 * k}" y="${y - 90 * k}" width="${180 * k}" height="${90 * k}" rx="6"`, '#bfe7ff') +
    P.shape('rect', `x="${x - 90 * k}" y="${y - 70 * k}" width="${180 * k}" height="${70 * k}"`, '#7cc8f2') +
    [[-40, -40, 0.6], [30, -26, 0.9]].map(([dx, dy, s2]) => P.shape('ellipse', `cx="${x + dx * k}" cy="${y + dy * k}" rx="${30 * s2 * k}" ry="${12 * s2 * k}"`, '#8a9bb0') +
      P.shape('path', `d="M${x + (dx + 28 * s2) * k} ${y + dy * k}l${14 * s2 * k} ${-10 * s2 * k}v${20 * s2 * k}z"`, '#8a9bb0')).join('') +
    P.detail(`<rect x="${x - 90 * k}" y="${y - 90 * k}" width="${180 * k}" height="${90 * k}" rx="6" fill="none" stroke="#5aa9d6" stroke-width="4"/>`);
}
function watch(P, { x, y, size = 1 }) {      // a wrist watch (x, y = centre)
  const k = size;
  return P.shape('rect', `x="${x - 6 * k}" y="${y - 22 * k}" width="${12 * k}" height="${44 * k}" rx="4"`, '#2f6fe4') +
    P.shape('circle', `cx="${x}" cy="${y}" r="${12 * k}"`, '#ffffff') +
    P.detail(`<circle cx="${x}" cy="${y}" r="${12 * k}" fill="none" stroke="${INK}" stroke-width="2"/><path d="M${x} ${y}v-7M${x} ${y}h5" stroke="${INK}" stroke-width="2"/>`);
}
function pond(P, { x, y, size = 1, w = 400 }) {   // a frozen pond (x, y = centre)
  const k = size;
  return P.shape('ellipse', `cx="${x}" cy="${y}" rx="${w / 2}" ry="${50 * k}"`, '#cfeeff') +
    P.detail(`<path d="M${x - 120} ${y - 10}l40 14 30 -10M${x + 40} ${y + 6}l50 -12 40 16" stroke="#ffffff" stroke-width="4" fill="none"/>`);
}
function water(P, { x, y, size = 1, w = 360 }) {   // a small pond with water in it (x, y = centre)
  const k = size;
  return P.shape('ellipse', `cx="${x}" cy="${y}" rx="${w / 2 + 10}" ry="${52 * k}"`, '#c9b48a') + P.shape('ellipse', `cx="${x}" cy="${y + 2}" rx="${w / 2}" ry="${44 * k}"`, '#6cc3ee') +
    P.detail(`<path d="M${x - w * .32} ${y - 14 * k}q14 -7 28 0t28 0M${x + w * .1} ${y + 24 * k}q14 -7 28 0t28 0" stroke="#ffffff" stroke-width="4" fill="none" opacity=".8"/>`);
}
function minnow(P, { x, y, size = 1, facing = 1 }) {   // a little fish swimming (x, y = its middle)
  const k = size, f = facing >= 0 ? 1 : -1;
  return P.shape('path', `d="M${x - 14 * k * f} ${y}l${-14 * k * f} ${-9 * k}v${18 * k}z"`, '#e07b1f') + P.shape('ellipse', `cx="${x}" cy="${y}" rx="${18 * k}" ry="${9 * k}"`, '#ff9a3c') +
    P.detail(`<circle cx="${x + 10 * k * f}" cy="${y - 2 * k}" r="${2.2 * k}" fill="${INK}"/>`);
}
// ---- games (topic 游戏, 2026-12-23) ----
function car(P, { x, y, size = 1, color = '#2f6fe4', facing = 1 }) {   // a family car, side view (y = ground)
  const k = size, f = facing >= 0 ? 1 : -1, X = d => x + d * k * f;
  return P.shape('path', `d="M${X(-120)} ${y - 26 * k}V${y - 62 * k}Q${X(-118)} ${y - 74 * k} ${X(-100)} ${y - 76 * k}L${X(-64)} ${y - 80 * k}L${X(-34)} ${y - 118 * k}H${X(50)}L${X(84)} ${y - 80 * k}L${X(110)} ${y - 74 * k}Q${X(124)} ${y - 70 * k} ${X(124)} ${y - 56 * k}V${y - 26 * k}z"`, color) +
    P.shape('path', `d="M${X(-52)} ${y - 82 * k}L${X(-28)} ${y - 110 * k}H${X(4)}V${y - 82 * k}zM${X(14)} ${y - 82 * k}V${y - 110 * k}H${X(44)}L${X(70)} ${y - 82 * k}z"`, '#cfeaff') +
    P.shape('rect', `x="${Math.min(X(112), X(124))}" y="${y - 66 * k}" width="${12 * k}" height="${10 * k}" rx="3"`, '#ffd34d') +
    [-72, 76].map(d => P.shape('circle', `cx="${X(d)}" cy="${y - 24 * k}" r="${24 * k}"`, INK) + P.shape('circle', `cx="${X(d)}" cy="${y - 24 * k}" r="${10 * k}"`, '#c3ccd5')).join('');
}
function hand(P, { x, y, size = 1 }) {        // a small hand sticking out (hide and seek)
  const k = size;
  return P.shape('ellipse', `cx="${x}" cy="${y}" rx="${11 * k}" ry="${13 * k}"`, SKIN) +
    [-8, -2, 4, 10].map(d => P.shape('rect', `x="${x + d * k - 2.5 * k}" y="${y - 24 * k}" width="${5.5 * k}" height="${14 * k}" rx="${2.7 * k}"`, SKIN)).join('');
}
function eagle(P, { x, y, size = 1, facing = 1 }) {   // an eagle with its wings spread (x, y = its middle)
  const k = size, f = facing >= 0 ? 1 : -1, X = d => x + d * k * f, B = '#7a4a2a';
  const wing = s => `d="M${X(0)} ${y - 4 * k}C${X(30 * s)} ${y - 44 * k} ${X(70 * s)} ${y - 46 * k} ${X(104 * s)} ${y - 34 * k}L${X(88 * s)} ${y - 22 * k}L${X(98 * s)} ${y - 12 * k}L${X(80 * s)} ${y - 4 * k}L${X(86 * s)} ${y + 6 * k}C${X(52 * s)} ${y + 6 * k} ${X(24 * s)} ${y + 12 * k} ${X(0)} ${y + 14 * k}z"`;
  return P.shape('path', wing(-1), shade(B, -0.15)) + P.shape('path', wing(1), B) +
    P.shape('ellipse', `cx="${X(0)}" cy="${y + 8 * k}" rx="${20 * k}" ry="${28 * k}"`, B) +
    P.shape('path', `d="M${X(-12)} ${y + 32 * k}l${-4 * k * f} ${16 * k}h${32 * k * f}l${-4 * k * f} ${-16 * k}z"`, shade(B, -0.2)) +
    P.shape('circle', `cx="${X(18)}" cy="${y - 22 * k}" r="${15 * k}"`, '#ffffff') +
    P.shape('path', `d="M${X(30)} ${y - 26 * k}q${14 * k * f} ${2 * k} ${12 * k * f} ${14 * k}q${-6 * k * f} ${-6 * k} ${-14 * k * f} ${-4 * k}z"`, '#ffc21a') +
    P.detail(`<circle cx="${X(22)}" cy="${y - 26 * k}" r="${2.6 * k}" fill="${INK}"/><path d="M${X(14)} ${y - 32 * k}l${12 * k * f} ${2 * k}" stroke="${INK}" stroke-width="${2.4 * k}" stroke-linecap="round"/>`);
}
function hen(P, { x, y, size = 1, facing = 1 }) {     // a mother hen (y = ground)
  const k = size, f = facing >= 0 ? 1 : -1, X = d => x + d * k * f;
  return P.shape('path', `d="M${X(-30)} ${y - 52 * k}l${-12 * k * f} ${-26 * k}l${16 * k * f} ${10 * k}l${2 * k * f} ${-18 * k}l${12 * k * f} ${22 * k}z"`, '#e39400') +
    P.shape('ellipse', `cx="${X(0)}" cy="${y - 34 * k}" rx="${36 * k}" ry="${28 * k}"`, '#ffffff') +
    P.shape('circle', `cx="${X(28)}" cy="${y - 66 * k}" r="${16 * k}"`, '#ffffff') +
    P.shape('path', `d="M${X(20)} ${y - 80 * k}q${4 * k * f} ${-12 * k} ${10 * k * f} ${-2 * k}q${6 * k * f} ${-10 * k} ${10 * k * f} ${2 * k}z"`, '#e8302a') +
    P.shape('path', `d="M${X(42)} ${y - 68 * k}l${10 * k * f} ${4 * k}l${-10 * k * f} ${4 * k}z"`, '#ffc21a') +
    P.shape('path', `d="M${X(38)} ${y - 58 * k}q${4 * k * f} ${8 * k} ${-2 * k * f} ${10 * k}z"`, '#e8302a') +
    P.shape('path', `d="M${X(-14)} ${y - 40 * k}q${18 * k * f} ${-12 * k} ${30 * k * f} ${4 * k}q${-14 * k * f} ${14 * k} ${-30 * k * f} ${-4 * k}z"`, '#f1e6d6') +
    P.detail(`<circle cx="${X(32)}" cy="${y - 70 * k}" r="${2.4 * k}" fill="${INK}"/><path d="M${X(-8)} ${y - 6 * k}v${6 * k}M${X(10)} ${y - 6 * k}v${6 * k}" stroke="#e39400" stroke-width="${3 * k}" stroke-linecap="round"/>`);
}
function chick(P, { x, y, size = 1, facing = 1 }) {    // a little yellow chick (y = ground)
  const k = size, f = facing >= 0 ? 1 : -1, X = d => x + d * k * f;
  return P.shape('ellipse', `cx="${X(0)}" cy="${y - 14 * k}" rx="${16 * k}" ry="${13 * k}"`, '#ffd34d') +
    P.shape('circle', `cx="${X(10)}" cy="${y - 30 * k}" r="${10 * k}"`, '#ffd34d') +
    P.shape('path', `d="M${X(19)} ${y - 32 * k}l${7 * k * f} ${2 * k}l${-7 * k * f} ${3 * k}z"`, '#e39400') +
    P.detail(`<circle cx="${X(13)}" cy="${y - 33 * k}" r="${1.8 * k}" fill="${INK}"/>`);
}
function gamepad(P, { x, y, size = 1, color = '#4a4a68' }) {   // a game controller (x, y = its middle)
  const k = size;
  return P.shape('path', `d="M${x - 46 * k} ${y - 16 * k}Q${x - 44 * k} ${y - 26 * k} ${x - 30 * k} ${y - 26 * k}H${x + 30 * k}Q${x + 44 * k} ${y - 26 * k} ${x + 46 * k} ${y - 16 * k}L${x + 56 * k} ${y + 18 * k}Q${x + 58 * k} ${y + 32 * k} ${x + 44 * k} ${y + 32 * k}Q${x + 34 * k} ${y + 32 * k} ${x + 26 * k} ${y + 16 * k}H${x - 26 * k}Q${x - 34 * k} ${y + 32 * k} ${x - 44 * k} ${y + 32 * k}Q${x - 58 * k} ${y + 32 * k} ${x - 56 * k} ${y + 18 * k}z"`, color) +
    P.detail(`<path d="M${x - 34 * k} ${y - 2 * k}h${20 * k}M${x - 24 * k} ${y - 12 * k}v${20 * k}" stroke="#fff" stroke-width="${6 * k}" stroke-linecap="round"/>` +
      [[24, -8, '#ffc21a'], [36, 2, '#e8503a'], [24, 12, '#17946a'], [12, 2, '#2f6fe4']].map(([dx, dy, c]) => `<circle cx="${x + dx * k}" cy="${y + dy * k}" r="${5 * k}" fill="${c}"/>`).join(''));
}
function gamescreen(P, x, y, w, h) {         // what is on the screen: a kitten jumping over holes to its house, a flag
  const g = y + h * 0.72, u = w / 200;
  return P.shape('rect', `x="${x}" y="${y}" width="${w}" height="${h}"`, '#8fd3ff') +
    P.shape('rect', `x="${x}" y="${g}" width="${w}" height="${y + h - g}"`, '#7cc95a') +
    [0.32, 0.58].map(t => P.shape('rect', `x="${x + w * t}" y="${g}" width="${w * 0.1}" height="${y + h - g}"`, '#2b1b3d')).join('') +
    P.shape('path', `d="M${x + w * 0.84} ${g}v${-26 * u}l${14 * u} ${-12 * u}l${14 * u} ${12 * u}v${26 * u}z"`, '#e8503a') +
    P.shape('rect', `x="${x + w * 0.84 + 9 * u}" y="${g - 14 * u}" width="${10 * u}" height="${14 * u}"`, '#9b5b3a') +
    cat(P, { x: x + w * 0.45, y: g - 18 * u, size: 0.42 * u }) +
    P.shape('circle', `cx="${x + w * 0.14}" cy="${y + h * 0.22}" r="${6 * u}"`, '#ffd34d');
}
function tv(P, { x, y, size = 1 }) {          // a TV on a low cabinet, showing the game (y = floor)
  const k = size, w = 230 * k, h = 140 * k, X = x - w / 2, Y = y - 70 * k - h - 16 * k;
  return P.shape('rect', `x="${x - 140 * k}" y="${y - 70 * k}" width="${280 * k}" height="${70 * k}" rx="${6 * k}"`, '#9b5b3a') +
    P.shape('rect', `x="${x - 12 * k}" y="${Y + h + 4 * k}" width="${24 * k}" height="${16 * k}"`, INK) +
    P.shape('rect', `x="${X - 8 * k}" y="${Y - 8 * k}" width="${w + 16 * k}" height="${h + 16 * k}" rx="${8 * k}"`, INK) +
    gamescreen(P, X, Y, w, h);
}
function dice(P, { x, y, size = 1 }) {        // a die showing five (x, y = its middle)
  const k = size;
  return P.shape('rect', `x="${x - 26 * k}" y="${y - 26 * k}" width="${52 * k}" height="${52 * k}" rx="${12 * k}"`, '#ffffff') +
    P.detail([[-12, -12], [12, -12], [0, 0], [-12, 12], [12, 12]].map(([a, b]) => `<circle cx="${x + a * k}" cy="${y + b * k}" r="${5 * k}" fill="${a || b ? INK : '#e8503a'}"/>`).join('') +
      `<rect x="${x - 26 * k}" y="${y - 26 * k}" width="${52 * k}" height="${52 * k}" rx="${12 * k}" fill="none" stroke="#d8d0ca" stroke-width="${3 * k}"/>`);
}

function wood(P, { x, y, size = 1, len = 90 }) {   // a piece of wood lying down (y = ground)
  const k = size, r = 11 * k, h = len * k / 2;
  return P.limb(`M${x - h} ${y - r}H${x + h}`, '#a5693a', r * 2) + P.detail(`<circle cx="${x + h}" cy="${y - r}" r="${r * .82}" fill="#e6c08f"/><circle cx="${x + h}" cy="${y - r}" r="${r * .4}" fill="none" stroke="#a5693a" stroke-width="${2 * k}"/><path d="M${x - h * .6} ${y - r * 1.3}h${h * .7}M${x - h * .2} ${y - r * .6}h${h * .6}" stroke="#7a4b2a" stroke-width="${2 * k}"/>`);
}
function stone(P, { x, y, size = 1 }) {      // a stone (y = ground)
  const k = size;
  return P.shape('path', `d="M${x - 48 * k} ${y}Q${x - 54 * k} ${y - 30 * k} ${x - 22 * k} ${y - 42 * k}Q${x + 14 * k} ${y - 52 * k} ${x + 38 * k} ${y - 28 * k}Q${x + 54 * k} ${y - 12 * k} ${x + 46 * k} ${y}z"`, '#9aa5b1') +
    P.detail(`<path d="M${x - 26 * k} ${y - 28 * k}q14 -9 28 -8" stroke="#c3ccd5" stroke-width="${4 * k}" fill="none"/>`);
}
function dog(P, { x, y, size = 1, facing = 1 }) {   // a puppy (y = ground)
  const k = size, f = facing >= 0 ? 1 : -1, C = '#f0b66a';
  return [-20, -8, 10, 22].map(d => P.shape('rect', `x="${x + d * k * f - 4 * k}" y="${y - 26 * k}" width="${9 * k}" height="${26 * k}" rx="4"`, C)).join('') +
    P.limb(`M${x - 30 * k * f} ${y - 36 * k}q${-14 * k * f} ${-10 * k} ${-10 * k * f} ${-24 * k}`, C, 6 * k) +
    P.shape('ellipse', `cx="${x}" cy="${y - 34 * k}" rx="${32 * k}" ry="${15 * k}"`, C) +
    P.shape('circle', `cx="${x + 32 * k * f}" cy="${y - 50 * k}" r="${16 * k}"`, C) +
    P.shape('ellipse', `cx="${x + 24 * k * f}" cy="${y - 52 * k}" rx="${7 * k}" ry="${13 * k}"`, '#b8733f') +
    P.detail(`<circle cx="${x + 38 * k * f}" cy="${y - 54 * k}" r="${2.5 * k}" fill="${INK}"/><circle cx="${x + 47 * k * f}" cy="${y - 46 * k}" r="${3 * k}" fill="${INK}"/>`);
}
function bgBeach(P, spec) {                 // sand, sea and sky
  return sky(P, spec, '#bfe7ff', '#e3f6ff') + P.shape('circle', 'cx="680" cy="70" r="34"', '#ffd34d') +
    P.shape('rect', 'x="0" y="200" width="800" height="140"', '#4fb3e8') +
    P.detail('<path d="M0 240q40 -10 80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/>') +
    P.shape('path', `d="M0 330Q400 300 800 330V500H0z"`, '#f4d99a');
}
function bgField(P, spec) {                 // rice fields with water
  return sky(P, spec, '#bfe7ff', '#e3f6ff') + P.shape('circle', 'cx="120" cy="70" r="34"', '#ffd34d') +
    P.shape('path', `d="M0 ${GROUND - 170}C240 ${GROUND - 200} 520 ${GROUND - 150} 800 ${GROUND - 180}V500H0z"`, '#8fcf6a') +
    [0, 1, 2].map(r => P.shape('rect', `x="0" y="${GROUND - 140 + r * 40}" width="800" height="28"`, '#9fd8f2') +
      P.detail(`<path d="${Array.from({ length: 20 }, (_, i) => `M${20 + i * 40} ${GROUND - 136 + r * 40}v20`).join('')}" stroke="#3f9a45" stroke-width="4"/>`)).join('') +
    P.shape('rect', `x="0" y="${GROUND - 20}" width="800" height="${500 - GROUND + 20}"`, '#b9925f');
}
function bgWinter(P, spec) {                // a snowy park
  return P.shape('rect', 'width="800" height="500"', '#e7eef6') +
    P.shape('path', `d="M0 ${GROUND - 110}C200 ${GROUND - 140} 420 ${GROUND - 90} 800 ${GROUND - 120}V500H0z"`, '#ffffff') +
    P.shape('rect', `x="680" y="${GROUND - 220}" width="22" height="140" rx="8"`, '#6b4a33') +
    P.detail(`<path d="M691 ${GROUND - 200}l-40 -40M691 ${GROUND - 180}l44 -44" stroke="#6b4a33" stroke-width="8" stroke-linecap="round"/>`) +
    [[90, 60], [260, 120], [420, 40], [560, 150], [740, 90]].map(([x, y]) => P.detail(`<circle cx="${x}" cy="${y}" r="4" fill="#fff"/>`)).join('');
}

function bug(P, { x, y, size = 1 }) {        // a tiny beetle (y = ground)
  const k = size;
  return P.shape('ellipse', `cx="${x}" cy="${y - 5 * k}" rx="${7 * k}" ry="${5 * k}"`, '#3a3a48') + P.shape('circle', `cx="${x + 7 * k}" cy="${y - 6 * k}" r="${3 * k}"`, INK) +
    P.detail(`<path d="M${x - 4 * k} ${y}l-3 3M${x} ${y}v3M${x + 4 * k} ${y}l3 3" stroke="${INK}" stroke-width="1.5"/>`);
}
function bread(P, { x, y, size = 1 }) {      // a bun (y = bottom)
  const k = size;
  return P.shape('ellipse', `cx="${x}" cy="${y - 12 * k}" rx="${22 * k}" ry="${13 * k}"`, '#e6a25a') +
    P.detail(`<path d="M${x - 10 * k} ${y - 20 * k}l4 6M${x} ${y - 22 * k}l4 6M${x + 10 * k} ${y - 20 * k}l4 6" stroke="#c97c34" stroke-width="2"/>`);
}
function bamboo(P, { x, y, size = 1 }) {     // a clump of bamboo (y = ground)
  const k = size; let s = '';
  for (const [dx, h] of [[-30, 260], [0, 300], [30, 240], [56, 280]]) {
    s += P.shape('rect', `x="${x + dx * k - 7 * k}" y="${y - h * k}" width="${14 * k}" height="${h * k}" rx="5"`, '#58b04a');
    for (let j = 60; j < h; j += 60) s += P.detail(`<path d="M${x + dx * k - 7 * k} ${y - j * k}h${14 * k}" stroke="#3f8a35" stroke-width="3"/><path d="M${x + dx * k + 7 * k} ${y - j * k}q20 -10 34 -4q-16 10 -34 4z" fill="#6cc45a"/>`);
  }
  return s;
}
function rabbit(P, { x, y, size = 1, facing = 1 }) {   // a white rabbit (y = ground)
  const k = size, f = facing >= 0 ? 1 : -1;
  return P.shape('ellipse', `cx="${x}" cy="${y - 18 * k}" rx="${24 * k}" ry="${18 * k}"`, '#ffffff') +
    P.shape('circle', `cx="${x + 20 * k * f}" cy="${y - 34 * k}" r="${13 * k}"`, '#ffffff') +
    P.shape('ellipse', `cx="${x + 16 * k * f}" cy="${y - 62 * k}" rx="${5 * k}" ry="${16 * k}"`, '#ffffff') + P.shape('ellipse', `cx="${x + 26 * k * f}" cy="${y - 60 * k}" rx="${5 * k}" ry="${16 * k}"`, '#ffffff') +
    P.detail(`<ellipse cx="${x + 16 * k * f}" cy="${y - 62 * k}" rx="${2 * k}" ry="${10 * k}" fill="#ffc0cb"/><circle cx="${x + 25 * k * f}" cy="${y - 36 * k}" r="${2 * k}" fill="${INK}"/><circle cx="${x - 22 * k * f}" cy="${y - 20 * k}" r="${6 * k}" fill="#f2f2f2"/>`);
}

const PROPS = { car, hand, eagle, hen, chick, gamepad, tv, dice, minnow, water, wood, stone, bug, bread, bamboo, rabbit, fire, coat, doll, photo, toycar, plane, blanket, bag, crown, egg, dragon, caterpillar, dumpling, dumplings, meat, redpacket, firecracker, nian, bubble, fu, sheep, stall, coin, teddy, easel, pig, tank, watch, pond, dog, watermelon, apple, phone, heart, ball, book, cake, flower, table, cat, cup, snack, candy, bush, rain, bowl, fish, lantern, grass, can, fence, horse, cow, bird, darkcloud, wind };

/* ---------- Chinese New Year (topic lessons, 2026-12-21) ---------- */
function dumpling(P, { x, y, size = 1, open = false }) {   // a dumpling (y = bottom); open: the edge has come apart and the filling shows
  const k = size;
  let s = P.shape('path', `d="M${x - 40 * k} ${y - 14 * k}Q${x - 36 * k} ${y - 52 * k} ${x} ${y - 52 * k}Q${x + 36 * k} ${y - 52 * k} ${x + 40 * k} ${y - 14 * k}Q${x} ${y + 6 * k} ${x - 40 * k} ${y - 14 * k}z"`, '#fbeccb');
  if (open) s += P.shape('path', `d="M${x - 25 * k} ${y - 42 * k}Q${x} ${y - 72 * k} ${x + 25 * k} ${y - 42 * k}Q${x} ${y - 20 * k} ${x - 25 * k} ${y - 42 * k}z"`, '#b9553f') +
    P.detail(`<circle cx="${x - 8 * k}" cy="${y - 45 * k}" r="${3.5 * k}" fill="#6cc45a"/><circle cx="${x + 9 * k}" cy="${y - 40 * k}" r="${3 * k}" fill="#6cc45a"/><circle cx="${x + 3 * k}" cy="${y - 51 * k}" r="${2.5 * k}" fill="#e98a72"/>`);
  else s += P.detail(`<path d="M${x - 27 * k} ${y - 43 * k}l${5 * k} ${11 * k}M${x - 14 * k} ${y - 49 * k}l${3 * k} ${12 * k}M${x} ${y - 51 * k}v${12 * k}M${x + 14 * k} ${y - 49 * k}l${-3 * k} ${12 * k}M${x + 27 * k} ${y - 43 * k}l${-5 * k} ${11 * k}" stroke="#d9bd86" stroke-width="${3.5 * k}" stroke-linecap="round"/>`);
  return s + P.detail(`<path d="M${x - 38 * k} ${y - 14 * k}Q${x} ${y + 5 * k} ${x + 38 * k} ${y - 14 * k}" stroke="#d9bd86" stroke-width="${3 * k}" fill="none"/>`);
}
function dumplings(P, { x, y, size = 1 }) {     // a plate of dumplings (y = plate)
  const k = size;
  return P.shape('ellipse', `cx="${x}" cy="${y}" rx="${78 * k}" ry="${16 * k}"`, '#ffffff') +
    P.detail(`<ellipse cx="${x}" cy="${y}" rx="${78 * k}" ry="${16 * k}" fill="none" stroke="#c9d6e3" stroke-width="${3 * k}"/>`) +
    [[-24, -18], [24, -18], [-44, 0], [0, 2], [44, 0]].map(([dx, dy]) => dumpling(P, { x: x + dx * k, y: y + dy * k, size: .56 * k })).join('');
}
function meat(P, { x, y, size = 1 }) {          // a piece of meat (y = bottom)
  const k = size;
  return P.shape('path', `d="M${x - 46 * k} ${y - 26 * k}Q${x - 48 * k} ${y - 62 * k} ${x - 6 * k} ${y - 62 * k}Q${x + 46 * k} ${y - 64 * k} ${x + 48 * k} ${y - 28 * k}Q${x + 46 * k} ${y} ${x} ${y}Q${x - 42 * k} ${y} ${x - 46 * k} ${y - 26 * k}z"`, '#f7d9d0') +
    P.shape('path', `d="M${x - 37 * k} ${y - 27 * k}Q${x - 38 * k} ${y - 54 * k} ${x - 4 * k} ${y - 54 * k}Q${x + 38 * k} ${y - 55 * k} ${x + 39 * k} ${y - 28 * k}Q${x + 36 * k} ${y - 8 * k} ${x} ${y - 8 * k}Q${x - 34 * k} ${y - 8 * k} ${x - 37 * k} ${y - 27 * k}z"`, '#d8574a') +
    P.detail(`<path d="M${x - 24 * k} ${y - 38 * k}q${14 * k} ${-10 * k} ${28 * k} 0t${26 * k} ${-2 * k}M${x - 20 * k} ${y - 22 * k}q${12 * k} ${-8 * k} ${24 * k} 0t${20 * k} 0" stroke="#f7d9d0" stroke-width="${4 * k}" fill="none" stroke-linecap="round"/>`);
}
function redpacket(P, { x, y, size = 1 }) {     // a red envelope (y = bottom)
  const k = size;
  return P.shape('rect', `x="${x - 24 * k}" y="${y - 70 * k}" width="${48 * k}" height="${70 * k}" rx="${5 * k}"`, '#e8302a') +
    P.shape('path', `d="M${x - 24 * k} ${y - 65 * k}q0 ${-5 * k} ${5 * k} ${-5 * k}h${38 * k}q${5 * k} 0 ${5 * k} ${5 * k}v${8 * k}Q${x} ${y - 32 * k} ${x - 24 * k} ${y - 57 * k}z"`, '#c4201c') +
    P.shape('circle', `cx="${x}" cy="${y - 42 * k}" r="${9 * k}"`, '#ffc21a') +
    P.detail(`<rect x="${x - 3 * k}" y="${y - 45 * k}" width="${6 * k}" height="${6 * k}" fill="#c4201c"/>`);
}
function firecracker(P, { x, y, size = 1, bang = true }) {   // a string of firecrackers hanging from y, sparks at the end
  const k = size; let s = P.detail(`<path d="M${x} ${y}v${132 * k}" stroke="#a8743f" stroke-width="${3 * k}"/>`);
  for (let i = 0; i < 6; i++) for (const f of [-1, 1]) {
    const cy = y + (18 + i * 19) * k;
    s += `<g transform="rotate(${f * 28} ${x} ${cy})">` + P.shape('rect', `x="${f > 0 ? x + 2 * k : x - 26 * k}" y="${cy - 6 * k}" width="${24 * k}" height="${12 * k}" rx="${3 * k}"`, '#e8302a') +
      P.detail(`<rect x="${f > 0 ? x + 20 * k : x - 26 * k}" y="${cy - 6 * k}" width="${6 * k}" height="${12 * k}" fill="#ffc21a"/>`) + '</g>';
  }
  if (!bang) return s;
  const cy = y + 146 * k, pts = Array.from({ length: 20 }, (_, i) => { const a = i * Math.PI / 10, r = (i % 2 ? 13 : 32) * k; return `${(x + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`; }).join('L');
  return s + P.shape('path', `d="M${pts}z"`, '#ffc21a') + P.shape('circle', `cx="${x}" cy="${cy}" r="${9 * k}"`, '#ff7a1a');
}
function nian(P, { x, y, size = 1, facing = 1, scared = true }) {   // the New Year monster: shaggy, one horn, more funny than frightening (y = ground)
  const k = size, f = facing >= 0 ? 1 : -1, X = d => x + d * k * f, Y = d => y - d * k;
  let s = P.limb(`M${X(-62)} ${Y(56)}Q${X(-104)} ${Y(66)} ${X(-92)} ${Y(104)}`, '#2f8f86', 13 * k) + P.shape('circle', `cx="${X(-92)}" cy="${Y(108)}" r="${14 * k}"`, '#ff8a3c');
  for (const d of [-48, -20, 20, 46]) s += P.shape('rect', `x="${X(d) - 11 * k}" y="${Y(38)}" width="${22 * k}" height="${38 * k}" rx="${8 * k}"`, '#2f8f86');
  s += P.shape('ellipse', `cx="${X(-4)}" cy="${Y(58)}" rx="${66 * k}" ry="${36 * k}"`, '#36a89d') +
    P.detail(`<g fill="#2f8f86"><circle cx="${X(-34)}" cy="${Y(70)}" r="${7 * k}"/><circle cx="${X(-14)}" cy="${Y(54)}" r="${6 * k}"/><circle cx="${X(-44)}" cy="${Y(48)}" r="${5 * k}"/></g>`);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += P.shape('circle', `cx="${X(50) + Math.cos(a) * 42 * k}" cy="${Y(100) + Math.sin(a) * 42 * k}" r="${15 * k}"`, '#ff8a3c'); }
  s += P.shape('circle', `cx="${X(50)}" cy="${Y(100)}" r="${43 * k}"`, '#4cc0b4') +
    P.shape('path', `d="M${X(40)} ${Y(138)}L${X(53)} ${Y(188)}L${X(66)} ${Y(138)}z"`, '#ffe08a') +
    P.shape('circle', `cx="${X(34)}" cy="${Y(108)}" r="${11 * k}"`, '#ffffff') + P.shape('circle', `cx="${X(68)}" cy="${Y(108)}" r="${11 * k}"`, '#ffffff');
  const look = scared ? -4 : 3;
  s += P.detail(`<circle cx="${X(34 + look)}" cy="${Y(107)}" r="${4.5 * k}" fill="${INK}"/><circle cx="${X(68 + look)}" cy="${Y(107)}" r="${4.5 * k}" fill="${INK}"/>`) +
    P.shape('ellipse', `cx="${X(51)}" cy="${Y(93)}" rx="${8 * k}" ry="${5 * k}"`, '#2b6f69');
  return s + P.detail(scared
    ? `<path d="M${X(32)} ${Y(74)}q${5 * k * f} ${-9 * k} ${10 * k * f} 0t${10 * k * f} 0t${10 * k * f} 0t${8 * k * f} 0" stroke="${INK}" stroke-width="${3.5 * k}" fill="none" stroke-linecap="round"/><path d="M${X(98)} ${Y(142)}q${9 * k} ${13 * k} 0 ${17 * k}q${-9 * k} ${-4 * k} 0 ${-17 * k}z" fill="#8fd3ff"/>`
    : `<path d="M${X(30)} ${Y(80)}Q${X(51)} ${Y(58)} ${X(72)} ${Y(80)}z" fill="${INK}"/><path d="M${X(37)} ${Y(80)}l${5 * k * f} ${8 * k} ${5 * k * f} ${-8 * k}zM${X(56)} ${Y(80)}l${5 * k * f} ${8 * k} ${5 * k * f} ${-8 * k}z" fill="#fff"/>`);
}
function bubble(P, { x, y, size = 1, facing = 1 }) {   // a story / thought bubble (x, y = its middle); the small dots lead to the teller
  const k = size, f = facing >= 0 ? 1 : -1;
  const c = [[-150, 0, 66], [-92, -44, 70], [-10, -58, 78], [80, -46, 72], [148, -2, 66], [90, 44, 70], [0, 54, 76], [-88, 46, 70]];
  return c.map(([dx, dy, r]) => P.shape('circle', `cx="${x + dx * k}" cy="${y + dy * k}" r="${r * k}"`, '#fffaf0')).join('') + P.shape('ellipse', `cx="${x}" cy="${y}" rx="${160 * k}" ry="${80 * k}"`, '#fffaf0') +
    P.shape('circle', `cx="${x + 172 * k * f}" cy="${y + 84 * k}" r="${15 * k}"`, '#fffaf0') + P.shape('circle', `cx="${x + 196 * k * f}" cy="${y + 108 * k}" r="${9 * k}"`, '#fffaf0');
}
function fu(P, { x, y, size = 1 }) {            // the red 福 paper on a door (x, y = its middle)
  const k = size, r = 36 * k;
  return P.shape('path', `d="M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}z"`, '#e8302a') +
    P.detail(`<text x="${x}" y="${y + 13 * k}" text-anchor="middle" font-size="${36 * k}" fill="#ffd34d" font-family="KaiTi,STKaiti,'Noto Serif SC',serif">福</text>`);
}

/* ---------- people ---------- */
/* ---------- the new course (2026-12-24): backgrounds and props for L0–L1 ---------- */
// el: a detail in plain SVG drawn at (x, y) and scaled: write it around 0,0
const at = (x, y, k, s, f = 1) => `<g transform="translate(${x} ${y}) scale(${k * f} ${k})">${s}</g>`;
const R_ = (P, x, y, w, h, c, rx = 0) => P.shape('rect', `x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"`, c);
const C_ = (P, x, y, r, c) => P.shape('circle', `cx="${x}" cy="${y}" r="${r}"`, c);
const E_ = (P, x, y, rx, ry, c) => P.shape('ellipse', `cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"`, c);
const S_ = (P, d, c) => P.shape('path', `d="${d}"`, c);
const L_ = (d, c, w, more = '') => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;

function bgHouse(P, spec) {                 // in front of the house: front door, window, a drive to the street
  return sky(P, spec, '#bfe7ff') + R_(P, 0, GROUND - 90, 800, 200, '#a8d98a') +
    R_(P, 0, 70, 450, GROUND - 90, '#f6dfb4') + S_(P, 'M0 84V20L40 0H400L490 84z', '#c9543f') +
    R_(P, 62, 112, 148, 308, '#8a5a3c', 6) + R_(P, 72, 122, 128, 298, '#b8733f', 4) + R_(P, 90, 142, 92, 90, '#cdeeff', 4) + C_(P, 184, 282, 8, '#ffd34d') +
    R_(P, 300, 130, 120, 110, '#8fd3ff', 6) + L_('M360 130V240M300 185H420', '#fff', 7) +
    S_(P, `M520 ${GROUND - 90}H800V500H440z`, '#c7c7d1') + R_(P, 0, GROUND - 20, 450, 14, '#cfc7bd');
}
function bgBath(P) {                         // left: the hall with a closed door; right: the bathroom
  return R_(P, 0, 0, 800, 500, '#d5eef2') + L_('M360 80H800M360 160H800M360 240H800M360 320H800M460 0V400M560 0V400M660 0V400M760 0V400', '#bcdfe6', 3) +
    R_(P, 360, GROUND - 40, 440, 100, '#b9d3da') + R_(P, 0, 0, 360, 500, '#f3e3c2') + R_(P, 0, GROUND - 40, 360, 100, '#c98d5c') +
    R_(P, 350, 0, 22, 500, '#fff') +
    R_(P, 590, 70, 130, 130, '#ffffff', 14) + R_(P, 600, 80, 110, 110, '#bfe7ff', 10) + L_('M620 170L690 100M645 175L695 125', '#fff', 7, 'opacity=".8"');
}
function bgPool(P, spec) {                   // a swimming pool: the edge in front of the water
  return sky(P, spec, '#bfe7ff', '#e3f6ff') + C_(P, 700, 66, 34, '#ffd34d') + R_(P, 0, 190, 800, 50, '#8fd16a') + R_(P, 0, 228, 800, 180, '#f1e6d2') +
    R_(P, 0, 262, 800, 130, '#4fc0ea') + L_('M30 300q20 -10 40 0t40 0M220 340q20 -10 40 0t40 0M430 296q20 -10 40 0t40 0M620 345q20 -10 40 0t40 0', '#fff', 5, 'opacity=".7"') +
    R_(P, 0, 384, 800, 120, '#e8d9bd') + L_('M0 440H800M120 392V500M320 392V500M520 392V500M720 392V500', '#d3c19f', 3);
}
function bgAirport(P) {                      // the arrivals hall: big windows, a plane outside
  return R_(P, 0, 0, 800, 500, '#e9eef4') + R_(P, 30, 90, 740, 200, '#bfe7ff', 8) + E_(P, 180, 270, 170, 26, '#a8d98a') +
    `<g transform="translate(210 170) scale(2.3)">${plane(P, { x: 0, y: 0 })}</g>` +
    L_('M215 90V290M400 90V290M585 90V290', '#fff', 12) + R_(P, 0, 24, 800, 44, '#2b3f66') +
    at(400, 46, .5, plane(P, { x: 0, y: 0 })) + R_(P, 0, GROUND - 60, 800, 130, '#cdd5df') + L_(`M0 ${GROUND + 10}H800`, '#dfe5ec', 6);
}
function bgShop(P) {                         // a toy shop: shelves with things on them
  return R_(P, 0, 0, 800, 500, '#fdeecb') + R_(P, 0, GROUND - 40, 800, 100, '#c98d5c') + R_(P, 60, 60, 680, 250, '#fff7e6', 10) +
    [140, 225, 310].map(y => R_(P, 50, y - 8, 700, 14, '#b8733f', 4)).join('') +
    toycar(P, { x: 140, y: 131, size: .8 }) + ball(P, { x: 250, y: 131, size: .9 }) + doll(P, { x: 330, y: 131, size: .9 }) + pig(P, { x: 640, y: 131 }) +
    book(P, { x: 130, y: 216, size: .9 }) + book(P, { x: 190, y: 216, size: .9 }) + toycar(P, { x: 620, y: 216, size: .8, color: '#2f6fe4' }) + rabbit(P, { x: 690, y: 216, size: .7 }) +
    ball(P, { x: 110, y: 301, size: .9 }) + doll(P, { x: 690, y: 301, size: .9, color: '#8a4fd8' });
}
function bgBedroom(P, spec) {                // a bedroom; night: dark window with moon and stars
  const n = spec?.weather === 'night';
  return R_(P, 0, 0, 800, 500, n ? '#7f8dc0' : '#e2e7f8') + R_(P, 0, GROUND - 40, 800, 100, n ? '#7d5f57' : '#c98d5c') +
    R_(P, 310, 60, 170, 130, n ? '#1c2350' : '#8fd3ff', 8) + (n ? C_(P, 435, 100, 20, '#fff3b0') + `<circle cx="345" cy="95" r="3" fill="#fff"/><circle cx="380" cy="150" r="3" fill="#fff"/>` : C_(P, 435, 100, 18, '#ffd34d')) +
    L_('M395 60V190M310 125H480', '#fff', 7) + S_(P, 'M296 50h36q-4 80 -26 150h-10zM494 50h-36q4 80 26 150h10z', '#ff9ab0');
}
function bgTrain(P, spec) {                  // inside a train: a wide window with fields, a hill, cows far away
  return R_(P, 0, 0, 800, 500, '#eef1f6') + R_(P, 60, 60, 680, 250, '#bfe7ff', 26) +
    `<svg x="60" y="60" width="680" height="250" viewBox="60 60 680 250">${S_(P, 'M60 240L250 110L420 240z', '#86c48c') + S_(P, 'M330 240L520 90L740 240z', '#6fb07a') + R_(P, 60, 225, 680, 90, '#a9dc78') +
      cow(P, { x: 230, y: 285, size: .42 }) + cow(P, { x: 350, y: 268, size: .3, facing: -1 }) + cow(P, { x: 520, y: 290, size: .42, facing: -1 }) + L_('M470 262h40M90 296h60M600 250h70', '#8cc55e', 5)}</svg>` +
    `<rect x="60" y="60" width="680" height="250" rx="26" fill="none" stroke="#9aa5b1" stroke-width="10"/>` + R_(P, 0, GROUND - 40, 800, 100, '#8d99a8') + R_(P, 0, 335, 800, 14, '#c9d1da');
}
function bgStation(P, spec) {                // beside the railway: the track runs across the picture
  return sky(P, spec, '#bfe7ff', '#e3f6ff') + R_(P, 0, 230, 800, 120, '#a9dc78') + R_(P, 0, 296, 800, 40, '#b7a893') +
    L_(Array.from({ length: 21 }, (_, i) => `M${i * 40} 300v30`).join(''), '#7d6a55', 9) + L_('M0 306H800M0 324H800', '#6b7786', 5) + R_(P, 0, 350, 800, 160, '#d8cfc0') + L_('M0 362H800', '#ffc21a', 8);
}
function bgRiver(P, spec) {                  // a river across the picture, a bank in front
  return sky(P, spec, '#bfe7ff', '#e3f6ff') + S_(P, 'M0 220C200 180 500 230 800 190V320H0z', '#86c48c') + R_(P, 0, 250, 800, 170, '#5dbbe6') +
    L_('M40 290q20 -10 40 0t40 0M300 275q20 -10 40 0t40 0M560 300q20 -10 40 0t40 0M180 350q20 -10 40 0t40 0', '#fff', 5, 'opacity=".7"') + S_(P, 'M0 408Q400 378 800 408V500H0z', '#9ad66b');
}
function bgZoo(P, spec) {                    // a zoo: a low wall, trees, a path
  return sky(P, spec, '#bfe7ff', '#e3f6ff') + [60, 200, 640, 760].map((x, i) => R_(P, x - 9, 200, 18, 110, '#8a5a3c') + C_(P, x, 180, 58, i % 2 ? '#4cb866' : '#3fa45a')).join('') +
    R_(P, 0, 285, 800, 130, '#c5e39d') + R_(P, 0, GROUND - 50, 800, 120, '#e7d6b5');
}
function bgCross(P, spec) {                  // a street with a zebra crossing
  return bgStreet(P, spec) + S_(P, `M0 ${GROUND - 60}H800V500H0z`, '#7d8590') + Array.from({ length: 7 }, (_, i) => S_(P, `M${130 + i * 82} ${GROUND - 60}h42l14 120h-56z`, '#f4f4f4')).join('');
}
function bgFair(P, spec) {                   // a small fun fair: tents and flags
  return sky(P, spec, '#bfe7ff', '#e3f6ff') + [[130, '#e8503a'], [640, '#8a4fd8']].map(([x, c]) => S_(P, `M${x - 130} 220L${x} 90L${x + 130} 220z`, c) + S_(P, `M${x - 44} 220L${x} 90L${x + 44} 220z`, '#fff') + R_(P, x - 110, 220, 220, 120, '#fff4dc') + S_(P, `M${x} 90V56l34 12l-34 12`, '#ffc21a')).join('') +
    L_('M0 40Q200 90 400 40T800 40', '#fff', 4) + [40, 130, 230, 330, 430, 530, 630, 740].map((x, i) => S_(P, `M${x - 12} 54h24l-12 26z`, ['#ffc21a', '#ff6b8b', '#4cb866'][i % 3])).join('') + R_(P, 0, GROUND - 110, 800, 180, '#cfe3a8') + R_(P, 0, GROUND - 60, 800, 130, '#e7d6b5');
}
Object.assign(BACKGROUNDS, { house: bgHouse, bathroom: bgBath, pool: bgPool, airport: bgAirport, shop: bgShop, bedroom: bgBedroom, train: bgTrain, station: bgStation, river: bgRiver, zoo: bgZoo, crossing: bgCross, fair: bgFair });

// a child's drawing: drawn around 0,0 in a box of 100 x 76
const DOODLE = {
  blank: () => '',
  horse: () => L_('M-26 6q24 -14 44 0M-22 6l-4 22M-12 4l0 24M8 4l2 24M18 6l6 22M18 4l12 -22l12 6M-26 6q-10 2 -10 16', '#8a5530', 5) + '<circle cx="34" cy="-15" r="2" fill="#2b1b3d"/>' + L_('M20 -6l8 -14', '#5a3518', 5),
  mom: () => '<circle cy="-4" r="17" fill="#ffd9c2"/>' + L_('M-9 -20l-4 -12M-2 -22l-2 -13M5 -22l4 -13M11 -18l8 -10', '#e8302a', 6) + '<circle cx="-6" cy="-6" r="2" fill="#2b1b3d"/><circle cx="6" cy="-6" r="2" fill="#2b1b3d"/>' + L_('M-6 6q6 -6 12 0M-10 -12l6 3M10 -12l-6 3', '#2b1b3d', 2.5) + '<path d="M-16 34L-8 14H8L16 34z" fill="#8a4fd8"/>',
  family: () => [[-26, '#3d6fb6'], [0, '#8a4fd8'], [24, '#e8503a']].map(([x, c]) => `<circle cx="${x}" cy="-8" r="10" fill="#ffd9c2"/><path d="M${x - 10} 24L${x - 5} 3H${x + 5}L${x + 10} 24z" fill="${c}"/>`).join(''),
  elephant: () => '<ellipse cx="-14" cy="12" rx="15" ry="10" fill="#8a9bb0"/><circle cx="2" cy="8" r="7" fill="#8a9bb0"/>' + L_('M8 10q6 4 3 12M-22 20v8M-8 20v8', '#8a9bb0', 4) + '<circle cx="4" cy="6" r="1.4" fill="#2b1b3d"/><circle cx="33" cy="-20" r="6" fill="#ffd34d" stroke="#e39400"/>' + L_('M-44 28h88', '#4cb866', 3),
  ball: () => '<ellipse cx="0" cy="2" rx="17" ry="22" fill="#ffc21a"/>' + L_('M-15 -6q15 8 30 0M-15 10q15 8 30 0', '#e8503a', 3),
  dogface: () => '<circle r="16" fill="#c98d5c"/>' + L_('M-14 -10q-10 0 -8 14M14 -10q10 0 8 14', '#8a5530', 7) + '<circle cx="-6" cy="-3" r="2" fill="#2b1b3d"/><circle cx="6" cy="-3" r="2" fill="#2b1b3d"/><ellipse cy="5" rx="4" ry="3" fill="#2b1b3d"/>',
};
const NEW = {
  gift: (P, k) => R_(P, -26, -40, 52, 40, '#ff6b8b', 4) + R_(P, -30, -50, 60, 14, '#ff8fab', 4) + R_(P, -5, -50, 10, 50, '#ffc21a') + L_('M0 -50q-22 -20 -16 0M0 -50q22 -20 16 0', '#ffc21a', 6),
  pancake: P => E_(P, 0, 0, 34, 12, '#e3a24b') + E_(P, 0, -4, 34, 12, '#f5c878') + '<g fill="#fff3d6"><circle cx="-14" cy="-6" r="2"/><circle cx="2" cy="-3" r="2"/><circle cx="14" cy="-7" r="2"/><circle cx="-3" cy="-10" r="2"/></g>',
  cookies: P => E_(P, 0, 0, 60, 13, '#ffffff') + [[-28, -8], [0, -6], [28, -8], [-14, -20], [14, -20]].map(([x, y]) => E_(P, x, y, 17, 9, '#d99a4e') + `<circle cx="${x - 5}" cy="${y - 2}" r="2.4" fill="#5a2e1a"/><circle cx="${x + 6}" cy="${y + 1}" r="2.4" fill="#5a2e1a"/>`).join(''),
  door: P => R_(P, -74, -300, 148, 300, '#8a5a3c', 4) + R_(P, -64, -290, 128, 290, '#c9814a', 3) + R_(P, -46, -270, 92, 100, '#b8733f', 4) + R_(P, -46, -140, 92, 110, '#b8733f', 4) + C_(P, 50, -150, 8, '#ffd34d'),
  opendoor: P => R_(P, -74, -300, 148, 300, '#8a5a3c', 4) + R_(P, -62, -290, 124, 290, '#cdeeff') + R_(P, -62, -40, 124, 40, '#a8d98a') + S_(P, 'M-62 -290L-110 -270V18L-62 0z', '#c9814a'),
  sink: P => R_(P, -12, -100, 24, 100, '#dfe8ee') + S_(P, 'M-66 -132H66Q60 -92 0 -92Q-60 -92 -66 -132z', '#ffffff') + L_('M40 -132v-34h-36v14', '#9aa5b1', 9) + L_('M4 -148v24', '#5ab6e8', 7),
  paper: (P, k, o) => `<g transform="rotate(${o.tilt || 0})">` + R_(P, -54, -42, 108, 84, '#ffffff', 3) + `<rect x="-54" y="-42" width="108" height="84" rx="3" fill="none" stroke="#d6dde5" stroke-width="2.5"/>` + (DOODLE[o.pic] || DOODLE.blank)() + '</g>',
  slide: P => L_('M-200 0V-190M-40 0V-190', '#2f6fe4', 13) + L_('M-200 -40H-40M-200 -80H-40M-200 -120H-40M-200 -160H-40', '#8fb7ff', 9) + R_(P, -214, -200, 198, 18, '#ffc21a', 6) + S_(P, 'M-30 -200Q70 -170 110 -60Q130 -14 200 -14V4H190Q100 4 78 -50Q40 -150 -30 -176z', '#e8503a') + L_('M-214 -200v-60M-16 -200v-60M-214 -258H-16', '#2f6fe4', 9),
  swing: P => L_('M-150 0L-100 -330L-50 0M150 0L100 -330L50 0M-104 -326H104', '#e8503a', 14),
  swingseat: P => L_('M-44 -330V-96M44 -330V-96', '#9aa5b1', 6) + R_(P, -56, -100, 112, 14, '#b8733f', 5),
  icecream: P => S_(P, 'M-15 -30L0 4L15 -30z', '#e3a24b') + C_(P, 0, -40, 18, '#ffb3c7') + C_(P, -2, -58, 13, '#fff4e0'),
  kart: (P, k, o) => R_(P, -90, -78, 180, 56, o.color || '#e8503a', 24) + R_(P, -100, -40, 200, 22, INK, 10) + C_(P, -56, -16, 16, INK) + C_(P, 56, -16, 16, INK) + C_(P, 70, -58, 9, '#ffd34d') + L_('M30 -78l-14 -30', '#4a4a68', 7) + E_(P, 14, -110, 22, 6, '#4a4a68'),
  bigtree: P => S_(P, 'M-26 0Q-14 -120 -30 -260H30Q14 -120 26 0z', '#8a5a3c') + L_('M0 -190Q70 -200 130 -206', '#8a5a3c', 20) + [[-90, -280, 70], [0, -330, 88], [90, -300, 74], [-50, -250, 56], [60, -260, 50]].map(([x, y, r], i) => C_(P, x, y, r, i % 2 ? '#3fa45a' : '#4cb866')).join(''),
  leaves: P => [[-34, 0, 30], [0, -8, 34], [36, 0, 28]].map(([x, y, r], i) => C_(P, x, y, r, i % 2 ? '#4cb866' : '#3fa45a')).join(''),
  suitcase: P => L_('M-14 -88v-42h28v42', '#6b7786', 6) + R_(P, -32, -90, 64, 82, '#8a4fd8', 9) + L_('M-14 -80v62M14 -80v62', '#7340b8', 5) + C_(P, -20, -4, 6, INK) + C_(P, 20, -4, 6, INK),
  calendar: P => R_(P, -52, -50, 104, 104, '#ffffff', 6) + R_(P, -52, -50, 104, 28, '#e8503a', 6) + '<text y="36" text-anchor="middle" font-size="46" font-weight="800" fill="#2b1b3d" font-family="sans-serif">5·3</text>',
  carousel: P => L_('M0 -260V0', '#ffc21a', 12) + horse(P, { x: 0, y: -14, size: .82 }) + E_(P, 0, -118, 26, 9, '#e8503a'),
  train: P => R_(P, -250, -100, 500, 78, '#e8503a', 14) + S_(P, 'M250 -100Q310 -90 320 -22H250z', '#e8503a') + R_(P, -250, -48, 566, 10, '#ffc21a') + [-220, -150, -80, -10, 60, 130, 200].map(x => R_(P, x, -86, 46, 28, '#cfeaff', 5)).join('') + [-200, -130, 0, 70, 180, 260].map(x => C_(P, x, -14, 13, INK)).join(''),
  bottle: P => R_(P, -13, -78, 26, 18, '#e8503a', 4) + S_(P, 'M-10 -62H10Q12 -48 22 -40V-6Q22 0 16 0H-16Q-22 0 -22 -6V-40Q-12 -48 -10 -62z', '#ffd27a') + R_(P, -22, -32, 44, 18, '#ffffff'),
  bucket: P => S_(P, 'M-26 -46H26L20 0H-20z', '#2fa6a0') + L_('M-24 -46q24 -34 48 0', '#6b7786', 5),
  puddle: P => E_(P, 0, 0, 90, 16, '#7cc8f2') + E_(P, 8, -3, 50, 7, '#a9dcf7'),
  splash: P => L_('M-30 0q-14 -20 -26 -22M-14 -6q-6 -24 -14 -34M14 -6q6 -24 14 -34M30 0q14 -20 26 -22', '#5ab6e8', 7),
  rainfall: P => L_(Array.from({ length: 46 }, (_, i) => `M${(i * 173) % 800} ${(i * 97) % 420}l-8 26`).join(''), '#e8f6ff', 4, 'opacity=".9"'),
  sofa: P => R_(P, -130, -120, 260, 70, '#3b7df0', 24) + R_(P, -120, -70, 240, 52, '#5a94f5', 12) + R_(P, -146, -92, 40, 80, '#2f6fe4', 16) + R_(P, 106, -92, 40, 80, '#2f6fe4', 16),
  bed: P => R_(P, -180, -150, 18, 150, '#8a5a3c', 6) + R_(P, 162, -100, 18, 100, '#8a5a3c', 6) + R_(P, -170, -62, 340, 40, '#c98d5c', 6) + R_(P, -164, -86, 328, 34, '#ffffff', 12) + R_(P, -160, -104, 84, 32, '#e7eef6', 14),
  quilt: (P, k, o) => S_(P, 'M-70 -58Q-60 -130 20 -124Q110 -130 168 -84V-30H-70z', o.color || '#ff9ab0') + '<g fill="#fff" opacity=".85"><circle cx="-20" cy="-82" r="6"/><circle cx="40" cy="-98" r="6"/><circle cx="90" cy="-70" r="6"/><circle cx="20" cy="-54" r="6"/><circle cx="140" cy="-54" r="6"/></g>',
  bump: P => S_(P, 'M-150 -58Q-130 -190 0 -186Q130 -190 164 -58V-28H-150z', '#ff9ab0') + '<g fill="#fff" opacity=".85"><circle cx="-80" cy="-90" r="6"/><circle cx="-20" cy="-140" r="6"/><circle cx="50" cy="-90" r="6"/><circle cx="110" cy="-70" r="6"/></g>',
  zzz: () => '<g fill="#fff" stroke="#2f6fe4" stroke-width="2" font-family="sans-serif" font-weight="800"><text x="0" y="0" font-size="34">Z</text><text x="28" y="-26" font-size="46">Z</text><text x="64" y="-60" font-size="60">Z</text></g>',
  sound: () => L_('M0 -14q12 14 0 28M16 -26q22 26 0 52M32 -38q32 38 0 76', '#ffc21a', 7),
  light: (P, k, o) => R_(P, -7, -170, 14, 170, '#5d6878') + R_(P, -24, -270, 48, 112, '#2b3340', 10) + C_(P, 0, -250, 13, o.green ? '#5a3030' : '#ff3b30') + C_(P, 0, -214, 13, '#5a4d28') + C_(P, 0, -178, 13, o.green ? '#35d05a' : '#2c4a33'),
  scissors: P => L_('M-16 10L22 -34M16 10L-22 -34', '#9aa5b1', 7) + '<circle cx="-19" cy="18" r="9" fill="none" stroke="#e8503a" stroke-width="6"/><circle cx="19" cy="18" r="9" fill="none" stroke="#e8503a" stroke-width="6"/>',
  chair: P => L_('M-34 0V-70M34 0V-70M-34 -70H34M-34 -70V-150', '#8a5a3c', 11) + R_(P, -40, -80, 80, 14, '#b8733f', 4),
  score: (P, k, o) => R_(P, -90, -58, 180, 100, '#2b3f66', 10) + `<text x="-46" y="22" text-anchor="middle" font-size="58" font-weight="800" fill="#fff" font-family="sans-serif">${o.a ?? 3}</text><text y="14" text-anchor="middle" font-size="44" font-weight="800" fill="#ffc21a" font-family="sans-serif">:</text><text x="46" y="22" text-anchor="middle" font-size="58" font-weight="800" fill="#fff" font-family="sans-serif">${o.b ?? 10}</text>`,
  clothes: P => [[-34, '#ff9ab0'], [18, '#7cc8f2'], [-8, '#ffc21a']].map(([x, c], i) => S_(P, `M${x - 34} ${-i * 12}q8 -26 34 -24q30 2 36 24z`, c)).join('') + L_('M-50 -8q14 -6 22 0M24 -8q10 -8 18 -2', '#fff', 3),
  shirt: (P, k, o) => S_(P, 'M-20 -34L-46 -16L-36 4L-24 -4V36H24V-4L36 4L46 -16L20 -34Q0 -18 -20 -34z', o.color || '#ffffff') + '<path d="M-20 -34L-46 -16L-36 4L-24 -4V36H24V-4L36 4L46 -16L20 -34Q0 -18 -20 -34z" fill="none" stroke="#c9d6e3" stroke-width="2.5"/>' + '<circle r="8" fill="#e8503a"/>',
  brokenegg: P => E_(P, 0, 0, 34, 9, '#fffdf4') + C_(P, 0, -5, 10, '#ffb020') + S_(P, 'M38 0q-2 -20 14 -20q14 0 14 18l-8 -6l-6 8l-6 -8z', '#fff4e0') ,
  statue: (P, k, o) => { const c = o.color || '#a9b2bd', d = shade(c, -.12);
    return [-62, -26, 30, 62].map((x, i) => R_(P, x - 15, -80, 30, 80, i % 2 ? c : d, 8)).join('') + E_(P, 0, -116, 98, 62, c) + C_(P, 96, -150, 46, c) + E_(P, 74, -146, 26, 36, d) + L_('M130 -140Q168 -110 150 -50Q148 -34 162 -36', c, 20) + S_(P, 'M118 -122q20 14 34 6l-28 -18z', '#fff8e4') + L_('M-96 -128q-18 14 -14 44', d, 7) + `<circle cx="112" cy="-162" r="5" fill="${INK}"/>`; },
  plinth: P => R_(P, -130, -26, 260, 26, '#c9b6a0', 4) + R_(P, -114, -42, 228, 18, '#d9c8b2', 4),
  piggy: P => at(0, 0, 1.6, pig(P, { x: 0, y: 0 })) + R_(P, -12, -66, 22, 5, '#b04a66', 2),
  note: P => R_(P, -34, -18, 68, 36, '#8fd1a0', 4) + '<rect x="-29" y="-13" width="58" height="26" rx="2" fill="none" stroke="#3f8a55" stroke-width="2"/><text y="8" text-anchor="middle" font-size="22" font-weight="800" fill="#2c6b40" font-family="sans-serif">50</text>',
  boat: (P, k, o) => S_(P, 'M-130 -46H130L96 0H-92z', '#e8503a') + R_(P, -124, -46, 248, 11, '#ffffff') + (o.cabin ? R_(P, -60, -104, 110, 58, '#ffffff', 8) + [-46, -10, 24].map(x => C_(P, x + 6, -76, 11, '#8fd3ff')).join('') + R_(P, -10, -134, 24, 32, '#ffc21a') : ''),
  shopdoor: P => R_(P, -120, -320, 240, 320, '#6b7786', 4) + R_(P, -108, -308, 102, 300, '#cdeeff') + R_(P, 6, -308, 102, 300, '#cdeeff') + L_('M-22 -190v70M22 -190v70', '#ffc21a', 9) + R_(P, 34, -260, 52, 52, '#ffffff', 6) + '<text x="60" y="-219" text-anchor="middle" font-size="42" font-weight="700" fill="#e8302a" font-family="KaiTi,STKaiti,Noto Serif SC,serif">拉</text>',
  camera: P => R_(P, -28, -34, 56, 38, INK, 7) + R_(P, -10, -42, 20, 10, INK, 3) + C_(P, 0, -15, 13, '#8fd3ff') + C_(P, 0, -15, 7, '#2f6fe4'),
  tripod: P => L_('M0 -120L-34 0M0 -120V0M0 -120L34 0', '#6b7786', 7) + at(0, -122, 1.1, NEW.camera(P)),
  knife: P => S_(P, 'M-6 -4L48 -14Q56 0 40 4H-6z', '#c9d6e3') + R_(P, -36, -6, 32, 11, '#5a2e1a', 4),
  board: P => R_(P, -70, -10, 140, 12, '#d9a066', 5),
  greens: P => E_(P, 0, 0, 46, 11, '#ffffff') + [[-18, -10], [0, -16], [18, -10], [-6, -6], [10, -4]].map(([x, y], i) => E_(P, x, y, 15, 9, i % 2 ? '#3fa45a' : '#6cc45a')).join(''),
  steak: P => E_(P, 0, 0, 46, 11, '#ffffff') + [[-16, -8], [14, -8], [0, -18]].map(([x, y]) => E_(P, x, y, 19, 11, '#a8553a') + L_(`M${x - 9} ${y - 2}l16 -3`, '#7d3a25', 3)).join(''),
  notebook: P => R_(P, -30, -40, 60, 78, '#ffe08a', 4) + L_('M-20 -20H20M-20 -4H20M-20 12H8', '#c9a13a', 4),
  tornbook: P => S_(P, 'M-30 -40H14l4 14l12 2l-4 16l6 10l-10 8l4 14l-14 4v10H-30z', '#ffe08a') + L_('M-20 -20H6M-20 -4H10M-20 12H4', '#c9a13a', 4),
  desk: P => R_(P, -90, -104, 180, 14, '#d9a066', 5) + L_('M-76 -90V0M76 -90V0', '#8a5a3c', 11),
  luggage: P => NEW.suitcase(P),
  flowerbed: P => R_(P, -90, -12, 180, 16, '#8a5a3c', 8),
  weeds: P => [-60, -20, 24, 62].map((x, i) => at(x, 0, .9, grass(P, { x: 0, y: 0 }))).join(''),
  dirt: () => '<g fill="#7a4b2a"><circle cx="-12" cy="0" r="5"/><circle cx="6" cy="-6" r="4"/><circle cx="14" cy="5" r="5"/></g>',
  tooth: P => S_(P, 'M-9 -12Q0 -6 9 -12Q16 -2 8 14Q4 6 0 6Q-4 6 -8 14Q-16 -2 -9 -12z', '#ffffff') + '<path d="M-9 -12Q0 -6 9 -12Q16 -2 8 14Q4 6 0 6Q-4 6 -8 14Q-16 -2 -9 -12z" fill="none" stroke="#9aa5b1" stroke-width="2"/>',
  bitten: P => at(0, 0, 1.6, apple(P, { x: 0, y: 0 })) + C_(P, 21, -4, 10, '#fff4dc'),
  cloudpic: (P, k, o) => { const w = '#ffffff';
    if (o.pic === 'cow') return E_(P, 0, 0, 62, 32, w) + C_(P, 60, -18, 24, w) + L_('M50 -40l-8 -14M72 -40l8 -14M-34 24v24M-14 28v22M20 28v22M40 24v24', w, 14);
    if (o.pic === 'bird') return E_(P, 0, 0, 34, 16, w) + C_(P, 32, -12, 13, w) + S_(P, 'M-8 -4Q-30 -50 -64 -40Q-30 -20 10 4z', w) + S_(P, 'M44 -14l16 4l-16 5z', w);
    return E_(P, 0, 0, 56, 26, w) + S_(P, 'M-46 0L-88 -26V26z', w); },
  volcano: P => S_(P, 'M-100 0L-28 -120H28L100 0z', '#8a6a55') + S_(P, 'M-28 -120H28L20 -92L8 -104L-4 -80L-14 -106z', '#ff6a2a') + S_(P, 'M-18 -124Q-30 -160 -8 -176Q-4 -160 6 -190Q30 -160 18 -124z', '#ffb020'),
  rug: P => E_(P, 0, 0, 150, 22, '#ffd9a0') + E_(P, 0, 0, 110, 14, '#ffe9c4'),
  watertrail: P => E_(P, 0, 0, 170, 18, '#9bd6f5') + E_(P, -100, 22, 60, 8, '#9bd6f5') + E_(P, 60, -4, 60, 6, '#c9ebfb'),
  toytub: P => S_(P, 'M-60 -36H60L48 0H-48z', '#ffc21a') + E_(P, 0, -36, 60, 10, '#7cc8f2') + '<g fill="#fff"><circle cx="-26" cy="-42" r="9"/><circle cx="-10" cy="-46" r="7"/><circle cx="22" cy="-43" r="9"/></g>',
  plates: P => [-60, 0, 60].map(x => at(x, 0, .8, bowl(P, { x: 0, y: 0 }))).join(''),
  sign: (P, k, o) => R_(P, -5, -60, 10, 60, '#8a5a3c') + R_(P, -44, -100, 88, 46, '#ffffff', 5) + `<text y="-68" text-anchor="middle" font-size="26" font-weight="700" fill="#2b1b3d" font-family="KaiTi,STKaiti,Noto Serif SC,serif">${o.text || ''}</text>`,
  trophy: P => S_(P, 'M-20 -58H20Q20 -22 0 -20Q-20 -22 -20 -58z', '#ffc21a') + L_('M-20 -52q-16 2 -8 18M20 -52q16 2 8 18', '#ffc21a', 5) + R_(P, -4, -22, 8, 12, '#e39400') + R_(P, -16, -10, 32, 10, '#8a5a3c', 3),
  broom: P => L_('M0 -150V-30', '#b8733f', 7) + S_(P, 'M-14 -34H14L22 0H-22z', '#ffc21a'),
  noteletter: P => R_(P, -34, -22, 68, 44, '#ffffff', 3) + '<rect x="-34" y="-22" width="68" height="44" rx="3" fill="none" stroke="#ff9ab0" stroke-width="3"/>' + L_('M-20 -2H20', '#8a4fd8', 5),
  moon: P => C_(P, 0, 0, 52, '#fff3b0') + '<circle cx="-16" cy="-12" r="9" fill="#efe09a"/><circle cx="16" cy="16" r="7" fill="#efe09a"/>',
  chalk: (P, k, o) => `<text text-anchor="middle" font-size="40" fill="#f4f4e8" font-family="KaiTi,STKaiti,serif">${o.text || ''}</text>`,
  coins: P => [[-14, 0], [14, 0], [0, -6], [-4, 6]].map(([x, y]) => E_(P, x, y, 13, 7, '#ffc21a')).join(''),
  leash: () => L_('M-10 0Q60 50 128 62M-150 12Q-60 60 40 34', '#2f6fe4', 5),
  dogface: () => '<circle r="46" fill="#fff" stroke="#c9d6e3" stroke-width="4"/>' + `<g transform="scale(1.5)">${DOODLE.dogface()}</g>`,
  sum: (P, k, o) => o.text ? `<text text-anchor="middle" y="9" font-size="26" font-weight="700" fill="#2b1b3d" font-family="KaiTi,STKaiti,Noto Serif SC,sans-serif">${o.text}</text>` : '<text text-anchor="middle" y="9" font-size="26" font-weight="700" fill="#2b1b3d" font-family="sans-serif">? + ? =</text>',
  clock: (P, k, o) => C_(P, 0, 0, 44, '#ffffff') + '<circle r="44" fill="none" stroke="#2f6fe4" stroke-width="8"/>' + `<g transform="rotate(${(o.m ?? 0) * 6})">${L_('M0 0V-30', INK, 5)}</g><g transform="rotate(${((o.h ?? 4) + (o.m ?? 0) / 60) * 30})">${L_('M0 0V-20', '#e8503a', 6)}</g>`,
  openbook: (P, k, o) => `<g transform="rotate(${o.turn ? 180 : 0})">` + S_(P, 'M0 -26Q-24 -40 -52 -30V28Q-24 18 0 32Q24 18 52 28V-30Q24 -40 0 -26z', '#ffffff') + '<path d="M0 -26Q-24 -40 -52 -30V28Q-24 18 0 32Q24 18 52 28V-30Q24 -40 0 -26zM0 -26V32" fill="none" stroke="#2f6fe4" stroke-width="4"/><text x="-26" y="10" text-anchor="middle" font-size="30" fill="#2b1b3d" font-family="KaiTi,STKaiti,Noto Serif SC,serif">大</text><text x="26" y="10" text-anchor="middle" font-size="30" fill="#2b1b3d" font-family="KaiTi,STKaiti,Noto Serif SC,serif">小</text></g>',
  redhat: P => E_(P, 0, 0, 46, 9, INK) + R_(P, -28, -52, 56, 52, INK, 5) + R_(P, -28, -18, 56, 9, '#e8302a'),
  map: P => R_(P, -90, -60, 180, 120, '#bfe3f7', 8) + S_(P, 'M-70 -10Q-50 -46 -16 -36Q10 -54 30 -30Q50 -10 26 8Q20 34 -6 26Q-26 34 -36 14Q-66 16 -70 -10z', '#ffd27a') + '<circle cx="4" cy="-8" r="6" fill="#e8302a"/>',
};
const NEWP = Object.fromEntries(Object.entries(NEW).map(([k, f]) => [k, (P, o) => at(o.x ?? 0, o.y ?? 0, o.size || 1, f(P, o.size || 1, o), o.facing === -1 && !['score', 'zzz', 'note', 'calendar', 'sign', 'shopdoor', 'chalk'].includes(k) ? -1 : 1)]));
// someone on the other end of a phone call, or a photo: a round window with a person's head and shoulders
NEWP.call = (P, { x, y, size = 1, who = 'dad', facing = 1, pose = 'idle', mood = 'happy', color = '#fff3dc', square = false }) => {
  const id = `cl${Math.round(x)}_${Math.round(y)}`, c = PEOPLE[who] || PEOPLE.dad, r = 78 * size, k = c.adult ? 1 : 1.1;
  const shape = square ? `<rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" rx="8"` : `<circle cx="${x}" cy="${y}" r="${r}"`;
  return `<clipPath id="${id}">${shape}/></clipPath>${shape} fill="${color}"/><g clip-path="url(#${id})"><g transform="translate(${x} ${y}) scale(${size * k / (c.h * KID) * 1.12}) translate(${-x} ${-y})">` +
    person(P, { who, x, y: y + 214 * c.h * KID, facing, pose, mood }) + `</g></g>${shape} fill="none" stroke="${square ? '#b8733f' : '#ffffff'}" stroke-width="${square ? 9 : 8}"/>`;
};
Object.assign(PROPS, NEWP);

/* ---------- the new course, L2 (2026-12-24) ---------- */
function bgMuseum(P) {                       // a museum hall
  return R_(P, 0, 0, 800, 500, '#efe6d8') + R_(P, 0, GROUND - 40, 800, 100, '#cbbba4') + [40, 700].map(x => R_(P, x, 40, 60, 360, '#fff8ec') + R_(P, x - 10, 30, 80, 22, '#e2d5bf') + R_(P, x - 10, 384, 80, 20, '#e2d5bf')).join('') + R_(P, 0, 0, 800, 24, '#e2d5bf');
}
function bgStage(P) {                        // a stage with red curtains
  return R_(P, 0, 0, 800, 500, '#f7e2b8') + R_(P, 0, 376, 800, 130, '#b8733f') + L_('M0 396H800M0 430H800M0 468H800', '#9c5f33', 3) +
    S_(P, 'M0 0H170Q150 220 60 380H0z', '#c9302c') + S_(P, 'M800 0H630Q650 220 740 380H800z', '#c9302c') + S_(P, 'M0 0H800V44Q750 80 700 44Q650 80 600 44Q550 80 500 44Q450 80 400 44Q350 80 300 44Q250 80 200 44Q150 80 100 44Q50 80 0 44z', '#e8503a') + L_('M50 60V370M100 60Q90 230 50 330M750 60V370M700 60Q710 230 750 330', '#a92420', 5);
}
function bgCinema(P) {                       // a cinema: screen and rows of seats
  return R_(P, 0, 0, 800, 500, '#3a3358') + R_(P, 150, 40, 500, 200, '#eaf4ff', 6) + S_(P, 'M150 200Q300 130 400 190T650 160V240H150z', '#a9dc78') + C_(P, 570, 90, 26, '#ffd34d') +
    Array.from({ length: 8 }, (_, i) => R_(P, 12 + i * 98, 268, 86, 84, '#c9302c', 16) + `<text x="${55 + i * 98}" y="318" text-anchor="middle" font-size="26" font-weight="700" fill="#ffd9c2" font-family="sans-serif">${i + 4}</text>`).join('') + R_(P, 0, 340, 800, 170, '#2a2444');
}
function bgForest(P, spec) {                 // tall trees; season 'autumn': yellow leaves
  const a = spec?.weather === 'autumn', g = a ? ['#f2b134', '#e8903a'] : ['#3fa45a', '#4cb866'];
  return sky(P, spec, '#bfe7ff', '#e3f6ff') + [40, 170, 320, 500, 640, 770].map((x, i) => R_(P, x - 13, 150, 26, 260, '#8a5a3c') + C_(P, x, 130, 74, g[i % 2]) + C_(P, x - 42, 170, 46, g[(i + 1) % 2]) + C_(P, x + 44, 168, 46, g[i % 2])).join('') +
    R_(P, 0, GROUND - 90, 800, 170, a ? '#e3c178' : '#8fd16a') + (a ? Array.from({ length: 26 }, (_, i) => E_(P, (i * 149) % 800, 365 + (i * 53) % 125, 10, 5, g[i % 2])).join('') : '');
}
function bgSubway(P) {                       // inside an underground train
  return R_(P, 0, 0, 800, 500, '#eef1f6') + [40, 300, 560].map(x => R_(P, x, 80, 200, 130, '#3b4358', 14)).join('') + R_(P, 0, 300, 800, 70, '#2fa6a0') + R_(P, 0, GROUND - 60, 800, 130, '#aeb7c3') +
    L_('M0 44H800', '#9aa5b1', 8) + [90, 210, 330, 450, 570, 690].map(x => L_(`M${x} 44v26`, '#9aa5b1', 5) + `<circle cx="${x}" cy="82" r="13" fill="none" stroke="#e8503a" stroke-width="6"/>`).join('') + R_(P, 262, 36, 10, 350, '#c9d1da') + R_(P, 522, 36, 10, 350, '#c9d1da');
}
function bgMarket(P) {                       // a supermarket: shelves of food
  return R_(P, 0, 0, 800, 500, '#e9f3ea') + R_(P, 0, GROUND - 40, 800, 100, '#d8cfc0') + R_(P, 40, 50, 720, 300, '#ffffff', 8) + [140, 240, 340].map((y, r) => R_(P, 40, y, 720, 12, '#2fa6a0') +
    Array.from({ length: 13 }, (_, i) => r === 0 ? bread(P, { x: 80 + i * 54, y: 140, size: .95 }) : r === 1 ? at(80 + i * 54, 240, .72, NEW.milk(P)) : apple(P, { x: 80 + i * 54, y: 328, size: 1.1 })).join('')).join('');
}
function bgSquare(P, spec) {                 // a town square with a fountain
  return sky(P, spec, '#bfe7ff', '#e3f6ff') + R_(P, 20, 110, 170, 230, '#f6dfb4') + R_(P, 210, 150, 130, 190, '#ffc9a8') + R_(P, 520, 130, 120, 210, '#cfe3f7') + R_(P, 655, 90, 130, 250, '#f6dfb4') + [50, 120, 235, 290, 545, 595, 680, 735].map(x => R_(P, x, 180, 30, 44, '#8fd3ff', 4)).join('') + R_(P, 0, 335, 800, 170, '#e2d8c6') +
    L_('M430 300q-30 -70 -50 -10M430 300q30 -70 50 -10M430 300v-60', '#7cc8f2', 7) + E_(P, 430, 350, 110, 26, '#c9b6a0') + E_(P, 430, 344, 94, 18, '#7cc8f2');
}
function bgWash(P) {                         // a bathroom all across the picture
  return R_(P, 0, 0, 800, 500, '#d5eef2') + L_('M0 80H800M0 160H800M0 240H800M0 320H800M80 0V400M180 0V400M280 0V400M380 0V400M480 0V400M580 0V400M680 0V400M780 0V400', '#bcdfe6', 3) + R_(P, 0, GROUND - 40, 800, 100, '#b9d3da') +
    R_(P, 600, 60, 140, 140, '#ffffff', 14) + R_(P, 611, 71, 118, 118, '#bfe7ff', 10) + L_('M630 160L700 90M655 168L712 112', '#fff', 7, 'opacity=".8"') + R_(P, 60, 120, 110, 16, '#ffffff', 6) + S_(P, 'M76 136h78v90h-78z', '#ff9ab0');
}
Object.assign(BACKGROUNDS, { washroom: bgWash, museum: bgMuseum, stage: bgStage, cinema: bgCinema, forest: bgForest, subway: bgSubway, market: bgMarket, square: bgSquare });
Object.assign(NEW, {
  milk: P => R_(P, -18, -56, 36, 56, '#ffffff', 3) + S_(P, 'M-18 -56L-10 -72H10L18 -56z', '#cfe3f7') + R_(P, -18, -38, 36, 18, '#2f6fe4'),
  dino: P => S_(P, 'M-150 -10Q-120 -70 -60 -80Q-50 -160 20 -170L30 -250Q36 -290 86 -286Q126 -284 124 -258Q120 -240 70 -240L74 -170Q80 -90 30 -66L34 0H4L-6 -56L-34 -54L-36 0H-66L-70 -50Q-110 -40 -150 -10z', '#5fb878') + L_('M52 -150l28 10M52 -136l24 14', '#4a9a63', 8) + [[-96, -76], [-58, -110], [-30, -150], [0, -186], [14, -224]].map(([x, y]) => S_(P, `M${x - 10} ${y + 10}L${x - 8} ${y - 12}L${x + 12} ${y}z`, '#e8903a')).join('') + `<circle cx="82" cy="-266" r="5" fill="${INK}"/>` + L_('M84 -250l4 7l5 -7l5 7l5 -7', '#fff', 3),
  tiger: P => [-56, -34, 34, 56].map(x => R_(P, x - 9, -54, 18, 54, '#f0932b', 7)).join('') + L_('M-74 -84q-44 -10 -34 -60', '#f0932b', 12) + E_(P, 0, -80, 82, 38, '#f5a03c') + E_(P, 0, -60, 56, 16, '#fff1dc') + L_('M-44 -114q8 18 0 34M-20 -117q8 18 0 36M6 -118q8 18 0 34M30 -114q6 14 0 26', INK, 7) + C_(P, 62, -138, 11, '#f0932b') + C_(P, 112, -138, 11, '#f0932b') + C_(P, 87, -112, 36, '#f5a03c') + E_(P, 90, -98, 20, 14, '#fff1dc') + L_('M87 -146v14M76 -144l3 11M98 -144l-3 11M53 -112h12M121 -112h-12', INK, 5) + `<circle cx="76" cy="-116" r="4.5" fill="${INK}"/><circle cx="100" cy="-116" r="4.5" fill="${INK}"/><path d="M83 -105h13l-6 7z" fill="#e8503a"/>` + L_('M90 -98v5q-6 6 -11 1M90 -93q6 6 11 1', INK, 2.5),
  monkey: P => L_('M-26 -36q-46 10 -40 -40q6 -20 -10 -24', '#8a5530', 8) + E_(P, 0, -38, 28, 36, '#9b6238') + E_(P, 2, -34, 17, 24, '#e9c39a') + L_('M-20 -58q-20 10 4 34M20 -58q20 10 -2 32', '#8a5530', 10) + R_(P, -22, -10, 18, 12, '#8a5530', 5) + R_(P, 6, -10, 18, 12, '#8a5530', 5) + C_(P, -28, -92, 11, '#e9c39a') + C_(P, 28, -92, 11, '#e9c39a') + C_(P, 0, -92, 27, '#9b6238') + E_(P, -8, -94, 12, 13, '#e9c39a') + E_(P, 8, -94, 12, 13, '#e9c39a') + E_(P, 0, -82, 17, 11, '#e9c39a') + `<circle cx="-8" cy="-95" r="3.4" fill="${INK}"/><circle cx="8" cy="-95" r="3.4" fill="${INK}"/>` + L_('M-7 -80q7 7 14 0', INK, 2.6),
  panda: P => E_(P, 0, -52, 52, 52, '#ffffff') + L_('M-44 -78q-20 30 14 44M44 -78q20 30 -8 40', INK, 24) + E_(P, -30, -8, 24, 16, INK) + E_(P, 30, -8, 24, 16, INK) + C_(P, -32, -142, 14, INK) + C_(P, 32, -142, 14, INK) + C_(P, 0, -116, 40, '#ffffff') + E_(P, -15, -118, 10, 13, INK) + E_(P, 15, -118, 10, 13, INK) + '<circle cx="-13" cy="-120" r="3.5" fill="#fff"/><circle cx="13" cy="-120" r="3.5" fill="#fff"/>' + E_(P, 0, -102, 6, 4, INK) + L_('M-7 -94q7 6 14 0', INK, 3) + L_('M10 -58L46 -96', '#58b04a', 9),
  robot: P => R_(P, -34, -104, 68, 66, '#9fb4c9', 10) + R_(P, -30, -160, 60, 48, '#b9cbdb', 10) + L_('M0 -160v-20', '#6b7786', 5) + C_(P, 0, -184, 7, '#e8503a') + `<circle cx="-13" cy="-138" r="7" fill="#2f6fe4"/><circle cx="13" cy="-138" r="7" fill="#2f6fe4"/>` + L_('M-12 -122h24', INK, 4) + L_('M-34 -92L-60 -60M34 -92L60 -60M-16 -38V-4M16 -38V-4', '#6b7786', 11) + R_(P, -16, -90, 32, 22, '#ffc21a', 4),
  helm: P => R_(P, -52, -84, 104, 90, '#b9cbdb', 14) + R_(P, -36, -54, 72, 46, '#ffd9c2', 10) + L_('M0 -84v-20', '#6b7786', 5) + C_(P, 0, -108, 8, '#e8503a'),
  snowman: (P, k, o) => C_(P, 0, -46, 52, '#ffffff') + C_(P, 0, -126, 38, '#ffffff') + `<circle cx="0" cy="-46" r="52" fill="none" stroke="#cfdbe8" stroke-width="3"/><circle cx="0" cy="-126" r="38" fill="none" stroke="#cfdbe8" stroke-width="3"/><circle cx="-12" cy="-134" r="4.5" fill="${INK}"/><circle cx="12" cy="-134" r="4.5" fill="${INK}"/><path d="M0 -126l34 7l-34 5z" fill="#f08a3c"/><circle cy="-62" r="4" fill="${INK}"/><circle cy="-42" r="4" fill="${INK}"/>` + L_('M-46 -64l-38 -30M46 -64l38 -30', '#8a5530', 6) + L_('M-10 -108q10 8 20 0', INK, 3) + (o.hat === 0 ? '' : S_(P, 'M-32 -152Q-28 -192 0 -192Q28 -192 32 -152z', '#e8503a') + R_(P, -36, -158, 72, 12, '#fff', 6) + C_(P, 0, -194, 8, '#fff')) + (o.ears >= 1 ? at(-40, -128, .55, NEW.cookie(P)) : '') + (o.ears >= 2 ? at(40, -128, .55, NEW.cookie(P)) : ''),
  cookie: P => C_(P, 0, 0, 22, '#d99a4e') + '<g fill="#5a2e1a"><circle cx="-8" cy="-6" r="3.4"/><circle cx="7" cy="-8" r="3.4"/><circle cx="-3" cy="8" r="3.4"/><circle cx="11" cy="6" r="3"/></g>',
  xmas: P => R_(P, -11, -36, 22, 36, '#8a5a3c') + S_(P, 'M-86 -30L0 -130L86 -30z', '#2f8a45') + S_(P, 'M-68 -92L0 -186L68 -92z', '#379a50') + S_(P, 'M-48 -150L0 -236L48 -150z', '#3fa45a') + [[-40, -48, '#e8503a'], [0, -62, '#ffc21a'], [40, -46, '#8fd3ff'], [-22, -108, '#ffc21a'], [24, -112, '#e8503a'], [0, -168, '#8fd3ff']].map(([x, y, c]) => C_(P, x, y, 7, c)).join('') + S_(P, 'M0 -262l6 15l16 1l-12 10l4 16l-14 -9l-14 9l4 -16l-12 -10l16 -1z', '#ffc21a'),
  hat: (P, k, o) => S_(P, 'M-44 0Q-40 -52 0 -52Q40 -52 44 0z', o.color || '#2f6fe4') + R_(P, -50, -8, 100, 16, '#ffffff', 8) + C_(P, 0, -56, 11, '#ffffff'),
  policecap: P => S_(P, 'M-50 -10Q-56 -46 0 -50Q56 -46 50 -10z', '#2b3f66') + R_(P, -44, -16, 88, 16, INK, 5) + S_(P, 'M0 -44l5 9l10 1l-7 7l2 10l-10 -5l-10 5l2 -10l-7 -7l10 -1z', '#ffc21a'),
  stache: () => L_('M0 0q-8 -8 -20 2M0 0q8 -8 20 2', INK, 7),
  umbrella: (P, k, o) => L_('M0 -86V0q0 12 12 10', '#5a2e1a', 6) + S_(P, 'M-86 -80Q-80 -168 0 -168Q80 -168 86 -80Q64 -96 43 -80Q22 -96 0 -80Q-22 -96 -43 -80Q-64 -96 -86 -80z', o.color || '#e8503a'),
  umbclosed: P => S_(P, 'M-9 -80H9L3 -8H-3z', '#e8503a') + L_('M0 -80v-22q0 -12 12 -10', '#5a2e1a', 5),
  bike: P => [-52, 52].map(x => `<circle cx="${x}" cy="-34" r="34" fill="none" stroke="${INK}" stroke-width="7"/><circle cx="${x}" cy="-34" r="4" fill="${INK}"/>`).join('') + L_('M-52 -34L-20 -84L30 -84L4 -34H-52M4 -34L-20 -84M52 -34L34 -100L52 -108', '#e8503a', 8) + R_(P, -36, -98, 32, 10, INK, 5),
  scale: P => R_(P, -56, -18, 112, 18, '#ffffff', 6) + R_(P, -56, -8, 112, 8, '#9aa5b1', 3) + E_(P, 0, -14, 18, 5, '#e8503a'),
  mirror: (P, k, o) => E_(P, 0, -150, 66, 96, '#c98d5c') + E_(P, 0, -150, 54, 84, '#d9efff') + L_('M-24 -180l34 -40M-14 -150l44 -54', '#fff', 6, 'opacity=".9"') + (o.dog ? at(-4, -92, .95, dog(P, { x: 0, y: 0, facing: -1 })) : '') + L_('M-30 -60L-46 0M30 -60L46 0', '#8a5a3c', 11),
  telly: P => R_(P, -110, -40, 220, 40, '#8a5a3c', 5) + R_(P, -100, -176, 200, 130, INK, 8) + R_(P, -90, -166, 180, 110, '#6cc45a') + L_('M0 -166v110', '#fff', 4) + '<circle cx="0" cy="-111" r="20" fill="none" stroke="#fff" stroke-width="4"/>' + [[-50, -120, '#e8503a'], [36, -100, '#2f6fe4'], [60, -136, '#e8503a']].map(([x, y, c]) => C_(P, x, y - 16, 6, SKIN) + R_(P, x - 6, y - 10, 12, 18, c, 3)).join('') + C_(P, 14, -84, 5, '#fff'),
  ticket: (P, k, o) => R_(P, -40, -20, 80, 40, '#ffd34d', 4) + '<path d="M18 -20V20" stroke="#e39400" stroke-width="3" stroke-dasharray="4 4"/>' + `<text x="-12" y="9" text-anchor="middle" font-size="24" font-weight="800" fill="${INK}" font-family="sans-serif">${o.text || '7'}</text>`,
  mapsheet: P => R_(P, -56, -40, 112, 80, '#fff3d0', 3) + L_('M-44 24Q-20 -30 6 4T44 -20', '#2f6fe4', 5, 'stroke-dasharray="2 9"') + C_(P, -40, 22, 6, '#4cb866') + L_('M34 -30l18 18M52 -30l-18 18', '#e8302a', 6) + L_('M-18 -40V40M18 -40V40', '#e6d6a6', 2),
  bench: P => R_(P, -90, -58, 180, 12, '#b8733f', 4) + R_(P, -90, -104, 180, 14, '#b8733f', 4) + R_(P, -90, -84, 180, 12, '#b8733f', 4) + L_('M-70 -104V0M70 -104V0', '#6b7786', 9),
  laptop: P => R_(P, -52, -72, 104, 66, INK, 6) + R_(P, -45, -65, 90, 52, '#8fd3ff', 2) + S_(P, 'M-64 0H64L54 -8H-54z', '#9aa5b1'),
  pc: (P, k, o) => R_(P, -64, -104, 128, 82, INK, 8) + R_(P, -56, -96, 112, 64, o.off ? '#3b4358' : '#8fd3ff', 3) + R_(P, -10, -22, 20, 16, '#6b7786') + R_(P, -36, -8, 72, 8, '#6b7786', 3),
  cable: () => L_('M0 0q40 30 0 50t30 60', INK, 5) + '<rect x="18" y="104" width="24" height="18" rx="4" fill="#2b1b3d"/>',
  chopsticks: P => L_('M-36 14L44 -20M-32 22L46 -10', '#8a5a3c', 6),
  plate: P => E_(P, 0, 0, 40, 11, '#ffffff') + '<ellipse rx="40" ry="11" fill="none" stroke="#c9d6e3" stroke-width="3"/><ellipse rx="24" ry="6" fill="none" stroke="#c9d6e3" stroke-width="2"/>',
  platestack: P => [0, 1, 2, 3, 4].map(i => at(0, -i * 9, 1, NEW.plate(P))).join(''),
  shards: P => S_(P, 'M-46 0l12 -20l16 6l-4 14z', '#ffffff') + S_(P, 'M-6 0l4 -18l20 4l2 14z', '#ffffff') + S_(P, 'M28 0l6 -14l14 10l-4 6z', '#ffffff') + L_('M-46 0l12 -20l16 6M-6 0l4 -18l20 4M28 0l6 -14l14 10', '#8fb4d6', 3),
  mouse: P => L_('M-26 -8q-30 4 -34 -14', '#e3a0a8', 4) + E_(P, 0, -13, 28, 15, '#9aa5b1') + C_(P, 24, -26, 8, '#8a95a1') + E_(P, 28, -14, 14, 10, '#9aa5b1') + `<circle cx="32" cy="-17" r="2.4" fill="${INK}"/><circle cx="42" cy="-13" r="3" fill="#e3808c"/>`,
  bubbles: () => [[0, 0, 40, '#8fd3ff'], [70, -44, 22, '#ff9ab0'], [-56, -40, 16, '#ffc21a'], [30, -84, 14, '#4cb866']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity=".28" stroke="${c}" stroke-width="4"/><path d="M${x - r * .5} ${y - r * .3}q${r * .1} -${r * .4} ${r * .5} -${r * .4}" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`).join(''),
  chest: P => R_(P, -48, -44, 96, 44, '#b8733f', 4) + S_(P, 'M-48 -44Q-48 -78 0 -78Q48 -78 48 -44z', '#a0602f') + R_(P, -52, -48, 104, 9, '#ffc21a') + R_(P, -9, -54, 18, 22, '#ffc21a', 3),
  box: P => R_(P, -52, -58, 104, 58, '#d9a066', 3) + S_(P, 'M-52 -58L-70 -80H-14L0 -58z', '#e6b57d') + S_(P, 'M52 -58L70 -80H14L0 -58z', '#e6b57d') + R_(P, -8, -58, 16, 58, '#c98d5c'),
  bin: P => S_(P, 'M-32 -70H32L26 0H-26z', '#7d8b99') + R_(P, -38, -82, 76, 13, '#5d6878', 5) + L_('M-14 -58l3 46M14 -58l-3 46M0 -58v46', '#5d6878', 5),
  waterball: (P, k, o) => C_(P, 0, 0, 17, o.color || '#5ab6e8') + S_(P, 'M-5 -15h10l-3 -9h-4z', o.color || '#5ab6e8') + L_('M-8 -5q2 -5 7 -6', '#fff', 3),
  award: P => R_(P, -50, -36, 100, 72, '#fff8e0', 3) + '<rect x="-44" y="-30" width="88" height="60" fill="none" stroke="#e39400" stroke-width="3"/><text y="8" text-anchor="middle" font-size="26" font-weight="700" fill="#e8302a" font-family="KaiTi,STKaiti,Noto Serif SC,serif">奖状</text>',
  jeans: P => S_(P, 'M-34 -100H34L38 0H8L0 -62L-8 0H-38z', '#4a7cc9') + E_(P, -20, -34, 9, 11, '#ffffff') + E_(P, 20, -44, 9, 11, '#ffffff') + R_(P, -34, -100, 68, 11, '#3a66ab'),
  sandcastle: P => S_(P, 'M-84 0L-66 -34H66L84 0z', '#e6bd6e') + [[-50, 74], [0, 104], [50, 74]].map(([x, h]) => R_(P, x - 20, -h, 40, h - 20, '#eecb85') + [-16, -4, 8].map(d => R_(P, x + d, -h - 9, 9, 11, '#eecb85')).join('')).join('') + S_(P, 'M-9 -34V-52Q0 -66 9 -52V-34z', '#b98f45') + L_('M0 -112v-28', '#8a5530', 4) + S_(P, 'M0 -140l24 9l-24 9z', '#e8503a'),
  skirt: (P, k, o) => R_(P, -22, -44, 44, 12, shade(o.color || '#ff6b8b', -.15), 3) + S_(P, 'M-22 -34H22L44 34H-44z', o.color || '#ff6b8b') + '<g fill="#fff"><circle cx="-14" cy="0" r="4"/><circle cx="14" cy="4" r="4"/><circle cx="0" cy="20" r="4"/><circle cx="-26" cy="22" r="4"/><circle cx="26" cy="24" r="4"/></g>',
  mud: () => '<g fill="#7a4b2a"><ellipse cx="-14" cy="0" rx="12" ry="9"/><circle cx="8" cy="-8" r="7"/><ellipse cx="16" cy="10" rx="10" ry="7"/><circle cx="-4" cy="16" r="5"/></g>',
  shoe: (P, k, o) => S_(P, 'M-26 0V-24H-6L4 -14Q28 -12 28 0z', o.color || '#e8503a') + R_(P, -28, -4, 58, 7, '#ffffff', 3) + L_('M-6 -20l8 5M-10 -14l8 5', '#fff', 3),
  goal: P => L_('M-120 0V-190H120V0', '#ffffff', 11) + L_('M-80 -190V0M-40 -190V0M0 -190V0M40 -190V0M80 -190V0M-120 -150H120M-120 -110H120M-120 -70H120M-120 -30H120', '#ffffff', 2.5, 'opacity=".8"'),
  medicine: P => R_(P, -20, -48, 40, 48, '#ffffff', 5) + R_(P, -16, -62, 32, 16, '#e8503a', 3) + R_(P, -4, -38, 8, 26, '#e8503a') + R_(P, -13, -29, 26, 8, '#e8503a'),
  steth: P => L_('M-16 -30Q-18 0 0 4Q18 0 16 -30M0 4q4 30 26 20', '#4a4a68', 5) + C_(P, 28, 22, 8, '#9aa5b1'),
  bandage: P => R_(P, -30, -8, 60, 16, '#ffffff', 7) + R_(P, -7, -7, 14, 14, '#e8503a', 2),
  tray: P => R_(P, -40, -3, 80, 6, '#9aa5b1', 3),
  teapot: P => E_(P, 0, -24, 30, 24, '#e8503a') + L_('M28 -30q22 -4 26 -22', '#e8503a', 9) + L_('M-28 -34q-22 0 -18 22', '#e8503a', 6) + R_(P, -12, -54, 24, 8, '#c9302c', 3) + C_(P, 0, -58, 5, '#ffc21a') + E_(P, 74, -8, 16, 9, '#ffffff'),
  beans: P => [[-16, 0], [0, -5], [16, 0], [-8, 7], [9, 8]].map(([x, y]) => E_(P, x, y, 6.5, 5, '#a8553a')).join(''),
  ants: P => [0, 1, 2, 3, 4, 5].map(i => at(i * 34, (i % 2) * 5, 1.1, bug(P, { x: 0, y: 0 }))).join(''),
  donut: P => C_(P, 0, 0, 22, '#d99a4e') + C_(P, 0, -1, 19, '#ff9ab0') + '<circle r="7" fill="#fff3dc"/>' + L_('M-12 -8l5 2M8 -13l3 4M12 6l-4 3M-9 10l4 2', '#ffc21a', 3),
  donuts: P => E_(P, 0, 6, 62, 12, '#ffffff') + [-30, 0, 30].map((x, i) => at(x, -8 - (i === 1 ? 8 : 0), .95, NEW.donut(P))).join(''),
  picnic: P => S_(P, 'M-130 0L-100 -34H100L130 0z', '#ff8f7a') + L_('M-60 -34L-78 0M0 -34V0M60 -34L78 0', '#fff', 5, 'opacity=".6"') + at(-50, -14, 1, bread(P, { x: 0, y: 0 })) + at(0, -14, 1.2, apple(P, { x: 0, y: -4 })) + at(54, -12, .7, watermelon(P, { x: 0, y: -20 })),
  sugar: P => E_(P, 0, 0, 34, 9, '#ffffff') + candy(P, { x: -12, y: -8, size: .9 }) + candy(P, { x: 12, y: -10, size: .9, color: '#ffc21a' }),
  sprouts: P => R_(P, -70, -12, 140, 14, '#7a4b2a', 7) + [-44, -14, 16, 46].map((x, i) => candy(P, { x, y: -18, size: .85, color: ['#ff6b8b', '#ffc21a', '#4cb866', '#8a4fd8'][i] })).join(''),
  notes: () => '<g fill="#2b1b3d" font-family="sans-serif" font-size="54"><text x="0" y="0">♪</text><text x="44" y="-30" font-size="70" fill="#e8503a">♫</text><text x="104" y="6" fill="#2f6fe4">♪</text></g>',
  words: () => '<g font-family="KaiTi,STKaiti,Noto Serif SC,serif" font-weight="700" fill="#2b1b3d"><text x="0" y="0" font-size="58" transform="rotate(-10)">读</text><text x="80" y="-34" font-size="50" fill="#e8503a">书</text><text x="140" y="24" font-size="64" transform="rotate(8 140 24)">字</text><text x="40" y="66" font-size="48" fill="#2f6fe4">我</text></g>',
  bigfish: P => E_(P, 0, 0, 96, 54, '#5a8fd6') + S_(P, 'M-86 0L-150 -44V44z', '#4a7cc0') + S_(P, 'M-10 -50L20 -92L40 -44z', '#4a7cc0') + C_(P, 52, -14, 12, '#fff') + C_(P, 55, -13, 6, INK) + S_(P, 'M96 6Q62 40 34 18L96 2z', '#c9302c') + S_(P, 'M44 20l6 -10l8 8l8 -12l8 9l8 -11z', '#fff'),
  sunset: P => S_(P, 'M-70 0A70 70 0 0 1 70 0z', '#ff8f4a') + L_('M-96 -10l-26 -8M96 -10l26 -8M-66 -66l-18 -20M66 -66l18 -20M0 -92v-26', '#ff8f4a', 8),
  lamp: P => R_(P, -5, -190, 10, 190, '#6b7786') + R_(P, -30, -8, 60, 8, '#6b7786', 4) + S_(P, 'M-40 -190L-22 -244H22L40 -190z', '#ffd34d') + '<circle cy="-190" r="90" fill="#fff3b0" opacity=".35"/>',
  reunion: P => R_(P, -44, -60, 88, 120, '#e8302a', 4) + '<text y="18" text-anchor="middle" font-size="60" font-weight="700" fill="#ffc21a" font-family="KaiTi,STKaiti,Noto Serif SC,serif">春</text>',
  truck: P => R_(P, -150, -130, 190, 112, '#ffffff', 6) + R_(P, 44, -96, 86, 78, '#e8503a', 10) + R_(P, 74, -84, 44, 32, '#cfeaff', 5) + R_(P, -150, -62, 190, 14, '#ffc21a') + [-104, -20, 88].map(x => C_(P, x, -14, 17, INK) + C_(P, x, -14, 7, '#c9d1da')).join(''),
  sweat: () => L_('M0 0q-7 12 0 16q7 -4 0 -16', '#5ab6e8', 5) + L_('M24 -8q-7 12 0 16q7 -4 0 -16', '#5ab6e8', 5),
  leafpile: P => Array.from({ length: 22 }, (_, i) => E_(P, -70 + (i * 41) % 140, -((i * 17) % 34) * (1 - Math.abs(-70 + (i * 41) % 140) / 90), 13, 7, ['#f2b134', '#e8903a', '#d9702a'][i % 3])).join(''),
  sleepdog: P => E_(P, 0, -17, 46, 18, '#f0b35e') + C_(P, 44, -18, 17, '#f0b35e') + E_(P, 34, -22, 7, 13, '#a8683b') + L_('M44 -20q4 4 9 0', INK, 2.6) + C_(P, 60, -14, 3.6, INK) + L_('M-44 -16q-22 -4 -14 12', '#f0b35e', 8),
  wetdrops: () => L_('M-26 -20v12M0 -34v12M24 -16v12M-14 8v12M16 14v12', '#5ab6e8', 6),
  thermo: P => R_(P, -5, -40, 10, 40, '#fff', 5) + C_(P, 0, 2, 8, '#e8503a') + R_(P, -2, -22, 4, 22, '#e8503a'),
  tooth2: P => at(0, 0, 1.6, NEW.tooth(P)) + L_('M-26 -14l-9 -7M26 -14l9 -7M0 -30v-10', '#ffc21a', 4),
  floorheart: P => heart(P, { x: 0, y: 0, size: 1 }),
  cage: P => L_(Array.from({ length: 15 }, (_, i) => `M${-210 + i * 30} -170V0`).join('') + 'M-214 -170H214M-214 -16H214', '#6b7786', 8),
  cape: (P, k, o) => S_(P, 'M-26 -176Q-70 -90 -78 -20Q0 -44 78 -20Q70 -90 26 -176z', o.color || '#e8302a'),
  emblem: P => S_(P, 'M-18 -12L0 -20L18 -12L0 18z', '#ffc21a') + `<text y="5" text-anchor="middle" font-size="17" font-weight="800" fill="#e8302a" font-family="sans-serif">S</text>`,
  shadow: () => '<ellipse rx="120" ry="16" fill="#2b1b3d" opacity=".35"/>',
  sleepcap: P => S_(P, 'M-40 0Q-20 -60 60 -30Q20 -36 40 0z', '#8fb7ff') + C_(P, 62, -28, 9, '#fff'),
  pj: P => R_(P, -36, -44, 72, 40, '#8fb7ff', 9) + R_(P, -28, -10, 22, 66, '#8fb7ff', 7) + R_(P, 6, -10, 22, 66, '#8fb7ff', 7) + '<g fill="#fff"><circle cx="-20" cy="-28" r="4"/><circle cx="4" cy="-22" r="4"/><circle cx="24" cy="-32" r="4"/><circle cx="-18" cy="10" r="4"/><circle cx="18" cy="20" r="4"/></g>',
  greycat: P => cat(P, { x: 0, y: 0 }).replace(/#f3a65a/g, '#9a9aa3'),
  ghost: () => '<path d="M-92 0Q-86 -110 -60 -190Q-46 -268 0 -268Q46 -268 60 -190Q86 -110 92 0L62 -16L31 0L0 -16L-31 0L-62 -16z" fill="#ffffff" stroke="#cfdbe8" stroke-width="4"/><circle cx="-14" cy="-200" r="8" fill="#2b1b3d"/><circle cx="18" cy="-200" r="8" fill="#2b1b3d"/><ellipse cx="2" cy="-172" rx="9" ry="12" fill="#2b1b3d"/>',
  sandpile: P => S_(P, 'M-70 0Q-30 -44 0 -42Q36 -40 70 0z', '#eecb85') + '<g fill="#cfa455"><circle cx="-20" cy="-14" r="3"/><circle cx="10" cy="-24" r="3"/><circle cx="26" cy="-10" r="3"/></g>',
  pens: P => [['#2f6fe4', -16], ['#4cb866', -5], ['#e8503a', 6], ['#ffc21a', 17]].map(([c, x], i) => `<g transform="rotate(${-14 + i * 9} ${x} 0)">` + R_(P, x - 4, -38, 8, 44, c, 3) + S_(P, `M${x - 4} -38l4 -10l4 10z`, '#ffe6c9') + '</g>').join(''),
  sign2: (P, k, o) => R_(P, -90, -34, 180, 68, '#2b3f66', 10) + `<text x="-24" y="16" text-anchor="middle" font-size="44" font-weight="700" fill="#fff" font-family="KaiTi,STKaiti,Noto Serif SC,serif">${o.text || ''}</text>` + L_('M22 0H66M50 -14L66 0L50 14', '#ffc21a', 7),
  cream: () => '<g fill="#fff" stroke="#e3ddd2" stroke-width="1.5"><circle cx="-14" cy="0" r="6"/><circle cx="14" cy="2" r="7"/><circle cx="4" cy="10" r="5"/></g>',
  waterb: P => R_(P, -7, -66, 14, 10, '#2f6fe4', 2) + S_(P, 'M-6 -57H6Q8 -48 14 -42V-4Q14 0 10 0H-10Q-14 0 -14 -4V-42Q-8 -48 -6 -57z', '#bfe7ff') + R_(P, -14, -32, 28, 14, '#5ab6e8'),
  robothead: P => R_(P, -62, -96, 124, 26, '#b9cbdb', 10) + R_(P, -62, -96, 18, 92, '#b9cbdb', 6) + R_(P, 44, -96, 18, 92, '#b9cbdb', 6) + R_(P, -62, -14, 124, 14, '#b9cbdb', 6) + L_('M0 -96v-20', '#6b7786', 5) + C_(P, 0, -120, 8, '#e8503a') + R_(P, -44, 14, 88, 66, '#9fb4c9', 8) + R_(P, -24, 28, 48, 28, '#ffc21a', 4) + L_('M4 30l-10 14h10l-8 12', INK, 3) + L_('M-80 -110l-16 -14M80 -110l16 -14M-86 -84h-20M86 -84h20', '#ffc21a', 6),
  nightwin: () => '<rect x="-85" y="-65" width="170" height="130" rx="10" fill="#1c2350"/><circle cx="-40" cy="-30" r="2.5" fill="#fff"/><circle cx="30" cy="-36" r="2.5" fill="#fff"/><circle cx="50" cy="24" r="2.5" fill="#fff"/>' + L_('M0 -65V65M-85 0H85', '#fff', 8),
  toothbrush: P => R_(P, -34, -4, 68, 8, '#2f6fe4', 4) + R_(P, 14, -14, 20, 11, '#ffffff', 2),
});
Object.assign(NEWP, Object.fromEntries(Object.entries(NEW).filter(([k]) => !NEWP[k]).map(([k, f]) => [k, (P, o) => at(o.x ?? 0, o.y ?? 0, o.size || 1, f(P, o.size || 1, o), o.facing === -1 && !['ticket', 'sign2', 'award', 'words', 'reunion', 'emblem', 'notes'].includes(k) ? -1 : 1)])));
Object.assign(PROPS, NEWP);

// ---- pictures for Level 3 (2026-12-24) ----
const TXT = (s, x, y, size, fill = INK, f = 'sans-serif') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${fill}" font-family="${f}">${s}</text>`;
const KAI = 'KaiTi,STKaiti,Noto Serif SC,serif';
const NEW3 = {
  claw: P => R_(P, -90, -250, 180, 250, '#e8503a', 10) + R_(P, -76, -210, 152, 130, '#dff1ff', 4) + L_('M0 -210v26', '#6b7786', 5) + L_('M0 -184l-16 18l6 14M0 -184l16 18l-6 14', '#6b7786', 5) + at(-42, -82, .7, teddy(P, { x: 0, y: 0 })) + at(38, -82, .7, rabbit(P, { x: 0, y: 0 })) + R_(P, -60, -62, 70, 44, '#2b1b3d', 5) + C_(P, 44, -46, 12, '#ffc21a') + TXT('★', 0, -222, 26, '#ffd34d'),
  handtree: P => R_(P, -90, -130, 180, 130, '#ffffff', 3) + R_(P, -8, -48, 16, 42, '#8a5a3c', 3) + [[-44, -66], [-20, -92], [12, -102], [42, -80], [0, -66], [28, -56], [-30, -46]].map(([x, y], i) => at(x, y, .95, `<g transform="rotate(${i * 23 - 60})">` + C_(P, 0, 0, 9, ['#4cb866', '#7cc95a', '#2f8a45'][i % 3]) + [-36, -14, 8, 30].map(a => `<path d="M0 0L${(20 * Math.sin(a * Math.PI / 180)).toFixed(1)} ${(-20 * Math.cos(a * Math.PI / 180)).toFixed(1)}" stroke="${['#4cb866', '#7cc95a', '#2f8a45'][i % 3]}" stroke-width="6" stroke-linecap="round"/>`).join('') + '</g>')).join(''),
  lightning: P => S_(P, 'M10 -110L-34 0H-6L-22 80L38 -30H8L30 -110z', '#ffd34d'),
  choco: P => R_(P, -38, -26, 76, 52, '#6b3a22', 4) + L_('M-13 -26V26M13 -26V26M-38 0H38', '#4d2614', 3) + S_(P, 'M-38 -26H-8L-20 26H-38z', '#e8503a'),
  tinysnow: P => at(0, 0, .45, NEW.snowman(P, 1, {})),
  fridge: P => R_(P, -62, -230, 124, 230, '#e8eef5', 10) + R_(P, -54, -222, 108, 214, '#bfe4ff', 5) + L_('M-54 -150H54M-54 -80H54', '#ffffff', 6) + S_(P, 'M62 -230L128 -214V-10L62 0z', '#cfd9e6') + at(-26, -84, .7, NEW.milk(P)) + at(26, -84, .8, egg(P, { x: 0, y: 0 })),
  binbag: P => S_(P, 'M-34 0Q-50 -50 -12 -62H12Q50 -50 34 0z', '#4a5563') + L_('M-14 -62q14 10 28 0M-10 -62l-10 -14M10 -62l10 -14', '#2b3340', 5),
  rope: P => L_('M-230 0H230', '#c98d5c', 9) + R_(P, -6, -12, 12, 34, '#e8302a', 3),
  duck: P => E_(P, 0, -22, 34, 20, '#ffffff') + S_(P, 'M-30 -26L-50 -40L-26 -12z', '#ffffff') + L_('M22 -30V-52', '#ffffff', 15) + C_(P, 24, -60, 13, '#ffffff') + S_(P, 'M34 -62L54 -56L34 -52z', '#f08a3c') + `<circle cx="28" cy="-63" r="3" fill="${INK}"/>` + L_('M-8 -4v8h8M10 -4v8h8', '#f08a3c', 4) + L_('M-12 -24q12 12 24 0', '#c9d6e3', 3),
  corn: P => S_(P, 'M-14 0Q-18 -52 0 -66Q18 -52 14 0z', '#ffc21a') + L_('M-7 -48V-6M0 -56V-4M7 -48V-6', '#e39400', 2.5) + S_(P, 'M-16 4Q-30 -24 -10 -36Q-8 -10 2 6z', '#4cb866') + S_(P, 'M16 4Q30 -24 10 -36Q8 -10 -2 6z', '#3fa45a'),
  cornplant: P => L_('M0 0V-150', '#3fa45a', 8) + L_('M0 -40q-34 -6 -46 -40M0 -70q34 -6 46 -40M0 -104q-28 -8 -34 -36', '#4cb866', 9) + at(14, -56, .8, NEW3.corn(P)),
  bigmelon: P => E_(P, 0, -76, 108, 78, '#3fa45a') + L_('M-60 -138Q-92 -76 -60 -14M-20 -152Q-36 -76 -20 0M20 -152Q36 -76 20 0M60 -138Q92 -76 60 -14', '#23703a', 8) + L_('M0 -154q4 -18 18 -18', '#8a5a3c', 6),
  melon: P => E_(P, 0, -26, 36, 27, '#3fa45a') + L_('M-18 -48Q-28 -26 -18 -4M0 -52V0M18 -48Q28 -26 18 -4', '#23703a', 4),
  buddha: P => E_(P, 0, -26, 120, 34, '#d9a72e') + S_(P, 'M-78 -30Q-92 -130 0 -140Q92 -130 78 -30z', '#f2c44a') + E_(P, 0, -70, 42, 36, '#ffd97a') + C_(P, 0, -172, 44, '#f2c44a') + C_(P, 0, -220, 15, '#d9a72e') + E_(P, -44, -164, 9, 20, '#f2c44a') + E_(P, 44, -164, 9, 20, '#f2c44a') + L_('M-24 -176q8 -9 16 0M8 -176q8 -9 16 0M-20 -156q20 20 40 0', INK, 4.5),
  whiteshirt: P => S_(P, 'M-46 -96L-86 -66L-70 -44L-46 -60V20H46V-60L70 -44L86 -66L46 -96Q0 -78 -46 -96z', '#ffffff') + L_('M-46 -96L-86 -66L-70 -44L-46 -60V20H46V-60L70 -44L86 -66L46 -96Q0 -78 -46 -96', '#c9d6e3', 3) + L_('M-120 -100H120', '#6b7786', 3),
  oldhouse: P => R_(P, -90, -100, 180, 100, '#e6bd8e') + S_(P, 'M-112 -96L0 -164L112 -96z', '#8a4a2e') + R_(P, -20, -62, 40, 62, '#8a5a3c', 3) + R_(P, -72, -72, 34, 30, '#bfe4ff', 2) + R_(P, 38, -72, 34, 30, '#bfe4ff', 2) + at(0, -112, 1, C_(P, 0, 0, 15, '#d99a4e') + '<g fill="#5a2e1a"><circle cx="-5" cy="-4" r="2.4"/><circle cx="5" cy="-5" r="2.4"/><circle cx="1" cy="6" r="2.4"/></g>'),
  blackbread: P => S_(P, 'M-40 0Q-48 -40 0 -42Q48 -40 40 0z', '#3b2a22') + L_('M-20 -30l8 12M0 -34l8 12M20 -32l6 11', '#5d4334', 4),
  bow: P => L_('M-10 -70Q46 0 -10 70', '#8a5a3c', 8) + L_('M-10 -70L-10 70', '#6b7786', 2.5) + L_('M-34 0H52', '#c98d5c', 5) + S_(P, 'M66 0L48 -10V10z', '#e8503a'),
  arrow: P => L_('M-46 0H40', '#c98d5c', 5) + S_(P, 'M56 0L38 -10V10z', '#e8503a') + L_('M-46 0l-12 -10M-46 0l-12 10', '#2f6fe4', 4),
  battery: P => R_(P, -34, -18, 68, 36, '#ffffff', 5) + L_('M-34 -18H34V18H-34z', INK, 5) + R_(P, 36, -8, 8, 16, INK, 2) + R_(P, -28, -12, 12, 24, '#e8302a', 2),
  oldphoto: P => R_(P, -66, -50, 132, 100, '#f0e2c4', 3) + R_(P, -56, -40, 112, 80, '#d8c39a') + at(0, 34, .5, L_('M0 0V-80', '#7a6242', 14) + C_(P, 0, -96, 40, '#a08a5e')) + C_(P, 24, -14, 8, '#8a7350') + R_(P, 18, -6, 12, 18, '#7a6242', 4),
  alarm: P => L_('M-20 0l-8 10M20 0l8 10', '#6b7786', 6) + C_(P, -22, -58, 12, '#e8503a') + C_(P, 22, -58, 12, '#e8503a') + C_(P, 0, -26, 32, '#e8503a') + C_(P, 0, -26, 25, '#ffffff') + L_('M0 -26V-8M0 -26V-44', INK, 4),
  ruler: P => R_(P, -60, -9, 120, 18, '#ffd34d', 3) + L_('M-48 -9v8M-36 -9v6M-24 -9v8M-12 -9v6M0 -9v8M12 -9v6M24 -9v8M36 -9v6M48 -9v8', '#8a6a10', 2.5),
  seaweed: P => L_('M-34 0q-8 14 0 26q8 12 0 24M-14 0q-8 16 0 30q8 14 0 28M8 0q-8 16 0 30q6 14 0 26M30 0q-8 14 0 26q8 12 0 22', '#2f8a45', 9) + E_(P, 0, 0, 46, 14, '#3fa45a'),
  bigwave: P => S_(P, 'M-190 60Q-150 -90 -20 -96Q70 -92 66 -30Q50 -62 10 -48Q-20 -30 10 60z', '#3f9bd9') + L_('M-20 -96Q70 -92 66 -30M-40 -70Q20 -80 40 -56', '#ffffff', 8),
  bellyhill: P => S_(P, 'M-170 0Q-150 -120 0 -124Q150 -120 170 0z', '#5a8fd6'),
  drawing: P => R_(P, -48, -34, 96, 68, '#ffffff', 2) + at(-22, 24, .28, C_(P, 0, -120, 30, SKIN) + S_(P, 'M-30 -10L0 -90L30 -10z', '#ff6b8b')) + at(18, 24, .34, C_(P, 0, -120, 30, SKIN) + S_(P, 'M-30 -10L0 -90L30 -10z', '#2f6fe4')) + C_(P, 34, -22, 7, '#ffc21a'),
  cabbage: P => E_(P, 0, -30, 24, 36, '#f4f8e8') + S_(P, 'M-24 -20Q-44 -66 -8 -70Q-20 -40 -6 0z', '#7cc95a') + S_(P, 'M24 -20Q44 -66 8 -70Q20 -40 6 0z', '#8fd46a') + L_('M0 -60V0', '#d7e6bc', 4),
  glasses: P => '<circle cx="-14" cy="0" r="11" fill="#ffffff" fill-opacity=".35" stroke="#2b1b3d" stroke-width="4"/><circle cx="14" cy="0" r="11" fill="#ffffff" fill-opacity=".35" stroke="#2b1b3d" stroke-width="4"/>' + L_('M-3 0h6', INK, 4),
  fort: P => S_(P, 'M-150 0L-120 -150H120L150 0z', '#ff9ab0') + S_(P, 'M-34 0V-70Q0 -100 34 -70V0z', '#7a3a52') + R_(P, -104, -112, 50, 40, '#fff3dc', 4) + R_(P, 54, -112, 50, 40, '#fff3dc', 4) + L_('M0 -150v-46', '#8a5a3c', 5) + S_(P, 'M0 -196l40 14l-40 14z', '#ffc21a'),
  pinknail: P => E_(P, 0, -14, 9, 16, SKIN) + E_(P, 0, -22, 6, 7, '#ff5c93'),
  signpost: (P, k, o) => R_(P, -6, -100, 12, 100, '#8a5a3c') + S_(P, 'M-70 -150H50L80 -124L50 -98H-70z', '#ffffff') + L_('M-70 -150H50L80 -124L50 -98H-70z', '#8a5a3c', 4) + TXT(o.text || '新年', -8, -113, 32, '#e8302a', KAI),
  schoolsign: P => R_(P, -5, -90, 10, 90, '#6b7786') + S_(P, 'M0 -190L62 -90H-62z', '#ffd34d') + L_('M0 -190L62 -90H-62z', '#e8302a', 7) + at(-14, -98, .28, C_(P, 0, -120, 26, INK) + S_(P, 'M-26 -10L0 -92L26 -10z', INK)) + at(14, -98, .32, C_(P, 0, -120, 26, INK) + S_(P, 'M-26 -10L0 -92L26 -10z', INK)),
  bridge: P => S_(P, 'M-260 0Q0 -110 260 0V22Q0 -84 -260 22z', '#9aa5b1') + L_('M-200 -4V60M-100 -40V80M0 -52V90M100 -40V80M200 -4V60', '#7d8b99', 12) + L_('M-230 -30Q0 -140 230 -30', '#e8503a', 5),
  island: P => S_(P, 'M-130 0Q-90 -46 0 -48Q90 -46 130 0z', '#e6c98a') + S_(P, 'M-100 -20Q-40 -76 30 -56Q80 -44 96 -16z', '#5fb85a') + L_('M20 -50q-6 -40 10 -66', '#8a5a3c', 8) + L_('M30 -116q-34 -10 -44 16M30 -116q34 -10 44 14M30 -116q0 -26 26 -30M30 -116q-20 -26 -40 -16', '#2f8a45', 8),
  goggles: (P, k, o) => R_(P, -28, -10, 24, 20, o.color || '#ff8fb3', 7) + R_(P, 4, -10, 24, 20, o.color || '#ff8fb3', 7) + L_('M-4 0h8M-28 0h-8M28 0h8', o.color || '#ff8fb3', 4),
  blood: P => S_(P, 'M0 -12Q12 6 0 12Q-12 6 0 -12z', '#e8302a'),
  pianoprop: P => R_(P, -90, -120, 180, 86, '#3b2a4a', 6) + R_(P, -96, -62, 192, 18, '#ffffff') + L_('M-72 -62v10M-52 -62v10M-32 -62v10M-12 -62v10M8 -62v10M28 -62v10M48 -62v10M68 -62v10', INK, 6) + R_(P, -96, -46, 192, 12, '#2b1b3d') + L_('M-84 -34V0M84 -34V0', '#2b1b3d', 10) + R_(P, -30, -112, 60, 38, '#ffffff', 2),
  flatbook: P => R_(P, -44, -8, 88, 10, '#ffffff', 2) + R_(P, -46, 0, 92, 5, '#2f6fe4', 2),
  planewin: P => R_(P, -40, -54, 80, 108, '#ffffff', 34) + R_(P, -30, -44, 60, 88, '#8fd3ff', 26) + E_(P, 6, 14, 26, 12, '#ffffff'),
  hamster: P => E_(P, 0, -18, 26, 19, '#e8b06a') + C_(P, -14, -34, 7, '#d99a4e') + C_(P, 14, -34, 7, '#d99a4e') + E_(P, 0, -13, 15, 12, '#fff3dc') + `<circle cx="-9" cy="-23" r="3" fill="${INK}"/><circle cx="9" cy="-23" r="3" fill="${INK}"/>` + C_(P, 0, -17, 2.6, '#e3808c'),
  bulb: P => L_('M0 -90V-34', '#6b7786', 4) + S_(P, 'M-46 0Q-40 -36 0 -36Q40 -36 46 0z', '#2f6fe4') + C_(P, 0, 4, 15, '#ffe98a') + '<circle cy="20" r="80" fill="#fff3b0" opacity=".35"/>',
  blocks: P => [[-40, 0, '#e8503a'], [0, 0, '#2f6fe4'], [40, 0, '#ffc21a'], [-20, 1, '#4cb866'], [20, 1, '#8a4fd8'], [0, 2, '#ff8f4a']].map(([x, r, c]) => R_(P, x - 19, -38 - r * 38, 38, 37, c, 4)).join(''),
  tower: P => ['#e8503a', '#2f6fe4', '#ffc21a', '#4cb866', '#8a4fd8', '#ff8f4a', '#e8503a'].map((c, i) => R_(P, -24 + (i % 2) * 4, -36 - i * 36, 48, 35, c, 4)).join('') + S_(P, 'M-26 -252L2 -288L30 -252z', '#2f6fe4'),
  fallenblocks: P => [[-70, 0, 12, '#e8503a'], [-30, 0, -20, '#2f6fe4'], [14, 0, 30, '#ffc21a'], [54, 0, -8, '#4cb866'], [-8, -30, 45, '#8a4fd8']].map(([x, y, a, c]) => `<g transform="translate(${x} ${y - 18}) rotate(${a})">` + R_(P, -17, -17, 34, 34, c, 4) + '</g>').join(''),
  soda: P => R_(P, -15, -58, 30, 58, '#e8503a', 7) + R_(P, -8, -76, 16, 20, '#e8503a', 3) + R_(P, -10, -82, 20, 9, '#ffffff', 2) + R_(P, -15, -42, 30, 18, '#ffffff'),
  spray: P => L_('M0 0q-20 -40 -44 -44M0 0q-4 -46 -12 -66M0 0q10 -46 26 -62M0 0q24 -34 50 -40', '#8fd3ff', 7) + C_(P, -48, -52, 6, '#8fd3ff') + C_(P, 34, -72, 6, '#8fd3ff') + C_(P, 58, -46, 6, '#8fd3ff') + C_(P, -14, -78, 6, '#8fd3ff'),
  cactus: P => S_(P, 'M-34 0L-28 -34H28L34 0z', '#c9703a') + C_(P, 0, -76, 48, '#3fa45a') + L_('M-30 -96l-8 -10M-10 -110l-4 -12M14 -110l6 -12M34 -94l10 -8M-36 -70h-14M38 -66h14M-14 -80l-6 -8M14 -82l6 -8M0 -56v-10M-20 -52l-8 -4M22 -52l8 -4', '#ffffff', 3.5) + at(0, -122, .7, flower(P, { x: 0, y: 14 })),
  coaster: P => L_('M-330 70Q-240 -170 -120 -60Q-20 70 80 -80Q170 -200 330 40', '#e8503a', 9) + L_('M-240 -40V200M-120 -56V200M0 0V200M120 -120V200M240 -60V200', '#c9d1da', 7),
  coastercar: P => R_(P, -96, -44, 192, 46, '#2f6fe4', 14) + C_(P, -60, 4, 12, INK) + C_(P, 60, 4, 12, INK),
  pplane: P => S_(P, 'M-46 8L50 -26L-6 24z', '#ffffff') + S_(P, 'M50 -26L-6 24L-2 36z', '#c9d6e3') + L_('M-46 8L50 -26L-6 24z', '#9fb4c9', 2.5),
  testpaper: (P, k, o) => R_(P, -34, -44, 68, 88, '#ffffff', 3) + L_('M-24 -8H24M-24 6H24M-24 20H10', '#b9c4d0', 4) + TXT(o.text || '10', 8, -18, 26, '#e8302a'),
  strawb: P => S_(P, 'M-14 -16Q0 -24 14 -16Q14 4 0 14Q-14 4 -14 -16z', '#e8302a') + L_('M-10 -18l10 4l10 -4', '#3fa45a', 5) + '<g fill="#ffe08a"><circle cx="-5" cy="-8" r="1.8"/><circle cx="5" cy="-8" r="1.8"/><circle cx="0" cy="0" r="1.8"/></g>',
  basket: (P, k, o) => L_('M-38 -40Q0 -100 38 -40', '#a8683b', 7) + (o.n ?? 6 ? Array.from({ length: o.n ?? 6 }, (_, i) => at(-24 + (i % 4) * 16, -38 - (i > 3 ? 14 : 0), .85, NEW3.strawb(P))).join('') : '') + S_(P, 'M-46 -40H46L36 0H-36z', '#d99a4e') + L_('M-42 -26H42M-39 -13H39', '#a8683b', 3),
  strawplant: P => at(0, 0, 1, leavesmall(P)) + at(-16, -10, .9, NEW3.strawb(P)) + at(18, -8, .9, NEW3.strawb(P)),
  soap: P => R_(P, -26, -18, 52, 26, '#ffffff', 10) + L_('M-14 -6h28', '#c9d6e3', 3),
  stairs: P => [0, 1, 2, 3, 4, 5].map(i => R_(P, -150 + i * 50, -40 - i * 40, 300 - i * 50, 41, i % 2 ? '#c9d1da' : '#d9e0e8')).join(''),
  floorsign: (P, k, o) => R_(P, -40, -34, 80, 68, '#2f6fe4', 8) + TXT(o.text || '9', 0, 18, 50, '#ffffff'),
  bone: P => R_(P, -26, -7, 52, 14, '#fff8e8', 5) + C_(P, -28, -8, 9, '#fff8e8') + C_(P, -28, 8, 9, '#fff8e8') + C_(P, 28, -8, 9, '#fff8e8') + C_(P, 28, 8, 9, '#fff8e8') + L_('M-20 9h40', '#e0d3b4', 2.5),
  photogrid: P => [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0]].map(([c, r], i) => R_(P, c * 92 - 42, r * 76 - 34, 84, 68, '#ffffff', 2) + R_(P, c * 92 - 36, r * 76 - 28, 72, 56, ['#bfe4ff', '#8fd3ff', '#bfe4ff', '#ffe0b8', '#bfe4ff', '#8fd3ff'][i]) + at(c * 92, r * 76 + 26, 1, [S_(P, 'M-34 0L-8 -36L10 -14L20 -28L34 0z', '#5fa85a'), R_(P, -36, -14, 72, 16, '#3f9bd9'), at(0, 0, .5, sheep(P, { x: 0, y: 0 })), R_(P, -9, -46, 18, 46, SKIN, 9), E_(P, 0, -24, 24, 11, '#ffffff'), S_(P, 'M-34 0L0 -40L34 0z', '#7cc95a')][i])).join(''),
  picture: (P, k, o) => R_(P, -56, -44, 112, 88, '#c98d5c', 3) + R_(P, -47, -35, 94, 70, '#fff8e8') + (o.flip ? '<g transform="rotate(180)">' : '<g>') + S_(P, 'M-28 24V-2L0 -24L28 -2V24z', '#ff8f7a') + R_(P, -8, 4, 16, 20, '#8a5a3c') + C_(P, 34, -24, 7, '#ffc21a') + '</g>',
  heropic: P => R_(P, -84, -60, 168, 120, '#c98d5c', 3) + R_(P, -74, -50, 148, 100, '#fff8e8') + at(-30, 40, .42, C_(P, 0, -150, 34, SKIN) + S_(P, 'M-36 -110Q0 -200 36 -110q-10 -34 -36 -40q-26 6 -36 40z', '#5a2e1a') + S_(P, 'M-40 0L0 -116L40 0z', '#e8503a') + L_('M20 -90L62 -110', SKIN, 14)) + at(26, 40, .3, C_(P, 0, -150, 36, '#8a5a3c') + S_(P, 'M-40 0L0 -116L40 0z', '#7a4b2a')) + at(56, 40, .24, C_(P, 0, -150, 36, '#8a5a3c') + S_(P, 'M-40 0L0 -116L40 0z', '#7a4b2a')),
  sugartiger: P => L_('M0 60V0', '#e6c98a', 6) + at(0, 0, .42, NEW.tiger(P)),
  smoke: P => C_(P, -20, 0, 26, '#8a95a1') + C_(P, 14, -22, 32, '#9aa5b1') + C_(P, -14, -58, 28, '#b3bdc8') + C_(P, 20, -88, 22, '#c9d1da'),
  pan: P => S_(P, 'M-44 -14H44Q38 8 0 8Q-38 8 -44 -14z', INK) + L_('M44 -10H92', '#6b7786', 9),
  banana: P => S_(P, 'M-30 -14Q0 30 34 -20Q40 -26 42 -18Q20 46 -26 12Q-36 0 -30 -14z', '#ffd34d') + L_('M-30 -14l-4 -7', '#8a5a3c', 5),
  ballcloud: P => C_(P, 0, 0, 52, '#ffffff') + S_(P, 'M0 -18L17 -5L11 15H-11L-17 -5z', '#c9d6e3') + L_('M0 -18V-50M17 -5L47 -16M11 15L28 42M-11 15L-28 42M-17 -5L-47 -16', '#c9d6e3', 5),
  witchhat: P => E_(P, 0, 0, 56, 12, '#2b1b3d') + S_(P, 'M-34 0L4 -96L34 0z', '#2b1b3d') + R_(P, -33, -14, 66, 11, '#8a4fd8') + L_('M30 -10Q70 -60 62 -110', '#8fd3ff', 7),
  pumpkin: P => E_(P, -18, -28, 26, 28, '#e8803a') + E_(P, 18, -28, 26, 28, '#e8803a') + E_(P, 0, -28, 24, 30, '#f2944a') + R_(P, -5, -68, 10, 14, '#3fa45a', 3) + S_(P, 'M-22 -34l8 -12l8 12zM6 -34l8 -12l8 12z', INK) + S_(P, 'M-24 -20Q0 -2 24 -20Q0 -10 -24 -20z', INK),
  peach: P => S_(P, 'M0 -34Q-34 -46 -32 -14Q-30 12 0 14Q30 12 32 -14Q34 -46 0 -34z', '#ff9aa8') + L_('M0 -34Q8 -12 0 10', '#e8707f', 3) + S_(P, 'M0 -34Q18 -56 34 -42Q20 -28 0 -34z', '#4cb866'),
  peachtree: P => R_(P, -13, -110, 26, 110, '#8a5a3c', 5) + C_(P, -44, -140, 48, '#4cb866') + C_(P, 44, -140, 48, '#4cb866') + C_(P, 0, -180, 56, '#5cc476') + at(26, -118, .9, NEW3.peach(P)),
  pinkline: P => L_('M-260 -10Q0 14 260 -10', '#6b7786', 4) + [-190, -70, 60, 180].map((x, i) => at(x, 6, .62, S_(P, 'M-46 -10L-86 20L-70 42L-46 26V106H46V26L70 42L86 20L46 -10Q0 8 -46 -10z', ['#ff9ab0', '#ffb3c4', '#ff8fa8', '#ffc0cf'][i]))).join(''),
  potatobowl: P => S_(P, 'M-46 -30H46Q42 6 0 6Q-42 6 -46 -30z', '#2f6fe4') + [[-24, -36], [0, -42], [24, -36], [-10, -52], [13, -54]].map(([x, y]) => E_(P, x, y, 15, 12, '#d9a55a')).join(''),
  dewgrass: P => L_('M-60 0Q-54 -50 -74 -84M-30 0Q-30 -60 -18 -100M0 0Q4 -56 -6 -90M30 0Q34 -60 52 -96M60 0Q58 -40 76 -70', '#3fa45a', 9) + [[-74, -78], [-18, -92], [52, -88], [-6, -60], [70, -60]].map(([x, y]) => C_(P, x, y, 9, '#bfe9ff') + '<circle cx="' + (x - 3) + '" cy="' + (y - 3) + '" r="3" fill="#fff"/>').join(''),
  oar: P => L_('M0 -60L30 40', '#a8683b', 8) + E_(P, 34, 54, 10, 22, '#c98d5c'),
  spin: () => L_('M-150 0A150 34 0 1 1 60 31M60 31l-6 -18M60 31l-20 8', '#ffffff', 7, 'opacity=".85"'),
  tag: P => C_(P, 0, 0, 10, '#ffc21a'),
  drum: P => E_(P, 0, -8, 46, 14, '#c9302c') + R_(P, -46, -58, 92, 50, '#e8503a') + E_(P, 0, -58, 46, 14, '#fff3dc') + L_('M-46 -44l16 30l15 -30l15 30l15 -30l15 30l16 -30', '#ffc21a', 4),
  sticks: P => L_('M-26 -30L6 6M34 -34L8 6', '#8a5a3c', 6),
  flatcake: P => E_(P, 0, 0, 66, 13, '#ffffff') + R_(P, -52, -16, 104, 16, '#ffd9e0', 6) + S_(P, 'M-52 -14q12 14 24 2q14 14 28 0q14 14 28 0q12 10 24 -2v-6h-104z', '#ffffff') + C_(P, -20, -20, 6, '#e8302a') + C_(P, 24, -20, 6, '#e8302a'),
  octstone: P => E_(P, 0, -26, 28, 26, '#9aa5b1') + L_('M-22 -10q-10 12 -18 6M-8 -4q-4 14 -14 12M8 -4q4 14 14 12M22 -10q10 12 18 6', '#9aa5b1', 9) + `<circle cx="-9" cy="-30" r="3.5" fill="${INK}"/><circle cx="9" cy="-30" r="3.5" fill="${INK}"/>`,
  breadstone: P => S_(P, 'M-36 0Q-42 -32 0 -34Q42 -32 36 0z', '#b0a48f') + L_('M-16 -26l6 10M2 -28l6 10M18 -25l5 9', '#8f8470', 4),
  mike: P => L_('M0 0V-150', '#6b7786', 6) + R_(P, -26, -6, 52, 8, '#6b7786', 4) + E_(P, 0, -162, 10, 15, INK),
  moonwater: P => E_(P, 0, 0, 56, 20, '#fff3b0') + L_('M-90 20H-40M30 26H96M-66 -18H-30M44 -16H80', '#ffffff', 4, 'opacity=".6"'),
  moonbroken: P => [[-50, -4, 30, 6], [6, 6, 26, 6], [54, -6, 24, 5], [-14, -14, 20, 5], [26, 18, 24, 5]].map(([x, y, a, b]) => E_(P, x, y, a, b, '#fff3b0')).join(''),
  wavehand: () => L_('M-10 -16q10 -8 6 -20M4 -10q16 -8 12 -26', '#ffffff', 4),
  bell: P => S_(P, 'M-20 0Q-18 -40 0 -42Q18 -40 20 0z', '#ffc21a') + C_(P, 0, 4, 6, '#a8683b'),
  footsticks: P => R_(P, -26, -14, 22, 14, SKIN, 7) + R_(P, 6, -14, 22, 14, SKIN, 7),
};
const leavesmall = P => E_(P, -18, -12, 20, 11, '#4cb866') + E_(P, 18, -14, 20, 11, '#3fa45a') + E_(P, 0, -22, 18, 11, '#5cc476');
const NOFLIP3 = ['signpost', 'testpaper', 'floorsign', 'battery', 'alarm', 'ruler', 'schoolsign'];
const addProps = o => Object.assign(PROPS, Object.fromEntries(Object.entries(o).map(([k, f]) => [k, (P, q) => at(q.x ?? 0, q.y ?? 0, q.size || 1, f(P, q.size || 1, q), q.facing === -1 && !NOFLIP3.includes(k) ? -1 : 1)])));
addProps(NEW3);
// backgrounds for Level 3
function bgTemple(P) { return R_(P, 0, 0, 800, 500, '#f3dfbf') + R_(P, 0, 400, 800, 100, '#b98a5e') + [90, 270, 530, 710].map(x => R_(P, x - 20, 40, 40, 370, '#c0392b')).join('') + R_(P, 0, 20, 800, 34, '#8a2f22') + R_(P, 0, 54, 800, 10, '#ffc21a') + [180, 620].map(x => lantern(P, { x, y: 62, size: .9 })).join(''); }
function bgFactory(P) { return R_(P, 0, 0, 800, 500, '#dfeaf3') + R_(P, 0, 400, 800, 100, '#aeb9c4') + R_(P, 60, 60, 150, 170, '#ff9ab0', 14) + R_(P, 330, 40, 150, 190, '#8fd3ff', 14) + R_(P, 600, 60, 150, 170, '#ffd34d', 14) + L_('M135 230V300M405 230V300M675 230V300', '#7d8b99', 22) + C_(P, 135, 130, 34, '#ffffff') + C_(P, 405, 120, 34, '#ffffff') + C_(P, 675, 130, 34, '#ffffff') + L_('M135 130l16 -18M405 120l-14 -20M675 130l20 8', '#e8503a', 6) + R_(P, 0, 300, 800, 26, '#5d6878', 8) + Array.from({ length: 13 }, (_, i) => candy(P, { x: 30 + i * 62, y: 288, size: 1.05, color: ['#ff6b8b', '#ffc21a', '#4cb866', '#8a4fd8', '#2f6fe4'][i % 5] })).join(''); }
function bgLake(P, spec) { const n = spec.weather === 'night'; return R_(P, 0, 0, 800, 500, n ? '#1c2350' : '#bfe4ff') + (n ? '<g fill="#fff"><circle cx="90" cy="60" r="2.5"/><circle cx="240" cy="110" r="2"/><circle cx="400" cy="50" r="2.5"/><circle cx="700" cy="40" r="2"/><circle cx="560" cy="130" r="2"/></g>' : C_(P, 700, 80, 38, '#ffc93a')) + S_(P, 'M0 240Q120 150 260 230Q420 130 560 226Q690 160 800 236V270H0z', n ? '#2d3a5e' : '#8fc7a0') + R_(P, 0, 250, 800, 180, n ? '#3b4c86' : '#5ab6e8') + L_('M60 300h90M300 330h110M560 296h90M640 372h100M120 380h90', '#ffffff', 5, 'opacity=".45"') + S_(P, 'M0 420Q400 390 800 424V500H0z', n ? '#3f5a4a' : '#7cc95a'); }
function bgOffice(P) { return R_(P, 0, 0, 800, 500, '#eef3f7') + R_(P, 0, 400, 800, 100, '#c9b79c') + R_(P, 60, 50, 680, 150, '#bfe4ff', 4) + L_('M230 50V200M400 50V200M570 50V200', '#ffffff', 8) + [110, 180, 280, 350, 470, 620, 690].map((x, i) => R_(P, x, 200 - 50 - (i * 29) % 70, 44, 50 + (i * 29) % 70, ['#9fb4c9', '#8aa3bb'][i % 2])).join('') + R_(P, 60, 196, 680, 10, '#d5dde6'); }
function bgCabin(P) { return R_(P, 0, 0, 800, 500, '#e8eef5') + S_(P, 'M0 0H800V60Q400 96 0 60z', '#cfd9e6') + R_(P, 0, 430, 800, 70, '#8a95a8') + [130, 330, 530, 730].map(x => R_(P, x - 44, 120, 88, 116, '#ffffff', 38) + R_(P, x - 33, 131, 66, 94, '#8fd3ff', 28) + E_(P, x + 6, 194, 22, 10, '#ffffff')).join(''); }
Object.assign(BACKGROUNDS, { temple: bgTemple, factory: bgFactory, lake: bgLake, office: bgOffice, cabin: bgCabin });

function mouth(mood, cx, cy, f) {
  const mx = cx + f * 4;
  if (mood === 'pout') return `<path d="M${mx - 8} ${cy + 4}q8 -7 16 0" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  if (mood === 'surprise') return `<ellipse cx="${mx}" cy="${cy + 2}" rx="5" ry="6.5" fill="${INK}"/>`;
  if (mood === 'grin') return `<path d="M${mx - 11} ${cy - 2}q11 14 22 0z" fill="${INK}"/><path d="M${mx - 6} ${cy + 4}q6 3 12 0" stroke="#ff7b7b" stroke-width="3" fill="none"/>`;
  if (mood === 'think') return `<path d="M${mx - 7} ${cy + 1}h14" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`;
  return `<path d="M${mx - 9} ${cy - 1}q9 9 18 0" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;   // happy
}
function eyes(mood, cx, cy, f) {
  const ex = cx + f * 4;
  if (mood === 'sleep') return `<path d="M${ex - 20} ${cy}q6 5 12 0M${ex + 8} ${cy}q6 5 12 0" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  if (mood === 'grin') return `<path d="M${ex - 20} ${cy + 1}q6 -7 12 0M${ex + 8} ${cy + 1}q6 -7 12 0" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  const brow = mood === 'pout' ? `<path d="M${ex - 22} ${cy - 12}l12 4M${ex + 22} ${cy - 12}l-12 4" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` : '';
  return brow + `<circle cx="${ex - 14}" cy="${cy}" r="4.6" fill="${INK}"/><circle cx="${ex + 14}" cy="${cy}" r="4.6" fill="${INK}"/>` +
    `<circle cx="${ex - 12.5}" cy="${cy - 1.6}" r="1.4" fill="#fff"/><circle cx="${ex + 15.5}" cy="${cy - 1.6}" r="1.4" fill="#fff"/>`;
}

function person(P, spec) {
  if (spec.lie) {                          // lying down: head at x, feet towards facing (y = the height of the back)
    const f = spec.facing >= 0 ? 1 : -1, { lie, ...o } = spec;
    return `<g transform="rotate(${-90 * f} ${spec.x} ${spec.y})">${person(P, { ...o, y: spec.y + (PEOPLE[o.who]?.adult ? 222 : 206) * (PEOPLE[o.who]?.h || 1) * KID * (o.size || 1), facing: f }).replace(/<ellipse[^>]*opacity=".12"\/>/, '')}</g>`;
  }
  if (spec.view === 'side') return personSide(P, spec);
  return personFront(P, spec);
}
// Side view (2026-12-23): the same people in profile, looking the way they face; for a line of people (eagle and chicks),
// walking, running. walk = legs apart. The near arm is drawn over the body, the far one behind it (a little darker).
function personSide(P, { who, x, y = GROUND, facing = 1, pose = 'idle', mood = 'happy', walk = false, size = 1 }) {
  const c = PEOPLE[who]; if (!c) return '';
  const as = c.as || who, Z = c.h * KID * size;
  const f = facing >= 0 ? 1 : -1, X = d => x + d * f;
  let s = `<ellipse cx="${x}" cy="${y + 2}" rx="${40 * Z}" ry="9" fill="${INK}" opacity=".12"/>`;
  s += `<g transform="translate(${x} ${y}) scale(${Z}) translate(${-x} ${-y})">`;
  const hy = c.adult ? y - 222 : y - 206, R = c.adult ? 38 : 44, shY = y - 160;
  const DARK = shade(SKIN, -0.12);
  // legs: from the hip to the foot; walking puts one forward and one back
  const legs = walk ? [[-20, shade(c.legs, -0.12)], [20, c.legs]] : [[-4, shade(c.legs, -0.12)], [6, c.legs]];
  for (const [dx, col] of legs) {
    s += P.limb(`M${X(0)} ${y - 80}L${X(dx)} ${y - 14}`, col, 14);
    if (c.sock) s += P.limb(`M${X(dx * 0.75)} ${y - 30}L${X(dx)} ${y - 14}`, c.sock, 14);
    s += P.shape('ellipse', `cx="${X(dx + 8)}" cy="${y - 8}" rx="15" ry="8"`, c.shoe);
  }
  // arms: pose angles as in front view, measured from the shoulder in the middle of the body
  const P0 = POSES[pose] || POSES.idle, forward = ['reach', 'hold', 'show', 'bai', 'spread', 'cheer', 'point'].includes(pose);
  const arm = (near) => {
    const [[ex, ey], [hx, hy2]] = near ? P0.front : forward ? P0.front.map(([a, b]) => [a - 8, b - 6]) : P0.back;
    const sx = X(near ? 4 : -2), col = near ? SKIN : DARK;
    return P.limb(`M${sx} ${shY}Q${sx + ex * f} ${shY + ey} ${sx + hx * f} ${shY + hy2}`, col, 13) + P.shape('circle', `cx="${sx + hx * f}" cy="${shY + hy2}" r="8"`, col);
  };
  s += arm(false);
  // body, narrower than from the front
  if (c.dress) {
    const hem = c.long ? y - 30 : y - 74, w = c.long ? 32 : 34;
    s += P.shape('path', `d="M${X(-20)} ${y - 170}H${X(20)}L${X(w)} ${hem}Q${X(0)} ${hem + 8} ${X(-w)} ${hem}Z"`, c.top);
  } else {
    s += P.shape('rect', `x="${x - 22}" y="${y - 112}" width="44" height="36" rx="8"`, c.bottom);
    s += P.shape('rect', `x="${x - 24}" y="${y - 172}" width="48" height="66" rx="18"`, c.top);
  }
  s += P.shape('rect', `x="${X(-2) - 8}" y="${hy + R - 8}" width="16" height="16" rx="5"`, SKIN);           // neck
  // hair behind the head
  if (as === 'mia') {
    s += P.shape('circle', `cx="${X(-38)}" cy="${hy - 30}" r="20"`, c.hair) + P.limb(`M${X(-52)} ${hy - 46}l${12 * f} 10`, c.tie, 6);
    s += P.shape('circle', `cx="${X(-4)}" cy="${hy - 4}" r="${R + 3}"`, c.hair);
  } else if (as === 'mom') {
    s += P.shape('circle', `cx="${X(-14)}" cy="${hy - R - 4}" r="16"`, c.hair);
    s += P.shape('path', `d="M${X(-R - 6)} ${hy + 46}V${hy - 6}A${R + 6} ${R + 6} 0 0 ${f > 0 ? 1 : 0} ${X(R - 4)} ${hy - 12}L${X(-4)} ${hy + 46}z"`, c.hair);
  } else if (as === 'teacher') {
    s += P.shape('path', `d="M${X(-R - 6)} ${hy + 26}V${hy - 6}A${R + 6} ${R + 6} 0 0 ${f > 0 ? 1 : 0} ${X(R - 2)} ${hy - 14}L${X(-2)} ${hy + 26}z"`, c.hair);
  } else {
    s += P.shape('circle', `cx="${X(-4)}" cy="${hy - 2}" r="${R + 2}"`, c.hair);
  }
  // face in profile: shifted forward, a small nose at the front
  s += P.shape('circle', `cx="${X(6)}" cy="${hy + 4}" r="${R - 2}"`, SKIN);
  s += P.shape('circle', `cx="${X(R + 2)}" cy="${hy + 12}" r="6"`, SKIN);
  // hair over the back and top of the face, cap for Leo
  if (as === 'leo') {
    s += P.shape('path', `d="M${X(-R - 4)} ${hy + 2}A${R + 4} ${R + 6} 0 0 ${f > 0 ? 1 : 0} ${X(R + 2)} ${hy - 6}z"`, c.cap);
    s += P.shape('path', `d="M${X(R - 8)} ${hy - 12}h${f * 40}a6 6 0 0 1 0 12h${-f * 40}z"`, c.brim);
    s += P.shape('circle', `cx="${X(-2)}" cy="${hy - R - 3}" r="5"`, c.brim);
  } else {
    const fr = as === 'dad' ? 6 : 10;                 // how far the hair comes down at the front
    s += P.shape('path', `d="M${X(-R)} ${hy + 14}C${X(-R - 2)} ${hy - 30} ${X(-10)} ${hy - R - 8} ${X(14)} ${hy - R + 2}C${X(30)} ${hy - R + 8} ${X(R - 2)} ${hy - 22} ${X(R - 4)} ${hy - fr}C${X(20)} ${hy - 16} ${X(0)} ${hy - 14} ${X(-6)} ${hy + 6}z"`, c.hair);
    if (as === 'mom') s += P.shape('circle', `cx="${X(-6)}" cy="${hy + 24}" r="4.5"`, c.ear);
  }
  // ear, cheek, one eye, mouth near the front
  s += P.shape('ellipse', `cx="${X(-6)}" cy="${hy + 10}" rx="7" ry="9"`, SKIN) + P.detail(`<path d="M${X(-8)} ${hy + 6}q${4 * f} 4 0 8" stroke="${shade(SKIN, -0.25)}" stroke-width="2" fill="none"/>`);
  s += P.detail(`<circle cx="${X(22)}" cy="${hy + 22}" r="7" fill="${CHEEK}" opacity=".55"/>`);
  const ex = X(26), ey = hy + 8;
  s += P.detail(mood === 'grin' ? `<path d="M${ex - 6} ${ey + 1}q6 -7 12 0" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`
    : (mood === 'pout' ? `<path d="M${ex - 8 * f} ${ey - 12}l${12 * f} 4" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` : '') +
      `<circle cx="${ex}" cy="${ey}" r="4.6" fill="${INK}"/><circle cx="${ex + 1.5 * f}" cy="${ey - 1.6}" r="1.4" fill="#fff"/>`);
  s += P.detail(`<g transform="translate(${X(28)} ${hy + 28}) scale(.75) translate(${-X(28)} ${-(hy + 28)})">${mouth(mood, X(24), hy + 28, f)}</g>`);
  if (c.glasses) s += P.detail(`<g fill="none" stroke="${INK}" stroke-width="2.6"><circle cx="${ex}" cy="${ey}" r="9"/><path d="M${ex - 9 * f} ${ey}H${X(-4)}"/></g>`);
  s += arm(true) + P.shape('circle', `cx="${X(2)}" cy="${shY}" r="12"`, c.top);    // near arm and its sleeve over the body
  return s + '</g>';
}
function personFront(P, { who, x, y = GROUND, facing = 1, pose = 'idle', mood = 'happy', dirty = false, size = 1 }) {
  const c = PEOPLE[who]; if (!c) return '';
  const as = c.as || who, Z = c.h * KID * size;
  const f = facing >= 0 ? 1 : -1;
  let s = '';
  // ground shadow
  s += `<ellipse cx="${x}" cy="${y + 2}" rx="${46 * Z}" ry="9" fill="${INK}" opacity=".12"/>`;
  s += `<g transform="translate(${x} ${y}) scale(${Z}) translate(${-x} ${-y})">`;
  const hy = c.adult ? y - 222 : y - 206;     // head centre
  const R = c.adult ? 38 : 44;
  // legs + shoes
  for (const dx of [-12, 12]) {
    s += P.shape('rect', `x="${x + dx - 7}" y="${y - 84}" width="14" height="74" rx="7"`, c.legs);
    if (c.sock) s += P.shape('rect', `x="${x + dx - 7}" y="${y - 30}" width="14" height="18" rx="4"`, c.sock);
    s += P.shape('ellipse', `cx="${x + dx + f * 4}" cy="${y - 8}" rx="14" ry="8"`, c.shoe);
  }
  const sh = { x: x, y: y - 160 };            // shoulder line
  const arm = (side) => {
    const [[ex, ey], [hx, hy2]] = POSES[pose]?.[side] || POSES.idle[side];
    const sx = x + (side === 'front' ? 24 : -24) * f;
    const d = `M${sx} ${sh.y}Q${sx + ex * f} ${sh.y + ey} ${sx + hx * f} ${sh.y + hy2}`;
    return P.limb(d, SKIN, 13) + P.shape('circle', `cx="${sx + hx * f}" cy="${sh.y + hy2}" r="8"`, SKIN) +
      (dirty ? P.detail(`<circle cx="${sx + hx * f - 3}" cy="${sh.y + hy2 - 2}" r="3.2" fill="#7a4b2a"/><circle cx="${sx + hx * f + 3}" cy="${sh.y + hy2 + 3}" r="2.6" fill="#7a4b2a"/>`) : '');
  };
  const over = POSES[pose]?.over;           // hands at the head: both arms are drawn after the face
  // back arm behind the body
  // people face the viewer, so the "back" arm is simply the other arm: both are drawn over the body (2026-12-10),
  // poses with a hand at the head draw both arms after the face
  // body
  if (c.dress) {
    const hem = c.long ? y - 30 : y - 74;
    s += P.shape('path', `d="M${x - 28} ${y - 170}H${x + 28}L${x + (c.long ? 40 : 44)} ${hem}Q${x} ${hem + 8} ${x - (c.long ? 40 : 44)} ${hem}Z"`, c.top);
    if (!c.long) s += P.detail(`<path d="M${x - 12} ${y - 170}l12 12 12-12" fill="#fff"/>`);
  } else {
    s += P.shape('rect', `x="${x - 32}" y="${y - 112}" width="64" height="36" rx="8"`, c.bottom);
    s += P.shape('rect', `x="${x - 32}" y="${y - 172}" width="64" height="66" rx="18"`, c.top);
    s += P.detail(`<path d="M${x - 10} ${y - 172}q10 10 20 0" stroke="${shade(c.top, -0.25)}" stroke-width="4" fill="none"/>`);
  }
  if (!over) s += arm('back') + arm('front');
  // sleeves
  for (const side of [-1, 1]) s += P.shape('circle', `cx="${x + side * 24}" cy="${sh.y}" r="12"`, c.top);
  // neck
  s += P.shape('rect', `x="${x - 8}" y="${hy + R - 8}" width="16" height="16" rx="5"`, SKIN);
  // hair behind
  if (as === 'mia') {
    s += P.shape('circle', `cx="${x - 40}" cy="${hy - 34}" r="20"`, c.hair) + P.shape('circle', `cx="${x + 40}" cy="${hy - 34}" r="20"`, c.hair);
    s += P.limb(`M${x - 50} ${hy - 50}l12 10`, c.tie, 6) + P.limb(`M${x + 50} ${hy - 50}l-12 10`, c.tie, 6);
    s += P.shape('circle', `cx="${x}" cy="${hy - 4}" r="${R + 3}"`, c.hair);
  } else if (as === 'teacher') {             // a short bob
    s += P.shape('path', `d="M${x - R - 6} ${hy + 26}V${hy - 6}a${R + 6} ${R + 6} 0 0 1 ${2 * R + 12} 0V${hy + 26}z"`, c.hair);
  } else if (as === 'mom') {
    s += P.shape('circle', `cx="${x}" cy="${hy - R - 6}" r="16"`, c.hair);
    s += P.shape('path', `d="M${x - R - 6} ${hy + 46}V${hy - 6}a${R + 6} ${R + 6} 0 0 1 ${2 * R + 12} 0V${hy + 46}z"`, c.hair);
  } else {
    s += P.shape('circle', `cx="${x}" cy="${hy - 2}" r="${R + 2}"`, c.hair);
  }
  if (as === 'mom') s += P.shape('rect', `x="${x - 8}" y="${y - 182}" width="16" height="18" rx="5"`, SKIN);
  // face
  s += P.shape('circle', `cx="${x}" cy="${hy + 4}" r="${R - 2}"`, SKIN);
  // front hair / cap
  if (as === 'mia') {
    s += P.shape('path', `d="M${x - R + 4} ${hy}c3-22 18-34 ${R - 4} -34s${R - 7} 12 ${R - 4} 34c-14-2-24-9-28-18-6 10-20 16-36 18z"`, c.hair);
  } else if (as === 'mom') {
    s += P.shape('path', `d="M${x - R + 2} ${hy + 2}c4-22 18-32 ${R} -32 18 0 30 8 ${R - 6} 26-14-1-28-6-36-14-5 9-14 16-${R - 18} 20z"`, c.hair);
    s += P.shape('circle', `cx="${x - R + 3}" cy="${hy + 22}" r="4.5"`, c.ear) + P.shape('circle', `cx="${x + R - 3}" cy="${hy + 22}" r="4.5"`, c.ear);
  } else if (as === 'teacher') {
    s += P.shape('path', `d="M${x - R + 2} ${hy + 4}c2-24 18-34 ${R} -34s${R - 4} 10 ${R - 2} 34c-12-10-24-14-${R - 2}-14s-${R - 14} 4-${R} 14z"`, c.hair);
  } else if (as === 'dad') {
    s += P.shape('path', `d="M${x - R + 1} ${hy - 2}c2-20 16-30 ${R - 1} -30s${R - 3} 10 ${R - 1} 30c-10-8-22-12-${R - 1}-12s-${R - 11} 4-${R - 1} 12z"`, c.hair);
  } else {
    s += P.shape('path', `d="M${x - R - 2} ${hy - 6}a${R + 2} ${R + 4} 0 0 1 ${2 * R + 4} 0z"`, c.cap);
    s += P.shape('path', `d="M${x + f * (R - 10)} ${hy - 10}h${f * 40}a6 6 0 0 1 0 12h${-f * 40}z"`, c.brim);
    s += P.shape('circle', `cx="${x}" cy="${hy - R - 1}" r="5"`, c.brim);
  }
  // features
  s += P.detail(`<circle cx="${x - 26 + f * 3}" cy="${hy + 20}" r="7" fill="${CHEEK}" opacity=".55"/><circle cx="${x + 26 + f * 3}" cy="${hy + 20}" r="7" fill="${CHEEK}" opacity=".55"/>`);
  s += P.detail(eyes(mood, x, hy + 8, f)) + P.detail(mouth(mood, x, hy + 26, f));
  if (over) s += arm('back') + arm('front');
  if (c.glasses) s += P.detail(`<g fill="none" stroke="${INK}" stroke-width="2.6"><circle cx="${x - 14 + f * 4}" cy="${hy + 8}" r="9"/><circle cx="${x + 14 + f * 4}" cy="${hy + 8}" r="9"/><path d="M${x - 5 + f * 4} ${hy + 8}h10"/></g>`);
  s += '</g>';
  return s;
}

export function renderScene(spec, style = 'flat') {
  const P = makePainter(style);
  const bg = (BACKGROUNDS[spec.bg] || bgPark)(P, spec);
  const props = (spec.props || []).map(p => (PROPS[p.type] || (() => ''))(P, p)).join('');
  const people = [...(spec.people || [])].sort((a, b) => (a.z ?? a.y ?? GROUND) - (b.z ?? b.y ?? GROUND)).map(p => person(P, p)).join('');
  const front = (spec.front || []).map(p => (PROPS[p.type] || (() => ''))(P, p)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" role="img" aria-label="${spec.alt || 'Lesson picture'}">` +
    `<defs>${P.defs()}</defs>${bg}${props}${people}${front}</svg>`;
}
// Small pictures for topic words (course/topics.json words[].pic): one thing on a soft round background, viewBox 200 x 200.
const WORD_PICS = {
  spring: P => lantern(P, { x: 62, y: 22, size: .95 }) + lantern(P, { x: 138, y: 40, size: .95 }),
  dumpling: P => dumpling(P, { x: 100, y: 138, size: 1.6 }),
  split: P => dumpling(P, { x: 100, y: 138, size: 1.6, open: true }),
  meat: P => meat(P, { x: 100, y: 146, size: 1.4 }),
  greet: P => `<g transform="translate(100 186) scale(.6) translate(-100 -186)">${person(P, { who: 'leo', x: 28, y: 186, facing: 1, pose: 'bai', mood: 'grin' })}${person(P, { who: 'mia', x: 172, y: 186, facing: -1, pose: 'bai', mood: 'grin' })}</g>`,
  redpacket: P => redpacket(P, { x: 100, y: 160, size: 1.75 }),
  nian: P => nian(P, { x: 92, y: 160, size: .72, scared: false }),
  red: P => P.shape('path', 'd="M40 118C30 70 70 42 104 48C150 38 176 76 162 112C166 150 120 160 98 150C66 164 42 146 40 118z"', '#e8302a') + P.detail('<path d="M66 84q16 -18 38 -16" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".55"/>'),
  firecracker: P => firecracker(P, { x: 100, y: 16, size: .95 }),
  game: P => dice(P, { x: 66, y: 110, size: 1.1 }) + gamepad(P, { x: 128, y: 112, size: .95 }),
  hideseek: P => `<g transform="translate(100 186) scale(.62) translate(-100 -186)">${person(P, { who: 'leo', x: 100, y: 186, facing: 1, pose: 'cover', mood: 'grin' })}</g>`,
  hide: P => `<g transform="translate(100 198) scale(.62) translate(-100 -186)">${person(P, { who: 'mia', x: 112, y: 186, facing: -1, pose: 'idle', mood: 'grin' })}</g>` + bush(P, { x: 100, y: 200, size: .9 }),
  eaglegame: P => eagle(P, { x: 64, y: 70, size: .5, facing: 1 }) + hen(P, { x: 108, y: 168, size: .62, facing: -1 }) + chick(P, { x: 148, y: 168, size: .7, facing: -1 }) + chick(P, { x: 174, y: 168, size: .6, facing: -1 }),
  eagle: P => eagle(P, { x: 100, y: 96, size: .82 }),
  hen: P => hen(P, { x: 92, y: 160, size: .95 }) + chick(P, { x: 150, y: 164, size: .8, facing: -1 }),
  videogame: P => `<g>${P.shape('rect', 'x="28" y="44" width="144" height="94" rx="8"', INK)}${gamescreen(P, 36, 52, 128, 78)}</g>` + gamepad(P, { x: 100, y: 160, size: .5 }),
  levels: P => [[30, 150, 1], [80, 120, 2], [130, 90, 3]].map(([x, y, n]) => P.shape('rect', `x="${x}" y="${y}" width="44" height="${190 - y}" rx="6"`, ['#7cc95a', '#3fa45a', '#17946a'][n - 1]) + P.detail(`<text x="${x + 22}" y="${y + 30}" text-anchor="middle" font-size="22" font-weight="800" fill="#fff" font-family="sans-serif">${n}</text>`)).join('') +
    P.detail('<path d="M156 90V40" stroke="#2b1b3d" stroke-width="4"/>') + P.shape('path', 'd="M158 40l26 10l-26 10z"', '#e8503a') + cat(P, { x: 52, y: 150, size: .42 }),
  controller: P => gamepad(P, { x: 100, y: 104, size: 1.45 }),
};
export function renderWordPic(name, style = 'flat') {
  if (!WORD_PICS[name]) return '';
  const P = makePainter(style), body = WORD_PICS[name](P);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" aria-hidden="true"><defs>${P.defs()}</defs><circle cx="100" cy="100" r="98" fill="#fff3dc"/>${body}</svg>`;
}
export const WORD_PIC_NAMES = Object.keys(WORD_PICS);
export const KIT = { people: Object.keys(PEOPLE), poses: Object.keys(POSES), moods: ['happy', 'grin', 'pout', 'surprise', 'think', 'sleep'], backgrounds: Object.keys(BACKGROUNDS), props: Object.keys(PROPS) };
