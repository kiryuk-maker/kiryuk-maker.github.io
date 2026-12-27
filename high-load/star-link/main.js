import { prepareRealism, photoDetail, photoNormal, realIceMaps } from '../kit/realism-vr.js';
await prepareRealism('star-link');
// STAR LINK：見上げた夜空の星を、視線で番号順につないで星座を完成させる。流れ星は目で追って捕まえる
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, canvasPlane, FONT, note, Model, vmat, texMat, roundBox, lathe, planarUV, instances, rnd, lumpy, treeGeo, rockGeo, tuftGeo, stretch, flareSprite, flameMesh } from '../kit/vrkit.js?v=20261228real1';

const K = createKit({ demo: 'star', sound: { song: 'star', music: 'night', amb: ['crickets', 'owl', 'wind'], reverb: [3.2, 0.34], seed: 31 }, bg: 0x101a34, fog: [24, 90], exposure: 1.1,
  sky: { top: 0x03060f, hor: 0x1a2a4c, ground: 0x04070d, exp: 0.42, stars: 0.75, milky: 0.85, neb: 0.35, nebA: 0x3a1f6a, nebB: 0x123a5a, ridge: [0.2, 0.12, 0.05], ridgeCol: [0x1c2c4a, 0x0f1a30, 0x070d18], snow: 0.6, trees: 0.02, seed: 12.4 },
  skyOpt: { envIntensity: 0.8, size: 1536 },
  light: { hemi: [0x6a86c8, 0x181a1c, 0.5], sun: 0xa8c0ff, int: 0.8, dir: [0.4, 0.8, -0.3], box: 9, at: [0, 0, 0] }, deskCam: [0, 1.6, 0], deskLook: [0, 2.6, -3], fov: 75 });
const { scene, camera } = K;
const TIME = 90, SKY = 40, FEVER_T = 8, TOL = 0.065, DWELL = 0.18;

