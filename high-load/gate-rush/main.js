import { prepareRealism, photoDetail, photoNormal, realIceMaps } from '../kit/realism-vr.js';
await prepareRealism('gate-rush');
// GATE RUSH：迫ってくる壁の穴に頭を通す。体を傾ける・しゃがむ・手を伸ばすのが操作
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, Model, vmat, texMat, roundBox, lathe, planarUV, instances, rnd, energyMat, rockGeo } from '../kit/vrkit.js?v=20261228real1';

const K = createKit({ demo: 'gate', sound: { song: 'gate', music: 'synth', amb: ['hum', 'space'], reverb: [1.6, 0.16], seed: 3 }, bg: 0x150a30, fog: [14, 46], exposure: 1.1,
  sky: { top: 0x05030f, hor: 0x1c1040, ground: 0x070412, exp: 0.6, sun: [0.75, 0.3, -0.6], sunCol: 0x9fc8ff, glow: 0.35, glowP: 18, disc: 1, discSize: 0.07, neb: 1.5, nebA: 0x5a2aa8, nebB: 0x1460a0, stars: 1.3, milky: 0.4, seed: 9.1, space: 1 },
  skyOpt: { envIntensity: 2.4, panels: [{ p: [0, 5, -4], w: 1.2, h: 9, c: 0xdfe6ff, i: 9 }, { p: [-5, 2, -4], w: 0.6, h: 4, c: 0x8a5aff, i: 8 }, { p: [5, 2, -4], w: 0.6, h: 4, c: 0x34dcff, i: 8 }] },
  light: { hemi: [0xa8a8ff, 0x3a2a60, 0.8], sun: 0xdce6ff, int: 2.0, dir: [0.35, 1, 0.25], box: 7, at: [0, 0, -4], map: 1024 }, deskCam: [0, 1.6, 0], deskLook: [0, 1.5, -6] });
const { scene, camera } = K;
const TOP = 2.8, HALF = 1.7, SPAWN_Z = -36, LIVES = 3, FEVER_T = 10;
const MX = 0.09, MY = 0.06;          // 頭の大きさぶんの余白
let H = 1.6;                          // スタート時に測る立った頭の高さ

