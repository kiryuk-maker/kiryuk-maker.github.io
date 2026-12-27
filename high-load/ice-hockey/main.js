import { prepareRealism, photoDetail, photoNormal, realIceMaps } from '../kit/realism-vr.js';
await prepareRealism('ice-hockey');
// ICE HOCKEY：攻め（パスを受けてシュート）と守り（キーパー）を交代する 3 ピリオドの試合
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, glowSprite, canvasPlane, FONT, Model, vmat, roundBox, lathe, planarUV, instances, personGeo, beamMesh, blob, rnd, stretch } from '../kit/vrkit.js?v=20261228real1';
import { makeFigure } from '../kit/figure.js?v=20261228real1';
import { loadHumans, makeHuman, fanGeos, crowdBySector } from '../kit/human.js?v=20261228real1';
const HU = loadHumans(['ice_skaterA', 'ice_skaterB', 'ice_goalie']).then(() => true, (e) => { console.warn(e); return false; }); // 読めないときは簡単な人形で動かす
const FANS = await fanGeos().catch(() => null);

const K = createKit({ demo: 'hockey', list: '/vr-sports/', sound: { song: 'hockey', music: 'rink', amb: ['crowd'], reverb: [2.1, 0.17], seed: 17 }, bg: 0x0a1020, fog: [30, 95], exposure: 1.05,
  sky: { top: 0x04060e, hor: 0x101a30, ground: 0x0a1020, exp: 0.4, sun: [0.1, 1, 0.2], stars: 0, city: 0, seed: 2.2 },
  skyOpt: { envIntensity: 0.9, panels: [[-5, 7, -5], [5, 7, -5], [-5, 7, 4], [5, 7, 4], [0, 8, -1]].map((p) => ({ p, w: 3.4, h: 1.6, c: 0xeaf4ff, i: 8 })) },
  light: { hemi: [0xdcecff, 0x9ab8d8, 1.15], sun: 0xf4faff, int: 2.1, dir: [0.16, 1, 0.24], box: 9, at: [0, 0, -4.5], map: 1536 }, deskCam: [0, 1.62, 0.5], deskLook: [0, 0.85, -5] });
const { scene } = K, F = new V3(0, 0, -1);
const GZ = 22, GW = 0.915, GH = 1.22, PA = -13.6, PD = 21.2, HX = 13, HZ = 27, PR = 0.055, PH = 0.034, N = 4;
const TEAMS = [
  { name: 'ひよこ団', react: 0.34, move: 0.7, cov: 0.86, shot: 8.5, pass: 0, wide: 0.12, def: 0, c1: 0xe8b83a, c2: 0x4a3a1a, c3: 0x8a4a1a },
  { name: 'レッドフォックス', react: 0.29, move: 0.85, cov: 0.92, shot: 11, pass: 1, wide: 0.1, def: 1, c1: 0xd8382c, c2: 0x2a1a1e, c3: 0x2a1a1e },
  { name: 'グリーンジャイアンツ', react: 0.25, move: 0.95, cov: 0.97, shot: 13.5, pass: 1, wide: 0.08, def: 1, c1: 0x2a9a5a, c2: 0x12301e, c3: 0xf2c43a },
  { name: 'ブラックベアーズ', react: 0.215, move: 1.05, cov: 1.0, shot: 16, pass: 2, wide: 0.06, def: 2, c1: 0x23262f, c2: 0x14161c, c3: 0xe8502c },
  { name: 'アイスキングス', react: 0.195, move: 1.1, cov: 1.0, shot: 18.5, pass: 2, wide: 0.05, def: 2, c1: 0x6a3ac8, c2: 0x1e1440, c3: 0xffd23a },
];
const LV = K.level('icehockey', TEAMS.length); let foe = TEAMS[LV.v - 1];

