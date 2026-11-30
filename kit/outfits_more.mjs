// outfits_more.mjs - extra outfits for story3d (Vietnam, the Vietnam war, the armies of WW2), written as recipes for the
// character kit's outfit library (outfit_lib.mjs O(key, label, group, gender, [a main, b second, c accent], parts, extra)).
// tools/compile.py copies this file into each project's cast package; story_cast.mjs imports it before building the cast.
// Badges and insignia are plain shapes: no real national or political emblem is drawn.
import { O, SK, skPat, LEATHER, WHITE, BLACK, GOLD } from './outfit_lib.mjs';

const BRASS = '#c9a64a', STEELC = '#8a8a8a';
const pockets2 = (c, st, y = .36) => [['pocket', .46, y, { c, st, flap: 1, btn: st }], ['pocket', -.46, y, { c, st, flap: 1, btn: st }]];
const pockets4 = (c, st) => [...pockets2(c, st, .34), ['pocket', .46, .72, { c, st, flap: 1, btn: st }], ['pocket', -.46, .72, { c, st, flap: 1, btn: st }]];

// ================================================================ Vietnam (everyday and court)
O('aoBaBa', 'Ao ba ba (southern Vietnamese shirt)', 'Vietnam', 'u', ['#2b2724', '#4a4440', '#8a6a3a'],
  [['crew', 'a'], ['buttons', 5, 'b', .2, .9], ['pocket', .45, .74, { c: '#2b2724', st: '#4a4440' }], ['pocket', -.45, .74, { c: '#2b2724', st: '#4a4440' }]]);
O('aoNau', 'Ao nau (northern farmer, brown shirt)', 'Vietnam', 'm', ['#6e4a2f', '#8a6a3a', '#3a2a1a'],
  [['vneck', 'a', .3], ['buttons', 3, 'c', .3, .6], ['rope', 'b', .8], ['hem', '#5a3a22', .07]]);
O('aoTuThan', 'Ao tu than (northern women, four panels)', 'Vietnam', 'f', ['#8a5a3a', '#e8b830', '#2a2630'],
  [['vneck', 'b', .44], ['trimV', 'a', -.32, .12], ['trimV', 'a', .32, .12], ['sash', 'b', 'c'], ['belt', '#c23d33', 'none', .6]],
  { skirt: P => SK('ankle', P.c, { folds: 4, flare: 1.1 }) });
O('aoThe', 'Ao the (Vietnamese gentleman, black gauze robe)', 'Vietnam', 'm', ['#2a2630', '#f4f2ec', BRASS],
  [['mandarin', 'a'], ['frogs', 'c', 5, .22, .7], ['hem', '#3a3640', .06]],
  { skirt: P => SK('ankle', P.a, { folds: 3, flare: 1.05 }) });
O('aoDaiNam', 'Ao dai khan dong (men, ceremony)', 'Vietnam', 'm', ['#27365e', '#f4f2ec', '#e8b830'],
  [['mandarin', 'a'], ['frogs', 'c', 4, .24, .6], ['floral', 'b', 'c']],
  { skirt: P => SK('ankle', P.a, { folds: 2, flare: 1.05 }) });
O('thayDo', 'Thay do (village scholar, teacher)', 'Vietnam', 'm', ['#2a2630', '#f4f2ec', '#8a6a3a'],
  [['wrap', 'a', 'b'], ['rope', 'c', .7]],
  { skirt: P => SK('ankle', P.a, { folds: 3 }) });
O('quanNguyen', 'Nguyen mandarin (court robe, badge)', 'Vietnam', 'm', ['#8a1f24', '#e8b830', '#27365e'],
  [['mandarin', 'b'], ['emblem', 'sun', 'b', .5, 30], ['borders', 'b', [.92], .08]],
  { backEmb: 1, skirt: P => SK('ankle', P.a, { hem: P.b, hemW: 20, folds: 3 }) });
O('vuaNguyen', 'Nguyen emperor (yellow dragon robe)', 'Vietnam', 'm', ['#e8b830', '#b8262e', '#27365e'],
  [['mandarin', 'b'], ['emblem', 'sun', 'b', .46, 42], ['borders', 'b', [.9], .1], ['frogs', 'b', 3, .26, .4]],
  { backEmb: 1, skirt: P => SK('ankle', P.a, { pat: skPat.waves(P.c), hem: P.b, hemW: 24, folds: 3 }) });
O('tuongTran', 'Ly-Tran general (lamellar armour)', 'Vietnam', 'm', ['#8a1f24', '#b8862a', '#2a2630'],
  [['scales', 'b', .14, .74, 26], ['pauldrons', 'b'], ['belt', 'c', 'big', .74, 'b']],
  { metal: 1, skirt: P => SK('knee', P.a, { pat: skPat.strips(P.a, P.b), flare: 1.2 }) });
O('linhTran', 'Ly-Tran soldier (tunic, sash)', 'Vietnam', 'm', ['#7a5a3a', '#c23d33', '#2a2630'],
  [['vneck', 'a', .3], ['belt', 'b', 'none', .7], ['bandolier', 'c']],
  { skirt: P => SK('mini', P.a, { flare: 1.1 }) });

