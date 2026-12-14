// PARRY 360：まわり 360° の砲台が撃ってくる光弾を、両手の盾で弾き返す。黒いトゲ弾は盾で受けずに体でよける
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite } from '../kit/vrkit.js';

const K = createKit({ bg: 0x07040f, fog: [10, 28], deskCam: [0, 1.6, 0], deskLook: [0, 1.6, -3] });
const { scene, camera } = K;
const TIME = 80, HP = 5, FEVER_T = 8, SHIELD_R = 0.2, ORB_R = 0.08, RANGE = 8.5, FWD = new V3(0, 0, -1);

// ===== 舞台：足元の円と、まわりの柱 =====
K.stars(600, 60, 0xd0b8ff);
const floor = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.62, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: COL.v, transparent: true, opacity: 0.7 }));
floor.position.y = 0.01; scene.add(floor);
const grid = new THREE.PolarGridHelper(RANGE + 1, 16, 8, 64, 0x2a1a50, 0x2a1a50); scene.add(grid);
for (let i = 0; i < 16; i++) {
  const a = i / 16 * Math.PI * 2;
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 5, 0.15), new THREE.MeshBasicMaterial({ color: 0x1c1238 }));
  m.position.set(Math.sin(a) * (RANGE + 2.5), 2.5, -Math.cos(a) * (RANGE + 2.5)); scene.add(m);
}

// ===== 盾 =====
const shields = [];
for (const h of K.hands) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: h.index === 0 ? COL.c : COL.a, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(SHIELD_R, 32), mat); g.add(disc);
  const rimMat = new THREE.MeshBasicMaterial({ color: h.index === 0 ? COL.c : COL.a });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(SHIELD_R, 0.012, 6, 40), rimMat); g.add(rim);
  disc.position.z = rim.position.z = -0.06;
  h.root.add(g);
  shields.push({ h, g, mat, rimMat, flash: 0, center: new V3() });
}
function setShieldColors() {
  for (const s of shields) { const c = s.h.side === 'left' ? COL.c : COL.a; s.mat.color.setHex(c); s.rimMat.color.setHex(c); }
}
K.onHandSide = setShieldColors;

