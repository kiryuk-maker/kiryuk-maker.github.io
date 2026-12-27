import { highLoadStorage } from '../kit/high-load-storage.js';
import { prepareRealism, photoDetail, photoNormal, realIceMaps } from '../kit/realism-vr.js';
await prepareRealism('prism-rally');
import * as THREE from '../kit/vendor/three.module.js';
import { bakeSky } from '../kit/sky.js?v=20261228real1';
import { Model, vmat, texMat, roundBox, lathe, planarUV, instances, rnd, energyMat, blob, makeTrail, slab, tex, SLOW_HMD, tuneSession } from '../kit/gfx.js?v=20261228real1';
import { makeAudio } from '../kit/audio.js?v=20261228real1';
import { makeDemo } from '../kit/demo.js?v=20261228real1';
import { glowSprite } from '../kit/vrkit.js?v=20261228real1';

// ===== 定数 =====
const Q = new URLSearchParams(location.search);
const BOT = Q.has('bot');
const ROOM_W = 3.0, ROOM_H = 3.6, FRONT_Z = -6.0, MISS_Z = 1.3, BACK_Z = 2.0;
const HALF_W = ROOM_W / 2;
const BALL_R = 0.075;
const G = 1.4;               // 月くらいの弱い重力
const MAGNUS = 0.13;         // カーブの効き
const E_WALL = 0.94, E_FLOOR = 0.78, E_FRONT = 0.9, E_PAD = 0.8;
const VMAX = 14;
const ASSIST = 0.65;         // 正面の壁から返る球をプレイヤーの手の届く範囲へ寄せる強さ
const SUB = 8;               // 1フレームを何分割して当たり判定するか
const COLS = 7, ROWS = 5, CELL = 0.4, GAP = 0.025, PITCH = CELL + GAP;
const GRID_X0 = -(COLS * PITCH - GAP) / 2;
const GRID_Y1 = 2.55;   // パネル上端（下端は 0.43m）
const PANEL_FACE = FRONT_Z + 0.06;
const BLADE_R = 0.12, BLADE_OFF = 0.16;
const COLOR = { c: 0x34dcff, a: 0xffa43a, g: 0x4d5566, p: 0xffffff, w: 0xf4f6fb, r: 0xff4fd8, j: 0xffd23a };
const CSS = { c: '#34dcff', a: '#ffa43a', w: '#f4f6fb', r: '#ff4fd8', j: '#ffd23a' };
const FEVER_TIME = 10;

const V3 = THREE.Vector3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ===== レンダラーとシーン =====
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05060c);
scene.fog = new THREE.Fog(0x0a1024, 14, 60);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
if (SLOW_HMD) renderer.xr.setFramebufferScaleFactor(0.9);
const sky = bakeSky(renderer, scene, { top: 0x050818, hor: 0x2c2a66, ground: 0x070a18, exp: 0.42, sun: [0.5, 0.35, -0.8], neb: 0.8, nebA: 0x4a2090, nebB: 0x14508a, stars: 1, milky: 0.4, cloud: 0.3, cloudCov: 0.55, cloudLit: 0x4a4a8a, cloudDark: 0x14163a, city: 1.4, seed: 6.6 },
  { envIntensity: 1.7, panels: [{ p: [0, 6, -2], w: 1, h: 8, c: 0xeaf0ff, i: 9 }, { p: [-5, 3, -3], w: 0.7, h: 5, c: 0x34dcff, i: 8 }, { p: [5, 3, -3], w: 0.7, h: 5, c: 0xffa43a, i: 8 }, { p: [0, 2, 6], w: 5, h: 1, c: 0xff4fd8, i: 4 }] });
