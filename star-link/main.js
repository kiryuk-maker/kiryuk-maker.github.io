// STAR LINK：見上げた夜空の星を、視線で番号順につないで星座を完成させる。流れ星は目で追って捕まえる
import { createKit, THREE, V3, clamp, lerp, rand, pick, COL, CSS, BOT, DEBUG, best, setBest, glowSprite, canvasPlane, FONT, note } from '../kit/vrkit.js';

const K = createKit({ bg: 0x02030a, fog: null, deskCam: [0, 1.6, 0], deskLook: [0, 2.6, -3], fov: 75 });
const { scene, camera } = K;
const TIME = 90, SKY = 40, FEVER_T = 8, TOL = 0.065, DWELL = 0.18;

// ===== 空と地面 =====
K.stars(1600, 90, 0x9fb2e8);
const horizon = new THREE.Mesh(new THREE.CircleGeometry(60, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x05070f }));
scene.add(horizon);
for (let i = 0; i < 40; i++) {
  const a = i / 40 * Math.PI * 2 + rand(-0.05, 0.05), h = rand(1.5, 5), d = 55;
  const m = new THREE.Mesh(new THREE.ConeGeometry(h * 0.8, h, 3), new THREE.MeshBasicMaterial({ color: 0x060914 }));
  m.position.set(Math.sin(a) * d, h / 2, -Math.cos(a) * d); scene.add(m);
}
const milky = new THREE.Points((() => {
  const n = 1400, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = rand(0, Math.PI * 2), w = (Math.random() + Math.random() - 1) * 0.18;
    const v = new V3(Math.cos(t), Math.sin(t) * 0.55 + 0.45, Math.sin(t) * 0.8 + w).normalize().multiplyScalar(88);
    p.set([v.x, v.y, v.z], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); return g;
})(), new THREE.PointsMaterial({ color: 0x5a6aa8, size: 0.25, transparent: true, opacity: 0.6 }));
scene.add(milky);

// ===== 照準（頭の正面 2m） =====
const reticle = new THREE.Group(); scene.add(reticle);
const retRing = new THREE.Mesh(new THREE.RingGeometry(0.022, 0.03, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthTest: false }));
retRing.renderOrder = 30; reticle.add(retRing);
const fillGeo = new THREE.RingGeometry(0.034, 0.046, 32, 1);
const retFill = new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({ color: COL.j, transparent: true, opacity: 0.9, depthTest: false }));
retFill.renderOrder = 31; reticle.add(retFill);
const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 3), new THREE.MeshBasicMaterial({ color: COL.j, transparent: true, opacity: 0.8, depthTest: false }));
pointer.renderOrder = 31; reticle.add(pointer);

// ===== 星座 =====
const NAMES = ['ねこ座', 'かさ座', 'くじら座', 'ほうき座', 'やかん座', 'ふうせん座', 'かめ座', 'つばめ座', 'ランプ座', 'こま座', 'はしご座', 'かぎ座',
  'ふね座', 'すず座', 'たこ座', 'きつね座', 'まくら座', 'ほたる座', 'ちょう座', 'かえる座', 'おにぎり座', 'ひつじ座', 'らっぱ座', 'たいこ座'];