// ===== 砲台と光弾 =====
const turretGeo = new THREE.OctahedronGeometry(0.32, 0), coreGeo = new THREE.SphereGeometry(0.13, 12, 8);
const orbGeo = new THREE.SphereGeometry(ORB_R, 16, 10), spikeGeo = new THREE.IcosahedronGeometry(ORB_R * 1.5, 0);
let turrets = [], orbs = [];
const KIND = {
  norm: { color: COL.c, css: CSS.c, speed: 5.5, pts: 100 },
  fast: { color: COL.bad, css: CSS.bad, speed: 8.5, pts: 150 },
  gold: { color: COL.j, css: CSS.j, speed: 5, pts: 500 },
  bomb: { color: 0x222233, css: '#9aa3b8', speed: 4.2, pts: 0 },
};
function addTurret() {
  const el = TIME - game.time;
  const spread = el < 12 ? 0.9 : el < 25 ? 1.9 : Math.PI;
  let a = 0;
  for (let k = 0; k < 10; k++) {
    a = game.facing + rand(-spread, spread);
    if (turrets.every((t) => Math.abs(Math.atan2(Math.sin(t.a - a), Math.cos(t.a - a))) > 0.4)) break;
  }
  const y = rand(0.6, 3.2), r = rand(RANGE - 1.5, RANGE);
  const g = new THREE.Group(); g.position.set(game.home.x + Math.sin(a) * r, y, game.home.z - Math.cos(a) * r); scene.add(g);
  const body = new THREE.Mesh(turretGeo, new THREE.MeshBasicMaterial({ color: 0x3a2a6a, wireframe: true })); g.add(body);
  const core = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: COL.v })); g.add(core);
  const glow = glowSprite(COL.v, 1.2); g.add(glow);
  const t = { g, body, core, glow, a, alive: true, age: 0, charge: -rand(0.2, 1.0), kind: 'norm', pan: K.panner(), hp: 1 };
  turrets.push(t); return t;
}
function removeTurret(t) {
  scene.remove(t.g); t.body.material.dispose(); t.core.material.dispose(); t.glow.material.dispose();
  try { t.pan?.disconnect(); } catch (_) { /* 済み */ }
}
function chooseKind() {
  const el = TIME - game.time, r = Math.random();
  if (game.fever > 0) return r < 0.2 ? 'gold' : 'norm';
  if (r < 0.06) return 'gold';
  if (el > 15 && r < 0.2) return 'bomb';
  if (el > 8 && r < 0.45) return 'fast';
  return 'norm';
}
const aim = new V3(), tmp = new V3(), tmp2 = new V3();
function startCharge(t) {
  t.kind = chooseKind(); t.charge = 0; t.chargeT = t.kind === 'fast' ? 0.8 : 1.1;
  const c = KIND[t.kind].color;
  t.core.material.color.setHex(t.kind === 'bomb' ? 0x5a5a70 : c); t.glow.material.color.setHex(t.kind === 'bomb' ? 0x6a6a80 : c);
  // 砲台の方向から上がっていく音（立体音響）
  if (t.pan) {
    K.setPannerPos(t.pan, t.g.position);
    const ac = K.ac(); if (!ac || K.forceDt) return;
    const o = ac.createOscillator(), gn = ac.createGain(), t0 = ac.currentTime;
    o.type = t.kind === 'bomb' ? 'sawtooth' : 'triangle';
    const f0 = t.kind === 'bomb' ? 110 : t.kind === 'gold' ? 660 : 330;
    o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f0 * 2.5, t0 + t.chargeT);
    gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(0.22, t0 + t.chargeT * 0.9); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + t.chargeT + 0.05);
    o.connect(gn).connect(t.pan); o.start(t0); o.stop(t0 + t.chargeT + 0.1);
  }
}
function fire(t) {
  const k = KIND[t.kind];
  const isBomb = t.kind === 'bomb';
  const m = new THREE.Mesh(isBomb ? spikeGeo : orbGeo, new THREE.MeshBasicMaterial({ color: isBomb ? 0x15151f : 0xffffff }));
  const glow = glowSprite(isBomb ? COL.bad : k.color, isBomb ? 0.35 : 0.5); m.add(glow);
  m.position.copy(t.g.position); scene.add(m);
  // 胸〜頭のあたりを狙う。トゲ弾は頭を狙う
  aim.copy(K.head); aim.y -= isBomb ? 0.05 : rand(0.1, 0.45);
  if (!isBomb) aim.addScaledVector(tmp.set(-K.flatFwd.z, 0, K.flatFwd.x), rand(-0.25, 0.25));
  const spd = k.speed * (1 + Math.min(0.35, (TIME - game.time) * 0.005)) * (game.fever > 0 ? 0.9 : 1);
  const o = { m, glow, kind: t.kind, from: t, pos: m.position, vel: new V3().subVectors(aim, t.g.position).normalize().multiplyScalar(spd), state: 'in', age: 0, near: false, pan: K.panner() };
  orbs.push(o);
  t.charge = -rand(1.2, 2.6) * (game.fever > 0 ? 0.6 : 1);
  t.core.material.color.setHex(COL.v); t.glow.material.color.setHex(COL.v);
  if (!K.forceDt && o.pan) { K.setPannerPos(o.pan, t.g.position); const ac = K.ac(); K.tone(isBomb ? 160 : 520, 0.12, 'square', 0.12, 0, 0.6, o.pan); }
}
function removeOrb(o) { scene.remove(o.m); o.m.material.dispose(); o.glow.material.dispose(); try { o.pan?.disconnect(); } catch (_) { /* 済み */ } }