scene.add(new THREE.HemisphereLight(0xb8c4ff, 0x2a2450, 0.9));
const sun = new THREE.DirectionalLight(0xf4f6ff, 2.2); sun.position.set(1.2, 14, 3); sun.target.position.set(0, 0, -2.2); sun.castShadow = true;
{ const c = sun.shadow.camera; c.left = c.bottom = -5; c.right = c.top = 5; c.near = 1; c.far = 24; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.015; }
scene.add(sun, sun.target);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.03, 200);
function deskCamera() { camera.position.set(0, 1.55, 1.6); camera.lookAt(0, 1.4, FRONT_Z); }
deskCamera();
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ===== 部屋 =====
function buildRoom() {
  const len = BACK_Z - FRONT_Z, midZ = (BACK_Z + FRONT_Z) / 2;
  // 床：磨いた金属板
  const floor = new THREE.Mesh(planarUV(new THREE.PlaneGeometry(ROOM_W, len).rotateX(-Math.PI / 2).translate(0, 0, midZ), 0.5), texMat('panel', { a: 0x2c3454, b: 0x566088, n: 2, rough: 0.2 }, 1, { metal: 0.8 })); floor.receiveShadow = true; scene.add(floor);
  // 壁と天井：ガラス（外の夜景が見える）
  const glass = new THREE.MeshStandardMaterial({ color: 0x9ab4ff, roughness: 0.06, metalness: 0.9, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(len, ROOM_H), glass); w.rotation.y = -s * Math.PI / 2; w.position.set(s * HALF_W, ROOM_H / 2, midZ); scene.add(w); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, len).rotateX(Math.PI / 2), glass); ceil.position.set(0, ROOM_H, midZ); scene.add(ceil);
  // 正面の壁：パネルのはまる格子
  const front = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_H), texMat('panel', { a: 0x161c34, b: 0x2a3458, n: 4, rough: 0.35 }, [1.5, 1.8], { metal: 0.7 })); front.position.set(0, ROOM_H / 2, FRONT_Z); front.receiveShadow = true; scene.add(front);
  const S = new Model(), gw = COLS * PITCH - GAP, gh = ROWS * PITCH - GAP, gy = GRID_Y1 - gh / 2, st = { c: 0x8e9ac4, r: 0.25, m: 0.95 }, dk = { c: 0x0c1020, r: 0.5, m: 0.4 };
  S.add(new THREE.BoxGeometry(gw + 0.06, gh + 0.06, 0.012), { ...dk, p: [0, gy, FRONT_Z + 0.006] });
  for (const s of [-1, 1]) { S.add(roundBox(0.06, gh + 0.18, 0.09, 0.02, 2), { ...st, p: [s * (gw / 2 + 0.06), gy, FRONT_Z + 0.03] }); S.add(roundBox(gw + 0.18, 0.06, 0.09, 0.02, 2), { ...st, p: [0, gy + s * (gh / 2 + 0.06), FRONT_Z + 0.03] }); for (const t of [-1, 1]) S.add(new THREE.CylinderGeometry(0.035, 0.035, 0.11, 8), { c: 0xe8c060, r: 0.2, m: 1, p: [s * (gw / 2 + 0.06), gy + t * (gh / 2 + 0.06), FRONT_Z + 0.03], rot: [Math.PI / 2, 0, 0] }); }
  // 鉄骨：1m ごとの枠と四隅の梁
  for (let z = FRONT_Z; z <= BACK_Z; z += 2) { for (const s of [-1, 1]) { S.add(roundBox(0.1, ROOM_H + 0.2, 0.12, 0.025, 1), { ...st, p: [s * (HALF_W + 0.07), ROOM_H / 2, z] }); S.add(roundBox(0.34, 0.1, 0.1, 0.02, 1), { ...st, p: [s * (HALF_W - 0.05), ROOM_H + 0.05, z], rot: [0, 0, -s * 0.7] }); } S.add(roundBox(ROOM_W + 0.24, 0.12, 0.12, 0.025, 1), { ...st, p: [0, ROOM_H + 0.08, z] }); }
  for (const s of [-1, 1]) { S.add(new THREE.BoxGeometry(0.16, 0.12, len), { ...dk, c: 0x2a3150, p: [s * (HALF_W + 0.08), -0.02, midZ] }); S.add(new THREE.BoxGeometry(0.12, 0.12, len), { ...st, p: [s * (HALF_W + 0.07), ROOM_H + 0.07, midZ] }); }
  // 外のビル群（足場になる塔の屋上）
  const R = rnd(5); S.add(roundBox(9.2, 0.5, 14, 0.12, 2), { c: 0x1c2138, r: 0.7, p: [0, -0.42, midZ] }); S.add(roundBox(9.3, 0.16, 14.3, 0.05, 1), { c: 0x34dcff, e: 0.9, p: [0, -0.3, midZ] }); const mt = { c: 0x7a86aa, r: 0.4, m: 0.7 }, du = { c: 0x39425f, top: 0x525d82, r: 0.7, m: 0.2 };
  const ac1 = (x, z, r) => { S.add(roundBox(1.1, 0.9, 1.1, 0.05, 2), { ...du, c: 0x8a94ae, top: 0xb0b8ce, p: [x, 0.28, z], rot: [0, r, 0] }); S.add(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 24), { c: 0x1a1e2e, r: 0.6, p: [x, 0.76, z] }); for (let k = 0; k < 4; k++) S.add(new THREE.TorusGeometry(0.1 + k * 0.1, 0.012, 5, 24), { ...mt, p: [x, 0.8, z], rot: [Math.PI / 2, 0, 0] }); for (let k = 0; k < 5; k++) S.add(new THREE.BoxGeometry(0.9, 0.04, 1.13), { c: 0x39425f, r: 0.6, p: [x, 0.02 + k * 0.13, z], rot: [0, r, 0] }); };
  ac1(-2.9, -4.6, 0.1); ac1(-3.0, -3.1, -0.05); ac1(3.0, -4.9, 0); ac1(2.9, 0.6, 0.2);
  for (const [x, z] of [[-3.3, 1.2], [3.2, -2.2]]) { S.add(new THREE.CylinderGeometry(0.62, 0.62, 1.4, 24), { c: 0x8a5a3c, top: 0xb07a52, r: 0.85, p: [x, 1.35, z] }); S.add(new THREE.ConeGeometry(0.72, 0.45, 24), { c: 0x4a5270, r: 0.5, m: 0.5, p: [x, 2.27, z] }); for (let k = 0; k < 3; k++) S.add(new THREE.TorusGeometry(0.63, 0.02, 6, 28), { ...mt, p: [x, 0.85 + k * 0.5, z], rot: [Math.PI / 2, 0, 0] }); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.78; S.add(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), { ...mt, p: [x + Math.cos(a) * 0.45, 0.25, z + Math.sin(a) * 0.45] }); } }
  S.add(roundBox(1.5, 1.6, 1.8, 0.06, 1), { ...du, p: [-3.3, 0.6, -0.9] }); S.add(new THREE.BoxGeometry(0.06, 1.2, 0.7), { c: 0x2a3150, r: 0.5, m: 0.4, p: [-2.54, 0.45, -0.9] }); S.add(new THREE.BoxGeometry(0.08, 0.14, 0.3), { c: 0xffd9a0, e: 2.2, p: [-2.52, 1.2, -0.9] }); // 階段室
  for (const s of [-1, 1]) { S.add(new THREE.CylinderGeometry(0.03, 0.05, 3.6, 8), { ...mt, p: [s * 4.1, 1.6, -7.6] }); for (let k = 0; k < 3; k++) S.add(new THREE.CylinderGeometry(0.015, 0.015, 0.8 - k * 0.2, 5), { ...mt, p: [s * 4.1, 2.4 + k * 0.35, -7.6], rot: [0, 0, Math.PI / 2] }); S.add(new THREE.SphereGeometry(0.07, 10, 8), { c: 0xff3030, e: 4, p: [s * 4.1, 3.45, -7.6] });
    for (let k = 0; k < 11; k++) S.add(new THREE.CylinderGeometry(0.022, 0.022, 1.0, 6), { ...mt, p: [s * 4.45, 0.3, -8.8 + k * 1.36] }); for (const y of [0.4, 0.8]) S.add(new THREE.CylinderGeometry(0.022, 0.022, 13.7, 6), { ...mt, p: [s * 4.45, y, midZ], rot: [Math.PI / 2, 0, 0] }); } for (let k = 0; k < 8; k++) S.add(new THREE.CylinderGeometry(0.022, 0.022, 1.0, 6), { ...mt, p: [-4.4 + k * 1.257, 0.3, 4.85] }); for (const y of [0.4, 0.8]) S.add(new THREE.CylinderGeometry(0.022, 0.022, 8.9, 6), { ...mt, p: [0, y, 4.85], rot: [0, 0, Math.PI / 2] });
  { // 後ろの看板
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 384; const x = cv.getContext('2d'); x.fillStyle = '#0a0c1c'; x.fillRect(0, 0, 1024, 384); const gr = x.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#34dcff'); gr.addColorStop(0.5, '#ff4fd8'); gr.addColorStop(1, '#ffa43a'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#ff4fd8'; x.shadowBlur = 44; x.fillStyle = gr; x.font = 'italic 900 190px system-ui'; x.fillText('PRISM', 512, 125); x.font = 'italic 900 150px system-ui'; x.fillText('RALLY', 512, 280); x.shadowBlur = 0; x.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 384; i += 5) x.fillRect(0, i, 1024, 2);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.4), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false })); m.position.set(0, 3.2, 8.6); m.rotation.y = Math.PI; scene.add(m); S.add(roundBox(6.8, 2.8, 0.25, 0.08, 1), { ...du, p: [0, 3.2, 8.78] }); for (const s of [-1, 1]) S.add(new THREE.CylinderGeometry(0.09, 0.09, 6, 10), { ...mt, p: [s * 2.4, -0.6, 8.8] }); S.add(roundBox(9, 4, 4, 0.2, 1), { c: 0x1c2138, r: 0.7, p: [0, -3.2, 9.5] }); }

  const sm = photoDetail(S.mesh(),'metal',1.3,.34); sm.castShadow = false; scene.add(sm);
  // HIGH_LOAD_VENUE: real rooftop mechanical fixtures, chunky glass mullions and bracing.
  { const D=new Model(), painted={c:0x8797ab,m:.35,r:.45}, steel={c:0xb5c6dd,m:.94,r:.31}, black={c:0x131a29,m:.3,r:.68};
    for(const sx of [-1,1]){
      for(let i=0;i<4;i++){
        const z=FRONT_Z+1+i*2.0,x=sx*(HALF_W+.17);
        D.add(roundBox(.17,.32,.18,.025,2),{...steel,p:[x,.32,z]});D.add(roundBox(.17,.32,.18,.025,2),{...steel,p:[x,ROOM_H-.34,z]});
        for(const y of [.22,.41,ROOM_H-.44,ROOM_H-.25])D.add(new THREE.CylinderGeometry(.026,.026,.035,8),{...black,p:[x-sx*.095,y,z],rot:[0,0,Math.PI/2]});
        D.add(roundBox(.24,.10,1.45,.02,1),{...steel,p:[sx*(HALF_W+.20),ROOM_H+.13,z]});
        D.add(new THREE.CylinderGeometry(.034,.034,1.8,12),{...painted,p:[sx*(HALF_W+.18),3.38,z],rot:[Math.PI/2,0,0]});
      }
      for(const z of [-4.8,-3.2,-1.2,.8]){
        const x=sx*2.38;
        D.add(roundBox(.52,.65,.86,.045,2),{...painted,p:[x,.12,z]});
        // Realistic intake openings and individual recessed louvers toward the corridor.
        D.add(new THREE.BoxGeometry(.025,.46,.70),{...black,p:[x-sx*.27,.15,z]});
        for(let k=0;k<7;k++)D.add(roundBox(.035,.035,.68,.005,1),{...steel,p:[x-sx*.291,-.04+k*.06,z],rot:[0,0,sx*.23]});
        D.add(roundBox(.58,.06,.9,.016,2),{...steel,p:[x,.47,z]});
        for(const j of [-1,1])D.add(new THREE.CylinderGeometry(.024,.024,.028,8),{...black,p:[x-sx*.29,.42,z+j*.34],rot:[0,0,Math.PI/2]});
      }
      // Cable trays and conduits fixed to rooftop outside glass, no overlap with the play field.
      D.add(new THREE.BoxGeometry(.24,.12,7.8),{...black,p:[sx*1.93,-.02,-2]});
      for(let i=0;i<24;i++)D.add(new THREE.BoxGeometry(.32,.025,.07),{...steel,p:[sx*1.93,.055,-5.8+i*.32]});
      for(const x of [2.0,2.14])D.add(new THREE.CylinderGeometry(.032,.032,7.6,8),{...painted,p:[sx*x,.10,-2],rot:[Math.PI/2,0,0]});
    }
    // Machined cross-braces and rectangular ceiling luminaire housings over the glass.
    for(let i=0;i<4;i++){
      const z=FRONT_Z+1.05+i*2;
      D.add(roundBox(1.8,.09,.22,.018,2),{...steel,p:[0,ROOM_H+.095,z]});
      D.add(new THREE.BoxGeometry(1.52,.035,.10),{c:0xd0e7ff,e:1.75,r:.32,p:[0,ROOM_H+.035,z]});
      for(const x of [-1.0,1.0])D.add(roundBox(.34,.13,.27,.025,2),{...black,p:[x,ROOM_H+.12,z]});
    }
    const detail=photoDetail(D.mesh(vmat(),false),'metal',1.9,.38);detail.name='HL_rooftop_mechanical_and_glass_trim';scene.add(detail);
  }
  const win = document.createElement('canvas'); win.width = win.height = 256; const wx = win.getContext('2d'); wx.fillStyle = '#000'; wx.fillRect(0, 0, 256, 256); for (let a = 0; a < 16; a++) for (let b = 0; b < 32; b++) if (R() < 0.42) { wx.fillStyle = R() < 0.65 ? `rgba(255,${190 + R() * 40},${110 + R() * 60},${0.3 + R() * 0.7})` : `rgba(150,210,255,${0.3 + R() * 0.7})`; wx.fillRect(a * 16 + 4, b * 8 + 2, 8, 4); }
  const wt = new THREE.CanvasTexture(win); wt.colorSpace = THREE.SRGBColorSpace; wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(1, 2);
  const tower = instances(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x3a4270, roughness: 0.35, metalness: 0.5, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 0.9 }), 60, (o) => { const a = R() * 6.28, r = 20 + R() * 34, h = 18 + R() ** 2 * 34; o.position.set(Math.sin(a) * r, -34, Math.cos(a) * r - 2); o.rotation.y = Math.floor(R() * 4) * 0.4; o.scale.set(4 + R() * 4, h, 4 + R() * 4); }, false); scene.add(tower);

  // 奥行きが分かるように 1m ごとの枠線と床の線（発光する細い管）
  const L = new Model(), t = 0.012, bx = (w, h, d, x, y, z, M = L) => M.add(new THREE.BoxGeometry(w, h, d), { p: [x, y, z] });
  const ring = (z, M, w) => { for (const s of [-1, 1]) { bx(w, ROOM_H, w, s * (HALF_W - w / 2), ROOM_H / 2, z, M); } bx(ROOM_W, w, w, 0, w / 2 - 0.004, z, M); bx(ROOM_W, w, w, 0, ROOM_H - w / 2, z, M); };
  for (let z = FRONT_Z + 1; z <= BACK_Z; z += 1) ring(z, L, t);
  for (let x = -HALF_W + 0.5; x < HALF_W; x += 0.5) bx(0.006, 0.004, len, x, 0.002, midZ);
  for (const s of [-1, 1]) for (const y of [0, ROOM_H]) bx(t * 1.6, t * 1.6, len, s * (HALF_W - 0.01), Math.abs(y - 0.01), midZ);
  scene.add(new THREE.Mesh(L.build(), lineMat));
  const L2 = new Model(); ring(FRONT_Z + 0.02, L2, 0.03); scene.add(new THREE.Mesh(L2.build(), frontLineMat));
  // 立ち位置の目印
  const mark = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.31, 48), markMat);
  mark.rotation.x = -Math.PI / 2; mark.position.y = 0.008; scene.add(mark);
}
const lineMat = new THREE.MeshBasicMaterial({ color: 0x1f2b4d, toneMapped: false });
const frontLineMat = new THREE.MeshBasicMaterial({ color: 0x5b6ea8, toneMapped: false });
const markMat = new THREE.MeshBasicMaterial({ color: 0x2a3a66, toneMapped: false });
buildRoom();
// 当たるたびに部屋の線が光る（画面全体は光らせない）
const BASE_LINE = new THREE.Color(0x33488a), BASE_FRONT = new THREE.Color(0x5b6ea8), BASE_MARK = new THREE.Color(0x2a3a66);
const pulseCol = new THREE.Color(); let pulseK = 0;
function roomPulse(hex, k = 1) { pulseCol.setHex(hex); pulseK = Math.max(pulseK, k); }
function updateRoom(dt, t) {
  pulseK = Math.max(0, pulseK - dt * 2.5);
  if (game.feverT > 0) pulseCol.setHSL((t * 0.6) % 1, 0.9, 0.6), pulseK = Math.max(pulseK, 0.55 + 0.25 * beatPulse);
  lineMat.color.copy(BASE_LINE).lerp(pulseCol, pulseK * 0.8);
  frontLineMat.color.copy(BASE_FRONT).lerp(pulseCol, pulseK);
  markMat.color.copy(BASE_MARK).lerp(pulseCol, Math.min(1, pulseK + beatPulse * 0.3));
}

