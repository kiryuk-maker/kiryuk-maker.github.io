import { prepareRealism, photoDetail, photoNormal, realIceMaps } from '../kit/realism-vr.js';
await prepareRealism('pose');
// POSE MIRROR：正面の鏡にお手本のポーズが出る。拍に合わせて、頭と両手を同じ形に合わせる
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, Model, vmat, texMat, roundBox, lathe, planarUV, lumpy, energyMat, beamMesh, joint, stretch, instances, personGeo, rnd } from '../kit/vrkit.js?v=20261228real1';
import { fanGeos, fanStick } from '../kit/human.js?v=20261228real1';
const FANS = await fanGeos().catch(() => null), crowdGeo = (c, k) => (FANS ? fanStick(FANS, k, c) : personGeo(c));

const K = createKit({ demo: 'pose', sound: { song: 'pose', music: 'disco', amb: ['crowd'], reverb: [1.2, 0.12], seed: 23 }, bg: 0x140c26, fog: [12, 40], exposure: 1.1,
  sky: { top: 0x0a0618, hor: 0x2a1848, ground: 0x0a0614, exp: 0.5, neb: 0.4, stars: 0.4, seed: 1.9 },
  skyOpt: { envIntensity: 1, panels: [{ p: [0, 7, 0], w: 6, h: 6, c: 0xffe8d0, i: 4 }, { p: [-7, 3, -2], w: 1.4, h: 5, c: 0x34dcff, i: 7 }, { p: [7, 3, -2], w: 1.4, h: 5, c: 0xff4fd8, i: 7 }, { p: [0, 3, 7], w: 8, h: 2, c: 0xffd0a0, i: 4 }] },
  light: { hemi: [0xd8c8ff, 0x5a3a30, 0.85], sun: 0xfff0e0, int: 2.3, dir: [0.3, 1, 0.55], box: 4.5, at: [0, 0, -1.4] }, deskCam: [0, 1.6, 0], deskLook: [0, 1.35, -3] });
const { scene, camera } = K;
const TIME = 70, FEVER_T = 8, IMG = 2.7, F = new V3(0, 0, -1), R = new V3(1, 0, 0);
const TOL = { head: [0.09, 0.2], hand: [0.13, 0.28] };

