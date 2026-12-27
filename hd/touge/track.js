// コース：道の点の列と、道なりの位置 → 場所の計算。DIR = -1 で逆回り
export let T = null; let DIR = 1; const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const setDir = (d) => { DIR = d; if (T) T.line = null; }, dir = () => DIR;
export function setTrack(j) { const n = j.n, P = j.p, t = { n, L: j.L, ds: j.L / n, w: j.w, b: j.b, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), fx: new Float32Array(n), fz: new Float32Array(n), k: new Float32Array(n), sl: new Float32Array(n) }; for (let i = 0; i < n; i++) { t.x[i] = P[i * 3]; t.y[i] = P[i * 3 + 1]; t.z[i] = P[i * 3 + 2]; } const h = []; for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n, dx = t.x[b] - t.x[a], dz = t.z[b] - t.z[a], l = Math.hypot(dx, dz); t.fx[i] = dx / l; t.fz[i] = dz / l; t.sl[i] = (t.y[b] - t.y[a]) / l; h.push(Math.atan2(dx, -dz)); } for (let i = 0; i < n; i++) { let d = h[(i + 2) % n] - h[(i + n - 2) % n]; d = Math.atan2(Math.sin(d), Math.cos(d)); t.k[i] = d / (4 * t.ds); } return (T = t); } // k > 0：右へ曲がる
// 位置 s（m、走る向き）と横 d（右が +）→ x,y,z,fx,fz,w,b,k,sl
export function at(s, d = 0, o = {}) { if (DIR < 0) { s = -s; d = -d; } const n = T.n; let u = s / T.ds; u = ((u % n) + n) % n; const i = Math.floor(u) % n, j = (i + 1) % n, f = u - Math.floor(u), m = (a) => a[i] + (a[j] - a[i]) * f; let fx = m(T.fx), fz = m(T.fz); const l = Math.hypot(fx, fz); fx /= l; fz /= l; o.w = m(T.w); const b = m(T.b); o.x = m(T.x) - fz * d; o.z = m(T.z) + fx * d; o.y = m(T.y) + clamp(d, -o.w - 3, o.w + 3) * b; o.fx = fx * DIR; o.fz = fz * DIR; o.b = b * DIR; o.k = m(T.k) * DIR; o.sl = m(T.sl) * DIR; o.i = i; return o; }
// 走りやすい線（外・内・外）と、そこを曲がれる速さのもと
export function line() {
  if (T.line) return T.line; const n = T.n, e = new Float64Array(n), q = at(0), P = Array.from({ length: n }, (_, i) => ({ ...at(i * T.ds, 0, q) }));
  const X = (i) => P[i].x - P[i].fz * e[i], Z = (i) => P[i].z + P[i].fx * e[i];
  for (const st of [16, 8, 4, 2]) for (let it = 0; it < 260; it++) for (let i = 0; i < n; i++) { const a = (i + n - st) % n, b = (i + st) % n, mx = (X(a) + X(b)) / 2 - P[i].x, mz = (Z(a) + Z(b)) / 2 - P[i].z, d = -mx * P[i].fz + mz * P[i].fx, m = P[i].w - 1.5; e[i] += (clamp(d, -m, m) - e[i]) * 0.55; }
  const k = new Float64Array(n); for (let i = 0; i < n; i++) { const a = (i + n - 3) % n, b = (i + 3) % n, ax = X(i) - X(a), az = Z(i) - Z(a), bx = X(b) - X(i), bz = Z(b) - Z(i); k[i] = Math.atan2(ax * bz - az * bx, ax * bx + az * bz) / ((Math.hypot(ax, az) + Math.hypot(bx, bz)) / 2); }
  return (T.line = { e, k });
}
export function speeds(A, top, B = 15) { const { k } = line(), n = T.n, v = new Float64Array(n); for (let i = 0; i < n; i++) v[i] = Math.min(top, Math.sqrt(A / Math.max(1e-4, Math.abs(k[i])))); for (let r = 0; r < 2; r++) for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[(i + 1) % n] ** 2 + 2 * B * T.ds)); return v; }
export const pick = (a, s) => { const n = T.n; let u = s / T.ds; u = ((u % n) + n) % n; const i = Math.floor(u) % n; return a[i] + (a[(i + 1) % n] - a[i]) * (u - Math.floor(u)); };