// ===== 見えない方向の弾を知らせる矢印（視界の端に小さく） =====
const arrows = [];
const arrowGeo = new THREE.ConeGeometry(0.03, 0.075, 3).rotateX(Math.PI / 2);
for (let i = 0; i < 8; i++) {
  const m = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color: COL.bad, transparent: true, depthTest: false, fog: false }));
  m.renderOrder = 20; m.visible = false; scene.add(m); arrows.push(m);
}
const invQ = new THREE.Quaternion(), local = new V3(), ap = new V3();
function updateArrows() {
  let n = 0;
  invQ.copy(K.headQ).invert();
  const list = [...orbs.filter((o) => o.state === 'in').map((o) => ({ p: o.pos, c: o.kind === 'bomb' ? 0xb0b0c0 : COL.bad })),
    ...turrets.filter((t) => t.alive && t.charge >= 0).map((t) => ({ p: t.g.position, c: KIND[t.kind].color }))];
  for (const it of list) {
    if (n >= arrows.length) break;
    local.subVectors(it.p, K.head).applyQuaternion(invQ);
    if (local.z < 0 && Math.abs(local.x / local.z) < 0.7 && Math.abs(local.y / local.z) < 0.6) continue;
    const ang = Math.atan2(local.y, local.x);
    const m = arrows[n++];
    ap.set(Math.cos(ang) * 0.32, Math.sin(ang) * 0.22 - 0.04, -1.0).applyQuaternion(K.headQ).add(K.head);
    m.position.copy(ap); m.quaternion.copy(K.headQ);
    m.rotateZ(ang - Math.PI / 2); m.rotateX(-Math.PI / 2);
    m.material.color.setHex(it.c); m.material.opacity = 0.6 + K.beat.pulse * 0.3; m.visible = true;
  }
  for (let i = n; i < arrows.length; i++) arrows[i].visible = false;
}

// ===== 得点板（目の高さより下、正面に遅れて付いてくる） =====
const hud = K.makeHud(1.5, 0.3);
let hudYaw = 0;
const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, hp: HP, blocks: 0, parries: 0, dodges: 0, kills: 0,
  gauge: 0, fever: 0, lockT: 0, facing: 0, home: new V3(), best: best('parry'), hurtT: 0 };
const mult = () => Math.min(6, 1 + Math.floor(game.combo / 8));
function drawHud() {
  const fv = game.fever > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: 'LIFE', value: '♥'.repeat(Math.max(0, game.hp)) || '-', color: CSS.r },
    { label: 'COMBO', value: `${game.combo} ×${mult() * (fv ? 2 : 1)}`, color: fv ? CSS.r : CSS.j },
  ], { value: fv ? game.fever / FEVER_T : game.gauge, color: fv ? CSS.r : CSS.v, label: fv ? 'FEVER ×2' : 'FEVER' });
}
function placeHud(dt, snap = false) {
  const yaw = Math.atan2(-K.flatFwd.x, -K.flatFwd.z);
  let d = yaw - hudYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
  hudYaw += snap ? d : d * Math.min(1, dt * 2.5);
  hud.mesh.position.set(K.head.x - Math.sin(hudYaw) * 1.6, K.head.y - 0.75, K.head.z - Math.cos(hudYaw) * 1.6);
  hud.mesh.lookAt(K.head);
}
function readyBoard() {
  K.showBoard('PARRY 360', [
    '前後左右・上から飛んでくる光の弾を、両手の盾で弾き返す',
    '盾を弾に向けて振ると PARRY（得点 2 倍）。黒いトゲ弾は体でよける',
    { t: 'トリガーでスタート（80秒・ライフ5）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.v);
}
function clearAll() { for (const t of turrets) removeTurret(t); for (const o of orbs) removeOrb(o); turrets = []; orbs = []; }
function startGame() {
  clearAll();
  game.home.set(K.head.x, 0, K.head.z);
  game.facing = Math.atan2(K.flatFwd.x, -K.flatFwd.z);
  floor.position.set(game.home.x, 0.01, game.home.z); grid.position.set(game.home.x, 0, game.home.z);
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, hp: HP, blocks: 0, parries: 0, dodges: 0, kills: 0, gauge: 0, fever: 0, hurtT: 0 });
  for (let i = 0; i < 3; i++) addTurret();
  K.hideBoard(); K.sfx.fanfare(); K.hype('GUARD!', CSS.v);
  placeHud(0, true); drawHud();
}
function endGame(clear) {
  game.state = 'over'; game.lockT = 1.5;
  clearAll();
  const rec = game.score > game.best;
  if (rec) { game.best = game.score; setBest('parry', game.score); }
  K.sfx.over();
  K.showBoard(rec ? 'NEW RECORD!' : clear ? 'TIME UP' : 'GAME OVER', [
    { t: game.score.toLocaleString(), size: 90, w: 900, color: CSS.j },
    `防いだ ${game.blocks}（PARRY ${game.parries}）　よけた ${game.dodges}　砲台撃破 ${game.kills}　最大コンボ ${game.maxCombo}`,
    { t: 'トリガーでもう一度', color: CSS.v },
  ], rec ? CSS.j : CSS.v);
  if (rec) K.confetti(K.frontOf(2.4, 0.3), 120);
}
function addScore(pts, at, color, scale = 1) {
  const fv = game.fever > 0 ? 2 : 1;
  pts = pts * mult() * fv; game.score += pts;
  K.popText(at, '+' + pts.toLocaleString(), fv > 1 ? CSS.r : color, scale);
  return pts;
}
function comboUp(amount) {
  game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo);
  if (game.combo % 8 === 0) { K.sfx.up(mult()); if (game.combo % 16 === 0) K.hype(`${game.combo} COMBO!`, pick([CSS.c, CSS.a, CSS.g]), '', 1, 3.6); }
  if (game.fever <= 0) {
    game.gauge = Math.min(1, game.gauge + amount);
    if (game.gauge >= 1) { game.gauge = 0; game.fever = FEVER_T; K.sfx.fever(); K.hype('FEVER!!', CSS.r, '8秒間 得点2倍・弾が増える', 1.3, 3.6); for (let i = 0; i < 2; i++) addTurret(); }
  }
}
function hurt(o) {
  if (DEBUG) (game.hurtLog ||= []).push(o.kind + (o.state === 'dead' ? '' : ''));
  game.hp--; game.combo = 0; game.hurtT = 0.5;
  K.sfx.bad(); for (const h of K.hands) h.haptic(1, 150);
  K.popText(K.frontOf(1.5, 0.35, tmp), o.kind === 'bomb' ? 'HIT!' : 'DAMAGE', CSS.bad, 1.1);
  drawHud();
  if (game.hp <= 0) endGame(false);
}

