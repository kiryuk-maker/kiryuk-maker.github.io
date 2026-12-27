import { prepareRealism, photoDetail, photoNormal, realIceMaps } from '../kit/realism-vr.js';
await prepareRealism('toss');
// TOSS：手でボールを握って投げ、遠近いろいろな的に当てる。腕の振りの速さと向きがそのまま球になる
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, canvasPlane, FONT, Model, vmat, texMat, roundBox, lathe, planarUV, instances, rnd, treeGeo, tuftGeo, blob, yukataGeo } from '../kit/vrkit.js?v=20261228real1';

const K = createKit({ demo: 'toss', sound: { song: 'toss', music: 'fair', amb: ['fair', 'crickets'], reverb: [0.8, 0.07], seed: 37 }, bg: 0x6a4a6a, fog: [26, 110], exposure: 1.08,
  sky: { top: 0x1a2a66, hor: 0xe8906a, ground: 0x4a3a4a, exp: 0.42, sun: [-0.45, 0.1, -0.88], sunCol: 0xffb070, glow: 0.7, glowP: 7, disc: 1, discSize: 0.035, cloud: 0.95, cloudCov: 0.47, cloudScale: 0.6, cloudLit: 0xffa884, cloudDark: 0x54487a, ridge: [0.16, 0.1, 0.05], ridgeCol: [0x6a5a88, 0x46406a, 0x2a2c44], trees: 0.02, stars: 0.35, seed: 10.4 },
  skyOpt: { envIntensity: 0.9 },
  light: { hemi: [0xb8a8e0, 0x6a6048, 1.05], sun: 0xffc090, int: 2.6, dir: [-0.6, 0.62, -0.1], box: 10, at: [0, 0, -5], map: 1536 }, deskCam: [0, 1.6, 0], deskLook: [0, 1.75, -8] });
const { scene } = K;
const G = 9.8, BALL_R = 0.06, TIME = 60, FEVER_T = 8, GV = new V3(0, -G, 0);

