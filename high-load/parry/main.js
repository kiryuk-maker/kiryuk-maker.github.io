import { prepareRealism, photoDetail, photoNormal, realIceMaps } from '../kit/realism-vr.js';
await prepareRealism('parry');
// PARRY 360：まわり 360° の砲台が撃ってくる光弾を、両手の盾で弾き返す。黒いトゲ弾は盾で受けずに体でよける
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, Model, vmat, texMat, roundBox, lathe, planarUV, instances, rnd, lumpy, energyMat, rockGeo, islandGeo } from '../kit/vrkit.js?v=20261228real1';

const K = createKit({ demo: 'parry', sound: { song: 'parry', music: 'epic', amb: ['space'], reverb: [2.2, 0.16], seed: 13 }, bg: 0x1a1236, fog: [22, 80], exposure: 1.1,
  sky: { top: 0x07051a, hor: 0x2a1a56, ground: 0x0a0618, exp: 0.5, sun: [-0.6, 0.42, -0.7], sunCol: 0xffc890, glow: 0.25, glowP: 24, disc: 1, discSize: 0.05, neb: 1.5, nebA: 0x7a2a9a, nebB: 0x1f5a9a, stars: 1.2, milky: 0.3, seed: 7.7, space: 1 },
  skyOpt: { envIntensity: 2 },
  light: { hemi: [0xa8a0ff, 0x4a2a50, 0.75], sun: 0xffd8b0, int: 2.5, dir: [-0.6, 0.75, -0.5], box: 11, at: [0, 0, 0], map: 1536 }, deskCam: [0, 1.6, 0], deskLook: [0, 1.6, -3] });
const { scene, camera } = K;
const TIME = 80, HP = 5, FEVER_T = 8, SHIELD_R = 0.2, ORB_R = 0.08, RANGE = 8.5, FWD = new V3(0, 0, -1);

// ===== 舞台：足元の円と、まわりの柱 =====
const stage = new THREE.Group(); scene.add(stage); const floaters = [];
let runeMat = null;
{ // 星雲に浮かぶ石の闘技場
  const R = rnd(17), up = (g) => g.rotateX(-Math.PI / 2), RR = RANGE + 3.4;
  const fl = new THREE.Mesh(planarUV(up(new THREE.CircleGeometry(RR, 72)), 0.16), texMat('stone', { a: 0x5a5468, b: 0x9a92a8, n: 4, rough: 0.6 })); fl.receiveShadow = true; stage.add(fl);
  const M = new Model(), st = { c: 0x6a6478, top: 0x9c94a8, r: 0.75 }, gd = { c: 0xd8a850, r: 0.25, m: 1 };
  M.add(lumpy(lathe([[0, -7], [1.6, -6], [4, -4.2], [7.5, -2.4], [RR - 0.6, -0.9], [RR + 0.1, -0.5]], 48), 0.12, 0.7, 3), { c: 0x3a3448, top: 0x6a6280, r: 0.95, flat: true, jit: 0.12 });
  M.add(new THREE.TorusGeometry(RR, 0.2, 10, 72), { ...st, rot: [Math.PI / 2, 0, 0], p: [0, 0, 0], s: [1, 1, 1.6] });
  for (const r of [1.5, 4.6]) M.add(up(new THREE.RingGeometry(r, r + 0.07, 72)), { ...gd, p: [0, 0.006, 0] });
  for (let i = 0; i < 16; i++) { // 柱・柱頭・はり
    const a = i / 16 * 6.2832, x = Math.sin(a) * (RANGE + 2.5), z = -Math.cos(a) * (RANGE + 2.5), broken = i % 5 === 3, h = broken ? 2.2 + R() * 1.2 : 5;
    M.add(roundBox(0.95, 0.3, 0.95, 0.06, 2), { ...st, p: [x, 0.15, z], rot: [0, -a, 0] }); M.add(lathe([[0.4, 0], [0.42, 0.06], [0.36, 0.14], [0.33, 0.3], [0.31, h * 0.5], [0.28, h - 0.25], [0.33, h - 0.14], [0.36, h - 0.04], [0.3, h], [0, h + (broken ? 0.12 : 0)]], 20), { ...st, p: [x, 0.3, z], jit: 0.05 });
    for (let k = 0; k < 10; k++) { const b = k / 10 * 6.2832; M.add(new THREE.CylinderGeometry(0.028, 0.032, h - 0.7, 5), { c: 0x565066, top: 0x847c92, r: 0.8, p: [x + Math.cos(b) * 0.318, 0.3 + h / 2, z + Math.sin(b) * 0.318] }); }
    for (const y of [0.52, h - 0.02]) M.add(new THREE.TorusGeometry(0.345, 0.03, 8, 26), { ...gd, rot: [Math.PI / 2, 0, 0], p: [x, y + 0.2, z] });
    if (!broken) { M.add(roundBox(0.95, 0.24, 0.95, 0.05, 2), { ...st, p: [x, h + 0.42, z], rot: [0, -a, 0] }); if ((i + 1) % 5 !== 3) { const b = a + 0.19635, rr = (RANGE + 2.5) * Math.cos(0.19635); M.add(roundBox(4.5, 0.42, 0.62, 0.06, 2), { ...st, p: [Math.sin(b) * rr, h + 0.76, -Math.cos(b) * rr], rot: [0, -b, 0] }); } M.add(new THREE.OctahedronGeometry(0.19), { c: i % 2 ? 0x8a6aff : 0x4ad0ff, e: 2.2, r: 0.2, p: [x, h + 1.4, z], s: [1, 1.8, 1], flat: true }); }
  }
  stage.add(photoDetail(M.mesh(vmat({ side: THREE.DoubleSide })),'stone',.55,.45));
  // 床に刻まれた光る紋
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const x = cv.getContext('2d'); x.strokeStyle = x.fillStyle = '#fff'; x.translate(512, 512); x.shadowColor = '#fff'; x.shadowBlur = 8;
  for (const [r, w] of [[500, 5], [470, 2], [330, 4], [300, 2], [150, 3]]) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } x.lineWidth = 3;
  for (let k = 0; k < 2; k++) { x.beginPath(); for (let i = 0; i <= 3; i++) { const a = i / 3 * 6.2832 + k * 1.0472; x[i ? 'lineTo' : 'moveTo'](Math.sin(a) * 300, Math.cos(a) * 300); } x.stroke(); }
  for (let i = 0; i < 24; i++) { x.save(); x.rotate(i / 24 * 6.2832); x.translate(0, -400); x.lineWidth = 5; x.beginPath(); for (let k = 0; k < 4; k++) { x.moveTo((R() - 0.5) * 50, (R() - 0.5) * 80); x.lineTo((R() - 0.5) * 50, (R() - 0.5) * 80); } x.arc((R() - 0.5) * 20, (R() - 0.5) * 40, 8 + R() * 10, 0, 4 + R() * 2); x.stroke(); x.restore(); }
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; runeMat = new THREE.MeshBasicMaterial({ color: COL.v, map: t, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const rune = new THREE.Mesh(up(new THREE.PlaneGeometry(8.2, 8.2)), runeMat); rune.position.y = 0.012; stage.add(rune); floaters.push({ m: rune, spin: 0.05 });
  // 浮いている岩と遠くの島
  const rocks = instances(rockGeo(5, 0x3a3450, 0x8078a0), vmat({ matte: true }), 60, (o) => { const a = R() * 6.28, r = 15 + R() * 34; o.position.set(Math.sin(a) * r, -5 + R() * 18, Math.cos(a) * r); o.rotation.set(R() * 6, R() * 6, 0); o.scale.setScalar(0.4 + R() ** 3 * 4); }, false); stage.add(rocks); floaters.push({ m: rocks, spin: 0.006 });
}
const floor = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.6, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: COL.v, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }));
floor.position.y = 0.02; scene.add(floor);

