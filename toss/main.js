// TOSS：手でボールを握って投げ、遠近いろいろな的に当てる。腕の振りの速さと向きがそのまま球になる
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, canvasPlane, FONT } from '../kit/vrkit.js';

const K = createKit({ bg: 0x060a18, fog: [22, 60], deskCam: [0, 1.6, 0], deskLook: [0, 1.75, -8] });
const { scene } = K;
const G = 9.8, BALL_R = 0.06, TIME = 60, FEVER_T = 8, GV = new V3(0, -G, 0);

// ===== 野外 =====
K.gridFloor(90, 0x16264a, 45); K.stars(700, 75);
const lineMat = new THREE.LineBasicMaterial({ color: 0x2e4a86 });
for (const d of [3, 6, 9, 12, 15]) {
  const pts = [];
  for (let a = -0.75; a <= 0.751; a += 0.05) pts.push(new V3(Math.sin(a) * d, 0.01, -Math.cos(a) * d));
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  const lab = canvasPlane(0.9, 0.36, 256, 102);
  lab.ctx.font = `800 70px ${FONT}`; lab.ctx.textAlign = 'center'; lab.ctx.textBaseline = 'middle';
  lab.ctx.fillStyle = '#5a78b8'; lab.ctx.fillText(`${d}m`, 128, 54); lab.tex.needsUpdate = true;
  lab.mesh.rotation.x = -Math.PI / 2; lab.mesh.position.set(0, 0.02, -d + 0.35); lab.mesh.material.fog = true; scene.add(lab.mesh);
}

// ===== 手 =====
for (const h of K.hands) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), new THREE.MeshBasicMaterial({ color: 0x8fa2c8 }));
  h.root.add(m);
}

// ===== 的 =====
const disc = new THREE.CircleGeometry(1, 48), torus = new THREE.TorusGeometry(1, 0.035, 8, 48);
const shadowGeo = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
let targets = [];
function makeTarget(kind, pos) {
  const r = kind === 'small' ? 0.27 : kind === 'gold' ? 0.4 : rand(0.42, 0.6);
  const cA = kind === 'gold' ? COL.j : pick([COL.c, COL.a, COL.r, COL.g]);
  const g = new THREE.Group(); g.position.copy(pos); scene.add(g);
  const face = new THREE.Group(); g.add(face);
  const mats = [];
  const mk = (color) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false }); mats.push(m); return m; };
  [[1, cA], [0.66, 0xf4f6fb], [0.33, cA]].forEach(([k, c], i) => {
    const m = new THREE.Mesh(disc, mk(c)); m.scale.setScalar(r * k); m.position.z = i * 0.006; m.renderOrder = 2 + i; face.add(m);
  });
  const rim = new THREE.Mesh(torus, mk(kind === 'gold' ? 0xffffff : cA)); rim.scale.setScalar(r); face.add(rim);
  if (kind === 'gold') face.add(glowSprite(COL.j, r * 4));
  // 地面までの線と影（奥行きをつかむ手がかり）
  const pole = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(0, 0, 0), new V3(0, -pos.y, 0)]),
    new THREE.LineBasicMaterial({ color: cA, transparent: true, opacity: 0.5 }));
  mats.push(pole.material); g.add(pole);
  const sh = new THREE.Mesh(shadowGeo, mk(cA)); sh.scale.setScalar(r * 0.8); sh.position.y = -pos.y + 0.015; g.add(sh);
  const life = kind === 'gold' ? 6 : rand(10, 14);
  return { g, face, sh, pole, mats, r, kind, color: cA, base: pos.clone(), amp: kind === 'mover' ? rand(1, 2.2) : 0, freq: rand(0.5, 0.8), ph: rand(0, 6), age: 0, life, alive: true };
}
function removeTarget(t) { scene.remove(t.g); for (const m of t.mats) m.dispose(); t.pole.geometry.dispose(); }
const sp = new V3();
function spawnTarget() {
  const el = TIME - game.time + game.bonusTime;
  let kind = 'norm';
  const r = Math.random();
  if (r < 0.08 && !targets.some((t) => t.kind === 'gold')) kind = 'gold';
  else if (el > 15 && r < 0.33) kind = 'mover';
  else if (el > 8 && r < 0.5) kind = 'small';
  for (let tries = 0; tries < 12; tries++) {
    const dist = rand(3.5, Math.min(16, 7 + el * 0.25)), az = rand(-0.6, 0.6);
    sp.set(Math.sin(az) * dist, clamp(rand(0.7, 2.4 + dist * 0.08), 0.7, 4), -Math.cos(az) * dist);
    if (targets.every((t) => t.g.position.distanceTo(sp) > 1.6)) break;
  }
  targets.push(makeTarget(kind, sp));
}