// ===== 文字（キャンバス） =====
function canvasPlane(w, h, cw, ch) {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false })); tex.anisotropy = 4;
  return { cv, ctx: cv.getContext('2d'), tex, mesh };
}
const FONT = 'system-ui, "Segoe UI", "Hiragino Sans", "Noto Sans JP", sans-serif';

const hud = canvasPlane(2.9, 0.7, 1024, 248);
hud.mesh.position.set(0, 3.08, FRONT_Z + 0.1); hud.mesh.rotation.x = 0.06; hud.mesh.add(slab(2.9, 0.7)); scene.add(hud.mesh);
const msg = canvasPlane(2.4, 1.2, 1024, 512);
msg.mesh.position.set(0, 1.7, -2.8); msg.mesh.renderOrder = 10; msg.mesh.add(slab(2.4, 1.2)); scene.add(msg.mesh);

// 大きな煽り文字（NICE! / AMAZING!! など）
const hypeP = canvasPlane(3.0, 0.9, 1024, 307);
hypeP.mesh.position.set(0, 2.75, FRONT_Z + 2.2); hypeP.mesh.visible = false; hypeP.mesh.renderOrder = 9; scene.add(hypeP.mesh);
let hypeT = 0, hypeDur = 1;
function hype(text, color, sub = '', dur = 1.1) {
  const { ctx, cv } = hypeP;
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `italic 900 ${sub ? 150 : 170}px ${FONT}`;
  const grad = ctx.createLinearGradient(0, 40, 0, 240);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.55, color); grad.addColorStop(1, color);
  ctx.lineWidth = 18; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText(text, 512, sub ? 120 : 150);
  ctx.fillStyle = grad; ctx.fillText(text, 512, sub ? 120 : 150);
  if (sub) {
    ctx.font = `800 64px ${FONT}`; ctx.lineWidth = 10; ctx.strokeText(sub, 512, 250);
    ctx.fillStyle = '#ffffff'; ctx.fillText(sub, 512, 250);
  }
  hypeP.tex.needsUpdate = true; hypeP.mesh.visible = true; hypeT = dur; hypeDur = dur;
}
function updateHype(dt) {
  if (hypeT <= 0) return;
  hypeT -= dt;
  const age = hypeDur - hypeT;
  const s = age < 0.12 ? 0.4 + (age / 0.12) * 0.85 : age < 0.22 ? 1.25 - (age - 0.12) * 2.5 : 1;   // ポンと弾む
  hypeP.mesh.scale.setScalar(s);
  hypeP.mesh.rotation.z = Math.sin(age * 30) * 0.03 * Math.max(0, 1 - age * 3);
  hypeP.mesh.material.opacity = Math.min(1, hypeT * 3);
  if (hypeT <= 0) hypeP.mesh.visible = false;
}

// 壁に広がる衝撃波
const waves = [];
const waveGeo = (() => { const g = new THREE.RingGeometry(0.5, 1, 56, 6), P = g.attributes.position, c = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getX(i), P.getY(i)), k = r > 0.97 ? 0 : ((r - 0.5) / 0.5) ** 3; c.fill(k, i * 3, i * 3 + 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; })();
for (let i = 0; i < 8; i++) {
  const m = new THREE.Mesh(waveGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  m.visible = false; scene.add(m); waves.push({ m, t: 0, dur: 0.4, size: 1 });
}
let waveIdx = 0;
function shock(pos, hex, size = 1, z = PANEL_FACE + 0.02) {
  const w = waves[waveIdx++ % waves.length];
  w.m.position.set(pos.x, pos.y, z); w.m.material.color.setHex(hex);
  w.m.visible = true; w.t = 0; w.size = size; w.dur = 0.3 + size * 0.15;
}
function updateWaves(dt) {
  for (const w of waves) {
    if (!w.m.visible) continue;
    w.t += dt; const k = w.t / w.dur;
    if (k >= 1) { w.m.visible = false; continue; }
    w.m.scale.setScalar(0.1 + k * w.size); w.m.material.opacity = (1 - k) * 0.9;
  }
}

// ===== ボール =====
const ball = {
  pos: new V3(0, 1.3, -0.7), vel: new V3(), spin: new V3(),
  color: 'w', bank: false, fromPaddle: false, slowT: 0,
};
const ballMat = vmat({ fog: false, envMapIntensity: 1.2 });
const ballMesh = new THREE.Mesh((() => { const M = new Model(); M.add(new THREE.SphereGeometry(BALL_R, 36, 26), { r: 0.15, m: 0.1, e: 0.55 }); for (const r of [[0, 0, 0], [Math.PI / 2, 0, 0], [0, Math.PI / 2, 0]]) M.add(new THREE.TorusGeometry(BALL_R * 0.995, 0.0035, 8, 48), { c: 0xffffff, r: 0.2, m: 0.8, e: 1.6, rot: r }); return M.build(); })(), ballMat);
ballMesh.castShadow = true;
const glow = glowSprite(COLOR.w, 1), glowMat = glow.material; glowMat.opacity = 0.55;
ballMesh.add(glow); scene.add(ballMesh);
const shadow = blob(0.16, 0.55); scene.add(shadow);
// 正面の壁に映るボールの位置（狙いの目安）
const wallDot = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.1, 32),
  new THREE.MeshBasicMaterial({ color: COLOR.w, transparent: true, opacity: 0.0, depthWrite: false }));
wallDot.position.z = PANEL_FACE + 0.005; scene.add(wallDot);
// 尾
const trail = makeTrail(scene, 26, BALL_R * 0.95, COLOR.w, 0.75), trailMat = { color: trail.color };
function setBallColor(k) {
  ball.color = k; ballMat.color.setHex(COLOR[k]); glowMat.color.setHex(COLOR[k]);
  trailMat.color.setHex(COLOR[k]); wallDot.material.color.setHex(COLOR[k]);
}

// ===== パネル =====
let grid = [];
const panelGeo = (() => {
  const M = new Model(), w = CELL - 0.008; M.add(roundBox(w, w, 0.048, 0.014, 2), { c: 0xb8c0d0, r: 0.2, m: 0.55, e: 0.16 });
  for (const s of [1, -1]) { const rot = [s * Math.PI / 2, 0, 0]; // 8 角の宝石カット（表と裏）
    M.add(new THREE.CylinderGeometry(0.115, 0.172, 0.011, 8, 1).rotateY(Math.PI / 8), { c: 0xffffff, r: 0.07, m: 0.15, e: 0.42, p: [0, 0, s * 0.0285], rot, flat: true });
    for (const a of [-1, 1]) for (const b of [-1, 1]) M.add(new THREE.ConeGeometry(0.03, 0.01, 4).rotateY(Math.PI / 4), { c: 0xffffff, r: 0.1, m: 0.3, e: 0.5, p: [a * 0.158, b * 0.158, s * 0.027], rot, flat: true }); }
  return M.build();
})();
const panelGroup = new THREE.Group(); scene.add(panelGroup);
const anims = [];
function cellCenter(r, c) { return new V3(GRID_X0 + c * PITCH + CELL / 2, GRID_Y1 - r * PITCH - CELL / 2, FRONT_Z + 0.03); }
function makeCell(r, c, type) {
  const mesh = new THREE.Mesh(panelGeo, vmat({ color: COLOR[type], envMapIntensity: 1.5 }));
  mesh.position.copy(cellCenter(r, c)); panelGroup.add(mesh);
  return { r, c, type, mesh };
}
function clearGrid() {
  for (const row of grid) for (const cell of row) if (cell) panelGroup.remove(cell.mesh);
  for (const a of anims) panelGroup.remove(a.mesh);
  anims.length = 0;
  grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}
