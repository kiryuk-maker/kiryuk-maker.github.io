import { prepareRealism, photoDetail, photoNormal, realIceMaps } from '../kit/realism-vr.js';
await prepareRealism('echo-hunt');
// ECHO HUNT：暗闇のどこか（後ろや頭上も）で鳴く光の虫を、立体音響を頼りに探してライトで捕まえる
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, Model, vmat, texMat, roundBox, lathe, planarUV, instances, rnd, treeGeo, rockGeo, tuftGeo, beamMesh, lumpy } from '../kit/vrkit.js?v=20261228real1';

const K = createKit({ demo: 'echo', sound: { song: 'echo', music: 'dark', amb: ['owl'], reverb: [1.2, 0.05], seed: 5 }, bg: 0x0a1226, fog: [7, 34], exposure: 1.15,
  sky: { top: 0x04070f, hor: 0x142040, ground: 0x04060b, exp: 0.45, sun: [0.5, 0.62, -0.6], sunCol: 0xe8eeff, disc: 1, discSize: 0.03, glow: 0.12, glowP: 60, stars: 1, milky: 0.55, cloud: 0.5, cloudCov: 0.56, cloudLit: 0x2a3658, cloudDark: 0x0a1022, ridge: [0.22, 0.14, 0], ridgeCol: [0x0c1428, 0x070c18, 0], seed: 2.3 },
  skyOpt: { envIntensity: 0.55 },
  light: { hemi: [0x5a78b8, 0x0c1410, 0.42], sun: 0x9fb8ff, int: 1.3, box: 15, at: [0, 0, 0], map: 2048 }, deskCam: [0, 1.6, 0], deskLook: [0, 1.6, -3] });
const { scene, camera } = K;
const TIME = 90, BEAM = 0.17, RANGE = 10, CAPTURE = 0.5, FEVER_T = 8;

// ===== 闇 =====
// 月明かりの森。影は動かないので最初の 1 回だけ描く
K.staticShadow = true; K.renderer.shadowMap.autoUpdate = false; K.renderer.shadowMap.needsUpdate = true;
{
  const R = rnd(21), g = new THREE.CircleGeometry(40, 72, 0, 6.2832).rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(planarUV(g, 0.28), texMat('grass', { a: 0x24401f, b: 0x55753a, d: 0x3a2c1c, dirt: 1 })); floor.receiveShadow = true; scene.add(floor);
  const at = (r0, r1) => { const a = R() * 6.2832, r = Math.sqrt(R() * (r1 * r1 - r0 * r0) + r0 * r0); return [Math.sin(a) * r, Math.cos(a) * r]; };
  const tm = vmat({ matte: true });
  for (const [k, n, o] of [[0, 54, { pine: true, seed: 2, leaf: 0x1f4030, leafTop: 0x4a7a50 }], [1, 46, { pine: true, seed: 8, leaf: 0x1a3a34, leafTop: 0x3f7058 }], [2, 16, { seed: 5, detail: 1, leaf: 0x26482a, leafTop: 0x5f8a44 }]])
    scene.add(instances(treeGeo(o), tm, n, (o) => { const [x, z] = at(k === 2 ? 7.5 : 7, 27); o.position.set(x, -0.05, z); o.rotation.y = R() * 6; const s = (k === 2 ? 1 : 1.25) + R() * 0.9; o.scale.set(s, s * (0.95 + R() * 0.4), s); }));
  scene.add(instances(rockGeo(6, 0x4a5048, 0x8a9484), tm, 26, (o) => { const [x, z] = at(2.2, 16); o.position.set(x, 0.02, z); o.rotation.set(R() * 0.4, R() * 6, 0); o.scale.setScalar(0.2 + R() * 0.7); }));
  const tu = instances(tuftGeo(0x24401c, 0x86a858, 7, 0.24), vmat({ matte: true, side: THREE.DoubleSide }), 1300, (o) => { const [x, z] = at(1.25, 11); o.position.set(x, 0, z); o.rotation.y = R() * 6; o.scale.setScalar(0.6 + R() * 1.1); }, false); tu.receiveShadow = true; scene.add(tu); K.lowHide.push(tu);
  // ほのかに光るきのこ
  const M = new Model(); for (const [x, z, s] of [[0, 0, 1], [0.09, 0.05, 0.65], [-0.07, 0.06, 0.5]]) { M.add(lathe([[0.014, 0], [0.011, 0.06], [0.013, 0.1]], 10), { c: 0xc8d8d0, r: 0.7, p: [x, 0, z], s }); M.add(lathe([[0.0, 0.085], [0.05, 0.08], [0.056, 0.09], [0.044, 0.118], [0.02, 0.136], [0, 0.14]], 18), { c: 0x2f8f9a, top: 0x8ff0e0, r: 0.4, e: 0.5, p: [x, 0, z], s }); }
  scene.add(instances(M.build(), vmat(), 42, (o) => { const [x, z] = at(2.4, 13); o.position.set(x, 0, z); o.rotation.y = R() * 6; o.scale.setScalar(0.8 + R() * 1.4); }, false));
  // 立つ場所：苔むした石の輪
  const C = new Model(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; C.add(lumpy(roundBox(0.44, 0.1, 0.24, 0.04, 3), 0.1, 8, i + 2), { c: 0x3f4a3c, top: 0x7c8a74, r: 0.9, p: [Math.sin(a) * 1.08, 0.03, Math.cos(a) * 1.08], rot: [0, a, 0], jit: 0.1 }); } scene.add(C.mesh());
  // 低い霧
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, r = 8 + R() * 7, s = glowSprite(0x6f8ac8, 7 + R() * 4); s.scale.y *= 0.28; s.material.opacity = 0.07; s.position.set(Math.sin(a) * r, 0.7, Math.cos(a) * r); scene.add(s); K.lowHide.push(s); }
}