// ===== 舞台 =====
const set = new THREE.Group(); scene.add(set); const bulbs = [], beams = [];
{ // 舞台：磨いた木の床・幕・大きな鏡・照明
  const up = (g) => g.rotateX(-Math.PI / 2);
  const fl = new THREE.Mesh(planarUV(up(new THREE.PlaneGeometry(16, 12)), 0.42), texMat('wood', { a: 0x5a3018, b: 0xb87840, planks: 5, rough: 0.2 }, 1, { envMapIntensity: 1.1 })); fl.receiveShadow = true; set.add(fl);
  // HIGH_LOAD_VENUE: inlaid stage apron and decorative floor bands, flush with the floor.
  {const F=new Model(), dark={c:0x4c2819,r:.38}, brass={c:0xc69f5e,m:.74,r:.36};
   for(const s of [-1,1]){
    F.add(new THREE.BoxGeometry(.18,.009,10.1),{...dark,p:[s*3.1,.005,-.85]});
    for(const k of [-1,1])F.add(new THREE.BoxGeometry(.023,.004,10.1),{...brass,p:[s*3.1+k*.10,.011,-.85]});
    for(let i=0;i<13;i++){
     const z=-5.45+i*.74;F.add(new THREE.BoxGeometry(.16,.004,.16),{...brass,p:[s*3.1,.012,z],rot:[0,Math.PI/4,0]});
    }
   }
   F.add(new THREE.BoxGeometry(6.2,.009,.19),{...dark,p:[0,.005,-5.85]});
   for(const z of [-5.97,-5.73])F.add(new THREE.BoxGeometry(6.42,.004,.023),{...brass,p:[0,.012,z]});
   const d=F.mesh(vmat(),false);d.name='HL_stage_inlaid_marquetry';set.add(d);
  }
  const cur = (w, h, n, amp, sc) => { const g = new THREE.PlaneGeometry(w, h, n * 8, 10), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) / h + 0.5; P.setZ(i, Math.sin(x / w * n * 6.2832) * amp * (1 - y * 0.35) + Math.sin(x * 1.7) * amp * 0.5); P.setX(i, x * (1 + (1 - y) * sc)); } g.computeVertexNormals(); return g; };
  const M = new Model(), red = { c: 0x5a0c1c, top: 0xb82038, r: 0.75 }; const curtain=(g,o)=>{const b=new Model();b.add(g,o);set.add(photoDetail(b.mesh(vmat({side:THREE.DoubleSide}),false),'fabric',2.7,.6))}; curtain(cur(15, 6.4, 22, 0.14, 0), { c: 0x2a0a30, top: 0x5a1a5c, r: 0.8, p: [0, 3.2, -5.4] });
  for (const s of [-1, 1]) { curtain(cur(2.8, 6.2, 7, 0.16, -0.08), { ...red, p: [s * 4.4, 3.1, -4.0], rot: [0, -s * 0.25, 0] }); curtain(cur(9, 6.4, 14, 0.14, 0), { ...red, p: [s * 6.6, 3.2, 0], rot: [0, -s * Math.PI / 2, 0] }); M.add(new THREE.TorusGeometry(0.5, 0.05, 8, 24), { c: 0xe8b850, r: 0.25, m: 1, p: [s * 4.4, 1.5, -3.9], s: [1.6, 0.5, 0.6], rot: [Math.PI / 2, 0, 0] }); }
  curtain(cur(13, 1.1, 18, 0.12, 0), { ...red, p: [0, 5.3, -3.6] }); M.add(new THREE.CylinderGeometry(0.05, 0.05, 13, 10), { c: 0xe8b850, r: 0.25, m: 1, p: [0, 5.85, -3.6], rot: [0, 0, Math.PI / 2] });
  for (let i = 0; i < 26; i++) M.add(new THREE.SphereGeometry(0.05, 8, 6), { c: 0xe8b850, r: 0.3, m: 1, p: [-6.25 + i * 0.5, 4.73, -3.5] });
  set.add(M.mesh(vmat({ side: THREE.DoubleSide }), false));
  // Layered gold braid ropes and hanging tassels on the existing side curtains.
  {const G=new Model(),gold={c:0xc89a3d,m:.68,r:.4},shadow={c:0x7a4d19,m:.2,r:.62};
    for(const s of [-1,1]){
      const x=s*4.14,z=-3.62;
      G.add(new THREE.TorusGeometry(.22,.028,8,28),{...gold,p:[x,1.48,z],rot:[.16,0,s*.17],s:[.9,.62,1]});
      for(const t of [-1,1]){
        const X=x+t*.10,Y=1.08-t*.08;
        G.add(new THREE.CylinderGeometry(.018,.018,.38,9),{...gold,p:[X,1.32,z+.04],rot:[0,0,t*.11]});
        G.add(lathe([[0,.03],[.046,0],[.05,-.10],[.038,-.18],[0,-.19]],18),{...gold,p:[X,Y,z+.04]});
        for(let k=0;k<10;k++){const a=k*Math.PI/5;G.add(new THREE.CylinderGeometry(.005,.004,.15,5),{...shadow,p:[X+Math.sin(a)*.04,Y-.19,z+.04+Math.cos(a)*.04],rot:[Math.cos(a)*.12,0,Math.sin(a)*.12]});}
      }
    }
    G.add(new THREE.CylinderGeometry(.035,.035,10.2,12),{...gold,p:[0,4.72,-3.40],rot:[0,0,Math.PI/2]});
    const m=G.mesh(vmat(),false);m.name='HL_curtain_braid_tassels';set.add(m);
  }
  const T = new Model(), st = { c: 0x5a6280, r: 0.35, m: 0.9 }; for (const y of [5.5, 5.85]) T.add(new THREE.CylinderGeometry(0.035, 0.035, 11, 8), { ...st, p: [0, y, -1.2], rot: [0, 0, Math.PI / 2] }); for (let i = 0; i < 24; i++) T.add(new THREE.CylinderGeometry(0.013, 0.013, 0.55, 5), { ...st, p: [-5.3 + i * 0.46, 5.67, -1.2], rot: [0, 0, i % 2 ? 0.85 : -0.85] });
  for (let i = 0; i < 6; i++) { const x = -4 + i * 1.6; T.add(lathe([[0, 0.2], [0.1, 0.2], [0.13, 0.1], [0.14, -0.16], [0.16, -0.2], [0.13, -0.2]], 18), { c: 0x22263a, r: 0.4, m: 0.6, p: [x, 5.25, -1.2] }); T.add(new THREE.CircleGeometry(0.125, 18), { c: 0xffffff, e: 5, p: [x, 5.07, -1.2], rot: [Math.PI / 2, 0, 0] }); const c = [COL.c, COL.r, 0xffe8c0, 0xffe8c0, COL.v, COL.a][i], b = beamMesh(c, 5.6, 0.12, 0.85, 0.2); b.position.set(x, 5.05, -1.2); set.add(b); beams.push(b); } set.add(T.mesh(vmat({ side: THREE.DoubleSide }), false));
}
const audience = [];
{ // 客席：段々の椅子・観客・二階席・出口の明かり（振り向くと見える）
  const R0 = rnd(51), S = new Model(), wall = { c: 0x3a1428, top: 0x5a2038, r: 0.85 }, gd = { c: 0xe0b050, r: 0.25, m: 1 };
  S.add(new THREE.BoxGeometry(17, 0.9, 0.2), { c: 0x6a3a20, top: 0x8a5030, r: 0.6, p: [0, -0.46, 6.0] }); for (let i = 0; i < 17; i++) S.add(new THREE.SphereGeometry(0.07, 10, 8, 0, 6.3, 0, 1.6), { c: 0xffe2a8, e: 2.4, p: [-7.2 + i * 0.9, 0.0, 5.85] });
  for (let i = 0; i < 9; i++) S.add(new THREE.BoxGeometry(17, 0.4, 1.2), { c: 0x24101c, r: 0.95, p: [0, -1.05 + i * 0.34, 7.6 + i * 1.2] });
  for (const s of [-1, 1]) { S.add(new THREE.BoxGeometry(0.4, 9, 15), { ...wall, p: [s * 8.6, 3, 12] }); for (let i = 0; i < 4; i++) { const z = 7.5 + i * 3; S.add(roundBox(0.2, 4.6, 0.5, 0.06, 1), { ...gd, p: [s * 8.36, 2.6, z] }); S.add(lathe([[0, 0], [0.1, 0.02], [0.17, 0.14], [0.14, 0.2], [0, 0.22]], 16), { c: 0xffd9a0, e: 1.8, p: [s * 8.15, 2.9, z + 1.5] }); } }
  S.add(new THREE.BoxGeometry(17.4, 9, 0.4), { ...wall, p: [0, 3.5, 19] }); S.add(roundBox(17, 0.9, 0.35, 0.1, 2), { c: 0x7a1c30, top: 0xb03048, r: 0.7, p: [0, 4.0, 14.2] }); S.add(roundBox(17, 0.12, 0.45, 0.05, 1), { ...gd, p: [0, 4.5, 14.2] }); S.add(new THREE.BoxGeometry(17, 0.25, 5), { c: 0x24101c, r: 0.9, p: [0, 3.5, 16.6] }); for (let i = 0; i < 12; i++) S.add(new THREE.SphereGeometry(0.16, 12, 10), { ...gd, s: [1.6, 1, 0.5], p: [-7.2 + i * 1.31, 4.0, 14.0] });
  for (const x of [-5, 5]) { S.add(new THREE.BoxGeometry(1.5, 2.3, 0.1), { c: 0x1a0a12, p: [x, 2.7, 18.75] }); S.add(new THREE.BoxGeometry(0.9, 0.28, 0.1), { c: 0x40ff9a, e: 1.6, p: [x, 4.1, 18.74] }); }
  for (let i = 0; i < 5; i++) { S.add(new THREE.TorusGeometry(0.5 + i * 0.28, 0.03, 8, 40), { ...gd, rot: [Math.PI / 2, 0, 0], p: [0, 7.2 - i * 0.3, 11] }); for (let k = 0; k < 8 + i * 3; k++) { const a = k / (8 + i * 3) * 6.2832, r = 0.5 + i * 0.28; S.add(new THREE.SphereGeometry(0.05, 8, 6), { c: 0xffe8c0, e: 2.4, p: [Math.cos(a) * r, 7.26 - i * 0.3, 11 + Math.sin(a) * r] }); } } S.add(new THREE.CylinderGeometry(0.02, 0.02, 2, 6), { ...gd, p: [0, 8.2, 11] });
  set.add(S.mesh(vmat({ side: THREE.DoubleSide }), false)); const cg = glowSprite(0xffd090, 5); cg.position.set(0, 6.6, 11); cg.material.opacity = 0.3; set.add(cg);
  const seat = new Model(); seat.add(roundBox(0.56, 0.12, 0.5, 0.05, 2), { c: 0xa01c34, r: 0.85, p: [0, 0.42, 0] }); seat.add(roundBox(0.56, 0.66, 0.12, 0.05, 2), { c: 0x8a1830, top: 0xc02c48, r: 0.85, p: [0, 0.76, 0.26], rot: [0.12, 0, 0] }); for (const s of [-1, 1]) seat.add(roundBox(0.06, 0.28, 0.46, 0.02, 1), { c: 0x3a2018, r: 0.6, p: [s * 0.31, 0.46, 0] });
  const pos = []; for (let r = 0; r < 9; r++) for (let c = 0; c < 22; c++) { const x = -7.1 + c * 0.64 + (c > 10 ? 0.7 : 0); if (x < 7.6) pos.push([x, -0.85 + r * 0.34, 7.6 + r * 1.2]); }
  set.add(instances(seat.build(), vmat(), pos.length, (o, i) => { o.position.set(...pos[i]); }, false));
  for (let g2 = 0; g2 < 3; g2++) { const im = instances(crowdGeo([COL.c, COL.r, 0][g2], g2), vmat({ matte: true }), 58, (o, i, c) => { const p = pos[Math.floor(R0() * pos.length)]; o.position.set(p[0], p[1] + 0.12, p[2]); o.rotation.y = Math.PI + (R0() - 0.5) * 0.4; c.setHSL(R0(), 0.4, 0.35 + R0() * 0.25); }, false); im.frustumCulled = false; set.add(im); audience.push(im); }
}
const frame = (() => { // 鏡の枠：金の額と電球
  const M = new Model(), gd = { c: 0xe0b050, r: 0.25, m: 1 }, w = 1.42, h = 1.27;
  for (const s of [-1, 1]) { M.add(roundBox(0.14, h * 2 + 0.14, 0.12, 0.04, 2), { ...gd, p: [s * w, 0, -0.06] }); M.add(roundBox(w * 2 + 0.14, 0.14, 0.12, 0.04, 2), { ...gd, p: [0, s * h, -0.06] }); M.add(roundBox(0.03, h * 2 - 0.1, 0.06, 0.01, 1), { c: 0x3a2a1a, r: 0.6, p: [s * (w - 0.09), 0, -0.03] }); for (const t of [-1, 1]) M.add(new THREE.SphereGeometry(0.11, 18, 12), { ...gd, p: [s * w, t * h, -0.04] }); }
  for (const s of [-1, 1]) { M.add(new THREE.CylinderGeometry(0.05, 0.06, 0.5, 12), { ...gd, p: [s * 0.9, -h - 0.28, -0.1] }); M.add(roundBox(0.5, 0.06, 0.6, 0.03, 2), { ...gd, p: [s * 0.9, -h - 0.5, -0.1] }); }
  const f = M.mesh(vmat()); const B = new Model(); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { if (i) B.add(new THREE.SphereGeometry(0.036, 12, 9), { c: 0xffe2a8, e: 2.2, p: [s * w, -h + i * h / 4.5, 0.025] }); B.add(new THREE.SphereGeometry(0.036, 12, 9), { c: 0xffe2a8, e: 2.2, p: [-w + (i + 0.5) * w / 4.5, s * h, 0.025] }); }
  const bm = vmat(); bulbs.push(bm); f.add(B.mesh(bm, false)); return f;
})();
scene.add(frame);
// HIGH_LOAD_VENUE: faceted art-deco mirror surround with visible fluting, bead moulding, and a weighted plinth.
{const D=new Model(),dark={c:0x5f291d,r:.34,m:.25},brass={c:0xcaa76d,r:.3,m:.92},edge={c:0xf8dfa4,r:.28,m:.72};
 for(const s of [-1,1]){
  D.add(roundBox(.16,2.78,.18,.026,2),{...dark,p:[s*1.56,0,-.075]});
  for(const k of [-1,1])D.add(roundBox(.032,2.72,.065,.012,2),{...brass,p:[s*1.56+k*.063,0,.032]});
  for(let i=0;i<11;i++){
   const y=-1.15+i*.23;
   D.add(new THREE.SphereGeometry(.040,10,8),{...edge,p:[s*1.56,y,.045],s:[1,.75,.47]});
  }
  for(const t of [-1,1]){
   D.add(roundBox(.22,.20,.12,.035,2),{...brass,p:[s*1.56,t*1.38,-.016]});
   D.add(new THREE.SphereGeometry(.077,14,10),{...edge,p:[s*1.56,t*1.38,.055],s:[1,1,.36]});
  }
  D.add(roundBox(.14,.43,.19,.025,2),{...dark,p:[s*1.34,-1.56,-.09]});
  D.add(roundBox(.38,.10,.43,.035,2),{...brass,p:[s*1.34,-1.75,-.08]});
 }
 D.add(roundBox(3.30,.13,.16,.035,2),{...dark,p:[0,-1.40,-.075]});
 for(const y of [-1.34,-1.46])D.add(roundBox(3.25,.027,.055,.009,1),{...brass,p:[0,y,.03]});
 D.add(roundBox(3.18,.07,.12,.019,2),{...edge,p:[0,1.38,-.07]});
 const mesh=D.mesh(vmat(),false);mesh.name='HL_carved_mirror_surround';frame.add(mesh);
}
const mirrorBg = new THREE.Mesh(new THREE.PlaneGeometry(2.74, 2.44), new THREE.MeshStandardMaterial({ color: 0x7a7cb0, roughness: 0.16, metalness: 1, envMapIntensity: 1.5 }));
scene.add(mirrorBg);