function buildWave(w) {
  clearGrid();
  const rows = Math.min(ROWS, 2 + w);
  const r0 = Math.floor((ROWS - rows) / 2);           // 少ない段は中央の高さに置く
  const grayRate = w >= 2 ? Math.min(0.25, 0.08 + 0.04 * w) : 0;
  for (let r = r0; r < r0 + rows; r++) for (let c = 0; c < COLS; c++) {
    const t = Math.random() < grayRate ? 'g' : (Math.random() < 0.5 ? 'c' : 'a');
    grid[r][c] = makeCell(r, c, t);
  }
  const special = (type) => {
    const r = r0 + Math.floor(Math.random() * rows), c = Math.floor(Math.random() * COLS);
    const cell = grid[r][c]; cell.type = type; cell.mesh.material.color.setHex(COLOR[type]);
  };
  if (w >= 3) for (let i = 0, n = w >= 6 ? 3 : w >= 4 ? 2 : 1; i < n; i++) special('p');
  if (w >= 2 ? Math.random() < 0.6 : true) special('j');     // 金の JACKPOT パネル
}
function remaining() { let n = 0; for (const row of grid) for (const c of row) if (c) n++; return n; }
function flood(start) {
  const out = [], seen = new Set([start]), q = [start];
  while (q.length) {
    const cell = q.pop(); out.push(cell);
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = grid[cell.r + dr]?.[cell.c + dc];
      if (n && !seen.has(n) && n.type === start.type) { seen.add(n); q.push(n); }
    }
  }
  return out;
}
function flipCell(cell, type, delay = 0) {
  cell.type = type;
  anims.push({ mesh: cell.mesh, kind: 'flip', t: -delay, dur: 0.22, color: COLOR[type], done: false });
}
function breakCell(cell, delay) {
  grid[cell.r][cell.c] = null;
  anims.push({ mesh: cell.mesh, kind: 'break', t: -delay, dur: 0.28, color: COLOR[cell.type === 'p' ? 'p' : cell.type] });
}
function updateAnims(dt) {
  for (let i = anims.length - 1; i >= 0; i--) {
    const a = anims[i]; a.t += dt;
    if (a.t < 0) continue;
    const k = Math.min(1, a.t / a.dur);
    if (a.kind === 'flip') {
      a.mesh.rotation.y = Math.PI * k;
      if (k >= 0.5 && !a.done) { a.mesh.material.color.setHex(a.color); a.done = true; }
      if (k >= 1) { a.mesh.rotation.y = 0; anims.splice(i, 1); }
    } else {
      if (!a.burst) { a.burst = true; burst(a.mesh.position, a.color, game.feverT > 0 ? 16 : 11); }
      a.mesh.scale.setScalar(1 - k); a.mesh.position.z = FRONT_Z + 0.03 + k * 0.4;
      if (k >= 1) { panelGroup.remove(a.mesh); a.mesh.material.dispose(); anims.splice(i, 1); }
    }
  }
  // プリズムは虹色、JACKPOT はきらめく。全パネルが曲の拍に合わせて弾む
  const t = performance.now() / 1000;
  const beatS = 1 + beatPulse * 0.07;
  for (const row of grid) for (const c of row) {
    if (!c || anims.some(a => a.mesh === c.mesh)) continue;
    c.mesh.scale.set(beatS, beatS, 1);
    if (c.type === 'p') c.mesh.material.color.setHSL((t * 0.25 + c.c * 0.1) % 1, 0.6, 0.82);
    else if (c.type === 'j') c.mesh.material.color.setHSL(0.13, 1, 0.5 + 0.18 * Math.sin(t * 9 + c.c));
    else if (game.feverT > 0) c.mesh.material.color.setHex(COLOR[c.type]).offsetHSL(0, 0, 0.12 * Math.sin(t * 12 + c.r + c.c));
  }
}

// ===== 破片 =====
const PCOUNT = 420;
const shardGeo = (() => { const M = new Model(); M.add(new THREE.TetrahedronGeometry(0.042), { r: 0.1, m: 0.3, e: 0.5, s: [1, 1.5, 0.6], flat: true }); return M.build(); })();
const confGeo = (() => { const M = new Model(); M.add(new THREE.BoxGeometry(0.06, 0.035, 0.003), { r: 0.4, e: 0.25 }); return M.build(); })();
const partIM = [shardGeo, confGeo].map((g) => { const m = new THREE.InstancedMesh(g, vmat({ fog: false }), PCOUNT); m.frustumCulled = false; const z = new THREE.Matrix4().makeScale(0, 0, 0), c = new THREE.Color(1, 1, 1); for (let i = 0; i < PCOUNT; i++) { m.setMatrixAt(i, z); m.setColorAt(i, c); } scene.add(m); return m; });
const parts = Array.from({ length: PCOUNT }, (_, i) => ({ i, k: 0, o: new THREE.Object3D(), on: false, v: new V3(), life: 0, g: 6, drag: 0, s: 1 }));
const partCol = new THREE.Color(), partZero = new THREE.Matrix4().makeScale(0, 0, 0);
function partOn(q, kind, hex, s) { if (q.on && q.k !== kind) { partIM[q.k].setMatrixAt(q.i, partZero); } q.k = kind; q.on = true; q.s = s; partIM[kind].setColorAt(q.i, partCol.setHex(hex)); partIM[kind].instanceColor.needsUpdate = true; }
let partIdx = 0;
function burst(p, color, n, power = 1) {
  for (let i = 0; i < n; i++) {
    const q = parts[partIdx++ % PCOUNT];
    q.g = 6; q.drag = 0; partOn(q, 0, color, 0.6 + Math.random() * 0.9); q.o.position.copy(p); q.o.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    q.v.set((Math.random() - 0.5) * 5, Math.random() * 4 - 0.5, 1 + Math.random() * 4).multiplyScalar(power); q.life = 0.7 + Math.random() * 0.5;
  }
}
// 紙吹雪（WAVE クリア・JACKPOT・FEVER）
function confetti(n, colors, nearZ = -1.5) {
  for (let i = 0; i < n; i++) {
    const q = parts[partIdx++ % PCOUNT];
    q.g = 0.9; q.drag = 1.6; partOn(q, 1, colors[i % colors.length], 1);
    q.o.position.set((Math.random() - 0.5) * ROOM_W, ROOM_H - 0.1 - Math.random() * 0.4, lerp(FRONT_Z + 0.5, nearZ, Math.random()));
    q.v.set((Math.random() - 0.5) * 1.5, -Math.random() * 0.5, (Math.random() - 0.5) * 1.5); q.life = 2.2 + Math.random() * 1.5;
  }
}
function updateParts(dt) {
  for (const q of parts) {
    if (!q.on) continue;
    q.life -= dt; if (q.life <= 0) { q.on = false; partIM[q.k].setMatrixAt(q.i, partZero); partIM[q.k].instanceMatrix.needsUpdate = true; continue; }
    q.v.y -= q.g * dt; if (q.drag) q.v.multiplyScalar(Math.exp(-q.drag * dt));
    q.o.position.addScaledVector(q.v, dt); q.o.rotation.x += dt * 6; q.o.rotation.y += dt * 4; q.o.scale.setScalar(q.s * Math.min(1, q.life * 2.5)); q.o.updateMatrix();
    partIM[q.k].setMatrixAt(q.i, q.o.matrix); partIM[q.k].instanceMatrix.needsUpdate = true;
  }
}

