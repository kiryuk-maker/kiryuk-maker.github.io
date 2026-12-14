// SKY ARCHER：片手で弓を持ち、もう片方の手で弦を引いて放つ。引いた長さで矢の速さが決まる
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, canvasPlane, FONT } from '../kit/vrkit.js';

const K = createKit({ bg: 0x0a0f2a, fog: [30, 90], deskCam: [0, 1.6, 0], deskLook: [0, 2.2, -10] });
const { scene } = K;
const G = 9.8, TIME = 75, FEVER_T = 9, FULL = 0.6, NOCK_R = 0.28, GV = new V3(0, -G, 0), F = new V3(0, 0, -1), UP = new V3(0, 1, 0);

// ===== 景色 =====
K.gridFloor(140, 0x1a2a5c, 70); K.stars(800, 95);
const hills = new THREE.Group(); scene.add(hills);
for (let i = 0; i < 26; i++) {
  const a = rand(-Math.PI, Math.PI), d = rand(70, 85), h = rand(8, 22);
  const m = new THREE.Mesh(new THREE.ConeGeometry(h * 0.9, h, 4), new THREE.MeshBasicMaterial({ color: 0x0d1638 }));
  m.position.set(Math.sin(a) * d, h / 2 - 0.5, -Math.cos(a) * d); m.rotation.y = rand(0, 3); hills.add(m);
}
const moon = glowSprite(0xffe9b0, 18); moon.position.set(-25, 34, -70); scene.add(moon);

// ===== 弓と矢 =====
const bow = new THREE.Group(); scene.add(bow);
const limbCurve = new THREE.QuadraticBezierCurve3(new V3(0, 0.62, 0.13), new V3(0, 0, -0.16), new V3(0, -0.62, 0.13));
bow.add(new THREE.Mesh(new THREE.TubeGeometry(limbCurve, 40, 0.014, 6), new THREE.MeshBasicMaterial({ color: 0xd9b27a })));
const bowGlow = new THREE.Mesh(new THREE.TubeGeometry(limbCurve, 40, 0.026, 6),
  new THREE.MeshBasicMaterial({ color: COL.c, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
bow.add(bowGlow);
const tipT = new V3(0, 0.62, 0.13), tipB = new V3(0, -0.62, 0.13);
const stringPos = new Float32Array(9);
const stringGeo = new THREE.BufferGeometry(); stringGeo.setAttribute('position', new THREE.BufferAttribute(stringPos, 3));
const string = new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: 0xf4f6fb })); string.frustumCulled = false; scene.add(string);
const arrowGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.75, 6).rotateX(Math.PI / 2).translate(0, 0, -0.375 + 0.05);
const headGeo = new THREE.ConeGeometry(0.018, 0.07, 8).rotateX(-Math.PI / 2).translate(0, 0, -0.73);
const shaftMat = new THREE.MeshBasicMaterial({ color: 0xe8ecf5 }), headMats = {};
function makeArrowMesh(color) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(arrowGeo, shaftMat));
  g.add(new THREE.Mesh(headGeo, headMats[color] ||= new THREE.MeshBasicMaterial({ color })));
  const fl = glowSprite(color, 0.25); fl.position.z = -0.72; g.add(fl);
  scene.add(g); return g;
}
const nocked = makeArrowMesh(COL.c); nocked.visible = false;
// 引いている間の軌道の目安（最初の 0.35 秒ぶんだけ）
const DOTS = 14;
const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 6, 4), new THREE.MeshBasicMaterial({ color: COL.c, transparent: true, opacity: 0.55 }), DOTS);
dots.frustumCulled = false; dots.visible = false; scene.add(dots);
for (const h of K.hands) h.root.add(new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), new THREE.MeshBasicMaterial({ color: 0x8fa2c8 })));

let bowSide = 'left';
const draw = { on: false, amt: 0, lastTick: 0 };
const aimDir = new V3(0, 0, -1), bowUp = new V3(0, 1, 0), nockP = new V3(), tmp = new V3(), tmp2 = new V3(), m4 = new THREE.Matrix4();
let arrows = [];

