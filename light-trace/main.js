// LIGHT TRACE：目の前の空中に浮かぶ光の線を、手でなぞる。奥行きのある形や、両手で同時になぞる形もある
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, note } from '../kit/vrkit.js';

const K = createKit({ bg: 0x05040e, fog: [6, 24], deskCam: [0, 1.6, 0], deskLook: [0, 1.3, -2] });
const { scene } = K;
const TIME = 75, FEVER_T = 8, N = 90, TUBE_R = 0.012, RADIAL = 6;
const F = new V3(0, 0, -1), R = new V3(1, 0, 0);

// ===== 景色 =====
K.gridFloor(30, 0x1e1640, 30); K.stars(700, 60, 0xe0d0ff);
const halo = glowSprite(COL.v, 4); halo.material.opacity = 0.12; scene.add(halo);

// ===== 手：光の筆 =====
const trails = K.hands.map((h) => {
  const tip = glowSprite(h.index === 0 ? COL.c : COL.a, 0.12); h.root.add(tip);
  h.root.add(new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })));
  const n = 24, pos = new Float32Array(n * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: h.index === 0 ? COL.c : COL.a, transparent: true, opacity: 0.7 }));
  line.frustumCulled = false; scene.add(line);
  return { h, tip, pos, geo, line, n };
});

// ===== 形（x 右・y 上・z 手前。中心からの m） =====
const TAU = Math.PI * 2;
const SHAPES = [
  { name: 'まる', f: (t) => [Math.sin(t * TAU) * 0.22, Math.cos(t * TAU) * 0.22, 0] },
  { name: 'ほし', f: (t) => { const k = t * 5, i = Math.floor(k), u = k - i, a = (j) => [Math.sin(j * 4 * Math.PI / 5) * 0.25, Math.cos(j * 4 * Math.PI / 5) * 0.25]; const p = a(i), q = a(i + 1); return [lerp(p[0], q[0], u), lerp(p[1], q[1], u), 0]; } },
  { name: 'ハート', f: (t) => { const a = t * TAU; return [0.016 * 16 * Math.sin(a) ** 3, 0.016 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - 0.02, 0]; } },
  { name: 'むげん', f: (t) => { const a = t * TAU; const d = 1 + Math.sin(a) ** 2; return [0.3 * Math.cos(a) / d, 0.3 * Math.sin(a) * Math.cos(a) / d, 0]; } },
  { name: 'なみ', f: (t) => [lerp(-0.32, 0.32, t), Math.sin(t * TAU * 1.5) * 0.12, 0] },
  { name: 'らせん', depth: true, f: (t) => [Math.sin(t * TAU * 2) * 0.15, Math.cos(t * TAU * 2) * 0.15, lerp(-0.18, 0.16, t)] },
  { name: 'ジグザグ', f: (t) => { const k = t * 4, i = Math.floor(Math.min(k, 3.999)), u = k - i; const xs = [-0.3, -0.15, 0, 0.15, 0.3], ys = [0.15, -0.15, 0.15, -0.15, 0.15]; return [lerp(xs[i], xs[i + 1], u), lerp(ys[i], ys[i + 1], u), 0]; } },
  { name: 'おくゆき', depth: true, f: (t) => { const k = t * 4, i = Math.floor(Math.min(k, 3.999)), u = k - i; const P = [[-0.2, 0.18, -0.15], [0.2, 0.18, -0.15], [0.2, -0.18, 0.15], [-0.2, -0.18, 0.15], [-0.2, 0.18, -0.15]]; return [0, 1, 2].map((j) => lerp(P[i][j], P[i + 1][j], u)); } },
  { name: 'うずまき', f: (t) => { const a = t * TAU * 2.2, r = 0.04 + t * 0.2; return [Math.sin(a) * r, Math.cos(a) * r, 0]; } },
  { name: 'ふたつのわ', twin: true, f: (t, s) => [s * 0.24 + Math.sin(t * TAU) * 0.12 * s, Math.cos(t * TAU) * 0.12, 0] },
  { name: 'つばさ', twin: true, f: (t, s) => { const a = t * Math.PI; return [s * (0.05 + Math.sin(a) * 0.32), 0.18 - t * 0.36 + Math.sin(a) * 0.08, 0]; } },
  { name: 'ハートを両手で', twin: true, f: (t, s) => { const a = t * Math.PI; return [s * 0.016 * 16 * Math.sin(a) ** 3, 0.016 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - 0.02, 0]; } },
];