// ===== ライト（両手） =====
const L = 9;
const FWD = new V3(0, 0, -1);
const torchGeo = (() => { // 懐中電灯（先が -Z）
  const M = new Model(), al = { c: 0x3a4258, r: 0.32, m: 0.9 }, R2 = { rot: [-Math.PI / 2, 0, 0] };
  M.add(lathe([[0, -0.15], [0.016, -0.15], [0.0185, -0.145], [0.0185, -0.03], [0.02, -0.02], [0.03, 0.02], [0.032, 0.03], [0.032, 0.05], [0.0285, 0.05], [0.0285, 0.044]], 28), { ...al, ...R2 });
  for (let i = 0; i < 9; i++) M.add(new THREE.TorusGeometry(0.019, 0.0016, 6, 24), { c: 0x1a1e2a, r: 0.7, m: 0.4, p: [0, 0, 0.045 + i * 0.009] });
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; M.add(roundBox(0.006, 0.003, 0.02, 0.0012, 1), { c: 0x59637f, r: 0.3, m: 0.9, p: [Math.sin(a) * 0.0325, Math.cos(a) * 0.0325, -0.038], rot: [0, 0, -a] }); }
  M.add(roundBox(0.012, 0.005, 0.02, 0.002, 1), { c: COL.a, r: 0.5, e: 0.6, p: [0, 0.021, 0.012] }); M.add(new THREE.CircleGeometry(0.028, 24), { c: 0xfff6dc, e: 4, p: [0, 0, -0.045], rot: [0, Math.PI, 0] });
  return M.build();
})(), torchMat = vmat();
for (const h of K.hands) {
  h.beam = new THREE.Group(); scene.add(h.beam);
  const bm = beamMesh(0xfff0c8, L, 0.03, Math.tan(BEAM) * L, 0.2); bm.geometry.rotateX(Math.PI / 2); h.beamU = bm.material.uniforms.uO;
  const tip = glowSprite(0xfff2c8, 0.16); tip.position.z = -0.05;
  h.beam.add(bm, tip, new THREE.Mesh(torchGeo, torchMat));
  h.spot = new THREE.SpotLight(0xfff0cc, 95, 18, BEAM * 1.25, 0.7, 1.6); h.spot.position.set(0, 0, -0.03); h.spot.target.position.set(0, 0, -5); h.beam.add(h.spot, h.spot.target);
}

