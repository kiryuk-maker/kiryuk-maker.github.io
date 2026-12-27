// EGG CATCH：まわりにゆっくり落ちてくる卵を手で受け止める。卵と一緒に手を下げると SOFT（2倍）、勢いよく当てると割れる
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, Model, vmat, texMat, roundBox, lathe, planarUV, instances, rnd, treeGeo, tuftGeo, lumpy, blob, cowGeo, waterMat } from '../kit/vrkit.js?v=20261227h';
import { HD_HAY } from '../kit/hd-vr-hay.js';

const K = createKit({ demo: 'egg', sound: { song: 'egg', music: 'farm', amb: ['wind', 'birds'], reverb: [0.6, 0.06], seed: 21 }, bg: 0xcfe4ee, fog: [30, 130], exposure: 1.0,
  sky: { top: 0x2f78cc, hor: 0xcfe6f0, ground: 0x7f9a58, exp: 0.6, sun: [-0.5, 0.75, -0.35], sunCol: 0xfff2d0, glow: 0.35, glowP: 10, disc: 1, discSize: 0.03, cloud: 1, cloudCov: 0.5, cloudScale: 0.55, cloudLit: 0xffffff, cloudDark: 0xa8bcd4, ridge: [0.2, 0.12, 0.06], ridgeCol: [0xa4c2d0, 0x8cba8c, 0x7ab04e], trees: 0.015, seed: 6.1 },
  skyOpt: { envIntensity: 0.9 },
  light: { hemi: [0xe0f0ff, 0xc8c090, 1.35], sun: 0xfff0d0, int: 2.9, dir: [-0.5, 0.85, 0.3], box: 8, at: [0, 0, -1.5], map: 1536 }, deskCam: [0, 1.6, 0.35], deskLook: [0, 0.9, -1.2] });
const { scene } = K;
const TIME = 60, FEVER_T = 8, CATCH_R = 0.15, SOFT_V = 2.0, CRACK_V = 4.6;

