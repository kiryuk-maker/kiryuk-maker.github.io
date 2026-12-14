// HOME RUN：手に持ったバットで投球を打ち返す。振る速さと当たった位置で打球が変わり、柵越えでホームラン
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, canvasPlane, FONT } from '../kit/vrkit.js';

const K = createKit({ bg: 0x040814, fog: [40, 95], deskCam: [0, 1.6, 0.9], deskLook: [0, 1.3, -6] });
const { scene } = K;
const G = 9.8, BALL_R = 0.05, FENCE = 35, FENCE_H = 2.6, BAT_LEN = 0.86, BAT_R = 0.045, BALLS = 15, FEVER_N = 3;
const GV = new V3(0, -G, 0), R = new V3(1, 0, 0), F = new V3(0, 0, -1);

// ===== 球場（打席を原点に置き、開始時に頭の位置へ動かす） =====
const park = new THREE.Group(); scene.add(park);
K.stars(700, 85);
const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x07101e }));
park.add(ground);
const grass = new THREE.Mesh(new THREE.CircleGeometry(FENCE, 64, Math.PI / 4, Math.PI / 2).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x0d3a24 }));
grass.position.y = 0.005; park.add(grass);
for (let r = 5; r < FENCE; r += 5) {
  const band = new THREE.Mesh(new THREE.RingGeometry(r, r + 2.5, 48, 1, Math.PI / 4, Math.PI / 2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x0f4229 }));
  band.position.y = 0.008; park.add(band);
}
const infield = new THREE.Mesh(new THREE.CircleGeometry(6, 40, Math.PI / 4, Math.PI / 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2e2218 }));
infield.position.y = 0.01; park.add(infield);
const lineMat = new THREE.LineBasicMaterial({ color: 0xe8ecf5 });
for (const s of [-1, 1]) park.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(0, 0.02, 0), new V3(s * FENCE * Math.SQRT1_2, 0.02, -FENCE * Math.SQRT1_2)]), lineMat));
const fence = new THREE.Mesh(new THREE.CylinderGeometry(FENCE, FENCE, FENCE_H, 64, 1, true, Math.PI * 0.75, Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x123a6e, side: THREE.DoubleSide }));
fence.position.y = FENCE_H / 2; park.add(fence);
const topPts = [];
for (let a = -Math.PI / 4; a <= Math.PI / 4 + 1e-3; a += Math.PI / 96) topPts.push(new V3(Math.sin(a) * FENCE, FENCE_H, -Math.cos(a) * FENCE));
park.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(topPts), new THREE.LineBasicMaterial({ color: COL.j })));
for (const [a, txt] of [[0, `${FENCE}m`], [-0.55, `${FENCE}m`], [0.55, `${FENCE}m`]]) {
  const lab = canvasPlane(4, 1.3, 384, 125);
  lab.ctx.font = `900 96px ${FONT}`; lab.ctx.textAlign = 'center'; lab.ctx.textBaseline = 'middle';
  lab.ctx.fillStyle = '#ffd23a'; lab.ctx.fillText(txt, 192, 66); lab.tex.needsUpdate = true; lab.mesh.material.fog = true;
  lab.mesh.position.set(Math.sin(a) * (FENCE - 0.1), FENCE_H * 0.5, -Math.cos(a) * (FENCE - 0.1)); lab.mesh.lookAt(0, FENCE_H * 0.5, 0); park.add(lab.mesh);
}
// 観客席（光の点）。ホームランで色が変わって瞬く
const CROWD = 1400, crowdPos = new Float32Array(CROWD * 3), crowdCol = new Float32Array(CROWD * 3);
for (let i = 0; i < CROWD; i++) {
  const a = rand(-0.95, 0.95), d = rand(FENCE + 3, FENCE + 16), y = 1 + (d - FENCE - 3) * 0.75 + rand(0, 0.6);
  crowdPos.set([Math.sin(a) * d, y, -Math.cos(a) * d], i * 3); crowdCol.set([0.18, 0.21, 0.32], i * 3);
}
const crowdGeo = new THREE.BufferGeometry();
crowdGeo.setAttribute('position', new THREE.BufferAttribute(crowdPos, 3)); crowdGeo.setAttribute('color', new THREE.BufferAttribute(crowdCol, 3));
park.add(new THREE.Points(crowdGeo, new THREE.PointsMaterial({ size: 0.35, vertexColors: true })));
let crowdHype = 0;
for (const a of [-0.9, -0.35, 0.35, 0.9]) {
  const d = FENCE + 18, p = new V3(Math.sin(a) * d, 22, -Math.cos(a) * d);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 22, 8), new THREE.MeshBasicMaterial({ color: 0x1a2438 }));
  pole.position.set(p.x, 11, p.z); park.add(pole);
  const lamp = glowSprite(0xe8f0ff, 9); lamp.position.copy(p); park.add(lamp);
}
const plate = new THREE.Mesh(new THREE.CircleGeometry(0.22, 5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf4f6fb }));
plate.position.y = 0.02; park.add(plate);