// ===== 虫 =====
const KINDS = {
  norm: { color: 0x5dffc8, css: '#5dffc8', f: [1500, 2100], period: 0.75, pts: 100 },
  swift: { color: COL.r, css: CSS.r, f: [2300, 2700], period: 0.55, pts: 200 },
  gold: { color: COL.j, css: CSS.j, f: [1800, 1800], period: 0.4, pts: 300 },
  bomb: { color: COL.bad, css: CSS.bad, f: [90, 90], period: 0.65, pts: 0 },
};
const bugGeo = (c) => { // 蛍：頭・胸・光る腹・触角・脚
  const M = new Model(), dk = { c: 0x2a2f3a, r: 0.35, m: 0.3 };
  M.add(new THREE.SphereGeometry(0.06, 20, 16), { c, r: 0.3, e: 1.6, s: [0.85, 0.85, 1.25], p: [0, 0, 0.07] }); for (let i = 0; i < 3; i++) M.add(new THREE.TorusGeometry([0.05, 0.051, 0.04][i], 0.0035, 6, 22), { ...dk, p: [0, 0, 0.035 + i * 0.035], s: [0.98, 0.98, 1] });
  M.add(new THREE.SphereGeometry(0.043, 18, 14), { c: 0x3a4152, top: 0x6a7694, r: 0.3, m: 0.3, p: [0, 0.004, -0.012] }); M.add(new THREE.SphereGeometry(0.034, 18, 14), { ...dk, p: [0, 0.002, -0.066] });
  for (const s of [-1, 1]) { M.add(new THREE.SphereGeometry(0.0145, 12, 10), { c: 0xffffff, r: 0.1, e: 0.5, p: [s * 0.021, 0.012, -0.087] }); M.add(new THREE.SphereGeometry(0.0075, 10, 8), { c: 0x05060a, r: 0.1, p: [s * 0.023, 0.013, -0.099] }); M.add(new THREE.CylinderGeometry(0.0018, 0.0022, 0.06, 5), { ...dk, p: [s * 0.018, 0.048, -0.088], rot: [-0.6, 0, -s * 0.35] }); M.add(new THREE.SphereGeometry(0.006, 8, 6), { c, e: 2, p: [s * 0.029, 0.072, -0.106] }); for (let i = 0; i < 3; i++) M.add(new THREE.CylinderGeometry(0.002, 0.0014, 0.05, 4), { ...dk, p: [s * 0.036, -0.036, -0.03 + i * 0.025], rot: [0, 0, s * 0.6] }); }
  return M.build();
};
const bombGeo = (() => { // 照らしてはいけない虫：とげだらけの甲虫
  const M = new Model(), R = rnd(4); M.add(lumpy(new THREE.IcosahedronGeometry(0.1, 4), 0.1, 12, 4), { c: 0x2a1014, top: 0x5a1a1e, r: 0.35, m: 0.4 });
  for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = new V3(Math.cos(a) * r, y, Math.sin(a) * r); M.add(new THREE.ConeGeometry(0.016, 0.08 + R() * 0.03, 7), { c: 0xff3b3b, top: 0x3a0a0e, r: 0.3, e: 0.5, p: d.clone().multiplyScalar(0.125), q: new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d) }); }
  for (const s of [-1, 1]) M.add(new THREE.SphereGeometry(0.02, 12, 10), { c: 0xffd23a, e: 2.5, p: [s * 0.04, 0.03, -0.09] }); return M.build();
})();
const bugGeos = { norm: bugGeo(KINDS.norm.color), swift: bugGeo(KINDS.swift.color), gold: bugGeo(KINDS.gold.color), bomb: bombGeo };
const wingGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.04, 0.05, 0.15, 0.05, 0.16, 0.0); s.bezierCurveTo(0.15, -0.04, 0.05, -0.03, 0, 0); return new THREE.ShapeGeometry(s, 10).rotateX(-Math.PI / 2); })();
let bugs = [];
const tv = new V3(), up = new V3(0, 1, 0);
function spawnBug(kind) {
  const k = KINDS[kind];
  const off = kind === 'bomb' ? rand(-1.2, 1.2) : Math.random() < 0.65 ? rand(1.2, Math.PI) * pick([-1, 1]) : rand(-1.0, 1.0);
  const dir = tv.copy(K.flatFwd).applyAxisAngle(up, off);
  const el = rand(-0.15, 0.7), dist = rand(3, 5.5);
  const pos = K.head.clone().addScaledVector(dir, dist * Math.cos(el)); pos.y = clamp(K.head.y + dist * Math.sin(el), 0.5, 4);
  const g = new THREE.Group(); g.position.copy(pos); scene.add(g);
  const mat = vmat({ transparent: true, opacity: 0.05, fog: false });
  const core = new THREE.Mesh(bugGeos[kind], mat); g.add(core);
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), wings = [];
  if (kind !== 'bomb') for (const s of [-1, 1]) { const w = new THREE.Mesh(wingGeo, wingMat); w.scale.x = s; w.position.set(s * 0.015, 0.035, -0.005); core.add(w); wings.push(w); }
  const halo = glowSprite(k.color, 0.9); halo.material.opacity = 0.04; g.add(halo);
  const lock = new THREE.Group(); g.add(lock);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false, toneMapped: false });
  const arc = new THREE.Mesh(new THREE.RingGeometry(0.225, 0.25, 60, 1), dotMat); arc.geometry.setDrawRange(0, 0); lock.add(arc);
  const panner = K.panner();
  const el2 = TIME - game.time + game.bonus;
  bugs.push({
    g, core, halo, mat, dotMat, wingMat, wings, arc, lock, panner, kind, k, base: pos.clone(), ph: rand(0, 6), age: 0, vis: 0.05, lockT: 0,
    life: kind === 'bomb' ? 9 : kind === 'gold' ? 6 : Math.max(5.5, 9 - el2 * 0.04), chirpT: rand(0, 0.5), f: rand(k.f[0], k.f[1]),
    behind: Math.abs(off) > 1.9, orbit: kind === 'swift' ? pick([-1, 1]) * rand(0.3, 0.45) : 0, alive: true,
  });
}
function removeBug(b) {
  scene.remove(b.g); b.mat.dispose(); b.wingMat.dispose(); b.arc.geometry.dispose(); b.halo.material.dispose(); b.dotMat.dispose();
  if (b.panner) setTimeout(() => b.panner.disconnect(), 900);
}
function chirp(b, lit) {
  if (b.kind === 'bomb') { K.tone(90, 0.3, 'sawtooth', 0.16, 0, 0, b.panner); K.tone(93, 0.3, 'square', 0.06, 0, 0, b.panner); return; }
  const v = 0.32;
  K.tone(b.f, 0.05, 'sine', v, 0, 0, b.panner); K.tone(b.f * 1.5, 0.05, 'sine', v * 0.8, 0.07, 0, b.panner);
  if (b.kind === 'gold') K.tone(b.f * 2, 0.08, 'triangle', v * 0.6, 0.14, 0, b.panner);
  if (lit) K.tone(b.f * 2, 0.04, 'square', 0.05, 0.12, 0, b.panner);
}