// ===== 景色 =====
const loft = new THREE.Group(); scene.add(loft); // 頭上の止まり木（開始時に立ち位置へ合わせる）
const hens = [], cows = [], ducks = []; let mill = null;
const henGeo = (body, top) => {
  const M = new Model(), B = { c: body, top, r: 0.9 };
  M.add(lumpy(new THREE.SphereGeometry(0.2, 24, 18), 0.08, 9, 3), { ...B, s: [0.82, 0.85, 1.15], p: [0, 0.18, 0] }); M.add(lathe([[0.11, 0], [0.085, 0.1], [0.07, 0.18], [0.062, 0.24], [0.035, 0.29], [0, 0.3]], 20), { ...B, p: [0, 0.24, 0.13], rot: [0.25, 0, 0] });
  for (let i = 0; i < 5; i++) M.add(new THREE.SphereGeometry(0.06, 10, 8), { ...B, s: [0.35, 1.5, 0.8], p: [(i - 2) * 0.035, 0.33 - Math.abs(i - 2) * 0.015, -0.24], rot: [-0.7, 0, (i - 2) * -0.18] });
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) M.add(new THREE.SphereGeometry(0.1, 14, 10), { c: body, top: body, r: 0.9, s: [0.2, 0.6 - i * 0.08, 1.0 - i * 0.12], p: [s * (0.158 + i * 0.008), 0.2 - i * 0.035, -0.02 - i * 0.03], rot: [0.2, 0, 0], jit: 0.06 }); M.add(new THREE.SphereGeometry(0.0125, 12, 10), { c: 0x0a0a0c, r: 0.08, p: [s * 0.052, 0.475, 0.225] }); M.add(new THREE.SphereGeometry(0.02, 10, 8), { c: 0xd83a30, r: 0.5, s: [0.6, 1.3, 0.8], p: [s * 0.018, 0.4, 0.268] }); M.add(new THREE.CylinderGeometry(0.009, 0.009, 0.1, 6), { c: 0xf0a030, r: 0.6, p: [s * 0.06, -0.02, 0.02] }); }
  M.add(new THREE.ConeGeometry(0.023, 0.065, 10), { c: 0xf2a52c, r: 0.4, p: [0, 0.455, 0.297], rot: [1.65, 0, 0] }); for (let i = 0; i < 4; i++) M.add(new THREE.SphereGeometry(0.027, 10, 8), { c: 0xe03a30, r: 0.5, s: [0.45, 1.1, 0.9], p: [0, 0.548 - i * 0.008 + (i === 1 ? 0.012 : 0), 0.22 - i * 0.032] });
  return M.build();
};
{
  const R = rnd(9), up = (g) => g.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(planarUV(up(new THREE.CircleGeometry(70, 64)), 0.22), texMat('grass', { a: 0x5c8f34, b: 0xb2d468, dirt: 0.25 })); ground.receiveShadow = true; scene.add(ground);
  const yard = new THREE.Mesh(planarUV(lumpy(up(new THREE.CircleGeometry(2.6, 60)), 0.14, 1.2, 4), 0.4), texMat('dirt', { a: 0xa07a48, b: 0xdcb878 })); yard.geometry.computeVertexNormals(); yard.position.y = 0.006; yard.receiveShadow = true; scene.add(yard);
  const straw = new Model(); for (let i = 0; i < 260; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 1.5; straw.add(new THREE.BoxGeometry(0.11 + R() * 0.1, 0.004, 0.006), { c: [0xe8c868, 0xd4ae50, 0xf2dc90][i % 3], r: 0.8, p: [Math.cos(a) * r, 0.013 + R() * 0.01, Math.sin(a) * r], rot: [0, R() * 6, (R() - 0.5) * 0.15] }); } scene.add(straw.mesh());
  // 止まり木：輪の梁＋巣＋にわとり
  const W = new Model(), w = { c: 0x7a4e2c, r: 0.85, jit: 0.08 };
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; W.add(roundBox(0.8, 0.13, 0.15, 0.03, 2), { ...w, p: [Math.sin(a) * 1.22, 5.72, Math.cos(a) * 1.22], rot: [0, a, 0] }); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.2832 + 0.785, x = Math.sin(a), z = Math.cos(a); W.add(new THREE.CylinderGeometry(0.08, 0.11, 6.6, 12), { c: 0x6a4224, top: 0x8f5f38, r: 0.9, p: [x * 2.35, 3.3, z * 2.35], jit: 0.06 }); W.add(roundBox(0.13, 0.13, 1.4, 0.03, 2), { ...w, p: [x * 1.75, 5.72, z * 1.75], rot: [0, a, 0] }); W.add(roundBox(0.09, 0.09, 1.1, 0.02, 2), { ...w, p: [x * 2.0, 5.3, z * 2.0], rot: [-0.8, a, 0] }); }
  W.add(new THREE.ConeGeometry(3.3, 1.7, 8, 1, true), { c: 0xb44a2e, top: 0xe07a4c, r: 0.85, p: [0, 7.45, 0], rot: [0, 0.39, 0], flat: true }); W.add(new THREE.SphereGeometry(0.14, 14, 10), { c: 0xffd23a, r: 0.25, m: 1, p: [0, 8.35, 0] });
  const wm = W.mesh(vmat({ side: THREE.DoubleSide })); loft.add(wm);
  const hg = [henGeo(0xe8e2d6, 0xffffff), henGeo(0xa4562a, 0xd88a4c), henGeo(0x3a3438, 0x6a6470)], hm = vmat(), nest = new Model();
  for (let i = 0; i < 70; i++) { const a = R() * 6.28; nest.add(new THREE.TorusGeometry(0.2 + R() * 0.04, 0.008, 4, 10, 1.4), { c: pick([0xc89a4c, 0xa87a38, 0xe0bc6c]), r: 0.9, rot: [Math.PI / 2 + (R() - 0.5) * 0.4, 0, a], p: [0, R() * 0.09, 0] }); } const ng = nest.build();
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, n = new THREE.Mesh(ng, hm), h = new THREE.Mesh(hg[i % 3], hm); n.position.set(Math.sin(a) * 0.98, 5.79, Math.cos(a) * 0.98); h.position.copy(n.position).setY(5.86); h.rotation.y = a + Math.PI; h.castShadow = true; h.userData = { y: 5.86, t: 0 }; loft.add(n, h); hens.push(h); }
  // 農場：柵・納屋・風車・干し草・木・ひまわり
  const P = new Model(), pw = { c: 0xf4f0e6, r: 0.8, jit: 0.04 }; for (let i = 0; i < 44; i++) { const a = i / 44 * 6.2832, r = 9; P.add(roundBox(0.13, 1.15, 0.1, 0.03, 1), { ...pw, p: [Math.sin(a) * r, 0.55, Math.cos(a) * r], rot: [0, a, 0] }); for (const y of [0.45, 0.85]) P.add(roundBox(1.32, 0.1, 0.045, 0.015, 1), { ...pw, p: [Math.sin(a + 0.0714) * r, y, Math.cos(a + 0.0714) * r], rot: [0, a + 0.0714, 0] }); } scene.add(P.mesh());
  const B = new Model(), red = { c: 0x9c2f24, top: 0xc24a38, r: 0.85 }, wh = { c: 0xf6f2ea, r: 0.75 }; B.add(new THREE.BoxGeometry(7, 4.2, 9), { ...red, p: [0, 2.1, 0] });
  const sh = new THREE.Shape(); sh.moveTo(-3.5, 0); sh.lineTo(-2.6, 1.8); sh.lineTo(0, 2.9); sh.lineTo(2.6, 1.8); sh.lineTo(3.5, 0); sh.closePath(); B.add(new THREE.ExtrudeGeometry(sh, { depth: 9, bevelEnabled: false }), { ...red, p: [0, 4.2, -4.5] });
  for (const s of [-1, 1]) { B.add(new THREE.BoxGeometry(2.25, 0.16, 9.7), { c: 0x4c5260, r: 0.6, m: 0.2, p: [s * 3.15, 5.1, 0], rot: [0, 0, -s * 1.107] }); B.add(new THREE.BoxGeometry(3.0, 0.16, 9.7), { c: 0x5a6070, r: 0.6, m: 0.2, p: [s * 1.36, 6.62, 0], rot: [0, 0, -s * 0.4] }); B.add(new THREE.BoxGeometry(0.16, 4.2, 0.1), { ...wh, p: [s * 3.45, 2.1, 4.52] }); B.add(new THREE.BoxGeometry(1.6, 3, 0.1), { c: 0x7c241b, r: 0.85, p: [s * 0.84, 1.5, 4.53] }); for (const r of [1, -1]) B.add(new THREE.BoxGeometry(0.12, 3.3, 0.06), { ...wh, p: [s * 0.84, 1.5, 4.61], rot: [0, 0, r * 0.47] }); for (const x of [0.06, 1.62]) B.add(new THREE.BoxGeometry(0.12, 3.05, 0.08), { ...wh, p: [s * x, 1.5, 4.62] }); B.add(new THREE.BoxGeometry(1.6, 0.12, 0.08), { ...wh, p: [s * 0.84, 2.98, 4.62] }); }
  B.add(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 24), { ...wh, rot: [Math.PI / 2, 0, 0], p: [0, 5.3, 4.52] }); B.add(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 24), { c: 0x2a1a14, rot: [Math.PI / 2, 0, 0], p: [0, 5.3, 4.54] });
  B.add(new THREE.CylinderGeometry(1.5, 1.5, 8, 28), { c: 0xb4bcc8, r: 0.4, m: 0.5, p: [5.6, 4, -1] }); B.add(new THREE.SphereGeometry(1.5, 28, 10, 0, 6.2832, 0, Math.PI / 2), { c: 0xd8dee8, r: 0.3, m: 0.6, p: [5.6, 8, -1] }); for (let i = 0; i < 7; i++) B.add(new THREE.TorusGeometry(1.51, 0.04, 6, 32), { c: 0x8e98a8, r: 0.4, m: 0.6, rot: [Math.PI / 2, 0, 0], p: [5.6, 0.9 + i * 1.1, -1] });
  const barn = B.mesh(); barn.position.set(-11, 0, -21); barn.rotation.y = 0.45; scene.add(barn);
  const T = new Model(); T.add(lathe([[1.5, 0], [1.2, 3], [0.95, 6], [0.9, 6.4], [1.1, 6.45], [0.7, 7.3], [0, 7.8]], 12), { c: 0xe8dcc4, top: 0xfaf4e6, r: 0.9, flat: true }); T.add(new THREE.BoxGeometry(0.7, 1.4, 0.2), { c: 0x7a4a28, r: 0.85, p: [0, 0.7, 1.42] }); T.add(new THREE.BoxGeometry(0.5, 0.6, 0.2), { c: 0x3a5a78, r: 0.2, p: [0, 4, 1.1] }); const tw = T.mesh(); tw.position.set(13, 0, -24); tw.rotation.y = -0.45; scene.add(tw);
  const V = new Model(); V.add(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 14), { c: 0x6a4224, r: 0.8, rot: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, q = [0, 0, a]; V.add(new THREE.BoxGeometry(0.1, 3.6, 0.08), { c: 0x7a4e2c, r: 0.85, p: [-Math.sin(a) * 1.8, Math.cos(a) * 1.8, 0], rot: q }); V.add(new THREE.BoxGeometry(0.75, 2.7, 0.03), { c: 0xfdf6e4, r: 0.9, p: [-Math.sin(a) * 2.1 + Math.cos(a) * 0.4, Math.cos(a) * 2.1 + Math.sin(a) * 0.4, 0], rot: q }); } mill = V.mesh(); mill.position.set(0, 6.6, 1.35); tw.add(mill);
  const H = new Model(); const bakeHay=(name)=>{
    const a=HD_HAY[name],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));g.setIndex(a.i);return g;
  }, bodyHay=bakeHay('bale'),strawHay=bakeHay('baleStraw');
  const hay = (x, y, z, r) => { H.add(bodyHay, { c: 0xc39c3e, top:0xe7bf58,r: 0.95, p: [x, y, z], rot: [0, r, Math.PI / 2], jit: 0.11 }); H.add(strawHay,{c:0x895f23,top:0xd4b469,r:.94,p:[x,y,z],rot:[0,r,Math.PI/2],jit:.16}); for (const s of [-0.28, 0.28]) H.add(new THREE.TorusGeometry(0.625, 0.012, 5, 30), { c: 0x8a6a30, r: 0.9, p: [x + Math.cos(r) * s, y, z - Math.sin(r) * s], rot: [0, r + Math.PI / 2, 0] }); }; hay(-4.6, 0.62, -5.6, 0.3); hay(-5.9, 0.62, -5.0, 0.3); hay(-5.2, 1.68, -5.3, 0.35); hay(5.4, 0.62, -5.2, -0.5); hay(6.2, 0.62, 3.8, 1); scene.add(H.mesh());
  const at = (r0, r1) => { const a = R() * 6.2832, r = r0 + R() * (r1 - r0); return [Math.sin(a) * r, Math.cos(a) * r]; };
  { // 後ろの牧場：牛・トラクター・池とあひる
    const cm = vmat({ matte: true }); for (const [x, z, r, s, sd] of [[5, 13, 2.2, 1, 1], [8.5, 15.5, -0.8, 1.05, 2], [1.5, 17, 1.2, 0.95, 3], [13, 9, 3.6, 1, 4]]) { const c = new THREE.Mesh(cowGeo(sd), cm); c.position.set(x, 0, z); c.rotation.y = r; c.scale.setScalar(s); scene.add(c); const b = blob(0.95, 0.4); b.position.set(x, 0.03, z); scene.add(b); cows.push(c); }
    const wm = waterMat(K.sky.cube, { deep: 0x2a5a6a, amp: 0.07, rep: 0.6, fogRange: [60, 140], fogColor: 0xcfe4ee }); K.anim(wm); const pond = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48).rotateX(-Math.PI / 2).scale(1.3, 1, 0.85), wm); pond.position.set(-13, 0.04, 11); scene.add(pond);
    const Pn = new Model(); for (let i = 0; i < 34; i++) { const a = i / 34 * 6.2832; Pn.add(lumpy(new THREE.IcosahedronGeometry(0.28, 1), 0.3, 6, i % 5 + 1), { c: 0x7a7468, top: 0xb8b0a0, r: 0.95, s: [1 + R() * 0.8, 0.6, 1], p: [-13 + Math.cos(a) * 5.5, 0.04, 11 + Math.sin(a) * 3.6] }); }
    for (let i = 0; i < 26; i++) { const a = R() * 6.28, x = -13 + Math.cos(a) * 5.2, z = 11 + Math.sin(a) * 3.4; Pn.add(new THREE.CylinderGeometry(0.015, 0.02, 1.2, 5), { c: 0x5a8a3a, p: [x, 0.6, z], rot: [(R() - 0.5) * 0.2, 0, (R() - 0.5) * 0.2] }); Pn.add(new THREE.CapsuleGeometry(0.04, 0.16, 4, 8), { c: 0x6a4224, r: 0.9, p: [x, 1.2, z] }); }
    const tr = { c: 0xd8402c, r: 0.35 }, bk = { c: 0x1c1c20, r: 0.85 }, X = 9, Z = -9.8; // トラクター
    Pn.add(roundBox(0.8, 0.6, 1.5, 0.12, 3), { ...tr, p: [X, 1.0, Z + 0.7] }); Pn.add(roundBox(1.1, 0.5, 0.9, 0.1, 2), { ...tr, p: [X, 0.95, Z - 0.5] }); Pn.add(roundBox(0.5, 0.1, 0.5, 0.04, 2), { ...bk, p: [X, 1.35, Z - 0.5] }); Pn.add(roundBox(0.5, 0.5, 0.08, 0.04, 2), { ...bk, p: [X, 1.6, Z - 0.76] }); Pn.add(new THREE.CylinderGeometry(0.04, 0.05, 0.7, 10), { c: 0x5a5a62, r: 0.4, m: 0.8, p: [X + 0.22, 1.6, Z + 0.9] }); Pn.add(new THREE.TorusGeometry(0.17, 0.022, 8, 22), { ...bk, p: [X, 1.58, Z - 0.08], rot: [-0.9, 0, 0] }); for (const s of [-1, 1]) { Pn.add(new THREE.TorusGeometry(0.5, 0.2, 12, 28), { ...bk, p: [X + s * 0.72, 0.68, Z - 0.5], rot: [0, Math.PI / 2, 0] }); Pn.add(new THREE.CylinderGeometry(0.36, 0.36, 0.2, 20), { c: 0xf6d040, r: 0.4, p: [X + s * 0.74, 0.68, Z - 0.5], rot: [0, 0, Math.PI / 2] }); Pn.add(new THREE.TorusGeometry(0.26, 0.11, 10, 22), { ...bk, p: [X + s * 0.55, 0.36, Z + 1.15], rot: [0, Math.PI / 2, 0] }); Pn.add(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 16), { c: 0xf6d040, r: 0.4, p: [X + s * 0.56, 0.36, Z + 1.15], rot: [0, 0, Math.PI / 2] }); Pn.add(new THREE.SphereGeometry(0.08, 12, 8), { c: 0xfff4d0, e: 0.8, p: [X + s * 0.24, 1.1, Z + 1.46] }); } scene.add(Pn.mesh());
    const D = new Model(); D.add(new THREE.SphereGeometry(0.2, 18, 12), { c: 0xffffff, r: 0.8, s: [0.8, 0.65, 1.25], p: [0, 0.08, 0] }); D.add(new THREE.SphereGeometry(0.1, 14, 10), { c: 0xffffff, r: 0.8, p: [0, 0.32, 0.19] }); D.add(new THREE.CapsuleGeometry(0.055, 0.14, 4, 8), { c: 0xffffff, r: 0.8, p: [0, 0.2, 0.17] }); D.add(roundBox(0.08, 0.03, 0.12, 0.014, 1), { c: 0xf2a02c, r: 0.5, p: [0, 0.3, 0.31] }); D.add(new THREE.ConeGeometry(0.07, 0.16, 8), { c: 0xffffff, r: 0.8, p: [0, 0.16, -0.26], rot: [-1.1, 0, 0] }); for (const s of [-1, 1]) D.add(new THREE.SphereGeometry(0.014, 8, 6), { c: 0x08080a, r: 0.1, p: [s * 0.07, 0.35, 0.25] });
    const dg = D.build(); for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(dg, cm); scene.add(d); ducks.push(d); }
  }
  for (const sd of [2, 6]) scene.add(instances(treeGeo({ seed: sd, detail: 1, leaf: 0x3c7a30, leafTop: 0xa6d25c }), vmat({ matte: true }), 22, (o) => { const [x, z] = at(17, 46); if (Math.hypot(x + 11, z + 21) < 8 || Math.hypot(x - 13, z + 24) < 4) return false; o.position.set(x, -0.1, z); o.rotation.y = R() * 6; o.scale.setScalar(1.3 + R() * 1.3); }, false));
  const tm = vmat({ matte: true, side: THREE.DoubleSide, sway: 1.5 }); K.anim(tm); const tu = instances(tuftGeo(0x4a8030, 0xbfe070, 7, 0.2), tm, 1000, (o) => { const [x, z] = at(2.4, 11); o.position.set(x, 0, z); o.rotation.y = R() * 6; o.scale.setScalar(0.6 + R()); }, false); tu.receiveShadow = true; scene.add(tu); K.lowHide.push(tu);
  const S = new Model(); S.add(new THREE.CylinderGeometry(0.02, 0.028, 1.5, 7), { c: 0x4a8a34, r: 0.8, p: [0, 0.75, 0] }); for (let i = 0; i < 3; i++) S.add(new THREE.SphereGeometry(0.16, 8, 6), { c: 0x4f9438, r: 0.85, s: [1, 0.15, 0.55], p: [Math.cos(i * 2.2) * 0.15, 0.5 + i * 0.28, Math.sin(i * 2.2) * 0.15], rot: [0, -i * 2.2, 0.4] }); S.add(new THREE.CylinderGeometry(0.13, 0.11, 0.05, 18), { c: 0x4a2c14, r: 0.95, p: [0, 1.52, 0.05], rot: [1.25, 0, 0] }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; S.add(new THREE.SphereGeometry(0.06, 7, 5), { c: 0xffc21e, r: 0.7, s: [1.5, 0.2, 0.55], p: [Math.cos(a) * 0.19, 1.52 + Math.sin(a) * 0.19 * 0.95, 0.05 - Math.sin(a) * 0.06], rot: [0, 0, a] }); }
  const sm = vmat({ matte: true, sway: 0.05 }); K.anim(sm); scene.add(instances(S.build(), sm, 70, (o) => { const a = 0.35 + R() * 0.95, r = 10 + R() * 5; o.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r); o.rotation.y = -a + (R() - 0.5) * 0.5; o.scale.setScalar(0.9 + R() * 0.5); }));
}
const pad = new THREE.Mesh(new THREE.RingGeometry(0.9, 0.94, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: COL.j, transparent: true, opacity: 0.7, depthWrite: false }));
pad.position.y = 0.03; scene.add(pad);

