import { prepareRealism, photoDetail, photoNormal, realIceMaps } from '../kit/realism-vr.js';
await prepareRealism('punch-pop');
// PUNCH POP：拍に合わせて飛んでくる玉を、色の合う手で殴って割る。こぶしの速さが判定に入る
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, Model, vmat, texMat, tex, roundBox, lathe, planarUV, instances, rnd, lumpy, beamMesh, personGeo, blob } from '../kit/vrkit.js?v=20261228real1';
import { fanGeos, fanStick } from '../kit/human.js?v=20261228real1';
const FANS = await fanGeos().catch(() => null), crowdGeo = (c, k) => (FANS ? fanStick(FANS, k, c) : personGeo(c));

const K = createKit({ demo: 'punch', sound: { song: 'punch', music: 'funk', amb: ['crowd'], reverb: [1.3, 0.12], seed: 29 }, bg: 0x1a0c34, fog: [14, 46], exposure: 1.1,
  sky: { top: 0x07031a, hor: 0x35155c, ground: 0x0a0616, exp: 0.4, sun: [0, 0.5, -1], neb: 0.9, nebA: 0x5a1a90, nebB: 0x1a3a8a, stars: 0.9, city: 1.2, seed: 4.4 },
  skyOpt: { envIntensity: 1, panels: [{ p: [0, 6, -3], w: 7, h: 1.2, c: 0xffffff, i: 8 }, { p: [-6, 2, -3], w: 1, h: 5, c: 0x34dcff, i: 7 }, { p: [6, 2, -3], w: 1, h: 5, c: 0xff8a3a, i: 7 }, { p: [0, 3, 6], w: 6, h: 1, c: 0xff4fd8, i: 5 }] },
  light: { hemi: [0xb8a8ff, 0x3a1a4a, 0.8], sun: 0xfff4ea, int: 2.4, dir: [0.25, 1, 0.35], box: 5, at: [0, 0, -1.5] }, deskCam: [0, 1.6, 0], deskLook: [0, 1.35, -4] });
const { scene, camera } = K;
const TIME = 80, TRAVEL_D = 7, FEVER_T = 8, MIN_SPEED = 1.0, POWER = 3.2, FIST_R = 0.07;
const UP = new V3(0, 1, 0);

// 立ち位置と向き（スタート時に測る）
const C = new V3(0, 0, 0), F = new V3(0, 0, -1), R = new V3(1, 0, 0);
let H = 1.6;