// ===== 得点板（頭の向きにゆっくりついてくる、足元寄りの板） =====
const hud = K.makeHud(1.6, 0.36);
let hudYaw = 0;
function placeHud(dt) {
  const yaw = Math.atan2(-K.flatFwd.x, -K.flatFwd.z);
  let d = yaw - hudYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
  if (Math.abs(d) > 0.6) hudYaw += d * Math.min(1, dt * 3);
  hud.mesh.position.set(K.head.x - Math.sin(hudYaw) * 1.8, K.head.y - 0.75, K.head.z - Math.cos(hudYaw) * 1.8);
  hud.mesh.lookAt(K.head);
}

const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, bonus: 0, caught: 0, escaped: 0, behinds: 0,
  gauge: 0, feverT: 0, lockT: 0, best: best('echo-hunt') };
const mult = () => Math.min(6, 1 + Math.floor(game.combo / 3));
function drawHud() {
  const fever = game.feverT > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: 'COMBO', value: `${game.combo} ×${mult() * (fever ? 2 : 1)}`, color: fever ? CSS.r : CSS.j },
  ], { value: fever ? game.feverT / FEVER_T : game.gauge, color: fever ? CSS.r : CSS.j, label: fever ? 'FEVER ×2' : 'FEVER' });
}
function readyBoard() {
  K.showBoard('ECHO HUNT', [
    'まわりのどこかで、光の虫が鳴いている',
    '音のする方へ振り向き、ライトを当て続けると捕まえる',
    { t: '赤いトゲの虫（ブーンと鳴る）は照らさない', color: CSS.bad },
    { t: 'トリガーでスタート（90秒）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 36 },
  ], '#5dffc8');
}
function startGame() {
  for (const b of bugs) removeBug(b); bugs = [];
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, bonus: 0, caught: 0, escaped: 0, behinds: 0, gauge: 0, feverT: 0 });
  K.hideBoard(); K.sfx.fanfare(); K.hype('LISTEN...', '#5dffc8', '音のする方を探す', 1.6);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5;
  for (const b of bugs) removeBug(b); bugs = [];
  K.finish({ key: 'echo-hunt', game, title: 'TIME UP', color: '#5dffc8', q: game.caught / Math.max(1, game.caught + game.escaped) * 0.6 + Math.min(1, game.caught / 28) * 0.4,
    stat: [['捕まえた', game.caught], ['後ろから', game.behinds], ['逃げられた', game.escaped], ['最大コンボ', game.maxCombo]] });
}