const numTex = new Map();
function numberTexture(n) {
  if (numTex.has(n)) return numTex.get(n);
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d'); c.font = `900 84px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 10; c.strokeStyle = 'rgba(0,0,0,.8)'; c.strokeText(String(n), 64, 68); c.fillStyle = '#ffffff'; c.fillText(String(n), 64, 68);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; numTex.set(n, t); return t;
}
const lineMat = new THREE.LineBasicMaterial({ color: COL.j, transparent: true, opacity: 0.9, fog: false });
let con = null;
const dirOf = (az, el, out = new V3()) => out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
function buildConstellation() {
  const n = Math.min(9, 4 + Math.floor(game.done / 2) + (Math.random() < 0.3 ? 1 : 0));
  // 前の星座から離れた方向に作る（振り向く・見上げる）
  let az0, el0;
  for (let k = 0; k < 12; k++) {
    az0 = game.facing + rand(-2.4, 2.4); el0 = rand(0.3, 1.05);
    if (!con || Math.abs(Math.atan2(Math.sin(az0 - con.az), Math.cos(az0 - con.az))) > 0.8) break;
  }
  const pts = [];
  let az = az0, el = el0;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 20; k++) {
      const step = rand(0.12, 0.2), th = rand(0, Math.PI * 2);
      const naz = az + Math.cos(th) * step / Math.cos(el), nel = clamp(el + Math.sin(th) * step, 0.18, 1.3);
      const d = dirOf(naz, nel);
      if (i === 0 || pts.every((p) => p.dir.angleTo(d) > 0.1)) { if (i > 0) { az = naz; el = nel; } break; }
    }
    pts.push({ dir: dirOf(az, el), az, el });
  }
  const g = new THREE.Group(); g.position.copy(game.home).setY(1.6); scene.add(g);
  const stars = pts.map((p, i) => {
    const s = glowSprite(0xffffff, 3); s.position.copy(p.dir).multiplyScalar(SKY); g.add(s);
    const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: numberTexture(i + 1), transparent: true, depthWrite: false, fog: false }));
    lab.scale.setScalar(2.2); lab.position.copy(p.dir).multiplyScalar(SKY - 0.5).add(new V3(0, 2, 0)); g.add(lab);
    return { ...p, s, lab, done: false };
  });
  con = { g, stars, next: 0, name: pick(NAMES), az: az0, el: el0, t0: K.t, par: n * 1.25, lines: [], dwell: 0 };
  K.tone(392, 0.3, 'triangle', 0.08); K.tone(587, 0.4, 'triangle', 0.06, 0.1);
}
function removeConstellation(c) {
  scene.remove(c.g);
  for (const s of c.stars) { s.s.material.dispose(); s.lab.material.dispose(); }
  for (const l of c.lines) l.geometry.dispose();
}

// ===== 流れ星 =====
let meteors = [];
function addMeteor() {
  const az = game.facing + rand(-2.6, 2.6), el = rand(0.35, 1.1);
  const p = dirOf(az, el).multiplyScalar(SKY + 4);
  const tang = new V3().crossVectors(p, new V3(0, 1, 0)).normalize().multiplyScalar(pick([-1, 1]) * rand(7, 10)).add(new V3(0, -rand(2, 4), 0));
  const head = glowSprite(0xffffff, 2.2); head.position.copy(p).add(game.home).setY(p.y + 1.6); scene.add(head);
  const tp = new Float32Array(12 * 3); for (let i = 0; i < 12; i++) tp.set([head.position.x, head.position.y, head.position.z], i * 3);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3));
  const trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.8, fog: false }));
  trail.frustumCulled = false; scene.add(trail);
  meteors.push({ head, trail, tp, vel: tang, age: 0, life: 2.2, dwell: 0, alive: true });
  K.tone(2400, 0.4, 'sine', 0.03, 0, 0.5);
}
function removeMeteor(m) { scene.remove(m.head); scene.remove(m.trail); m.head.material.dispose(); m.trail.geometry.dispose(); m.trail.material.dispose(); }

// ===== 得点板 =====
const hud = K.makeHud(1.8, 0.36);
let hudYaw = 0;
const game = { state: 'ready', score: 0, shown: 0, chain: 0, maxChain: 0, time: TIME, done: 0, links: 0, meteors: 0, perfects: 0,
  gauge: 0, fever: 0, lockT: 0, lastLink: -9, meteorT: 6, facing: 0, home: new V3(), best: best('starlink') };