// ===== 部屋 =====
const frameMat = new THREE.MeshBasicMaterial({ color: 0x4a2f8f, toneMapped: false });
const frameBase = new THREE.Color(0x6a48c8), frameHot = new THREE.Color();
const movers = [];
{ // 通路：磨いた床板・リブ・天井の梁。壁はガラスで外の宇宙が見える
  const L = 52, Z0 = 4, up = (g) => g.rotateX(-Math.PI / 2), panel = (o, m) => texMat('panel', { a: 0x3a4060, b: 0x6a7298, n: 2, rough: 0.2, ...o }, 1, { metal: 0.85, ...m });
  const fl = new THREE.Mesh(planarUV(up(new THREE.PlaneGeometry(HALF * 2 + 0.1, L)).translate(0, 0, Z0 - L / 2), 0.42), panel({})); fl.receiveShadow = true; scene.add(fl);
  const M = new Model(), st = { c: 0x8a94b8, r: 0.28, m: 0.95 }, dk = { c: 0x2a2e48, r: 0.45, m: 0.7 };
  for (const s of [-1, 1]) {
    M.add(new THREE.BoxGeometry(0.34, 0.2, L), { ...dk, p: [s * (HALF + 0.2), 0.04, Z0 - L / 2] }); M.add(new THREE.BoxGeometry(0.3, 0.16, L), { ...dk, p: [s * (HALF + 0.18), TOP + 0.12, Z0 - L / 2] });
    M.add(new THREE.CylinderGeometry(0.045, 0.045, L, 10), { ...st, p: [s * (HALF + 0.32), 0.34, Z0 - L / 2], rot: [Math.PI / 2, 0, 0] }); M.add(new THREE.CylinderGeometry(0.03, 0.03, L, 8), { c: 0xd88a3a, r: 0.35, m: 0.8, p: [s * (HALF + 0.3), 0.46, Z0 - L / 2], rot: [Math.PI / 2, 0, 0] });
  }
  const N = new Model();
  for (let z = -3; z >= -46; z -= 5) {
    for (const s of [-1, 1]) {
      M.add(roundBox(0.22, TOP + 0.3, 0.42, 0.05, 2), { ...st, p: [s * (HALF + 0.2), TOP / 2 + 0.05, z] }); M.add(roundBox(0.12, TOP - 0.5, 0.6, 0.03, 1), { ...dk, p: [s * (HALF + 0.3), TOP / 2, z] });
      M.add(roundBox(0.5, 0.2, 0.36, 0.04, 2), { ...dk, p: [s * (HALF - 0.02), TOP + 0.06, z], rot: [0, 0, -s * 0.7] }); for (const y of [0.35, 2.4]) M.add(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 6), { c: 0xd8dff0, r: 0.2, m: 1, p: [s * (HALF + 0.08), y, z + 0.13], rot: [0, 0, Math.PI / 2] });
      N.add(new THREE.BoxGeometry(0.03, TOP - 0.36, 0.06), { p: [s * (HALF + 0.075), TOP / 2, z] });
    }
    M.add(roundBox(HALF * 2 + 0.5, 0.2, 0.42, 0.05, 2), { ...st, p: [0, TOP + 0.16, z] }); N.add(new THREE.BoxGeometry(HALF * 2 - 0.5, 0.03, 0.06), { p: [0, TOP + 0.05, z] });
    if (z < -4) { M.add(roundBox(0.7, 0.08, 1.8, 0.03, 1), { ...dk, p: [0, TOP + 0.14, z - 2.5] }); M.add(new THREE.BoxGeometry(0.34, 0.02, 1.5), { c: 0xe8f0ff, e: 2.2, p: [0, TOP + 0.095, z - 2.5] }); } // 1 つ目は得点板に重なるので置かない
  }
  for (const s of [-1, 1]) { N.add(new THREE.BoxGeometry(0.05, 0.02, L), { p: [s * (HALF - 0.02), 0.012, Z0 - L / 2] }); }
  { // 後ろの隔壁（丸い扉）
    const Z = Z0 + 0.1; M.add(new THREE.BoxGeometry(HALF * 2 + 0.8, TOP + 0.6, 0.3), { c: 0x4a5274, top: 0x6a7498, r: 0.4, m: 0.6, p: [0, TOP / 2 + 0.05, Z + 0.1] }); M.add(new THREE.TorusGeometry(1.12, 0.13, 12, 48), { c: 0xb4bedc, r: 0.25, m: 1, p: [0, 1.4, Z - 0.06] }); M.add(new THREE.CylinderGeometry(1.06, 1.06, 0.1, 48), { c: 0x39415e, r: 0.35, m: 0.8, p: [0, 1.4, Z - 0.08], rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; M.add(roundBox(0.14, 0.92, 0.07, 0.02, 1), { c: 0x8a94b8, r: 0.3, m: 0.9, p: [Math.cos(a) * 0.5, 1.4 + Math.sin(a) * 0.5, Z - 0.15], rot: [0, 0, a + Math.PI / 2] }); M.add(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 6), { c: 0xe8c060, r: 0.2, m: 1, p: [Math.cos(a) * 1.12, 1.4 + Math.sin(a) * 1.12, Z - 0.2], rot: [Math.PI / 2, 0, 0] }); }
    M.add(new THREE.TorusGeometry(0.24, 0.035, 10, 30), { c: 0xd8463c, r: 0.35, m: 0.4, p: [0, 1.4, Z - 0.26] }); for (const s of [-1, 1]) { M.add(roundBox(0.28, 0.5, 0.06, 0.02, 1), { c: 0x10182c, r: 0.3, p: [s * 1.42, 1.5, Z - 0.08] }); for (let i = 0; i < 4; i++) M.add(new THREE.BoxGeometry(0.18, 0.05, 0.02), { c: [0x5dff8a, 0x34dcff, 0xffd23a, 0xff5a5a][i], e: 2, p: [s * 1.42, 1.34 + i * 0.1, Z - 0.12] }); M.add(new THREE.BoxGeometry(0.5, 0.08, 0.03), { c: 0xff4a3a, e: 2.2, p: [s * 1.2, 2.66, Z - 0.07] }); }
  }
  const mm = photoDetail(M.mesh(vmat(), true),'metal',1.6,.42); mm.castShadow = false; scene.add(mm);
  const nm = new THREE.Mesh(N.build(), frameMat); scene.add(nm);
  // 外：惑星・輪・小惑星・すれ違う光
  const R = rnd(41), P = new THREE.Mesh(new THREE.SphereGeometry(16, 56, 40), texMat('dirt', { a: 0x3a4f9a, b: 0xb8c8f0, size: 512, bump: 0.5 }, [2, 1], { fog: false, emissive: 0x10183a })); P.position.set(-46, 9, -62); P.rotation.z = 0.4; scene.add(P); movers.push(P);
  // ときどき横切る貨物船
  const SH = new Model(), hl = { c: 0xb8c2dc, r: 0.35, m: 0.7 }; SH.add(roundBox(1.6, 1.1, 7, 0.3, 2), hl); SH.add(roundBox(2.6, 0.5, 3, 0.2, 2), { ...hl, c: 0x6a7498, p: [0, 0.1, 1.2] }); SH.add(roundBox(1.1, 0.7, 1.4, 0.25, 2), { c: 0x2a3a5a, r: 0.1, m: 0.6, p: [0, 0.65, -2.4] }); for (let i = 0; i < 3; i++) SH.add(roundBox(1.9, 1.5, 1.0, 0.1, 1), { c: [0xd8863a, 0x3a8ad8, 0x9a4ac8][i], r: 0.6, m: 0.2, p: [0, 0.1, -0.9 + i * 1.15] }); for (const s of [-1, 1]) { SH.add(new THREE.CylinderGeometry(0.42, 0.55, 1.6, 18), { c: 0x4a5270, r: 0.3, m: 0.9, p: [s * 1.05, 0, 3.6], rot: [Math.PI / 2, 0, 0] }); SH.add(new THREE.CircleGeometry(0.46, 18), { c: 0x7ad8ff, e: 4, p: [s * 1.05, 0, 4.42] }); } for (let i = 0; i < 9; i++) SH.add(new THREE.BoxGeometry(1.64, 0.1, 0.16), { c: 0xffe8b0, e: 1.8, p: [0, -0.2, -3 + i * 0.4] });
  const ship = photoDetail(SH.mesh(vmat({ fog: false }), false),'metal',1.1,.35); scene.add(ship); movers.ship = ship; for (const s of [-1, 1]) { const gs = glowSprite(0x6ad0ff, 3.4); gs.position.set(s * 1.05, 0, 4.7); ship.add(gs); }
  const at = new THREE.Mesh(new THREE.SphereGeometry(16.9, 48, 32), energyMat(0x6aa8ff, { base: 0, power: 2.6, opacity: 0.8, side: THREE.BackSide })); at.material.uniforms.uP.value = 1.2; at.material.uniforms.uO.value = 0.4; at.position.copy(P.position); scene.add(at);
  const rg = new THREE.Mesh(new THREE.RingGeometry(21, 32, 96, 1), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, vertexShader: 'varying float r;void main(){r=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float r;void main(){float k=(r-21.)/11.;float a=smoothstep(0.,.08,k)*smoothstep(1.,.85,k)*(.35+.35*sin(k*58.)*sin(k*23.+1.)+.25*sin(k*131.));gl_FragColor=vec4(.75,.68,.95,clamp(a,0.,1.)*.6);\n#include <colorspace_fragment>\n}' })); rg.position.copy(P.position); rg.rotation.set(1.25, 0.35, 0); scene.add(rg);
  const rk = instances(rockGeo(5, 0x4a4660, 0x9a92b0), vmat({ matte: true }), 90, (o) => { const s = R() < 0.5 ? -1 : 1; o.position.set(s * (6 + R() * 26), -6 + R() * 18, 10 - R() * 80); o.rotation.set(R() * 6, R() * 6, R() * 6); o.scale.setScalar(0.3 + R() ** 3 * 3); }, false); scene.add(rk);
}