const pp = new V3();
function capture(b, hand) {
  b.alive = false;
  const pos = b.g.position;
  if (b.kind === 'bomb') {
    game.score = Math.max(0, game.score - 300); game.combo = 0; game.gauge = 0;
    K.burst(pos, COL.bad, 50, 4); K.ring(pos, COL.bad, null, 1.4); K.sfx.bad();
    K.popText(pp.copy(pos).setY(pos.y + 0.3), '-300', CSS.bad, 1.4); K.hype('BOMB!', CSS.bad, 'コンボが切れた');
    for (const h of K.hands) h.haptic(1, 300);
    drawHud(); return;
  }
  game.caught++; game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo);
  const fever = game.feverT > 0 ? 2 : 1;
  const quick = Math.max(0, Math.round((1 - b.age / b.life) * 20)) * 10;
  let pts = (b.k.pts + quick + (b.behind ? 200 : 0)) * mult() * fever;
  game.score += pts;
  K.popText(pp.copy(pos).setY(pos.y + 0.3), '+' + pts.toLocaleString(), fever > 1 ? CSS.r : b.k.css, 1.2);
  K.burst(pos, b.k.color, 40, 3); K.ring(pos, b.k.color, null, 1.1);
  K.sfx.pop(Math.min(game.combo + 3, 16), 0.2); K.fx.glass(0.45, K.snd.at(pos));
  hand?.haptic(0.7, 60);
  if (b.behind) { game.behinds++; K.popText(pp.copy(pos).setY(pos.y - 0.25), 'BEHIND!', CSS.c, 1.1); }
  if (b.kind === 'gold') { const s = game.bonus < 30 ? 5 : 0; game.time += s; game.bonus += s; K.hype('GOLD!', CSS.j, s ? '+5秒' : ''); // 時間の追加は合計 30 秒まで
    K.sfx.coin(4); K.confetti(pos, 60); }
  if (game.combo % 5 === 0) { K.sfx.up(mult()); K.hype(`${game.combo} COMBO!`, pick([CSS.c, CSS.a, '#5dffc8'])); }
  if (game.feverT <= 0) {
    game.gauge = Math.min(1, game.gauge + 0.15);
    if (game.gauge >= 1) {
      game.feverT = FEVER_T; game.gauge = 0;
      K.sfx.fever(); K.hype('FEVER!!', CSS.r, '虫が見える・ライトが太くなる'); K.confetti(K.frontOf(2.6, 0.5), 100);
    }
  }
  drawHud();
}