// ===== リンク（中央の氷が原点。相手のゴールが z = -GZ、自分のゴールが z = +GZ） =====
const rink = new THREE.Group(); scene.add(rink); const lamps = [], crowd = [];
const cvT = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
{ // 氷：線・円・削り跡
  const S = 2048 / (HZ * 2), t = cvT(1024, 2048, (x, w, h) => {
    const X = (m) => w / 2 + m * S * (w / (HX * 2 * S)), Y = (m) => h / 2 + m * S, k = w / (HX * 2); x.fillStyle = '#eaf4fc'; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${i % 2 ? '170,205,235' : '255,255,255'},.1)`; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 40 + Math.random() * 130, 30 + Math.random() * 90, Math.random() * 3, 0, 7); x.fill(); }
    x.lineWidth = 1.1; for (let i = 0; i < 1100; i++) { x.strokeStyle = `rgba(${i % 3 ? '120,160,200' : '255,255,255'},.25)`; const a = Math.random() * w, b = Math.random() * h, r = 20 + Math.random() * 90, th = Math.random() * 6.3; x.beginPath(); x.arc(a, b, r, th, th + 0.3 + Math.random() * 0.9); x.stroke(); }
    // HIGH_LOAD_VENUE: numerous real-scale hairline skate scuffs underlying the unchanged painted lines.
    {const R=rnd(741);for(let i=0;i<4600;i++){const a=R()*w,b=R()*h,rr=15+R()*125,th=R()*6.28;x.strokeStyle='rgba(75,118,150,'+(.025+R()*.10)+')';x.lineWidth=.35+R()*.55;x.beginPath();x.arc(a,b,rr,th,th+.10+R()*.70);x.stroke();}for(let i=0;i<130;i++){const a=R()*w,b=R()*h,r=12+R()*32;const gr=x.createRadialGradient(a,b,0,a,b,r);gr.addColorStop(0,'rgba(160,194,220,.05)');gr.addColorStop(1,'rgba(160,194,220,0)');x.fillStyle=gr;x.fillRect(a-r,b-r,2*r,2*r);}}
    x.fillStyle = '#c8303c'; x.fillRect(0, Y(-0.15), w, 0.3 * S); for (const s of [-1, 1]) { x.fillRect(0, Y(s * GZ) - 2, w, 4); x.fillStyle = '#2458b8'; x.fillRect(0, Y(s * 7.6) - 0.15 * S, w, 0.3 * S); x.fillStyle = '#c8303c'; }
    const circ = (cx, cz, r, c, l = 3) => { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); x.ellipse(X(cx), Y(cz), r * k, r * S, 0, 0, 7); x.stroke(); }; const dot = (cx, cz, r, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(X(cx), Y(cz), r * k, r * S, 0, 0, 7); x.fill(); };
    circ(0, 0, 4.5, '#2458b8', 4); dot(0, 0, 0.18, '#2458b8'); for (const s of [-1, 1]) for (const e of [-1, 1]) { circ(s * 6.7, e * (GZ - 6.1), 4.5, '#c8303c'); dot(s * 6.7, e * (GZ - 6.1), 0.3, '#c8303c'); dot(s * 6.7, e * 6, 0.3, '#c8303c'); }
    for (const s of [-1, 1]) { x.fillStyle = 'rgba(90,170,235,.75)'; x.beginPath(); x.ellipse(X(0), Y(s * GZ), 1.85 * k, 1.85 * S, 0, s > 0 ? Math.PI : 0, s > 0 ? Math.PI * 2 : Math.PI); x.fill(); x.strokeStyle = '#c8303c'; x.lineWidth = 4; x.stroke(); }
    x.save(); x.translate(w / 2, h / 2); x.font = `900 86px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(36,88,184,.75)'; x.scale(1, S / k); x.fillText('VR あそび場', 0, -62); x.restore(); });
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: .13, ...realIceMaps(), metalness: 0, envMapIntensity: 1.1 })); ice.receiveShadow = true; rink.add(ice);
}
const RC = 7; // 角の丸み
const oval = (o = 0) => { const p = [], n = 9; for (const [cx, cz, a0] of [[HX - RC, -HZ + RC, -Math.PI / 2], [HX - RC, HZ - RC, 0], [-HX + RC, HZ - RC, Math.PI / 2], [-HX + RC, -HZ + RC, Math.PI]]) for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; p.push([cx + Math.cos(a) * (RC + o), cz + Math.sin(a) * (RC + o)]); } p.push(p[0]); return p; };
const strip = (o, y0, y1, rep = 1) => { const p = oval(o), pos = [], uv = [], nor = [], ix = []; let L = 0; p.forEach((q, i) => { if (i) L += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d, nz = (b[0] - a[0]) / d; pos.push(q[0], y0, q[1], q[0], y1, q[1]); nor.push(nx, 0, nz, nx, 0, nz); uv.push(L * rep, 0, L * rep, 1); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; };
{ // 壁（広告つき）・ガラス・客席・照明・大型ビジョン
  const ad = cvT(4096, 128, (x, w, h) => { x.fillStyle = '#f6f9fd'; x.fillRect(0, 0, w, h); const A = [['VR あそび場', '#2458b8'], ['PRISM RALLY', '#c8303c'], ['温泉卓球 PING PONG', '#b05a12'], ['HOME RUN', '#1f7a44'], ['コーヒー牛乳', '#7a4f2a'], ['GATE RUSH', '#0a8a9a'], ['SKY ARCHER', '#5a3ab8'], ['EGG CATCH', '#a87a00']]; x.textAlign = 'center'; x.textBaseline = 'middle'; A.forEach(([t, c], i) => { x.fillStyle = c; x.font = `italic 900 66px ${FONT}`; x.fillText(t, (i + 0.5) * w / 8, h / 2 - 4); x.fillStyle = 'rgba(0,20,60,.18)'; x.fillRect(i * w / 8 - 2, 0, 4, h); }); }); ad.wrapS = THREE.RepeatWrapping;
  const bd = new THREE.Mesh(strip(0, 0.2, 1.08, 1 / 30), new THREE.MeshStandardMaterial({ map: ad, roughness: 0.35, side: THREE.DoubleSide })); rink.add(bd);
  const kick = new THREE.Mesh(strip(-0.01, 0, 0.2), new THREE.MeshStandardMaterial({ color: 0xf2c43a, roughness: 0.4, side: THREE.DoubleSide })); rink.add(kick); const cap = new THREE.Mesh(strip(0.02, 1.08, 1.14), new THREE.MeshStandardMaterial({ color: 0x2458b8, roughness: 0.4, side: THREE.DoubleSide })); rink.add(cap);
  const gl = new THREE.Mesh(strip(0.03, 1.14, 2.9), new THREE.MeshStandardMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.09, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false })); rink.add(gl);
  // HIGH_LOAD_VENUE: protective plexiglass with physical frame, modular board seams, and arena concourse.
  {const M=new Model(),metal={c:0x9eafc0,m:.9,r:.32},rubber={c:0x303846,m:.15,r:.69},blue={c:0x2456a0,m:.35,r:.42};
   // Existing oval geometry defines the collision boundary; all frames sit on its exterior side.
   const p=oval(.065);for(let i=0;i<p.length-1;i++){
    const a=p[i],b=p[i+1],len=Math.hypot(b[0]-a[0],b[1]-a[1]),yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);
    M.add(roundBox(.041,.054,len+.018,.010,1),{...metal,p:[(a[0]+b[0])/2,2.92,(a[1]+b[1])/2],rot:[0,yaw,0]});
    const count=Math.max(1,Math.ceil(len/2.2));
    for(let j=0;j<count;j++){
      const t=j/count,X=a[0]+(b[0]-a[0])*t,Z=a[1]+(b[1]-a[1])*t;
      M.add(roundBox(.045,1.78,.065,.009,1),{...metal,p:[X,2.03,Z],rot:[0,yaw,0]});
      M.add(roundBox(.09,.13,.095,.018,2),{...blue,p:[X,1.15,Z],rot:[0,yaw,0]});
      M.add(new THREE.BoxGeometry(.028,.86,.048),{...rubber,p:[X,.64,Z],rot:[0,yaw,0]});
      for(const Y of [.39,.91])M.add(new THREE.SphereGeometry(.022,8,6),{...metal,p:[X,Y,Z],s:[.95,.95,.62]});
    }
   }
   // Behind the original upper seats: a lit upper concourse, suites, real supports and relief windows.
   const outer=oval(14.82);
   for(let i=0;i<outer.length-1;i++){
    const a=outer[i],b=outer[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);if(L<.25)continue;
    const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
    M.add(roundBox(.15,.25,L+.03,.025,2),{...metal,p:[x,8.48,z],rot:[0,yaw,0]});
    M.add(roundBox(.15,.20,L+.03,.022,2),{...blue,p:[x,7.64,z],rot:[0,yaw,0]});
    M.add(new THREE.BoxGeometry(.07,.081,L-.06),{c:0xc0dcff,e:1.2,p:[x,8.31,z],rot:[0,yaw,0]});
    M.add(roundBox(.25,2.6,.26,.023,2),{...metal,p:[a[0],9.0,a[1]]});
   }
   // Frosted glass partitions and steel faces lend scale to the sports arena from the low player's eye height.
   const boards=M.mesh(vmat(),false);boards.name='HL_rink_glass_and_concourse_frames';rink.add(boards);
   const cv=document.createElement('canvas');cv.width=1024;cv.height=128;const c=cv.getContext('2d');
   c.fillStyle='#dce8f0';c.fillRect(0,0,1024,128);c.fillStyle='#0d263d';c.fillRect(0,0,1024,9);c.fillRect(0,119,1024,9);
   for(let i=0;i<8;i++){c.fillStyle=i%2?'#d5e5ed':'#c6dce9';c.fillRect(i*128+2,12,124,104);c.fillStyle='#8cacc3';c.fillRect(i*128+8,17,112,62);c.fillStyle='rgba(255,255,255,.27)';c.fillRect(i*128+17,21,14,52);c.fillStyle='#314f65';c.fillRect(i*128+2,83,124,2);}
   const t=new THREE.CanvasTexture(cv);t.wrapS=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
   const suite=new THREE.Mesh(strip(14.91,8.48,10.28,1/7.5),new THREE.MeshStandardMaterial({map:t,color:0xbdcfe0,roughness:.45,metalness:.2,emissive:0x7088a6,emissiveIntensity:.16,side:THREE.DoubleSide}));suite.name='HL_upper_arena_suites';rink.add(suite);
  }
  const P = new Model(); oval(0.04).forEach((q, i) => { if (i % 2 === 0) P.add(new THREE.BoxGeometry(0.05, 1.8, 0.05), { c: 0xbcc8dc, r: 0.3, m: 0.7, p: [q[0], 2.02, q[1]] }); }); for (const s of [-1, 1]) for (let z = -16; z <= 16; z += 4) P.add(new THREE.BoxGeometry(0.05, 1.8, 0.05), { c: 0xbcc8dc, r: 0.3, m: 0.7, p: [s * (HX + 0.04), 2.02, z] });
  const seats = [], R0 = rnd(5); for (let i = 0; i < 12; i++) { const o = 2.2 + i * 1.05, y = 0.4 + i * 0.62; P.add(strip(o, y - 0.62, y), { c: 0x1c2744, top: 0x33456e, r: 0.9 }); const pa = oval(o), pb = oval(o + 1.05); for (let k = 0; k < pa.length - 1; k++) { const a = pa[k], b = pa[k + 1], c = pb[k], d = pb[k + 1], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], d[0], y, d[1]], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 2, 1, 1, 2, 3]); P.add(g, { c: i % 2 ? 0x2a3860 : 0x243054, r: 0.9 });
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(l / 0.72); for (let q = 0; q < n; q++) { const u = (q + 0.5) / n, x = lerp((a[0] + c[0]) / 2, (b[0] + d[0]) / 2, u), z = lerp((a[1] + c[1]) / 2, (b[1] + d[1]) / 2, u); seats.push([x, y, z]); } } }
  P.add(strip(15, 7, 12), { c: 0x0c1222, top: 0x1a2540, r: 0.95 });
  for (const x of [-7, 0, 7]) { for (const dy of [0, 0.7]) P.add(new THREE.BoxGeometry(0.1, 0.1, 56), { c: 0x4a5878, r: 0.5, m: 0.5, p: [x, 13 + dy, 0] }); for (let i = 0; i < 28; i++) P.add(new THREE.BoxGeometry(0.05, 0.95, 0.05), { c: 0x4a5878, r: 0.5, m: 0.5, p: [x, 13.35, -27 + i * 2], rot: [i % 2 ? 0.8 : -0.8, 0, 0] }); for (let z = -24; z <= 24; z += 6) { P.add(roundBox(1.9, 0.16, 0.8, 0.05, 1), { c: 0x2a3450, r: 0.5, p: [x, 12.8, z] }); P.add(new THREE.PlaneGeometry(1.7, 0.6), { c: 0xf4faff, e: 5, p: [x, 12.71, z], rot: [Math.PI / 2, 0, 0] }); } }
  rink.add(photoDetail(P.mesh(vmat({ side:THREE.DoubleSide }),false),'concrete',.65,.5));
  for (let i = seats.length - 1; i > 0; i--) { const j = Math.floor(R0() * (i + 1)); [seats[i], seats[j]] = [seats[j], seats[i]]; }
  const n = Math.min(1500, seats.length) >> 2, pg = FANS ? null : personGeo(), pm = vmat({ matte: true }), pal = [0x2f6fd0, 0x4a9ae8, 0xe8eef8, 0xd8463c, 0xf08a3a, 0x8a94b0, 0x2aa86a, 0xffc83a]; for (const im of crowdBySector(seats, n * 4, K, (k, list) => instances(FANS ? FANS[k] : pg, pm, list.length, (o, i, c) => { const s = list[i]; o.position.set(s[0], s[1], s[2]); o.rotation.y = Math.atan2(s[0] * 0.6, s[2] * 0.6) + rand(-0.3, 0.3); o.scale.setScalar(rand(0.9, 1.08)); c.set(pick(pal)).multiplyScalar(rand(0.55, 0.95)); }, false))) { rink.add(im); crowd.push(im); }
}
const big = canvasPlane(5.4, 2.7, 1024, 512); big.mesh.material.transparent = false; big.mesh.material.depthWrite = true; const bigs = [];
{ const M = new Model(); M.add(roundBox(6, 3.2, 6, 0.25, 2), { c: 0x1c2744, r: 0.4, m: 0.5 }); M.add(new THREE.CylinderGeometry(3.3, 3.3, 0.35, 40, 1, true), { c: 0x34dcff, e: 1.6, p: [0, -1.85, 0] }); for (const s of [-1, 1]) M.add(new THREE.CylinderGeometry(0.05, 0.05, 3.5, 6), { c: 0x8a98b8, p: [s * 2, 3.2, 0] }); const g = new THREE.Group(); g.position.set(0, 9.6, 0); g.add(M.mesh(vmat({ side: THREE.DoubleSide }), false)); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(big.mesh.geometry, big.mesh.material); m.rotation.y = i * Math.PI / 2; m.position.set(Math.sin(m.rotation.y) * 3.02, 0, Math.cos(m.rotation.y) * 3.02); g.add(m); bigs.push(m); } rink.add(g); }
function drawBig(a, b = '', color = '#ffd23a') { const { ctx: x, cv } = big; x.fillStyle = '#05080f'; x.fillRect(0, 0, cv.width, cv.height); x.textAlign = 'center'; x.textBaseline = 'middle'; let s = 200; x.font = `900 ${s}px ${FONT}`; while (x.measureText(a).width > 960 && s > 50) { s -= 8; x.font = `900 ${s}px ${FONT}`; } x.shadowColor = color; x.shadowBlur = 24; x.fillStyle = color; x.fillText(a, 512, b ? 200 : 256); x.shadowBlur = 0; if (b) { x.font = `800 84px ${FONT}`; x.fillStyle = '#eef4ff'; x.fillText(b, 512, 390); } x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 512; i += 6) x.fillRect(0, i, 1024, 2); big.tex.needsUpdate = true; }
// ゴール（網は細い格子の画像）
const nets = [-1, 1].map((s) => {
  const g = new THREE.Group(); g.position.z = s * GZ; if (s > 0) g.rotation.y = Math.PI; const M = new Model(), red = { c: 0xd8202c, r: 0.3, m: 0.2 }, wh = { c: 0xf2f6fb, r: 0.5 }, D = 1.0, t = 0.042;
  for (const x of [-1, 1]) { M.add(new THREE.CylinderGeometry(t, t, GH + t, 16), { ...red, p: [x * (GW + t), (GH + t) / 2, 0] }); M.add(new THREE.SphereGeometry(t, 14, 10), { ...red, p: [x * (GW + t), GH + t, 0] }); M.add(new THREE.CylinderGeometry(0.022, 0.022, 0.6, 10), { ...wh, p: [x * (GW + t), GH + t, -0.3], rot: [Math.PI / 2, 0, 0] }); M.add(new THREE.CylinderGeometry(0.03, 0.03, D, 10), { ...wh, p: [x * (GW + 0.05), 0.03, -D / 2], rot: [Math.PI / 2, 0, 0] }); }
  M.add(new THREE.CylinderGeometry(t, t, GW * 2 + t * 2, 16), { ...red, p: [0, GH + t, 0], rot: [0, 0, Math.PI / 2] }); M.add(new THREE.CylinderGeometry(0.03, 0.03, GW * 2 + 0.1, 10), { ...wh, p: [0, 0.03, -D], rot: [0, 0, Math.PI / 2] }); M.add(new THREE.CylinderGeometry(0.022, 0.022, GW * 2 + 0.1, 10), { ...wh, p: [0, GH + t, -0.6], rot: [0, 0, Math.PI / 2] }); g.add(M.mesh());
  const nt = cvT(32, 32, (x) => { x.clearRect(0, 0, 32, 32); x.strokeStyle = 'rgba(245,250,255,.95)'; x.lineWidth = 4; x.strokeRect(0, 0, 32, 32); }); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; const W = GW + 0.04, H = GH + 0.03, q = (pts, u, v) => { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, v], 2)); G.setIndex([0, 1, 2, 0, 2, 3]); const m = new THREE.Mesh(G, nm); g.add(m); return m; }, nm = new THREE.MeshBasicMaterial({ map: nt, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
  const back = q([[-W, 0, -D], [W, 0, -D], [W, H, -0.6], [-W, H, -0.6]], 28, 20); q([[-W, H, 0], [W, H, 0], [W, H, -0.6], [-W, H, -0.6]], 28, 9); for (const x of [-W, W]) q([[x, 0, 0], [x, 0, -D], [x, H, -0.6], [x, H, 0]], 14, 18);
  const lm = new THREE.Group(); lm.position.set(0, 3.15, -(HZ - GZ) + 0.1); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.3, 20), new THREE.MeshBasicMaterial({ color: 0x4a0a10, toneMapped: false })); lm.add(b); const gs = glowSprite(0xff2030, 4); gs.visible = false; lm.add(gs); g.add(lm); lamps.push({ b, gs, t: 0 }); rink.add(g); return { g, back, t: 0 };
});

