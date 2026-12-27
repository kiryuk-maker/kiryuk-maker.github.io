import { highLoadStorage } from '../kit/high-load-storage.js';
import { prepareRealism, photoDetail, photoNormal, realIceMaps } from '../kit/realism-vr.js';
await prepareRealism('ping-pong');
// PING PONG：温泉宿の卓球台で 5 人の相手と 11 点の試合。ラケットの向き・振る速さ・こする向きで球筋が変わる
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, glowSprite, canvasPlane, FONT, Model, vmat, texMat, roundBox, lathe, planarUV, instances, treeGeo, rockGeo, yukataGeo, blob, rnd, lumpy } from '../kit/vrkit.js?v=20261228real1';
import { makeFigure, racketParts } from '../kit/figure.js?v=20261228real1';
import { loadHumans, makeHuman } from '../kit/human.js?v=20261228real1';

const K = createKit({ demo: 'pingpong', list: '/vr-sports/', sound: { song: 'pingpong', music: 'onsen', amb: ['water'], reverb: [0.7, 0.13], seed: 21 }, bg: 0x141a30, fog: [14, 60], exposure: 1.06,
  sky: { top: 0x0a1230, hor: 0x3a4a80, ground: 0x1a2236, exp: 0.55, sun: [0.7, 0.35, -0.3], stars: 0.7, cloud: 0.5, cloudCov: 0.45, cloudLit: 0x5a6a9a, cloudDark: 0x1a2240, seed: 8.1 },
  skyOpt: { envIntensity: 0.75, panels: [[-1.6, 3, -1.5], [1.6, 3, -1.5], [0, 3, 2]].map((p) => ({ p, w: 2.4, h: 1.2, c: 0xffdca8, i: 6 })) },
  light: { hemi: [0xffe6c4, 0x6a4a34, 1.15], sun: 0xffe2b8, int: 1.9, dir: [0.18, 1, 0.22], box: 3.4, at: [0, 0, -1.8], map: 1024 }, deskCam: [0, 1.62, 0.35], deskLook: [0, 0.95, -2.2] });
const { scene } = K, UP = new V3(0, 1, 0), F = new V3(0, 0, -1);
const TW = 0.7625, TL = 1.37, NET = 0.1525, BR = 0.02, G = 8, GAP = 0.42;
let TH = clamp(+(highLoadStorage.getItem('vrmini.pp.th') || 0.76), 0.55, 0.95), tilt = clamp(+(highLoadStorage.getItem('vrmini.pp.tilt') ?? 0.5), 0, 1);

// ===== 相手 =====
const FOES = [
  { name: 'はじめての客', T: 0.8, spd: 1.7, react: 0.2, err: 0.2, aim: 0.22, spin: 0, tol: 3.2, mix: 0.82, c1: 0x7fa8dc, c2: 0xf4f6ff, c3: 0xe8b84a, style: '', hair: 0x4a3020 },
  { name: '若旦那', T: 0.69, spd: 2.3, react: 0.17, err: 0.14, aim: 0.38, spin: 0.25, tol: 2.4, mix: 0.7, c1: 0x2f6a58, c2: 0xeef0e6, c3: 0x8a2f3a, style: 'band', hair: 0x1c1614 },
  { name: '看板娘', T: 0.6, spd: 2.9, react: 0.15, err: 0.1, aim: 0.5, spin: 0.55, tol: 1.7, mix: 0.6, c1: 0xb84a68, c2: 0x34305c, c3: 0xb0283a, style: 'bun', hair: 0x2a1814 },
  { name: '元国体選手', T: 0.52, spd: 3.6, react: 0.12, err: 0.07, aim: 0.58, spin: 0.8, tol: 1.45, mix: 0.5, c1: 0x34406e, c2: 0xe8ecf8, c3: 0xd0383c, style: 'band', hair: 0x15110f },
  { name: '湯けむり仙人', T: 0.45, spd: 4.5, react: 0.09, err: 0.045, aim: 0.64, spin: 1, tol: 1.15, mix: 0.4, c1: 0x7a5aa8, c2: 0xeee6ff, c3: 0xd8a83a, style: 'bald', hair: 0xe8ecf4 },
];
const LV = K.level('pingpong', FOES.length); const HU = {}, MN = (n) => 'an_' + n, human = (n) => (HU[n] ||= loadHumans([MN(n)]).then(() => true, (e) => { console.warn(e); return false; })); human(LV.v); /* 相手のモデルは選んだ人だけ先に読む */ let foe = FOES[LV.v - 1];

