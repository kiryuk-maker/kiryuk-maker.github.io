// GATE RUSH：迫ってくる壁の穴に頭を通す。体を傾ける・しゃがむ・手を伸ばすのが操作
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite } from '../kit/vrkit.js';

const K = createKit({ bg: 0x080314, fog: [9, 36], deskCam: [0, 1.6, 0], deskLook: [0, 1.5, -6] });
const { scene, camera } = K;
const TOP = 2.8, HALF = 1.7, SPAWN_Z = -36, LIVES = 3, FEVER_T = 10;
const MX = 0.09, MY = 0.06;          // 頭の大きさぶんの余白
let H = 1.6;                          // スタート時に測る立った頭の高さ

// ===== 部屋 =====
K.gridFloor(60, 0x2a1850, 60);
const frameMat = new THREE.LineBasicMaterial({ color: 0x4a2f8f });
const frameBase = new THREE.Color(0x4a2f8f), frameHot = new THREE.Color();
for (let z = -3; z >= -42; z -= 5) {
  const pts = [new V3(-HALF, 0, z), new V3(-HALF, TOP, z), new V3(HALF, TOP, z), new V3(HALF, 0, z)];
  scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), frameMat));
}
for (const [x, y] of [[-HALF, 0], [HALF, 0], [-HALF, TOP], [HALF, TOP]]) {
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(x, y, 3), new V3(x, y, -44)]), frameMat));
}

// ===== 手 =====
for (const h of K.hands) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  h.root.add(m, glowSprite(COL.j, 0.14));
}

// ===== 壁 =====
const box = new THREE.BoxGeometry(1, 1, 1);
// 穴の形と、頭を通すと PERFECT になる点
const TYPES = {
  C: () => ({ x0: -0.3, x1: 0.3, y0: H - 0.55, y1: TOP, col: COL.g, tx: 0, ty: H }),
  N: () => ({ x0: -0.21, x1: 0.21, y0: H - 0.45, y1: TOP, col: COL.w, tx: 0, ty: H }),
  L: () => ({ x0: -0.85, x1: -0.22, y0: H - 0.6, y1: TOP, col: COL.c, tx: -0.45, ty: H - 0.05 }),
  R: () => ({ x0: 0.22, x1: 0.85, y0: H - 0.6, y1: TOP, col: COL.a, tx: 0.45, ty: H - 0.05 }),
  D: () => ({ x0: -1.0, x1: 1.0, y0: 0, y1: H - 0.28, col: COL.r, tx: 0, ty: H - 0.48 }),
  DL: () => ({ x0: -1.2, x1: -0.12, y0: 0, y1: H - 0.26, col: COL.v, tx: -0.4, ty: H - 0.48 }),
  DR: () => ({ x0: 0.12, x1: 1.2, y0: 0, y1: H - 0.26, col: COL.v, tx: 0.4, ty: H - 0.48 }),
};
const orbGeo = new THREE.IcosahedronGeometry(0.06, 1);
const orbMat = new THREE.MeshBasicMaterial({ color: COL.j });
const markGeo = new THREE.TorusGeometry(0.16, 0.012, 8, 40);
let walls = [];
function makeWall(type, z) {
  const h = TYPES[type]();
  const g = new THREE.Group(); g.position.z = z; scene.add(g);
  const mat = new THREE.MeshBasicMaterial({ color: h.col, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
  const fmat = new THREE.MeshBasicMaterial({ color: h.col, transparent: true, opacity: 1 });
  const add = (x0, x1, y0, y1, m, d = 0.05) => {
    if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
    const b = new THREE.Mesh(box, m); b.scale.set(x1 - x0, y1 - y0, d); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); g.add(b);
  };
  add(-HALF, h.x0, 0, TOP, mat); add(h.x1, HALF, 0, TOP, mat); add(h.x0, h.x1, 0, h.y0, mat); add(h.x0, h.x1, h.y1, TOP, mat);
  const t = 0.04;
  if (h.y0 > 0.01) add(h.x0 - t, h.x1 + t, h.y0 - t, h.y0, fmat, 0.09);
  if (h.y1 < TOP - 0.01) add(h.x0 - t, h.x1 + t, h.y1, h.y1 + t, fmat, 0.09);
  add(h.x0 - t, h.x0, h.y0, h.y1, fmat, 0.09); add(h.x1, h.x1 + t, h.y0, h.y1, fmat, 0.09);
  add(-HALF, HALF, TOP - 0.03, TOP, fmat); add(-HALF, -HALF + 0.03, 0, TOP, fmat); add(HALF - 0.03, HALF, 0, TOP, fmat);
  const mark = new THREE.Mesh(markGeo, fmat); mark.position.set(h.tx, h.ty, 0); g.add(mark);
  // 手で触れて取る玉（頭の目標点の左右下あたり）
  const orbs = [];
  const nOrb = Math.random() < 0.75 ? 2 : 1;
  for (let i = 0; i < nOrb; i++) {
    const side = nOrb === 1 ? pick([-1, 1]) : i === 0 ? -1 : 1;
    const x = clamp(h.tx + side * rand(0.38, 0.55), -HALF + 0.15, HALF - 0.15), y = clamp(h.ty + rand(-0.5, 0.15), 0.35, TOP - 0.2);
    const m = new THREE.Mesh(orbGeo, orbMat); m.position.set(x, y, 0.12);
    const s = glowSprite(COL.j, 0.32); m.add(s);
    g.add(m); orbs.push({ m, alive: true });
  }
  return { g, h, mat, fmat, type, z, passed: false, hit: false, orbs, mark };
}
function removeWall(w) {
  scene.remove(w.g); w.mat.dispose(); w.fmat.dispose();
  for (const o of w.orbs) o.m.children[0]?.material.dispose();
}

// ===== 得点板 =====
const hud = K.makeHud(2.8, 0.55);
hud.mesh.position.set(0, 3.25, -5.5);

// ===== ゲーム =====
const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, lives: LIVES, n: 0, perfects: 0, orbs: 0,
  gauge: 0, feverT: 0, spawnT: 0, lastType: '', lockT: 0, best: best('gate-rush') };