// ===== 盾 =====
const shields = [];
// 盾：六角の網目が光る膜＋金属の枠＋持ち手（構える面が -Z）
const domeGeo = (() => { const g = new THREE.CircleGeometry(SHIELD_R, 48, 0, 6.2832), P = g.attributes.position; const G2 = new THREE.SphereGeometry(0.42, 36, 8, 0, 6.2832, 0, Math.asin(SHIELD_R / 0.42)).rotateX(-Math.PI / 2).translate(0, 0, Math.sqrt(0.42 * 0.42 - SHIELD_R * SHIELD_R)); void P; return G2; })();
const rimGeo = new THREE.TorusGeometry(SHIELD_R, 0.006, 8, 64), frameMat = vmat(), frameGeo = (() => {
  const M = new Model(), st = { c: 0xb8c2dc, r: 0.22, m: 1 }, dk = { c: 0x2a3048, r: 0.45, m: 0.6 }; M.add(new THREE.TorusGeometry(SHIELD_R + 0.012, 0.011, 10, 64), st);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + 0.52; M.add(roundBox(0.05, 0.034, 0.034, 0.009, 2), { ...dk, p: [Math.cos(a) * (SHIELD_R + 0.014), Math.sin(a) * (SHIELD_R + 0.014), 0], rot: [0, 0, a + Math.PI / 2] }); M.add(new THREE.SphereGeometry(0.009, 10, 8), { c: 0xffffff, e: 2, p: [Math.cos(a) * (SHIELD_R + 0.014), Math.sin(a) * (SHIELD_R + 0.014), -0.018] }); }
  for (const a of [0.52, 0.52 + Math.PI]) { const c = Math.cos(a), s = Math.sin(a); M.add(new THREE.CylinderGeometry(0.007, 0.009, SHIELD_R * 0.86, 10), { ...st, p: [c * SHIELD_R * 0.58, s * SHIELD_R * 0.58, 0.026], rot: [0, 0, a - Math.PI / 2] }); }
  M.add(roundBox(0.05, 0.11, 0.02, 0.009, 2), { ...dk, p: [0, 0, 0.028] }); M.add(new THREE.CylinderGeometry(0.013, 0.013, 0.1, 14), { c: 0x1a1c28, r: 0.85, p: [0, 0, 0.062] }); for (const s of [-1, 1]) M.add(roundBox(0.02, 0.014, 0.05, 0.006, 1), { ...st, p: [0, s * 0.05, 0.045] }); return M.build();
})();
K.addGloves({ c1: 0x3a4262, c2: 0xc9a050, accent: [COL.c, COL.a] });
for (const h of K.hands) {
  const g = new THREE.Group();
  const mat = energyMat(h.index === 0 ? COL.c : COL.a, { base: 0.3, power: 1.6, hex: 17, opacity: 0.8 }); K.anim(mat);
  const disc = new THREE.Mesh(domeGeo, mat); g.add(disc);
  const rimMat = new THREE.MeshBasicMaterial({ color: h.index === 0 ? COL.c : COL.a, toneMapped: false });
  const rim = new THREE.Mesh(rimGeo, rimMat), fr = new THREE.Mesh(frameGeo, frameMat); fr.castShadow = true; g.add(rim, fr);
  disc.position.z = rim.position.z = fr.position.z = -0.06;
  h.root.add(g);
  shields.push({ h, g, mat, rimMat, flash: 0, center: new V3() });
}
function setShieldColors() {
  for (const s of shields) { const c = s.h.side === 'left' ? COL.c : COL.a; s.mat.uniforms.uC.value.setHex(c); s.rimMat.color.setHex(c); }
}
K.onHandSide = setShieldColors;

