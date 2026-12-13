// ECHO HUNT：暗闇のどこか（後ろや頭上も）で鳴く光の虫を、立体音響を頼りに探してライトで捕まえる
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite } from '../kit/vrkit.js';

const K = createKit({ bg: 0x020308, fog: [5, 17], deskCam: [0, 1.6, 0], deskLook: [0, 1.6, -3] });
const { scene, camera } = K;
const TIME = 90, BEAM = 0.17, RANGE = 10, CAPTURE = 0.5, FEVER_T = 8;

// ===== 闇 =====
const floor = K.gridFloor(30, 0x101a33, 30); floor.material.opacity = 0.5;
K.stars(500, 40, 0x56628e);
const zone = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.0, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x24345e }));
zone.position.y = 0.01; scene.add(zone);

// ===== ライト（両手） =====
const L = 9;
const coneGeo = new THREE.ConeGeometry(Math.tan(BEAM) * L, L, 28, 1, true).translate(0, -L / 2, 0).rotateX(Math.PI / 2);
const FWD = new V3(0, 0, -1);
{ // 手元が明るく、先へ行くほど消える光
  const pos = coneGeo.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const k = (1 - Math.min(1, -pos.getZ(i) / L)) ** 1.6; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; }
  coneGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}
for (const h of K.hands) {
  h.beam = new THREE.Group(); scene.add(h.beam);
  h.beamMat = new THREE.MeshBasicMaterial({ color: 0xfff2c8, vertexColors: true, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  h.beam.add(new THREE.Mesh(coneGeo, h.beamMat), glowSprite(0xfff2c8, 0.18));
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.14, 12).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x39425c }));
  body.position.z = 0.07; h.beam.add(body);
}

// ===== 虫 =====
const KINDS = {
  norm: { color: 0x5dffc8, css: '#5dffc8', f: [1500, 2100], period: 0.75, pts: 100 },
  swift: { color: COL.r, css: CSS.r, f: [2300, 2700], period: 0.55, pts: 200 },
  gold: { color: COL.j, css: CSS.j, f: [1800, 1800], period: 0.4, pts: 300 },
  bomb: { color: COL.bad, css: CSS.bad, f: [90, 90], period: 0.65, pts: 0 },
};
const coreGeo = new THREE.IcosahedronGeometry(0.085, 1), dotGeo = new THREE.SphereGeometry(0.014, 6, 4);
const spikeGeo = new THREE.OctahedronGeometry(0.16, 0);
let bugs = [];
const tv = new V3(), up = new V3(0, 1, 0);
function spawnBug(kind) {
  const k = KINDS[kind];
  const off = kind === 'bomb' ? rand(-1.2, 1.2) : Math.random() < 0.65 ? rand(1.2, Math.PI) * pick([-1, 1]) : rand(-1.0, 1.0);
  const dir = tv.copy(K.flatFwd).applyAxisAngle(up, off);
  const el = rand(-0.15, 0.7), dist = rand(3, 5.5);
  const pos = K.head.clone().addScaledVector(dir, dist * Math.cos(el)); pos.y = clamp(K.head.y + dist * Math.sin(el), 0.5, 4);
  const g = new THREE.Group(); g.position.copy(pos); scene.add(g);
  const mat = new THREE.MeshBasicMaterial({ color: k.color, transparent: true, opacity: 0.05 });
  const core = new THREE.Mesh(kind === 'bomb' ? spikeGeo : coreGeo, mat); g.add(core);
  const halo = glowSprite(k.color, 0.9); halo.material.opacity = 0.04; g.add(halo);
  const lock = new THREE.Group(); g.add(lock);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i < 12; i++) { const d = new THREE.Mesh(dotGeo, dotMat); const a = i / 12 * Math.PI * 2; d.position.set(Math.sin(a) * 0.24, Math.cos(a) * 0.24, 0); d.visible = false; lock.add(d); }
  const panner = K.panner();
  const el2 = TIME - game.time + game.bonus;
  bugs.push({
    g, core, halo, mat, dotMat, lock, panner, kind, k, base: pos.clone(), ph: rand(0, 6), age: 0, vis: 0.05, lockT: 0,
    life: kind === 'bomb' ? 9 : kind === 'gold' ? 6 : Math.max(5.5, 9 - el2 * 0.04), chirpT: rand(0, 0.5), f: rand(k.f[0], k.f[1]),
    behind: Math.abs(off) > 1.9, orbit: kind === 'swift' ? pick([-1, 1]) * rand(0.3, 0.45) : 0, alive: true,
  });
}
function removeBug(b) {
  scene.remove(b.g); b.mat.dispose(); b.halo.material.dispose(); b.dotMat.dispose();
  if (b.panner) setTimeout(() => b.panner.disconnect(), 900);
}
function chirp(b, lit) {
  if (b.kind === 'bomb') { K.tone(90, 0.3, 'sawtooth', 0.16, 0, 0, b.panner); K.tone(93, 0.3, 'square', 0.06, 0, 0, b.panner); return; }
  const v = 0.32;
  K.tone(b.f, 0.05, 'sine', v, 0, 0, b.panner); K.tone(b.f * 1.5, 0.05, 'sine', v * 0.8, 0.07, 0, b.panner);
  if (b.kind === 'gold') K.tone(b.f * 2, 0.08, 'triangle', v * 0.6, 0.14, 0, b.panner);
  if (lit) K.tone(b.f * 2, 0.04, 'square', 0.05, 0.12, 0, b.panner);
}

