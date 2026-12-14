// EGG CATCH：まわりにゆっくり落ちてくる卵を手で受け止める。卵と一緒に手を下げると SOFT（2倍）、勢いよく当てると割れる
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite } from '../kit/vrkit.js';

const K = createKit({ bg: 0x0b1024, fog: [10, 35], deskCam: [0, 1.6, 0.35], deskLook: [0, 0.9, -1.2] });
const { scene } = K;
const TIME = 60, FEVER_T = 8, CATCH_R = 0.15, SOFT_V = 2.0, CRACK_V = 4.6;

// ===== 景色 =====
K.gridFloor(40, 0x1d2c5a, 40); K.stars(700, 70);
const pad = new THREE.Mesh(new THREE.RingGeometry(0.9, 0.95, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: COL.j, transparent: true, opacity: 0.5 }));
pad.position.y = 0.01; scene.add(pad);
for (let i = 0; i < 18; i++) {
  const c = glowSprite(pick([0x9fb8ff, 0xffd9a0, 0xffffff]), rand(3, 7));
  c.material.opacity = 0.18; c.position.set(rand(-20, 20), rand(9, 16), rand(-20, 10)); scene.add(c);
}

// ===== 手 =====
for (const h of K.hands) {
  const cup = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 6, 24), new THREE.MeshBasicMaterial({ color: h.index === 0 ? COL.c : COL.a, transparent: true, opacity: 0.8 }));
  cup.rotation.x = Math.PI / 2; h.root.add(cup);
  h.root.add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: 0xdfe6ff })));
}

// ===== 卵 =====
const eggGeo = new THREE.SphereGeometry(0.06, 18, 14); eggGeo.scale(1, 1.3, 1);
const spikeGeo = new THREE.IcosahedronGeometry(0.075, 0);
const colGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 6, 1, true).translate(0, 0.5, 0);
const markGeo = new THREE.RingGeometry(0.85, 1, 32).rotateX(-Math.PI / 2);
let eggs = [];
const KIND = {
  egg: { color: 0xf6f0e0, glow: COL.w, pts: 100 },
  blue: { color: 0x8fdcff, glow: COL.c, pts: 150 },
  gold: { color: COL.j, glow: COL.j, pts: 500 },
  bomb: { color: 0x1a1a24, glow: COL.bad, pts: 0 },
};
function spawnEgg() {
  const el = TIME - game.time;
  const r = Math.random();
  let kind = 'egg';
  if (game.fever > 0) kind = r < 0.25 ? 'gold' : 'blue';
  else if (r < 0.07) kind = 'gold';
  else if (el > 12 && r < 0.2) kind = 'bomb';
  else if (r < 0.45) kind = 'blue';
  let x = 0, z = 0;
  for (let k = 0; k < 12; k++) {
    const sp = K.desk && !K.xr && !BOT ? 0.6 : 1.7, a = game.facing + rand(-sp, sp), d = rand(0.3, 0.72);
    x = game.home.x + Math.sin(a) * d; z = game.home.z - Math.cos(a) * d;
    if (eggs.every((e) => Math.hypot(e.pos.x - x, e.pos.z - z) > 0.25 || e.pos.y < 2)) break;
  }
  const k = KIND[kind];
  const m = new THREE.Mesh(kind === 'bomb' ? spikeGeo : eggGeo, new THREE.MeshBasicMaterial({ color: k.color }));
  const glow = glowSprite(k.glow, kind === 'gold' ? 0.6 : 0.32); m.add(glow);
  m.position.set(x, 5.5, z); scene.add(m);
  const col = new THREE.Mesh(colGeo, new THREE.MeshBasicMaterial({ color: k.glow, transparent: true, opacity: 0.25, depthWrite: false }));
  col.position.set(x, 0, z); scene.add(col);
  const mark = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({ color: k.glow, transparent: true, opacity: 0.7, depthWrite: false }));
  mark.position.set(x, 0.015, z); scene.add(mark);
  // 落ちる速さ（終端速度）。後半ほど速い
  const vt = rand(2.4, 3.2) + Math.min(1.2, el * 0.02) + (kind === 'blue' ? 0.6 : 0);
  eggs.push({ m, glow, col, mark, kind, pos: m.position, vy: -0.6, vt, alive: true, age: 0, spin: rand(-2, 2) });
}
function removeEgg(e) { for (const o of [e.m, e.col, e.mark]) { scene.remove(o); o.material.dispose(); } e.glow.material.dispose(); }

// ===== 得点板 =====
const hud = K.makeHud(2.2, 0.42);
const game = { state: 'ready', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, caught: 0, soft: 0, cracked: 0, dropped: 0, dodged: 0,
  gauge: 0, fever: 0, lockT: 0, spawnT: 0, facing: 0, home: new V3(), best: best('eggcatch') };