// ===== 砲台と光弾 =====
// 砲台：殻の割れた目玉のような機械。まわりの輪が回る
const turretGeo = (() => { const M = new Model(), st = { c: 0xa8b0cc, r: 0.25, m: 1 }, dk = { c: 0x332a52, r: 0.35, m: 0.7 };
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; M.add(new THREE.SphereGeometry(0.25, 12, 14, 0.14, Math.PI / 2 - 0.28, 0.35, Math.PI - 0.7), { ...dk, rot: [0, a, 0] }); M.add(new THREE.SphereGeometry(0.262, 8, 8, 0.4, Math.PI / 2 - 0.8, 0.9, 0.5), { c: 0x8a6aff, r: 0.3, e: 0.8, rot: [0, a, 0] }); M.add(new THREE.ConeGeometry(0.045, 0.2, 4), { ...st, p: [Math.cos(a + 0.785) * 0.36, 0, Math.sin(a + 0.785) * 0.36], rot: [0, -a - 0.785, -Math.PI / 2], flat: true }); }
  for (const s of [-1, 1]) { M.add(new THREE.ConeGeometry(0.09, 0.2, 8), { ...st, p: [0, s * 0.32, 0], rot: [s < 0 ? Math.PI : 0, 0, 0], flat: true }); M.add(new THREE.TorusGeometry(0.1, 0.018, 8, 24), { ...st, rot: [Math.PI / 2, 0, 0], p: [0, s * 0.235, 0] }); }
  return M.build(); })(), turretMat = vmat({ side: THREE.DoubleSide, rim: 0x4a2a90, rimP: 2.5 });
