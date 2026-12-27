import { prepareRealism, photoDetail, photoNormal, realIceMaps } from '../kit/realism-vr.js';
await prepareRealism('bow');
// SKY ARCHER：片手で弓を持ち、もう片方の手で弦を引いて放つ。引いた長さで矢の速さが決まる
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, canvasPlane, FONT, Model, vmat, texMat, roundBox, lathe, planarUV, instances, blob, rnd, islandGeo, cloudGeo, treeGeo, rockGeo, tuftGeo, sweep, stretch, energyMat, beamMesh } from '../kit/vrkit.js?v=20261228real1';

const K = createKit({ demo: 'bow', sound: { song: 'bow', music: 'sky', amb: ['wind', 'birds'], reverb: [1.1, 0.08], seed: 11 }, bg: 0xe9c9b4, fog: [45, 170], exposure: 1.0,
  sky: { top: 0x2a62b8, hor: 0xf2cfae, ground: 0xe6cfc6, exp: 0.5, sun: [-0.55, 0.3, -0.75], sunCol: 0xffd9a0, glow: 0.5, glowP: 7, disc: 1, discSize: 0.035, cloud: 0.95, cloudCov: 0.46, cloudScale: 0.7, cloudLit: 0xfff4e6, cloudDark: 0xa99bb8, seed: 8.3 },
  skyOpt: { envIntensity: 0.85 },
  light: { hemi: [0xcfe2ff, 0xd8b49c, 1.0], sun: 0xffe0b4, int: 3.0, dir: [-0.5, 0.62, -0.25], box: 6, at: [0, 0, -1] }, deskCam: [0, 1.6, 0], deskLook: [0, 2.2, -10] });
const { scene } = K, isles = [], seas = [];
const G = 9.8, TIME = 75, FEVER_T = 9, FULL = 0.6, NOCK_R = 0.28, GV = new V3(0, -G, 0), F = new V3(0, 0, -1), UP = new V3(0, 1, 0);

