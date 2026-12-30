'use strict';
// ===== 描画 =====
let LC = mk(4, 4), lctx = LC.getContext('2d'), VIG = null;
function resize() {
  GM.dpr = Math.min(window.devicePixelRatio || 1, 2); GM.W = innerWidth; GM.H = innerHeight; cv.width = Math.round(GM.W * GM.dpr); cv.height = Math.round(GM.H * GM.dpr);
  GM.zoom = clamp(Math.min(GM.W / 1000, GM.H / 620), GM.W > GM.H ? (GM.H <= 480 ? 0.95 : 0.74) : GM.W <= 600 ? 0.9 : 0.66, 2.1); LC = mk(GM.W / 4, GM.H / 4); lctx = LC.getContext('2d'); Art.cut = {};
  VIG = ctx.createRadialGradient(GM.W / 2, GM.H / 2, Math.min(GM.W, GM.H) * 0.42, GM.W / 2, GM.H / 2, Math.hypot(GM.W, GM.H) * 0.56); VIG.addColorStop(0, 'rgba(8,4,16,0)'); VIG.addColorStop(1, 'rgba(8,4,16,.62)');
}
const lum = () => S.opt.lum ?? (inp.mode === 'touch' ? 0.75 : 0.4);  // 画面の明るさ 0〜1（決めていなければスマホは明るめ）
const shadow = (g, x, y, r, a = 0.34) => { g.fillStyle = `rgba(6,3,12,${a})`; g.beginPath(); g.ellipse(x, y, r, r * 0.42, 0, 0, 7); g.fill(); };
function crescent(g, r, arc, k, c, flip, head) { // 斬撃の三日月（両端を細くする）
  const h = head === undefined ? clamp(k * 1.7, 0.08, 1) : Math.max(0.08, head), t0 = clamp(k * 1.5 - 0.5, 0, 0.9), A = u => (flip ? 1 : -1) * arc * (0.5 - (t0 + (h - t0) * u)), N = 18;
  g.globalAlpha = Math.max(0, 1 - k * k); g.beginPath(); for (let i = 0; i <= N; i++) g.lineTo(Math.cos(A(i / N)) * r, Math.sin(A(i / N)) * r);
  for (let i = N; i >= 0; i--) { const u = i / N, w = r * (1 - 0.36 * Math.sin(Math.PI * Math.pow(u, 1.6)) * (1 - k * 0.6)); g.lineTo(Math.cos(A(u)) * w, Math.sin(A(u)) * w); } g.closePath();
  const q = g.createRadialGradient(0, 0, r * 0.6, 0, 0, r); q.addColorStop(0, c + '00'); q.addColorStop(0.6, c); q.addColorStop(0.9, '#fff'); q.addColorStop(1, '#fff'); g.fillStyle = q; g.fill(); g.globalAlpha = 1;
}
// ----- 画像の主人公：武器は拳に持たせる。攻撃中は振りの角度に合う腕の絵に切り替える -----
const CARRY = { katana: 0.5, odachi: 0.3, yari: -1.2, yumi: 0.15, fuda: -0.5 }, GRIP = { katana: 4, odachi: 6, yari: 8, yumi: -10, fuda: 5 }, WS = 1.08;
const swingE = u => { const q = 1 - clamp(u * 3.4, 0, 1); return 1 - q * q; };  // 刀身と斬撃の光で同じ進み方を使う
const lift = q => q.own && (q.k === 'arrow' || q.k === 'card') && !q.small ? lerp(37, 16, clamp(q.t / 0.16, 0, 1)) : 16;
function heroImg(g, x, y) {
  const f = P.face, it = S.eq.weapon, w = it ? it.w : 'katana', W = Art.weaponF(w, it ? it.rar : 0), wt = WT[w], whirl = P.whirl > 0, act = (P.atk > 0 || whirl) && !P.dead && !!Art.im.hero_atk, run = P.run && !GM.leave && !act, hurt = P.flash > 0 && !act;
  const pr = P.atk > 0 ? clamp(1 - P.atk / P.atkL, 0, 1) : 0, wave = Math.sin(P.ph * TAU); let r, c, a, slide = 0;
  if (act) { // a：右向きに直した武器の角度（上がマイナス）
    a = whirl ? 0 : f > 0 ? P.aim : Math.PI - P.aim;
    if (whirl) ;
    else if (w === 'yari') slide = pr < 0.28 ? -16 * Math.sin(pr / 0.28 * Math.PI / 2) : lerp(-16, 26, Math.sin(clamp((pr - 0.28) * 2, 0, 1) * Math.PI));
    else if (w === 'fuda') a += P.done ? 0.25 : -1.1 * (0.3 + pr * 2.4);
    else if (w !== 'yumi') { const n = P.done ? (P.combo + 2) % 3 : P.combo; a += (n % 2 ? -1 : 1) * f * (P.done ? lerp(-wt.arc / 2, wt.arc / 2, swingE(pr - 0.28)) : -wt.arc / 2 - pr * 0.8); }
    a = Math.atan2(Math.sin(a), Math.cos(a)); r = P.back ? 1 : 0; c = a < -1.05 ? 0 : a < -0.3 ? 1 : a < 0.45 ? 2 : 3;
  } else { r = P.dead || hurt || !run ? 2 : P.back ? 1 : 0; c = P.dead ? (P.dead > 0.25 ? 3 : 2) : hurt ? 2 : run ? Math.floor(((P.ph % 1) + 1) % 1 * 4) : P.back ? 1 : 0; a = CARRY[w] + wave * (run ? 0.1 : 0.025); }
  const n = act ? 'hero_atk' : 'hero', M = SHEETS[n], h = r === 2 ? 74 : 73, z = h / M.f[r], s = Art.cell(n, r, c, h), H = Art.hand[(act ? 'A' : '') + r + '_' + c];
  const hit = P.atk > 0 && !wt.proj ? Math.sin(clamp(pr * 1.5, 0, 1) * Math.PI) : 0, q = Math.cos(GM.t * 24);
  g.save(); g.translate(x + Math.cos(P.aim) * hit * 4, y + Math.sin(P.aim) * hit * 2 - (run ? Math.abs(wave) * 2.5 : 0)); if (P.dash > 0) g.transform(1, 0, -0.22 * f, 0.94, 0, 0);
  g.scale(whirl && act ? (q < 0 ? -1 : 1) * Math.max(0.45, Math.abs(q)) : f, run || act ? 1 : 1 + wave * 0.012);
  const hx = H && (H[0] - M.w / 2) * z, hy = H && (H[1] - M.h + 4) * z, blade = () => { g.save(); g.translate(hx, hy); g.rotate(a); if (Math.cos(a) < 0) g.scale(1, -1); g.scale(WS, WS); g.translate((W.hand ? 0 : GRIP[w]) + slide, 0); put(g, W); g.restore(); };
  const behind = act && r === 1; if (behind) blade(); put(g, s);
  if (H && !P.dead && !behind) { blade(); g.save(); g.beginPath(); g.arc(hx, hy, 4.8, 0, TAU); g.clip(); put(g, s); g.restore(); }  // 柄の上に拳を重ね直す
  if (P.flash > 0.08) { g.globalAlpha = 0.6; put(g, s, 1); g.globalAlpha = 1; } g.restore();
}
function drawHero(g, x, y, o = {}) {
  if (Art.im.hero && !o.ghost) return heroImg(g, x, y);
  const run = P.run && !GM.leave, img = !!Art.im.hero, s = Art.heroF(run, o.back ?? P.back, o.ph ?? P.ph, o.ghost ? '' : P.dead > 0.25 ? 'dead' : P.dead || P.flash > 0 ? 'hurt' : ''), bob = img && run ? -Math.abs(Math.sin((o.ph ?? P.ph) * TAU)) * 2.5 : 0, br = img && !run ? 1 + Math.sin(P.ph * TAU) * 0.012 : 1, f = o.face ?? P.face, it = S.eq.weapon, w = it ? it.w : 'katana', W = Art.weaponF(w, it ? it.rar : 0), aim = P.aim;
  const wep = () => {
    g.save(); g.translate(x, y - 21); let a, d = 11; const wt = WT[w], pr = P.atk > 0 ? 1 - P.atk / P.atkL : -1;
    if (wt.proj) { a = aim; if (pr >= 0 && w === 'fuda') a += Math.sin(pr * Math.PI) * -0.8 * f; }
    else if (pr >= 0) { if (w === 'yari') { a = aim; d = 2 + Math.sin(clamp((pr - 0.12) * 1.6, 0, 1) * Math.PI) * 44; } else { const n = P.done ? (P.combo + 2) % 3 : P.combo; a = aim + (n % 2 ? -1 : 1) * (P.done ? lerp(-wt.arc / 2, wt.arc / 2, clamp((pr - 0.28) * 3.4, 0, 1)) : -wt.arc / 2 - pr); } }
    else a = f > 0 ? (w === 'yari' ? -0.9 : 0.75) : Math.PI - (w === 'yari' ? -0.9 : 0.75);
    if (P.whirl > 0) a = GM.t * 24;
    g.rotate(a); g.translate(d, 0); if (Math.cos(a) < 0) g.scale(1, -1); put(g, W); g.restore();
  };
  if (o.ghost) { g.save(); g.translate(x, y); g.scale(f, 1); put(g, s); g.restore(); return; }
  const bh = (P.atk > 0 || WT[w].proj) ? Math.sin(aim) < -0.35 : false; if (bh) wep();
  g.save(); g.translate(x, y + bob); if (P.dead && !img) { g.rotate(-f * Math.min(1.5, P.dead * 4)); } if (P.dash > 0) g.transform(1, 0, -0.22 * f, 0.94, 0, 0); g.scale(P.whirl > 0 ? Math.cos(GM.t * 24) : f, br); put(g, s); if (P.flash > 0.08) { g.globalAlpha = 0.6; put(g, s, 1); g.globalAlpha = 1; } g.restore(); if (!bh && !P.dead) wep();
}
function drawMob(g, e) {
  const XI = e.xi && Art.xs(e.xi, MOBS[e.k][2]), s = XI || Art.mobF(e.k, e.ph, e.st === 'wind' ? 2 : e.st === 'air' || e.st === 'rush' || (e.st === 'rec' && e.t > 0.1) ? 3 : e.st === 'idle' ? 0 : -1), wk = e.st === 'wind' ? 1 - e.t / e.tw : 0, f = e.face; let sx = 1, sy = 1, sh = 0, y = e.y - (e.z || 0); if (s.top) { if (e.T.fly) y -= 9 + Math.sin(GM.t * 3.2 + e.wob) * 3.5; else if (e.st === 'chase') y -= Math.abs(Math.sin(e.ph * TAU)) * (e.k === 'kasa' ? 9 : e.boss ? 3 : 2.5); else if (e.st === 'idle') sy = 1 + Math.sin(GM.t * 2.4 + e.wob) * 0.018; }
  if (e.st === 'wind') { sy = 1 - Math.sin(Math.min(1, wk * 1.3) * Math.PI / 2) * 0.13; sx = 2 - sy; sh = Math.sin(GM.t * 60) * wk * 1.6; } if (e.st === 'rec' && e.t > 0.2) { sy = 1.08; sx = 0.95; } if (e.st === 'air') sy = 1.1;
  shadow(g, e.x, e.y, e.r * 1.15 * (1 - (e.z || 0) / 420)); g.save();
  if (e.born > 0) { g.globalAlpha = 0.35; } if (e.af.length) { const c = EAFF[e.af[0]].c; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 + Math.sin(GM.t * 5) * 0.12; g.drawImage(Art.glow(c), e.x - e.r * 2.6, y - e.r * 3.4, e.r * 5.2, e.r * 5.2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  g.translate(e.x + sh, y); g.scale(f * sx * e.sc * (XI ? XI.fx : 1), sy * e.sc); if (e.tint && !XI) g.filter = e.tint; put(g, s); g.filter = 'none'; if (e.flash > 0.03) { g.globalAlpha = e.boss ? 0.35 : 0.7; put(g, s, 1); g.globalAlpha = 1; } if (e.st === 'wind' && wk > 0.5) { g.globalAlpha = (wk - 0.5) * 0.5; put(g, s, 1); } g.restore();
  if (e.frz > 0) { g.globalAlpha = 0.6; g.fillStyle = '#c8efff'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; const r = e.r * 1.25; g.beginPath(); g.moveTo(e.x - r, e.y + 5); g.lineTo(e.x - r * 0.8, e.y - r * 2.3); g.lineTo(e.x + r * 0.1, e.y - r * 3); g.lineTo(e.x + r * 0.9, e.y - r * 2); g.lineTo(e.x + r, e.y + 5); g.closePath(); g.fill(); g.stroke(); g.globalAlpha = 1; }
  if (e.stun > 0) for (let i = 0; i < 3; i++) { const a = GM.t * 6 + i * 2.1; g.fillStyle = '#ffe45c'; g.beginPath(); g.arc(e.x + Math.cos(a) * 14, y - s.bh * e.sc * 0.85 + Math.sin(a) * 4, 2.4, 0, 7); g.fill(); }
  if (!e.boss && e.hp < e.max || e.elite) { const w = e.elite ? 58 : 30, h = e.elite ? 5 : 3.4, yy = y - (s.top || s.bh * 0.9) * e.sc - 7; g.fillStyle = '#140c18'; g.fillRect(e.x - w / 2 - 1, yy - 1, w + 2, h + 2); g.fillStyle = e.elite ? '#ffb04a' : '#e5483b'; g.fillRect(e.x - w / 2, yy, w * clamp(e.hp / e.max, 0, 1), h); if (e.elite) { g.font = '700 11px "Yu Gothic UI","Hiragino Sans",sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#140c18'; g.strokeText(e.name, e.x, yy - 5); g.fillStyle = EAFF[e.af[0]].c; g.fillText(e.name, e.x, yy - 5); } }
}
function telegraph(g, z) {
  const k = clamp(z.t / z.dl, 0, 1); if (z.t < 0) return; const col = z.fx === 'blue' ? '90,200,255' : '255,70,50'; g.save(); g.translate(z.x, z.y); g.fillStyle = `rgba(${col},${0.13 + k * 0.1})`; g.strokeStyle = `rgba(${col},.85)`; g.lineWidth = 1.8;
  const path = r => { g.beginPath(); if (z.sh === 'circle') g.arc(0, 0, r, 0, 7); else if (z.sh === 'cone') { g.moveTo(0, 0); g.arc(0, 0, r, z.a - z.arc / 2, z.a + z.arc / 2); g.closePath(); } };
  if (z.sh === 'line') { g.rotate(z.a); g.fillRect(0, -z.wd / 2, z.len, z.wd); g.fillStyle = `rgba(${col},.28)`; g.fillRect(0, -z.wd / 2, z.len * k, z.wd); g.strokeRect(0, -z.wd / 2, z.len, z.wd); }
  else { path(z.r); g.fill(); g.stroke(); g.fillStyle = `rgba(${col},.3)`; path(z.r * k); g.fill(); } g.restore();
}
function drawShot(g, q) {
  const a = Math.atan2(q.vy, q.vx); g.save(); g.translate(q.x, q.y - lift(q));
  if (q.k === 'arrow') { g.rotate(a); ln(g, 'rgba(255,240,200,.35)', 4, 'M-44 0 L-10 0'); ln(g, '#6a3a22', 3, 'M-16 0 L12 0'); pa(g, '#fff', 'M10 -4 L20 0 L10 4Z'); pa(g, '#d8392f', 'M-18 -4 L-9 0 L-18 4Z'); }
  else if (q.k === 'card') { const s = q.small ? 0.7 : 1; g.rotate(a + Math.sin(q.t * 20) * 0.3); g.scale(s, s); pa(g, '#160f1c', 'M-13 -7 h26 v14 h-26Z'); pa(g, '#fbf6ec', 'M-11.5 -5.5 h23 v11 h-23Z'); ln(g, '#d8392f', 1.8, 'M-8 0 L8 0 M-3 -3 L-3 3 M3 -3 L3 3'); }
  else if (q.k === 'wheel') { g.rotate(q.t * 16); for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); pa(g, i % 2 ? '#ff7a2a' : '#ffb84a', 'M10 -8 C20 -10 26 0 24 8 C20 4 14 6 10 8Z'); } ln(g, '#3a1a10', 5, 'M-15 0 A15 15 0 1 0 15 0 A15 15 0 1 0 -15 0'); ln(g, '#ffd36b', 2.6, 'M-14 0 L14 0 M0 -14 L0 14'); }
  else if (q.k === 'wave') { g.rotate(a); g.translate(-30, 0); crescent(g, 62, 2, q.t / q.life * 0.6, '#ff7a2a', false); }
  else if (q.k === 'needle') { g.rotate(a); ln(g, '#160f1c', 5, 'M-9 0 L9 0'); ln(g, '#d8f0a8', 2.6, 'M-9 0 L9 0'); }
  else if (q.k === 'water') { g.rotate(a); el(g, '#0e3a4a', 0, 0, q.r + 4, q.r + 1.5); el(g, '#5fd0e8', 0, 0, q.r + 2, q.r - 0.5); el(g, '#e8fcff', 3, -2.4, 3.4, 2); }
  else if (q.k === 'web') { g.rotate(q.t * 5); el(g, 'rgba(255,255,255,.25)', 0, 0, q.r); ln(g, '#fff', 1.7, 'M-13 0 L13 0 M0 -13 L0 13 M-9 -9 L9 9 M-9 9 L9 -9 M-8 0 L0 -8 L8 0 L0 8Z'); }
  else { g.rotate(a); el(g, '#5a1408', 0, 0, q.r + 3); pa(g, '#ff6a2a', `M${-q.r * 2.6} 0 Q0 ${-q.r * 1.5} ${q.r} ${-q.r * 0.6} A${q.r} ${q.r} 0 0 1 ${q.r} ${q.r * 0.6} Q0 ${q.r * 1.5} ${-q.r * 2.6} 0Z`); el(g, '#ffd06a', 1, 0, q.r * 0.75); el(g, '#fffbe0', 2, 0, q.r * 0.4); }
  g.restore();
}
function drawProp(g, p) {
  if (p.k === 'onsen' && !Art.im.items) { g.save(); g.translate(p.x, p.y); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU; el(g, '#241c26', Math.cos(a) * 56, Math.sin(a) * 34, 13, 10); el(g, ['#8d8a86', '#77747a', '#a09c94'][i % 3], Math.cos(a) * 56, Math.sin(a) * 34 - 2, 11, 8); } el(g, p.used ? '#5a7a80' : '#7fd8d8', 0, 0, 49, 28); el(g, p.used ? '#6a8a90' : '#b8f4ee', -8, -5, 28, 11); g.restore(); if (!p.used && Math.random() < 0.12) part({ k: 'puff', x: p.x + rnd(-36, 36), y: p.y + rnd(-10, 10), z: 5, vz: 26, r: rnd(7, 13), c: 'rgba(255,255,255,.2)', life: 1.5 }); return; }
  if (p.k === 'onsen') { const s = Art.item(p.used ? 'onsenX' : 'onsen'); if (s) { g.save(); g.translate(p.x, p.y + s.bh / 2); put(g, s); g.restore(); } if (!p.used && Math.random() < 0.12) part({ k: 'puff', x: p.x + rnd(-36, 36), y: p.y + rnd(-10, 10), z: 5, vz: 26, r: rnd(7, 13), c: 'rgba(255,255,255,.2)', life: 1.5 }); return; }
  if (p.k === 'xnpc') { const X = Art.xs(p.n, 76), s = X || Art.propF(p.ph); shadow(g, p.x, p.y, 15); g.save(); g.translate(p.x, p.y); if (!X && p.ph === 'shrine') g.scale(0.8, 0.8); put(g, s); g.restore(); if (p.n === 'shoya' && shoyaAlert()) { const y = p.y - (X ? 92 : 64) + Math.sin(GM.t * 4) * 3; el(g, '#140c18', p.x, y, 11); el(g, '#ffd36b', p.x, y, 9); g.fillStyle = '#140c18'; g.font = '900 14px sans-serif'; g.textAlign = 'center'; g.fillText('!', p.x, y + 5); } return; }
  if (p.k === 'jar') { const X = Art.xs('jar', 64); shadow(g, p.x, p.y, 24); g.save(); g.translate(p.x, p.y); if (p.used) g.globalAlpha = 0.45; if (X) put(g, X); else { g.scale(1.75, 1.75); g.filter = 'hue-rotate(235deg) saturate(1.5)'; put(g, Art.propF('pot')); g.filter = 'none'; pa(g, '#fbf6ec', 'M-4 -24 h8 v13 h-8Z'); ln(g, '#d8392f', 1.2, 'M0 -22 v9 M-2 -19 h4'); } g.restore(); if (!p.used && Math.random() < 0.06) part({ x: p.x + rnd(-10, 10), y: p.y, z: 50, vz: 30, r: rnd(2, 4), c: '#c79bff', life: 0.9, add: 1 }); return; }
  if (p.k === 'shop') { const X = Art.xs('stall', 96); if (X) { g.save(); g.translate(p.x + 34, p.y - 8); put(g, X); g.restore(); } else { g.fillStyle = '#7a3a2a'; g.beginPath(); g.ellipse(p.x + 30, p.y + 2, 34, 12, 0, 0, 7); g.fill(); for (let i = 0; i < 3; i++) { g.save(); g.translate(p.x + 14 + i * 16, p.y + 4); g.scale(0.7, 0.7); put(g, Art.propF(i === 1 ? 'crate' : 'pot')); g.restore(); } } shadow(g, p.x, p.y, 15); g.save(); g.translate(p.x, p.y); put(g, Art.propF('trader')); g.restore(); return; }
  const s = Art.propF(p.k); if (p.k !== 'torii') shadow(g, p.x, p.y, p.k === 'house' ? 88 : (p.r || 12) * 1.15); g.save(); g.translate(p.x, p.y); if (p.k === 'torii') g.scale(1.25, 1.25); if (p.used && p.k === 'shrine') g.globalAlpha = 0.75; put(g, s); g.restore();
}
function drawLoot(g, l) {
  const y = l.y - l.z; shadow(g, l.x, l.y, 7, 0.3);
  if (l.k === 'gold') { const w = Math.abs(Math.cos(GM.t * 5 + l.x)) * 5 + 1.5; el(g, '#4a2c08', l.x, y - 6, w + 1.5, 7); el(g, '#ffd24a', l.x, y - 6, w, 5.5); if (w > 4) pa(g, '#a86a10', `M${l.x - 1.5} ${y - 7.5} h3 v3 h-3Z`); return; }
  if (l.k === 'heart') { el(g, '#4a1a10', l.x, y - 9, 11); el(g, '#fbf0dc', l.x, y - 9, 9.5); el(g, '#e88a9a', l.x, y - 9, 5); return; }
  if (l.k === 'shard') { g.save(); g.translate(l.x, y - 8); pa(g, '#14283a', 'M0 -12 L11 0 L0 12 L-11 0Z'); pa(g, '#8fd4ff', 'M0 -9 L8 0 L0 9 L-8 0Z'); pa(g, '#fff', 'M0 -9 L-8 0 L0 0Z'); g.restore(); return; }
  const R = RAR[l.it.rar], bob = l.z ? 0 : Math.sin(GM.t * 3 + l.x) * 2;
  if (l.it.rar > 0) { const h = [0, 34, 80, 230, 280][l.it.rar], w = [0, 7, 10, 20, 26][l.it.rar] * (1 + Math.sin(GM.t * 4) * 0.12), q = g.createLinearGradient(0, l.y - h, 0, l.y); q.addColorStop(0, R.c + '00'); q.addColorStop(1, R.c + 'cc'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(l.x - w / 2, l.y - h, w, h); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(l.x - w / 8, l.y - h * 0.8, w / 4, h * 0.8); g.restore(); if (l.it.rar >= 3 && Math.random() < 0.25) part({ x: l.x + rnd(-14, 14), y: l.y, vz: 70, r: rnd(1.5, 3), c: R.c, life: 0.9, add: 1 }); }
  if (!l.im) { l.im = new Image(); l.im.src = Art.icon(l.it); } if (l.im.complete) g.drawImage(l.im, l.x - 17, y - 28 + bob, 34, 34);
  if (l.z === 0 && l.it.rar > 0) { g.font = '700 11px "Yu Gothic UI","Hiragino Sans",sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#140c18'; g.strokeText(l.it.n, l.x, y - 34); g.fillStyle = R.c; g.fillText(l.it.n, l.x, y - 34); }
}
function drawPart(g, p) {
  const k = p.t / p.life, y = p.y - p.z; g.globalAlpha = 1 - k * k;
  if (p.k === 'ring') { g.strokeStyle = p.c; g.lineWidth = 7 * (1 - k) + 0.5; g.beginPath(); g.ellipse(p.x, y, p.r * (0.35 + 0.65 * Math.sqrt(k)), p.r * (0.35 + 0.65 * Math.sqrt(k)) * 0.92, 0, 0, 7); g.stroke(); }
  else if (p.k === 'flash') { g.globalCompositeOperation = 'lighter'; g.drawImage(Art.glow(p.c), p.x - p.r, y - p.r, p.r * 2, p.r * 2); g.globalCompositeOperation = 'source-over'; }
  else if (p.k === 'puff') { g.fillStyle = p.c; g.beginPath(); g.arc(p.x, y - k * 8, p.r * (0.6 + k), 0, 7); g.fill(); }
  else if (p.k === 'claw') { g.save(); g.translate(p.x, y - 14); g.rotate(p.a); crescent(g, p.r, p.arc, k, p.c, false); g.restore(); }
  else if (p.k === 'ghost') { g.globalAlpha = 0.35 * (1 - k); g.globalCompositeOperation = 'lighter'; drawHero(g, p.x, p.y, { ghost: 1, face: p.face }); g.globalCompositeOperation = 'source-over'; }
  else if (p.k === 'shardi') { g.fillStyle = p.c; g.beginPath(); g.moveTo(p.x - p.r * 0.35, y); g.lineTo(p.x, y - p.r * 2.4 * Math.min(1, k * 8)); g.lineTo(p.x + p.r * 0.35, y); g.fill(); }
  else { if (p.add || p.k === 'soul') g.globalCompositeOperation = 'lighter'; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, y, p.r * (1 - k * 0.7), 0, 7); g.fill(); if (p.k === 'soul') g.drawImage(Art.glow('#8fd4ff'), p.x - 12, y - 12, 24, 24); g.globalCompositeOperation = 'source-over'; }
  g.globalAlpha = 1;
}
function draw(dt) {
  const g = ctx, F = GM.fl; if (!F) return; g.imageSmoothingQuality = 'high'; const W = GM.W, H = GM.H, Z = GM.zoom;
  const lk = inp.mode === 'mouse' && GM.state === 'play' ? 0.13 : 0, B = inp.mode === 'touch' && GM.bossE, tx = P.x + (inp.aimX - P.x) * lk + (B ? clamp((B.x - P.x) * 0.35, -120, 120) : 0), ty = P.y - 10 + (inp.aimY - P.y) * lk + (B ? clamp((B.y - P.y) * 0.4, -90, 90) : 0), q = 1 - Math.pow(0.0008, dt); GM.camx = lerp(GM.camx, tx, q); GM.camy = lerp(GM.camy, ty, q);
  const sx = GM.shake > 0.2 ? rnd(-1, 1) * GM.shake : 0, sy = GM.shake > 0.2 ? rnd(-1, 1) * GM.shake : 0, cx = GM.camx + sx, cy = GM.camy + sy, D = GM.dpr * Z;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = F.z.cap; g.fillRect(0, 0, cv.width, cv.height); const ox = Math.round(cv.width / 2 - cx * D), oy = Math.round(cv.height / 2 - cy * D); g.setTransform(D, 0, 0, D, ox, oy);
  const x0 = cx - W / 2 / Z, y0 = cy - H / 2 / Z, x1 = cx + W / 2 / Z, y1 = cy + H / 2 / Z, C = 8 * TS, vis = (x, y, m = 90) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m * 2; GM.view = { x0, y0, Z };
  for (let j = Math.floor(y0 / C); j <= Math.floor(y1 / C); j++) for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) g.drawImage(F.chunk(i, j), i * C, j * C, C + 0.5, C + 0.5);
  for (const d of decals) if (vis(d.x, d.y)) { g.globalAlpha = 0.42 * clamp(1 - (d.t - 14) / 10, 0, 1); g.fillStyle = d.c; for (let i = 0; i < 5; i++) { const a = d.s + i * 1.9; g.beginPath(); g.ellipse(d.x + Math.cos(a) * d.r * 0.5, d.y + Math.sin(a) * d.r * 0.3, d.r * (0.35 + (i % 3) * 0.14), d.r * (0.2 + (i % 2) * 0.09), a, 0, 7); g.fill(); } g.globalAlpha = 1; }
  for (const l of F.lamps) if (vis(l.x, l.y)) { const s = Art.propF('lamp'); g.save(); g.translate(l.x, l.y + 12); g.rotate(Math.sin(GM.t * 1.4 + l.s) * 0.05); g.scale(0.85, 0.85); put(g, s); g.restore(); }
  for (const z of zones) telegraph(g, z);
  for (const f of fires) if (f.k === 'sword' && f.dl > 0) { const h = f.dl * 900; g.fillStyle = 'rgba(255,120,160,.25)'; g.beginPath(); g.ellipse(f.x, f.y, 20, 9, 0, 0, 7); g.fill(); if (h < 260) { g.save(); g.translate(f.x, f.y - h); g.rotate(Math.PI / 2); g.translate(-44, 0); put(g, Art.weaponF('katana', 4)); g.restore(); } } else if (f.k === 'sword') { g.save(); g.globalAlpha = clamp(f.life * 2, 0, 1); g.translate(f.x, f.y - 40); g.rotate(Math.PI / 2 + 0.1); put(g, Art.weaponF('katana', 4)); g.restore(); }
  const L = []; for (const p of props) if (!p.dead && vis(p.x, p.y, 170)) L.push([p.k === 'onsen' ? -1e9 : p.y, 0, p]); for (const e of mobs) if (vis(e.x, e.y, 150)) L.push([e.y, 1, e]); for (const l of loot) if (vis(l.x, l.y, 260)) L.push([l.y, 2, l]); for (const c of clones) L.push([c.y, 3, c]); L.push([P.y, 4, P]); L.sort((a, b) => a[0] - b[0]);
  for (const [, k, o] of L) if (k === 0) drawProp(g, o); else if (k === 1) drawMob(g, o); else if (k === 2) drawLoot(g, o); else if (k === 3) { g.globalAlpha = 0.6 * clamp(o.life, 0, 1); g.save(); g.translate(o.x, o.y); g.scale(o.face, 1); put(g, Art.heroF(true, false, o.ph)); g.restore(); g.globalAlpha = 1; } else { shadow(g, P.x, P.y, 15); drawHero(g, P.x, P.y); }
  // 斬撃
  if (P.sl && !WT[P.sl.w].proj) { const s = P.sl, w = WT[s.w], k = s.t / 0.2, last = s.c === 2, it = S.eq.weapon, c = P.asura > 0 ? '#ff5a4a' : it && it.rar > 1 ? RAR[it.rar].c : '#a8dcff'; g.save(); g.translate(P.x, P.y - 27); g.rotate(s.a); if (s.w === 'yari') { const R = w.range * s.ar * (last ? 1.15 : 1); g.globalAlpha = 1 - k; const q = g.createLinearGradient(10, 0, R, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.7, c); q.addColorStop(1, '#fff'); g.fillStyle = q; for (const o of last ? [-0.22, 0, 0.22] : [0]) { g.save(); g.rotate(o); g.beginPath(); g.moveTo(10, -3); g.quadraticCurveTo(R * 0.7, -15 * (1 - k), R, 0); g.quadraticCurveTo(R * 0.7, 15 * (1 - k), 10, 3); g.fill(); g.restore(); } } else crescent(g, w.range * s.ar * (last ? 1.15 : 1) + 4, w.arc * (last ? 1.25 : 1), k, c, s.c % 2 === 1, swingE(s.t / s.L)); g.restore(); }
  if (P.whirl > 0) { g.save(); g.translate(P.x, P.y - 14); g.scale(1, 0.9); for (let i = 0; i < 3; i++) { g.save(); g.rotate(GM.t * 22 + i * 2.1); crescent(g, (P.whR || 112) * (0.75 + i * 0.13), 1.9, 0.35, S.eq.weapon && S.eq.weapon.rar > 1 ? RAR[S.eq.weapon.rar].c : '#9fe8ff', false); g.restore(); } g.restore(); }
  for (const s of shots) if (vis(s.x, s.y)) drawShot(g, s); for (const p of parts) if (vis(p.x, p.y, p.r + 60)) drawPart(g, p);
  for (const b of beams) { const k = 1 - b.t / b.life; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round'; const n = b.zig ? 7 : 1; g.beginPath(); g.moveTo(b.x0, b.y0); const pp = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) * 0.09; for (let i = 1; i < n; i++) g.lineTo(lerp(b.x0, b.x1, i / n) + rnd(-pp, pp), lerp(b.y0, b.y1, i / n) + rnd(-pp, pp)); g.lineTo(b.x1, b.y1); g.globalAlpha = k * 0.45; g.strokeStyle = b.c; g.lineWidth = (b.w || 3) * 3; g.stroke(); g.globalAlpha = k; g.lineWidth = b.w || 3; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = (b.w || 3) * 0.4; g.stroke(); g.restore(); }
  // 光と影（1/4 の解像度で乗算）
  const lw = LC.width, lh = LC.height, ls = Z / 4; lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.globalCompositeOperation = 'source-over'; lctx.fillStyle = F.z.amb; lctx.fillRect(0, 0, lw, lh); const lu = lum(); lctx.fillStyle = `rgba(236,232,246,${lu * 0.75})`; lctx.fillRect(0, 0, lw, lh); lctx.globalCompositeOperation = 'lighter'; const LX = x => (x - x0) * ls, LY = y => (y - y0) * ls;
  const lit = (x, y, r, c, a = 1) => { if (!vis(x, y, r)) return; lctx.globalAlpha = a; r *= ls; lctx.drawImage(Art.glow(c), LX(x) - r, LY(y) - r, r * 2, r * 2); };
  lit(P.x, P.y - 20, 420, '#c8c0d8', 0.72); lit(P.x, P.y - 20, 190, '#fff0d8', 0.3); if (P.asura > 0) lit(P.x, P.y, 260, '#ff5a4a', 0.6);
  for (const l of F.lamps) lit(l.x, l.y + 10, 250 + Math.sin(GM.t * 7 + l.s) * 9, F.z.lamp, 0.75); for (const p of props) if (!p.dead && (p.lit || p.use)) lit(p.x, p.y - 20, p.k === 'lamp' ? 230 : 210, p.k === 'curse' || p.k === 'jar' ? '#a05aff' : p.k === 'well' ? '#8fd4ff' : p.k === 'onsen' ? '#a8fff0' : F.z.lamp, 0.6);
  for (const e of mobs) if (e.T.light) lit(e.x, e.y - 24, e.boss ? 330 : 165, e.T.light, 0.6); for (const s of shots) if (s.k === 'ember' || s.k === 'wheel' || s.k === 'wave') lit(s.x, s.y - 10, 135, '#ff8a3c', 0.6); for (const f of fires) if (f.k === 'fire') lit(f.x, f.y, 110, '#ff7a2a', 0.45); for (const l of loot) if (l.k === 'item' && l.it.rar > 1) lit(l.x, l.y - 10, 130, RAR[l.it.rar].c, 0.6); for (const p of parts) if (p.k === 'flash') lit(p.x, p.y, p.r * 2, p.c, 1 - p.t / p.life); for (const b of beams) lit(b.x1, b.y1, 170, b.c, 0.6);
  lctx.globalAlpha = 1; g.setTransform(GM.dpr, 0, 0, GM.dpr, 0, 0); g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true; g.drawImage(LC, 0, 0, W, H); if (lu > 0.2) { g.globalCompositeOperation = 'color-dodge'; const v = Math.round((lu - 0.2) * 110); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, 0, W, H); } g.globalCompositeOperation = 'lighter'; const sxy = (x, y) => [(x - x0) * Z, (y - y0) * Z];
  const halo = (x, y, r, c, a) => { if (!vis(x, y, r)) return; const [X, Y] = sxy(x, y); g.globalAlpha = a; r *= Z; g.drawImage(Art.glow(c), X - r, Y - r, r * 2, r * 2); };
  for (const l of F.lamps) halo(l.x, l.y - 4, 58, F.z.lamp, 0.5); for (const p of props) if (p.k === 'lamp') halo(p.x, p.y - 20, 60, F.z.lamp, 0.5); for (const e of mobs) if (e.T.light && !e.boss) halo(e.x, e.y - 26, 46, e.T.light, 0.42); for (const s of shots) halo(s.x, s.y - lift(s), s.r * 3.4, s.own ? (s.el === 'fire' ? '#ff8a3c' : '#ffe9b0') : s.k === 'water' ? '#5fd0e8' : s.k === 'web' ? '#ffffff' : '#ff7a3a', 0.42); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 - lu * 0.95; g.fillStyle = VIG; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  // 数字
  g.textAlign = 'center'; for (const t of texts) { const [X, Y] = sxy(t.x, t.y), k = t.t / t.life, s = t.sz * (t.crit ? 1 + Math.max(0, 0.6 - k * 5) : 1) * Math.max(0.85, Z * 0.95); g.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1; g.font = `900 ${s.toFixed(1)}px "Yu Gothic UI","Hiragino Sans",sans-serif`; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = 'rgba(18,8,22,.9)'; g.strokeText(t.s, X, Y); g.fillStyle = t.c; g.fillText(t.s, X, Y); } g.globalAlpha = 1;
  if (GM.near) { const [X, Y] = sxy(GM.near.x, GM.near.y + (GM.near.k === 'onsen' ? 46 : 20)); g.font = '700 14px "Yu Gothic UI","Hiragino Sans",sans-serif'; const s = (inp.mode === 'mouse' || inp.mode === 'key' ? 'F　' : '') + GM.near.lb, w = g.measureText(s).width + 24; g.fillStyle = 'rgba(18,10,26,.86)'; g.beginPath(); g.roundRect(X - w / 2, Y, w, 28, 5); g.fill(); g.strokeStyle = '#ffd36b'; g.lineWidth = 1.2; g.stroke(); g.fillStyle = '#fff2d8'; g.fillText(s, X, Y + 19); }
  if (GM.hurt > 0) { g.strokeStyle = `rgba(230,40,40,${GM.hurt * 0.4})`; g.lineWidth = 34; g.strokeRect(0, 0, W, H); } if (P.hp < P.max * 0.3 && !P.dead) { g.strokeStyle = `rgba(230,40,40,${0.2 + Math.sin(GM.t * 6) * 0.1})`; g.lineWidth = 22; g.strokeRect(0, 0, W, H); } if (GM.fade > 0) { g.fillStyle = `rgba(8,4,14,${clamp(GM.fade, 0, 1)})`; g.fillRect(0, 0, W, H); } if (GM.leave) { g.fillStyle = `rgba(8,4,14,${clamp(1 - GM.leave.t / 0.7, 0, 1)})`; g.fillRect(0, 0, W, H); }
}
// ----- 地図 -----
const MM = document.getElementById('mm'), mx2 = MM.getContext('2d'); let MB = null;
function minimap() {
  const F = GM.fl, k = 4; if (!F) return; if (GM.mapDirty || !MB || MB.f !== F) { if (!MB || MB.f !== F) { MB = mk(F.w * k, F.h * k); MB.f = F; } const g = MB.getContext('2d'); g.clearRect(0, 0, MB.width, MB.height); for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) if (F.seen[y * F.w + x]) { if (F.at(x, y)) { g.fillStyle = 'rgba(150,170,205,.62)'; g.fillRect(x * k, y * k, k, k); } else if (F.at(x, y + 1) || F.at(x, y - 1) || F.at(x - 1, y) || F.at(x + 1, y)) { g.fillStyle = 'rgba(235,240,255,.85)'; g.fillRect(x * k, y * k, k, k); } } GM.mapDirty = false; }
  const w = MM.width, h = MM.height, big = MM.classList.contains('big'), g = mx2; g.clearRect(0, 0, w, h); const s = big ? Math.min(w / MB.width, h / MB.height) : 1.15; const px = P.x / TS * k, py = P.y / TS * k, X = x => big ? (w - MB.width * s) / 2 + x * s : w / 2 + (x - px) * s, Y = y => big ? (h - MB.height * s) / 2 + y * s : h / 2 + (y - py) * s; g.imageSmoothingEnabled = false; g.drawImage(MB, X(0), Y(0), MB.width * s, MB.height * s);
  const dot = (o, c, r) => { const tx = Math.floor(o.x / TS), ty = Math.floor(o.y / TS); if (!F.seen[ty * F.w + tx]) return; g.fillStyle = '#140c18'; g.beginPath(); g.arc(X(o.x / TS * k), Y(o.y / TS * k), r + 1.2, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(X(o.x / TS * k), Y(o.y / TS * k), r, 0, 7); g.fill(); };
  for (const p of props) if (p.use && !p.used) dot(p, p.k === 'well' ? '#6ad8ff' : p.k === 'curse' || p.k === 'jar' ? '#b06aff' : p.k === 'shop' ? '#7dffb0' : '#ffd36b', p.k === 'well' ? 5 : 3.5); for (const e of mobs) if (e.st !== 'idle' || e.elite) dot(e, e.elite || e.boss ? '#ffa03c' : '#ff5a4a', e.elite || e.boss ? 4 : 2); for (const l of loot) if (l.k === 'item' && l.it.rar > 1) dot(l, RAR[l.it.rar].c, 3.5); dot(P, '#fff', 3.5);
}