// ===== 部屋（台の中心の床が原点） =====
const room = new THREE.Group(); scene.add(room);
const RX = 4.3, RZ0 = -4.9, RZ1 = 4.6, RH = 3.0;
const cvTex = (w, h, f, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
{
  const up = (g) => g.rotateX(-Math.PI / 2), D = RZ1 - RZ0, zc = (RZ0 + RZ1) / 2;
  const fl = new THREE.Mesh(planarUV(up(new THREE.PlaneGeometry(RX * 2, D)), 0.5), texMat('wood', { a: 0x553824, b: 0x96694a, planks: 5, rough: 0.28 }, 1, { envMapIntensity: 0.9 })); fl.position.z = zc; fl.receiveShadow = true; room.add(fl);
  const W = new Model(), woodW=new Model(), plasterW=new Model(), pl = { c: 0xe6d6b4, r: 0.95 }, dk = { c: 0x5a3822, r: 0.6 }, md = { c: 0x7e5232, r: 0.6 };
  // 壁（右は窓、奥はのれんの出入口）
  const wall = (x, z, w, ry, o = {}) => { const h0 = o.y0 ?? 0, h1 = o.y1 ?? RH; plasterW.add(new THREE.PlaneGeometry(w, h1 - h0), { ...pl, ...o, p: [x, (h0 + h1) / 2, z], rot: [0, ry, 0] }); };
  wall(-RX, zc, D, Math.PI / 2); wall(-(RX + 0.75) / 2, RZ0, RX - 0.75, 0); wall((RX + 0.75) / 2, RZ0, RX - 0.75, 0); wall(0, RZ0, 1.5, 0, { y0: 2.15 }); wall(0, RZ1, RX * 2, Math.PI); wall(RX, zc, D, -Math.PI / 2, { y1: 0.55 }); wall(RX, zc, D, -Math.PI / 2, { y0: 2.35 });
  for (let i = 0; i < 27; i++) { const z = RZ0 + 0.18 + i * 0.355; woodW.add(new THREE.BoxGeometry(0.03, 0.95, 0.33), { ...md, c: i % 3 ? 0x7e5232 : 0x744a2c, p: [-RX + 0.015, 0.48, z] }); }
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) woodW.add(new THREE.BoxGeometry(0.33, 0.95, 0.03), { ...md, c: i % 3 ? 0x7e5232 : 0x744a2c, p: [s * (0.93 + i * 0.355), 0.48, RZ0 + 0.015] });
  woodW.add(new THREE.BoxGeometry(0.05, 0.05, D), { ...dk, p: [-RX + 0.03, 0.98, zc] }); for (const s of [-1, 1]) woodW.add(new THREE.BoxGeometry(RX - 0.75, 0.05, 0.05), { ...dk, p: [s * (RX + 0.75) / 2, 0.98, RZ0 + 0.03] });
  for (const x of [-RX, RX]) for (let i = 0; i < 5; i++) woodW.add(new THREE.BoxGeometry(0.14, RH, 0.14), { ...dk, p: [x, RH / 2, RZ0 + i * D / 4] }); for (const x of [-0.82, 0.82]) woodW.add(new THREE.BoxGeometry(0.13, 2.2, 0.14), { ...dk, p: [x, 1.1, RZ0] }); woodW.add(new THREE.BoxGeometry(1.9, 0.14, 0.16), { ...dk, p: [0, 2.18, RZ0] });
  // 天井の梁と灯り
  W.add(new THREE.PlaneGeometry(RX * 2, D), { c: 0x6a4a30, r: 0.9, p: [0, RH, zc], rot: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 7; i++) woodW.add(new THREE.BoxGeometry(RX * 2, 0.16, 0.13), { ...dk, p: [0, RH - 0.08, RZ0 + 0.7 + i * 1.36] });
  for (const [x, z] of [[-1.5, -1.6], [1.5, -1.6], [-1.5, 1.4], [1.5, 1.4]]) { W.add(roundBox(0.78, 0.2, 0.78, 0.03, 1), { c: 0xffe2b0, e: 1.5, p: [x, RH - 0.36, z] }); for (const k of [-0.4, 0, 0.4]) { woodW.add(new THREE.BoxGeometry(0.022, 0.23, 0.83), { ...dk, p: [x + k, RH - 0.36, z] }); woodW.add(new THREE.BoxGeometry(0.83, 0.23, 0.022), { ...dk, p: [x, RH - 0.36, z + k] }); } woodW.add(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), { ...dk, p: [x, RH - 0.15, z] }); }
  // 窓枠・障子・縁側
  for (let i = 0; i < 9; i++) woodW.add(new THREE.BoxGeometry(0.05, 1.8, 0.05), { ...dk, p: [RX, 1.45, RZ0 + i * D / 8] }); for (const y of [0.57, 1.45, 2.33]) woodW.add(new THREE.BoxGeometry(0.07, 0.05, D), { ...dk, p: [RX, y, zc] });
  for (const z of [-2.55, -1.55]) { W.add(new THREE.BoxGeometry(0.02, 1.5, 0.96), { c: 0xfff0d2, e: 0.55, p: [-RX + 0.05, 1.78, z] }); for (let i = 0; i < 5; i++) woodW.add(new THREE.BoxGeometry(0.03, 1.5, 0.016), { ...dk, p: [-RX + 0.065, 1.78, z - 0.46 + i * 0.23] }); for (let i = 0; i < 6; i++) woodW.add(new THREE.BoxGeometry(0.03, 0.016, 0.96), { ...dk, p: [-RX + 0.065, 1.04 + i * 0.296, z] }); }
  // のれんの奥の廊下
  W.add(new THREE.PlaneGeometry(4, 2.6), { c: 0x6a4226, top: 0xb88452, e: 0.25, r: 0.9, p: [0, 1.25, RZ0 - 1.4] }); W.add(new THREE.PlaneGeometry(4, 1.5), { c: 0x7a5232, r: 0.6, p: [0, 0.0, RZ0 - 0.72], rot: [-Math.PI / 2, 0, 0] }); W.add(new THREE.PlaneGeometry(4, 1.5), { c: 0x4a3020, r: 0.9, p: [0, 2.5, RZ0 - 0.72], rot: [Math.PI / 2, 0, 0] }); for (const s of [-1, 1]) W.add(new THREE.PlaneGeometry(1.5, 2.6), { c: 0x9a7048, r: 0.9, p: [s * 1.3, 1.25, RZ0 - 0.72], rot: [0, s * Math.PI / 2, 0] });
  // 牛乳の自販機・マッサージ椅子・長椅子・畳の小上がり
  { const z = 0.35, x = -RX + 0.42; W.add(roundBox(0.72, 1.82, 0.95, 0.04, 2), { c: 0xf2f6fb, r: 0.3, p: [x, 0.92, z] }); W.add(new THREE.BoxGeometry(0.02, 0.98, 0.78), { c: 0x9fd8ff, e: 0.7, p: [x + 0.365, 1.22, z] }); W.add(new THREE.BoxGeometry(0.03, 0.2, 0.95), { c: 0x2463c4, r: 0.4, p: [x + 0.36, 0.55, z] });
    for (let r = 0; r < 3; r++) { W.add(new THREE.BoxGeometry(0.06, 0.012, 0.78), { c: 0xdfe6f6, r: 0.3, m: 0.8, p: [x + 0.39, 0.83 + r * 0.31, z] }); for (let i = 0; i < 6; i++) { const c = [0xfaf6ea, 0xc88a50, 0xf6d468][(r + (i >> 1)) % 3]; W.add(lathe([[0, 0], [0.032, 0], [0.034, 0.1], [0.018, 0.145], [0.019, 0.17], [0, 0.17]], 12), { c, r: 0.25, p: [x + 0.4, 0.84 + r * 0.31, z - 0.32 + i * 0.128] }); W.add(new THREE.CylinderGeometry(0.021, 0.021, 0.016, 10), { c: [0x2463c4, 0xd8463c, 0x2aa86a][(r + (i >> 1)) % 3], p: [x + 0.4, 1.015 + r * 0.31, z - 0.32 + i * 0.128] }); } } }
  { const x = -RX + 0.62, z = 2.1, l = { c: 0x3a2a26, r: 0.45 }; W.add(roundBox(0.62, 0.24, 0.62, 0.09, 3), { ...l, p: [x, 0.42, z] }); W.add(roundBox(0.24, 0.95, 0.6, 0.1, 3), { ...l, p: [x - 0.36, 0.82, z], rot: [0, 0, 0.28] }); for (const s of [-1, 1]) W.add(roundBox(0.72, 0.26, 0.17, 0.07, 3), { ...l, p: [x, 0.58, z + s * 0.36] }); W.add(roundBox(0.2, 0.4, 0.5, 0.07, 3), { ...l, p: [x + 0.42, 0.24, z], rot: [0, 0, -0.35] }); W.add(new THREE.BoxGeometry(0.16, 0.02, 0.1), { c: 0x5dff8a, e: 1, p: [x + 0.1, 0.72, z + 0.36] }); }
  { woodW.add(new THREE.BoxGeometry(RX * 2, 0.3, 1.7), { ...md, p: [0, 0.15, RZ1 - 0.85] }); for (let i = 0; i < 4; i++) { W.add(new THREE.BoxGeometry(2.08, 0.04, 1.56), { c: i % 2 ? 0xb8b878 : 0xaeb06e, r: 0.95, p: [-3.18 + i * 2.12, 0.32, RZ1 - 0.85] }); W.add(new THREE.BoxGeometry(0.05, 0.045, 1.56), { c: 0x2a4a34, r: 0.8, p: [-2.14 + i * 2.12, 0.322, RZ1 - 0.85] }); }
    W.add(roundBox(1.1, 0.05, 0.7, 0.02, 1), { c: 0x7a3f1e, r: 0.3, p: [1.4, 0.68, RZ1 - 0.85] }); for (const a of [-1, 1]) for (const b of [-1, 1]) woodW.add(new THREE.CylinderGeometry(0.025, 0.02, 0.34, 8), { ...dk, p: [1.4 + a * 0.45, 0.5, RZ1 - 0.85 + b * 0.27] }); W.add(lathe([[0, 0], [0.09, 0], [0.1, 0.06], [0.07, 0.11], [0.02, 0.13], [0, 0.13]], 18), { c: 0x3a5a4a, r: 0.35, p: [1.3, 0.705, RZ1 - 0.85] }); for (const x of [1.55, 1.68]) W.add(new THREE.CylinderGeometry(0.035, 0.028, 0.06, 14), { c: 0xf2ece0, r: 0.4, p: [x, 0.735, RZ1 - 0.8] }); }
  { woodW.add(roundBox(1.5, 0.07, 0.4, 0.02, 1), { ...md, p: [2.9, 0.44, RZ0 + 0.42] }); for (const s of [-0.62, 0.62]) woodW.add(new THREE.BoxGeometry(0.06, 0.42, 0.34), { ...dk, p: [2.9 + s, 0.21, RZ0 + 0.42] }); W.add(new THREE.CylinderGeometry(0.17, 0.14, 0.16, 20), { c: 0xe0b878, r: 0.7, p: [2.5, 0.56, RZ0 + 0.42] }); W.add(new THREE.TorusGeometry(0.158, 0.008, 6, 26), { c: 0x9a6a34, r: 0.5, rot: [Math.PI / 2, 0, 0], p: [2.5, 0.58, RZ0 + 0.42] }); W.add(roundBox(0.24, 0.08, 0.17, 0.03, 2), { c: 0xf4f6fb, r: 0.95, p: [3.1, 0.52, RZ0 + 0.42] }); }
  const wm = W.mesh(vmat({ side: THREE.DoubleSide }), false); wm.receiveShadow = true; room.add(wm); const wwood=photoDetail(woodW.mesh(vmat({side:THREE.DoubleSide}),false),'wood',1.5,.55), wallMaterial=photoDetail(plasterW.mesh(vmat({side:THREE.DoubleSide}),false),'plaster',1.6,.45); wwood.receiveShadow=wallMaterial.receiveShadow=true; room.add(wwood,wallMaterial);
  // HIGH_LOAD_VENUE: ryokan exposed timber joints, recessed shoji mouldings and lantern casings.
  {const JN=new Model(),H=new Model(), oak={c:0x694425,r:.58}, edge={c:0xb17b45,r:.5},dark={c:0x312219,r:.65},iron={c:0x302b25,m:.65,r:.38};
   for(const s of [-1,1]){
    // Wall baseboard and high rails are placed against the wall, never across play space.
    for(const y of [.10,1.02,2.53]){
     JN.add(roundBox(.105,.11,D,.012,2),{...oak,p:[s*(RX-.055),y,zc]});
     JN.add(new THREE.BoxGeometry(.018,.025,D),{...edge,p:[s*(RX-.112),y+.047,zc]});
     if(y>2.5){JN.add(roundBox(RX-.91,.14,.105,.013,2),{...oak,p:[s*(RX+.91)/2,y,RZ0+.055]});}
    }
    for(let z=RZ0+.15;z<=RZ1-.15;z+=1.2){
      JN.add(roundBox(.14,.23,.27,.018,1),{...dark,p:[s*(RX-.13),2.77,z]});
      JN.add(roundBox(.31,.07,.27,.02,1),{...oak,p:[s*(RX-.18),2.86,z]});
      JN.add(new THREE.CylinderGeometry(.023,.023,.045,8),{...iron,p:[s*(RX-.21),2.79,z],rot:[0,0,Math.PI/2]});
    }
   }
   // Door frame, real pegs and over-door transom lattice. Keep the noren and score unobstructed.
   for(const s of [-1,1]){
    JN.add(roundBox(.22,2.18,.15,.018,2),{...oak,p:[s*.92,1.09,RZ0+.07]});
    JN.add(roundBox(.03,2.11,.045,.008,1),{...edge,p:[s*.805,1.06,RZ0+.15]});
   }
   JN.add(roundBox(2.14,.23,.18,.026,2),{...oak,p:[0,2.24,RZ0+.07]});
   for(let i=0;i<11;i++)JN.add(new THREE.BoxGeometry(.042,.29,.055),{...dark,p:[-.93+i*.186,2.46,RZ0+.09]});
   JN.add(roundBox(2.05,.06,.11,.012,2),{...edge,p:[0,2.63,RZ0+.08]});
   // Deeper window trim and sill; retain the large openings to the garden.
   for(const y of [.57,2.33]){JN.add(roundBox(.21,.13,D,.019,2),{...oak,p:[RX-.10,y,zc]});JN.add(new THREE.BoxGeometry(.24,.025,D),{...edge,p:[RX-.10,y+.065,zc]});}
   // Suspended lanterns: separate timber frame, glowing paper panels and visible ribs.
   for(const [X,Z] of [[-1.5,-1.6],[1.5,-1.6],[-1.5,1.4],[1.5,1.4]]){
    const y=RH-.36;
    for(const t of [-1,1]){
      JN.add(roundBox(.88,.06,.88,.018,2),{...oak,p:[X,y+t*.13,Z]});
      for(const u of [-1,1])for(const v of [-1,1])JN.add(new THREE.BoxGeometry(.028,.28,.028),{...dark,p:[X+u*.405,y,Z+v*.405]});
    }
    for(let u=-3;u<=3;u++){
      for(const s of [-1,1]){H.add(new THREE.BoxGeometry(.015,.20,.018),{...iron,p:[X+u*.103,y,Z+s*.416]});H.add(new THREE.BoxGeometry(.018,.20,.015),{...iron,p:[X+s*.416,y,Z+u*.103]});}
      H.add(new THREE.BoxGeometry(.016,.025,.77),{...oak,p:[X+u*.105,y-.135,Z]});
      H.add(new THREE.BoxGeometry(.77,.025,.016),{...oak,p:[X,y-.137,Z+u*.105]});
    }
   }
   const dm=photoDetail(JN.mesh(vmat(),false),'wood',2.0,.44);dm.name='HL_ryokan_joinery';room.add(dm,H.mesh(vmat(),false));
  }
  // のれん・ポスター・時計（1 枚の画像にまとめる）
  const nt = cvTex(512, 384, (x) => { const g = x.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, '#9c2230'); g.addColorStop(1, '#c23040'); x.fillStyle = g; x.fillRect(0, 0, 512, 384); x.fillStyle = '#fff6e8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 250px serif'; x.fillText('ゆ', 256, 215); x.clearRect(168, 70, 6, 320); x.clearRect(338, 70, 6, 320); });
  const nr = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.95, 12, 1), new THREE.MeshLambertMaterial({ map: nt, transparent: true, side: THREE.DoubleSide, alphaTest: 0.5 })); nr.position.set(0, 1.64, RZ0 + 0.1); room.add(nr); room.userData.noren = nr;
  const pt = cvTex(1024, 512, (x) => {
    x.fillStyle = '#fff4dc'; x.fillRect(0, 0, 480, 512); x.fillStyle = '#d8463c'; x.fillRect(0, 0, 480, 120); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffffff'; x.font = `900 78px ${FONT}`; x.fillText('卓球大会', 240, 64); x.fillStyle = '#2a2018'; x.font = `800 40px ${FONT}`; ['一、はじめての客', '二、若旦那', '三、看板娘', '四、元国体選手', '五、湯けむり仙人'].forEach((t, i) => { x.textAlign = 'left'; x.fillText(t, 46, 178 + i * 64); });
    x.fillStyle = '#1f4f8a'; x.fillRect(512, 0, 512, 512); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.font = `900 92px ${FONT}`; x.fillText('湯あがりに', 768, 130); x.font = `900 110px ${FONT}`; x.fillStyle = '#ffd23a'; x.fillText('牛乳', 768, 280); x.font = `800 52px ${FONT}`; x.fillStyle = '#ffffff'; x.fillText('コーヒー・フルーツ', 768, 410); });
  const pm = new THREE.MeshLambertMaterial({ map: pt }); for (const [x, y, z, ry, u, w] of [[-2.35, 1.75, RZ0 + 0.03, 0, 0, 0.96], [-RX + 0.03, 1.95, 1.35, Math.PI / 2, 0.5, 0.9]]) { const g = new THREE.PlaneGeometry(w, w * 1.05), U = g.attributes.uv; for (let i = 0; i < 4; i++) U.setX(i, u + U.getX(i) * 0.47); const m = new THREE.Mesh(g, pm); m.position.set(x, y, z); m.rotation.y = ry; room.add(m); }
  // 窓の外：雪の庭
  const Y = new Model(), sn = { c: 0xdfe8fa, r: 0.95 }, R0 = rnd(12); Y.add(lumpy(up(new THREE.PlaneGeometry(16, 26, 26, 34)), 0, 1, 2), { ...sn, p: [RX + 8.2, -0.25, zc] }); for (let i = 0; i < 26; i++) Y.add(new THREE.SphereGeometry(1, 14, 8), { ...sn, s: [0.8 + R0() * 1.6, 0.3 + R0() * 0.5, 0.8 + R0() * 1.6], p: [RX + 2.6 + R0() * 9, -0.35, RZ0 - 2 + R0() * 14] });
  for (const z of [-2.2, 2.3]) { const x = RX + 2.4, st = { c: 0x8a90a0, r: 0.95 }; Y.add(new THREE.CylinderGeometry(0.1, 0.13, 0.9, 10), { ...st, p: [x, 0.3, z] }); Y.add(new THREE.CylinderGeometry(0.28, 0.16, 0.12, 6), { ...st, p: [x, 0.8, z] }); Y.add(new THREE.BoxGeometry(0.28, 0.28, 0.28), { c: 0xffc070, e: 2.2, p: [x, 1.0, z] }); for (const a of [-1, 1]) for (const b of [-1, 1]) Y.add(new THREE.BoxGeometry(0.07, 0.3, 0.07), { ...st, p: [x + a * 0.13, 1.0, z + b * 0.13] }); Y.add(new THREE.ConeGeometry(0.42, 0.26, 6), { ...st, p: [x, 1.27, z] }); Y.add(new THREE.SphereGeometry(0.4, 12, 6, 0, 6.3, 0, 1.3), { ...sn, s: [1, 0.42, 1], p: [x, 1.27, z] }); }
  { const x = RX + 4.6; Y.add(new THREE.CircleGeometry(1.7, 34).rotateX(-Math.PI / 2), { c: 0x3a8aa0, e: 0.35, r: 0.05, p: [x, 0.03, 0] }); for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283; Y.add(lumpy(new THREE.IcosahedronGeometry(0.34, 2), 0.35, 4, i + 1), { c: 0x4a4e5a, top: 0xe8eefa, r: 0.95, p: [x + Math.cos(a) * 1.85, 0.02, Math.sin(a) * 1.85], s: [1.1, 0.75, 1] }); } }
  for (let i = 0; i < 22; i++) Y.add(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 6), { c: 0x6a7a3c, top: 0xa8b468, r: 0.7, p: [RX + 10, 0.8, RZ0 - 1 + i * 0.55] }); room.add(photoDetail(Y.mesh(vmat(),false),'snow',.9,.34));
  const tg = treeGeo({ seed: 3, pine: true, leaf: 0x2a4a3c, leafTop: 0xe8f0ff, detail: 1 }), ti = instances(tg, vmat({ matte: true }), 9, (o, i) => { o.position.set(RX + 5.5 + R0() * 6, -0.3, RZ0 - 1.5 + i * 1.45); o.scale.setScalar(1 + R0() * 0.9); o.rotation.y = i * 2; }, false); room.add(ti);
  {const M=new Model(),w={c:0x694526,r:.55},ceramic={c:0x9fada0,r:.24};
   // Recessed shelf and pottery in the far room corners, behind existing guests/posters.
   for(const s of [-1,1]){
    const X=s*3.40,Z=RZ0+.18;
    M.add(roundBox(.80,.065,.42,.025,2),{...w,p:[X,.88,Z+.08]});
    for(const k of [-1,1])M.add(new THREE.BoxGeometry(.045,.24,.10),{...w,p:[X+k*.30,.74,Z+.10]});
    M.add(lathe([[.08,0],[.12,.05],[.14,.16],[.10,.23],[.045,.27],[.05,.32]],28),{...ceramic,p:[X+.10,.92,Z+.12]});
    for(const k of [-1,1])M.add(new THREE.TorusGeometry(.104,.008,6,28),{c:0x415c52,r:.3,p:[X+.10,1.07+k*.04,Z+.12],rot:[Math.PI/2,0,0]});
    M.add(roundBox(.38,.025,.22,.012,2),{c:0x533620,r:.5,p:[X-.18,.925,Z+.15]});
    for(let k=0;k<3;k++)M.add(lathe([[.034,0],[.057,.04],[.054,.07]],18),{c:0xd5c6a8,r:.25,p:[X-.31+k*.115,.94,Z+.15]});
   }
   const obj=M.mesh(vmat(),false);obj.name='HL_ryokan_shelves_and_ceramics';room.add(obj);
  }
  // Tatami panels on the existing raised rear seating platform: woven rush canvas and brocade edges.
  {const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d');c.fillStyle='#b1ae72';c.fillRect(0,0,256,256);
   const R=rnd(661);
   for(let y=0;y<256;y+=2){c.strokeStyle='rgba(55,63,36,'+(.15+R()*.28)+')';c.beginPath();c.moveTo(0,y+.4);c.lineTo(256,y+.4);c.stroke();}
   for(let x=0;x<256;x+=3){c.fillStyle='rgba(215,205,124,'+(.08+R()*.16)+')';c.fillRect(x,0,1,256);}
   const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(5,4);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
   const mat=new THREE.MeshStandardMaterial({map:t,roughness:.92});
   for(let i=0;i<4;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(2.055,1.53).rotateX(-Math.PI/2),mat);m.position.set(-3.18+i*2.12,.342,RZ1-.85);m.receiveShadow=true;room.add(m);}
  }
}
// 雪と湯けむり
const snow = (() => { const n = 260, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = RX + 0.4 + Math.random() * 8; p[i * 3 + 1] = Math.random() * 5; p[i * 3 + 2] = rand(-7, 7); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 } }, vertexShader: 'uniform float uT;void main(){vec3 p=position;p.y=mod(p.y-uT*(.45+fract(p.x*7.)*.3),5.)-.3;p.x+=sin(uT*.7+p.z*3.)*.2;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(34./-m.z,2.,9.);}', fragmentShader: 'void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(.92,.95,1.,smoothstep(1.,.2,r)*.8);}' }); const s = new THREE.Points(g, m); s.frustumCulled = false; K.anim(m); room.add(s); return s; })();
const steam = Array.from({ length: 7 }, (_, i) => { const s = glowSprite(0x9fb4d0, 1.4); s.material.opacity = 0.18; s.userData.k = i / 7; room.add(s); return s; }); K.lowHide.push(...steam);
// 見物の客
const fans = (() => { const M = new Model(); [[-3.3, -2.9, 0.9, 0x6a8ad0], [3.35, -3.6, -0.8, 0xd07a9a], [3.3, 1.7, -1.9, 0x7ab08a], [-2.9, 3.5, 2.6, 0xc8a050], [-1.5, 3.7, 3.0, 0x8a7ac0], [3.2, 3.6, -2.7, 0xd8d8e8]].forEach(([x, z, ry, c], i) => {
  const g = yukataGeo(i % 3), C = g.attributes.color, k = new THREE.Color(c); for (let q = 0; q < C.count; q++) if (C.getX(q) > 0.98 && C.getY(q) > 0.98 && C.getZ(q) > 0.98) C.setXYZ(q, k.r, k.g, k.b); M.add(g, { keep: true, p: [x, z > 3 ? 0.34 : 0, z], rot: [0, ry, 0] }); const b = blob(0.32, 0.5); b.position.set(x, z > 3 ? 0.35 : 0.01, z); room.add(b); });
  const m = M.mesh(vmat({ matte: true }), true); room.add(m); return m; })();