// ===== 得点ポップアップ =====
const pops = [];
for (let i = 0; i < 6; i++) {
  const p = canvasPlane(2.4, 0.6, 512, 128); p.mesh.visible = false; scene.add(p.mesh);
  pops.push({ ...p, life: 0 });
}
let popIdx = 0;
function popup(pos, text, color) {
  const p = pops[popIdx++ % pops.length];
  const { ctx, cv } = p; ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.font = `italic 900 ${text.length > 14 ? 52 : 66}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(text, 256, 64);
  ctx.fillStyle = color; ctx.fillText(text, 256, 64); p.tex.needsUpdate = true;
  p.mesh.position.set(clamp(pos.x, -0.6, 0.6), clamp(pos.y, 0.6, 2.6), FRONT_Z + 0.5);
  p.mesh.visible = true; p.life = 1.3; p.mesh.scale.setScalar(0.5);
}
function updatePops(dt) {
  for (const p of pops) {
    if (!p.mesh.visible) continue;
    p.life -= dt; if (p.life <= 0) { p.mesh.visible = false; continue; }
    p.mesh.position.y += dt * 0.35; p.mesh.material.opacity = Math.min(1, p.life * 1.5);
    p.mesh.scale.setScalar(Math.min(1.15, p.mesh.scale.x + dt * 6));
  }
}

// ===== 音 =====
const snd = makeAudio({ song: 'prism', music: 'synth', amb: ['city', 'wind'], reverb: [1.5, 0.16], seed: 41 }); snd.keep = () => renderer.xr.isPresenting; if (!/[?&]bot/.test(location.search)) snd.auto();
const audio = snd.open, tone = snd.tone, noise = snd.noise, fx = snd.fx;
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36];
const note = (i) => 2 ** ((PENTA[i % PENTA.length] + 12 * Math.floor(i / PENTA.length)) / 12);
const sfx = {
  // ラリーが続くほど打球音の音程が上がっていく
  paddle: (s, rally) => { const f = 262 * note(Math.min(rally, 20)); tone(f, 0.14, 'triangle', 0.2); tone(f * 2, 0.08, 'sine', 0.08); fx.punch(0.25 + s * 0.035); fx.energy(0.15 + s * 0.03); },
  coin: (n = 1) => { for (let i = 0; i < n; i++) { tone(1976, 0.06, 'square', 0.07, i * 0.07); tone(2637, 0.22, 'square', 0.07, i * 0.07 + 0.06); } },
  multUp: (m) => { tone(523 * note(m), 0.12, 'sawtooth', 0.09); tone(523 * note(m + 2), 0.2, 'sawtooth', 0.09, 0.08); },
  fever: () => snd.jingle.fever(),
  jackpot: () => { for (let i = 0; i < 14; i++) tone(784 * note(i % 7), 0.1, 'square', 0.08, i * 0.06); sfx.coin(6); fx.boom(0.8); },
  wall: () => fx.thud(0.45),
  side: () => { tone(520, 0.06, 'sine', 0.07); tone(1570, 0.1, 'sine', 0.03); },
  flip: () => tone(660, 0.07, 'square', 0.06, 0, 1.5),
  pop: (n) => { for (let i = 0; i < Math.min(n, 12); i++) tone(523.25 * 2 ** (PENTA[i] / 12), 0.18, 'triangle', 0.12, i * 0.045); fx.glass(Math.min(1.2, 0.4 + n * 0.12)); if (n >= 5) fx.boom(0.5); },
  prism: () => { for (let i = 0; i < 6; i++) tone(880 * 2 ** (i * 4 / 12), 0.25, 'sine', 0.1, i * 0.03); },
  miss: () => { tone(300, 0.5, 'sawtooth', 0.1, 0, 0.3); snd.duck(0.3, 0.6); },
  clear: () => { [0, 4, 7, 12].forEach((s, i) => tone(392 * 2 ** (s / 12), 0.6, 'triangle', 0.12, i * 0.09)); fx.cheer(0.5, 1.6); },
};

// BGM：キック・ハイハット・ベース。倍率と FEVER でテンポと音数が増える
let nextBeat = 0, beatN = 0, beatPulse = 0;
function updateMusic(dt) {
  beatPulse = Math.max(0, beatPulse - dt * 4);
  const ac = snd.ac, playing = ac && !forceDt && (game.state === 'live' || game.state === 'serve' || game.state === 'clear');
  if (!forceDt) snd.calm(!playing); if (!playing) { nextBeat = 0; beatN = 0; return; }
  const fever = game.feverT > 0, m = mult();
  const bpm = fever ? 156 : 112 + m * 3;
  const step = 60 / bpm / 2;                       // 8分音符
  if (nextBeat < ac.currentTime) nextBeat = ac.currentTime + 0.05;
  while (nextBeat < ac.currentTime + 0.12) {
    const when = nextBeat - ac.currentTime, i = beatN++;
    snd.beat(i, when, step, fever ? 4 : m >= 6 ? 3 : m >= 3 ? 2 : m >= 2 ? 1 : 0);
    if (i % 2 === 0) { setTimeout(() => { beatPulse = 1; }, when * 1000); }
    nextBeat += step;
  }
}

// ===== パドル =====
const energyMats = [], paddleMat = vmat(), paddleGeo = (() => {
  const M = new Model(), st = { c: 0xc4cee8, r: 0.2, m: 1 }, dk = { c: 0x20263c, r: 0.5, m: 0.5 };
  M.add(new THREE.TorusGeometry(BLADE_R + 0.005, 0.0085, 12, 64).rotateY(Math.PI / 2), { ...st, p: [0, 0, -BLADE_OFF] });
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 1.05; M.add(roundBox(0.024, 0.02, 0.032, 0.006, 2), { ...dk, p: [0, Math.sin(a) * (BLADE_R + 0.006), -BLADE_OFF - Math.cos(a) * (BLADE_R + 0.006)], rot: [-a, 0, 0] }); }
  for (const s of [-1, 1]) M.add(new THREE.CylinderGeometry(0.0065, 0.008, 0.062, 10), { ...st, p: [0, s * 0.022, -0.033], rot: [Math.PI / 2 - s * 0.42, 0, 0] });
  M.add(lathe([[0, -0.062], [0.018, -0.06], [0.0205, -0.052], [0.0185, -0.03], [0.0165, 0.01], [0.018, 0.04], [0.0205, 0.05], [0.0165, 0.058], [0, 0.06]], 24), { ...dk, r: 0.8, m: 0.1, p: [0, 0, 0.035], rot: [-Math.PI / 2, 0, 0] });
  for (let i = 0; i < 8; i++) M.add(new THREE.TorusGeometry(0.0182, 0.0019, 6, 22), { c: 0x3a4468, r: 0.7, p: [0, 0, 0.004 + i * 0.0095] });
  for (const z of [-0.014, 0.088]) M.add(new THREE.TorusGeometry(0.0205, 0.0028, 8, 26), { c: 0xe8c060, r: 0.2, m: 1, p: [0, 0, z] });
  return M.build();
})();
function makePaddleMesh() {
  const g = new THREE.Group();
  const bladeMat = energyMat(COLOR.c, { base: 0.34, power: 1.6, hex: 26, opacity: 0.85 }); bladeMat.color = bladeMat.uniforms.uC.value; energyMats.push(bladeMat);
  const blade = new THREE.Group(); blade.position.set(0, 0, -BLADE_OFF); // 打つ面の法線は X 軸
  const disc = new THREE.Mesh(new THREE.CircleGeometry(BLADE_R, 48).rotateY(0), bladeMat); disc.rotation.y = Math.PI / 2; blade.add(disc);
  const rimMat = new THREE.MeshBasicMaterial({ color: COLOR.c, toneMapped: false });
  blade.add(new THREE.Mesh(new THREE.TorusGeometry(BLADE_R - 0.004, 0.0045, 8, 56).rotateY(Math.PI / 2), rimMat));
  const body = new THREE.Mesh(paddleGeo, paddleMat); body.castShadow = true;
  g.add(blade, body);
  return { g, blade, bladeMat, rimMat };
}
function makePaddle(parent, colorKey) {
  const m = makePaddleMesh(); parent.add(m.g);
  const p = { ...m, color: colorKey, curC: new V3(), prevC: new V3(), curN: new V3(1, 0, 0), prevN: new V3(1, 0, 0),
    vel: new V3(), lastD: null, cool: 0, active: false, fresh: true, source: null };
  setPaddleColor(p, colorKey);
  return p;
}
function setPaddleColor(p, k) { p.color = k; p.bladeMat.color.setHex(COLOR[k]); p.rimMat.color.setHex(COLOR[k]); }
function readPaddle(p, dt) {
  p.blade.updateWorldMatrix(true, false);
  p.prevC.copy(p.curC); p.prevN.copy(p.curN);
  p.blade.getWorldPosition(p.curC);
  p.curN.setFromMatrixColumn(p.blade.matrixWorld, 0).normalize();
  if (p.fresh) { p.prevC.copy(p.curC); p.prevN.copy(p.curN); p.lastD = null; p.fresh = false; }
  p.vel.subVectors(p.curC, p.prevC).divideScalar(Math.max(dt, 1e-3));
  p.cool = Math.max(0, p.cool - dt);
}

// VR コントローラー
const vrPaddles = [];
for (let i = 0; i < 2; i++) {
  const grip = renderer.xr.getControllerGrip(i);
  scene.add(grip);
  const p = makePaddle(grip, i === 0 ? 'c' : 'a');
  p.grip = grip; p.g.visible = false;
  grip.addEventListener('connected', (e) => {
    p.source = e.data; p.fresh = true; p.g.visible = true;
    setPaddleColor(p, e.data.handedness === 'left' ? 'c' : 'a');
  });
  grip.addEventListener('disconnected', () => { p.source = null; p.g.visible = false; p.active = false; });
  vrPaddles.push(p);
}
function haptic(p, v, ms) {
  try { p.source?.gamepad?.hapticActuators?.[0]?.pulse?.(v, ms); } catch (_) { /* 未対応 */ }
}

// PC 用パドル（マウス）
const deskRoot = new THREE.Group(); scene.add(deskRoot);
const deskAim = new V3(), XAXIS = new V3(1, 0, 0), bladeOff = new V3();
const deskPaddle = makePaddle(deskRoot, 'a');
let deskMode = false;
const mouse = new THREE.Vector2(0, -0.1);
let mouseDown = false, deskZ = -0.45;
const ray = new THREE.Raycaster();
addEventListener('pointermove', (e) => { mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); });
addEventListener('pointerdown', (e) => { if (!deskMode) return; audio(); if (e.button === 2) toggleDeskColor(); else mouseDown = true; });
addEventListener('pointerup', () => { mouseDown = false; });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (e.code === 'Space' && deskMode) { toggleDeskColor(); e.preventDefault(); } });
function toggleDeskColor() { setPaddleColor(deskPaddle, deskPaddle.color === 'c' ? 'a' : 'c'); }
function updateDesk(dt) {
  let tx, ty, swing = mouseDown;
  if (BOT) {
    swing = game.state !== 'live' ? (bob % 1.2) > 0.6 : (ball.vel.z > 0 && ball.pos.z > -1.6);
    tx = ball.pos.x; ty = ball.pos.y;
    deskAim.set(Math.sin(bob * 1.3) * 0.25, 0.08 + Math.sin(bob * 0.7) * 0.1, -1);
    if (ball.fromPaddle === false && ball.vel.z > 0 && ball.pos.z > -1.6 && Math.random() < 0.02) toggleDeskColor();
  } else {
    ray.setFromCamera(mouse, camera);
    const o = ray.ray.origin, d = ray.ray.direction, t = (deskZ - o.z) / d.z;
    tx = o.x + d.x * t; ty = o.y + d.y * t;
    deskAim.set(clamp(tx, -1.3, 1.3) * 0.12, 0.1, -1);   // 少し上向き・端では外へ
  }
  deskZ = lerp(deskZ, swing ? -1.0 : -0.45, Math.min(1, dt * 22));
  deskRoot.quaternion.setFromUnitVectors(XAXIS, deskAim.normalize());
  bladeOff.set(0, 0, -BLADE_OFF).applyQuaternion(deskRoot.quaternion);
  deskRoot.position.set(clamp(tx, -1.3, 1.3), clamp(ty, 0.25, 2.8), deskZ).sub(bladeOff);
}

// ===== ゲームの状態 =====
const game = {
  state: 'title', score: 0, shown: 0, lives: 3, wave: 1, rally: 0, lockT: 0, timer: 0,
  gauge: 0, feverT: 0, record: false, lastPaddle: null,
  best: Number(highLoadStorage.getItem('prismRallyBest') || 0),
};
const MAX_MULT = 10;
const mult = () => Math.min(MAX_MULT, 1 + Math.floor(game.rally / 3));
const vMin = () => Math.min(7.5, 4 + 0.35 * (game.wave - 1));
const head = new V3();
function getHead() {
  if (renderer.xr.isPresenting) { camera.getWorldPosition(head); head.y = Math.max(head.y, 1.0); }
  else head.set(0, 1.45, 0);
  return head;
}
const servePos = new V3();
function ballToServe() {
  const h = getHead();
  servePos.set(clamp(h.x, -1.0, 1.0), h.y - 0.35, renderer.xr.isPresenting ? h.z - 0.55 : -0.8);
  ball.pos.copy(servePos); ball.vel.set(0, 0, 0); ball.spin.set(0, 0, 0);
  ball.fromPaddle = false; ball.bank = false; ball.slowT = 0;
  setBallColor('w');
  trail.reset(servePos);
}
function startGame() {
  game.score = 0; game.shown = 0; game.lives = 3; game.wave = 1; game.rally = 0;
  game.gauge = 0; game.feverT = 0; game.record = false; game.maxRally = 0;
  buildWave(1); drawHud(); showMsg(null);
}

function drawHud() {
  const { ctx, cv } = hud;
  ctx.clearRect(0, 0, cv.width, cv.height);
  { const hg = ctx.createLinearGradient(0, 0, 0, cv.height); hg.addColorStop(0, 'rgba(58,74,124,.5)'); hg.addColorStop(0.5, 'rgba(10,13,28,.5)'); hg.addColorStop(1, 'rgba(6,8,18,.6)'); ctx.fillStyle = hg; ctx.beginPath(); ctx.roundRect(8, 8, cv.width - 16, cv.height - 16, 14); ctx.fill(); }
  ctx.textBaseline = 'middle';
  ctx.font = `800 92px ${FONT}`; ctx.fillStyle = game.shown < game.score ? '#ffe066' : '#ffffff'; ctx.textAlign = 'left';
  ctx.fillText(String(Math.floor(game.shown)).padStart(8, '0'), 36, 82);
  const m = mult();
  ctx.textAlign = 'center'; ctx.fillStyle = m >= MAX_MULT ? '#ff4fd8' : m > 1 ? '#ffe066' : '#5d6782';
  ctx.fillText(m >= MAX_MULT ? 'MAX' : `×${m}`, 620, 82);
  ctx.textAlign = 'right'; ctx.fillStyle = '#9fb0d8'; ctx.font = `700 64px ${FONT}`;
  ctx.fillText(`WAVE ${game.wave}`, 990, 82);
  ctx.textAlign = 'left'; ctx.font = `700 52px ${FONT}`;
  ctx.fillStyle = '#ff6b8a'; ctx.fillText('●'.repeat(Math.max(0, game.lives)) + '○'.repeat(Math.max(0, 3 - game.lives)), 36, 190);
  // FEVER ゲージ
  const gx = 250, gw = 500, gy = 168, gh = 44;
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.roundRect(gx, gy, gw, gh, gh / 2); ctx.fill();
  const fv = game.feverT > 0, k = fv ? game.feverT / FEVER_TIME : game.gauge;
  const gr = ctx.createLinearGradient(gx, 0, gx + gw, 0);
  gr.addColorStop(0, '#34dcff'); gr.addColorStop(0.5, '#ff4fd8'); gr.addColorStop(1, '#ffd23a');
  if (k > 0.01) { ctx.save(); ctx.beginPath(); ctx.roundRect(gx, gy, gw, gh, gh / 2); ctx.clip(); ctx.fillStyle = gr; ctx.fillRect(gx, gy, gw * k, gh); const gs = ctx.createLinearGradient(0, gy, 0, gy + gh); gs.addColorStop(0, 'rgba(255,255,255,.55)'); gs.addColorStop(0.45, 'rgba(255,255,255,.05)'); gs.addColorStop(1, 'rgba(0,0,0,.35)'); ctx.fillStyle = gs; ctx.fillRect(gx, gy, gw * k, gh); ctx.restore(); }
  ctx.textAlign = 'center'; ctx.font = `italic 900 38px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.fillText(fv ? 'FEVER!!' : k >= 0.999 ? 'READY' : 'FEVER', gx + gw / 2, gy + gh / 2 + 2);
  ctx.textAlign = 'right'; ctx.font = `700 40px ${FONT}`; ctx.fillStyle = '#7d89a8';
  ctx.fillText(`RALLY ${game.rally}`, 990, 172); ctx.fillText(`BEST ${game.best}`, 990, 218);
  hud.tex.needsUpdate = true;
}
let msgT = 0;
function showMsg(lines, dur = 0) {
  const { ctx, cv } = msg;
  ctx.clearRect(0, 0, cv.width, cv.height);
  msg.mesh.visible = !!lines; msgT = dur;
  if (!lines) return;
  ctx.fillStyle = 'rgba(6,8,18,.72)';
  ctx.beginPath(); ctx.roundRect(8, 8, cv.width - 16, cv.height - 16, 36); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const gap = cv.height / (lines.length + 1);
  lines.forEach(([text, size, color], i) => {
    ctx.font = `800 ${size}px ${FONT}`; ctx.fillStyle = color || '#e8ecf5';
    ctx.fillText(text, cv.width / 2, gap * (i + 1));
  });
  msg.tex.needsUpdate = true;
}
function titleMsg() {
  showMsg([
    ['PRISM RALLY', 104, '#ffffff'],
    ['浮いているボールを打つと開始', 46, '#ffe066'],
    ['左手＝シアン　右手＝アンバー', 40, '#9fb0d8'],
    ['同じ色 → 塊ごと割れる　違う色 → 塗り替え', 40, '#9fb0d8'],
    ['ゲージ満タンで FEVER！　金のパネルは JACKPOT', 40, '#ff8ee6'],
  ]);
}

