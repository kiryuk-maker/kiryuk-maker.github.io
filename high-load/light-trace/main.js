import { prepareRealism, photoDetail, photoNormal, realIceMaps } from '../kit/realism-vr.js';
await prepareRealism('light-trace');
// LIGHT TRACE：目の前の空中に浮かぶ光の線を、手でなぞる。奥行きのある形や、両手で同時になぞる形もある
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, note, Model, vmat, texMat, roundBox, lathe, planarUV, instances, rnd, treeGeo, rockGeo, waterMat } from '../kit/vrkit.js?v=20261228real1';

const K = createKit({ demo: 'light', sound: { song: 'light', music: 'night', amb: ['water', 'wind', 'crickets'], reverb: [2.6, 0.3], seed: 17 }, bg: 0x10203a, fog: [20, 90], exposure: 1.1,
  sky: { top: 0x050a1c, hor: 0x1b3350, ground: 0x050b14, exp: 0.5, sun: [0.6, 0.35, -0.7], sunCol: 0xeaf0ff, stars: 1, milky: 0.35, aurora: 1.5, ridge: [0.3, 0.17, 0.07], ridgeCol: [0x28405e, 0x152a40, 0x08131e], snow: 0.85, trees: 0.03, seed: 3.1 },
  skyOpt: { envIntensity: 1 },
  light: { hemi: [0x8ac8d8, 0x1a2430, 0.7], sun: 0xb8d4ff, int: 1.1, dir: [0.5, 0.8, -0.2], box: 5, at: [0, 0, -1] }, deskCam: [0, 1.6, 0], deskLook: [0, 1.3, -2] });
const { scene } = K;
const TIME = 75, FEVER_T = 8, N = 90, TUBE_R = 0.012, RADIAL = 10;
const F = new V3(0, 0, -1), R = new V3(1, 0, 0);