// ===== 的：風船・板・UFO =====
const balloonGeo = new THREE.SphereGeometry(0.34, 20, 14); balloonGeo.scale(1, 1.18, 1);
const boardDisc = new THREE.CircleGeometry(1, 48);
let targets = [];
const BCOL = [COL.c, COL.a, COL.r, COL.g, COL.v];
function addBalloon(pos, kind = 'norm') {
  const color = kind === 'gold' ? COL.j : pick(BCOL);
  const g = new THREE.Group(); g.position.copy(pos); scene.add(g);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
  const body = new THREE.Mesh(balloonGeo, mat); g.add(body);
  const shine = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
  shine.position.set(-0.12, 0.16, 0.24); g.add(shine);
  const strMat = new THREE.LineBasicMaterial({ color: 0xaab4cc, transparent: true, opacity: 0.6 });
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(0, -0.4, 0), new V3(0.05, -0.8, 0), new V3(-0.03, -1.2, 0)]), strMat));
  if (kind === 'gold') g.add(glowSprite(COL.j, 1.6));
  const t = { type: 'balloon', kind, g, mats: [mat, shine.material, strMat], r: 0.38, color, vy: rand(0.35, 0.8), sway: rand(0.2, 0.5), ph: rand(0, 6), age: 0, alive: true, base: pos.clone() };
  targets.push(t); return t;
}
function addBoard() {
  const dist = rand(22, 36), az = rand(-0.7, 0.7);
  const pos = new V3(Math.sin(az) * dist, rand(2.2, 4.5), -Math.cos(az) * dist);
  const g = new THREE.Group(); g.position.copy(pos); scene.add(g);
  const face = new THREE.Group(); g.add(face); face.lookAt(0, pos.y, 0);
  const mats = [];
  [[1.1, COL.r], [0.75, 0xf4f6fb], [0.42, COL.r], [0.16, COL.j]].forEach(([k, c], i) => {
    const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, side: THREE.DoubleSide }); mats.push(m);
    const d = new THREE.Mesh(boardDisc, m); d.scale.setScalar(k); d.position.z = i * 0.01; face.add(d);
  });
  const pm = new THREE.LineBasicMaterial({ color: COL.r, transparent: true, opacity: 0.5 }); mats.push(pm);
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(0, -1.1, 0), new V3(0, -pos.y, 0)]), pm));
  targets.push({ type: 'board', kind: 'board', g, face, mats, r: 1.1, color: COL.r, age: 0, life: 14, alive: true, stuck: [] });
}
function addUfo() {
  const side = pick([-1, 1]), dist = rand(14, 24), y = rand(5, 9);
  const g = new THREE.Group(); g.position.set(-side * 28, y, -dist); scene.add(g);
  const mats = [new THREE.MeshBasicMaterial({ color: 0x9aa8d0, transparent: true }), new THREE.MeshBasicMaterial({ color: COL.g, transparent: true })];
  const disc = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 8), mats[0]); disc.scale.set(1, 0.28, 1); g.add(disc);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mats[1]); dome.position.y = 0.1; g.add(dome);
  g.add(glowSprite(COL.g, 2.4));
  targets.push({ type: 'ufo', kind: 'ufo', g, mats, r: 0.75, color: COL.g, vx: side * rand(4, 6), age: 0, alive: true, ph: rand(0, 6) });
}
function removeTarget(t) { scene.remove(t.g); for (const m of t.mats) m.dispose(); for (const a of t.stuck || []) { scene.remove(a); } }
function spawnBalloons() {
  const el = TIME - game.time + game.bonus;
  const dist = rand(8, Math.min(34, 14 + el * 0.35)), az = rand(-1.1, 1.1);
  const base = new V3(Math.sin(az) * dist, rand(0.6, 2.2), -Math.cos(az) * dist);
  const r = Math.random();
  if (r < 0.07 && !targets.some((t) => t.kind === 'gold')) addBalloon(base, 'gold');
  else if (r < 0.25) { for (let i = 0; i < 5; i++) addBalloon(tmp.copy(base).add(tmp2.set(rand(-0.5, 0.5), i * 0.55, rand(-0.5, 0.5)))); }
  else addBalloon(base);
}