const speed = () => 4.5 + Math.min(4.5, game.n * 0.07);
const mult = () => Math.min(8, 1 + Math.floor(game.combo / 5));
function drawHud() {
  const fever = game.feverT > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'COMBO', value: `${game.combo}  ×${mult() * (fever ? 2 : 1)}`, color: fever ? CSS.r : CSS.j },
    { label: 'LIFE', value: '♥'.repeat(game.lives) + '♡'.repeat(LIVES - game.lives), color: CSS.bad },
  ], { value: fever ? game.feverT / FEVER_T : game.gauge, color: fever ? CSS.r : CSS.j, label: fever ? 'FEVER ×2' : 'FEVER' });
}
function readyBoard() {
  K.showBoard('GATE RUSH', [
    '迫ってくる壁の穴に、頭を通す',
    '体を傾ける・しゃがむ。金の玉は手で取る',
    { t: 'まっすぐ立ってトリガーでスタート', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.g);
}
function startGame() {
  H = K.desk ? 1.6 : clamp(K.head.y, 1.1, 2.0);
  for (const w of walls) removeWall(w);
  walls = [];
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, lives: LIVES, n: 0, perfects: 0, orbs: 0, gauge: 0, feverT: 0, spawnT: 0.6, lastType: '' });
  K.hideBoard(); K.sfx.fanfare(); K.hype('GO!', CSS.g);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5;
  const rec = game.score > game.best;
  if (rec) { game.best = game.score; setBest('gate-rush', game.score); }
  K.sfx.over();
  K.showBoard(rec ? 'NEW RECORD!' : 'GAME OVER', [
    { t: game.score.toLocaleString(), size: 90, w: 900, color: CSS.j },
    `くぐった壁 ${game.n}　PERFECT ${game.perfects}　最大コンボ ${game.maxCombo}`,
    { t: 'トリガーでもう一度', color: CSS.g },
  ], rec ? CSS.j : CSS.g);
  if (rec) K.confetti(K.frontOf(2.4, 0.3), 120);
}
function addScore(v, pos) {
  game.score += v;
  if (pos) K.popText(pos, '+' + v.toLocaleString(), game.feverT > 0 ? CSS.r : CSS.j);
}
function startFever() {
  game.feverT = FEVER_T; game.gauge = 0;
  K.sfx.fever(); K.hype('FEVER!!', CSS.r, '10秒間 得点2倍');
  K.confetti(K.frontOf(2.5, 0.4), 100);
  for (const h of K.hands) h.haptic(0.8, 200);
}