// ===== ステージ =====
const tunnel = new THREE.Group(); scene.add(tunnel);
const arena = new THREE.Group(); scene.add(arena);
const tunnelMats = [], crowd = [], beams = [];
{ // 鉄骨の輪＋ネオン管
  const M = new Model(), st = { c: 0x707a98, r: 0.32, m: 0.95 };
  for (const [r, z] of [[2.62, -0.13], [2.62, 0.13], [2.86, 0]]) M.add(new THREE.TorusGeometry(r, 0.024, 8, 72), { ...st, p: [0, 0, z] });
  for (let i = 0; i < 36; i++) { const a = i / 36 * 6.2832, b = a + 0.087, P = (r, t, z) => new V3(Math.cos(t) * r, Math.sin(t) * r, z); for (const s of [-1, 1]) { const p = P(2.62, a, s * 0.13), q = P(2.86, b, 0), d = q.clone().sub(p), l = d.length(); M.add(new THREE.CylinderGeometry(0.01, 0.01, l, 5, 1, true), { ...st, p: p.clone().addScaledVector(d, 0.5), q: new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()) }); } }
  const rg = M.build(), rm = vmat(), ng = new THREE.TorusGeometry(2.5, 0.032, 10, 96);
  for (let i = 0; i < 7; i++) {
    const m = new THREE.MeshBasicMaterial({ color: 0x5a2aa0, toneMapped: false }), r = new THREE.Group(); r.add(new THREE.Mesh(rg, rm), new THREE.Mesh(ng, m));
    r.position.set(0, 1.5, -2.9 - i * 2.3); tunnel.add(r); tunnelMats.push(m);
  }
}
{ // リング（マット・支柱・ロープ）と会場
  const R0 = rnd(31), W = 3.1, up = (g) => g.rotateX(-Math.PI / 2);
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const x = cv.getContext('2d'); x.fillStyle = '#31407e'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${R0() < 0.5 ? '0,0,20' : '190,200,255'},.05)`; x.fillRect(R0() * 1024, R0() * 1024, 2 + R0() * 22, 1.5); }
  x.strokeStyle = '#ff4fd8'; x.lineWidth = 16; x.strokeRect(50, 50, 924, 924); x.strokeStyle = '#eef2ff'; x.lineWidth = 10; x.beginPath(); x.arc(512, 512, 250, 0, 7); x.stroke(); x.font = `italic 900 128px system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#eef2ff'; x.fillText('PUNCH', 512, 455); x.fillStyle = '#ffa43a'; x.fillText('POP', 512, 575);
  const ct = new THREE.CanvasTexture(cv); ct.colorSpace = THREE.SRGBColorSpace; ct.anisotropy = 8; const nn = photoNormal('fabric',[8,8]) || tex('cloth').normalMap.clone(); nn.repeat.set(5, 5); nn.needsUpdate = true;
  const mat = new THREE.Mesh(up(new THREE.PlaneGeometry(W * 2, W * 2)), new THREE.MeshStandardMaterial({ map: ct, normalMap: nn, roughness: 0.82 })); mat.position.y = 0.004; mat.receiveShadow = true; arena.add(mat);
  const M = new Model(), st = { c: 0x8a94b4, r: 0.3, m: 0.95 }; M.add(roundBox(W * 2 + 0.5, 0.9, W * 2 + 0.5, 0.08, 2), { c: 0x1c1438, top: 0x2a1e54, r: 0.6, p: [0, -0.46, 0] }); M.add(roundBox(W * 2 + 0.56, 0.07, W * 2 + 0.56, 0.03, 1), { c: COL.r, e: 1.6, p: [0, -0.34, 0] });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const c = sx < 0 ? COL.c : COL.a; M.add(new THREE.CylinderGeometry(0.06, 0.07, 1.62, 16), { ...st, p: [sx * W, 0.8, sz * W] }); M.add(roundBox(0.26, 1.15, 0.26, 0.09, 3), { c, r: 0.45, p: [sx * (W - 0.1), 0.86, sz * (W - 0.1)], rot: [0, Math.PI / 4, 0] }); M.add(new THREE.SphereGeometry(0.085, 18, 12), { c: 0xffd23a, r: 0.2, m: 1, p: [sx * W, 1.66, sz * W] }); }
  for (const [i, y] of [0.5, 0.88, 1.26].entries()) for (const s of [-1, 1]) { const c = [0xe8ecf8, COL.r, 0xe8ecf8][i]; M.add(new THREE.CylinderGeometry(0.022, 0.022, W * 2, 10), { c, r: 0.5, p: [s * W, y, 0], rot: [Math.PI / 2, 0, 0] }); if (s > 0) M.add(new THREE.CylinderGeometry(0.022, 0.022, W * 2, 10), { c, r: 0.5, p: [0, y, W], rot: [0, 0, Math.PI / 2] }); }
  arena.add(M.mesh());
  const fl = new THREE.Mesh(planarUV(up(new THREE.CircleGeometry(44, 48)), 0.35), texMat('panel', { a: 0x191430, b: 0x2c2450, n: 2, rough: 0.14 }, 1, { metal: 0.75 })); fl.position.y = -0.9; arena.add(fl);
  // HIGH_LOAD_VENUE: equipment stacks, catwalk structure and a real concert stage backdrop.
  { const M=new Model(), dark={c:0x252936,r:.63,m:.15}, frame={c:0xb4bdcc,r:.34,m:.85}, grate={c:0x46546b,r:.65,m:.6};
    for(const s of [-1,1]){
      // Low outboard equipment platform. All parts remain outside ring width W and target corridor.
      for(const z of [-5.2,-11.2,-17.2]){
        const x=s*4.15;
        M.add(roundBox(.94,.26,1.2,.04,2),{...frame,p:[x,-.67,z]});
        M.add(roundBox(.76,1.72,.80,.05,2),{...dark,p:[x,.30,z]});
        M.add(roundBox(.68,.12,.76,.018,1),{...frame,p:[x,1.22,z]});
        // PA speaker cones face the player with separate rubber surrounds and mesh front.
        for(const y of [-.03,.60]){
          M.add(new THREE.CylinderGeometry(.27,.27,.06,28),{c:0x090d17,r:.71,p:[x,y,z+.422],rot:[Math.PI/2,0,0]});
          M.add(new THREE.TorusGeometry(.235,.026,8,28),{...grate,p:[x,y,z+.461]});
          M.add(new THREE.CylinderGeometry(.045,.13,.044,20),{c:0x333d4e,r:.72,p:[x,y,z+.468],rot:[Math.PI/2,0,0]});
          for(let u=-3;u<=3;u++)M.add(new THREE.BoxGeometry(.47*Math.sqrt(1-(u/4)**2),.01,.018),{...grate,p:[x,y+u*.061,z+.48]});
        }
        for(const y of [-.52,1.12])for(const k of [-1,1])M.add(new THREE.CylinderGeometry(.022,.022,.028,8),{...frame,p:[x+k*.316,y,z+.423],rot:[Math.PI/2,0,0]});
        M.add(new THREE.BoxGeometry(.52,.05,.03),{c:s<0?0x87ddff:0xfbc987,e:1.55,p:[x,1.14,z+.43]});
      }
      // Equipment trenches, rails and inset light covers stay below the ring floor.
      M.add(roundBox(.45,.13,16,.018,1),{...dark,p:[s*3.8,-.68,-10.6]});
      for(let z=-4.2;z>=-18.7;z-=.62)M.add(new THREE.BoxGeometry(.5,.03,.08),{...frame,p:[s*3.8,-.60,z]});
      // Backstage frame and raised catwalk outside the right and left side of tunnel.
      for(const z of [-7,-16,-22]){
        M.add(roundBox(.26,6.7,.26,.028,1),{...frame,p:[s*5.0,2.45,z]});
        M.add(roundBox(.48,.46,.48,.04,1),{...dark,p:[s*5.0,-.63,z]});
        M.add(new THREE.BoxGeometry(.18,.15,4.1),{c:0x253448,m:.55,r:.4,p:[s*5.0,5.7,z+1.9]});
      }
    }
    // Far end, behind all rings/targets: relief panels, inset service columns, overhead bridge.
    M.add(roundBox(10.4,6.4,.36,.12,2),{c:0x222a42,m:.4,r:.45,p:[0,2.45,-23.4]});
    for(let x=-4.8;x<=4.8;x+=1.2){
      M.add(roundBox(1.08,5.3,.14,.055,2),{c:0x303a53,m:.65,r:.42,p:[x,2.38,-23.15]});
      for(let y=.1;y<4.8;y+=.46)M.add(new THREE.BoxGeometry(.84,.027,.035),{...grate,p:[x,y,-23.055]});
    }
    for(const y of [.3,4.95])M.add(new THREE.BoxGeometry(9.4,.055,.06),{c:0x8a78d4,r:.4,e:.6,p:[0,y,-23.0]});
    M.add(roundBox(11.2,.22,.7,.045,2),{...frame,p:[0,5.75,-23]});
    const d=photoDetail(M.mesh(vmat(),false),'metal',1.25,.55); d.name='HL_concert_PA_rack_and_stage';arena.add(d);
  }
  // 観客
  const pm = vmat({ matte: true }), S = new Model(); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) S.add(new THREE.BoxGeometry(1.1, 0.5, 26), { c: 0x1c1538, top: 0x30245c, r: 0.8, p: [s * (6.2 + i * 1.1), -0.65 + i * 0.5, -9] }); arena.add(photoDetail(S.mesh(vmat(), false),'concrete',.75,.62));
  for (let g = 0; g < 4; g++) { const im = instances(crowdGeo([COL.c, COL.r, COL.j, COL.g][g], g), pm, 96, (o, i, c) => { const s = i % 2 ? 1 : -1, row = Math.floor(R0() * 6); o.position.set(s * (6.1 + row * 1.1), -0.4 + row * 0.5, 3.5 - R0() * 25); o.rotation.y = -s * (1.1 + R0() * 0.5); c.setHSL(R0(), 0.35, 0.35 + R0() * 0.25); }, false); im.frustumCulled = false; arena.add(im); crowd.push(im); }
  { // 後ろ：客席と入場ゲート
    const B = new Model(); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) B.add(new THREE.BoxGeometry(6, 0.5, 1.1), { c: 0x1c1538, top: 0x30245c, r: 0.8, p: [s * 5.2, -0.65 + i * 0.5, 6.4 + i * 1.1] });
    B.add(new THREE.BoxGeometry(2.6, 0.12, 8), { c: 0x3a1c70, r: 0.4, p: [0, -0.8, 8] }); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) B.add(new THREE.BoxGeometry(0.1, 0.06, 0.4), { c: i % 2 ? COL.c : COL.r, e: 2, p: [s * 1.3, -0.72, 4.6 + i * 0.85] });
    for (const s of [-1, 1]) { B.add(roundBox(0.7, 5, 0.7, 0.1, 2), { c: 0x2a2450, r: 0.4, m: 0.5, p: [s * 1.95, 1.6, 12.4] }); B.add(new THREE.BoxGeometry(0.12, 4.6, 0.06), { c: s < 0 ? COL.c : COL.a, e: 2.2, p: [s * 1.95, 1.6, 12.02] }); } B.add(roundBox(4.8, 0.9, 0.7, 0.12, 2), { c: 0x2a2450, r: 0.4, m: 0.5, p: [0, 4.4, 12.4] }); B.add(new THREE.BoxGeometry(2.9, 4, 0.1), { c: 0x120a24, r: 0.9, p: [0, 1.4, 12.7] }); arena.add(B.mesh(vmat(), false));
    const sg = document.createElement('canvas'); sg.width = 1024; sg.height = 512; const y = sg.getContext('2d'); y.fillStyle = '#0a0618'; y.fillRect(0, 0, 1024, 512); const gr = y.createLinearGradient(0, 0, 1024, 512); gr.addColorStop(0, '#34dcff'); gr.addColorStop(0.5, '#ff4fd8'); gr.addColorStop(1, '#ffa43a'); y.textAlign = 'center'; y.textBaseline = 'middle'; y.font = 'italic 900 210px system-ui'; y.shadowColor = '#ff4fd8'; y.shadowBlur = 50; y.fillStyle = gr; y.fillText('PUNCH', 512, 165); y.fillText('POP', 512, 365); y.shadowBlur = 0; y.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 512; i += 6) y.fillRect(0, i, 1024, 2);
    const st2 = new THREE.CanvasTexture(sg); st2.colorSpace = THREE.SRGBColorSpace; const scr = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshBasicMaterial({ map: st2, toneMapped: false, fog: false })); scr.position.set(0, 6.9, 12.3); scr.rotation.y = Math.PI; arena.add(scr); const back = new THREE.Mesh(roundBox(6.8, 3.6, 0.3, 0.1, 2), new THREE.MeshStandardMaterial({ color: 0x2a2450, roughness: 0.4, metalness: 0.5 })); back.position.set(0, 6.9, 12.5); arena.add(back);
    for (let g = 0; g < 2; g++) { const im = instances(crowdGeo([COL.r, COL.c][g], g), pm, 70, (o, i, c) => { const row = Math.floor(R0() * 6), s = R0() < 0.5 ? -1 : 1; o.position.set(s * (2.6 + R0() * 5.2), -0.4 + row * 0.5, 6.3 + row * 1.1); o.rotation.y = Math.PI + (R0() - 0.5) * 0.4; c.setHSL(R0(), 0.35, 0.35 + R0() * 0.25); }, false); im.frustumCulled = false; arena.add(im); crowd.push(im); }
  }
  // 天井の鉄骨と動くライト
  const T = new Model(); for (const z of [-2, -9]) { for (const y of [5.2, 5.6]) for (const d of [-0.2, 0.2]) T.add(new THREE.CylinderGeometry(0.035, 0.035, 15, 8), { ...st, p: [0, y, z + d], rot: [0, 0, Math.PI / 2] }); for (let i = 0; i < 30; i++) T.add(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 5), { ...st, p: [-7.2 + i * 0.5, 5.4, z + (i % 2 ? 0.2 : -0.2)], rot: [0, 0, i % 2 ? 0.8 : -0.8] }); }
  arena.add(T.mesh(vmat(), false));
  const H2 = new Model(); H2.add(roundBox(0.1, 0.34, 0.2, 0.03, 2), { c: 0x22263a, r: 0.5, m: 0.5, p: [0.17, 0.05, 0] }); H2.add(roundBox(0.1, 0.34, 0.2, 0.03, 2), { c: 0x22263a, r: 0.5, m: 0.5, p: [-0.17, 0.05, 0] }); H2.add(new THREE.CylinderGeometry(0.1, 0.14, 0.34, 20), { c: 0x2a2f48, r: 0.35, m: 0.7, p: [0, -0.04, 0] }); H2.add(new THREE.CircleGeometry(0.125, 20), { c: 0xffffff, e: 5, p: [0, -0.215, 0], rot: [Math.PI / 2, 0, 0] }); const hg = H2.build(), hm = vmat();
  for (let i = 0; i < 8; i++) { const b = new THREE.Group(), c = [COL.c, COL.r, COL.a, COL.v][i % 4]; b.position.set(-6 + (i % 4) * 4, 5.1, i < 4 ? -2 : -9); b.add(new THREE.Mesh(hg, hm)); const bm = beamMesh(c, 8, 0.12, 1.15, 0.28); b.add(bm); const gs = glowSprite(c, 0.9); gs.position.y = -0.25; b.add(gs); arena.add(b); beams.push({ b, bm, i }); }
}