// ===== 景色：雲海に浮かぶ島 =====
const ISLE = 4.2;
{
  const base = new THREE.Mesh(islandGeo(3, ISLE, { depth: 1.0, seg: 56 }), vmat()); base.position.y = -0.03; base.receiveShadow = true; scene.add(base);
  const lawn = new THREE.Mesh(planarUV(new THREE.CircleGeometry(ISLE * 0.9, 56).rotateX(-Math.PI / 2), 0.4), texMat('grass', { a: 0x4f8a34, b: 0xa4d05c, dirt: 0.2 })); lawn.position.y = -0.005; lawn.receiveShadow = true; scene.add(lawn);
  const stage = new THREE.Mesh(planarUV(new THREE.CylinderGeometry(1.15, 1.2, 0.05, 48).toNonIndexed(), 0.42), texMat('stone', { a: 0x8d8272, b: 0xcfc2ac, n: 3 })); stage.position.y = -0.005; stage.receiveShadow = true; scene.add(stage);
  const edge = new Model(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; edge.add(roundBox(0.46, 0.12, 0.16, 0.035, 2), { c: i % 2 ? 0xb8aa92 : 0xa39680, r: 0.85, p: [Math.sin(a) * 1.22, 0.02, Math.cos(a) * 1.22], rot: [0, a, 0], jit: 0.05 }); } scene.add(edge.mesh());
  const R = rnd(11), tm = vmat({ matte: true, side: THREE.DoubleSide, sway: 1.6 }); K.anim(tm);
  const ring = (a, r0, r1) => { const r = r0 + R() * (r1 - r0); return [Math.sin(a) * r, Math.cos(a) * r]; };
  const tufts = instances(tuftGeo(0x3f7a2c, 0xb6dc6a, 7, 0.2), tm, 900, (o, i, c) => { const [x, z] = ring(R() * 6.283, 1.4, ISLE * 0.95); o.position.set(x, 0, z); o.rotation.y = R() * 6; o.scale.setScalar(0.6 + R() * 0.9); c.setHSL(0.24 + R() * 0.06, 0.2, 0.75 + R() * 0.2); }, false); tufts.receiveShadow = true; scene.add(tufts); K.lowHide.push(tufts);
  const F2 = new Model(); F2.add(new THREE.CylinderGeometry(0.004, 0.005, 0.2, 5), { c: 0x3f7a2c, p: [0, 0.1, 0] }); for (let i = 0; i < 6; i++) F2.add(new THREE.SphereGeometry(0.022, 7, 5), { c: 0xffffff, r: 0.7, e: 0.15, s: [1, 0.4, 1], p: [Math.cos(i * 1.05) * 0.028, 0.2, Math.sin(i * 1.05) * 0.028] }); F2.add(new THREE.SphereGeometry(0.016, 8, 6), { c: 0xffd23a, r: 0.7, p: [0, 0.206, 0] });
  scene.add(instances(F2.build(), vmat({ sway: 1.2 }), 70, (o, i, c) => { const [x, z] = ring(R() * 6.283, 1.5, ISLE * 0.9); o.position.set(x, 0, z); o.scale.setScalar(0.7 + R() * 0.7); c.set(pick([0xffffff, 0xffa8c8, 0xffe38a, 0xb8c8ff])); }));
  scene.add(instances(rockGeo(4, 0x7a6f62, 0xc2b49c), vmat({ matte: true }), 16, (o) => { const [x, z] = ring(R() * 6.283, ISLE * 0.72, ISLE * 0.95); o.position.set(x, 0.03, z); o.rotation.y = R() * 6; o.scale.setScalar(0.15 + R() * 0.4); }));
  // 後ろ側の木（射線の外）
  scene.add(instances(treeGeo({ seed: 3, leaf: 0x3f7f30, leafTop: 0xb4d860 }), vmat({ matte: true }), 3, (o, i) => { const a = [2.5, 3.5, -2.1][i]; o.position.set(Math.sin(a) * 3.3, -0.05, -Math.cos(a) * 3.3); o.scale.setScalar(0.8 + i * 0.12); o.rotation.y = i * 2; }));
  // 遠くの浮島：木・家・滝つき
  for (let k = 0; k < 9; k++) {
    const M = new Model(), r = 3.5 + R() * 5; M.add(islandGeo(20 + k, r, { depth: 1.0 + R() * 0.4 }), { keep: true });
    for (let i = 0; i < 6; i++) { const a = R() * 6.28, q = R() * r * 0.7; M.add(treeGeo({ seed: 40 + i, pine: k % 2 === 0, detail: 0, leaf: 0x33692e, leafTop: 0x9ac85a }), { keep: true, p: [Math.cos(a) * q, 0, Math.sin(a) * q], s: 0.7 + R() * 0.7 }); }
    if (k % 3 === 0) { M.add(new THREE.BoxGeometry(1.5, 1.2, 1.2), { c: 0xf3e6d0, r: 0.9, p: [0, 0.6, 0] }); M.add(new THREE.CylinderGeometry(0.001, 1.25, 0.9, 4), { c: 0xb8482e, r: 0.8, p: [0, 1.62, 0], rot: [0, Math.PI / 4, 0] }); for (const s of [-1, 1]) M.add(new THREE.BoxGeometry(0.3, 0.36, 0.05), { c: 0xffd98a, e: 0.8, p: [s * 0.4, 0.7, 0.61] }); }
    const m = M.mesh(vmat(), false), a = -1.5 + k * 0.375 + (R() - 0.5) * 0.2, d = 46 + R() * 30; m.position.set(Math.sin(a) * d, -5 + R() * 18, -Math.cos(a) * d); m.rotation.y = Math.atan2(-m.position.x, -m.position.z); m.userData.y = m.position.y; scene.add(m); isles.push(m);
  }
  // 雲海と、ただよう雲
  const cm = vmat({ matte: true, envMapIntensity: 0.6, rim: 0x3a2c28, rimP: 2 }), cg = [cloudGeo(1, 0xfffaf2, 0xc9b6c4, 2), cloudGeo(2, 0xfffaf2, 0xc9b6c4, 2)];
  for (let k = 0; k < 2; k++) { const im = instances(cg[k], cm, 32, (o) => { const a = R() * 6.283, d = 12 + R() ** 0.7 * 78; o.position.set(Math.sin(a) * d, -4.2 - R() * 3 - d * 0.03, Math.cos(a) * d); o.rotation.y = R() * 6; const s = 2 + R() * 3 + d * 0.06; o.scale.set(s * 1.5, s * 0.75, s); }, false); im.frustumCulled = false; scene.add(im); seas.push(im); }
  scene.add(instances(cg[0], cm, 9, (o, i) => { const a = -1.3 + i * 0.33; o.position.set(Math.sin(a) * (62 + R() * 18), 16 + R() * 18, -Math.cos(a) * 66); o.rotation.y = -a; const s = 2.5 + R() * 2.5; o.scale.set(s * 1.6, s * 0.8, s); }, false));
  // 熱気球
  const cols = [[0xe0533a, 0xfff2dc], [0x2f7fc8, 0xffd23a], [0x7a4fc0, 0xffffff]];
  cols.forEach(([a, b], k) => {
    const M = new Model(); for (let i = 0; i < 12; i++) M.add(new THREE.SphereGeometry(3, 5, 22, i * Math.PI / 6, Math.PI / 6, 0, 2.55).scale(1, 1.12, 1), { c: i % 2 ? a : b, r: 0.7 });
    M.add(new THREE.CylinderGeometry(1.72, 0.7, 1.3, 20, 1, true), { c: a, r: 0.7, p: [0, -3.3, 0] }); M.add(roundBox(1.1, 0.85, 1.1, 0.1, 2), { c: 0x8a5a30, r: 0.95, p: [0, -5.4, 0] });
    for (const x of [-1, 1]) for (const z of [-1, 1]) M.add(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 4), { c: 0x3a2c22, p: [x * 0.5, -4.5, z * 0.5] });
    const m = M.mesh(vmat({ side: THREE.DoubleSide }), false), an = [-0.75, 0.35, 0.95][k], d = [52, 68, 48][k]; m.position.set(Math.sin(an) * d, 15 + k * 4, -Math.cos(an) * d); m.userData.y = m.position.y; scene.add(m); isles.push(m);
  });
}