// ===== 人形（お手本と、鏡に映った自分） =====
const J = { limb: new THREE.CylinderGeometry(1, 0.78, 1, 18, 1, true).rotateX(Math.PI), ball: new THREE.SphereGeometry(1, 22, 16) };
const headGeo = (() => { const M = new Model(); M.add(lumpy(new THREE.SphereGeometry(0.105, 30, 24), 0.02, 4, 2), { c: 0xffffff, r: 0.3, s: [0.86, 1.14, 0.96] }); M.add(new THREE.SphereGeometry(0.1, 26, 10, 0.5, Math.PI - 1.0, 1.15, 0.62), { c: 0x141a2c, r: 0.08, m: 0.5, s: [0.92, 1.1, 1.08] }); for (const s of [-1, 1]) { M.add(new THREE.CylinderGeometry(0.028, 0.028, 0.022, 18), { c: 0x8a94b4, r: 0.3, m: 0.8, rot: [0, 0, Math.PI / 2], p: [s * 0.092, 0, 0] }); M.add(new THREE.SphereGeometry(0.0125, 12, 8), { c: 0x7ff0ff, e: 2.5, s: [1.3, 1, 0.5], p: [s * 0.034, 0.016, 0.1065] }); } return M.build(); })();
const torsoGeo = lathe([[0, 0], [0.085, 0.005], [0.115, 0.05], [0.108, 0.16], [0.118, 0.27], [0.15, 0.38], [0.168, 0.455], [0.15, 0.51], [0.085, 0.545], [0.045, 0.56], [0.042, 0.62], [0, 0.62]], 34).scale(1, 1 / 0.62, 0.66);
function makeFigure(color, ghostly) {
  const g = new THREE.Group(); scene.add(g);
  const mk = (c) => (ghostly ? energyMat(c, { base: 0.1, power: 1.3 }) : new THREE.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.1, envMapIntensity: 1.1 }));
  const body = mk(color), dark = ghostly ? body : new THREE.MeshStandardMaterial({ color: 0x4a5474, roughness: 0.35, metalness: 0.7 }), hm = ghostly ? mk(color) : vmat(), hL = mk(ghostly ? color : COL.c), hR = mk(ghostly ? color : COL.a);
  if (ghostly) K.anim(body, hm, hL, hR);
  const add = (geo, mat, r = 1) => { const m = new THREE.Mesh(geo, mat); m.scale.setScalar(r); m.castShadow = !ghostly; g.add(m); return m; };
  const fig = { g, body, mats: ghostly ? [body, hm, hL, hR] : [], headMat: hm, handMats: [hL, hR], head: add(headGeo, hm), torso: add(torsoGeo, body), pelvis: add(J.ball, dark, 0.1), hands: [add(J.ball, hL, 0.052), add(J.ball, hR, 0.052)], limbs: [], joints: [] };
  const gk = fig.k = ghostly ? 1.28 : 1;
  for (const [a, b] of [[0.046, 0.04], [0.04, 0.034], [0.046, 0.04], [0.04, 0.034], [0.07, 0.058], [0.056, 0.044], [0.07, 0.058], [0.056, 0.044]]) { const m = add(J.limb, body); m.scale.set(a * gk, 1, a * gk); fig.limbs.push(m); void b; }
  for (const r of [0.058, 0.044, 0.058, 0.044, 0.06, 0.06]) fig.joints.push(add(J.ball, dark, r * gk)); fig.feet = [0, 1].map(() => { const m = add(J.ball, dark); m.scale.set(0.05, 0.042, 0.115); return m; });
  return fig;
}
const ghost = makeFigure(COL.c, true);
const me = makeFigure(0xf2f4fb, false);
const closing = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 64), new THREE.MeshBasicMaterial({ color: COL.j, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
scene.add(closing);
// 手の目安（実際の手の位置。腕の届くところに小さな輪）
const handMarks = [COL.c, COL.a].map((c) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.006, 10, 44), new THREE.MeshBasicMaterial({ toneMapped: false, color: c, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(m); return m;
});
K.addGloves({ c1: 0xf4f4fa, c2: 0x2a2440, accent: [COL.c, COL.a] });

// 体の座標（右 x・上 y・前 z）→ 世界。鏡の像は z を IMG - z に折り返す
const home = new V3(); let H = 1.6, S = 1;
const toWorld = (x, y, z, out = new V3()) => out.copy(home).addScaledVector(R, x).addScaledVector(F, z).setY(y);
const mirror = (p, out = new V3()) => {
  const x = p.x - home.x, z = -(p.z - home.z);
  return toWorld(x, p.y, IMG - z, out);
};
const _a = new V3(), _b = new V3(), _n = new V3(), _down = new V3(), _front = new V3();
function drawFigure(fig, head, lh, rh, hip) {
  fig.head.position.copy(head); fig.head.lookAt(head.x - F.x * 5, head.y, head.z - F.z * 5); fig.head.scale.setScalar(S * (fig.k > 1 ? 1.16 : 1));
  fig.hands[0].position.copy(lh); fig.hands[1].position.copy(rh);
  _n.copy(head); _n.y -= 0.1 * S; _b.copy(hip); _b.y -= 0.02; stretch(fig.torso, _b, _n); fig.torso.position.copy(_b); fig.torso.scale.x = fig.torso.scale.z = S * (fig.k > 1 ? 1.16 : 1); fig.pelvis.position.copy(hip); fig.pelvis.scale.set(0.125 * S, 0.1 * S, 0.09 * S);
  const sh = [0, 1].map((i) => new V3().copy(_n).addScaledVector(R, (i ? 1 : -1) * 0.17 * S).setY(_n.y - 0.1 * S)), tip = [lh, rh];
  for (let i = 0; i < 2; i++) {
    const sg = i ? 1 : -1, e = new V3(); _down.set(0, -1, 0).addScaledVector(R, sg * 0.55).addScaledVector(F, 0.35); joint(sh[i], tip[i], 0.3 * S, 0.29 * S, _down, e);
    stretch(fig.limbs[i * 2], sh[i], e); stretch(fig.limbs[i * 2 + 1], e, tip[i]); fig.joints[i * 2].position.copy(sh[i]); fig.joints[i * 2 + 1].position.copy(e);
    const hp = _a.copy(hip).addScaledVector(R, sg * 0.085 * S).setY(hip.y - 0.03).clone(), ft = new V3().copy(home).addScaledVector(F, IMG).addScaledVector(R, sg * 0.16 * S).setY(0.07), kn = new V3(); _front.copy(F).negate().addScaledVector(R, sg * 0.35); joint(hp, ft, 0.44 * S, 0.43 * S, _front, kn);
    stretch(fig.limbs[4 + i * 2], hp, kn); stretch(fig.limbs[5 + i * 2], kn, ft); fig.joints[4 + i].position.copy(kn); fig.feet[i].position.copy(ft).addScaledVector(F, -0.05).setY(0.045);
  }
}

// ===== ポーズ（頭の高さ 1.65m の人を基準に、身長で伸び縮み） =====
// h: [横, 上下] 頭、l / r: [横, 頭からの上下, 前] 左手・右手
const POSES = [
  { n: 'T', h: [0, 0], l: [-0.7, -0.17, 0.1], r: [0.7, -0.17, 0.1] },
  { n: 'Y', h: [0, 0], l: [-0.38, 0.33, 0.05], r: [0.38, 0.33, 0.05] },
  { n: 'squat', h: [0, -0.35], l: [-0.2, -0.45, 0.45], r: [0.2, -0.45, 0.45] },
  { n: 'leanL', h: [-0.24, -0.04], l: [-0.5, -0.62, 0.1], r: [-0.12, 0.3, 0.05] },
  { n: 'leanR', h: [0.24, -0.04], l: [0.12, 0.3, 0.05], r: [0.5, -0.62, 0.1] },
  { n: 'push', h: [0, 0], l: [-0.16, -0.25, 0.58], r: [0.16, -0.25, 0.58] },
  { n: 'upL', h: [0, 0], l: [-0.32, 0.32, 0.1], r: [0.45, -0.75, 0.1] },
  { n: 'upR', h: [0, 0], l: [-0.45, -0.75, 0.1], r: [0.32, 0.32, 0.1] },
  { n: 'wide', h: [0, -0.42], l: [-0.62, -0.5, 0.2], r: [0.62, -0.5, 0.2] },
  { n: 'reachR', h: [0.12, 0], l: [-0.12, -0.55, 0.2], r: [0.58, 0.3, 0.25] },
  { n: 'reachL', h: [-0.12, 0], l: [-0.58, 0.3, 0.25], r: [0.12, -0.55, 0.2] },
  { n: 'cross', h: [0, -0.1], l: [0.18, -0.35, 0.4], r: [-0.18, -0.35, 0.4] },
  { n: 'low', h: [0, -0.25], l: [-0.35, -0.95, 0.25], r: [0.35, -0.95, 0.25] },
  { n: 'sideL', h: [-0.15, 0], l: [-0.75, -0.05, 0.0], r: [-0.3, -0.2, 0.3] },
  { n: 'sideR', h: [0.15, 0], l: [0.3, -0.2, 0.3], r: [0.75, -0.05, 0.0] },
];
function poseTargets(p) {
  const k = S;
  return {
    head: toWorld(p.h[0] * k, H + p.h[1] * k, 0),
    l: toWorld(p.l[0] * k, H + p.l[1] * k, p.l[2] * k),
    r: toWorld(p.r[0] * k, H + p.r[1] * k, p.r[2] * k),
    hip: toWorld(p.h[0] * k * 0.4, Math.max(0.5, H - 0.72 * k + p.h[1] * k * 0.8), 0),
  };
}

// ===== 得点板 =====
const hud = K.makeHud(2.4, 0.46);
const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, poses: 0, perfects: 0, misses: 0,
  gauge: 0, fever: 0, lockT: 0, queue: [], cur: null, best: best('pose'), lastPose: -1 };
const mult = () => Math.min(6, 1 + Math.floor(game.combo / 4));
function drawHud() {
  const fv = game.fever > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: 'COMBO', value: `${game.combo} ×${mult() * (fv ? 2 : 1)}`, color: fv ? CSS.r : CSS.j },
  ], { value: fv ? game.fever / FEVER_T : game.gauge, color: fv ? CSS.r : CSS.c, label: fv ? 'FEVER ×2' : 'FEVER' });
}
function layout() {
  home.set(K.head.x, 0, K.head.z);
  H = clamp(K.head.y, 1.0, 2.0); S = H / 1.65;
  const c = toWorld(0, H - 0.35, IMG - 0.05);
  frame.position.copy(c); mirrorBg.position.copy(c).addScaledVector(F, 0.32); frame.position.addScaledVector(F, 0.3);
  set.position.copy(home); frame.lookAt(home.x, c.y, home.z); mirrorBg.lookAt(home.x, c.y, home.z);
  hud.mesh.position.copy(toWorld(0, H + 1.05, IMG)); hud.mesh.lookAt(home.x, H, home.z);
}
function readyBoard() {
  K.showBoard('POSE MIRROR', [
    '正面の鏡に映る白い自分を、水色のお手本に重ねる',
    '輪が閉じた瞬間の形で判定。頭・左手・右手それぞれ PERFECT を狙う',
    { t: 'トリガーでスタート（70秒）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.c);
}
function startGame() {
  layout();
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, poses: 0, perfects: 0, misses: 0, gauge: 0, fever: 0, queue: [], cur: null, lastPose: -1 });
  K.beat.bpm = 100;
  game.beatsPer = 8; game.nextAt = K.t + 1.2;
  K.hideBoard(); K.sfx.fanfare(); K.hype('STRIKE A POSE!', CSS.c, '', 1.2, 3.2);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5; game.cur = null;
  K.finish({ key: 'pose', game, title: 'TIME UP', color: CSS.c, q: game.poses / Math.max(1, game.poses + game.misses) * 0.55 + game.perfects / Math.max(1, game.poses) * 0.45,
    stat: [['ポーズ', game.poses], ['PERFECT', game.perfects], ['MISS', game.misses], ['最大コンボ', game.maxCombo]] });
}
// 判定の瞬間を BGM の拍（4分音符）にそろえる
let lastQ = 0;
K.onBeat((i, when) => { if (i % 2 === 0) lastQ = when; });
function onBeatTime(t) { const q = 60 / K.beat.bpm; return lastQ + Math.max(1, Math.ceil((t - lastQ) / q - 0.25)) * q; }
function newPose(at, lead) {
  at = onBeatTime(at); lead = at - K.t;
  let i; do i = Math.floor(Math.random() * POSES.length); while (i === game.lastPose);
  game.lastPose = i;
  game.cur = { p: POSES[i], t: poseTargets(POSES[i]), at, lead, judged: false };
}

// ===== 判定 =====
const hm = new V3(), lm = new V3(), rm = new V3(), hipM = new V3();
function grade(d, tol) { return d < tol[0] ? 2 : d < tol[1] ? 1 : 0; }
function parts() {
  const c = game.cur.t, L = K.hand('left'), Rh = K.hand('right');
  const dh = Math.hypot(K.head.x - c.head.x, K.head.y - c.head.y, K.head.z - c.head.z);
  return [grade(dh, TOL.head), grade(L.pos.distanceTo(c.l), TOL.hand), grade(Rh.pos.distanceTo(c.r), TOL.hand)];
}
function judge() {
  const g = parts(), sum = g[0] + g[1] + g[2];
  game.poses++;
  const fv = game.fever > 0 ? 2 : 1;
  const at = toWorld(0, H + 0.6, IMG - 0.4);
  if (sum === 0 || g.filter((x) => x === 0).length >= 2) {
    game.combo = 0; game.misses++;
    K.popText(at, 'MISS', '#8a93a8', 1.4); K.sfx.soft();
    drawHud(); return;
  }
  const perfect = sum === 6;
  game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo);
  let pts = (sum * 60 + (perfect ? 300 : 0)) * mult() * fv;
  game.score += pts;
  if (perfect) game.perfects++;
  const label = perfect ? 'PERFECT!' : sum >= 5 ? 'GREAT' : 'GOOD';
  K.popText(at, `${label} +${pts}`, perfect ? CSS.j : sum >= 5 ? CSS.c : CSS.g, perfect ? 1.8 : 1.4);
  K.burst(toWorld(0, H - 0.2, IMG - 0.3), perfect ? COL.j : COL.c, perfect ? 50 : 24, 3.5, 0.9, 1.3);
  K.ring(toWorld(0, H - 0.35, IMG - 0.2), perfect ? COL.j : COL.c, F, 1.6, 0.5);
  K.sfx.pop(Math.min(game.combo + 3, 18), 0.2);
  if (perfect) { K.fx.chime(9, 0.8, null, 0.06); K.fx.cheer(0.45, 1.1); }
  for (const h of K.hands) h.haptic(perfect ? 0.8 : 0.4, perfect ? 70 : 35);
  if (game.combo % 4 === 0) { K.sfx.up(mult()); if (game.combo % 8 === 0) K.hype(`${game.combo} COMBO!`, pick([CSS.c, CSS.a, CSS.g]), '', 1, 3.2); }
  if (game.fever <= 0) {
    game.gauge = Math.min(1, game.gauge + (perfect ? 0.22 : sum >= 5 ? 0.12 : 0.05));
    if (game.gauge >= 1) { game.gauge = 0; game.fever = FEVER_T; K.sfx.fever(); K.hype('FEVER!!', CSS.r, '8秒間 得点2倍', 1.3, 3.2); K.confetti(toWorld(0, H + 0.5, IMG), 100); }
  }
  drawHud();
}