const demo = makeDemo({ scene, anim: (m) => energyMats.push(m) }, 'prism'); // ガラスの向こうでお手本を見せる
const dbg = { front: [] };
// ===== 当たり =====
const tmp = new V3(), tmp2 = new V3(), nrm = new V3(), ctr = new V3(), acc = new V3();
function canHit() {
  if (game.state === 'clear') return false;
  if (game.state === 'over' && game.lockT > 0) return false;
  return true;
}
function checkPaddle(p, a) {
  if (!p.active || p.cool > 0 || !canHit()) return;
  ctr.lerpVectors(p.prevC, p.curC, a);
  nrm.lerpVectors(p.prevN, p.curN, a).normalize();
  tmp.subVectors(ball.pos, ctr);
  const d = tmp.dot(nrm);
  const radial = tmp2.copy(tmp).addScaledVector(nrm, -d).length();
  const prev = p.lastD; p.lastD = d;
  if (radial > BLADE_R + BALL_R * 0.6) return;
  const crossed = prev !== null && Math.sign(prev) !== Math.sign(d) && Math.abs(prev) < 0.4;
  if (Math.abs(d) > BALL_R + 0.012 && !crossed) return;
  const side = crossed ? Math.sign(prev) || 1 : Math.sign(d) || 1;
  nrm.multiplyScalar(side);
  const rel = tmp.subVectors(ball.vel, p.vel);
  const vn = rel.dot(nrm);
  if (vn >= 0) return;
  const vt = tmp2.copy(rel).addScaledVector(nrm, -vn);
  ball.spin.crossVectors(vt, nrm).multiplyScalar(1.0);
  ball.vel.copy(p.vel).addScaledVector(nrm, -E_PAD * vn).addScaledVector(vt, 0.55);
  if (ball.vel.z > -2.0) ball.vel.z = -2.0;        // 必ず正面の壁へ向かう
  const s = ball.vel.length();
  ball.vel.multiplyScalar(clamp(s, vMin(), VMAX) / s);
  tmp.subVectors(ball.pos, ctr);
  tmp.addScaledVector(nrm, -tmp.dot(nrm));          // 面に沿った位置はそのまま、面の外へ押し出す
  ball.pos.copy(ctr).add(tmp).addScaledVector(nrm, BALL_R + 0.014);
  p.cool = 0.15; p.lastD = null;
  onPaddleHit(p, s);
}
function onPaddleHit(p, speed) {
  if (game.state === 'title' || game.state === 'over') startGame();
  game.state = 'live';
  const before = mult();
  game.rally++; game.maxRally = Math.max(game.maxRally || 0, game.rally);
  setBallColor(game.feverT > 0 ? 'r' : p.color);
  ball.fromPaddle = true; ball.bank = false; game.lastPaddle = p;
  sfx.paddle(Math.min(speed, 14), game.rally);
  haptic(p, clamp(0.35 + speed / 18, 0.35, 1), 45);
  shock(ball.pos, COLOR[ball.color], 0.6, ball.pos.z);
  const m = mult();
  if (m > before) { sfx.multUp(m); popup(new V3(0, 2.4, 0), m >= MAX_MULT ? 'MAX ×10!!' : `×${m} UP!`, '#ffe066'); }
  if (game.rally % 10 === 0) { addScore(game.rally * 100); hype(`${game.rally} RALLY!`, '#7dfcff', `+${game.rally * 100}`, 0.9); sfx.coin(2); }
  drawHud();
}
function onSurface(kind, impact) {
  if (ball.fromPaddle) ball.bank = true;
  if (impact > 1.0) (kind === 'floor' ? sfx.wall : sfx.side)();
}
function hitFront() {
  sfx.wall();
  const c = Math.floor((ball.pos.x - GRID_X0 + GAP / 2) / PITCH);
  const r = Math.floor((GRID_Y1 - ball.pos.y + GAP / 2) / PITCH);
  const cell = grid[r]?.[c];
  dbg.front.push([+ball.pos.x.toFixed(2), +ball.pos.y.toFixed(2), r, c, cell ? cell.type : '-', game.state, ball.color]); if (dbg.front.length > 20) dbg.front.shift();
  const bank = ball.bank && ball.fromPaddle;
  if (game.state === 'live') shock(ball.pos, COLOR[ball.color], cell ? 1.2 : 0.7);
  if (cell && game.state === 'live' && ball.color !== 'w') {
    const fever = game.feverT > 0;
    const m = mult() * (bank ? 2 : 1) * (fever ? 2 : 1);
    const tag = `${bank ? ' BANK' : ''}${fever ? ' FEVER' : ''}`;
    const col = ball.color === 'r' ? 'p' : ball.color;          // FEVER 中の塗りは白（プリズム扱いにはしない）
    if (cell.type === 'j') {
      const pts = 7777 * m; addScore(pts);
      breakCell(cell, 0); sfx.jackpot(); confetti(90, [COLOR.j, 0xffffff, 0xfff1a8]);
      shock(ball.pos, COLOR.j, 3.5); roomPulse(COLOR.j, 1);
      hype('JACKPOT!!', '#ffd23a', `+${pts}${tag}`, 1.6); fillGauge(0.35);
      hapticLast(1, 200);
    } else if (cell.type === 'p') {
      const pts = 500 * m; addScore(pts);
      breakCell(cell, 0); sfx.prism(); shock(ball.pos, 0xffffff, 2.2); roomPulse(0xffffff, 0.8);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc], i) => {
        const n = grid[r + dr]?.[c + dc];
        if (n && n.type !== 'p' && n.type !== 'j' && !fever && n.type !== col) flipCell(n, col, 0.05 * i);
      });
      popup(ball.pos, `+${pts} PRISM${tag}`, '#ffffff'); fillGauge(0.12); hapticLast(0.8, 80);
    } else if (cell.type === ball.color || fever) {
      const group = flood(cell);
      const n = group.length, pts = 100 * n * n * m;
      addScore(pts);
      group.sort((x, y) => (Math.abs(x.r - r) + Math.abs(x.c - c)) - (Math.abs(y.r - r) + Math.abs(y.c - c)))
        .forEach((g, i) => breakCell(g, i * 0.035));
      sfx.pop(n); if (n >= 3) sfx.coin(Math.min(5, n - 2));
      popup(ball.pos, `+${pts}${n > 1 ? ` ${n}枚` : ''}${tag}`, CSS[ball.color]);
      shock(ball.pos, COLOR[ball.color], 1.5 + n * 0.25); roomPulse(COLOR[ball.color], Math.min(1, 0.3 + n * 0.08));
      const tier = n >= 18 ? ['GODLIKE!!!', '#ff4fd8'] : n >= 12 ? ['INSANE!!!', '#ff5b5b'] : n >= 8 ? ['AMAZING!!', '#ffd23a']
        : n >= 5 ? ['GREAT!', '#7dfcff'] : n >= 3 ? ['NICE!', '#b8ff6b'] : null;
      if (tier) { hype(tier[0], tier[1], `${n}枚  +${pts}`, 0.7 + Math.min(n, 18) * 0.05); if (n >= 8) confetti(n * 3, [COLOR[ball.color], 0xffffff]); }
      fillGauge(0.04 * n + (n >= 5 ? 0.1 : 0)); hapticLast(clamp(0.4 + n * 0.06, 0.4, 1), 60 + n * 10);
    } else {
      flipCell(cell, ball.color); sfx.flip(); addScore(10 * mult()); fillGauge(0.025);
    }
    drawHud();
    if (remaining() === 0) waveClear();
  }
  ball.fromPaddle = false; ball.bank = false;
}
function addScore(pts) {
  game.score += pts;
  if (!game.record && game.best > 0 && game.score > game.best) {
    game.record = true; hype('NEW RECORD!', '#ffd23a', 'ベスト更新中', 1.4); sfx.jackpot(); confetti(60, [COLOR.j, COLOR.r, COLOR.c]);
  }
}
function fillGauge(k) {
  if (game.feverT > 0) return;
  game.gauge = Math.min(1, game.gauge + k);
  if (game.gauge >= 1) {
    game.gauge = 0; game.feverT = FEVER_TIME;
    if (ball.color !== 'w') setBallColor('r');
    hype('FEVER!!', '#ff4fd8', `${FEVER_TIME}秒間 どの色でも割れる・得点2倍`, 1.8); sfx.fever();
    confetti(80, [COLOR.r, COLOR.c, COLOR.a, COLOR.j]);
  }
}
function hapticLast(v, ms) { if (game.lastPaddle) haptic(game.lastPaddle, v, ms); }
function waveClear() {
  const bonus = 3000 * game.wave * (game.lives >= 3 ? 2 : 1);
  addScore(bonus); game.lives = Math.min(5, game.lives + 1);
  game.state = 'clear'; game.timer = 2.0;
  sfx.clear(); sfx.coin(4); ballToServe(); drawHud();
  confetti(150, [COLOR.c, COLOR.a, COLOR.j, COLOR.r, 0xffffff]);
  roomPulse(COLOR.j, 1);
  hype(`WAVE ${game.wave} CLEAR!`, '#ffd23a', `+${bonus}${game.lives >= 4 ? '  ノーミス×2' : ''}  ライフ +1`, 2.0);
}
function miss() {
  game.lives--; game.rally = 0;
  roomPulse(0xff3355, 1);
  sfx.miss();
  for (const p of vrPaddles) haptic(p, 0.8, 120);
  if (game.lives <= 0) {
    game.state = 'over'; game.lockT = 1.5;
    const isBest = game.score > game.best;
    if (isBest) { game.best = game.score; highLoadStorage.setItem('prismRallyBest', String(game.best)); }
    // ランク：進んだ WAVE と、つないだ最長ラリーで決まる
    const q = Math.min(1, (game.wave - 1) / 5) * 0.65 + Math.min(1, (game.maxRally || 0) / 30) * 0.35, rk = q >= 0.85 ? ['S', '#ffd23a'] : q >= 0.62 ? ['A', '#ff4fd8'] : q >= 0.4 ? ['B', '#34dcff'] : q >= 0.2 ? ['C', '#5dff8a'] : ['D', '#9aa3b8'];
    try { const old = highLoadStorage.getItem('vrmini.rank.prism') || ''; if ('DCBAS'.indexOf(rk[0]) > (old ? 'DCBAS'.indexOf(old) : -1)) highLoadStorage.setItem('vrmini.rank.prism', rk[0]); } catch (_) { /* 保存できない環境 */ }
    snd.jingle.over(); if (isBest) setTimeout(() => snd.jingle.record(), 900);
    showMsg([
      [isBest ? 'NEW RECORD!' : 'GAME OVER', 84, isBest ? '#ffd23a' : '#ff6b8a'],
      [`ランク ${rk[0]}`, 92, rk[1]],
      [`${game.score.toLocaleString()}　WAVE ${game.wave}　最長 ${game.maxRally || 0} ラリー`, 50, '#ffffff'],
      [isBest ? 'ベスト更新！' : `BEST ${game.best}`, 46, isBest ? '#ffe066' : '#9fb0d8'],
      ['ボールを打つともう一度', 40, '#9fb0d8'],
    ]);
  } else {
    game.state = 'serve';
    hype('MISS', '#ff6b8a', 'ラリー倍率リセット', 0.9);
  }
  ballToServe(); drawHud();
}
function assistReturn() {
  const h = getHead();
  if (ball.vel.z <= 0.1) return;
  const t = (h.z - 0.45 - ball.pos.z) / ball.vel.z;
  if (t <= 0.05) return;
  const tx = clamp(ball.pos.x + ball.vel.x * t, h.x - 0.5, h.x + 0.5);
  const ty0 = ball.pos.y + ball.vel.y * t - 0.5 * G * t * t;
  const ty = clamp(ty0, 0.85, h.y - 0.05);
  ball.vel.x = lerp(ball.vel.x, (tx - ball.pos.x) / t, ASSIST);
  ball.vel.y = lerp(ball.vel.y, (ty - ball.pos.y + 0.5 * G * t * t) / t, ASSIST);
}