// ===== 選手 =====
const skaters = []; const t1 = new V3(), t2 = new V3(), t3 = new V3(), t4 = new V3();
const HOK = await HU, SKIN = [0xe8b48e, 0xf0c4a2, 0xc98e66, 0xeab890, 0x9a6844, 0xdca47c]; let ns = 0;
const stickOf = (c3, G) => { const L = G ? 1.25 : 1.42, M = new Model(); M.add(roundBox(0.022, L, 0.032, 0.006, 1), { c: 0x22252f, r: 0.35, p: [0, L / 2 - 0.05, 0] }); M.add(roundBox(0.026, 0.14, 0.036, 0.006, 1), { c: 0xf4f6fb, r: 0.9, p: [0, 0.02, 0] }); if (G) M.add(roundBox(0.024, 0.6, 0.09, 0.008, 1), { c: 0xf4f6fb, r: 0.5, p: [0, L - 0.36, 0] }); M.add(roundBox(0.018, 0.075, G ? 0.36 : 0.3, 0.008, 1), { c: c3, r: 0.6, p: [0, L - 0.06, -0.13], rot: [0.62, 0, 0] }); return M.mesh(vmat({ matte: true })); };
function mkSkater(team, role) { const o = { team, role, p: new V3(), to: new V3(), v: new V3(), yaw: 0, ph: Math.random() * 6, mode: 'skate', t: 0, look: null, figs: {}, f: null, spd: 5, dir: 1 }; o.dress = (c, key) => { if (o.f) o.f.g.visible = false; o.f = o.figs[key] ||= (() => { const f = HOK ? makeHuman({ model: role ? 'ice_goalie' : ns % 2 ? 'ice_skaterB' : 'ice_skaterA', ...c, skin: SKIN[ns++ % 6], grips: role ? 'R' : 'LR', palm: role ? { L: [0, 0.1, -1] } : {}, prop: stickOf(c.c3, !!role) }) : makeFigure({ kind: 'hockey', ...c, role, stick: role ? 1.25 : 1.42 }); if (f.low) { K.lowHide.push(f.low); if (K.quality <= 0) f.low.visible = false; } rink.add(f.g); return f; })(); o.f.g.visible = true; }; skaters.push(o); return o; }
const US = { c1: 0x2f6fd0, c2: 0x14264a, c3: 0xaecaf4 }; const mates = [mkSkater('us', ''), mkSkater('us', '')], foes = [mkSkater('op', ''), mkSkater('op', ''), mkSkater('op', '')], keeper = mkSkater('op', 'goalie');
for (const m of mates) m.dress(US, 'us'); const dressFoes = () => { const c = { c1: foe.c1, c2: foe.c2, c3: foe.c3 }; for (const o of [...foes, keeper]) o.dress(c, foe.name); };
const put = (o, x, z, yaw = 0) => { o.p.set(x, 0, z); o.to.copy(o.p); o.v.set(0, 0, 0); o.yaw = yaw; o.mode = 'skate'; };
function stepSkater(o, dt) {
  const f = o.f, P = f.P; t1.subVectors(o.to, o.p); const d = t1.length(), want = Math.min(o.spd, d * 3.2); if (d > 0.01) t1.multiplyScalar(want / d); o.v.lerp(t1, Math.min(1, dt * 3.5)); o.p.addScaledVector(o.v, dt); const sp = o.v.length(); o.ph += dt * (2 + sp * 1.1);
  const lk = o.look || puck.p; const y = Math.atan2(-(lk.x - o.p.x), -(lk.z - o.p.z)); let dy = Math.atan2(Math.sin(y - o.yaw), Math.cos(y - o.yaw)); o.yaw += clamp(dy, -5 * dt, 5 * dt); f.g.position.copy(o.p); f.g.rotation.y = o.yaw;
  f.skate(o.ph, clamp(sp / 4, 0.08, 1)); let ax = -0.14, ay = 1.0, az = -0.3, bx = 0.42, by = 0.02, bz = -1.0; if (o.mode === 'swing') { o.t += dt; const k = o.t, a = k < 0.32 ? k / 0.32 : k < 0.44 ? 1 - (k - 0.32) / 0.12 * 1.9 : Math.max(-0.9, -0.9 + (k - 0.6) * 2); const u = clamp(a, -1, 1); P.twist = -u * 0.6; bx = 0.5 + Math.max(0, u) * 0.25; bz = -0.95 + u * 1.15; by = Math.abs(u) ** 1.6 * (u > 0 ? 0.95 : 0.6); az = -0.3 - u * 0.05; if (k > 1) o.mode = 'skate'; }
  else if (o.mode === 'cheer') { o.t += dt; const j = Math.abs(Math.sin(o.t * 7)); P.lean = 0.05; P.hip.y = 0.88 + j * 0.05; ax = -0.3; ay = 1.65 + j * 0.1; az = -0.15; bx = 0.5; by = 2.4; bz = -0.5; P.headPitch = 0.2; if (o.t > 2.2) o.mode = 'skate'; }
  P.L.set(ax, ay, az); t1.set(bx, by, bz); P.R.copy(P.L).lerp(t1, 0.27); f.hold(P.L, t1, t2.set(1, 0.05, -0.15)); f.solve();
}
// 相手のキーパー：ふだんは構え、シュートの方向へ体を広げる
const gk = { x: 0, ext: 0, sx: 0, sy: 0.3, down: 0, mode: 'set', t: 0 };
function stepKeeper(dt) {
  const f = keeper.f, P = f.P; f.g.visible = view === 'attack'; if (view !== 'attack') return; f.g.position.set(gk.x, 0, -GZ + 0.62); f.g.rotation.y = Math.PI + clamp((puck.p.x - gk.x) * 0.06, -0.4, 0.4); f.crouch(0.24, 0.27, K.t); const s = Math.sign(gk.sx) || 1, e = gk.ext, low = gk.sy < 0.42; // 人形は後ろ向きなので左右が反対
  gk.down = lerp(gk.down, e > 0.05 && low ? 1 : 0, Math.min(1, dt * 14)); P.hip.y = 0.66 - gk.down * 0.28; P.fL.set(-0.27 - gk.down * 0.4, 0, 0.05 + gk.down * 0.2); P.fR.set(0.27 + gk.down * 0.4, 0, 0.05 + gk.down * 0.2); P.roll = 0; P.lean = 0.42;
  P.L.set(-0.42, 0.85, -0.3); P.R.set(0.4, 0.72, -0.3); if (e > 0.05) { if (s > 0) P.L.lerp(t1.set(-0.42 - e * 0.35, clamp(gk.sy + 0.08, 0.25, 1.35), -0.35), Math.min(1, e * 1.6)); else P.R.lerp(t1.set(0.42 + e * 0.33, clamp(gk.sy + 0.05, 0.25, 1.3), -0.35), Math.min(1, e * 1.6)); P.roll = -s * e * 0.22 * -1; }
  f.hold(t1.copy(P.R), t2.set(P.R.x - 0.12, 0.02, P.R.z - 0.42), t3.set(-1, 0, -0.1)); f.solve();
}