// ===== 投球機 =====
const MOUND = 17;
const machine = new THREE.Group(); machine.position.set(0, 0, -MOUND); park.add(machine);
{ const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 1.1, 12), new THREE.MeshBasicMaterial({ color: 0x223050 })); body.position.y = 0.55; machine.add(body); }
const mLight = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffffff }));
mLight.position.set(0, 1.45, 0); machine.add(mLight);
const mGlow = glowSprite(0xffffff, 1.6); mGlow.position.copy(mLight.position); machine.add(mGlow);
const pitchLabel = canvasPlane(3, 0.75, 512, 128); pitchLabel.mesh.position.set(0, 2.5, 0); machine.add(pitchLabel.mesh);
function drawPitchLabel(text, color) {
  const { ctx, cv } = pitchLabel; ctx.clearRect(0, 0, cv.width, cv.height);
  if (!text) { pitchLabel.tex.needsUpdate = true; return; }
  ctx.font = `italic 900 84px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(text, 256, 66); ctx.fillStyle = color; ctx.fillText(text, 256, 66);
  pitchLabel.tex.needsUpdate = true;
}

// 打つ場所の目安（枠）
const zoneFrame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.5, 0.56)),
  new THREE.LineBasicMaterial({ color: 0x8fb4ff, transparent: true, opacity: 0.35 }));
scene.add(zoneFrame);

// ===== バット =====
const bat = new THREE.Group(); scene.add(bat);
const batGeo = new THREE.CylinderGeometry(0.034, 0.016, BAT_LEN, 14).rotateX(Math.PI / 2).translate(0, 0, -BAT_LEN / 2 + 0.06);
const batMat = new THREE.MeshBasicMaterial({ color: 0xd9b27a });
const batMesh = new THREE.Mesh(batGeo, batMat); bat.add(batMesh);
const sweet = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.2, 14, 1, true).rotateX(Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: COL.j, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
sweet.position.z = -BAT_LEN * 0.68; bat.add(sweet);
const batGlow = glowSprite(COL.r, 0.8); batGlow.position.z = -BAT_LEN * 0.6; batGlow.visible = false; bat.add(batGlow);
let batSide = 'right';
const batA = new V3(), batB = new V3(), batA0 = new V3(), batB0 = new V3();
for (const h of K.hands) h.root.add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: 0x8fa2c8 })));

// ===== 球 =====
const ball = {
  m: new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 18, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })),
  pos: new V3(), vel: new V3(), acc: new V3(), state: 'none', hit: false, hr: false, landed: false, kind: null, peak: 0,
};
ball.glow = glowSprite(0xffffff, 0.35); ball.m.add(ball.glow); ball.m.visible = false; scene.add(ball.m);
ball.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 }));
scene.add(ball.shadow);
const TRAIL = 40, trailPos = new Float32Array(TRAIL * 3);
const trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }));
trail.frustumCulled = false; scene.add(trail);
function resetTrail() { for (let i = 0; i < TRAIL; i++) trailPos.set([ball.pos.x, ball.pos.y, ball.pos.z], i * 3); trailGeo.attributes.position.needsUpdate = true; }
function pushTrail() { trailPos.copyWithin(3, 0, (TRAIL - 1) * 3); trailPos.set([ball.pos.x, ball.pos.y, ball.pos.z], 0); trailGeo.attributes.position.needsUpdate = true; }

const PITCH = {
  straight: { name: 'ストレート', color: CSS.w, hex: COL.w, T: 0.95, brk: 0 },
  fast: { name: '速球', color: CSS.bad, hex: COL.bad, T: 0.7, brk: 0 },
  curve: { name: 'カーブ', color: CSS.c, hex: COL.c, T: 1.05, brk: 7 },
  slow: { name: 'スロー', color: CSS.g, hex: COL.g, T: 1.4, brk: 0 },
  gold: { name: '金の球 ×3', color: CSS.j, hex: COL.j, T: 0.9, brk: 0 },
};

// ===== 得点板 =====
const hud = K.makeHud(3.4, 0.7);
const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, left: BALLS, hr: 0, hrRow: 0, hits: 0, far: 0, fastest: 0,
  gauge: 0, fever: 0, phase: 'idle', phaseT: 0, lockT: 0, slowT: 0, home: new V3(), zone: new V3(), cross: new V3(), best: best('homerun'), n: 0, botLag: 0 };
const mult = () => Math.min(5, 1 + Math.floor(game.combo / 2));
function drawHud(live = '') {
  const fv = game.fever > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: '残り', value: `${game.left}球`, color: game.left <= 3 ? CSS.bad : '#ffffff' },
    { label: 'HR', value: String(game.hr), color: CSS.j },
    { label: live ? '飛距離' : 'COMBO', value: live || `${game.combo}  ×${mult() * (fv ? 2 : 1)}`, color: live ? CSS.c : fv ? CSS.r : CSS.a },
  ], { value: fv ? game.fever / FEVER_N : game.gauge, color: fv ? CSS.r : CSS.j, label: fv ? `FEVER 残り${game.fever}球 ×2` : 'FEVER' });
}
function readyBoard() {
  K.showBoard('HOME RUN', [
    'バットで投球を打ち返す。速く振るほど遠くへ飛ぶ',
    `${FENCE}m の柵を越えればホームラン（1 球追加）`,
    { t: 'トリガーでスタート（バットの手も決まる）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.g);
}
function layout() {
  game.home.set(K.head.x, 0, K.head.z);
  park.position.copy(game.home);
  const H = clamp(K.head.y, 1.0, 2.0);
  game.zone.copy(game.home).addScaledVector(F, 0.62).setY(H - 0.6);
  zoneFrame.position.copy(game.zone);
  hud.mesh.position.copy(game.home).add(new V3(-2.4, 2.9, -7)); hud.mesh.lookAt(game.home.x, 1.6, game.home.z);
}
function startGame(side) {
  if (side) batSide = side;
  layout(); game.fresh = true; swing.t = -1;
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, left: BALLS, hr: 0, hrRow: 0, hits: 0, far: 0, fastest: 0, gauge: 0, fever: 0, phase: 'wait', phaseT: 1.2, slowT: 0, n: 0 });
  ball.state = 'none'; ball.m.visible = false;
  K.hideBoard(); K.sfx.fanfare(); K.hype('PLAY BALL!', CSS.g, '', 1.2, 5);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5; game.phase = 'idle';
  const rec = game.score > game.best;
  if (rec) { game.best = game.score; setBest('homerun', game.score); }
  K.sfx.over();
  K.showBoard(rec ? 'NEW RECORD!' : 'GAME SET', [
    { t: game.score.toLocaleString(), size: 90, w: 900, color: CSS.j },
    `ホームラン ${game.hr}本　安打 ${game.hits}　最長 ${game.far.toFixed(1)}m　最速 ${Math.round(game.fastest)}km/h`,
    { t: 'トリガーでもう一度', color: CSS.g },
  ], rec ? CSS.j : CSS.g);
  if (rec) K.confetti(K.frontOf(2.4, 0.3), 120);
}

// ===== 投球 =====
const tmp = new V3(), tmp2 = new V3();
function choosePitch() {
  const k = game.n, r = Math.random();
  if (game.fever > 0) return pick(['straight', 'curve', 'slow', 'gold']);
  if (r < 0.1) return 'gold';
  if (k < 2) return 'straight';
  if (r < 0.35) return 'straight';
  if (r < 0.55) return 'fast';
  if (r < 0.8) return 'curve';
  return 'slow';
}
function windup() {
  game.phase = 'windup'; game.phaseT = 0.9;
  ball.kind = choosePitch();
  const P = PITCH[ball.kind];
  mLight.material.color.setHex(P.hex); mGlow.material.color.setHex(P.hex);
  drawPitchLabel(P.name, P.color);
  K.tone(440, 0.08, 'square', 0.05); K.tone(660, 0.08, 'square', 0.05, 0.3); K.tone(880, 0.12, 'square', 0.06, 0.6);
}
function pitch() {
  const P = PITCH[ball.kind];
  game.phase = 'flight'; game.n++;
  ball.pos.copy(game.home).addScaledVector(F, MOUND - 0.6).setY(1.45);
  game.cross.copy(game.zone).add(tmp.set(rand(-0.16, 0.16), rand(-0.12, 0.14), 0));
  const T = P.T * (game.n > 8 ? 0.92 : 1);
  ball.acc.set(P.brk ? pick([-1, 1]) * P.brk : 0, 0, 0);
  // 曲がり（横向きの一定加速度）と重力を含めて、目安の枠を通る初速を出す
  ball.vel.subVectors(game.cross, ball.pos).addScaledVector(ball.acc, -0.5 * T * T).addScaledVector(GV, -0.5 * T * T).divideScalar(T);
  ball.state = 'pitch'; ball.hit = ball.hr = ball.landed = false; ball.peak = 0; ball.fenceHit = false;
  ball.m.visible = true; ball.m.material.color.setHex(game.fever > 0 ? 0xffffff : P.hex === COL.w ? 0xffffff : P.hex);
  ball.glow.material.color.setHex(P.hex); trail.material.color.setHex(P.hex);
  resetTrail(); K.noise(0.12, 0.12, 0, 700); K.tone(180, 0.15, 'sine', 0.15, 0, 0.5);
  drawPitchLabel('', '');
}

// ===== 打つ =====
const closest = new V3(), cv = new V3(), nrm = new V3(), seg = new V3(), cA = new V3(), cB = new V3(), cP = new V3(), cP0 = new V3();
function closestOnSeg(a, b, p, out) {
  seg.subVectors(b, a); const L2 = seg.lengthSq();
  const u = L2 > 0 ? clamp(tmp2.subVectors(p, a).dot(seg) / L2, 0, 1) : 0;
  out.copy(a).addScaledVector(seg, u); return u;
}
function contact(u, k, dt) {
  // 当たった位置のバットの速さ（前のフレームと今のフレームの同じ位置の差）
  cP.copy(cA).lerp(cB, u);
  cP0.copy(batA0).lerp(batB0, u);
  const batV = tmp.copy(batA).lerp(batB, u).sub(cP0).divideScalar(Math.max(dt, 1e-3));
  nrm.subVectors(ball.pos, cP); if (nrm.lengthSq() < 1e-8) nrm.copy(F); nrm.normalize();
  const vrel = cv.subVectors(ball.vel, batV), vn = vrel.dot(nrm);
  if (vn >= 0) return false;
  const sweetHit = u > 0.55 && u < 0.84;
  const e = sweetHit ? 0.62 : 0.45;
  ball.vel.addScaledVector(nrm, -(1 + e) * vn);
  // 打ち上げの補助：水平な振りでも少し角度がつくようにする
  const hor = Math.hypot(ball.vel.x, ball.vel.z), spd = ball.vel.length() * (game.fever > 0 ? 1.12 : 1);
  const ang = clamp(Math.atan2(ball.vel.y, hor) + 0.3, -0.25, 1.15);
  if (hor > 1e-3) { const hx = ball.vel.x / hor, hz = ball.vel.z / hor; ball.vel.set(hx * Math.cos(ang) * spd, Math.sin(ang) * spd, hz * Math.cos(ang) * spd); }
  ball.pos.copy(cP).addScaledVector(nrm, BALL_R + batRadius() + 0.005);
  ball.state = 'hit'; ball.hit = true; ball.sweet = sweetHit;
  if (DEBUG) ball.exit = { v: ball.vel.clone(), n: nrm.clone(), batV: batV.clone(), u, by: ball.pos.y, ay: cP.y, sy: swing.y, A: batA.clone(), B: batB.clone() };
  const kmh = spd * 3.6; game.fastest = Math.max(game.fastest, kmh); ball.kmh = kmh;
  const H = K.hand(batSide); H.haptic(sweetHit ? 1 : 0.6, sweetHit ? 90 : 50);
  K.tone(sweetHit ? 1300 : 900, 0.05, 'square', 0.18); K.noise(0.12, sweetHit ? 0.3 : 0.18, 0, 1200); K.tone(140, 0.18, 'sine', 0.3, 0, 0.5);
  K.burst(ball.pos, sweetHit ? COL.j : COL.w, sweetHit ? 26 : 12, 2.2, 0.5, 0.8);
  K.popText(tmp.copy(game.zone).addScaledVector(F, 1.6).setY(game.zone.y + 0.9), `${Math.round(kmh)}km/h`, sweetHit ? CSS.j : CSS.w, 1.1);
  if (spd > 24) { game.slowT = 0.4; K.ring(ball.pos, COL.j, null, 0.7, 0.4); }
  game.phase = 'hit'; game.phaseT = 6;
  return true;
}
const batRadius = () => BAT_R + (game.fever > 0 ? 0.03 : 0);
function stepBall(h, dt, batSub) {
  for (let s = 1; s <= batSub; s++) {
    ball.vel.addScaledVector(GV, h).addScaledVector(ball.acc, h);
    ball.pos.addScaledVector(ball.vel, h);
    if (ball.state === 'pitch') {
      const k = s / batSub;
      cA.copy(batA0).lerp(batA, k); cB.copy(batB0).lerp(batB, k);
      const u = closestOnSeg(cA, cB, ball.pos, closest);
      if (closest.distanceTo(ball.pos) < BALL_R + batRadius() && contact(u, k, dt)) ball.acc.set(0, 0, 0);
    }
  }
}

function judge() {
  // 打った球が地面に落ちた／柵に当たった／柵を越えて落ちた
  const dx = ball.pos.x - game.home.x, dz = ball.pos.z - game.home.z, dist = Math.hypot(dx, dz);
  const ang = Math.atan2(dx, -dz), fair = dz < 0 && Math.abs(ang) < Math.PI / 4 + 0.01;
  const P = PITCH[ball.kind];
  const gm = ball.kind === 'gold' ? 3 : 1, fv = game.fever > 0 ? 2 : 1;
  const at = tmp.copy(ball.pos).setY(Math.max(1.2, ball.pos.y + 1));
  const sc = 1 + dist * 0.12;
  if (!fair) {
    K.popText(at, 'FOUL', '#8a93a8', sc); K.sfx.soft(); game.hrRow = 0;
    return;
  }
  game.hits++; game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo); game.far = Math.max(game.far, dist);
  let pts = Math.round(dist) * 10;
  if (ball.hr) {
    game.hr++; game.hrRow++; game.left++;
    pts = 1000 + Math.round(dist) * 30 + (game.hrRow >= 2 ? 1000 * (game.hrRow - 1) : 0);
  } else game.hrRow = 0;
  pts *= mult() * gm * fv;
  game.score += pts;
  K.popText(at, `${dist.toFixed(1)}m  +${pts.toLocaleString()}`, ball.hr ? CSS.j : P.color === CSS.w ? CSS.c : P.color, sc);
  K.ring(tmp.copy(ball.pos).setY(0.05), ball.hr ? COL.j : COL.c, new V3(0, 1, 0), 1.5 + dist * 0.06, 0.7);
  K.burst(ball.pos, ball.hr ? COL.j : COL.c, 30, 4, 1, 1 + dist * 0.04);
  if (!ball.hr) {
    K.sfx.pop(Math.min(game.combo + 3, 14), 0.2);
    const kind = dist > 25 ? 'ロングヒット!' : dist > 12 ? 'ヒット!' : '';
    if (kind) K.hype(kind, CSS.c, `${dist.toFixed(1)}m`, 1, 5);
  }
  if (game.combo % 3 === 0) K.sfx.up(mult());
  if (game.fever <= 0) {
    game.gauge = Math.min(1, game.gauge + (ball.hr ? 0.45 : 0.18) + (ball.sweet ? 0.1 : 0));
    if (game.gauge >= 1) {
      game.gauge = 0; game.fever = FEVER_N + 1;
      setTimeout(() => { K.sfx.fever(); K.hype('FEVER!!', CSS.r, `${FEVER_N}球 得点2倍・バットが太くなる`, 1.4, 5); }, K.forceDt ? 0 : 900);
    }
  }
}
function homeRun() {
  ball.hr = true;
  const H = K.hand(batSide); H.haptic(1, 200);
  K.sfx.fanfare(); K.noise(1.6, 0.18, 0, 500); K.noise(1.2, 0.1, 0.4, 2500);
  const row = game.hrRow + 1;
  K.hype(row >= 2 ? `${row}連発!!` : 'HOME RUN!!', CSS.j, row >= 2 ? `+${1000 * (row - 1)}  1球追加` : '1球追加', 1.8, 5);
  crowdHype = 3;
  for (let i = 0; i < 5; i++) {
    const p = tmp.copy(game.home).add(new V3(rand(-25, 25), rand(14, 24), -rand(30, 45)));
    K.confetti(p, 70);
  }
}

// ===== 自動プレイ／PC：決まった弧でバットを振る =====
const swing = { t: -1, y: 0 };
const pivot = new V3(), dirv = new V3();
const SWING_T = 0.2, SWING_A = Math.PI + 0.6, CONTACT_T = (Math.PI / 2) / SWING_A * SWING_T;
function deskBat(h) {
  if (h.side !== batSide) return false;
  pivot.copy(game.zone).addScaledVector(R, 0.7).setY(swing.y);
  let beta;
  if (swing.t >= 0) { beta = Math.min(1, swing.t / SWING_T) * SWING_A; }
  else beta = -0.35;
  dirv.copy(F).multiplyScalar(-Math.cos(beta)).addScaledVector(R, -Math.sin(beta));
  dirv.y = swing.t >= 0 ? 0 : 0.6; dirv.normalize();
  h.pos.copy(pivot).addScaledVector(dirv, 0.22); h.dir.copy(dirv); h.rayPos.copy(h.pos);
  h.q.setFromUnitVectors(F, h.dir);
  h.trigger = K.mouseDown;
  return true;
}
K.deskDrive = (h, dt) => {
  if (game.state !== 'play') return false;
  if (h.side !== batSide) return false;
  if (swing.t >= 0) { swing.t += dt; if (swing.t > SWING_T + 0.25) swing.t = -1; }
  else swing.y = game.zone.y + (BOT ? 0 : clamp(K.mouse.y, -1, 1) * 0.35);
  return deskBat(h);
};

// ===== ループ =====
function update(rdt) {
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= rdt;
    const h = K.hands.find((x) => x.active && (x.triggerDown || x.squeezeDown));
    if ((h || (BOT && game.lockT < -2)) && game.lockT <= 0) { startGame(h && K.xr ? h.side : 'right'); return; }
  }
  if (game.slowT > 0) game.slowT -= rdt;
  const dt = rdt * (game.slowT > 0 ? 0.3 : 1);
  const playing = game.state === 'play';

  // バットの位置（前フレームを覚えておき、間を補間して当たりを見る）
  batA0.copy(batA); batB0.copy(batB);
  const H = K.hand(batSide);
  if (K.xr) for (const h of K.hands) if (h.active && h.side !== batSide && h.triggerDown && game.phase !== 'flight') { batSide = h.side; }
  bat.visible = H.active;
  bat.position.copy(H.pos); bat.quaternion.setFromUnitVectors(F, H.dir);
  batA.copy(H.pos); batB.copy(H.pos).addScaledVector(H.dir, BAT_LEN - 0.06);
  if (game.state === 'ready' || game.fresh) { batA0.copy(batA); batB0.copy(batB); game.fresh = false; }
  batGlow.visible = game.fever > 0; bat.scale.set(game.fever > 0 ? 1.7 : 1, game.fever > 0 ? 1.7 : 1, 1);
  const tipSpeed = batB.distanceTo(batB0) / Math.max(rdt, 1e-3);
  if (tipSpeed > 9 && (K.t - (game.lastWhoosh || 0)) > 0.35) { game.lastWhoosh = K.t; K.sfx.whoosh(0.05 + Math.min(0.08, tipSpeed * 0.004)); }

  if (playing) {
    if (K.desk && !K.xr && (K.mouseDown || K.keys.has('Space')) && swing.t < 0 && !BOT && game.phase === 'flight') swing.t = 0;
    game.phaseT -= dt;
    if (game.phase === 'wait' && game.phaseT <= 0) {
      if (game.left <= 0) { endGame(); return; }
      windup();
    } else if (game.phase === 'windup') {
      const k = 1 - game.phaseT / 0.9; mLight.scale.setScalar(1 + Math.sin(k * Math.PI * 6) * 0.15 * k);
      if (game.phaseT <= 0) { mLight.scale.setScalar(1); game.left--; if (game.fever > 0) game.fever--; pitch(); drawHud(); }
    }
    if (BOT && game.phase === 'flight' && swing.t < 0 && ball.vel.z > 0) {
      const tc = (game.zone.z - ball.pos.z) / ball.vel.z;
      if (tc < CONTACT_T + dt * 0.5 + game.botLag) {
        swing.t = 0;
        const tt = Math.max(tc, CONTACT_T);
        swing.y = ball.pos.y + ball.vel.y * tt - 0.5 * G * tt * tt + rand(-0.035, 0.035);
        game.botLag = rand(-0.015, 0.015);
      }
    }
  }

  if (ball.state === 'pitch' || ball.state === 'hit') {
    const sub = 8;
    stepBall(dt / sub, rdt, sub);
    pushTrail();
    ball.peak = Math.max(ball.peak, ball.pos.y);
    ball.shadow.position.set(ball.pos.x, 0.03, ball.pos.z); ball.shadow.visible = true;
    if (ball.state === 'pitch' && ball.pos.z > game.home.z + 1.2) {
      ball.state = 'done'; game.combo = 0; game.hrRow = 0;
      K.popText(tmp.copy(game.zone).addScaledVector(F, 1.5).setY(game.zone.y + 0.8), 'STRIKE', CSS.bad, 1.2); K.sfx.bad();
      game.phase = 'wait'; game.phaseT = 1.1; drawHud();
    }
    if (ball.state === 'hit') {
      const dx = ball.pos.x - game.home.x, dz = ball.pos.z - game.home.z, r = Math.hypot(dx, dz);
      const fairDir = dz < 0 && Math.abs(Math.atan2(dx, -dz)) < Math.PI / 4 + 0.01;
      if (!ball.hr && !ball.fenceHit && fairDir && r >= FENCE) {
        if (ball.pos.y > FENCE_H) homeRun();
        else { ball.fenceHit = true; const k = -1.6 * (ball.vel.x * dx + ball.vel.z * dz) / (r * r); ball.vel.x += k * dx; ball.vel.z += k * dz; K.tone(90, 0.2, 'sine', 0.3); }
      }
      if (game.state === 'play' && game.phase === 'hit') drawHud(`${r.toFixed(1)}m`);
      if (ball.pos.y <= BALL_R && ball.vel.y < 0) {
        if (!ball.landed) { ball.landed = true; if (game.state === 'play') { judge(); game.phase = 'wait'; game.phaseT = ball.hr ? 2.2 : 1.3; drawHud(); } }
        ball.pos.y = BALL_R; ball.vel.y *= -0.35; ball.vel.x *= 0.6; ball.vel.z *= 0.6;
        if (Math.abs(ball.vel.y) < 0.5) ball.state = 'done';
      }
      if (game.phase === 'hit' && game.phaseT <= 0) { ball.state = 'done'; game.phase = 'wait'; game.phaseT = 0.8; }
    }
  } else { ball.shadow.visible = false; }
  if (ball.state === 'done' && game.phase === 'wait' && game.phaseT < 0.4) ball.m.visible = false;

  // 枠の光（球が近づくと明るく）
  const near = ball.state === 'pitch' ? clamp(1 - Math.abs(ball.pos.z - game.zone.z) / 6, 0, 1) : 0;
  zoneFrame.material.opacity = 0.2 + near * 0.6;
  zoneFrame.material.color.setHex(game.fever > 0 ? COL.r : 0x8fb4ff);

  // 観客
  if (crowdHype > 0 || game.fever > 0) {
    crowdHype = Math.max(0, crowdHype - rdt);
    const a = crowdGeo.attributes.color;
    for (let i = 0; i < 60; i++) {
      const j = Math.floor(Math.random() * CROWD);
      if (crowdHype > 0 || game.fever > 0) { const c = new THREE.Color().setHSL(Math.random(), 1, 0.65); a.setXYZ(j, c.r, c.g, c.b); }
    }
    if (crowdHype <= 0 && game.fever <= 0) for (let j = 0; j < CROWD; j++) a.setXYZ(j, 0.18, 0.21, 0.32);
    a.needsUpdate = true;
  }

  K.beat.on = playing;
  K.beat.bpm = game.fever > 0 ? 140 : 104;
  K.beat.level = game.fever > 0 ? 4 : Math.min(3, game.combo);
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(37, (game.score - game.shown) * rdt * 5));
  else game.shown = game.score;
  if (playing && game.phase !== 'hit' && Math.round(K.t * 60) % 6 === 0) drawHud();
}

layout(); drawHud();
K.bindOverlay({
  vrNote: '立って遊びます。バットを振るので、まわりに 2m ほど空間をあけ、ストラップを手首に付けてください。',
  onStart: () => { layout(); readyBoard(); game.state = 'ready'; game.lockT = 0.3; game.fresh = true; },
  onEnd: () => { game.state = 'ready'; game.phase = 'idle'; ball.state = 'none'; ball.m.visible = false; K.hideBoard(); },
});
K.start(update);
if (DEBUG) window.__g = { K, game, ball, run: K.run, startGame };