// ===== 景色 =====
const lamps = []; let boats = null;
{
  const R0 = rnd(13), wm = waterMat(K.sky.cube, { deep: 0x03101c, amp: 0.11, rep: 0.22, fogColor: 0x14283f, fogRange: [45, 130], bright: 1.15 }); K.anim(wm);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(140, 64).rotateX(-Math.PI / 2), wm); lake.position.y = -0.42; scene.add(lake);
  const deck = new THREE.Mesh(planarUV(new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2), 0.3), texMat('wood', { a: 0x4a3a30, b: 0x96806a, planks: 4, rough: 0.6 })); deck.receiveShadow = true; scene.add(deck);
  const pier = new THREE.Mesh(planarUV(new THREE.PlaneGeometry(1.6, 12).rotateX(-Math.PI / 2).translate(0, -0.003, 7.5), 0.3), deck.material); pier.receiveShadow = true; scene.add(pier);
  const M = new Model(), w = { c: 0x4a3626, top: 0x7a6048, r: 0.9, jit: 0.06 }, post = (x, z, h) => { M.add(new THREE.CylinderGeometry(0.075, 0.085, h + 1.2, 12), { ...w, p: [x, h / 2 - 0.6, z] }); M.add(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 12), { c: 0x8fa0b0, r: 0.8, p: [x, h + 0.005, z] }); };
  for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) M.add(roundBox(a ? 0.1 : 3.8, 0.16, a ? 3.8 : 0.1, 0.02, 1), { ...w, p: [a * 1.85, -0.07, b * 1.85] });
  const P = [[-1.8, -1.8, 0.95], [1.8, -1.8, 0.95], [-1.8, 1.8, 0.95], [1.8, 1.8, 0.95], [-0.85, 5, 0.5], [0.85, 5, 0.5], [-0.85, 9, 0.5], [0.85, 9, 0.5]]; for (const [x, z, h] of P) post(x, z, h);
  // 手すりの綱とランタン
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([new V3(s * 1.8, 0.85, -1.8), new V3(s * 1.8, 0.62, -0.6), new V3(s * 1.8, 0.62, 0.6), new V3(s * 1.8, 0.85, 1.8)]); M.add(new THREE.TubeGeometry(c, 26, 0.016, 7), { c: 0xb89a6a, r: 0.95, jit: 0.2 }); }
  for (const [x, z, h] of P.slice(0, 4)) { const y = h + 0.02; M.add(new THREE.CylinderGeometry(0.075, 0.085, 0.03, 16), { c: 0x2a2f3a, r: 0.4, m: 0.8, p: [x, y + 0.015, z] }); M.add(lathe([[0.05, 0], [0.065, 0.05], [0.06, 0.12], [0.045, 0.15]], 18), { c: 0xffc46a, e: 2.4, r: 0.3, p: [x, y + 0.03, z] }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; M.add(new THREE.CylinderGeometry(0.005, 0.005, 0.16, 5), { c: 0x2a2f3a, r: 0.4, m: 0.8, p: [x + Math.cos(a) * 0.072, y + 0.1, z + Math.sin(a) * 0.072] }); } M.add(new THREE.ConeGeometry(0.095, 0.07, 16), { c: 0x2a2f3a, r: 0.4, m: 0.8, p: [x, y + 0.215, z] }); M.add(new THREE.TorusGeometry(0.03, 0.005, 6, 16), { c: 0x2a2f3a, r: 0.4, m: 0.8, p: [x, y + 0.27, z] }); const gl = glowSprite(0xffb45a, 0.75); gl.position.set(x, y + 0.11, z); gl.material.opacity = 0.6; scene.add(gl); lamps.push(gl); }
  scene.add(photoDetail(M.mesh(),'wood',2,.32));
  const pl = new THREE.PointLight(0xffb060, 1.6, 6, 1.8); pl.position.set(0, 1.0, -1.7); scene.add(pl);
  // 岸の木と岩、近くの小島
  const tm = vmat({ matte: true }); for (const sd of [3, 7]) scene.add(instances(treeGeo({ pine: true, seed: sd, leaf: 0x16302e, leafTop: 0x3a6a5c }), tm, 60, (o) => { const a = (R0() - 0.5) * 5.4, r = 34 + R0() * 22 - Math.abs(a) * 4; o.position.set(Math.sin(a) * r, -0.6, -Math.cos(a) * r); o.rotation.y = R0() * 6; o.scale.setScalar(1.5 + R0() * 1.8); }, false));
  scene.add(instances(rockGeo(8, 0x2a3440, 0x66788a), tm, 70, (o) => { const a = (R0() - 0.5) * 6, r = 30 + R0() * 8 - Math.abs(a) * 3; o.position.set(Math.sin(a) * r, -0.5, -Math.cos(a) * r); o.rotation.set(R0(), R0() * 6, 0); o.scale.setScalar(0.8 + R0() * 2.4); }, false));
  for (const [x, z, sc] of [[-9, -15, 1], [11, -19, 1.3]]) { scene.add(instances(rockGeo(3, 0x2a3440, 0x66788a), tm, 6, (o, i) => { o.position.set(x + Math.cos(i) * 0.9 * sc, -0.45, z + Math.sin(i) * 0.9 * sc); o.rotation.y = i * 2; o.scale.setScalar((1.2 + (i % 3) * 0.4) * sc); }, false)); scene.add(instances(treeGeo({ pine: true, seed: 4, leaf: 0x16302e, leafTop: 0x3a6a5c }), tm, 3, (o, i) => { o.position.set(x + (i - 1) * 0.6 * sc, 0, z + (i % 2) * 0.4); o.scale.setScalar((0.6 + i * 0.22) * sc); o.rotation.y = i * 2; }, false)); }
  // 水に浮かぶ灯ろう
  const L = new Model(); L.add(roundBox(0.34, 0.04, 0.34, 0.015, 1), { c: 0x6a4a30, r: 0.8 }); L.add(roundBox(0.24, 0.26, 0.24, 0.03, 2), { c: 0xff9a4a, top: 0xffe0a0, e: 1.5, r: 0.8, p: [0, 0.15, 0] }); for (const a of [-1, 1]) for (const b of [-1, 1]) L.add(new THREE.BoxGeometry(0.014, 0.28, 0.014), { c: 0x4a3020, p: [a * 0.122, 0.15, b * 0.122] });
  boats = instances(L.build(), vmat(), 26, (o) => { const a = (R0() - 0.5) * 2.6, r = 4 + R0() * 18; o.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r); o.rotation.y = R0() * 6; o.scale.setScalar(0.8 + R0() * 0.5); const s = glowSprite(0xff9a40, 1.1); s.material.opacity = 0.35; s.position.set(o.position.x, -0.22, o.position.z); scene.add(s); const r2 = glowSprite(0xff8a30, 1); r2.scale.set(0.55, 1.5, 1); r2.material.opacity = 0.16; r2.position.set(o.position.x * 0.985, -0.95, o.position.z * 0.985); scene.add(r2); K.lowHide.push(r2); }, false); boats.position.y = -0.4; scene.add(boats);
}
const halo = glowSprite(COL.v, 4); halo.material.opacity = 0.12; scene.add(halo);

