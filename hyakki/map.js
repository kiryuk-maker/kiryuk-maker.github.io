'use strict';
// ===== 迷宮の生成 =====
const TS = 48;
class Floor {
  constructor(d) {
    this.d = d; this.z = zoneOf(d); this.boss = d > 0 && (d % 5 === 0 || d === DUNS[GM.dg].max);
    this.w = this.h = d === 0 ? 26 : this.boss ? 40 : 62;
    this.g = new Uint8Array(this.w * this.h); this.seen = new Uint8Array(this.w * this.h);
    this.rooms = []; this.chunks = new Map(); this.lamps = [];
    if (d === 0) this.village(); else if (this.boss) this.arena(); else this.dungeon();
    this.placeLamps();
  }
  at(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.g[y * this.w + x]; }
  solid(px, py) { return !this.at(Math.floor(px / TS), Math.floor(py / TS)); }
  dig(x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i > 1 && j > 1 && i < this.w - 2 && j < this.h - 2) this.g[j * this.w + i] = 1; }
  room(x, y, w, h) { const r = { x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1), i: this.rooms.length }; this.rooms.push(r); this.dig(x, y, w, h); return r; }
  link(a, b) {
    const hz = Math.random() < 0.5, x0 = Math.min(a.cx, b.cx), x1 = Math.max(a.cx, b.cx), y0 = Math.min(a.cy, b.cy), y1 = Math.max(a.cy, b.cy);
    this.dig(x0 - 1, (hz ? a.cy : b.cy) - 1, x1 - x0 + 3, 3); this.dig((hz ? b.cx : a.cx) - 1, y0 - 1, 3, y1 - y0 + 3);
  }
  village() {
    const r = this.room(4, 5, 18, 15); this.start = r; this.exit = r;
    for (const [x, y] of [[4, 5], [5, 5], [4, 6], [21, 5], [20, 5], [21, 6], [4, 19], [5, 19], [21, 19], [20, 19], [4, 18], [21, 18]]) this.g[y * this.w + x] = 0;
  }
  arena() { const a = this.room(17, 31, 7, 5), b = this.room(9, 7, 22, 17); this.link(a, b); this.start = a; this.exit = b; }
  dungeon() {
    const want = 11 + Math.min(4, this.d >> 2);
    for (let t = 0; t < 600 && this.rooms.length < want; t++) {
      const w = ri(8, 14), h = ri(7, 11), x = ri(3, this.w - w - 4), y = ri(4, this.h - h - 4);
      if (this.rooms.some(r => x < r.x + r.w + 3 && x + w + 3 > r.x && y < r.y + r.h + 3 && y + h + 3 > r.y)) continue;
      this.room(x, y, w, h);
    }
    const D = (a, b) => Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy), inn = [this.rooms[0]], out = this.rooms.slice(1);
    while (out.length) {
      let best = null; for (const a of inn) for (const b of out) { const d = D(a, b); if (!best || d < best[0]) best = [d, a, b]; }
      this.link(best[1], best[2]); inn.push(best[2]); out.splice(out.indexOf(best[2]), 1);
    }
    for (let i = 0; i < 2; i++) { const a = pick(this.rooms), b = this.rooms.filter(r => r !== a).sort((p, q) => D(a, p) - D(a, q))[ri(1, 2)]; if (b) this.link(a, b); }
    // 柱
    for (const r of this.rooms) if (r.w >= 11 && r.h >= 9 && Math.random() < 0.6) for (const [i, j] of [[2, 2], [r.w - 3, 2], [2, r.h - 3], [r.w - 3, r.h - 3]]) this.g[(r.y + j) * this.w + r.x + i] = 0;
    this.start = pick(this.rooms);
    const f = this.flow(this.start.cx, this.start.cy); let far = -1;
    for (const r of this.rooms) { r.dist = f[r.cy * this.w + r.cx]; if (r.dist > far) { far = r.dist; this.exit = r; } }
  }
  flow(tx, ty, max = 9999) {
    const w = this.w, f = new Int16Array(w * this.h).fill(-1), q = new Int32Array(w * this.h); let a = 0, b = 0;
    const s = ty * w + tx; if (!this.g[s]) return f; f[s] = 0; q[b++] = s;
    while (a < b) { const c = q[a++], v = f[c] + 1; if (v > max) break; for (const o of [1, -1, w, -w]) { const n = c + o; if (this.g[n] && f[n] < 0) { f[n] = v; q[b++] = n; } } }
    return f;
  }
  // 流れに沿って次に向かう方向
  step(f, px, py) {
    const x = Math.floor(px / TS), y = Math.floor(py / TS), w = this.w; let best = f[y * w + x], bx = 0, by = 0;
    if (best < 0) best = 9999;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      if (!i && !j) continue; const v = this.at(x + i, y + j) ? f[(y + j) * w + x + i] : -1; if (v < 0) continue;
      if (i && j && (!this.at(x + i, y) || !this.at(x, y + j))) continue;
      if (v < best) { best = v; bx = i; by = j; }
    }
    if (!bx && !by) return null;
    return Math.atan2((y + by + 0.5) * TS - py, (x + bx + 0.5) * TS - px);
  }
  los(x0, y0, x1, y1) { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 16); for (let i = 1; i < n; i++) if (this.solid(lerp(x0, x1, i / n), lerp(y0, y1, i / n))) return false; return true; }
  move(o, dx, dy) {
    const r = Math.min(o.r, 20); let hit = false;
    const bad = (x, y) => this.solid(x - r, y - r * 0.6) || this.solid(x + r, y - r * 0.6) || this.solid(x - r, y + r * 0.5) || this.solid(x + r, y + r * 0.5);
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 12));
    for (let i = 0; i < n; i++) {
      if (!bad(o.x + dx / n, o.y)) o.x += dx / n; else hit = true;
      if (!bad(o.x, o.y + dy / n)) o.y += dy / n; else hit = true;
    }
    return hit;
  }
  placeLamps() {
    for (let y = 1; y < this.h - 1; y++) for (let x = 1; x < this.w - 1; x++)
      if (!this.at(x, y) && this.at(x, y + 1) && this.at(x - 1, y + 1) && this.at(x + 1, y + 1) && Math.random() < 0.2 && !this.lamps.some(l => Math.hypot(l.tx - x, l.ty - y) < 5))
        this.lamps.push({ tx: x, ty: y, x: (x + 0.5) * TS, y: (y + 0.55) * TS, s: rnd(9) });
  }
  reveal(px, py) {
    const x = Math.floor(px / TS), y = Math.floor(py / TS), R = 8; let ch = false;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { if (i * i + j * j > R * R) continue; const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue; const k = Y * this.w + X; if (!this.seen[k]) { this.seen[k] = 1; ch = true; } }
    return ch;
  }
  // ----- 床と壁の絵（8x8 マスごとに 1 回だけ描く） -----
  chunk(cx, cy) {
    const key = cx + ',' + cy; let c = this.chunks.get(key); if (c) return c;
    const S = 1.6, N = 8; c = document.createElement('canvas'); c.width = c.height = N * TS * S;
    const g = c.getContext('2d'); g.scale(S, S); g.translate(-cx * N * TS, -cy * N * TS);
    if (Art.im.ground && Art.im.walls) this.paint(g, cx * N, cy * N, N);
    else for (let y = cy * N - 1; y <= cy * N + N; y++) for (let x = cx * N - 1; x <= cx * N + N; x++) this.tile(g, x, y);
    this.chunks.set(key, c); return c;
  }
  // 画像の質感で描く。ground は 1 枚 5 マス分、walls は横 5 マス分で繰り返す
  paint(g, x0, y0, N) {
    const zi = (this.z.art ?? -1), Q = 384, tex = (i, j) => { const k = 'g' + i + j; if (!Floor.tex[k]) { const m = document.createElement('canvas'); m.width = m.height = Q; m.getContext('2d').drawImage(Art.im.ground, i * Q, j * Q, Q, Q, 0, 0, Q, Q); Floor.tex[k] = m; } const p = g.createPattern(Floor.tex[k], 'repeat'); p.setTransform(new DOMMatrix().scale(5 * TS / Q)); return p; };
    const X0 = x0 * TS, Y0 = y0 * TS, L = N * TS, all = fn => { for (let y = y0 - 1; y <= y0 + N; y++) for (let x = x0 - 1; x <= x0 + N; x++) fn(x, y, x * TS, y * TS); };
    g.fillStyle = zi < 0 ? tex(0, 0) : tex(zi, 1); g.fillRect(X0, Y0, L, L);
    if (zi < 0) { // 村の石の道：ふちをぼかして草になじませる
      const s = 1.6, m = document.createElement('canvas'); m.width = m.height = L * s; const q = m.getContext('2d'); q.scale(s, s); q.translate(-X0, -Y0);
      all((x, y, X, Y) => { if (!this.at(x, y) || !(Math.abs(x - 12.5) < 1.6 || Math.abs(y - 12) < 1.1)) return; const a = X + 24, b = Y + 24, r = 31 + this.h2(x, y, 3) * 12, w = q.createRadialGradient(a, b, r * 0.6, a, b, r); w.addColorStop(0, '#000'); w.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = w; q.fillRect(a - r, b - r, r * 2, r * 2); });
      q.globalCompositeOperation = 'source-in'; q.fillStyle = tex(1, 0); q.fillRect(X0, Y0, L, L); g.drawImage(m, X0, Y0, L, L);
    }
    const sh = (x, y, w, h, vx, vy, a) => { const s = g.createLinearGradient(x, y, x + vx, y + vy); s.addColorStop(0, `rgba(6,2,12,${a})`); s.addColorStop(1, 'rgba(6,2,12,0)'); g.fillStyle = s; g.fillRect(x, y, w, h); };
    all((x, y, X, Y) => { if (!this.at(x, y)) return; if (!this.at(x, y - 1)) sh(X, Y, TS, 28, 0, 28, 0.6); if (!this.at(x - 1, y)) sh(X, Y, 15, TS, 15, 0, 0.42); });
    const W = Art.im.walls, ww = W.width / 5, wh = W.height / 4, cap = zi < 0 ? tex(2, 0) : this.z.cap;
    all((x, y, X, Y) => {
      if (this.at(x, y)) return;
      if (this.at(x, y + 1)) { g.drawImage(W, (x % 5 + 5) % 5 * ww, (zi + 1) * wh, ww, wh, X, Y, TS + 0.4, TS); return; }
      g.fillStyle = cap; g.fillRect(X, Y, TS + 0.4, TS + 0.4); g.fillStyle = this.z.edge; g.globalAlpha = 0.6;
      if (this.at(x, y - 1)) g.fillRect(X, Y, TS + 0.4, 3); if (this.at(x - 1, y)) g.fillRect(X, Y, 3, TS + 0.4); if (this.at(x + 1, y)) g.fillRect(X + TS - 3, Y, 3.4, TS + 0.4); g.globalAlpha = 1;
    });
  }
  h2(x, y, k = 0) { let n = (x * 374761393 + y * 668265263 + k * 982451653 + this.d * 7919) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
  tile(g, x, y) {
    const z = this.z, X = x * TS, Y = y * TS, h = (k = 0) => this.h2(x, y, k), zi = z.art ?? -1;
    if (this.at(x, y)) {
      g.fillStyle = z.floor[Math.floor(h() * 3)]; g.fillRect(X, Y, TS + 0.6, TS + 0.6);
      if (this.d === 0) {
        for (let i = 0; i < 7; i++) { g.strokeStyle = i % 2 ? '#6b8560' : '#3c4c3e'; g.lineWidth = 1.4; const a = X + h(i) * TS, b = Y + h(i + 20) * TS; g.beginPath(); g.moveTo(a, b); g.lineTo(a + h(i + 40) * 4 - 2, b - 5); g.stroke(); }
        const mid = Math.abs(x - 12.5) < 1.6 || Math.abs(y - 12) < 1.1;
        if (mid) { g.fillStyle = '#7c7568'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(X + 9 + h(i + 3) * 30, Y + 8 + i * 15, 12 + h(i + 6) * 5, 7, h(i) - 0.5, 0, 7); g.fill(); } }
      } else {
        // 石畳
        g.strokeStyle = z.line; g.lineWidth = 1.6; const o = y % 2 ? TS / 2 : 0;
        g.beginPath(); g.moveTo(X, Y); g.lineTo(X + TS, Y); g.moveTo(X + o, Y); g.lineTo(X + o, Y + TS); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(X, Y + 1.5, TS, 2);
        for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.14)'; g.beginPath(); g.ellipse(X + h(i + 1) * TS, Y + h(i + 9) * TS, 1 + h(i + 5) * 4, 1 + h(i) * 2, 0, 0, 7); g.fill(); }
        if (h(30) < 0.13) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2; g.beginPath(); let a = X + h(31) * 40, b = Y + h(32) * 20; g.moveTo(a, b); for (let i = 0; i < 4; i++) { a += h(33 + i) * 16 - 5; b += 7; g.lineTo(a, b); } g.stroke(); }
        if (zi === 0 && h(40) < 0.09) { g.fillStyle = 'rgba(120,200,210,.22)'; g.beginPath(); g.ellipse(X + 24, Y + 26, 17 + h(41) * 5, 9, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(220,250,255,.25)'; g.beginPath(); g.ellipse(X + 18, Y + 23, 6, 1.6, -0.2, 0, 7); g.fill(); }
        if (zi === 0 && h(44) < 0.2) { g.fillStyle = 'rgba(95,150,110,.35)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(X + h(45 + i) * TS, Y + h(50 + i) * TS, 2 + h(55 + i) * 4, 0, 7); g.fill(); } }
        if (zi === 1 && h(40) < 0.22) for (let i = 0; i < 3; i++) { g.fillStyle = ['#c8542f', '#d98a35', '#a43a35'][i]; g.save(); g.translate(X + h(41 + i) * TS, Y + h(47 + i) * TS); g.rotate(h(52 + i) * 6); g.beginPath(); g.moveTo(-4, 0); g.quadraticCurveTo(0, -4, 4, 0); g.quadraticCurveTo(0, 3, -4, 0); g.fill(); g.restore(); }
        if (zi === 2 && h(40) < 0.14) { g.strokeStyle = 'rgba(255,90,30,.35)'; g.lineWidth = 5; g.lineCap = 'round'; const p = new Path2D(); let a = X + 6, b = Y + h(42) * 40; p.moveTo(a, b); for (let i = 0; i < 3; i++) { a += 11; b = Y + 6 + h(43 + i) * 36; p.lineTo(a, b); } g.stroke(p); g.strokeStyle = '#ffb04a'; g.lineWidth = 1.6; g.stroke(p); }
      }
      if (!this.at(x, y - 1)) { const s = g.createLinearGradient(0, Y, 0, Y + 26); s.addColorStop(0, 'rgba(0,0,0,.55)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(X, Y, TS + 0.6, 26); }
      if (!this.at(x - 1, y)) { const s = g.createLinearGradient(X, 0, X + 14, 0); s.addColorStop(0, 'rgba(0,0,0,.4)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(X, Y, 14, TS + 0.6); }
      return;
    }
    if (this.at(x, y + 1)) { // 正面の壁
      const s = g.createLinearGradient(0, Y, 0, Y + TS); s.addColorStop(0, z.wall[0]); s.addColorStop(1, z.wall[1]); g.fillStyle = s; g.fillRect(X, Y, TS + 0.6, TS + 0.6);
      if (this.d === 0) { for (let i = 0; i < 5; i++) { g.fillStyle = ['#2c4a3a', '#39604a', '#456f52'][i % 3]; g.beginPath(); g.arc(X + h(i) * TS, Y + 8 + h(i + 5) * 30, 13, 0, 7); g.fill(); } }
      else if (zi === 1) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(X + 10, Y + 14, TS - 20, TS - 14); g.fillStyle = '#c14a36'; g.fillRect(X, Y, 9, TS); g.fillRect(X, Y + 7, TS + 1, 6); g.fillStyle = '#e8735a'; g.fillRect(X + 1.5, Y + 7, 2, TS - 7); g.fillStyle = '#1b1216'; g.fillRect(X, Y + TS - 7, 9, 7); }
      else { g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1.5; for (let j = 0; j < 3; j++) { const yy = Y + 6 + j * 14, o = j % 2 ? 12 : 30; g.beginPath(); g.moveTo(X, yy); g.lineTo(X + TS, yy); g.moveTo(X + o + h(j) * 4, yy); g.lineTo(X + o + h(j) * 4, yy + 14); g.stroke(); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(X, yy + 1, TS, 2); }
        if (h(60) < 0.35) { g.fillStyle = zi === 2 ? 'rgba(255,110,40,.35)' : 'rgba(95,183,140,.4)'; for (let i = 0; i < 4; i++) g.fillRect(X + h(61 + i) * 40, Y + 4, 3, 8 + h(66 + i) * 22); } }
      g.fillStyle = z.edge; g.fillRect(X, Y, TS + 0.6, 5); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(X, Y, TS + 0.6, 1.5);
      return;
    }
    g.fillStyle = z.cap; g.fillRect(X, Y, TS + 0.6, TS + 0.6);
    if (this.d === 0) for (let i = 0; i < 4; i++) { g.fillStyle = ['#1f3430', '#26403a', '#1a2c2b'][i % 3]; g.beginPath(); g.arc(X + h(i) * TS, Y + h(i + 9) * TS, 15, 0, 7); g.fill(); }
    g.fillStyle = z.edge; g.globalAlpha = 0.6;
    if (this.at(x, y - 1)) g.fillRect(X, Y, TS + 0.6, 3); if (this.at(x - 1, y)) g.fillRect(X, Y, 3, TS + 0.6); if (this.at(x + 1, y)) g.fillRect(X + TS - 3, Y, 3.6, TS + 0.6);
    g.globalAlpha = 1;
  }
}
Floor.tex = {};
