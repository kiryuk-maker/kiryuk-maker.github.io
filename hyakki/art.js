'use strict';
// ===== 絵（形を描いてから縁取りと陰影を自動で付ける） =====
const el = (g, c, x, y, rx, ry = rx, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };
const pa = (g, c, d) => { g.fillStyle = c; g.fill(new Path2D(d)); };
const ln = (g, c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
const INK = '#160f1c';
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
const SS = 3;
// box: [左, 上, 幅, 高さ]（足元が原点）
function sprite(box, fn, o = {}) {
  const [bx, by, bw, bh] = box, S = o.s || SS, W = bw * S, H = bh * S, a = mk(W, H), g = a.getContext('2d');
  g.scale(S, S); g.translate(-bx, -by); fn(g); g.setTransform(1, 0, 0, 1, 0, 0);
  if (!o.flat) {
    g.globalCompositeOperation = 'source-atop';
    let l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, 'rgba(255,240,215,.16)'); l.addColorStop(0.5, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(20,10,50,.38)'); g.fillStyle = l; g.fillRect(0, 0, W, H);
    l = g.createLinearGradient(0, 0, W, 0); l.addColorStop(0.35, 'rgba(20,10,50,.2)'); l.addColorStop(0.7, 'rgba(20,10,50,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H);
  }
  const sil = (c) => { const m = mk(W, H), q = m.getContext('2d'); q.drawImage(a, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = c; q.fillRect(0, 0, W, H); return m; };
  const dk = sil(o.ink || INK), out = mk(W, H), q = out.getContext('2d'), k = (o.ol ?? 1.5) * S;
  if (k) for (let i = 0; i < 12; i++) q.drawImage(dk, Math.cos(i / 12 * TAU) * k, Math.sin(i / 12 * TAU) * k);
  q.drawImage(a, 0, 0);
  const wh = mk(W, H), wq = wh.getContext('2d'); wq.drawImage(out, 0, 0); wq.globalCompositeOperation = 'source-in'; wq.fillStyle = '#fff'; wq.fillRect(0, 0, W, H);
  return { c: out, w: wh, bx, by, bw, bh };
}
const put = (g, s, white) => g.drawImage(white ? s.w : s.c, s.bx, s.by, s.bw, s.bh);

// ----- 主人公 -----
function hero(g, p, run, back) {
  const s = Math.sin(p * TAU), c = Math.cos(p * TAU), b = run ? Math.abs(c) * 2.4 : (s + 1) * 0.6, y = -b, sw = run ? s : s * 0.12;
  // 髪の束と襟巻き（後ろへ流れる）
  const f = run ? 1 : 0.35, w1 = Math.sin(p * TAU + 1) * 3, w2 = Math.sin(p * TAU + 2) * 4;
  const tail = () => pa(g, '#2b2440', `M-6 ${-48 + y} C-16 ${-52 + y} ${-20 - 8 * f} ${-44 + y + w1} ${-22 - 10 * f} ${-26 + y + w2} C${-17 - 5 * f} ${-30 + y + w1} -12 ${-32 + y} -5 ${-39 + y}Z`);
  const scarf = () => { pa(g, '#d8392f', `M-3 ${-29 + y} C${-12 - 6 * f} ${-32 + y + w1} ${-18 - 10 * f} ${-26 + y - w1} ${-23 - 13 * f} ${-27 + y + w2} L${-22 - 11 * f} ${-20 + y + w2} C${-16 - 6 * f} ${-20 + y} -10 ${-22 + y} -2 ${-24 + y}Z`); pa(g, '#a8242c', `M-3 ${-27 + y} C-10 ${-26 + y} ${-14 - 5 * f} ${-20 + y} ${-17 - 9 * f} ${-17 + y + w1} L${-13 - 8 * f} ${-14 + y + w1} C-10 ${-19 + y} -6 ${-22 + y} -1 ${-23 + y}Z`); };
  if (!back) { tail(); scarf(); }
  // 足
  for (const q of [-1, 1]) { const o = sw * q; ln(g, '#e9d9c4', 5, `M${q * 3.5} -11 L${q * 3.5 + o * 7} ${-3 - Math.max(0, -o) * 5}`); el(g, '#3a2a2a', q * 3.5 + o * 7 + 1.4, -1.8 - Math.max(0, -o) * 5, 4.6, 2.3); }
  // 袴
  pa(g, '#33406f', `M-7.5 ${-21 + y} L7.5 ${-21 + y} C10 ${-15 + y} ${11 + sw * 2} -9 ${10 + sw * 3} -6.5 L1 -7.5 L${-10 + sw * 3} -6.5 C${-11 + sw * 2} -9 -10 ${-15 + y} -7.5 ${-21 + y}Z`);
  ln(g, '#253058', 1.1, `M-3 ${-19 + y} L${-4 + sw * 2} -8 M3 ${-19 + y} L${4 + sw * 2} -8 M0 ${-19 + y} L${sw * 2} -8`);
  // 着物
  pa(g, '#f3ece0', `M-8 ${-31 + y} C-10 ${-27 + y} -9 ${-22 + y} -7.6 ${-19.5 + y} L7.6 ${-19.5 + y} C9 ${-22 + y} 10 ${-27 + y} 8 ${-31 + y}Z`);
  if (!back) { ln(g, '#d8392f', 1.5, `M-3 ${-31 + y} L3 ${-24 + y} M5.5 ${-31 + y} L-1 ${-22.5 + y}`); }
  pa(g, '#d8392f', `M-8 ${-22.5 + y} L8 ${-22.5 + y} L8 ${-18.8 + y} L-8 ${-18.8 + y}Z`); el(g, '#ffd36b', 0, -20.6 + y, 1.9);
  // 奥の袖
  pa(g, '#e3d8ca', `M-8 ${-30 + y} C-14 ${-28 + y} -14 ${-20 + y + sw * 2} -12.5 ${-17.5 + y + sw * 2} L-7 ${-19 + y}Z`); ln(g, '#d8392f', 1.3, `M-13 ${-18.6 + y + sw * 2} L-7.6 ${-20 + y}`);
  // 襟巻きの首まわり
  pa(g, '#e5483b', `M-8.5 ${-33 + y} C-5 ${-27 + y} 5 ${-27 + y} 9 ${-33 + y} L7 ${-28 + y} C3 ${-24.5 + y} -4 ${-24.5 + y} -7 ${-28 + y}Z`);
  // 頭
  if (back) {
    el(g, '#f6d6b8', -11, -42 + y, 2.6, 3.4); el(g, '#f6d6b8', 11, -42 + y, 2.6, 3.4);
    el(g, '#2b2440', 0, -45 + y, 13.2, 13); pa(g, '#2b2440', `M-13 ${-44 + y} C-12 ${-33 + y} -5 ${-31 + y} 0 ${-32 + y} C5 ${-31 + y} 12 ${-33 + y} 13 ${-44 + y}Z`);
    ln(g, '#463b66', 1.6, `M-8 ${-52 + y} C-3 ${-57 + y} 4 ${-57 + y} 8 ${-52 + y}`); scarf();
    pa(g, '#2b2440', `M-5 ${-50 + y} C-12 ${-40 + y} ${-9 - 6 * f} ${-28 + y} ${-8 - 9 * f} ${-18 + y + w2} C-2 ${-24 + y} 4 ${-32 + y} 5 ${-50 + y}Z`); ln(g, '#d8392f', 3, `M-4.5 ${-50 + y} L4.5 ${-50 + y}`);
  } else {
    el(g, '#2b2440', -1, -46 + y, 13.4, 12.8); el(g, '#fbe0c6', 1.6, -42.4 + y, 11, 10.2);
    el(g, '#f3b9a4', -4, -38 + y, 2.2, 1.3); el(g, '#f3b9a4', 9.6, -38 + y, 1.9, 1.3);
    // 目
    for (const [x, k] of [[-1.6, 1], [7.4, 0.86]]) { el(g, '#fff', x, -42 + y, 2.7 * k, 3.5); el(g, '#8a2f3a', x + 0.6, -41.7 + y, 2 * k, 3); el(g, '#1c1020', x + 0.7, -41.4 + y, 1.1 * k, 1.9); el(g, '#fff', x + 0.1, -43.1 + y, 0.8, 0.9); ln(g, '#241a30', 1.3, `M${x - 2.8 * k} ${-44.4 + y} Q${x} ${-46.6 + y} ${x + 2.9 * k} ${-44.6 + y}`); }
    ln(g, '#b8645a', 0.9, `M2.6 ${-36.2 + y} Q4 ${-35.3 + y} 5.2 ${-36.3 + y}`);
    // 前髪
    pa(g, '#352c50', `M-13.6 ${-44 + y} C-15 ${-59 + y} 4 ${-63 + y} 11 ${-53 + y} C13.6 ${-49 + y} 13.4 ${-44 + y} 12.6 ${-41 + y} C11.6 ${-44 + y} 10.6 ${-46 + y} 9.4 ${-47.6 + y} C8.8 ${-46 + y} 7.6 ${-45 + y} 6.4 ${-44.6 + y} C6 ${-46.5 + y} 5 ${-48 + y} 3.8 ${-49 + y} C2 ${-46.4 + y} -1.6 ${-44.6 + y} -5 ${-44.4 + y} C-6.4 ${-42 + y} -7 ${-38.6 + y} -7.4 ${-34.6 + y} C-11.4 ${-36 + y} -13.4 ${-39.5 + y} -13.6 ${-44 + y}Z`);
    ln(g, '#6d5f9c', 1.8, `M-7 ${-54 + y} C-3 ${-57.4 + y} 3 ${-57.4 + y} 7 ${-54.4 + y}`);
    // 頭の横の狐面
    pa(g, '#fbf6ec', `M-15 ${-57 + y} L-13 ${-51 + y} L-8 ${-52.6 + y} L-4 ${-59 + y} L-3.6 ${-51 + y} C-3.6 ${-46.6 + y} -7 ${-44 + y} -9.6 ${-43.4 + y} C-13 ${-45 + y} -15.6 ${-50 + y} -15 ${-57 + y}Z`);
    ln(g, '#d8392f', 1.2, `M-12.6 ${-50 + y} L-10 ${-48.8 + y} M-5 ${-51 + y} L-7.4 ${-49 + y}`); el(g, '#d8392f', -8.8, -45 + y, 0.8);
  }
}
// ----- 妖怪 -----
const YOKAI = {
  kooni: { box: [-26, -56, 52, 60], f(g, p) {
    const s = Math.sin(p * TAU), y = -Math.abs(Math.cos(p * TAU)) * 2;
    for (const q of [-1, 1]) { ln(g, '#a53230', 5.5, `M${q * 5} -10 L${q * 5 + s * q * 6} -3`); el(g, '#8a2628', q * 5 + s * q * 6 + 1.5, -2, 5, 2.4); }
    ln(g, '#7a4b2a', 7, `M-13 ${-20 + y} L-20 ${-38 + y}`); ln(g, '#a8703c', 3, `M-13 ${-22 + y} L-20 ${-38 + y}`); for (let i = 0; i < 3; i++) el(g, '#e8d9b0', -22 + i * 3.4, -40 + y + i * 5, 1.5);
    el(g, '#cf4a3e', 0, -18 + y, 11.5, 11); el(g, '#e88a6c', 2, -16 + y, 7, 7);
    pa(g, '#f0b73a', `M-11 ${-15 + y} L11 ${-15 + y} L9 ${-6 + y} L3 ${-9 + y} L0 ${-5 + y} L-4 ${-9 + y} L-9 ${-6 + y}Z`); ln(g, '#3a2410', 2, `M-6 ${-13 + y} L-4 ${-9 + y} M1 ${-13 + y} L2 ${-10 + y} M7 ${-13 + y} L6 ${-9 + y}`);
    ln(g, '#cf4a3e', 5.5, `M9 ${-22 + y} L15 ${-15 + y + s * 2} M-9 ${-22 + y} L-14 ${-20 + y}`);
    pa(g, '#f6ead0', `M-9 ${-40 + y} L-9 ${-52 + y} L-3 ${-43 + y}Z M6 ${-43 + y} L11 ${-52 + y} L12 ${-40 + y}Z`);
    el(g, '#d9543f', 1, -33 + y, 13, 11.5); pa(g, '#2a1a20', `M-12 ${-36 + y} C-11 ${-46 + y} 12 ${-47 + y} 14 ${-35 + y} C9 ${-41 + y} 5 ${-37 + y} 1 ${-41 + y} C-3 ${-36 + y} -8 ${-40 + y} -12 ${-36 + y}Z`);
    for (const x of [-2, 8]) { el(g, '#ffe98a', x, -33 + y, 3, 3.2); el(g, '#1a0a10', x + 1, -32.6 + y, 1.2, 1.8); } ln(g, '#5a1418', 1.6, `M-6 ${-38.5 + y} L0 ${-36 + y} M12 ${-38 + y} L6 ${-36 + y}`);
    pa(g, '#5a1418', `M-3 ${-27 + y} Q4 ${-23 + y} 10 ${-27.6 + y} Q4 ${-25.6 + y} -3 ${-27 + y}Z`); pa(g, '#fff', `M-1 ${-26.6 + y} L0 ${-30 + y} L1.6 ${-26 + y}Z M6.4 ${-26 + y} L8 ${-30 + y} L9 ${-27 + y}Z`);
  } },
  kappa: { box: [-26, -56, 52, 60], f(g, p) {
    const s = Math.sin(p * TAU), y = -Math.abs(Math.cos(p * TAU)) * 2;
    for (const q of [-1, 1]) { ln(g, '#3f9068', 5, `M${q * 5} -9 L${q * 5 + s * q * 6} -3`); el(g, '#e0b84a', q * 5 + s * q * 6 + 2, -1.8, 6, 2.3); }
    el(g, '#6a4a2e', -5, -20 + y, 13, 13); el(g, '#8a6238', -7, -21 + y, 9, 9); ln(g, '#5a3c22', 1.4, `M-14 ${-22 + y} L0 ${-22 + y} M-8 ${-31 + y} L-8 ${-11 + y}`);
    el(g, '#4fae7b', 2, -18 + y, 10, 11); el(g, '#d9e8a8', 4, -16.5 + y, 6.5, 8.5); ln(g, '#4fae7b', 4.8, `M8 ${-22 + y} L15 ${-17 + y - s * 2} M-6 ${-22 + y} L-11 ${-14 + y + s * 2}`);
    el(g, '#57bd87', 2, -34 + y, 12.5, 11); pa(g, '#22403a', `M-11 ${-37 + y} C-11 ${-46 + y} 14 ${-47 + y} 15 ${-37 + y} L12 ${-33 + y} L10 ${-38 + y} L6 ${-34 + y} L3 ${-39 + y} L-1 ${-34 + y} L-4 ${-39 + y} L-9 ${-32 + y}Z`);
    el(g, '#e9f7ff', 2, -44 + y, 9, 3.4); el(g, '#8fdcff', 2, -44 + y, 7, 2.3);
    for (const x of [-1, 8]) { el(g, '#fff', x, -33 + y, 2.9, 3.4); el(g, '#101a18', x + 0.8, -32.6 + y, 1.5, 2.1); } pa(g, '#f1c24a', `M1 ${-29 + y} C8 ${-32 + y} 15 ${-30 + y} 17 ${-26.6 + y} C12 ${-24 + y} 5 ${-24 + y} 1 ${-26 + y}Z`); ln(g, '#a87820', 1, `M2 ${-27.4 + y} L15 ${-27 + y}`);
  } },
  onibi: { box: [-24, -56, 48, 60], ink: '#14306a', flat: 1, f(g, p) {
    const w = (k, a) => Math.sin(p * TAU + k) * a;
    pa(g, '#3f8dff', `M-13 -22 C-15 -34 ${-7 + w(0, 3)} -38 ${-6 + w(1, 4)} -50 C${0 + w(2, 2)} -43 2 -44 ${5 + w(3, 4)} -54 C8 -42 16 -36 14 -23 C13 -12 -11 -11 -13 -22Z`);
    pa(g, '#7fe4ff', `M-9 -22 C-10 -31 ${-3 + w(1, 2)} -33 ${-1 + w(2, 3)} -42 C5 -35 11 -31 10 -22 C9 -14 -8 -14 -9 -22Z`); el(g, '#f2ffff', 1, -22, 6.5, 6);
    for (const x of [-1.6, 5]) el(g, '#143064', x, -23, 1.5, 2.6); ln(g, '#143064', 1.2, 'M0 -18.6 Q2 -17 4 -18.6');
  } },
  kasa: { box: [-28, -64, 56, 68], f(g, p) {
    const h = Math.abs(Math.sin(p * TAU / 2 * 2)) * 6, y = -h, q = h * 0.12;
    ln(g, '#e2b48c', 6, `M0 ${-20 + y} L0 ${-6 + y}`); pa(g, '#6a3b22', `M-8 ${-4 + y} L10 ${-4 + y} L10 ${-1 + y} L-8 ${-1 + y}Z`); ln(g, '#6a3b22', 2.4, `M-4 ${-2 + y} L-4 ${1 + y} M6 ${-2 + y} L6 ${1 + y}`); ln(g, '#c33', 1.6, `M-4 ${-6 + y} L4 ${-6 + y}`);
    pa(g, '#7b55b4', `M0 ${-60 + y} C6 ${-52 + y} ${19 + q} ${-34 + y} ${22 + q} ${-20 + y} L15 ${-16 + y} L8 ${-20 + y} L0 ${-15.6 + y} L-8 ${-20 + y} L-15 ${-16 + y} L${-22 - q} ${-20 + y} C${-19 - q} ${-34 + y} -6 ${-52 + y} 0 ${-60 + y}Z`);
    pa(g, '#9c78d6', `M0 ${-60 + y} C4 ${-50 + y} 8 ${-32 + y} 8 ${-20 + y} L0 ${-15.6 + y} L-8 ${-20 + y} C-8 ${-32 + y} -4 ${-50 + y} 0 ${-60 + y}Z`); ln(g, '#5a3a8c', 1.2, `M0 ${-58 + y} L8 ${-21 + y} M0 ${-58 + y} L-8 ${-21 + y} M1 ${-58 + y} L15 ${-17 + y} M-1 ${-58 + y} L-15 ${-17 + y}`); ln(g, '#ffe0a0', 2.6, `M0 ${-61 + y} L0 ${-56 + y}`);
    el(g, '#fff', 1, -35 + y, 8, 7.2); el(g, '#d8392f', 3, -34.6 + y, 4.4, 5); el(g, '#1a0a14', 3.6, -34.4 + y, 2.2, 3); el(g, '#fff', 1.8, -37 + y, 1.2);
    pa(g, '#3a1430', `M-5 ${-25.6 + y} Q2 ${-22 + y} 10 ${-26 + y} Q8 ${-19.6 + y} 2 ${-19.6 + y} Q-4 ${-20 + y} -5 ${-25.6 + y}Z`); pa(g, '#ff7a94', `M1 ${-22 + y} C5 ${-22 + y} 8 ${-20 + y} 7 ${-13 + y + Math.sin(p * TAU) * 2} C6 ${-9 + y} 1 ${-9 + y} 1 ${-13 + y}Z`);
  } },
  hone: { box: [-30, -66, 60, 70], f(g, p) {
    const s = Math.sin(p * TAU), y = -Math.abs(Math.cos(p * TAU)) * 1.6;
    for (const q of [-1, 1]) { ln(g, '#e2d8c0', 3.4, `M${q * 4.5} -16 L${q * 5 + s * q * 7} -3`); pa(g, '#4a3b52', `M${q * 5 + s * q * 7 - 3} -8 l7 0 l1 7 l-8 0Z`); }
    pa(g, '#3f3550', `M-10 ${-24 + y} L10 ${-24 + y} L13 -11 L5 -13 L0 -10 L-5 -13 L-13 -11Z`); ln(g, '#c8a24a', 1.4, `M-11 ${-18 + y} L11 ${-18 + y}`);
    pa(g, '#5a4a74', `M-11 ${-39 + y} L11 ${-39 + y} L10 ${-23 + y} L-10 ${-23 + y}Z`); ln(g, '#8d3340', 2, `M-10 ${-34 + y} L10 ${-34 + y} M-10 ${-28.6 + y} L10 ${-28.6 + y}`);
    pa(g, '#6d5a8c', `M-10 ${-40 + y} L-19 ${-36 + y} L-17 ${-27 + y} L-10 ${-30 + y}Z M10 ${-40 + y} L19 ${-36 + y} L17 ${-27 + y} L10 ${-30 + y}Z`);
    ln(g, '#e2d8c0', 3.2, `M15 ${-29 + y} L18 ${-21 + y}`); ln(g, '#e8f0ff', 3, `M18 ${-22 + y} L25 ${-48 + y}`); ln(g, '#c8a24a', 4, `M15.6 ${-24 + y} L20.6 ${-22.4 + y}`);
    el(g, '#f1e8d2', 1, -48 + y, 9.6, 9); pa(g, '#f1e8d2', `M-4 ${-43 + y} L7 ${-43 + y} L6 ${-37 + y} L-2 ${-37 + y}Z`); ln(g, '#5b5048', 1, `M0 ${-41 + y} L0 ${-37.4 + y} M3 ${-41 + y} L3 ${-37.4 + y}`);
    for (const x of [-2, 6]) { el(g, '#2a1a2a', x, -47.6 + y, 2.9, 3.2); el(g, '#ff5a4a', x + 0.4, -47.4 + y, 1.3); }
    pa(g, '#3f3550', `M-14 ${-49 + y} C-12 ${-63 + y} 14 ${-63 + y} 16 ${-49 + y} L18 ${-46 + y} C8 ${-52 + y} -6 ${-52 + y} -16 ${-46 + y}Z`); ln(g, '#f0c04a', 2.4, `M1 ${-55 + y} C-6 ${-56 + y} -9 ${-60 + y} -10 ${-64 + y} M1 ${-55 + y} C8 ${-56 + y} 11 ${-60 + y} 12 ${-64 + y}`);
  } },
  chochin: { box: [-28, -66, 56, 70], ink: '#4a1a10', f(g, p) {
    const y = Math.sin(p * TAU) * 3 - 8;
    ln(g, '#2a1a1a', 3, `M-7 ${-50 + y} L7 ${-50 + y}`); ln(g, '#2a1a1a', 1.6, `M0 ${-56 + y} L0 ${-50 + y}`);
    pa(g, '#ffb45c', `M-8 ${-48 + y} L8 ${-48 + y} C21 ${-42 + y} 21 ${-18 + y} 8 ${-11 + y} L-8 ${-11 + y} C-21 ${-18 + y} -21 ${-42 + y} -8 ${-48 + y}Z`); el(g, '#ffe0a0', 2, -34 + y, 11, 10);
    ln(g, '#d9803a', 1.2, `M-14 ${-42 + y} Q0 ${-39 + y} 14 ${-42 + y} M-17.6 ${-34 + y} Q-12 ${-33 + y} -9 ${-33 + y} M-17 ${-23 + y} Q0 ${-19 + y} 17 ${-23 + y} M-12 ${-15 + y} Q0 ${-12 + y} 12 ${-15 + y}`);
    pa(g, '#2a1a1a', `M-9 ${-51 + y} L9 ${-51 + y} L9 ${-47 + y} L-9 ${-47 + y}Z M-9 ${-12 + y} L9 ${-12 + y} L9 ${-8 + y} L-9 ${-8 + y}Z`);
    for (const x of [-4, 8]) { el(g, '#fff', x, -36 + y, 4.2, 4.6); el(g, '#1a0a10', x + 1, -35.6 + y, 1.9, 2.7); } ln(g, '#5a1a10', 2, `M-9 ${-43 + y} L-2 ${-40.4 + y} M13 ${-43 + y} L7 ${-40.4 + y}`);
    pa(g, '#5a1420', `M-9 ${-28 + y} Q2 ${-24 + y} 13 ${-28 + y} Q12 ${-17 + y} 2 ${-17 + y} Q-8 ${-18 + y} -9 ${-28 + y}Z`); pa(g, '#ff6a7c', `M-2 ${-21 + y} C4 ${-23 + y} 9 ${-20 + y} 8 ${-10 + y} C7 ${-4 + y + Math.sin(p * TAU) * 2} 1 ${-4 + y} 1 ${-10 + y}Z`);
  } },
  nuri: { box: [-38, -84, 76, 88], f(g, p) {
    const s = Math.sin(p * TAU), y = -Math.abs(s) * 1.5;
    for (const q of [-1, 1]) pa(g, '#6d6858', `M${q * 14 - 8} -10 l16 0 l0 ${9 - Math.max(0, s * q) * 4} l-16 0Z`);
    pa(g, '#8e8a78', `M-29 ${-74 + y} L-10 ${-78 + y} L27 ${-75 + y} L31 ${-8 + y} L-30 ${-7 + y}Z`); pa(g, '#a8a48f', `M-26 ${-70 + y} L24 ${-71 + y} L26 ${-45 + y} L-27 ${-44 + y}Z`);
    ln(g, '#6b6757', 1.6, `M-29 ${-52 + y} L-8 ${-50 + y} L-12 ${-38 + y} M29 ${-30 + y} L12 ${-28 + y} L16 ${-14 + y} M-29 ${-22 + y} L-12 ${-20 + y}`); el(g, '#6f8a54', -20, -72 + y, 9, 4); el(g, '#7f9c60', 18, -9 + y, 11, 4);
    for (const x of [-7, 13]) { el(g, '#2a2620', x, -52 + y, 6, 5); el(g, '#ffd95c', x + 1, -51.6 + y, 2.8, 3); } ln(g, '#4a4638', 3, `M-16 ${-61 + y} L-3 ${-57.6 + y} M22 ${-61 + y} L9 ${-57.6 + y}`);
    pa(g, '#2f2a24', `M-11 ${-36 + y} L17 ${-36 + y} L15 ${-26 + y} L-9 ${-26 + y}Z`); pa(g, '#d8d2b8', `M-8 ${-36 + y} l5 0 l0 4 l-5 0Z M2 ${-36 + y} l5 0 l0 5 l-5 0Z M10 ${-26 + y} l-5 0 l0 -4 l5 0Z`);
  } },
  kumo: { box: [-38, -62, 76, 66], f(g, p) {
    const s = p * TAU; for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const k = Math.sin(s + i * 1.7 + (q > 0 ? 2 : 0)) * 3, x = q * (16 + i * 5); ln(g, '#3b2036', 3, `M${q * 7} -16 L${x * 0.8} ${-30 + i * 5 + k} L${x} ${-2 + (i % 2) - Math.max(0, k)}`); }
    el(g, '#5a2a50', -9, -20, 14, 12); pa(g, '#ffce4a', 'M-20 -24 Q-9 -19 2 -26 L1 -22 Q-9 -15 -20 -20Z M-18 -14 Q-9 -10 0 -15 L-1 -12 Q-9 -8 -16 -11Z');
    pa(g, '#c2355a', 'M1 -34 L14 -34 L16 -14 L0 -14Z'); ln(g, '#ffd0dc', 1.5, 'M4 -34 L9 -26 M12 -34 L6 -24'); pa(g, '#ffce4a', 'M0 -22 L16 -22 L16 -18 L0 -18Z');
    pa(g, '#1d1420', 'M-4 -46 C-7 -34 -6 -24 -3 -18 L4 -26 L13 -30 L17 -22 C20 -32 20 -42 17 -48Z'); el(g, '#f8e4e0', 8, -42, 9, 8.8); pa(g, '#1d1420', 'M-3 -42 C-4 -56 18 -58 18 -42 C14 -46 12 -49 9 -50 C6 -46 1 -44 -3 -42Z');
    for (const x of [5, 12]) { el(g, '#fff', x, -41, 2, 2.6); el(g, '#c81e4a', x + 0.4, -40.8, 1.2, 2); } el(g, '#c81e4a', 9, -36, 1.8, 0.9); el(g, '#c81e4a', 3, -46.4, 1); el(g, '#c81e4a', 14, -46.6, 1); ln(g, '#ffd95c', 1.8, 'M1 -53 L-5 -57 M14 -54 L19 -58');
  } },
  gama: { box: [-74, -104, 148, 110], s: 2.4, f(g, p) {
    const b = Math.sin(p * TAU) * 2;
    for (const q of [-1, 1]) { el(g, '#5c7d38', q * 44, -20, 22, 19); pa(g, '#6d9142', `M${q * 30} -8 L${q * 64} -8 L${q * 68} 0 L${q * 52} -2 L${q * 40} 0 L${q * 28} -2Z`); }
    el(g, '#7da04a', 0, -38 - b, 52, 38 + b); el(g, '#d9d49a', 4, -28, 38, 27); for (const [x, y, r] of [[-34, -56, 6], [-22, -68, 4.5], [30, -62, 6], [42, -46, 4.5], [-44, -40, 5]]) { el(g, '#5c7d38', x, y - b, r); el(g, '#a4c468', x - 1, y - b - 1.4, r * 0.55); }
    for (const x of [-24, 28]) { el(g, '#7da04a', x, -74 - b, 15, 15); el(g, '#ffd95c', x + 1, -75 - b, 10.5, 11); pa(g, '#20180c', `M${x - 7} ${-75 - b} Q${x + 2} ${-80 - b} ${x + 10} ${-75 - b} Q${x + 2} ${-70 - b} ${x - 7} ${-75 - b}Z`); }
    pa(g, '#4a1f22', `M-38 ${-48 - b} Q4 ${-30 - b} 46 ${-48 - b} Q30 -20 4 -20 Q-24 -21 -38 ${-48 - b}Z`); pa(g, '#ff7a86', `M-12 -28 Q6 -36 24 -28 Q20 -20 4 -20 Q-8 -21 -12 -28Z`); ln(g, '#4a6a2c', 3, `M-42 ${-50 - b} Q4 ${-31 - b} 50 ${-50 - b}`);
    pa(g, '#c43a32', `M-8 ${-78 - b} L10 ${-78 - b} L6 ${-92 - b} L1 ${-84 - b} L-4 ${-94 - b}Z`); for (const q of [-1, 1]) { el(g, '#8db054', q * 34, -7, 14, 8); }
  } },
  kyubi: { box: [-86, -112, 160, 118], s: 2.4, f(g, p) {
    for (let i = 0; i < 9; i++) { const a = -2.75 + i * 0.2, w = Math.sin(p * TAU + i * 0.8) * 5, L = 60 + (i % 2) * 9, x = -18 + Math.cos(a) * L, y = -34 + Math.sin(a) * L + w, mx = -18 + Math.cos(a - 0.3) * L * 0.55, my = -34 + Math.sin(a - 0.3) * L * 0.55; ln(g, i % 2 ? '#f2dcb4' : '#ffeed0', 15, `M-18 -32 Q${mx} ${my} ${x * 0.94} ${y * 0.96}`); el(g, '#ff8a4a', x, y, 8, 8); el(g, '#ffd08a', x * 0.985, y * 0.99, 4.4); }
    const s = Math.sin(p * TAU) * 7; for (const [x, k] of [[-20, 1], [-10, -1], [18, -1], [27, 1]]) { ln(g, '#f0dcb8', 8, `M${x} -24 L${x + s * k} -5`); el(g, '#b8543a', x + s * k + 2, -3.4, 6, 3.4); }
    el(g, '#fff0d4', 2, -32, 32, 17); el(g, '#ffffff', 22, -36, 14, 15); ln(g, '#d8392f', 3.4, 'M12 -50 Q24 -40 36 -46'); el(g, '#ffd24a', 25, -42, 4);
    pa(g, '#fff0d4', 'M22 -78 L18 -98 L32 -84Z M42 -84 L54 -97 L52 -76Z'); pa(g, '#ff9a7a', 'M23 -82 L21 -93 L29 -84Z M45 -84 L52 -92 L50 -79Z');
    pa(g, '#fff6e4', 'M18 -66 C16 -86 54 -90 56 -68 C58 -62 66 -56 68 -52 C62 -46 46 -46 38 -48 C26 -50 19 -56 18 -66Z'); el(g, '#2a1420', 67, -53, 3, 2.4);
    pa(g, '#c8203a', 'M30 -66 L42 -62 L32 -60Z M50 -62 L58 -66 L56 -60Z'); el(g, '#ffe95c', 37, -63, 2.2, 1.6); el(g, '#ffe95c', 54, -63, 1.8, 1.4); ln(g, '#d8392f', 2, 'M24 -58 L30 -56 M25 -53 L31 -52 M44 -78 L46 -71 M40 -78 L43 -72'); ln(g, '#7a3a30', 1.4, 'M44 -51 Q54 -46 66 -50');
  } },
  shuten: { box: [-70, -130, 140, 136], s: 2.4, f(g, p) {
    const s = Math.sin(p * TAU), y = -Math.abs(Math.cos(p * TAU)) * 3;
    ln(g, '#3a2a30', 15, `M-34 ${-58 + y} L-52 ${-98 + y}`); for (let i = 0; i < 4; i++) { el(g, '#d8d0c0', -58 + i * 5, -104 + y + i * 11, 3); el(g, '#d8d0c0', -44 + i * 4, -108 + y + i * 11, 3); }
    for (const q of [-1, 1]) { ln(g, '#a32c30', 17, `M${q * 14} -30 L${q * 16 + s * q * 8} -9`); el(g, '#7c2024', q * 16 + s * q * 8 + 3, -5, 13, 6); }
    pa(g, '#e8b040', `M-30 ${-46 + y} L30 ${-46 + y} L34 -20 L16 -27 L4 -16 L-10 -27 L-32 -19Z`); ln(g, '#4a2c10', 4, `M-20 ${-40 + y} L-16 -28 M-4 ${-41 + y} L0 -25 M14 ${-40 + y} L18 -28 M26 ${-38 + y} L28 -26`); ln(g, '#f8f0e0', 6, `M-30 ${-46 + y} L30 ${-46 + y}`);
    el(g, '#c23b3b', 0, -64 + y, 34, 26); el(g, '#dd6650', 6, -60 + y, 21, 17); ln(g, '#9a2a30', 2, `M4 ${-72 + y} L6 ${-50 + y} M-6 ${-62 + y} Q6 ${-58 + y} 18 ${-62 + y}`);
    el(g, '#c23b3b', -34, -72 + y, 14, 13); el(g, '#d24a42', 34, -72 + y, 14, 13); ln(g, '#c23b3b', 13, `M36 ${-68 + y} L46 ${-46 + y + s * 3}`); el(g, '#d24a42', 47, -43 + y + s * 3, 9); ln(g, '#c23b3b', 12, `M-36 ${-68 + y} L-38 ${-56 + y}`);
    pa(g, '#231820', `M-22 ${-92 + y} C-36 ${-80 + y} -32 ${-60 + y} -24 ${-52 + y} L-14 ${-70 + y} L24 ${-72 + y} L30 ${-56 + y} C38 ${-70 + y} 34 ${-92 + y} 24 ${-98 + y}Z`);
    pa(g, '#f4e6c4', `M-14 ${-108 + y} C-24 ${-112 + y} -26 ${-120 + y} -23 ${-127 + y} C-16 ${-122 + y} -8 ${-118 + y} -5 ${-110 + y}Z M14 ${-110 + y} C18 ${-118 + y} 26 ${-122 + y} 32 ${-126 + y} C35 ${-118 + y} 32 ${-111 + y} 23 ${-107 + y}Z`);
    el(g, '#d24a42', 5, -92 + y, 21, 19); pa(g, '#2b1c26', `M-17 ${-92 + y} C-20 ${-116 + y} 28 ${-120 + y} 27 ${-93 + y} C22 ${-101 + y} 18 ${-98 + y} 14 ${-104 + y} C8 ${-97 + y} 0 ${-104 + y} -4 ${-98 + y} C-8 ${-101 + y} -12 ${-96 + y} -17 ${-92 + y}Z`);
    for (const x of [0, 16]) { el(g, '#ffe95c', x, -92 + y, 5, 4.2); el(g, '#1a0a10', x + 1.4, -91.6 + y, 1.9, 2.9); } ln(g, '#2b1c26', 4, `M-8 ${-99 + y} L4 ${-95.4 + y} M24 ${-99 + y} L13 ${-95.4 + y}`);
    pa(g, '#3a0e16', `M-5 ${-82 + y} Q8 ${-77 + y} 22 ${-82 + y} Q18 ${-71 + y} 8 ${-71 + y} Q-2 ${-72 + y} -5 ${-82 + y}Z`); pa(g, '#fff', `M-2 ${-81 + y} L0 ${-88 + y} L3 ${-80 + y}Z M14 ${-80 + y} L17 ${-88 + y} L20 ${-81 + y}Z`);
  } },
};
// ----- 武器（柄が原点、右向き） -----
const WART = {
  katana: { box: [-12, -9, 58, 18], f(g, r) { pa(g, '#f4f8ff', 'M4 -2 C18 -3.4 32 -3 43 1.6 C32 1.4 18 1.8 4 2Z'); pa(g, r.c, 'M4 .6 C18 .4 32 .6 43 1.6 C32 1.4 18 1.8 4 2Z'); ln(g, '#2d2440', 4, 'M-8 0 L2 0'); ln(g, '#d8392f', 1.3, 'M-7 -1 L-5 1 M-4 -1 L-2 1'); ln(g, '#ffd36b', 2.6, 'M3 -4.4 L3 4.4'); } },
  odachi: { box: [-18, -12, 88, 24], f(g, r) { pa(g, '#eef4ff', 'M6 -4.4 C28 -6.4 50 -6 69 2.6 C50 3.6 28 4 6 4.4Z'); pa(g, r.c, 'M6 1.6 C28 1 50 .8 69 2.6 C50 3.6 28 4 6 4.4Z'); ln(g, '#45203a', 5, 'M-15 0 L4 0'); ln(g, '#ffd36b', 1.5, 'M-13 -1.6 L-10 1.6 M-8 -1.6 L-5 1.6 M-3 -1.6 L0 1.6'); ln(g, '#ffd36b', 3.6, 'M5 -7 L5 7'); } },
  yari: { box: [-38, -10, 108, 20], f(g, r) { ln(g, '#7a3a2a', 3.4, 'M-34 0 L48 0'); ln(g, '#ffd36b', 4, 'M42 0 L47 0'); pa(g, '#f2f8ff', 'M48 -3 L56 -5 L68 0 L56 5 L48 3Z'); pa(g, r.c, 'M48 0 L68 0 L56 5 L48 3Z'); pa(g, '#d8392f', 'M39 1 L45 1 L41 9 L37 8Z'); } },
  yumi: { box: [-12, -36, 34, 72], f(g, r) { ln(g, '#8a2f2a', 3.6, 'M-4 -32 C4 -30 12 -14 11 0 C12 14 4 30 -4 32'); ln(g, r.c, 1.6, 'M6 -20 L10 -18 M6 20 L10 18 M9 -8 L13 -8 M9 8 L13 8'); ln(g, '#f4ecd8', 1, 'M-4 -32 L-4 32'); } },
  fuda: { box: [-14, -22, 44, 44], f(g, r) { ln(g, '#7a4a2a', 3, 'M-10 0 L14 0'); pa(g, '#fbf6ec', 'M12 -2 L18 -10 L22 -7 L18 -2 L25 -6 L27 -2 L20 1 L26 4 L24 8 L18 4 L20 11 L16 12 L12 2Z'); el(g, r.c, 13, 0, 3); } },
};
// ----- 置物 -----
const PROPS = {
  pot: { box: [-18, -34, 36, 38], f(g) { pa(g, '#9a5f3c', 'M-8 -28 L8 -28 L7 -24 C16 -20 15 -4 8 -1 L-8 -1 C-15 -4 -16 -20 -7 -24Z'); ln(g, '#e8c890', 2.4, 'M-12 -16 Q0 -11 12 -16'); el(g, '#5a3422', 0, -28, 8, 2.6); } },
  crate: { box: [-20, -34, 40, 38], f(g) { pa(g, '#8a6238', 'M-15 -28 L15 -28 L15 -1 L-15 -1Z'); pa(g, '#a67a48', 'M-15 -29 L15 -29 L13 -23 L-13 -23Z'); ln(g, '#5d3f22', 2, 'M-15 -14 L15 -14 M-5 -23 L-5 -1 M5 -23 L5 -1'); } },
  chest: { box: [-30, -42, 60, 46], f(g) { pa(g, '#7a3226', 'M-23 -20 L23 -20 L22 -1 L-22 -1Z'); pa(g, '#9c4430', 'M-23 -20 C-23 -36 23 -36 23 -20Z'); ln(g, '#ffd36b', 3, 'M-23 -20 L23 -20 M-15 -31 L-15 -2 M15 -31 L15 -2'); pa(g, '#ffd36b', 'M-5 -24 L5 -24 L5 -13 L-5 -13Z'); el(g, '#3a1a10', 0, -18.6, 1.7, 2.4); } },
  chestO: { box: [-30, -52, 60, 56], f(g) { pa(g, '#7a3226', 'M-22 -48 L22 -48 L23 -24 L-23 -24Z'); el(g, '#1c0c10', 0, -21, 21, 6); pa(g, '#7a3226', 'M-23 -20 L23 -20 L22 -1 L-22 -1Z'); ln(g, '#ffd36b', 3, 'M-23 -20 L23 -20 M-15 -20 L-15 -2 M15 -20 L15 -2'); } },
  curse: { box: [-30, -46, 60, 50], ink: '#2a0a2c', f(g) { pa(g, '#3a2150', 'M-23 -20 L23 -20 L22 -1 L-22 -1Z'); pa(g, '#55307a', 'M-23 -20 C-23 -36 23 -36 23 -20Z'); ln(g, '#d8392f', 3, 'M-23 -20 L23 -20'); pa(g, '#fbf6ec', 'M-6 -32 L6 -32 L6 -8 L-6 -8Z M-17 -28 L-11 -29 L-9 -12 L-15 -11Z M11 -29 L17 -28 L15 -11 L9 -12Z'); ln(g, '#d8392f', 1.8, 'M0 -29 L0 -12 M-3 -25 L3 -25 M-3 -19 L3 -19'); } },
  shrine: { box: [-32, -72, 64, 76], f(g) { pa(g, '#8d897c', 'M-22 -8 L22 -8 L26 -1 L-26 -1Z'); pa(g, '#8a5a38', 'M-15 -40 L15 -40 L15 -8 L-15 -8Z'); pa(g, '#2a1a18', 'M-9 -34 L9 -34 L9 -10 L-9 -10Z'); pa(g, '#a8322c', 'M-28 -40 C-16 -44 -8 -54 0 -66 C8 -54 16 -44 28 -40 L24 -35 L-24 -35Z'); ln(g, '#ffd36b', 2.2, 'M-26 -39 L26 -39'); ln(g, '#f3e8c8', 3.4, 'M-14 -32 Q0 -26 14 -32'); pa(g, '#fff', 'M-7 -29 l4 1 l-3 4 l3 1 l-4 5Z M4 -28 l4 -1 l-2 5 l3 1 l-5 5Z'); } },
  well: { box: [-46, -86, 92, 92], f(g) { for (const x of [-32, 32]) ln(g, '#6a4228', 6, `M${x} -4 L${x} -66`); pa(g, '#4a5a78', 'M-44 -62 L0 -82 L44 -62 L38 -55 L0 -72 L-38 -55Z'); ln(g, '#6a4228', 4, 'M-32 -56 L32 -56'); el(g, '#8b8f92', 0, -14, 34, 15); el(g, '#0a0e16', 0, -18, 25, 9.5); ln(g, '#b9bcb6', 2, 'M-34 -14 Q0 6 34 -14 M-18 -1 L-19 -7 M8 1 L8 -5 M24 -4 L25 -10'); ln(g, '#d8b070', 2, 'M0 -56 L0 -30'); } },
  lamp: { box: [-14, -44, 28, 48], f(g) { ln(g, '#2a1a1a', 3, 'M0 -38 L0 -30'); pa(g, '#ffcf80', 'M-7 -32 C-12 -28 -12 -12 -7 -8 L7 -8 C12 -12 12 -28 7 -32Z'); ln(g, '#e08a40', 1, 'M-10 -25 L10 -25 M-10.6 -20 L10.6 -20 M-10 -14 L10 -14'); pa(g, '#2a1a1a', 'M-7 -34 h14 v3 h-14Z M-7 -9 h14 v3 h-14Z'); } },
  torii: { box: [-66, -122, 132, 126], s: 2, f(g) { for (const x of [-42, 42]) { ln(g, '#c5432f', 10, `M${x * 0.92} -100 L${x} -6`); ln(g, '#1c1418', 12, `M${x} -8 L${x} -4`); } pa(g, '#c5432f', 'M-54 -84 h108 v9 h-108Z'); pa(g, '#c5432f', 'M-60 -108 Q0 -96 60 -108 L58 -96 Q0 -86 -58 -96Z'); pa(g, '#1c1418', 'M-64 -116 Q0 -102 64 -116 L62 -107 Q0 -95 -62 -107Z'); pa(g, '#2a3452', 'M-8 -97 h16 v18 h-16Z'); ln(g, '#ffd36b', 1.6, 'M-3 -92 h6 M0 -94 v11'); } },
  house: { box: [-96, -140, 192, 146], s: 2, f(g) { pa(g, '#e8dcc0', 'M-76 -70 h152 v68 h-152Z'); for (const x of [-76, -28, 26, 74]) ln(g, '#5a3a28', 6, `M${x} -70 L${x} -3`); ln(g, '#5a3a28', 5, 'M-76 -38 h50 M26 -38 h50 M-76 -5 h152'); pa(g, '#ffcf80', 'M-68 -62 h34 v20 h-34Z M34 -62 h34 v20 h-34Z'); ln(g, '#8a5a38', 1.8, 'M-57 -62 v20 M-46 -62 v20 M-68 -52 h34 M45 -62 v20 M56 -62 v20 M34 -52 h34'); pa(g, '#2f4a72', 'M-25 -66 h48 v24 h-48Z'); ln(g, '#e8dcc0', 1.6, 'M-9 -66 v24 M7 -66 v24'); pa(g, '#241a22', 'M-25 -42 h48 v38 h-48Z'); pa(g, '#46536e', 'M-94 -66 C-70 -76 -56 -100 -50 -132 L50 -132 C56 -100 70 -76 94 -66 L88 -58 L-88 -58Z'); ln(g, '#5d6c8c', 2, 'M-36 -130 L-54 -62 M-18 -130 L-26 -62 M0 -130 L0 -62 M18 -130 L26 -62 M36 -130 L54 -62'); ln(g, '#2f394e', 7, 'M-52 -133 L52 -133'); } },
  smith: { box: [-26, -66, 52, 70], f(g) { pa(g, '#4a3a34', 'M-13 -28 L13 -28 L15 -2 L-15 -2Z'); pa(g, '#8a5a3a', 'M-9 -26 L9 -26 L8 -6 L-8 -6Z'); ln(g, '#d99a70', 7, 'M-13 -26 L-18 -14 M13 -26 L19 -18'); ln(g, '#6a4a30', 3, 'M19 -10 L19 -34'); pa(g, '#8d95a3', 'M12 -40 h14 v8 h-14Z'); el(g, '#e0a47c', 0, -40, 12, 11); pa(g, '#e8e2d6', 'M-10 -38 C-10 -22 10 -22 11 -38 C6 -33 -5 -33 -10 -38Z'); pa(g, '#c43a32', 'M-13 -44 C-11 -56 11 -56 13 -44 L13 -41 L-13 -41Z'); el(g, '#1a1018', -3.4, -38.6, 1.5, 2); el(g, '#1a1018', 5.4, -38.6, 1.5, 2); } },
  trader: { box: [-26, -66, 52, 70], f(g) { pa(g, '#4e8a72', 'M-11 -30 L11 -30 L15 -2 L-15 -2Z'); pa(g, '#ffd36b', 'M-12 -20 h24 v6 h-24Z'); pa(g, '#f5e2b8', 'M-5 -30 L1 -22 L7 -30Z'); pa(g, '#5fa287', 'M-11 -29 L-20 -14 L-12 -12Z M11 -29 L20 -14 L12 -12Z'); el(g, '#4a2f28', 0, -44, 13.6, 13); el(g, '#fbe0c6', 1, -41, 10.6, 10); pa(g, '#5a3a30', 'M-13 -42 C-14 -60 14 -60 14 -42 C10 -46 7 -49 4 -50 C0 -46 -7 -44 -13 -42Z'); el(g, '#4a2f28', 0, -59, 6.4, 5.4); ln(g, '#ff7a94', 2.6, 'M-7 -56 L8 -58'); for (const x of [-3, 6]) { el(g, '#2a4a40', x, -40.4, 1.9, 2.7); el(g, '#fff', x - 0.5, -41.6, 0.7); } el(g, '#f3a99a', -6, -37, 2, 1.2); el(g, '#f3a99a', 9, -37, 1.8, 1.2); ln(g, '#b8645a', 1, 'M0 -35 Q2 -33.4 4 -35'); } },
};
PROPS.kura = PROPS.chest; PROPS.fuse = PROPS.trader;  // 絵が読めるまでの代わり
const MOBS = { kooni: ['mob_a', 0, 62], kappa: ['mob_a', 1, 62], kasa: ['mob_a', 2, 66], hone: ['mob_a', 3, 73], onibi: ['mob_b', 0, 46], chochin: ['mob_b', 1, 68], nuri: ['mob_b', 2, 89], kumo: ['mob_b', 3, 82], gama: ['boss', 0, 124], kyubi: ['boss', 1, 128], shuten: ['boss', 2, 150] };
const Art = {
  // 画像のシート（読み込めるまでは下の手描きの絵を使う）
  im: {}, cut: {},
  // 絵を読む。アイコンも先に読んでおく
  load() { for (const n of [...Object.keys(SHEETS), 'items', 'ground', 'walls']) { const i = new Image(); i.onload = () => { this.im[n] = i; if ((n === 'ground' || n === 'walls') && GM.fl) GM.fl.chunks.clear(); if (n === 'items') this.pre = ['head', 'body', 'hands', 'feet', 'ring', 'charm', ...Object.keys(WT)].flatMap(k => [0, 1, 2].map(t => Object.assign(new Image(), { src: `img/ic/${k}_${t}.webp` }))); }; i.src = 'img/' + n + '.webp?v=1229'; } },
  // シートの一部を、画面で使う大きさに縮めた絵と白い影にして返す。z:1 画素のゲーム内での大きさ
  bake(im, sx, sy, sw, sh, z, warm) {
    const want = Math.min(1, z * GM.zoom * GM.dpr * 1.15); let a = mk(sw, sh), q = 1; a.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
    while (q > want) { const t = Math.max(want, q / 2), b = mk(sw * t, sh * t), d = b.getContext('2d'); d.imageSmoothingQuality = 'high'; d.drawImage(a, 0, 0, b.width, b.height); a = b; q = t; }
    if (warm) { const A = a.getContext('2d'); A.globalCompositeOperation = 'source-atop'; A.fillStyle = 'rgba(255,238,215,.1)'; A.fillRect(0, 0, a.width, a.height); }
    const w = mk(a.width, a.height), g = w.getContext('2d'); g.drawImage(a, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, w.width, w.height); return { c: a, w };
  },
  item(k) {
    if (this.cut[k]) return this.cut[k]; const M = ITEMS_AT[k]; if (!M || !this.im.items) return null; const [x, y, w, h] = M.r, u = M.u;
    return this.cut[k] = Object.assign(this.bake(this.im.items, x, y, w, h, u), M.k === 'w' ? { bx: -M.x * u, by: -M.y * u, hand: 1 } : { bx: -w * u / 2, by: -h * u + 4 - M.b }, { bw: w * u, bh: h * u });
  },
  // n:シート r:段 c:列 h:ゲーム内での 1 コマ目の高さ
  cell(n, r, c, h) {
    const k = n + r + '_' + c, M = SHEETS[n]; if (this.cut[k]) return this.cut[k]; if (!this.im[n]) return null;
    const z = h / M.f[r];
    return this.cut[k] = Object.assign(this.bake(this.im[n], c * M.w, r * M.h, M.w, M.h, z, 1), { bx: -M.w * z / 2, by: -(M.h - 4) * z, bw: M.w * z, bh: M.h * z, top: h });
  },
  // 主人公のコマごとの拳の位置 [x, y]（シートの画素）。A は攻撃のシート：列＝腕の向き（上・斜め上・前・斜め下）、段＝前向き・後ろ向き
  hand: { '0_0': [187, 148], '0_1': [192, 129], '0_2': [177, 147], '0_3': [183, 133], '1_0': [190, 153], '1_1': [188, 129], '1_2': [187, 155], '1_3': [192, 125], '2_0': [188, 161], '2_1': [184, 163], '2_2': [193, 119],
    A0_0: [233, 49], A0_1: [250, 97], A0_2: [252, 144], A0_3: [233, 205], A1_0: [222, 44], A1_1: [237, 85], A1_2: [245, 131], A1_3: [229, 197] },
  hero: {}, mob: {}, prop: {}, weapon: {}, icons: {}, light: {},
  // 追加の絵（img/x/名前.webp）。置けばその絵、無ければ null を返して手持ちの絵で代わりに描く。h：ゲーム内での高さ
  xim: {},
  // 元の絵が左向きのもの（右向きにそろえるため左右を返して描く）
  xflip: { boss_yomi: 1 },
  xs(n, h) {
    const k = 'x' + n + '_' + h; if (this.cut[k]) return this.cut[k]; let i = this.xim[n];
    if (i === undefined) { this.xim[n] = null; const m = new Image(); m.onload = () => { this.xim[n] = m; }; m.onerror = () => { this.xim[n] = false; }; m.src = 'img/x/' + n + '.webp?v=1229'; return null; }
    if (!i) return null; const z = h / i.height;
    return this.cut[k] = Object.assign(this.bake(i, 0, 0, i.width, i.height, z, 1), { bx: -i.width * z / 2, by: -i.height * z + 4, bw: i.width * z, bh: i.height * z, top: h, fx: this.xflip[n] ? -1 : 1 });
  },
  heroF(run, back, p, st) { if (this.im.hero) return st === 'dead' ? this.cell('hero', 2, 3, 74) : st === 'hurt' ? this.cell('hero', 2, 2, 74) : run ? this.cell('hero', back ? 1 : 0, Math.floor(((p % 1) + 1) % 1 * 4), 73) : this.cell('hero', 2, back ? 1 : 0, 74); const n = run ? 10 : 8, i = Math.floor(((p % 1) + 1) % 1 * n), k = (run ? 'r' : 'i') + (back ? 'b' : 'f') + i; return this.hero[k] || (this.hero[k] = sprite([-48, -72, 78, 76], g => hero(g, i / n, run, back))); },
  tier: r => r > 3 ? 2 : r > 1 ? 1 : 0,  // 並・良／稀・伝説／神話
  mobF(k, p, col) { const q0 = MOBS[k]; if (this.im[q0[0]]) return this.cell(q0[0], q0[1], col >= 0 ? col : Math.floor(((p % 1) + 1) % 1 * 2), q0[2]); const Y = YOKAI[k], n = 8, i = Math.floor(((p % 1) + 1) % 1 * n), q = this.mob[k] || (this.mob[k] = []); return q[i] || (q[i] = sprite(Y.box, g => Y.f(g, i / n), { s: Y.s, ink: Y.ink, flat: Y.flat, ol: YOKAI[k].s ? 2 : 1.5 })); },
  propF(k) { if (this.im.npc && (k === 'smith' || k === 'trader')) return this.cell('npc', 0, k === 'smith' ? 0 : 1, 76); const I = this.item(k); if (I) return I; const Y = PROPS[k]; return this.prop[k] || (this.prop[k] = sprite(Y.box, Y.f, { s: Y.s, ink: Y.ink })); },
  weaponF(w, rar) { const I = this.item(w + this.tier(rar)); if (I) return I; const k = w + rar; return this.weapon[k] || (this.weapon[k] = sprite(WART[w].box, g => WART[w].f(g, RAR[rar]), { ol: 1.2 })); },
  // にじむ光
  glow(c) { if (this.light[c]) return this.light[c]; const m = mk(128, 128), g = m.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); const n = parseInt(c.slice(1), 16), s = `${n >> 16},${n >> 8 & 255},${n & 255}`; r.addColorStop(0, `rgba(${s},1)`); r.addColorStop(0.35, `rgba(${s},.55)`); r.addColorStop(0.7, `rgba(${s},.15)`); r.addColorStop(1, `rgba(${s},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return this.light[c] = m; },
  icon(it) {
    const k = it.w || it.slot, key = k + it.rar; if (this.im.items) return `img/ic/${k}_${this.tier(it.rar)}.webp`; if (this.icons[key]) return this.icons[key];
    const S = 96, c = mk(S, S), g = c.getContext('2d'), R = RAR[it.rar];
    const D = {
      head: g => { pa(g, '#4d4670', 'M-26 6 C-26 -28 26 -28 26 6 L32 14 L-32 14Z'); ln(g, '#ffd36b', 5, 'M0 -10 C-10 -12 -16 -20 -18 -30 M0 -10 C10 -12 16 -20 18 -30'); el(g, R.c, 0, -4, 5); },
      body: g => { pa(g, '#4d4670', 'M-20 -26 L-8 -28 L0 -18 L8 -28 L20 -26 L34 -8 L24 2 L20 -4 L20 28 L-20 28 L-20 -4 L-24 2 L-34 -8Z'); ln(g, R.c, 4, 'M-20 6 L20 6 M-20 16 L20 16 M-8 -27 L6 2 M8 -27 L-4 -6'); },
      hands: g => { pa(g, '#6a4a50', 'M-16 28 L-14 -4 L-20 -16 L-14 -20 L-8 -10 L-6 -28 L0 -28 L2 -12 L6 -26 L12 -24 L10 -8 L16 -16 L20 -12 L12 8 L12 28Z'); ln(g, R.c, 5, 'M-15 14 L12 14 M-15 22 L12 22'); },
      feet: g => { pa(g, '#c8a05a', 'M-28 8 C-30 22 28 24 30 10 C28 0 8 4 -4 -2 L-6 -26 L-24 -26Z'); ln(g, R.c, 4.4, 'M-24 -18 L-6 -18 M-24 -8 L-5 -8 M-4 4 L6 12 M10 4 L4 14'); },
      ring: g => { ln(g, '#d8b45a', 7, 'M-17 8 A17 17 0 1 0 17 8 A17 17 0 1 0 -17 8'); pa(g, R.c, 'M0 -30 L11 -19 L0 -7 L-11 -19Z'); pa(g, '#fff', 'M0 -27 L-7 -19 L0 -19Z'); },
      charm: g => { pa(g, R.c, 'M4 -26 C24 -24 28 4 10 20 C2 27 -14 28 -20 24 C-6 20 2 12 0 4 C-16 4 -20 -24 4 -26Z'); el(g, '#2a1a28', 3, -12, 5); ln(g, 'rgba(255,255,255,.6)', 3, 'M14 -14 C18 -4 14 8 6 15'); },
    }[k];
    if (D) { const s = sprite([-40, -40, 80, 80], D, { s: 1.2, ol: 2.4 }); g.drawImage(s.c, 0, 0, S, S); }
    else { const s = this.weaponF(k, it.rar), z = Math.min(1.9, 112 / Math.max(s.bw, s.bh)); g.translate(S / 2, S / 2); g.rotate(k === 'yumi' ? -0.5 : -0.78); g.scale(z, z); g.drawImage(s.c, -s.bw / 2, -s.bh / 2, s.bw, s.bh); }
    return this.icons[key] = c.toDataURL();
  },
};
Art.load();