const ringGeo = (() => { const M = new Model(); M.add(new THREE.TorusGeometry(0.42, 0.02, 10, 56), { c: 0xd8a850, r: 0.22, m: 1 }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; M.add(roundBox(0.07, 0.035, 0.06, 0.012, 1), { c: i % 2 ? 0x8a6aff : 0xe8c070, r: 0.3, m: 0.6, e: i % 2 ? 1.6 : 0, p: [Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0], rot: [0, 0, a + Math.PI / 2] }); } return M.build(); })(), ringMat = vmat();
const coreGeo = new THREE.SphereGeometry(0.14, 24, 18);
const orbGeo = new THREE.SphereGeometry(ORB_R * 0.8, 20, 14), shellGeo = new THREE.SphereGeometry(ORB_R * 1.35, 24, 18);
const spikeGeo = (() => { const M = new Model(); M.add(new THREE.SphereGeometry(ORB_R * 0.95, 24, 18), { c: 0x1c1e2a, r: 0.3, m: 0.85 }); for (let i = 0; i < 24; i++) { const y = 1 - (i + 0.5) / 12, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = new V3(Math.cos(a) * r, y, Math.sin(a) * r); M.add(new THREE.ConeGeometry(0.016, 0.075, 8), { c: 0x5a6078, top: 0xff5040, r: 0.2, m: 0.8, p: d.clone().multiplyScalar(ORB_R * 1.25), q: new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d) }); } M.add(new THREE.TorusGeometry(ORB_R, 0.006, 6, 30), { c: 0xff3020, e: 3, rot: [0.6, 0.4, 0] }); return M.build(); })();
let turrets = [], orbs = [];
const KIND = {
  norm: { color: COL.c, css: CSS.c, speed: 5.5, pts: 100 },
  fast: { color: COL.bad, css: CSS.bad, speed: 8.5, pts: 150 },
  gold: { color: COL.j, css: CSS.j, speed: 5, pts: 500 },
  bomb: { color: 0x222233, css: '#9aa3b8', speed: 4.2, pts: 0 },
};
function addTurret() {
  const el = TIME - game.time;
  const spread = el < 12 ? 0.9 : el < 25 ? 1.9 : Math.PI;
  let a = 0;
  for (let k = 0; k < 10; k++) {
    a = game.facing + rand(-spread, spread);
    if (turrets.every((t) => Math.abs(Math.atan2(Math.sin(t.a - a), Math.cos(t.a - a))) > 0.4)) break;
  }
  const y = rand(0.6, 3.2), r = rand(RANGE - 1.5, RANGE);
  const g = new THREE.Group(); g.position.set(game.home.x + Math.sin(a) * r, y, game.home.z - Math.cos(a) * r); scene.add(g);
  const body = new THREE.Mesh(turretGeo, turretMat), r1 = new THREE.Mesh(ringGeo, ringMat), r2 = new THREE.Mesh(ringGeo, ringMat); r2.scale.setScalar(1.2); body.castShadow = true; g.add(body, r1, r2);
  const core = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: COL.v, toneMapped: false })); g.add(core);
  const glow = glowSprite(COL.v, 1.2); g.add(glow);
  glow.material.opacity = 0.6; const t = { g, body, r1, r2, core, glow, a, alive: true, age: 0, charge: -rand(0.2, 1.0), kind: 'norm', pan: K.panner(), hp: 1 };
  turrets.push(t); return t;
}
function removeTurret(t) {
  scene.remove(t.g); t.core.material.dispose(); t.glow.material.dispose();
  try { t.pan?.disconnect(); } catch (_) { /* 済み */ }
}
function chooseKind() {
  const el = TIME - game.time, r = Math.random();
  if (game.fever > 0) return r < 0.2 ? 'gold' : 'norm';
  if (r < 0.06) return 'gold';
  if (el > 15 && r < 0.2) return 'bomb';
  if (el > 8 && r < 0.45) return 'fast';
  return 'norm';
}
const aim = new V3(), tmp = new V3(), tmp2 = new V3();
function startCharge(t) {
  t.kind = chooseKind(); t.charge = 0; t.chargeT = t.kind === 'fast' ? 0.8 : 1.1;
  const c = KIND[t.kind].color;
  t.core.material.color.setHex(t.kind === 'bomb' ? 0x5a5a70 : c); t.glow.material.color.setHex(t.kind === 'bomb' ? 0x6a6a80 : c);
  // 砲台の方向から上がっていく音（立体音響）
  if (t.pan) {
    K.setPannerPos(t.pan, t.g.position);
    const ac = K.ac(); if (!ac || K.forceDt) return;
    const o = ac.createOscillator(), gn = ac.createGain(), t0 = ac.currentTime;
    o.type = t.kind === 'bomb' ? 'sawtooth' : 'triangle';
    const f0 = t.kind === 'bomb' ? 110 : t.kind === 'gold' ? 660 : 330;
    o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f0 * 2.5, t0 + t.chargeT);
    gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(0.22, t0 + t.chargeT * 0.9); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + t.chargeT + 0.05);
    o.connect(gn).connect(t.pan); o.start(t0); o.stop(t0 + t.chargeT + 0.1);
  }
}
function fire(t) {
  const k = KIND[t.kind];
  const isBomb = t.kind === 'bomb';
  const m = new THREE.Mesh(isBomb ? spikeGeo : orbGeo, isBomb ? vmat({ rim: 0xff3020, rimP: 2 }) : new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false }));
  const shell = isBomb ? null : new THREE.Mesh(shellGeo, energyMat(k.color, { base: 0.25, power: 1.4 })); if (shell) m.add(shell); else m.castShadow = true;
  const tr = K.trail(16, isBomb ? 0.05 : 0.085, isBomb ? 0xff4030 : k.color, isBomb ? 0.35 : 0.65); tr.reset(t.g.position);
  const glow = glowSprite(isBomb ? COL.bad : k.color, isBomb ? 0.35 : 0.5); m.add(glow);
  m.position.copy(t.g.position); scene.add(m);
  // 胸〜頭のあたりを狙う。トゲ弾は頭を狙う
  aim.copy(K.head); aim.y -= isBomb ? 0.05 : rand(0.1, 0.45);
  if (!isBomb) aim.addScaledVector(tmp.set(-K.flatFwd.z, 0, K.flatFwd.x), rand(-0.25, 0.25));
  const spd = k.speed * (1 + Math.min(0.35, (TIME - game.time) * 0.005)) * (game.fever > 0 ? 0.9 : 1);
  const o = { m, glow, shell, tr, kind: t.kind, from: t, pos: m.position, vel: new V3().subVectors(aim, t.g.position).normalize().multiplyScalar(spd), state: 'in', age: 0, near: false, pan: K.panner() };
  orbs.push(o);
  t.charge = -rand(1.2, 2.6) * (game.fever > 0 ? 0.6 : 1);
  t.core.material.color.setHex(COL.v); t.glow.material.color.setHex(COL.v);
  if (!K.forceDt && o.pan) { K.setPannerPos(o.pan, t.g.position); const ac = K.ac(); K.tone(isBomb ? 160 : 520, 0.12, 'square', 0.12, 0, 0.6, o.pan); }
}
function removeOrb(o) { scene.remove(o.m); o.tr.dispose(); o.shell?.material.dispose(); o.m.material.dispose(); o.glow.material.dispose(); try { o.pan?.disconnect(); } catch (_) { /* 済み */ } }