// ===== 手：光の筆 =====
const tipGeo = (() => { const M = new Model(); M.add(new THREE.OctahedronGeometry(0.017, 0), { c: 0xffffff, r: 0.08, e: 0.9, s: [0.8, 1.35, 0.8], flat: true }); M.add(new THREE.TorusGeometry(0.024, 0.0022, 8, 36), { c: 0xf0d080, r: 0.2, m: 1, rot: [Math.PI / 2, 0, 0] }); return M.build(); })();
K.addGloves({ c1: 0x2c3a5e, c2: 0xe8eefc, accent: [COL.c, COL.a] }); for (const h of K.hands) h.fist = false;
const trails = K.hands.map((h) => {
  const c = h.index === 0 ? COL.c : COL.a, tip = glowSprite(c, 0.12); h.root.add(tip);
  h.root.add(new THREE.Mesh(tipGeo, vmat({ rim: c, rimP: 1.6, fog: false })));
  const line = K.trail(40, 0.02, c, 0.85);
  return { h, tip, line };
});

// ===== 形（x 右・y 上・z 手前。中心からの m） =====
const TAU = Math.PI * 2;
const SHAPES = [
  { name: 'まる', f: (t) => [Math.sin(t * TAU) * 0.22, Math.cos(t * TAU) * 0.22, 0] },
  { name: 'ほし', f: (t) => { const k = t * 5, i = Math.floor(k), u = k - i, a = (j) => [Math.sin(j * 4 * Math.PI / 5) * 0.25, Math.cos(j * 4 * Math.PI / 5) * 0.25]; const p = a(i), q = a(i + 1); return [lerp(p[0], q[0], u), lerp(p[1], q[1], u), 0]; } },
  { name: 'ハート', f: (t) => { const a = t * TAU; return [0.016 * 16 * Math.sin(a) ** 3, 0.016 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - 0.02, 0]; } },
  { name: 'むげん', f: (t) => { const a = t * TAU; const d = 1 + Math.sin(a) ** 2; return [0.3 * Math.cos(a) / d, 0.3 * Math.sin(a) * Math.cos(a) / d, 0]; } },
  { name: 'なみ', f: (t) => [lerp(-0.32, 0.32, t), Math.sin(t * TAU * 1.5) * 0.12, 0] },
  { name: 'らせん', depth: true, f: (t) => [Math.sin(t * TAU * 2) * 0.15, Math.cos(t * TAU * 2) * 0.15, lerp(-0.18, 0.16, t)] },
  { name: 'ジグザグ', f: (t) => { const k = t * 4, i = Math.floor(Math.min(k, 3.999)), u = k - i; const xs = [-0.3, -0.15, 0, 0.15, 0.3], ys = [0.15, -0.15, 0.15, -0.15, 0.15]; return [lerp(xs[i], xs[i + 1], u), lerp(ys[i], ys[i + 1], u), 0]; } },
  { name: 'おくゆき', depth: true, f: (t) => { const k = t * 4, i = Math.floor(Math.min(k, 3.999)), u = k - i; const P = [[-0.2, 0.18, -0.15], [0.2, 0.18, -0.15], [0.2, -0.18, 0.15], [-0.2, -0.18, 0.15], [-0.2, 0.18, -0.15]]; return [0, 1, 2].map((j) => lerp(P[i][j], P[i + 1][j], u)); } },
  { name: 'うずまき', f: (t) => { const a = t * TAU * 2.2, r = 0.04 + t * 0.2; return [Math.sin(a) * r, Math.cos(a) * r, 0]; } },
  { name: 'ふたつのわ', twin: true, f: (t, s) => [s * 0.24 + Math.sin(t * TAU) * 0.12 * s, Math.cos(t * TAU) * 0.12, 0] },
  { name: 'つばさ', twin: true, f: (t, s) => { const a = t * Math.PI; return [s * (0.05 + Math.sin(a) * 0.32), 0.18 - t * 0.36 + Math.sin(a) * 0.08, 0]; } },
  { name: 'ハートを両手で', twin: true, f: (t, s) => { const a = t * Math.PI; return [s * 0.016 * 16 * Math.sin(a) ** 3, 0.016 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - 0.02, 0]; } },
];