// ===== 得点板（頭の向きにゆっくりついてくる、足元寄りの板） =====
const hud = K.makeHud(1.6, 0.36);
let hudYaw = 0;
function placeHud(dt) {
  const yaw = Math.atan2(-K.flatFwd.x, -K.flatFwd.z);
  let d = yaw - hudYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
  if (Math.abs(d) > 0.6) hudYaw += d * Math.min(1, dt * 3);
  hud.mesh.position.set(K.head.x - Math.sin(hudYaw) * 1.8, K.head.y - 0.75, K.head.z - Math.cos(hudYaw) * 1.8);
  hud.mesh.lookAt(K.head);
}

const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, bonus: 0, caught: 0, escaped: 0, behinds: 0,
  gauge: 0, feverT: 0, lockT: 0, best: best('echo-hunt') };
const mult = () => Math.min(6, 1 + Math.floor(game.combo / 3));
function drawHud() {
  const fever = game.feverT > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: 'COMBO', value: `${game.combo} ×${mult() * (fever ? 2 : 1)}`, color: fever ? CSS.r : CSS.j },
  ], { value: fever ? game.feverT / FEVER_T : game.gauge, color: fever ? CSS.r : CSS.j, label: fever ? 'FEVER ×2' : 'FEVER' });
}
function readyBoard() {
  K.showBoard('ECHO HUNT', [
    'まわりのどこかで、光の虫が鳴いている',
    '音のする方へ振り向き、ライトを当て続けると捕まえる',
    { t: '赤いトゲの虫（ブーンと鳴る）は照らさない', color: CSS.bad },
    { t: 'トリガーでスタート（90秒）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 36 },
  ], '#5dffc8');
}
function startGame() {
  for (const b of bugs) removeBug(b); bugs = [];
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, bonus: 0, caught: 0, escaped: 0, behinds: 0, gauge: 0, feverT: 0 });
  K.hideBoard(); K.sfx.fanfare(); K.hype('LISTEN...', '#5dffc8', '音のする方を探す', 1.6);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5;
  for (const b of bugs) removeBug(b); bugs = [];
  const rec = game.score > game.best;
  if (rec) { game.best = game.score; setBest('echo-hunt', game.score); }
  K.sfx.over();
  K.showBoard(rec ? 'NEW RECORD!' : 'TIME UP', [
    { t: game.score.toLocaleString(), size: 90, w: 900, color: CSS.j },
    `捕まえた ${game.caught}　後ろから ${game.behinds}　逃げられた ${game.escaped}`,
    `最大コンボ ${game.maxCombo}`,
    { t: 'トリガーでもう一度', color: '#5dffc8' },
  ], rec ? CSS.j : '#5dffc8');
  if (rec) K.confetti(K.frontOf(2.4, 0.3), 120);
}