let shape = null;
const center = new V3(); let S = 1;
const tmp = new V3(), tmp2 = new V3();
function buildPath(sh, side) {
  const pts = [];
  for (let i = 0; i <= N; i++) { const [x, y, z] = sh.f(i / N, side); pts.push(new V3().copy(center).addScaledVector(R, x * S).setY(center.y + y * S).addScaledVector(F, -z * S)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, N, TUBE_R, RADIAL, false);
  const cols = new Float32Array(geo.attributes.position.count * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95 }));
  scene.add(mesh);
  const start = glowSprite(COL.g, 0.16); start.position.copy(pts[0]); scene.add(start);
  const next = glowSprite(0xffffff, 0.09); next.position.copy(pts[0]); scene.add(next);
  return { pts, mesh, geo, cols, start, next, idx: 0, hand: null, side, devSum: 0, devN: 0, out: 0, done: false, lastNote: -1 };
}
function paint(p) {
  const fv = game.fever > 0;
  const base = new THREE.Color(fv ? COL.r : COL.v), done = new THREE.Color(COL.j), hot = new THREE.Color(0xffffff);
  const per = RADIAL + 1;
  for (let i = 0; i <= N; i++) {
    const c = i < p.idx ? done : i < p.idx + 3 && p.hand ? hot : base;
    for (let j = 0; j < per; j++) { const v = i * per + j; if (v * 3 + 2 < p.cols.length) p.cols.set([c.r, c.g, c.b], v * 3); }
  }
  p.geo.attributes.color.needsUpdate = true;
}
function removeShape() {
  if (!shape) return;
  for (const p of shape.paths) { scene.remove(p.mesh, p.start, p.next); p.geo.dispose(); p.mesh.material.dispose(); p.start.material.dispose(); p.next.material.dispose(); }
  shape = null;
}
function newShape() {
  removeShape();
  const pool = SHAPES.filter((s, i) => i !== game.lastShape && (game.done >= 2 || (!s.twin && !s.depth)));
  const sh = pick(pool); game.lastShape = SHAPES.indexOf(sh);
  const paths = sh.twin ? [buildPath(sh, -1), buildPath(sh, 1)] : [buildPath(sh, 1)];
  shape = { sh, paths, t0: K.t, par: (sh.twin ? 3.2 : 3.6) * (sh.depth ? 1.2 : 1), started: false };
  for (const p of paths) paint(p);
  K.popText(tmp.copy(center).setY(center.y + 0.42 * S).addScaledVector(F, 0.9), sh.twin ? `${sh.name}（両手）` : sh.name, sh.twin ? CSS.a : CSS.c, 1);
  K.tone(660, 0.1, 'triangle', 0.07); K.tone(990, 0.16, 'triangle', 0.06, 0.08);
}

// ===== 得点板 =====
const hud = K.makeHud(2.4, 0.46);
const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, done: 0, perfects: 0, lastShape: -1,
  gauge: 0, fever: 0, lockT: 0, home: new V3(), best: best('lighttrace'), gapT: 0 };