function chooseType() {
  const pool = ['C', 'L', 'R'];
  if (game.n >= 4) pool.push('D', 'L', 'R');
  if (game.n >= 12) pool.push('DL', 'DR', 'D');
  if (game.n >= 25) pool.push('N', 'DL', 'DR');
  let t = pick(pool);
  if (t === game.lastType && Math.random() < 0.7) t = pick(pool);
  game.lastType = t; return t;
}
function spawnWall() {
  walls.push(makeWall(chooseType(), SPAWN_Z));
  const gap = Math.max(0.95, 2.3 - game.n * 0.025);
  game.spawnT = game.n > 15 && Math.random() < 0.25 ? gap * 0.6 : gap;
}

const hv = new V3(), tp = new V3();
function passWall(w) {
  const { h } = w, hx = K.head.x, hy = K.head.y;
  const inside = hx > h.x0 + MX && hx < h.x1 - MX && hy > h.y0 + MY && hy < h.y1 - MY;
  w.passed = true;
  if (!inside) {
    w.hit = true; game.lives--; game.combo = 0;
    w.mat.color.setHex(COL.bad); w.fmat.color.setHex(COL.bad);
    K.burst(hv.set(hx, hy, K.head.z - 0.6), COL.bad, 40, 3);
    K.ring(hv, COL.bad, null, 1.2);
    K.sfx.bad(); for (const x of K.hands) x.haptic(1, 250);
    K.popText(tp.set(hx, hy + 0.2, K.head.z - 1.2), 'OUCH!', CSS.bad, 1.3);
    if (game.lives <= 0) endGame();
    drawHud(); return;
  }
  game.n++; game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo);
  const perfect = Math.hypot(hx - h.tx, hy - h.ty) < 0.17;
  const f = game.feverT > 0 ? 2 : 1;
  const pts = (100 + (perfect ? 150 : 0)) * mult() * f;
  tp.set(h.tx, h.ty + 0.35, K.head.z - 1.4);
  addScore(pts, tp);
  K.ring(hv.set(h.tx, h.ty, K.head.z - 0.3), h.col, null, 1.6, 0.5);
  K.sfx.whoosh(0.1); K.sfx.pop(Math.min(game.combo, 14));
  if (perfect) {
    game.perfects++; game.gauge = Math.min(1, game.gauge + 0.06);
    K.popText(tp.set(h.tx, h.ty - 0.25, K.head.z - 1.4), 'PERFECT', CSS.g, 1.1);
    K.tone(1568, 0.12, 'square', 0.05, 0.05);
  }
  if (game.combo % 5 === 0) K.sfx.up(mult());
  if (game.combo % 10 === 0) {
    const words = ['NICE!', 'GREAT!', 'AMAZING!!', 'INSANE!!!', 'GODLIKE!!!'];
    K.hype(words[Math.min(words.length - 1, game.combo / 10 - 1)], pick([CSS.c, CSS.a, CSS.g, CSS.r]), `${game.combo} COMBO`);
    K.confetti(K.frontOf(2.6, 0.5), 60);
  }
  if (game.n % 15 === 0) K.popText(K.frontOf(3, 0.9), 'SPEED UP', CSS.c, 1.4);
  if (game.gauge >= 1 && game.feverT <= 0) startFever();
  for (const x of K.hands) x.haptic(perfect ? 0.5 : 0.25, 40);
  drawHud();
}

const op = new V3(), rainbow = new THREE.Color();
function grabOrbs(w) {
  for (const o of w.orbs) {
    if (!o.alive) continue;
    o.m.getWorldPosition(op);
    for (const hd of K.hands) {
      if (!hd.active) continue;
      if (hd.pos.distanceTo(op) < 0.17) {
        o.alive = false; o.m.visible = false; game.orbs++;
        const f = game.feverT > 0 ? 2 : 1;
        addScore(50 * mult() * f, op.clone().setY(op.y + 0.15));
        game.gauge = game.feverT > 0 ? 0 : Math.min(1, game.gauge + 0.1);
        K.burst(op, COL.j, 18, 2); K.sfx.coin(1); hd.haptic(0.6, 30);
        if (game.gauge >= 1 && game.feverT <= 0) startFever();
        break;
      }
    }
  }
}