const mult = () => Math.min(8, 1 + Math.floor(game.combo / 5));
function drawHud() {
  const fv = game.fever > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: 'COMBO', value: `${game.combo} ×${mult() * (fv ? 2 : 1)}`, color: fv ? CSS.r : CSS.j },
  ], { value: fv ? game.fever / FEVER_T : game.gauge, color: fv ? CSS.r : CSS.j, label: fv ? 'FEVER ×2・金の卵が増える' : 'FEVER' });
}
function readyBoard() {
  K.showBoard('EGG CATCH', [
    'まわりに落ちてくる卵を手で受け止める',
    '卵と一緒に手を下げると SOFT（2倍）。勢いよく当てると割れる',
    { t: 'トリガーでスタート（60秒）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.j);
}
function startGame() {
  for (const e of eggs) removeEgg(e); eggs = [];
  game.home.set(K.head.x, 0, K.head.z); game.facing = Math.atan2(K.flatFwd.x, -K.flatFwd.z);
  pad.position.set(game.home.x, 0.01, game.home.z);
  hud.mesh.position.copy(game.home).add(new V3(Math.sin(game.facing) * 2.6, 2.5, -Math.cos(game.facing) * 2.6)); hud.mesh.lookAt(game.home.x, 1.6, game.home.z);
  Object.assign(game, { state: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, time: TIME, caught: 0, soft: 0, cracked: 0, dropped: 0, dodged: 0, gauge: 0, fever: 0, spawnT: 0.5 });
  K.hideBoard(); K.sfx.fanfare(); K.hype('CATCH!', CSS.j);
  drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5;
  for (const e of eggs) removeEgg(e); eggs = [];
  const rec = game.score > game.best;
  if (rec) { game.best = game.score; setBest('eggcatch', game.score); }
  K.sfx.over();
  K.showBoard(rec ? 'NEW RECORD!' : 'TIME UP', [
    { t: game.score.toLocaleString(), size: 90, w: 900, color: CSS.j },
    `受け止めた ${game.caught}（SOFT ${game.soft}）　割れた ${game.cracked}　落とした ${game.dropped}　最大コンボ ${game.maxCombo}`,
    { t: 'トリガーでもう一度', color: CSS.j },
  ], rec ? CSS.j : CSS.c);
  if (rec) K.confetti(K.frontOf(2.4, 0.3), 120);
}
// 文字は手元ではなく 1.2m 先に出す
const far = (p, dy = 0.25) => new V3().subVectors(p, K.head).setY(0).normalize().multiplyScalar(1.3).add(p).setY(p.y + dy);
function breakCombo() { game.combo = 0; drawHud(); }
function catchEgg(e, h) {
  e.alive = false;
  if (e.kind === 'bomb') {
    game.score = Math.max(0, game.score - 300); breakCombo();
    K.burst(e.pos, COL.bad, 30, 2.5, 0.6, 0.7); K.sfx.bad(); h.haptic(1, 150);
    K.popText(far(e.pos), '-300', CSS.bad, 1); return;
  }
  const rel = Math.abs(e.vy - h.vel.y) + 0.5 * Math.hypot(h.vel.x, h.vel.z);
  if (rel > CRACK_V) {
    game.cracked++; breakCombo();
    K.burst(e.pos, 0xffe27a, 26, 2, 0.6, 0.8); K.noise(0.12, 0.2, 0, 1500); K.tone(160, 0.12, 'square', 0.1, 0, 0.5);
    K.popText(far(e.pos), 'CRACK!', '#ffe27a', 1); h.haptic(0.9, 60); return;
  }
  const soft = rel < SOFT_V;
  game.caught++; if (soft) game.soft++;
  game.combo++; game.maxCombo = Math.max(game.maxCombo, game.combo);
  const fv = game.fever > 0 ? 2 : 1;
  const pts = KIND[e.kind].pts * (soft ? 2 : 1) * mult() * fv;
  game.score += pts;
  K.popText(far(e.pos), `${soft ? 'SOFT ' : ''}+${pts}`, e.kind === 'gold' ? CSS.j : soft ? CSS.g : fv > 1 ? CSS.r : '#ffffff', soft ? 1.1 : 0.9);
  K.burst(e.pos, KIND[e.kind].glow, soft ? 14 : 8, 1.2, 0.5, 0.5);
  K.ring(e.pos, soft ? COL.g : KIND[e.kind].glow, new V3(0, 1, 0), 0.25, 0.35);
  K.sfx.pop(Math.min(game.combo + 2, 18), 0.18);
  if (soft) K.tone(1318, 0.15, 'triangle', 0.08, 0.04);
  h.haptic(soft ? 0.25 : 0.5, soft ? 30 : 40);
  if (e.kind === 'gold') { K.sfx.coin(3); K.hype('GOLDEN EGG!', CSS.j, '', 1, 3); }
  if (game.combo % 5 === 0) { K.sfx.up(mult()); if (game.combo % 15 === 0) K.hype(`${game.combo} COMBO!`, pick([CSS.c, CSS.a, CSS.g]), '', 1, 3); }
  if (game.fever <= 0) {
    game.gauge = Math.min(1, game.gauge + (e.kind === 'gold' ? 0.35 : soft ? 0.07 : 0.04));
    if (game.gauge >= 1) { game.gauge = 0; game.fever = FEVER_T; K.sfx.fever(); K.hype('FEVER!!', CSS.r, '8秒間 得点2倍・金の卵が増える', 1.3, 3); K.confetti(K.frontOf(2.5, 1.2), 100); }
  }
  drawHud();
}

// ===== 自動プレイ：卵の下に手を入れ、着く直前に一緒に下げる =====
const botP = [new V3(0, 1.1, -0.4), new V3(0, 1.1, -0.4)];
K.deskDrive = (h, dt) => {
  if (!BOT) return false;
  const mine = eggs.filter((e) => e.alive && e.kind !== 'bomb' && ((e.pos.x - game.home.x) * (h.side === 'left' ? -1 : 1) >= -0.05))
    .sort((a, b) => a.pos.y / a.vt - b.pos.y / b.vt);
  const e = mine[0], p = botP[h.index];
  if (e) {
    const follow = e.pos.y - p.y < 0.35;
    p.x = lerp(p.x, e.pos.x, Math.min(1, dt * 12)); p.z = lerp(p.z, e.pos.z, Math.min(1, dt * 12));
    p.y = follow ? Math.max(0.4, p.y + e.vy * dt * 0.7) : lerp(p.y, 1.15, Math.min(1, dt * 8));
  } else p.lerp(tv.set(game.home.x + (h.side === 'left' ? -0.3 : 0.3), 1.1, game.home.z - 0.3), Math.min(1, dt * 5));
  h.pos.copy(p); h.rayPos.copy(p); h.dir.set(0, -1, 0); h.q.identity(); h.trigger = false;
  return true;
};
const tv = new V3();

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
    game.spawnT -= dt;
    const el = TIME - game.time;
    if (game.spawnT <= 0) { spawnEgg(); game.spawnT = fv ? 0.45 : Math.max(0.55, 1.4 - el * 0.015); }
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) { endGame(); return; }
  }

  for (const e of eggs) {
    if (!e.alive) continue;
    e.age += dt;
    e.vy = Math.max(-e.vt, e.vy - 6 * dt);
    e.pos.y += e.vy * dt;
    e.m.rotation.y += e.spin * dt;
    e.col.scale.y = Math.max(0.01, e.pos.y); e.col.material.opacity = 0.12 + clamp(1 - e.pos.y / 5, 0, 1) * 0.25;
    const k = clamp(e.pos.y / 5.5, 0, 1); e.mark.scale.setScalar(0.06 + k * 0.25);
    if (playing) {
      for (const h of K.hands) {
        if (!h.active) continue;
        if (h.pos.distanceTo(e.pos) < CATCH_R) { catchEgg(e, h); break; }
      }
    }
    if (e.alive && e.pos.y < 0.06) {
      e.alive = false;
      if (playing) {
        if (e.kind === 'bomb') { game.dodged++; K.popText(far(tv.copy(e.pos).setY(0.5)), 'SAFE', CSS.g, 0.8); K.tone(880, 0.06, 'sine', 0.05); }
        else { game.dropped++; breakCombo(); K.burst(tv.copy(e.pos).setY(0.05), 0xffe27a, 16, 1.5, 0.5, 0.7); K.tone(120, 0.15, 'sine', 0.14, 0, 0.5); }
      }
    }
  }
  eggs = eggs.filter((e) => { if (!e.alive) { removeEgg(e); return false; } return true; });
  pad.material.color.setHex(fv ? COL.r : COL.j);

  K.beat.on = playing;
  K.beat.bpm = fv ? 140 : 108;
  K.beat.level = fv ? 4 : Math.min(3, Math.floor(game.combo / 5));
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

drawHud();
hud.mesh.position.set(0, 2.5, -2.6); hud.mesh.lookAt(0, 1.6, 0);
K.bindOverlay({
  vrNote: '立って遊びます。前後左右に手を伸ばすので、まわりに 1m ほど空間をあけてください。',
  onStart: () => { readyBoard(); game.state = 'ready'; game.lockT = 0.3; },
  onEnd: () => { for (const e of eggs) removeEgg(e); eggs = []; game.state = 'ready'; K.hideBoard(); },
});
K.start(update);
if (DEBUG) window.__g = { K, game, eggs: () => eggs, run: K.run, startGame };
