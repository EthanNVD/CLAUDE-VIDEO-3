// story_kit.js - data-driven 3D places for story3d videos.
// tools/compile.py copies this file into <project>/work/sets/_story_kit.js and writes one small module per place
// (<project>/work/sets/<place>.js) that calls buildStage(THREE, scene, film, ctx, layout) with the place's layout.
// A director never edits this file: a place is DATA in cards/_film.json (see catalog/PLACES.md).
//
// Units: metres. Plan coordinates: X right, Y forward (away from the opening camera), Z up.
// The acting area is around X -3..3, Y 0..3. Things behind the actors have Y > 3; foreground things have Y < 0.
//
// layout = {
//   type: 'outdoor' | 'indoor',
//   ground: 'snow' | 'grass' | 'dirt' | 'sand' | 'mud' | 'stone' | 'concrete' | 'paddy' | 'water' | 'wood' | 'tile',
//   room: { w: 9, d: 7, h: 3.2, walls: 'logs' | 'planks' | 'plaster' | 'brick' | 'stone' | 'bamboo' | 'paper',
//           color, windows: 2, window_light: 'day' | 'night' | 'warm', door: 'right' | 'left' | 'back' | 'none', beams: true },
//   backdrop: 'mountains' | 'snow_mountains' | 'hills' | 'forest' | 'snow_forest' | 'jungle' | 'city' | 'old_city' | 'sea' | 'desert' | 'none',
//   weather: 'snow' | 'rain' | 'none',
//   far: ['karst' | 'treeline' | 'palms' | 'village'],   far layers on rings 30-140 m (with a backdrop, or instead of it)
//   haze: 0..1,                distance haze: far things fade into the horizon colour (0.5 = humid river air, 0.8 = fog)
//   items: [{ kind, at: [x, y], rot: degrees, scale: 1, color, id, ...kind options }],
//     { kind: 'scatter', what: <kind or [kinds]>, line: [[x, y], ...] + gap | area: [x0, y0, x1, y1] + n, scale: [lo, hi],
//       hs: [lo, hi] (heights), clear: [[x0, y0, x1, y1]], heading, turn, colors, seed }  -> many copies as set dressing
//     scenery: true    set dressing: no anchors, no camera box, no shadow; hides on frames where it would cover the lens
//     anim: [{ t0, t1, to: [x, y], rot, roll, pitch, dz, ease }], bob: metres     a thing that moves (film seconds)
//     fire_t, smoke_t, splash_t, hide_t, show_t                                   events on a thing (film seconds)
//     (anim and the event times are written by tools/compile.py from a beat's "things" entries)
//   seed: 1
// }
// Every item writes anchors (named points the camera and the actors can use): "<id or kind>" plus kind-specific ones
// (e.g. table -> "table_top"). Names repeat as kind_2, kind_3 ... when an item has no id.

