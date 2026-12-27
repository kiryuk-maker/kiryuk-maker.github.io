import { prepareRealism, photoDetail, photoNormal, realIceMaps } from '../kit/realism-vr.js';
await prepareRealism('home-run');
// HOME RUN：手に持ったバットで投球を打ち返す。振る速さと当たった位置で打球が変わり、柵越えでホームラン
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, canvasPlane, FONT, Model, vmat, texMat, roundBox, lathe, planarUV, instances, beamMesh, blob } from '../kit/vrkit.js?v=20261228real1';

const K = createKit({ demo: 'homerun', sound: { song: 'homerun', music: 'organ', amb: ['crowd'], reverb: [1.9, 0.14], seed: 9 }, bg: 0x1a2748, fog: [60, 190], exposure: 1.05,
  sky: { top: 0x050a1e, hor: 0x2a3a66, ground: 0x0a0f1c, exp: 0.5, sun: [0.35, 0.8, 0.45], stars: 0.8, cloud: 0.55, cloudCov: 0.5, cloudLit: 0x46557f, cloudDark: 0x141c38, city: 1.1, seed: 5.2 },
  skyOpt: { envIntensity: 0.9, panels: [[-6, 6, -5], [6, 6, -5], [-6, 6, 5], [6, 6, 5]].map((p) => ({ p, w: 4, h: 2, c: 0xeaf2ff, i: 9 })) },
  light: { hemi: [0xaec4ff, 0x2a4a30, 0.75], sun: 0xf2f6ff, int: 2.6, box: 11, at: [0, 0, -5], map: 1536 }, deskCam: [0, 1.6, 0.9], deskLook: [0, 1.3, -6] });
const { scene } = K;
const G = 9.8, BALL_R = 0.05, FENCE = 35, FENCE_H = 2.6, BAT_LEN = 0.86, BAT_R = 0.045, BALLS = 15, FEVER_N = 3;
const GV = new V3(0, -G, 0), R = new V3(1, 0, 0), F = new V3(0, 0, -1);