// ===== パック =====
const puck = { g: new THREE.Group(), p: new V3(0, PH / 2, -14), v: new V3(), pp: new V3(), live: false, held: false, shot: null, spin: 0 };
{ const M = new Model(); M.add(new THREE.CylinderGeometry(PR, PR, PH, 30), { c: 0x14161c, r: 0.5 }); M.add(new THREE.TorusGeometry(PR, 0.004, 6, 34), { c: 0x34dcff, e: 1.4, rot: [Math.PI / 2, 0, 0] }); puck.g.add(M.mesh()); rink.add(puck.g); puck.gl = glowSprite(0x34dcff, 0.34); puck.gl.material.opacity = 0.5; puck.g.add(puck.gl); puck.sh = blob(0.09, 0.6); rink.add(puck.sh); }
const trail = K.trail(26, 0.035, 0x34dcff, 0.7), W = (v, o = t4) => o.copy(v).add(rink.position);

// ===== 自分の道具 =====
let low = 'right'; const S = { a: new V3(), b: new V3(), blade: new V3(), pb: new V3(), hist: [], v: new V3(), pv: new V3(), pk: 0, pkT: 0, sh: new THREE.Group(), bl: new THREE.Group(), cool: 0 };
{ const M = new Model(); M.add(roundBox(0.024, 1, 0.034, 0.006, 1), { c: 0x1e222c, r: 0.3, p: [0, 0.5, 0] }); M.add(roundBox(0.025, 0.05, 0.035, 0.004, 1), { c: COL.c, e: 0.8, p: [0, 0.6, 0] }); M.add(roundBox(0.03, 0.14, 0.04, 0.008, 1), { c: 0xf4f6fb, r: 0.9, p: [0, 0.03, 0] }); S.shaft = M.mesh(); scene.add(S.shaft);
  const B = new Model(); for (let i = 0; i < 7; i++) { const u = i / 6; B.add(roundBox(0.055, 0.076, 0.014, 0.005, 1), { c: i % 2 ? 0x1a1d26 : 0x262a36, r: 0.85, p: [u * 0.27, 0.04, -u * u * 0.035], rot: [0, u * 0.26, 0] }); } B.add(roundBox(0.03, 0.05, 0.02, 0.006, 1), { c: COL.c, e: 0.8, p: [-0.005, 0.09, 0] }); S.bl.add(B.mesh()); scene.add(S.bl); }
const gearA = [], gearD = {}; K.addGloves({ c1: 0x2f6fd0, c2: 0xf4f6fb, accent: [COL.c, COL.c] });
{ // 守りの道具：つかむグローブと四角いブロッカー
  const C = new Model(); C.add(new THREE.SphereGeometry(0.17, 28, 18, 0, 6.2832, 0, 1.75), { c: 0x2f6fd0, top: 0x4a8ae8, r: 0.6, rot: [Math.PI / 2, 0, 0], s: [1, 1, 0.55], p: [0, 0.02, 0.02] }); C.add(new THREE.TorusGeometry(0.165, 0.026, 10, 36), { c: 0xf4f6fb, r: 0.6, p: [0, 0.02, -0.02] }); for (let i = -2; i < 3; i++) C.add(new THREE.CylinderGeometry(0.004, 0.004, 0.3 - Math.abs(i) * 0.03, 6), { c: 0xf4f6fb, p: [i * 0.045, 0.02, -0.005] }); C.add(lathe([[0.05, 0], [0.07, 0.02], [0.075, 0.16], [0.06, 0.18]], 20), { c: 0xf4f6fb, r: 0.6, rot: [Math.PI / 2, 0, 0], p: [0, -0.02, 0.06] }); gearD.c = C.mesh(vmat({ side: THREE.DoubleSide }));
  const B = new Model(); B.add(roundBox(0.24, 0.38, 0.06, 0.028, 3), { c: 0xf4f6fb, r: 0.5, p: [0, 0.02, -0.07] }); for (const y of [-0.09, 0.02, 0.13]) B.add(roundBox(0.245, 0.03, 0.065, 0.012, 1), { c: 0x2f6fd0, r: 0.5, p: [0, y, -0.071] }); B.add(roundBox(0.1, 0.12, 0.14, 0.04, 3), { c: 0x2f6fd0, r: 0.6, p: [0, 0, 0.02] }); gearD.b = B.mesh(); scene.add(gearD.c, gearD.b); }