// ===== グローブ =====
const leather = tex('leather', { size: 256 }).normalMap.clone(); leather.repeat.set(1.5, 1.5); leather.needsUpdate = true;
const gloveBody = (() => { const M = new Model(); // こぶしの先が -Z
  M.add(lumpy(new THREE.SphereGeometry(0.074, 32, 24), 0.05, 14, 4), { s: [0.92, 0.86, 1.02], p: [0, 0.004, -0.022] }); M.add(new THREE.SphereGeometry(0.06, 28, 20), { s: [0.95, 0.9, 1.15], p: [0, -0.004, 0.032] });
  M.add(new THREE.CapsuleGeometry(0.026, 0.05, 8, 18), { p: [0, 0.066, -0.012], rot: [Math.PI / 2 - 0.25, 0, 0] }); return M.build(); })();
const gloveTrim = (() => { const M = new Model(), w = { c: 0xf4f6fb, r: 0.55 };
  M.add(lathe([[0.04, 0], [0.045, 0.006], [0.042, 0.02], [0.042, 0.045], [0.044, 0.054], [0.041, 0.058], [0.034, 0.054], [0.03, 0.04], [0, 0.038]], 30), { ...w, p: [0, -0.004, 0.072], rot: [Math.PI / 2, 0, 0] }); M.add(new THREE.TorusGeometry(0.0435, 0.004, 8, 32), { c: 0xffd23a, r: 0.25, m: 1, p: [0, -0.004, 0.088] }); M.add(new THREE.CircleGeometry(0.0345, 24), { c: 0x2a2440, r: 0.9, p: [0, -0.004, 0.1245] });
  for (let i = 0; i < 4; i++) M.add(new THREE.CapsuleGeometry(0.003, 0.028, 4, 6), { ...w, p: [0, -0.064 + i * 0.0006, 0.018 + i * 0.013], rot: [0, 0, Math.PI / 2 + (i % 2 ? 0.25 : -0.25)] }); M.add(roundBox(0.042, 0.006, 0.026, 0.003, 2), { ...w, p: [0, 0.061, 0.03], rot: [0.16, 0, 0] }); return M.build(); })();