// ===== 空と地面 =====
let flame = null, fireLight = null, fireGlow = null, embersT = 0; const camp = new THREE.Group(); scene.add(camp); const FIRE = new V3(-2.1, 0, -2.6);
{
  const R = rnd(27); K.stars(420, 90, 0x9fb2e8);
  const g = new THREE.CircleGeometry(60, 90).rotateX(-Math.PI / 2), up = g.attributes.position; void up;
  const ground = new THREE.Mesh(planarUV(g, 0.24), texMat('grass', { a: 0x2a3c24, b: 0x5c7440, d: 0x3a3020, dirt: 0.8 })); ground.receiveShadow = true; camp.add(ground);
  const at = (r0, r1) => { const a = R() * 6.2832, r = Math.sqrt(R() * (r1 * r1 - r0 * r0) + r0 * r0); return [Math.sin(a) * r, Math.cos(a) * r]; }, tm = vmat({ matte: true });
  for (const sd of [2, 9]) camp.add(instances(treeGeo({ pine: true, seed: sd, leaf: 0x16281f, leafTop: 0x3c5e46 }), tm, 46, (o) => { const [x, z] = at(13, 42); o.position.set(x, -0.05, z); o.rotation.y = R() * 6; o.scale.setScalar(1 + R() * 0.9); }, false));
  camp.add(instances(rockGeo(4, 0x3a4048, 0x7c8794), tm, 34, (o) => { const [x, z] = at(3.4, 24); o.position.set(x, 0, z); o.rotation.set(R() * 0.5, R() * 6, 0); o.scale.setScalar(0.25 + R() ** 2 * 1.5); }));
  const tu = instances(tuftGeo(0x2a3c20, 0x86a060, 7, 0.2), vmat({ matte: true, side: THREE.DoubleSide }), 900, (o) => { const [x, z] = at(1.0, 10); o.position.set(x, 0, z); o.rotation.y = R() * 6; o.scale.setScalar(0.6 + R()); }, false); tu.receiveShadow = true; camp.add(tu); K.lowHide.push(tu);
  // たき火
  const M = new Model(); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.2832; M.add(lumpy(new THREE.IcosahedronGeometry(0.1, 2), 0.25, 14, i + 1), { c: 0x3a3c42, top: 0x7a7e88, r: 0.95, p: [FIRE.x + Math.cos(a) * 0.4, 0.05, FIRE.z + Math.sin(a) * 0.4], s: [1.2, 0.85, 1] }); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; M.add(new THREE.CylinderGeometry(0.035, 0.045, 0.55, 9), { c: 0x2a1a12, top: 0x7a4a28, r: 0.9, p: [FIRE.x + Math.cos(a) * 0.13, 0.17, FIRE.z + Math.sin(a) * 0.13], rot: [Math.sin(a) * -0.75, 0, Math.cos(a) * 0.75] }); } M.add(new THREE.SphereGeometry(0.16, 14, 6, 0, 6.3, 0, 1.5), { c: 0xff5a14, e: 2, p: [FIRE.x, 0.0, FIRE.z], s: [1, 0.4, 1] });
  // 丸太の腰かけ
  for (const [x, z, r] of [[-3.5, -2.0, 1.2], [-2.3, -4.1, 0.15]]) { M.add(new THREE.CylinderGeometry(0.19, 0.2, 1.5, 16), { c: 0x5a3c26, r: 0.95, p: [x, 0.19, z], rot: [0, r, Math.PI / 2], jit: 0.12 }); for (const s of [-1, 1]) M.add(new THREE.CylinderGeometry(0.185, 0.185, 0.02, 16), { c: 0xc09060, r: 0.85, p: [x + Math.cos(r) * 0.755 * s, 0.19, z - Math.sin(r) * 0.755 * s], rot: [0, r, Math.PI / 2] }); }
  // 天体望遠鏡
  const tx = 2.0, tz = -2.5, wh = { c: 0xeef2fa, r: 0.28 }, bk = { c: 0x1c2030, r: 0.4, m: 0.5 }, dir = new V3(0.15, 0.72, -0.68).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dir), o = new V3(tx, 1.28, tz), al = (d) => o.clone().addScaledVector(dir, d);
  for (const a of [0.4, 2.5, 4.6]) { M.add(new THREE.CylinderGeometry(0.02, 0.026, 1.3, 10), { c: 0xb08050, r: 0.6, p: [tx + Math.cos(a) * 0.26, 0.6, tz + Math.sin(a) * 0.26], rot: [Math.sin(a) * -0.38, 0, Math.cos(a) * 0.38] }); }
  M.add(new THREE.CylinderGeometry(0.055, 0.07, 0.14, 18), { ...bk, p: [tx, 1.2, tz] }); M.add(new THREE.CylinderGeometry(0.085, 0.085, 1.0, 28), { ...wh, p: al(0.15), q }); M.add(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 28), { ...bk, p: al(0.7), q }); M.add(new THREE.CylinderGeometry(0.045, 0.06, 0.14, 20), { ...bk, p: al(-0.41), q }); M.add(new THREE.CylinderGeometry(0.028, 0.028, 0.12, 16), { c: 0xd8b050, r: 0.25, m: 1, p: al(-0.53), q }); M.add(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 14), { ...bk, p: al(0).add(new V3(0.1, 0.06, 0)), q }); for (const d of [-0.25, 0.4]) M.add(new THREE.TorusGeometry(0.089, 0.008, 8, 30), { c: 0xd8b050, r: 0.25, m: 1, p: al(d), q: q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), Math.PI / 2)) });
  camp.add(photoDetail(M.mesh(vmat({ side: THREE.DoubleSide })),'wood',1.8,.4));
  // テント（中に明かり）
  const T = new Model(), sh = new THREE.Shape(); sh.moveTo(-1.25, 0); sh.lineTo(0, 1.65); sh.lineTo(1.25, 0); sh.closePath();
  T.add(new THREE.ExtrudeGeometry(sh, { depth: 2.4, bevelEnabled: false }), { c: 0xc8602a, top: 0xf0a050, r: 0.85, e: 0.22, p: [0, 0, -1.2] }); for (const s of [-1, 1]) { const t2 = new THREE.Shape(); t2.moveTo(s * 0.04, 1.5); t2.lineTo(s * 0.62, 0.02); t2.lineTo(s * 0.3, 0.02); t2.closePath(); T.add(new THREE.ShapeGeometry(t2), { c: 0xffd890, e: 1.1, r: 0.9, p: [0, 0, 1.215] }); T.add(new THREE.CylinderGeometry(0.02, 0.02, 2.1, 8), { c: 0x8a8f9c, r: 0.3, m: 0.9, p: [s * 0.63, 0.87, 1.22], rot: [0, 0, s * 0.648] }); for (const z of [-1.1, 1.1]) T.add(new THREE.CylinderGeometry(0.006, 0.006, 1.5, 4), { c: 0xe8e0d0, p: [s * 1.55, 0.5, z], rot: [0, 0, s * 0.95] }); }
  const tent = T.mesh(vmat({ side: THREE.DoubleSide })); tent.position.set(4.6, 0, -5.4); tent.rotation.y = -0.75; camp.add(tent); const tg = glowSprite(0xffb060, 3.4); tg.position.set(4.1, 0.8, -4.7); tg.material.opacity = 0.25; camp.add(tg);
  flame = flameMesh(0.5, 0.85); flame.position.copy(FIRE).setY(0.08); camp.add(flame); K.anim(flame.material);
  fireLight = new THREE.PointLight(0xff8a3a, 9, 13, 1.7); fireLight.position.copy(FIRE).setY(0.75); camp.add(fireLight); fireGlow = glowSprite(0xff7a2a, 2.6); fireGlow.position.copy(FIRE).setY(0.45); fireGlow.material.opacity = 0.3; camp.add(fireGlow);
}