// ===== 見えない方向の弾を知らせる矢印（視界の端に小さく） =====
const arrows = [];
const arrowGeo = new THREE.ConeGeometry(0.03, 0.075, 3).rotateX(Math.PI / 2);
for (let i = 0; i < 8; i++) {
  const m = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color: COL.bad, transparent: true, depthTest: false, fog: false }));
  m.renderOrder = 20; m.visible = false; scene.add(m); arrows.push(m);
}
const invQ = new THREE.Quaternion(), local = new V3(), ap = new V3();
function updateArrows() {
  let n = 0;
  invQ.copy(K.headQ).invert();
  const list = [...orbs.filter((o) => o.state === 'in').map((o) => ({ p: o.pos, c: o.kind === 'bomb' ? 0xb0b0c0 : COL.bad })),
    ...turrets.filter((t) => t.alive && t.charge >= 0).map((t) => ({ p: t.g.position, c: KIND[t.kind].color }))];
  for (const it of list) {
    if (n >= arrows.length) break;
    local.subVectors(it.p, K.head).applyQuaternion(invQ);
    if (local.z < 0 && Math.abs(local.x / local.z) < 0.7 && Math.abs(local.y / local.z) < 0.6) continue;
    const ang = Math.atan2(local.y, local.x);
    const m = arrows[n++];
    ap.set(Math.cos(ang) * 0.32, Math.sin(ang) * 0.22 - 0.04, -1.0).applyQuaternion(K.headQ).add(K.head);
    m.position.copy(ap); m.quaternion.copy(K.headQ);
    m.rotateZ(ang - Math.PI / 2); m.rotateX(-Math.PI / 2);
    m.material.color.setHex(it.c); m.material.opacity = 0.6 + K.beat.pulse * 0.3; m.visible = true;
  }
  for (let i = n; i < arrows.length; i++) arrows[i].visible = false;
}

// ===== 得点板（目の高さより下、正面に遅れて付いてくる） =====
const hud = K.makeHud(1.5, 0.3);
let hudYaw = 0;
const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, hp: HP, blocks: 0, parries: 0, dodges: 0, kills: 0,
  gauge: 0, fever: 0, lockT: 0, facing: 0, home: new V3(), best: best('parry'), hurtT: 0 };
