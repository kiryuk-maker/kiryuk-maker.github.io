// 描画の共通部品：手続き型テクスチャ・頂点ごとの質感を持つ一体モデル・水・発光素材・よく使うモデル
// 方針：1 つのモデルは 1 ドローコールにまとめる（色・粗さ・金属感・発光を頂点に持たせる）。重い計算は起動時に 1 回だけ
import * as THREE from './vendor/three.module.js';
import {photoMaterial, realTreeData, realisticRock} from './realism-vr.js';

const V3 = THREE.Vector3;
const col = (c) => (c && c.isColor ? c : new THREE.Color(c));
export const rnd = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const mix = (a, b, t) => a + (b - a) * t, sat = (x) => Math.max(0, Math.min(1, x)), ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ============================== 手続き型テクスチャ（継ぎ目なし） ==============================
function tileNoise(seed) {
  const R = rnd(seed), P = new Uint8Array(512), V = new Float32Array(256);
  for (let i = 0; i < 256; i++) { P[i] = i; V[i] = R(); }
  for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = P[i]; P[i] = P[j]; P[j] = t; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const h = (x, y) => V[P[P[x & 255] + (y & 255)]];
  const raw = (x, y, px, py) => { // px, py：この数で繰り返す
    const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const x0 = ((xi % px) + px) % px, y0 = ((yi % py) + py) % py, x1 = (x0 + 1) % px, y1 = (y0 + 1) % py;
    const a = h(x0, y0), b = h(x1, y0), c = h(x0, y1), d = h(x1, y1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  const fbm = (u, v, px, py = px, oct = 5) => { let a = 0.5, s = 0; for (let i = 0; i < oct; i++) { s += a * raw(u * px + i * 17, v * py + i * 31, px, py); px *= 2; py *= 2; a *= 0.5; } return s; };
  return { n: (u, v, px, py = px) => raw(u * px, v * py, px, py), fbm, h };
}
// f(u, v, N) → [高さ, r, g, b, 粗さ, 金属]（色は 0〜1 の sRGB）
// 画素の格子に沿ったノイズを層ごとにまとめて作って使い回す（1 画素ずつ計算するより約 10 倍速い）
function gridNoise(seed, size) {
  const { h } = tileNoise(seed), L = {}, G = { i: 0, h };
  const layer = (px, py) => {
    const out = new Float32Array(size * size), xi = new Int32Array(size), xf = new Float32Array(size), row = new Float32Array(px + 1);
    for (let x = 0; x < size; x++) { const a = x / size * px, b = Math.floor(a), t = a - b; xi[x] = b; xf[x] = t * t * (3 - 2 * t); }
    for (let y = 0, i = 0; y < size; y++) {
      const a = y / size * py, b = Math.floor(a), b1 = (b + 1) % py; let t = a - b; t = t * t * (3 - 2 * t);
      for (let x = 0; x < px; x++) { const p = h(x, b); row[x] = p + (h(x, b1) - p) * t; } row[px] = row[0];
      for (let x = 0; x < size; x++, i++) { const p = row[xi[x]]; out[i] = p + (row[xi[x] + 1] - p) * xf[x]; }
    }
    return out;
  };
  const get = (px, py) => (L[px * 4096 + py] ||= layer(px, py));
  G.n = (u, v, px, py = px) => get(px, py)[G.i];
  G.fbm = (u, v, px, py = px, oct = 5) => {
    const k = -(px * 4096 + py) * 8 - oct; let o = L[k];
    if (!o) { o = L[k] = new Float32Array(size * size); let a = 0.5; for (let q = 0, x = px, y = py; q < oct; q++, x *= 2, y *= 2, a *= 0.5) { const l = get(x, y); for (let i = 0; i < o.length; i++) o[i] += l[i] * a; } }
    return o[G.i];
  };
  return G;
}
function genTex(size, f, seed, bump) {
  const N = gridNoise(seed, size), n = size * size, H = new Float32Array(n), C = new Uint8ClampedArray(n * 4), R = new Uint8ClampedArray(n * 4), M = new Uint8ClampedArray(n * 4);
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    N.i = i; const o = f(x / size, y / size, N), j = i * 4; H[i] = o[0];
    C[j] = o[1] * 255; C[j + 1] = o[2] * 255; C[j + 2] = o[3] * 255; C[j + 3] = 255;
    R[j] = 255; R[j + 1] = o[4] * 255; R[j + 2] = (o[5] ?? 1) * 255; R[j + 3] = 255;
  }
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const l = H[y * size + (x + size - 1) % size], r = H[y * size + (x + 1) % size], t = H[((y + size - 1) % size) * size + x], b = H[((y + 1) % size) * size + x];
    const nx = (l - r) * bump, ny = (b - t) * bump, k = 1 / Math.hypot(nx, ny, 1), j = i * 4;
    M[j] = (nx * k * 0.5 + 0.5) * 255; M[j + 1] = (ny * k * 0.5 + 0.5) * 255; M[j + 2] = (k * 0.5 + 0.5) * 255; M[j + 3] = 255;
  }
  const mk = (d, srgb) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = size; cv.getContext('2d').putImageData(new ImageData(d, size, size), 0, 0);
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  return { map: mk(C, true), normalMap: mk(M), roughnessMap: mk(R) };
}
const rgb = (hex) => [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];
const m3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const KINDS = {
  grass: { bump: 5, f: (o) => {
    const A = rgb(o.a ?? 0x2f5a24), B = rgb(o.b ?? 0x6f9a3c), D = rgb(o.d ?? 0x4a3d22);
    return (u, v, N) => {
      const big = N.fbm(u, v, 4, 4, 3) + 0.04, fine = N.n(u, v, 83) * 0.34 + N.n(u, v, 151) * 0.36 + N.n(u, v, 247) * 0.3, t = sat((fine - 0.5) * 1.5 + 0.4 + (big - 0.48) * 1.1);
      const c = m3(m3(A, B, t), D, ss(0.57, 0.73, N.fbm(u, v, 6, 6, 3)) * (o.dirt ?? 0.35)), k = 0.72 + fine * 0.5;
      return [fine * 0.6 + big * 0.5, c[0] * k, c[1] * k, c[2] * k, 0.95];
    };
  } },
  dirt: { bump: 4, f: (o) => {
    const A = rgb(o.a ?? 0x6a4a30), B = rgb(o.b ?? 0xa07a52);
    return (u, v, N) => { const n = N.fbm(u, v, 6, 6, 4), p = ss(0.8, 0.92, N.n(u, v, 120)), q = N.n(u, v, 200), c = m3(A, B, sat(n * 1.1 - 0.05)), k = 0.9 + q * 0.18 - p * 0.14; return [n * 0.8 + q * 0.12 + p * 0.1, c[0] * k, c[1] * k, c[2] * k, 0.95]; };
  } },
  wood: { bump: 3, f: (o) => {
    const A = rgb(o.a ?? 0x5a3a22), B = rgb(o.b ?? 0xa8754a), n = o.planks ?? 6;
    return (u, v, N) => {
      const pi = Math.floor(u * n), pf = u * n - pi, off = N.h(pi, 3), row = Math.floor((v + off) * 2), vf = ((v + off) * 2) % 1;
      const g = N.n(u, v, 90, 4) * 0.55 + N.n(u, v, 200, 8) * 0.25 + N.fbm(u, v, 5, 2) * 0.5;
      const gap = Math.min(ss(0, 0.035, pf), ss(0, 0.035, 1 - pf), o.ends === false ? 1 : Math.min(ss(0, 0.006, vf), ss(0, 0.006, 1 - vf)));
      const tone = 0.78 + N.h(pi + 7, (row % 2) + pi * 5) * 0.4, c = m3(A, B, sat(g * 0.95)), k = tone * mix(0.28, 1, gap);
      return [gap * 0.8 + g * 0.18, c[0] * k, c[1] * k, c[2] * k, mix(0.9, o.rough ?? 0.5, gap) + g * 0.1];
    };
  } },
  panel: { bump: 3, f: (o) => {
    const A = rgb(o.a ?? 0x2a2f44), B = rgb(o.b ?? 0x3c4460), n = o.n ?? 2;
    return (u, v, N) => {
      const iu = Math.floor(u * n), iv = Math.floor(v * n), x = u * n - iu, y = v * n - iv, e = Math.min(x, 1 - x, y, 1 - y);
      const gap = ss(0.004, 0.018, e), bev = ss(0.018, 0.04, e), t = N.h(iu + 3, iv + 9);
      let inner = 1; const ix = 0.3 - Math.abs(x - 0.5), iy = 0.3 - Math.abs(y - 0.5);
      if (t > 0.45 && ix > 0 && iy > 0) inner = mix(1, 0.8, ss(0, 0.02, Math.min(ix, iy)));
      const rv = 1 - ss(0.013, 0.02, Math.hypot(Math.min(x, 1 - x) - 0.07, Math.min(y, 1 - y) - 0.07));
      const sc = N.n(u, v, 10, 220) * 0.5 + N.fbm(u, v, 8) * 0.5, c = m3(A, B, sat(t * 0.6 + sc * 0.6)), k = mix(0.18, 1, gap) * mix(0.8, 1, bev) * inner * (1 + rv * 0.25);
      return [gap * 0.5 + bev * 0.3 + inner * 0.8 + rv * 0.25, c[0] * k, c[1] * k, c[2] * k, sat((o.rough ?? 0.32) + sc * 0.22 + (1 - gap) * 0.4), gap];
    };
  } },
  stone: { bump: 5, f: (o) => {
    const A = rgb(o.a ?? 0x3a3648), B = rgb(o.b ?? 0x6c667c), n = o.n ?? 4;
    return (u, v, N) => {
      const row = Math.floor(v * n), ux = u * n + (o.brick ? (row % 2) * 0.5 : 0), iu = ((Math.floor(ux) % n) + n) % n, x = ux - Math.floor(ux), y = v * n - row;
      const gap = ss(0.012, 0.05, Math.min(x, 1 - x, y, 1 - y) + (N.fbm(u, v, 12) - 0.5) * 0.04), r = N.fbm(u, v, 8, 8, 4);
      const tone = 0.75 + N.h(iu + 11, row + 5) * 0.45, c = m3(A, B, sat(r * 1.4 - 0.2)), cr = 1 - 0.3 * (1 - ss(0, 0.02, Math.abs(N.fbm(u, v, 3) - 0.5))), k = tone * mix(0.3, 1, gap) * cr;
      return [gap + r * 0.35 - (1 - cr) * 0.6, c[0] * k, c[1] * k, c[2] * k, sat((o.rough ?? 0.75) + (r - 0.5) * 0.4)];
    };
  } },
  leather: { bump: 2.2, f: () => (u, v, N) => {
    const S = 34, iu = Math.floor(u * S), iv = Math.floor(v * S); let m = 9, m2 = 9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const gx = ((iu + a) % S + S) % S, gy = ((iv + b) % S + S) % S, d = Math.hypot(iu + a + N.h(gx, gy) - u * S, iv + b + N.h(gx + 40, gy + 80) - v * S); if (d < m) { m2 = m; m = d; } else if (d < m2) m2 = d; }
    const e = ss(0, 0.22, m2 - m), k = mix(0.72, 1, e) * (0.9 + 0.2 * N.fbm(u, v, 5)); return [e, k, k, k, mix(0.75, 0.42, e)];
  } },
  brushed: { bump: 0.8, f: () => (u, v, N) => { const n = N.n(u, v, 3, 256) * 0.6 + N.n(u, v, 6, 128) * 0.4, k = 0.82 + n * 0.2; return [n, k, k, k, 0.75 + n * 0.25]; } },
  cloth: { bump: 2, f: (o) => { const A = rgb(o.a ?? 0xffffff); return (u, v, N) => { const S = 64, a = Math.sin(u * S * 6.2832) * 0.5 + 0.5, b = Math.sin(v * S * 6.2832) * 0.5 + 0.5, w = (Math.floor(u * S) + Math.floor(v * S)) % 2 ? a : b, k = 0.78 + w * 0.15 + (N.fbm(u, v, 6) - 0.5) * 0.2; return [w, A[0] * k, A[1] * k, A[2] * k, 0.95]; }; } },
  rubber: { bump: 3, f: (o) => { const A = rgb(o.a ?? 0x1a1d28); return (u, v, N) => { const S = 12, d = 1 - ss(0.22, 0.3, Math.hypot((u * S) % 1 - 0.5, (v * S) % 1 - 0.5)), n = N.fbm(u, v, 30), k = 0.85 + d * 0.25 + (n - 0.5) * 0.3; return [d * 0.8 + n * 0.1, A[0] * k, A[1] * k, A[2] * k, 0.7]; }; } },
};
const texCache = {};
export function tex(kind, o = {}) {
  const key = kind + JSON.stringify(o); if (texCache[key]) return texCache[key];
  const k = KINDS[kind]; return texCache[key] = genTex(o.size || 512, k.f(o), o.seed || 7, (o.bump ?? 1) * k.bump);
}
let waterN = null;
const waterNormal = () => (waterN ||= genTex(256, (u, v, N) => [N.fbm(u, v, 6, 6, 5), 0, 0, 0, 0], 23, 9).normalMap);
// 床や壁など広い面に貼る質感つき素材。rep は模様 1 枚の繰り返し回数
export function texMat(kind, o = {}, rep = 1, m = {}) {
  const phot=photoMaterial(kind,o,rep,m);if(phot)return phot;
  const t = tex(kind, o), r = Array.isArray(rep) ? rep : [rep, rep], c = (x) => { const y = x.clone(); y.repeat.set(...r); y.needsUpdate = true; return y; };
  const { metal = 0, ...rest } = m;
  // 草と土はつやがないので、反射計算のない軽い素材にする
  if (kind === 'grass' || kind === 'dirt') { const l = new THREE.MeshLambertMaterial({ map: c(t.map), normalMap: c(t.normalMap), ...rest }); l.color.multiplyScalar(1.18); return l; }
  const rm = c(t.roughnessMap);
  return new THREE.MeshStandardMaterial({ map: c(t.map), normalMap: c(t.normalMap), roughnessMap: rm, metalnessMap: metal ? rm : null, roughness: 1, metalness: metal, ...rest });
}