let shape = null;
const center = new V3(); let S = 1;
const tmp = new V3(), tmp2 = new V3();
function buildPath(sh, side) {
  const pts = [];
  for (let i = 0; i <= N; i++) { const [x, y, z] = sh.f(i / N, side); pts.push(new V3().copy(center).addScaledVector(R, x * S).setY(center.y + y * S).addScaledVector(F, -z * S)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, N, TUBE_R, RADIAL, false);
  const cols = new Float32Array(geo.attributes.position.count * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }));
  const g2 = new THREE.TubeGeometry(curve, N, TUBE_R * 1.9, RADIAL, false); g2.setAttribute('color', geo.attributes.color); // にじむ光の外側
  const shell = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); mesh.add(shell);
  scene.add(mesh);
  const start = glowSprite(COL.g, 0.16); start.position.copy(pts[0]); scene.add(start);
  const next = glowSprite(0xffffff, 0.09); next.position.copy(pts[0]); scene.add(next);
  return { pts, mesh, shell, geo, cols, start, next, idx: 0, hand: null, side, devSum: 0, devN: 0, out: 0, done: false, lastNote: -1 };
}
function paint(p) {
  const fv = game.fever > 0;
  const base = new THREE.Color(fv ? COL.r : COL.v), done = new THREE.Color(COL.j), hot = new THREE.Color(0xffffff);
  const per = RADIAL + 1;
  for (let i = 0; i <= N; i++) {
    const c = i < p.idx ? done : i < p.idx + 3 && p.hand ? hot : base;
    for (let j = 0; j < per; j++) { const v = i * per + j; if (v * 3 + 2 < p.cols.length) p.cols.set([c.r, c.g, c.b], v * 3); }
  }
  p.geo.attributes.color.needsUpdate = true;
}
function removeShape() {
  if (!shape) return;
  for (const p of shape.paths) { scene.remove(p.mesh, p.start, p.next); p.geo.dispose(); p.shell.geometry.dispose(); p.shell.material.dispose(); p.mesh.material.dispose(); p.start.material.dispose(); p.next.material.dispose(); }
  shape = null;
}
function newShape() {
  removeShape();
  const pool = SHAPES.filter((s, i) => i !== game.lastShape && (game.done >= 2 || (!s.twin && !s.depth)));
  const sh = pick(pool); game.lastShape = SHAPES.indexOf(sh);
  const paths = sh.twin ? [buildPath(sh, -1), buildPath(sh, 1)] : [buildPath(sh, 1)];
  shape = { sh, paths, t0: K.t, par: (sh.twin ? 3.2 : 3.6) * (sh.depth ? 1.2 : 1), started: false };
  for (const p of paths) paint(p);
  K.popText(tmp.copy(center).setY(center.y + 0.42 * S).addScaledVector(F, 0.9), sh.twin ? `${sh.name}（両手）` : sh.name, sh.twin ? CSS.a : CSS.c, 1);
  K.tone(660, 0.1, 'triangle', 0.07); K.tone(990, 0.16, 'triangle', 0.06, 0.08);
}

// ===== 得点板 =====
const hud = K.makeHud(2.4, 0.46);
const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, done: 0, perfects: 0, lastShape: -1,
  gauge: 0, fever: 0, lockT: 0, home: new V3(), best: best('lighttrace'), gapT: 0 };