// ===== 照準（頭の正面 2m） =====
const reticle = new THREE.Group(); scene.add(reticle);
const retRing = new THREE.Mesh(new THREE.RingGeometry(0.022, 0.03, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthTest: false }));
retRing.renderOrder = 30; reticle.add(retRing);
const fillGeo = new THREE.RingGeometry(0.034, 0.046, 32, 1);
const retFill = new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({ color: COL.j, transparent: true, opacity: 0.9, depthTest: false }));
retFill.renderOrder = 31; reticle.add(retFill);
const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 3), new THREE.MeshBasicMaterial({ color: COL.j, transparent: true, opacity: 0.8, depthTest: false }));
pointer.renderOrder = 31; reticle.add(pointer);

// ===== 星座 =====
const NAMES = ['ねこ座', 'かさ座', 'くじら座', 'ほうき座', 'やかん座', 'ふうせん座', 'かめ座', 'つばめ座', 'ランプ座', 'こま座', 'はしご座', 'かぎ座',
  'ふね座', 'すず座', 'たこ座', 'きつね座', 'まくら座', 'ほたる座', 'ちょう座', 'かえる座', 'おにぎり座', 'ひつじ座', 'らっぱ座', 'たいこ座'];
const numTex = new Map();
function numberTexture(n) {
  if (numTex.has(n)) return numTex.get(n);
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d'); c.font = `900 84px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 10; c.strokeStyle = 'rgba(0,0,0,.8)'; c.strokeText(String(n), 64, 68); c.fillStyle = '#ffffff'; c.fillText(String(n), 64, 68);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; numTex.set(n, t); return t;
}
const lineGeo = new THREE.CylinderGeometry(0.07, 0.07, 1, 8, 1, true), lineMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.95, fog: false, toneMapped: false }), lineGlowGeo = new THREE.CylinderGeometry(0.28, 0.28, 1, 10, 1, true), lineGlow = new THREE.MeshBasicMaterial({ color: COL.j, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
let con = null;
const dirOf = (az, el, out = new V3()) => out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
function buildConstellation() {
  const n = Math.min(9, 4 + Math.floor(game.done / 2) + (Math.random() < 0.3 ? 1 : 0));
  // 前の星座から離れた方向に作る（振り向く・見上げる）
  let az0, el0;
  for (let k = 0; k < 12; k++) {
    az0 = game.facing + rand(-2.4, 2.4); el0 = rand(0.3, 1.05);
    if (!con || Math.abs(Math.atan2(Math.sin(az0 - con.az), Math.cos(az0 - con.az))) > 0.8) break;
  }
  const pts = [];
  let az = az0, el = el0;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 20; k++) {
      const step = rand(0.12, 0.2), th = rand(0, Math.PI * 2);
      const naz = az + Math.cos(th) * step / Math.cos(el), nel = clamp(el + Math.sin(th) * step, 0.18, 1.3);
      const d = dirOf(naz, nel);
      if (i === 0 || pts.every((p) => p.dir.angleTo(d) > 0.1)) { if (i > 0) { az = naz; el = nel; } break; }
    }
    pts.push({ dir: dirOf(az, el), az, el });
  }
  const g = new THREE.Group(); g.position.copy(game.home).setY(1.6); scene.add(g);
  const stars = pts.map((p, i) => {
    const s = flareSprite(0xffffff, 5); s.position.copy(p.dir).multiplyScalar(SKY); g.add(s);
    const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: numberTexture(i + 1), transparent: true, depthWrite: false, fog: false }));
    lab.scale.setScalar(2.2); lab.position.copy(p.dir).multiplyScalar(SKY - 0.5).add(new V3(0, 2, 0)); g.add(lab);
    return { ...p, s, lab, done: false };
  });
  con = { g, stars, next: 0, name: pick(NAMES), az: az0, el: el0, t0: K.t, par: n * 1.25, lines: [], dwell: 0 };
  K.tone(392, 0.3, 'triangle', 0.08); K.tone(587, 0.4, 'triangle', 0.06, 0.1);
}
function removeConstellation(c) {
  scene.remove(c.g);
  for (const s of c.stars) { s.s.material.dispose(); s.lab.material.dispose(); }
}

