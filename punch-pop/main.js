// PUNCH POP：拍に合わせて飛んでくる玉を、色の合う手で殴って割る。こぶしの速さが判定に入る
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite } from '../kit/vrkit.js';

const K = createKit({ bg: 0x0b0418, fog: [8, 26], deskCam: [0, 1.6, 0], deskLook: [0, 1.35, -4] });
const { scene, camera } = K;
const TIME = 80, TRAVEL_D = 7, FEVER_T = 8, MIN_SPEED = 1.0, POWER = 3.2, FIST_R = 0.07;
const UP = new V3(0, 1, 0);

// 立ち位置と向き（スタート時に測る）
const C = new V3(0, 0, 0), F = new V3(0, 0, -1), R = new V3(1, 0, 0);
let H = 1.6;

// ===== ステージ =====
K.gridFloor(40, 0x2b1450, 40);
const tunnel = new THREE.Group(); scene.add(tunnel);
const tunnelMats = [];
for (let i = 0; i < 7; i++) {
  const m = new THREE.MeshBasicMaterial({ color: 0x5a2aa0, transparent: true, opacity: 0.7, fog: true });
  const r = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.025, 8, 64), m);
  r.position.set(0, 1.4, -2.5 - i * 2.2); tunnel.add(r); tunnelMats.push(m);
}

// ===== グローブ =====
for (const h of K.hands) {
  h.gloveMat = new THREE.MeshBasicMaterial({ color: COL.a });
  h.root.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 18, 14), h.gloveMat));
  h.glow = glowSprite(COL.a, 0.25); h.root.add(h.glow);
  h.jab = null; h.idle = new V3();
}
const handKey = (h) => (h.side === 'left' ? 'c' : 'a');
function colorGloves() { for (const h of K.hands) { const c = COL[handKey(h)]; h.gloveMat.color.setHex(c); h.glow.material.color.setHex(c); } }
colorGloves(); K.onHandSide = colorGloves;

// ===== 玉 =====
const ballGeo = new THREE.SphereGeometry(1, 24, 16), spikeGeo = new THREE.OctahedronGeometry(1, 0);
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
  const mat = new THREE.MeshBasicMaterial({ color: k.color, transparent: true, opacity: kind === 'bomb' ? 1 : 0.85 });
  const body = new THREE.Mesh(kind === 'bomb' ? spikeGeo : ballGeo, mat); body.scale.setScalar(r); g.add(body);
  if (kind !== 'bomb') { const hl = new THREE.Mesh(ballGeo, new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.scale.setScalar(r * 0.22); hl.position.set(-r * 0.4, r * 0.45, r * 0.6); g.add(hl); }
  const glow = glowSprite(k.color, r * 3.5); g.add(glow);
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
  b.g.children[1]?.material?.dispose?.();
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
  tunnel.position.copy(C); tunnel.quaternion.setFromUnitVectors(new V3(0, 0, -1), F);
  hud.mesh.position.copy(C).addScaledVector(F, 4).setY(H + 1.3); hud.mesh.lookAt(C.x, H, C.z);
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, pops: 0, misses: 0, powers: 0, justs: 0, gauge: 0, feverT: 0, count: 0, lastX: 0 });
  K.hideBoard(); K.sfx.fanfare(); K.hype('FIGHT!', CSS.a);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5;
  for (const b of bubbles) removeBubble(b); bubbles = [];
  const rec = game.score > game.best;
  if (rec) { game.best = game.score; setBest('punch-pop', game.score); }
  K.sfx.over();
  K.showBoard(rec ? 'NEW RECORD!' : 'TIME UP', [
    { t: game.score.toLocaleString(), size: 90, w: 900, color: CSS.j },
    `割った ${game.pops}　POWER ${game.powers}　JUST ${game.justs}　ミス ${game.misses}`,
    `最大コンボ ${game.maxCombo}`,
    { t: 'トリガーでもう一度', color: CSS.a },
  ], rec ? CSS.j : CSS.a);
  if (rec) K.confetti(K.frontOf(2.4, 0.3), 120);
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
    K.tone(160 + (3 - b.hp) * 60, 0.15, 'square', 0.15); K.noise(0.08, 0.15, 0, 800);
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
  K.sfx.pop(Math.min(game.combo, 18), 0.2); K.noise(0.06, power ? 0.22 : 0.12, 0, power ? 900 : 2500);
  if (power) K.tone(90, 0.18, 'sine', 0.3, 0, 0.5);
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
  for (const b of bubbles) if (b.kind === 'c' || b.kind === 'a') { b.kind = 'w'; b.mat.color.setHex(COL.w); b.ringMat.color.setHex(COL.w); b.glow.material.color.setHex(COL.w); }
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
    b.g.rotation.y += dt * 2;
    b.g.scale.setScalar(1 + K.beat.pulse * 0.08);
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
K.start(update);
if (DEBUG) window.__g = { K, game, bubbles: () => bubbles, startGame, run: K.run };