// ===== 野外 =====
const spin = []; let bulbsM = null;
{
  const R = rnd(19), up = (g) => g.rotateX(-Math.PI / 2);
  const gr = new THREE.Mesh(planarUV(up(new THREE.CircleGeometry(80, 72)), 0.22), texMat('grass', { a: 0x46662a, b: 0xa4b45a, d: 0x6a5232, dirt: 0.5 })); gr.receiveShadow = true; scene.add(gr);
  const path = new THREE.Mesh(planarUV(up(new THREE.PlaneGeometry(5.2, 2.6)), 0.35), texMat('wood', { a: 0x5a3a24, b: 0xa8784c, planks: 6, rough: 0.6 })); path.position.set(0, 0.02, 0); path.receiveShadow = true; scene.add(path);
  // 手前の台（腰の高さ・両脇）と木の柵
  const M = new Model(), w = { c: 0x7a4e2c, top: 0xa87444, r: 0.8, jit: 0.06 };
  for (const s of [-1, 1]) { M.add(roundBox(0.9, 0.06, 0.6, 0.02, 1), { ...w, p: [s * 1.5, 0.82, -0.7] }); for (const x of [-0.36, 0.36]) for (const z of [-0.2, 0.2]) M.add(roundBox(0.07, 0.8, 0.07, 0.015, 1), { ...w, p: [s * 1.5 + x, 0.4, -0.7 + z] });
    M.add(lathe([[0, 0], [0.16, 0], [0.2, 0.06], [0.22, 0.16], [0.225, 0.2], [0.205, 0.2], [0.18, 0.07], [0, 0.05]], 26), { c: 0xc89a5a, r: 0.9, p: [s * 1.5, 0.85, -0.7], jit: 0.12 }); for (let i = 0; i < 9; i++) M.add(new THREE.SphereGeometry(0.06, 16, 12), { c: [0xffffff, 0xff6a5a, 0x5ac8ff][i % 3], r: 0.5, p: [s * 1.5 + Math.cos(i * 2.4) * 0.1 * (i > 5 ? 0.5 : 1), 0.95 + (i > 5 ? 0.09 : 0), -0.7 + Math.sin(i * 2.4) * 0.1 * (i > 5 ? 0.5 : 1)] }); }
  for (let i = 0; i < 22; i++) for (const s of [-1, 1]) { const z = 1 - i * 1.25, x = s * (4.2 + i * 0.42); M.add(roundBox(0.1, 1.0, 0.1, 0.02, 1), { ...w, p: [x, 0.5, z] }); for (const y of [0.4, 0.8]) M.add(roundBox(0.05, 0.09, 1.34, 0.015, 1), { ...w, p: [x + s * 0.21, y, z - 0.62], rot: [0, -s * 0.324, 0] }); }
  scene.add(photoDetail(M.mesh(),'wood',2,.45));
  // 屋台（しま模様の屋根・のれん・商品）
  const tent = (a, b) => { const T = new Model(), S = 10; T.add(roundBox(2.6, 0.95, 0.12, 0.03, 1), { c: a, r: 0.7, p: [0, 0.48, 0.9] }); T.add(roundBox(2.8, 0.07, 0.6, 0.02, 1), { ...w, p: [0, 0.98, 0.8] }); T.add(new THREE.BoxGeometry(2.6, 2.4, 0.06), { c: 0x8a6a4a, r: 0.9, p: [0, 1.2, -0.9] }); for (const s of [-1, 1]) for (const z of [-0.9, 1]) T.add(roundBox(0.09, 2.5, 0.09, 0.02, 1), { c: 0xf2ead8, r: 0.7, p: [s * 1.32, 1.25, z] });
    for (let i = 0; i < S; i++) { const x = -1.5 + (i + 0.5) * 3.0 / S, c = i % 2 ? b : a; T.add(new THREE.BoxGeometry(3.0 / S, 0.04, 2.5), { c, r: 0.85, p: [x, 2.72, 0.1], rot: [0.28, 0, 0] }); T.add(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 14, 1, false, 0, Math.PI), { c, r: 0.85, p: [x, 2.36, 1.31], rot: [Math.PI / 2, Math.PI / 2, 0] }); }
    for (let i = 0; i < 12; i++) T.add(new THREE.SphereGeometry(0.11, 14, 10), { c: [0xff8ab0, 0x8ad0ff, 0xffd84a, 0xa8f08a][i % 4], r: 0.75, s: [1, 1.1, 0.9], p: [-1.05 + (i % 6) * 0.42, 1.4 + Math.floor(i / 6) * 0.5, -0.75] }); for (const y of [1.28, 1.78]) T.add(new THREE.BoxGeometry(2.5, 0.04, 0.3), { ...w, p: [0, y, -0.75] });
    for (let i = 0; i < 4; i++) { T.add(new THREE.SphereGeometry(0.13, 14, 10), { c: 0xff4a30, top: 0xff8a50, e: 1.3, r: 0.8, s: [1, 1.2, 1], p: [-1.05 + i * 0.7, 2.12, 1.15] }); for (const y of [0.14, -0.14]) T.add(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12), { c: 0x2a1a1a, p: [-1.05 + i * 0.7, 2.12 + y, 1.15] }); } return T.mesh(); };
  [[0xd8463c, 0xfff4e4, -8.2, -5.5, 0.95], [0x2f7fc8, 0xfff4e4, -10.8, -10.5, 0.85], [0xf0a030, 0xfff4e4, 8.2, -5.5, -0.95], [0x3aa06a, 0xfff4e4, 10.8, -10.5, -0.85], [0x8a4fc0, 0xffe8a0, 13.2, -16, -0.75], [0xe05a90, 0xfff4e4, -13.2, -16, 0.75]].forEach(([a, b, x, z, r]) => { const t = tent(a, b); t.position.set(x, 0, z); t.rotation.y = r; scene.add(t); for (let i = 0; i < 2; i++) { const g = glowSprite(0xff8a4a, 1.6); g.position.set(x + Math.cos(-r) * (i ? 0.7 : -0.7) + Math.sin(r) * 1.2, 2.1, z + Math.sin(-r) * (i ? 0.7 : -0.7) + Math.cos(r) * 1.2); g.material.opacity = 0.35; scene.add(g); } });
  // 観覧車
  const W = new Model(), st = { c: 0xdfe6f4, r: 0.35, m: 0.6 }, rr = 9; for (const z of [-0.8, 0.8]) { W.add(new THREE.TorusGeometry(rr, 0.13, 8, 80), { ...st, p: [0, 0, z] }); W.add(new THREE.TorusGeometry(rr * 0.6, 0.08, 6, 60), { ...st, p: [0, 0, z] }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; W.add(new THREE.CylinderGeometry(0.055, 0.055, rr, 6), { ...st, p: [Math.cos(a) * rr / 2, Math.sin(a) * rr / 2, z], rot: [0, 0, a + Math.PI / 2] }); W.add(new THREE.SphereGeometry(0.17, 8, 6), { c: [COL.j, COL.r, COL.c, COL.g][i % 4], e: 3, p: [Math.cos(a + 0.2) * rr, Math.sin(a + 0.2) * rr, z * 1.15] }); } } W.add(new THREE.CylinderGeometry(0.7, 0.7, 2, 24), { c: 0xd8463c, r: 0.4, rot: [Math.PI / 2, 0, 0] });
  const wheel = W.mesh(vmat(), false), wg = new THREE.Group(); wg.position.set(17, 11, -44); wg.rotation.y = -0.35; wg.add(wheel); spin.push(wheel);
  const C = new Model(); C.add(roundBox(1.7, 1.0, 1.4, 0.22, 2), { c: 0xffffff, r: 0.4, p: [0, -1.25, 0] }); C.add(roundBox(1.8, 0.18, 1.5, 0.08, 2), { c: 0xffffff, r: 0.4, p: [0, -0.1, 0] }); C.add(new THREE.BoxGeometry(1.4, 0.7, 1.2), { c: 0x2a3a5a, r: 0.1, m: 0.5, p: [0, -0.5, 0] });
  const cab = instances(C.build(), vmat(), 12, (o, i, c) => { c.set([0xe0533a, 0xf0b030, 0x3a9ad0, 0x5ab86a][i % 4]); }, false); cab.frustumCulled = false; wg.add(cab); spin.cab = cab; spin.r = rr;
  const A = new Model(); for (const z of [-1.5, 1.5]) for (const s of [-1, 1]) A.add(new THREE.CylinderGeometry(0.2, 0.28, 12.2, 10), { ...st, p: [s * 2.3, -5.6, z], rot: [0, 0, s * 0.4] }); wg.add(A.mesh(vmat(), false)); scene.add(wg);
  // 万国旗と電球のひも
  const F = new Model(), B = new Model(), poles = [[-4.6, -1], [4.6, -1], [-6.6, -9], [6.6, -9], [-9, -18], [9, -18]]; for (const [x, z] of poles) F.add(new THREE.CylinderGeometry(0.06, 0.08, 5.6, 10), { c: 0xf2ead8, r: 0.7, p: [x, 2.8, z] });
  const str = (a, b, fl2) => { const n = 22; for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = 5.5 - Math.sin(t * Math.PI) * 0.9; if (fl2) { const s = new THREE.Shape(); s.moveTo(-0.13, 0); s.lineTo(0.13, 0); s.lineTo(0, -0.3); s.closePath(); F.add(new THREE.ShapeGeometry(s), { c: [0xe0533a, 0xf6c83a, 0x3a9ad0, 0x5ab86a, 0xf2ead8][i % 5], r: 0.9, p: [x, y, z], rot: [0.1, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), 0] }); } else B.add(new THREE.SphereGeometry(0.055, 10, 8), { c: 0xffd890, e: 2.4, p: [x, y, z] }); if (i < n) { const t2 = (i + 1) / n, x2 = a[0] + (b[0] - a[0]) * t2, z2 = a[1] + (b[1] - a[1]) * t2, y2 = 5.5 - Math.sin(t2 * Math.PI) * 0.9, d = new V3(x2 - x, y2 - y, z2 - z), l = d.length(); F.add(new THREE.CylinderGeometry(0.008, 0.008, l, 4, 1, true), { c: 0x3a3030, p: [(x + x2) / 2, (y + y2) / 2 + 0.03, (z + z2) / 2], q: new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()) }); } } };
  str(poles[0], poles[2], false); str(poles[1], poles[3], false); str(poles[2], poles[4], true); str(poles[3], poles[5], true); str(poles[2], poles[3], true); str(poles[4], poles[5], false);
  scene.add(F.mesh(vmat({ side: THREE.DoubleSide }), false)); bulbsM = vmat({ fog: false }); scene.add(B.mesh(bulbsM, false));
  { // 入口ゲートとメリーゴーラウンド、屋台を見てまわる人
    const E = new Model(), wd = { c: 0xb83a30, top: 0xd8564a, r: 0.6 }; for (const s of [-1, 1]) { E.add(new THREE.CylinderGeometry(0.22, 0.26, 4.6, 16), { ...wd, p: [s * 2.8, 2.3, 9] }); E.add(new THREE.CylinderGeometry(0.34, 0.38, 0.3, 16), { c: 0x2a2020, r: 0.7, p: [s * 2.8, 0.15, 9] }); for (let i = 0; i < 3; i++) { E.add(new THREE.SphereGeometry(0.24, 16, 12), { c: 0xff5a38, top: 0xffa060, e: 1.1, s: [1, 1.25, 1], p: [s * (1.9 - i * 0.75), 3.35, 8.9] }); for (const y of [0.3, -0.3]) E.add(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12), { c: 0x2a1a1a, p: [s * (1.9 - i * 0.75), 3.35 + y, 8.9] }); } }
    E.add(roundBox(7.4, 0.34, 0.5, 0.06, 2), { ...wd, p: [0, 4.75, 9] }); E.add(roundBox(6.4, 0.24, 0.3, 0.05, 1), { ...wd, p: [0, 3.95, 9] }); E.add(roundBox(7.9, 0.14, 0.66, 0.05, 1), { c: 0x2a2020, r: 0.7, p: [0, 4.98, 9] }); E.add(roundBox(1.9, 0.62, 0.16, 0.05, 1), { c: 0xf6ecd4, r: 0.7, p: [0, 4.36, 8.86] });
    const CR = new Model(), cx = 0; CR.add(new THREE.CylinderGeometry(3.4, 3.5, 0.35, 40), { c: 0xf2e4c8, r: 0.6, p: [cx, 0.18, 0] }); CR.add(new THREE.CylinderGeometry(0.5, 0.5, 4, 20), { c: 0xf0c860, r: 0.3, m: 0.6, p: [cx, 2.2, 0] }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; CR.add(new THREE.CylinderGeometry(0.02, 3.8, 1.5, 3, 1, true, a, 0.3927), { c: i % 2 ? 0xe0533a : 0xfff4e0, r: 0.8, p: [cx, 4.9, 0] }); CR.add(new THREE.SphereGeometry(0.08, 8, 6), { c: 0xffe0a0, e: 2.2, p: [cx + Math.sin(a) * 3.8, 4.1, Math.cos(a) * 3.8] }); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, x = cx + Math.sin(a) * 2.5, z = Math.cos(a) * 2.5, y = 1.35 + (i % 2) * 0.3, rot = [0, a + Math.PI / 2, 0], c = [0xffffff, 0xf0b8c8, 0xb8d8f8, 0xf8e0a0][i % 4], q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), P = (ux, uy, uz) => new V3(ux, uy, uz).applyQuaternion(q).add(new V3(x, y, z)); CR.add(new THREE.CylinderGeometry(0.035, 0.035, 3.8, 8), { c: 0xf0c860, r: 0.25, m: 1, p: [x, 2.2, z] }); CR.add(new THREE.SphereGeometry(0.3, 16, 12), { c, r: 0.4, s: [0.7, 0.75, 1.35], p: [x, y, z], rot }); CR.add(new THREE.CapsuleGeometry(0.1, 0.34, 6, 10), { c, r: 0.4, p: P(0, 0.32, 0.4), q: q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), 0.5)) }); CR.add(roundBox(0.15, 0.18, 0.36, 0.06, 2), { c, r: 0.4, p: P(0, 0.56, 0.58), rot }); CR.add(roundBox(0.34, 0.08, 0.34, 0.03, 1), { c: 0xd8463c, r: 0.5, p: P(0, 0.22, 0), rot }); for (const u of [-0.12, 0.12]) for (const w2 of [-0.28, 0.28]) CR.add(new THREE.CylinderGeometry(0.05, 0.035, 0.46, 8), { c, r: 0.4, p: P(u, -0.35, w2), rot }); }
    const g0 = E.mesh(vmat(), false); scene.add(g0); const car = CR.mesh(vmat({ side: THREE.DoubleSide }), false); car.position.set(-9.5, 0, 12); scene.add(car); spin.car = car; const car2 = glowSprite(0xffd090, 7); car2.position.set(-9.5, 3.6, 12); car2.material.opacity = 0.22; scene.add(car2);
    const bd = canvasPlane(1.7, 0.5, 512, 150); bd.ctx.font = `900 92px ${FONT}`; bd.ctx.textAlign = 'center'; bd.ctx.textBaseline = 'middle'; bd.ctx.fillStyle = '#b83a30'; bd.ctx.fillText('えんにち', 256, 80); bd.tex.needsUpdate = true; bd.mesh.position.set(0, 4.36, 8.76); bd.mesh.rotation.y = Math.PI; scene.add(bd.mesh);
    [[7.5, 8, 2.4], [-6.2, 5.2, 1.9], [11, 4, 1.7]].forEach(([x, z, r], i) => { const t = tent([0x2f7fc8, 0xe05a90, 0x3aa06a][i], 0xfff4e4); t.position.set(x, 0, z); t.rotation.y = r > 2 ? -2.2 : x < 0 ? 2.1 : -1.9; scene.add(t); });
    const pm = vmat({ matte: true }); for (let k = 0; k < 3; k++) { const im = instances(yukataGeo(k), pm, 16, (o, i, c) => { let x, z; do { const a = R() * 6.28, r2 = 5.5 + R() * 11; x = Math.sin(a) * r2; z = Math.cos(a) * r2; } while (z < 0 && Math.abs(x) < 5.5 - z * 0.42); o.position.set(x, 0, z); o.rotation.y = R() * 6.28; o.scale.setScalar(0.72 + R() * 0.38); c.setHSL(R(), 0.5, 0.45 + R() * 0.3); }, true); scene.add(im); (spin.people ||= []).push(im); }
  }
  const tm = vmat({ matte: true }); for (const sd of [3, 8]) scene.add(instances(treeGeo({ seed: sd, detail: 1, leaf: 0x2f5a30, leafTop: 0xb0a050 }), tm, 34, (o) => { const a = R() * 6.28, r = 24 + R() * 36; if (Math.abs(Math.sin(a)) < 0.32 && Math.cos(a) < 0 && r < 40) return false; o.position.set(Math.sin(a) * r, -0.1, Math.cos(a) * r); o.rotation.y = R() * 6; o.scale.setScalar(1.3 + R() * 1.4); }, false));
  const gm = vmat({ matte: true, side: THREE.DoubleSide, sway: 1.4 }); K.anim(gm); const tu = instances(tuftGeo(0x46662a, 0xc8c870, 6, 0.17), gm, 1100, (o) => { const x = (R() - 0.5) * 15, z = 2 - R() * 20; if (Math.abs(x) < 2.7 && z > -1.5) return false; o.position.set(x, 0, z); o.rotation.y = R() * 6; o.scale.setScalar(0.6 + R()); }, false); tu.receiveShadow = true; scene.add(tu); K.lowHide.push(tu);
}
const lineMat = new THREE.MeshBasicMaterial({ color: 0xfff4e0, transparent: true, opacity: 0.55, depthWrite: false });
for (const d of [3, 6, 9, 12, 15]) {
  const arc = new THREE.Mesh(new THREE.RingGeometry(d - 0.03, d + 0.03, 60, 1, Math.PI / 2 - 0.5, 1.0).rotateX(-Math.PI / 2), lineMat); arc.position.y = 0.02; scene.add(arc);
  const lab = canvasPlane(0.9, 0.36, 256, 102);
  lab.ctx.font = `800 70px ${FONT}`; lab.ctx.textAlign = 'center'; lab.ctx.textBaseline = 'middle';
  lab.ctx.fillStyle = '#fff4e0'; lab.ctx.fillText(`${d}m`, 128, 54); lab.tex.needsUpdate = true;
  lab.mesh.rotation.x = -Math.PI / 2; lab.mesh.position.set(0, 0.03, -d + 0.35); lab.mesh.material.fog = true; scene.add(lab.mesh);
}