const trimMat = vmat();
for (const h of K.hands) {
  h.gloveMat = new THREE.MeshStandardMaterial({ color: COL.a, roughness: 0.42, normalMap: leather, normalScale: new THREE.Vector2(0.22, 0.22), envMapIntensity: 1.3 });
  h.glove = new THREE.Mesh(gloveBody, h.gloveMat); h.glove.castShadow = true; const tr = new THREE.Mesh(gloveTrim, trimMat); tr.castShadow = true; h.glove.add(tr); h.root.add(h.glove);
  h.glow = glowSprite(COL.a, 0.3); h.glow.material.opacity = 0.35; h.root.add(h.glow);
  h.jab = null; h.idle = new V3();
}
const handKey = (h) => (h.side === 'left' ? 'c' : 'a');
function colorGloves() { for (const h of K.hands) { const c = COL[handKey(h)]; h.gloveMat.color.setHex(c); h.glow.material.color.setHex(c); } }
colorGloves(); K.onHandSide = colorGloves;

// ===== 玉 =====
// 玉：つやのあるゴム玉に顔をつけた。半径 1 で作って拡大する（顔は +Z）
const faceBall = (c, mood) => {
  const M = new Model(), dk = { c: 0x14101e, r: 0.15 }; M.add(new THREE.SphereGeometry(1, 36, 26), { c, r: 0.22 });
  for (const s of [-1, 1]) {
    M.add(new THREE.SphereGeometry(0.25, 18, 14), { c: 0xffffff, r: 0.12, e: 0.25, s: [1, mood === 'angry' ? 0.85 : 1.15, 0.5], p: [s * 0.36, 0.22, 0.86], rot: [-0.2, s * 0.38, 0] }); M.add(new THREE.SphereGeometry(0.115, 14, 10), { ...dk, s: [1, 1.15, 0.5], p: [s * 0.34, 0.2, 0.985], rot: [-0.2, s * 0.3, 0] });
    if (mood === 'angry') M.add(roundBox(0.42, 0.11, 0.12, 0.05, 2), { ...dk, p: [s * 0.36, 0.5, 0.9], rot: [-0.4, s * 0.35, s * 0.42] });
    if (mood === 'gold') { M.add(new THREE.ConeGeometry(0.16, 0.34, 10), { c: 0xfff0a0, r: 0.15, m: 1, p: [s * 0.4, 1.05, 0], rot: [0, 0, -s * 0.35] }); }
    M.add(new THREE.SphereGeometry(0.12, 10, 8), { c: 0xff8aa8, r: 0.5, s: [1.2, 0.7, 0.3], p: [s * 0.62, -0.1, 0.76], rot: [0, s * 0.7, 0] });
  }
  if (mood === 'gold') M.add(new THREE.ConeGeometry(0.18, 0.42, 10), { c: 0xfff0a0, r: 0.15, m: 1, p: [0, 1.15, 0] });
  M.add(new THREE.TorusGeometry(0.2, 0.05, 8, 18, Math.PI), { ...dk, p: [0, mood === 'angry' ? -0.36 : -0.16, 0.95], rot: [mood === 'angry' ? -0.35 : 0.2, 0, mood === 'angry' ? 0 : Math.PI] });
  return M.build();
};
const spikeGeo = (() => { const M = new Model(); M.add(new THREE.SphereGeometry(0.72, 28, 20), { c: 0x2a0c14, r: 0.3, m: 0.6 }); for (let i = 0; i < 28; i++) { const y = 1 - (i + 0.5) / 14, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = new V3(Math.cos(a) * r, y, Math.sin(a) * r); if (d.z > 0.72) continue; M.add(new THREE.ConeGeometry(0.15, 0.55, 10), { c: 0xff3b3b, top: 0xffd0b0, r: 0.25, m: 0.3, e: 0.25, p: d.clone().multiplyScalar(0.92), q: new THREE.Quaternion().setFromUnitVectors(UP, d) }); }
  for (const s of [-1, 1]) { M.add(new THREE.SphereGeometry(0.17, 14, 10), { c: 0xffd23a, e: 2.2, s: [1.1, 0.6, 0.5], p: [s * 0.27, 0.12, 0.64], rot: [0, s * 0.35, -s * 0.35] }); } M.add(roundBox(0.4, 0.09, 0.1, 0.04, 2), { c: 0xffd23a, e: 1.6, p: [0, -0.22, 0.68] }); return M.build(); })();