// ===== PC 操作と自動プレイ =====
let deskYaw = 0;
function botTarget() {
  let best = null, ba = 9;
  for (const b of bugs) {
    if (!b.alive || b.kind === 'bomb') continue;
    const yaw = Math.atan2(-(b.g.position.x - K.head.x), -(b.g.position.z - K.head.z));
    const a = Math.abs(Math.atan2(Math.sin(yaw - deskYaw), Math.cos(yaw - deskYaw)));
    if (a < ba) { ba = a; best = b; }
  }
  return best;
}
function deskLook(dt) {
  if (BOT) {
    const b = botTarget();
    if (b) {
      const yaw = Math.atan2(-(b.g.position.x - K.head.x), -(b.g.position.z - K.head.z));
      const d = Math.atan2(Math.sin(yaw - deskYaw), Math.cos(yaw - deskYaw));
      deskYaw += clamp(d, -2.2 * dt, 2.2 * dt);
    }
  } else {
    let r = 0;
    if (K.keys.has('KeyA') || K.keys.has('ArrowLeft')) r += 1.8;
    if (K.keys.has('KeyD') || K.keys.has('ArrowRight')) r -= 1.8;
    if (Math.abs(K.mouse.x) > 0.8) r -= Math.sign(K.mouse.x) * (Math.abs(K.mouse.x) - 0.8) / 0.2 * 2;
    deskYaw += r * dt;
  }
  camera.position.copy(K.deskPos); camera.rotation.set(0, deskYaw, 0, 'YXZ');
}
K.deskDrive = BOT ? (h) => {
  h.pos.set(h.side === 'left' ? -0.2 : 0.2, -0.3, -0.4); camera.localToWorld(h.pos); h.rayPos.copy(h.pos);
  h.dir.copy(K.headFwd);
  const b = botTarget();
  if (h.side === 'right' && b) {
    tv.subVectors(b.g.position, h.pos).normalize();
    if (tv.dot(K.headFwd) > 0.6) h.dir.copy(tv);
  }
  h.q.setFromUnitVectors(FWD, h.dir); h.trigger = false;
  return true;
} : null;