// ===== PC 操作と自動プレイ =====
const bot = { head: new V3(0, 1.6, 0), l: new V3(), r: new V3() };
K.deskDrive = (h) => {
  if (!BOT || !game.cur) return false;
  const tgt = h.side === 'left' ? game.cur.t.l : game.cur.t.r, b = h.side === 'left' ? bot.l : bot.r;
  b.lerp(tgt, 0.12); h.pos.copy(b); h.rayPos.copy(b); h.dir.copy(F); h.q.identity(); h.trigger = false;
  return true;
};
function deskBody(dt) {
  if (BOT) {
    if (game.cur) bot.head.lerp(game.cur.t.head, Math.min(1, dt * 7));
    K.deskPos.copy(bot.head);
  } else {
    let x = 0, y = 0;
    if (K.keys.has('KeyA')) x -= 0.25; if (K.keys.has('KeyD')) x += 0.25; if (K.keys.has('KeyS')) y -= 0.4;
    bot.head.lerp(tv.set(home.x + x, 1.6 + y, home.z), Math.min(1, dt * 8));
    K.deskPos.copy(bot.head);
  }
  K.deskLook.copy(K.deskPos).add(tv.set(0, -0.25, -3));
  K.deskCamera();
}
const tv = new V3();

// ===== ループ =====
function update(dt) {
  if (K.desk && !K.xr) deskBody(dt);
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    if ((K.anyTriggerDown || (BOT && game.lockT < -2)) && game.lockT <= 0) { startGame(); return; }
  }
  const playing = game.state === 'play';
  const fv = game.fever > 0;
  if (playing) {
    game.time -= dt;
    if (game.fever > 0) game.fever = Math.max(0, game.fever - dt);
    const el = TIME - game.time;
    K.beat.bpm = el > 45 ? 120 : el > 22 ? 110 : 100;
    game.beatsPer = el > 45 ? 6 : 8;
    // ポーズは拍の上で切り替える（ゲーム時間で管理）
    if (!game.cur && K.t >= game.nextAt - 0.01) { const lead = game.beatsPer * 30 / K.beat.bpm; newPose(K.t + lead, lead); }
    if (game.cur && !game.cur.judged && K.t >= game.cur.at) {
      game.cur.judged = true; judge();
      game.nextAt = K.t; game.cur = null;
      if (game.time > 0.5) { const lead = game.beatsPer * 30 / K.beat.bpm; newPose(K.t + lead, lead); }
    }
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) { endGame(); }
  }

  // 自分の像
  mirror(K.head, hm); mirror(K.hand('left').pos, lm); mirror(K.hand('right').pos, rm);
  hipM.copy(hm).setY(Math.max(0.5, K.head.y - 0.72 * S));
  drawFigure(me, hm, lm, rm, hipM);
  me.g.visible = game.state !== 'ready' || true;

  // お手本
  const cur = game.cur;
  ghost.g.visible = !!cur; closing.visible = !!cur && playing;
  for (const m of handMarks) m.visible = !!cur && playing;
  if (cur) {
    const t = cur.t;
    const gh = mirror(t.head, new V3()), gl = mirror(t.l, new V3()), gr = mirror(t.r, new V3()), gp = mirror(t.hip, new V3());
    drawFigure(ghost, gh, gl, gr, gp);
    const k = clamp(1 - (cur.at - K.t) / cur.lead, 0, 1);
    for (const m of ghost.mats) m.uniforms.uO.value = 0.55 + k * 0.6;
    const g = parts();
    const cols = g.map((x) => (x === 2 ? COL.j : x === 1 ? COL.g : fv ? COL.r : COL.c));
    ghost.headMat.uniforms.uC.value.setHex(cols[0]); ghost.handMats.forEach((m, i) => m.uniforms.uC.value.setHex(cols[i + 1]));
    ghost.body.uniforms.uC.value.setHex(fv ? COL.r : COL.c);
    closing.position.copy(toWorld(0, H - 0.35, IMG - 0.1)); closing.lookAt(home.x, closing.position.y, home.z);
    closing.scale.setScalar(0.35 + (1 - k) * 1.3);
    closing.material.color.setHex(fv ? COL.r : COL.j);
    handMarks[0].position.copy(t.l); handMarks[1].position.copy(t.r);
    for (const m of handMarks) { m.lookAt(K.head); m.material.opacity = 0.25 + k * 0.4; }
  }

  audience.forEach((im, i) => { im.position.y = Math.abs(Math.sin(K.t * K.beat.bpm / 60 * Math.PI * 0.5 + i)) * (playing ? fv ? 0.24 : 0.1 : 0.02); });
  bulbs[0].userData.u.uGlow.value = 0.55 + K.beat.pulse * 0.7; beams.forEach((b, i) => { b.rotation.set(Math.sin(K.t * 0.8 + i) * 0.22, 0, Math.sin(K.t * 0.6 + i * 1.9) * 0.3); b.material.uniforms.uO.value = 0.1 + K.beat.pulse * 0.12 + (fv ? 0.1 : 0); });

  K.beat.on = playing;
  K.beat.level = fv ? 4 : Math.min(3, 1 + Math.floor(game.combo / 4));
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

drawHud();
K.bindOverlay({
  vrNote: '立って遊びます。腕を大きく広げ、しゃがむので、まわりに 1.5m ほど空間をあけてください。',
  onStart: () => { layout(); readyBoard(); game.state = 'ready'; game.lockT = 0.3; },
  onEnd: () => { game.state = 'ready'; game.cur = null; K.hideBoard(); },
});
K.start(update);
if (DEBUG) window.__g = { K, game, run: K.run, startGame };