const mult = () => Math.min(6, 1 + Math.floor(game.combo / 8));
function drawHud() {
  const fv = game.fever > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: 'LIFE', value: '♥'.repeat(Math.max(0, game.hp)) || '-', color: CSS.r },
    { label: 'COMBO', value: `${game.combo} ×${mult() * (fv ? 2 : 1)}`, color: fv ? CSS.r : CSS.j },
  ], { value: fv ? game.fever / FEVER_T : game.gauge, color: fv ? CSS.r : CSS.v, label: fv ? 'FEVER ×2' : 'FEVER' });
}
function placeHud(dt, snap = false) {
  const yaw = Math.atan2(-K.flatFwd.x, -K.flatFwd.z);
  let d = yaw - hudYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
  hudYaw += snap ? d : d * Math.min(1, dt * 2.5);
  hud.mesh.position.set(K.head.x - Math.sin(hudYaw) * 1.6, K.head.y - 0.75, K.head.z - Math.cos(hudYaw) * 1.6);
  hud.mesh.lookAt(K.head);
}
function readyBoard() {
  K.showBoard('PARRY 360', [
    '前後左右・上から飛んでくる光の弾を、両手の盾で弾き返す',
    '盾を弾に向けて振ると PARRY（得点 2 倍）。黒いトゲ弾は体でよける',
    { t: 'トリガーでスタート（80秒・ライフ5）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.v);
}
function clearAll() { for (const t of turrets) removeTurret(t); for (const o of orbs) removeOrb(o); turrets = []; orbs = []; }
function startGame() {
  clearAll();
  game.home.set(K.head.x, 0, K.head.z);
  game.facing = Math.atan2(K.flatFwd.x, -K.flatFwd.z);
  floor.position.set(game.home.x, 0.01, game.home.z);
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, hp: HP, blocks: 0, parries: 0, dodges: 0, kills: 0, gauge: 0, fever: 0, hurtT: 0 });
  for (let i = 0; i < 3; i++) addTurret();
  K.hideBoard(); K.sfx.fanfare(); K.hype('GUARD!', CSS.v);
  placeHud(0, true); drawHud();
}
function endGame(clear) {
  game.state = 'over'; game.lockT = 1.5;
  clearAll();
  K.finish({ key: 'parry', game, title: clear ? 'TIME UP' : 'GAME OVER', color: CSS.v, q: (clear ? 0.2 : 0) + game.hp / HP * 0.25 + Math.min(1, game.parries / Math.max(1, game.blocks) * 1.6) * 0.25 + Math.min(1, game.blocks / 80) * 0.3,
    stat: [['防いだ', game.blocks], ['PARRY', game.parries], ['よけた', game.dodges], ['撃破', game.kills], ['最大コンボ', game.maxCombo]] });
}
function addScore(pts, at, color, scale = 1) {
  const fv = game.fever > 0 ? 2 : 1;
  pts = pts * mult() * fv; game.score += pts;
  K.popText(at, '+' + pts.toLocaleString(), fv > 1 ? CSS.r : color, scale);
  return pts;
}
function comboUp(amount) {
  game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo);
  if (game.combo % 8 === 0) { K.sfx.up(mult()); if (game.combo % 16 === 0) K.hype(`${game.combo} COMBO!`, pick([CSS.c, CSS.a, CSS.g]), '', 1, 3.6); }
  if (game.fever <= 0) {
    game.gauge = Math.min(1, game.gauge + amount);
    if (game.gauge >= 1) { game.gauge = 0; game.fever = FEVER_T; K.sfx.fever(); K.hype('FEVER!!', CSS.r, '8秒間 得点2倍・弾が増える', 1.3, 3.6); for (let i = 0; i < 2; i++) addTurret(); }
  }
}
function hurt(o) {
  if (DEBUG) (game.hurtLog ||= []).push(o.kind + (o.state === 'dead' ? '' : ''));
  game.hp--; game.combo = 0; game.hurtT = 0.5;
  K.sfx.bad(); for (const h of K.hands) h.haptic(1, 150);
  K.popText(K.frontOf(1.5, 0.35, tmp), o.kind === 'bomb' ? 'HIT!' : 'DAMAGE', CSS.bad, 1.1);
  drawHud();
  if (game.hp <= 0) endGame(false);
}

// ===== 盾で受ける =====
const rel = new V3(), nrm = new V3();
function tryBlock(o) {
  for (const s of shields) {
    const h = s.h;
    if (!h.active) continue;
    s.center.set(0, 0, -0.06).applyQuaternion(h.rayQ).add(h.pos);
    if (o.pos.distanceTo(s.center) > SHIELD_R + ORB_R + 0.04) continue;
    if (o.kind === 'bomb') {
      // トゲ弾は受けると割れる（失敗扱い）
      o.state = 'dead'; K.burst(o.pos, COL.bad, 30, 3); hurt(o); return true;
    }
    // 盾を弾の来る方向へ動かしていれば PARRY
    rel.copy(o.vel).normalize();
    const swing = -h.vel.dot(rel);
    const parry = swing > 1.2;
    o.state = 'out'; o.parry = parry;
    o.vel.subVectors(o.from.g.position, o.pos).normalize().multiplyScalar(parry ? 18 : 12);
    s.mat.uniforms.uHit.value.set(0, 0, 0, 1); { const l = s.g.children[0].worldToLocal(tmp2.copy(o.pos)); s.mat.uniforms.uHit.value.set(l.x, l.y, 0, 1); }
    { const c = parry ? COL.j : COL.g; o.shell?.material.uniforms.uC.value.setHex(c); o.tr.color.setHex(c); }
    o.m.material.color.setHex(parry ? COL.j : 0xffffff); o.glow.material.color.setHex(parry ? COL.j : COL.g);
    s.flash = 1; h.haptic(parry ? 1 : 0.6, parry ? 70 : 40);
    game.blocks++; if (parry) game.parries++;
    const k = KIND[o.kind];
    const at = tmp.copy(o.pos).sub(K.head).multiplyScalar(2.4).add(K.head);
    addScore(parry ? k.pts * 2 : k.pts, at, parry ? CSS.j : k.css, parry ? 1.1 : 0.9);
    if (parry) { K.popText(tmp2.copy(at).setY(at.y + 0.35), 'PARRY!', CSS.j, 1); K.fx.metal(1.1); K.snd.duck(0.5, 0.12); }
    K.sfx.pop(Math.min(game.combo, 16), 0.12); K.fx.energy(0.9);
    K.burst(o.pos, parry ? COL.j : k.color, parry ? 18 : 10, 1.6, 0.4, 0.6);
    if (o.kind === 'gold') { K.sfx.coin(3); K.hype('GOLD!', CSS.j, '', 0.9, 3.6); }
    comboUp(parry ? 0.12 : 0.07);
    drawHud();
    return true;
  }
  return false;
}