// ===== 進行 =====
const hud = K.makeHud(4.4, 0.8); let view = 'attack';
const game = { state: 'ready', score: 0, best: best('icehockey'), us: 0, op: 0, period: 1, half: 'attack', left: N, phase: 'idle', t: 0, lockT: 0, slowT: 0, shots: 0, goals: 0, saves: 0, faced: 0, catches: 0, top: 0, combo: 0, ot: false, one: false, chT: 0 };
const PN = () => (game.ot ? '延長' : `第${game.period}ピリオド`);
function drawHud() { const o = game.half === 'attack'; hud.draw([{ label: 'あなた', value: String(game.us), color: CSS.c }, { label: PN(), value: o ? '攻め' : '守り', color: o ? CSS.j : CSS.g }, { label: foe.name, value: String(game.op), color: CSS.a }, { label: '残り', value: `${Math.max(0, game.left)}本`, color: '#ffffff' }, { label: 'SCORE', value: game.score.toLocaleString(), color: CSS.j }]); }
const home = new V3(); const setView = (v) => { view = v; rink.position.set(home.x, 0, home.z - (v === 'attack' ? PA : PD)); hud.mesh.position.set(home.x, 3.35, home.z - 9.4); hud.mesh.lookAt(home.x, 1.6, home.z); S.hist.length = 0; trail.reset(W(puck.p)); };
const ME = () => (view === 'attack' ? PA : PD);
function layout() { home.set(K.head.x, 0, K.head.z); setView(view); }
function readyBoard(keep = false) {
  foe = TEAMS[LV.v - 1]; dressFoes(); K.showBoard('ICE HOCKEY', [{ t: `◀  Lv.${LV.v}  ${foe.name}  ▶`, color: CSS.c, size: 54, w: 900 }, '攻めはパスを受けてシュート、守りはキーパーになって止める', { t: '攻めと守りを交代しながら 3 ピリオド', size: 38 }, { t: 'トリガーでスタート（引いた手で下側を握る）', color: CSS.j }, { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 34 }], CSS.c, 2.4, keep);
  const c = [['トリガー', '引いて運ぶ・離してシュート'], ['守りの時', 'トリガーでつかむ'], ['スティック', '相手チーム']]; K.tips({ left: [...c, ['X', '立つ位置を合わせ直す']], right: [...c, ['A', '立つ位置を合わせ直す']] });
}
function startGame(sd) {
  if (sd) low = sd; foe = TEAMS[LV.v - 1]; dressFoes(); Object.assign(game, { state: 'play', score: 0, us: 0, op: 0, period: 1, half: 'attack', left: N, shots: 0, goals: 0, saves: 0, faced: 0, catches: 0, top: 0, combo: 0, ot: false, slowT: 0 }); view = 'attack'; layout(); K.hideBoard(); K.sfx.fanfare(); horn(0.5, 0.5); K.hype('FACE OFF!', CSS.c, `対 ${foe.name}`, 1.4, 5); drawBig('FACE OFF!', foe.name); formation(true); game.phase = 'wait'; game.t = 1.3; drawHud();
}
const horn = (sec = 1.5, v = 1) => { for (const f of [116, 174, 233, 349]) K.tone(f, sec, 'sawtooth', 0.07 * v, 0, 0.99); K.snd.duck(0.4, sec); };
function formation(snap) {
  puck.live = false; puck.held = false; puck.shot = null; gk.ext = 0; gk.mode = 'set';
  if (game.half === 'attack') { game.from0 = pick(mates); mates.forEach((m, i) => { const q = i === 0 ? -1 : 1; m.to.set(q * rand(4.2, 5.6), 0, PA - rand(2.2, 5)); m.spd = 4.5; m.mode = m.mode === 'cheer' ? 'cheer' : 'skate'; if (snap) put(m, q * 5, PA - 3); }); const D = foe.def; foes.forEach((d, i) => { d.spd = 2.2 + LV.v * 0.35; if (i < D) { d.to.set((i ? -1 : 1) * rand(0.6, 1.6), 0, PA - 3.6 - i * 1.3); if (snap) put(d, i ? -2 : 2, PA - 4 - i); } else { d.to.set((i % 2 ? 1 : -1) * 6.5, 0, -GZ + 2.5 + i); if (snap) put(d, d.to.x, d.to.z); } }); puck.p.set(game.from0.p.x, PH / 2, game.from0.p.z); }
  else { foes.forEach((d, i) => { d.spd = 5; const x = [rand(-1.5, 1.5), -4.6, 4.6][i], z = PD - [12, 9.2, 9.2][i] - rand(0, 1.2); d.to.set(x, 0, z); d.mode = d.mode === 'cheer' ? 'cheer' : 'skate'; if (snap) put(d, x, z - 5); }); mates.forEach((m, i) => { m.spd = 3; m.to.set((i ? 1 : -1) * 3.4, 0, PD - 5.6); if (snap) put(m, m.to.x, m.to.z - 2); }); game.car = foes[0]; game.passes = Math.floor(rand(0, foe.pass + 1)); }
}
function nextChance() { if (game.left <= 0) { swap(); return; } game.left--; game.one = false; formation(false); game.phase = game.half === 'attack' ? 'setup' : 'carry'; game.t = game.half === 'attack' ? 0.9 : 1.1 + rand(0, 0.5); game.chT = 0; drawHud(); }
function swap() {
  const over = () => { const w = game.us > game.op; game.state = 'over'; game.phase = 'idle'; game.lockT = 1.5; puck.live = false; const bonus = w ? 2000 * LV.v : 0; game.score += bonus; drawBig(w ? 'WIN!' : 'LOSE', `${game.us} - ${game.op}`); if (w) { horn(1.6); K.fx.cheer(1.4, 4); }
    K.finish({ key: 'icehockey', game, keepTitle: true, title: w ? 'YOU WIN!' : 'YOU LOSE', color: w ? CSS.j : CSS.c, q: w ? 0.55 + LV.v * 0.07 + (game.us - game.op) * 0.03 : 0.12 + game.saves / Math.max(1, game.faced) * 0.35, stat: [['結果', `${game.us} - ${game.op}`], ['シュート', `${game.goals} / ${game.shots}`], ['セーブ', `${game.saves} / ${game.faced}`], ['最速', `${Math.round(game.top)}km/h`]] }); if (w && LV.v < TEAMS.length) LV.set(LV.v + 1); };
  if (game.half === 'defend') { if (game.ot || game.period >= 3) { if (game.us !== game.op) { over(); return; } game.ot = true; } else game.period++; }
  const nx = game.half === 'attack' ? 'defend' : 'attack'; game.phase = 'swap'; game.t = 2.5; horn(0.35, 0.35);
  K.blink(() => { game.half = nx; view = nx; home.set(K.head.x, 0, K.head.z); setView(nx); game.left = game.ot ? 1 : N; formation(true); K.hype(nx === 'attack' ? '攻め!' : '守り!', nx === 'attack' ? CSS.j : CSS.g, `${PN()}　${game.us} - ${game.op}`, 1.6, 5); drawBig(`${game.us} - ${game.op}`, `${PN()} ${nx === 'attack' ? '攻め' : '守り'}`); drawHud(); });
}
function goal(us) {
  const l = lamps[us ? 0 : 1]; l.t = 2.4; nets[us ? 0 : 1].t = 0.6; game.phase = 'after'; game.t = us ? 2.1 : 1.7; puck.shot = null; horn(us ? 1.5 : 0.7, us ? 1 : 0.5);
  if (us) { game.us++; game.goals++; game.combo++; const km = Math.round(puck.kmh || 0), p = 1000 + km * 5 + (game.one ? 500 : 0) + Math.min(5, game.combo - 1) * 200; game.score += p; K.hype(game.one ? 'ONE TIMER!!' : 'GOAL!!', CSS.j, `${km}km/h  +${p.toLocaleString()}`, 1.7, 5); drawBig('GOAL!!', `${game.us} - ${game.op}`); K.fx.cheer(1.5, 3.5); K.snd.jingle.fever(); W(puck.p, t1); K.burst(t1, COL.j, 40, 5, 1, 1.6); for (let i = 0; i < 3; i++) K.confetti(t2.set(home.x + rand(-4, 4), rand(4, 6), home.z - rand(5, 9)), 60); hypeT = 3; for (const m of mates) { m.mode = 'cheer'; m.t = 0; } for (const h of K.hands) h.haptic(1, 180); }
  else { game.op++; game.faced++; game.combo = 0; K.hype('GOAL...', '#9fb0d8', `${game.us} - ${game.op}`, 1.3, 5); drawBig(foe.name, `${game.us} - ${game.op}`, '#ff8a6a'); K.sfx.bad(); for (const m of foes) { m.mode = 'cheer'; m.t = 0; } }
  drawHud();
}
let hypeT = 0;
function endChance(text, color, sub = '', t = 1.1) { if (game.phase !== 'live' && game.phase !== 'shot') return; game.phase = 'after'; game.t = t; if (text) K.hype(text, color, sub, 0.95, 5); if (game.half === 'attack') game.combo = 0; drawHud(); }

// ===== シュート（攻め） =====
function flyTo(tx, ty, tz, sp) { const D = Math.abs(tz - puck.p.z), T = Math.max(0.08, D / sp); puck.v.set((tx - puck.p.x) / T, ty < 0.12 ? 0 : (ty - puck.p.y) / T + 4.9 * T, (tz - puck.p.z) / T); return T; }
function shoot(bv, how) {
  const fw = Math.max(0, -bv.z), sp0 = Math.hypot(bv.x, bv.z), aimed = K.desk && !K.xr; let sp = clamp(sp0 * 1.75 + 5, 7, 33), tx, ty;
  if (aimed) { const r = K.mouseRay(), k = (rink.position.z - GZ - r.origin.z) / r.direction.z; tx = BOT ? pick([-1, 1]) * rand(0.45, 0.85) : clamp(r.origin.x + r.direction.x * k - rink.position.x, -2, 2); ty = BOT ? rand(0.05, 1.05) : clamp(r.origin.y + r.direction.y * k, 0.05, 1.5); sp = how === 'one' ? 25 : 22; }
  else { if (fw < 0.6 && sp0 < 1.2) return false; const az = clamp(Math.atan2(bv.x, Math.max(0.05, fw)), -1.3, 1.3), D = puck.p.z + GZ; const raw = puck.p.x + Math.tan(clamp(az, -1.2, 1.2) * 0.42) * D; const c = clamp(raw, -0.84, 0.84), e = Math.abs(raw - c); tx = e < 2.8 - LV.v * 0.34 ? c : raw; if (fw < 0.4) return false; ty = clamp(sp / 33 * 0.4 + bv.y * 0.16, 0.04, 1.35); if (ty < 0.14) ty = 0.05; }
  const T = flyTo(tx, ty, -GZ, sp); puck.live = true; puck.held = false; puck.shot = { t: 0, T, tx, ty, sp, us: true }; puck.kmh = sp * 3.6; game.top = Math.max(game.top, puck.kmh); game.one = how === 'one'; game.shots++; game.phase = 'shot'; S.cool = 0.35; gk.sx = tx - gk.x; gk.sy = ty;
  const h = K.hand(low), pw = clamp(sp / 30, 0.3, 1); for (const q of K.hands) q.haptic(pw * (q === h ? 1 : 0.6), 50); W(puck.p, t1); const at = null; K.fx.wood(0.7 + pw * 0.8, at); K.fx.thud(pw * 0.6); K.snd.hiss({ dur: 0.12, vol: 0.25, f: 2600, to: 900 }); K.burst(t1, 0xdff2ff, 16, 2.2, 0.45, 0.7); trail.color.setHex(sp > 24 ? COL.r : COL.c); K.popText(t2.set(t1.x, 1.25, t1.z - 1.6), `${Math.round(puck.kmh)}km/h`, sp > 24 ? CSS.r : CSS.c, 1.3); return true;
}
function resolveShot() { // 相手キーパーの所を通る時
  const s = puck.shot, x = puck.p.x, y = puck.p.y, dx = Math.abs(x - gk.x), e = gk.ext, cv = foe.cov, sp = s.sp; let r = y < 0.38 ? 0.3 + e * 0.42 : y < 0.95 ? 0.3 + e * 0.4 : 0.2 + e * 0.42; r *= cv; const five = y < 0.3 && dx < 0.07 && e < 0.45 && sp > 14; s.done = true;
  if (Math.abs(x) > GW + 0.02 || y > GH) return; if (dx > r || five) return; // 抜けた
  const glove = y > 0.4 && dx > 0.24 && Math.random() < 0.6; K.fx.thud(1.1, K.snd.at(W(puck.p, t1))); K.burst(t1, 0xffffff, 14, 1.8, 0.4, 0.9); K.fx.cheer(0.5, 1.2);
  if (glove) { puck.live = false; endChance('SAVE', '#9fb0d8', 'キーパーに捕られた'); } else { puck.shot = null; puck.v.set((x - gk.x) * 3 + rand(-1, 1), 0, rand(5.2, 7.2)); t1.set(rand(-0.6, 0.6) + (low === 'right' ? 0.25 : -0.25), 0, PA - 0.9); const d = t1.z - puck.p.z, T = d / puck.v.z; if (Math.random() < 0.55) puck.v.x = (t1.x - puck.p.x) / T; puck.p.y = PH / 2; game.phase = 'live'; game.chT = Math.max(game.chT, 2.6); game.one = false; K.popText(W(t2.set(x, 1.7, -GZ + 1)), 'リバウンド!', CSS.a, 3); }
}