// ===== 手 =====
K.addGloves({ c1: 0xc8743a, c2: 0x5a3018, accent: [COL.c, COL.a] });

// ===== 的 =====
// 的：厚みのある木の円盤（絵柄はテクスチャ）＋金の縁＋竿
const discGeo = new THREE.CircleGeometry(1, 56), backGeo = (() => { const M = new Model(); M.add(new THREE.CylinderGeometry(1.02, 1.02, 0.12, 56), { c: 0x9a6a3c, r: 0.85, rot: [Math.PI / 2, 0, 0], p: [0, 0, -0.066], jit: 0.05 }); M.add(new THREE.TorusGeometry(1.02, 0.055, 10, 64), { c: 0xffffff, r: 0.3, m: 0.5, p: [0, 0, -0.02] }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; M.add(new THREE.SphereGeometry(0.035, 10, 8), { c: 0xffd870, r: 0.2, m: 1, p: [Math.cos(a) * 1.02, Math.sin(a) * 1.02, 0.035] }); } return M.build(); })();
const goldStar = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, r = i % 2 ? 0.5 : 1.12; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath(); const M = new Model(); M.add(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 4 }), { c: 0xffc428, r: 0.16, m: 1, e: 0.12, p: [0, 0, -0.16] }); return M.build(); })();
const faceTex = {}; function targetTex(color, mover) {
  const key = color + (mover ? 'm' : ''); if (faceTex[key]) return faceTex[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d', { willReadFrequently: true }), c = '#' + new THREE.Color(color).getHexString();
  [[1, c], [0.66, '#fffaf0'], [0.33, c]].forEach(([r, k]) => { x.fillStyle = k; x.beginPath(); x.arc(256, 256, 256 * r, 0, 7); x.fill(); x.strokeStyle = 'rgba(40,20,20,.35)'; x.lineWidth = 3; x.stroke(); });
  x.fillStyle = '#fffaf0'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, r = i % 2 ? 22 : 50; x.lineTo(256 + Math.sin(a) * r, 256 - Math.cos(a) * r); } x.fill();
  if (mover) { x.fillStyle = 'rgba(255,255,255,.85)'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(256 + s * 238, 256); x.lineTo(256 + s * 190, 226); x.lineTo(256 + s * 190, 286); x.fill(); } }
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '40,20,10' : '255,255,255'},.06)`; x.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 60, 1.4); }
  const g = x.createRadialGradient(200, 170, 20, 256, 256, 260); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return faceTex[key] = t;
}
const poleGeo = new THREE.CylinderGeometry(0.022, 0.028, 1, 10).translate(0, -0.5, 0), poleMat = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.6 });
let targets = [];
function makeTarget(kind, pos) {
  const r = kind === 'small' ? 0.27 : kind === 'gold' ? 0.4 : rand(0.42, 0.6);
  const cA = kind === 'gold' ? COL.j : pick([COL.c, COL.a, COL.r, COL.g]);
  const g = new THREE.Group(); g.position.copy(pos); scene.add(g);
  const face = new THREE.Group(); g.add(face);
  const mats = [];
  const mk = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.55, ...o }); mats.push(m); return m; };
  if (kind === 'gold') { const m = new THREE.Mesh(goldStar, vmat()); mats.push(m.material); m.scale.setScalar(r); m.castShadow = true; face.add(m); const gs = glowSprite(COL.j, r * 4); gs.material.opacity = 0.45; face.add(gs); }
  else { const d = new THREE.Mesh(discGeo, mk({ map: targetTex(cA, kind === 'mover') })); d.scale.setScalar(r); face.add(d); const b = new THREE.Mesh(backGeo, vmat()); mats.push(b.material); b.scale.setScalar(r); b.castShadow = true; face.add(b); }
  // 地面までの竿と影（奥行きをつかむ手がかり）
  const pole = new THREE.Mesh(poleGeo, poleMat); pole.scale.y = pos.y - r * 0.9; pole.position.set(0, -r * 0.9, -0.1 - r * 0.2); pole.castShadow = true; g.add(pole);
  const sh = blob(r * 1.1, 0.45); sh.position.y = -pos.y + 0.03; g.add(sh);
  const life = kind === 'gold' ? 6 : rand(10, 14);
  return { g, face, sh, pole, mats, r, kind, color: cA, base: pos.clone(), amp: kind === 'mover' ? rand(1, 2.2) : 0, freq: rand(0.5, 0.8), ph: rand(0, 6), age: 0, life, alive: true };
}
function removeTarget(t) { scene.remove(t.g); for (const m of t.mats) m.dispose(); t.sh.geometry.dispose(); t.sh.material.dispose(); }
const sp = new V3();
function spawnTarget() {
  const el = TIME - game.time + game.bonusTime;
  let kind = 'norm';
  const r = Math.random();
  if (r < 0.08 && !targets.some((t) => t.kind === 'gold')) kind = 'gold';
  else if (el > 15 && r < 0.33) kind = 'mover';
  else if (el > 8 && r < 0.5) kind = 'small';
  for (let tries = 0; tries < 12; tries++) {
    const dist = rand(3.5, Math.min(16, 7 + el * 0.25)), az = rand(-0.6, 0.6);
    sp.set(Math.sin(az) * dist, clamp(rand(0.7, 2.4 + dist * 0.08), 0.7, 4), -Math.cos(az) * dist);
    if (targets.every((t) => t.g.position.distanceTo(sp) > 1.6)) break;
  }
  targets.push(makeTarget(kind, sp));
}

// ===== ボール =====
const ballGeo = new THREE.SphereGeometry(BALL_R, 28, 20), ballTex = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d'); ['#ffffff', '#ff6a5a', '#ffffff', '#ffd23a', '#ffffff', '#4ac0ff'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * 42.7, 0, 43, 128); }); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 12); x.fillRect(0, 116, 256, 12); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
let balls = [];
function newBall(hand) {
  const m = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.06 })); m.castShadow = true;
  const glow = glowSprite(COL.w, 0.3), tr = K.trail(18, 0.05, 0xfff0d0, 0.6); m.add(glow); scene.add(m);
  return { m, glow, tr, pos: m.position, prev: new V3(), vel: new V3(), held: hand, age: 0, hits: 0, landed: false };
}
function removeBall(b) { scene.remove(b.m); b.tr.dispose(); b.m.material.dispose(); b.glow.material.dispose(); }
const tv = new V3(), tp = new V3(), ideal = new V3();
// 投げた向きの近くに的があれば、球筋を少しだけそちらへ寄せる
function assist(b) {
  const sp = b.vel.length(); if (sp < 2) return;
  let bestT = null, bestA = 0.26;
  for (const t of targets) {
    if (!t.alive || t.age < 0.2) continue;
    tv.subVectors(t.g.position, b.pos);
    const hd = Math.hypot(tv.x, tv.z), hv = Math.hypot(b.vel.x, b.vel.z);
    if (hv < 0.5) continue;
    const a = Math.acos(clamp((tv.x * b.vel.x + tv.z * b.vel.z) / (hd * hv), -1, 1));
    if (a < bestA) { bestA = a; bestT = t; }
  }
  if (!bestT) return;
  const hd = Math.hypot(bestT.g.position.x - b.pos.x, bestT.g.position.z - b.pos.z);
  const T = clamp(hd / Math.hypot(b.vel.x, b.vel.z), 0.2, 2.5);
  targetAt(bestT, T, tp);
  ideal.subVectors(tp, b.pos).divideScalar(T); ideal.y += 0.5 * G * T;
  b.vel.lerp(ideal, 0.45);
}
function targetAt(t, dtAhead, out) {
  out.copy(t.base);
  if (t.amp) out.x += Math.sin((t.age + dtAhead) * t.freq * Math.PI * 2 + t.ph) * t.amp;
  return out;
}
function release(b, h) {
  b.held = null;
  if (K.desk && !K.xr) b.vel.copy(h.dir).multiplyScalar(13).add(tv.set(0, 2.8, 0));
  else b.vel.copy(h.vel).multiplyScalar(1.3);
  if (b.vel.length() > 2) { assist(b); game.throws++; K.sfx.whoosh(0.06 + Math.min(0.1, b.vel.length() * 0.006)); h.haptic?.(0.3, 25); }
  else b.vel.set(0, 0, 0);
}

// ===== 得点板 =====
const hud = K.makeHud(3.6, 0.7);
hud.mesh.position.set(0, 3.9, -8); hud.mesh.lookAt(0, 1.6, 0);

const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, bonusTime: 0, hits: 0, throws: 0, longest: 0,
  gauge: 0, feverT: 0, lockT: 0, botT: 0, best: best('toss') };
const mult = () => Math.min(6, 1 + Math.floor(game.combo / 3));
function drawHud() {
  const fever = game.feverT > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: 'COMBO', value: `${game.combo}  ×${mult() * (fever ? 2 : 1)}`, color: fever ? CSS.r : CSS.j },
  ], { value: fever ? game.feverT / FEVER_T : game.gauge, color: fever ? CSS.r : CSS.j, label: fever ? 'FEVER ×2' : 'FEVER' });
}
function readyBoard() {
  K.showBoard('TOSS', [
    'トリガー（またはグリップ）で球を握り、離して投げる',
    '遠い的・真ん中・小さい的・動く的ほど高得点',
    { t: 'トリガーでスタート（60秒）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.c);
}
function startGame() {
  for (const t of targets) removeTarget(t); for (const b of balls) removeBall(b);
  targets = []; balls = []; for (const h of K.hands) h.ball = null;
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, bonusTime: 0, hits: 0, throws: 0, longest: 0, gauge: 0, feverT: 0, botT: 0.8 });
  K.hideBoard(); K.sfx.fanfare(); K.hype('GO!', CSS.c);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5;
  for (const h of K.hands) if (h.ball) { removeBall(h.ball); balls = balls.filter((b) => b !== h.ball); h.ball = null; }
  K.finish({ key: 'toss', game, title: 'TIME UP', color: CSS.c, q: Math.min(1, (game.throws ? game.hits / game.throws : 0) * 1.25) * 0.65 + Math.min(1, game.hits / 35) * 0.35,
    stat: [['命中', `${game.hits} / ${game.throws}`], ['命中率', `${game.throws ? Math.round(game.hits / game.throws * 100) : 0}%`], ['最長', `${game.longest.toFixed(1)}m`], ['最大コンボ', game.maxCombo]] });
}

const hitP = new V3();
function hitTarget(t, ring, b) {
  t.alive = false; b.hits++;
  game.hits++; game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo);
  const dist = Math.hypot(t.g.position.x - K.head.x, t.g.position.z - K.head.z);
  game.longest = Math.max(game.longest, dist);
  const zone = ring < 0.33 ? 3 : ring < 0.66 ? 2 : 1;
  const kindM = t.kind === 'small' ? 2 : t.kind === 'gold' ? 3 : t.kind === 'mover' ? 1.5 : 1;
  const fever = game.feverT > 0 ? 2 : 1;
  let pts = Math.round((40 + dist * 12) / 10) * 10 * zone * kindM * mult() * fever;
  if (b.hits >= 2) pts += 500 * b.hits;
  game.score += pts;
  const pos = t.g.position;
  K.popText(hitP.copy(pos).setY(pos.y + t.r + 0.2), '+' + pts.toLocaleString(), fever > 1 ? CSS.r : CSS.j, 1 + dist * 0.08);
  K.burst(pos, t.color, 30 + zone * 10, 3 + zone); K.ring(pos, t.color, null, t.r * 2.5);
  K.sfx.pop(Math.min(game.combo, 16), 0.14); { const at = K.snd.at(pos); if (at) { at.refDistance = 4; if (t.kind === 'gold') K.fx.metal(1.2, at); else K.fx.wood(1.1, at); } }
  if (zone === 3) { K.fx.chime(9, 0.8, null, 0.07); K.fx.chime(11, 0.8, null, 0.14); }
  for (const h of K.hands) if (h.lastThrow === b) h.haptic(0.6, 50);
  if (b.hits >= 2) K.hype(b.hits >= 3 ? 'TRIPLE!!!' : 'DOUBLE!!', CSS.r, `+${500 * b.hits}`);
  else if (t.kind === 'gold') { const s = game.bonusTime < 30 ? 5 : 0; game.time += s; game.bonusTime += s; K.hype('GOLD!', CSS.j, s ? '+5秒' : ''); // 時間の追加は合計 30 秒まで
    K.sfx.coin(4); K.confetti(pos, 60); }
  else if (dist > 11 && zone >= 2) K.hype('LONG SHOT!', CSS.c, `${dist.toFixed(1)}m`);
  else if (zone === 3) K.popText(hitP.copy(pos).setY(pos.y - t.r - 0.15), 'BULLSEYE', CSS.w, 1 + dist * 0.06);
  if (game.combo % 5 === 0) { K.sfx.up(mult()); if (game.combo % 10 === 0) K.hype(`${game.combo} COMBO!`, pick([CSS.c, CSS.a, CSS.g])); }
  if (game.feverT <= 0) {
    game.gauge = Math.min(1, game.gauge + (zone === 3 ? 0.2 : 0.12));
    if (game.gauge >= 1) {
      game.feverT = FEVER_T; game.gauge = 0;
      K.sfx.fever(); K.hype('FEVER!!', CSS.r, '8秒間 得点2倍・的が増える'); K.confetti(K.frontOf(3, 0.6), 100);
      for (let i = 0; i < 3; i++) spawnTarget();
    }
  }
  drawHud();
}

// ===== 自動プレイ =====
function botThrow() {
  const live = targets.filter((t) => t.alive && t.age > 0.3);
  if (!live.length) return;
  const t = pick(live);
  const b = newBall(null); b.pos.set(K.head.x + 0.25, K.head.y - 0.25, K.head.z - 0.3);
  const hd = Math.hypot(t.g.position.x - b.pos.x, t.g.position.z - b.pos.z);
  const T = clamp(hd / 13, 0.3, 1.4);
  targetAt(t, T, tp); tp.x += rand(-0.15, 0.15); tp.y += rand(-0.15, 0.15);
  b.vel.subVectors(tp, b.pos).divideScalar(T); b.vel.y += 0.5 * G * T;
  b.prev.copy(b.pos); balls.push(b); game.throws++;
}

// ===== ループ =====
const cabM = new THREE.Matrix4(), n = new V3(), d0 = new V3(), d1 = new V3();
function update(dt) {
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    if ((K.anyTriggerDown || (BOT && game.lockT < -2)) && game.lockT <= 0) { startGame(); return; }
  }
  const playing = game.state === 'play';
  if (playing) {
    game.time -= dt;
    if (game.feverT > 0) game.feverT = Math.max(0, game.feverT - dt);
    const want = Math.min(7, 4 + Math.floor((TIME - game.time + game.bonusTime) / 20)) + (game.feverT > 0 ? 3 : 0);
    if (targets.filter((t) => t.alive).length < want) spawnTarget();
    if (BOT) { game.botT -= dt; if (game.botT <= 0) { game.botT = 0.55; botThrow(); } }
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) endGame();
  }

  // 握る・投げる
  for (const h of K.hands) {
    if (!h.active) continue;
    if (playing && !h.ball && (h.triggerDown || h.squeezeDown)) { h.ball = newBall(h); balls.push(h.ball); K.tone(660, 0.05, 'sine', 0.06); }
    if (h.ball) {
      h.ball.pos.copy(h.pos); h.ball.prev.copy(h.pos);
      if (!h.trigger && !h.squeeze) { release(h.ball, h); h.lastThrow = h.ball; h.ball = null; }
    }
  }

  // 的
  const fever = game.feverT > 0;
  for (const t of targets) {
    t.age += dt;
    if (t.alive) {
      targetAt(t, 0, t.g.position);
      t.face.lookAt(K.head);
      const s = Math.min(1, t.age / 0.3); t.face.scale.setScalar(s < 1 ? s * (1.25 - 0.25 * s) : 1 + K.beat.pulse * 0.04);
      const fade = clamp((t.life - t.age) / 0.4, 0.001, 1); if (fade < 1) t.g.scale.setScalar(fade);
      if (t.kind !== 'gold') { if (fever) t.mats[0].color.setHSL((K.t * 0.6 + t.ph) % 1, 0.7, 0.75); else t.mats[0].color.setHex(0xffffff); }
      if (t.age > t.life) t.alive = false;
    }
  }
  targets = targets.filter((t) => { if (!t.alive) { removeTarget(t); return false; } return true; });

  // ボール
  for (const b of balls) {
    if (b.held) { b.tr.reset(b.pos); continue; }
    if (b.age === 0) b.tr.reset(b.pos); b.tr.push(b.pos); b.tr.opacity.value = clamp(0.7 - b.age * 0.3, 0, 1); b.m.rotation.x -= dt * Math.min(20, b.vel.length() * 1.5);
    b.age += dt;
    const sub = 3, h = dt / sub;
    for (let s = 0; s < sub; s++) {
      b.prev.copy(b.pos);
      b.vel.addScaledVector(GV, h); b.pos.addScaledVector(b.vel, h);
      if (playing) for (const t of targets) {
        if (!t.alive || t.age < 0.15) continue;
        n.subVectors(K.head, t.g.position).normalize();
        const s0 = d0.subVectors(b.prev, t.g.position).dot(n), s1 = d1.subVectors(b.pos, t.g.position).dot(n);
        if (s0 > 0 && s1 <= 0) {
          const k = s0 / (s0 - s1);
          hitP.copy(b.prev).lerp(b.pos, k);
          const d = hitP.distanceTo(t.g.position);
          if (d < t.r + BALL_R * 0.5) hitTarget(t, d / t.r, b);
        }
      }
      if (b.pos.y < BALL_R && b.vel.y < 0) {
        b.pos.y = BALL_R; b.vel.y *= -0.45; b.vel.x *= 0.7; b.vel.z *= 0.7;
        if (!b.landed) {
          b.landed = true; K.fx.thud(0.4, K.snd.at(b.pos));
          if (playing && b.hits === 0 && b.vel.length() > 0.5) { if (game.combo >= 3) K.popText(hitP.copy(b.pos).setY(0.4), 'MISS', '#8a93a8', 0.8); game.combo = 0; drawHud(); }
        }
      }
    }
    b.glow.material.opacity = clamp(1 - b.age / 4, 0, 1);
  }
  balls = balls.filter((b) => { if (!b.held && (b.age > 4.5 || b.pos.lengthSq() > 900)) { removeBall(b); return false; } return true; });

  spin[0].rotation.z = K.t * 0.06; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + K.t * 0.06; cabM.makeTranslation(Math.cos(a) * spin.r, Math.sin(a) * spin.r, 0); spin.cab.setMatrixAt(i, cabM); } spin.cab.instanceMatrix.needsUpdate = true;
  spin.car.rotation.y = K.t * 0.35; spin.people.forEach((im, i) => { im.position.y = Math.abs(Math.sin(K.t * 1.7 + i * 1.6)) * 0.012; });
  bulbsM.userData.u.uGlow.value = 0.8 + K.beat.pulse * 0.6;

  K.beat.on = playing;
  K.beat.bpm = fever ? 150 : 118;
  K.beat.level = fever ? 4 : Math.min(3, Math.floor(game.combo / 3));
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

drawHud();
K.bindOverlay({
  vrNote: '立って遊びます。腕を大きく振るので、まわりに 1.5m ほど空間をあけ、ストラップを手首に付けてください。',
  onStart: () => { readyBoard(); game.state = 'ready'; game.lockT = 0.3; },
  onEnd: () => { for (const t of targets) removeTarget(t); for (const b of balls) removeBall(b); targets = []; balls = []; for (const h of K.hands) h.ball = null; game.state = 'ready'; K.hideBoard(); },
});
for (const c of [COL.c, COL.a, COL.r, COL.g]) for (const m of [false, true]) K.renderer.initTexture(targetTex(c, m)); // 絵柄は先に作っておく
K.warm(new THREE.MeshStandardMaterial({ map: ballTex }));
K.start(update);
if (DEBUG) window.__g = { K, game, targets: () => targets, balls: () => balls, startGame, run: K.run };