// ===== 流れ星 =====
let meteors = [];
function addMeteor() {
  const az = game.facing + rand(-2.6, 2.6), el = rand(0.35, 1.1);
  const p = dirOf(az, el).multiplyScalar(SKY + 4);
  const tang = new V3().crossVectors(p, new V3(0, 1, 0)).normalize().multiplyScalar(pick([-1, 1]) * rand(7, 10)).add(new V3(0, -rand(2, 4), 0));
  const head = flareSprite(0xeaf6ff, 5); head.position.copy(p).add(game.home).setY(p.y + 1.6); scene.add(head);
  const trail = K.trail(26, 0.4, 0xbfd8ff, 0.9); trail.reset(head.position);
  meteors.push({ head, trail, vel: tang, age: 0, life: 2.2, dwell: 0, alive: true });
  K.snd.hiss({ dur: 0.9, vol: 0.05, f: 5200, to: 1500, q: 3, a: 0.25, dest: K.snd.at(head.position) });
}
function removeMeteor(m) { scene.remove(m.head); m.trail.dispose(); m.head.material.dispose(); }

// ===== 得点板 =====
const hud = K.makeHud(1.8, 0.36);
let hudYaw = 0;
const game = { state: 'ready', score: 0, shown: 0, chain: 0, maxChain: 0, time: TIME, done: 0, links: 0, meteors: 0, perfects: 0,
  gauge: 0, fever: 0, lockT: 0, lastLink: -9, meteorT: 6, facing: 0, home: new V3(), best: best('starlink') };