// ===== 盾で受ける =====
const rel = new V3(), nrm = new V3();
function tryBlock(o) {
  for (const s of shields) {
    const h = s.h;
    if (!h.active) continue;
    s.center.set(0, 0, -0.06).applyQuaternion(h.q).add(h.pos);
    if (o.pos.distanceTo(s.center) > SHIELD_R + ORB_R + 0.04) continue;
    if (o.kind === 'bomb') {
      // トゲ弾は受けると割れる（失敗扱い）
      o.state = 'dead'; K.burst(o.pos, COL.bad, 30, 3); hurt(o); return true;
    }
    // 盾を弾の来る方向へ動かしていれば PARRY
    rel.copy(o.vel).normalize();
    const swing = -h.vel.dot(rel);
    const parry = swing > 1.2;
    o.state = 'out'; o.parry = parry;
    o.vel.subVectors(o.from.g.position, o.pos).normalize().multiplyScalar(parry ? 18 : 12);
    o.m.material.color.setHex(parry ? COL.j : 0xffffff); o.glow.material.color.setHex(parry ? COL.j : COL.g);
    s.flash = 1; h.haptic(parry ? 1 : 0.6, parry ? 70 : 40);
    game.blocks++; if (parry) game.parries++;
    const k = KIND[o.kind];
    const at = tmp.copy(o.pos).sub(K.head).multiplyScalar(2.4).add(K.head);
    addScore(parry ? k.pts * 2 : k.pts, at, parry ? CSS.j : k.css, parry ? 1.1 : 0.9);
    if (parry) { K.popText(tmp2.copy(at).setY(at.y + 0.35), 'PARRY!', CSS.j, 1); K.tone(1568, 0.12, 'triangle', 0.14); K.tone(2349, 0.2, 'triangle', 0.1, 0.05); }
    K.sfx.pop(Math.min(game.combo + 2, 16), 0.18); K.noise(0.06, 0.14, 0, 3000);
    K.burst(o.pos, parry ? COL.j : k.color, parry ? 18 : 10, 1.6, 0.4, 0.6);
    if (o.kind === 'gold') { K.sfx.coin(3); K.hype('GOLD!', CSS.j, '', 0.9, 3.6); }
    comboUp(parry ? 0.12 : 0.07);
    drawHud();
    return true;
  }
  return false;
}