const mult = () => Math.min(6, 1 + Math.floor(game.chain / 6));
function drawHud() {
  const fv = game.fever > 0;
  hud.draw([
    { label: 'SCORE', value: Math.round(game.shown).toLocaleString() },
    { label: 'TIME', value: Math.ceil(Math.max(0, game.time)).toString(), color: game.time < 10 ? CSS.bad : '#ffffff' },
    { label: '星座', value: String(game.done), color: CSS.c },
    { label: 'CHAIN', value: `${game.chain} ×${mult() * (fv ? 2 : 1)}`, color: fv ? CSS.r : CSS.j },
  ], { value: fv ? game.fever / FEVER_T : game.gauge, color: fv ? CSS.r : CSS.c, label: fv ? 'FEVER ×2・見るだけでつながる' : 'FEVER' });
}
function placeHud(dt, snap = false) {
  const yaw = Math.atan2(-K.flatFwd.x, -K.flatFwd.z);
  let d = yaw - hudYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
  hudYaw += snap ? d : d * Math.min(1, dt * 2);
  hud.mesh.position.set(K.head.x - Math.sin(hudYaw) * 2, K.head.y - 0.95, K.head.z - Math.cos(hudYaw) * 2);
  hud.mesh.lookAt(K.head);
}
function readyBoard() {
  K.showBoard('STAR LINK', [
    '夜空の番号つきの星を、1 から順に見つめてつなぐ',
    '全部つなぐと星座が完成。流れ星は目で追うと捕まえられる',
    { t: 'トリガーでスタート（90秒）', color: CSS.j },
    { t: `BEST ${game.best.toLocaleString()}`, color: '#9aa3b8', size: 38 },
  ], CSS.c);
}
function clearAll() { if (con) removeConstellation(con); con = null; for (const m of meteors) removeMeteor(m); meteors = []; }
function startGame() {
  clearAll();
  game.home.set(K.head.x, 0, K.head.z);
  game.facing = Math.atan2(K.flatFwd.x, -K.flatFwd.z);
  Object.assign(game, { state: 'play', score: 0, shown: 0, chain: 0, maxChain: 0, time: TIME, done: 0, links: 0, meteors: 0, perfects: 0, gauge: 0, fever: 0, lastLink: -9, meteorT: 6 });
  buildConstellation();
  K.hideBoard(); K.sfx.fanfare(); K.hype('LOOK UP!', CSS.c, '', 1.2, 4, near(K.headFwd, 4, 0.4));
  placeHud(0, true); drawHud();
}
function endGame() {
  game.state = 'over'; game.lockT = 1.5;
  clearAll();
  const rec = game.score > game.best;
  if (rec) { game.best = game.score; setBest('starlink', game.score); }
  K.sfx.over();
  K.showBoard(rec ? 'NEW RECORD!' : 'TIME UP', [
    { t: game.score.toLocaleString(), size: 90, w: 900, color: CSS.j },
    `星座 ${game.done}（PERFECT ${game.perfects}）　つないだ星 ${game.links}　流れ星 ${game.meteors}　最大チェイン ${game.maxChain}`,
    { t: 'トリガーでもう一度', color: CSS.c },
  ], rec ? CSS.j : CSS.c);
  if (rec) K.confetti(K.frontOf(2.4, 0.3), 120);
}
function gaugeUp(v) {
  if (game.fever > 0) return;
  game.gauge = Math.min(1, game.gauge + v);
  if (game.gauge >= 1) { game.gauge = 0; game.fever = FEVER_T; K.sfx.fever(); K.hype('FEVER!!', CSS.r, '8秒間 得点2倍・見るだけでつながる', 1.3, 4, near(K.headFwd, 4, 0.5)); }
}
// 遠くの空に出す文字は、頭から 8m の位置に置く（大きさは見た目の角度で決まる）
const near = (dir, dist = 8, dy = 0) => new V3().copy(K.head).addScaledVector(dir, dist).add(new V3(0, dy, 0));

function link(c) {
  const s = c.stars[c.next];
  s.done = true; s.lab.visible = false; s.s.material.color.setHex(COL.j); s.s.scale.setScalar(3.8);
  const quick = K.t - game.lastLink < 1.6;
  game.chain = quick || c.next > 0 ? game.chain + 1 : game.chain; game.maxChain = Math.max(game.maxChain, game.chain);
  game.lastLink = K.t; game.links++;
  const fv = game.fever > 0 ? 2 : 1, pts = 100 * mult() * fv;
  game.score += pts;
  K.popText(near(s.dir, 6, 0.5), '+' + pts, fv > 1 ? CSS.r : CSS.j, 2.2);
  K.burst(near(s.dir, 8), COL.j, 12, 2.5, 0.5, 2.2);
  K.tone(523.25 * note(c.next + 2), 0.35, 'triangle', 0.16); K.tone(1046.5 * note(c.next + 2), 0.15, 'sine', 0.05);
  for (const h of K.hands) h.haptic(0.25, 20);
  if (c.next > 0) {
    const a = c.stars[c.next - 1].s.position, b = s.s.position;
    const geo = new THREE.BufferGeometry().setFromPoints([a.clone(), a.clone()]);
    const l = new THREE.Line(geo, lineMat); c.g.add(l); c.lines.push(l);
    l.userData = { a: a.clone(), b: b.clone(), t: 0 };
  }
  if (game.chain > 0 && game.chain % 6 === 0) K.sfx.up(mult());
  gaugeUp(0.03);
  c.next++;
  if (c.next >= c.stars.length) complete(c);
  drawHud();
}
function complete(c) {
  game.done++;
  const used = K.t - c.t0, n = c.stars.length;
  const perfect = used < c.par;
  const fv = game.fever > 0 ? 2 : 1;
  const pts = (500 * n / 4 + Math.max(0, Math.round((c.par - used) * 100))) * mult() * fv;
  game.score += pts; if (perfect) game.perfects++;
  if (perfect) game.time = Math.min(game.time + 2, TIME);
  const center = new V3(); for (const s of c.stars) center.add(s.dir); center.normalize();
  K.hype(`${c.name} 完成!`, perfect ? CSS.j : CSS.c, perfect ? `PERFECT  +${pts.toLocaleString()}  +2秒` : `+${pts.toLocaleString()}`, 1.6, 4, near(K.headFwd, 4, 0.5));
  K.sfx.fanfare(); if (perfect) K.sfx.coin(3);
  for (const col of [COL.j, COL.c, COL.r, COL.g]) K.burst(near(center, 10), col, 22, 7, 1.4, 4);
  K.ring(near(center, 10), COL.j, null, 3, 0.7);
  for (const h of K.hands) h.haptic(0.7, 120);
  gaugeUp(perfect ? 0.3 : 0.18);
  c.doneT = 0;
}