const mult = () => Math.min(6, 1 + Math.floor(game.chain / 6));
function drawHud() {
  const fv = game.fever > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: '星座', value: String(game.done), color: CSS.c },
    { label: 'CHAIN', value: `${game.chain} ×${mult() * (fv ? 2 : 1)}`, color: fv ? CSS.r : CSS.j },
  ], { value: fv ? game.fever / FEVER_T : game.gauge, color: fv ? CSS.r : CSS.c, label: fv ? 'FEVER ×2・見るだけでつながる' : 'FEVER' });
}
function placeHud(dt, snap = false) {
  const yaw = Math.atan2(-K.flatFwd.x, -K.flatFwd.z);
  let d = yaw - hudYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
  hudYaw += snap ? d : d * Math.min(1, dt * 2);
  hud.mesh.position.set(K.head.x - Math.sin(hudYaw) * 2, K.head.y - 0.95, K.head.z - Math.cos(hudYaw) * 2);
  hud.mesh.lookAt(K.head);
}
function readyBoard() {
  K.showBoard('STAR LINK', [
    '夜空の番号つきの星を、1 から順に見つめてつなぐ',
    '全部つなぐと星座が完成。流れ星は目で追うと捕まえられる',
    { t: 'トリガーでスタート（90秒）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.c);
}
function clearAll() { if (con) removeConstellation(con); con = null; for (const m of meteors) removeMeteor(m); meteors = []; }
function startGame() {
  clearAll();
  game.home.set(K.head.x, 0, K.head.z);
  game.facing = Math.atan2(K.flatFwd.x, -K.flatFwd.z);
  Object.assign(game, { state: 'play', score: 0, shown: 0, chain: 0, maxChain: 0, time: TIME, bonus: 0, done: 0, links: 0, meteors: 0, perfects: 0, gauge: 0, fever: 0, lastLink: -9, meteorT: 6 });
  buildConstellation();
  K.hideBoard(); K.sfx.fanfare(); K.hype('LOOK UP!', CSS.c, '', 1.2, 4, near(K.headFwd, 4, 0.4));
  placeHud(0, true); drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5;
  clearAll();
  K.finish({ key: 'starlink', game, title: 'TIME UP', color: CSS.c, q: Math.min(1, game.done / 18) * 0.6 + game.perfects / Math.max(1, game.done) * 0.4,
    stat: [['星座', game.done], ['PERFECT', game.perfects], ['つないだ星', game.links], ['流れ星', game.meteors], ['最大チェイン', game.maxChain]] });
}
function gaugeUp(v) {
  if (game.fever > 0) return;
  game.gauge = Math.min(1, game.gauge + v);
  if (game.gauge >= 1) { game.gauge = 0; game.fever = FEVER_T; K.sfx.fever(); K.hype('FEVER!!', CSS.r, '8秒間 得点2倍・見るだけでつながる', 1.3, 4, near(K.headFwd, 4, 0.5)); }
}
// 遠くの空に出す文字は、頭から 8m の位置に置く（大きさは見た目の角度で決まる）
const near = (dir, dist = 8, dy = 0) => new V3().copy(K.head).addScaledVector(dir, dist).add(new V3(0, dy, 0));

function link(c) {
  const s = c.stars[c.next];
  s.done = true; s.lab.visible = false; s.s.material.color.setHex(COL.j); s.s.scale.setScalar(3.8);
  const quick = K.t - game.lastLink < 1.6;
  game.chain = quick || c.next > 0 ? game.chain + 1 : game.chain; game.maxChain = Math.max(game.maxChain, game.chain);
  game.lastLink = K.t; game.links++;
  const fv = game.fever > 0 ? 2 : 1, pts = 100 * mult() * fv;
  game.score += pts;
  K.popText(near(s.dir, 6, 0.5), '+' + pts, fv > 1 ? CSS.r : CSS.j, 2.2);
  K.burst(near(s.dir, 8), COL.j, 12, 2.5, 0.5, 2.2);
  K.fx.chime(c.next + 2, 1.1);
  for (const h of K.hands) h.haptic(0.25, 20);
  if (c.next > 0) {
    const a = c.stars[c.next - 1].s.position, b = s.s.position;
    const l = new THREE.Mesh(lineGeo, lineMat); l.add(new THREE.Mesh(lineGlowGeo, lineGlow)); stretch(l, a, a); c.g.add(l); c.lines.push(l);
    l.userData = { a: a.clone(), b: b.clone(), t: 0 };
  }
  if (game.chain > 0 && game.chain % 6 === 0) K.sfx.up(mult());
  gaugeUp(0.03);
  c.next++;
  if (c.next >= c.stars.length) complete(c);
  drawHud();
}
function complete(c) {
  game.done++;
  const used = K.t - c.t0, n = c.stars.length;
  const perfect = used < c.par;
  const fv = game.fever > 0 ? 2 : 1;
  const pts = (500 * n / 4 + Math.max(0, Math.round((c.par - used) * 100))) * mult() * fv;
  game.score += pts; if (perfect) game.perfects++;
  const sec = perfect && game.bonus < 30 ? 2 : 0; game.bonus += sec; game.time = Math.min(game.time + sec, TIME); // 時間の追加は合計 30 秒まで
  const center = new V3(); for (const s of c.stars) center.add(s.dir); center.normalize();
  K.hype(`${c.name} 完成!`, perfect ? CSS.j : CSS.c, perfect ? `PERFECT  +${pts.toLocaleString()}${sec ? '  +2秒' : ''}` : `+${pts.toLocaleString()}`, 1.6, 4, near(K.headFwd, 4, 0.5));
  K.sfx.fanfare(); if (perfect) K.sfx.coin(3);
  for (const col of [COL.j, COL.c, COL.r, COL.g]) K.burst(near(center, 10), col, 22, 7, 1.4, 4);
  K.ring(near(center, 10), COL.j, null, 3, 0.7);
  for (const h of K.hands) h.haptic(0.7, 120);
  gaugeUp(perfect ? 0.3 : 0.18);
  c.doneT = 0;
}

// ===== PC 操作と自動プレイ =====
let deskYaw = 0, deskPitch = 0.4;
const want = new V3();
function deskLook(dt) {
  if (BOT && game.state === 'play') {
    const m = meteors.find((x) => x.alive && x.age > 0.2);
    let target = null;
    if (m) target = want.subVectors(m.head.position, K.head).normalize();
    else if (con && con.next < con.stars.length) target = want.copy(con.stars[con.next].dir);
    if (target) {
      const ty = Math.atan2(-target.x, -target.z), tp = Math.asin(clamp(target.y, -1, 1));
      const dy = Math.atan2(Math.sin(ty - deskYaw), Math.cos(ty - deskYaw));
      deskYaw += clamp(dy, -1.8 * dt, 1.8 * dt); deskPitch += clamp(tp - deskPitch, -1.5 * dt, 1.5 * dt);
    }
  } else if (!BOT) {
    deskYaw = -K.mouse.x * 2.7; deskPitch = clamp(0.35 + K.mouse.y * 0.95, -0.3, 1.35);
  }
  camera.position.copy(K.deskPos); camera.rotation.set(deskPitch, deskYaw, 0, 'YXZ');
}

// ===== ループ =====
const inv = new THREE.Quaternion(), loc = new V3(), tmp = new V3();
function update(dt) {
  if (K.desk && !K.xr) deskLook(dt);
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    if ((K.anyTriggerDown || (BOT && game.lockT < -2)) && game.lockT <= 0) { startGame(); return; }
  }
  const playing = game.state === 'play';
  const fv = game.fever > 0;
  if (playing) {
    game.time -= dt;
    if (game.fever > 0) game.fever = Math.max(0, game.fever - dt);
    if (K.t - game.lastLink > 3 && game.chain > 0) { game.chain = 0; drawHud(); }
    game.meteorT -= dt;
    if (game.meteorT <= 0) { addMeteor(); game.meteorT = fv ? rand(1, 2) : rand(5, 9); }
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) { endGame(); return; }
  }

  // 照準
  reticle.position.copy(K.head).addScaledVector(K.headFwd, 2); reticle.quaternion.copy(K.headQ);
  let dwellK = 0;

  // 星座
  if (con) {
    const c = con;
    if (c.doneT !== undefined) {
      c.doneT += dt;
      for (const s of c.stars) s.s.material.color.setHSL((K.t * 0.4 + s.az) % 1, 0.8, 0.7);
      if (c.doneT > 1.4 && playing) { removeConstellation(c); con = null; buildConstellation(); }
    } else if (playing) {
      const s = c.stars[c.next];
      const ang = K.headFwd.angleTo(s.dir);
      const tol = TOL * (fv ? 2.2 : 1);
      if (ang < tol) { c.dwell += dt; dwellK = c.dwell / (fv ? 0.04 : DWELL); if (dwellK >= 1) { c.dwell = 0; link(c); } }
      else c.dwell = Math.max(0, c.dwell - dt * 2);
      // 次の星は脈打つ。視界の外なら照準のそばに方向の矢印
      if (con === c && c.next < c.stars.length) {
        const nx = c.stars[c.next];
        nx.s.scale.setScalar(9 + Math.sin(K.t * 8) * 0.7 + K.beat.pulse * 0.5);
        nx.s.material.color.setHex(fv ? COL.r : COL.c);
        nx.lab.scale.setScalar(2.8);
        inv.copy(K.headQ).invert(); loc.copy(nx.dir).applyQuaternion(inv);
        const off = K.headFwd.angleTo(nx.dir) > 0.35;
        pointer.visible = off;
        if (off) { const a = Math.atan2(loc.y, loc.x); pointer.position.set(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0); pointer.rotation.set(0, 0, a - Math.PI / 2); }
      }
      for (let i = c.next + 1; i < c.stars.length; i++) { c.stars[i].s.scale.setScalar(6.5); c.stars[i].s.material.color.setHex(0xdde6ff); c.stars[i].lab.scale.setScalar(2.0); }
    }
    for (const l of c.lines) {
      const u = l.userData; if (u.t >= 1) continue;
      u.t = Math.min(1, u.t + dt / 0.15);
      tmp.copy(u.a).lerp(u.b, u.t); stretch(l, u.a, tmp);
    }
  } else pointer.visible = false;
  if (!playing) pointer.visible = false;

  // 流れ星
  for (const m of meteors) {
    if (!m.alive) continue;
    m.age += dt;
    m.head.position.addScaledVector(m.vel, dt);
    m.trail.push(m.head.position);
    const k = clamp(Math.min(m.age / 0.2, (m.life - m.age) / 0.4), 0, 1);
    m.head.material.opacity = k; m.trail.opacity.value = k * 0.9;
    if (playing) {
      tmp.subVectors(m.head.position, K.head).normalize();
      if (K.headFwd.angleTo(tmp) < 0.1) {
        m.dwell += dt; dwellK = Math.max(dwellK, m.dwell / 0.15);
        if (m.dwell > 0.15) {
          m.alive = false; game.meteors++;
          const pts = 300 * mult() * (fv ? 2 : 1); game.score += pts;
          K.popText(near(tmp, 6, 0.5), `流れ星 +${pts}`, CSS.c, 2.4); K.burst(near(tmp, 8), COL.c, 30, 4, 0.8, 2.4);
          K.sfx.coin(2); for (const h of K.hands) h.haptic(0.5, 60);
          gaugeUp(0.25); drawHud();
        }
      }
    }
    if (m.age > m.life) m.alive = false;
  }
  meteors = meteors.filter((m) => { if (!m.alive) { removeMeteor(m); return false; } return true; });

  // 照準のたまり具合
  const segs = Math.round(clamp(dwellK, 0, 1) * 32);
  retFill.geometry.setDrawRange(0, segs * 6); retFill.visible = segs > 0;
  retFill.material.color.setHex(fv ? COL.r : COL.j);
  retRing.material.opacity = playing ? 0.7 : 0.35;

  if (playing) placeHud(dt);
  camp.position.set(game.home.x, 0, game.home.z);
  { const w = 0.85 + Math.sin(K.t * 11) * 0.07 + Math.sin(K.t * 7.3 + 1) * 0.08 + Math.sin(K.t * 23) * 0.04; fireLight.intensity = 9 * w; fireGlow.material.opacity = 0.3 * w; }
  if (!game.fireSnd) { game.fireSnd = true; K.snd.cue(0.04, 0.28, () => ({ x: FIRE.x + camp.position.x, y: 0.3, z: FIRE.z + camp.position.z }), (d) => K.snd.hiss({ dur: rand(0.008, 0.03), vol: rand(0.04, 0.22), f: rand(900, 3800), q: 1.1, dest: d })); }
  embersT -= dt; if (embersT <= 0) { embersT = 0.35; K.burst(tmp.copy(FIRE).add(camp.position).setY(0.6), 0xff9a3a, 2, 0.5, 1.2, 0.5); }
  K.beat.on = playing;
  K.beat.bpm = fv ? 140 : 96;
  K.beat.level = fv ? 4 : Math.min(3, Math.floor(game.chain / 6) + 1);
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

drawHud();
K.bindOverlay({
  vrNote: '立っても座っても遊べます。見上げたり振り向いたりするので、回転できる椅子か立った姿勢がおすすめです。',
  onStart: () => { readyBoard(); game.state = 'ready'; game.lockT = 0.3; placeHud(0, true); },
  onEnd: () => { clearAll(); game.state = 'ready'; K.hideBoard(); },
});
K.start(update);
if (DEBUG) window.__g = { K, game, con: () => con, meteors: () => meteors, run: K.run, startGame };
