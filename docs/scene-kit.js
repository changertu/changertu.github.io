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
  sum: () => '<text text-anchor="middle" y="9" font-size="26" font-weight="700" fill="#2b1b3d" font-family="sans-serif">? + ? =</text>',
  clock: P => C_(P, 0, 0, 44, '#ffffff') + '<circle r="44" fill="none" stroke="#2f6fe4" stroke-width="8"/>' + L_('M0 0V-30', INK, 5) + L_('M0 0L20 12', '#e8503a', 6),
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
  const people = [...(spec.people || [])].sort((a, b) => (a.y || GROUND) - (b.y || GROUND)).map(p => person(P, p)).join('');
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