// ===== ループ =====
const v = new V3();
function update(dt) {
  if (K.desk && !K.xr) deskLook(dt);
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    if ((K.anyTriggerDown || (BOT && game.lockT < -2)) && game.lockT <= 0) startGame();
  }
  const playing = game.state === 'play', fever = game.feverT > 0;
  const beam = BEAM * (fever ? 1.6 : 1);
  for (const h of K.hands) {
    h.beam.visible = h.active;
    if (!h.active) continue;
    h.beam.position.copy(h.rayPos); h.beam.quaternion.setFromUnitVectors(FWD, h.dir);
    h.beam.children[0].scale.set(fever ? 1.6 : 1, fever ? 1.6 : 1, 1);
    h.beamU.value = 0.17 + (h.lit ? 0.12 : 0); h.spot.angle = beam * 1.25; h.spot.color.setHex(fever ? 0xffd0f0 : 0xfff0cc);
    h.lit = false;
  }

  if (playing) {
    game.time -= dt;
    if (fever) game.feverT = Math.max(0, game.feverT - dt);
    const el = TIME - game.time + game.bonus;
    const want = Math.min(4, 1 + Math.floor(el / 18)) + (fever ? 2 : 0);
    const alive = bugs.filter((b) => b.alive && b.kind !== 'bomb').length;
    if (alive < want) spawnBug(Math.random() < 0.07 && !bugs.some((b) => b.kind === 'gold') ? 'gold' : el > 20 && Math.random() < 0.3 ? 'swift' : 'norm');
    const bombs = el > 30 ? (el > 60 ? 2 : 1) : 0;
    if (bugs.filter((b) => b.alive && b.kind === 'bomb').length < bombs) spawnBug('bomb');
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) endGame();
  }

  for (const b of bugs) {
    if (!b.alive) continue;
    b.age += dt;
    // 動き
    if (b.orbit) {
      v.subVectors(b.base, K.head); v.applyAxisAngle(up, b.orbit * dt); b.base.copy(K.head).add(v);
    }
    b.g.position.copy(b.base);
    b.g.position.x += Math.sin(b.age * 1.3 + b.ph) * 0.18; b.g.position.y += Math.sin(b.age * 1.9 + b.ph) * 0.12;
    if (b.kind === 'gold') b.g.position.x += Math.sin(b.age * 4) * 0.3;
    K.setPannerPos(b.panner, b.g.position);
    // ライトに入っているか
    let litBy = null;
    for (const h of K.hands) {
      if (!h.active) continue;
      v.subVectors(b.g.position, h.rayPos);
      const d = v.length();
      if (d > RANGE) continue;
      const a = Math.acos(clamp(v.dot(h.dir) / d, -1, 1));
      if (a < beam + 0.06 / d) { litBy = h; h.lit = true; break; }
    }
    // 見え方：照らすとはっきり見える。時間がたつと少しずつ光る
    const hint = fever ? 0.55 : b.age > 5 ? 0.22 : b.age > 3 ? 0.1 : 0.04;
    b.vis = lerp(b.vis, litBy ? 1 : hint, 1 - Math.exp(-dt * 10));
    b.mat.opacity = b.vis; b.halo.material.opacity = b.vis * 0.85;
    b.mat.userData.u.uGlow.value = 0.5 + b.vis * 1.1; b.wingMat.opacity = b.vis * 0.4;
    b.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.25 + Math.sin(K.t * 70 + b.ph) * 0.75); });
    if (b.kind === 'bomb') b.core.rotation.y += dt * 1.2; else b.core.rotation.set(Math.sin(b.age * 2.1) * 0.15, Math.atan2(b.g.position.x - K.head.x, b.g.position.z - K.head.z) + Math.PI + Math.sin(b.age * 0.9 + b.ph) * 0.9, Math.sin(b.age * 1.7) * 0.2);
    b.core.scale.setScalar(1 + (litBy ? 0.25 + Math.sin(b.age * 20) * 0.1 : 0));
    b.halo.scale.setScalar(0.9 + (litBy ? 0.5 : 0) + K.beat.pulse * 0.1);
    // 捕まえる
    if (playing) {
      b.lockT = litBy ? b.lockT + dt : Math.max(0, b.lockT - dt * 1.5);
      const need = b.kind === 'bomb' ? 0.6 : CAPTURE;
      const n = Math.floor(b.lockT / need * 12);
      b.arc.geometry.setDrawRange(0, Math.floor(clamp(b.lockT / need, 0, 1) * 60) * 6);
      b.dotMat.color.setHex(b.kind === 'bomb' ? COL.bad : 0xffffff);
      b.lock.lookAt(K.head);
      if (litBy && n > (b.lastN || 0)) { K.tone(600 + n * 60, 0.03, 'square', 0.04); b.lastN = n; }
      if (!litBy) b.lastN = n;
      if (b.lockT >= need) { capture(b, litBy); continue; }
    }
    // 鳴く（照らされていると速く鳴く）
    b.chirpT -= dt;
    if (b.chirpT <= 0) { b.chirpT = litBy ? 0.22 : b.k.period; chirp(b, !!litBy); }
    // 時間切れで逃げる
    if (b.age > b.life) {
      b.alive = false;
      if (b.kind !== 'bomb' && playing) {
        game.escaped++; if (game.combo >= 2) K.popText(pp.copy(b.g.position).setY(b.g.position.y + 0.3), '逃げられた', '#8a93a8', 0.9);
        game.combo = 0; K.tone(b.f, 0.4, 'sine', 0.15, 0, 0.4, b.panner); drawHud();
      }
    }
  }
  bugs = bugs.filter((b) => { if (!b.alive) { removeBug(b); return false; } return true; });

  placeHud(dt);
  K.beat.on = playing && fever; K.beat.bpm = 140;   // 虫の声を聞き取りやすいよう、BGM は FEVER 中だけ
  K.beat.level = fever ? 3 : Math.min(1, Math.floor(game.combo / 4));
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

drawHud();
K.bindOverlay({
  vrNote: '立って、その場でぐるっと振り向ける空間をあけてください。ヘッドホンだと音の方向が分かりやすくなります。',
  onStart: () => { readyBoard(); game.state = 'ready'; game.lockT = 0.3; },
  onEnd: () => { for (const b of bugs) removeBug(b); bugs = []; game.state = 'ready'; K.hideBoard(); },
});
K.warm(vmat({ transparent: true, fog: false }), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false }));
K.start(update);
if (DEBUG) window.__g = { K, game, bugs: () => bugs, startGame, run: K.run };