// ===== 球場（打席を原点に置き、開始時に頭の位置へ動かす） =====
const park = new THREE.Group(); scene.add(park);
{ // 芝：同心の刈り跡。外は暗い芝
  const M = new Model(), up = (g) => g.rotateX(-Math.PI / 2), Q4 = Math.PI / 4;
  M.add(up(new THREE.RingGeometry(0, 24, 64, 1)), { c: 0x8f9f8a });
  for (let r = 0, i = 0; r < FENCE; r += 2.5, i++) M.add(up(new THREE.RingGeometry(r, r + 2.5, 64, 1, Q4, Math.PI / 2)), { c: i % 2 ? 0xffffff : 0xa9bfa2, p: [0, 0.006, 0] });
  const g = new THREE.Mesh(planarUV(M.build(), 0.22), texMat('grass', { a: 0x1f5a2c, b: 0x4f9440, dirt: 0.06, bump: 0.8 }, 1, { vertexColors: true })); g.receiveShadow = true; park.add(g);
  const D = new Model(); D.add(up(new THREE.RingGeometry(0, 6, 48, 1, Q4 - 0.06, Math.PI / 2 + 0.12)), { p: [0, 0.011, 0] }); D.add(up(new THREE.CircleGeometry(2.3, 40)), { p: [0, 0.012, 0] });
  D.add(new THREE.SphereGeometry(6, 40, 8, 0, Math.PI * 2, 0, 0.36).translate(0, -5.6, 0), { p: [0, -0.1, -17] }); D.add(up(new THREE.RingGeometry(FENCE - 3, FENCE, 64, 1, Q4, Math.PI / 2)), { p: [0, 0.012, 0] });
  const d = new THREE.Mesh(planarUV(D.build(), 0.35), texMat('dirt', { a: 0x7a4526, b: 0xb5774a })); d.receiveShadow = true; park.add(d);
  const W = new Model(), w = { c: 0xf2f4f8, r: 0.85 }; // 白線・ベース・打席
  for (const s of [-1, 1]) {
    W.add(new THREE.BoxGeometry(0.1, 0.004, FENCE - 1), { ...w, p: [s * (FENCE / 2 + 0.2) * Math.SQRT1_2, 0.016, -(FENCE / 2 + 0.2) * Math.SQRT1_2], rot: [0, -s * Math.PI / 4, 0] });
    for (const [x0, z0, x1, z1] of [[0.42, 0.95, 0.42, -0.95], [1.62, 0.95, 1.62, -0.95], [0.42, -0.95, 1.62, -0.95], [0.42, 0.95, 1.62, 0.95]]) W.add(new THREE.BoxGeometry(Math.abs(x1 - x0) + 0.06, 0.004, Math.abs(z1 - z0) + 0.06), { ...w, p: [s * (x0 + x1) / 2, 0.016, (z0 + z1) / 2] });
    W.add(roundBox(0.38, 0.09, 0.38, 0.03, 2), { ...w, r: 0.6, p: [s * 5, 0.04, -5], rot: [0, Math.PI / 4, 0] });
    W.add(new THREE.CylinderGeometry(0.09, 0.09, 11, 10), { c: 0xffd23a, r: 0.35, m: 0.2, e: 0.25, p: [s * FENCE * Math.SQRT1_2, 5.5, -FENCE * Math.SQRT1_2] });
  }
  W.add(new THREE.CylinderGeometry(0.25, 0.27, 0.03, 5), { ...w, r: 0.5, p: [0, 0.018, 0] });
  const wm = W.mesh(); wm.castShadow = false; park.add(wm);
}
{ // 柵：ウレタンの板が並ぶ。距離表示つき
  const cv = document.createElement('canvas'); cv.width = 4096; cv.height = 192; const x = cv.getContext('2d');
  for (let i = 0; i < 32; i++) {
    const g = x.createLinearGradient(i * 128, 0, i * 128 + 128, 0); g.addColorStop(0, '#0d2c5c'); g.addColorStop(0.12, '#1c4f97'); g.addColorStop(0.88, '#17447f'); g.addColorStop(1, '#0a2144'); x.fillStyle = g; x.fillRect(i * 128, 0, 128, 192);
  }
  const sh = x.createLinearGradient(0, 0, 0, 192); sh.addColorStop(0, 'rgba(255,255,255,.16)'); sh.addColorStop(0.2, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,10,.5)'); x.fillStyle = sh; x.fillRect(0, 0, 4096, 192);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const [u, t, c, s] of [[0.5, `${FENCE}m`, '#ffd23a', 130], [0.15, `${FENCE}m`, '#ffd23a', 130], [0.85, `${FENCE}m`, '#ffd23a', 130], [0.325, 'VR あそび場', '#eef4ff', 84], [0.675, 'PRISM RALLY', '#eef4ff', 84]]) { x.font = `900 ${s}px ${FONT}`; x.fillStyle = 'rgba(0,0,0,.45)'; x.fillText(t, u * 4096 + 5, 104); x.fillStyle = c; x.fillText(t, u * 4096, 98); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1;
  const fm = new THREE.Mesh(new THREE.CylinderGeometry(FENCE, FENCE, FENCE_H, 64, 1, true, Math.PI * 0.75, Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, side: THREE.BackSide })); fm.position.y = FENCE_H / 2; park.add(fm);
  const R2 = new Model(); R2.add(new THREE.TorusGeometry(FENCE, 0.09, 8, 72, Math.PI / 2), { c: COL.j, r: 0.4, e: 0.5, rot: [-Math.PI / 2, 0, Math.PI / 4], p: [0, FENCE_H + 0.04, 0] }); park.add(R2.mesh(vmat(), false));
}
// 観客席：段々の床と、人の形。4 組に分けて跳ねる
const CROWD = 1500, crowd = [];
{
  const S = new Model(), seats = [];
  const tier = (r0, rows, a0, a1, y0) => {
    for (let i = 0; i < rows; i++) {
      const r = r0 + i * 1.15, y = y0 + i * 0.72, th = a1 - a0, n = Math.ceil(th * 22);
      S.add(new THREE.RingGeometry(r, r + 1.15, n, 1, Math.PI / 2 - a1, th).rotateX(-Math.PI / 2), { c: i % 2 ? 0x3a4668 : 0x323d5c, r: 0.9, p: [0, y, 0] });
      S.add(new THREE.CylinderGeometry(r, r, 0.72, n, 1, true, Math.PI - a1, th), { c: 0x222b45, top: 0x4d5b86, r: 0.9, p: [0, y - 0.36, 0], s: [1, 1, 1] });
      for (let a = a0 + 0.02; a < a1 - 0.02; a += 0.68 / r) seats.push([Math.sin(a) * (r + 0.55), y, -Math.cos(a) * (r + 0.55), -a]);
    }
    const R9 = r0 + rows * 1.15; S.add(new THREE.CylinderGeometry(R9, R9, 3.4, 64, 1, true, Math.PI - a1, a1 - a0), { c: 0x141b30, top: 0x2c3858, r: 0.8, p: [0, y0 + rows * 0.72 + 0.9, 0] });
  };
  tier(FENCE + 2.5, 14, -0.95, 0.95, 2.6); tier(24, 11, 1.12, Math.PI * 2 - 1.12, 1.6);
  const sm = photoDetail(S.mesh(vmat({ side: THREE.DoubleSide }), false),'concrete',.43,.55); park.add(sm);
  for (let i = seats.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [seats[i], seats[j]] = [seats[j], seats[i]]; }
  const P = new Model(), limb = (r, l) => new THREE.CylinderGeometry(r, r * 0.9, l, 4, 1, true); P.add(new THREE.CapsuleGeometry(0.2, 0.36, 1, 6), { c: 0xffffff, r: 0.85, p: [0, 0.62, 0], s: [1.1, 1, 0.8] }); P.add(new THREE.SphereGeometry(0.14, 6, 4), { c: 0xd9a883, r: 0.7, p: [0, 1.13, 0] });
  P.add(new THREE.SphereGeometry(0.152, 6, 2, 0, Math.PI * 2, 0, 1.45), { c: 0x2a2430, r: 0.8, p: [0, 1.15, -0.01] }); for (const s of [-1, 1]) P.add(limb(0.06, 0.46), { c: 0xffffff, r: 0.85, p: [s * 0.25, 0.86, 0], rot: [0, 0, -s * 0.5] });
  const pg = P.build(), pm = vmat({ matte: true }), n = Math.min(CROWD, seats.length) >> 2, pal = [0xe8eef8, 0x2f6fd0, 0xd8463c, 0xffc83a, 0x2aa86a, 0x8a94b0, 0xf08a3a, 0x7a52c8];
  for (let g = 0; g < 4; g++) { const im = instances(pg, pm, n, (o, i, c) => { const s = seats[g * n + i]; o.position.set(s[0], s[1], s[2]); o.rotation.y = s[3] + rand(-0.3, 0.3); o.scale.setScalar(rand(0.88, 1.08)); c.set(pick(pal)).multiplyScalar(rand(0.6, 1)); }, false); im.frustumCulled = false; park.add(im); crowd.push(im); }
}
{
  const D = new Model(), wl = { c: 0x17386c, top: 0x2a5ca8, r: 0.6 }, st = { c: 0x8a94b0, r: 0.4, m: 0.8 };
  for (let i = 0; i < 15; i++) { const a = Math.PI - 1.05 + i * 0.15, x = Math.sin(a) * 11.5, z = -Math.cos(a) * 11.5; D.add(roundBox(1.78, 1.2, 0.3, 0.06, 1), { ...wl, p: [x, 0.6, z], rot: [0, -a, 0] }); D.add(new THREE.CylinderGeometry(0.06, 0.06, 6.5, 8), { ...st, p: [Math.sin(a + 0.075) * 11.55, 3.2, -Math.cos(a + 0.075) * 11.55] }); }
  for (const s of [-1, 1]) { const B = (g, o) => { const q = o.p; const r = s * 0.95, c = Math.cos(r), n = Math.sin(r); D.add(g, { ...o, p: [s * 12.6 + q[0] * c + q[2] * n, q[1], 1.2 - q[0] * n + q[2] * c], rot: [0, r, 0] }); }; // ベンチ
    B(new THREE.BoxGeometry(8, 0.2, 2.4), { c: 0x1c4f97, r: 0.5, p: [0, 2.45, 0] }); B(new THREE.BoxGeometry(8, 2.3, 0.2), { c: 0x33406a, r: 0.8, p: [0, 1.2, 1.1 * 1] }); B(roundBox(7, 0.1, 0.5, 0.03, 1), { c: 0xa8744a, r: 0.6, p: [0, 0.5, 0.6] }); for (const x of [-3.8, 0, 3.8]) B(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 8), { ...st, p: [x, 1.2, -1.1] }); for (let i = 0; i < 5; i++) { B(new THREE.CapsuleGeometry(0.2, 0.4, 4, 10), { c: i % 2 ? 0xf2f4f8 : 0xe8ecf6, r: 0.85, p: [-2.8 + i * 1.4, 0.95, 0.55] }); B(new THREE.SphereGeometry(0.13, 12, 10), { c: 0xd9a883, r: 0.7, p: [-2.8 + i * 1.4, 1.45, 0.55] }); B(new THREE.SphereGeometry(0.14, 12, 6, 0, 6.3, 0, 1.5), { c: 0x1c4f97, r: 0.6, p: [-2.8 + i * 1.4, 1.48, 0.55] }); }
    D.add(new THREE.CircleGeometry(0.9, 32).rotateX(-Math.PI / 2), { c: 0xb5774a, r: 0.95, p: [s * 5.6, 0.014, 3.2] }); D.add(new THREE.RingGeometry(0.86, 0.92, 32).rotateX(-Math.PI / 2), { c: 0xf2f4f8, r: 0.9, p: [s * 5.6, 0.018, 3.2] }); }
  park.add(D.mesh(vmat({ side: THREE.DoubleSide }), false));
  // バックネット（細い網目のテクスチャ）
  const nc = document.createElement('canvas'); nc.width = nc.height = 64; const x = nc.getContext('2d'); x.strokeStyle = 'rgba(190,205,235,.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 64); x.moveTo(64, 0); x.lineTo(0, 64); x.stroke(); const nt = new THREE.CanvasTexture(nc); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.repeat.set(150, 34); nt.anisotropy = 4;
  const net = new THREE.Mesh(new THREE.CylinderGeometry(11.55, 11.55, 5.3, 48, 1, true, -1.12, 2.24), new THREE.MeshBasicMaterial({ map: nt, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })); net.position.y = 3.85; park.add(net);
}
let crowdHype = 0;
for (const a of [-0.95, -0.36, 0.36, 0.95, 2.3, -2.3]) { // 照明塔
  const back = Math.abs(a) > 1.2, d = back ? 40 : FENCE + 21, M = new Model();
  for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) M.add(new THREE.CylinderGeometry(0.1, 0.14, 25, 6), { c: 0x5a6684, r: 0.5, m: 0.7, p: [dx, 12.5, dz] });
  for (let i = 0; i < 10; i++) M.add(new THREE.BoxGeometry(0.07, 2.9, 0.07), { c: 0x4a5674, r: 0.5, m: 0.7, p: [0, 1.5 + i * 2.4, 0.7], rot: [0, 0, i % 2 ? 0.52 : -0.52] });
  M.add(roundBox(8.4, 4.2, 0.4, 0.1, 1), { c: 0x2a344e, r: 0.5, m: 0.6, p: [0, 26, 0.2] });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { M.add(new THREE.CylinderGeometry(0.55, 0.42, 0.3, 14), { c: 0x8a94ae, r: 0.3, m: 0.9, p: [-3.35 + i * 1.34, 24.7 + j * 1.3, 0.5], rot: [Math.PI / 2, 0, 0] }); M.add(new THREE.CircleGeometry(0.48, 14), { c: 0xf4f8ff, e: 5, p: [-3.35 + i * 1.34, 24.7 + j * 1.3, 0.67] }); }
  const t = M.mesh(vmat({ fog: false }), false); t.position.set(Math.sin(a) * d, 0, -Math.cos(a) * d); t.lookAt(0, 0, 0); park.add(t);
  const lamp = glowSprite(0xcfe0ff, 17); lamp.material.opacity = 0.7; lamp.position.set(Math.sin(a) * (d - 1.5), 26, -Math.cos(a) * (d - 1.5)); park.add(lamp);
  const bm = beamMesh(0xbfd4ff, 48, 3, 13, 0.09); bm.position.copy(lamp.position); bm.quaternion.setFromUnitVectors(new V3(0, -1, 0), new V3(-Math.sin(a) * (d - 8), -26, Math.cos(a) * (d - 8)).normalize()); park.add(bm); K.lowHide.push(bm);
}
// 電光掲示板
const big = canvasPlane(15, 5.6, 1024, 382); big.mesh.position.set(0, 18.2, -(FENCE + 19)); park.add(big.mesh); big.mesh.material.transparent = false; big.mesh.material.depthWrite = true;
{ const M = new Model(); M.add(roundBox(16.2, 6.8, 1.2, 0.25, 2), { c: 0x2c3756, r: 0.4, m: 0.7, p: [0, 0, -0.75] }); for (const s of [-1, 1]) M.add(new THREE.CylinderGeometry(0.4, 0.4, 14, 10), { c: 0x4a5674, r: 0.5, m: 0.6, p: [s * 5.5, -10, -1] }); for (let i = 0; i < 12; i++) M.add(new THREE.SphereGeometry(0.16, 8, 6), { c: COL.j, e: 4, p: [-7.2 + i * 1.31, 3.2, -0.05] }); big.mesh.add(M.mesh(vmat({ fog: false }), false)); }
function drawBig(a, b = '', color = '#ffd23a') {
  const { ctx: x, cv } = big; x.fillStyle = '#05080f'; x.fillRect(0, 0, cv.width, cv.height); x.textAlign = 'center'; x.textBaseline = 'middle';
  let s = 190; x.font = `900 ${s}px ${FONT}`; while (x.measureText(a).width > 960 && s > 60) { s -= 8; x.font = `900 ${s}px ${FONT}`; }
  x.shadowColor = color; x.shadowBlur = 26; x.fillStyle = color; x.fillText(a, 512, b ? 150 : 195); x.shadowBlur = 0;
  if (b) { x.font = `800 74px ${FONT}`; x.fillStyle = '#eef4ff'; x.fillText(b, 512, 305); }
  x.fillStyle = 'rgba(0,0,0,.42)'; for (let i = 0; i < 382; i += 6) x.fillRect(0, i, 1024, 2); for (let i = 0; i < 1024; i += 6) x.fillRect(i, 0, 2, 382); big.tex.needsUpdate = true;
}
drawBig('HOME RUN', 'PLAY BALL');