// ===== 得点板 =====
const hud = K.makeHud(3.6, 0.7);
hud.mesh.position.set(0, 5.6, -11); hud.mesh.lookAt(0, 1.6, 0);
const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, bonus: 0, shots: 0, hits: 0, far: 0,
  gauge: 0, fever: 0, lockT: 0, spawnT: 0, boardT: 6, ufoT: 18, best: best('archer') };
const mult = () => Math.min(8, 1 + Math.floor(game.combo / 4));
function drawHud() {
  const fv = game.fever > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: 'COMBO', value: `${game.combo}  ×${mult() * (fv ? 2 : 1)}`, color: fv ? CSS.r : CSS.j },
  ], { value: fv ? game.fever / FEVER_T : game.gauge, color: fv ? CSS.r : CSS.c, label: fv ? 'FEVER  3本同時・得点2倍' : 'FEVER' });
}
function readyBoard() {
  K.showBoard('SKY ARCHER', [
    '弓を持つ手の近くで、もう片方の手のトリガーを握って引く',
    '離すと矢が飛ぶ。長く引くほど速く遠くまで届く',
    { t: '弦を引く手のトリガーでスタート（75秒）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.c);
}
function clearAll() { for (const t of targets) removeTarget(t); targets = []; for (const a of arrows) scene.remove(a.m); arrows = []; }
function startGame(stringSide) {
  if (stringSide) bowSide = stringSide === 'left' ? 'right' : 'left';
  clearAll();
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, bonus: 0, shots: 0, hits: 0, far: 0, gauge: 0, fever: 0, spawnT: 0, boardT: 6, ufoT: 18 });
  for (let i = 0; i < 4; i++) spawnBalloons();
  K.hideBoard(); K.sfx.fanfare(); K.hype('GO!', CSS.c, '', 1, 5);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5; draw.on = false;
  const rec = game.score > game.best;
  if (rec) { game.best = game.score; setBest('archer', game.score); }
  K.sfx.over();
  const acc = game.shots ? Math.round(game.hits / game.shots * 100) : 0;
  K.showBoard(rec ? 'NEW RECORD!' : 'TIME UP', [
    { t: game.score.toLocaleString(), size: 90, w: 900, color: CSS.j },
    `命中 ${game.hits}（${game.shots}本中 ${acc}%）　最長 ${game.far.toFixed(1)}m　最大コンボ ${game.maxCombo}`,
    { t: 'トリガーでもう一度', color: CSS.c },
  ], rec ? CSS.j : CSS.c);
  if (rec) K.confetti(K.frontOf(2.4, 0.3), 120);
}

// ===== 射る =====
function fire(dir, power) {
  const spd = 12 + 48 * power;
  const dirs = game.fever > 0 ? [-0.06, 0, 0.06] : [0];
  const side = tmp2.crossVectors(dir, UP).normalize();
  for (const off of dirs) {
    const d = tmp.copy(dir).addScaledVector(side, off).normalize();
    const a = { m: makeArrowMesh(game.fever > 0 ? COL.r : COL.c), pos: new V3().copy(nockP).addScaledVector(dir, 0.7), prev: new V3(), vel: d.clone().multiplyScalar(spd), age: 0, hits: 0, done: false, stuckT: 0, noMiss: off !== 0 };
    a.prev.copy(a.pos); arrows.push(a);
  }
  game.shots++;
  K.sfx.whoosh(0.06 + power * 0.08); K.tone(220 + power * 200, 0.08, 'triangle', 0.12, 0, 0.5);
  K.hand(bowSide).haptic(0.5, 40);
}
function hitTarget(t, a, p, ringK) {
  const dist = Math.hypot(p.x - K.head.x, p.z - K.head.z);
  game.far = Math.max(game.far, dist);
  a.hits++; game.hits++; game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo);
  const fv = game.fever > 0 ? 2 : 1;
  let base = 100 + Math.round(dist) * 5, label = '';
  if (t.kind === 'gold') { base *= 5; game.time += 5; game.bonus += 5; label = 'GOLD!'; }
  if (t.type === 'ufo') { base = 600 + Math.round(dist) * 10; label = 'UFO!'; }
  if (t.type === 'board') { const z = ringK < 0.15 ? 4 : ringK < 0.42 ? 3 : ringK < 0.75 ? 2 : 1; base = (z === 4 ? 1500 : z * 150) + Math.round(dist) * 10; if (z === 4) label = 'BULLSEYE!'; }
  let pts = base * mult() * fv;
  if (a.hits >= 2) pts += 200 * a.hits;
  game.score += pts;
  const sc = 1 + dist * 0.07;
  K.popText(tmp.copy(p).setY(p.y + 0.6), '+' + pts.toLocaleString(), t.kind === 'gold' ? CSS.j : fv > 1 ? CSS.r : '#ffffff', sc);
  K.burst(p, t.color, t.type === 'balloon' ? 30 : 40, 3.5, 0.9, 1 + dist * 0.02);
  K.ring(p, t.color, null, 0.9 + dist * 0.03);
  K.sfx.pop(Math.min(game.combo + 2, 18), 0.2); K.noise(0.07, 0.14, 0, 2500);
  if (t.type === 'balloon') K.tone(1800, 0.04, 'square', 0.05);
  const strH = K.hands.find((h) => h.side !== bowSide); strH?.haptic(0.3, 20);
  if (label) { K.hype(label, t.kind === 'gold' ? CSS.j : t.type === 'ufo' ? CSS.g : CSS.r, t.kind === 'gold' ? '+5秒' : `${dist.toFixed(1)}m`, 1.1, 5); K.sfx.coin(3); }
  else if (a.hits === 3) K.hype('TRIPLE!!', CSS.a, '', 1, 5);
  else if (dist > 28) K.popText(tmp.copy(p).setY(p.y + 1.2), 'LONG SHOT', CSS.c, sc * 0.8);
  if (game.combo % 4 === 0) { K.sfx.up(mult()); if (game.combo % 12 === 0) K.hype(`${game.combo} COMBO!`, pick([CSS.c, CSS.a, CSS.g]), '', 1, 5); }
  if (game.fever <= 0) {
    game.gauge = Math.min(1, game.gauge + (t.type === 'balloon' ? 0.045 : 0.18));
    if (game.gauge >= 1) {
      game.gauge = 0; game.fever = FEVER_T;
      K.sfx.fever(); K.hype('FEVER!!', CSS.r, '矢が 3 本同時に飛ぶ・得点2倍', 1.4, 5); K.confetti(K.frontOf(4, 1), 100);
      for (let i = 0; i < 4; i++) spawnBalloons();
    }
  }
  drawHud();
}