// ================================================================ Vietnam war (1945-1975)
O('vietMinh', 'Viet Minh fighter (1945-1954)', 'Vietnam war', 'm', ['#8a7a4a', '#6a5a36', '#4a3a2a'],
  [['shirtCollar', 'a'], ['buttons', 4, 'b', .3, .74], ...pockets2('#7e6e42', '#5a4a2e'), ['bandolier', 'c'], ['belt', 'c', 'none', .8]]);
O('boDoi', 'Vietnam People Army soldier (bo doi)', 'Vietnam war', 'm', ['#5f6b3a', '#4a5530', '#7a5a3a'],
  [['shirtCollar', 'a'], ['buttons', 4, 'b', .3, .74], ...pockets2('#56603a', '#3e4628'), ['belt', 'c', 'sq', .8, BRASS], ['straps', 'c']]);
O('duKich', 'Guerrilla (du kich, black clothes)', 'Vietnam war', 'u', ['#2b2724', '#4a4440', '#6a5a3a'],
  [['crew', 'a'], ['buttons', 5, 'b', .2, .9], ['bandolier', 'c'], ['belt', 'c', 'none', .82]]);
O('linhMyVN', 'US soldier (Vietnam war, jungle fatigues)', 'Vietnam war', 'm', ['#5d6340', '#4a4f33', '#2a2a2a'],
  [['shirtCollar', 'a'], ...pockets2('#555b3a', '#3e4228'), ['nameTag', .46, .3], ['belt', 'c', 'sq', .8, STEELC], ['straps', 'b']]);

// ================================================================ WW2 armies
O('linhDuc', 'German soldier WW2 (field grey)', 'WW2 armies', 'm', ['#5f6a52', '#2f3a2a', '#2a2a2a'],
  [['shirtCollar', 'b'], ['buttons', 4, STEELC, .3, .74], ...pockets4('#56604a', '#3e4636'), ['belt', 'c', 'sq', .78, STEELC], ['straps', 'c']]);
O('siQuanDuc', 'German officer WW2', 'WW2 armies', 'm', ['#5f6a52', '#2f3a2a', BRASS],
  [['lapels', 'a', '#2f3a2a', 'tie', '#2a2a2a'], ['medals', 2, .44, .34], ['buttons', 4, 'c', .4, .9], ['belt', '#2a2a2a', 'sq', .8, 'c']]);
O('linhAnh', 'British soldier WW2 (battledress)', 'WW2 armies', 'm', ['#8a7a4a', '#c8b88a', '#4a3a2a'],
  [['shirtCollar', 'a'], ...pockets2('#7e6e42', '#5e5032'), ['belt', 'b', 'sq', .78, BRASS], ['straps', 'b']]);
O('siQuanAnh', 'British officer WW2', 'WW2 armies', 'm', ['#8a7a4a', '#5a4a2e', BRASS],
  [['lapels', 'a', '#e8dcb8', 'tie', '#5a4a2e'], ['medals', 3, .44, .34], ...pockets2('#7e6e42', '#5e5032', .7), ['belt', LEATHER, 'sq', .8, 'c']]);
O('linhMy', 'US soldier WW2 (olive drab)', 'WW2 armies', 'm', ['#6b6440', '#5a5436', '#3a2a1a'],
  [['shirtCollar', 'a'], ['buttons', 4, 'b', .3, .74], ...pockets2('#625c3a', '#4a4630'), ['belt', 'c', 'sq', .8, STEELC], ['straps', 'b']]);
O('linhXo', 'Soviet soldier WW2 (gymnastyorka)', 'WW2 armies', 'm', ['#7a7a4a', '#5a5030', '#3a2a1a'],
  [['mandarin', 'a'], ['buttons', 3, BRASS, .18, .36], ...pockets2('#707040', '#55502e'), ['belt', 'c', 'sq', .78, BRASS], ['straps', 'c']]);
O('linhNhat', 'Japanese soldier WW2', 'WW2 armies', 'm', ['#8a7a3a', '#6a5a2a', '#3a2a1a'],
  [['mandarin', 'a'], ['buttons', 5, BRASS, .24, .8], ...pockets2('#7e6e34', '#5e5024'), ['belt', 'c', 'sq', .8, BRASS]]);
O('linhPhap', 'French colonial soldier (1930s-1950s)', 'WW2 armies', 'm', ['#c9b98a', '#8a7a4a', '#4a3a2a'],
  [['shirtCollar', 'a'], ...pockets2('#bfae7e', '#8a7a4a'), ['belt', 'c', 'sq', .8, BRASS], ['straps', 'c']]);
O('siQuanPhap', 'French officer (colonial)', 'WW2 armies', 'm', ['#e8dcb8', '#c9b98a', BRASS],
  [['lapels', 'a', '#c9b98a', 'tie', '#4a3a2a'], ['medals', 2, .44, .34], ['buttons', 4, 'c', .4, .9], ['belt', LEATHER, 'sq', .8, 'c']]);
O('tuBinh', 'Prisoner of war (worn uniform, patches)', 'WW2 armies', 'm', ['#7a7660', '#5a5644', '#9a8a6a'],
  [['shirtCollar', 'a'], ['buttons', 3, 'b', .3, .6], ['pocket', .46, .4, { c: '#8a8670', st: '#5a5644' }], ['pocket', -.4, .7, { c: '#9a8a6a', st: '#6a5a44' }], ['hem', '#5a5644', .06]]);

export const MORE_OUTFITS = true;