const mult = () => Math.min(6, 1 + Math.floor(game.combo / 3));
function drawHud() {
  const fv = game.fever > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: 'COMBO', value: `${game.combo} ×${mult() * (fv ? 2 : 1)}`, color: fv ? CSS.r : CSS.j },
  ], { value: fv ? game.fever / FEVER_T : game.gauge, color: fv ? CSS.r : CSS.v, label: fv ? 'FEVER ×2・線が太くなる' : 'FEVER' });
}
function layout() {
  game.home.set(K.head.x, 0, K.head.z);
  const H = clamp(K.head.y, 1.0, 2.0); S = H / 1.65;
  center.copy(game.home).addScaledVector(F, 0.5 * S).setY(H - 0.32 * S);
  halo.position.copy(center).addScaledVector(F, 2.5);
  hud.mesh.position.copy(game.home).addScaledVector(F, 2.6).setY(H + 0.75); hud.mesh.lookAt(game.home.x, H, game.home.z);
}
function readyBoard() {
  K.showBoard('LIGHT TRACE', [
    '目の前の光の線を、緑の始点から手でなぞる（ボタンは使わない）',
    '速く・線からはみ出さずになぞるほど高得点。両手の形は左右同時に',
    { t: 'トリガーでスタート（75秒）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.v);
}
function startGame() {
  layout();
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, done: 0, perfects: 0, gauge: 0, fever: 0, gapT: 0, lastShape: -1 });
  newShape();
  K.hideBoard(); K.sfx.fanfare(); K.hype('TRACE!', CSS.v, '', 1, 3);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5; removeShape();
  const rec = game.score > game.best;
  if (rec) { game.best = game.score; setBest('lighttrace', game.score); }
  K.sfx.over();
  K.showBoard(rec ? 'NEW RECORD!' : 'TIME UP', [
    { t: game.score.toLocaleString(), size: 90, w: 900, color: CSS.j },
    `なぞった形 ${game.done}（PERFECT ${game.perfects}）　最大コンボ ${game.maxCombo}`,
    { t: 'トリガーでもう一度', color: CSS.v },
  ], rec ? CSS.j : CSS.v);
  if (rec) K.confetti(K.frontOf(2.4, 0.3), 120);
}
function finish() {
  const used = K.t - shape.t0;
  let dev = 0, n = 0, outs = 0;
  for (const p of shape.paths) { dev += p.devSum; n += p.devN; outs += p.out; }
  const acc = clamp(1 - (dev / Math.max(1, n)) / 0.06, 0, 1);
  const speed = clamp(shape.par / Math.max(0.6, used), 0.3, 2);
  const perfect = acc > 0.6 && used < shape.par && outs === 0;
  game.done++; game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo); if (perfect) game.perfects++;
  const fv = game.fever > 0 ? 2 : 1;
  const pts = Math.round((300 + acc * 400 + speed * 200) * (shape.sh.twin ? 1.5 : 1) * (shape.sh.depth ? 1.3 : 1) / 10) * 10 * mult() * fv + (perfect ? 500 * fv : 0);
  game.score += pts;
  const label = perfect ? 'PERFECT!' : acc > 0.5 ? 'GREAT' : 'CLEAR';
  K.hype(label, perfect ? CSS.j : CSS.c, `+${pts.toLocaleString()}　${used.toFixed(1)}秒　ずれ ${Math.round((dev / Math.max(1, n)) * 1000)}mm`, 1.1, 3);
  for (const p of shape.paths) for (let i = 0; i <= N; i += 6) K.burst(p.pts[i], perfect ? COL.j : COL.c, 2, 1.5, 0.7, 0.8);
  K.sfx.fanfare(); if (perfect) K.sfx.coin(3);
  for (const h of K.hands) h.haptic(perfect ? 0.8 : 0.5, 80);
  if (game.combo % 3 === 0) K.sfx.up(mult());
  if (game.fever <= 0) {
    game.gauge = Math.min(1, game.gauge + (perfect ? 0.3 : 0.15));
    if (game.gauge >= 1) { game.gauge = 0; game.fever = FEVER_T; K.sfx.fever(); setTimeout(() => K.hype('FEVER!!', CSS.r, '8秒間 得点2倍・はみ出しにくい', 1.3, 3), K.forceDt ? 0 : 1100); }
  }
  removeShape(); game.gapT = 0.7;
  drawHud();
}

// ===== なぞる =====
function tracePath(p, h, dt) {
  const fv = game.fever > 0;
  const tol = (fv ? 0.1 : 0.06) * S;
  if (!p.hand) {
    if (h.pos.distanceTo(p.pts[0]) < tol * 1.4) { p.hand = h; p.idx = 1; K.tone(523.25, 0.08, 'triangle', 0.1); h.haptic(0.3, 20); shape.started = true; }
    return;
  }
  let adv = false;
  for (let k = p.idx; k < Math.min(N + 1, p.idx + 8); k++) {
    if (h.pos.distanceTo(p.pts[k]) < tol) { p.idx = k + 1; adv = true; }
  }
  // 線からのずれ
  let dmin = 9;
  for (let k = Math.max(0, p.idx - 4); k < Math.min(N + 1, p.idx + 4); k++) dmin = Math.min(dmin, h.pos.distanceTo(p.pts[k]));
  p.devSum += Math.min(dmin, 0.15); p.devN++;
  if (dmin > tol * 2.2) { if (!p.outNow) { p.out++; p.outNow = true; K.tone(200, 0.08, 'square', 0.05); h.haptic(0.6, 30); } }
  else p.outNow = false;
  if (adv) {
    const step = Math.floor(p.idx / (N / 10));
    if (step > p.lastNote) { p.lastNote = step; K.tone(523.25 * note(step), 0.12, 'triangle', 0.08); h.haptic(0.15, 10); }
    paint(p);
    if (p.idx > N) { p.done = true; p.next.visible = false; }
  }
}