// ===== PC 操作と自動プレイ =====
let deskYaw = 0;
function deskLook(dt) {
  if (BOT) {
    const o = orbs.find((x) => x.state === 'in') || turrets.find((t) => t.alive && t.charge >= 0)?.g && { pos: turrets.find((t) => t.alive && t.charge >= 0).g.position };
    if (o) {
      const yaw = Math.atan2(-(o.pos.x - K.head.x), -(o.pos.z - K.head.z));
      const d = Math.atan2(Math.sin(yaw - deskYaw), Math.cos(yaw - deskYaw));
      deskYaw += clamp(d, -3 * dt, 3 * dt);
    }
  } else {
    let r = 0;
    if (K.keys.has('KeyA') || K.keys.has('ArrowLeft')) r += 2.2;
    if (K.keys.has('KeyD') || K.keys.has('ArrowRight')) r -= 2.2;
    if (Math.abs(K.mouse.x) > 0.85) r -= Math.sign(K.mouse.x) * (Math.abs(K.mouse.x) - 0.85) / 0.15 * 2.2;
    deskYaw += r * dt;
  }
  camera.position.copy(K.deskPos); camera.rotation.set(0, deskYaw, 0, 'YXZ');
}
const botP = [new V3(), new V3()], botOff = new V3();
K.deskDrive = (h, dt) => {
  if (!BOT) return false;
  // 一番近い弾の通り道に盾を置き、当たる直前に弾へ向けて押し出す
  const target = h.side === 'right' ? 0 : 1;
  const incoming = orbs.filter((o) => o.state === 'in' && o.kind !== 'bomb').sort((a, b) => a.pos.distanceToSquared(K.head) - b.pos.distanceToSquared(K.head));
  const o = incoming[target];
  const p = botP[h.index];
  if (o) {
    const dir = tmp.subVectors(o.pos, K.head).normalize();
    const d = o.pos.distanceTo(K.head);
    const reach = d < 1.0 ? 0.62 : 0.45;
    p.lerp(botOff.copy(K.head).addScaledVector(dir, reach).setY(K.head.y - 0.2 + dir.y * reach), Math.min(1, dt * 14));
    h.dir.copy(dir);
  } else {
    // 何も来ていないときは盾を体の横に下げておく（トゲ弾を受けないように）
    p.set(h.side === 'left' ? -0.45 : 0.45, -0.55, -0.1); camera.localToWorld(p); h.dir.copy(K.headFwd);
  }
  h.pos.copy(p); h.rayPos.copy(p); h.q.setFromUnitVectors(FWD, h.dir); h.trigger = false;
  return true;
};
// 自動プレイはトゲ弾を横へよける
const dodge = new V3(), dodgeWant = new V3();
function botDodge(dt) {
  const b = orbs.find((o) => o.state === 'in' && o.kind === 'bomb' && o.pos.distanceTo(K.head) < 3);
  if (b) dodgeWant.set(-b.vel.z, 0, b.vel.x).normalize().multiplyScalar(0.5); else dodgeWant.set(0, 0, 0);
  dodge.lerp(dodgeWant, Math.min(1, dt * 10));
  K.deskPos.set(game.home.x + dodge.x, 1.6, game.home.z + dodge.z);
}