const ballGeos = { c: faceBall(COL.c), a: faceBall(COL.a), w: faceBall(0xf2f4fa), heavy: faceBall(COL.v, 'angry'), gold: faceBall(COL.j, 'gold'), bomb: spikeGeo };
const ringGeo = new THREE.RingGeometry(0.92, 1, 48);
let bubbles = [];
const KIND = {
  c: { color: COL.c, css: CSS.c }, a: { color: COL.a, css: CSS.a }, w: { color: COL.w, css: CSS.w },
  heavy: { color: COL.v, css: CSS.v }, gold: { color: COL.j, css: CSS.j }, bomb: { color: COL.bad, css: CSS.bad },
};
function zonePos(x, y, out = new V3()) { return out.copy(C).addScaledVector(F, 0.5).addScaledVector(R, x).setY(H + y); }
function spawnBubble(kind, x, y, arrive) {
  const k = KIND[kind];
  const r = kind === 'heavy' ? 0.22 : 0.13;
  const target = zonePos(x, y);
  const g = new THREE.Group(); scene.add(g);
  const mat = vmat({ rim: new THREE.Color(k.color).multiplyScalar(0.55), rimP: 2.2, envMapIntensity: 1.4, fog: false });
  const body = new THREE.Mesh(ballGeos[kind], mat); body.scale.setScalar(r * (kind === 'bomb' ? 1.15 : 1)); body.castShadow = true; g.add(body);
  const glow = glowSprite(k.color, r * 3.6); glow.material.opacity = 0.4; g.add(glow);
  const ringMat = new THREE.MeshBasicMaterial({ color: k.color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const ring = new THREE.Mesh(ringGeo, ringMat); ring.position.copy(target); ring.lookAt(target.clone().sub(F)); scene.add(ring);
  const b = { g, body, mat, glow, ring, ringMat, kind, r, target, arrive, hp: kind === 'heavy' ? 3 : 1, cool: 0, alive: true, hold: kind === 'heavy' ? 1.6 : 0, speed: TRAVEL_D / game.travel };
  placeBubble(b); bubbles.push(b); return b;
}
function placeBubble(b) {
  // 紫の玉は到着点で少し止まる
  const t = b.kind !== 'heavy' || K.t < b.arrive ? K.t : K.t < b.arrive + b.hold ? b.arrive : K.t - b.hold;
  const ahead = (b.arrive - t) * b.speed;               // 到着点よりどれだけ手前にいるか
  b.g.position.copy(b.target).addScaledVector(F, ahead);
  b.ahead = ahead;
}
function removeBubble(b) {
  scene.remove(b.g, b.ring); b.mat.dispose(); b.glow.material.dispose(); b.ringMat.dispose();
}

// ===== 得点板 =====
const hud = K.makeHud(2.6, 0.5);

const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, pops: 0, misses: 0, powers: 0, justs: 0,
  gauge: 0, feverT: 0, lockT: 0, travel: 2.1, lastX: 0, count: 0, best: best('punch-pop') };
const mult = () => Math.min(8, 1 + Math.floor(game.combo / 8));
function drawHud() {
  const fever = game.feverT > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: 'COMBO', value: `${game.combo}  ×${mult() * (fever ? 2 : 1)}`, color: fever ? CSS.r : CSS.j },
  ], { value: fever ? game.feverT / FEVER_T : game.gauge, color: fever ? CSS.r : CSS.j, label: fever ? 'FEVER ×2' : 'FEVER' });
}
function readyBoard() {
  K.showBoard('PUNCH POP', [
    { t: '左手は水色、右手はオレンジの玉を殴る', color: '#ffffff' },
    '白・紫・金はどちらの手でも。紫は 3 発',
    { t: '赤いトゲは殴らない。強く速く殴ると POWER', color: '#ffb0b0' },
    { t: '前を向いてトリガーでスタート（80秒）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 36 },
  ], CSS.a);
}
function startGame() {
  for (const b of bubbles) removeBubble(b); bubbles = [];
  C.set(K.head.x, 0, K.head.z); F.copy(K.flatFwd); R.crossVectors(F, UP).normalize();
  H = K.desk ? 1.6 : clamp(K.head.y, 1.1, 2.0);
  tunnel.position.copy(C); tunnel.quaternion.setFromUnitVectors(new V3(0, 0, -1), F); arena.position.copy(C); arena.quaternion.copy(tunnel.quaternion);
  hud.mesh.position.copy(C).addScaledVector(F, 4).setY(H + 1.3); hud.mesh.lookAt(C.x, H, C.z);
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, pops: 0, misses: 0, powers: 0, justs: 0, gauge: 0, feverT: 0, count: 0, lastX: 0 });
  K.hideBoard(); K.sfx.fanfare(); K.hype('FIGHT!', CSS.a);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5;
  for (const b of bubbles) removeBubble(b); bubbles = [];
  K.finish({ key: 'punch-pop', game, title: 'TIME UP', color: CSS.a, q: game.pops / Math.max(1, game.pops + game.misses) * 0.65 + (game.powers + game.justs) / Math.max(1, game.pops * 1.6) * 0.35,
    stat: [['割った', game.pops], ['POWER', game.powers], ['JUST', game.justs], ['ミス', game.misses], ['最大コンボ', game.maxCombo]] });
}