const mult = () => Math.min(6, 1 + Math.floor(game.combo / 3));
function drawHud() {
  const fv = game.fever > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: 'COMBO', value: `${game.combo} ×${mult() * (fv ? 2 : 1)}`, color: fv ? CSS.r : CSS.j },
  ], { value: fv ? game.fever / FEVER_T : game.gauge, color: fv ? CSS.r : CSS.v, label: fv ? 'FEVER ×2・線が太くなる' : 'FEVER' });
}
function layout() {
  game.home.set(K.head.x, 0, K.head.z);
  const H = clamp(K.head.y, 1.0, 2.0); S = H / 1.65;
  center.copy(game.home).addScaledVector(F, 0.5 * S).setY(H - 0.32 * S);
  halo.position.copy(center).addScaledVector(F, 2.5);
  hud.mesh.position.copy(game.home).addScaledVector(F, 2.6).setY(H + 0.75); hud.mesh.lookAt(game.home.x, H, game.home.z);
}
function readyBoard() {
  K.showBoard('LIGHT TRACE', [
    '目の前の光の線を、緑の始点から手でなぞる（ボタンは使わない）',
    '速く・線からはみ出さずになぞるほど高得点。両手の形は左右同時に',
    { t: 'トリガーでスタート（75秒）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.v);
}
function startGame() {
  layout();
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, done: 0, perfects: 0, gauge: 0, fever: 0, gapT: 0, lastShape: -1 });
  newShape();
  K.hideBoard(); K.sfx.fanfare(); K.hype('TRACE!', CSS.v, '', 1, 3);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5; removeShape();
  K.finish({ key: 'lighttrace', game, title: 'TIME UP', color: CSS.v, q: Math.min(1, game.done / 15) * 0.6 + game.perfects / Math.max(1, game.done) * 0.4,
    stat: [['なぞった形', game.done], ['PERFECT', game.perfects], ['最大コンボ', game.maxCombo]] });
}
function finish() {
  const used = K.t - shape.t0;
  let dev = 0, n = 0, outs = 0;
  for (const p of shape.paths) { dev += p.devSum; n += p.devN; outs += p.out; }
  const acc = clamp(1 - (dev / Math.max(1, n)) / 0.06, 0, 1);
  const speed = clamp(shape.par / Math.max(0.6, used), 0.3, 2);
  const perfect = acc > 0.6 && used < shape.par && outs === 0;
  game.done++; game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo); if (perfect) game.perfects++;
  const fv = game.fever > 0 ? 2 : 1;
  const pts = Math.round((300 + acc * 400 + speed * 200) * (shape.sh.twin ? 1.5 : 1) * (shape.sh.depth ? 1.3 : 1) / 10) * 10 * mult() * fv + (perfect ? 500 * fv : 0);
  game.score += pts;
  const label = perfect ? 'PERFECT!' : acc > 0.5 ? 'GREAT' : 'CLEAR';
  K.hype(label, perfect ? CSS.j : CSS.c, `+${pts.toLocaleString()}　${used.toFixed(1)}秒　ずれ ${Math.round((dev / Math.max(1, n)) * 1000)}mm`, 1.1, 3);
  for (const p of shape.paths) for (let i = 0; i <= N; i += 6) K.burst(p.pts[i], perfect ? COL.j : COL.c, 2, 1.5, 0.7, 0.8);
  K.sfx.fanfare(); if (perfect) K.sfx.coin(3);
  for (const h of K.hands) h.haptic(perfect ? 0.8 : 0.5, 80);
  if (game.combo % 3 === 0) K.sfx.up(mult());
  if (game.fever <= 0) {
    game.gauge = Math.min(1, game.gauge + (perfect ? 0.3 : 0.15));
    if (game.gauge >= 1) { game.gauge = 0; game.fever = FEVER_T; K.sfx.fever(); setTimeout(() => K.hype('FEVER!!', CSS.r, '8秒間 得点2倍・はみ出しにくい', 1.3, 3), K.forceDt ? 0 : 1100); }
  }
  removeShape(); game.gapT = 0.7;
  drawHud();
}

// ===== なぞる =====
function tracePath(p, h, dt) {
  const fv = game.fever > 0;
  const tol = (fv ? 0.1 : 0.06) * S;
  if (!p.hand) {
    if (h.pos.distanceTo(p.pts[0]) < tol * 1.4) { p.hand = h; p.idx = 1; K.tone(523.25, 0.08, 'triangle', 0.1); h.haptic(0.3, 20); shape.started = true; }
    return;
  }
  let adv = false;
  for (let k = p.idx; k < Math.min(N + 1, p.idx + 8); k++) {
    if (h.pos.distanceTo(p.pts[k]) < tol) { p.idx = k + 1; adv = true; }
  }
  // 線からのずれ
  let dmin = 9;
  for (let k = Math.max(0, p.idx - 4); k < Math.min(N + 1, p.idx + 4); k++) dmin = Math.min(dmin, h.pos.distanceTo(p.pts[k]));
  p.devSum += Math.min(dmin, 0.15); p.devN++;
  if (dmin > tol * 2.2) { if (!p.outNow) { p.out++; p.outNow = true; K.tone(200, 0.08, 'square', 0.05); h.haptic(0.6, 30); } }
  else p.outNow = false;
  if (adv) {
    const step = Math.floor(p.idx / (N / 10));
    if (step > p.lastNote) { p.lastNote = step; K.fx.chime(step, 0.6); h.haptic(0.15, 10); }
    paint(p);
    if (p.idx > N) { p.done = true; p.next.visible = false; }
  }
}