// ===== PC 操作と自動プレイ =====
const deskOff = new V3(), deskTarget = new V3();
function deskHead(dt) {
  if (BOT) return botHead(dt);
  deskOff.set(0, 0, 0);
  if (K.keys.has('KeyA') || K.keys.has('ArrowLeft')) deskOff.x -= 0.45;
  if (K.keys.has('KeyD') || K.keys.has('ArrowRight')) deskOff.x += 0.45;
  if (K.keys.has('KeyS') || K.keys.has('ArrowDown')) deskOff.y -= 0.5;
  deskTarget.copy(K.deskPos).add(deskOff);
  camera.position.lerp(deskTarget, 1 - Math.exp(-dt * 12));
}
function nextWall() {
  let best = null;
  for (const w of walls) if (!w.passed && (!best || w.g.position.z > best.g.position.z)) best = w;
  return best;
}
function botHead(dt) {
  const w = nextWall();
  deskTarget.set(0, H, 0);
  if (w && (K.head.z - w.g.position.z) / speed() < 1.1) deskTarget.set(w.h.tx, w.h.ty, 0);
  const d = deskTarget.sub(camera.position), L = d.length(), step = 3.2 * dt;
  if (L > step) d.multiplyScalar(step / L);
  camera.position.add(d);
}
K.deskDrive = BOT ? (h) => {
  if (h.side === 'left') return false;
  let tgt = null, bz = -99;
  for (const w of walls) {
    const z = w.g.position.z;
    if (z > K.head.z + 0.2 || z < K.head.z - 1.6) continue;
    for (const o of w.orbs) if (o.alive && z > bz) { bz = z; tgt = o; }
  }
  if (tgt) { tgt.m.getWorldPosition(op); h.pos.lerp(op, 0.35); }
  else h.pos.set(0.25, K.head.y - 0.35, K.head.z - 0.4);
  h.dir.set(0, 0, -1); h.trigger = false;
  if (game.state !== 'play' && Math.random() < 0.02) h.trigger = true;
  return true;
} : null;

// ===== ループ =====
function update(dt) {
  if (K.desk && !K.xr) deskHead(dt);
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    if (K.anyTriggerDown && game.lockT <= 0) startGame();
  }
  if (game.state === 'play') {
    game.spawnT -= dt;
    if (game.spawnT <= 0) spawnWall();
    if (game.feverT > 0) { game.feverT -= dt; if (game.feverT <= 0) { game.feverT = 0; drawHud(); } }
  }
  const v = speed();
  const fever = game.feverT > 0;
  for (const w of walls) {
    const prevZ = w.g.position.z;
    if (game.state === 'play') w.g.position.z += v * dt;
    const z = w.g.position.z;
    if (game.state === 'play' && !w.passed && prevZ < K.head.z && z >= K.head.z) passWall(w);
    if (game.state === 'play') grabOrbs(w);
    if (fever && !w.hit) { rainbow.setHSL((K.t * 0.5 + z * 0.03) % 1, 0.9, 0.6); w.mat.color.copy(rainbow); w.fmat.color.copy(rainbow); }
    const past = z - K.head.z;
    w.mat.opacity = past > 0 ? Math.max(0, 0.3 - past * 0.4) : 0.3 + K.beat.pulse * 0.08;
    w.fmat.opacity = past > 0 ? Math.max(0, 1 - past * 1.2) : 1;
    w.mark.rotation.z += dt * 2;
    for (const o of w.orbs) o.m.rotation.y += dt * 3;
  }
  walls = walls.filter((w) => { if (w.g.position.z > K.head.z + 2.5) { removeWall(w); return false; } return true; });

  // 拍に合わせて部屋の線が光る。FEVER 中は虹色
  frameHot.setHSL((K.t * 0.4) % 1, 0.9, 0.6);
  frameMat.color.copy(frameBase).lerp(fever ? frameHot : frameHot.setHex(0x9b6bff), K.beat.pulse * (fever ? 1 : 0.5));
  K.beat.on = game.state === 'play';
  K.beat.bpm = 112 + v * 3;
  K.beat.level = fever ? 4 : Math.min(3, Math.floor(game.combo / 5));

  if (game.shown < game.score) { game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6)); drawHud(); }
  else if (fever && Math.round(K.t * 10) % 3 === 0) drawHud();
}

drawHud();
K.bindOverlay({
  vrNote: '立って、左右と下に体を動かせる空間をあけてください。頭の位置で遊ぶので、その場から歩かないでください。',
  onStart: () => { readyBoard(); game.state = 'ready'; game.lockT = 0.3; },
  onEnd: () => { for (const w of walls) removeWall(w); walls = []; game.state = 'ready'; K.hideBoard(); },
});
K.start(update);
if (DEBUG) window.__g = { K, game, walls: () => walls, startGame, run: K.run };