// ===== ボール =====
const ballGeo = new THREE.SphereGeometry(BALL_R, 20, 14);
let balls = [];
function newBall(hand) {
  const m = new THREE.Mesh(ballGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const glow = glowSprite(COL.w, 0.3); m.add(glow); scene.add(m);
  return { m, glow, pos: m.position, prev: new V3(), vel: new V3(), held: hand, age: 0, hits: 0, landed: false };
}
function removeBall(b) { scene.remove(b.m); b.m.material.dispose(); b.glow.material.dispose(); }
const tv = new V3(), tp = new V3(), ideal = new V3();
// 投げた向きの近くに的があれば、球筋を少しだけそちらへ寄せる
function assist(b) {
  const sp = b.vel.length(); if (sp < 2) return;
  let bestT = null, bestA = 0.26;
  for (const t of targets) {
    if (!t.alive || t.age < 0.2) continue;
    tv.subVectors(t.g.position, b.pos);
    const hd = Math.hypot(tv.x, tv.z), hv = Math.hypot(b.vel.x, b.vel.z);
    if (hv < 0.5) continue;
    const a = Math.acos(clamp((tv.x * b.vel.x + tv.z * b.vel.z) / (hd * hv), -1, 1));
    if (a < bestA) { bestA = a; bestT = t; }
  }
  if (!bestT) return;
  const hd = Math.hypot(bestT.g.position.x - b.pos.x, bestT.g.position.z - b.pos.z);
  const T = clamp(hd / Math.hypot(b.vel.x, b.vel.z), 0.2, 2.5);
  targetAt(bestT, T, tp);
  ideal.subVectors(tp, b.pos).divideScalar(T); ideal.y += 0.5 * G * T;
  b.vel.lerp(ideal, 0.45);
}
function targetAt(t, dtAhead, out) {
  out.copy(t.base);
  if (t.amp) out.x += Math.sin((t.age + dtAhead) * t.freq * Math.PI * 2 + t.ph) * t.amp;
  return out;
}
function release(b, h) {
  b.held = null;
  if (K.desk && !K.xr) b.vel.copy(h.dir).multiplyScalar(13).add(tv.set(0, 2.8, 0));
  else b.vel.copy(h.vel).multiplyScalar(1.3);
  if (b.vel.length() > 2) { assist(b); game.throws++; K.sfx.whoosh(0.06 + Math.min(0.1, b.vel.length() * 0.006)); h.haptic?.(0.3, 25); }
  else b.vel.set(0, 0, 0);
}

// ===== 得点板 =====
const hud = K.makeHud(3.6, 0.7);
hud.mesh.position.set(0, 3.9, -8); hud.mesh.lookAt(0, 1.6, 0);

const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, bonusTime: 0, hits: 0, throws: 0, longest: 0,
  gauge: 0, feverT: 0, lockT: 0, botT: 0, best: best('toss') };