// ===== 弓と矢 =====
const bow = new THREE.Group(); scene.add(bow);
{
  const lim = (s) => { const c = new THREE.CatmullRomCurve3([[0.09, -0.028], [0.2, -0.026], [0.33, 0.012], [0.46, 0.075], [0.55, 0.118], [0.605, 0.126], [0.645, 0.1], [0.665, 0.065]].map(([y, z]) => new V3(0, y * s, z))).getPoints(26).map((p) => [p.x, p.y, p.z]), n = c.length;
    return sweep(c, c.map((_, i) => lerp(0.021, 0.009, i / n)), c.map((_, i) => lerp(0.0085, 0.0045, i / n))); };
  const wood = texMat('wood', { a: 0x5a2c14, b: 0xb8743a, planks: 1, ends: false, rough: 0.28 }, [0.5, 1], { envMapIntensity: 1.4, side: THREE.DoubleSide });
  for (const s of [1, -1]) { const m = new THREE.Mesh(lim(s), wood); m.castShadow = true; bow.add(m); }
  const M = new Model(), gold = { c: 0xe8b64a, r: 0.22, m: 1 };
  M.add(sweep([[0, -0.16, -0.03], [0, -0.1, -0.034], [0, -0.05, -0.016], [0, 0, -0.012], [0, 0.05, -0.016], [0, 0.1, -0.034], [0, 0.16, -0.03]], [0.015, 0.024, 0.019, 0.017, 0.019, 0.024, 0.015], [0.011, 0.018, 0.02, 0.019, 0.02, 0.018, 0.011], 14), { c: 0x2a1a14, r: 0.4 });
  for (let i = 0; i < 12; i++) M.add(new THREE.TorusGeometry(0.0195, 0.0032, 6, 18), { c: 0x8a3a24, r: 0.8, p: [0, -0.042 + i * 0.0076, -0.013], rot: [Math.PI / 2, 0, 0] });
  for (const s of [-1, 1]) { for (const y of [0.115, 0.15]) M.add(new THREE.TorusGeometry(0.023, 0.0038, 8, 22), { ...gold, p: [0, s * y, -0.03], rot: [Math.PI / 2, 0, 0], s: [1, 0.72, 1] }); M.add(new THREE.SphereGeometry(0.011, 12, 10), { ...gold, p: [0, s * 0.668, 0.06] }); M.add(new THREE.TorusGeometry(0.0115, 0.003, 6, 14), { ...gold, p: [0, s * 0.62, 0.124], rot: [1.2 * s, 0, 0] }); M.add(new THREE.OctahedronGeometry(0.012), { c: COL.c, e: 2, r: 0.2, p: [0, s * 0.13, -0.056] }); }
  M.add(new THREE.BoxGeometry(0.02, 0.004, 0.03), { ...gold, p: [0.018, 0.03, -0.02] }); bow.add(M.mesh(vmat({ side: THREE.DoubleSide })));
}
const limbCurve = new THREE.QuadraticBezierCurve3(new V3(0, 0.62, 0.13), new V3(0, 0, -0.16), new V3(0, -0.62, 0.13));
const bowGlow = new THREE.Mesh(new THREE.TubeGeometry(limbCurve, 40, 0.03, 8),
  new THREE.MeshBasicMaterial({ color: COL.c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
bow.add(bowGlow);
const tipT = new V3(0, 0.62, 0.13), tipB = new V3(0, -0.62, 0.13);
const strGeo = new THREE.CylinderGeometry(0.0018, 0.0018, 1, 6), strMatB = new THREE.MeshStandardMaterial({ color: 0xf6f2e8, roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.15 });
const string = [new THREE.Mesh(strGeo, strMatB), new THREE.Mesh(strGeo, strMatB)]; scene.add(...string);
const arrowGeos = {}, arrowMat = vmat({ side: THREE.DoubleSide });
function arrowGeo(color) {
  if (arrowGeos[color]) return arrowGeos[color];
  const M = new Model(); M.add(new THREE.CylinderGeometry(0.0048, 0.0048, 0.75, 10), { c: 0xc99a5e, r: 0.45, rot: [Math.PI / 2, 0, 0], p: [0, 0, -0.325] });
  M.add(new THREE.ConeGeometry(0.015, 0.062, 4), { c: 0xe6edf8, r: 0.18, m: 1, rot: [-Math.PI / 2, 0, 0], p: [0, 0, -0.735], flat: true }); M.add(new THREE.CylinderGeometry(0.0075, 0.0068, 0.04, 12), { c: 0xe8b64a, r: 0.25, m: 1, rot: [Math.PI / 2, 0, 0], p: [0, 0, -0.69] });
  M.add(new THREE.TorusGeometry(0.0062, 0.0025, 6, 14), { c: color, e: 2, p: [0, 0, -0.66] }); M.add(new THREE.CylinderGeometry(0.0062, 0.0055, 0.025, 10), { c: color, e: 0.6, r: 0.4, rot: [Math.PI / 2, 0, 0], p: [0, 0, 0.045] });
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.03, 0.02); sh.lineTo(0.1, 0.021); sh.lineTo(0.125, 0); sh.closePath(); const vg = new THREE.ShapeGeometry(sh).rotateY(-Math.PI / 2);
  for (let i = 0; i < 3; i++) M.add(vg, { c: i ? 0xf4f2ea : color, r: 0.8, e: i ? 0 : 0.4, p: [Math.sin(i * 2.094) * -0.0045, Math.cos(i * 2.094) * 0.0045, -0.095], rot: [0, 0, i * 2.094] });
  return arrowGeos[color] = M.build();
}
function makeArrowMesh(color) {
  const g = new THREE.Mesh(arrowGeo(color), arrowMat); g.castShadow = true;
  const fl = glowSprite(color, 0.16); fl.position.z = -0.72; g.add(fl);
  scene.add(g); return g;
}
const nocked = makeArrowMesh(COL.c); nocked.visible = false;
// 引いている間の軌道の目安（最初の 0.35 秒ぶんだけ）
const DOTS = 14;
const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.016, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, toneMapped: false, fog: false }), DOTS);
dots.frustumCulled = false; dots.visible = false; scene.add(dots);
K.addGloves({ c1: 0x8a5a34, c2: 0x3a2a22, accent: [COL.j, COL.j] });

let bowSide = 'left';
const draw = { on: false, amt: 0, lastTick: 0 };
const aimDir = new V3(0, 0, -1), bowUp = new V3(0, 1, 0), nockP = new V3(), tmp = new V3(), tmp2 = new V3(), m4 = new THREE.Matrix4();
let arrows = [];