// ===== 守り =====
function foeShoot(o) {
  o.mode = 'swing'; o.t = 0; game.phase = 'windup'; game.t = 0.4; game.car = o; const sx = pick([-1, 1]) * rand(0.15, 0.85), wide = Math.random() < foe.wide; game.aim = [wide ? Math.sign(sx) * rand(1.05, 1.5) : sx, pick([0.06, 0.06, rand(0.25, 0.7), rand(0.7, 1.12)])]; K.tone(520, 0.08, 'square', 0.05, 0, 0, K.snd.at(W(o.p, t1)));
}
function foeRelease() {
  const [tx, ty] = game.aim, sp = foe.shot * rand(0.9, 1.12); puck.p.set(game.car.p.x + 0.1, PH / 2, game.car.p.z + 0.8); flyTo(tx, ty, GZ, sp); puck.live = true; puck.shot = { t: 0, tx, ty, sp, us: false, chk: false }; puck.kmh = sp * 3.6 * 1.6; game.phase = 'shot'; trail.color.setHex(COL.a); trail.reset(W(puck.p)); const at = K.snd.at(W(puck.p, t1)); if (at) at.refDistance = 5; K.fx.wood(1.2, at); K.fx.thud(0.8, at); K.ring(t1, COL.a, null, 0.6, 0.35);
  // 着く所の目安（1〜2 段階だけ）
  aimR.visible = LV.v <= 2; aimR.position.set(tx, ty, PD - 0.35); aimR.userData.t = 0;
}
const aimR = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.008, 8, 40), new THREE.MeshBasicMaterial({ color: COL.a, transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false })); aimR.visible = false; rink.add(aimR);
const segD = (a, b, p) => { t3.subVectors(b, a); const l = t3.lengthSq(), u = l > 0 ? clamp(((p.x - a.x) * t3.x + (p.y - a.y) * t3.y + (p.z - a.z) * t3.z) / l, 0, 1) : 0; return Math.hypot(a.x + t3.x * u - p.x, a.y + t3.y * u - p.y, a.z + t3.z * u - p.z); };
const guard = { c: new V3(), b: new V3() };
function tryBlock() { // 通り道と道具・体の近さで止まったかを見る
  if (!puck.shot || puck.shot.us || puck.v.z < 0) return; const a = puck.pp, b = puck.p, hx = K.head.x - rink.position.x, hz = K.head.z - rink.position.z, hy = K.head.y; let how = '';
  const cat = K.hands.find((q) => q.side !== low), blk = K.hand(low); if (cat?.active && segD(a, b, guard.c) < 0.235) how = cat.trigger ? 'catch' : 'glove'; else if (blk.active && segD(a, b, guard.b) < 0.245) how = 'blocker'; else if (blk.active && b.y < 0.24 && segD(a, b, t1.copy(S.blade).setY(b.y)) < 0.22) how = 'stick';
  else if (b.z > hz - 0.18 && a.z < hz + 0.5) { const w = b.y < 0.5 ? 0.24 + clamp((1.62 - hy) * 0.55, 0, 0.36) : b.y < hy - 0.2 ? 0.25 : b.y < hy + 0.12 ? 0.15 : 0; if (Math.abs(b.x - hx) < w) how = 'body'; }
  if (!how) return; game.saves++; game.faced++; aimR.visible = false; const c = how === 'catch', p = (c ? 600 : 300) + Math.min(5, game.combo) * 50 + Math.round(puck.shot.sp * 8); game.combo++; game.score += p; if (c) game.catches++; puck.shot = null; const h = how === 'blocker' || how === 'stick' ? blk : cat; (how === 'body' ? K.hands : [h]).forEach((q) => q?.haptic(1, c ? 120 : 70)); W(b, t1); K.fx.punch(how === 'body' ? 0.9 : 0.7); if (how === 'stick') K.fx.wood(1); if (how === 'blocker') K.fx.thud(1); K.ring(t1, c ? COL.j : COL.g, null, 0.7, 0.4); K.burst(t2.copy(t1).setZ(t1.z - 0.3), c ? COL.j : COL.g, 18, 2.2, 0.5, 0.7); K.fx.cheer(c ? 0.9 : 0.6, 1.6); K.sfx.pop(Math.min(12, game.combo * 2), 0.1);
  K.hype(c ? 'CATCH!!' : how === 'body' ? 'ブロック!' : 'SAVE!', c ? CSS.j : CSS.g, `+${p}`, 0.95, 4.2); if (c) { puck.held = 'glove'; puck.live = false; game.phase = 'after'; game.t = 1.2; } else { puck.v.set(rand(-1, 1) * 3 + (b.x - hx) * 6, b.y > 0.3 ? 1.2 : 0, -rand(3.5, 6)); if (Math.random() < (LV.v - 1) * 0.09 && Math.abs(puck.v.x) < 4) { game.phase = 'rebound'; game.t = 0.75; } else { game.phase = 'after'; game.t = 1.2; } } drawHud();
}

// ===== パックの動き =====
function stepPuck(dt) {
  const p = puck.p, v = puck.v; puck.pp.copy(p); if (!puck.live) return; if (puck.curlT > 0 && !puck.shot) { puck.curlT -= dt; v.x += puck.curl * dt; } else puck.curlT = 0; const n = 3, h = dt / n; for (let i = 0; i < n; i++) {
    const z0 = p.z; if (p.y > PH / 2 + 0.002 || v.y > 0) v.y -= 9.8 * h; p.addScaledVector(v, h); if (p.y <= PH / 2) { p.y = PH / 2; if (v.y < -0.8) { v.y *= -0.25; } else v.y = 0; const fr = puck.shot ? 0.12 : 0.55; v.x -= v.x * fr * h; v.z -= v.z * fr * h; }
    if (puck.shot?.us) { const s = puck.shot; if (!s.done && z0 > -GZ + 0.72 && p.z <= -GZ + 0.72) { resolveShot(); if (!puck.shot) return; }
      if (z0 > -GZ && p.z <= -GZ) { const ax = Math.abs(p.x); if ((ax > GW - 0.02 && ax < GW + 0.1 && p.y < GH + 0.08) || (ax < GW + 0.05 && p.y > GH - 0.03 && p.y < GH + 0.1)) { K.fx.metal(1.2, K.snd.at(W(p, t1))); v.z *= -0.45; v.x += Math.sign(p.x) * 2; puck.shot = null; K.ring(W(p, t1), COL.w, null, 1.4, 0.4); endChance('ポスト!', CSS.a, '惜しい!'); return; } if (ax < GW && p.y < GH) { puck.inNet = true; goal(true); v.multiplyScalar(0.25); return; } endChance('枠を外れた', '#9fb0d8'); puck.shot = null; } }
    else if (puck.shot && z0 < GZ && p.z >= GZ) { aimR.visible = false; const ax = Math.abs(p.x); if (ax < GW && p.y < GH) { puck.inNet = true; goal(false); v.multiplyScalar(0.2); return; } if (ax < GW + 0.1 && p.y < GH + 0.1) { K.fx.metal(1.2); v.z *= -0.5; puck.shot = null; endChance('ポスト!', CSS.g, '失点なし'); return; } puck.shot = null; endChance('枠を外れた', CSS.g); }
    if (puck.inNet) { const s = Math.sign(p.z), lim = GZ + 0.86; if (Math.abs(p.z) > lim) { p.z = s * lim; v.z *= -0.1; v.x *= 0.4; } if (Math.abs(p.x) > GW - 0.05) { p.x = Math.sign(p.x) * (GW - 0.05); v.x *= -0.2; } }
    if (Math.abs(p.x) > HX - 0.1) { p.x = Math.sign(p.x) * (HX - 0.1); v.x *= -0.6; K.fx.thud(0.8, K.snd.at(W(p, t1))); } if (Math.abs(p.z) > HZ - 0.1) { p.z = Math.sign(p.z) * (HZ - 0.1); v.z *= -0.5; if (Math.abs(v.z) > 1) K.fx.thud(1, K.snd.at(W(p, t1))); }
  }
  // 守備の選手に当たる
  if (puck.shot?.us && !puck.shot.done) for (const d of foes) if (foes.indexOf(d) < foe.def && Math.abs(p.z - d.p.z) < 0.35 && Math.abs(p.x - d.p.x) < (p.y < 0.5 ? 0.3 : 0.22) && p.y < 1.5) { K.fx.thud(1, K.snd.at(W(p, t1))); puck.shot = null; v.set((p.x - d.p.x) * 14 + rand(-1, 1), 0, rand(2, 4)); p.y = PH / 2; endChance('シュートを防がれた', '#9fb0d8', '相手のいない所をねらおう'); break; }
}
function doPass() { const m = game.from0; m.mode = 'swing'; m.t = 0.2; game.phase = 'pass'; game.t = 0.14; }
function releasePass() { const m = game.from0, sd = low === 'right' ? 1 : -1; puck.p.set(m.p.x - Math.sign(m.p.x) * 0.5, PH / 2, m.p.z + 0.4); t1.set(sd * 0.32 + rand(-0.22, 0.22), 0, PA - 0.95 + rand(-0.12, 0.12)); const T = 1.25 - LV.v * 0.07 + rand(-0.08, 0.08); t2.subVectors(t1, puck.p); const f = 0.55, k = f / (1 - Math.exp(-f * T)); const c = pick([-1, 1]) * rand(0.9, 1.9); puck.v.set(t2.x * k + c, 0, t2.z * k); puck.curl = -2 * c / T; puck.curlT = T; puck.live = true; puck.held = false; puck.shot = null; puck.inNet = false; puck.passT = K.t; game.phase = 'live'; game.t = 6; game.chT = 5.2; trail.color.setHex(COL.c); trail.reset(W(puck.p)); K.fx.wood(0.6, K.snd.at(W(puck.p, t1))); K.snd.hiss({ dur: T, vol: 0.05, f: 1600, to: 900 }); }