// ===== 台 =====
const table = new THREE.Group(); room.add(table);
const netMesh = (() => {
  const top = cvTex(1024, 1840, (x, w, h) => { x.fillStyle = '#12508c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,20'},.02)`; x.fillRect(Math.random() * w, Math.random() * h, 3, 3); } const r=rnd(225); for(let i=0;i<1100;i++){const a=20+r()*(w-40),b=20+r()*(h-40);x.strokeStyle='rgba(194,217,236,'+(.018+r()*.05)+')';x.lineWidth=.55+r()*.90;x.beginPath();x.moveTo(a,b);x.lineTo(a+(r()-.5)*28,b+(r()-.5)*55);x.stroke();} const sheen=x.createLinearGradient(0,0,w,h);sheen.addColorStop(0,'rgba(255,255,255,.045)');sheen.addColorStop(.48,'rgba(255,255,255,0)');sheen.addColorStop(.66,'rgba(170,207,236,.06)');sheen.addColorStop(1,'rgba(0,0,20,.05)');x.fillStyle=sheen;x.fillRect(0,0,w,h); x.fillStyle = '#f4f8ff'; for (const [a, b, c, d] of [[0, 0, w, 13], [0, h - 13, w, 13], [0, 0, 13, h], [w - 13, 0, 13, h], [w / 2 - 2, 0, 4, h]]) x.fillRect(a, b, c, d); });
  const t = new THREE.Mesh(new THREE.PlaneGeometry(TW * 2, TL * 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: top, normalMap: photoNormal('plaster',[12,20]), normalScale:new THREE.Vector2(.035,.035), roughness: .37, envMapIntensity: .75 })); t.position.y = 0.001; t.receiveShadow = true; table.add(t);
  const M = new Model(), st = { c: 0x2a3248, r: 0.4, m: 0.7 }; M.add(roundBox(TW * 2, 0.03, TL * 2, 0.004, 1), { c: 0x0d3a68, r: 0.5, p: [0, -0.0155, 0] }); M.add(roundBox(TW * 2 - 0.06, 0.05, TL * 2 - 0.06, 0.01, 1), { ...st, p: [0, -0.055, 0] });
  for (const z of [-0.95, 0.95]) { for (const x of [-0.6, 0.6]) { M.add(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 12), { ...st, p: [x, -0.41, z] }); M.add(new THREE.SphereGeometry(0.032, 12, 8), { c: 0x15181f, r: 0.6, p: [x, -0.73, z] }); } M.add(new THREE.CylinderGeometry(0.014, 0.014, 1.2, 8), { ...st, p: [0, -0.5, z], rot: [0, 0, Math.PI / 2] }); }
  for (const s of [-1, 1]) { M.add(new THREE.CylinderGeometry(0.009, 0.009, NET + 0.05, 10), { c: 0x1a1d28, r: 0.4, m: 0.6, p: [s * (TW + 0.14), NET / 2 - 0.02, 0] }); M.add(roundBox(0.16, 0.02, 0.035, 0.006, 1), { c: 0x1a1d28, r: 0.4, m: 0.6, p: [s * (TW + 0.07), -0.03, 0] }); }
  M.add(new THREE.BoxGeometry(TW * 2 + 0.28, 0.014, 0.005), { c: 0xf4f8ff, r: 0.8, p: [0, NET - 0.006, 0] }); table.add(M.mesh());
  // Reinforced table slab / net brackets, entirely below or beyond the original contact surface.
  {const B=new Model(),rubber={c:0x172339,r:.62}, metal={c:0x9ea8b0,m:.81,r:.31};
   for(const s of [-1,1]){
    B.add(roundBox(.042,.038,TL*2,.006,2),{...rubber,p:[s*(TW-.004),-.038,0]});
    B.add(roundBox(TW*2-.02,.039,.037,.006,2),{...rubber,p:[0,-.038,s*(TL-.003)]});
    const x=s*(TW+.07);B.add(roundBox(.175,.034,.051,.006,2),{...metal,p:[x,-.042,0]});
    B.add(new THREE.CylinderGeometry(.014,.014,.14,12),{...metal,p:[s*(TW+.13),-.060,0]});
    B.add(new THREE.CylinderGeometry(.024,.024,.015,16),{...rubber,p:[s*(TW+.13),-.138,0]});
   }
   B.add(new THREE.CylinderGeometry(.004,.004,TW*2+.27,10),{...metal,p:[0,NET-.012,0],rot:[0,0,Math.PI/2]});
   table.add(B.mesh(vmat(),false));
  }
  const n = cvTex(32, 32, (x) => { x.strokeStyle = 'rgba(12,30,60,.95)'; x.lineWidth = 5; x.strokeRect(0, 0, 32, 32); }); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.repeat.set(120, 11);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(TW * 2 + 0.28, NET - 0.01), new THREE.MeshBasicMaterial({ map: n, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.position.y = NET / 2 - 0.005; table.add(m); return m;
})();
const tblob = blob(1, 0.55); tblob.scale.set(1, 1, 1.6); tblob.position.y = 0.006; room.add(tblob);
// 着地した所に出る印
const marks = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.018, 0.026, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); m.position.y = 0.004; table.add(m); return m; }); let mi = 0;

// ===== 球とラケット =====
const ball = { m: new THREE.Mesh(new THREE.SphereGeometry(BR, 22, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, emissive: 0xfff0d8, emissiveIntensity: 0.35 })), p: new V3(), v: new V3(), a: new V3(), pp: new V3(), s: 0, w: 0, live: false };
ball.m.castShadow = true; ball.sh = blob(0.045, 0.75); room.add(ball.m, ball.sh); const trail = K.trail(26, 0.016, 0xffffff, 0.8);
const racket = { g: new THREE.Group(), c: new V3(), q: new THREE.Quaternion(), pc: new V3(), pq: new THREE.Quaternion(), n: new V3(), v: new V3(), hist: [], cool: 0 };
{ const M = new Model(); racketParts((g, o) => M.add(g, o)); racket.g.add(M.mesh(vmat({ envMapIntensity: 0.9 }))); scene.add(racket.g); }
K.addGloves({ c1: 0xf2ece0, c2: 0x3a5a9a, accent: [COL.j, COL.j] });
let side = 'right';
const QX = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), -Math.PI / 2), mx = new THREE.Matrix4(), t1 = new V3(), t2 = new V3(), t3 = new V3(), q1 = new THREE.Quaternion();
function poseRacket(h, dt) {
  racket.pc.copy(racket.c); racket.pq.copy(racket.q);
  if (K.xr) racket.q.copy(h.rayQ).slerp(h.q, tilt).multiply(QX); // 指す向きと握りの向きの間。グリップを握りながらスティック上下で変えられる
  else { t1.set(0, 0, 1); t2.set(clamp((h.pos.x - room.position.x) * 0.9, -0.95, 0.95), 0.75, 0).normalize(); t3.crossVectors(t1, t2); racket.q.setFromRotationMatrix(mx.makeBasis(t1, t2, t3)); if (sw.t >= 0) racket.q.premultiply(q1.setFromAxisAngle(new V3(1, 0, 0), -0.12)); }
  racket.c.set(0, 0.1375, 0).applyQuaternion(racket.q).add(h.pos).sub(room.position); racket.g.position.copy(h.pos); racket.g.quaternion.copy(racket.q); racket.n.set(1, 0, 0).applyQuaternion(racket.q);
  const H = racket.hist; H.push([K.t, racket.c.clone()]); while (H.length > 2 && K.t - H[1][0] > 0.035) H.shift(); const o = H[0]; if (K.t - o[0] > 1e-4) racket.v.subVectors(racket.c, o[1]).divideScalar(K.t - o[0]); if (racket.v.length() > 14) racket.v.setLength(14); racket.cool -= dt;
}

// ===== 相手の人形 =====
let foeFig = null; const O = { x: 0, z: -TL - 0.62, tx: 0, rx: 0.3, ry: 1, rz: -TL - 0.2, swing: -1, plan: null, mood: 0, cheer: 0 };
const figs = {}, HOK = { [LV.v]: await human(LV.v) }, SKIN = [0xffe4d6, 0xfadcc8, 0xffe6da, 0xf2c6a4, 0xf0ceb4];
function setFoe() { const n = LV.v; if (HOK[n] === undefined) { human(n).then((ok) => { HOK[n] = ok; if (LV.v === n) setFoe(); }); foe = FOES[n - 1]; if (foeFig) return; } foe = FOES[LV.v - 1]; if (foeFig) foeFig.g.visible = false; foeFig = figs[LV.v] ||= (() => { const M = new Model(); racketParts((g, o) => M.add(g, o)); const f = HOK[LV.v] ? makeHuman({ model: MN(LV.v), c1: foe.c1, c2: foe.c2, c3: foe.c3, skin: SKIN[LV.v - 1], grips: 'R', keep: true, recv: true, clock: () => K.t, prop: M.mesh(vmat({ matte: true })) }) : makeFigure({ kind: 'yukata', c1: foe.c1, c2: foe.c2, c3: foe.c3, style: foe.style, hair: foe.hair }); f.g.rotation.y = Math.PI; if (f.low) { K.lowHide.push(f.low); if (K.quality <= 0) f.low.visible = false; } room.add(f.g); return f; })(); foeFig.g.visible = true; if (guests[0].cur) setGuests(); }
// 見物の客も同じ人物モデルに差しかえる（いまの相手と同じ人は出さない）
const guests = [[-3.3, -2.9, 0.9, 4, 1], [3.35, -3.6, -0.8, 3, 2], [3.3, 1.7, -1.9, 1, 5], [-2.9, 3.5, 2.6, 5, 4], [-1.5, 3.7, 3.0, 2, 1], [3.2, 3.6, -2.7, 3, 5]].map(([x, z, ry, a, b], i) => ({ x, z, ry, a, b, i, f: {}, cur: null })), GC = [[0x3a5a88, 0xc8d8f0, 0x8a3a2a], [0x5a7ad0, 0x3a2a4a, 0x6a3a8a], [0x4a7a5a, 0xd8ecd0, 0xe0c878], [0x8a6a40, 0xf0e0c0, 0x2a2a38], [0x5a4a8a, 0xd8d0f0, 0xd8d8e0], [0x4a9a7a, 0x5a2a2a, 0xe0a03a]];
function setGuests() { for (const q of guests) { const n = q.a === LV.v ? q.b : q.a; if (!HOK[n]) continue; if (q.cur) q.cur.g.visible = false; q.cur = q.f[n] ||= (() => { const c = GC[q.i], f = makeHuman({ model: MN(n), lod: 1, clock: () => K.t, c1: c[0], c2: c[1], c3: c[2], skin: SKIN[n - 1] }); f.g.position.set(q.x, q.z > 3 ? 0.34 : 0, q.z); f.g.rotation.y = q.ry + Math.PI; room.add(f.g); return f; })(); q.cur.g.visible = true; } if (guests.every((q) => q.cur)) fans.visible = false; }
let gt = 0; function animGuests(dt) { if (!guests[0].cur || (gt += dt) < 0.03) return; gt = 0; const t = K.t; for (const q of guests) { if (!q.cur) continue; const f = q.cur, P = f.P; f.stand(t + q.i * 1.7); P.headYaw = Math.sin(t * 0.7 + q.i * 2) * 0.12; const c = O.cheer > 0 || q.i % 3 === 1 ? 1 : 0; if (c) { const w = Math.abs(Math.sin(t * 9 + q.i)) * 0.07 + 0.045; P.L.set(-w, 1.2, -0.32); P.R.set(w, 1.2, -0.32); f.palm = { L: [1, 0, 0.1], R: [-1, 0, 0.1] }; } else { f.palm = {}; P.L.set(-0.1, 0.98, -0.2); P.R.set(0.12, 0.96, -0.2); } f.solve(); } }
function animFoe(dt) {
  animGuests(dt);
  const f = foeFig, P = f.P; O.x += clamp(O.tx - O.x, -foe.spd * dt, foe.spd * dt); const mv = clamp((O.tx - O.x) * 3, -1, 1); f.g.position.set(O.x, 0, O.z); f.stand(K.t);
  P.hip.y = 0.84 + Math.abs(Math.sin(K.t * 7)) * 0.02 * (ball.live ? 1 : 0.2); P.lean = 0.24; P.roll = -mv * 0.1; const st = Math.sin(K.t * 11) * Math.abs(mv); P.fL.set(-0.13 + st * 0.05, Math.max(0, st) * 0.05, -0.03); P.fR.set(0.13 + st * 0.05, Math.max(0, -st) * 0.05, 0.03);
  // 人形は 180° 回っているので、部屋の x は符号が反対
  const L = (x, y, z, o) => o.set(-(x - O.x), y, -(z - O.z)); let k = 0; if (O.swing >= 0) { O.swing += dt; k = O.swing; if (O.swing > 0.5) O.swing = -1; }
  const back = O.plan ? clamp(1 - (O.plan.t - game.fl) / 0.28, 0, 1) : 0, hx = O.plan ? O.plan.p.x : O.x - 0.3, hy = O.plan ? O.plan.p.y : TH + 0.2, hz = O.plan ? O.plan.p.z : O.z + 0.42, dir = O.plan && Math.abs(hx - O.x) < 0.02 ? 1 : 1;
  let gx = lerp(O.x - 0.28, hx, O.plan ? 0.9 : 0), gy = lerp(TH + 0.18, hy, O.plan ? 0.9 : 0), gz = lerp(O.z + 0.38, hz, O.plan ? 0.8 : 0);
  if (O.swing >= 0) { const s = Math.sin(Math.min(1, k / 0.3) * Math.PI); gx = O.hx + O.fx * 0.18 * s; gy = O.hy + 0.16 * s; gz = O.hz + 0.2 * s; } else if (O.plan) { gz -= back * 0.22 * dir; gy -= back * 0.1; }
  if (O.toss > 0) { gx = O.x - 0.26; gy = TH + 0.22; gz = O.z + 0.32; }
  O.rx = lerp(O.rx, gx, Math.min(1, dt * 22)); O.ry = lerp(O.ry, gy, Math.min(1, dt * 22)); O.rz = lerp(O.rz, gz, Math.min(1, dt * 22));
  L(O.rx, O.ry - 0.05, O.rz - 0.05, P.R); P.twist = clamp((P.R.x - 0.2) * -0.5, -0.5, 0.5) + (O.swing >= 0 ? 0.3 * Math.sin(Math.min(1, k / 0.3) * Math.PI) : 0); P.L.set(-0.26, 0.98, -0.2);
  if (O.toss > 0) L(O.x + 0.05, TH + 0.2 + Math.max(0, O.toss - 0.45) * 0.4, O.z + 0.42, P.L);
  if (O.cheer > 0) { O.cheer -= dt; const j = Math.abs(Math.sin(K.t * 8)); if (O.mood > 0) { P.L.set(-0.3, 1.6 + j * 0.12, -0.1); P.R.set(0.3, 1.6 + j * 0.12, -0.1); P.hip.y = 0.88 + j * 0.05; P.headPitch = 0.2; } else { P.lean = 0.5; P.headPitch = -0.5; P.L.set(-0.18, 0.6, -0.3); P.R.set(0.18, 0.6, -0.3); } }
  else { t1.copy(ball.live ? ball.p : t2.set(0, 1.1, 1.8)); P.headYaw = clamp(Math.atan2(-(-(t1.x - O.x)), (t1.z - O.z)), -0.8, 0.8); P.headPitch = clamp((t1.y - 1.45) * 0.35, -0.5, 0.3); }
  if (f.gaze) { const c = O.cheer > 0; f.face(c ? (O.mood > 0 ? 1 : 2) : 0); t1.copy(ball.live ? ball.p : t2.set(0, 1.4, 1.8)); f.gaze((t1.x - O.x) * 0.9, (t1.y - 1.3) * 1.2); if (!c) P.headPitch = Math.max(P.headPitch, -0.06); f.palm = {}; if ((game.state !== 'play' || (game.phase === 'hold' && game.me + game.op === 0)) && !c) { P.L.set(-0.3 + Math.sin(K.t * 7) * 0.07, 1.42, -0.16); f.palm = { L: [0, 0, -1] }; f.palmUp = 2; f.face(0, 1); } } /* 待っている間は手を振る */
  P.prop.copy(P.R); t1.set(clamp(P.R.x * 1.2, -0.8, 0.8), 0.75, 0).normalize(); t2.set(0, 0.08, 1).normalize(); t3.crossVectors(t2, t1).normalize(); t2.crossVectors(t1, t3); P.propQ.setFromRotationMatrix(mx.makeBasis(t2, t1, t3)); f.solve(); f.g.updateMatrix();
}

// ===== 飛び方の計算 =====
const YB = () => TH + BR; // 台の上で弾む高さ
const accel = (o, s, w) => o.set(w * 2.2, -(G + s * 4.2), 0);
const hitT = (y, vy, ay, h) => { const c = y - h, d = vy * vy - 2 * ay * c; return d < 0 ? -1 : (-vy - Math.sqrt(d)) / ay; }; // 上から h へ降りてくる時刻（ay < 0）
const bounceV = (v, s, w) => { v.y = Math.abs(v.y) * (0.86 - s * 0.1); v.z *= 0.96 + s * 0.1; v.x = v.x * 0.97 + w * 0.4; };
// p から目標 (tx, tz) へ時間 T で届く初速。網にかかるなら T をのばす
function solve(out, p, tx, tz, T, a, clear = 0.02) {
  for (let i = 0; i < 50; i++, T *= 1.04) {
    out.set((tx - p.x) / T - a.x * T / 2, (YB() - p.y) / T - a.y * T / 2, (tz - p.z) / T);
    if (p.z * tz > 0) return T; const tn = -p.z / out.z, y = p.y + out.y * tn + a.y * tn * tn / 2; if (y > YB() + NET + clear) return T; if (T > 1.3) break;
  }
  return T;
}
// サーブ：自分側（向き d の手前）で 1 回弾ませて相手側へ
function serve(out, p, d, sp, tx, s, w) {
  let bestE = 1e9; const a = accel(new V3(), s, w), v = new V3(), v2 = new V3(), pz = p.z * -d; // d=-1：手前から奥へ
  for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) {
    const z1 = 0.25 + i * 0.1, T1 = 0.08 + j * 0.035; if (z1 > pz - 0.1) continue; v.set(0, (YB() - p.y) / T1 - a.y * T1 / 2, (z1 - pz) / T1); v2.set(0, v.y + a.y * T1, v.z); if (v2.y > -0.2) continue; bounceV(v2, s, 0);
    const T2 = hitT(YB(), v2.y, a.y * 0.8, YB()); if (T2 <= 0) continue; const z2 = z1 + v2.z * T2, tn = -z1 / v2.z, yn = v2.y * tn + a.y * 0.8 * tn * tn / 2; if (tn > T2 || yn < NET + 0.025 || z2 < -TL + 0.1 || z2 > -0.25) continue;
    const e = Math.abs(-v.z - sp) + Math.abs(z2 + 0.95) * 1.2 + Math.max(0, yn - NET - 0.2) * 3; if (e < bestE) { bestE = e; const T = T1 + T2; out.set((tx - p.x) / T, v.y, v.z * -d); }
  }
  if (bestE > 1e8) { out.set((tx - p.x) / 0.9, 0.6, d * 3); return false; } return true;
}

// ===== 試合 =====
const hud = K.makeHud(3.1, 0.66); hud.mesh.removeFromParent(); room.add(hud.mesh); hud.mesh.position.set(0, 2.56, RZ0 + 0.3); hud.mesh.rotation.x = 0.1;
const game = { state: 'ready', score: 0, best: best('pingpong'), me: 0, op: 0, sv: 'P', phase: 'idle', t: 0, rally: 0, maxRally: 0, last: '', bounce: 0, own: 0, isServe: false, lockT: 0, slowT: 0, fl: 0, smash: 0, aces: 0, top: 0, won: 0 };
const W = (v, o = new V3()) => o.copy(v).add(room.position);
function drawHud() { const mp = Math.max(game.me, game.op) >= 10 && Math.abs(game.me - game.op) >= 1; hud.draw([{ label: 'あなた', value: String(game.me), color: game.me >= 10 && mp && game.me > game.op ? CSS.j : CSS.c }, { label: 'サーブ', value: game.sv === 'P' ? '◀' : '▶', color: '#ffffff' }, { label: foe.name, value: String(game.op), color: game.op >= 10 && mp && game.op > game.me ? CSS.bad : CSS.a }, { label: 'ラリー', value: String(game.rally), color: game.rally >= 8 ? CSS.r : '#ffffff' }, { label: 'SCORE', value: game.score.toLocaleString(), color: CSS.j }]); }
function layout() { room.position.set(K.head.x, 0, K.head.z - TL - GAP); table.position.y = TH; hud.mesh.position.y = 2.5; }
function readyBoard(keep = false) {
  setFoe(); K.showBoard('PING PONG', [{ t: `◀  Lv.${LV.v}  ${foe.name}  ▶`, color: CSS.c, size: 56, w: 900 }, '11 点先取。相手のコートに弾ませて返す', { t: 'スティック左右：相手　上下：台の高さ', size: 38 }, { t: 'トリガーでスタート（引いた手でラケットを持つ）', color: CSS.j }, { t: `BEST ${game.best.toLocaleString()}　台の高さ ${Math.round(TH * 100)}cm`, color: '#9aa3b8', size: 34 }], CSS.a, 2.1, keep);
  K.tips({ left: [['トリガー', 'スタート／球を上げる'], ['スティック', '相手・台の高さ'], ['X', '立つ位置を合わせ直す'], ['Y 長押し', '一覧へ戻る']], right: [['トリガー', 'スタート／球を上げる'], ['スティック', '相手・台の高さ'], ['A', '立つ位置を合わせ直す'], ['B 長押し', '一覧へ戻る']] });
}
function startGame(sd) { if (sd) side = sd; setFoe(); layout(); Object.assign(game, { state: 'play', score: 0, me: 0, op: 0, sv: 'P', rally: 0, maxRally: 0, smash: 0, aces: 0, top: 0, slowT: 0 }); ball.live = false; O.x = O.tx = 0; O.plan = null; O.cheer = 0; K.hideBoard(); K.sfx.fanfare(); K.hype('PLAY!', CSS.a, `対 ${foe.name}`, 1.3, 2.6); nextServe(1.2); drawHud(); }
function nextServe(t = 0.8) { const n = game.me + game.op; game.sv = (n >= 20 ? n % 2 : Math.floor(n / 2) % 2) === 0 ? 'P' : 'O'; game.phase = game.sv === 'P' ? 'hold' : 'foeWait'; game.t = t; game.rally = 0; game.last = ''; game.bounce = game.own = 0; ball.live = false; O.plan = null; O.tx = game.sv === 'O' ? 0.25 : 0; if (game.sv === 'P' && game.me + game.op < 1) K.popText(W(t1.set(0, TH + 0.55, 0.1)), '反対の手のトリガーで球を上げる', CSS.j, 1.3); drawHud(); }
function finish() {
  const w = game.me > game.op, bonus = w ? 1000 * LV.v + (game.me - game.op) * 100 : 0; game.score += bonus; game.state = 'over'; game.phase = 'idle'; game.lockT = 1.5; ball.live = false;
  K.finish({ key: 'pingpong', game, keepTitle: true, title: w ? 'YOU WIN!' : 'YOU LOSE', color: w ? CSS.j : CSS.c, q: w ? 0.55 + LV.v * 0.07 + (game.me - game.op) * 0.012 : game.me / 11 * 0.5, stat: [['結果', `${game.me} - ${game.op}`], ['相手', `Lv.${LV.v}`], ['最長ラリー', `${game.maxRally}回`], ['最速', `${Math.round(game.top)}km/h`]] });
  if (w && LV.v < FOES.length) LV.set(LV.v + 1);
}
function point(who, why) {
  if (game.phase !== 'rally' && game.phase !== 'toss') return; game.phase = 'point'; game.t = 1.25; O.plan = null; const me = who === 'P'; if (me) game.me++; else game.op++; O.mood = me ? -1 : 1; O.cheer = 1.1;
  if (me) { const p = 100 + game.rally * 20; game.score += p; K.sfx.coin(2); K.hype(why, CSS.j, `+${p}`, 1, 2.6); K.burst(W(t1.set(0, TH + 0.4, -0.9)), COL.j, 26, 2, 0.7); if (game.rally >= 6) K.fx.cheer(0.7, 1.6); } else { K.sfx.bad(); K.hype(why, '#9fb0d8', '', 0.9, 2.6); }
  drawHud(); const a = Math.max(game.me, game.op); if (a >= 11 && Math.abs(game.me - game.op) >= 2) { game.phase = 'end'; game.t = 1.3; } else if (a >= 10 && Math.abs(game.me - game.op) === 1 && a > 10 - 1) setTimeout(() => { if (game.state === 'play') K.popText(W(t1.set(0, TH + 1.1, -0.6)), game.me > game.op ? 'マッチポイント' : '相手のマッチポイント', game.me > game.op ? CSS.j : CSS.bad, 1.4); }, K.forceDt ? 0 : 900);
}
const click = (v, p) => { const d = K.snd.at(W(p, t3)); K.tone(rand(1050, 1250), 0.03, 'sine', 0.32 * v, 0, 0.7, d); K.tone(2350, 0.015, 'square', 0.05 * v, 0, 0, d); K.snd.hiss({ dur: 0.012, vol: 0.4 * v, f: 3600, dest: d }); };
const tock = (v, p) => { const d = K.snd.at(W(p, t3)); K.tone(rand(780, 860), 0.045, 'sine', 0.3 * v, 0, 0.75, d); K.snd.hiss({ dur: 0.012, vol: 0.25 * v, f: 2200, dest: d }); };

// 自分が打った
const vo = new V3(), nn = new V3(), rel = new V3(), tg = new V3(), aa = new V3();
function playerHit() {
  const h = K.hand(side), rv = racket.v, v = ball.v, fast = rv.length(); nn.copy(racket.n); rel.subVectors(v, rv); if (rel.dot(nn) > 0) nn.negate(); if (nn.z > 0.35 && rv.z < 0) nn.z *= -1;
  nn.lerp(t1.set(clamp(rv.x * 0.06, -0.3, 0.3), 0.12, -1).normalize(), foe.mix * (K.xr ? 1 : 0.9)).normalize(); // 面の向きを少し前へ寄せる（相手が強いほど寄せない）
  const vn = Math.min(0, rel.dot(nn)); vo.copy(v).addScaledVector(nn, -1.72 * vn); t2.copy(rv).addScaledVector(nn, -rv.dot(nn)); const s = clamp(t2.y * 0.24, -1, 1), w = clamp(t2.x * 0.14, -0.8, 0.8);
  let az = Math.atan2(vo.x, -vo.z); const sp = Math.hypot(vo.x, vo.z), back = vo.z > -0.3, sv = game.isServe && game.phase === 'toss'; accel(aa, s, w); let kind = '';
  if (sv) { az = clamp(back ? 0 : az, -0.4, 0.4) * 0.7; const tx = clamp(ball.p.x + Math.tan(az) * (ball.p.z + 0.9), -0.6, 0.6); serve(vo, ball.p, -1, clamp(sp, 2.4, 6.5), tx, s * 0.5, w * 0.5); ball.s = s * 0.5; ball.w = w * 0.5; aa.set(0, -(G + ball.s * 4.2), 0); game.phase = 'rally'; }
  else {
    const tl = hitT(ball.p.y, vo.y, aa.y, YB()); tg.set(ball.p.x + vo.x * Math.max(tl, 0.12) + aa.x * tl * tl / 2, 0, ball.p.z + vo.z * Math.max(tl, 0.12)); const cx = clamp(tg.x, -0.62, 0.62), cz = clamp(tg.z, -TL + 0.14, -0.42), e = Math.abs(tg.x - cx) + Math.abs(tg.z - cz) * 0.3, smash = ball.p.y > TH + 0.3 && sp > 6.2;
    if (!back && e < foe.tol * (K.desk ? 1.6 : 1)) { const sp2 = clamp(sp * 0.92, 2.7, smash ? 13 : 9), d = Math.hypot(cx - ball.p.x, cz - ball.p.z); solve(vo, ball.p, cx, cz, d / sp2, aa); }
    ball.s = s; ball.w = w; kind = smash ? 'SMASH!!' : s > 0.55 ? 'DRIVE!' : s < -0.45 ? 'CUT!' : '';
  }
  ball.v.copy(vo); ball.a.copy(aa); game.last = 'P'; game.bounce = 0; game.own = 0; game.rally++; game.maxRally = Math.max(game.maxRally, game.rally); game.isServe = sv; racket.cool = 0.25; const km = vo.length() * 3.6; game.top = Math.max(game.top, km); game.fl = 0;
  h.haptic(clamp(0.35 + fast * 0.08, 0.35, 1), 28 + fast * 4); click(clamp(0.6 + fast * 0.06, 0.6, 1.3), ball.p); K.sfx.pop(Math.min(14, game.rally), 0.05); W(ball.p, t1); trail.color.setHex(kind === 'SMASH!!' ? COL.r : s > 0.55 ? COL.a : s < -0.45 ? COL.c : 0xffffff); if (kind) { K.popText(t2.set(t1.x, t1.y + 0.35, t1.z - 0.9), kind, kind === 'SMASH!!' ? CSS.r : s > 0 ? CSS.a : CSS.c, 1.1); K.burst(t1, kind === 'SMASH!!' ? COL.r : COL.a, 12, 1.6, 0.4, 0.5); game.score += 30; if (kind === 'SMASH!!') { game.smash++; game.slowT = 0.22; K.snd.duck(0.4, 0.4); } }
  planFoe(); drawHud();
}
// 相手がどこで打ち返すかを決める
function planFoe() {
  O.plan = null; const p = ball.p.clone(), v = ball.v.clone(), a = ball.a.clone(); let t = 0, b = 0, s = ball.s, w = ball.w, hit = null; const need = game.isServe ? 2 : 1;
  for (let i = 0; i < 240; i++) { const dt = 1 / 120, y0 = p.y; v.addScaledVector(a, dt); p.addScaledVector(v, dt); t += dt; if (p.y <= YB() && y0 > YB() - 0.02 && v.y < 0 && Math.abs(p.x) < TW && Math.abs(p.z) < TL) { b++; if ((b < need) !== (p.z > 0)) return; if (b > need) break; p.y = YB(); bounceV(v, s, w); s *= 0.6; w *= 0.6; accel(a, s, w); } else if (p.y < TH - 0.2) break; if (b === need && (p.z < -TL - 0.28 || (v.y < 0 && p.y < TH + 0.24 && p.z < -TL * 0.55))) { hit = p.clone(); break; } }
  if (!hit) return; const reach = foe.spd * Math.max(0, t - foe.react) + 0.55, x = clamp(hit.x + 0.24, -1.5, 1.5), d = Math.abs(x - O.x); O.tx = x; O.hx = hit.x;
  const spd = ball.v.length(), pe = foe.err * (0.55 + spd * 0.09 + Math.abs(ball.s) * 0.5 + clamp(d / reach, 0, 1) * 0.9 + Math.max(0, game.rally - 10) * 0.05); O.plan = { t, p: hit, miss: d > reach, bad: Math.random() < pe };
}
function foeHit() {
  const P = O.plan; O.plan = null; O.swing = 0.12; O.hx = P.p.x; O.hy = P.p.y; O.hz = P.p.z; O.fx = rand(-1, 1); O.tx = rand(-0.1, 0.3); if (P.miss) return; ball.p.copy(P.p); const s = foe.spin * rand(-0.55, 1), w = foe.spin * rand(-0.5, 0.5); accel(ball.a, s, w); ball.s = s; ball.w = w;
  const tx = clamp(rand(-foe.aim, foe.aim), -0.62, 0.62), tz = rand(0.72, 1.12), T = foe.T * rand(0.92, 1.12); if (P.bad) { if (Math.random() < 0.55) { solve(ball.v, ball.p, tx, tz, T, ball.a); ball.v.y -= rand(0.5, 1.1); } else solve(ball.v, ball.p, tx * 2.2, TL + rand(0.2, 0.6), T, ball.a); } else solve(ball.v, ball.p, tx, tz, T, ball.a);
  game.last = 'O'; game.bounce = game.own = 0; game.rally++; game.isServe = false; game.fl = 0; trail.color.setHex(s > 0.5 ? COL.a : s < -0.3 ? COL.c : 0xffffff); click(0.8, ball.p); drawHud();
}
function foeServe() { ball.p.set(O.x - 0.2, TH + 0.24, -TL - 0.12); const s = foe.spin * rand(-0.5, 0.5); ball.s = s; ball.w = foe.spin * rand(-0.3, 0.3); serve(ball.v, ball.p, 1, lerp(2.6, 5, foe.spin * rand(0.5, 1)), rand(-foe.aim, foe.aim), s, ball.w); ball.a.set(0, -(G + s * 4.2), 0); game.last = 'O'; game.isServe = true; game.bounce = game.own = 0; game.phase = 'rally'; ball.live = true; game.fl = 0; game.rally = 1; O.swing = 0.1; O.hx = ball.p.x; O.hy = ball.p.y; O.hz = ball.p.z; O.fx = 0; O.tx = 0; W(ball.p, t1); trail.reset(t1); trail.color.setHex(0xffffff); click(0.8, ball.p); }
function onBounce() {
  const p = ball.p, mine = p.z > 0, who = game.last; tock(clamp(Math.abs(ball.v.y) * 0.25, 0.3, 1), p); const m = marks[mi = (mi + 1) % 4]; m.position.set(p.x, 0.004, p.z); m.material.opacity = 0.9; m.scale.setScalar(1); m.material.color.setHex(mine ? COL.c : COL.a);
  bounceV(ball.v, ball.s, ball.w); ball.s *= 0.6; ball.w *= 0.6; accel(ball.a, ball.s, ball.w); if (game.isServe) ball.a.set(0, -(G + ball.s * 4.2) * 0.8, 0); if (game.phase !== 'rally') return;
  const own = who === 'P' ? mine : !mine; if (own) { game.own++; if (!game.isServe || game.own > 1 || game.bounce) point(who === 'P' ? 'O' : 'P', who === 'P' ? 'ミス' : '相手のミス'); } else { if (game.isServe && !game.own) { point(who === 'P' ? 'O' : 'P', 'サーブミス'); return; } game.bounce++; if (game.bounce > 1) point(who, who === 'P' ? (game.rally === 1 ? 'サービスエース!' : 'ナイス!') : '返球ミス'); }
}
const lp0 = new V3(), lp1 = new V3(), iq = new THREE.Quaternion();
function racketTouch(p0, p1) {
  lp0.subVectors(p0, racket.pc).applyQuaternion(iq.copy(racket.pq).invert()); lp1.subVectors(p1, racket.c).applyQuaternion(iq.copy(racket.q).invert()); const R = (K.xr ? 0.125 : 0.17) + (5 - LV.v) * 0.006, th = 0.035; let k = 1;
  if (Math.sign(lp0.x) !== Math.sign(lp1.x)) k = Math.abs(lp0.x) / (Math.abs(lp0.x) + Math.abs(lp1.x) + 1e-6); else if (Math.abs(lp1.x) > th) return false; return Math.hypot(lerp(lp0.y, lp1.y, k), lerp(lp0.z, lp1.z, k)) < R;
}
function stepBall(dt) {
  const b = ball, n = 3, h = dt / n; b.pp.copy(b.p); game.fl += dt;
  for (let i = 0; i < n; i++) {
    const y0 = b.p.y, z0 = b.p.z; b.v.addScaledVector(b.a, h); b.p.addScaledVector(b.v, h);
    if (Math.sign(z0) !== Math.sign(b.p.z) && Math.abs(b.p.x) < TW + 0.15 && b.p.y < YB() + NET && b.p.y > TH - 0.05) { const top = b.p.y - (TH + NET); if (top > -0.006) { b.v.z *= 0.72; b.v.y = Math.abs(b.v.y) * 0.4 + 0.5; O.plan = null; if (game.last === 'P') planFoe(); K.snd.hiss({ dur: 0.05, vol: 0.2, f: 900, dest: K.snd.at(W(b.p, t3)) }); } else { b.p.z = Math.sign(z0) * 0.02; b.v.z *= -0.08; b.v.x *= 0.3; b.v.y *= 0.3; b.s = b.w = 0; accel(b.a, 0, 0); O.plan = null; K.snd.hiss({ dur: 0.08, vol: 0.3, f: 700, dest: K.snd.at(W(b.p, t3)) }); } }
    if (b.v.y < 0 && y0 >= YB() - 0.012 && b.p.y < YB() && Math.abs(b.p.x) < TW + 0.01 && Math.abs(b.p.z) < TL + 0.01) { b.p.y = YB(); onBounce(); }
    if (b.p.y < BR && b.v.y < 0) { b.p.y = BR; b.v.y *= -0.7; b.v.x *= 0.7; b.v.z *= 0.7; tock(0.35, b.p); if (game.phase === 'rally') { const w = game.last; point(game.bounce > 0 ? w : w === 'P' ? 'O' : 'P', game.bounce > 0 ? (w === 'P' ? 'ナイス!' : '返球ミス') : w === 'P' ? 'アウト' : '相手がアウト'); } }
  }
  if (Math.abs(b.p.x) > RX - 0.1) { b.p.x = Math.sign(b.p.x) * (RX - 0.1); b.v.x *= -0.6; } if (b.p.z < RZ0 + 0.1 || b.p.z > RZ1 - 0.1) { b.p.z = clamp(b.p.z, RZ0 + 0.1, RZ1 - 0.1); b.v.z *= -0.6; }
}

// ===== PC・自動 =====
const sw = { t: -1, x: 0, y: 0 }; const plane = new THREE.Plane(new V3(0, 0, 1), 0), bt = new V3();
K.deskDrive = (h, dt) => {
  if (game.state !== 'play') return false; const z = room.position.z + TL + 0.14; if (h.side !== side) { h.pos.set(room.position.x - 0.32, TH + 0.12, z + 0.02); h.dir.copy(F); h.q.identity(); h.rayPos.copy(h.pos); h.trigger = BOT ? game.phase === 'hold' && game.t < 0 : K.mouseDown || K.keys.has('Space'); return true; }
  if (sw.t >= 0) { sw.t += dt; if (sw.t > 0.3) sw.t = -1; }
  if (BOT) { let tx = 0.2, ty = TH + 0.2; if (game.phase === 'toss') { tx = ball.p.x; ty = ball.p.y; if (ball.v.y < -0.5 && sw.t < 0) sw.t = 0; } else if (ball.live && ball.v.z > 0) { const T = (TL + 0.05 - ball.p.z) / ball.v.z; let y = ball.p.y, vy = ball.v.y, t = 0; while (t < T) { vy += ball.a.y / 120; y += vy / 120; t += 1 / 120; if (y < YB() && vy < 0 && ball.p.z + ball.v.z * t < TL) { y = YB(); vy *= -0.86; } } tx = ball.p.x + ball.v.x * T + game.botE; ty = y; if (T < 0.09 && T > 0 && sw.t < 0) { sw.t = 0; game.botE = rand(-1, 1) * 0.07; } } bt.set(tx, ty, 0); sw.x += clamp(bt.x - sw.x, -3.4 * dt, 3.4 * dt); sw.y += clamp(bt.y - sw.y, -3.4 * dt, 3.4 * dt); }
  else { plane.constant = -z; const r = K.mouseRay(); if (r.intersectPlane(plane, bt)) { sw.x = clamp(bt.x - room.position.x, -1.3, 1.3); sw.y = clamp(bt.y, TH - 0.1, TH + 0.9); } if (K.mouseDown && sw.t < 0 && game.phase !== 'hold') sw.t = 0; }
  const k = sw.t < 0 ? 0 : Math.sin(Math.min(1, sw.t / 0.3) * Math.PI); t1.set(clamp(sw.x * 0.9, -0.95, 0.95), 0.75, 0).normalize(); h.pos.set(room.position.x + sw.x, sw.y + k * 0.05, z - k * 0.34).addScaledVector(t1, -0.1375); h.dir.copy(F); h.q.identity(); h.rayPos.copy(h.pos); h.trigger = K.mouseDown; return true;
};
game.botE = 0;

// ===== ループ =====
function options() {
  const g = K.hands.some((h) => h.squeeze); if (K.flick.x) { LV.set(LV.v + K.flick.x); K.sfx.tick(); readyBoard(true); }
  if (K.flick.y) { if (g) { tilt = clamp(tilt + K.flick.y * 0.125, 0, 1); highLoadStorage.setItem('vrmini.pp.tilt', tilt); } else { TH = clamp(TH + K.flick.y * 0.02, 0.55, 0.95); highLoadStorage.setItem('vrmini.pp.th', TH.toFixed(2)); table.position.y = TH; } K.sfx.tick(); readyBoard(true); }
}
function update(rdt) {
  const dt = rdt * (game.slowT > 0 ? 0.35 : 1); game.slowT -= rdt; const h = K.hand(side), o = K.hands.find((q) => q !== h);
  if (game.state === 'over') { game.lockT -= rdt; if (game.lockT <= 0 && (K.anyTriggerDown || (BOT && game.lockT < -2))) { game.state = 'ready'; game.lockT = 0.4; readyBoard(); } }
  else if (game.state === 'ready') { game.lockT -= rdt; options(); const q = K.hands.find((x) => x.active && x.triggerDown); if (game.lockT <= 0 && (q || (BOT && game.lockT < -1))) { startGame(K.xr && q ? q.side : 'right'); } }
  if (K.hands.some((q) => q.aDown) || (K.desk && K.keys.has('KeyR'))) { layout(); K.sfx.tick(); if (game.state === 'ready') readyBoard(); }
  for (const q of K.hands) q.fist = q === h || q.trigger; poseRacket(h, rdt); racket.g.visible = h.active; racket.g.rotation; hud.mesh.visible = true;
  if (game.state === 'play') {
    game.t -= dt;
    if (game.phase === 'hold') { // 球は反対の手の上に浮かせておく
      ball.live = false; if (o.active || K.desk) t1.copy(o.pos).sub(room.position).add(t2.set(0, 0.09, -0.02)); else t1.set(0, TH + 0.25, TL + 0.05); ball.p.lerp(t1, 0.6); ball.v.set(0, 0, 0); ball.a.set(0, 0, 0); const solo = !o.active && h.triggerDown;
      if (game.t < 0 && (o.triggerDown || solo || (K.desk && K.mouseDown) || (BOT && game.t < -0.4))) { game.phase = 'toss'; game.isServe = true; ball.live = true; ball.v.set(0, Math.max(2.3, o.vel.y), 0); if (K.desk) ball.p.set(sw.x, TH + 0.2, TL + 0.06); ball.a.set(0, -G, 0); ball.s = ball.w = 0; game.tossY = ball.p.y; W(ball.p, t1); trail.reset(t1); K.sfx.whoosh(0.03); o.haptic(0.3, 20); }
    } else if (game.phase === 'foeWait') { O.toss = 0.0001; ball.p.set(O.x + 0.02, TH + 0.27, O.z + 0.45); if (game.t < 0) { game.phase = 'foeToss'; game.t = 0.62; K.tone(660, 0.06, 'sine', 0.05); } }
    else if (game.phase === 'foeToss') { O.toss = 0.62; const k = 1 - game.t / 0.62; ball.p.set(lerp(O.x + 0.02, O.x - 0.2, k), TH + 0.27 + Math.sin(k * Math.PI) * 0.34, lerp(O.z + 0.45, -TL - 0.12, k)); if (game.t <= 0) { O.toss = 0; foeServe(); } }
    else if (game.phase === 'toss' && ball.p.y < game.tossY - 0.35) { game.phase = 'hold'; game.t = 0.15; }
    else if (game.phase === 'point' && game.t <= 0) nextServe(0.6); else if (game.phase === 'end' && game.t <= 0) { finish(); }
    if (ball.live) {
      stepBall(dt); const touchOK = game.phase === 'toss' || (game.phase === 'rally' && game.last === 'O' && game.bounce >= 1);
      if (touchOK && racket.cool <= 0 && racketTouch(ball.pp, ball.p)) playerHit();
      if (O.plan && game.phase === 'rally' && game.last === 'P' && game.fl >= O.plan.t) foeHit();
      W(ball.p, t1); trail.push(t1);
    }
  }
  const vis = game.state === 'play'; ball.m.visible = ball.sh.visible = vis; trail.mesh.visible = vis && ball.live; ball.m.position.copy(ball.p); const on = Math.abs(ball.p.x) < TW && Math.abs(ball.p.z) < TL && ball.p.y > TH; ball.sh.position.set(ball.p.x, on ? TH + 0.004 : 0.008, ball.p.z); ball.sh.scale.setScalar(clamp(1.3 - (ball.p.y - (on ? TH : 0)) * 0.6, 0.5, 1.3));
  if (!game.phase.startsWith('foe')) O.toss = 0; animFoe(rdt);
  for (const m of marks) if (m.material.opacity > 0) { m.material.opacity -= rdt * 1.6; m.scale.addScalar(rdt * 1.6); }
  for (const s of steam) { const k = (s.userData.k + K.t * 0.07) % 1; s.position.set(RX + 4.6 + Math.sin(k * 6 + s.userData.k * 9) * 0.8, 0.2 + k * 2.6, Math.cos(s.userData.k * 20) * 1.1); s.scale.setScalar(1 + k * 2.4); s.material.opacity = 0.2 * Math.sin(k * Math.PI); }
  { const n = room.userData.noren.geometry.attributes.position; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setZ(i, Math.sin(K.t * 1.1 + n.getX(i) * 3) * 0.035); n.needsUpdate = true; }
  fans.position.y = O.cheer > 0 ? Math.abs(Math.sin(K.t * 8)) * 0.05 : 0;
  K.beat.on = vis; K.beat.bpm = 104 + Math.min(24, game.rally * 2); K.beat.level = clamp(Math.floor(game.rally / 4) + 1, 1, 3);
}
layout(); setFoe(); drawHud(); setTimeout(async () => { for (let n = 1; n <= FOES.length; n++) HOK[n] = await human(n); setGuests(); }, 1500); /* 残りの相手も裏で読んでおく */
K.bindOverlay({ vrNote: '立って遊びます。前に 1m・左右に 1.5m ほど空けて、ストラップを手首に付けてください。', onStart: () => { layout(); game.state = 'ready'; game.lockT = 0.4; readyBoard(); }, onEnd: () => { game.state = 'ready'; game.phase = 'idle'; ball.live = false; K.hideBoard(); } });
K.start(update);
if (DEBUG) window.__g = { K, game, ball, racket, O, room, FOES, LV, run: K.run, startGame, foe: () => foe, th: () => TH };