// ===== 自動プレイ／PC =====
const bot = { t: 0, hold: 0, target: null, dir: new V3(0, 0, -1) };
function solveAim(t, out) {
  const spd = 60, start = tmp2.copy(K.head).add(tmp.set(0.1, -0.15, 0));
  const p = new V3().copy(t.g.position);
  for (let it = 0; it < 3; it++) {
    const dx = p.x - start.x, dz = p.z - start.z, d = Math.hypot(dx, dz), h = p.y - start.y;
    const disc = spd ** 4 - G * (G * d * d + 2 * h * spd * spd);
    if (disc < 0) return false;
    const th = Math.atan((spd * spd - Math.sqrt(disc)) / (G * d));
    const T = d / (spd * Math.cos(th));
    out.set(dx / d * Math.cos(th), Math.sin(th), dz / d * Math.cos(th));
    p.copy(t.g.position);
    if (t.type === 'balloon') p.y += t.vy * T;
    if (t.type === 'ufo') p.x += t.vx * T;
  }
  return true;
}
K.deskDrive = (h, dt) => {
  if (game.state !== 'play' && !BOT) return false;
  const dir = BOT ? bot.dir : K.mouseRay().direction;
  const isBow = h.side === bowSide;
  h.dir.copy(dir); h.q.setFromUnitVectors(F, dir);
  const holding = BOT ? bot.hold > 0 : K.mouseDown;
  if (isBow) { h.pos.copy(K.head).add(tmp.set(0.1, -0.15, 0)).addScaledVector(dir, 0.55); h.trigger = false; }
  else {
    // 離したフレームは引いた位置のまま（その長さで矢が飛ぶ）
    if (holding) draw.deskT = (draw.deskT || 0) + dt;
    const pull = Math.min(1, (draw.deskT || 0) / (BOT ? 0.25 : 0.55)) * FULL;
    if (!holding) draw.deskT = 0;
    h.pos.copy(K.head).add(tmp.set(0.1, -0.15, 0)).addScaledVector(dir, 0.55 - pull);
    h.trigger = holding;
  }
  h.rayPos.copy(h.pos);
  return true;
};
function botUpdate(dt) {
  bot.t -= dt;
  if (bot.hold > 0) {
    bot.hold -= dt;
    if (bot.target?.alive && solveAim(bot.target, tmp)) bot.dir.lerp(tmp, 0.5).normalize();
    return;
  }
  if (bot.t > 0) return;
  const live = targets.filter((t) => t.alive && (t.age > 0.5) && t.g.position.distanceTo(K.head) < 40);
  if (!live.length) return;
  bot.target = live.find((t) => t.type !== 'balloon') || pick(live);
  if (solveAim(bot.target, bot.dir)) { bot.dir.x += rand(-0.004, 0.004); bot.dir.y += rand(-0.004, 0.004); bot.dir.normalize(); bot.hold = 0.4; bot.t = 0.7; }
}