// ============================== 一体モデル ==============================
export function roundBox(w, h, d, r = 0.02, s = 2) {
  r = Math.min(r, w / 2, h / 2, d / 2); const n = s * 2 + 1, g = new THREE.BoxGeometry(2, 2, 2, n, n, n), P = g.attributes.position, Nn = g.attributes.normal, v = new V3();
  const f = (u) => { const a = Math.abs(u); return a <= 1 / n + 1e-4 ? 0 : Math.sign(u) * (a - 1 / n) / (1 - 1 / n); };
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i); v.set(Math.tan(f(x) * Math.PI / 4), Math.tan(f(y) * Math.PI / 4), Math.tan(f(z) * Math.PI / 4)).normalize();
    P.setXYZ(i, Math.sign(x) * (w / 2 - r) + v.x * r, Math.sign(y) * (h / 2 - r) + v.y * r, Math.sign(z) * (d / 2 - r) + v.z * r); Nn.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
export const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
// 同じ位置の頂点の法線をそろえる（角のない面にする）
export function smoothNormals(geo) {
  geo.computeVertexNormals(); const P = geo.attributes.position, Nn = geo.attributes.normal, m = new Map();
  const key = (i) => `${Math.round(P.getX(i) * 2000)},${Math.round(P.getY(i) * 2000)},${Math.round(P.getZ(i) * 2000)}`;
  for (let i = 0; i < P.count; i++) { const k = key(i), e = m.get(k) || [0, 0, 0]; e[0] += Nn.getX(i); e[1] += Nn.getY(i); e[2] += Nn.getZ(i); m.set(k, e); }
  for (let i = 0; i < P.count; i++) { const e = m.get(key(i)), l = Math.hypot(...e) || 1; Nn.setXYZ(i, e[0] / l, e[1] / l, e[2] / l); }
  return geo;
}
// 表面をでこぼこにする（岩・木の葉・雲）
export function lumpy(geo, amt = 0.2, freq = 2, seed = 1) {
  const P = geo.attributes.position, N = tileNoise(seed * 97 + 5), k2 = (a, b) => N.n(a / 64 + 0.37, b / 64 + 0.61, 64);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), X = Math.round(x * 1e4) / 1e4 * freq, Y = Math.round(y * 1e4) / 1e4 * freq, Z = Math.round(z * 1e4) / 1e4 * freq;
    const n = (k2(X, Y) + k2(Y + 7, Z) + k2(Z + 13, X)) / 3, k = 1 + (n - 0.5) * 2 * amt; P.setXYZ(i, x * k, y * k, z * k);
  }
  return smoothNormals(geo);
}
// 床用：UV を XZ 座標からつける（模様の大きさが形に左右されない）
export function planarUV(geo, scale = 0.25) { const P = geo.attributes.position, u = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { u[i * 2] = P.getX(i) * scale; u[i * 2 + 1] = P.getZ(i) * scale; } geo.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return geo; }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), _c2 = new THREE.Color(), _nm = new THREE.Matrix3(), _v = new V3(), _p = new V3(), _s = new V3();
export class Model {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.rme = []; this.uv = []; this.idx = []; this.n = 0; }
  // o: c 色, top 上側の色（縦のグラデーション）, r 粗さ, m 金属感, e 発光, p 位置, rot 回転, s 拡大, jit 明暗むら, ao 下ほど暗く, flat 面を角ばらせる, keep 元の色と質感を残す（作り済みのモデルを混ぜる時）
  add(geo, o = {}) {
    const keep = o.keep && geo.attributes.color && geo.attributes.aRme, KC = geo.attributes.color, KR = geo.attributes.aRme, { c = 0xffffff, top = null, r = 0.6, m = 0, e = 0, p = [0, 0, 0], rot = [0, 0, 0], s = 1, q = null, jit = 0, ao = 0, flat = false } = o;
    if (flat) { if (geo.index) geo = geo.toNonIndexed(); geo.computeVertexNormals(); }
    _q.setFromEuler(_e.set(...rot)); if (q) _q.copy(q);
    if (p.isVector3) _p.copy(p); else _p.set(...p);
    _m.compose(_p, _q, Array.isArray(s) ? _s.set(...s) : _s.setScalar(s)); _nm.getNormalMatrix(_m);
    const P = geo.attributes.position, Nn = geo.attributes.normal, U = geo.attributes.uv; geo.computeBoundingBox(); const bb = geo.boundingBox, hy = Math.max(1e-5, bb.max.y - bb.min.y);
    const flip = _m.determinant() < 0; _c.set(c); if (top != null) _c2.set(top);
    for (let i = 0; i < P.count; i++) {
      const t = (P.getY(i) - bb.min.y) / hy; _v.fromBufferAttribute(P, i).applyMatrix4(_m); this.pos.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(Nn, i).applyMatrix3(_nm).normalize(); this.nor.push(_v.x, _v.y, _v.z);
      let k = 1 - ao * (1 - t); if (jit) k *= 1 - jit + Math.abs(Math.sin(P.getX(i) * 91.7 + P.getY(i) * 37.3 + P.getZ(i) * 57.1)) * jit * 2;
      if (keep) { this.col.push(KC.getX(i) * _c.r * k, KC.getY(i) * _c.g * k, KC.getZ(i) * _c.b * k); this.rme.push(KR.getX(i), KR.getY(i), KR.getZ(i)); } else if (top != null) this.col.push(mix(_c.r, _c2.r, t) * k, mix(_c.g, _c2.g, t) * k, mix(_c.b, _c2.b, t) * k); else this.col.push(_c.r * k, _c.g * k, _c.b * k);
      if (!keep) this.rme.push(r, m, e); this.uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
    const I = geo.index, cnt = I ? I.count : P.count;
    for (let i = 0; i < cnt; i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2; this.idx.push(this.n + a, this.n + (flip ? d : b), this.n + (flip ? b : d)); }
    this.n += P.count; return this;
  }
  // 葉を n 枚、球（中心 p・半径 r）の表面に散らす。法線は球の外向きなので、ふんわり陰がつく
  leaves(p, r, n, size, c, top, R, { narrow = 1, droop = 0, sy = 1 } = {}) {
    _c.set(c); _c2.set(top); const N = new V3(), T = new V3(), B = new V3(), q = new V3();
    for (let i = 0; i < n; i++) {
      const u = R() * 2 - 1, a = R() * 6.2832, k = Math.sqrt(1 - u * u); N.set(Math.cos(a) * k, u, Math.sin(a) * k); T.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(N).normalize(); B.crossVectors(N, T); const tilt = (R() - 0.5) * 1.5; B.multiplyScalar(Math.cos(tilt)).addScaledVector(N, Math.sin(tilt)); if (droop) B.y -= droop; B.normalize();
      const rr = r * (0.88 + R() * 0.24), s = size * (0.6 + R() * 0.8), cx = p[0] + N.x * rr, cy = p[1] + N.y * rr * sy, cz = p[2] + N.z * rr, t = sat(u * 0.5 + 0.5 + (R() - 0.5) * 0.5), v0 = 0.75 + R() * 0.45;
      for (const [x, y] of [[-0.5, -0.2], [0, -1], [0.5, -0.2], [0, 1]]) { q.copy(T).multiplyScalar(x * s * narrow).addScaledVector(B, y * s * 0.62); this.pos.push(cx + q.x, cy + q.y, cz + q.z); this.nor.push(N.x, N.y, N.z); this.col.push(mix(_c.r, _c2.r, t) * v0, mix(_c.g, _c2.g, t) * v0, mix(_c.b, _c2.b, t) * v0); this.rme.push(0.9, 0, 0); this.uv.push(0, 0); }
      const b = this.n; T.cross(B); if (T.dot(N) > 0) this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); else this.idx.push(b, b + 2, b + 1, b, b + 3, b + 2); this.n += 4;
    }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', f(this.nor, 3)); g.setAttribute('color', f(this.col, 3)); g.setAttribute('aRme', f(this.rme, 3)); g.setAttribute('uv', f(this.uv, 2));
    g.setIndex(new THREE.BufferAttribute(this.n > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx), 1)); g.computeBoundingSphere(); return g;
  }
  mesh(mat = vmat(), shadow = true) { const m = new THREE.Mesh(this.build(), mat); m.castShadow = m.receiveShadow = shadow; return m; }
}
// 頂点の粗さ・金属感・発光を読む標準素材。rim は輪郭に乗せる光。glow は発光の強さ。sway は草木の揺れ
export function vmat(o = {}) {
  const { rim = 0x000000, rimP = 3, glow = 1, sway = 0, matte = false, ...rest } = o; // matte: つやのない物（草木・岩・人）用の軽い素材
  if (matte) { delete rest.envMapIntensity; rest.color = col(rest.color ?? 0xffffff).clone().multiplyScalar(1.22); }
  const m = matte ? new THREE.MeshLambertMaterial({ vertexColors: true, ...rest }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...rest }), U = { uRim: { value: new THREE.Color(rim) }, uRimP: { value: rimP }, uGlow: { value: glow }, uTime: { value: 0 }, uSway: { value: sway } };
  m.userData.u = U; // onBeforeCompile は U を直接参照する（clone した素材では共有されない点に注意）
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRme;varying vec3 vRme;uniform float uTime,uSway;')
      .replace('#include <color_vertex>', '#include <color_vertex>' + (matte ? '\n#ifdef USE_INSTANCING_COLOR\nif(aRme.y>.9)vColor.rgb=color.rgb;\n#endif' : '')) // matte の y=1 は「個体の色をかけない」印（観客の肌・髪）
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vRme=aRme;
#ifdef USE_INSTANCING
 if(uSway>0.){float ph=instanceMatrix[3].x*1.3+instanceMatrix[3].z*.9;float b=max(position.y,0.);transformed.x+=sin(uTime*1.4+ph)*uSway*b*b;transformed.z+=cos(uTime*1.1+ph*1.2)*uSway*.6*b*b;}
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRme;uniform vec3 uRim;uniform float uRimP,uGlow;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor*=vRme.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=vRme.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vRme.z*uGlow+uRim*pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),uRimP);');
  };
  m.customProgramCacheKey = () => (matte ? 'vmatL' : 'vmat');
  return m;
}
export function instances(geo, mat, n, place, shadow = true) {
  // Authentic photo-cutout trees use two opaque/alpha-tested submeshes; original instancing transform and count untouched.
  if(geo.userData.realTree){const t=realTreeData(geo.userData.realTree);if(t){geo=t.g;mat=t.materials}}
  else if(geo.userData.realRock){const m=realisticRock(geo);if(m)mat=m}

  const im = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); c.set(0xffffff); if (place(o, i, c) === false) o.scale.setScalar(0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c); }
  im.castShadow = im.receiveShadow = shadow; im.computeBoundingSphere(); return im;
}