// ===== 手 =====
K.addGloves({ c1: 0xe8ecf8, c2: 0x3a4468, accent: [COL.j, COL.j] });
for (const h of K.hands) { h.fist = false; const s = glowSprite(COL.j, 0.22); s.material.opacity = 0.3; h.root.add(s); }

// ===== 壁 =====
const box = new THREE.BoxGeometry(1, 1, 1), wallT = { value: 0 };
// 穴の形と、頭を通すと PERFECT になる点
const TYPES = {
  C: () => ({ x0: -0.3, x1: 0.3, y0: H - 0.55, y1: TOP, col: COL.g, tx: 0, ty: H }),
  N: () => ({ x0: -0.21, x1: 0.21, y0: H - 0.45, y1: TOP, col: COL.w, tx: 0, ty: H }),
  L: () => ({ x0: -0.85, x1: -0.22, y0: H - 0.6, y1: TOP, col: COL.c, tx: -0.45, ty: H - 0.05 }),
  R: () => ({ x0: 0.22, x1: 0.85, y0: H - 0.6, y1: TOP, col: COL.a, tx: 0.45, ty: H - 0.05 }),
  D: () => ({ x0: -1.0, x1: 1.0, y0: 0, y1: H - 0.28, col: COL.r, tx: 0, ty: H - 0.48 }),
  DL: () => ({ x0: -1.2, x1: -0.12, y0: 0, y1: H - 0.26, col: COL.v, tx: -0.4, ty: H - 0.48 }),
  DR: () => ({ x0: 0.12, x1: 1.2, y0: 0, y1: H - 0.26, col: COL.v, tx: 0.4, ty: H - 0.48 }),
};
const orbGeo = (() => { const M = new Model(); M.add(new THREE.OctahedronGeometry(0.055, 0), { c: COL.j, r: 0.12, m: 0.6, e: 0.7, s: [0.85, 1.25, 0.85], flat: true }); M.add(new THREE.TorusGeometry(0.082, 0.006, 8, 36), { c: 0xfff0b0, r: 0.2, m: 1, e: 0.5, rot: [Math.PI / 2.6, 0, 0] }); return M.build(); })();
const orbMat = vmat({ fog: false });
const gateMat = vmat();
const markGeo = new THREE.TorusGeometry(0.16, 0.012, 8, 40);
// 壁：六角の網目が流れるエネルギー膜。縁ほど濃い
function wallMat(c) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, uniforms: { uC: { value: new THREE.Color(c) }, uO: { value: 0.3 }, uT: wallT, uFC: { value: scene.fog.color }, uFR: { value: new THREE.Vector2(scene.fog.near, scene.fog.far) } },
    vertexShader: 'varying vec3 vW;varying vec2 vU;varying float vD;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform vec3 uC,uFC;uniform float uO,uT;uniform vec2 uFR;varying vec3 vW;varying vec2 vU;varying float vD;
