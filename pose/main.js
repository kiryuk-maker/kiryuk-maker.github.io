// POSE MIRROR：正面の鏡にお手本のポーズが出る。拍に合わせて、頭と両手を同じ形に合わせる
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite } from '../kit/vrkit.js';

const K = createKit({ bg: 0x080614, fog: [6, 22], deskCam: [0, 1.6, 0], deskLook: [0, 1.35, -3] });
const { scene, camera } = K;
const TIME = 70, FEVER_T = 8, IMG = 2.7, F = new V3(0, 0, -1), R = new V3(1, 0, 0);
const TOL = { head: [0.09, 0.2], hand: [0.13, 0.28] };

// ===== 舞台 =====
K.gridFloor(30, 0x241a4a, 30); K.stars(500, 60, 0xd8c8ff);
const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(2.6, 2.3)), new THREE.LineBasicMaterial({ color: 0x5a4aa0, transparent: true, opacity: 0.6 }));
scene.add(frame);
const mirrorBg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.3), new THREE.MeshBasicMaterial({ color: 0x120c28, transparent: true, opacity: 0.55, depthWrite: false }));
scene.add(mirrorBg);

// ===== 人形（お手本と、鏡に映った自分） =====
function makeFigure(color, opacity, rad) {
  const g = new THREE.Group(); scene.add(g);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const lmat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const head = new THREE.Mesh(new THREE.TorusGeometry(rad * 1.25, rad * 0.22, 8, 32), mat); g.add(head);
  const hands = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.75, 14, 10), mat.clone()); g.add(m); return m; });
  const pos = new Float32Array(7 * 2 * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(geo, lmat); lines.frustumCulled = false; g.add(lines);
  return { g, head, hands, mat, lmat, geo, pos };
}
const ghost = makeFigure(COL.c, 0.85, 0.12);
const me = makeFigure(0xffffff, 0.9, 0.1);
const closing = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 64), new THREE.MeshBasicMaterial({ color: COL.j, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
scene.add(closing);
// 手の目安（実際の手の位置。腕の届くところに小さな輪）
const handMarks = [COL.c, COL.a].map((c) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 6, 28), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(m); return m;
});
for (const h of K.hands) h.root.add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0xdfe6ff })));

// 体の座標（右 x・上 y・前 z）→ 世界。鏡の像は z を IMG - z に折り返す
const home = new V3(); let H = 1.6, S = 1;
const toWorld = (x, y, z, out = new V3()) => out.copy(home).addScaledVector(R, x).addScaledVector(F, z).setY(y);
const mirror = (p, out = new V3()) => {
  const x = p.x - home.x, z = -(p.z - home.z);
  return toWorld(x, p.y, IMG - z, out);
};
function drawFigure(fig, head, lh, rh, hip) {
  fig.head.position.copy(head); fig.head.lookAt(head.x, head.y, head.z + 5);
  fig.hands[0].position.copy(lh); fig.hands[1].position.copy(rh);
  const neck = new V3().copy(head).setY(head.y - 0.17), sL = new V3().copy(neck).addScaledVector(R, -0.19).setY(neck.y - 0.06), sR = new V3().copy(neck).addScaledVector(R, 0.19).setY(neck.y - 0.06);
  const segs = [[neck, hip], [sL, sR], [sL, lh], [sR, rh], [hip, new V3().copy(hip).addScaledVector(R, -0.14).setY(0.02)], [hip, new V3().copy(hip).addScaledVector(R, 0.14).setY(0.02)], [head, neck]];
  segs.forEach(([a, b], i) => { fig.pos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6); });
  fig.geo.attributes.position.needsUpdate = true;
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
  frame.position.copy(c); mirrorBg.position.copy(c).addScaledVector(F, 0.15);
  frame.lookAt(home.x, c.y, home.z); mirrorBg.lookAt(home.x, c.y, home.z);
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
  const rec = game.score > game.best;
  if (rec) { game.best = game.score; setBest('pose', game.score); }
  K.sfx.over();
  K.showBoard(rec ? 'NEW RECORD!' : 'TIME UP', [
    { t: game.score.toLocaleString(), size: 90, w: 900, color: CSS.j },
    `ポーズ ${game.poses}（PERFECT ${game.perfects}・MISS ${game.misses}）　最大コンボ ${game.maxCombo}`,
    { t: 'トリガーでもう一度', color: CSS.c },
  ], rec ? CSS.j : CSS.c);
  if (rec) K.confetti(K.frontOf(2.4, 0.3), 120);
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
  if (perfect) { K.tone(1568, 0.2, 'triangle', 0.12, 0.05); K.tone(2093, 0.3, 'triangle', 0.1, 0.12); }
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
    ghost.mat.opacity = 0.35 + k * 0.5; ghost.lmat.opacity = 0.35 + k * 0.5;
    const g = parts();
    const cols = g.map((x) => (x === 2 ? COL.j : x === 1 ? COL.g : fv ? COL.r : COL.c));
    ghost.head.material.color.setHex(cols[0]);
    ghost.hands[0].material.color.setHex(cols[1]); ghost.hands[1].material.color.setHex(cols[2]);
    ghost.hands[0].material.opacity = ghost.hands[1].material.opacity = ghost.mat.opacity;
    ghost.lmat.color.setHex(fv ? COL.r : COL.c);
    closing.position.copy(toWorld(0, H - 0.35, IMG - 0.1)); closing.lookAt(home.x, closing.position.y, home.z);
    closing.scale.setScalar(0.35 + (1 - k) * 1.3);
    closing.material.color.setHex(fv ? COL.r : COL.j);
    handMarks[0].position.copy(t.l); handMarks[1].position.copy(t.r);
    for (const m of handMarks) { m.lookAt(K.head); m.material.opacity = 0.25 + k * 0.4; }
  }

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