function stepBall(h, a, paddles) {
  if (game.state === 'live') {
    ball.spin.multiplyScalar(Math.exp(-0.5 * h));
    acc.crossVectors(ball.spin, ball.vel).multiplyScalar(MAGNUS);
    acc.y -= G;
    ball.vel.addScaledVector(acc, h);
    ball.pos.addScaledVector(ball.vel, h);
    const p = ball.pos, v = ball.vel;
    if (p.x < -HALF_W + BALL_R) { p.x = -HALF_W + BALL_R; onSurface('side', Math.abs(v.x)); v.x = Math.abs(v.x) * E_WALL; }
    if (p.x > HALF_W - BALL_R) { p.x = HALF_W - BALL_R; onSurface('side', Math.abs(v.x)); v.x = -Math.abs(v.x) * E_WALL; }
    if (p.y > ROOM_H - BALL_R) { p.y = ROOM_H - BALL_R; onSurface('ceil', Math.abs(v.y)); v.y = -Math.abs(v.y) * E_WALL; }
    if (p.y < BALL_R) {
      p.y = BALL_R; const imp = Math.abs(v.y);
      v.y = imp * E_FLOOR; v.x *= 0.97; v.z *= 0.97;
      if (imp > 0.6) onSurface('floor', imp);
    }
    if (p.z < PANEL_FACE + BALL_R) {
      p.z = PANEL_FACE + BALL_R; v.z = Math.abs(v.z) * E_FRONT;
      ball.spin.multiplyScalar(0.3);
      hitFront();
      const s = v.length(); if (s < vMin()) v.multiplyScalar(vMin() / s);
      assistReturn();
    }
    if (p.z > MISS_Z || p.z > getHead().z + 1.3) { miss(); return; }
  }
  for (const pd of paddles) checkPaddle(pd, a);
}

