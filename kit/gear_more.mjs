// gear_more.mjs - extra hats and helmets for story3d (Vietnam, Asia, the armies of the world wars), in the character
// kit's own drawing grammar (one bold shape that hugs the head, thick ink, flat colour + bevel, one or two telling details).
// tools/compile.py copies this file into each project's cast package next to the kit modules; story_cast.mjs imports it.
// A hat is PP => [svg]; PP = { view: front|side|back (side faces +x), brimY, crownY, widthAt(y), wearCol }.
// Badges are plain discs: no real national or political emblem is drawn.
import { INK, shade, tint, brush } from './char2d.mjs';

const f = v => (+v).toFixed(1);
let GID = 0;
const HAT_INK = 1.25;
const vol = c => { if (!/^#[0-9a-fA-F]{6}$/.test(c)) return ['', c]; const id = 'gm' + (GID++); return [`<defs><linearGradient id="${id}" x1="0.15" y1="0" x2="0.8" y2="1"><stop offset="0" stop-color="${tint(c, .34)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, .74)}"/></linearGradient></defs>`, `url(#${id})`]; };
const P = (d, fill, sw = 7) => { const [df, fl] = vol(fill); if (!/^#[0-9a-fA-F]{6}$/.test(fill)) return df + `<path d="${d}" fill="${fl}" stroke="${INK}" stroke-width="${f(sw * HAT_INK)}" stroke-linejoin="round"/>`;
  const id = 'gc' + (GID++), k = sw < 5 ? .55 : 1;
  return df + `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="${fl}"/>`
    + `<g clip-path="url(#${id})"><path d="${d}" fill="none" stroke="${tint(fill, .62)}" stroke-opacity=".75" stroke-width="${f(12 * k)}" transform="translate(${f(5 * k)} ${f(7 * k)})"/>`
    + `<path d="${d}" fill="none" stroke="${shade(fill, .55)}" stroke-opacity=".55" stroke-width="${f(16 * k)}" transform="translate(${f(-6 * k)} ${f(-9 * k)})"/></g>`
    + `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(sw * HAT_INK)}" stroke-linejoin="round" stroke-linecap="round"/>`; };
const L = (d, sw = 3.4, col = INK, op = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` stroke-opacity="${op}"` : ''}/>`;
const ring = (x, y, r, fill, sw = 5) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" stroke="${INK}" stroke-width="${f(sw * HAT_INK)}"/>`;
const dot = (x, y, r, fill) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}"/>`;
const shine = (x0, y0, qx, qy, x1, y1, w = 6, col = '#ffffff') => brush(x0, y0, qx, qy, x1, y1, w, { col, tip: .15 });
const G = (PP, dy = 0, dw = 6, h = 44) => ({ v: PP.view, y: PP.brimY + dy, w: PP.widthAt(PP.brimY + dy) + Math.min(dw, 2), top: PP.crownY - h });
const dome = (w, y, top) => `M${f(-w)},${f(y)} C${f(-w)},${f(top - (y - top) * .32)} ${f(w)},${f(top - (y - top) * .32)} ${f(w)},${f(y)} Q0,${f(y + 10)} ${f(-w)},${f(y)} Z`;
const cyl = (w, y, top, k = .92) => `M${f(-w)},${f(y)} L${f(-w * k)},${f(top)} Q0,${f(top - 8)} ${f(w * k)},${f(top)} L${f(w)},${f(y)} Q0,${f(y + 10)} ${f(-w)},${f(y)} Z`;
const brimAround = (w, y, b, c, { sag = 22, rise = 16, up = 0, sw = 6 } = {}) => P(`M${f(-w - b)},${f(y + 6 - up)} Q${f(-w * .5)},${f(y + sag + 8)} 0,${f(y + sag)} Q${f(w * .5)},${f(y + sag + 8)} ${f(w + b)},${f(y + 6 - up)} Q0,${f(y - rise)} ${f(-w - b)},${f(y + 6 - up)} Z`, c, sw);
const band = (w, y, h, c, sw = 4.5) => P(`M${f(-w)},${f(y - h)} Q0,${f(y - h + 9)} ${f(w)},${f(y - h)} L${f(w)},${f(y)} Q0,${f(y + 10)} ${f(-w)},${f(y)} Z`, c, sw);
const peak = (view, w, y, len, c, sw = 5.5) => view === 'back' ? [] : view === 'side' ? [P(`M${f(w - 14)},${f(y - 12)} L${f(w + len)},${f(y - 2)} Q${f(w + len + 4)},${f(y + 8)} ${f(w + len - 6)},${f(y + 10)} L${f(w - 14)},${f(y + 4)} Z`, c, sw)] : [P(`M${f(-w + 4)},${f(y - 4)} Q0,${f(y + len * 1.25)} ${f(w - 4)},${f(y - 4)} Q0,${f(y + 6)} ${f(-w + 4)},${f(y - 4)} Z`, c, sw)];
const strap = (v, w, y, col = '#4a3424') => v === 'front' ? [L(`M${f(-w + 8)},${f(y + 10)} Q${f(-w + 14)},90 -30,112 M${f(w - 8)},${f(y + 10)} Q${f(w - 14)},90 30,112`, 5, col)] : v === 'side' ? [L(`M10,${f(y + 12)} Q24,80 40,104`, 5, col)] : [];
const sh = (w, y, top, c) => shine(-w * .7, y - 20, -w * .72, top + 10, -w * .3, top - 12, 6, tint(c, .45));

export const MORE_HELMETS = {};
const helmet = (key, label, era, fn) => { MORE_HELMETS[key] = Object.assign(fn, { label, era }); };
export const MORE_HATS = {};
const hat = (key, label, era, fn) => { MORE_HATS[key] = Object.assign(fn, { label, era }); };

// ================================================================ army helmets
helmet('stahlhelm', 'German steel helmet (M35)', 'WW2 Germany (also WW1 M16)', PP => { const { v, y, w, top } = G(PP, 6, 8, 50), c = PP.wearCol || '#5c6352';
  const back = v === 'side' ? -1 : 0, fx = v === 'side' ? 8 : 20;
  const d = v === 'side'
    ? `M${f(-w - 26)},${f(y + 50)} Q${f(-w - 12)},${f(y + 30)} ${f(-w - 8)},${f(y + 6)} C${f(-w - 6)},${f(top - (y - top) * .34)} ${f(w + 4)},${f(top - (y - top) * .34)} ${f(w + 8)},${f(y + 4)} L${f(w + 26)},${f(y + 12)} Q${f(w + 10)},${f(y + 18)} ${f(w - 4)},${f(y + 20)} Q${f(-w * .4)},${f(y + 24)} ${f(-w + 2)},${f(y + 38)} Z`
    : `M${f(-w - fx)},${f(y + 46)} Q${f(-w - 8)},${f(y + 30)} ${f(-w - 6)},${f(y + 8)} C${f(-w - 4)},${f(top - (y - top) * .34)} ${f(w + 4)},${f(top - (y - top) * .34)} ${f(w + 6)},${f(y + 8)} Q${f(w + 8)},${f(y + 30)} ${f(w + fx)},${f(y + 46)} Q${f(w + 4)},${f(y + 38)} ${f(w - 8)},${f(y + 22)} Q0,${f(y + 12)} ${f(-w + 8)},${f(y + 22)} Q${f(-w - 4)},${f(y + 38)} ${f(-w - fx)},${f(y + 46)} Z`;
  return [P(d, c, 8), L(`M${f(-w - 2)},${f(y + 10)} Q0,${f(y + 2)} ${f(w + 2)},${f(y + 10)}`, 3, shade(c, .66), .9), sh(w, y, top, c), ...strap(v, w, y + 14), ...(back ? [] : [])]; });
helmet('brodie', 'British steel helmet (Brodie)', 'WW1 / WW2 Britain and Commonwealth', PP => { const { v, y, w, top } = G(PP, -2, 6, 22), c = PP.wearCol || '#6b6440';
  return [brimAround(w, y, v === 'side' ? 40 : 46, c, { sag: 12, rise: 8, sw: 7 }), P(dome(w * .92, y, top), c, 7.5), L(`M${f(-w - 38)},${f(y + 10)} Q0,${f(y + 26)} ${f(w + 38)},${f(y + 10)}`, 2.6, shade(c, .66), .8), sh(w * .9, y, top, c), ...strap(v, w, y + 8)]; });
helmet('m1', 'US steel helmet (M1)', 'WW2, Korea, Vietnam: United States', PP => { const { v, y, w, top } = G(PP, 10, 10, 52), c = PP.wearCol || '#4f5638';
  const d = `M${f(-w - 10)},${f(y + 16)} C${f(-w - 8)},${f(top - (y - top) * .36)} ${f(w + 8)},${f(top - (y - top) * .36)} ${f(w + 10)},${f(y + 16)} Q${f(w + 16)},${f(y + 22)} ${f(w + 6)},${f(y + 24)} Q0,${f(y + 20)} ${f(-w - 6)},${f(y + 24)} Q${f(-w - 16)},${f(y + 22)} ${f(-w - 10)},${f(y + 16)} Z`;
  const net = PP.net === false ? [] : [-.6, -.2, .2, .6].map(u => L(`M${f(u * w)},${f(top - 4)} Q${f(u * w * 1.1)},${f((y + top) / 2)} ${f(u * w * 1.2)},${f(y + 14)}`, 1.8, shade(c, .55), .6));
  return [P(d, c, 8), ...net, L(`M${f(-w - 6)},${f(y + 16)} Q0,${f(y + 10)} ${f(w + 6)},${f(y + 16)}`, 3, shade(c, .62), .9), sh(w, y, top, c), ...strap(v, w, y + 18, '#5a5030')]; });
helmet('ssh40', 'Soviet steel helmet (SSh-40)', 'WW2 Soviet Union', PP => { const { v, y, w, top } = G(PP, 8, 8, 50), c = PP.wearCol || '#4b5a3a';
  const d = `M${f(-w - 8)},${f(y + 14)} C${f(-w - 6)},${f(top - (y - top) * .34)} ${f(w + 6)},${f(top - (y - top) * .34)} ${f(w + 8)},${f(y + 14)} L${f(w + 14)},${f(y + 20)} Q0,${f(y + 18)} ${f(-w - 14)},${f(y + 20)} Z`;
  return [P(d, c, 8), L(`M${f(-w - 4)},${f(y + 12)} Q0,${f(y + 4)} ${f(w + 4)},${f(y + 12)}`, 3, shade(c, .62), .9), sh(w, y, top, c), ...strap(v, w, y + 16)]; });
helmet('type90', 'Japanese army helmet (Type 90)', 'WW2 Japan', PP => { const { v, y, w, top } = G(PP, 8, 8, 48), c = PP.wearCol || '#6a6a46';
  const d = `M${f(-w - 8)},${f(y + 12)} C${f(-w - 6)},${f(top - (y - top) * .3)} ${f(w + 6)},${f(top - (y - top) * .3)} ${f(w + 8)},${f(y + 12)} Q${f(w + 12)},${f(y + 18)} ${f(w + 2)},${f(y + 18)} Q0,${f(y + 14)} ${f(-w - 2)},${f(y + 18)} Q${f(-w - 12)},${f(y + 18)} ${f(-w - 8)},${f(y + 12)} Z`;
  return [P(d, c, 8), ...(v === 'back' ? [] : [ring(v === 'side' ? w * .6 : 0, y - 30, 9, '#c9a64a', 3)]), sh(w, y, top, c), ...strap(v, w, y + 14)]; });
helmet('adrian', 'French helmet (Adrian M15)', 'WW1 / 1930s France, colonial troops', PP => { const { v, y, w, top } = G(PP, 4, 6, 46), c = PP.wearCol || '#7a8aa8';
  const brim = v === 'side' ? P(`M${f(-w - 30)},${f(y + 14)} Q0,${f(y + 2)} ${f(w + 34)},${f(y + 10)} Q${f(w + 30)},${f(y + 22)} ${f(w)},${f(y + 18)} Q0,${f(y + 14)} ${f(-w)},${f(y + 20)} Q${f(-w - 26)},${f(y + 24)} ${f(-w - 30)},${f(y + 14)} Z`, c, 6)
    : brimAround(w, y, 20, c, { sag: 18, rise: 6, sw: 6 });
  const crest = P(`M${f(-w * .5)},${f(top + 10)} Q0,${f(top - 34)} ${f(w * .5)},${f(top + 10)} Q0,${f(top - 6)} ${f(-w * .5)},${f(top + 10)} Z`, shade(c, .9), 5);
  return [brim, P(dome(w * .96, y, top), c, 7.5), crest, ...(v === 'back' ? [] : [ring(v === 'side' ? w * .55 : 0, y - 22, 9, '#c9a64a', 3)]), sh(w, y, top, c)]; });
helmet('tranHelmet', 'Ly-Tran general helmet', 'Dai Viet 1000-1400: generals, royal guard', PP => { const { v, y, w, top } = G(PP, 6, 8, 70), c = PP.wearCol || '#b8862a';
  const cone = `M${f(-w - 6)},${f(y + 10)} Q${f(-w * .5)},${f(top + 20)} 0,${f(top - 6)} Q${f(w * .5)},${f(top + 20)} ${f(w + 6)},${f(y + 10)} Q0,${f(y + 20)} ${f(-w - 6)},${f(y + 10)} Z`;
  const flaps = v === 'back' ? [] : [P(`M${f(-w - 4)},${f(y + 6)} L${f(-w - 16)},${f(y + 60)} L${f(-w + 14)},${f(y + 54)} L${f(-w + 10)},${f(y + 14)} Z`, shade(c, .85), 5), P(`M${f(w + 4)},${f(y + 6)} L${f(w + 16)},${f(y + 60)} L${f(w - 14)},${f(y + 54)} L${f(w - 10)},${f(y + 14)} Z`, shade(c, .85), 5)];
  return [...flaps, P(cone, c, 7.5), L(`M0,${f(top - 6)} L0,${f(top - 40)}`, 6, INK), P(`M0,${f(top - 40)} q-14,-26 0,-40 q14,14 0,40 Z`, '#c23d33', 4), band(w + 6, y + 14, 14, shade(c, .8)), sh(w, y, top, c)]; });

// ================================================================ Vietnamese and Asian headwear
hat('nonQuaiThao', 'Non quai thao (flat palm hat)', 'Northern Vietnam: women, festivals, quan ho singers', PP => { const { v, y, w, top } = G(PP, -10, 6, 4), c = PP.wearCol || '#e8d6a0';
  const R = w + 78, d = v === 'side' ? `M${f(-R * .7)},${f(y + 2)} L${f(R * .8)},${f(y - 6)} L${f(R * .8)},${f(y + 8)} L${f(-R * .7)},${f(y + 16)} Z` : `M${f(-R)},${f(y + 8)} Q0,${f(y - 18)} ${f(R)},${f(y + 8)} Q0,${f(y + 30)} ${f(-R)},${f(y + 8)} Z`;
  const fr = v === 'side' ? [] : [-1, 1].flatMap(s => [0, 1, 2].map(k => L(`M${f(s * (R - 8 - k * 7))},${f(y + 12)} L${f(s * (R - 8 - k * 7))},${f(y + 44 + k * 3)}`, 3, '#2a2630'))).concat([-1, 1].map(s => dot(s * (R - 15), y + 48, 5, '#2a2630')));
  return [P(d, c, 6), L(`M${f(-R * .6)},${f(y + 4)} Q0,${f(y - 8)} ${f(R * .6)},${f(y + 4)}`, 2.4, shade(c, .7), .8), ...fr, ...(v === 'front' ? [L(`M${f(-w * .9)},${f(y + 14)} Q-30,104 0,116 Q30,104 ${f(w * .9)},${f(y + 14)}`, 4, '#2a2630')] : [])]; });
hat('khanXep', 'Khan xep (wrapped turban)', 'Vietnam 1850-1950: gentlemen, officials, scholars', PP => { const { v, y, w, top } = G(PP, 2, 6, 14), c = PP.wearCol || '#2a2630';
  const o = [P(cyl(w + 4, y, top, .96), c, 7)];
  for (let k = 1; k < 5; k++) { const yy = y - k * (y - top) / 5; o.push(L(`M${f(-w)},${f(yy + 4)} Q0,${f(yy + 12)} ${f(w)},${f(yy + 4)}`, 2.6, tint(c, .4), .85)); }
  if (v === 'front') o.push(L(`M${f(-w * .55)},${f(y + 2)} L0,${f(top + 10)} L${f(w * .55)},${f(y + 2)}`, 3.2, tint(c, .5)));
  return o; });
hat('khanDong', 'Khan dong (ceremonial turban)', 'Vietnam: ao dai khan dong, weddings, rites', PP => { const { v, y, w, top } = G(PP, 0, 6, 24), c = PP.wearCol || '#27365e';
  const o = [P(cyl(w + 8, y, top, 1.0), c, 7)];
  for (let k = 0; k < 6; k++) { const yy = y - 6 - k * (y - top - 6) / 6; o.push(L(`M${f(-w - 6)},${f(yy)} Q0,${f(yy + 10)} ${f(w + 6)},${f(yy)}`, 2.8, k % 2 ? tint(c, .35) : shade(c, .7), .9)); }
  if (v === 'front') o.push(L(`M${f(-w * .6)},${f(y)} L0,${f(top + 6)} L${f(w * .6)},${f(y)}`, 3.4, '#e8b830', .9));
  return o; });
hat('muCanhChuon', 'Mu canh chuon (mandarin winged cap)', 'Vietnam (Le-Nguyen): mandarins at court', PP => { const { v, y, w, top } = G(PP, 0, 6, 46), c = PP.wearCol || '#2a2630';
  const wings = v === 'side' ? [P(`M${f(-w + 6)},${f(y - 36)} L${f(-w - 40)},${f(y - 44)} L${f(-w - 40)},${f(y - 24)} L${f(-w + 6)},${f(y - 22)} Z`, c, 5)]
    : v === 'back' ? [] : [-1, 1].map(s => P(`M${f(s * w * .7)},${f(y - 40)} Q${f(s * (w + 50))},${f(y - 58)} ${f(s * (w + 78))},${f(y - 36)} Q${f(s * (w + 50))},${f(y - 28)} ${f(s * w * .7)},${f(y - 24)} Z`, c, 5));
  return [...wings, P(cyl(w, y, top, .9), c, 7), band(w, y, 16, '#e8b830'), L(`M${f(-w * .9)},${f(top + 8)} Q0,${f(top)} ${f(w * .9)},${f(top + 8)}`, 3, '#e8b830')]; });
hat('muTaiBeo', 'Mu tai beo (soft jungle hat)', 'Vietnam war soldiers, jungle troops 1950-1975', PP => { const { v, y, w, top } = G(PP, -2, 6, 28), c = PP.wearCol || '#5d6340';
  return [brimAround(w, y, 30, c, { sag: 26, rise: 10 }), P(dome(w * .94, y, top), c, 7), band(w * .94, y, 12, shade(c, .8)), L(`M${f(-w - 24)},${f(y + 16)} Q0,${f(y + 38)} ${f(w + 24)},${f(y + 16)}`, 2.2, shade(c, .62), .8)]; });
hat('muCoi', 'Mu coi (green pith helmet)', 'Vietnam 1950-1990: soldiers, cadres, workers', PP => { const { v, y, w, top } = G(PP, 0, 2, 50), c = PP.wearCol || '#5f6b3a';
  return [brimAround(w, y, v === 'side' ? 30 : 24, c, { sag: 20, rise: 4 }), P(dome(w, y, top), c, 7), band(w, y, 12, shade(c, .8)), ...(v === 'back' ? [] : [ring(v === 'side' ? w * .55 : 0, y - 30, 11, '#e8b830', 3.5)]), L(`M0,${f(top - 10)} L0,${f(y - 18)}`, 2.6, shade(c, .72)), sh(w, y, top, c)]; });
hat('khanRan', 'Khan ran (checked scarf on the head)', 'Southern Vietnam: farmers, boatmen, guerrillas', PP => { const { v, y, w, top } = G(PP, 4, 6, 6), c = PP.wearCol || '#f2f2ee';
  const o = [P(cyl(w + 4, y, top + 18, .97), c, 6)];
  for (let k = -3; k <= 3; k++) o.push(L(`M${f(k * w * .28)},${f(top + 22)} L${f(k * w * .3)},${f(y + 2)}`, 5, '#2a2630', .85));
  o.push(L(`M${f(-w)},${f((y + top) / 2 + 10)} Q0,${f((y + top) / 2 + 18)} ${f(w)},${f((y + top) / 2 + 10)}`, 5, '#2a2630', .85));
  if (v !== 'back') o.push(P(`M${f(w * .8)},${f(y - 12)} q24,-10 36,6 q-18,8 -36,12 Z`, c, 4), P(`M${f(w * .8)},${f(y - 6)} q22,14 20,34 q-14,-10 -20,-30 Z`, c, 4));
  return o; });
hat('fieldCap', 'Side cap (field / garrison cap)', '1930s-1960s soldiers of most armies', PP => { const { v, y, w, top } = G(PP, -12, 2, 4), c = PP.wearCol || '#5c6352';
  const d = v === 'side' ? `M${f(-w - 6)},${f(y + 4)} Q${f(-w * .4)},${f(top - 10)} ${f(w + 6)},${f(y - 18)} L${f(w + 4)},${f(y + 2)} Z` : `M${f(-w * .8)},${f(y + 6)} Q0,${f(top - 18)} ${f(w * .8)},${f(y + 6)} Q0,${f(y + 12)} ${f(-w * .8)},${f(y + 6)} Z`;
  return [P(d, c, 6.5), L(`M${f(-w * .7)},${f(y)} Q0,${f(y - 10)} ${f(w * .7)},${f(y)}`, 2.6, shade(c, .65), .8), ...(v === 'back' ? [] : [dot(v === 'side' ? w * .3 : 0, y - 12, 5, '#c9a64a')])]; });
hat('japCap', 'Japanese field cap with neck flaps', 'WW2 Japan (tropics, Indochina, Burma)', PP => { const { v, y, w, top } = G(PP, 0, 2, 32), c = PP.wearCol || '#8a7a3a';
  const flaps = v === 'front' ? [-1, 1].map(s => P(`M${f(s * w)},${f(y - 6)} L${f(s * (w + 10))},${f(y + 56)} L${f(s * (w - 18))},${f(y + 50)} L${f(s * (w - 14))},${f(y)} Z`, tint(c, .25), 4)) : v === 'side' ? [P(`M${f(-w + 8)},${f(y - 6)} L${f(-w - 14)},${f(y + 60)} L${f(w * .1)},${f(y + 54)} L${f(w * .2)},${f(y + 2)} Z`, tint(c, .25), 4)] : [P(`M${f(-w)},${f(y - 6)} L${f(-w - 8)},${f(y + 60)} L${f(w + 8)},${f(y + 60)} L${f(w)},${f(y - 6)} Z`, tint(c, .25), 4)];
  return [...flaps, P(cyl(w, y, top, .9), c, 7), band(w, y, 12, shade(c, .8)), ...(v === 'back' ? [] : [dot(v === 'side' ? w * .55 : 0, y - 24, 6, '#c9a64a')]), ...peak(v, w, y, 26, shade(c, .85))]; });
hat('officerCap', 'Officer peaked cap', '1910s-1950s officers of most armies, police', PP => { const { v, y, w, top } = G(PP, 0, 2, 40), c = PP.wearCol || '#5c6352';
  const crown = v === 'side' ? `M${f(-w - 4)},${f(y)} L${f(-w - 2)},${f(top + 6)} Q${f(w * .2)},${f(top - 18)} ${f(w + 16)},${f(top - 4)} L${f(w)},${f(y)} Z` : `M${f(-w)},${f(y)} L${f(-w - 18)},${f(top + 6)} Q0,${f(top - 26)} ${f(w + 18)},${f(top + 6)} L${f(w)},${f(y)} Q0,${f(y + 10)} ${f(-w)},${f(y)} Z`;
  return [P(crown, c, 7), band(w, y, 14, shade(c, .55)), ...(v === 'back' ? [] : [ring(v === 'side' ? w * .6 : 0, y - 26, 8, '#c9a64a', 3), L(`M${f(-w * .6)},${f(y - 2)} Q0,${f(y + 4)} ${f(w * .6)},${f(y - 2)}`, 3, '#c9a64a')]), ...peak(v, w, y, 34, '#2a2630')]; });

export const MORE_KEYS = { hats: Object.keys(MORE_HATS), helmets: Object.keys(MORE_HELMETS) };