// ===== PC 操作と自動プレイ =====
let deskYaw = 0;
function deskLook(dt) {
  if (BOT) {
    const o = orbs.find((x) => x.state === 'in') || turrets.find((t) => t.alive && t.charge >= 0)?.g && { pos: turrets.find((t) => t.alive && t.charge >= 0).g.position };
    if (o) {
      const yaw = Math.atan2(-(o.pos.x - K.head.x), -(o.pos.z - K.head.z));
      const d = Math.atan2(Math.sin(yaw - deskYaw), Math.cos(yaw - deskYaw));
      deskYaw += clamp(d, -3 * dt, 3 * dt);
    }
  } else {
    let r = 0;
    if (K.keys.has('KeyA') || K.keys.has('ArrowLeft')) r += 2.2;
    if (K.keys.has('KeyD') || K.keys.has('ArrowRight')) r -= 2.2;
    if (Math.abs(K.mouse.x) > 0.85) r -= Math.sign(K.mouse.x) * (Math.abs(K.mouse.x) - 0.85) / 0.15 * 2.2;
    deskYaw += r * dt;
  }
  camera.position.copy(K.deskPos); camera.rotation.set(0, deskYaw, 0, 'YXZ');
}
const botP = [new V3(), new V3()], botOff = new V3();
K.deskDrive = (h, dt) => {
  if (!BOT) return false;
  // 一番近い弾の通り道に盾を置き、当たる直前に弾へ向けて押し出す
  const target = h.side === 'right' ? 0 : 1;
  const incoming = orbs.filter((o) => o.state === 'in' && o.kind !== 'bomb').sort((a, b) => a.pos.distanceToSquared(K.head) - b.pos.distanceToSquared(K.head));
  const o = incoming[target];
  const p = botP[h.index];
  if (o) {
    const dir = tmp.subVectors(o.pos, K.head).normalize();
    const d = o.pos.distanceTo(K.head);
    const reach = d < 1.0 ? 0.62 : 0.45;
    p.lerp(botOff.copy(K.head).addScaledVector(dir, reach).setY(K.head.y - 0.2 + dir.y * reach), Math.min(1, dt * 14));
    h.dir.copy(dir);
  } else {
    // 何も来ていないときは盾を体の横に下げておく（トゲ弾を受けないように）
    p.set(h.side === 'left' ? -0.45 : 0.45, -0.55, -0.1); camera.localToWorld(p); h.dir.copy(K.headFwd);
  }
  h.pos.copy(p); h.rayPos.copy(p); h.q.setFromUnitVectors(FWD, h.dir); h.trigger = false;
  return true;
};
// 自動プレイはトゲ弾を横へよける
const dodge = new V3(), dodgeWant = new V3();
function botDodge(dt) {
  const b = orbs.find((o) => o.state === 'in' && o.kind === 'bomb' && o.pos.distanceTo(K.head) < 3);
  if (b) dodgeWant.set(-b.vel.z, 0, b.vel.x).normalize().multiplyScalar(0.5); else dodgeWant.set(0, 0, 0);
  dodge.lerp(dodgeWant, Math.min(1, dt * 10));
  K.deskPos.set(game.home.x + dodge.x, 1.6, game.home.z + dodge.z);
}