const pp = new V3();
function capture(b, hand) {
  b.alive = false;
  const pos = b.g.position;
  if (b.kind === 'bomb') {
    game.score = Math.max(0, game.score - 300); game.combo = 0; game.gauge = 0;
    K.burst(pos, COL.bad, 50, 4); K.ring(pos, COL.bad, null, 1.4); K.sfx.bad();
    K.popText(pp.copy(pos).setY(pos.y + 0.3), '-300', CSS.bad, 1.4); K.hype('BOMB!', CSS.bad, 'コンボが切れた');
    for (const h of K.hands) h.haptic(1, 300);
    drawHud(); return;
  }
  game.caught++; game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo);
  const fever = game.feverT > 0 ? 2 : 1;
  const quick = Math.max(0, Math.round((1 - b.age / b.life) * 20)) * 10;
  let pts = (b.k.pts + quick + (b.behind ? 200 : 0)) * mult() * fever;
  game.score += pts;
  K.popText(pp.copy(pos).setY(pos.y + 0.3), '+' + pts.toLocaleString(), fever > 1 ? CSS.r : b.k.css, 1.2);
  K.burst(pos, b.k.color, 40, 3); K.ring(pos, b.k.color, null, 1.1);
  K.sfx.pop(Math.min(game.combo + 3, 16), 0.2); K.tone(b.f, 0.18, 'triangle', 0.12, 0.05);
  hand?.haptic(0.7, 60);
  if (b.behind) { game.behinds++; K.popText(pp.copy(pos).setY(pos.y - 0.25), 'BEHIND!', CSS.c, 1.1); }
  if (b.kind === 'gold') { game.time += 5; game.bonus += 5; K.hype('GOLD!', CSS.j, '+5秒'); K.sfx.coin(4); K.confetti(pos, 60); }
  if (game.combo % 5 === 0) { K.sfx.up(mult()); K.hype(`${game.combo} COMBO!`, pick([CSS.c, CSS.a, '#5dffc8'])); }
  if (game.feverT <= 0) {
    game.gauge = Math.min(1, game.gauge + 0.15);
    if (game.gauge >= 1) {
      game.feverT = FEVER_T; game.gauge = 0;
      K.sfx.fever(); K.hype('FEVER!!', CSS.r, '虫が見える・ライトが太くなる'); K.confetti(K.frontOf(2.6, 0.5), 100);
    }
  }
  drawHud();
}

// ===== PC 操作と自動プレイ =====
let deskYaw = 0;
function botTarget() {
  let best = null, ba = 9;
  for (const b of bugs) {
    if (!b.alive || b.kind === 'bomb') continue;
    const yaw = Math.atan2(-(b.g.position.x - K.head.x), -(b.g.position.z - K.head.z));
    const a = Math.abs(Math.atan2(Math.sin(yaw - deskYaw), Math.cos(yaw - deskYaw)));
    if (a < ba) { ba = a; best = b; }
  }
  return best;
}
function deskLook(dt) {
  if (BOT) {
    const b = botTarget();
    if (b) {
      const yaw = Math.atan2(-(b.g.position.x - K.head.x), -(b.g.position.z - K.head.z));
      const d = Math.atan2(Math.sin(yaw - deskYaw), Math.cos(yaw - deskYaw));
      deskYaw += clamp(d, -2.2 * dt, 2.2 * dt);
    }
  } else {
    let r = 0;
    if (K.keys.has('KeyA') || K.keys.has('ArrowLeft')) r += 1.8;
    if (K.keys.has('KeyD') || K.keys.has('ArrowRight')) r -= 1.8;
    if (Math.abs(K.mouse.x) > 0.8) r -= Math.sign(K.mouse.x) * (Math.abs(K.mouse.x) - 0.8) / 0.2 * 2;
    deskYaw += r * dt;
  }
  camera.position.copy(K.deskPos); camera.rotation.set(0, deskYaw, 0, 'YXZ');
}
K.deskDrive = BOT ? (h) => {
  h.pos.set(h.side === 'left' ? -0.2 : 0.2, -0.3, -0.4); camera.localToWorld(h.pos); h.rayPos.copy(h.pos);
  h.dir.copy(K.headFwd);
  const b = botTarget();
  if (h.side === 'right' && b) {
    tv.subVectors(b.g.position, h.pos).normalize();
    if (tv.dot(K.headFwd) > 0.6) h.dir.copy(tv);
  }
  h.q.setFromUnitVectors(FWD, h.dir); h.trigger = false;
  return true;
} : null;