// ===== メインループ =====
const clock = new THREE.Clock();
let slowT = 0, slowN = 0, slowBad = 0, shadowOff = false;
function shadowsOff() { shadowOff = true; sun.shadow.intensity = 0; renderer.shadowMap.autoUpdate = false; }
const pinned = new WeakSet();
const MTX = new THREE.Matrix4(), QID = new THREE.Quaternion();
let bob = 0, frameN = 0, hudShown = -1, forceDt = 0;
function loop() {
  const raw = forceDt ? 0 : clock.getDelta(), dt = forceDt || Math.min(raw, 1 / 30);
  // 重い状態が続いたら影を止める
  if (renderer.xr.isPresenting && raw > 0 && raw < 0.25 && !shadowOff) { slowT += raw; slowN++; if (slowT > 1.5) { slowBad = slowT / slowN > 1 / 56 ? slowBad + 1 : 0; slowT = slowN = 0; if (slowBad >= 2) shadowsOff(); } }
  const xr = renderer.xr.isPresenting;
  bob += dt;

  const paddles = [];
  if (xr) {
    for (const p of vrPaddles) {
      p.grip.updateMatrixWorld(true);
      const on = !!p.source && p.grip.visible;
      if (on && !p.active) p.fresh = true;
      p.active = on;
      if (on) { readPaddle(p, dt); paddles.push(p); }
    }
    deskRoot.visible = false;
  } else {
    deskRoot.visible = deskMode;
    if (deskMode) { updateDesk(dt); deskPaddle.active = true; readPaddle(deskPaddle, dt); paddles.push(deskPaddle); }
  }

  if (game.state !== 'live') {
    ball.pos.copy(servePos); ball.pos.y += Math.sin(bob * 2.4) * 0.03;
  }
  for (let i = 0; i < SUB; i++) stepBall(dt / SUB, (i + 1) / SUB, paddles);

  if (game.state === 'live') {
    if (ball.vel.lengthSq() < 0.36) { ball.slowT += dt; if (ball.slowT > 1.2) { game.state = 'serve'; ballToServe(); } }
    else ball.slowT = 0;
  }
  if (game.state === 'clear') {
    game.timer -= dt;
    if (game.timer <= 0) { game.wave++; buildWave(game.wave); game.state = 'serve'; ballToServe(); drawHud(); }
  }
  if (game.state === 'over') game.lockT -= dt;
  if (game.feverT > 0 && game.state !== 'over') {
    game.feverT -= dt;
    if (game.feverT <= 0) { game.feverT = 0; if (ball.color === 'r') setBallColor(game.lastPaddle ? game.lastPaddle.color : 'a'); }
  }
  // スコアは数字が回って増える
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(37, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  frameN++;
  if (((frameN & 1) === 0 && game.shown !== hudShown) || (game.feverT > 0 && frameN % 8 === 0)) { hudShown = game.shown; drawHud(); }
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) showMsg(null); }

  // 見た目
  ballMesh.position.copy(ball.pos);
  shadow.position.set(ball.pos.x, 0.004, ball.pos.z);
  const hgt = ball.pos.y; shadow.scale.setScalar(0.6 + hgt * 0.25); shadow.material.opacity = clamp(0.65 - hgt * 0.12, 0.15, 0.6);
  wallDot.position.x = ball.pos.x; wallDot.position.y = ball.pos.y;
  wallDot.material.opacity = game.state === 'live' ? clamp(1 - (ball.pos.z - FRONT_Z) / 6, 0.12, 0.9) : 0;
  if (game.state === 'live') { trail.push(ball.pos); trail.mesh.visible = true; } else { trail.reset(ball.pos); trail.mesh.visible = false; }
  ballMesh.rotation.x -= ball.vel.z * dt * 2.2; ballMesh.rotation.y += ball.vel.x * dt * 2.2;
  if (ball.color === 'r') { const h = (bob * 1.5) % 1; ballMat.color.setHSL(h, 1, 0.65); glowMat.color.setHSL(h, 1, 0.6); trailMat.color.setHSL((h + 0.1) % 1, 1, 0.6); }
  const spd = game.state === 'live' ? ball.vel.length() : 0;
  glow.scale.setScalar(0.42 + spd * 0.022 + beatPulse * 0.07);
  updateMusic(dt); updateRoom(dt, bob); for (const m of energyMats) m.uniforms.uT.value = bob;
  updateAnims(dt); updateParts(dt); updatePops(dt); updateHype(dt); updateWaves(dt); demo.update(dt, game.state === 'title' && msg.mesh.visible, msg.mesh, 1.6);

  if (!forceDt) renderer.render(scene, camera);
  for (const q of renderer.info.programs) if (!pinned.has(q)) { pinned.add(q); q.usedTimes++; } // 作ったシェーダーは捨てさせない
}

// ===== 開始 =====
clearGrid();
buildWave(1);
ballToServe(); drawHud(); titleMsg();
renderer.setAnimationLoop(loop);

const overlay = document.getElementById('overlay');
const vrBtn = document.getElementById('vr');
{ const b = document.getElementById('pc'); b.disabled = false; if (b.dataset.t) b.textContent = b.dataset.t; }
document.getElementById('pc').addEventListener('click', () => { audio(); deskMode = true; overlay.classList.add('hidden'); });
if (navigator.xr) {
  navigator.xr.isSessionSupported('immersive-vr').then((ok) => {
    if (ok) { vrBtn.disabled = false; document.getElementById('vrnote').firstChild.textContent = 'コントローラーをパドルとして使います。立って、周りに 1.5m ほど空間をあけてください。'; }
  }).catch(() => {});
}
vrBtn.addEventListener('click', async () => {
  audio();
  try {
    const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] });
    await renderer.xr.setSession(session); tuneSession(renderer, session); if (SLOW_HMD) shadowsOff();
    overlay.classList.add('hidden'); deskMode = false;
    setTimeout(() => { if (game.state !== 'live') ballToServe(); }, 600);
    session.addEventListener('end', () => { overlay.classList.remove('hidden'); deskCamera(); ballToServe(); });
  } catch (e) { alert('VR を開始できませんでした: ' + e.message); }
});

if (Q.has('debug')) window.__pr = { run: (sec) => { forceDt = 1 / 60; for (let i = 0; i < sec * 60; i++) loop(); forceDt = 0; clock.getDelta(); renderer.render(scene, camera); }, snd, fillGauge, dbg, game, ball, grid: () => grid, vr: (i) => vrPaddles[i].curC, scene, renderer, camera, startGame, buildWave, remaining };
if (BOT) { deskMode = true; overlay.classList.add('hidden'); }
