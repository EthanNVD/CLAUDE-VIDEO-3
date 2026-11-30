// animals.mjs - 2D cartoon animals for story3d, drawn in the cast's style (thick ink, flat colour with a soft light-left
// gradient, white dot-eyes). Each animal is a cast spec with its own card drawer (puppets.mjs customCard):
//   { name, label, card: { metrics: { px, headPx, hy }, svg(st, CARD) } }  on the 800 x 1500 card, ground at y = 1440.
// st: { pose: stand | walk0 | walk1 | run | eat | lie | sit | fly, dir: 1 | -1, blink: half | closed, view }
// Animals are drawn in side view (facing +x); dir -1 mirrors them. tools/compile.py copies this file into the cast package.
const INK = '#2a1a1f';
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (c, t, k) => { const a = hex(c), b = hex(t); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const tint = (c, k) => mix(c, '#ffffff', k), shade = (c, k) => mix(c, '#000000', 1 - k);
const f = v => (+v).toFixed(1);
let GID = 0;
const fill = (c, defs) => { const id = 'an' + (GID++); defs.push(`<linearGradient id="${id}" x1="0.1" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color="${tint(c, .28)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, .78)}"/></linearGradient>`); return `url(#${id})`; };
const P = (d, c, defs, sw = 11) => `<path d="${d}" fill="${c.startsWith('#') ? fill(c, defs) : c}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
const Pf = (d, c, sw = 11) => `<path d="${d}" fill="${c}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
const L = (d, sw = 8, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
const ell = (x, y, rx, ry) => `M${f(x - rx)},${f(y)} a${f(rx)},${f(ry)} 0 1,0 ${f(2 * rx)},0 a${f(rx)},${f(ry)} 0 1,0 ${f(-2 * rx)},0 Z`;
const eye = (x, y, r, st) => st.blink === 'closed' ? L(`M${f(x - r)},${f(y)} Q${f(x)},${f(y + r * .6)} ${f(x + r)},${f(y)}`, 6) : `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#ffffff" stroke="${INK}" stroke-width="6"/><circle cx="${f(x + r * .25)}" cy="${f(y + (st.blink === 'half' ? r * .3 : 0))}" r="${f(r * .45)}" fill="${INK}"/>`;
const rot = (svg, a, x, y) => a ? `<g transform="rotate(${f(a)} ${f(x)} ${f(y)})">${svg}</g>` : svg;
// a leg: from the hip (x, y0) to the ground, swung by `a` degrees, `w` thick, with a hoof / paw colour
const leg = (x, y0, y1, a, w, c, hoof, defs) => rot(P(`M${f(x - w / 2)},${f(y0)} L${f(x - w * .42)},${f(y1 - 18)} Q${f(x)},${f(y1 + 4)} ${f(x + w * .42)},${f(y1 - 18)} L${f(x + w / 2)},${f(y0)} Z`, c, defs, 9) + (hoof ? Pf(`M${f(x - w * .5)},${f(y1 - 22)} L${f(x + w * .5)},${f(y1 - 22)} L${f(x + w * .45)},${f(y1)} L${f(x - w * .45)},${f(y1)} Z`, hoof, 7) : ''), a, x, y0);
const swing = (pose, k) => pose === 'walk0' ? 14 * k : pose === 'walk1' ? -14 * k : pose === 'run' ? 30 * k : 0;
const wrap = (body, st) => `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1500" viewBox="0 0 800 1500">${(st.dir || 1) < 0 ? `<g transform="translate(800 0) scale(-1 1)">${body}</g>` : body}</svg>`;

// ================================================================ the animals (side view, facing right)
const ANIMALS = {
  horse: { label: 'Horse', height: 1.7, px: 790, headPx: 760, hy: 760, col: '#8a5a32', draw(st, c, defs) {
    const p = st.pose || 'stand', low = p === 'eat' ? 38 : 0, lie = p === 'lie', g = lie ? 210 : 0, mane = shade(c, .45);
    const legs = lie ? [P(`M200,${1300 + g / 4} q40,40 120,30 M480,${1300 + g / 4} q40,40 120,30`, c, defs, 9)] : [
      leg(255, 1090, 1440, swing(p, 1), 52, shade(c, .82), '#3a2a20', defs), leg(510, 1090, 1440, swing(p, -1), 52, shade(c, .82), '#3a2a20', defs),
      leg(200, 1080, 1440, swing(p, -1), 56, c, '#3a2a20', defs), leg(460, 1080, 1440, swing(p, 1), 56, c, '#3a2a20', defs)];
    const head = rot(P(`M560,980 L600,760 Q620,700 670,720 L740,830 Q750,870 710,880 L650,860 L640,1000 Z`, c, defs) + Pf('M600,770 Q590,700 640,690 L630,760 Z', mane, 8) + P('M612,700 l14,-40 l18,44 Z', c, defs, 8) + eye(655, 770, 14, st) + `<circle cx="728" cy="850" r="6" fill="${INK}"/>`, low, 600, 960);
    return [...(lie ? [] : legs.slice(0, 2)), `<g transform="translate(0 ${g})">` + L('M150,990 Q90,1060 110,1220', 26, mane) + L('M150,990 Q100,1060 120,1210', 14, shade(mane, .8)) + '</g>',
      P(ell(380, 1040 + g, 235, 125), c, defs), ...(lie ? legs : legs.slice(2)), `<g transform="translate(${lie ? -30 : 0} ${lie ? g - 40 : 0})">${head}</g>`].join(''); } },
  buffalo: { label: 'Water buffalo (trau)', height: 1.45, px: 590, headPx: 820, hy: 1010, col: '#4c4b52', draw(st, c, defs) {
    const p = st.pose || 'stand', low = p === 'eat' ? 30 : 0, lie = p === 'lie', g = lie ? 160 : 0;
    const legs = lie ? [] : [leg(270, 1180, 1440, swing(p, 1), 62, shade(c, .8), '#2a2a2a', defs), leg(520, 1180, 1440, swing(p, -1), 62, shade(c, .8), '#2a2a2a', defs),
      leg(210, 1170, 1440, swing(p, -1), 66, c, '#2a2a2a', defs), leg(470, 1170, 1440, swing(p, 1), 66, c, '#2a2a2a', defs)];
    // water buffalo horns: two wide crescents sweeping back over the neck
    const horns = Pf('M640,965 Q600,880 500,872 Q430,872 400,905 Q470,890 520,905 Q580,925 610,990 Z', '#d8cfb8', 8) + Pf('M660,960 Q650,890 590,860 Q540,840 500,850 Q560,870 600,900 Q630,930 640,975 Z', shade('#d8cfb8', .85), 7);
    const head = horns + P('M560,1040 Q600,940 680,950 L740,1030 Q760,1090 700,1110 L620,1110 Z', c, defs) + P('M600,975 l-30,-6 l14,30 Z', c, defs, 7)
      + eye(670, 1010, 13, st) + `<circle cx="735" cy="1080" r="6" fill="${INK}"/>`;
    return [...legs.slice(0, 2), `<g transform="translate(0 ${g})">` + L('M150,1080 Q120,1160 135,1260', 12, shade(c, .7)) + '</g>', P(`M120,${1250 + g} q15,40 30,0 Z`, shade(c, .6), defs, 6),
      P(ell(380, 1110 + g, 250, 150), c, defs), ...legs.slice(2), `<g transform="translate(${lie ? -20 : 0} ${lie ? g - 30 : 0})">${rot(head, low, 600, 1060)}</g>`].join(''); } },
  elephant: { label: 'Elephant (war elephant: war true)', height: 2.9, px: 760, headPx: 900, hy: 860, col: '#8a8e96', draw(st, c, defs, o) {
    const p = st.pose || 'stand', lie = p === 'lie', g = lie ? 180 : 0;
    const legs = lie ? [] : [leg(250, 1150, 1440, swing(p, .6), 92, shade(c, .85), '#d8d2c4', defs), leg(500, 1150, 1440, swing(p, -.6), 92, shade(c, .85), '#d8d2c4', defs),
      leg(190, 1140, 1440, swing(p, -.6), 98, c, '#d8d2c4', defs), leg(440, 1140, 1440, swing(p, .6), 98, c, '#d8d2c4', defs)];
    const trunkUp = p === 'run' || st.face === 'k:angry';
    const trunk = trunkUp ? P('M700,880 Q790,860 790,760 Q800,700 760,690 Q770,760 720,800 Z', c, defs, 10) : P('M690,900 Q760,960 750,1120 Q748,1250 700,1290 Q680,1240 710,1120 Q712,1000 650,960 Z', c, defs, 10);
    const howdah = o.war ? Pf('M230,720 L470,720 L460,800 L240,800 Z', '#b8262e', 9) + Pf('M250,720 L250,600 L450,600 L450,720', 'none', 8) + Pf('M230,600 Q350,520 470,600 Z', '#e8b830', 8) : '';
    return [...legs.slice(0, 2), P(ell(370, 980 + g, 270, 230), c, defs), ...legs.slice(2), L('M110,950 Q80,1040 100,1120', 10, shade(c, .7)),
      P(ell(620, 870 + g / 2, 135, 140), c, defs), trunk, Pf('M680,960 Q740,1010 760,980', '#f6f2e6', 9), P(ell(560, 880 + g / 2, 85, 120), shade(c, .9), defs, 9), eye(660, 840 + g / 2, 14, st), howdah].join(''); } },
  dog: { label: 'Dog', height: 0.6, px: 300, headPx: 330, hy: 1210, col: '#b8864a', draw(st, c, defs) {
    const p = st.pose || 'stand', sit = p === 'sit', lie = p === 'lie', low = p === 'eat' ? 30 : 0;
    const legs = lie ? [] : [leg(320, 1300, 1440, sit ? -60 : swing(p, 1.2), 24, shade(c, .82), null, defs), leg(460, 1300, 1440, swing(p, -1.2), 24, shade(c, .82), null, defs),
      leg(300, 1300, 1440, sit ? -70 : swing(p, -1.2), 26, c, null, defs), leg(440, 1300, 1440, swing(p, 1.2), 26, c, null, defs)];
    const body = sit ? P('M300,1380 Q280,1250 400,1240 Q470,1250 470,1320 L460,1400 Q380,1420 300,1380 Z', c, defs) : P(ell(380, 1290 + (lie ? 90 : 0), 125, 55), c, defs);
    const head = P(ell(505, 1200 + (lie ? 120 : 0), 58, 52), c, defs) + P(`M548,${1205 + (lie ? 120 : 0)} q40,4 44,24 q-20,16 -44,8 Z`, tint(c, .25), defs, 8) + `<circle cx="590" cy="${1226 + (lie ? 120 : 0)}" r="8" fill="${INK}"/>`
      + P(`M470,${1160 + (lie ? 120 : 0)} q-26,40 -6,86 q20,-26 28,-70 Z`, shade(c, .6), defs, 7) + eye(520, 1190 + (lie ? 120 : 0), 10, st);
    return [...legs.slice(0, 2), L(`M265,${1270 + (lie ? 90 : 0)} Q220,1210 240,1170`, 14, c), body, ...legs.slice(2), rot(head, low, 470, 1240)].join(''); } },
  chicken: { label: 'Chicken', height: 0.42, px: 260, headPx: 260, hy: 1240, col: '#f2eee4', draw(st, c, defs) {
    const p = st.pose || 'stand', low = p === 'eat' ? 55 : 0, step = p === 'walk0' ? 10 : p === 'walk1' ? -10 : 0;
    return [L(`M390,1390 L${f(380 + step)},1440 M${f(368 + step)},1440 l24,0`, 7, '#e8a23a'), L(`M420,1390 L${f(430 - step)},1440 M${f(418 - step)},1440 l24,0`, 7, '#e8a23a'),
      P('M300,1310 Q270,1240 310,1220 Q330,1280 350,1300 Z', shade(c, .85), defs, 8), P(ell(400, 1340, 80, 64), c, defs), P('M360,1330 Q400,1390 450,1340', 'none', defs, 6),
      rot(P(ell(460, 1255, 36, 38), c, defs) + Pf('M440,1215 q10,-30 22,-6 q10,-26 22,0 q14,-18 16,12 Z', '#d83a2a', 6) + Pf('M494,1255 l30,8 l-30,10 Z', '#e8a23a', 6) + Pf('M470,1285 q8,24 -8,26 q-6,-14 8,-26 Z', '#d83a2a', 5) + eye(468, 1248, 8, st), low, 440, 1300)].join(''); } },
  pigeon: { label: 'Pigeon (carrier pigeon)', height: 0.32, px: 190, headPx: 220, hy: 1300, col: '#8a8f9a', draw(st, c, defs) {
    const fly = st.pose === 'fly', y = fly ? -120 : 0;
    const wing = fly ? P(`M380,${1330 + y} Q330,${1180 + y} 250,${1150 + y} Q330,${1260 + y} 360,${1350 + y} Z`, shade(c, .85), defs, 8) + P(`M410,${1330 + y} Q470,${1170 + y} 560,${1160 + y} Q480,${1270 + y} 430,${1350 + y} Z`, shade(c, .85), defs, 8) : P(`M350,${1350 + y} Q420,${1330 + y} 450,${1370 + y} Q400,${1395 + y} 350,${1380 + y} Z`, shade(c, .8), defs, 8);
    return [...(fly ? [] : [L('M395,1395 L392,1440 M410,1395 L414,1440', 6, '#d8584a')]), P(`M320,${1370 + y} l-40,-6 l10,30 Z`, shade(c, .6), defs, 6), P(ell(400, 1365 + y, 64, 40), c, defs), wing,
      P(ell(455, 1310 + y, 26, 26), c, defs), Pf(`M478,${1312 + y} l20,6 l-20,6 Z`, '#3a3a3a', 5), Pf(`M440,${1330 + y} q18,10 30,0`, 'none', 6), eye(460, 1305 + y, 7, st)].join(''); } },
  pig: { label: 'Pig', height: 0.75, px: 260, headPx: 360, hy: 1280, col: '#e8a6a6', draw(st, c, defs) {
    const p = st.pose || 'stand', low = p === 'eat' ? 25 : 0;
    const legs = p === 'lie' ? [] : [leg(330, 1350, 1440, swing(p, 1), 30, shade(c, .85), '#8a5a5a', defs), leg(470, 1350, 1440, swing(p, -1), 30, shade(c, .85), '#8a5a5a', defs),
      leg(310, 1350, 1440, swing(p, -1), 32, c, '#8a5a5a', defs), leg(450, 1350, 1440, swing(p, 1), 32, c, '#8a5a5a', defs)];
    const head = P(ell(535, 1280, 62, 56), c, defs) + P(ell(592, 1290, 20, 24), shade(c, .85), defs, 7) + `<circle cx="588" cy="1285" r="4" fill="${INK}"/><circle cx="598" cy="1296" r="4" fill="${INK}"/>` + P('M510,1232 l10,-40 l26,34 Z', c, defs, 7) + eye(545, 1268, 10, st);
    return [...legs.slice(0, 2), L('M262,1290 q-30,-10 -20,-30 q20,-6 10,20', 6, shade(c, .7)), P(ell(400, 1300 + (p === 'lie' ? 60 : 0), 140, 85), c, defs), ...legs.slice(2), rot(head, low, 500, 1300)].join(''); } },
};

export const ANIMAL_KINDS = Object.keys(ANIMALS);
export const ANIMAL_POSES = ['stand', 'walk0', 'walk1', 'run', 'eat', 'lie', 'sit', 'fly'];
// a cast spec for the cast sheet: animal('buffalo', 'buff1', { color: '#3f3e44', war: true })
export function animal(kind, name, opts = {}) {
  const A = ANIMALS[kind] || ANIMALS.dog, c = opts.color || A.col;
  return { name, label: A.label, card: { metrics: { px: A.px, headPx: A.headPx, hy: A.hy },
    svg: (st) => { const defs = []; const body = A.draw(st || {}, c, defs, opts); return wrap(`<defs>${defs.join('')}</defs>` + body, st || {}); } } };
}