// ===== 的：風船・板・UFO =====
const balloonGeo = lathe([[0, -0.44], [0.045, -0.45], [0.03, -0.435], [0.018, -0.415], [0.03, -0.405], [0.085, -0.37], [0.16, -0.305], [0.235, -0.215], [0.295, -0.11], [0.33, 0], [0.338, 0.11], [0.315, 0.215], [0.26, 0.305], [0.18, 0.365], [0.09, 0.394], [0, 0.4]], 30);
smoothSeam(balloonGeo);
function smoothSeam(g) { const N = g.attributes.normal, n = 16, s = 30; for (let j = 0; j < n; j++) { const a = j, b = s * n + j; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } }
const cordGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0, -0.44, 0), new V3(0.05, -0.75, 0.02), new V3(-0.04, -1.05, 0), new V3(0.03, -1.35, 0)]), 16, 0.004, 5), cordMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e4, roughness: 0.8 });
// 的：わらの円盤＋木の脚＋小さな浮島
const boardGeo = (() => {
  const M = new Model(); M.add(new THREE.CylinderGeometry(1.12, 1.12, 0.16, 48), { c: 0xc9a25a, r: 0.95, rot: [Math.PI / 2, 0, 0], p: [0, 0, -0.1], jit: 0.12 });
  for (const s of [-1, 1]) M.add(new THREE.CylinderGeometry(0.06, 0.07, 3.0, 10), { c: 0x7a4e2a, r: 0.85, p: [s * 0.62, -0.75, -0.22], rot: [0.06, 0, s * 0.16] });
  M.add(new THREE.CylinderGeometry(0.055, 0.065, 2.9, 10), { c: 0x6a4224, r: 0.85, p: [0, -0.8, -0.75], rot: [0.42, 0, 0] }); M.add(new THREE.BoxGeometry(1.9, 0.1, 0.1), { c: 0x8a5a30, r: 0.85, p: [0, -1.2, -0.2] });
  M.add(islandGeo(9, 2.0, { depth: 0.9 }), { keep: true, p: [0, -2.15, -0.3] }); return M.build();
})(), boardMat = vmat();
const faceMat = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d');
  [[1, '#f3efe4'], [0.93, '#d8364a'], [0.75, '#f7f4ec'], [0.42, '#d8364a'], [0.16, '#ffd23a']].forEach(([r, c]) => { x.fillStyle = c; x.beginPath(); x.arc(256, 256, r * 256, 0, 7); x.fill(); x.strokeStyle = 'rgba(60,30,20,.35)'; x.lineWidth = 2; x.stroke(); });
  for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},.05)`; x.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 9, 1); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 });
})(), faceGeo = new THREE.CircleGeometry(1.1, 56);
const ufoGeo = (() => {
  const M = new Model(), st = { c: 0xc2cce0, r: 0.2, m: 1 };
  M.add(lathe([[0, -0.17], [0.2, -0.165], [0.42, -0.12], [0.68, -0.03], [0.76, 0.0], [0.69, 0.035], [0.46, 0.1], [0.3, 0.135], [0, 0.14]], 44), st); M.add(new THREE.TorusGeometry(0.31, 0.025, 10, 36), { c: 0x5a6690, r: 0.3, m: 1, rot: [Math.PI / 2, 0, 0], p: [0, 0.135, 0] });
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; M.add(new THREE.SphereGeometry(0.036, 10, 8), { c: i % 2 ? COL.j : COL.r, e: 3, p: [Math.cos(a) * 0.63, 0.045, Math.sin(a) * 0.63] }); }
  M.add(new THREE.CylinderGeometry(0.19, 0.12, 0.06, 24), { c: COL.g, e: 3, p: [0, -0.18, 0] });
  M.add(new THREE.SphereGeometry(0.12, 18, 14), { c: 0x6fd66a, r: 0.5, p: [0, 0.27, 0], s: [1, 1.15, 0.95] }); M.add(new THREE.CapsuleGeometry(0.06, 0.08, 4, 10), { c: 0x6fd66a, r: 0.5, p: [0, 0.14, 0] });
  for (const s of [-1, 1]) { M.add(new THREE.SphereGeometry(0.036, 12, 10), { c: 0x08080e, r: 0.1, p: [s * 0.048, 0.285, 0.092], s: [0.8, 1.25, 0.6], rot: [0, 0, s * 0.4] }); M.add(new THREE.CylinderGeometry(0.005, 0.005, 0.1, 5), { c: 0x6fd66a, p: [s * 0.05, 0.43, 0], rot: [0, 0, -s * 0.35] }); M.add(new THREE.SphereGeometry(0.016, 8, 6), { c: COL.j, e: 2, p: [s * 0.068, 0.48, 0] }); }
  return M.build();
})(), ufoMat = vmat(), domeGeo = new THREE.SphereGeometry(0.32, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.45, 1);
let targets = [];
const BCOL = [COL.c, COL.a, COL.r, COL.g, COL.v];
function addBalloon(pos, kind = 'norm') {
  const color = kind === 'gold' ? COL.j : pick(BCOL);
  const g = new THREE.Group(); g.position.copy(pos); scene.add(g);
  const gold = kind === 'gold', mat = new THREE.MeshStandardMaterial({ color, roughness: gold ? 0.16 : 0.2, metalness: gold ? 0.95 : 0, emissive: color, emissiveIntensity: gold ? 0.12 : 0.16, envMapIntensity: 1.5 });
  const body = new THREE.Mesh(balloonGeo, mat); g.add(body); g.add(new THREE.Mesh(cordGeo, cordMat)); g.rotation.y = rand(0, 6);
  if (kind === 'gold') g.add(glowSprite(COL.j, 1.6));
  const t = { type: 'balloon', kind, g, mats: [mat], r: 0.38, color, vy: rand(0.35, 0.8), sway: rand(0.2, 0.5), ph: rand(0, 6), age: 0, alive: true, base: pos.clone() };
  targets.push(t); return t;
}
function addBoard() {
  const dist = rand(22, 36), az = rand(-0.7, 0.7);
  const pos = new V3(Math.sin(az) * dist, rand(2.2, 4.5), -Math.cos(az) * dist);
  const g = new THREE.Group(); g.position.copy(pos); scene.add(g);
  const face = new THREE.Group(); g.add(face); face.lookAt(0, pos.y, 0);
  face.add(new THREE.Mesh(boardGeo, boardMat), new THREE.Mesh(faceGeo, faceMat));
  targets.push({ type: 'board', kind: 'board', g, face, mats: [], r: 1.1, color: COL.r, age: 0, life: 14, alive: true, stuck: [] });
}
function addUfo() {
  const side = pick([-1, 1]), dist = rand(14, 24), y = rand(5, 9);
  const g = new THREE.Group(); g.position.set(-side * 28, y, -dist); scene.add(g);
  const mats = [energyMat(0x9fffc8, { base: 0.14, power: 2, opacity: 0.9 })];
  g.add(new THREE.Mesh(ufoGeo, ufoMat)); const dome = new THREE.Mesh(domeGeo, mats[0]); dome.position.y = 0.13; g.add(dome);
  const bm = beamMesh(COL.g, 2.6, 0.14, 0.75, 0.35); bm.position.y = -0.2; g.add(bm); mats.push(bm.material);
  targets.push({ type: 'ufo', kind: 'ufo', g, mats, r: 0.75, color: COL.g, vx: side * rand(4, 6), age: 0, alive: true, ph: rand(0, 6) });
}
function removeTarget(t) { scene.remove(t.g); for (const m of t.mats) m.dispose(); for (const a of t.stuck || []) { scene.remove(a); } }
function spawnBalloons() {
  const el = TIME - game.time + game.bonus;
  const dist = rand(8, Math.min(34, 14 + el * 0.35)), az = rand(-1.1, 1.1);
  const base = new V3(Math.sin(az) * dist, rand(0.6, 2.2), -Math.cos(az) * dist);
  const r = Math.random();
  if (r < 0.07 && !targets.some((t) => t.kind === 'gold')) addBalloon(base, 'gold');
  else if (r < 0.25) { for (let i = 0; i < 5; i++) addBalloon(tmp.copy(base).add(tmp2.set(rand(-0.5, 0.5), i * 0.55, rand(-0.5, 0.5)))); }
  else addBalloon(base);
}

// ===== 得点板 =====
const hud = K.makeHud(3.6, 0.7);
hud.mesh.position.set(0, 5.6, -11); hud.mesh.lookAt(0, 1.6, 0);
const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, bonus: 0, shots: 0, hits: 0, far: 0,
  gauge: 0, fever: 0, lockT: 0, spawnT: 0, boardT: 6, ufoT: 18, best: best('archer') };
const mult = () => Math.min(8, 1 + Math.floor(game.combo / 4));
function drawHud() {
  const fv = game.fever > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: 'COMBO', value: `${game.combo}  ×${mult() * (fv ? 2 : 1)}`, color: fv ? CSS.r : CSS.j },
  ], { value: fv ? game.fever / FEVER_T : game.gauge, color: fv ? CSS.r : CSS.c, label: fv ? 'FEVER  3本同時・得点2倍' : 'FEVER' });
}
function readyBoard() {
  K.showBoard('SKY ARCHER', [
    '弓を持つ手の近くで、もう片方の手のトリガーを握って引く',
    '離すと矢が飛ぶ。長く引くほど速く遠くまで届く',
    { t: '弦を引く手のトリガーでスタート（75秒）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.c);
}
function clearAll() { for (const t of targets) removeTarget(t); targets = []; for (const a of arrows) { scene.remove(a.m); a.tr?.dispose(); } arrows = []; }
function startGame(stringSide) {
  if (stringSide) bowSide = stringSide === 'left' ? 'right' : 'left';
  clearAll();
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, bonus: 0, shots: 0, hits: 0, far: 0, gauge: 0, fever: 0, spawnT: 0, boardT: 6, ufoT: 18 });
  for (let i = 0; i < 4; i++) spawnBalloons();
  K.hideBoard(); K.sfx.fanfare(); K.hype('GO!', CSS.c, '', 1, 5);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5; draw.on = false;
  K.finish({ key: 'archer', game, title: 'TIME UP', color: CSS.c, q: (game.shots ? Math.min(1, game.hits / game.shots) : 0) * 0.6 + Math.min(1, game.far / 30) * 0.15 + Math.min(1, game.maxCombo / 25) * 0.25,
    stat: [['命中', game.hits], ['射った矢', `${game.shots}本`], ['最長', `${game.far.toFixed(1)}m`], ['最大コンボ', game.maxCombo]] });
}

// ===== 射る =====
function fire(dir, power) {
  const spd = 12 + 48 * power;
  const dirs = game.fever > 0 ? [-0.06, 0, 0.06] : [0];
  const side = tmp2.crossVectors(dir, UP).normalize();
  for (const off of dirs) {
    const d = tmp.copy(dir).addScaledVector(side, off).normalize();
    const a = { m: makeArrowMesh(game.fever > 0 ? COL.r : COL.c), pos: new V3().copy(nockP).addScaledVector(dir, 0.7), prev: new V3(), vel: d.clone().multiplyScalar(spd), age: 0, hits: 0, done: false, stuckT: 0, noMiss: off !== 0 };
    a.prev.copy(a.pos); a.tr = K.trail(14, 0.03, game.fever > 0 ? COL.r : 0xfff0c8, 0.65); a.tr.reset(a.pos); arrows.push(a);
  }
  game.shots++;
  K.fx.twang(0.5 + power * 0.7);
  K.hand(bowSide).haptic(0.5, 40);
}
function hitTarget(t, a, p, ringK) {
  const dist = Math.hypot(p.x - K.head.x, p.z - K.head.z);
  game.far = Math.max(game.far, dist);
  a.hits++; game.hits++; game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo);
  const fv = game.fever > 0 ? 2 : 1;
  let base = 100 + Math.round(dist) * 5, label = '';
  if (t.kind === 'gold') { base *= 5; t.sec = game.bonus < 30 ? 5 : 0; game.time += t.sec; game.bonus += t.sec; label = 'GOLD!'; }
  if (t.type === 'ufo') { base = 600 + Math.round(dist) * 10; label = 'UFO!'; }
  if (t.type === 'board') { const z = ringK < 0.15 ? 4 : ringK < 0.42 ? 3 : ringK < 0.75 ? 2 : 1; base = (z === 4 ? 1500 : z * 150) + Math.round(dist) * 10; if (z === 4) label = 'BULLSEYE!'; }
  let pts = base * mult() * fv;
  if (a.hits >= 2) pts += 200 * a.hits;
  game.score += pts;
  const sc = 1 + dist * 0.07;
  K.popText(tmp.copy(p).setY(p.y + 0.6), '+' + pts.toLocaleString(), t.kind === 'gold' ? CSS.j : fv > 1 ? CSS.r : '#ffffff', sc);
  K.burst(p, t.color, t.type === 'balloon' ? 30 : 40, 3.5, 0.9, 1 + dist * 0.02);
  K.ring(p, t.color, null, 0.9 + dist * 0.03);
  K.sfx.pop(Math.min(game.combo, 18), 0.15); { const at = K.snd.at(p); at && (at.refDistance = 6); if (t.type === 'balloon') K.fx.pop(1.2, at); else if (t.type === 'ufo') { K.fx.boom(1, at); K.fx.metal(0.7, at); } else K.fx.wood(1.2, at); }
  const strH = K.hands.find((h) => h.side !== bowSide); strH?.haptic(0.3, 20);
  if (label) { K.hype(label, t.kind === 'gold' ? CSS.j : t.type === 'ufo' ? CSS.g : CSS.r, t.kind === 'gold' ? (t.sec ? '+5秒' : '得点 ×5') : `${dist.toFixed(1)}m`, 1.1, 5); K.sfx.coin(3); if (t.type === 'board') K.fx.cheer(0.5, 1.4); }
  else if (a.hits === 3) K.hype('TRIPLE!!', CSS.a, '', 1, 5);
  else if (dist > 28) K.popText(tmp.copy(p).setY(p.y + 1.2), 'LONG SHOT', CSS.c, sc * 0.8);
  if (game.combo % 4 === 0) { K.sfx.up(mult()); if (game.combo % 12 === 0) K.hype(`${game.combo} COMBO!`, pick([CSS.c, CSS.a, CSS.g]), '', 1, 5); }
  if (game.fever <= 0) {
    game.gauge = Math.min(1, game.gauge + (t.type === 'balloon' ? 0.045 : 0.18));
    if (game.gauge >= 1) {
      game.gauge = 0; game.fever = FEVER_T;
      K.sfx.fever(); K.hype('FEVER!!', CSS.r, '矢が 3 本同時に飛ぶ・得点2倍', 1.4, 5); K.confetti(K.frontOf(4, 1), 100);
      for (let i = 0; i < 4; i++) spawnBalloons();
    }
  }
  drawHud();
}

// ===== 自動プレイ／PC =====
const bot = { t: 0, hold: 0, target: null, dir: new V3(0, 0, -1) };
function solveAim(t, out) {
  const spd = 60, start = tmp2.copy(K.head).add(tmp.set(0.1, -0.15, 0));
  const p = new V3().copy(t.g.position);
  for (let it = 0; it < 3; it++) {
    const dx = p.x - start.x, dz = p.z - start.z, d = Math.hypot(dx, dz), h = p.y - start.y;
    const disc = spd ** 4 - G * (G * d * d + 2 * h * spd * spd);
    if (disc < 0) return false;
    const th = Math.atan((spd * spd - Math.sqrt(disc)) / (G * d));
    const T = d / (spd * Math.cos(th));
    out.set(dx / d * Math.cos(th), Math.sin(th), dz / d * Math.cos(th));
    p.copy(t.g.position);
    if (t.type === 'balloon') p.y += t.vy * T;
    if (t.type === 'ufo') p.x += t.vx * T;
  }
  return true;
}
K.deskDrive = (h, dt) => {
  if (game.state !== 'play' && !BOT) return false;
  const dir = BOT ? bot.dir : K.mouseRay().direction;
  const isBow = h.side === bowSide;
  h.dir.copy(dir); h.q.setFromUnitVectors(F, dir);
  const holding = BOT ? bot.hold > 0 : K.mouseDown;
  if (isBow) { h.pos.copy(K.head).add(tmp.set(0.1, -0.15, 0)).addScaledVector(dir, 0.55); h.trigger = false; }
  else {
    // 離したフレームは引いた位置のまま（その長さで矢が飛ぶ）
    if (holding) draw.deskT = (draw.deskT || 0) + dt;
    const pull = Math.min(1, (draw.deskT || 0) / (BOT ? 0.25 : 0.55)) * FULL;
    if (!holding) draw.deskT = 0;
    h.pos.copy(K.head).add(tmp.set(0.1, -0.15, 0)).addScaledVector(dir, 0.55 - pull);
    h.trigger = holding;
  }
  h.rayPos.copy(h.pos);
  return true;
};
function botUpdate(dt) {
  bot.t -= dt;
  if (bot.hold > 0) {
    bot.hold -= dt;
    if (bot.target?.alive && solveAim(bot.target, tmp)) bot.dir.lerp(tmp, 0.5).normalize();
    return;
  }
  if (bot.t > 0) return;
  const live = targets.filter((t) => t.alive && (t.age > 0.5) && t.g.position.distanceTo(K.head) < 40);
  if (!live.length) return;
  bot.target = live.find((t) => t.type !== 'balloon') || pick(live);
  if (solveAim(bot.target, bot.dir)) { bot.dir.x += rand(-0.004, 0.004); bot.dir.y += rand(-0.004, 0.004); bot.dir.normalize(); bot.hold = 0.4; bot.t = 0.7; }
}

// ===== ループ =====
const bowQ = new THREE.Quaternion(), right = new V3(), upv = new V3(), seg = new V3(), cp = new V3(), n = new V3();
function update(dt) {
  const bowH = K.hand(bowSide), strH = K.hands.find((h) => h !== bowH);
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    const h = K.hands.find((x) => x.active && (x.triggerDown || x.squeezeDown));
    if ((h || (BOT && game.lockT < -2)) && game.lockT <= 0) { startGame(h && K.xr ? h.side : 'right'); return; }
  }
  bowH.fist = true; strH.fist = draw.on || strH.trigger;
  const playing = game.state === 'play';
  if (playing) {
    game.time -= dt;
    if (game.fever > 0) game.fever = Math.max(0, game.fever - dt);
    game.spawnT -= dt; game.boardT -= dt; game.ufoT -= dt;
    const want = 6 + (game.fever > 0 ? 6 : 0);
    if (game.spawnT <= 0 && targets.filter((t) => t.type === 'balloon' && t.alive).length < want) { spawnBalloons(); game.spawnT = game.fever > 0 ? 0.35 : 0.9; }
    if (game.boardT <= 0) { if (!targets.some((t) => t.type === 'board' && t.alive)) addBoard(); game.boardT = rand(7, 11); }
    if (game.ufoT <= 0) { addUfo(); game.ufoT = rand(12, 18); }
    if (BOT) botUpdate(dt);
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) endGame();
  }

  // 弓の向き：引いている間は「弦の手→弓の手」、それ以外は弓の手の向き
  if (draw.on && strH.pos.distanceTo(bowH.pos) > 0.05) aimDir.subVectors(bowH.pos, strH.pos).normalize(); else aimDir.copy(bowH.dir);
  upv.set(0, 1, 0).applyQuaternion(bowH.q);
  if (K.desk || BOT) upv.set(0, 1, 0);
  right.crossVectors(aimDir, upv); if (right.lengthSq() < 1e-4) right.set(1, 0, 0); right.normalize();
  upv.crossVectors(right, aimDir).normalize();
  m4.makeBasis(right, upv, tmp.copy(aimDir).negate()); bowQ.setFromRotationMatrix(m4);
  bow.position.copy(bowH.pos); bow.quaternion.copy(bowQ); bow.visible = bowH.active; bow.scale.setScalar(K.xr ? 1 : 0.4);
  bowGlow.material.color.setHex(game.fever > 0 ? COL.r : COL.c); bowGlow.material.opacity = game.fever > 0 ? 0.3 : draw.amt * 0.14;

  // 引く
  const near = strH.pos.distanceTo(bowH.pos) < NOCK_R;
  if (playing && !draw.on && strH.active && (strH.triggerDown || strH.squeezeDown) && near) { draw.on = true; draw.lastTick = 0; K.tone(500, 0.04, 'square', 0.06); strH.haptic(0.4, 20); }
  if (draw.on) {
    const pull = Math.max(0, strH.pos.distanceTo(bowH.pos));
    draw.amt = clamp(pull / FULL, 0, 1);
    const step = Math.floor(draw.amt * 8);
    if (step > draw.lastTick) { draw.lastTick = step; strH.haptic(0.08 + draw.amt * 0.35, 12); K.tone(300 + step * 60, 0.03, 'sine', 0.03); }
    nockP.copy(strH.pos);
    if (!strH.trigger && !strH.squeeze) {
      draw.on = false;
      if (draw.amt > 0.12 && playing) fire(aimDir, draw.amt); else K.sfx.soft();
      draw.amt = 0;
    }
    if (!playing) draw.on = false;
  }
  // 弦：両端から引いている点まで
  bow.updateMatrixWorld();
  const a0 = tmp.copy(tipT).applyMatrix4(bow.matrixWorld), a1 = tmp2.copy(tipB).applyMatrix4(bow.matrixWorld);
  const mid = draw.on ? nockP : cp.copy(a0).add(a1).multiplyScalar(0.5);
  stretch(string[0], a0, mid); stretch(string[1], mid, a1);
  for (const s of string) { s.visible = bowH.active; s.scale.x = s.scale.z = K.xr ? 1 : 0.5; }
  nocked.visible = draw.on;
  if (draw.on) {
    nocked.position.copy(nockP); nocked.quaternion.setFromUnitVectors(F, aimDir);
    const spd = 12 + 48 * draw.amt;
    dots.visible = true;
    for (let i = 0; i < DOTS; i++) {
      const t = 0.03 + i * 0.025;
      cp.copy(nockP).addScaledVector(aimDir, 0.7 + spd * t); cp.y -= 0.5 * G * t * t;
      dots.setMatrixAt(i, m4.makeTranslation(cp.x, cp.y, cp.z));
    }
    dots.instanceMatrix.needsUpdate = true; dots.material.opacity = 0.2 + draw.amt * 0.45;
  } else dots.visible = false;

  // 的
  for (const t of targets) {
    if (!t.alive) continue;
    t.age += dt;
    const s = Math.min(1, t.age / 0.3);
    if (t.type === 'balloon') {
      t.g.position.y += t.vy * dt; t.g.position.x = t.base.x + Math.sin(t.age * 0.9 + t.ph) * t.sway;
      t.g.scale.setScalar(s * (1 + K.beat.pulse * 0.04));
      if (game.fever > 0) t.mats[0].color.setHSL((K.t * 0.5 + t.ph) % 1, 0.9, 0.6);
      if (t.g.position.y > 16) t.alive = false;
    } else if (t.type === 'board') {
      t.g.scale.setScalar(Math.max(0.001, Math.min(s, (t.life - t.age) / 0.35)));
      if (t.age > t.life) t.alive = false;
    } else if (t.type === 'ufo') {
      t.g.position.x += t.vx * dt; t.g.position.y += Math.sin(t.age * 3 + t.ph) * 0.6 * dt; t.g.rotation.y += dt * 2;
      if (Math.abs(t.g.position.x) > 32) t.alive = false;
    }
  }
  targets = targets.filter((t) => { if (!t.alive) { removeTarget(t); return false; } return true; });

  // 矢
  for (const a of arrows) {
    a.age += dt;
    if (a.done) { a.stuckT += dt; if (a.tr) { a.tr.opacity.value -= dt * 2.5; if (a.tr.opacity.value <= 0) { a.tr.dispose(); a.tr = null; } } continue; }
    const sub = 3, h = dt / sub;
    for (let k = 0; k < sub && !a.done; k++) {
      a.prev.copy(a.pos); a.vel.addScaledVector(GV, h); a.pos.addScaledVector(a.vel, h);
      seg.subVectors(a.pos, a.prev); const L2 = seg.lengthSq();
      for (const t of targets) {
        if (!t.alive || t.age < 0.2) continue;
        if (t.type === 'board') {
          n.subVectors(K.head, t.g.position).setY(0).normalize();
          const s0 = tmp.subVectors(a.prev, t.g.position).dot(n), s1 = tmp2.subVectors(a.pos, t.g.position).dot(n);
          if (s0 > 0 && s1 <= 0) {
            cp.copy(a.prev).lerp(a.pos, s0 / (s0 - s1));
            const d = cp.distanceTo(t.g.position);
            if (d < t.r) {
              hitTarget(t, a, cp, d / t.r);
              a.pos.copy(cp); a.done = true; a.m.position.copy(cp); t.stuck.push(a.m); a.owned = true;
              break;
            }
          }
          continue;
        }
        // 線分と球の距離（矢は風船を突き抜ける）
        const u = L2 > 0 ? clamp(tmp.subVectors(t.g.position, a.prev).dot(seg) / L2, 0, 1) : 0;
        cp.copy(a.prev).addScaledVector(seg, u);
        if (cp.distanceTo(t.g.position) < t.r * t.g.scale.x + 0.03) { t.alive = false; hitTarget(t, a, t.g.position.clone(), 0); }
      }
      if (a.pos.y < 0.02) {
        a.pos.y = 0.02; a.done = true;
        if (Math.hypot(a.pos.x, a.pos.z) > ISLE) { a.m.visible = false; K.burst(a.pos, 0xfff4e6, 16, 1.6, 0.7, 2.2); }
        if (playing && a.hits === 0 && !a.missCounted && !a.noMiss) { a.missCounted = true; if (game.combo >= 4) K.popText(tmp.copy(a.pos).setY(0.6), 'MISS', '#8a93a8', 1 + a.pos.distanceTo(K.head) * 0.05); game.combo = 0; drawHud(); }
      }
    }
    if (!a.done || a.owned) { a.m.position.copy(a.pos); if (!a.done) { a.m.quaternion.setFromUnitVectors(F, tmp.copy(a.vel).normalize()); a.tr?.push(a.pos); } }
    else a.m.position.copy(a.pos);
    if (!a.done && (a.pos.lengthSq() > 150 * 150)) { a.done = true; if (playing && a.hits === 0 && !a.noMiss) { game.combo = 0; drawHud(); } }
  }
  arrows = arrows.filter((a) => { if (a.done && !a.owned && a.stuckT > 2.5) { scene.remove(a.m); a.tr?.dispose(); return false; } if (a.owned && a.stuckT > 0.5) { a.tr?.dispose(); return false; } return true; });

  isles.forEach((m, i) => { m.position.y = m.userData.y + Math.sin(K.t * 0.35 + i * 1.7) * 0.5; });
  seas.forEach((m, i) => { m.rotation.y = K.t * 0.004 * (i ? 1 : -0.6); });

  K.beat.on = playing;
  K.beat.bpm = game.fever > 0 ? 148 : 116;
  K.beat.level = game.fever > 0 ? 4 : Math.min(3, Math.floor(game.combo / 4));
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(37, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

drawHud();
K.bindOverlay({
  vrNote: '立って遊びます。腕を前後に大きく動かすので、まわりに 1.5m ほど空間をあけてください。',
  onStart: () => { readyBoard(); game.state = 'ready'; game.lockT = 0.3; },
  onEnd: () => { clearAll(); game.state = 'ready'; draw.on = false; K.hideBoard(); },
});
K.warm(new THREE.MeshStandardMaterial({ color: 0xffffff }), energyMat(0xffffff), beamMesh(0xffffff, 1, 0.1, 0.1).material);
for (const t of [addBalloon(new V3(0, -50, 0)), addBalloon(new V3(0, -50, 0), 'gold')]) K.warm(t.g); targets = [];
K.start(update);
if (DEBUG) window.__g = { K, game, draw, bot, targets: () => targets, arrows: () => arrows, run: K.run, startGame };