// ===== ループ =====
const v = new V3();
function update(dt) {
  if (K.desk && !K.xr) deskLook(dt);
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    if ((K.anyTriggerDown || (BOT && game.lockT < -2)) && game.lockT <= 0) startGame();
  }
  const playing = game.state === 'play', fever = game.feverT > 0;
  const beam = BEAM * (fever ? 1.6 : 1);
  for (const h of K.hands) {
    h.beam.visible = h.active;
    if (!h.active) continue;
    h.beam.position.copy(h.rayPos); h.beam.quaternion.setFromUnitVectors(FWD, h.dir);
    h.beam.children[0].scale.set(fever ? 1.6 : 1, fever ? 1.6 : 1, 1);
    h.beamMat.opacity = 0.1 + (h.lit ? 0.08 : 0);
    h.lit = false;
  }

  if (playing) {
    game.time -= dt;
    if (fever) game.feverT = Math.max(0, game.feverT - dt);
    const el = TIME - game.time + game.bonus;
    const want = Math.min(4, 1 + Math.floor(el / 18)) + (fever ? 2 : 0);
    const alive = bugs.filter((b) => b.alive && b.kind !== 'bomb').length;
    if (alive < want) spawnBug(Math.random() < 0.07 && !bugs.some((b) => b.kind === 'gold') ? 'gold' : el > 20 && Math.random() < 0.3 ? 'swift' : 'norm');
    const bombs = el > 30 ? (el > 60 ? 2 : 1) : 0;
    if (bugs.filter((b) => b.alive && b.kind === 'bomb').length < bombs) spawnBug('bomb');
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) endGame();
  }

  for (const b of bugs) {
    if (!b.alive) continue;
    b.age += dt;
    // 動き
    if (b.orbit) {
      v.subVectors(b.base, K.head); v.applyAxisAngle(up, b.orbit * dt); b.base.copy(K.head).add(v);
    }
    b.g.position.copy(b.base);
    b.g.position.x += Math.sin(b.age * 1.3 + b.ph) * 0.18; b.g.position.y += Math.sin(b.age * 1.9 + b.ph) * 0.12;
    if (b.kind === 'gold') b.g.position.x += Math.sin(b.age * 4) * 0.3;
    K.setPannerPos(b.panner, b.g.position);
    // ライトに入っているか
    let litBy = null;
    for (const h of K.hands) {
      if (!h.active) continue;
      v.subVectors(b.g.position, h.rayPos);
      const d = v.length();
      if (d > RANGE) continue;
      const a = Math.acos(clamp(v.dot(h.dir) / d, -1, 1));
      if (a < beam + 0.06 / d) { litBy = h; h.lit = true; break; }
    }
    // 見え方：照らすとはっきり見える。時間がたつと少しずつ光る
    const hint = fever ? 0.55 : b.age > 5 ? 0.22 : b.age > 3 ? 0.1 : 0.04;
    b.vis = lerp(b.vis, litBy ? 1 : hint, 1 - Math.exp(-dt * 10));
    b.mat.opacity = b.vis; b.halo.material.opacity = b.vis * 0.85;
    b.core.rotation.y += dt * 2; b.core.scale.setScalar(1 + (litBy ? 0.25 + Math.sin(b.age * 20) * 0.1 : 0));
    b.halo.scale.setScalar(0.9 + (litBy ? 0.5 : 0) + K.beat.pulse * 0.1);
    // 捕まえる
    if (playing) {
      b.lockT = litBy ? b.lockT + dt : Math.max(0, b.lockT - dt * 1.5);
      const need = b.kind === 'bomb' ? 0.6 : CAPTURE;
      const n = Math.floor(b.lockT / need * 12);
      b.lock.children.forEach((d, i) => { d.visible = i < n; });
      b.dotMat.color.setHex(b.kind === 'bomb' ? COL.bad : 0xffffff);
      b.lock.lookAt(K.head);
      if (litBy && n > (b.lastN || 0)) { K.tone(600 + n * 60, 0.03, 'square', 0.04); b.lastN = n; }
      if (!litBy) b.lastN = n;
      if (b.lockT >= need) { capture(b, litBy); continue; }
    }
    // 鳴く（照らされていると速く鳴く）
    b.chirpT -= dt;
    if (b.chirpT <= 0) { b.chirpT = litBy ? 0.22 : b.k.period; chirp(b, !!litBy); }
    // 時間切れで逃げる
    if (b.age > b.life) {
      b.alive = false;
      if (b.kind !== 'bomb' && playing) {
        game.escaped++; if (game.combo >= 2) K.popText(pp.copy(b.g.position).setY(b.g.position.y + 0.3), 'にげた', '#8a93a8', 0.9);
        game.combo = 0; K.tone(b.f, 0.4, 'sine', 0.15, 0, 0.4, b.panner); drawHud();
      }
    }
  }
  bugs = bugs.filter((b) => { if (!b.alive) { removeBug(b); return false; } return true; });

  placeHud(dt);
  K.beat.on = playing && fever; K.beat.bpm = 140;   // 虫の声を聞き取りやすいよう、BGM は FEVER 中だけ
  K.beat.level = fever ? 3 : Math.min(1, Math.floor(game.combo / 4));
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

drawHud();
K.bindOverlay({
  vrNote: '立って、その場でぐるっと振り向ける空間をあけてください。ヘッドホンだと音の方向が分かりやすくなります。',
  onStart: () => { readyBoard(); game.state = 'ready'; game.lockT = 0.3; },
  onEnd: () => { for (const b of bugs) removeBug(b); bugs = []; game.state = 'ready'; K.hideBoard(); },
});
K.start(update);
if (DEBUG) window.__g = { K, game, bugs: () => bugs, startGame, run: K.run };