// ===== PC 操作と自動プレイ =====
let deskYaw = 0, deskPitch = 0.4;
const want = new V3();
function deskLook(dt) {
  if (BOT && game.state === 'play') {
    const m = meteors.find((x) => x.alive && x.age > 0.2);
    let target = null;
    if (m) target = want.subVectors(m.head.position, K.head).normalize();
    else if (con && con.next < con.stars.length) target = want.copy(con.stars[con.next].dir);
    if (target) {
      const ty = Math.atan2(-target.x, -target.z), tp = Math.asin(clamp(target.y, -1, 1));
      const dy = Math.atan2(Math.sin(ty - deskYaw), Math.cos(ty - deskYaw));
      deskYaw += clamp(dy, -1.8 * dt, 1.8 * dt); deskPitch += clamp(tp - deskPitch, -1.5 * dt, 1.5 * dt);
    }
  } else if (!BOT) {
    deskYaw = -K.mouse.x * 2.7; deskPitch = clamp(0.35 + K.mouse.y * 0.95, -0.3, 1.35);
  }
  camera.position.copy(K.deskPos); camera.rotation.set(deskPitch, deskYaw, 0, 'YXZ');
}

// ===== ループ =====
const inv = new THREE.Quaternion(), loc = new V3(), tmp = new V3();
function update(dt) {
  if (K.desk && !K.xr) deskLook(dt);
  if (game.state === 'ready' || game.state === 'over') {
    game.lockT -= dt;
    if ((K.anyTriggerDown || (BOT && game.lockT < -2)) && game.lockT <= 0) { startGame(); return; }
  }
  const playing = game.state === 'play';
  const fv = game.fever > 0;
  if (playing) {
    game.time -= dt;
    if (game.fever > 0) game.fever = Math.max(0, game.fever - dt);
    if (K.t - game.lastLink > 3 && game.chain > 0) { game.chain = 0; drawHud(); }
    game.meteorT -= dt;
    if (game.meteorT <= 0) { addMeteor(); game.meteorT = fv ? rand(1, 2) : rand(5, 9); }
    if (Math.floor(game.time) !== Math.floor(game.time + dt) && game.time < 5.5 && game.time > 0) K.sfx.tick();
    if (game.time <= 0) { endGame(); return; }
  }

  // 照準
  reticle.position.copy(K.head).addScaledVector(K.headFwd, 2); reticle.quaternion.copy(K.headQ);
  let dwellK = 0;

  // 星座
  if (con) {
    const c = con;
    if (c.doneT !== undefined) {
      c.doneT += dt;
      for (const s of c.stars) s.s.material.color.setHSL((K.t * 0.4 + s.az) % 1, 0.8, 0.7);
      if (c.doneT > 1.4 && playing) { removeConstellation(c); con = null; buildConstellation(); }
    } else if (playing) {
      const s = c.stars[c.next];
      const ang = K.headFwd.angleTo(s.dir);
      const tol = TOL * (fv ? 2.2 : 1);
      if (ang < tol) { c.dwell += dt; dwellK = c.dwell / (fv ? 0.04 : DWELL); if (dwellK >= 1) { c.dwell = 0; link(c); } }
      else c.dwell = Math.max(0, c.dwell - dt * 2);
      // 次の星は脈打つ。視界の外なら照準のそばに方向の矢印
      if (con === c && c.next < c.stars.length) {
        const nx = c.stars[c.next];
        nx.s.scale.setScalar(3.4 + Math.sin(K.t * 8) * 0.7 + K.beat.pulse * 0.5);
        nx.s.material.color.setHex(fv ? COL.r : COL.c);
        nx.lab.scale.setScalar(2.8);
        inv.copy(K.headQ).invert(); loc.copy(nx.dir).applyQuaternion(inv);
        const off = K.headFwd.angleTo(nx.dir) > 0.35;
        pointer.visible = off;
        if (off) { const a = Math.atan2(loc.y, loc.x); pointer.position.set(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0); pointer.rotation.set(0, 0, a - Math.PI / 2); }
      }
      for (let i = c.next + 1; i < c.stars.length; i++) { c.stars[i].s.scale.setScalar(2.6); c.stars[i].s.material.color.setHex(0xdde6ff); c.stars[i].lab.scale.setScalar(2.0); }
    }
    for (const l of c.lines) {
      const u = l.userData; if (u.t >= 1) continue;
      u.t = Math.min(1, u.t + dt / 0.15);
      const pos = l.geometry.attributes.position; tmp.copy(u.a).lerp(u.b, u.t); pos.setXYZ(1, tmp.x, tmp.y, tmp.z); pos.needsUpdate = true;
      l.geometry.computeBoundingSphere();
    }
  } else pointer.visible = false;
  if (!playing) pointer.visible = false;

  // 流れ星
  for (const m of meteors) {
    if (!m.alive) continue;
    m.age += dt;
    m.head.position.addScaledVector(m.vel, dt);
    m.tp.copyWithin(3, 0, 33); m.tp.set([m.head.position.x, m.head.position.y, m.head.position.z], 0); m.trail.geometry.attributes.position.needsUpdate = true;
    const k = clamp(Math.min(m.age / 0.2, (m.life - m.age) / 0.4), 0, 1);
    m.head.material.opacity = k; m.trail.material.opacity = k * 0.8;
    if (playing) {
      tmp.subVectors(m.head.position, K.head).normalize();
      if (K.headFwd.angleTo(tmp) < 0.1) {
        m.dwell += dt; dwellK = Math.max(dwellK, m.dwell / 0.15);
        if (m.dwell > 0.15) {
          m.alive = false; game.meteors++;
          const pts = 300 * mult() * (fv ? 2 : 1); game.score += pts;
          K.popText(near(tmp, 6, 0.5), `流れ星 +${pts}`, CSS.c, 2.4); K.burst(near(tmp, 8), COL.c, 30, 4, 0.8, 2.4);
          K.sfx.coin(2); for (const h of K.hands) h.haptic(0.5, 60);
          gaugeUp(0.25); drawHud();
        }
      }
    }
    if (m.age > m.life) m.alive = false;
  }
  meteors = meteors.filter((m) => { if (!m.alive) { removeMeteor(m); return false; } return true; });

  // 照準のたまり具合
  const segs = Math.round(clamp(dwellK, 0, 1) * 32);
  retFill.geometry.setDrawRange(0, segs * 6); retFill.visible = segs > 0;
  retFill.material.color.setHex(fv ? COL.r : COL.j);
  retRing.material.opacity = playing ? 0.7 : 0.35;

  if (playing) placeHud(dt);
  K.beat.on = playing;
  K.beat.bpm = fv ? 140 : 96;
  K.beat.level = fv ? 4 : Math.min(3, Math.floor(game.chain / 6) + 1);
  if (game.shown < game.score) game.shown = Math.min(game.score, game.shown + Math.max(23, (game.score - game.shown) * dt * 6));
  else game.shown = game.score;
  if (playing && Math.round(K.t * 60) % 6 === 0) drawHud();
}

drawHud();
K.bindOverlay({
  vrNote: '立っても座っても遊べます。見上げたり振り向いたりするので、回転できる椅子か立った姿勢がおすすめです。',
  onStart: () => { readyBoard(); game.state = 'ready'; game.lockT = 0.3; placeHud(0, true); },
  onEnd: () => { clearAll(); game.state = 'ready'; K.hideBoard(); },
});
K.start(update);
if (DEBUG) window.__g = { K, game, con: () => con, meteors: () => meteors, run: K.run, startGame };