// ===== ループ =====
function update(dt) {
  if (K.desk && !K.xr) { if (BOT && game.state === 'play') botDodge(dt); deskLook(dt); }
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    if ((K.anyTriggerDown || (BOT && game.lockT < -2)) && game.lockT <= 0) { startGame(); return; }
  }
  const playing = game.state === 'play';
  if (playing) {
    game.time -= dt;
    if (game.fever > 0) game.fever = Math.max(0, game.fever - dt);
    const el = TIME - game.time;
    const want = Math.min(7, 3 + Math.floor(el / 15)) + (game.fever > 0 ? 2 : 0);
    if (turrets.filter((t) => t.alive).length < want) addTurret();
    game.facing = Math.atan2(K.flatFwd.x, -K.flatFwd.z) * 0.2 + game.facing * 0.8;
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) { endGame(true); return; }
  }

  // 砲台
  for (const t of turrets) {
    if (!t.alive) continue;
    t.age += dt;
    t.g.scale.setScalar(Math.min(1, t.age / 0.4));
    t.body.rotation.y += dt * (t.charge >= 0 ? 6 : 0.8); t.body.rotation.x += dt * 0.5;
    t.g.position.y += Math.sin(t.age * 1.3 + t.a * 3) * 0.15 * dt;
    if (playing) {
      if (t.charge < 0) { t.charge += dt; if (t.charge >= 0) startCharge(t); }
      else {
        t.charge += dt;
        const k = t.charge / t.chargeT;
        t.core.scale.setScalar(1 + k * 0.8 + Math.sin(K.t * 30) * 0.1 * k);
        if (k >= 1) { t.core.scale.setScalar(1); fire(t); }
      }
    }
  }

  // 光弾
  for (const o of orbs) {
    if (o.state === 'dead') continue;
    o.age += dt;
    const sub = 3, hstep = dt / sub;
    for (let s = 0; s < sub && o.state !== 'dead'; s++) {
      o.pos.addScaledVector(o.vel, hstep);
      if (o.state === 'in') {
        if (playing && tryBlock(o)) break;
        const dHead = o.pos.distanceTo(K.head);
        // 体に当たる：頭から 0.22m、または胸の線（頭の下 0.55m まで）から 0.2m
        tmp.copy(K.head); tmp.y = clamp(o.pos.y, K.head.y - 0.55, K.head.y);
        if (playing && (dHead < 0.22 || o.pos.distanceTo(tmp) < 0.2)) { o.state = 'dead'; K.burst(o.pos, COL.bad, 14, 1.5, 0.4, 0.6); hurt(o); break; }
        // 通り過ぎた
        rel.subVectors(o.pos, K.head);
        if (rel.dot(o.vel) > 0 && dHead > 1.2) {
          o.state = 'dead';
          if (playing && o.kind === 'bomb') { game.dodges++; const at = tmp.copy(K.frontOf(2.2, 0.2)); addScore(250, at, CSS.g, 1); K.popText(tmp2.copy(at).setY(at.y + 0.35), 'DODGE!', CSS.g, 0.9); K.sfx.coin(1); comboUp(0.1); drawHud(); }
          else if (playing && o.kind !== 'bomb') { game.combo = 0; drawHud(); }
        }
      } else if (o.state === 'out') {
        const t = o.from;
        if (t.alive && o.pos.distanceTo(t.g.position) < 0.45) {
          o.state = 'dead';
          if (playing) {
            t.hp--; t.alive = false; game.kills++;
            const pts = addScore(o.parry ? 300 : 150, tmp.copy(t.g.position).setY(t.g.position.y + 0.6), CSS.j, 1.6);
            K.burst(t.g.position, KIND[o.kind].color, 50, 4, 1, 1.4); K.ring(t.g.position, COL.v, null, 1.8, 0.5);
            K.noise(0.3, 0.18, 0, 700);
            if (t.pan && !K.forceDt) { K.setPannerPos(t.pan, t.g.position); K.tone(90, 0.4, 'sawtooth', 0.25, 0, 0.3, t.pan); }
            comboUp(0.08); drawHud();
            void pts;
          }
        }
        if (!t.alive && o.age > 3) o.state = 'dead';
      }
    }
    if (o.pan && !K.forceDt) K.setPannerPos(o.pan, o.pos);
    o.m.rotation.x += dt * 5; o.m.rotation.y += dt * 4;
    if (o.age > 6) o.state = 'dead';
  }
  orbs = orbs.filter((o) => { if (o.state === 'dead') { removeOrb(o); return false; } return true; });
  turrets = turrets.filter((t) => { if (!t.alive) { removeTurret(t); return false; } return true; });

  for (const s of shields) {
    s.flash = Math.max(0, s.flash - dt * 4);
    s.mat.opacity = 0.3 + s.flash * 0.6 + (game.fever > 0 ? 0.15 : 0);
    s.g.scale.setScalar(1 + s.flash * 0.25);
  }
  if (game.hurtT > 0) { game.hurtT -= dt; floor.material.color.setHex(COL.bad); } else floor.material.color.setHex(game.fever > 0 ? COL.r : COL.v);
  updateArrows();
  if (playing) placeHud(dt);

  K.beat.on = playing;
  K.beat.bpm = game.fever > 0 ? 150 : 120;
  K.beat.level = game.fever > 0 ? 4 : Math.min(3, Math.floor(game.combo / 8));
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

drawHud(); setShieldColors();
K.bindOverlay({
  vrNote: '立って遊びます。振り向いたり腕を振ったりするので、まわりに 1.5m ほど空間をあけてください。ヘッドホン推奨。',
  onStart: () => { readyBoard(); game.state = 'ready'; game.lockT = 0.3; placeHud(0, true); },
  onEnd: () => { clearAll(); game.state = 'ready'; K.hideBoard(); },
});
K.start(update);
if (DEBUG) window.__g = { K, game, orbs: () => orbs, turrets: () => turrets, run: K.run, startGame };