// ===== 棒の位置 =====
const up = new V3(0, 1, 0);
function poseStick(dt) {
  const L = K.hand(low), T = K.hands.find((q) => q !== L), one = !T.active; S.pb.copy(S.blade); S.cool -= dt;
  if (view === 'attack' || game.state !== 'play') {
    if (one) { t1.copy(L.dir); t1.y = Math.min(t1.y, -0.5); t1.normalize(); S.a.copy(L.pos).addScaledVector(t1, -0.3); } else { S.a.copy(T.pos); t1.subVectors(L.pos, T.pos); if (t1.length() < 0.08) t1.set(0, -1, -0.5); t1.normalize(); }
    // 下の手から氷に届くまでのばす（0.5〜1.3m）
    const y = L.pos.y - 0.045; let len = t1.y < -0.15 ? y / -t1.y : 1.3; len = clamp(len, 0.4, 1.35); S.b.copy(L.pos).addScaledVector(t1, len); S.b.y = Math.max(0.0, S.b.y - 0.045);
  } else { const sd = low === 'right' ? 1 : -1; S.a.copy(L.pos); S.b.set(L.pos.x - sd * 0.16, Math.max(0, L.pos.y - 1.15), L.pos.z - 0.34); }
  const sd = low === 'right' ? 1 : -1, bx = view === 'defend' && game.state === 'play' ? -sd : sd; S.bl.position.copy(S.b); S.bl.scale.set(bx, 1, 1); S.bl.rotation.set(0, 0, 0); t2.copy(S.b); t2.y += 0.06; stretch(S.shaft, S.a, t2); S.shaft.position.copy(S.a);
  S.blade.copy(S.b).sub(rink.position); S.blade.x += bx * 0.12; S.blade.y += 0.04; const H = S.hist; H.push([K.t, S.blade.clone()]); while (H.length > 2 && K.t - H[1][0] > 0.045) H.shift(); const o = H[0]; if (H.length > 1 && K.t - o[0] > 1e-4) S.v.subVectors(S.blade, o[1]).divideScalar(K.t - o[0]); else S.v.set(0, 0, 0); if (S.v.length() > 18) S.v.setLength(18);
}
function playStick() { // 攻め：棒とパック
  if (game.phase !== 'live' || !puck.live && !puck.held) return; const L = K.hands.filter((q) => q.active), grip = L.some((q) => q.trigger), rel = L.some((q) => q.triggerUp), d = Math.hypot(puck.p.x - S.blade.x, puck.p.z - S.blade.z), fw = -S.v.z;
  if (puck.held) { puck.p.set(S.blade.x, PH / 2 + Math.max(0, S.blade.y - 0.12) * 0.3, S.blade.z - 0.075); if (fw >= S.pk || K.t - S.pkT > 0.17) { S.pk = fw; S.pkT = K.t; S.pv.copy(S.v); } /* 離すのが少し遅れても、直前のいちばん速い動きで打つ */ if (rel || !grip) { puck.held = false; puck.live = true; puck.v.copy(S.v).multiplyScalar(0.8).setY(0); puck.v.clampLength(0, 5); if (!shoot(S.pk > fw ? S.pv : S.v, 'wrist')) { S.cool = 0.25; } } return; }
  if (S.cool > 0 || S.blade.y > 0.3 || puck.shot) return;
  if (grip && d < 0.36) { puck.held = true; puck.live = false; puck.curlT = 0; puck.v.set(0, 0, 0); S.pk = 0; S.pkT = K.t; K.fx.wood(0.35); K.hand(low).haptic(0.4, 30); K.sfx.tick(); return; }
  // すれ違いも拾えるよう、前のコマからの動きで当たりを見る
  const z0 = puck.pp.z - S.pb.z, z1 = puck.p.z - S.blade.z, x1 = puck.p.x - S.blade.x, cross = z0 < 0.02 && z1 > -0.075; if (Math.abs(x1) < 0.27 && (cross || Math.abs(z1) < 0.09)) { if (fw > 1.3) { shoot(S.v, K.t - puck.passT < 2.4 && game.chT > 2.7 ? 'one' : 'slap'); } else if (!grip) { puck.v.x = lerp(puck.v.x, S.v.x, 0.85); puck.v.z = lerp(puck.v.z, S.v.z, 0.85) - 0.1; puck.p.z = Math.min(puck.p.z, S.blade.z - 0.08); if (K.t - (S.tk || 0) > 0.3) { S.tk = K.t; K.fx.wood(0.25); K.hand(low).haptic(0.25, 20); } } }
}

// ===== PC・自動 =====
const D = { bx: 0.3, bz: -0.9, gx: 0, gy: 1, hold: 0, mode: 0 }, plane = new THREE.Plane(up.clone(), 0), planeV = new THREE.Plane(new V3(0, 0, 1), 0);
K.deskDrive = (h, dt) => {
  if (game.state !== 'play') return false; const isL = h.side === low; h.trigger = false; h.dir.copy(F); h.q.identity(); h.rayPos.copy(h.pos);
  if (view === 'attack') {
    if (isL) { if (BOT) { const lv = game.phase === 'live', px = puck.p.x, pz = puck.p.z - PA; if (lv && puck.held) { D.hold += dt; h.trigger = D.hold < 0.35 + D.rel; } else if (lv && Math.hypot(px - 0.2, pz + 0.95) < 0.9) { D.bx += clamp(px - D.bx, -4 * dt, 4 * dt); D.bz += clamp(pz + 0.08 - D.bz, -4 * dt, 4 * dt); h.trigger = true; D.hold = 0; D.rel = rand(0, 0.8); } }
      else { const r = K.mouseRay(); if (r.intersectPlane(plane, t1)) { D.bx = clamp(t1.x - home.x, -1.3, 1.3); D.bz = clamp(t1.z - home.z, -1.7, -0.55); } h.trigger = K.mouseDown; } }
    const s = low === 'right' ? 1 : -1, bx = home.x + D.bx - s * 0.12, bz = home.z + D.bz, k = isL ? 0.62 : 1.0; h.pos.set(bx - s * 0.12 * k, 1.12 * k, bz + 0.62 * k); return true;
  }
  if (BOT) { let x = isL ? 0.4 : -0.4, y = 1.0; if (puck.shot && !puck.shot.us) { const T = (PD - 0.4 - puck.p.z) / puck.v.z, px = puck.p.x + puck.v.x * T, py = puck.p.y > PH ? puck.p.y + puck.v.y * T - 4.9 * T * T : 0.05, mine = (px >= 0) === (h.side === 'right'); if (mine) { x = px; y = Math.max(0.3, py); } h.trigger = !isL; } const q = h.bot ||= new V3(x, y, 0); q.x += clamp(x - q.x, -2.6 * dt, 2.6 * dt); q.y += clamp(y - q.y, -2.6 * dt, 2.6 * dt); h.pos.set(home.x + q.x, q.y, home.z - 0.42); return true; }
  planeV.constant = -(home.z - 0.42); const r = K.mouseRay(); if (r.intersectPlane(planeV, t1)) { D.gx = clamp(t1.x - home.x, -1.1, 1.1); D.gy = clamp(t1.y, 0.2, 1.7); } const near = (D.gx >= 0) === (h.side === 'right'); h.trigger = K.mouseDown && !isL; h.pos.set(home.x + (near ? D.gx : (h.side === 'right' ? 0.42 : -0.42)), near ? D.gy : 0.85, home.z - 0.42); return true;
};