// ===== ループ =====
function update(dt) {
  if (K.desk && !K.xr) { if (BOT && game.state === 'play') botDodge(dt); deskLook(dt); }
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    if ((K.anyTriggerDown || (BOT && game.lockT < -2)) && game.lockT <= 0) { startGame(); return; }
  }
  const playing = game.state === 'play';
  if (playing) {
    game.time -= dt;
    if (game.fever > 0) game.fever = Math.max(0, game.fever - dt);
    const el = TIME - game.time;
    const want = Math.min(7, 3 + Math.floor(el / 15)) + (game.fever > 0 ? 2 : 0);
    if (turrets.filter((t) => t.alive).length < want) addTurret();
    game.facing = Math.atan2(K.flatFwd.x, -K.flatFwd.z) * 0.2 + game.facing * 0.8;
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) { endGame(true); return; }
  }

  // 砲台
  for (const t of turrets) {
    if (!t.alive) continue;
    t.age += dt;
    t.g.scale.setScalar(Math.min(1, t.age / 0.4));
    t.body.rotation.y += dt * (t.charge >= 0 ? 5 : 0.8); t.r1.rotation.x += dt * (t.charge >= 0 ? 7 : 1.1); t.r2.rotation.y += dt * (t.charge >= 0 ? -8 : -0.9); t.r2.rotation.x = 1.2;
    t.g.position.y += Math.sin(t.age * 1.3 + t.a * 3) * 0.15 * dt;
    if (playing) {
      if (t.charge < 0) { t.charge += dt; if (t.charge >= 0) startCharge(t); }
      else {
        t.charge += dt;
        const k = t.charge / t.chargeT;
        t.core.scale.setScalar(1 + k * 0.8 + Math.sin(K.t * 30) * 0.1 * k);
        if (k >= 1) { t.core.scale.setScalar(1); fire(t); }
      }
    }
  }

  // 光弾
  for (const o of orbs) {
    if (o.state === 'dead') continue;
    o.age += dt;
    const sub = 3, hstep = dt / sub;
    for (let s = 0; s < sub && o.state !== 'dead'; s++) {
      o.pos.addScaledVector(o.vel, hstep);
      if (o.state === 'in') {
        if (playing && tryBlock(o)) break;
        const dHead = o.pos.distanceTo(K.head);
        // 体に当たる：頭から 0.22m、または胸の線（頭の下 0.55m まで）から 0.2m
        tmp.copy(K.head); tmp.y = clamp(o.pos.y, K.head.y - 0.55, K.head.y);
        if (playing && (dHead < 0.22 || o.pos.distanceTo(tmp) < 0.2)) { o.state = 'dead'; K.burst(o.pos, COL.bad, 14, 1.5, 0.4, 0.6); hurt(o); break; }
        // 通り過ぎた
        rel.subVectors(o.pos, K.head);
        if (rel.dot(o.vel) > 0 && dHead > 1.2) {
          o.state = 'dead';
          if (playing && o.kind === 'bomb') { game.dodges++; const at = tmp.copy(K.frontOf(2.2, 0.2)); addScore(250, at, CSS.g, 1); K.popText(tmp2.copy(at).setY(at.y + 0.35), 'DODGE!', CSS.g, 0.9); K.sfx.coin(1); comboUp(0.1); drawHud(); }
          else if (playing && o.kind !== 'bomb') { game.combo = 0; drawHud(); }
        }
      } else if (o.state === 'out') {
        const t = o.from;
        if (t.alive && o.pos.distanceTo(t.g.position) < 0.45) {
          o.state = 'dead';
          if (playing) {
            t.hp--; t.alive = false; game.kills++;
            const pts = addScore(o.parry ? 300 : 150, tmp.copy(t.g.position).setY(t.g.position.y + 0.6), CSS.j, 1.6);
            K.burst(t.g.position, KIND[o.kind].color, 50, 4, 1, 1.4); K.ring(t.g.position, COL.v, null, 1.8, 0.5);
            { const at = K.snd.at(t.g.position, 2); if (at) { at.refDistance = 4; K.fx.boom(1, at); K.fx.glass(0.6, at); } }
            comboUp(0.08); drawHud();
            void pts;
          }
        }
        if (!t.alive && o.age > 3) o.state = 'dead';
      }
    }
    if (o.pan && !K.forceDt) K.setPannerPos(o.pan, o.pos);
    o.m.rotation.x += dt * 5; o.m.rotation.y += dt * 4; o.tr.push(o.pos);
    if (o.age > 6) o.state = 'dead';
  }
  orbs = orbs.filter((o) => { if (o.state === 'dead') { removeOrb(o); return false; } return true; });
  turrets = turrets.filter((t) => { if (!t.alive) { removeTurret(t); return false; } return true; });

  for (const s of shields) {
    s.g.quaternion.copy(s.h.q).invert().multiply(s.h.rayQ); s.h.fist = true; // 盾は指す向きに構える
    s.flash = Math.max(0, s.flash - dt * 4);
    s.mat.uniforms.uO.value = 0.62 + s.flash * 0.6 + (game.fever > 0 ? 0.25 : 0); s.mat.uniforms.uHit.value.w = s.flash;
    s.g.scale.setScalar(1 + s.flash * 0.25);
  }
  if (game.hurtT > 0) { game.hurtT -= dt; floor.material.color.setHex(COL.bad); } else floor.material.color.setHex(game.fever > 0 ? COL.r : COL.v);
  stage.position.set(game.home.x, 0, game.home.z); floor.position.x = game.home.x; floor.position.z = game.home.z; runeMat.color.copy(floor.material.color); runeMat.opacity = 0.35 + K.beat.pulse * 0.35; for (const q of floaters) q.m.rotation.y += dt * q.spin;
  updateArrows();
  if (playing) placeHud(dt);

  K.beat.on = playing;
  K.beat.bpm = game.fever > 0 ? 150 : 120;
  K.beat.level = game.fever > 0 ? 4 : Math.min(3, Math.floor(game.combo / 8));
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

drawHud(); setShieldColors();
K.bindOverlay({
  vrNote: '立って遊びます。振り向いたり腕を振ったりするので、まわりに 1.5m ほど空間をあけてください。ヘッドホン推奨。',
  onStart: () => { readyBoard(); game.state = 'ready'; game.lockT = 0.3; placeHud(0, true); },
  onEnd: () => { clearAll(); game.state = 'ready'; K.hideBoard(); },
});
K.warm(energyMat(0xffffff), vmat({}), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }));
K.start(update);
if (DEBUG) window.__g = { K, game, orbs: () => orbs, turrets: () => turrets, run: K.run, startGame };