// ============================== 発光・ガラス・水 ==============================
// 縁が明るいエネルギー膜（盾・門など）。power 縁の鋭さ, lines 走査線, hex 六角の網目, uHit 当たった所が光る
export function energyMat(color, { opacity = 1, power = 2.2, base = 0.12, lines = 0, hex = 0, side = THREE.DoubleSide, additive = true } = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false,
    uniforms: { uC: { value: col(color).clone() }, uO: { value: opacity }, uP: { value: power }, uB: { value: base }, uL: { value: lines }, uH: { value: hex }, uT: { value: 0 }, uHit: { value: new THREE.Vector4(0, 0, 0, 0) } },
    vertexShader: 'varying vec3 vN,vV,vP;void main(){vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform vec3 uC;uniform float uO,uP,uB,uL,uH,uT;uniform vec4 uHit;varying vec3 vN,vV,vP;
float hx(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.8660254)),p.x);}
void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),uP);float a=uB+f;
 if(uL>0.)a*=.8+.35*sin(vP.y*uL-uT*5.);
 if(uH>0.){vec2 p=vP.xy*uH,r=vec2(1.,1.7320508),h=r*.5;vec2 g1=mod(p,r)-h,g2=mod(p-h,r)-h;vec2 g=dot(g1,g1)<dot(g2,g2)?g1:g2;float e=smoothstep(.40,.49,hx(g));a+=e*(.35+.35*sin(uT*2.+length(p)*.8));}
 if(uHit.w>0.){float q=distance(vP,uHit.xyz);a+=uHit.w*exp(-q*q*60.)*2.;}
 gl_FragColor=vec4(uC*(1.+f*.6),clamp(a*uO,0.,1.));
 #include <colorspace_fragment>
}` });
}
// 空を映す水面・磨いた床。焼いた空をそのまま反射するので軽い
export function waterMat(cube, { deep = 0x061018, rep = 0.35, amp = 0.05, speed = 1, fresnel = 0.04, fogColor = 0x000000, fogRange = [30, 120], bright = 1 } = {}) {
  return new THREE.ShaderMaterial({ toneMapped: false, uniforms: { uSky: { value: cube }, uN: { value: waterNormal() }, uDeep: { value: col(deep) }, uRep: { value: rep }, uA: { value: amp }, uT: { value: 0 }, uS: { value: speed }, uF: { value: fresnel }, uFC: { value: col(fogColor) }, uFR: { value: new THREE.Vector2(...fogRange) }, uBr: { value: bright } },
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform samplerCube uSky;uniform sampler2D uN;uniform vec3 uDeep,uFC;uniform float uRep,uA,uT,uS,uF,uBr;uniform vec2 uFR;varying vec3 vW;
void main(){vec3 V=normalize(vW-cameraPosition);float D=distance(vW,cameraPosition);
 vec2 n=(texture2D(uN,vW.xz*uRep+vec2(.021,.013)*uT*uS).xy+texture2D(uN,vW.xz*uRep*.43-vec2(.011,.017)*uT*uS).xy-1.)*uA/(1.+D*.03);
 vec3 N=normalize(vec3(n.x,1.,n.y));vec3 R=reflect(V,N);R.y=abs(R.y)+.002;vec3 s=pow(textureCube(uSky,R).rgb,vec3(2.2))*uBr;
 float f=uF+(1.-uF)*pow(1.-max(dot(-V,N),0.),5.);vec3 c=mix(uDeep,s,f)+pow(s,vec3(3.))*f*.6;
 c=mix(c,uFC,smoothstep(uFR.x,uFR.y,D));gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}` });
}
// 光の筋（スポットライトの円すい）。根元は原点、-Y へ伸びる
export function beamMesh(color, len, r0, r1, opacity = 0.25) {
  const g = new THREE.CylinderGeometry(r0, r1, len, 24, 1, true).translate(0, -len / 2, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uC: { value: col(color).clone() }, uO: { value: opacity } },
    vertexShader: 'varying vec2 vU;varying vec3 vN,vV;void main(){vU=uv;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform vec3 uC;uniform float uO;varying vec2 vU;varying vec3 vN,vV;void main(){float f=abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(uC,uO*pow(vU.y,1.6)*f*f);\n#include <colorspace_fragment>\n}' });
  const me = new THREE.Mesh(g, m); me.renderOrder = 3; return me;
}
// 十字の光条がある星
let flareT = null;
export function flareSprite(color, size) {
  if (!flareT) {
    const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N * 2 - 1, v = (j + 0.5) / N * 2 - 1, r = Math.hypot(u, v), edge = sat(1 - r) ** 0.7;
      const a = Math.exp(-r * r * 160) * 1.3 + Math.exp(-r * r * 22) * 0.34 + (Math.exp(-Math.abs(u) * 70) * Math.exp(-Math.abs(v) * 4.2) + Math.exp(-Math.abs(v) * 70) * Math.exp(-Math.abs(u) * 4.2)) * 0.75 + (Math.exp(-Math.abs(u - v) * 70) + Math.exp(-Math.abs(u + v) * 70)) * Math.exp(-r * 9) * 0.35;
      const o = (j * N + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = sat(a * edge) * 255;
    }
    x.putImageData(im, 0, 0); flareT = new THREE.CanvasTexture(cv); flareT.colorSpace = THREE.SRGBColorSpace;
  }
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: flareT, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); m.scale.setScalar(size); return m;
}
// たき火の炎（ゆらぐ板 1 枚。いつもこちらを向く）
export function flameMesh(w = 0.5, h = 0.9) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uT: { value: 0 }, uS: { value: new THREE.Vector2(w, h) } },
    vertexShader: 'uniform vec2 uS;varying vec2 vU;void main(){vU=uv;vec3 c=modelMatrix[3].xyz;vec3 t=cameraPosition-c;t.y=0.;t=normalize(t);vec3 r=vec3(t.z,0.,-t.x);vec3 p=c+r*position.x*uS.x+vec3(0.,(uv.y)*uS.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `uniform float uT;varying vec2 vU;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 u=vU;float y=u.y;float d=n(vec2(u.x*4.,y*3.-uT*2.6))*.6+n(vec2(u.x*9.,y*7.-uT*4.2))*.4;float x=(u.x-.5)*2.+(d-.5)*.9*y;float w=(1.-y)*.75*smoothstep(0.,.12,y+.05);float a=smoothstep(w,w*.2,abs(x))*smoothstep(1.,.55,y+d*.35);
 vec3 c=mix(vec3(1.,.25,.04),vec3(1.,.85,.35),smoothstep(.2,.9,a*(1.2-y)));gl_FragColor=vec4(c,a*.95);
 #include <colorspace_fragment>
}` });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1), m); me.frustumCulled = false; me.renderOrder = 3; return me;
}
// 接地影（丸いぼかし）
let blobT = null;
export function blob(r = 0.5, opacity = 0.5) {
  if (!blobT) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.5, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); blobT = new THREE.CanvasTexture(cv); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.renderOrder = 1; return m;
}

// ============================== よく使うモデル ==============================
// 手袋をはめた手（grip の向き：指先が -Z）。fist で握った形
export function gloveGeo(fist, side, c1, c2, accent) {
  const M = new Model(), sx = side === 'left' ? 1 : -1; // 手のひら・親指は体の内側を向く
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 5, 12);
  M.add(lumpy(new THREE.SphereGeometry(0.042, 20, 16), 0.05, 20, 3), { c: c1, r: 0.62, s: [0.62, 1.0, 1.18], p: [0, 0, -0.005] });
  M.add(roundBox(0.02, 0.066, 0.06, 0.009, 2), { c: c2, r: 0.4, m: 0.3, p: [-sx * 0.022, 0.004, -0.004] }); // 手の甲の当て板
  M.add(roundBox(0.008, 0.05, 0.012, 0.004, 1), { c: accent, r: 0.4, e: 1.5, p: [-sx * 0.0335, 0.004, -0.004] });
  M.add(lathe([[0.029, -0.028], [0.03, 0], [0.0325, 0.03], [0.034, 0.034], [0.033, 0.037], [0.029, 0.034], [0.026, 0.012], [0, 0.006]], 26), { c: c2, r: 0.55, rot: [Math.PI / 2, 0, 0], p: [0, 0, 0.056], s: [0.82, 1, 1] });
  M.add(new THREE.CircleGeometry(0.0305, 22), { c: new THREE.Color(c2).lerp(new THREE.Color(c1), 0.25), r: 0.7, p: [0, 0, 0.0895], s: [0.82, 1, 1] });
  M.add(new THREE.TorusGeometry(0.0325, 0.003, 8, 28), { c: accent, r: 0.35, e: 0.8, p: [0, 0, 0.078], s: [0.82, 1, 1] });
  M.add(new THREE.TorusGeometry(0.033, 0.005, 8, 26), { c: c1, r: 0.6, p: [0, 0, 0.04], s: [0.82, 1, 1] });
  const d = new V3(), at = new V3(), q = new THREE.Quaternion(), up = new V3(0, 1, 0);
  const chain = (p0, dirs, lens, r) => { at.copy(p0); dirs.forEach((dd, i) => { d.set(...dd).normalize(); const l = lens[i]; q.setFromUnitVectors(up, d); M.add(cap(r * (1 - i * 0.08), l), { c: i === dirs.length - 1 ? c2 : c1, r: 0.6, q: q.clone(), p: at.clone().addScaledVector(d, l / 2) }); at.addScaledVector(d, l); }); };
  for (let i = 0; i < 4; i++) {
    const y = 0.030 - i * 0.0195, L = [0.026, 0.029, 0.027, 0.021][i], p0 = new V3(0, y, -0.045), k = (1.5 - i) * 0.05;
    if (fist) chain(p0, [[sx * 0.35, 0, -1], [sx, 0, 0.12], [sx * -0.25, 0, 1]], [L * 0.75, L * 0.95, L * 0.8], 0.0102);
    else chain(p0, [[sx * 0.1, k, -1], [sx * 0.28, k, -1], [sx * 0.5, k, -1]], [L, L * 0.85, L * 0.7], 0.0098);
  }
  chain(new V3(sx * 0.012, 0.034, 0.008), fist ? [[sx * 0.8, 0.35, -0.9], [sx * 0.5, -0.5, -0.9]] : [[sx * 0.75, 0.75, -0.55], [sx * 0.4, 0.6, -0.9]], [0.032, 0.026], 0.0112);
  return M.build();
}
// 木・岩・草・雲（InstancedMesh 用の形）
export function treeGeo({ seed = 1, leaf = 0x2f6a34, leafTop = 0x8cc04e, trunk = 0x5a3f2a, pine = false, detail = 2, lush = detail > 0 ? 1 : 0.35 } = {}) {
  const M = new Model(), R = rnd(seed * 31);
  if (pine) {
    M.add(new THREE.CylinderGeometry(0.06, 0.13, 1.4, 8), { c: trunk, r: 0.95, p: [0, 0.7, 0], ao: 0.4 });
    for (let i = 0; i < 6; i++) {
      const t = i / 5, g = new THREE.ConeGeometry(mix(1.2, 0.26, t), 1.2, 18, 2, true), P = g.attributes.position;
      // 枝先をぎざぎざにして垂らす
      for (let k = 0; k < P.count; k++) { const y = P.getY(k), w = Math.max(0, 0.5 - y / 1.2), j = k % 19 % 18, o = j % 2 ? 1 : 0.74, f = 1 + (o - 1 + 0.12 * Math.sin(j * 2.3 + i)) * w; P.setXYZ(k, P.getX(k) * f, y - w * w * (j % 2 ? 0.3 : 0.06), P.getZ(k) * f); }
      smoothNormals(g); M.add(g, { c: leaf, top: leafTop, r: 0.92, p: [(R() - 0.5) * 0.06, 1.05 + i * 0.58, (R() - 0.5) * 0.06], rot: [0, R() * 6, 0], jit: 0.12 });
      // 枝先の針葉
      const rr = mix(1.2, 0.26, t) * 0.86, cy = 1.05 + i * 0.58 - 0.5; if (lush) for (let k = 0, n = Math.round((16 + (1 - t) * 26) * lush); k < n; k++) { const a = k / n * 6.2832 + R() * 0.3; M.leaves([Math.cos(a) * rr * (0.8 + R() * 0.25), cy + R() * 0.22, Math.sin(a) * rr * (0.8 + R() * 0.25)], 0.05, 1, 0.34 * (1.25 - t * 0.6), leaf, leafTop, R, { narrow: 0.5, droop: 0.7 }); }
    }
  } else {
    M.add(new THREE.CylinderGeometry(0.1, 0.2, 1.7, 9, 3), { c: trunk, r: 0.95, p: [0, 0.8, 0], ao: 0.35 });
    for (let i = 0; i < 3; i++) M.add(new THREE.CylinderGeometry(0.035, 0.07, 0.9, 6), { c: trunk, r: 0.95, p: [Math.cos(i * 2.1) * 0.25, 1.7, Math.sin(i * 2.1) * 0.25], rot: [Math.sin(i * 2.1) * 0.6, 0, -Math.cos(i * 2.1) * 0.6] });
    for (let i = 0; i < 7; i++) { const a = i * 2.4, rr = i === 0 ? 0.95 : 0.5 + R() * 0.3, rad = i === 0 ? 0 : 0.65 + R() * 0.2; const p = [Math.cos(a) * rad, 2.45 + (i === 0 ? 0.25 : (R() - 0.5) * 0.7), Math.sin(a) * rad]; M.add(lumpy(new THREE.IcosahedronGeometry(rr * 0.94, detail + 1), 0.2, 5 / rr, seed * 7 + i), { c: new THREE.Color(leaf).multiplyScalar(0.8), top: new THREE.Color(leafTop).multiplyScalar(0.85), r: 0.95, p, jit: 0.16 }); M.leaves(p, rr, Math.round(150 * rr * rr * lush * (detail > 1 ? 2 : 1)), detail > 1 ? 0.2 : 0.27, leaf, leafTop, R); }
  }
  const g=M.build();g.userData.realTree={seed,leaf,leafTop,trunk,pine,detail,lush};return g;
}
export function rockGeo(seed = 1, c = 0x5a5f6a, top = 0x8d94a0) { const M = new Model(); M.add(lumpy(new THREE.IcosahedronGeometry(0.5, 3), 0.45, 4, seed), { c, top, r: 0.9, s: [1.2, 0.75, 1], jit: 0.1, flat: true }); const g=M.build();g.userData.realRock=true;return g; }
export function tuftGeo(c = 0x2e5a22, top = 0x9cc85a, n = 5, h = 0.16) {
  const pos = [], nor = [], cl = [], rme = [], uv = [], R = rnd(5), a = new THREE.Color(c), b = new THREE.Color(top);
  for (let i = 0; i < n; i++) {
    const th = R() * 6.28, x = (R() - 0.5) * 0.1, z = (R() - 0.5) * 0.1, w = 0.007, H = h * (0.6 + R() * 0.6), bx = Math.cos(th) * w, bz = Math.sin(th) * w;
    const A = [x - bx, 0, z - bz], B = [x + bx, 0, z + bz], C = [x + (R() - 0.5) * 0.1, H, z + (R() - 0.5) * 0.1];
    for (const v of [A, B, C, B, A, C]) { pos.push(...v); nor.push(0, 1, 0); const k = v[1] > 0 ? b : a; cl.push(k.r, k.g, k.b); rme.push(0.9, 0, 0); uv.push(0, 0); }
  }
  const g = new THREE.BufferGeometry(), f = (x, k) => new THREE.BufferAttribute(new Float32Array(x), k);
  g.setAttribute('position', f(pos, 3)); g.setAttribute('normal', f(nor, 3)); g.setAttribute('color', f(cl, 3)); g.setAttribute('aRme', f(rme, 3)); g.setAttribute('uv', f(uv, 2)); return g;
}
// 浮島（上面 y=0 の草地＋岩の底）
export function islandGeo(seed = 1, r = 1, { grass = 0x4f8a34, grassTop = 0x8cc04e, rock = 0x4a4038, rockTop = 0x9a8468, depth = 1.1, seg = 36 } = {}) {
  const M = new Model();
  M.add(lumpy(lathe([[0, -depth], [0.16, -depth * 0.86], [0.42, -depth * 0.56], [0.7, -depth * 0.28], [0.93, -0.1], [0.97, -0.045]], seg), 0.22, 4.2, seed), { c: rock, top: rockTop, r: 0.95, jit: 0.14, s: r, flat: true });
  M.add(lumpy(lathe([[0.9, -0.1], [1.0, -0.07], [1.015, -0.035], [0.97, -0.008], [0.8, 0], [0.4, 0], [0, 0]], seg), 0.05, 5, seed), { c: grass, top: grassTop, r: 0.95, s: r, jit: 0.08 });
  return M.build();
}
// 細長い帯状の形を点列に沿って作る（弓のしなり・取っ手など）。pts: [x,y,z][], w: 横幅, t: 厚み（点ごと）
export function sweep(pts, w, t, seg = 10) {
  const n = pts.length, pos = [], uv = [], idx = [], X = new V3(1, 0, 0), T = new V3(), B = new V3();
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); B.crossVectors(X, T).normalize();
    for (let k = 0; k <= seg; k++) { const th = k / seg * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), q = 0.75, cx = Math.sign(c) * Math.abs(c) ** q * w[i], cy = Math.sign(s) * Math.abs(s) ** q * t[i]; pos.push(pts[i][0] + cx, pts[i][1] + B.y * cy, pts[i][2] + B.z * cy); uv.push(k / seg, i / (n - 1) * 2); }
    if (i < n - 1) for (let k = 0; k < seg; k++) { const a0 = i * (seg + 1) + k, a1 = a0 + seg + 1; idx.push(a0, a0 + 1, a1, a0 + 1, a1 + 1, a1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); return smoothNormals(g);
}
// 2 点の間に円柱を渡す（糸・棒）。geo は高さ 1 の円柱
const _sd = new V3(), _up = new V3(0, 1, 0);
export function stretch(mesh, a, b) { _sd.subVectors(b, a); const l = _sd.length(); mesh.position.copy(a).addScaledVector(_sd, 0.5); if (l > 1e-5) mesh.quaternion.setFromUnitVectors(_up, _sd.divideScalar(l)); mesh.scale.y = Math.max(l, 1e-4); }
// 観客 1 人ぶん（小さく・たくさん並べる用）。stick で光る棒を持つ
export function personGeo(stick = 0) {
  const P = new Model(), arm = new THREE.CylinderGeometry(0.06, 0.054, 0.46, 4, 1, true);
  P.add(new THREE.CapsuleGeometry(0.2, 0.36, 1, 6), { c: 0xffffff, r: 0.85, p: [0, 0.62, 0], s: [1.1, 1, 0.8] }); P.add(new THREE.SphereGeometry(0.14, 6, 4), { c: 0xd9a883, r: 0.7, p: [0, 1.13, 0] });
  P.add(new THREE.SphereGeometry(0.152, 6, 2, 0, Math.PI * 2, 0, 1.45), { c: 0x2a2430, r: 0.8, p: [0, 1.15, -0.01] }); for (const s of [-1, 1]) P.add(arm, { c: 0xffffff, r: 0.85, p: [s * 0.25, 0.86, 0], rot: [0, 0, -s * 0.5] });
  if (stick) P.add(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 5), { c: stick, e: 3, p: [0.42, 1.24, 0.05], rot: [0, 0, -0.35] });
  return P.build();
}
// ひじ・ひざの位置を出す（a 付け根, b 先端, 長さ l1 l2, pole 曲がる向き）
const _ik = new V3(), _ip = new V3();
export function joint(a, b, l1, l2, pole, out) {
  _ik.subVectors(b, a); const d = Math.max(1e-4, _ik.length()); _ik.divideScalar(d); const L = l1 + l2;
  if (d >= L * 0.999) return out.copy(a).addScaledVector(_ik, d * l1 / L);
  const x = (d * d + l1 * l1 - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); _ip.copy(pole).addScaledVector(_ik, -pole.dot(_ik)).normalize();
  return out.copy(a).addScaledVector(_ik, x).addScaledVector(_ip, h);
}
export function cloudGeo(seed = 1, lit = 0xffffff, dark = 0xb8c4e0, detail = 3) {
  const M = new Model(), R = rnd(seed * 13);
  for (let i = 0; i < 9; i++) { const r = 0.5 + R() * 0.6; M.add(lumpy(new THREE.IcosahedronGeometry(r * (1.15 - Math.abs(i - 4) * 0.13), detail), 0.16, 4, seed * 5 + i), { c: dark, top: lit, r: 1, p: [(i - 4) * 0.42 + (R() - 0.5) * 0.3, (R() - 0.2) * 0.3, (R() - 0.5) * 0.7] }); }
  return M.build();
}

// 文字板の後ろに置く、厚みのある枠つきの板
export function slab(w, h, edge = 0x8fa4d8) {
    const M = new Model(); M.add(roundBox(w, h, 0.05, 0.024, 3), { c: 0x141a2c, r: 0.35, m: 0.6 });
    M.add(roundBox(w + 0.05, 0.03, 0.07, 0.014, 2), { c: 0xc9d4ee, r: 0.25, m: 1, p: [0, h / 2 + 0.005, 0] }); M.add(roundBox(w + 0.05, 0.03, 0.07, 0.014, 2), { c: 0xc9d4ee, r: 0.25, m: 1, p: [0, -h / 2 - 0.005, 0] });
    for (const sx of [-1, 1]) M.add(roundBox(0.012, h * 0.86, 0.055, 0.005, 1), { c: edge, e: 1.4, p: [sx * (w / 2 + 0.002), 0, 0] });
    const m = M.mesh(vmat({ fog: false }), false); m.position.z = -0.032; m.castShadow = true; return m;
  }
// 尾を引く光の帯（いつもこちらを向く）
export function makeTrail(scene, n = 30, width = 0.04, color = 0xffffff, opacity = 0.7) {
    const pos = new Float32Array(n * 6), dir = new Float32Array(n * 6), sd = new Float32Array(n * 4), idx = [];
    for (let i = 0; i < n; i++) { sd.set([-1, i / (n - 1), 1, i / (n - 1)], i * 4); if (i < n - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(pos, 3), aD = new THREE.BufferAttribute(dir, 3); aP.setUsage(THREE.DynamicDrawUsage); aD.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', aP); g.setAttribute('aD', aD); g.setAttribute('aS', new THREE.BufferAttribute(sd, 2)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uC: { value: new THREE.Color(color) }, uO: { value: opacity }, uW: { value: width } },
      vertexShader: 'attribute vec3 aD;attribute vec2 aS;uniform float uW;varying vec2 vS;void main(){vS=aS;vec4 m=viewMatrix*vec4(position,1.);vec3 d=(viewMatrix*vec4(aD,0.)).xyz;vec3 s=cross(d,m.xyz);float l=length(s);if(l>1e-6)s/=l;else s=vec3(0.);m.xyz+=s*aS.x*uW*(1.-aS.y*.85);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform vec3 uC;uniform float uO;varying vec2 vS;void main(){float a=1.-abs(vS.x);a*=a;float f=1.-vS.y;gl_FragColor=vec4(mix(uC,vec3(1.),a*f*.6),a*f*uO);\n#include <colorspace_fragment>\n}' });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 3; scene?.add(mesh);
    const T = { mesh, color: m.uniforms.uC.value, opacity: m.uniforms.uO, width: m.uniforms.uW, n,
      reset(p) { for (let i = 0; i < n * 2; i++) { pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; } dir.fill(0); aP.needsUpdate = aD.needsUpdate = true; },
      push(p) { pos.copyWithin(6, 0, (n - 1) * 6); for (let k = 0; k < 2; k++) { pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z; } T.refresh(); },
      refresh() { for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1) * 6, b = Math.min(n - 1, i + 1) * 6; for (let k = 0; k < 2; k++) for (let c = 0; c < 3; c++) dir[i * 6 + k * 3 + c] = pos[a + c] - pos[b + c]; } aP.needsUpdate = aD.needsUpdate = true; },
      set(i, p) { for (let k = 0; k < 2; k++) { pos[i * 6 + k * 3] = p.x; pos[i * 6 + k * 3 + 1] = p.y; pos[i * 6 + k * 3 + 2] = p.z; } },
      dispose() { scene.remove(mesh); g.dispose(); m.dispose(); } };
    return T;
  }

// 機種に合わせた VR の設定：Quest 2 は最初から軽め。対応していれば 72Hz にして 1 コマに使える時間を増やす
export const SLOW_HMD = /Quest 2|Quest Pro|Pico/i.test(navigator.userAgent);
export function tuneSession(renderer, session) { try { if (session.supportedFrameRates?.includes?.(72)) session.updateTargetFrameRate(72)?.catch?.(() => {}); } catch (_) { /* 未対応 */ } try { renderer.xr.setFoveation(SLOW_HMD ? 1 : 0.5); } catch (_) { /* 未対応 */ } }

// 牛（体長およそ 1.9m、頭が +Z）
export function cowGeo(seed = 1) {
  const M = new Model(), R = rnd(seed * 17), w = { c: 0xf4efe6, r: 0.85 }, k = { c: 0x2a2422, r: 0.85 };
  M.add(lumpy(new THREE.SphereGeometry(0.5, 26, 20), 0.08, 4, seed), { ...w, s: [0.72, 0.78, 1.45], p: [0, 1.0, 0] }); M.add(new THREE.SphereGeometry(0.28, 18, 14), { ...w, s: [0.85, 1, 1.2], p: [0, 1.24, 0.72], rot: [-0.5, 0, 0] }); M.add(roundBox(0.3, 0.34, 0.46, 0.12, 3), { ...w, p: [0, 1.42, 1.02], rot: [0.35, 0, 0] }); M.add(roundBox(0.24, 0.19, 0.16, 0.07, 3), { c: 0xe8a8a0, r: 0.6, p: [0, 1.3, 1.27], rot: [0.35, 0, 0] });
  for (const s of [-1, 1]) { for (const z of [-0.5, 0.48]) { M.add(new THREE.CylinderGeometry(0.09, 0.065, 0.72, 10), { ...w, p: [s * 0.22, 0.4, z] }); M.add(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 10), { ...k, p: [s * 0.22, 0.05, z] }); } M.add(new THREE.SphereGeometry(0.1, 10, 8), { ...k, s: [1.5, 0.5, 0.8], p: [s * 0.25, 1.5, 0.9], rot: [0, 0, -s * 0.35] }); M.add(new THREE.ConeGeometry(0.035, 0.15, 8), { c: 0xe8dcc0, r: 0.5, p: [s * 0.11, 1.65, 0.92], rot: [0, 0, -s * 0.5] }); M.add(new THREE.SphereGeometry(0.028, 10, 8), { c: 0x0a0a0c, r: 0.1, p: [s * 0.145, 1.48, 1.1] }); M.add(new THREE.SphereGeometry(0.022, 8, 6), { c: 0x5a3030, p: [s * 0.06, 1.32, 1.35] }); }
  for (let i = 0; i < 6; i++) { const a = R() * 6.28, z = (R() - 0.5) * 1.0; M.add(lumpy(new THREE.SphereGeometry(0.5, 16, 12), 0.08, 4, seed), { ...k, s: [0.16 + R() * 0.08, 0.2 + R() * 0.12, 0.26 + R() * 0.16], p: [Math.cos(a) * 0.3, 1.0 + Math.sin(a) * 0.3, z] }); }
  M.add(new THREE.SphereGeometry(0.16, 12, 10), { c: 0xe8a8a0, r: 0.7, s: [1, 0.6, 1], p: [0, 0.64, -0.28] }); M.add(new THREE.CylinderGeometry(0.02, 0.015, 0.6, 6), { ...w, p: [0, 0.92, -0.76], rot: [0.18, 0, 0] }); M.add(new THREE.SphereGeometry(0.05, 8, 6), { ...k, s: [1, 1.8, 1], p: [0, 0.6, -0.82] }); return M.build();
}

// 浴衣で立っている人（色は InstancedMesh の色で変える。手に持つ物: 0 なし / 1 うちわ / 2 わたあめ）
export function yukataGeo(hold = 0) {
  const M = new Model(), w = { c: 0xffffff, r: 0.85 }, sk = { c: 0xe0b090, r: 0.65 };
  M.add(lathe([[0.17, 0.06], [0.185, 0.1], [0.165, 0.5], [0.15, 0.86], [0.145, 0.95]], 14), w); M.add(lathe([[0.15, 0.82], [0.163, 0.84], [0.163, 0.98], [0.15, 1.0]], 14), { c: 0xd8463c, r: 0.7 }); M.add(roundBox(0.2, 0.15, 0.08, 0.03, 2), { c: 0xd8463c, r: 0.7, p: [0, 0.94, -0.17] });
  M.add(lathe([[0.145, 0.96], [0.168, 1.12], [0.172, 1.24], [0.13, 1.32], [0.05, 1.36], [0, 1.36]], 14), { ...w, s: [1.08, 1, 0.82] }); M.add(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 8), { ...sk, p: [0, 1.38, 0] }); M.add(new THREE.SphereGeometry(0.115, 16, 12), { ...sk, s: [0.92, 1.1, 1], p: [0, 1.52, 0.01] });
  M.add(new THREE.SphereGeometry(0.128, 16, 10, 0, 6.2832, 0, 1.75), { c: 0x2a201c, r: 0.6, s: [0.96, 1.08, 1.04], p: [0, 1.535, -0.015], rot: [-0.35, 0, 0] }); M.add(new THREE.SphereGeometry(0.055, 10, 8), { c: 0x2a201c, r: 0.6, p: [0, 1.66, -0.07] }); for (const s of [-1, 1]) M.add(new THREE.SphereGeometry(0.0125, 8, 6), { c: 0x14100e, r: 0.2, p: [s * 0.04, 1.53, 0.118] });
  const up2 = hold ? 1 : 0; for (const s of [-1, 1]) { const r = up2 && s > 0; M.add(new THREE.CylinderGeometry(0.055, 0.085, 0.36, 8), { ...w, p: r ? [0.2, 1.12, 0.12] : [s * 0.215, 1.08, 0.02], rot: r ? [-1.0, 0, 0.25] : [0.05, 0, s * 0.16] }); M.add(new THREE.SphereGeometry(0.042, 8, 6), { ...sk, p: r ? [0.22, 1.2, 0.3] : [s * 0.25, 0.87, 0.03] }); M.add(roundBox(0.085, 0.045, 0.22, 0.015, 1), { c: 0x5a3a24, r: 0.8, p: [s * 0.075, 0.025, 0.03] }); M.add(new THREE.CylinderGeometry(0.045, 0.04, 0.08, 8), { ...sk, p: [s * 0.075, 0.07, 0] }); }
  if (hold === 1) { M.add(new THREE.CylinderGeometry(0.13, 0.13, 0.008, 20), { c: 0x4ab0e0, r: 0.7, p: [0.22, 1.42, 0.31], rot: [Math.PI / 2, 0, 0] }); M.add(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 5), { c: 0xd8b878, p: [0.22, 1.24, 0.31] }); }
  if (hold === 2) { M.add(lumpy(new THREE.SphereGeometry(0.13, 12, 10), 0.2, 12, 4), { c: 0xffb8d8, r: 0.95, e: 0.1, p: [0.22, 1.46, 0.31] }); M.add(new THREE.CylinderGeometry(0.007, 0.007, 0.24, 5), { c: 0xf0e8d8, p: [0.22, 1.26, 0.31] }); }
  return M.build();
}