const mult = () => Math.min(6, 1 + Math.floor(game.combo / 3));
function drawHud() {
  const fever = game.feverT > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: 'COMBO', value: `${game.combo}  ×${mult() * (fever ? 2 : 1)}`, color: fever ? CSS.r : CSS.j },
  ], { value: fever ? game.feverT / FEVER_T : game.gauge, color: fever ? CSS.r : CSS.j, label: fever ? 'FEVER ×2' : 'FEVER' });
}
function readyBoard() {
  K.showBoard('TOSS', [
    'トリガー（またはグリップ）で球を握り、離して投げる',
    '遠い的・真ん中・小さい的・動く的ほど高得点',
    { t: 'トリガーでスタート（60秒）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.c);
}
function startGame() {
  for (const t of targets) removeTarget(t); for (const b of balls) removeBall(b);
  targets = []; balls = []; for (const h of K.hands) h.ball = null;
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, bonusTime: 0, hits: 0, throws: 0, longest: 0, gauge: 0, feverT: 0, botT: 0.8 });
  K.hideBoard(); K.sfx.fanfare(); K.hype('GO!', CSS.c);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5;
  for (const h of K.hands) if (h.ball) { removeBall(h.ball); balls = balls.filter((b) => b !== h.ball); h.ball = null; }
  const rec = game.score > game.best;
  if (rec) { game.best = game.score; setBest('toss', game.score); }
  K.sfx.over();
  const acc = game.throws ? Math.round(game.hits / game.throws * 100) : 0;
  K.showBoard(rec ? 'NEW RECORD!' : 'TIME UP', [
    { t: game.score.toLocaleString(), size: 90, w: 900, color: CSS.j },
    `命中 ${game.hits} / ${game.throws}（${acc}%）　最長 ${game.longest.toFixed(1)}m　最大コンボ ${game.maxCombo}`,
    { t: 'トリガーでもう一度', color: CSS.c },
  ], rec ? CSS.j : CSS.c);
  if (rec) K.confetti(K.frontOf(2.4, 0.3), 120);
}

const hitP = new V3();
function hitTarget(t, ring, b) {
  t.alive = false; b.hits++;
  game.hits++; game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo);
  const dist = Math.hypot(t.g.position.x - K.head.x, t.g.position.z - K.head.z);
  game.longest = Math.max(game.longest, dist);
  const zone = ring < 0.33 ? 3 : ring < 0.66 ? 2 : 1;
  const kindM = t.kind === 'small' ? 2 : t.kind === 'gold' ? 3 : t.kind === 'mover' ? 1.5 : 1;
  const fever = game.feverT > 0 ? 2 : 1;
  let pts = Math.round((40 + dist * 12) / 10) * 10 * zone * kindM * mult() * fever;
  if (b.hits >= 2) pts += 500 * b.hits;
  game.score += pts;
  const pos = t.g.position;
  K.popText(hitP.copy(pos).setY(pos.y + t.r + 0.2), '+' + pts.toLocaleString(), fever > 1 ? CSS.r : CSS.j, 1 + dist * 0.08);
  K.burst(pos, t.color, 30 + zone * 10, 3 + zone); K.ring(pos, t.color, null, t.r * 2.5);
  K.sfx.pop(Math.min(game.combo + 2, 16), 0.2); K.noise(0.08, 0.1, 0, 1800);
  if (zone === 3) { K.tone(1568, 0.25, 'triangle', 0.1, 0.06); K.tone(2093, 0.3, 'triangle', 0.08, 0.12); }
  for (const h of K.hands) if (h.lastThrow === b) h.haptic(0.6, 50);
  if (b.hits >= 2) K.hype(b.hits >= 3 ? 'TRIPLE!!!' : 'DOUBLE!!', CSS.r, `+${500 * b.hits}`);
  else if (t.kind === 'gold') { game.time += 5; game.bonusTime += 5; K.hype('GOLD!', CSS.j, '+5秒'); K.sfx.coin(4); K.confetti(pos, 60); }
  else if (dist > 11 && zone >= 2) K.hype('LONG SHOT!', CSS.c, `${dist.toFixed(1)}m`);
  else if (zone === 3) K.popText(hitP.copy(pos).setY(pos.y - t.r - 0.15), 'BULLSEYE', CSS.w, 1 + dist * 0.06);
  if (game.combo % 5 === 0) { K.sfx.up(mult()); if (game.combo % 10 === 0) K.hype(`${game.combo} COMBO!`, pick([CSS.c, CSS.a, CSS.g])); }
  if (game.feverT <= 0) {
    game.gauge = Math.min(1, game.gauge + (zone === 3 ? 0.2 : 0.12));
    if (game.gauge >= 1) {
      game.feverT = FEVER_T; game.gauge = 0;
      K.sfx.fever(); K.hype('FEVER!!', CSS.r, '8秒間 得点2倍・的が増える'); K.confetti(K.frontOf(3, 0.6), 100);
      for (let i = 0; i < 3; i++) spawnTarget();
    }
  }
  drawHud();
}

// ===== 自動プレイ =====
function botThrow() {
  const live = targets.filter((t) => t.alive && t.age > 0.3);
  if (!live.length) return;
  const t = pick(live);
  const b = newBall(null); b.pos.set(K.head.x + 0.25, K.head.y - 0.25, K.head.z - 0.3);
  const hd = Math.hypot(t.g.position.x - b.pos.x, t.g.position.z - b.pos.z);
  const T = clamp(hd / 13, 0.3, 1.4);
  targetAt(t, T, tp); tp.x += rand(-0.15, 0.15); tp.y += rand(-0.15, 0.15);
  b.vel.subVectors(tp, b.pos).divideScalar(T); b.vel.y += 0.5 * G * T;
  b.prev.copy(b.pos); balls.push(b); game.throws++;
}