// ===== PC 操作と自動プレイ =====
addEventListener('wheel', (e) => { K.deskDepth = clamp(K.deskDepth - e.deltaY * 0.0006, 0.3, 0.9); });
const botPos = [new V3(), new V3()];
K.deskDrive = (h, dt) => {
  if (!shape || game.state !== 'play') return false;
  const twin = shape.sh.twin;
  if (BOT) {
    const p = twin ? shape.paths[h.side === 'left' ? 0 : 1] : (h.side === 'right' ? shape.paths[0] : null);
    const b = botPos[h.index];
    if (p) {
      const target = p.pts[Math.min(N, p.hand ? p.idx + 2 : 0)];
      b.lerp(target, Math.min(1, dt * (p.hand ? 9 : 6))); b.add(tmp.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(0.004));
    } else b.copy(game.home).add(tmp.set(-0.3, 0.9, -0.2));
    h.pos.copy(b); h.rayPos.copy(b); h.dir.copy(F); h.q.identity(); h.trigger = false;
    return true;
  }
  // PC：両手の形はマウスの手の左右反転をもう片方の手にする
  if (twin && h.side === 'left') {
    const r = K.hand('right');
    h.pos.copy(r.pos); h.pos.x = 2 * center.x - r.pos.x; h.rayPos.copy(h.pos); h.dir.copy(F); h.q.identity(); h.trigger = false;
    return true;
  }
  return false;
};

// ===== ループ =====
function update(dt) {
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    if ((K.anyTriggerDown || (BOT && game.lockT < -2)) && game.lockT <= 0) { startGame(); return; }
  }
  const playing = game.state === 'play';
  const fv = game.fever > 0;
  if (playing) {
    game.time -= dt;
    if (game.fever > 0) game.fever = Math.max(0, game.fever - dt);
    if (!shape) { game.gapT -= dt; if (game.gapT <= 0) newShape(); }
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) { endGame(); }
  }
  if (shape && playing) {
    const paths = shape.paths;
    if (paths.length === 1) {
      const p = paths[0];
      if (p.hand) tracePath(p, p.hand, dt);
      else for (const h of K.hands) if (h.active) { tracePath(p, h, dt); if (p.hand) break; }
    } else {
      // 両手：左の線は左手、右の線は右手
      tracePath(paths[0], K.hand('left'), dt); tracePath(paths[1], K.hand('right'), dt);
    }
    for (const p of paths) {
      p.start.visible = !p.hand; p.start.scale.setScalar(0.16 + Math.sin(K.t * 6) * 0.03 + K.beat.pulse * 0.04);
      if (!p.done) { p.next.position.copy(p.pts[Math.min(N, p.idx + 2)]); p.next.scale.setScalar(0.08 + Math.sin(K.t * 10) * 0.02); }
      p.mesh.scale.setScalar(1);
    }
    if (paths.every((p) => p.done)) finish();
    // 途中で止まったら少しずつ減点の代わりに時間だけが進む。12 秒で次の形へ
    else if (shape && K.t - shape.t0 > 12) { game.combo = 0; K.popText(tmp.copy(center).setY(center.y + 0.3).addScaledVector(F, 1), 'SKIP', '#8a93a8', 1); removeShape(); game.gapT = 0.4; drawHud(); }
  }

  for (const tr of trails) {
    const h = tr.h;
    if (h.active && !tr.on) tr.line.reset(h.pos); tr.on = h.active; tr.line.push(h.pos); tr.line.mesh.visible = h.active; h.root.children[1].rotation.y += 0;
    { const a = h.glove.rotation.x; h.glove.position.set(0, -Math.sin(a) * 0.15, Math.cos(a) * 0.15); } // 指先の少し先に筆先がくる
    tr.tip.scale.setScalar(0.12 + K.beat.pulse * 0.04);
  }
  halo.material.color.setHex(fv ? COL.r : COL.v);

  boats.position.y = -0.4 + Math.sin(K.t * 0.9) * 0.015; lamps.forEach((l, i) => { l.material.opacity = 0.55 + Math.sin(K.t * 9 + i * 4) * 0.05 + Math.sin(K.t * 5.3 + i) * 0.05; });

  K.beat.on = playing;
  K.beat.bpm = fv ? 140 : 100;
  K.beat.level = fv ? 4 : Math.min(3, 1 + Math.floor(game.combo / 3));
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

drawHud();
K.bindOverlay({
  vrNote: '立っても座っても遊べます。腕を前に伸ばすので、前に 1m ほど空間をあけてください。',
  onStart: () => { layout(); readyBoard(); game.state = 'ready'; game.lockT = 0.3; },
  onEnd: () => { removeShape(); game.state = 'ready'; K.hideBoard(); },
});
K.start(update);
if (DEBUG) window.__g = { K, game, shape: () => shape, run: K.run, startGame };