// ===== 拍に合わせて玉を出す（4 拍かけて飛んできて、拍ちょうどに届く） =====
K.onBeat((i, when, step) => {
  if (game.state !== 'play') return;
  const el = TIME - game.time;
  const onQuarter = i % 2 === 0;
  const dens = onQuarter ? Math.min(0.8, 0.45 + el * 0.006) : el > 40 ? 0.18 : 0;
  if (Math.random() > dens) return;
  const arrive = when + game.travel;
  game.count++;
  let kind, x, y = pick([-0.45, -0.25, -0.05]);
  const fever = game.feverT > 0;
  if (el > 20 && game.count % 14 === 0) { spawnBubble('heavy', 0, -0.25, arrive); return; }
  if (game.count % 23 === 0) { spawnBubble('gold', pick([-0.3, 0, 0.3]), y, arrive); return; }
  if (el > 25 && Math.random() < 0.1) { spawnBubble('bomb', pick([-0.32, 0, 0.32]), y, arrive); return; }
  if (el > 30 && onQuarter && Math.random() < 0.15) {        // 両手同時
    spawnBubble(fever ? 'w' : 'c', -0.32, y, arrive); spawnBubble(fever ? 'w' : 'a', 0.32, y, arrive); return;
  }
  x = Math.random() < 0.65 ? (game.lastX <= 0 ? 0.32 : -0.32) : pick([-0.32, 0, 0.32]);
  game.lastX = x;
  if (fever || x === 0) kind = Math.random() < 0.5 || fever ? 'w' : pick(['c', 'a']);
  else kind = Math.random() < (el > 35 ? 0.78 : 0.9) ? (x < 0 ? 'c' : 'a') : (x < 0 ? 'a' : 'c');   // たまに交差して殴る
  spawnBubble(kind, x, y, arrive);
});