// ===== 手 =====
K.addGloves({ c1: 0xf4ead2, c2: 0xd8463c, accent: [COL.c, COL.a] });
for (const h of K.hands) {
  h.fist = false;
  const cup = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.005, 8, 36), new THREE.MeshBasicMaterial({ color: h.index === 0 ? COL.c : COL.a, transparent: true, opacity: 0.8, toneMapped: false }));
  cup.rotation.x = Math.PI / 2; h.root.add(cup);
}

// ===== 卵 =====
const eggGeo = lathe(Array.from({ length: 25 }, (_, i) => { const t = i / 24 * Math.PI, y = -Math.cos(t); return [Math.sin(t) * 0.06 * (1 - 0.17 * y), y * 0.08]; }), 30);
const eggTex = (() => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(120,80,50,${0.06 + Math.random() * 0.2})`; x.beginPath(); x.ellipse(Math.random() * 512, Math.random() * 256, 0.6 + Math.random() ** 3 * 4, 0.6 + Math.random() ** 3 * 3, 0, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; })();
const spikeGeo = (() => { const M = new Model(); M.add(new THREE.SphereGeometry(0.056, 24, 18), { c: 0x2a2d38, r: 0.35, m: 0.8 }); for (let i = 0; i < 22; i++) { const y = 1 - (i + 0.5) / 11, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = new V3(Math.cos(a) * r, y, Math.sin(a) * r); M.add(new THREE.ConeGeometry(0.0135, 0.045, 9), { c: 0x555a6a, top: 0xff5a4a, r: 0.25, m: 0.7, p: d.clone().multiplyScalar(0.072), q: new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d) }); } return M.build(); })();
// 落とした卵の跡
const splatGeo = (() => { const M = new Model(); M.add(lumpy(new THREE.SphereGeometry(0.13, 26, 10, 0, 6.2832, 0, Math.PI / 2), 0.3, 9, 3).scale(1, 0.12, 1), { c: 0xfffdf4, r: 0.12 }); M.add(new THREE.SphereGeometry(0.045, 20, 12), { c: 0xffb01e, r: 0.12, s: [1, 0.6, 1], p: [0.01, 0.02, 0] }); for (let i = 0; i < 7; i++) M.add(new THREE.TetrahedronGeometry(0.022), { c: 0xf2e6d0, r: 0.6, p: [Math.cos(i * 0.9) * (0.1 + (i % 3) * 0.04), 0.014, Math.sin(i * 0.9) * (0.1 + (i % 3) * 0.04)], rot: [i, i * 2, 0], s: [1, 0.4, 1] }); return M.build(); })(), splatMat = vmat(), splats = [];
for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(splatGeo, splatMat); m.visible = false; m.receiveShadow = true; scene.add(m); splats.push({ m, t: 0 }); } let spi = 0;
function splat(p) { const s = splats[spi = (spi + 1) % splats.length]; s.m.position.set(p.x, 0.02, p.z); s.m.rotation.y = rand(0, 6); s.m.visible = true; s.t = 4; }
const colGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 6, 1, true).translate(0, 0.5, 0);
const markGeo = new THREE.RingGeometry(0.85, 1, 32).rotateX(-Math.PI / 2);
let eggs = [];
const KIND = {
  egg: { color: 0xf6f0e0, glow: COL.w, pts: 100 },
  blue: { color: 0x8fdcff, glow: COL.c, pts: 150 },
  gold: { color: COL.j, glow: COL.j, pts: 500 },
  bomb: { color: 0x1a1a24, glow: COL.bad, pts: 0 },
};
function spawnEgg() {
  const el = TIME - game.time;
  const r = Math.random();
  let kind = 'egg';
  if (game.fever > 0) kind = r < 0.25 ? 'gold' : 'blue';
  else if (r < 0.07) kind = 'gold';
  else if (el > 12 && r < 0.2) kind = 'bomb';
  else if (r < 0.45) kind = 'blue';
  let x = 0, z = 0;
  for (let k = 0; k < 12; k++) {
    const sp = K.desk && !K.xr && !BOT ? 0.6 : 1.7, a = game.facing + rand(-sp, sp), d = rand(0.3, 0.72);
    x = game.home.x + Math.sin(a) * d; z = game.home.z - Math.cos(a) * d;
    if (eggs.every((e) => Math.hypot(e.pos.x - x, e.pos.z - z) > 0.25 || e.pos.y < 2)) break;
  }
  const k = KIND[kind];
  const m = new THREE.Mesh(kind === 'bomb' ? spikeGeo : eggGeo, kind === 'bomb' ? vmat({ rim: 0xff3020, rimP: 2.5 }) : new THREE.MeshStandardMaterial({ color: k.color, map: kind === 'gold' ? null : eggTex, roughness: kind === 'gold' ? 0.14 : 0.38, metalness: kind === 'gold' ? 1 : 0, emissive: k.color, emissiveIntensity: 0.1, envMapIntensity: kind === 'gold' ? 1.6 : 1 })); m.castShadow = true;
  let hen = hens[0], hd = 9; for (const q of hens) { const d = Math.hypot(q.position.x + loft.position.x - x, q.position.z + loft.position.z - z); if (d < hd) { hd = d; hen = q; } } hen.userData.t = 0.5; if (!K.forceDt && Math.random() < 0.6) { const at = K.snd.at(tv.copy(hen.position).add(loft.position)), fq = rand(430, 560); if (at) { at.refDistance = 3; for (let i = 0; i < 3; i++) K.tone(fq * (i === 2 ? 1.4 : 1), i === 2 ? 0.2 : 0.07, 'sawtooth', 0.05, i * 0.14, i === 2 ? 0.75 : 1.1, at); } }
  const glow = glowSprite(k.glow, kind === 'gold' ? 0.6 : 0.3); glow.material.opacity = kind === 'gold' ? 0.6 : 0.25; m.add(glow);
  m.position.set(x, 5.5, z); scene.add(m);
  const col = new THREE.Mesh(colGeo, new THREE.MeshBasicMaterial({ color: k.glow, transparent: true, opacity: 0.25, depthWrite: false }));
  col.position.set(x, 0, z); scene.add(col);
  const mark = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({ color: k.glow, transparent: true, opacity: 0.7, depthWrite: false }));
  mark.position.set(x, 0.035, z); scene.add(mark);
  // 落ちる速さ（終端速度）。後半ほど速い
  const vt = rand(2.4, 3.2) + Math.min(1.2, el * 0.02) + (kind === 'blue' ? 0.6 : 0);
  eggs.push({ m, glow, col, mark, kind, pos: m.position, vy: -0.6, vt, alive: true, age: 0, spin: rand(-2, 2) });
}
function removeEgg(e) { for (const o of [e.m, e.col, e.mark]) { scene.remove(o); o.material.dispose(); } e.glow.material.dispose(); }

// ===== 得点板 =====
const hud = K.makeHud(2.2, 0.42);
const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, caught: 0, soft: 0, cracked: 0, dropped: 0, dodged: 0,
  gauge: 0, fever: 0, lockT: 0, spawnT: 0, facing: 0, home: new V3(), best: best('eggcatch') };
const mult = () => Math.min(8, 1 + Math.floor(game.combo / 5));
function drawHud() {
  const fv = game.fever > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: 'COMBO', value: `${game.combo} ×${mult() * (fv ? 2 : 1)}`, color: fv ? CSS.r : CSS.j },
  ], { value: fv ? game.fever / FEVER_T : game.gauge, color: fv ? CSS.r : CSS.j, label: fv ? 'FEVER ×2・金の卵が増える' : 'FEVER' });
}
function readyBoard() {
  K.showBoard('EGG CATCH', [
    'まわりに落ちてくる卵を手で受け止める',
    '卵と一緒に手を下げると SOFT（2倍）。勢いよく当てると割れる',
    { t: 'トリガーでスタート（60秒）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.j);
}
function startGame() {
  for (const e of eggs) removeEgg(e); eggs = [];
  game.home.set(K.head.x, 0, K.head.z); game.facing = Math.atan2(K.flatFwd.x, -K.flatFwd.z);
  pad.position.set(game.home.x, 0.03, game.home.z); loft.position.copy(game.home);
  hud.mesh.position.copy(game.home).add(new V3(Math.sin(game.facing) * 2.6, 2.5, -Math.cos(game.facing) * 2.6)); hud.mesh.lookAt(game.home.x, 1.6, game.home.z);
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, caught: 0, soft: 0, cracked: 0, dropped: 0, dodged: 0, gauge: 0, fever: 0, spawnT: 0.5 });
  K.hideBoard(); K.sfx.fanfare(); K.hype('CATCH!', CSS.j);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5;
  for (const e of eggs) removeEgg(e); eggs = [];
  K.finish({ key: 'eggcatch', game, title: 'TIME UP', color: CSS.j, q: game.caught / Math.max(1, game.caught + game.cracked + game.dropped) * 0.6 + game.soft / Math.max(1, game.caught) * 0.4,
    stat: [['受け止めた', game.caught], ['SOFT', game.soft], ['割れた', game.cracked], ['落とした', game.dropped], ['最大コンボ', game.maxCombo]] });
}
// 文字は手元ではなく 1.2m 先に出す
const far = (p, dy = 0.25) => new V3().subVectors(p, K.head).setY(0).normalize().multiplyScalar(1.3).add(p).setY(p.y + dy);
function breakCombo() { game.combo = 0; drawHud(); }
function catchEgg(e, h) {
  e.alive = false;
  if (e.kind === 'bomb') {
    game.score = Math.max(0, game.score - 300); breakCombo();
    K.burst(e.pos, COL.bad, 30, 2.5, 0.6, 0.7); K.sfx.bad(); h.haptic(1, 150);
    K.popText(far(e.pos), '-300', CSS.bad, 1); return;
  }
  const rel = Math.abs(e.vy - h.vel.y) + 0.5 * Math.hypot(h.vel.x, h.vel.z);
  if (rel > CRACK_V) {
    game.cracked++; breakCombo();
    K.burst(e.pos, 0xffe27a, 26, 2, 0.6, 0.8); K.fx.egg(1.2); K.sfx.soft();
    K.popText(far(e.pos), 'CRACK!', '#ffe27a', 1); h.haptic(0.9, 60); return;
  }
  const soft = rel < SOFT_V;
  game.caught++; if (soft) game.soft++;
  game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo);
  const fv = game.fever > 0 ? 2 : 1;
  const pts = KIND[e.kind].pts * (soft ? 2 : 1) * mult() * fv;
  game.score += pts;
  K.popText(far(e.pos), `${soft ? 'SOFT ' : ''}+${pts}`, e.kind === 'gold' ? CSS.j : soft ? CSS.g : fv > 1 ? CSS.r : '#ffffff', soft ? 1.1 : 0.9);
  K.burst(e.pos, KIND[e.kind].glow, soft ? 14 : 8, 1.2, 0.5, 0.5);
  K.ring(e.pos, soft ? COL.g : KIND[e.kind].glow, new V3(0, 1, 0), 0.25, 0.35);
  K.sfx.pop(Math.min(game.combo, 18), 0.15); K.fx.pop(0.35);
  if (soft) K.tone(1318, 0.15, 'triangle', 0.08, 0.04);
  h.haptic(soft ? 0.25 : 0.5, soft ? 30 : 40);
  if (e.kind === 'gold') { K.sfx.coin(3); K.hype('GOLDEN EGG!', CSS.j, '', 1, 3); }
  if (game.combo % 5 === 0) { K.sfx.up(mult()); if (game.combo % 15 === 0) K.hype(`${game.combo} COMBO!`, pick([CSS.c, CSS.a, CSS.g]), '', 1, 3); }
  if (game.fever <= 0) {
    game.gauge = Math.min(1, game.gauge + (e.kind === 'gold' ? 0.35 : soft ? 0.07 : 0.04));
    if (game.gauge >= 1) { game.gauge = 0; game.fever = FEVER_T; K.sfx.fever(); K.hype('FEVER!!', CSS.r, '8秒間 得点2倍・金の卵が増える', 1.3, 3); K.confetti(K.frontOf(2.5, 1.2), 100); }
  }
  drawHud();
}

// ===== 自動プレイ：卵の下に手を入れ、着く直前に一緒に下げる =====
const botP = [new V3(0, 1.1, -0.4), new V3(0, 1.1, -0.4)];
K.deskDrive = (h, dt) => {
  if (!BOT) return false;
  const mine = eggs.filter((e) => e.alive && e.kind !== 'bomb' && ((e.pos.x - game.home.x) * (h.side === 'left' ? -1 : 1) >= -0.05))
    .sort((a, b) => a.pos.y / a.vt - b.pos.y / b.vt);
  const e = mine[0], p = botP[h.index];
  if (e) {
    const follow = e.pos.y - p.y < 0.35;
    p.x = lerp(p.x, e.pos.x, Math.min(1, dt * 12)); p.z = lerp(p.z, e.pos.z, Math.min(1, dt * 12));
    p.y = follow ? Math.max(0.4, p.y + e.vy * dt * 0.7) : lerp(p.y, 1.15, Math.min(1, dt * 8));
  } else p.lerp(tv.set(game.home.x + (h.side === 'left' ? -0.3 : 0.3), 1.1, game.home.z - 0.3), Math.min(1, dt * 5));
  h.pos.copy(p); h.rayPos.copy(p); h.dir.set(0, -1, 0); h.q.identity(); h.trigger = false;
  return true;
};
const tv = new V3();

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
    game.spawnT -= dt;
    const el = TIME - game.time;
    if (game.spawnT <= 0) { spawnEgg(); game.spawnT = fv ? 0.45 : Math.max(0.55, 1.4 - el * 0.015); }
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) { endGame(); return; }
  }

  for (const e of eggs) {
    if (!e.alive) continue;
    e.age += dt;
    e.vy = Math.max(-e.vt, e.vy - 6 * dt);
    e.pos.y += e.vy * dt;
    e.m.rotation.y += e.spin * dt; e.m.rotation.z = Math.sin(e.age * 3 + e.spin) * 0.25;
    e.col.scale.y = Math.max(0.01, e.pos.y); e.col.material.opacity = 0.12 + clamp(1 - e.pos.y / 5, 0, 1) * 0.25;
    const k = clamp(e.pos.y / 5.5, 0, 1); e.mark.scale.setScalar(0.06 + k * 0.25);
    if (playing) {
      for (const h of K.hands) {
        if (!h.active) continue;
        if (h.pos.distanceTo(e.pos) < CATCH_R) { catchEgg(e, h); break; }
      }
    }
    if (e.alive && e.pos.y < 0.06) {
      e.alive = false;
      if (playing) {
        if (e.kind === 'bomb') { game.dodged++; K.popText(far(tv.copy(e.pos).setY(0.5)), 'SAFE', CSS.g, 0.8); K.tone(880, 0.06, 'sine', 0.05); }
        else { game.dropped++; breakCombo(); splat(e.pos); K.burst(tv.copy(e.pos).setY(0.05), 0xffe27a, 16, 1.5, 0.5, 0.7); K.fx.egg(0.9, K.snd.at(e.pos)); }
      }
    }
  }
  eggs = eggs.filter((e) => { if (!e.alive) { removeEgg(e); return false; } return true; });
  pad.material.color.setHex(fv ? COL.r : COL.j);

  hens.forEach((h, i) => { const u = h.userData; u.t = Math.max(0, u.t - dt); const j = u.t > 0 ? Math.sin(u.t * 25) * 0.04 * (u.t * 2) : 0; h.position.y = u.y + Math.abs(j) + Math.abs(Math.sin(K.t * 1.4 + i * 2)) * 0.012; h.rotation.x = Math.sin(K.t * 0.9 + i * 1.3) * 0.06 + j * 2; h.rotation.z = Math.sin(K.t * 0.7 + i) * 0.05; });
  cows.forEach((c, i) => { c.rotation.x = Math.sin(K.t * 0.5 + i * 2) * 0.012; }); ducks.forEach((d, i) => { const a = K.t * 0.12 + i * 1.5, r = 0.55 + (i % 2) * 0.25; d.position.set(-13 + Math.cos(a) * 5.0 * r, 0.04 + Math.sin(K.t * 1.6 + i) * 0.015, 11 + Math.sin(a) * 3.2 * r); d.rotation.y = Math.atan2(-Math.sin(a) * 5, Math.cos(a) * 3.2); });
  if (mill) mill.rotation.z += dt * 0.5; for (const s of splats) if (s.m.visible) { s.t -= dt; s.m.scale.setScalar(clamp(s.t * 2, 0.01, 1)); if (s.t <= 0) s.m.visible = false; }

  K.beat.on = playing;
  K.beat.bpm = fv ? 140 : 108;
  K.beat.level = fv ? 4 : Math.min(3, Math.floor(game.combo / 5));
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

drawHud();
hud.mesh.position.set(0, 2.5, -2.6); hud.mesh.lookAt(0, 1.6, 0);
K.bindOverlay({
  vrNote: '立って遊びます。前後左右に手を伸ばすので、まわりに 1m ほど空間をあけてください。',
  onStart: () => { readyBoard(); game.state = 'ready'; game.lockT = 0.3; },
  onEnd: () => { for (const e of eggs) removeEgg(e); eggs = []; game.state = 'ready'; K.hideBoard(); },
});
K.warm(new THREE.MeshStandardMaterial({ color: 0xffffff }), new THREE.MeshStandardMaterial({ map: eggTex }));
K.start(update);
if (DEBUG) window.__g = { K, game, eggs: () => eggs, run: K.run, startGame };