// ===== ループ =====
const bowQ = new THREE.Quaternion(), right = new V3(), upv = new V3(), seg = new V3(), cp = new V3(), n = new V3();
function update(dt) {
  const bowH = K.hand(bowSide), strH = K.hands.find((h) => h !== bowH);
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    const h = K.hands.find((x) => x.active && (x.triggerDown || x.squeezeDown));
    if ((h || (BOT && game.lockT < -2)) && game.lockT <= 0) { startGame(h && K.xr ? h.side : 'right'); return; }
  }
  const playing = game.state === 'play';
  if (playing) {
    game.time -= dt;
    if (game.fever > 0) game.fever = Math.max(0, game.fever - dt);
    game.spawnT -= dt; game.boardT -= dt; game.ufoT -= dt;
    const want = 6 + (game.fever > 0 ? 6 : 0);
    if (game.spawnT <= 0 && targets.filter((t) => t.type === 'balloon' && t.alive).length < want) { spawnBalloons(); game.spawnT = game.fever > 0 ? 0.35 : 0.9; }
    if (game.boardT <= 0) { if (!targets.some((t) => t.type === 'board' && t.alive)) addBoard(); game.boardT = rand(7, 11); }
    if (game.ufoT <= 0) { addUfo(); game.ufoT = rand(12, 18); }
    if (BOT) botUpdate(dt);
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) endGame();
  }

  // 弓の向き：引いている間は「弦の手→弓の手」、それ以外は弓の手の向き
  if (draw.on && strH.pos.distanceTo(bowH.pos) > 0.05) aimDir.subVectors(bowH.pos, strH.pos).normalize(); else aimDir.copy(bowH.dir);
  upv.set(0, 1, 0).applyQuaternion(bowH.q);
  if (K.desk || BOT) upv.set(0, 1, 0);
  right.crossVectors(aimDir, upv); if (right.lengthSq() < 1e-4) right.set(1, 0, 0); right.normalize();
  upv.crossVectors(right, aimDir).normalize();
  m4.makeBasis(right, upv, tmp.copy(aimDir).negate()); bowQ.setFromRotationMatrix(m4);
  bow.position.copy(bowH.pos); bow.quaternion.copy(bowQ); bow.visible = bowH.active; bow.scale.setScalar(K.xr ? 1 : 0.4);
  bowGlow.material.color.setHex(game.fever > 0 ? COL.r : COL.c);

  // 引く
  const near = strH.pos.distanceTo(bowH.pos) < NOCK_R;
  if (playing && !draw.on && strH.active && (strH.triggerDown || strH.squeezeDown) && near) { draw.on = true; draw.lastTick = 0; K.tone(500, 0.04, 'square', 0.06); strH.haptic(0.4, 20); }
  if (draw.on) {
    const pull = Math.max(0, strH.pos.distanceTo(bowH.pos));
    draw.amt = clamp(pull / FULL, 0, 1);
    const step = Math.floor(draw.amt * 8);
    if (step > draw.lastTick) { draw.lastTick = step; strH.haptic(0.08 + draw.amt * 0.35, 12); K.tone(300 + step * 60, 0.03, 'sine', 0.03); }
    nockP.copy(strH.pos);
    if (!strH.trigger && !strH.squeeze) {
      draw.on = false;
      if (draw.amt > 0.12 && playing) fire(aimDir, draw.amt); else K.sfx.soft();
      draw.amt = 0;
    }
    if (!playing) draw.on = false;
  }
  // 弦：両端から引いている点まで
  bow.updateMatrixWorld();
  const a0 = tmp.copy(tipT).applyMatrix4(bow.matrixWorld), a1 = tmp2.copy(tipB).applyMatrix4(bow.matrixWorld);
  const mid = draw.on ? nockP : cp.copy(a0).add(a1).multiplyScalar(0.5);
  stringPos.set([a0.x, a0.y, a0.z, mid.x, mid.y, mid.z, a1.x, a1.y, a1.z]); stringGeo.attributes.position.needsUpdate = true;
  string.visible = bowH.active;
  nocked.visible = draw.on;
  if (draw.on) {
    nocked.position.copy(nockP); nocked.quaternion.setFromUnitVectors(F, aimDir);
    const spd = 12 + 48 * draw.amt;
    dots.visible = true;
    for (let i = 0; i < DOTS; i++) {
      const t = 0.03 + i * 0.025;
      cp.copy(nockP).addScaledVector(aimDir, 0.7 + spd * t); cp.y -= 0.5 * G * t * t;
      dots.setMatrixAt(i, m4.makeTranslation(cp.x, cp.y, cp.z));
    }
    dots.instanceMatrix.needsUpdate = true; dots.material.opacity = 0.2 + draw.amt * 0.45;
  } else dots.visible = false;

  // 的
  for (const t of targets) {
    if (!t.alive) continue;
    t.age += dt;
    const s = Math.min(1, t.age / 0.3);
    if (t.type === 'balloon') {
      t.g.position.y += t.vy * dt; t.g.position.x = t.base.x + Math.sin(t.age * 0.9 + t.ph) * t.sway;
      t.g.scale.setScalar(s * (1 + K.beat.pulse * 0.04));
      if (game.fever > 0) t.mats[0].color.setHSL((K.t * 0.5 + t.ph) % 1, 0.9, 0.6);
      if (t.g.position.y > 16) t.alive = false;
    } else if (t.type === 'board') {
      t.g.scale.setScalar(s);
      const fade = clamp((t.life - t.age) / 1, 0, 1); for (const m of t.mats) m.opacity = fade * (m.isLineBasicMaterial ? 0.5 : 1);
      if (t.age > t.life) t.alive = false;
    } else if (t.type === 'ufo') {
      t.g.position.x += t.vx * dt; t.g.position.y += Math.sin(t.age * 3 + t.ph) * 0.6 * dt; t.g.rotation.y += dt * 2;
      if (Math.abs(t.g.position.x) > 32) t.alive = false;
    }
  }
  targets = targets.filter((t) => { if (!t.alive) { removeTarget(t); return false; } return true; });

  // 矢
  for (const a of arrows) {
    a.age += dt;
    if (a.done) { a.stuckT += dt; continue; }
    const sub = 3, h = dt / sub;
    for (let k = 0; k < sub && !a.done; k++) {
      a.prev.copy(a.pos); a.vel.addScaledVector(GV, h); a.pos.addScaledVector(a.vel, h);
      seg.subVectors(a.pos, a.prev); const L2 = seg.lengthSq();
      for (const t of targets) {
        if (!t.alive || t.age < 0.2) continue;
        if (t.type === 'board') {
          n.subVectors(K.head, t.g.position).setY(0).normalize();
          const s0 = tmp.subVectors(a.prev, t.g.position).dot(n), s1 = tmp2.subVectors(a.pos, t.g.position).dot(n);
          if (s0 > 0 && s1 <= 0) {
            cp.copy(a.prev).lerp(a.pos, s0 / (s0 - s1));
            const d = cp.distanceTo(t.g.position);
            if (d < t.r) {
              hitTarget(t, a, cp, d / t.r);
              a.pos.copy(cp); a.done = true; a.m.position.copy(cp); t.stuck.push(a.m); a.owned = true;
              break;
            }
          }
          continue;
        }
        // 線分と球の距離（矢は風船を突き抜ける）
        const u = L2 > 0 ? clamp(tmp.subVectors(t.g.position, a.prev).dot(seg) / L2, 0, 1) : 0;
        cp.copy(a.prev).addScaledVector(seg, u);
        if (cp.distanceTo(t.g.position) < t.r * t.g.scale.x + 0.03) { t.alive = false; hitTarget(t, a, t.g.position.clone(), 0); }
      }
      if (a.pos.y < 0.02) {
        a.pos.y = 0.02; a.done = true;
        if (playing && a.hits === 0 && !a.missCounted && !a.noMiss) { a.missCounted = true; if (game.combo >= 4) K.popText(tmp.copy(a.pos).setY(0.6), 'MISS', '#8a93a8', 1 + a.pos.distanceTo(K.head) * 0.05); game.combo = 0; drawHud(); }
      }
    }
    if (!a.done || a.owned) { a.m.position.copy(a.pos); if (!a.done) a.m.quaternion.setFromUnitVectors(F, tmp.copy(a.vel).normalize()); }
    else a.m.position.copy(a.pos);
    if (!a.done && (a.pos.lengthSq() > 150 * 150)) { a.done = true; if (playing && a.hits === 0 && !a.noMiss) { game.combo = 0; drawHud(); } }
  }
  arrows = arrows.filter((a) => { if (a.done && !a.owned && a.stuckT > 2.5) { scene.remove(a.m); return false; } if (a.owned && a.stuckT > 0.1) return false; return true; });

  K.beat.on = playing;
  K.beat.bpm = game.fever > 0 ? 148 : 116;
  K.beat.level = game.fever > 0 ? 4 : Math.min(3, Math.floor(game.combo / 4));
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(37, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

drawHud();
K.bindOverlay({
  vrNote: '立って遊びます。腕を前後に大きく動かすので、まわりに 1.5m ほど空間をあけてください。',
  onStart: () => { readyBoard(); game.state = 'ready'; game.lockT = 0.3; },
  onEnd: () => { clearAll(); game.state = 'ready'; draw.on = false; K.hideBoard(); },
});
K.start(update);
if (DEBUG) window.__g = { K, game, draw, bot, targets: () => targets, arrows: () => arrows, run: K.run, startGame };