// ===== ループ =====
const n = new V3(), d0 = new V3(), d1 = new V3();
function update(dt) {
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    if ((K.anyTriggerDown || (BOT && game.lockT < -2)) && game.lockT <= 0) { startGame(); return; }
  }
  const playing = game.state === 'play';
  if (playing) {
    game.time -= dt;
    if (game.feverT > 0) game.feverT = Math.max(0, game.feverT - dt);
    const want = Math.min(7, 4 + Math.floor((TIME - game.time + game.bonusTime) / 20)) + (game.feverT > 0 ? 3 : 0);
    if (targets.filter((t) => t.alive).length < want) spawnTarget();
    if (BOT) { game.botT -= dt; if (game.botT <= 0) { game.botT = 0.55; botThrow(); } }
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) endGame();
  }

  // 握る・投げる
  for (const h of K.hands) {
    if (!h.active) continue;
    if (playing && !h.ball && (h.triggerDown || h.squeezeDown)) { h.ball = newBall(h); balls.push(h.ball); K.tone(660, 0.05, 'sine', 0.06); }
    if (h.ball) {
      h.ball.pos.copy(h.pos); h.ball.prev.copy(h.pos);
      if (!h.trigger && !h.squeeze) { release(h.ball, h); h.lastThrow = h.ball; h.ball = null; }
    }
  }

  // 的
  const fever = game.feverT > 0;
  for (const t of targets) {
    t.age += dt;
    if (t.alive) {
      targetAt(t, 0, t.g.position);
      t.sh.position.y = -t.g.position.y + 0.015;
      t.face.lookAt(K.head);
      const s = Math.min(1, t.age / 0.3); t.face.scale.setScalar(s < 1 ? s * (1.25 - 0.25 * s) : 1 + K.beat.pulse * 0.04);
      const fade = clamp((t.life - t.age) / 0.8, 0, 1);
      for (const m of t.mats) m.opacity = fade * (m.isLineBasicMaterial ? 0.5 : m === t.mats[t.mats.length - 1] ? 0.35 : 1);
      if (fever) t.mats[0].color.setHSL((K.t * 0.6 + t.ph) % 1, 0.9, 0.6);
      if (t.age > t.life) t.alive = false;
    }
  }
  targets = targets.filter((t) => { if (!t.alive) { removeTarget(t); return false; } return true; });

  // ボール
  for (const b of balls) {
    if (b.held) continue;
    b.age += dt;
    const sub = 3, h = dt / sub;
    for (let s = 0; s < sub; s++) {
      b.prev.copy(b.pos);
      b.vel.addScaledVector(GV, h); b.pos.addScaledVector(b.vel, h);
      if (playing) for (const t of targets) {
        if (!t.alive || t.age < 0.15) continue;
        n.subVectors(K.head, t.g.position).normalize();
        const s0 = d0.subVectors(b.prev, t.g.position).dot(n), s1 = d1.subVectors(b.pos, t.g.position).dot(n);
        if (s0 > 0 && s1 <= 0) {
          const k = s0 / (s0 - s1);
          hitP.copy(b.prev).lerp(b.pos, k);
          const d = hitP.distanceTo(t.g.position);
          if (d < t.r + BALL_R * 0.5) hitTarget(t, d / t.r, b);
        }
      }
      if (b.pos.y < BALL_R && b.vel.y < 0) {
        b.pos.y = BALL_R; b.vel.y *= -0.45; b.vel.x *= 0.7; b.vel.z *= 0.7;
        if (!b.landed) {
          b.landed = true; K.tone(140, 0.08, 'sine', 0.12, 0, 0.6);
          if (playing && b.hits === 0 && b.vel.length() > 0.5) { if (game.combo >= 3) K.popText(hitP.copy(b.pos).setY(0.4), 'MISS', '#8a93a8', 0.8); game.combo = 0; drawHud(); }
        }
      }
    }
    b.glow.material.opacity = clamp(1 - b.age / 4, 0, 1);
  }
  balls = balls.filter((b) => { if (!b.held && (b.age > 4.5 || b.pos.lengthSq() > 900)) { removeBall(b); return false; } return true; });

  K.beat.on = playing;
  K.beat.bpm = fever ? 150 : 118;
  K.beat.level = fever ? 4 : Math.min(3, Math.floor(game.combo / 3));
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

drawHud();
K.bindOverlay({
  vrNote: '立って遊びます。腕を大きく振るので、まわりに 1.5m ほど空間をあけ、ストラップを手首に付けてください。',
  onStart: () => { readyBoard(); game.state = 'ready'; game.lockT = 0.3; },
  onEnd: () => { for (const t of targets) removeTarget(t); for (const b of balls) removeBall(b); targets = []; balls = []; for (const h of K.hands) h.ball = null; game.state = 'ready'; K.hideBoard(); },
});
K.start(update);
if (DEBUG) window.__g = { K, game, targets: () => targets, balls: () => balls, startGame, run: K.run };