// ===== PC 操作と自動プレイ =====
addEventListener('wheel', (e) => { K.deskDepth = clamp(K.deskDepth - e.deltaY * 0.0006, 0.3, 0.9); });
const botPos = [new V3(), new V3()];
K.deskDrive = (h, dt) => {
  if (!shape || game.state !== 'play') return false;
  const twin = shape.sh.twin;
  if (BOT) {
    const p = twin ? shape.paths[h.side === 'left' ? 0 : 1] : (h.side === 'right' ? shape.paths[0] : null);
    const b = botPos[h.index];
    if (p) {
      const target = p.pts[Math.min(N, p.hand ? p.idx + 2 : 0)];
      b.lerp(target, Math.min(1, dt * (p.hand ? 9 : 6))); b.add(tmp.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(0.004));
    } else b.copy(game.home).add(tmp.set(-0.3, 0.9, -0.2));
    h.pos.copy(b); h.rayPos.copy(b); h.dir.copy(F); h.q.identity(); h.trigger = false;
    return true;
  }
  // PC：両手の形はマウスの手の左右反転をもう片方の手にする
  if (twin && h.side === 'left') {
    const r = K.hand('right');
    h.pos.copy(r.pos); h.pos.x = 2 * center.x - r.pos.x; h.rayPos.copy(h.pos); h.dir.copy(F); h.q.identity(); h.trigger = false;
    return true;
  }
  return false;
};

// ===== ループ =====
function update(dt) {
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    if ((K.anyTriggerDown || (BOT && game.lockT < -2)) && game.lockT <= 0) { startGame(); return; }
  }
  const playing = game.state === 'play';
  const fv = game.fever > 0;
  if (playing) {
    game.time -= dt;
    if (game.fever > 0) game.fever = Math.max(0, game.fever - dt);
    if (!shape) { game.gapT -= dt; if (game.gapT <= 0) newShape(); }
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) { endGame(); }
  }
  if (shape && playing) {
    const paths = shape.paths;
    if (paths.length === 1) {
      const p = paths[0];
      if (p.hand) tracePath(p, p.hand, dt);
      else for (const h of K.hands) if (h.active) { tracePath(p, h, dt); if (p.hand) break; }
    } else {
      // 両手：左の線は左手、右の線は右手
      tracePath(paths[0], K.hand('left'), dt); tracePath(paths[1], K.hand('right'), dt);
    }
    for (const p of paths) {
      p.start.visible = !p.hand; p.start.scale.setScalar(0.16 + Math.sin(K.t * 6) * 0.03 + K.beat.pulse * 0.04);
      if (!p.done) { p.next.position.copy(p.pts[Math.min(N, p.idx + 2)]); p.next.scale.setScalar(0.08 + Math.sin(K.t * 10) * 0.02); }
      p.mesh.scale.setScalar(1);
    }
    if (paths.every((p) => p.done)) finish();
    // 途中で止まったら少しずつ減点の代わりに時間だけが進む。12 秒で次の形へ
    else if (shape && K.t - shape.t0 > 12) { game.combo = 0; K.popText(tmp.copy(center).setY(center.y + 0.3).addScaledVector(F, 1), 'SKIP', '#8a93a8', 1); removeShape(); game.gapT = 0.4; drawHud(); }
  }

  for (const tr of trails) {
    const h = tr.h;
    tr.pos.copyWithin(3, 0, (tr.n - 1) * 3); tr.pos.set([h.pos.x, h.pos.y, h.pos.z], 0); tr.geo.attributes.position.needsUpdate = true;
    tr.line.visible = h.active; tr.tip.scale.setScalar(0.12 + K.beat.pulse * 0.04);
  }
  halo.material.color.setHex(fv ? COL.r : COL.v);

  K.beat.on = playing;
  K.beat.bpm = fv ? 140 : 100;
  K.beat.level = fv ? 4 : Math.min(3, 1 + Math.floor(game.combo / 3));
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

drawHud();
K.bindOverlay({
  vrNote: '立っても座っても遊べます。腕を前に伸ばすので、前に 1m ほど空間をあけてください。',
  onStart: () => { layout(); readyBoard(); game.state = 'ready'; game.lockT = 0.3; },
  onEnd: () => { removeShape(); game.state = 'ready'; K.hideBoard(); },
});
K.start(update);
if (DEBUG) window.__g = { K, game, shape: () => shape, run: K.run, startGame };