// ===== ループ =====
function update(rdt) {
  const dt = rdt * (game.slowT > 0 ? 0.35 : 1); game.slowT -= rdt; const L = K.hand(low);
  if (game.state === 'over') { game.lockT -= rdt; if (game.lockT <= 0 && (K.anyTriggerDown || (BOT && game.lockT < -2))) { game.state = 'ready'; game.lockT = 0.4; view = 'attack'; layout(); game.half = 'attack'; formation(true); readyBoard(); } }
  else if (game.state === 'ready') { game.lockT -= rdt; if (K.flick.x) { LV.set(LV.v + K.flick.x); K.sfx.tick(); readyBoard(true); } const q = K.hands.find((x) => x.active && x.triggerDown); if (game.lockT <= 0 && (q || (BOT && game.lockT < -1))) startGame(K.xr && q ? q.side : 'right'); }
  if (K.hands.some((q) => q.aDown) || (K.desk && K.keys.has('KeyR'))) { layout(); K.sfx.tick(); if (game.state === 'ready') readyBoard(); }
  const def = view === 'defend' && game.state === 'play', cat = K.hands.find((q) => q.side !== low); for (const q of K.hands) { q.fist = true; if (q.glove) q.glove.visible = !def; } poseStick(rdt);
  gearD.c.visible = def && !!cat?.active; gearD.b.visible = def && L.active; S.shaft.visible = S.bl.visible = L.active && (K.xr || game.state === 'play');
  if (def) { if (cat) { gearD.c.position.copy(cat.pos); gearD.c.quaternion.copy(cat.rayQ); gearD.c.scale.setScalar(cat.trigger ? 0.88 : 1); guard.c.copy(cat.pos).sub(rink.position); } gearD.b.position.copy(L.pos); gearD.b.quaternion.copy(L.rayQ); guard.b.copy(L.pos).sub(rink.position); }
  if (game.state === 'play') {
    game.t -= dt; const ph = game.phase;
    if (ph === 'wait' || ph === 'swap') { if (game.t <= 0) nextChance(); }
    else if (ph === 'after') { if (game.t <= 0) nextChance(); }
    else if (ph === 'setup') { puck.p.lerp(t1.set(game.from0.p.x - Math.sign(game.from0.p.x) * 0.5, PH / 2, game.from0.p.z + 0.4), 0.3); puck.inNet = false; if (game.t <= 0) doPass(); }
    else if (ph === 'pass') { if (game.t <= 0) releasePass(); }
    else if (ph === 'live') { game.chT -= dt; stepPuck(dt); playStick(); const far = Math.abs(puck.p.x) > 2.4 || puck.p.z > PA + 1.4; if (game.phase === 'live' && ((far && puck.v.lengthSq() < 90 && game.chT < 3.6) || game.chT <= 0)) { puck.held = false; endChance(game.chT <= 0 ? '時間切れ' : 'パックを逃した', '#9fb0d8'); } }
    else if (ph === 'shot') { stepPuck(dt); if (puck.shot) { puck.shot.t += dt; if (def) tryBlock(); if (puck.shot && puck.shot.t > 2.6) { puck.shot = null; endChance('', ''); } } }
    // 相手の攻撃
    else if (ph === 'carry') { const c = game.car; puck.p.set(c.p.x + Math.sin(K.t * 7) * 0.16, PH / 2, c.p.z + 0.85); if (game.t <= 0) { if (game.passes > 0) { game.passes--; const o = pick(foes.filter((q) => q !== c)); c.mode = 'swing'; c.t = 0.26; game.car = o; game.phase = 'foePass'; game.t = game.pt = 0.5; game.from = puck.p.clone(); K.fx.wood(0.6, K.snd.at(W(puck.p, t1))); } else foeShoot(c); } }
    else if (ph === 'foePass') { const k = 1 - game.t / game.pt; t1.set(game.car.p.x, PH / 2, game.car.p.z + 0.85); puck.p.lerpVectors(game.from, t1, clamp(k, 0, 1)); puck.p.z += Math.sin(clamp(k, 0, 1) * Math.PI) * 0.8; if (game.t <= 0) { game.phase = 'carry'; game.t = LV.v >= 4 && Math.random() < 0.6 ? 0.02 : rand(0.25, 0.7); } }
    else if (ph === 'windup') { const c = game.car; puck.p.set(c.p.x + 0.1, PH / 2, c.p.z + 0.8); if (game.t <= 0) foeRelease(); }
    else if (ph === 'rebound') { stepPuck(dt); if (game.t <= 0) { const o = foes.slice().sort((a, b) => a.p.distanceTo(puck.p) - b.p.distanceTo(puck.p))[0]; o.p.set(puck.p.x, 0, puck.p.z - 0.8); o.to.copy(o.p); K.hype('もう一度来る!', CSS.a, '', 0.7, 5); foeShoot(o); game.t = 0.5; } }
    if (ph === 'after' && puck.live) stepPuck(dt); if (puck.held === 'glove' && cat) puck.p.copy(cat.pos).sub(rink.position).add(t1.set(0, 0.03, -0.06)); if (ph === 'after' && game.t < 0.3 && puck.held === 'glove') puck.held = false;
    if (def && ph !== 'shot') foes.forEach((o, i) => { if (Math.random() < dt * 0.6 && o.mode === 'skate') o.to.x = clamp(o.to.x + rand(-1.4, 1.4), -5.4, 5.4); }); if (!def) foes.forEach((o, i) => { if (i < foe.def) { o.look = puck.p; if (Math.abs(o.to.x - o.p.x) < 0.2 && Math.random() < dt * 2.4) o.to.x = rand(-1.5, 1.5); } });
  }
  // 相手キーパーの読みと反応
  { const s = puck.shot, sk = game.phase === 'shot' && s?.us; if (sk) { if (s.t > foe.react) { gk.ext = Math.min(1, gk.ext + dt / 0.24); const d = s.tx - gk.x; gk.x += clamp(d, -foe.move * dt, foe.move * dt); } gk.sx = s.tx - gk.x; } else { gk.ext = Math.max(0, gk.ext - dt * 2.5); const want = clamp(puck.p.x * 0.17, -0.45, 0.45); gk.x += clamp(want - gk.x, -foe.move * 0.8 * dt, foe.move * 0.8 * dt); } }
  for (const o of [...mates, ...foes]) stepSkater(o, dt); stepKeeper(dt);
  puck.g.position.copy(puck.p); const mv = puck.live && puck.v.lengthSq() > 4; if (mv) puck.g.rotation.y += dt * 14; puck.g.rotation.x = puck.p.y > 0.1 ? Math.sin(K.t * 20) * 0.25 : 0; puck.sh.position.set(puck.p.x, 0.006, puck.p.z); trail.push(W(puck.p)); trail.mesh.visible = mv; puck.g.visible = game.state === 'play'; puck.sh.visible = puck.g.visible;
  if (aimR.visible) { aimR.userData.t += dt; aimR.scale.setScalar(Math.max(1, 2.2 - aimR.userData.t * 2)); aimR.lookAt(K.head); }
  for (const l of lamps) { l.t -= rdt; const on = l.t > 0 && Math.sin(K.t * 18) > -0.2; l.b.material.color.setHex(on ? 0xff3040 : 0x4a0a10); l.gs.visible = on; } for (const n of nets) { n.t -= rdt; n.back.position.z = n.t > 0 ? -Math.sin(n.t * 10) * 0.08 * n.t : 0; }
  hypeT = Math.max(0, hypeT - rdt); const ch = hypeT > 0 ? 1 : game.phase === 'shot' ? 0.4 : 0.05; crowd.forEach((im, i) => { im.position.y = Math.abs(Math.sin(K.t * (5.5 + (i % 4) * 0.6) + i * 1.9)) * 0.4 * ch; });
  K.beat.on = game.state === 'play'; K.beat.bpm = 132; K.beat.level = game.phase === 'shot' ? 3 : clamp(1 + Math.floor(game.combo / 2), 1, 3);
}
layout(); foe = TEAMS[LV.v - 1]; dressFoes(); formation(true); drawHud(); drawBig('ICE HOCKEY', 'VR あそび場');
K.bindOverlay({ vrNote: '立って遊びます。まわりを 2m ほど空けて、ストラップを手首に付けてください。', onStart: () => { view = 'attack'; layout(); game.state = 'ready'; game.lockT = 0.4; formation(true); readyBoard(); }, onEnd: () => { game.state = 'ready'; game.phase = 'idle'; puck.live = puck.held = false; K.hideBoard(); } });
K.start(update);
if (DEBUG) window.__g = { K, game, puck, S, gk, rink, LV, TEAMS, foes, mates, run: K.run, startGame, home, view: () => view, setHalf: (h) => { game.half = h; view = h; setView(h); game.left = N; formation(true); } };
