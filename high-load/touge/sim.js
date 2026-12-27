// 走りの計算。車の状態は、道なりの距離 s・横のずれ d・道に対する向き a（右が +）で持つ
import { T, at, line, speeds, pick } from './track.js?v=20261228real1';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), S = Math.sign;
export const SPEC = { // top 最高速 m/s, acc 加速, grip 曲がる力, dg 横滑り中の倍率, ch ゲージのたまり方, loss 横滑りで失う速さ
  hatch: { top: 43.5, acc: 12.5, grip: 15.5, dg: 1.60, ch: 1.0, loss: 1.8 }, kei: { top: 41.6, acc: 15.0, grip: 15.2, dg: 1.70, ch: 1.22, loss: 1.4 }, coupe: { top: 45.8, acc: 11.0, grip: 15.4, dg: 1.50, ch: 0.9, loss: 2.2 },
};
export const LVT = [0.65, 1.45, 2.5], BT = [0, 0.6, 1.15, 1.9], BIG = 2.6;
export const newCar = (type, s, d) => ({ type, C: SPEC[type], s, d, v: 0, a: 0, st: 0, slip: 0, dr: 0, ch: 0, lv: 0, boost: 0, bp: 0, gauge: 0, draft: 0, dt: 0, hop: 0, hit: 0, brk: 0, off: false, lap: 0, t: 0, laps: [], done: 0, ev: [], o: at(s, d), top: 1, grip: 1 });
export function step(c, i, dt, assist = 0) {
  const o = at(c.s, c.d, c.o), C = c.C, ev = c.ev; c.st += (clamp(i.steer, -1, 1) - c.st) * Math.min(1, dt * (Math.abs(i.steer) > Math.abs(c.st) ? 9 : 13)); const st = c.st;
  // 横滑り：曲がりながら押すと始まる。長く、深く曲げるほど早くたまる
  if (i.drift && !c.dr && !c.dlock && Math.abs(st) > 0.25 && c.v > 12) { c.dr = S(st); c.ch = 0; c.lv = 0; c.hop = 0.22; ev.push('drift'); }
  if (!i.drift) c.dlock = false; if (c.dr && (!i.drift || c.v < 9)) { if (c.lv && c.v >= 9) { c.boost = Math.max(c.boost, BT[c.lv]); c.bp = Math.max(c.bp, 0.7 + c.lv * 0.1); c.gauge = Math.min(1, c.gauge + 0.05 * c.lv); ev.push('mini' + c.lv); } c.dr = 0; c.lv = 0; c.ch = 0; }
  if (i.boost && c.gauge >= 1 && c.t > 0) { c.gauge = 0; c.boost = BIG; c.bp = 1.35; ev.push('big'); }
  c.boost = Math.max(0, c.boost - dt); if (!c.boost) c.bp = 0; c.hop = Math.max(0, c.hop - dt); c.hit = Math.max(0, c.hit - dt);
  const off = c.off = Math.abs(c.d) + 0.55 > o.w; let top = C.top * c.top * (1 + 0.22 * c.bp * (c.boost > 0 ? 1 : 0)) * (1 + 0.05 * c.draft) * (off && !c.boost ? 0.62 : 1), acc = C.acc * (1 + (c.boost > 0 ? 1.3 * c.bp : 0)); c.brk = i.brake ? 1 : 0;
  if (i.brake) c.v -= 24 * dt; else if (i.gas !== false) c.v += (c.v < top ? acc * (1 - (c.v / top) ** 1.7) : -(c.v - top) * (off ? 2.4 : 1.3)) * dt; else c.v -= (2 + c.v * 0.05) * dt; c.v -= 9.8 * 0.55 * o.sl * dt; if (c.dr) c.v -= C.loss * (0.5 + 0.5 * Math.max(0, st * c.dr)) * dt; c.v = Math.max(0, c.v);
  let A = C.grip * c.grip * (off ? 0.72 : 1), q, cap = 1.75; if (c.dr) { A *= C.dg; q = c.dr * (0.60 + 0.50 * st * c.dr); cap = 2.1; const dp = Math.max(0, st * c.dr); c.ch += dt * C.ch * (0.55 + 0.75 * dp) * clamp((c.v - 9) / 14, 0.3, 1.15); const lv = c.ch > LVT[2] ? 3 : c.ch > LVT[1] ? 2 : c.ch > LVT[0] ? 1 : 0; if (lv > c.lv) ev.push('lv' + lv); c.lv = lv; c.gauge = Math.min(1, c.gauge + dt * 0.085 * C.ch * (0.6 + 0.6 * dp)); } else q = st;
  const yr = q * Math.min(cap, A / Math.max(6, c.v)) * clamp(c.v / 5, 0, 1), sf = Math.abs(i.steer) < 0.12 && !c.dr ? 1 : 0;
  c.a += (yr - o.k * c.v * Math.cos(c.a) * (1 - assist) ) * dt; c.a *= Math.exp(-dt * sf * (0.5 + 2.2 * assist)); c.a = clamp(c.a, -1.15, 1.15);
  c.slip += ((c.dr ? c.dr * (0.30 + 0.26 * Math.max(-0.4, st * c.dr)) : st * 0.05) - c.slip) * Math.min(1, dt * 7);
  const f = 1 / clamp(1 - o.k * c.d, 0.5, 1.6); c.ds = c.v * Math.cos(c.a) * f; c.s += c.ds * dt; c.d += c.v * Math.sin(c.a) * dt;
  const lim = at(c.s, 0, o).w + 0.15; if (Math.abs(c.d) > lim) { const e = S(c.d), im = c.v * Math.sin(c.a) * e; c.d = e * lim; if (im > 0) { c.v -= im * 0.55; c.a = -c.a * 0.22; if (im > 2.2 && !c.hit) { ev.push('wall'); c.hit = 0.35; c.im = im; } if (im > 6 && c.dr) { c.dr = 0; c.lv = 0; c.ch = 0; c.dlock = true; } } else c.a *= Math.exp(-dt * 3); c.v *= Math.exp(-dt * 0.35); }
  at(c.s, c.d, o); c.t += dt; return c;
}
// 車どうし：押し合いと、後ろについたときの引き込み
export function meet(cs, dt) {
  const L = T.L; for (const c of cs) c._dr = 0;
  for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) { const a = cs[i], b = cs[j]; if (a.ghost || b.ghost) continue; let ds = ((b.s - a.s) % L + L) % L; if (ds > L / 2) ds -= L; const dd = b.d - a.d, As = Math.abs(ds), Ad = Math.abs(dd);
    if (As < 3.9 && Ad < 1.78) { const px = 1.78 - Ad, ps = 3.9 - As; if (px < ps * 0.8 || As < 2) { const e = dd >= 0 ? 1 : -1, m = px * 0.5; a.d -= e * m; b.d += e * m; const av = a.v * Math.sin(a.a), bv = b.v * Math.sin(b.a); if ((av - bv) * e > 0) { const m2 = (av - bv) * 0.6; a.a -= m2 / Math.max(8, a.v); b.a += m2 / Math.max(8, b.v); if (Math.abs(av - bv) > 1.5) { a.ev.push('bump'); b.ev.push('bump'); } } } else { const [f, r] = ds > 0 ? [b, a] : [a, b]; r.s -= ps * 0.5; f.s += ps * 0.5; const dv = r.v - f.v; if (dv > 0) { r.v -= dv * 0.65; f.v += dv * 0.45; if (dv > 2) { a.ev.push('bump'); b.ev.push('bump'); } } } }
    const [f, r, g] = ds > 0 ? [b, a, As] : [a, b, As]; if (g > 4 && g < 19 && Ad < 1.7 && r.v > 24) r._dr = 1; }
  for (const c of cs) { const was = c.draft; c.draft += (c._dr - c.draft) * Math.min(1, dt * (c._dr ? 1.6 : 1.1)); if (c._dr) c.gauge = Math.min(1, c.gauge + dt * 0.06); if (was < 0.6 && c.draft >= 0.6) c.ev.push('draft'); }
}
// 相手の運転。skill 0.8〜1.05
export function driver(c, skill, seed = 0) {
  const A = c.C.grip * 1.42 * skill * skill, V = speeds(A, 60, 17), D = { V, dir: 0, off: (seed % 3 - 1) * 0.7, w: seed * 1.7, i: { steer: 0, gas: true, drift: false, brake: false, boost: false } };
  return (cs, dt) => { const i = D.i, L = 6 + c.v * 0.40, ln = line(), o = c.o; D.w += dt * 0.35; let off = D.off + 0.5 * Math.sin(D.w);
    for (const q of cs) { if (q === c || q.ghost) continue; let g = q.s - c.s; const M = T.L; g = ((g % M) + M) % M; if (g > 0 && g < 16 && Math.abs(q.d - c.d) < 2.1 && c.v > q.v - 1) off += (c.d >= q.d ? 1 : -1) * (q.d > 0 === c.d >= q.d ? 1.4 : 2.4); }
    const td = clamp(pick(ln.e, c.s + L) + off, -o.w + 1.5, o.w - 1.5), want = Math.atan2(td - c.d, L), yr = o.k * c.v + (want - c.a) * 3.6, cap = c.C.grip * c.grip / Math.max(6, c.v), n = yr / Math.min(1.75, cap);
    if (!c.dr) { i.drift = Math.abs(n) > 1.02 && c.v > 14 && skill > 0.8; i.steer = i.drift ? S(n) : clamp(n, -1, 1); } else { const m = yr / Math.min(2.1, cap * c.C.dg) * c.dr; i.steer = clamp((m - 0.6) / 0.5, -1, 1) * c.dr; if (m < 0.08 || (m < 0.3 && c.lv > 0)) i.drift = false; }
    const vt = pick(V, c.s + c.v * 0.12); i.brake = c.v > vt + 2.2; i.gas = c.v < vt + 0.6; i.boost = c.gauge >= 1 && Math.abs(o.k) < 0.006 && Math.abs(pick(ln.k, c.s + 45)) < 0.008; return i; };
}