// ===== 投球機 =====
const MOUND = 17;
const machine = new THREE.Group(); machine.position.set(0, 0, -MOUND); park.add(machine);
const wheels = [];
{ // 車輪 2 つで球をはさんで送り出す機械
  const M = new Model(), steel = { c: 0x9aa6c4, r: 0.28, m: 0.95 }, paint = { c: 0x2463c4, r: 0.32, m: 0.35 }, dark = { c: 0x1c2233, r: 0.6, m: 0.4 };
  for (const a of [0.5, 2.6, 4.71]) { M.add(new THREE.CylinderGeometry(0.035, 0.045, 1.3, 10), { ...steel, p: [Math.cos(a) * 0.36, 0.52, Math.sin(a) * 0.36], rot: [-Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5] }); M.add(new THREE.CylinderGeometry(0.09, 0.1, 0.05, 12), { ...dark, p: [Math.cos(a) * 0.68, 0.03, Math.sin(a) * 0.68] }); }
  M.add(roundBox(0.5, 0.34, 0.62, 0.06, 3), { ...paint, p: [0, 1.06, -0.12] }); M.add(roundBox(0.3, 0.16, 0.2, 0.03, 2), { ...dark, p: [0, 1.06, -0.5] });
  for (const s of [-1, 1]) { M.add(roundBox(0.09, 1.05, 0.2, 0.03, 2), { ...paint, p: [s * 0.36, 1.5, -0.02] }); M.add(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 18), { ...dark, p: [s * 0.46, 1.45 + s * 0.31, -0.02], rot: [0, 0, Math.PI / 2] }); }
  M.add(new THREE.CylinderGeometry(0.075, 0.075, 0.9, 16, 1, true), { ...steel, p: [0, 1.62, -0.5], rot: [1.1, 0, 0] }); M.add(lathe([[0.075, 0], [0.2, 0.2], [0.22, 0.2], [0.09, 0]], 20), { ...steel, p: [0, 1.82, -0.9], rot: [-0.45, 0, 0] });
  M.add(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 36, 1, true), { ...paint, p: [0, 1.45, 0.02], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 5; i++) M.add(new THREE.SphereGeometry(0.05, 10, 8), { c: 0xf4f6fb, r: 0.6, p: [0.02 * (i % 2 ? 1 : -1), 1.95 + i * 0.07, -0.98 - i * 0.01] });
  machine.add(M.mesh(vmat({ side: THREE.DoubleSide })));
  const W = new Model(); W.add(new THREE.TorusGeometry(0.19, 0.055, 12, 30), { c: 0x22242c, r: 0.85 }); W.add(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 24), { ...steel, rot: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 6; i++) W.add(new THREE.BoxGeometry(0.03, 0.3, 0.07), { ...paint, rot: [0, 0, i * Math.PI / 6] });
  const wg = W.build(), wm = vmat(); for (const s of [-1, 1]) { const w = new THREE.Mesh(wg, wm); w.rotation.y = Math.PI / 2; w.position.set(0, 1.45 + s * 0.31, -0.02); w.castShadow = true; w.userData.s = s; machine.add(w); wheels.push(w); }
  const bl = blob(1.1, 0.5); bl.position.y = 0.36; machine.add(bl);
}
const mLight = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.035, 10, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
mLight.position.set(0, 1.45, 0.08); machine.add(mLight);
const mGlow = glowSprite(0xffffff, 1.6); mGlow.position.copy(mLight.position); machine.add(mGlow);
const pitchLabel = canvasPlane(3, 0.75, 512, 128); pitchLabel.mesh.position.set(0, 2.5, 0); machine.add(pitchLabel.mesh);
function drawPitchLabel(text, color) {
  const { ctx, cv } = pitchLabel; ctx.clearRect(0, 0, cv.width, cv.height);
  if (!text) { pitchLabel.tex.needsUpdate = true; return; }
  ctx.font = `italic 900 84px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(text, 256, 66); ctx.fillStyle = color; ctx.fillText(text, 256, 66);
  pitchLabel.tex.needsUpdate = true;
}

// 打つ場所の目安（枠）
const zoneFrame = (() => { // 四隅のかぎ形
  const M = new Model(), w = 0.25, h = 0.28, l = 0.11, t = 0.009;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { M.add(new THREE.BoxGeometry(l, t, t), { p: [sx * (w - l / 2), sy * h, 0] }); M.add(new THREE.BoxGeometry(t, l, t), { p: [sx * w, sy * (h - l / 2), 0] }); }
  return new THREE.Mesh(M.build(), new THREE.MeshBasicMaterial({ color: 0x8fb4ff, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false }));
})();
scene.add(zoneFrame);

// ===== バット =====
const bat = new THREE.Group(); scene.add(bat);
const batGeo = lathe([[0, 0], [0.026, 0.002], [0.029, 0.012], [0.024, 0.024], [0.0155, 0.036], [0.0145, 0.1], [0.015, 0.26], [0.019, 0.4], [0.026, 0.54], [0.0325, 0.66], [0.0345, 0.76], [0.0335, 0.835], [0.026, 0.855], [0.012, 0.85], [0, 0.848]], 28).rotateX(-Math.PI / 2).translate(0, 0, 0.06);
const batMat = texMat('wood', { a: 0xa8713a, b: 0xe9c48c, planks: 1, ends: false, rough: 0.3 }, [1, 1], { envMapIntensity: 1.3 });
const batMesh = new THREE.Mesh(batGeo, batMat); batMesh.castShadow = true; bat.add(batMesh);
{ // 握りのテープと焼き印の帯
  const M = new Model(); for (let i = 0; i < 18; i++) M.add(new THREE.TorusGeometry(0.0165, 0.0035, 6, 18), { c: i % 2 ? 0x1a1c26 : 0x262a38, r: 0.85, p: [0, 0, 0.015 - i * 0.0125], rot: [0, 0.12, 0] });
  for (const z of [-0.5, -0.515, -0.75]) M.add(new THREE.TorusGeometry(z < -0.7 ? 0.0347 : 0.0272, 0.0016, 6, 28), { c: 0x7a1f1f, r: 0.5, p: [0, 0, z + (z < -0.7 ? 0 : 0.02)] });
  bat.add(M.mesh());
}
const sweet = new THREE.Mesh(new THREE.CylinderGeometry(0.0365, 0.0325, 0.2, 24, 1, true).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: COL.j, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
sweet.position.z = -BAT_LEN * 0.68; bat.add(sweet);
const batGlow = glowSprite(COL.r, 0.8); batGlow.position.z = -BAT_LEN * 0.6; batGlow.visible = false; bat.add(batGlow);
let batSide = 'right';
const batA = new V3(), batB = new V3(), batA0 = new V3(), batB0 = new V3();
K.addGloves({ c1: 0xf2f4f8, c2: 0x1c4f97, accent: [COL.j, COL.j] });

// ===== 球 =====
function seamTexture() { // 硬球の縫い目
  const W = 320, H = 160, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), im = x.createImageData(W, H), N = 170, C = [];
  for (let i = 0; i < N; i++) { const t = i / N * Math.PI * 4, al = Math.PI / 2 - (Math.PI / 2 - 0.44) * Math.cos(t), be = t / 2 + 0.44 * Math.sin(2 * t); C.push([Math.sin(al) * Math.cos(be), Math.sin(al) * Math.sin(be), Math.cos(al)]); }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const ph = i / W * Math.PI * 2, th = j / H * Math.PI, p = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; let m = 9, k = 0;
    for (let n = 0; n < N; n++) { const c = C[n], d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2; if (d < m) { m = d; k = n; } }
    m = Math.sqrt(m); const s = m < 0.018 ? 0.55 : m < 0.085 && k % 3 === 0 ? 1 : 0, o = (j * W + i) * 4, n = 0.95 + Math.sin(i * 1.7) * Math.sin(j * 2.1) * 0.02;
    im.data[o] = s === 1 ? 205 : 246 * n * (s ? 0.8 : 1); im.data[o + 1] = s === 1 ? 32 : 244 * n * (s ? 0.75 : 1); im.data[o + 2] = s === 1 ? 38 : 236 * n * (s ? 0.75 : 1); im.data[o + 3] = 255;
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const ball = {
  m: new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, map: seamTexture(), roughness: 0.55, emissive: 0xffffff, emissiveIntensity: 0.12 })),
  pos: new V3(), vel: new V3(), acc: new V3(), state: 'none', hit: false, hr: false, landed: false, kind: null, peak: 0,
};
ball.m.castShadow = true; ball.glow = glowSprite(0xffffff, 0.35); ball.glow.material.opacity = 0.55; ball.m.add(ball.glow); ball.m.visible = false; scene.add(ball.m);
ball.shadow = blob(0.12, 0.6);
scene.add(ball.shadow);
const trail = K.trail(40, 0.045, 0xffffff, 0.75);
const resetTrail = () => trail.reset(ball.pos), pushTrail = () => trail.push(ball.pos);

const PITCH = {
  straight: { name: 'ストレート', color: CSS.w, hex: COL.w, T: 0.95, brk: 0 },
  fast: { name: '速球', color: CSS.bad, hex: COL.bad, T: 0.7, brk: 0 },
  curve: { name: 'カーブ', color: CSS.c, hex: COL.c, T: 1.05, brk: 7 },
  slow: { name: 'スロー', color: CSS.g, hex: COL.g, T: 1.4, brk: 0 },
  gold: { name: '金の球 ×3', color: CSS.j, hex: COL.j, T: 0.9, brk: 0 },
};

// ===== 得点板 =====
const hud = K.makeHud(3.4, 0.7);
const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, left: BALLS, hr: 0, hrRow: 0, hits: 0, far: 0, fastest: 0,
  gauge: 0, fever: 0, phase: 'idle', phaseT: 0, lockT: 0, slowT: 0, home: new V3(), zone: new V3(), cross: new V3(), best: best('homerun'), n: 0, botLag: 0 };
const mult = () => Math.min(5, 1 + Math.floor(game.combo / 2));
function drawHud(live = '') {
  const fv = game.fever > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: '残り', value: `${game.left}球`, color: game.left <= 3 ? CSS.bad : '#ffffff' },
    { label: 'HR', value: String(game.hr), color: CSS.j },
    { label: live ? '飛距離' : 'COMBO', value: live || `${game.combo}  ×${mult() * (fv ? 2 : 1)}`, color: live ? CSS.c : fv ? CSS.r : CSS.a },
  ], { value: fv ? game.fever / FEVER_N : game.gauge, color: fv ? CSS.r : CSS.j, label: fv ? `FEVER 残り${game.fever}球 ×2` : 'FEVER' });
}
function readyBoard() {
  K.showBoard('HOME RUN', [
    'バットで投球を打ち返す。速く振るほど遠くへ飛ぶ',
    `${FENCE}m の柵を越えればホームラン（1 球追加）`,
    { t: 'トリガーでスタート（引いた手でバットを持つ）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.g);
}
function layout() {
  game.home.set(K.head.x, 0, K.head.z);
  park.position.copy(game.home);
  const H = clamp(K.head.y, 1.0, 2.0);
  game.zone.copy(game.home).addScaledVector(F, 0.62).setY(H - 0.6);
  zoneFrame.position.copy(game.zone);
  hud.mesh.position.copy(game.home).add(new V3(-2.4, 2.9, -7)); hud.mesh.lookAt(game.home.x, 1.6, game.home.z);
}
function startGame(side) {
  if (side) batSide = side;
  layout(); game.fresh = true; swing.t = -1;
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, left: BALLS, hr: 0, hrRow: 0, hits: 0, far: 0, fastest: 0, gauge: 0, fever: 0, phase: 'wait', phaseT: 1.2, slowT: 0, n: 0 });
  ball.state = 'none'; ball.m.visible = false;
  drawBig('PLAY BALL!'); K.hideBoard(); K.sfx.fanfare(); K.hype('PLAY BALL!', CSS.g, '', 1.2, 5);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5; game.phase = 'idle';
  K.finish({ key: 'homerun', game, title: 'GAME SET', color: CSS.g, q: game.hits / Math.max(1, game.n) * 0.5 + Math.min(1, game.hr / 5) * 0.5,
    stat: [['ホームラン', `${game.hr}本`], ['ヒット', `${game.hits} / ${game.n}`], ['最長', `${game.far.toFixed(1)}m`], ['最速', `${Math.round(game.fastest)}km/h`]] });
}

// ===== 投球 =====
const tmp = new V3(), tmp2 = new V3();
function choosePitch() {
  const k = game.n, r = Math.random();
  if (game.fever > 0) return pick(['straight', 'curve', 'slow', 'gold']);
  if (r < 0.1) return 'gold';
  if (k < 2) return 'straight';
  if (r < 0.35) return 'straight';
  if (r < 0.55) return 'fast';
  if (r < 0.8) return 'curve';
  return 'slow';
}
function windup() {
  game.phase = 'windup'; game.phaseT = 0.9;
  ball.kind = choosePitch();
  const P = PITCH[ball.kind];
  mLight.material.color.setHex(P.hex); mGlow.material.color.setHex(P.hex);
  drawPitchLabel(P.name, P.color); drawBig(P.name, `${Math.round(17 / P.T * 3.6)}km/h`, P.color);
  K.tone(440, 0.08, 'square', 0.05); K.tone(660, 0.08, 'square', 0.05, 0.3); K.tone(880, 0.12, 'square', 0.06, 0.6);
}
function pitch() {
  const P = PITCH[ball.kind];
  game.phase = 'flight'; game.n++;
  ball.pos.copy(game.home).addScaledVector(F, MOUND - 0.6).setY(1.45);
  game.cross.copy(game.zone).add(tmp.set(rand(-0.16, 0.16), rand(-0.12, 0.14), 0));
  const T = P.T * (game.n > 8 ? 0.92 : 1);
  ball.acc.set(P.brk ? pick([-1, 1]) * P.brk : 0, 0, 0);
  // 曲がり（横向きの一定加速度）と重力を含めて、目安の枠を通る初速を出す
  ball.vel.subVectors(game.cross, ball.pos).addScaledVector(ball.acc, -0.5 * T * T).addScaledVector(GV, -0.5 * T * T).divideScalar(T);
  ball.state = 'pitch'; ball.hit = ball.hr = ball.landed = false; ball.peak = 0; ball.fenceHit = false;
  ball.m.visible = true; ball.m.material.color.setHex(game.fever > 0 ? 0xffffff : P.hex === COL.w ? 0xffffff : P.hex);
  ball.glow.material.color.setHex(P.hex); trail.color.setHex(P.hex); ball.m.material.emissive.setHex(P.hex);
  resetTrail(); { const at = K.snd.at(ball.pos); if (at) { at.refDistance = 7; K.fx.thud(0.8, at); K.fx.swish(0.8, at); } }
  drawPitchLabel('', '');
}

// ===== 打つ =====
const closest = new V3(), cv = new V3(), nrm = new V3(), seg = new V3(), cA = new V3(), cB = new V3(), cP = new V3(), cP0 = new V3();
function closestOnSeg(a, b, p, out) {
  seg.subVectors(b, a); const L2 = seg.lengthSq();
  const u = L2 > 0 ? clamp(tmp2.subVectors(p, a).dot(seg) / L2, 0, 1) : 0;
  out.copy(a).addScaledVector(seg, u); return u;
}
function contact(u, k, dt) {
  // 当たった位置のバットの速さ（前のフレームと今のフレームの同じ位置の差）
  cP.copy(cA).lerp(cB, u);
  cP0.copy(batA0).lerp(batB0, u);
  const batV = tmp.copy(batA).lerp(batB, u).sub(cP0).divideScalar(Math.max(dt, 1e-3));
  nrm.subVectors(ball.pos, cP); if (nrm.lengthSq() < 1e-8) nrm.copy(F); nrm.normalize();
  const vrel = cv.subVectors(ball.vel, batV), vn = vrel.dot(nrm);
  if (vn >= 0) return false;
  const sweetHit = u > 0.55 && u < 0.84;
  const e = sweetHit ? 0.62 : 0.45;
  ball.vel.addScaledVector(nrm, -(1 + e) * vn);
  // 打球の補助：少し打ち上げ、振り遅れ・早すぎで横へそれた打球を中へ寄せる（横の角度を約半分にする）
  const hor = Math.hypot(ball.vel.x, ball.vel.z), spd = ball.vel.length() * (game.fever > 0 ? 1.12 : 1);
  const ang = clamp(Math.atan2(ball.vel.y, hor) * 0.8 + 0.32, -0.1, 1.05);
  let az = Math.atan2(ball.vel.x, -ball.vel.z); if (Math.abs(az) < 1.9) az *= 0.52;
  ball.vel.set(Math.sin(az) * Math.cos(ang) * spd, Math.sin(ang) * spd, -Math.cos(az) * Math.cos(ang) * spd);
  ball.pos.copy(cP).addScaledVector(nrm, BALL_R + batRadius() + 0.005);
  ball.state = 'hit'; ball.hit = true; ball.sweet = sweetHit;
  if (DEBUG) ball.exit = { v: ball.vel.clone(), n: nrm.clone(), batV: batV.clone(), u, by: ball.pos.y, ay: cP.y, sy: swing.y, A: batA.clone(), B: batB.clone() };
  const kmh = spd * 3.6; game.fastest = Math.max(game.fastest, kmh); ball.kmh = kmh;
  const H = K.hand(batSide); H.haptic(sweetHit ? 1 : 0.6, sweetHit ? 90 : 50);
  K.fx.wood(sweetHit ? 1.5 : 0.9); if (sweetHit) K.snd.duck(0.35, 0.5);
  K.burst(ball.pos, sweetHit ? COL.j : COL.w, sweetHit ? 26 : 12, 2.2, 0.5, 0.8);
  K.popText(tmp.copy(game.zone).addScaledVector(F, 1.6).setY(game.zone.y + 0.9), `${Math.round(kmh)}km/h`, sweetHit ? CSS.j : CSS.w, 1.1);
  if (spd > 24) { game.slowT = 0.4; K.ring(ball.pos, COL.j, null, 0.7, 0.4); }
  game.phase = 'hit'; game.phaseT = 6;
  return true;
}
const batRadius = () => BAT_R + (game.fever > 0 ? 0.03 : 0);
function stepBall(h, dt, batSub) {
  for (let s = 1; s <= batSub; s++) {
    ball.vel.addScaledVector(GV, h).addScaledVector(ball.acc, h);
    ball.pos.addScaledVector(ball.vel, h);
    if (ball.state === 'pitch') {
      const k = s / batSub;
      cA.copy(batA0).lerp(batA, k); cB.copy(batB0).lerp(batB, k);
      const u = closestOnSeg(cA, cB, ball.pos, closest);
      if (closest.distanceTo(ball.pos) < BALL_R + batRadius() && contact(u, k, dt)) ball.acc.set(0, 0, 0);
    }
  }
}

function judge() {
  // 打った球が地面に落ちた／柵に当たった／柵を越えて落ちた
  const dx = ball.pos.x - game.home.x, dz = ball.pos.z - game.home.z, dist = Math.hypot(dx, dz);
  const ang = Math.atan2(dx, -dz), fair = dz < 0 && Math.abs(ang) < Math.PI / 4 + 0.01;
  const P = PITCH[ball.kind];
  const gm = ball.kind === 'gold' ? 3 : 1, fv = game.fever > 0 ? 2 : 1;
  const at = tmp.copy(ball.pos).setY(Math.max(1.2, ball.pos.y + 1));
  const sc = 1 + dist * 0.12;
  if (!fair) {
    K.popText(at, 'FOUL', '#8a93a8', sc); K.sfx.soft(); game.hrRow = 0;
    return;
  }
  game.hits++; game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo); game.far = Math.max(game.far, dist);
  let pts = Math.round(dist) * 10;
  if (ball.hr) {
    game.hr++; game.hrRow++; game.left++;
    pts = 1000 + Math.round(dist) * 30 + (game.hrRow >= 2 ? 1000 * (game.hrRow - 1) : 0);
  } else game.hrRow = 0;
  pts *= mult() * gm * fv;
  game.score += pts;
  K.popText(at, `${dist.toFixed(1)}m  +${pts.toLocaleString()}`, ball.hr ? CSS.j : P.color === CSS.w ? CSS.c : P.color, sc);
  K.ring(tmp.copy(ball.pos).setY(0.05), ball.hr ? COL.j : COL.c, new V3(0, 1, 0), 1.5 + dist * 0.06, 0.7);
  K.burst(ball.pos, ball.hr ? COL.j : COL.c, 30, 4, 1, 1 + dist * 0.04);
  if (!ball.hr) {
    K.sfx.pop(Math.min(game.combo, 14), 0.16); if (dist > 12) K.fx.cheer(dist > 25 ? 0.9 : 0.5, 1.6);
    const kind = dist > 25 ? 'ロングヒット!' : dist > 12 ? 'ヒット!' : '';
    if (kind) K.hype(kind, CSS.c, `${dist.toFixed(1)}m`, 1, 5);
  }
  if (game.combo % 3 === 0) K.sfx.up(mult());
  if (game.fever <= 0) {
    game.gauge = Math.min(1, game.gauge + (ball.hr ? 0.45 : 0.18) + (ball.sweet ? 0.1 : 0));
    if (game.gauge >= 1) {
      game.gauge = 0; game.fever = FEVER_N + 1;
      setTimeout(() => { K.sfx.fever(); K.hype('FEVER!!', CSS.r, `${FEVER_N}球の間 得点2倍・バットが太くなる`, 1.4, 5); }, K.forceDt ? 0 : 900);
    }
  }
}
function homeRun() {
  ball.hr = true;
  const H = K.hand(batSide); H.haptic(1, 200);
  K.sfx.fanfare(); K.fx.cheer(1.6, 4);
  const row = game.hrRow + 1;
  K.hype(row >= 2 ? `${row}連発!!` : 'HOME RUN!!', CSS.j, row >= 2 ? `+${1000 * (row - 1)}  1球追加` : '1球追加', 1.8, 5);
  crowdHype = 3; drawBig(row >= 2 ? `${row}連発!!` : 'HOME RUN!!', `${Math.round(ball.kmh)}km/h`);
  for (let i = 0; i < 5; i++) {
    const p = tmp.copy(game.home).add(new V3(rand(-25, 25), rand(14, 24), -rand(30, 45)));
    K.confetti(p, 70);
  }
}

// ===== 自動プレイ／PC：決まった弧でバットを振る =====
const swing = { t: -1, y: 0 };
const pivot = new V3(), dirv = new V3();
const SWING_T = 0.2, SWING_A = Math.PI + 0.6, CONTACT_T = (Math.PI / 2) / SWING_A * SWING_T;
function deskBat(h) {
  if (h.side !== batSide) return false;
  pivot.copy(game.zone).addScaledVector(R, 0.7).setY(swing.y);
  let beta;
  if (swing.t >= 0) { beta = Math.min(1, swing.t / SWING_T) * SWING_A; }
  else beta = -0.35;
  dirv.copy(F).multiplyScalar(-Math.cos(beta)).addScaledVector(R, -Math.sin(beta));
  dirv.y = swing.t >= 0 ? 0 : 0.6; dirv.normalize();
  h.pos.copy(pivot).addScaledVector(dirv, 0.22); h.dir.copy(dirv); h.rayPos.copy(h.pos);
  h.q.setFromUnitVectors(F, h.dir);
  h.trigger = K.mouseDown;
  return true;
}
K.deskDrive = (h, dt) => {
  if (game.state !== 'play') return false;
  if (h.side !== batSide) return false;
  if (swing.t >= 0) { swing.t += dt; if (swing.t > SWING_T + 0.25) swing.t = -1; }
  else swing.y = game.zone.y + (BOT ? 0 : clamp(K.mouse.y, -1, 1) * 0.35);
  return deskBat(h);
};

// ===== ループ =====
function update(rdt) {
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= rdt;
    const h = K.hands.find((x) => x.active && (x.triggerDown || x.squeezeDown));
    if ((h || (BOT && game.lockT < -2)) && game.lockT <= 0) { startGame(h && K.xr ? h.side : 'right'); return; }
  }
  if (game.slowT > 0) game.slowT -= rdt;
  const dt = rdt * (game.slowT > 0 ? 0.3 : 1);
  const playing = game.state === 'play';

  // バットの位置（前フレームを覚えておき、間を補間して当たりを見る）
  batA0.copy(batA); batB0.copy(batB);
  const H = K.hand(batSide);
  if (K.xr) for (const h of K.hands) if (h.active && h.side !== batSide && h.triggerDown && game.phase !== 'flight') { batSide = h.side; }
  bat.visible = H.active; for (const h of K.hands) h.fist = h === H || h.trigger;
  bat.position.copy(H.pos); bat.quaternion.setFromUnitVectors(F, H.dir);
  batA.copy(H.pos); batB.copy(H.pos).addScaledVector(H.dir, BAT_LEN - 0.06);
  if (game.state === 'ready' || game.fresh) { batA0.copy(batA); batB0.copy(batB); game.fresh = false; }
  batGlow.visible = game.fever > 0; bat.scale.set(game.fever > 0 ? 1.7 : 1, game.fever > 0 ? 1.7 : 1, 1);
  const tipSpeed = batB.distanceTo(batB0) / Math.max(rdt, 1e-3);
  if (tipSpeed > 9 && (K.t - (game.lastWhoosh || 0)) > 0.35) { game.lastWhoosh = K.t; K.sfx.whoosh(0.05 + Math.min(0.08, tipSpeed * 0.004)); }

  if (playing) {
    if (K.desk && !K.xr && (K.mouseDown || K.keys.has('Space')) && swing.t < 0 && !BOT && game.phase === 'flight') swing.t = 0;
    game.phaseT -= dt;
    if (game.phase === 'wait' && game.phaseT <= 0) {
      if (game.left <= 0) { endGame(); return; }
      windup();
    } else if (game.phase === 'windup') {
      const k = 1 - game.phaseT / 0.9; mLight.scale.setScalar(1 + Math.sin(k * Math.PI * 6) * 0.15 * k);
      if (game.phaseT <= 0) { mLight.scale.setScalar(1); game.left--; if (game.fever > 0) game.fever--; pitch(); drawHud(); }
    }
    if (BOT && game.phase === 'flight' && swing.t < 0 && ball.vel.z > 0) {
      const tc = (game.zone.z - ball.pos.z) / ball.vel.z;
      if (tc < CONTACT_T + dt * 0.5 + game.botLag) {
        swing.t = 0;
        const tt = Math.max(tc, CONTACT_T);
        swing.y = ball.pos.y + ball.vel.y * tt - 0.5 * G * tt * tt + rand(-0.035, 0.035);
        game.botLag = rand(-0.015, 0.015);
      }
    }
  }

  if (ball.state === 'pitch' || ball.state === 'hit') {
    const sub = 8;
    stepBall(dt / sub, rdt, sub);
    pushTrail();
    ball.peak = Math.max(ball.peak, ball.pos.y);
    ball.shadow.position.set(ball.pos.x, 0.03, ball.pos.z); ball.shadow.visible = true;
    if (ball.state === 'pitch' && ball.pos.z > game.home.z + 1.2) {
      ball.state = 'done'; game.combo = 0; game.hrRow = 0;
      K.popText(tmp.copy(game.zone).addScaledVector(F, 1.5).setY(game.zone.y + 0.8), 'STRIKE', CSS.bad, 1.2); K.sfx.bad();
      game.phase = 'wait'; game.phaseT = 1.1; drawHud();
    }
    if (ball.state === 'hit') {
      const dx = ball.pos.x - game.home.x, dz = ball.pos.z - game.home.z, r = Math.hypot(dx, dz);
      const fairDir = dz < 0 && Math.abs(Math.atan2(dx, -dz)) < Math.PI / 4 + 0.01;
      if (!ball.hr && !ball.fenceHit && fairDir && r >= FENCE) {
        if (ball.pos.y > FENCE_H) homeRun();
        else { ball.fenceHit = true; const k = -1.6 * (ball.vel.x * dx + ball.vel.z * dz) / (r * r); ball.vel.x += k * dx; ball.vel.z += k * dz; K.fx.thud(1.2, K.snd.at(ball.pos)); }
      }
      if (game.state === 'play' && game.phase === 'hit') drawHud(`${r.toFixed(1)}m`);
      if (ball.pos.y <= BALL_R && ball.vel.y < 0) {
        if (!ball.landed) { ball.landed = true; if (game.state === 'play') { judge(); game.phase = 'wait'; game.phaseT = ball.hr ? 2.2 : 1.3; drawHud(); } }
        ball.pos.y = BALL_R; ball.vel.y *= -0.35; ball.vel.x *= 0.6; ball.vel.z *= 0.6;
        if (Math.abs(ball.vel.y) < 0.5) ball.state = 'done';
      }
      if (game.phase === 'hit' && game.phaseT <= 0) { ball.state = 'done'; game.phase = 'wait'; game.phaseT = 0.8; }
    }
  } else { ball.shadow.visible = false; }
  if (ball.state === 'done' && game.phase === 'wait' && game.phaseT < 0.4) ball.m.visible = false;

  // 枠の光（球が近づくと明るく）
  const near = ball.state === 'pitch' ? clamp(1 - Math.abs(ball.pos.z - game.zone.z) / 6, 0, 1) : 0;
  zoneFrame.material.opacity = 0.2 + near * 0.6;
  zoneFrame.material.color.setHex(game.fever > 0 ? COL.r : 0x8fb4ff);

  // 観客：ふだんは少し揺れ、ホームランと FEVER で跳ねる
  crowdHype = Math.max(0, crowdHype - rdt);
  const ch = crowdHype > 0 ? 1 : game.fever > 0 ? 0.55 : 0.06;
  crowd.forEach((im, i) => { im.position.y = Math.abs(Math.sin(K.t * (5.5 + i * 0.6) + i * 1.9)) * 0.42 * ch; });
  for (const w of wheels) w.rotation.z += w.userData.s * rdt * (game.phase === 'windup' ? 34 : 9);
  if (ball.m.visible) { ball.m.rotation.x += dt * (ball.state === 'hit' ? 22 : -16); ball.m.rotation.y += dt * 5; }

  K.beat.on = playing;
  K.beat.bpm = game.fever > 0 ? 140 : 104;
  K.beat.level = game.fever > 0 ? 4 : Math.min(3, game.combo);
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(37, (game.score - game.shown) * rdt * 5));
  else game.shown = game.score;
  if (playing && game.phase !== 'hit' && Math.round(K.t * 60) % 6 === 0) drawHud();
}

layout(); drawHud();
K.bindOverlay({
  vrNote: '立って遊びます。バットを振るので、まわりに 2m ほど空間をあけ、ストラップを手首に付けてください。',
  onStart: () => { layout(); readyBoard(); game.state = 'ready'; game.lockT = 0.3; game.fresh = true; },
  onEnd: () => { game.state = 'ready'; game.phase = 'idle'; ball.state = 'none'; ball.m.visible = false; K.hideBoard(); },
});
K.start(update);
if (DEBUG) window.__g = { K, game, ball, run: K.run, startGame };