float hx(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.8660254)),p.x);}
void main(){vec2 p=vW.xy*5.5,r=vec2(1.,1.7320508),h=r*.5;vec2 g1=mod(p,r)-h,g2=mod(p-h,r)-h;bool k=dot(g1,g1)<dot(g2,g2);vec2 g=k?g1:g2;vec2 id=p-g;float e=smoothstep(.38,.5,hx(g));
 float f=fract(sin(dot(floor(id*3.1),vec2(12.9,78.2)))*43758.5);float pu=.5+.5*sin(uT*2.5+f*6.28);float sc=.5+.5*sin(vW.y*9.-uT*4.);
 float a=uO*(.55+.5*pu*pu+.35*sc)+e*uO*1.5;vec3 c=uC*(.55+.5*pu)+vec3(1.)*e*.25;c=mix(c,uFC,smoothstep(uFR.x,uFR.y,vD)*.7);gl_FragColor=vec4(c,clamp(a,0.,.92));
 #include <colorspace_fragment>
}` });
  m.color = m.uniforms.uC.value; Object.defineProperty(m, 'opacity', { get: () => m.uniforms.uO.value, set: (v) => { if (m.uniforms) m.uniforms.uO.value = v; } }); return m;
}
let walls = [];
function makeWall(type, z) {
  const h = TYPES[type]();
  const g = new THREE.Group(); g.position.z = z; scene.add(g);
  const mat = wallMat(h.col);
  const fmat = new THREE.MeshBasicMaterial({ color: h.col, transparent: true, opacity: 1, toneMapped: false });
  const add = (x0, x1, y0, y1, m, d = 0.05) => {
    if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
    const b = new THREE.Mesh(box, m); b.scale.set(x1 - x0, y1 - y0, d); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); g.add(b);
  };
  add(-HALF, h.x0, 0, TOP, mat); add(h.x1, HALF, 0, TOP, mat); add(h.x0, h.x1, 0, h.y0, mat); add(h.x0, h.x1, h.y1, TOP, mat);
  const t = 0.04;
  if (h.y0 > 0.01) add(h.x0 - t, h.x1 + t, h.y0 - t, h.y0, fmat, 0.09);
  if (h.y1 < TOP - 0.01) add(h.x0 - t, h.x1 + t, h.y1, h.y1 + t, fmat, 0.09);
  add(h.x0 - t, h.x0, h.y0, h.y1, fmat, 0.09); add(h.x1, h.x1 + t, h.y0, h.y1, fmat, 0.09);
  add(-HALF, HALF, TOP - 0.03, TOP, fmat); add(-HALF, -HALF + 0.03, 0, TOP, fmat); add(HALF - 0.03, HALF, 0, TOP, fmat);
  // 枠の金具（四隅の機械と発光）
  const fr = new Model(), cs = [[h.x0, h.y0 > 0.01 ? h.y0 : 0.1], [h.x1, h.y0 > 0.01 ? h.y0 : 0.1], [h.x0, h.y1 < TOP - 0.01 ? h.y1 : TOP - 0.1], [h.x1, h.y1 < TOP - 0.01 ? h.y1 : TOP - 0.1]];
  for (const [x, y] of cs) { fr.add(roundBox(0.17, 0.17, 0.17, 0.035, 2), { c: 0xc4cce4, r: 0.25, m: 1, p: [x + (x === h.x0 ? -0.05 : 0.05), y, 0] }); fr.add(new THREE.CylinderGeometry(0.04, 0.04, 0.19, 12), { c: h.col, e: 2, p: [x + (x === h.x0 ? -0.05 : 0.05), y, 0], rot: [Math.PI / 2, 0, 0] }); }
  for (const s of [-1, 1]) fr.add(roundBox(0.1, TOP, 0.16, 0.03, 1), { c: 0x8a94b8, r: 0.28, m: 0.95, p: [s * (HALF - 0.02), TOP / 2, 0] }); fr.add(roundBox(HALF * 2, 0.1, 0.16, 0.03, 1), { c: 0x8a94b8, r: 0.28, m: 0.95, p: [0, TOP - 0.02, 0] });
  const frm = new THREE.Mesh(fr.build(), gateMat); g.add(frm);
  const mark = new THREE.Mesh(markGeo, fmat); mark.position.set(h.tx, h.ty, 0); g.add(mark);
  // 手で触れて取る玉（頭の目標点の左右下あたり）
  const orbs = [];
  const nOrb = Math.random() < 0.75 ? 2 : 1;
  for (let i = 0; i < nOrb; i++) {
    const side = nOrb === 1 ? pick([-1, 1]) : i === 0 ? -1 : 1;
    const x = clamp(h.tx + side * rand(0.38, 0.55), -HALF + 0.15, HALF - 0.15), y = clamp(h.ty + rand(-0.5, 0.15), 0.35, TOP - 0.2);
    const m = new THREE.Mesh(orbGeo, orbMat); m.position.set(x, y, 0.12);
    const s = glowSprite(COL.j, 0.32); m.add(s);
    g.add(m); orbs.push({ m, alive: true });
  }
  return { g, h, frm, mat, fmat, type, z, passed: false, hit: false, orbs, mark };
}
function removeWall(w) {
  scene.remove(w.g); w.frm.geometry.dispose(); w.mat.dispose(); w.fmat.dispose();
  for (const o of w.orbs) o.m.children[0]?.material.dispose();
}

// ===== 得点板 =====
const hud = K.makeHud(2.8, 0.55);
hud.mesh.position.set(0, 3.25, -5.5);

// ===== ゲーム =====
const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, lives: LIVES, n: 0, perfects: 0, orbs: 0,
  gauge: 0, feverT: 0, spawnT: 0, lastType: '', lockT: 0, best: best('gate-rush') };
const speed = () => 4.5 + Math.min(4.5, game.n * 0.07);
const mult = () => Math.min(8, 1 + Math.floor(game.combo / 5));
function drawHud() {
  const fever = game.feverT > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'COMBO', value: `${game.combo}  ×${mult() * (fever ? 2 : 1)}`, color: fever ? CSS.r : CSS.j },
    { label: 'LIFE', value: '♥'.repeat(game.lives) + '♡'.repeat(LIVES - game.lives), color: CSS.bad },
  ], { value: fever ? game.feverT / FEVER_T : game.gauge, color: fever ? CSS.r : CSS.j, label: fever ? 'FEVER ×2' : 'FEVER' });
}
function readyBoard() {
  K.showBoard('GATE RUSH', [
    '迫ってくる壁の穴に、頭を通す',
    '体を傾ける・しゃがむ。金の玉は手で取る',
    { t: 'まっすぐ立ってトリガーでスタート', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.g);
}
function startGame() {
  H = K.desk ? 1.6 : clamp(K.head.y, 1.1, 2.0);
  for (const w of walls) removeWall(w);
  walls = [];
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, lives: LIVES, n: 0, perfects: 0, orbs: 0, gauge: 0, feverT: 0, spawnT: 0.6, lastType: '' });
  K.hideBoard(); K.sfx.fanfare(); K.hype('GO!', CSS.g);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5;
  K.finish({ key: 'gate-rush', game, title: 'GAME OVER', color: CSS.g, q: Math.min(1, game.n / 45) * 0.65 + game.perfects / Math.max(1, game.n) * 0.35,
    stat: [['くぐった壁', game.n], ['PERFECT', game.perfects], ['金の玉', game.orbs], ['最大コンボ', game.maxCombo]] });
}
function addScore(v, pos) {
  game.score += v;
  if (pos) K.popText(pos, '+' + v.toLocaleString(), game.feverT > 0 ? CSS.r : CSS.j);
}
function startFever() {
  game.feverT = FEVER_T; game.gauge = 0;
  K.sfx.fever(); K.hype('FEVER!!', CSS.r, '10秒間 得点2倍');
  K.confetti(K.frontOf(2.5, 0.4), 100);
  for (const h of K.hands) h.haptic(0.8, 200);
}

function chooseType() {
  const pool = ['C', 'L', 'R'];
  if (game.n >= 4) pool.push('D', 'L', 'R');
  if (game.n >= 12) pool.push('DL', 'DR', 'D');
  if (game.n >= 25) pool.push('N', 'DL', 'DR');
  let t = pick(pool);
  if (t === game.lastType && Math.random() < 0.7) t = pick(pool);
  game.lastType = t; return t;
}
function spawnWall() {
  walls.push(makeWall(chooseType(), SPAWN_Z));
  const gap = Math.max(0.95, 2.3 - game.n * 0.025);
  game.spawnT = game.n > 15 && Math.random() < 0.25 ? gap * 0.6 : gap;
}

const hv = new V3(), tp = new V3();
function passWall(w) {
  const { h } = w, hx = K.head.x, hy = K.head.y;
  const inside = hx > h.x0 + MX && hx < h.x1 - MX && hy > h.y0 + MY && hy < h.y1 - MY;
  w.passed = true;
  if (!inside) {
    w.hit = true; game.lives--; game.combo = 0;
    w.mat.color.setHex(COL.bad); w.fmat.color.setHex(COL.bad);
    K.burst(hv.set(hx, hy, K.head.z - 0.6), COL.bad, 40, 3);
    K.ring(hv, COL.bad, null, 1.2);
    K.sfx.bad(); K.fx.energy(1.6); for (const x of K.hands) x.haptic(1, 250);
    K.popText(tp.set(hx, hy + 0.2, K.head.z - 1.2), 'OUCH!', CSS.bad, 1.3);
    if (game.lives <= 0) endGame();
    drawHud(); return;
  }
  game.n++; game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo);
  const perfect = Math.hypot(hx - h.tx, hy - h.ty) < 0.17;
  const f = game.feverT > 0 ? 2 : 1;
  const pts = (100 + (perfect ? 150 : 0)) * mult() * f;
  tp.set(h.tx, h.ty + 0.35, K.head.z - 1.4);
  addScore(pts, tp);
  K.ring(hv.set(h.tx, h.ty, K.head.z - 0.3), h.col, null, 1.6, 0.5);
  K.sfx.whoosh(0.13); K.sfx.pop(Math.min(game.combo, 14), 0.14);
  if (perfect) {
    game.perfects++; game.gauge = Math.min(1, game.gauge + 0.06);
    K.popText(tp.set(h.tx, h.ty - 0.25, K.head.z - 1.4), 'PERFECT', CSS.g, 1.1);
    K.tone(1568, 0.12, 'square', 0.05, 0.05);
  }
  if (game.combo % 5 === 0) K.sfx.up(mult());
  if (game.combo % 10 === 0) {
    const words = ['NICE!', 'GREAT!', 'AMAZING!!', 'INSANE!!!', 'GODLIKE!!!'];
    K.hype(words[Math.min(words.length - 1, game.combo / 10 - 1)], pick([CSS.c, CSS.a, CSS.g, CSS.r]), `${game.combo} COMBO`);
    K.confetti(K.frontOf(2.6, 0.5), 60);
  }
  if (game.n % 15 === 0) K.popText(K.frontOf(3, 0.9), 'SPEED UP', CSS.c, 1.4);
  if (game.gauge >= 1 && game.feverT <= 0) startFever();
  for (const x of K.hands) x.haptic(perfect ? 0.5 : 0.25, 40);
  drawHud();
}

const op = new V3(), rainbow = new THREE.Color();
function grabOrbs(w) {
  for (const o of w.orbs) {
    if (!o.alive) continue;
    o.m.getWorldPosition(op);
    for (const hd of K.hands) {
      if (!hd.active) continue;
      if (hd.pos.distanceTo(op) < 0.17) {
        o.alive = false; o.m.visible = false; game.orbs++;
        const f = game.feverT > 0 ? 2 : 1;
        addScore(50 * mult() * f, op.clone().setY(op.y + 0.15));
        game.gauge = game.feverT > 0 ? 0 : Math.min(1, game.gauge + 0.1);
        K.burst(op, COL.j, 18, 2); K.sfx.coin(1); hd.haptic(0.6, 30);
        if (game.gauge >= 1 && game.feverT <= 0) startFever();
        break;
      }
    }
  }
}

// ===== PC 操作と自動プレイ =====
const deskOff = new V3(), deskTarget = new V3();
function deskHead(dt) {
  if (BOT) return botHead(dt);
  deskOff.set(0, 0, 0);
  if (K.keys.has('KeyA') || K.keys.has('ArrowLeft')) deskOff.x -= 0.45;
  if (K.keys.has('KeyD') || K.keys.has('ArrowRight')) deskOff.x += 0.45;
  if (K.keys.has('KeyS') || K.keys.has('ArrowDown')) deskOff.y -= 0.5;
  deskTarget.copy(K.deskPos).add(deskOff);
  camera.position.lerp(deskTarget, 1 - Math.exp(-dt * 12));
}
function nextWall() {
  let best = null;
  for (const w of walls) if (!w.passed && (!best || w.g.position.z > best.g.position.z)) best = w;
  return best;
}
function botHead(dt) {
  const w = nextWall();
  deskTarget.set(0, H, 0);
  if (w && (K.head.z - w.g.position.z) / speed() < 1.1) deskTarget.set(w.h.tx, w.h.ty, 0);
  const d = deskTarget.sub(camera.position), L = d.length(), step = 3.2 * dt;
  if (L > step) d.multiplyScalar(step / L);
  camera.position.add(d);
}
K.deskDrive = BOT ? (h) => {
  if (h.side === 'left') return false;
  let tgt = null, bz = -99;
  for (const w of walls) {
    const z = w.g.position.z;
    if (z > K.head.z + 0.2 || z < K.head.z - 1.6) continue;
    for (const o of w.orbs) if (o.alive && z > bz) { bz = z; tgt = o; }
  }
  if (tgt) { tgt.m.getWorldPosition(op); h.pos.lerp(op, 0.35); }
  else h.pos.set(0.25, K.head.y - 0.35, K.head.z - 0.4);
  h.dir.set(0, 0, -1); h.trigger = false;
  if (game.state !== 'play' && Math.random() < 0.02) h.trigger = true;
  return true;
} : null;

// ===== ループ =====
function update(dt) {
  if (K.desk && !K.xr) deskHead(dt);
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    if (K.anyTriggerDown && game.lockT <= 0) startGame();
  }
  if (game.state === 'play') {
    game.spawnT -= dt;
    if (game.spawnT <= 0) spawnWall();
    if (game.feverT > 0) { game.feverT -= dt; if (game.feverT <= 0) { game.feverT = 0; drawHud(); } }
  }
  const v = speed();
  const fever = game.feverT > 0;
  for (const w of walls) {
    const prevZ = w.g.position.z;
    if (game.state === 'play') w.g.position.z += v * dt;
    const z = w.g.position.z;
    if (game.state === 'play' && !w.passed && prevZ < K.head.z && z >= K.head.z) passWall(w);
    if (game.state === 'play') grabOrbs(w);
    if (fever && !w.hit) { rainbow.setHSL((K.t * 0.5 + z * 0.03) % 1, 0.9, 0.6); w.mat.color.copy(rainbow); w.fmat.color.copy(rainbow); }
    const past = z - K.head.z;
    w.mat.opacity = past > 0 ? Math.max(0, 0.3 - past * 0.4) : 0.3 + K.beat.pulse * 0.08;
    w.fmat.opacity = past > 0 ? Math.max(0, 1 - past * 1.2) : 1;
    w.mark.rotation.z += dt * 2; w.frm.visible = past < 0.15;
    for (const o of w.orbs) o.m.rotation.y += dt * 3;
  }
  walls = walls.filter((w) => { if (w.g.position.z > K.head.z + 2.5) { removeWall(w); return false; } return true; });

  wallT.value = K.t; movers[0].rotation.y += dt * 0.01;
  { const s = (K.t * 0.045) % 1, a = -1.1; movers.ship.position.set(30 - s * 62, 8 - s * 5, -70 + s * 88); movers.ship.rotation.set(0.06, Math.atan2(62, -88), a * 0.1); }
  // 拍に合わせて部屋の線が光る。FEVER 中は虹色
  frameHot.setHSL((K.t * 0.4) % 1, 0.9, 0.6);
  frameMat.color.copy(frameBase).lerp(fever ? frameHot : frameHot.setHex(0x9b6bff), K.beat.pulse * (fever ? 1 : 0.5));
  K.beat.on = game.state === 'play';
  K.beat.bpm = 112 + v * 3;
  K.beat.level = fever ? 4 : Math.min(3, Math.floor(game.combo / 5));

  if (game.shown < game.score) { game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6)); drawHud(); }
  else if (fever && Math.round(K.t * 10) % 3 === 0) drawHud();
}

drawHud();
K.bindOverlay({
  vrNote: '立って、左右と下に体を動かせる空間をあけてください。頭の位置で判定するので、歩き回らずその場で遊んでください。',
  onStart: () => { readyBoard(); game.state = 'ready'; game.lockT = 0.3; },
  onEnd: () => { for (const w of walls) removeWall(w); walls = []; game.state = 'ready'; K.hideBoard(); },
});
K.warm(wallMat(0xffffff), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false }));
K.start(update);
if (DEBUG) window.__g = { K, game, walls: () => walls, startGame, run: K.run };