// ===== 当たり判定 =====
const seg = new V3(), w = new V3(), cp = new V3(), pp = new V3();
function segDist(a, b, p) {
  seg.subVectors(b, a); const L2 = seg.lengthSq();
  const t = L2 > 1e-8 ? clamp(w.subVectors(p, a).dot(seg) / L2, 0, 1) : 0;
  return cp.copy(a).addScaledVector(seg, t).distanceTo(p);
}
const far = (p, dy) => pp.copy(p).addScaledVector(F, 1.2).setY(p.y + dy);
function punch(b, h) {
  const pos = b.g.position, speed = h.speed;
  if (b.cool > 0) return;
  if (speed < MIN_SPEED) { b.cool = 0.4; K.sfx.soft(); K.popText(far(pos, 0.3), 'SOFT', '#8a93a8', 0.7); return; }
  b.cool = 0.15;
  h.haptic(clamp(speed / 5, 0.3, 1), 50);
  if (b.kind === 'bomb') {
    b.alive = false; game.score = Math.max(0, game.score - 500); game.combo = 0; game.gauge = 0;
    K.burst(pos, COL.bad, 40, 2.6, 0.6, 0.8); K.ring(pos, COL.bad, F, 0.5); K.sfx.bad(); K.hype('BOMB!', CSS.bad, '-500');
    for (const x of K.hands) x.haptic(1, 300);
    drawHud(); return;
  }
  const need = b.kind === 'c' || b.kind === 'a' ? b.kind : null;
  if (need && need !== handKey(h)) {
    b.alive = false; game.combo = 0; game.misses++;
    K.burst(pos, 0x666c7a, 16, 1.6, 0.6, 0.6); K.sfx.bad();
    K.popText(far(pos, 0.3), 'WRONG HAND', '#9aa3b8', 0.9);
    drawHud(); return;
  }
  const fever = game.feverT > 0 ? 2 : 1;
  const power = speed >= POWER, just = Math.abs(K.t - b.arrive) < 0.09;
  if (b.kind === 'heavy') {
    b.hp--;
    b.body.scale.setScalar(b.r * (0.7 + b.hp * 0.1));
    K.burst(pos, KIND.heavy.color, 20, 2, 0.6, 0.7); K.ring(pos, KIND.heavy.color, F, 0.35, 0.3);
    K.fx.punch(0.9); K.tone(160 + (3 - b.hp) * 60, 0.12, 'square', 0.07);
    let pts = 150 * mult() * fever * (power ? 2 : 1);
    if (b.hp <= 0) { b.alive = false; pts += 1000 * fever; K.hype('K.O.!', CSS.v, `+${(pts).toLocaleString()}`); K.confetti(far(pos, 0), 70); }
    game.score += pts; K.popText(far(pos, 0.4), '+' + pts.toLocaleString(), CSS.v, 1.1);
    if (b.hp <= 0) { game.combo++; game.pops++; }
    drawHud(); return;
  }
  b.alive = false; game.pops++; game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo);
  let pts = 100 * mult() * fever;
  if (power) { pts *= 2; game.powers++; }
  if (just) { pts = Math.round(pts * 1.5); game.justs++; }
  game.score += pts;
  const k = KIND[b.kind];
  K.burst(pos, k.color, power ? 40 : 22, power ? 2.6 : 1.8, 0.6, power ? 0.8 : 0.6);
  K.ring(pos, k.color, F, power ? 0.4 : 0.25, 0.3);
  K.sfx.pop(Math.min(game.combo, 18), 0.13); K.fx.punch(power ? 1.2 : 0.6); K.fx.pop(0.7);
  K.popText(far(pos, 0.3), '+' + pts.toLocaleString(), fever > 1 ? CSS.r : k.css, power ? 1.2 : 0.9);
  if (power) K.popText(far(pos, -0.05), 'POWER!', CSS.r, 0.9);
  else if (just) K.popText(far(pos, -0.05), 'JUST', CSS.g, 0.8);
  if (b.kind === 'gold' && game.feverT <= 0) startFever();
  if (game.combo % 8 === 0) K.sfx.up(mult());
  if (game.combo % 20 === 0) { K.hype(`${game.combo} COMBO!`, pick([CSS.c, CSS.a, CSS.g, CSS.r])); K.confetti(far(pos, 0), 50); }
  if (game.feverT <= 0) { game.gauge = Math.min(1, game.gauge + (power ? 0.06 : 0.035)); if (game.gauge >= 1) startFever(); }
  drawHud();
}
function startFever() {
  game.feverT = FEVER_T; game.gauge = 0;
  K.sfx.fever(); K.hype('FEVER!!', CSS.r, '8秒間 どの手でも OK・得点2倍'); K.confetti(K.frontOf(2.4, 0.5), 100);
  for (const b of bubbles) if (b.kind === 'c' || b.kind === 'a') { b.kind = 'w'; b.body.geometry = ballGeos.w; b.mat.userData.u.uRim.value.setHex(0x8a94b0); b.ringMat.color.setHex(COL.w); b.glow.material.color.setHex(COL.w); }
  for (const h of K.hands) h.haptic(0.8, 200);
}