export function buildStage(THREE, scene, film, ctx, layout = {}) {
  const { B2T, toon } = ctx;
  const seed0 = layout.seed || 1;
  let rs = seed0 * 9973;
  const rnd = () => { rs = (rs * 16807) % 2147483647; return (rs - 1) / 2147483646; };
  const R = (lo, hi) => lo + (hi - lo) * rnd();
  const anchors = {}, updaters = [], counts = {}, boxes = {};
  const TEX = new Map();

  // ------------------------------------------------------------------ textures (procedural, cached per scene)
  function tex(kind, base, rep = [1, 1]) {
    const key = kind + base + rep.join('x');
    if (TEX.has(key)) return TEX.get(key);
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const col = new THREE.Color(base), hex = (k) => '#' + col.clone().multiplyScalar(k).getHexString();
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    let s = 7 + kind.length; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    if (kind === 'planks' || kind === 'floor') {
      const n = kind === 'floor' ? 6 : 8;
      for (let i = 0; i < n; i++) { g.fillStyle = hex(0.86 + r() * 0.22); g.fillRect(i * 256 / n + 2, 0, 256 / n - 4, 256); }
      g.strokeStyle = hex(0.55); g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * 256 / n, 0); g.lineTo(i * 256 / n, 256); g.stroke(); }
      g.strokeStyle = hex(0.75); g.lineWidth = 1; for (let i = 0; i < 40; i++) { const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 4 - 2, y + 20 + r() * 30); g.stroke(); }
    } else if (kind === 'strakes') {     // hull planks, lengthwise
      for (let i = 0; i < 4; i++) { g.fillStyle = hex(0.86 + r() * 0.24); g.fillRect(0, i * 64 + 2, 256, 60); }
      g.strokeStyle = hex(0.5); g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
    } else if (kind === 'logs') {
      for (let i = 0; i < 8; i++) { const y = i * 32; const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, hex(0.7)); gr.addColorStop(0.35, hex(1.08)); gr.addColorStop(1, hex(0.62)); g.fillStyle = gr; g.fillRect(0, y, 256, 32); }
      g.strokeStyle = hex(0.45); g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(256, i * 32); g.stroke(); }
    } else if (kind === 'bricks') {
      for (let row = 0; row < 16; row++) for (let i = -1; i < 9; i++) { const x = i * 32 + (row % 2) * 16, y = row * 16; g.fillStyle = hex(0.85 + r() * 0.25); g.fillRect(x + 1, y + 1, 30, 14); }
    } else if (kind === 'stone') {
      for (let i = 0; i < 70; i++) { g.fillStyle = hex(0.8 + r() * 0.35); const x = r() * 256, y = r() * 256, w = 20 + r() * 30, h = 14 + r() * 20; g.beginPath(); g.ellipse(x, y, w / 2, h / 2, r() * 3, 0, 7); g.fill(); }
      g.strokeStyle = hex(0.55); g.lineWidth = 1.5; for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse(r() * 256, r() * 256, 12 + r() * 14, 8 + r() * 10, r() * 3, 0, 7); g.stroke(); }
    } else if (kind === 'tiles') {
      for (let row = 0; row < 12; row++) for (let i = -1; i < 12; i++) { const x = i * 24 + (row % 2) * 12, y = row * 22; g.fillStyle = hex(0.82 + r() * 0.25); g.beginPath(); g.arc(x + 12, y + 4, 12, 0, Math.PI); g.fill(); }
      g.strokeStyle = hex(0.6); g.lineWidth = 2; for (let row = 0; row < 12; row++) { g.beginPath(); g.moveTo(0, row * 22 + 4); g.lineTo(256, row * 22 + 4); g.stroke(); }
    } else if (kind === 'thatch') {
      for (let i = 0; i < 500; i++) { g.strokeStyle = hex(0.7 + r() * 0.5); g.lineWidth = 1 + r() * 2; const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 6 - 3, y + 18 + r() * 20); g.stroke(); }
    } else if (kind === 'bamboo') {
      for (let i = 0; i < 10; i++) { const x = i * 25.6; g.fillStyle = hex(0.85 + r() * 0.25); g.fillRect(x + 1, 0, 23, 256); g.fillStyle = hex(0.62); for (let k = 0; k < 4; k++) g.fillRect(x + 1, (k * 64 + i * 13) % 256, 23, 4); }
    } else if (kind === 'paper') {
      g.strokeStyle = hex(0.55); g.lineWidth = 6; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
    } else {     // noise: plaster, snow, grass, dirt, sand, mud, concrete
      const dots = { grass: 900, dirt: 700, sand: 500, snow: 300, mud: 600, concrete: 400, plaster: 350 }[kind] || 300;
      for (let i = 0; i < dots; i++) { g.fillStyle = hex(0.86 + r() * 0.26); const x = r() * 256, y = r() * 256, w = kind === 'grass' ? 2 : 3 + r() * 6; if (kind === 'grass') { g.fillRect(x, y, 2, 6 + r() * 6); } else { g.beginPath(); g.arc(x, y, w, 0, 7); g.fill(); } }
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    TEX.set(key, t); return t;
  }
  const mat = (col, texKind, rep) => texKind ? toon('#ffffff', { map: tex(texKind, col, rep) }) : toon(col);
  const glow = (col, op = 1) => new THREE.MeshBasicMaterial({ color: col, transparent: op < 1, opacity: op, toneMapped: false, fog: false });
  const shade3 = (c, k = 0.8) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

  // ------------------------------------------------------------------ set dressing, moving things, effects (2026-12, lessons from claude video 2)
  const LT = (ctx.light && ctx.light.tint) || '#ffffff';      // cut-out sprites take the place's tint, like the cast cards
  const SCN = [];                                              // set dressing spheres {grp, c, r} for the lens test (end of file)
  const P3 = (pt) => Array.isArray(pt) ? B2T(pt) : pt;         // a plan point [x, y, z] (item frame) or a three.js Vector3
  let DOT = null;
  const dotTex = () => DOT || (DOT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })());
  const CREW = new Map();
  function crewTex(body, head, hatCol, arms) {      // a small cut-out soldier / sailor / villager (64x128 drawing, house ink)
    const key = [body, head, hatCol, arms].join('|'); if (CREW.has(key)) return CREW.get(key);
    const c = document.createElement('canvas'); c.width = 96; c.height = 192; const g = c.getContext('2d'), ink = '#2a1a1f'; g.lineJoin = g.lineCap = 'round';
    if (arms === 'spear') { g.strokeStyle = '#6a4a2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(76, 16); g.lineTo(76, 186); g.stroke(); g.fillStyle = '#c9ccd6'; g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.moveTo(76, 2); g.lineTo(83, 20); g.lineTo(69, 20); g.closePath(); g.fill(); g.stroke(); }
    g.strokeStyle = ink; g.lineWidth = 5; g.fillStyle = '#3a2a22'; g.fillRect(33, 140, 12, 44); g.strokeRect(33, 140, 12, 44); g.fillRect(51, 140, 12, 44); g.strokeRect(51, 140, 12, 44);
    g.fillStyle = body; g.beginPath(); if (g.roundRect) g.roundRect(23, 78, 50, 70, 10); else g.rect(23, 78, 50, 70); g.fill(); g.stroke();
    g.lineWidth = 6; g.beginPath(); if (arms === 'up') { g.moveTo(26, 88); g.lineTo(10, 58); g.moveTo(70, 88); g.lineTo(86, 58); } else if (arms === 'spear') { g.moveTo(68, 92); g.lineTo(76, 112); } else { g.moveTo(26, 90); g.lineTo(20, 126); g.moveTo(70, 90); g.lineTo(76, 126); } g.stroke();
    g.lineWidth = 5; g.fillStyle = '#f6e7c8'; g.beginPath(); g.arc(48, 54, 24, 0, 7); g.fill(); g.stroke();
    g.fillStyle = ink; g.beginPath(); g.arc(40, 55, 3.2, 0, 7); g.arc(56, 55, 3.2, 0, 7); g.fill();
    if (head !== 'none') { g.fillStyle = hatCol; g.beginPath();
      if (head === 'conical') { g.moveTo(12, 44); g.lineTo(48, 14); g.lineTo(84, 44); g.closePath(); }
      else if (head === 'band') { g.rect(22, 34, 52, 12); }
      else { g.arc(48, 48, 26, Math.PI, 0); g.lineTo(78, 46); g.lineTo(18, 46); g.closePath(); }
      g.fill(); g.stroke(); if (head === 'helmet') { g.beginPath(); g.moveTo(48, 22); g.lineTo(48, 8); g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; CREW.set(key, t); return t;
  }
  function crewSprite(parent, pt, o = {}) {        // always faces the lens; feet on pt
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: crewTex(o.body || '#4a5a7a', o.head || 'helmet', o.hat || '#7a6a4a', o.arms || 'spear'), color: LT, transparent: true, alphaTest: 0.3 }));
    const h = o.h || 1.2; sp.center.set(0.5, 0); sp.scale.set(h * 0.5, h, 1); sp.position.copy(P3(pt)); sp.name = 'crew'; sp.userData.role = 'cloth'; sp.userData.noExport = true; parent.add(sp); return sp;
  }
  function flamesAt(parent, pt, t0, s = 1) {       // fire that grows from t0 (film seconds), flickers, lights its surroundings
    const g = new THREE.Group(); g.position.copy(P3(pt)); parent.add(g); const fl = [], cols = ['#ff5a1a', '#ff7a2a', '#ffa23a', '#ffc85a', '#fff0a8'];
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry((0.42 - i * 0.04) * s, (1.6 - i * 0.12) * s, 7), glow(cols[i % 5])); m.position.set(R(-0.6, 0.6) * s, (0.75 - i * 0.04) * s, R(-0.5, 0.5) * s); m.name = 'fire_flame'; m.userData.role = 'lamp'; m.userData.noExport = true; g.add(m); fl.push(m); }
    const pl = new THREE.PointLight('#ff8a3a', 0, 12 * s, 1.5); pl.position.set(0, 1.4 * s, 0); g.add(pl);
    updaters.push((f, t) => { const on = t >= t0; g.visible = on; const k = on ? Math.min(1, (t - t0) / 0.7) : 0;
      fl.forEach((m, i) => m.scale.set(k * (1 + 0.12 * Math.sin(t * 9 + i)), k * (1 + 0.28 * Math.sin(t * 13 + i * 2)), k)); pl.intensity = on ? k * (3.2 + 0.7 * Math.sin(t * 11)) : 0; });
  }
  function smokeAt(parent, pt, t0, s = 1, col = '#4a4440') {    // a column of soft puffs rising and drifting from t0
    const g = new THREE.Group(); g.position.copy(P3(pt)); parent.add(g); const ps = [];
    for (let i = 0; i < 16; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: col, transparent: true, opacity: 0, depthWrite: false })); sp.userData.noExport = true; g.add(sp); ps.push([sp, i / 16, R(-0.5, 0.5)]); }
    updaters.push((f, t) => { const on = t >= t0; g.visible = on; if (!on) return; const life = Math.min(1, (t - t0) / 1.2);
      for (const [sp, ph, dx] of ps) { const u = (t * 0.2 + ph) % 1; sp.position.set((dx + u * 2.2) * s, (1.0 + u * 8) * s, (u * 1.0) * s); const sc = (1.0 + u * 3.6) * s; sp.scale.set(sc, sc, 1); sp.material.opacity = life * 0.8 * Math.sin(Math.PI * Math.min(1, u * 1.1)); } });
  }
  function splashAt(parent, pt, t0, s = 1, loop = 0) {   // drops thrown up at t0 that fall back, and a ring spreading on the water
    const N = 70, pos = new Float32Array(N * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: '#f4fbff', map: dotTex(), size: 0.32 * s, transparent: true, depthWrite: false, alphaTest: 0.02, toneMapped: false });
    const o3 = P3(pt), pts = new THREE.Points(geo, m); pts.frustumCulled = false; pts.userData.noExport = true; pts.position.copy(o3); parent.add(pts);
    const v = Array.from({ length: N }, () => [R(-1, 1) * 2.4 * s, R(-1, 1) * 2.4 * s, R(3, 8) * s]);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(o3.x, 0.08, o3.z); ring.userData.noExport = true; parent.add(ring);
    updaters.push((f, t) => { let dt = t - t0; if (loop > 0 && dt > 0) dt %= loop; const on = dt >= 0 && dt < 1.7; pts.visible = on; ring.visible = dt >= 0 && dt < 2.4;
      if (on) { for (let i = 0; i < N; i++) { const [vx, vy, vz] = v[i], q = B2T([vx * dt, vy * dt, Math.max(0, vz * dt - 4.9 * dt * dt)]); pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z; } geo.attributes.position.needsUpdate = true; m.opacity = Math.min(1, 1.7 - dt); }
      if (ring.visible) { const k = 0.5 + dt * 1.8 * s; ring.scale.set(k, k, 1); ring.material.opacity = Math.max(0, 0.45 - dt * 0.3); } });
  }
  function pennant(parent, pt, w, h, cols, swallow = false) {   // a waving cloth flying from pt toward -X (the stern)
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
    g.beginPath(); if (swallow) { g.moveTo(0, 0); g.lineTo(128, 6); g.lineTo(96, 32); g.lineTo(128, 58); g.lineTo(0, 64); } else g.rect(0, 0, 128, 64); g.closePath(); g.save(); g.clip();
    cols.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 64 / cols.length, 128, 64 / cols.length + 1); }); g.restore();
    g.beginPath(); if (swallow) { g.moveTo(0, 0); g.lineTo(128, 6); g.lineTo(96, 32); g.lineTo(128, 58); g.lineTo(0, 64); } else g.rect(1, 1, 126, 62); g.closePath(); g.strokeStyle = '#2a1a1f'; g.lineWidth = 4; g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const geo = new THREE.PlaneGeometry(w, h, 10, 1); geo.translate(w / 2, 0, 0);
    const fm = new THREE.Mesh(geo, toon('#ffffff', { map: t, side: THREE.DoubleSide, transparent: true, alphaTest: 0.4 })); fm.position.copy(P3(pt)); fm.rotation.y = Math.PI; fm.name = 'flag_cloth'; fm.userData.role = 'cloth'; parent.add(fm);
    const base = geo.attributes.position.array.slice(), ph = R(0, 6); updaters.push((f, tt) => { const a = geo.attributes.position; for (let i = 0; i < a.count; i++) { const x = base[i * 3]; a.setZ(i, Math.sin(x * 2.4 / Math.max(0.6, w) - tt * 6 + ph) * 0.1 * x); } a.needsUpdate = true; });
    return fm;
  }
  function karst(H, at, h, r, col = '#8a918a', top = '#4f6e45') {    // a limestone tower (Ha Long, Ninh Binh, Guilin): lumpy, leaning, green on top and in patches
    const o = { cast: false, recv: false }, ph = R(0, 6.28), lean = R(-0.1, 0.1), pts = [];
    for (let i = 0; i <= 10; i++) { const u = i / 10, cap = u > 0.82 ? Math.sqrt(Math.max(0, (1 - u) / 0.18)) * 0.85 + 0.15 : 1; pts.push(new THREE.Vector2(Math.max(0.05, r * (0.92 - 0.36 * u + 0.1 * Math.sin(u * 7 + ph)) * cap), u * h)); }
    const geo = new THREE.LatheGeometry(pts, 9), pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), k = 1 + 0.12 * Math.sin(pa.getX(i) * 1.7 + y * 0.6 + ph); pa.setX(i, pa.getX(i) * k + lean * y); pa.setZ(i, pa.getZ(i) * k); }
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat(col)); m.position.copy(B2T([at[0], at[1], -1])); m.name = 'karst'; m.userData.role = 'stone'; H.grp.add(m);
    H.ball('karst_green', 'foliage', r * 0.42, [at[0] + lean * h, at[1], h - 1.3], top, { sz: [1.15, 1.15, 0.5], seg: 8, seg2: 6, ...o });
    for (let k = 0; k < 6; k++) { const zz = h * R(0.15, 0.8), a = R(0, 6.28), rr = r * (0.9 - 0.38 * zz / h); H.ball('karst_green', 'foliage', r * R(0.2, 0.32), [at[0] + lean * zz + Math.cos(a) * rr, at[1] + Math.sin(a) * rr, zz - 1], shade3(top, R(0.85, 1.12)), { sz: [1.3, 1.3, 0.7], seg: 7, seg2: 5, ...o }); }
  }
  // a wooden hull: a side profile [[x, z]...] extruded across the beam, narrowed toward bow (+X), stern and keel; it sits `draft` deep
  function hull(H, L, B, prof, col, draft, deckH) {
    const taper = (x) => { const u = Math.min(1, Math.abs(x) / (L / 2)); return x > 0 ? 1 - 0.62 * Math.pow(u, 2.2) : 1 - 0.35 * Math.pow(u, 2.5); };
    const keel = (yy) => 0.45 + 0.55 * Math.min(1, Math.max(0, yy) / deckH);
    const sh = new THREE.Shape(); prof.forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z)); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: B, bevelEnabled: false, steps: 1 }); geo.translate(0, 0, -B / 2);
    const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), yy = pa.getY(i); pa.setZ(i, pa.getZ(i) * taper(x) * keel(yy)); } geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat(col, 'strakes', [1, 1])); m.position.y = -draft; m.name = 'hull'; m.userData.role = 'wood'; m.castShadow = m.receiveShadow = true; H.grp.add(m);
    return (x, yy) => B / 2 * taper(x) * keel(yy);              // half beam at x, at height yy of the profile
  }
  function oarsOn(H, p, list) {    // oars [{x, half, z}] on both sides; they row while the boat moves (anim "to") or when p.row
    const om = mat('#7a5a3a'), all = [], be = 0.42, ln = p.oar_len ?? 2.8;
    for (const sd of [-1, 1]) for (const q of list) { const piv = new THREE.Group(); piv.position.copy(B2T([q.x, sd * q.half, q.z])); H.grp.add(piv);
      const o = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, ln, 6), om); o.rotation.x = Math.atan2(-sd * Math.cos(be), -Math.sin(be)); o.position.set(0, -Math.sin(be) * ln / 2, -sd * Math.cos(be) * ln / 2); o.name = 'oar'; o.userData.role = 'wood'; o.castShadow = true; piv.add(o); all.push([piv, sd]); }
    const keys = (p.anim || []).filter(k => k.to), rowing = (t) => p.row === true || keys.some(k => t >= k.t0 - 0.3 && t <= k.t1 + 0.3);
    updaters.push((f, t) => { const a = rowing(t) ? Math.sin(t * 2.8) * 0.38 : 0.15; for (const [pv, sd] of all) pv.rotation.y = sd * a; });
  }
  function battenSail(col) {   // a junk sail: matting with dark battens
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 256, 256); g.fillStyle = shade3(col, 1.1); for (let i = 0; i < 7; i++) g.fillRect(0, i * 36 + 4, 256, 14);
    g.strokeStyle = '#2a1a1f'; g.lineWidth = 6; for (let i = 0; i <= 7; i++) { g.beginPath(); g.moveTo(0, i * 36 + 2); g.lineTo(256, i * 36 + 2); g.stroke(); } g.lineWidth = 10; g.strokeRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return toon('#ffffff', { map: t, side: THREE.DoubleSide });
  }
  function sail(H, mx, base, mh, w, k, material, trim) {   // a bellied sail on a mast at x = mx
    const shh = mh * 0.72, sg = new THREE.PlaneGeometry(w, shh, 10, 6), sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i), u = x / w + 0.5, v = y / shh + 0.5; sp.setZ(i, Math.sin(u * Math.PI) * 0.4 * k + Math.sin(v * Math.PI) * 0.12); sp.setX(i, x + (v - 0.5) * w * 0.18); }
    sg.computeVertexNormals(); const m = new THREE.Mesh(sg, material); m.position.copy(B2T([mx - w * 0.3, 0, base + mh - shh / 2 - 0.3])); m.rotation.y = trim * Math.PI / 180; m.name = 'sail'; m.userData.role = 'cloth'; m.castShadow = true; H.grp.add(m); return m;
  }
  // a moving thing: keys in film seconds [{t0, t1, to: [x, y], rot, roll, pitch, dz, ease}] applied in time order; bob = metres of swell
  function animate(grp, it) {
    const at0 = it.at || [0, 0], z0 = it.z || 0, r0 = it.rot || 0, sc = it.scale || 1, keys = (it.anim || []).slice().sort((a, b) => a.t0 - b.t0);
    const ease = (u, e) => e === 'in' ? u * u : e === 'linear' ? u : e === 'out' ? 1 - (1 - u) * (1 - u) : u * u * (3 - 2 * u);
    const ph = it.bob_phase ?? (at0[0] * 1.3 + at0[1] * 0.7); grp.rotation.order = 'YXZ';
    updaters.push((f, t) => {
      let x = at0[0], y = at0[1], z = z0, rot = r0, roll = 0, pitch = 0;
      for (const k of keys) { const u = t <= k.t0 ? 0 : t >= k.t1 ? 1 : ease((t - k.t0) / Math.max(1e-3, k.t1 - k.t0), k.ease);
        if (k.to) { x += (k.to[0] - x) * u; y += (k.to[1] - y) * u; } if (k.rot != null) rot += (k.rot - rot) * u; if (k.dz != null) z += k.dz * u;
        if (k.roll != null) roll += (k.roll - roll) * u; if (k.pitch != null) pitch += (k.pitch - pitch) * u; }
      const b = it.bob ? Math.sin(t * 1.7 + ph) * it.bob : 0, br = it.bob ? Math.sin(t * 1.3 + ph) * 1.6 : 0, bp = it.bob ? Math.sin(t * 1.1 + ph * 0.7) * 0.8 : 0;
      grp.position.copy(B2T([x, y, z + b])); grp.rotation.set((roll + br) * Math.PI / 180, rot * Math.PI / 180, (pitch + bp) * Math.PI / 180); grp.scale.setScalar(sc);
    });
  }
  // events on a thing (film seconds): fire, smoke, splash, hide, show. Makers may say where (H.fx = {fire: [[x,y,z,size]...], smoke, splash})
  function events(H, it) {
    if (it.fire_t == null && it.smoke_t == null && it.splash_t == null && it.hide_t == null && it.show_t == null) return;
    const F = H.fx || {}; H.grp.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(H.grp); let top = null, big = 1;
    if (!bb.isEmpty()) { const c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3()); top = H.grp.worldToLocal(new THREE.Vector3(c.x, bb.max.y - sz.y * 0.25, c.z)); big = Math.max(0.6, Math.min(2.0, Math.max(sz.x, sz.z) / 3)); }
    if (it.fire_t != null) for (const q of (F.fire || [top])) if (q) flamesAt(H.grp, Array.isArray(q) ? q.slice(0, 3) : q, it.fire_t + R(0, 0.5), Array.isArray(q) && q[3] ? q[3] : big);
    if (it.fire_t != null || it.smoke_t != null) { const q = F.smoke || top; if (q) smokeAt(H.grp, q, it.smoke_t ?? it.fire_t + 0.3, big * 1.1); }
    if (it.splash_t != null) { const q = F.splash || (top && new THREE.Vector3(top.x, 0.05, top.z)); if (q) splashAt(H.grp, q, it.splash_t, Math.max(0.8, big * 0.8)); }
    if (it.hide_t != null || it.show_t != null) { const h0 = it.hide_t, s0 = it.show_t, g = H.grp;
      updaters.push((f, t) => { let v = s0 == null ? true : t >= s0; if (h0 != null) v = (s0 == null || h0 > s0) ? v && t < h0 : (t < h0 || t >= s0); g.visible = v; }); }
  }
  // scatter: one item -> many plain set-dressing copies along lines or in an area; the acting area and the camera side stay clear
  function expandScatter(items) {
    const out = [], STAGE = layout.stage_clear === false ? null : (layout.stage_clear || [-4.2, -16, 4.2, 4.0]);
    for (const it of items) {
      if (it.kind !== 'scatter') { out.push(it); continue; }
      let s0 = ((it.seed || 3) * 7919 + 17) % 2147483647; const rr = () => { s0 = (s0 * 16807) % 2147483647; return (s0 - 1) / 2147483646; }; const RR = (a, b) => a + (b - a) * rr();
      const clear = [...(it.clear || [])]; if (STAGE && it.keep_stage !== false) clear.push(STAGE);
      const inClear = (x, y) => clear.some(([x0, y0, x1, y1]) => x >= Math.min(x0, x1) && x <= Math.max(x0, x1) && y >= Math.min(y0, y1) && y <= Math.max(y0, y1));
      const pts = [];
      if (it.line) { const L = it.line, gap = it.gap || 2.5, j = it.jitter ?? gap * 0.35;
        for (let k = 0; k < L.length - 1; k++) { const [x0, y0] = L[k], [x1, y1] = L[k + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / gap));
          for (let i = 0; i < n + (k === L.length - 2 ? 1 : 0); i++) { const u = i / n; pts.push([x0 + (x1 - x0) * u + RR(-j, j), y0 + (y1 - y0) * u + RR(-j, j)]); } } }
      else { const [x0, y0, x1, y1] = it.area || [-20, 6, 20, 30], n = it.n || 20, md = it.min_gap ?? 1.0; let tries = 0;
        while (pts.length < n && tries++ < n * 80) { const x = RR(x0, x1), y = RR(y0, y1); if (!inClear(x, y) && pts.every(([a, b]) => Math.hypot(a - x, b - y) >= md)) pts.push([x, y]); } }
      const skip = new Set(['kind', 'what', 'line', 'area', 'n', 'gap', 'jitter', 'clear', 'scale', 'seed', 'min_gap', 'keep_stage', 'hs', 'colors', 'heading', 'turn', 'id']);
      const rest = Object.fromEntries(Object.entries(it).filter(([k]) => !skip.has(k))), kinds = Array.isArray(it.what) ? it.what : [it.what];
      pts.forEach(([x, y], i) => { if (inClear(x, y)) return;
        const o = { ...rest, kind: kinds[Math.floor(rr() * kinds.length) % kinds.length], at: [x, y], scenery: true };
        o.rot = it.heading != null ? it.heading + RR(-(it.turn ?? 10), it.turn ?? 10) : RR(0, 360);
        o.scale = it.scale ? RR(it.scale[0], it.scale[1]) : 1; if (it.hs) o.h = RR(it.hs[0], it.hs[1]);
        if (it.colors) { const cv = it.colors[i % it.colors.length]; if (Array.isArray(cv)) o.colors = cv; else o.color = cv; }
        out.push(o); });
    }
    return out;
  }

  // ------------------------------------------------------------------ group helper: local plan coordinates inside one item
  function item(it, kind) {
    const at = it.at || [0, 0], rot = (it.rot || 0) * Math.PI / 180, sc = it.scale || 1;
    const grp = new THREE.Group(); grp.position.copy(B2T([at[0], at[1], it.z || 0])); grp.rotation.y = rot; grp.scale.setScalar(sc);
    grp.name = kind; scene.add(grp);
    const toPlan = (p) => [at[0] + sc * (p[0] * Math.cos(rot) - p[1] * Math.sin(rot)), at[1] + sc * (p[0] * Math.sin(rot) + p[1] * Math.cos(rot)), (it.z || 0) + sc * (p[2] || 0)];
    const put = (m, name, role, o = {}) => {
      m.name = name; m.userData.role = role; if (o.mat) m.userData.mat = o.mat;
      m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true; (o.parent || grp).add(m); return m;
    };
    const H = {
      grp, toPlan,
      box(name, role, w, d, h, p, col, o = {}) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.material || mat(col, o.tex, o.rep));
        m.position.copy(B2T([p[0], p[1], (p[2] || 0) + h / 2])); if (o.rz) m.rotation.y = o.rz; if (o.rx) m.rotation.x = o.rx; if (o.rzz) m.rotation.z = o.rzz; return put(m, name, role, o);
      },
      cyl(name, role, r, h, p, col, o = {}) {      // vertical cylinder standing on p; o.axis 'x' or 'y' lays it down (centred on p)
        const m = new THREE.Mesh(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg ?? 14), o.material || mat(col, o.tex, o.rep));
        if (o.axis === 'x') { m.rotation.z = Math.PI / 2; m.position.copy(B2T([p[0], p[1], p[2] || 0])); }
        else if (o.axis === 'y') { m.rotation.x = Math.PI / 2; m.position.copy(B2T([p[0], p[1], p[2] || 0])); }
        else m.position.copy(B2T([p[0], p[1], (p[2] || 0) + h / 2]));
        if (o.tilt) m.rotation.z += o.tilt; return put(m, name, role, o);
      },
      cone(name, role, r, h, p, col, o = {}) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, o.seg ?? 14), o.material || mat(col, o.tex, o.rep)); m.position.copy(B2T([p[0], p[1], (p[2] || 0) + h / 2])); if (o.ry) m.rotation.y = o.ry; return put(m, name, role, o); },
      ball(name, role, r, p, col, o = {}) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, o.seg ?? 14, o.seg2 ?? 10), o.material || mat(col, o.tex, o.rep)); m.position.copy(B2T(p)); if (o.sz) m.scale.set(o.sz[0], o.sz[2], o.sz[1]); return put(m, name, role, o); },
      plane(name, role, w, h, p, material, o = {}) {   // vertical plane facing the camera (-Y); o.flat = lying on the ground
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material); m.position.copy(B2T(p));
        if (o.flat) m.rotation.x = -Math.PI / 2; if (o.ry) m.rotation.y = o.ry; return put(m, name, role, { cast: false, ...o });
      },
      gable(name, role, w, d, h, p, col, o = {}) {      // a triangular prism roof: ridge along X, width w, depth d, height h, base at p
        const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.lineTo(-d / 2, 0);
        const geo = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); geo.translate(0, 0, -w / 2); geo.rotateY(Math.PI / 2);
        const m = new THREE.Mesh(geo, o.material || mat(col, o.tex, o.rep)); m.position.copy(B2T(p)); return put(m, name, role, o);
      },
      text(name, txt, w, h, p, o = {}) {
        const c = document.createElement('canvas'); const px = 512; c.width = px; c.height = Math.max(32, Math.round(px * h / w)); const g = c.getContext('2d');
        g.fillStyle = o.bg || '#f3ead2'; g.fillRect(0, 0, c.width, c.height);
        if (o.border !== false) { g.strokeStyle = o.border || '#3a2a1a'; g.lineWidth = c.height * 0.08; g.strokeRect(0, 0, c.width, c.height); }
        const lines = String(txt).split('\n'); let fs = Math.min(c.height * 0.62 / lines.length, 999);
        g.font = `bold ${fs}px Arial, sans-serif`; const wmax = Math.max(...lines.map(l => g.measureText(l).width)); if (wmax > c.width * 0.88) { fs *= c.width * 0.88 / wmax; g.font = `bold ${fs}px Arial, sans-serif`; }
        g.fillStyle = o.fg || '#2a1a10'; g.textAlign = 'center'; g.textBaseline = 'middle';
        lines.forEach((l, i) => g.fillText(l, c.width / 2, c.height * (i + 0.5) / lines.length));
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        return H.plane(name, 'paper', w, h, p, new THREE.MeshBasicMaterial({ map: t, toneMapped: false, side: THREE.DoubleSide }), o);
      },
      anchor(name, p) { anchors[name] = toPlan(p).map(v => Math.round(v * 1000) / 1000); },
    };
    return H;
  }

  // ------------------------------------------------------------------ ground and sky dressing
  const GROUND = { snow: '#e9eff6', grass: '#7fa65a', dirt: '#a8865c', sand: '#e2cf9a', mud: '#7a6046', stone: '#9a948a', concrete: '#a9a9a4', paddy: '#8fae6a', water: '#4f8fb0', wood: '#9a7550', tile: '#b9a98a' };
  const outdoor = (layout.type || 'outdoor') === 'outdoor';
  const gk = layout.ground || (outdoor ? 'grass' : 'wood');
  if (outdoor) {
    const g0 = item({ at: [0, 0] }, 'ground');
    const texK = { snow: 'snow', grass: 'grass', dirt: 'dirt', sand: 'sand', mud: 'mud', stone: 'stone', concrete: 'concrete', paddy: 'grass', water: null }[gk];
    const m = new THREE.Mesh(new THREE.CircleGeometry(120, 48), mat(GROUND[gk] || GROUND.grass, texK, [60, 60])); m.rotation.x = -Math.PI / 2;
    g0.grp.add(m); m.name = 'ground'; m.userData.role = gk === 'water' ? 'water' : 'ground'; m.receiveShadow = true;
    for (let i = 0; i < 26; i++) {           // soft patches so the ground is never one flat colour
      const r = R(1.2, 4.5), x = R(-22, 22), y = R(-4, 40), k = R(0.9, 1.08);
      const pm = new THREE.Mesh(new THREE.CircleGeometry(r, 20), toon('#' + new THREE.Color(GROUND[gk] || GROUND.grass).multiplyScalar(k).getHexString()));
      pm.rotation.x = -Math.PI / 2; pm.position.copy(B2T([x, y, 0.004 + i * 0.0002])); pm.scale.set(1, R(0.5, 1), 1); pm.receiveShadow = true; pm.name = 'ground_patch'; pm.userData.role = 'ground'; g0.grp.add(pm);
    }
    if (gk === 'snow') for (let i = 0; i < 40; i++) g0.ball('snow_mound', 'ground', R(0.3, 0.9), [R(-14, 14), R(-3, 26), -0.25], '#f4f8fc', { sz: [1.6, 1, 0.45] });
  } else {
    const room = layout.room || {}, W = room.w || 9, D = room.d || 7, Hh = room.h || 3.2;
    const g0 = item({ at: [0, 0] }, 'room');
    const fl = gk === 'tile' ? ['stone', GROUND.tile] : gk === 'stone' ? ['stone', GROUND.stone] : gk === 'dirt' ? ['dirt', GROUND.dirt] : ['floor', room.floor || GROUND.wood];
    g0.box('floor', 'wood', W, D + 2, 0.2, [0, D / 2 - 1.4, -0.2], fl[1], { tex: fl[0], rep: [W / 2, (D + 2) / 2], cast: false });
    const wk = room.walls || 'plaster', wc = room.color || { logs: '#9a6a42', planks: '#a37c52', plaster: '#e8dcc4', brick: '#b5643f', stone: '#a29a8c', bamboo: '#c9b06a', paper: '#efe6cf' }[wk] || '#e8dcc4';
    const wtex = { logs: 'logs', planks: 'planks', plaster: 'plaster', brick: 'bricks', stone: 'stone', bamboo: 'bamboo', paper: 'paper' }[wk];
    const backY = D - 1.4 + 0.15;
    g0.box('wall_back', 'plaster', W, 0.3, Hh, [0, backY, 0], wc, { tex: wtex, rep: [W / 2.5, Hh / 2.5], cast: false });
    g0.box('wall_left', 'plaster', 0.3, D + 1, Hh, [-W / 2, D / 2 - 1.4, 0], wc, { tex: wtex, rep: [D / 2.5, Hh / 2.5], cast: false });
    g0.box('wall_right', 'plaster', 0.3, D + 1, Hh, [W / 2, D / 2 - 1.4, 0], wc, { tex: wtex, rep: [D / 2.5, Hh / 2.5], cast: false });
    if (room.beams !== false) for (let i = 0; i < 4; i++) g0.box('beam', 'wood', W, 0.22, 0.22, [0, -0.6 + i * (D / 3.2), Hh - 0.22], '#5a3e28', { cast: false });
    if (room.ceiling !== false) g0.box('ceiling', 'wood', W, D + 1, 0.12, [0, D / 2 - 1.4, Hh], '#4a3424', { tex: 'planks', rep: [W / 2, D / 2], cast: false });
    const nw = room.windows ?? 2, wl = room.window_light || 'day';
    const wcol = { day: '#cfe6f4', night: '#1e2a52', warm: '#ffd690', snow: '#e8f2fa' }[wl] || '#cfe6f4';
    for (let i = 0; i < nw; i++) {
      const x = nw === 1 ? -W * 0.25 : -W * 0.32 + i * (W * 0.64 / Math.max(1, nw - 1)) * (nw > 2 ? 1 : 1);
      if (room.door === 'back' && Math.abs(x) < 1.2) continue;
      g0.plane('window_light', 'lamp', 1.3, 1.0, [x, backY - 0.16, 1.75], glow(wcol));
      g0.box('window_frame', 'wood', 1.5, 0.12, 0.1, [x, backY - 0.18, 1.2], '#5a3e28', { cast: false });
      g0.box('window_frame', 'wood', 1.5, 0.12, 0.1, [x, backY - 0.18, 2.22], '#5a3e28', { cast: false });
      g0.box('window_frame', 'wood', 0.1, 0.12, 1.1, [x - 0.7, backY - 0.18, 1.2], '#5a3e28', { cast: false });
      g0.box('window_frame', 'wood', 0.1, 0.12, 1.1, [x + 0.7, backY - 0.18, 1.2], '#5a3e28', { cast: false });
      g0.box('window_bar', 'wood', 0.06, 0.1, 1.0, [x, backY - 0.2, 1.22], '#5a3e28', { cast: false });
      g0.box('window_sill', 'wood', 1.6, 0.25, 0.08, [x, backY - 0.28, 1.12], '#6a4a30');
      g0.anchor(i ? 'window_' + (i + 1) : 'window', [x, backY - 1.0, 1.7]);
      if (wl === 'warm' || wl === 'day' || wl === 'snow') { const pl = new THREE.PointLight(wl === 'warm' ? '#ffcf8a' : '#dfefff', 1.2, 6, 1.6); pl.position.copy(B2T([x, backY - 1.2, 1.8])); scene.add(pl); }
    }
    const door = room.door || 'right';
    if (door !== 'none') {
      const dx = door === 'left' ? -W / 2 + 0.17 : door === 'right' ? W / 2 - 0.17 : 0;
      if (door === 'back') { g0.box('door', 'wood', 1.1, 0.1, 2.2, [0, backY - 0.17, 0], '#4a3020', { tex: 'planks', cast: false }); g0.anchor('door', [0, backY - 0.8, 0]); }
      else { g0.box('door', 'wood', 0.1, 1.1, 2.2, [dx, 2.6, 0], '#4a3020', { tex: 'planks', cast: false }); g0.anchor('door', [dx - Math.sign(dx) * 0.7, 2.6, 0]); }
    }
    anchors.back_wall = [0, backY - 0.4, 1.6];
  }

  // ------------------------------------------------------------------ backdrop (far away, never in the acting area)
  const bd = layout.backdrop || (outdoor ? 'hills' : 'none');
  if (outdoor && bd !== 'none') {
    const g0 = item({ at: [0, 0] }, 'backdrop');
    const ring = (n, r0, r1, a0 = -1.15, a1 = 1.15) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * (i + rnd() * 0.6) / n, r = R(r0, r1); return [Math.sin(a) * r, Math.cos(a) * r]; });
    if (/mountains/.test(bd)) for (const [x, y] of ring(9, 60, 85)) { const h = R(14, 28), r = R(12, 22); g0.cone('mountain', 'stone', r, h, [x, y, -1], bd === 'snow_mountains' ? '#9aa8bc' : '#7d8a74', { seg: 7, cast: false, recv: false, ry: R(0, 3) }); g0.cone('mountain_snow', 'stone', r * 0.36, h * 0.36, [x, y, h * 0.64 - 1], '#f4f8fc', { seg: 7, cast: false, recv: false }); }
    const hillCol = bd === 'desert' || gk === 'sand' ? '#d9bf86' : gk === 'snow' ? '#e4ebf2' : gk === 'mud' || gk === 'dirt' ? '#8a8060' : '#8aa866';
    if (bd === 'hills' || bd === 'desert') for (const [x, y] of ring(10, 45, 70)) g0.ball('hill', 'ground', R(10, 18), [x, y, -6], hillCol, { sz: [1.8, 1, 0.55], cast: false, recv: false, seg: 18 });
    if (/forest|jungle/.test(bd)) {
      for (const [x, y] of ring(70, 24, 48)) {
        if (bd === 'jungle') { pine(g0, [x, y], R(4, 7), '#3f6e3a', false, 'palm'); }
        else pine(g0, [x, y], R(4, 8), bd === 'snow_forest' ? '#2f5240' : '#355e3a', bd === 'snow_forest');
      }
    }
    if (bd === 'city' || bd === 'old_city') for (const [x, y] of ring(26, 30, 50, -1.3, 1.3)) {
      const h = bd === 'city' ? R(6, 18) : R(5, 10), w = R(4, 8), col = ['#b9a88f', '#a8b4c0', '#c9b79a', '#9aa0a8', '#d1c2a4'][Math.floor(rnd() * 5)];
      const b = g0.box('city_block', 'plaster', w, w * 0.8, h, [x, y, 0], col, { cast: false });
      if (bd === 'old_city') g0.gable('city_roof', 'roof', w * 0.8, w + 0.4, 2.4, [x, y, h], '#9a4a35', { cast: false });
    }
    if (bd === 'sea') { const sea = new THREE.Mesh(new THREE.CircleGeometry(200, 40), toon('#3f7fa8')); sea.rotation.x = -Math.PI / 2; sea.position.copy(B2T([0, 120, 0.02])); sea.name = 'sea'; sea.userData.role = 'water'; g0.grp.add(sea); }
  }

  // ------------------------------------------------------------------ makers: (H, p) -> anchors are written with H.anchor
  // shared pieces
  function pine(H, at, h, col = '#355e3a', snow = false, type = 'pine') {
    if (type === 'palm') {
      H.cyl('palm_trunk', 'wood', 0.12, h, [at[0], at[1], 0], '#8a6a48', { r2: 0.08, seg: 7, cast: false });
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const lf = H.box('palm_leaf', 'foliage', 2.2, 0.5, 0.05, [at[0] + Math.cos(a) * 0.9, at[1] + Math.sin(a) * 0.9, h - 0.3], col, { cast: false }); lf.rotation.y = -a; lf.rotation.z = 0.35; }
      return;
    }
    H.cyl('pine_trunk', 'wood', 0.12, h * 0.25, [at[0], at[1], 0], '#5a3e28', { seg: 6, cast: false });
    for (let k = 0; k < 3; k++) {
      const r = h * (0.34 - k * 0.08), z = h * (0.18 + k * 0.24);
      H.cone('pine_leaf', 'foliage', r, h * 0.42, [at[0], at[1], z], col, { seg: 8, cast: false });
      if (snow) H.cone('pine_snow', 'foliage', r * 0.72, h * 0.2, [at[0], at[1], z + h * 0.24], '#f4f8fc', { seg: 8, cast: false });
    }
  }
  const P = (it, def) => ({ ...def, ...it });

  const MAKERS = {
    // ============ buildings
    hut(H, p) {      // log or plank hut / barracks seen from outside
      const w = p.w ?? 6, d = p.d ?? 4, h = p.h ?? 2.6, wt = p.wall || 'logs', col = p.color || (wt === 'logs' ? '#8a5a36' : '#9a7450');
      H.box('hut_wall', 'wood', w, d, h, [0, 0, 0], col, { tex: wt === 'logs' ? 'logs' : 'planks', rep: [w / 2.5, h / 2.5] });
      H.box('hut_base', 'stone', w + 0.2, d + 0.2, 0.25, [0, 0, 0], '#6a645c');
      H.gable('hut_roof', 'roof', w + 0.6, d + 0.9, h * 0.55, [0, 0, h], p.roof_color || '#5a4636', { tex: 'planks', rep: [3, 2] });
      if (p.snow) H.gable('hut_roof_snow', 'roof', w + 0.7, d + 1.0, h * 0.18, [0, 0, h + h * 0.4], '#f4f8fc');
      const nw = p.windows ?? 2, lit = p.lit ? '#ffd27a' : (p.night ? '#1e2a52' : '#9fc0d8');
      for (let i = 0; i < nw; i++) { const x = -w / 2 + (i + 0.5) * w / nw + (nw > 1 && i >= nw / 2 ? 0.6 : nw > 1 ? -0.6 : 1.2); H.plane('hut_window_glass', 'lamp', 0.8, 0.7, [x, -d / 2 - 0.02, h * 0.58], glow(lit)); H.box('hut_window_frame', 'wood', 1.0, 0.08, 0.08, [x, -d / 2 - 0.05, h * 0.58 - 0.4], '#4a3020'); H.box('hut_shutter', 'wood', 0.08, 0.06, 0.8, [x - 0.5, -d / 2 - 0.05, h * 0.58 - 0.4], '#4a3020'); H.box('hut_shutter', 'wood', 0.08, 0.06, 0.8, [x + 0.5, -d / 2 - 0.05, h * 0.58 - 0.4], '#4a3020'); }
      if (p.door !== false) { H.box('hut_door', 'wood', 0.95, 0.1, 2.0, [nw > 1 ? 0 : -w * 0.25, -d / 2 - 0.04, 0.2], '#4a3020', { tex: 'planks' }); H.box('hut_step', 'wood', 1.4, 0.5, 0.18, [nw > 1 ? 0 : -w * 0.25, -d / 2 - 0.35, 0], '#6a4a30'); H.anchor(p.name + '_door', [nw > 1 ? 0 : -w * 0.25, -d / 2 - 0.7, 0]); }
      if (p.chimney) { H.box('hut_chimney', 'brick', 0.5, 0.5, 1.4, [w * 0.3, 0.3, h + 0.4], '#7a4a3a', { tex: 'bricks' }); }
      if (p.lit) { const pl = new THREE.PointLight('#ffc070', 1.4, 5, 1.8); pl.position.copy(B2T(H.toPlan([0, -d / 2 - 1.2, h * 0.6]))); scene.add(pl); }
      H.anchor(p.name, [0, -d / 2 - 0.5, h * 0.55]);
    },
    house(H, p) {    // European house: plaster walls, gable roof, chimney
      const w = p.w ?? 5, d = p.d ?? 4, fl = p.floors ?? 1, h = 2.8 * fl, col = p.color || '#e8dcc4';
      H.box('house_wall', 'plaster', w, d, h, [0, 0, 0], col, { tex: p.wall === 'brick' ? 'bricks' : p.wall === 'stone' ? 'stone' : 'plaster', rep: [w / 2.5, h / 2.5] });
      H.gable('house_roof', 'roof', w + 0.5, d + 0.8, 2.2, [0, 0, h], p.roof_color || '#b5523b', { tex: 'tiles', rep: [3, 2] });
      if (p.snow) H.gable('house_roof_snow', 'roof', w + 0.6, d + 0.9, 0.7, [0, 0, h + 1.6], '#f4f8fc');
      for (let f = 0; f < fl; f++) for (const x of [-w * 0.3, w * 0.3]) { H.plane('house_window', 'lamp', 0.75, 0.95, [x, -d / 2 - 0.02, 1.5 + f * 2.8], glow(p.lit ? '#ffd27a' : '#a9c8dc')); H.box('house_window_sill', 'wood', 0.95, 0.15, 0.08, [x, -d / 2 - 0.08, 0.98 + f * 2.8], '#7a5a3e'); }
      H.box('house_door', 'wood', 0.9, 0.1, 2.0, [0, -d / 2 - 0.04, 0], p.door_color || '#5a3e28', { tex: 'planks' });
      if (p.chimney !== false) H.box('house_chimney', 'brick', 0.5, 0.5, 1.6, [w * 0.28, 0.4, h + 0.6], '#8a4a3a', { tex: 'bricks' });
      H.anchor(p.name, [0, -d / 2 - 0.6, 1.4]); H.anchor(p.name + '_door', [0, -d / 2 - 0.6, 0]);
    },
    house_vn(H, p) {  // Vietnamese village house: earth walls, wooden posts, porch, thatch or tile roof
      const w = p.w ?? 6.5, d = p.d ?? 4.5, h = 2.4, col = p.color || '#c9a36a';
      H.box('vnhouse_wall', 'plaster', w, d - 1.2, h, [0, 0.6, 0], col, { tex: 'plaster', rep: [3, 2] });
      H.box('vnhouse_floor', 'stone', w + 0.4, d + 0.4, 0.3, [0, 0, 0], '#8a7a66', { tex: 'stone' });
      for (let i = 0; i < 4; i++) H.cyl('vnhouse_post', 'wood', 0.09, h + 0.3, [-w / 2 + 0.3 + i * (w - 0.6) / 3, -d / 2 + 0.25, 0.3], '#5a3e28', { seg: 8 });
      const roof = p.roof || 'thatch';
      H.gable('vnhouse_roof', 'roof', w + 1.0, d + 1.6, 2.2, [0, 0.1, h + 0.3], roof === 'tile' ? '#9a4a35' : '#b8995a', { tex: roof === 'tile' ? 'tiles' : 'thatch', rep: [4, 2] });
      for (const x of [-w * 0.18, w * 0.18]) H.box('vnhouse_door', 'wood', 1.1, 0.08, 1.9, [x, -d / 2 + 1.18, 0.3], '#6a4a30', { tex: 'planks' });
      H.anchor(p.name, [0, -d / 2 - 0.4, 1.3]); H.anchor(p.name + '_porch', [0, -d / 2 + 0.4, 0.3]);
    },
    pagoda(H, p) {    // Asian temple / pagoda with stacked curved roofs
      const tiers = p.tiers ?? 2, w = p.w ?? 5, col = p.color || '#b8262e', roof = p.roof_color || '#3e4a52';
      H.box('pagoda_base', 'stone', w + 1.2, w + 1.2, 0.5, [0, 0, 0], '#9a9488', { tex: 'stone' });
      for (let t = 0; t < tiers; t++) {
        const s = 1 - t * 0.28, z = 0.5 + t * 2.4, ww = w * s;
        for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) H.cyl('pagoda_pillar', 'wood', 0.13, 2.0, [x * ww * 0.42, y * ww * 0.42, z], col, { seg: 10 });
        H.box('pagoda_wall', 'wood', ww * 0.7, ww * 0.7, 2.0, [0, 0, z], '#7a2a22', { tex: 'planks' });
        H.box('pagoda_roof', 'roof', ww + 1.4, ww + 1.4, 0.3, [0, 0, z + 2.0], roof, { tex: 'tiles' });
        H.cone('pagoda_roof_top', 'roof', (ww + 1.2) * 0.72, 0.8, [0, 0, z + 2.3], roof, { seg: 4, ry: Math.PI / 4 });
        for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) H.cone('pagoda_corner', 'roof', 0.16, 0.6, [x * (ww + 1.2) / 2, y * (ww + 1.2) / 2, z + 2.2], roof, { seg: 6 });
      }
      H.cyl('pagoda_spire', 'metal', 0.06, 1.4, [0, 0, 0.5 + tiers * 2.4 + 0.5], '#c9a64a', { seg: 8 });
      H.anchor(p.name, [0, -w / 2 - 1, 1.6]);
    },
    temple_gate(H, p) { // three-entrance gate (tam quan / paifang)
      const col = p.color || '#b8262e', roof = p.roof_color || '#3e4a52';
      for (const x of [-2.4, -0.9, 0.9, 2.4]) H.cyl('gate_pillar', 'wood', 0.16, 3.4, [x, 0, 0], col, { seg: 10 });
      H.box('gate_beam', 'wood', 5.6, 0.4, 0.35, [0, 0, 3.0], col);
      H.box('gate_roof', 'roof', 6.4, 1.4, 0.25, [0, 0, 3.4], roof, { tex: 'tiles' });
      H.gable('gate_roof_top', 'roof', 6.2, 1.4, 0.6, [0, 0, 3.65], roof, { tex: 'tiles' });
      if (p.text) H.text('gate_sign', p.text, 1.8, 0.5, [0, -0.25, 2.6], { bg: '#1e2a52', fg: '#f2c94c', border: '#c9a64a' });
      H.anchor(p.name, [0, -1.2, 1.8]);
    },
    church(H, p) {
      const col = p.color || '#d8cfc0';
      H.box('church_nave', 'stone', 6, 9, 5, [0, 3, 0], col, { tex: 'stone', rep: [3, 3] });
      H.gable('church_roof', 'roof', 6.6, 9.6, 3, [0, 3, 5], p.roof_color || '#5a5f6a', { tex: 'tiles' });
      H.box('church_tower', 'stone', 2.6, 2.6, 10, [0, -2, 0], col, { tex: 'stone', rep: [1, 4] });
      H.cone('church_spire', 'roof', 2.1, 5, [0, -2, 10], p.roof_color || '#5a5f6a', { seg: 4, ry: Math.PI / 4 });
      H.plane('church_rose', 'lamp', 1.2, 1.2, [0, -3.32, 6.8], glow(p.lit ? '#ffd27a' : '#6a8ab8'));
      H.box('church_door', 'wood', 1.3, 0.1, 2.6, [0, -3.32, 0], '#4a3020', { tex: 'planks' });
      H.anchor(p.name, [0, -4, 2]); H.anchor(p.name + '_tower', [0, -2, 9]);
    },
    castle_wall(H, p) {
      const len = p.len ?? 10, h = p.h ?? 5, col = p.color || '#a29a8c';
      H.box('castle_wall', 'stone', len, 1.6, h, [0, 0, 0], col, { tex: 'stone', rep: [len / 2.5, h / 2.5] });
      for (let i = 0; i < Math.floor(len / 1.2); i++) H.box('castle_merlon', 'stone', 0.6, 1.6, 0.7, [-len / 2 + 0.6 + i * 1.2, 0, h], col, { tex: 'stone' });
      H.anchor(p.name, [0, -1.5, h * 0.5]);
    },
    castle_tower(H, p) {
      const r = p.r ?? 2.2, h = p.h ?? 9, col = p.color || '#a29a8c';
      H.cyl('castle_tower', 'stone', r, h, [0, 0, 0], col, { tex: 'stone', rep: [4, 3], seg: 18 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; H.box('castle_merlon', 'stone', 0.6, 0.6, 0.7, [Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, h], col, { tex: 'stone' }); }
      if (p.roof !== false) H.cone('castle_tower_roof', 'roof', r * 1.15, 3.2, [0, 0, h + 0.2], p.roof_color || '#5a4a6a', { seg: 18 });
      H.anchor(p.name, [0, -r - 1, h * 0.6]);
    },
    watchtower(H, p) {   // camp guard tower: four legs, cabin, roof, ladder, optional searchlight
      const h = p.h ?? 5.5, col = p.color || '#6a4a30';
      for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) H.cyl('tower_leg', 'wood', 0.1, h, [x * 1.0, y * 1.0, 0], col, { seg: 8 });
      for (const z of [h * 0.35, h * 0.7]) { H.box('tower_brace', 'wood', 2.2, 0.08, 0.08, [0, -1.0, z], col); H.box('tower_brace', 'wood', 0.08, 2.2, 0.08, [1.0, 0, z], col); H.box('tower_brace', 'wood', 0.08, 2.2, 0.08, [-1.0, 0, z], col); }
      H.box('tower_floor', 'wood', 2.8, 2.8, 0.15, [0, 0, h], col, { tex: 'planks' });
      for (const [x, y, w, d] of [[0, -1.35, 2.8, 0.1], [0, 1.35, 2.8, 0.1], [-1.35, 0, 0.1, 2.8], [1.35, 0, 0.1, 2.8]]) H.box('tower_rail', 'wood', w, d, 1.0, [x, y, h + 0.15], col, { tex: 'planks' });
      for (const [x, y] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) H.cyl('tower_post', 'wood', 0.06, 2.0, [x, y, h], col, { seg: 6 });
      H.cone('tower_roof', 'roof', 2.4, 1.1, [0, 0, h + 2.0], p.roof_color || '#4a3a2c', { seg: 4, ry: Math.PI / 4 });
      if (p.snow) H.cone('tower_roof_snow', 'roof', 1.6, 0.6, [0, 0, h + 2.45], '#f4f8fc', { seg: 4, ry: Math.PI / 4 });
      for (let k = 0; k < 9; k++) H.box('tower_ladder', 'wood', 0.5, 0.05, 0.05, [0.4, -1.25, 0.4 + k * h / 9], col);
      if (p.light !== false) { H.cyl('searchlight', 'metal', 0.22, 0.4, [0.9, -1.0, h + 1.05], '#3a3a3a', { axis: 'y' }); H.plane('searchlight_lens', 'lamp', 0.36, 0.36, [0.9, -1.22, h + 1.05], glow(p.lit ? '#fff6c8' : '#9aa0a8'));
        if (p.lit) { const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 12, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
          cone.position.copy(B2T([0.9, -6.5, h - 1.5])); cone.rotation.x = -Math.PI / 2.4; cone.name = 'searchlight_beam'; cone.userData.role = 'lamp'; cone.userData.noExport = true; H.grp.add(cone);
          updaters.push((f, t) => { cone.rotation.z = Math.sin(t * 0.6 + (p.phase || 0)) * 0.6; }); } }
      H.anchor(p.name, [0, -1.6, h + 0.8]); H.anchor(p.name + '_base', [0, -1.6, 0]);
    },
    gate(H, p) {       // camp or farm gate: two posts, a top beam, optional sign text
      const w = p.w ?? 4.5, h = p.h ?? 3.6, col = p.color || '#5a3e28';
      for (const x of [-w / 2, w / 2]) H.box('gate_post', 'wood', 0.3, 0.3, h, [x, 0, 0], col);
      H.box('gate_beam', 'wood', w + 0.6, 0.3, 0.3, [0, 0, h - 0.3], col);
      if (p.text) H.text('gate_sign', p.text, Math.min(w * 0.8, 3.2), 0.55, [0, -0.2, h - 0.75], { bg: p.sign_bg || '#f2e4b8', fg: p.sign_fg || '#3a1a10' });
      if (p.doors !== false) for (const s of [-1, 1]) { H.box('gate_door', 'wood', w / 2 - 0.2, 0.08, 0.08, [s * w / 4, 0, 0.3], col); H.box('gate_door', 'wood', w / 2 - 0.2, 0.08, 0.08, [s * w / 4, 0, 1.8], col); H.box('gate_door', 'wood', 0.08, 0.08, 1.6, [s * (w / 2 - 0.3), 0, 0.3], col);
        if (p.barbed) for (let k = 0; k < 4; k++) H.box('gate_wire', 'metal', w / 2 - 0.3, 0.02, 0.02, [s * w / 4, 0, 0.6 + k * 0.35], '#5a5a5a'); }
      H.anchor(p.name, [0, -1.0, h * 0.6]); H.anchor(p.name + '_sign', [0, -0.3, h - 0.75]);
    },
    fence(H, p) {      // wooden fence along X, length len
      const len = p.len ?? 6, col = p.color || '#7a5a3e', n = Math.max(2, Math.round(len / 1.2) + 1);
      for (let i = 0; i < n; i++) H.box('fence_post', 'wood', 0.1, 0.1, 1.0, [-len / 2 + i * len / (n - 1), 0, 0], col, { cast: false });
      for (const z of [0.35, 0.75]) H.box('fence_rail', 'wood', len, 0.06, 0.1, [0, 0, z], col, { cast: false });
      H.anchor(p.name, [0, -0.8, 0.6]);
    },
    barbed_fence(H, p) { // prison camp fence: tall posts, many wires, barbs, an inward overhang
      const len = p.len ?? 10, h = p.h ?? 2.8, col = p.color || '#5a4636', n = Math.max(2, Math.round(len / 2.2) + 1);
      for (let i = 0; i < n; i++) { const x = -len / 2 + i * len / (n - 1); H.box('wire_post', 'wood', 0.14, 0.14, h, [x, 0, 0], col); H.box('wire_arm', 'wood', 0.08, 0.6, 0.08, [x, 0.22, h - 0.05], col, { rx: -0.6 }); }
      const wireM = toon('#3a3a3a');
      for (let k = 0; k < 7; k++) { const z = 0.25 + k * (h - 0.4) / 6; H.box('wire', 'metal', len, 0.025, 0.025, [0, -0.08, z], '#3a3a3a', { material: wireM, cast: false }); }
      for (let i = 0; i < len * 2.2; i++) { const x = -len / 2 + rnd() * len, z = 0.25 + Math.floor(rnd() * 7) * (h - 0.4) / 6; H.box('barb', 'metal', 0.12, 0.02, 0.02, [x, -0.08, z], '#3a3a3a', { material: wireM, cast: false, rzz: 0.8 }); }
      H.cyl('wire_coil', 'metal', 0.25, len, [0, 0.4, h + 0.15], '#4a4a4a', { axis: 'x', seg: 6, material: new THREE.MeshToonMaterial({ color: '#4a4a4a', wireframe: true }) });
      H.anchor(p.name, [0, -1.2, 1.3]);
    },
    wall(H, p) {
      const len = p.len ?? 6, h = p.h ?? 2.2, m = p.material || 'stone', col = p.color || { stone: '#a29a8c', brick: '#b5643f', plaster: '#e2d6bd', concrete: '#a9a9a4', earth: '#b89a6a' }[m];
      H.box('wall', m === 'plaster' || m === 'concrete' ? 'plaster' : 'stone', len, 0.4, h, [0, 0, 0], col, { tex: { stone: 'stone', brick: 'bricks', plaster: 'plaster', concrete: 'concrete', earth: 'dirt' }[m], rep: [len / 2.5, h / 2.5] });
      H.box('wall_cap', 'stone', len + 0.1, 0.5, 0.12, [0, 0, h], '#7a7266');
      H.anchor(p.name, [0, -0.8, h * 0.6]);
    },
    bamboo_fence(H, p) {
      const len = p.len ?? 6; for (let i = 0; i < len / 0.12; i++) H.cyl('bamboo_pole', 'wood', 0.05, 1.6 + rnd() * 0.3, [-len / 2 + i * 0.12, 0, 0], '#b8a05a', { seg: 6, cast: false });
      for (const z of [0.4, 1.2]) H.cyl('bamboo_rail', 'wood', 0.04, len, [0, -0.06, z], '#8a7a3a', { axis: 'x', seg: 6 });
      H.anchor(p.name, [0, -0.8, 0.8]);
    },
    tent(H, p) {
      const w = p.w ?? 3.2, d = p.d ?? 4, h = p.h ?? 2.2, col = p.color || '#6b7340';
      H.gable('tent_body', 'cloth', d, w, h, [0, 0, 0], col, {});
      H.plane('tent_door', 'cloth', 0.9, 1.4, [0, -d / 2 - 0.01, 0.7], toon('#3a3f22'));
      H.anchor(p.name, [0, -d / 2 - 0.8, 1]);
    },
    sandbags(H, p) {
      const len = p.len ?? 3, rows = p.rows ?? 3, col = p.color || '#b8a27a';
      for (let r = 0; r < rows; r++) for (let i = 0; i < Math.round(len / 0.55); i++) H.ball('sandbag', 'cloth', 0.3, [-len / 2 + 0.28 + i * 0.55 + (r % 2) * 0.27, 0, 0.14 + r * 0.24], col, { sz: [0.95, 0.5, 0.42], seg: 10, seg2: 6 });
      H.anchor(p.name, [0, -0.8, 0.5]);
    },
    trench(H, p) {      // a trench seen from inside: duckboard floor, a high back wall (planks + sandbag parapet), a low front lip. Actors stand at y 0..1.
      const len = p.len ?? 8, back = p.back ?? 1.25, front = p.front ?? 0.35;
      H.box('trench_floor', 'ground', len, 2.2, 0.04, [0, 0.4, 0], '#5a4632', { tex: 'mud', cast: false });
      for (let i = 0; i < Math.round(len / 0.5); i++) H.box('duckboard', 'wood', 0.08, 0.9, 0.05, [-len / 2 + 0.25 + i * 0.5, 0.45, 0.04], '#7a5a3e', { cast: false });
      H.box('trench_wall', 'wood', len, 0.18, back, [0, 1.55, 0], '#6a4e34', { tex: 'planks', rep: [len / 1.5, 1] });
      for (let i = 0; i < Math.round(len / 1.4) + 1; i++) H.box('trench_post', 'wood', 0.12, 0.12, back + 0.15, [-len / 2 + i * 1.4, 1.42, 0], '#4a3424');
      for (let r = 0; r < 3; r++) for (let i = 0; i < Math.round(len / 0.55); i++) H.ball('sandbag', 'cloth', 0.3, [-len / 2 + 0.28 + i * 0.55 + (r % 2) * 0.27, 1.7, back + 0.12 + r * 0.22], '#a8926a', { sz: [0.95, 0.5, 0.42], seg: 10, seg2: 6 });
      for (let i = 0; i < Math.round(len / 0.55); i++) H.ball('sandbag', 'cloth', 0.3, [-len / 2 + 0.28 + i * 0.55, -0.85, front * 0.5], '#9a8462', { sz: [0.95, 0.5, 0.42], seg: 10, seg2: 6 });
      H.box('trench_step', 'wood', 1.2, 0.35, 0.4, [len * 0.3, 1.25, 0], '#6a4a30', { tex: 'planks' });
      H.anchor(p.name, [0, -0.8, 0.8]); H.anchor(p.name + '_parapet', [0, 1.7, back + 0.4]); H.anchor(p.name + '_step', [len * 0.3, 1.0, 0.4]);
    },
    bunker(H, p) {
      H.box('bunker', 'stone', p.w ?? 4, p.d ?? 3, 1.8, [0, 0, 0], '#8f8f88', { tex: 'concrete' });
      H.box('bunker_slit', 'stone', 1.6, 0.1, 0.18, [0, -(p.d ?? 3) / 2 - 0.02, 1.2], '#1a1a1a');
      H.anchor(p.name, [0, -(p.d ?? 3) / 2 - 1, 1]);
    },
    flagpole(H, p) {    // plain flag: colours = 1-3 stripes (never a real political emblem)
      const h = p.h ?? 6; H.cyl('flag_pole', 'metal', 0.06, h, [0, 0, 0], '#c9ccd6', { seg: 8 });
      const cols = p.colors || ['#c23d33', '#f2f2f2'], c = document.createElement('canvas'); c.width = 96; c.height = 64; const g = c.getContext('2d');
      cols.forEach((col, i) => { g.fillStyle = col; if (p.vertical) g.fillRect(i * 96 / cols.length, 0, 96 / cols.length + 1, 64); else g.fillRect(0, i * 64 / cols.length, 96, 64 / cols.length + 1); });
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const geo = new THREE.PlaneGeometry(1.5, 1.0, 12, 1); const fm = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ map: t, side: THREE.DoubleSide }));
      fm.position.copy(B2T([0.78, 0, h - 0.55])); fm.name = 'flag_cloth'; fm.userData.role = 'cloth'; fm.castShadow = true; H.grp.add(fm);
      const base = geo.attributes.position.array.slice();
      updaters.push((f, t2) => { const a = geo.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const x = base[i] + 0.75; a[i + 2] = Math.sin(x * 4 - t2 * 5) * 0.08 * x; } geo.attributes.position.needsUpdate = true; });
      H.anchor(p.name, [0.8, -0.8, h - 0.6]);
    },
    signpost(H, p) {
      const signs = p.signs || ['→'], h = 2.4; H.cyl('signpost_pole', 'wood', 0.07, h, [0, 0, 0], '#6a4a30', { seg: 8 });
      signs.forEach((s, i) => { const m = H.text('signpost_board', s, 1.3, 0.28, [i % 2 ? -0.5 : 0.5, -0.09, h - 0.3 - i * 0.38], { bg: '#e8d6a8', fg: '#3a2010' }); m.rotation.y = (i % 2 ? 0.25 : -0.25); });
      H.anchor(p.name, [0, -0.8, h - 0.5]);
    },
    sign(H, p) {        // a board on two posts (or on a wall with wall: true)
      const w = p.w ?? 1.8, h = p.h ?? 0.7, z = p.wall ? (p.zz ?? 1.8) : (p.height ?? 1.4);
      if (!p.wall) for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) H.box('sign_post', 'wood', 0.09, 0.09, z, [x, 0.03, 0], '#6a4a30');
      H.box('sign_back', 'wood', w + 0.08, 0.05, h + 0.08, [0, 0.03, z - 0.04], '#5a3e28');
      H.text('sign_face', p.text || '', w, h, [0, -0.01, z + h / 2], { bg: p.bg || '#f2e4b8', fg: p.fg || '#3a1a10' });
      H.anchor(p.name, [0, -0.8, z + h / 2]);
    },
    notice_board(H, p) {
      H.box('board_frame', 'wood', 1.6, 0.1, 1.1, [0, 0, 1.0], '#6a4a30', { tex: 'planks' });
      for (const x of [-0.7, 0.7]) H.box('board_leg', 'wood', 0.08, 0.08, 1.0, [x, 0, 0], '#6a4a30');
      for (let i = 0; i < 5; i++) H.plane('board_paper', 'paper', 0.32, 0.42, [-0.55 + i * 0.27, -0.06, 1.25 + (i % 2) * 0.35], toon(['#f7ecd2', '#efe6cf', '#f2f2ee'][i % 3]));
      if (p.text) H.text('board_title', p.text, 1.3, 0.22, [0, -0.07, 1.98], { bg: '#3a2a1a', fg: '#f2e4b8', border: false });
      H.anchor(p.name, [0, -0.8, 1.5]);
    },
    well(H, p) { H.cyl('well_ring', 'stone', 0.7, 0.8, [0, 0, 0], '#9a948a', { tex: 'stone', seg: 16 }); for (const x of [-0.65, 0.65]) H.box('well_post', 'wood', 0.1, 0.1, 1.8, [x, 0, 0.8], '#6a4a30'); H.gable('well_roof', 'roof', 1.8, 1.4, 0.6, [0, 0, 2.5], '#8a5a3a'); H.anchor(p.name, [0, -1.0, 0.9]); },
    bridge(H, p) { const len = p.len ?? 6; H.box('bridge_deck', 'wood', len, 2, 0.15, [0, 0, 0.5], '#7a5a3e', { tex: 'planks', rep: [len, 1] }); for (const y of [-0.95, 0.95]) { H.box('bridge_rail', 'wood', len, 0.08, 0.08, [0, y, 1.4], '#6a4a30'); for (let i = 0; i <= len; i += 1.5) H.box('bridge_post', 'wood', 0.1, 0.1, 1.0, [-len / 2 + i, y, 0.5], '#6a4a30'); } H.anchor(p.name, [0, -1.5, 0.8]); },
    lamp_post(H, p) { H.cyl('lamp_post', 'metal', 0.06, 3.0, [0, 0, 0], '#2a2a30', { seg: 8 }); H.ball('lamp_globe', 'lamp', 0.2, [0, 0, 3.1], '#fff1c2', { material: glow(p.lit === false ? '#d8d0b8' : '#fff1c2') }); if (p.lit !== false) { const pl = new THREE.PointLight('#ffd890', 1.2, 7, 1.6); pl.position.copy(B2T(H.toPlan([0, 0, 3.0]))); scene.add(pl); } H.anchor(p.name, [0, -0.8, 2.2]); },
    market_stall(H, p) {
      const col = p.color || '#c23d33'; H.box('stall_counter', 'wood', 2.2, 0.8, 0.9, [0, 0, 0], '#8a6a48', { tex: 'planks' });
      for (const x of [-1.0, 1.0]) H.cyl('stall_post', 'wood', 0.05, 2.2, [x, 0.3, 0], '#6a4a30', { seg: 8 });
      H.box('stall_awning', 'cloth', 2.6, 1.6, 0.06, [0, 0.1, 2.2], col, { rx: 0.18 });
      const gc = ['#e0453a', '#f2b13c', '#7aa93c', '#c2553a', '#e8a23a', '#efe6cf'];
      for (let k = 0; k < 9; k++) H.ball('stall_goods', 'cloth', 0.1, [-0.85 + (k % 5) * 0.42, -0.15 + Math.floor(k / 5) * 0.25, 0.98], gc[k % gc.length], { seg: 8, seg2: 6 });
      H.anchor(p.name, [0, -0.8, 1.0]); H.anchor(p.name + '_behind', [0, 0.85, 0]);
    },
    cart(H, p) {
      H.box('cart_bed', 'wood', 1.8, 1.1, 0.12, [0, 0, 0.65], '#8a6a48', { tex: 'planks' }); for (const y of [-0.55, 0.55]) H.box('cart_side', 'wood', 1.8, 0.06, 0.35, [0, y, 0.77], '#7a5a3e');
      for (const y of [-0.65, 0.65]) H.cyl('cart_wheel', 'wood', 0.5, 0.1, [0, y, 0.5], '#5a3e28', { axis: 'y', seg: 14 });
      H.box('cart_shaft', 'wood', 1.6, 0.06, 0.06, [-1.6, 0.3, 0.55], '#6a4a30'); H.box('cart_shaft', 'wood', 1.6, 0.06, 0.06, [-1.6, -0.3, 0.55], '#6a4a30');
      if (p.load) for (let k = 0; k < 4; k++) H.ball('cart_load', 'cloth', 0.3, [-0.5 + k * 0.35, (k % 2) * 0.2 - 0.1, 1.0], p.load === 'hay' ? '#d9c070' : '#d9cfa8', { sz: [1, 0.8, 0.6] });
      H.anchor(p.name, [0, -1.2, 0.9]);
    },
    bicycle(H, p) { const c = p.color || '#2a3a5a'; for (const x of [-0.5, 0.5]) H.cyl('bike_wheel', 'metal', 0.34, 0.04, [x, 0, 0.34], '#2a2a2a', { axis: 'y', seg: 18 }); H.box('bike_frame', 'metal', 1.0, 0.04, 0.05, [0, 0, 0.6], c, { rzz: 0.15 }); H.box('bike_seat', 'cloth', 0.2, 0.1, 0.05, [-0.25, 0, 0.85], '#3a2a1a'); H.box('bike_bar', 'metal', 0.05, 0.45, 0.05, [0.45, 0, 0.92], '#2a2a2a'); H.anchor(p.name, [0, -0.8, 0.6]); },
    haystack(H, p) { H.cone('haystack', 'foliage', 1.2, 2.0, [0, 0, 0], '#d9c070', { tex: 'thatch', seg: 12 }); H.anchor(p.name, [0, -1.4, 0.8]); },
    woodpile(H, p) { for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) H.cyl('log', 'wood', 0.13, 1.4, [-0.65 + i * 0.27 + r * 0.13, 0, 0.13 + r * 0.24], '#8a5a36', { axis: 'y', seg: 8 }); H.anchor(p.name, [0, -0.8, 0.4]); },
    campfire(H, p) {
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const l = H.cyl('fire_log', 'wood', 0.07, 0.9, [Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.1], '#5a3e28', { axis: 'x', seg: 6 }); l.rotation.y = a; }
      const fl = []; for (let i = 0; i < 3; i++) fl.push(H.cone('fire_flame', 'lamp', 0.22 - i * 0.05, 0.7 - i * 0.12, [0, 0, 0.1], ['#ff8a2a', '#ffc44a', '#fff1a8'][i], { material: glow(['#ff8a2a', '#ffc44a', '#fff1a8'][i]), cast: false }));
      const pl = new THREE.PointLight('#ff9a4a', 2.2, 7, 1.6); pl.position.copy(B2T(H.toPlan([0, 0, 0.7]))); scene.add(pl);
      updaters.push((f, t) => { fl.forEach((m, i) => { m.scale.y = 1 + 0.18 * Math.sin(t * 13 + i * 2); m.scale.x = m.scale.z = 1 + 0.08 * Math.sin(t * 9 + i); }); pl.intensity = 2.0 + 0.4 * Math.sin(t * 11); });
      H.anchor(p.name, [0, -1.0, 0.4]);
    },
    // ============ vehicles
    truck(H, p) {
      const col = p.color || '#5a6040'; H.box('truck_cab', 'metal', 1.8, 2.0, 1.4, [1.9, 0, 0.7], col); H.box('truck_hood', 'metal', 1.0, 1.7, 0.8, [3.2, 0, 0.7], col);
      H.box('truck_bed', 'metal', 3.6, 2.1, 0.5, [-0.8, 0, 0.7], col); if (p.canvas !== false) H.gable('truck_canvas', 'cloth', 3.6, 2.1, 1.3, [-0.8, 0, 1.2], '#7a7a54');
      H.plane('truck_window', 'glass', 1.4, 0.55, [1.9, -1.01, 1.75], toon('#9fc0d8'), { ry: 0 }); for (const [x, y] of [[-1.8, -1], [-1.8, 1], [0.2, -1], [0.2, 1], [3.0, -0.95], [3.0, 0.95]]) H.cyl('truck_wheel', 'metal', 0.45, 0.32, [x, y, 0.45], '#2a2a2a', { axis: 'y', seg: 14 });
      H.anchor(p.name, [0, -2.2, 1.2]);
    },
    jeep(H, p) { const col = p.color || '#5a6040'; H.box('jeep_body', 'metal', 3.2, 1.6, 0.7, [0, 0, 0.5], col); H.box('jeep_hood', 'metal', 1.0, 1.5, 0.25, [1.1, 0, 1.2], col); H.box('jeep_screen', 'glass', 0.05, 1.4, 0.5, [0.5, 0, 1.2], '#9fc0d8'); for (const [x, y] of [[-1, -0.8], [-1, 0.8], [1.1, -0.8], [1.1, 0.8]]) H.cyl('jeep_wheel', 'metal', 0.38, 0.28, [x, y, 0.38], '#2a2a2a', { axis: 'y', seg: 14 }); H.anchor(p.name, [0, -1.6, 0.9]); },
    tank(H, p) {
      const col = p.color || '#5f6648'; H.box('tank_hull', 'metal', 5.2, 2.8, 1.1, [0, 0, 0.5], col); for (const y of [-1.45, 1.45]) { H.box('tank_track', 'metal', 5.6, 0.6, 0.9, [0, y, 0.15], '#3a3a36'); for (let i = 0; i < 6; i++) H.cyl('tank_wheel', 'metal', 0.36, 0.62, [-2.2 + i * 0.88, y, 0.55], '#4a4a44', { axis: 'y', seg: 12 }); }
      const tur = H.cyl('tank_turret', 'metal', 1.05, 0.75, [0, 0, 1.6], col, { seg: 16 }); H.cyl('tank_gun', 'metal', 0.1, 3.0, [2.0, 0, 2.0], '#4a4a44', { axis: 'x', seg: 10 });
      H.anchor(p.name, [0, -2.6, 1.4]); H.anchor(p.name + '_gun', [3.4, 0, 2.0]);
    },
    cannon(H, p) { H.cyl('cannon_barrel', 'metal', 0.14, 2.2, [0.6, 0, 0.9], '#3a3a36', { axis: 'x', seg: 12, r2: 0.1 }); for (const y of [-0.5, 0.5]) H.cyl('cannon_wheel', 'wood', 0.6, 0.1, [0, y, 0.6], '#6a4a30', { axis: 'y', seg: 14 }); H.box('cannon_trail', 'wood', 1.6, 0.2, 0.15, [-0.9, 0, 0.35], '#6a4a30', { rzz: 0.25 }); H.anchor(p.name, [0, -1.2, 0.8]); },
    train_wagon(H, p) { const col = p.color || '#7a3a2a'; H.box('wagon_body', 'wood', 7, 2.6, 2.6, [0, 0, 0.9], col, { tex: 'planks', rep: [5, 2] }); H.box('wagon_roof', 'metal', 7.2, 2.8, 0.15, [0, 0, 3.5], '#4a4a4a'); H.box('wagon_door', 'wood', 1.6, 0.08, 2.0, [0, -1.32, 1.1], '#5a2a1a', { tex: 'planks' }); for (const x of [-2.5, -1.6, 1.6, 2.5]) for (const y of [-1, 1]) H.cyl('wagon_wheel', 'metal', 0.45, 0.15, [x, y, 0.45], '#2a2a2a', { axis: 'y', seg: 14 }); H.anchor(p.name, [0, -2.4, 1.6]); },
    locomotive(H, p) { const col = p.color || '#2a2a30'; H.cyl('loco_boiler', 'metal', 1.0, 5, [0.5, 0, 2.0], col, { axis: 'x', seg: 16 }); H.box('loco_cab', 'metal', 2.0, 2.4, 2.6, [-2.6, 0, 1.0], col); H.cyl('loco_chimney', 'metal', 0.3, 1.2, [2.4, 0, 2.8], '#1a1a1a', { r2: 0.45 }); for (const x of [-2.4, -0.8, 0.8, 2.2]) for (const y of [-0.9, 0.9]) H.cyl('loco_wheel', 'metal', 0.6, 0.15, [x, y, 0.6], '#8a2a2a', { axis: 'y', seg: 16 }); H.anchor(p.name, [0, -2.2, 1.8]); },
    boat(H, p) {      // small wooden boat / sampan: a real hull; roof = woven tunnel roof; oars, crew (cut-outs), row (true = always rowing)
      const L = p.len ?? 4.5, B = p.beam ?? 1.35, DR = 0.25, D = 0.6 - DR;
      const half = hull(H, L, B, [[-L / 2, 0.85], [-L / 2 + 0.35, 0.25], [-L / 4, 0], [L / 4, 0], [L / 2 - 0.3, 0.3], [L / 2 + 0.15, 0.95], [L / 2 - 0.4, 0.7], [L / 4, 0.6], [-L / 4, 0.6], [-L / 2 + 0.5, 0.75]], p.color || '#7a5a3e', DR, 0.6);
      H.box('boat_deck', 'wood', L * 0.55, B * 0.8, 0.03, [0, 0, D + 0.01], '#9a7a50', { tex: 'planks' });
      if (p.roof) H.cyl('boat_roof', 'foliage', B * 0.46, L * 0.38, [-L * 0.05, 0, D + 0.12], '#b8995a', { axis: 'x', seg: 12, tex: 'thatch' });
      if (p.oars) oarsOn(H, p, [{ x: -L * 0.18, half: half(-L * 0.18, 0.5), z: D + 0.05 }]);
      for (let i = 0; i < (p.crew ?? 0); i++) crewSprite(H.grp, [L * (0.2 - i * 0.35), 0, D], { body: p.crew_color || '#6a4a30', head: p.crew_hat || 'conical', hat: p.crew_hat_color || '#d9c48a', arms: 'down', h: 1.2 });
      H.fx = { fire: [[0, 0, D, 0.8]], smoke: [0, 0, D + 1], splash: [L / 2 - 0.2, 0, 0.1] };
      H.anchor(p.name, [0, -1.2, 0.6]);
    },
    junk(H, p) {      // a war junk (Chinese / Yuan / Japanese / pirate): high stern castle, battened sails, pennants, oars, shields, painted eyes, crew
      const L = p.len ?? 11, B = p.beam ?? 3.0, DR = 0.55, D = 1.25 - DR;
      const half = hull(H, L, B, [[-L / 2, 2.5], [-L / 2 + 0.35, 0.55], [-L / 4, 0.0], [L / 4, 0.0], [L / 2 - 0.35, 0.65], [L / 2, 1.75], [L / 2 - 0.7, 1.7], [L / 4, 1.25], [-L / 4, 1.25], [-L / 2 + 1.9, 1.7], [-L / 2 + 0.5, 2.45]], p.color || '#6b4a2e', DR, 1.25);
      H.box('junk_deck', 'wood', L * 0.52, B * 0.86, 0.05, [0, 0, D + 0.01], p.deck || '#9a7a50', { tex: 'planks' });
      for (const sd of [-1, 1]) H.box('junk_rail', 'wood', L * 0.55, 0.08, 0.08, [0, sd * B * 0.43, D + 0.5], '#4a3020');
      const shc = p.shields || ['#8a1f1a', '#2a2a2a', '#c9a030'];
      for (const sd of [-1, 1]) for (let i = 0; i < 7; i++) { const x = -L / 4 + 0.4 + i * (L / 2 - 0.8) / 6, m = new THREE.Mesh(new THREE.CircleGeometry(0.27, 18), toon(shc[i % shc.length])); m.position.copy(B2T([x, sd * (half(x, 1.4) + 0.03), D + 0.2])); if (sd > 0) m.rotation.y = Math.PI; m.name = 'shield'; m.userData.role = 'paint'; H.grp.add(m); }
      for (const sd of [-1, 1]) { const ex = L / 2 - 1.1, hw = half(ex, 1.15) + 0.04;
        for (const [r, c, dd] of [[0.27, '#f4efe2', 0], [0.12, '#1a1a1a', 0.015]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 18), toon(c)); m.position.copy(B2T([ex, sd * (hw + dd), 1.15 - DR])); if (sd > 0) m.rotation.y = Math.PI; m.name = 'boat_eye'; m.userData.role = 'paint'; H.grp.add(m); } }
      H.box('junk_castle', 'wood', 2.2, B * 0.62, 1.3, [-L / 2 + 1.6, 0, 1.7 - DR], p.castle || '#7a4a2a', { tex: 'planks' });
      H.gable('junk_castle_roof', 'roof', 2.7, B * 0.82, 0.7, [-L / 2 + 1.6, 0, 3.0 - DR], p.roof || '#8a2a1e');
      for (const sd of [-1, 1]) H.box('junk_window', 'wood', 0.5, 0.05, 0.35, [-L / 2 + 1.6, sd * B * 0.32, 2.2 - DR], '#2a1a12');
      const masts = p.masts || (L > 9 ? [[0.6, 9.5, 1.0], [L * 0.3, 7, 0.72], [-L * 0.28, 6, 0.55]] : [[0.4, 7, 0.9]]), sm = battenSail(p.sail || '#a87a52');
      for (const [mx, mh, k] of masts) { H.cyl('mast', 'wood', 0.11, mh, [mx, 0, D], '#5a3e28', { seg: 8 }); sail(H, mx, D, mh, L * 0.42 * k, k, sm, p.trim ?? 22);
        pennant(H.grp, [mx, 0, D + mh - 0.3], 1.4 * k + 0.5, 0.55, [p.flag || '#d8a020'], true); }
      const no = p.oars ?? 6; oarsOn(H, p, Array.from({ length: no }, (_, i) => { const x = -L / 5 + i * (L * 0.42) / Math.max(1, no - 1); return { x, half: half(x, 1.0), z: 1.0 - DR }; }));
      for (let i = 0; i < (p.crew ?? 8); i++) crewSprite(H.grp, [R(-L / 4, L / 4), R(-B / 4, B / 4), D + 0.03], { body: p.crew_color || '#4a5a7a', head: p.crew_hat || 'helmet', hat: p.crew_hat_color || '#7a6a4a', h: 1.25 });
      H.fx = { fire: [[R(-1, 1), 0, D, 1.2], [-L / 2 + 1.6, 0, 3.0 - DR, 0.9]], smoke: [0, 0, D + 1.5], splash: [L / 2 - 0.3, 0, 0.1] };
      H.anchor(p.name, [0, -B, 1.2]); H.anchor(p.name + '_deck', [0, 0, D]);
    },
    war_boat(H, p) {  // a long light oared war boat (Đại Việt and other river navies): low hull, many oars, a big flag, round shields, crew
      const L = p.len ?? 9, B = p.beam ?? 1.9, DR = 0.35, D = 0.85 - DR;
      const half = hull(H, L, B, [[-L / 2, 1.3], [-L / 2 + 0.4, 0.4], [-L / 4, 0], [L / 4, 0], [L / 2 - 0.4, 0.45], [L / 2 + 0.25, 1.5], [L / 2 - 0.5, 1.05], [L / 4, 0.85], [-L / 4, 0.85], [-L / 2 + 0.8, 1.1]], p.color || '#7a5232', DR, 0.85);
      H.box('boat_deck', 'wood', L * 0.62, B * 0.8, 0.04, [0, 0, D + 0.01], '#9a7a50', { tex: 'planks' });
      const shc = p.shields || ['#b8262e', '#e8b830'];
      for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) { const x = -L / 4 + i * (L / 2) / 5, m = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), toon(shc[i % shc.length])); m.position.copy(B2T([x, sd * (half(x, 0.95) + 0.03), D + 0.12])); if (sd > 0) m.rotation.y = Math.PI; m.name = 'shield'; m.userData.role = 'paint'; H.grp.add(m); }
      H.cyl('flag_pole', 'wood', 0.05, 4.2, [-L / 2 + 0.9, 0, D], '#5a3e28', { seg: 6 }); pennant(H.grp, [-L / 2 + 0.9, 0, D + 3.9], 1.7, 1.0, p.colors || ['#c23d33', '#e8b830']);
      if (p.sail) { H.cyl('mast', 'wood', 0.08, 5, [0.6, 0, D], '#5a3e28', { seg: 6 }); sail(H, 0.6, D, 5, L * 0.3, 0.7, battenSail(typeof p.sail === 'string' ? p.sail : '#c9a46a'), p.trim ?? 18); }
      const no = p.oars ?? 7; oarsOn(H, p, Array.from({ length: no }, (_, i) => { const x = -L / 3.2 + i * (L * 0.6) / Math.max(1, no - 1); return { x, half: half(x, 0.7), z: 0.7 - DR }; }));
      for (let i = 0; i < (p.crew ?? 6); i++) crewSprite(H.grp, [-L / 3 + i * (L * 0.62) / Math.max(1, (p.crew ?? 6) - 1), R(-0.2, 0.2), D + 0.03], { body: p.crew_color || '#6a3a2a', head: p.crew_hat || 'band', hat: p.crew_hat_color || '#8a1f1a', h: 1.2 });
      H.fx = { fire: [[0, 0, D, 0.9]], smoke: [0, 0, D + 1.2], splash: [L / 2 - 0.2, 0, 0.1] };
      H.anchor(p.name, [0, -B, 0.9]); H.anchor(p.name + '_deck', [0, 0, D]);
    },
    ship(H, p) { const col = p.color || '#3a3a44'; H.box('ship_hull', 'metal', 16, 4, 2.4, [0, 0, -0.5], col); H.box('ship_deck', 'wood', 15.5, 3.8, 0.1, [0, 0, 1.9], '#8a6a48', { tex: 'planks' }); H.box('ship_bridge', 'metal', 3.5, 3, 2.4, [-2, 0, 2.0], '#e8e4da'); H.cyl('ship_funnel', 'metal', 0.6, 2.4, [1.5, 0, 2.0], p.funnel || '#b83a2a', { seg: 14 }); H.cyl('ship_mast', 'metal', 0.08, 6, [5, 0, 2], '#2a2a2a', { seg: 6 }); H.anchor(p.name, [0, -3.5, 2.5]); },
    plane(H, p) { const col = p.color || '#6a7a5a'; H.cyl('plane_body', 'metal', 0.45, 6, [0, 0, 1.4], col, { axis: 'x', seg: 12, r2: 0.25 }); H.box('plane_wing', 'metal', 1.3, 9, 0.12, [0.6, 0, 1.3], col); H.box('plane_tail', 'metal', 0.8, 2.6, 0.08, [-2.7, 0, 1.6], col); H.box('plane_fin', 'metal', 0.7, 0.08, 0.9, [-2.8, 0, 1.6], col); const prop = H.box('plane_prop', 'metal', 0.06, 2.0, 0.14, [3.05, 0, 1.4], '#2a2a2a'); updaters.push((f, t) => { prop.rotation.x = t * 40; }); for (const y of [-1.2, 1.2]) H.cyl('plane_wheel', 'metal', 0.25, 0.15, [0.6, y, 0.25], '#2a2a2a', { axis: 'y' }); H.anchor(p.name, [0, -3, 1.4]); },
    car(H, p) { const col = p.color || '#2a2a30'; H.box('car_body', 'metal', 4.2, 1.7, 0.75, [0, 0, 0.35], col); H.box('car_top', 'metal', 2.2, 1.55, 0.7, [-0.3, 0, 1.1], col); H.box('car_window', 'glass', 2.0, 1.58, 0.45, [-0.3, 0, 1.18], '#9fc0d8'); for (const [x, y] of [[-1.3, -0.85], [-1.3, 0.85], [1.3, -0.85], [1.3, 0.85]]) H.cyl('car_wheel', 'metal', 0.36, 0.22, [x, y, 0.36], '#1a1a1a', { axis: 'y', seg: 14 }); H.anchor(p.name, [0, -1.8, 0.9]); },
    // ============ nature
    pine(H, p) { pine(H, [0, 0], p.h ?? 4.5, p.color || '#355e3a', !!p.snow); H.anchor(p.name, [0, -1, 1.5]); },
    tree(H, p) { const h = p.h ?? 4; H.cyl('tree_trunk', 'wood', 0.18, h * 0.55, [0, 0, 0], '#6a4a35', { seg: 8, r2: 0.13 }); for (let k = 0; k < 4; k++) H.ball('tree_leaf', 'foliage', h * (0.28 - k * 0.03), [R(-0.4, 0.4), R(-0.3, 0.3), h * (0.6 + k * 0.1)], p.color || ['#4e7d43', '#5f8f4a', '#46733d'][k % 3], { seg: 10, seg2: 8 }); if (p.snow) H.ball('tree_snow', 'foliage', h * 0.18, [0, 0, h * 0.92], '#f4f8fc', { sz: [1.4, 1.4, 0.5] }); H.anchor(p.name, [0, -1, 1.5]); },
    palm(H, p) { pine(H, [0, 0], p.h ?? 5, p.color || '#3f7a3a', false, 'palm'); H.anchor(p.name, [0, -1, 2]); },
    bamboo(H, p) { const n = p.n ?? 9; for (let i = 0; i < n; i++) { const x = R(-0.7, 0.7), y = R(-0.5, 0.5), h = R(4, 6.5); const st = H.cyl('bamboo_stem', 'foliage', 0.05, h, [x, y, 0], '#7aa040', { seg: 6, cast: false }); st.rotation.z = R(-0.08, 0.08); for (let k = 0; k < 4; k++) H.ball('bamboo_leaf', 'foliage', 0.4, [x + R(-0.4, 0.4), y, h * (0.55 + k * 0.12)], '#5f9040', { sz: [1.6, 0.3, 0.4], seg: 6, seg2: 4, cast: false }); } H.anchor(p.name, [0, -1, 1.5]); },
    banana(H, p) { H.cyl('banana_trunk', 'foliage', 0.14, 2.2, [0, 0, 0], '#8aa050', { seg: 8 }); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const lf = H.box('banana_leaf', 'foliage', 1.8, 0.55, 0.04, [Math.cos(a) * 0.8, Math.sin(a) * 0.8, 2.2], '#5f9a40'); lf.rotation.y = -a; lf.rotation.z = 0.5; } H.anchor(p.name, [0, -1, 1.2]); },
    bush(H, p) { for (let k = 0; k < 4; k++) H.ball('bush', 'foliage', R(0.35, 0.6), [R(-0.4, 0.4), R(-0.3, 0.3), 0.35], p.color || '#4e7d43', { seg: 9, seg2: 7, sz: [1, 1, 0.8] }); if (p.snow) H.ball('bush_snow', 'foliage', 0.5, [0, 0, 0.7], '#f4f8fc', { sz: [1.4, 1.2, 0.35] }); H.anchor(p.name, [0, -0.8, 0.4]); },
    rock(H, p) { const s = p.size ?? 0.8; H.ball('rock', 'stone', s, [0, 0, s * 0.3], p.color || '#8a8478', { seg: 6, seg2: 5, sz: [1.3, 1, 0.75] }); H.anchor(p.name, [0, -s - 0.5, s * 0.6]); },
    grass(H, p) { const n = p.n ?? 40, r = p.r ?? 2; for (let i = 0; i < n; i++) H.cone('grass_tuft', 'foliage', 0.06, R(0.2, 0.45), [R(-r, r), R(-r, r), 0], p.color || '#6f9a4a', { seg: 4, cast: false }); },
    flowers(H, p) { const n = p.n ?? 24, r = p.r ?? 1.5, cols = ['#e04a5a', '#f2c94c', '#ffffff', '#c86ad8']; for (let i = 0; i < n; i++) { const x = R(-r, r), y = R(-r, r); H.cyl('flower_stem', 'foliage', 0.01, 0.3, [x, y, 0], '#4e7d43', { seg: 4, cast: false }); H.ball('flower', 'foliage', 0.05, [x, y, 0.32], cols[i % 4], { seg: 6, seg2: 4, cast: false }); } },
    mountain(H, p) { const h = p.h ?? 12, r = p.r ?? 10; H.cone('mountain', 'stone', r, h, [0, 0, -0.5], p.color || '#7d8a74', { seg: 8 }); if (p.snow !== false) H.cone('mountain_snow', 'stone', r * 0.35, h * 0.35, [0, 0, h * 0.65 - 0.5], '#f4f8fc', { seg: 8 }); },
    hill(H, p) { H.ball('hill', 'ground', p.r ?? 6, [0, 0, -(p.r ?? 6) * 0.6], p.color || '#8aa866', { sz: [1.6, 1, 0.5], seg: 18 }); },
    rice_field(H, p) {  // flooded paddy with rows of seedlings, along X
      const w = p.w ?? 10, d = p.d ?? 6; H.box('paddy_water', 'water', w, d, 0.04, [0, 0, 0.01], '#7fb0a8', { cast: false });
      H.box('paddy_dike', 'ground', w + 0.4, 0.35, 0.18, [0, -d / 2, 0], '#8a7a5a', { tex: 'dirt' }); H.box('paddy_dike', 'ground', w + 0.4, 0.35, 0.18, [0, d / 2, 0], '#8a7a5a', { tex: 'dirt' });
      const gm = toon(p.ripe ? '#d9b84a' : '#7fbf4a');
      for (let r = 0; r < Math.floor(d / 0.4); r++) for (let i = 0; i < Math.floor(w / 0.35); i++) H.cone('paddy_rice', 'foliage', 0.06, p.ripe ? 0.55 : 0.32, [-w / 2 + 0.2 + i * 0.35 + (r % 2) * 0.17, -d / 2 + 0.3 + r * 0.4, 0], '#7fbf4a', { material: gm, seg: 4, cast: false });
      H.anchor(p.name, [0, -d / 2 - 0.8, 0.3]);
    },
    river(H, p) {     // a river along X: water that takes the sky's colours (unlit: it reads as water under every light), flowing ripples, muddy banks
      const len = p.len ?? 30, w = p.w ?? 5, Lc = ctx.light || {}, deep = new THREE.Color(p.color || '#24587a'), top = new THREE.Color(Lc.top || '#6a9ad0'), hor = new THREE.Color(Lc.hor || '#cfe0ee'), base = deep.clone().lerp(top, 0.35);
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#' + base.getHexString(); g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 80; i++) { const y = rnd() * 256, x = rnd() * 256, l = 6 + rnd() * 22; g.strokeStyle = `rgba(${Math.round(200 + 55 * hor.r)},${Math.round(200 + 55 * hor.g)},${Math.round(200 + 55 * hor.b)},${0.05 + rnd() * 0.12})`; g.lineWidth = 1.5 + rnd() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.stroke(); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(len / 9, w / 6); t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len, w), p.lit ? toon('#ffffff', { map: t }) : new THREE.MeshBasicMaterial({ map: t, color: '#' + new THREE.Color('#ffffff').lerp(hor, 0.25).getHexString() }));
      m.rotation.x = -Math.PI / 2; m.position.copy(B2T([0, 0, 0.03])); m.name = 'river'; m.userData.role = 'water'; m.receiveShadow = true; H.grp.add(m);
      for (const y of [-w / 2, w / 2]) H.box('river_bank', 'ground', len, 1.0, 0.08, [0, y, 0], '#76664a', { tex: 'mud', cast: false });
      updaters.push((f, tt) => { t.offset.x = -tt * (p.flow ?? 0.05); }); H.anchor(p.name, [0, 0, 0.1]);
    },
    reeds(H, p) {     // a clump of reeds / rushes (river banks, marsh)
      const n = p.n ?? 26, r = p.r ?? 1.2, k = (p.h ?? 1.4) / 1.4;
      for (let i = 0; i < n; i++) { const x = R(-r, r), y = R(-r * 0.6, r * 0.6), h = R(0.9, 1.9) * k; const c = H.cone('reed', 'foliage', 0.035, h, [x, y, 0], ['#9fb35a', '#b8b868', '#8aa04a'][i % 3], { seg: 4, cast: false }); c.rotation.z = R(-0.18, 0.18); c.rotation.x = R(-0.12, 0.12); if (i % 4 === 0) H.ball('reed_head', 'foliage', 0.06, [x, y, h], '#c9b07a', { sz: [1, 1, 2.4], seg: 5, seg2: 4, cast: false }); }
      H.anchor(p.name, [0, -r - 0.5, 0.6]);
    },
    mangrove(H, p) {  // a mangrove tree (cây đước / sú vẹt): arching stilt roots, dense dark canopy - estuaries, tidal rivers
      const h = p.h ?? 3.4, col = p.color || '#3f6b3c';
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + R(0, 0.5); const rt = H.cyl('mangrove_root', 'wood', 0.05, 1.5, [Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0], '#5a4a36', { seg: 5, cast: false }); rt.rotation.z = Math.cos(a) * 0.5; rt.rotation.x = Math.sin(a) * 0.5; }
      H.cyl('mangrove_trunk', 'wood', 0.12, h * 0.5, [0, 0, 0.9], '#5a4a36', { seg: 6 });
      for (let k = 0; k < 5; k++) H.ball('mangrove_leaf', 'foliage', R(0.8, 1.3) * h / 3.4, [R(-0.9, 0.9), R(-0.6, 0.6), h * R(0.62, 0.9)], [col, shade3(col, 1.15), shade3(col, 0.85)][k % 3], { seg: 8, seg2: 6, sz: [1.2, 1.1, 0.8] });
      H.anchor(p.name, [0, -1.6, 1.2]);
    },
    karst(H, p) { karst(H, [0, 0], p.h ?? 22, p.r ?? 6, p.color, p.top); H.anchor(p.name, [0, -(p.r ?? 6) - 1, 2]); },   // one limestone tower (islands in a bay, mountains of Ninh Binh)
    troops(H, p) {    // a crowd of small cut-out people (an army on a far bank, villagers on a hill) in an area around `at`
      const n = p.n ?? 20, [x0, y0, x1, y1] = p.area || [-3, -1, 3, 1], cols = p.colors || ['#6a3a2a', '#7a4a2a', '#5a3a2a'], arms = p.arms || 'mix';
      for (let i = 0; i < n; i++) crewSprite(H.grp, [R(x0, x1), R(y0, y1), 0], { body: cols[i % cols.length], head: p.head || 'band', hat: p.hat || '#8a1f1a', arms: arms === 'mix' ? (i % 3 === 0 ? 'up' : 'spear') : arms, h: R(1.5, 1.75) });
      H.anchor(p.name, [0, y0 - 1, 0.8]);
    },
    fire_fx(H, p) { flamesAt(H.grp, [0, 0, p.z0 ?? 0], p.t ?? 0, p.size ?? 1); if (p.smoke !== false) smokeAt(H.grp, [0, 0, (p.z0 ?? 0) + 1.2], (p.t ?? 0) + 0.3, p.size ?? 1); H.anchor(p.name, [0, -1.5, 0.8]); },   // a fire (burning ruins, a signal fire); t = start (s)
    smoke_fx(H, p) { smokeAt(H.grp, [0, 0, p.z0 ?? 0], p.t ?? 0, p.size ?? 1, p.color || '#4a4440'); H.anchor(p.name, [0, -1.5, 1]); },     // a column of smoke (battle, chimney, signal)
    splash_fx(H, p) { splashAt(H.grp, [0, 0, 0.1], p.t ?? 0, p.size ?? 1, p.loop ?? 0); H.anchor(p.name, [0, -1.5, 0.5]); },             // water thrown up (a shell, a fall); loop = repeat every N s
    // ============ interior
    table(H, p) { const w = p.w ?? 1.7, d = p.d ?? 0.95, h = p.h ?? 0.76, col = p.color || '#8a6a48'; H.box('table_top', 'wood', w, d, 0.08, [0, 0, h - 0.08], col, { tex: 'planks' }); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) H.box('table_leg', 'wood', 0.08, 0.08, h - 0.08, [sx * (w / 2 - 0.08), sy * (d / 2 - 0.08), 0], '#5a3e28'); H.anchor(p.name, [0, -d / 2 - 0.6, h]); H.anchor(p.name + '_top', [0, 0, h]); H.anchor(p.name + '_behind', [0, d / 2 + 0.45, 0]); },
    chair(H, p) { const col = p.color || '#7a5a3e'; H.box('chair_seat', 'wood', 0.46, 0.46, 0.06, [0, 0, 0.44], col); H.box('chair_back', 'wood', 0.46, 0.06, 0.5, [0, 0.2, 0.5], col); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) H.box('chair_leg', 'wood', 0.05, 0.05, 0.44, [sx * 0.19, sy * 0.19, 0], '#5a3e28'); H.anchor(p.name, [0, -0.4, 0.5]); H.anchor(p.name + '_sit', [0, -0.12, 0]); },
    desk(H, p) { const col = p.color || '#7a4a2f'; H.box('desk_top', 'wood', 1.8, 0.85, 0.07, [0, 0, 0.76], col, { tex: 'planks' }); H.box('desk_drawers', 'wood', 0.5, 0.8, 0.72, [0.62, 0, 0.04], col, { tex: 'planks' }); H.box('desk_side', 'wood', 0.07, 0.8, 0.76, [-0.85, 0, 0], col); if (p.lamp !== false) { H.cyl('desk_lamp_stand', 'metal', 0.04, 0.4, [-0.6, 0.2, 0.83], '#2f4a3a', { seg: 8 }); H.cone('desk_lamp_shade', 'metal', 0.16, 0.16, [-0.6, 0.2, 1.18], '#2f6a4a', { seg: 12 }); H.ball('lamp_globe', 'lamp', 0.06, [-0.6, 0.2, 1.16], '#fff1c2', { material: glow('#fff1c2') }); const pl = new THREE.PointLight('#ffd890', 0.9, 3.5, 1.6); pl.position.copy(B2T(H.toPlan([-0.6, 0.1, 1.1]))); scene.add(pl); } if (p.papers !== false) for (let i = 0; i < 3; i++) H.box('desk_paper', 'paper', 0.3, 0.4, 0.01, [-0.1 + i * 0.12, -0.05, 0.835 + i * 0.005], '#f7ecd2', { rz: R(-0.3, 0.3) }); H.anchor(p.name, [0, -0.6, 0.8]); H.anchor(p.name + '_top', [0, 0, 0.83]); H.anchor(p.name + '_behind', [0, 0.88, 0]); },
    bench(H, p) { const len = p.len ?? 1.8; H.box('bench_seat', 'wood', len, 0.42, 0.07, [0, 0, 0.44], p.color || '#8a6a48', { tex: 'planks' }); for (const x of [-len / 2 + 0.15, len / 2 - 0.15]) H.box('bench_leg', 'wood', 0.08, 0.38, 0.44, [x, 0, 0], '#5a3e28'); H.anchor(p.name, [0, -0.5, 0.5]); H.anchor(p.name + '_sit', [0, -0.1, 0]); },
    bunk(H, p) {        // two-level wooden bunk bed with blankets
      const col = p.color || '#7a5a3e', bl = p.blanket || '#6a6a5a';
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) H.box('bunk_post', 'wood', 0.08, 0.08, 1.9, [sx * 0.95, sy * 0.42, 0], col);
      for (const z of [0.35, 1.35]) { H.box('bunk_frame', 'wood', 2.0, 0.9, 0.08, [0, 0, z], col, { tex: 'planks' }); H.box('bunk_mattress', 'cloth', 1.9, 0.82, 0.12, [0, 0, z + 0.08], '#d9cfa8'); H.box('bunk_blanket', 'cloth', 1.2, 0.84, 0.06, [0.3, 0, z + 0.2], bl); H.box('bunk_pillow', 'cloth', 0.35, 0.6, 0.1, [-0.75, 0, z + 0.2], '#efe6cf'); }
      H.anchor(p.name, [0, -0.9, 0.6]); H.anchor(p.name + '_top', [0, -0.5, 1.6]);
    },
    bed(H, p) { H.box('bed_frame', 'wood', 1.9, 1.2, 0.35, [0, 0, 0], p.color || '#7a5a3e'); H.box('bed_mattress', 'cloth', 1.85, 1.15, 0.2, [0, 0, 0.35], '#efe4cc'); H.box('bed_blanket', 'cloth', 1.3, 1.18, 0.08, [0.3, 0, 0.55], p.blanket || '#8a3a3a'); H.box('bed_pillow', 'cloth', 0.4, 0.8, 0.14, [-0.7, 0, 0.55], '#f7f0de'); H.anchor(p.name, [0, -1.0, 0.6]); },
    stove(H, p) {       // iron barrack stove with a pipe and a warm glow
      H.cyl('stove_body', 'metal', 0.32, 0.8, [0, 0, 0.15], '#2a2a2a', { seg: 14 }); for (const [x, y] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) H.box('stove_leg', 'metal', 0.05, 0.05, 0.15, [x, y, 0], '#1a1a1a');
      H.cyl('stove_pipe', 'metal', 0.07, 2.4, [0, 0, 0.95], '#2a2a2a', { seg: 8 }); const fire = H.plane('stove_fire', 'lamp', 0.24, 0.16, [0, -0.33, 0.45], glow('#ff9a3a'));
      const pl = new THREE.PointLight('#ff9a4a', 1.6, 5, 1.6); pl.position.copy(B2T(H.toPlan([0, -0.6, 0.6]))); scene.add(pl); updaters.push((f, t) => { pl.intensity = 1.4 + 0.3 * Math.sin(t * 9); });
      H.anchor(p.name, [0, -0.8, 0.7]);
    },
    fireplace(H, p) { H.box('fireplace', 'stone', 1.8, 0.6, 1.4, [0, 0, 0], '#8a7a6a', { tex: 'stone' }); H.box('fireplace_hole', 'stone', 0.9, 0.05, 0.7, [0, -0.31, 0.2], '#1a1410'); H.plane('fireplace_fire', 'lamp', 0.7, 0.4, [0, -0.33, 0.4], glow('#ff9a3a')); H.box('mantel', 'wood', 2.0, 0.7, 0.1, [0, 0, 1.4], '#5a3e28'); const pl = new THREE.PointLight('#ff9a4a', 1.8, 6, 1.6); pl.position.copy(B2T(H.toPlan([0, -0.8, 0.6]))); scene.add(pl); H.anchor(p.name, [0, -1, 0.8]); },
    shelf(H, p) { const w = p.w ?? 1.6; H.box('shelf_frame', 'wood', w, 0.36, 1.9, [0, 0, 0], p.color || '#6a4a30', { tex: 'planks' }); const gc = ['#c23d33', '#2f6a3f', '#3e5a8a', '#b08a3f', '#efe6cf', '#7a4a2f']; for (let k = 0; k < 3; k++) for (let j = 0; j < 5; j++) H.box('shelf_item', 'paper', 0.12 + rnd() * 0.08, 0.24, 0.26 + rnd() * 0.1, [-w / 2 + 0.2 + j * (w - 0.3) / 5, -0.04, 0.35 + k * 0.55], gc[(j + k) % gc.length]); H.anchor(p.name, [0, -0.6, 1.1]); },
    bookcase(H, p) { MAKERS.shelf(H, { ...p, w: p.w ?? 1.8 }); },
    cabinet(H, p) { H.box('cabinet_body', 'wood', 1.1, 0.55, 1.8, [0, 0, 0], p.color || '#6a4a30', { tex: 'planks' }); H.box('cabinet_line', 'wood', 0.03, 0.02, 1.6, [0, -0.28, 0.1], '#3a2a1a'); H.anchor(p.name, [0, -0.7, 1]); },
    filing_cabinet(H, p) { H.box('filing_body', 'metal', 0.6, 0.6, 1.3, [0, 0, 0], p.color || '#6a7a6a'); for (let k = 0; k < 3; k++) H.box('filing_handle', 'metal', 0.2, 0.03, 0.04, [0, -0.31, 0.3 + k * 0.4], '#c9ccd6'); H.anchor(p.name, [0, -0.7, 0.9]); },
    crate(H, p) { const n = p.n ?? 1; for (let k = 0; k < n; k++) H.box('crate', 'wood', 0.6, 0.6, 0.55, [k * 0.64 - (n - 1) * 0.32, 0, (k % 3 === 2 ? 0.55 : 0)], p.color || '#a37c52', { tex: 'planks' }); if (p.text) H.text('crate_label', p.text, 0.5, 0.2, [0, -0.31, 0.3], { bg: '#e8d6a8', fg: '#2a1a10', border: false }); H.anchor(p.name, [0, -0.6, 0.6]); },
    barrel(H, p) { const n = p.n ?? 1; for (let k = 0; k < n; k++) { const x = k * 0.62 - (n - 1) * 0.31; H.cyl('barrel', 'wood', 0.3, 0.9, [x, 0, 0], p.color || '#8a5a36', { seg: 14, r2: 0.27, tex: 'planks' }); for (const z of [0.15, 0.75]) H.cyl('barrel_hoop', 'metal', 0.305, 0.05, [x, 0, z], '#3a3a3a', { seg: 14 }); } H.anchor(p.name, [0, -0.6, 0.6]); },
    sacks(H, p) { for (let k = 0; k < (p.n ?? 3); k++) H.ball('sack', 'cloth', 0.36, [k * 0.45 - 0.45, (k % 2) * 0.25, 0.28], p.color || '#d9cfa8', { sz: [1, 0.9, 0.85] }); H.anchor(p.name, [0, -0.7, 0.4]); },
    hanging_lamp(H, p) { const z = p.height ?? 2.6; H.cyl('lamp_cord', 'metal', 0.01, 0.6, [0, 0, z], '#1a1a1a', { seg: 4 }); H.cone('lamp_shade', 'metal', 0.28, 0.22, [0, 0, z - 0.1], p.color || '#2f5a3a', { seg: 14 }); H.ball('lamp_globe', 'lamp', 0.09, [0, 0, z - 0.08], '#fff1c2', { material: glow('#fff1c2') }); const pl = new THREE.PointLight('#ffd890', p.power ?? 2.0, 7, 1.5); pl.position.copy(B2T(H.toPlan([0, 0, z - 0.3]))); scene.add(pl); H.anchor(p.name, [0, -0.5, z - 0.3]); },
    oil_lamp(H, p) { H.cyl('oil_lamp_base', 'metal', 0.08, 0.1, [0, 0, p.z0 ?? 0], '#b08a3f', { seg: 10 }); H.ball('lamp_globe', 'lamp', 0.07, [0, 0, (p.z0 ?? 0) + 0.2], '#ffd27a', { material: glow('#ffd27a', 0.9) }); const pl = new THREE.PointLight('#ffc070', 1.0, 4, 1.6); pl.position.copy(B2T(H.toPlan([0, 0, (p.z0 ?? 0) + 0.25]))); scene.add(pl); H.anchor(p.name, [0, -0.4, (p.z0 ?? 0) + 0.2]); },
    candle(H, p) { H.cyl('candle', 'cloth', 0.03, 0.2, [0, 0, p.z0 ?? 0], '#f2ead2', { seg: 8 }); H.cone('candle_flame', 'lamp', 0.02, 0.06, [0, 0, (p.z0 ?? 0) + 0.2], '#ffd27a', { material: glow('#ffd27a') }); const pl = new THREE.PointLight('#ffc070', 0.6, 3, 1.8); pl.position.copy(B2T(H.toPlan([0, 0, (p.z0 ?? 0) + 0.3]))); scene.add(pl); H.anchor(p.name, [0, -0.4, (p.z0 ?? 0) + 0.2]); },
    wall_map(H, p) {    // a map board on a wall or easel: drawn coast, roads, red arrows
      const w = p.w ?? 2.0, h = p.h ?? 1.3, z = p.zz ?? 1.1, c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d');
      g.fillStyle = '#e9dcb8'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#9cc0c8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(c.width * 0.35, 0); g.bezierCurveTo(c.width * 0.3, c.height * 0.3, c.width * 0.45, c.height * 0.5, c.width * 0.25, c.height); g.lineTo(0, c.height); g.fill();
      g.strokeStyle = '#7a6a4a'; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(c.width * 0.4, c.height * 0.8); g.lineTo(c.width * 0.7, c.height * 0.4); g.lineTo(c.width * 0.9, c.height * 0.2); g.stroke(); g.setLineDash([]);
      g.strokeStyle = '#c23d33'; g.lineWidth = 8; g.beginPath(); g.moveTo(c.width * 0.5, c.height * 0.75); g.quadraticCurveTo(c.width * 0.65, c.height * 0.45, c.width * 0.82, c.height * 0.3); g.stroke();
      if (p.text) { g.fillStyle = '#3a2a1a'; g.font = `bold ${c.height * 0.09}px Arial`; g.textAlign = 'center'; g.fillText(p.text, c.width * 0.6, c.height * 0.12); }
      g.strokeStyle = '#3a2a1a'; g.lineWidth = 10; g.strokeRect(0, 0, c.width, c.height);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      H.plane('wall_map', 'paper', w, h, [0, -0.02, z + h / 2], new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
      if (!p.wall) for (const x of [-w / 3, w / 3]) H.box('easel_leg', 'wood', 0.06, 0.06, z + h, [x, 0.05, 0], '#5a3e28');
      H.anchor(p.name, [0, -1.2, z + h / 2]);
    },
    poster(H, p) { H.text('poster', p.text || '', p.w ?? 0.8, p.h ?? 1.1, [0, -0.02, (p.zz ?? 1.5)], { bg: p.bg || '#e8d6a8', fg: p.fg || '#8a2a1a' }); H.anchor(p.name, [0, -0.8, p.zz ?? 1.5]); },
    clock(H, p) { const z = p.zz ?? 2.2; H.cyl('clock_face', 'metal', 0.3, 0.06, [0, -0.03, z], '#f5f0e2', { axis: 'y', seg: 20 }); H.box('clock_hand', 'metal', 0.02, 0.02, 0.2, [0, -0.08, z], '#1a1a1a'); H.box('clock_hand', 'metal', 0.15, 0.02, 0.02, [0.07, -0.08, z], '#1a1a1a'); H.anchor(p.name, [0, -0.6, z]); },
    rug(H, p) { const m = H.plane('rug', 'cloth', p.w ?? 3, p.d ?? 2, [0, 0, 0.012], toon(p.color || '#8a3a3a'), { flat: true }); m.receiveShadow = true; },
    mat(H, p) { const m = H.plane('sleeping_mat', 'cloth', p.w ?? 1.9, p.d ?? 0.9, [0, 0, 0.014], mat('#c9b06a', 'bamboo', [2, 1]), { flat: true }); m.receiveShadow = true; H.anchor(p.name, [0, -0.6, 0.1]); },
    counter(H, p) { const w = p.w ?? 3.6; H.box('counter_body', 'wood', w, 0.8, 0.95, [0, 0, 0], p.color || '#8a6a48', { tex: 'planks' }); H.box('counter_top', 'stone', w + 0.15, 0.9, 0.06, [0, 0, 0.95], '#5a4a3a'); H.anchor(p.name, [0, -0.8, 1.0]); H.anchor(p.name + '_top', [0, 0, 1.0]); H.anchor(p.name + '_behind', [0, 0.9, 0]); },
    printing_press(H, p) { const col = p.color || '#3a3a40'; H.box('press_base', 'metal', 1.6, 1.0, 0.9, [0, 0, 0], col); H.box('press_frame', 'metal', 0.15, 0.9, 1.2, [-0.7, 0, 0.9], col); H.box('press_frame', 'metal', 0.15, 0.9, 1.2, [0.7, 0, 0.9], col); H.box('press_top', 'metal', 1.6, 0.9, 0.2, [0, 0, 2.0], col); H.cyl('press_screw', 'metal', 0.06, 0.8, [0, 0, 1.2], '#8a8a8a', { seg: 8 }); H.cyl('press_wheel', 'metal', 0.45, 0.06, [0, -0.5, 1.6], '#8a2a2a', { axis: 'y', seg: 16 }); H.box('press_paper', 'paper', 0.9, 0.6, 0.02, [0, -0.1, 0.9], '#f7ecd2'); H.anchor(p.name, [0, -1, 1.0]); },
    typewriter(H, p) { const z = p.z0 ?? 0; H.box('typewriter', 'metal', 0.42, 0.32, 0.12, [0, 0, z], '#2a2a2a'); H.box('typewriter_paper', 'paper', 0.25, 0.02, 0.22, [0, 0.12, z + 0.12], '#f7ecd2'); H.anchor(p.name, [0, -0.4, z + 0.1]); },
    radio(H, p) { const z = p.z0 ?? 0; H.box('radio', 'wood', 0.5, 0.25, 0.35, [0, 0, z], '#6a4a30'); H.cyl('radio_dial', 'metal', 0.06, 0.02, [0.12, -0.13, z + 0.17], '#e8d6a8', { axis: 'y' }); H.box('radio_grill', 'cloth', 0.22, 0.02, 0.2, [-0.1, -0.13, z + 0.08], '#c9b38a'); H.anchor(p.name, [0, -0.5, z + 0.2]); },
    telephone(H, p) { const z = p.z0 ?? 0; H.box('phone_base', 'metal', 0.2, 0.25, 0.08, [0, 0, z], '#1a1a1a'); H.cyl('phone_handset', 'metal', 0.03, 0.24, [0, 0, z + 0.12], '#1a1a1a', { axis: 'x' }); H.anchor(p.name, [0, -0.4, z + 0.1]); },
    altar(H, p) {       // Vietnamese ancestral altar: red-lacquered table, incense bowl, candles, framed portrait
      H.box('altar_table', 'wood', 1.8, 0.7, 1.1, [0, 0, 0], '#7a1e1a', { tex: 'planks' }); H.box('altar_top', 'wood', 1.9, 0.75, 0.06, [0, 0, 1.1], '#5a1410');
      H.cyl('incense_bowl', 'metal', 0.14, 0.14, [0, -0.05, 1.16], '#c9a64a', { seg: 12 }); for (let i = 0; i < 3; i++) H.cyl('incense_stick', 'wood', 0.006, 0.35, [-0.04 + i * 0.04, -0.05, 1.28], '#b8262e', { seg: 4 });
      for (const x of [-0.6, 0.6]) { H.cyl('altar_candle', 'cloth', 0.04, 0.25, [x, -0.05, 1.16], '#c23d33', { seg: 8 }); H.cone('candle_flame', 'lamp', 0.025, 0.07, [x, -0.05, 1.41], '#ffd27a', { material: glow('#ffd27a') }); }
      H.box('altar_portrait', 'paper', 0.45, 0.04, 0.55, [0, 0.25, 1.16], '#3a2a1a'); H.box('altar_portrait_in', 'paper', 0.35, 0.02, 0.45, [0, 0.22, 1.21], '#d9cfb8');
      const pl = new THREE.PointLight('#ffc070', 1.0, 4, 1.6); pl.position.copy(B2T(H.toPlan([0, -0.4, 1.5]))); scene.add(pl);
      H.anchor(p.name, [0, -0.9, 1.2]);
    },
    throne(H, p) { const col = p.color || '#b8262e'; H.box('throne_seat', 'wood', 1.2, 0.9, 0.55, [0, 0, 0], '#c9a64a'); H.box('throne_cushion', 'cloth', 1.0, 0.8, 0.12, [0, 0, 0.55], col); H.box('throne_back', 'wood', 1.2, 0.2, 1.6, [0, 0.4, 0.55], '#c9a64a'); H.box('throne_back_in', 'cloth', 0.9, 0.05, 1.3, [0, 0.29, 0.7], col); H.anchor(p.name, [0, -1.0, 0.9]); H.anchor(p.name + '_sit', [0, -0.2, 0]); },
    // ============ props (small things; give z0 = table height to stand them on a table)
    board_game(H, p) {  // a square board game: coloured property strips round the edge, centre panel, tokens and two dice
      const s = p.size ?? 0.6, z = p.z0 ?? 0, c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
      g.fillStyle = '#d6ecd8'; g.fillRect(0, 0, 512, 512); const cols = ['#8b4a2b', '#9fd6f2', '#d8579b', '#f29a2b', '#e03a3a', '#f2d93a', '#3aa85a', '#2a5fb0'];
      const n = 9, cell = 512 / (n + 2); g.strokeStyle = '#1a1a1a'; g.lineWidth = 2;
      for (let side = 0; side < 4; side++) for (let i = 0; i < n; i++) { g.save(); g.translate(256, 256); g.rotate(side * Math.PI / 2); g.translate(-256, -256); const x = cell * (i + 1), y = 512 - cell; g.fillStyle = '#f4f1e4'; g.fillRect(x, y, cell, cell); g.strokeRect(x, y, cell, cell); g.fillStyle = cols[(side * 2 + Math.floor(i / 5)) % cols.length]; if (i % 3 !== 1) g.fillRect(x + 1, y + 1, cell - 2, cell * 0.25); g.restore(); }
      for (const [x, y] of [[0, 0], [512 - cell, 0], [0, 512 - cell], [512 - cell, 512 - cell]]) { g.fillStyle = '#f4f1e4'; g.fillRect(x, y, cell, cell); g.strokeRect(x, y, cell, cell); }
      g.save(); g.translate(256, 256); g.rotate(-Math.PI / 4); g.fillStyle = '#c23d33'; g.fillRect(-150, -34, 300, 68); g.fillStyle = '#ffffff'; g.font = 'bold 44px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.text ?? 'GAME', 0, 2); g.restore();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      H.box('board_box', 'paper', s + 0.06, s + 0.06, 0.03, [0, 0, z], '#c23d33');
      const top = H.plane('board_face', 'paper', s, s, [0, 0, z + 0.032], new THREE.MeshToonMaterial({ map: t }), { flat: true }); top.receiveShadow = true;
      const tk = ['#c9ccd6', '#e8c04a', '#f2f2f2', '#c23d33'];
      for (let i = 0; i < 4; i++) { const x = -s * 0.36 + i * 0.05, y = -s * 0.42; H.cyl('board_token', 'metal', 0.016, 0.03, [x, y, z + 0.033], tk[i], { seg: 10 }); H.ball('board_token_head', 'metal', 0.014, [x, y, z + 0.075], tk[i], { seg: 8, seg2: 6 }); }
      for (let i = 0; i < 2; i++) { const d = H.box('board_die', 'paper', 0.035, 0.035, 0.035, [0.05 + i * 0.06, -0.05, z + 0.033], '#fbfbf6', { rz: 0.4 + i * 0.7 }); }
      if (p.house !== false) for (let i = 0; i < 3; i++) H.box('board_house', 'wood', 0.022, 0.022, 0.02, [s * 0.3, -s * 0.3 + i * 0.03, z + 0.033], '#3aa85a');
      H.anchor(p.name, [0, -0.35, z + 0.03]); H.anchor(p.name + '_centre', [0, 0, z + 0.035]);
    },
    dice(H, p) { const z = p.z0 ?? 0, s = p.size ?? 0.05; for (let i = 0; i < (p.n ?? 2); i++) H.box('die', 'paper', s, s, s, [i * s * 1.6, 0, z], '#fbfbf6', { rz: 0.5 + i }); H.anchor(p.name, [0, -0.3, z + s]); },
    parcel(H, p) {      // cardboard parcel; mark 'cross' = a red cross label (relief parcels), 'none'
      const z = p.z0 ?? 0, w = p.w ?? 0.5, d = p.d ?? 0.35, h = p.h ?? 0.25; H.box('parcel', 'paper', w, d, h, [0, 0, z], p.color || '#c9a36a');
      H.box('parcel_string', 'cloth', w + 0.01, 0.02, h + 0.01, [0, 0, z], '#efe6cf'); H.box('parcel_string', 'cloth', 0.02, d + 0.01, h + 0.01, [0, 0, z], '#efe6cf');
      if (p.mark === 'cross') { H.box('parcel_cross', 'paper', 0.14, 0.012, 0.04, [w * 0.28, -d / 2 - 0.004, z + h * 0.5], '#d82a2a'); H.box('parcel_cross', 'paper', 0.04, 0.012, 0.14, [w * 0.28, -d / 2 - 0.004, z + h * 0.5 - 0.05], '#d82a2a'); }
      if (p.text) H.text('parcel_label', p.text, w * 0.42, h * 0.35, [-w * 0.2, -d / 2 - 0.006, z + h * 0.32], { bg: '#f7ecd2', fg: '#2a1a10', border: false });
      H.anchor(p.name, [0, -0.5, z + h]);
    },
    letter(H, p) { const z = p.z0 ?? 0; H.box('letter', 'paper', 0.24, 0.16, 0.006, [0, 0, z], '#f7ecd2', { rz: p.turn ?? 0.2 }); H.anchor(p.name, [0, -0.3, z]); },
    book(H, p) { const z = p.z0 ?? 0; H.box('book', 'paper', 0.26, 0.2, 0.05, [0, 0, z], p.color || '#7a2a2a'); H.box('book_pages', 'paper', 0.24, 0.19, 0.04, [0.01, 0, z + 0.005], '#f7ecd2'); H.anchor(p.name, [0, -0.3, z + 0.05]); },
    papers(H, p) { const z = p.z0 ?? 0; for (let i = 0; i < (p.n ?? 6); i++) H.box('paper_sheet', 'paper', 0.22, 0.3, 0.004, [R(-0.1, 0.1), R(-0.06, 0.06), z + i * 0.004], '#f7ecd2', { rz: R(-0.5, 0.5) }); H.anchor(p.name, [0, -0.3, z + 0.02]); },
    map_paper(H, p) {   // an unfolded paper or silk map lying flat (silk: true = thin, pale)
      const z = p.z0 ?? 0, w = p.w ?? 0.6, d = p.d ?? 0.45, c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d');
      g.fillStyle = p.silk ? '#f4efe2' : '#e9dcb8'; g.fillRect(0, 0, 256, 192); g.strokeStyle = '#4a6a8a'; g.lineWidth = 3; g.beginPath(); g.moveTo(20, 20); g.bezierCurveTo(90, 60, 50, 120, 120, 180); g.stroke();
      g.strokeStyle = '#7a5a3a'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(R(0, 256), R(0, 192)); g.lineTo(R(0, 256), R(0, 192)); g.stroke(); } g.strokeStyle = '#c23d33'; g.lineWidth = 4; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(60, 150); g.lineTo(200, 40); g.stroke();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; H.plane('map_paper', 'paper', w, d, [0, 0, z + 0.004], new THREE.MeshToonMaterial({ map: t, side: THREE.DoubleSide }), { flat: true });
      H.anchor(p.name, [0, -0.35, z + 0.01]);
    },
    compass(H, p) { const z = p.z0 ?? 0, s = p.size ?? 0.05; H.cyl('compass_case', 'metal', s, s * 0.35, [0, 0, z], '#c9a64a', { seg: 16 }); H.cyl('compass_face', 'paper', s * 0.85, 0.004, [0, 0, z + s * 0.35], '#f7f2e2', { seg: 16 }); H.box('compass_needle', 'metal', s * 0.15, s * 1.4, 0.004, [0, 0, z + s * 0.36 + 0.002], '#c23d33', { rz: 0.5 }); H.anchor(p.name, [0, -0.25, z + s * 0.4]); },
    money(H, p) { const z = p.z0 ?? 0; for (let i = 0; i < (p.n ?? 3); i++) { H.box('money_stack', 'paper', 0.16, 0.08, 0.04, [i * 0.18 - 0.18, 0, z], p.color || '#8fbf8a'); H.box('money_band', 'paper', 0.03, 0.082, 0.042, [i * 0.18 - 0.18, 0, z], '#e8d6a8'); } H.anchor(p.name, [0, -0.3, z + 0.04]); },
    coins(H, p) { const z = p.z0 ?? 0; for (let i = 0; i < (p.n ?? 8); i++) H.cyl('coin', 'metal', 0.025, 0.006, [R(-0.08, 0.08), R(-0.06, 0.06), z + (i % 4) * 0.006], '#e2b13c', { seg: 12 }); H.anchor(p.name, [0, -0.25, z + 0.02]); },
    bottle(H, p) { const z = p.z0 ?? 0; H.cyl('bottle', 'glass', 0.05, 0.22, [0, 0, z], p.color || '#3f7a4a', { seg: 10 }); H.cyl('bottle_neck', 'glass', 0.02, 0.08, [0, 0, z + 0.22], p.color || '#3f7a4a', { seg: 8 }); H.anchor(p.name, [0, -0.3, z + 0.15]); },
    cup(H, p) { const z = p.z0 ?? 0; H.cyl('cup', 'stone', 0.05, 0.09, [0, 0, z], p.color || '#efe6cf', { seg: 12, r2: 0.055 }); H.anchor(p.name, [0, -0.3, z + 0.08]); },
    teapot(H, p) { const z = p.z0 ?? 0; H.ball('teapot', 'stone', 0.1, [0, 0, z + 0.09], p.color || '#c9b38a', { sz: [1.1, 1, 0.9] }); H.cyl('teapot_spout', 'stone', 0.015, 0.12, [0.12, 0, z + 0.1], p.color || '#c9b38a', { seg: 6, axis: 'x' }); for (let i = 0; i < 2; i++) H.cyl('tea_cup', 'stone', 0.035, 0.05, [-0.12 + i * 0.08, -0.12, z], '#efe6cf', { seg: 10 }); H.anchor(p.name, [0, -0.35, z + 0.1]); },
    bowl(H, p) { const z = p.z0 ?? 0; H.cyl('bowl', 'stone', 0.09, 0.06, [0, 0, z], p.color || '#efe6cf', { seg: 14, r2: 0.12 }); if (p.rice) H.ball('bowl_rice', 'cloth', 0.09, [0, 0, z + 0.06], '#fbfbf6', { sz: [1, 1, 0.45] }); H.anchor(p.name, [0, -0.3, z + 0.06]); },
    lantern(H, p) { const z = p.z0 ?? 0; H.box('lantern_frame', 'metal', 0.18, 0.18, 0.28, [0, 0, z], '#2a2a2a'); H.ball('lamp_globe', 'lamp', 0.07, [0, 0, z + 0.14], '#ffd27a', { material: glow('#ffd27a') }); const pl = new THREE.PointLight('#ffc070', 1.2, 5, 1.6); pl.position.copy(B2T(H.toPlan([0, 0, z + 0.2]))); scene.add(pl); H.anchor(p.name, [0, -0.4, z + 0.15]); },
    paper_lantern(H, p) { const z = p.height ?? 2.4; H.ball('lamp_globe', 'lamp', 0.22, [0, 0, z], p.color || '#d83a2a', { material: glow(p.color || '#e85a3a', 0.95), sz: [1, 1, 1.25] }); H.cyl('lantern_top', 'wood', 0.1, 0.05, [0, 0, z + 0.26], '#c9a64a'); const pl = new THREE.PointLight('#ff8a5a', 0.9, 4, 1.6); pl.position.copy(B2T(H.toPlan([0, 0, z]))); scene.add(pl); H.anchor(p.name, [0, -0.6, z]); },
    rifle(H, p) { const z = p.z0 ?? 0; H.box('rifle_stock', 'wood', 0.4, 0.05, 0.08, [-0.3, 0, z], '#6a4a30'); H.cyl('rifle_barrel', 'metal', 0.015, 0.7, [0.2, 0, z + 0.04], '#2a2a2a', { axis: 'x', seg: 6 }); H.anchor(p.name, [0, -0.3, z]); },
    rifle_rack(H, p) { H.box('rack_frame', 'wood', 1.4, 0.3, 0.1, [0, 0, 1.2], '#6a4a30'); H.box('rack_base', 'wood', 1.4, 0.3, 0.1, [0, 0, 0.1], '#6a4a30'); for (let i = 0; i < 5; i++) { H.box('rack_rifle', 'wood', 0.06, 0.05, 1.1, [-0.55 + i * 0.27, -0.02, 0.15], '#6a4a30', { rzz: 0.05 }); H.box('rack_barrel', 'metal', 0.025, 0.025, 0.5, [-0.55 + i * 0.27, -0.02, 1.0], '#2a2a2a'); } H.anchor(p.name, [0, -0.6, 0.9]); },
    sword(H, p) { const z = p.z0 ?? 0; H.box('sword_blade', 'metal', 0.8, 0.04, 0.01, [0.2, 0, z], '#c9ccd6'); H.box('sword_guard', 'metal', 0.04, 0.16, 0.03, [-0.22, 0, z], '#c9a64a'); H.box('sword_grip', 'wood', 0.18, 0.03, 0.03, [-0.33, 0, z], '#3a2a1a'); H.anchor(p.name, [0, -0.3, z]); },
    shield(H, p) { H.cyl('shield', 'metal', 0.45, 0.06, [0, 0, p.zz ?? 0.6], p.color || '#8a2a2a', { axis: 'y', seg: 18 }); H.cyl('shield_boss', 'metal', 0.1, 0.08, [0, -0.04, p.zz ?? 0.6], '#c9a64a', { axis: 'y' }); H.anchor(p.name, [0, -0.5, p.zz ?? 0.6]); },
    crown(H, p) { const z = p.z0 ?? 0; H.cyl('crown', 'metal', 0.1, 0.08, [0, 0, z], '#e2b13c', { seg: 12 }); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; H.cone('crown_point', 'metal', 0.025, 0.06, [Math.cos(a) * 0.09, Math.sin(a) * 0.09, z + 0.08], '#e2b13c', { seg: 4 }); } H.anchor(p.name, [0, -0.3, z + 0.08]); },
    scroll(H, p) { const z = p.z0 ?? 0; H.cyl('scroll', 'paper', 0.04, 0.4, [0, 0, z + 0.04], '#efe2c0', { axis: 'x', seg: 10 }); H.cyl('scroll_end', 'wood', 0.05, 0.03, [0.21, 0, z + 0.04], '#7a2a1a', { axis: 'x' }); H.cyl('scroll_end', 'wood', 0.05, 0.03, [-0.21, 0, z + 0.04], '#7a2a1a', { axis: 'x' }); H.anchor(p.name, [0, -0.3, z + 0.05]); },
    chest(H, p) { H.box('chest_body', 'wood', 0.9, 0.55, 0.45, [0, 0, p.z0 ?? 0], '#7a4a2f', { tex: 'planks' }); H.cyl('chest_lid', 'wood', 0.27, 0.9, [0, 0, (p.z0 ?? 0) + 0.45], '#6a3e25', { axis: 'x', seg: 10 }); H.box('chest_lock', 'metal', 0.1, 0.03, 0.12, [0, -0.29, (p.z0 ?? 0) + 0.3], '#c9a64a'); if (p.open) H.ball('chest_gold', 'metal', 0.3, [0, 0, (p.z0 ?? 0) + 0.45], '#e2b13c', { sz: [1.3, 0.8, 0.4] }); H.anchor(p.name, [0, -0.6, (p.z0 ?? 0) + 0.4]); },
    bag(H, p) { H.ball('bag', 'cloth', 0.25, [0, 0, (p.z0 ?? 0) + 0.22], p.color || '#8a6a3a', { sz: [1, 0.8, 1.1] }); H.anchor(p.name, [0, -0.4, (p.z0 ?? 0) + 0.25]); },
    suitcase(H, p) { const z = p.z0 ?? 0; H.box('suitcase', 'cloth', 0.6, 0.2, 0.42, [0, 0, z], p.color || '#7a4a2f'); H.box('suitcase_handle', 'metal', 0.16, 0.04, 0.04, [0, 0, z + 0.44], '#2a2a2a'); H.anchor(p.name, [0, -0.4, z + 0.25]); },
    basket(H, p) { const z = p.z0 ?? 0; H.cyl('basket', 'wood', 0.28, 0.25, [0, 0, z], '#b8995a', { seg: 14, r2: 0.32, tex: 'thatch' }); if (p.fill) for (let i = 0; i < 5; i++) H.ball('basket_fill', 'cloth', 0.08, [R(-0.15, 0.15), R(-0.15, 0.15), z + 0.27], p.fill, { seg: 8 }); H.anchor(p.name, [0, -0.5, z + 0.25]); },
    pot(H, p) { const z = p.z0 ?? 0; H.cyl('pot', 'metal', 0.22, 0.25, [0, 0, z], p.color || '#3a3a3a', { seg: 14, r2: 0.25 }); H.anchor(p.name, [0, -0.5, z + 0.25]); },
    vase(H, p) { const z = p.z0 ?? 0; H.ball('vase', 'stone', 0.14, [0, 0, z + 0.14], p.color || '#3e6aa8', { sz: [1, 1, 1.3] }); H.cyl('vase_neck', 'stone', 0.05, 0.12, [0, 0, z + 0.3], p.color || '#3e6aa8'); H.anchor(p.name, [0, -0.4, z + 0.2]); },
    // ============ vehicles by country and era (plain markings: no national emblems)
    tank_tiger(H, p) {  // German heavy tank: box hull, box turret, long gun with muzzle brake, overlapping road wheels
      const c = p.color || '#b8a46a'; H.box('tiger_hull', 'metal', 6.0, 3.4, 1.3, [0, 0, 0.45], c); H.box('tiger_hull_top', 'metal', 6.2, 3.6, 0.15, [0, 0, 1.75], c);
      for (const y of [-1.75, 1.75]) { H.box('tiger_track', 'metal', 6.2, 0.6, 1.0, [0, y, 0.1], '#3a3a36'); for (let i = 0; i < 8; i++) H.cyl('tiger_wheel', 'metal', 0.42, 0.25, [-2.6 + i * 0.74, y * 1.05, 0.55], i % 2 ? shade3(c) : '#4a4a44', { axis: 'y', seg: 12 }); }
      H.box('tiger_turret', 'metal', 2.6, 2.6, 1.0, [-0.2, 0, 1.9], c); H.cyl('tiger_gun', 'metal', 0.09, 4.2, [3.2, 0, 2.4], '#4a4a44', { axis: 'x', seg: 10 }); H.cyl('tiger_brake', 'metal', 0.16, 0.35, [5.2, 0, 2.4], '#3a3a36', { axis: 'x', seg: 10 });
      H.anchor(p.name, [0, -3.2, 1.6]); H.anchor(p.name + '_gun', [5.3, 0, 2.4]);
    },
    tank_t34(H, p) {    // Soviet medium tank: sloped front, rounded turret, five big road wheels
      const c = p.color || '#4b5a3a'; H.box('t34_hull', 'metal', 5.2, 3.0, 1.1, [0, 0, 0.45], c); H.box('t34_glacis', 'metal', 1.6, 2.9, 0.14, [2.75, 0, 1.0], c, { rzz: 0.75 });
      for (const y of [-1.55, 1.55]) { H.box('t34_track', 'metal', 5.6, 0.55, 0.95, [0, y, 0.1], '#33332f'); for (let i = 0; i < 5; i++) H.cyl('t34_wheel', 'metal', 0.5, 0.25, [-2.1 + i * 1.05, y * 1.06, 0.55], '#3f4a32', { axis: 'y', seg: 14 }); }
      H.ball('t34_turret', 'metal', 1.05, [-0.4, 0, 1.75], c, { sz: [1.25, 1.0, 0.55] }); H.cyl('t34_gun', 'metal', 0.08, 3.0, [1.9, 0, 1.9], '#3a3a36', { axis: 'x', seg: 10 });
      H.anchor(p.name, [0, -3, 1.4]); H.anchor(p.name + '_gun', [3.4, 0, 1.9]);
    },
    tank_sherman(H, p) { // US medium tank: tall hull, rounded front, round cast turret, short gun, paired bogie wheels
      const c = p.color || '#5a5d3a'; H.box('sherman_hull', 'metal', 5.0, 2.7, 1.4, [-0.2, 0, 0.5], c); H.cyl('sherman_nose', 'metal', 0.75, 2.7, [2.25, 0, 1.05], c, { axis: 'y', seg: 14 });
      for (const y of [-1.45, 1.45]) { H.box('sherman_track', 'metal', 5.4, 0.5, 0.8, [0, y, 0.1], '#33332f'); for (let i = 0; i < 6; i++) H.cyl('sherman_wheel', 'metal', 0.34, 0.22, [-2.0 + i * 0.78, y * 1.06, 0.42], '#4a4a3a', { axis: 'y', seg: 12 }); }
      H.ball('sherman_turret', 'metal', 0.95, [0, 0, 2.1], c, { sz: [1.1, 1.0, 0.6] }); H.cyl('sherman_gun', 'metal', 0.08, 2.2, [1.6, 0, 2.2], '#3a3a36', { axis: 'x', seg: 10 });
      H.anchor(p.name, [0, -2.8, 1.5]); H.anchor(p.name + '_gun', [2.7, 0, 2.2]);
    },
    plane_biplane(H, p) { // WW1 biplane: two wings, struts, fabric body, turning propeller
      const c = p.color || '#b8a46a'; H.cyl('biplane_body', 'cloth', 0.35, 5, [0, 0, 1.4], c, { axis: 'x', seg: 10, r2: 0.18 });
      for (const z of [0.95, 2.15]) H.box('biplane_wing', 'cloth', 1.2, 8, 0.08, [0.5, 0, z], c); for (const y of [-3, -1.5, 1.5, 3]) H.box('biplane_strut', 'wood', 0.06, 0.06, 1.2, [0.5, y, 0.95], '#5a3e28');
      H.box('biplane_tail', 'cloth', 0.8, 2.2, 0.06, [-2.3, 0, 1.5], c); H.box('biplane_fin', 'cloth', 0.7, 0.06, 0.8, [-2.4, 0, 1.5], c);
      const prop = H.box('biplane_prop', 'wood', 0.06, 2.0, 0.12, [2.55, 0, 1.4], '#5a3e28'); updaters.push((f, t) => { prop.rotation.x = t * 40; });
      for (const y of [-0.8, 0.8]) H.cyl('biplane_wheel', 'metal', 0.3, 0.12, [0.9, y, 0.3], '#2a2a2a', { axis: 'y' }); H.anchor(p.name, [0, -3, 1.4]);
    },
    plane_fighter(H, p) { // WW2 fighter: low wing, canopy bubble, tail, turning propeller
      const c = p.color || '#6a7a5a'; H.cyl('fighter_body', 'metal', 0.42, 5.4, [0, 0, 1.4], c, { axis: 'x', seg: 12, r2: 0.2 });
      H.box('fighter_wing', 'metal', 1.5, 7.6, 0.1, [0.4, 0, 1.15], c); H.box('fighter_tail', 'metal', 0.7, 2.4, 0.06, [-2.5, 0, 1.5], c); H.box('fighter_fin', 'metal', 0.8, 0.06, 0.9, [-2.6, 0, 1.55], c);
      H.ball('fighter_canopy', 'glass', 0.32, [0.2, 0, 1.85], '#9fc0d8', { sz: [1.6, 0.9, 0.8] }); const prop = H.box('fighter_prop', 'metal', 0.06, 2.0, 0.14, [2.75, 0, 1.4], '#2a2a2a'); updaters.push((f, t) => { prop.rotation.x = t * 45; });
      for (const y of [-1, 1]) H.cyl('fighter_wheel', 'metal', 0.25, 0.14, [0.8, y, 0.25], '#2a2a2a', { axis: 'y' }); H.anchor(p.name, [0, -3, 1.4]);
    },
    plane_bomber(H, p) {  // WW2 four-engine bomber
      const c = p.color || '#8a8f8a'; H.cyl('bomber_body', 'metal', 0.75, 11, [0, 0, 2.0], c, { axis: 'x', seg: 14, r2: 0.4 });
      H.box('bomber_wing', 'metal', 2.4, 18, 0.15, [0.6, 0, 1.9], c); H.box('bomber_tail', 'metal', 1.2, 5, 0.1, [-5, 0, 2.2], c); H.box('bomber_fin', 'metal', 1.5, 0.1, 2.0, [-5.2, 0, 2.2], c);
      for (const y of [-6, -3, 3, 6]) { H.cyl('bomber_engine', 'metal', 0.35, 1.4, [1.6, y, 1.85], '#5a5f5a', { axis: 'x', seg: 10 }); const pr = H.box('bomber_prop', 'metal', 0.05, 1.8, 0.12, [2.35, y, 1.85], '#2a2a2a'); updaters.push((f, t) => { pr.rotation.x = t * 40 + y; }); }
      H.ball('bomber_nose', 'glass', 0.7, [5.6, 0, 2.0], '#9fc0d8', { sz: [1.0, 0.95, 0.9] }); H.anchor(p.name, [0, -6, 2]);
    },
    helicopter(H, p) {    // Vietnam-war era transport helicopter: cabin, tail boom, turning main rotor, skids
      const c = p.color || '#4f5638'; H.ball('heli_cabin', 'metal', 1.3, [0.6, 0, 1.9], c, { sz: [1.5, 1.0, 0.95] }); H.cyl('heli_boom', 'metal', 0.25, 5, [-2.6, 0, 2.2], c, { axis: 'x', seg: 10, r2: 0.15 });
      H.box('heli_fin', 'metal', 0.7, 0.08, 1.0, [-5, 0, 2.3], c); H.ball('heli_window', 'glass', 0.6, [1.9, 0, 2.1], '#9fc0d8', { sz: [0.7, 1.4, 0.8] });
      const rot = H.box('heli_rotor', 'metal', 11, 0.3, 0.05, [0.4, 0, 3.4], '#2a2a2a'); H.cyl('heli_mast', 'metal', 0.12, 0.5, [0.4, 0, 2.9], '#3a3a3a'); updaters.push((f, t) => { rot.rotation.y = t * 9; });
      for (const y of [-1.1, 1.1]) H.box('heli_skid', 'metal', 3.6, 0.1, 0.1, [0.5, y, 0.25], '#2a2a2a'); H.anchor(p.name, [0, -3.5, 1.8]);
    },
    warship(H, p) {       // grey warship: long hull, superstructure, turrets, funnels, mast
      const c = p.color || '#7a828a', L0 = p.len ?? 26; H.box('warship_hull', 'metal', L0, 4.4, 2.6, [0, 0, -0.6], c); H.box('warship_deck', 'wood', L0 - 0.6, 4.2, 0.1, [0, 0, 2.0], '#8a7a62', { tex: 'planks' });
      H.box('warship_bridge', 'metal', 4, 3, 3.4, [-1, 0, 2.1], shade3(c)); H.box('warship_bridge_top', 'metal', 2.6, 2.4, 1.4, [-1, 0, 5.5], c);
      for (const x of [-L0 * 0.32, L0 * 0.28, L0 * 0.4]) { H.cyl('warship_turret', 'metal', 1.0, 0.9, [x, 0, 2.1], c, { seg: 14 }); H.cyl('warship_gun', 'metal', 0.12, 3.4, [x + 1.8 * Math.sign(x), 0, 2.6], '#4a4f55', { axis: 'x', seg: 8 }); }
      for (const x of [-4, -6.5]) H.cyl('warship_funnel', 'metal', 0.7, 3.2, [x, 0, 2.1], shade3(c), { seg: 12 }); H.cyl('warship_mast', 'metal', 0.1, 8, [1.5, 0, 2.1], '#3a3a3a', { seg: 6 });
      H.anchor(p.name, [0, -6, 3]);
    },
    submarine(H, p) { const c = p.color || '#3a3f44'; H.cyl('sub_hull', 'metal', 1.4, 18, [0, 0, 0.3], c, { axis: 'x', seg: 16, r2: 1.4 }); H.box('sub_tower', 'metal', 3, 1.4, 2.2, [1, 0, 1.4], c); H.cyl('sub_periscope', 'metal', 0.08, 1.6, [1.6, 0, 3.6], '#2a2a2a', { seg: 6 }); H.anchor(p.name, [0, -4, 1.5]); },
    cyclo(H, p) {        // xich lo: passenger seat with a hood in front, the driver pedals behind
      const c = p.color || '#2f5a8a'; for (const y of [-0.45, 0.45]) H.cyl('cyclo_wheel', 'metal', 0.32, 0.05, [0.7, y, 0.32], '#2a2a2a', { axis: 'y', seg: 16 }); H.cyl('cyclo_wheel', 'metal', 0.34, 0.05, [-0.9, 0, 0.34], '#2a2a2a', { axis: 'y', seg: 16 });
      H.box('cyclo_seat', 'cloth', 0.6, 0.9, 0.35, [0.65, 0, 0.55], c); H.box('cyclo_back', 'cloth', 0.12, 0.9, 0.55, [0.35, 0, 0.75], c); H.cyl('cyclo_hood', 'cloth', 0.45, 0.95, [0.45, 0, 1.25], shade3(c), { axis: 'y', seg: 10 });
      H.box('cyclo_frame', 'metal', 1.6, 0.06, 0.06, [-0.1, 0, 0.5], '#3a3a3a'); H.box('cyclo_saddle', 'cloth', 0.22, 0.14, 0.06, [-0.65, 0, 1.05], '#3a2a1a'); H.box('cyclo_post', 'metal', 0.05, 0.05, 0.6, [-0.65, 0, 0.45], '#3a3a3a');
      H.anchor(p.name, [0, -1.0, 0.7]); H.anchor(p.name + '_seat', [0.65, -0.4, 0.75]);
    },
    cargo_bike(H, p) {   // xe dap tho: a bicycle loaded with sacks and boxes (supply routes)
      MAKERS.bicycle(H, { ...p, name: p.name + '_bike' }); for (let k = 0; k < 4; k++) H.ball('cargo_sack', 'cloth', 0.28, [-0.2 + (k % 2) * 0.4, (k < 2 ? -0.3 : 0.3), 0.75 + Math.floor(k / 2) * 0.05], p.load || '#b8a27a', { sz: [1.2, 0.7, 0.8] });
      H.box('cargo_box', 'wood', 0.5, 0.4, 0.35, [-0.1, 0, 1.05], '#8a6a48', { tex: 'planks' }); H.anchor(p.name, [0, -0.9, 0.8]);
    },
    // ============ Vietnamese and Asian places
    dinh_lang(H, p) {    // village communal house: stone platform, many wooden columns, a low sweeping tiled roof with upturned corners
      const w = p.w ?? 12, d = p.d ?? 7, roof = p.roof_color || '#7a3a2a';
      H.box('dinh_platform', 'stone', w + 1, d + 1, 0.6, [0, 0, 0], '#9a948a', { tex: 'stone' });
      for (let i = 0; i < 6; i++) for (const y of [-d / 2 + 0.5, d / 2 - 0.5]) H.cyl('dinh_column', 'wood', 0.18, 2.6, [-w / 2 + 0.6 + i * (w - 1.2) / 5, y, 0.6], '#5a3420', { seg: 10 });
      H.box('dinh_wall', 'wood', w - 1.4, 0.2, 2.4, [0, d / 2 - 0.4, 0.6], '#6a4028', { tex: 'planks' });
      H.box('dinh_eave', 'roof', w + 2.4, d + 2.4, 0.3, [0, 0, 3.2], roof, { tex: 'tiles' }); H.gable('dinh_roof', 'roof', w + 1.6, d + 1.6, 2.6, [0, 0, 3.5], roof, { tex: 'tiles' });
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) H.cone('dinh_dau_dao', 'roof', 0.25, 1.1, [sx * (w / 2 + 1.2), sy * (d / 2 + 1.2), 3.3], roof, { seg: 6 });
      H.box('dinh_ridge', 'roof', w + 1, 0.3, 0.3, [0, 0, 6.1], shade3(roof)); for (const sx of [-1, 1]) H.cone('dinh_ridge_end', 'roof', 0.22, 0.9, [sx * (w / 2 + 0.4), 0, 6.2], roof, { seg: 6 });
      H.anchor(p.name, [0, -d / 2 - 1.2, 1.6]); H.anchor(p.name + '_porch', [0, -d / 2 + 0.2, 0.6]);
    },
    cong_lang(H, p) {    // village gate: plaster pillars, an arch, a small tiled roof, the village name
      const col = p.color || '#d8cba8', roof = p.roof_color || '#7a3a2a';
      for (const x of [-1.8, 1.8]) H.box('gate_pillar', 'plaster', 1.0, 1.0, 3.6, [x, 0, 0], col, { tex: 'plaster' });
      H.box('gate_lintel', 'plaster', 4.6, 1.0, 0.8, [0, 0, 3.0], col, { tex: 'plaster' }); H.gable('gate_roof', 'roof', 5.2, 1.8, 0.9, [0, 0, 3.8], roof, { tex: 'tiles' });
      for (const x of [-2.6, 2.6]) H.cone('gate_dau_dao', 'roof', 0.15, 0.6, [x, -0.9, 3.75], roof, { seg: 6 });
      if (p.text) H.text('gate_name', p.text, 2.4, 0.5, [0, -0.52, 3.4], { bg: '#7a2a1a', fg: '#f2d27a', border: '#c9a64a' });
      H.anchor(p.name, [0, -1.4, 1.6]);
    },
    cau_tre(H, p) {      // bamboo bridge over a canal: a deck of poles and one hand rail
      const len = p.len ?? 7; for (let i = 0; i < 4; i++) H.cyl('bamboo_deck', 'wood', 0.07, len, [0, -0.25 + i * 0.16, 1.0], '#b8a05a', { axis: 'x', seg: 6 });
      for (let i = 0; i <= Math.floor(len / 1.4); i++) { const x = -len / 2 + i * 1.4; H.cyl('bamboo_leg', 'wood', 0.06, 1.3, [x, -0.3, -0.3], '#a08a4a', { seg: 6, tilt: 0.15 }); H.cyl('bamboo_leg', 'wood', 0.06, 1.3, [x, 0.45, -0.3], '#a08a4a', { seg: 6, tilt: -0.15 }); H.cyl('bamboo_post', 'wood', 0.04, 1.0, [x, 0.5, 1.0], '#a08a4a', { seg: 6 }); }
      H.cyl('bamboo_rail', 'wood', 0.04, len, [0, 0.5, 1.95], '#a08a4a', { axis: 'x', seg: 6 }); H.anchor(p.name, [0, -1.2, 1.2]);
    },
    thuyen_thung(H, p) { // basket boat: a round woven bowl, one oar
      const r = p.r ?? 0.9; H.cyl('thung_bowl', 'wood', r, 0.45, [0, 0, 0.05], '#8a6a3a', { seg: 20, r2: r * 1.1, tex: 'bamboo' }); H.cyl('thung_rim', 'wood', r * 1.12, 0.06, [0, 0, 0.5], '#6a4a2a', { seg: 20 });
      H.cyl('thung_oar', 'wood', 0.03, 1.6, [r * 0.6, 0.2, 0.4], '#6a4a30', { axis: 'x', seg: 6 }); H.anchor(p.name, [0, -r - 0.6, 0.5]);
    },
    ngo_mon(H, p) {      // imperial gate (Hue citadel style): a stone base with three arches and a two-tier yellow-roofed pavilion
      const w = p.w ?? 16, col = p.color || '#a89a86', roof = p.roof_color || '#d8a83a';
      H.box('ngomon_base', 'stone', w, 6, 5.5, [0, 0, 0], col, { tex: 'stone', rep: [6, 2] });
      for (const x of [-4, 0, 4]) H.box('ngomon_arch', 'stone', x ? 2.2 : 2.8, 0.2, x ? 3.2 : 3.8, [x, -3.02, 0], '#2a221a');
      H.box('ngomon_parapet', 'stone', w, 0.4, 0.8, [0, -2.8, 5.5], shade3(col));
      for (let i = 0; i < 6; i++) H.cyl('ngomon_col', 'wood', 0.16, 2.4, [-5 + i * 2, -1.6, 5.5], '#8a2a1a', { seg: 8 });
      H.box('ngomon_roof1', 'roof', 12.5, 5.2, 0.3, [0, 0, 7.9], roof, { tex: 'tiles' }); H.gable('ngomon_roof1g', 'roof', 12, 5, 1.2, [0, 0, 8.2], roof, { tex: 'tiles' });
      H.box('ngomon_hall2', 'wood', 6, 3, 1.6, [0, 0, 9.0], '#8a2a1a'); H.gable('ngomon_roof2', 'roof', 7.4, 4, 1.6, [0, 0, 10.6], roof, { tex: 'tiles' });
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) H.cone('ngomon_corner', 'roof', 0.2, 0.8, [sx * 6.2, sy * 2.6, 8.0], roof, { seg: 6 });
      H.anchor(p.name, [0, -6, 3]);
    },
    nha_san(H, p) {      // stilt house: a room on posts, a ladder, a thatched roof
      const w = p.w ?? 6, d = p.d ?? 4; for (const x of [-w / 2 + 0.3, 0, w / 2 - 0.3]) for (const y of [-d / 2 + 0.3, d / 2 - 0.3]) H.cyl('san_post', 'wood', 0.12, 2.2, [x, y, 0], '#5a3e28', { seg: 8 });
      H.box('san_floor', 'wood', w, d, 0.15, [0, 0, 2.2], '#7a5a3e', { tex: 'planks' }); H.box('san_wall', 'wood', w - 0.2, d - 0.2, 1.6, [0, 0, 2.35], '#b89a5a', { tex: 'bamboo', rep: [3, 1] });
      H.gable('san_roof', 'roof', w + 1.2, d + 1.6, 2.4, [0, 0, 3.95], '#b8995a', { tex: 'thatch' });
      for (let k = 0; k < 6; k++) H.box('san_ladder', 'wood', 0.7, 0.06, 0.06, [-w * 0.2, -d / 2 - 0.4 + k * 0.05, 0.35 * k + 0.2], '#6a4a30'); H.anchor(p.name, [-w * 0.2, -d / 2 - 1.0, 1.2]);
    },
    dia_dao(H, p) {      // tunnel entrance: a square hole, a lifted trapdoor covered in leaves
      H.box('tunnel_hole', 'ground', 0.7, 0.7, 0.02, [0, 0, 0.005], '#0e0a08', { cast: false });
      const door = H.box('tunnel_door', 'wood', 0.72, 0.06, 0.72, [0, 0.36, 0.0], '#6a4a30', { tex: 'planks' }); door.rotation.x = -1.1; door.position.y += 0.1;
      for (let i = 0; i < 10; i++) H.ball('tunnel_leaf', 'foliage', 0.12, [R(-0.9, 0.9), R(-0.9, 0.9), 0.03], ['#6f8a3a', '#8a7a3a', '#5a7030'][i % 3], { sz: [1.4, 1, 0.2], seg: 6, seg2: 4, cast: false });
      H.anchor(p.name, [0, -0.8, 0.2]);
    },
    coc_bach_dang(H, p) { // a field of iron-tipped wooden stakes across a river (Bach Dang): rows, leaning toward the enemy (lean +1 = toward +Y)
      const n = p.n ?? 30, w = p.w ?? 12, rows = p.rows ?? 3, dep = p.depth ?? 2.4, ln = p.lean ?? 1, per = Math.ceil(n / rows), sm = mat('#6a4a30'), tm = toon('#33363d');
      for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
        const x = -w / 2 + (i + R(0.2, 0.8)) * w / per, y = -dep / 2 + r * dep / Math.max(1, rows - 1) + R(-0.3, 0.3), h = R(2.0, 3.0);
        const g = new THREE.Group(); g.position.copy(B2T([x, y, -1.1])); g.rotation.x = -ln * R(0.35, 0.6); g.rotation.z = R(-0.15, 0.15); H.grp.add(g);
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, h, 7), sm); st.position.y = h / 2; st.name = 'stake'; st.userData.role = 'wood'; st.castShadow = st.receiveShadow = true; g.add(st);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 7), tm); tip.position.y = h + 0.24; tip.name = 'stake_tip'; tip.userData.role = 'metal'; tip.castShadow = true; g.add(tip);
      }
      H.anchor(p.name, [0, -dep, 0.6]);
    },
    pho_hanoi(H, p) {    // a row of narrow 1940s shophouses: yellow plaster, green shutters, balconies, tiled roofs, shop signs
      const n = p.n ?? 4, cols = ['#e8c86a', '#e2b860', '#d8c08a', '#e8d090']; const signs = p.signs || [];
      for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 3.4, h = 6 + (k % 2) * 1.2;
        H.box('shop_wall', 'plaster', 3.3, 5, h, [x, 0, 0], cols[k % cols.length], { tex: 'plaster' }); H.gable('shop_roof', 'roof', 3.6, 5.4, 1.6, [x, 0, h], '#9a4a35', { tex: 'tiles' });
        H.box('shop_door', 'wood', 2.2, 0.1, 2.4, [x, -2.52, 0], '#3a5a3a', { tex: 'planks' }); H.box('shop_balcony', 'metal', 2.8, 0.7, 0.08, [x, -2.85, 3.4], '#2a2a2a');
        for (const dx of [-0.6, 0.6]) H.box('shop_shutter', 'wood', 0.8, 0.08, 1.4, [x + dx, -2.53, 3.6], '#3f7a5a', { tex: 'planks' });
        H.text('shop_sign', signs[k] || '', 2.6, 0.5, [x, -2.6, 2.75], { bg: '#7a2a1a', fg: '#f2d27a', border: false }); }
      H.anchor(p.name, [0, -4, 2]);
    },
    banyan(H, p) {        // cay da: the village banyan tree, a massive trunk, hanging roots, a wide canopy
      const h = p.h ?? 7; H.cyl('banyan_trunk', 'wood', 0.9, h * 0.55, [0, 0, 0], '#6a5a46', { seg: 10, r2: 0.6 });
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; H.cyl('banyan_root', 'wood', 0.08, h * 0.45, [Math.cos(a) * 1.8, Math.sin(a) * 1.8, 0], '#7a6a52', { seg: 5 }); }
      for (let k = 0; k < 6; k++) H.ball('banyan_leaf', 'foliage', h * 0.32, [R(-2, 2), R(-1.5, 1.5), h * (0.62 + k * 0.05)], ['#3f6e3a', '#4e7d43', '#356030'][k % 3], { sz: [1.5, 1.2, 0.7], seg: 10, seg2: 8 });
      H.anchor(p.name, [0, -2.6, 1.5]);
    },
    cho_que(H, p) {       // country market corner: mats with baskets of produce, low stools, a parasol
      const gc = ['#e0453a', '#f2b13c', '#7aa93c', '#e8a23a', '#efe6cf', '#8a5a3a'];
      for (let m = 0; m < (p.n ?? 3); m++) {
        const x = (m - 1) * 2.2; const mt = H.plane('market_mat', 'cloth', 1.6, 1.1, [x, 0, 0.014], mat('#c9b06a', 'bamboo', [2, 1]), { flat: true }); mt.receiveShadow = true;
        for (let k = 0; k < 3; k++) { const bx = x - 0.5 + k * 0.5; H.cyl('market_basket', 'wood', 0.2, 0.18, [bx, 0, 0.02], '#b8995a', { seg: 12, r2: 0.24, tex: 'thatch' });
          for (let j = 0; j < 4; j++) H.ball('market_goods', 'cloth', 0.07, [bx + R(-0.1, 0.1), R(-0.1, 0.1), 0.22], gc[(m * 3 + k) % gc.length], { seg: 8, seg2: 6 }); }
        H.box('market_stool', 'wood', 0.35, 0.35, 0.3, [x, 0.9, 0], '#8a6a48');
      }
      H.cyl('parasol_pole', 'wood', 0.03, 2.0, [2.8, 0.6, 0], '#5a3e28', { seg: 6 }); H.cone('parasol', 'cloth', 1.2, 0.5, [2.8, 0.6, 2.0], '#c23d33', { seg: 12 });
      H.anchor(p.name, [0, -1.4, 0.5]);
    },
    journey_map(H, p) {  // a parchment map lying flat: graticule, compass, title, pins at their real relative positions,
      // a red route that draws on between t0 and t1 (film seconds, set by the compiler from the beat) and a marker that travels it.
      // p.points = [{name, lon, lat}] (resolved by tools/compile.py from kit/gazetteer.json), p.route = [indexes into points]
      const w = p.w ?? 4.2, d = p.d ?? 3.0, z = p.z0 ?? 0.02, pts = p.points || [], route = p.route || pts.map((_, i) => i);
      const lons = pts.map(q => q.lon), lats = pts.map(q => q.lat);
      const VB = p.view;   // [lon0, lat0, lon1, lat1]: the area the paper shows (the compiler sets it with the era map)
      const lat0 = VB ? VB[1] : lats.length ? Math.min(...lats) : 0, lat1 = VB ? VB[3] : lats.length ? Math.max(...lats) : 1, lon0 = VB ? VB[0] : lons.length ? Math.min(...lons) : 0, lon1 = VB ? VB[2] : lons.length ? Math.max(...lons) : 1;
      const cosl = Math.cos(((lat0 + lat1) / 2) * Math.PI / 180), sx = Math.max(0.5, (lon1 - lon0) * cosl), sy = Math.max(0.5, lat1 - lat0);
      const k = VB ? Math.min(w * 0.94 / sx, d * 0.94 / sy) : Math.min(w * 0.72 / sx, d * 0.66 / sy), cx = (lon0 + lon1) / 2, cy = (lat0 + lat1) / 2;
      const xy = q => [(q.lon - cx) * cosl * k, (q.lat - cy) * k - (VB ? 0 : d * 0.04)];
      const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * d / w); const g = c.getContext('2d'), CW = c.width, CH = c.height;
      const toC = ([x, y]) => [(x / w + 0.5) * CW, (0.5 - y / d) * CH];
      g.fillStyle = '#e9dcb8'; g.fillRect(0, 0, CW, CH);
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${150 + rnd() * 40},${120 + rnd() * 30},${70 + rnd() * 30},${0.05 + rnd() * 0.07})`; g.beginPath(); g.ellipse(rnd() * CW, rnd() * CH, 20 + rnd() * 90, 14 + rnd() * 60, rnd() * 3, 0, 7); g.fill(); }
      const vg = g.createRadialGradient(CW / 2, CH / 2, CH * 0.3, CW / 2, CH / 2, CW * 0.75); vg.addColorStop(0, 'rgba(90,60,30,0)'); vg.addColorStop(1, 'rgba(90,60,30,0.45)'); g.fillStyle = vg; g.fillRect(0, 0, CW, CH);
      // real geography (p.geo from tools/compile.py: the era's world map and rivers cut to the view): sea, land, coast, borders, rivers, names
      if (p.geo) { const G0 = p.geo, P2 = ([lo, la]) => toC(xy({ lon: lo, lat: la })), ringPath = (ring) => { ring.forEach((q, i) => { const [x, y] = P2(q); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); };
        g.fillStyle = 'rgba(96,140,150,0.42)'; g.fillRect(0, 0, CW, CH);
        for (let i = 0; i < 260; i++) { g.strokeStyle = 'rgba(40,80,95,0.18)'; g.lineWidth = 2; const x = rnd() * CW, y = rnd() * CH; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 9, y - 6, x + 18, y); g.stroke(); }
        g.lineJoin = 'round';
        for (const L of G0.land || []) { g.beginPath(); for (const r of L.rings) ringPath(r); g.strokeStyle = '#5a3e22'; g.lineWidth = 7; g.stroke(); }   // the coast: a thick line under the land, only its sea half shows
        for (const L of G0.land || []) { g.beginPath(); for (const r of L.rings) ringPath(r); g.fillStyle = L.fill || '#ecdfbd'; g.fill('evenodd'); }
        for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(${150 + rnd() * 40},${120 + rnd() * 30},${70 + rnd() * 30},0.05)`; g.beginPath(); g.ellipse(rnd() * CW, rnd() * CH, 20 + rnd() * 90, 14 + rnd() * 60, rnd() * 3, 0, 7); g.fill(); }
        for (const r of G0.lakes || []) { g.beginPath(); ringPath(r); g.fillStyle = '#a9c4c6'; g.fill(); g.strokeStyle = '#3f7896'; g.lineWidth = 2; g.stroke(); }
        if (G0.borders !== false) { g.save(); g.setLineDash([12, 9]); g.strokeStyle = 'rgba(122,42,26,0.6)'; g.lineWidth = 2.6; for (const L of G0.land || []) { g.beginPath(); for (const r of L.rings) ringPath(r); g.stroke(); } g.restore(); }
        g.strokeStyle = '#3f7896'; g.lineWidth = 2.6; for (const r of G0.rivers || []) { g.beginPath(); r.forEach((q, i) => { const [x, y] = P2(q); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }
        for (const lb of G0.labels || []) { const [x, y] = P2([lb.lon, lb.lat]); g.save(); g.font = `bold ${lb.size || 44}px Georgia, serif`; g.textAlign = 'center'; g.fillStyle = lb.color || 'rgba(110,60,30,0.6)'; if (g.letterSpacing !== undefined) g.letterSpacing = '6px'; g.fillText(lb.text, x, y); g.restore(); }
      }
      const step = sx > 40 ? 10 : sx > 12 ? 5 : sx > 4 ? 2 : 1; g.strokeStyle = 'rgba(90,70,40,0.35)'; g.lineWidth = 1.5;
      for (let lo = Math.ceil((cx - w / 2 / k / cosl) / step) * step; lo < cx + w / 2 / k / cosl; lo += step) { const [x0] = toC(xy({ lon: lo, lat: cy })); g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0, CH); g.stroke(); }
      for (let la = Math.ceil((cy - d / 2 / k) / step) * step; la < cy + d / 2 / k; la += step) { const [, y0] = toC(xy({ lon: cx, lat: la })); g.beginPath(); g.moveTo(0, y0); g.lineTo(CW, y0); g.stroke(); }
      g.strokeStyle = '#5a3e22'; g.lineWidth = 10; g.strokeRect(14, 14, CW - 28, CH - 28); g.lineWidth = 3; g.strokeRect(30, 30, CW - 60, CH - 60);
      const rx = CW - 110, ry = CH - 110; g.fillStyle = '#5a3e22'; g.beginPath(); g.moveTo(rx, ry - 60); g.lineTo(rx + 14, ry); g.lineTo(rx, ry + 60); g.lineTo(rx - 14, ry); g.closePath(); g.fill(); g.beginPath(); g.moveTo(rx - 60, ry); g.lineTo(rx, ry + 14); g.lineTo(rx + 60, ry); g.lineTo(rx, ry - 14); g.closePath(); g.fill(); g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText('N', rx, ry - 70);
      if (p.title) { g.fillStyle = '#7a2a1a'; g.fillRect(CW * 0.2, 44, CW * 0.6, 64); g.fillStyle = '#f7ecd2'; g.font = 'bold 40px Arial'; g.fillText(p.title, CW / 2, 90); }
      const taken = [];                                   // labels step aside when two places are close: above, below, right, left
      const useIcons = (p.marker || 'none') !== 'none' && p.icons !== false && route.length >= 2;
      if (useIcons) { const [ex, ey] = toC(xy(pts[route[route.length - 1]])), iw = (p.icon_size ?? 0.36) / 3 * CW, ih = iw * 0.75; taken.push([ex - iw * 0.6, ey - ih * 1.25, ex + iw * 0.6, ey + ih * 0.2]); }   // the icons park here: labels step aside
      pts.filter(q => !String(q.name).startsWith('~')).forEach(q => { const [x, y] = toC(xy(q)); g.fillStyle = '#c23d33'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = '#3a1a10'; g.stroke(); });
      pts.filter(q => !String(q.name).startsWith('~')).forEach(q => { const [x, y] = toC(xy(q)), txt = q.label || q.name; g.font = 'bold 34px Arial'; const tw = g.measureText(txt).width;
        const tries = [[0, -24, 'center'], [0, 52, 'center'], [22, 12, 'left'], [-22, 12, 'right']];
        let pick = tries[0];
        for (const tr of tries) { const bx0 = tr[2] === 'center' ? x + tr[0] - tw / 2 : tr[2] === 'left' ? x + tr[0] : x + tr[0] - tw, by0 = y + tr[1] - 30;
          if (!taken.some(b => bx0 < b[2] && bx0 + tw > b[0] && by0 < b[3] && by0 + 36 > b[1])) { pick = tr; taken.push([bx0, by0, bx0 + tw, by0 + 36]); break; } }
        g.textAlign = pick[2]; g.lineWidth = 7; g.strokeStyle = '#f2e8cc'; g.fillStyle = '#2a1a10'; g.strokeText(txt, x + pick[0], y + pick[1]); g.fillText(txt, x + pick[0], y + pick[1]); });
      g.textAlign = 'center';
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const paper = H.plane('map_paper', 'paper', w, d, [0, 0, z], new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), { flat: !p.wall });   // unlit: a map always reads, whatever the light
      if (p.wall) { paper.position.copy(B2T([0, 0, (p.zz ?? 1.0) + d / 2])); }
      // the route: a tube through the route points, revealed along its length; the marker rides its tip
      const rp = route.map(i => pts[i]).filter(Boolean).map(q => { const [x, y] = xy(q); return p.wall ? B2T([x, -0.03, (p.zz ?? 1.0) + d / 2 + y]) : B2T([x, y, z + 0.03]); });
      if (rp.length >= 2) {
        const curve = new THREE.CatmullRomCurve3(rp, false, 'centripetal'); const tube = new THREE.TubeGeometry(curve, 240, Math.max(0.018, w * 0.007), 6, false);
        const line = new THREE.Mesh(tube, glow(p.color || '#c23d33')); line.name = 'map_route'; line.userData.role = 'lamp'; line.userData.noExport = true; H.grp.add(line);
        const full = tube.index.count, mk = new THREE.Group(); H.grp.add(mk);
        const kind = p.marker || 'none', mcol = toon('#3a3a3a');
        if (kind === 'ship') { const hull = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.1), toon('#6a4a30')); const sail = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.14), new THREE.MeshToonMaterial({ color: '#f2ead2', side: THREE.DoubleSide })); sail.position.y = 0.1; sail.rotation.y = Math.PI / 2; mk.add(hull, sail); }
        else if (kind === 'plane') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.26, 8), mcol); b.rotation.z = Math.PI / 2; const wg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.01, 0.3), mcol); mk.add(b, wg); mk.position.y = 0.08; }
        else if (kind === 'truck' || kind === 'train') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.1), toon(kind === 'train' ? '#2a2a30' : '#5a6040')); b.position.y = 0.04; mk.add(b); }
        else if (kind === 'walk' || kind === 'army') { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6), mcol); pole.position.y = 0.11; const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.06), new THREE.MeshToonMaterial({ color: p.color || '#c23d33', side: THREE.DoubleSide })); fl.position.set(0.05, 0.19, 0); mk.add(pole, fl); }
        mk.visible = kind !== 'none';
        const t0 = p.t0, t1 = p.t1;
        updaters.push((f, tt) => { let u = 1; if (t0 != null && t1 != null && t1 > t0) { u = Math.min(1, Math.max(0, (tt - t0) / (t1 - t0))); u = u * u * (3 - 2 * u); }
          tube.setDrawRange(0, Math.max(6, Math.floor(full * u / 6) * 6)); const q = curve.getPointAt(Math.max(0.001, u)), tg = curve.getTangentAt(Math.max(0.001, u)); mk.position.set(q.x, q.y + (kind === 'plane' ? 0.08 : 0), q.z); mk.rotation.y = Math.atan2(-tg.z, tg.x); });
        if (useIcons) {  // flat picture icons ride the route (readable from the straight-down map camera); count = a fleet, a convoy, an army
          const ic = document.createElement('canvas'); ic.width = 160; ic.height = 120; { const q = ic.getContext('2d'), fc = p.color || '#c23d33'; q.lineJoin = 'round'; q.lineCap = 'round'; q.strokeStyle = '#2a1a10'; q.lineWidth = 6;
            const poly = (pp, col) => { q.fillStyle = col; q.beginPath(); pp.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); q.closePath(); q.fill(); q.stroke(); };
            const wheel = (x, y, r) => { q.fillStyle = '#2a2a2a'; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); q.stroke(); };
            if (kind === 'ship') { poly([[70, 14], [112, 22], [108, 78], [66, 80]], p.icon_sail || '#b0643a'); poly([[36, 34], [64, 38], [62, 80], [34, 80]], p.icon_sail || '#b0643a'); poly([[6, 74], [154, 80], [132, 108], [28, 108]], p.icon_hull || '#5a3a22'); poly([[70, 14], [70, 2], [92, 8]], fc); }
            else if (kind === 'steamship') { poly([[8, 70], [152, 70], [134, 104], [26, 104]], p.icon_hull || '#4a4e58'); poly([[48, 46], [112, 46], [112, 70], [48, 70]], '#e8e4da'); poly([[68, 18], [86, 18], [86, 46], [68, 46]], fc); }
            else if (kind === 'plane') { poly([[10, 58], [130, 50], [152, 60], [130, 70], [10, 66]], p.icon_hull || '#6a7a5a'); poly([[60, 60], [96, 60], [70, 100], [52, 100]], p.icon_hull || '#6a7a5a'); poly([[12, 58], [30, 30], [40, 30], [34, 60]], p.icon_hull || '#6a7a5a'); q.beginPath(); q.moveTo(154, 40); q.lineTo(154, 80); q.stroke(); }
            else if (kind === 'truck') { poly([[10, 40], [100, 40], [100, 92], [10, 92]], p.icon_hull || '#5a6040'); poly([[104, 56], [140, 56], [150, 74], [150, 92], [104, 92]], p.icon_hull || '#5a6040'); wheel(34, 96, 13); wheel(80, 96, 13); wheel(128, 96, 13); }
            else if (kind === 'tank') { poly([[12, 70], [148, 70], [138, 104], [22, 104]], '#3a3a36'); poly([[20, 52], [140, 52], [148, 72], [12, 72]], p.icon_hull || '#5f6648'); poly([[50, 30], [104, 30], [112, 52], [44, 52]], p.icon_hull || '#5f6648'); q.beginPath(); q.moveTo(110, 40); q.lineTo(156, 40); q.stroke(); }
            else if (kind === 'train') { poly([[60, 36], [150, 36], [150, 92], [60, 92]], p.icon_hull || '#2a2a30'); poly([[10, 50], [60, 50], [60, 92], [10, 92]], '#7a3a2a'); poly([[122, 14], [138, 14], [138, 36], [122, 36]], '#1a1a1a'); wheel(30, 98, 11); wheel(82, 98, 12); wheel(128, 98, 12); }
            else { const man = (x, col) => { q.fillStyle = col; q.beginPath(); q.arc(x, 40, 13, 0, 7); q.fill(); q.stroke(); poly([[x - 12, 56], [x + 12, 56], [x + 12, 92], [x - 12, 92]], col); q.beginPath(); q.moveTo(x - 6, 92); q.lineTo(x - 8, 112); q.moveTo(x + 6, 92); q.lineTo(x + 8, 112); q.stroke(); };
              if (kind === 'army') { man(40, p.icon_hull || '#6a5a3a'); man(80, p.icon_hull || '#6a5a3a'); man(120, p.icon_hull || '#6a5a3a'); q.beginPath(); q.moveTo(140, 110); q.lineTo(140, 10); q.stroke(); poly([[140, 10], [158, 18], [140, 28]], fc); } else man(80, p.icon_hull || '#8a6a4a'); } }
          const itx = new THREE.CanvasTexture(ic); itx.colorSpace = THREE.SRGBColorSpace; const n = Math.max(1, p.count ?? 1), isz = (p.icon_size ?? 0.36) * w / 3, icons = [];
          for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(isz, isz * 0.75), new THREE.MeshBasicMaterial({ map: itx, transparent: true, alphaTest: 0.3, toneMapped: false, side: THREE.DoubleSide })); if (!p.wall) m.rotation.x = -Math.PI / 2; m.name = 'map_icon'; m.userData.noExport = true; H.grp.add(m); icons.push(m); }
          mk.visible = false; const gap = n > 1 ? Math.min(0.06, 0.3 / (n - 1)) : 0;
          updaters.push((f, tt) => { let u = 1; if (t0 != null && t1 != null && t1 > t0) { u = Math.min(1, Math.max(0, (tt - t0) / (t1 - t0))); u = u * u * (3 - 2 * u); }
            icons.forEach((m, i) => { const ui = u - i * gap; m.visible = ui > 0.004; const uu = Math.max(0.001, Math.min(1, ui)), q = curve.getPointAt(uu), tg = curve.getTangentAt(uu), off = (i % 2 ? 1 : -1) * Math.min(i, 2) * isz * 0.32;
              if (p.wall) m.position.set(q.x - tg.y * off, q.y + tg.x * off + isz * 0.3, q.z + 0.01 * (i + 1)); else m.position.set(q.x - tg.z * off, q.y + 0.012 + i * 0.002, q.z + tg.x * off - isz * 0.3);
              m.scale.x = tg.x < 0 ? -1 : 1; }); });
        }
        const end = curve.getPointAt(1); H.anchor(p.name + '_end', [end.x, -end.z, end.y]);
      }
      H.anchor(p.name, [0, 0, p.wall ? (p.zz ?? 1.0) + d / 2 : z]);
    },
    ball(H, p) {        // leather football (old style: brown panels) or a modern white one (modern: true)
      const r = p.size ?? 0.11, c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
      g.fillStyle = p.modern ? '#f6f6f2' : '#9a5a2a'; g.fillRect(0, 0, 128, 64); g.strokeStyle = p.modern ? '#1a1a1a' : '#5a3010'; g.lineWidth = 3;
      for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, 64); g.stroke(); } if (p.modern) for (let i = 0; i < 6; i++) { g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(10 + i * 22, 20 + (i % 2) * 24, 6, 0, 7); g.fill(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      H.ball('ball', 'cloth', r, [0, 0, (p.z0 ?? 0) + r], '#ffffff', { material: new THREE.MeshToonMaterial({ map: t }), seg: 16, seg2: 12 });
      H.anchor(p.name, [0, -0.4, (p.z0 ?? 0) + r]);
    },
    crater(H, p) { const r = p.r ?? 1.2; const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), toon(p.color || '#6a5a48')); m.rotation.x = -Math.PI / 2; m.position.copy(B2T([0, 0, 0.008])); m.name = 'crater'; m.userData.role = 'ground'; m.receiveShadow = true; H.grp.add(m); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; H.ball('crater_rim', 'ground', r * 0.32, [Math.cos(a) * r, Math.sin(a) * r, -r * 0.12], p.rim || '#7a6a56', { sz: [1.4, 1, 0.45], seg: 7, seg2: 5 }); } H.anchor(p.name, [0, -r - 0.6, 0.2]); },
    stump(H, p) { H.cyl('stump', 'wood', p.r ?? 0.3, p.h ?? 0.9, [0, 0, 0], '#4a3a2c', { seg: 8, r2: (p.r ?? 0.3) * 0.7 }); H.anchor(p.name, [0, -0.6, 0.5]); },
    christmas_tree(H, p) { pine(H, [0, 0], p.h ?? 1.6, '#2f6a3f', !!p.snow); const cols = ['#e23a3a', '#f2c94c', '#3a8ae2']; for (let i = 0; i < 12; i++) { const a = i * 2.4, z = 0.35 + (i % 4) * 0.3; H.ball('lamp_globe', 'lamp', 0.035, [Math.cos(a) * (0.42 - z * 0.18), Math.sin(a) * (0.42 - z * 0.18) - 0.05, z], cols[i % 3], { material: glow(cols[i % 3]), cast: false }); } H.anchor(p.name, [0, -0.8, 0.8]); },
    text_card(H, p) { H.text('text_card', p.text || '', p.w ?? 1.2, p.h ?? 0.5, [0, 0, p.zz ?? 1.4], { bg: p.bg || '#f2e4b8', fg: p.fg || '#2a1a10' }); H.anchor(p.name, [0, -0.8, p.zz ?? 1.4]); },
  };

  // ------------------------------------------------------------------ build the items
  const unknown = [];
  for (const it0 of expandScatter(layout.items || [])) {
    const kind = it0.kind, fn = MAKERS[kind];
    if (!fn) { unknown.push(kind); continue; }
    const scen = !!it0.scenery;
    if (!scen) counts[kind] = (counts[kind] || 0) + 1;
    const name = scen ? '__scenery' : (it0.id || (counts[kind] > 1 ? kind + '_' + counts[kind] : kind));
    const H = item(it0, kind); const p = P(it0, { name });
    if (it0.color && !p.color) p.color = it0.color;
    fn(H, p);
    if (it0.anim || it0.bob) animate(H.grp, it0);
    events(H, it0);
    if (scen) {     // set dressing: no anchors, no camera box, no shadow; remembered for the lens test
      for (const k of Object.keys(anchors)) if (k.startsWith('__scenery')) delete anchors[k];
      H.grp.traverse(o => { if (o.isMesh) o.castShadow = false; }); H.grp.updateMatrixWorld(true); const sb = new THREE.Box3().setFromObject(H.grp);
      if (!sb.isEmpty()) { const c = sb.getCenter(new THREE.Vector3()), sz = sb.getSize(new THREE.Vector3()); SCN.push({ grp: H.grp, c: [c.x, -c.z, c.y], r: Math.max(0.3, 0.5 * Math.hypot(sz.x, sz.z)) }); }
      continue;
    }
    if (!(name in anchors)) H.anchor(name, [0, -0.6, 0.6]);
    // bounding box in plan coordinates: the compiler aims object inserts at its centre and sizes the shot from it
    H.grp.updateMatrixWorld(true); const bb = new THREE.Box3(), sb = new THREE.Box3();   // sb = the solid part at body height (no thin posts, no awnings or roofs above the head)
    H.grp.traverse(o => { if (o.isMesh && !o.userData.noExport) { o.geometry.computeBoundingBox(); const mb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); bb.union(mb); const ms = mb.getSize(new THREE.Vector3()); if (ms.x * ms.z >= 0.02 && mb.min.y < 1.8) sb.union(mb); } });
    if (!bb.isEmpty()) { const c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3()); const r3 = v => Math.round(v * 1000) / 1000;
      boxes[name] = { c: [r3(c.x), r3(-c.z), r3(c.y)], s: [r3(s.x), r3(s.z), r3(s.y)], kind };
      if (!sb.isEmpty()) { const c2 = sb.getCenter(new THREE.Vector3()), s2 = sb.getSize(new THREE.Vector3()); boxes[name].sb = { c: [r3(c2.x), r3(-c2.z), r3(c2.y)], s: [r3(s2.x), r3(s2.z), r3(s2.y)] }; } }
  }
  if (unknown.length) console.warn('story_kit: unknown item kinds (see catalog/PLACES.md): ' + [...new Set(unknown)].join(', '));

  // ------------------------------------------------------------------ weather
  const wx = layout.weather || 'none';
  if (wx === 'snow' || wx === 'rain') {
    const N = wx === 'snow' ? 2600 : 1800, pos = new Float32Array(N * 3), base = [];
    for (let i = 0; i < N; i++) base.push([R(-16, 16), R(-6, 22), R(0, 12), R(0.6, 1.4), R(0, 6.28)]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dot = document.createElement('canvas'); dot.width = dot.height = 32; { const g = dot.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }
    const m = new THREE.PointsMaterial({ color: wx === 'snow' ? '#ffffff' : '#c8d8f0', map: new THREE.CanvasTexture(dot), alphaTest: 0.02, size: wx === 'snow' ? 0.075 : 0.035, transparent: true, opacity: wx === 'snow' ? 0.95 : 0.6, depthWrite: false, toneMapped: false });
    const pts = new THREE.Points(geo, m); pts.frustumCulled = false; pts.name = 'weather'; pts.userData.noExport = true; scene.add(pts);
    updaters.push((f, t) => {
      for (let i = 0; i < N; i++) { const [x, y, z, sp, ph] = base[i]; const fall = wx === 'snow' ? 0.9 * sp : 9 * sp; const zz = ((z - t * fall) % 12 + 12) % 12; const xx = x + (wx === 'snow' ? Math.sin(t * 0.8 * sp + ph) * 0.35 : 0);
        const v = B2T([xx, y, zz]); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; }
      geo.attributes.position.needsUpdate = true;
    });
  }

  // ------------------------------------------------------------------ far layers and haze (depth: far things fade into the horizon)
  if (outdoor) {
    const FAR = Array.isArray(layout.far) ? layout.far : layout.far ? [layout.far] : [];
    if (FAR.length) { const g1 = item({ at: [0, 0] }, 'far');
      const ringA = (n, r0, r1, a0 = -1.3, a1 = 1.3) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * (i + rnd() * 0.7) / n, r = R(r0, r1); return [Math.sin(a) * r, Math.cos(a) * r]; });
      for (const f of FAR) {
        if (f === 'karst') for (const [x, y] of ringA(20, 80, 140)) karst(g1, [x, y], R(12, 28), R(5, 10));
        else if (f === 'treeline') for (const [x, y] of ringA(110, 34, 48)) { const r = R(2.4, 4.4); g1.ball('far_tree', 'foliage', r, [x, y, r * R(0.8, 1.3)], ['#4a7342', '#557d48', '#3f6a3a', '#5f8a4e'][Math.floor(rnd() * 4)], { seg: 8, seg2: 6, cast: false, recv: false }); }
        else if (f === 'palms') for (const [x, y] of ringA(46, 28, 46)) pine(g1, [x, y], R(6, 10), '#4a7a3a', false, 'palm');
        else if (f === 'village') for (const [x, y] of ringA(14, 30, 44)) { g1.box('far_house', 'wood', 4, 3, 2.2, [x, y, 0], '#b89a6a', { cast: false, recv: false }); g1.gable('far_roof', 'roof', 4.6, 3.8, 1.8, [x, y, 2.2], '#8a7a4a', { cast: false, recv: false }); }
        else console.warn(`story_kit: far layer '${f}' unknown (karst, treeline, palms, village)`);
      } }
  }
  if (layout.haze != null && scene.fog) { const h = Math.max(0, Math.min(1, layout.haze)); scene.fog.near = 30 - 24 * h; scene.fog.far = 260 - 205 * h; if (layout.haze_color) scene.fog.color.set(layout.haze_color); }

  // ------------------------------------------------------------------ stage spots (where actors stand) - always present
  const SP = layout.spots || {};
  const spots = { center: [0, 0.6, 0], left: [-1.5, 1.2, 0], right: [1.5, 1.2, 0], back: [0, 2.6, 0], back_left: [-2.2, 2.8, 0], back_right: [2.2, 2.8, 0], front_left: [-1.1, -0.1, 0], front_right: [1.1, -0.1, 0], far: [0, 6, 0], ...SP };
  for (const [k, v] of Object.entries(spots)) anchors['spot_' + k] = v;
  anchors.center = anchors.center || [0, 0.6, 0];

  // set dressing never sits on the lens or between the lens and what the shot looks at: it hides for that frame
  updaters.push((f, t, RR) => {
    const c = RR && RR.cam && RR.cam[f]; if (!c || !SCN.length) return; const Pc = c.pos, A = c.aim;
    const dx = A[0] - Pc[0], dy = A[1] - Pc[1], dz = A[2] - Pc[2], D = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, near = Math.max(2.5, 0.35 * D), cone = Math.atan(0.13);
    for (const sc of SCN) { const ex = sc.c[0] - Pc[0], ey = sc.c[1] - Pc[1], ez = sc.c[2] - Pc[2], d = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-6; let hide = d < sc.r + near;
      if (!hide && d < D) { const cosA = (ex * dx + ey * dy + ez * dz) / (d * D); hide = Math.acos(Math.max(-1, Math.min(1, cosA))) < cone + Math.asin(Math.min(1, sc.r / d)); }
      sc.grp.visible = !hide; }
  });
  return { anchors, boxes, update: (f, t, RR) => { for (const u of updaters) u(f, t, RR); } };
}

export const KIT_VERSION = 1;