// ===== PC 操作と自動プレイ：こぶしを突き出す動き =====
let prevL = false, prevR = false;
const jabTo = new V3();
function startJab(h, target) { h.jab = { t: 0, dur: 0.18, from: h.idle.clone(), to: target.clone() }; }
K.deskDrive = (h, dt) => {
  h.idle.set(h.side === 'left' ? -0.2 : 0.2, -0.28, -0.22); camera.localToWorld(h.idle);
  if (!BOT) {
    const pressed = h.side === 'right' ? K.mouseDown : K.mouseRight;
    const prev = h.side === 'right' ? prevR : prevL;
    if (pressed && !prev && !h.jab) { const r = K.mouseRay(); startJab(h, jabTo.copy(r.origin).addScaledVector(r.direction, 0.9)); }
    if (h.side === 'right') prevR = pressed; else prevL = pressed;
  }
  if (h.jab) {
    h.jab.t += dt;
    const k = Math.sin(Math.PI * clamp(h.jab.t / h.jab.dur, 0, 1));
    h.pos.lerpVectors(h.jab.from, h.jab.to, k);
    if (h.jab.t >= h.jab.dur) h.jab = null;
  } else h.pos.copy(h.idle);
  h.dir.copy(K.headFwd); h.rayPos.copy(h.pos);
  h.trigger = !BOT && (h.side === 'right' ? K.mouseDown : K.mouseRight);
  return true;
};
function bot() {
  for (const b of bubbles) {
    if (!b.alive || b.kind === 'bomb' || b.botted) continue;
    const dt = b.arrive - K.t;
    if (dt > 0.12 || dt < -1.5) continue;
    let h;
    if (b.kind === 'c') h = K.hand('left'); else if (b.kind === 'a') h = K.hand('right');
    else h = b.target.clone().sub(C).dot(R) < 0 ? K.hand('left') : K.hand('right');
    if (h.jab) continue;
    startJab(h, b.g.position.clone().addScaledVector(F, -0.1));
    if (b.kind !== 'heavy' || b.hp <= 1) b.botted = true;
  }
}

// ===== ループ =====
const rainbow = new THREE.Color(), baseTun = new THREE.Color(0x5a2aa0);
function update(dt) {
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    if ((K.anyTriggerDown || (BOT && game.lockT < -2)) && game.lockT <= 0) startGame();
  }
  const playing = game.state === 'play', fever = game.feverT > 0;
  if (playing) {
    game.time -= dt;
    if (fever) { game.feverT = Math.max(0, game.feverT - dt); if (game.feverT === 0) drawHud(); }
    const el = TIME - game.time;
    K.beat.bpm = el < 30 ? 112 : el < 55 ? 122 : 132;
    game.travel = 4 * 60 / K.beat.bpm;
    if (BOT) bot();
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) endGame();
  }
  for (const b of bubbles) {
    if (!b.alive) continue;
    b.cool = Math.max(0, b.cool - dt);
    placeBubble(b);
    b.g.lookAt(K.head); b.g.rotateZ(Math.sin(K.t * 5 + b.arrive * 7) * 0.22);
    { const q = K.beat.pulse * 0.12, hit = b.cool > 0 ? Math.sin(b.cool * 60) * 0.12 : 0; b.g.scale.set(1 + q + hit, 1 - q * 0.6 - hit, 1 + q); }
    // 到着の目安：輪が縮んで、玉が届く瞬間にぴったり重なる
    const toArr = b.arrive - K.t;
    b.ring.visible = toArr > -0.1 && toArr < 0.8;
    b.ringMat.opacity = clamp(1 - toArr / 0.8, 0, 1) * 0.8;
    b.ring.scale.setScalar(b.r * (1 + Math.max(0, toArr) * 1.4));
    if (playing) for (const h of K.hands) {
      if (!h.active) continue;
      if (segDist(h.prev, h.pos, b.g.position) < b.r + FIST_R) { punch(b, h); if (!b.alive) break; }
    }
    // 通り過ぎた
    const gone = b.kind === 'heavy' ? K.t - b.arrive > b.hold + 0.6 : b.ahead < -0.7;
    if (b.alive && gone) {
      b.alive = false;
      if (b.kind !== 'bomb' && playing) { game.misses++; if (game.combo >= 4) K.popText(far(b.g.position, 0.3), 'MISS', '#8a93a8', 0.8); game.combo = 0; drawHud(); }
    }
  }
  bubbles = bubbles.filter((b) => { if (!b.alive) { removeBubble(b); return false; } return true; });

  // ステージの輪が拍で光る
  tunnelMats.forEach((m, i) => {
    if (fever) m.color.copy(rainbow.setHSL((K.t * 0.5 + i * 0.12) % 1, 0.9, 0.6));
    else m.color.copy(baseTun).lerp(rainbow.setHex(0xff4fd8), K.beat.pulse * 0.6);
  });
  crowd.forEach((im, i) => { im.position.y = Math.abs(Math.sin(K.t * (K.beat.bpm / 60) * Math.PI + i * 0.5)) * (playing ? fever ? 0.34 : 0.16 : 0.04); });
  for (const { b, bm, i } of beams) { b.rotation.set(0.35 * Math.sin(K.t * 0.9 + i * 1.1), 0, 0.5 * Math.sin(K.t * 0.7 + i * 1.7)); bm.material.uniforms.uO.value = 0.16 + K.beat.pulse * 0.2 + (fever ? 0.1 : 0); }
  tunnel.children.forEach((r, i) => r.scale.setScalar(1 + K.beat.pulse * 0.05 * (1 + i * 0.2)));
  K.beat.on = playing;
  K.beat.level = fever ? 4 : Math.min(3, 1 + Math.floor(game.combo / 8));
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

hud.mesh.position.set(0, 2.9, -4); hud.mesh.lookAt(0, 1.6, 0);
drawHud();
K.bindOverlay({
  vrNote: '立って、腕を前と左右に伸ばしても何にも当たらない空間をあけてください。ストラップは手首に付けてください。',
  onStart: () => { readyBoard(); game.state = 'ready'; game.lockT = 0.3; },
  onEnd: () => { for (const b of bubbles) removeBubble(b); bubbles = []; game.state = 'ready'; K.hideBoard(); },
});
K.warm(vmat({ fog: false }), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false }));
K.start(update);
if (DEBUG) window.__g = { K, game, bubbles: () => bubbles, startGame, run: K.run };
