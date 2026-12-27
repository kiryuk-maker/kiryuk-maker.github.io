// 楽器の音を計算で作る（音源ファイルなし）。重いので別スレッドで作り、できた波形だけ受け取る
// 使い方：const bank = await loadBank([['fue', 72], ['kick', 0], ...]) → bank.fue = [[72, AudioBuffer, 大きさをそろえる倍率], ...]
export const SR = 32000; export const hz = (n) => 440 * 2 ** ((n - 69) / 12);
let sd = 1; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647 * 2 - 1; };

// ===== 楽器の波形 =====
export const norm = (y, p = 0.9) => { let m = 0; for (const v of y) m = Math.max(m, Math.abs(v)); for (let i = 0; i < y.length; i++) y[i] *= p / (m || 1); const f = Math.min(400, y.length); for (let i = 0; i < f; i++) y[y.length - 1 - i] *= i / f; return y; };
export function string(n, sec, { t60 = 1, damp = 0.3, soft = 0.3, pos = 0.12, buzz = 0, slap = 0, body = 0 }) { // はじいた弦（弦の往復をまねる計算）
  const f = hz(n), L = Math.floor(SR * sec), y = new Float32Array(L), P = SR / f - damp; let M = Math.floor(P - 0.1); const fr = P - M, c = (1 - fr) / (1 + fr), g = 10 ** (-3 / (f * t60));
  const N = Math.round(SR / f), x = new Float32Array(N); let lp = 0; for (let i = 0; i < N; i++) { lp += (R() - lp) * (1 - soft); x[i] = lp; } const k = Math.max(1, Math.round(N * pos)); const e = x.map((v, i) => v - x[(i - k + N) % N]); let mean = 0; for (const v of e) mean += v / N;
  let v1 = 0, w1 = 0; for (let i = 0; i < L; i++) { const a = i >= M ? y[i - M] : 0, b = i > M ? y[i - M - 1] : 0, v = (1 - damp) * a + damp * b, w = c * v + v1 - c * w1; v1 = v; w1 = w; y[i] = (i < N ? e[i] - mean : 0) + g * w; }
  norm(y); if (buzz) for (let i = 0; i < L; i++) y[i] = Math.tanh(y[i] * (1 + buzz)) / (1 + buzz * 0.4);
  let q = 0; for (let i = 0; i < Math.min(L, SR * 0.12); i++) { const t = i / SR; q += (R() - q) * 0.35; y[i] += slap * (q * 1.6 * Math.exp(-t / 0.009) + Math.sin(6.283 * 230 * t) * 0.5 * Math.exp(-t / 0.03)); }
  if (body) for (let i = 0; i < L; i++) { const t = i / SR; y[i] += body * Math.sin(6.283 * f * t) * Math.min(1, t / 0.004) * Math.exp(-t / (t60 * 0.3)); }
  return norm(y);
}
export function flute(n) { // 篠笛：息の音と、少し遅れて付くゆれ
  const f = hz(n), L = Math.floor(SR * 2.4), y = new Float32Array(L); let p = 0, b1 = 0, b2 = 0; const w = 2 * Math.sin(Math.PI * Math.min(0.16, f * 2 / SR));
  for (let i = 0; i < L; i++) { const t = i / SR, vib = Math.min(1, Math.max(0, (t - 0.18) / 0.3)), s = Math.sin(6.283 * 5.4 * t); p += 6.28318 * f * (1 - 0.03 * Math.exp(-t / 0.018) + 0.0045 * vib * s) / SR; b1 += w * b2; b2 += w * (R() - b1 - 0.5 * b2); y[i] = (Math.sin(p) + 0.34 * Math.sin(2 * p + 0.4) + 0.13 * Math.sin(3 * p) + 0.05 * Math.sin(4 * p)) * (1 + 0.1 * vib * s) + b2 * (0.05 + 0.22 * Math.exp(-t / 0.03)); }
  return norm(y);
}
const perc = (sec, fn) => { const y = new Float32Array(Math.floor(SR * sec)); let l = 0, ph = 0; for (let i = 0; i < y.length; i++) { const t = i / SR, n = R(); l += (n - l) * 0.12; y[i] = fn(t, n, l, (f) => (ph += 6.28318 * f / SR)); } return norm(y); };
const ring = (t, a) => { let v = 0; for (const [f, g, d] of a) v += g * Math.sin(6.28318 * f * t) * Math.exp(-t / d); return v; };
export const DRUM = {
  don: () => perc(0.7, (t, n, l, ph) => Math.tanh(1.8 * (Math.sin(ph(68 + 75 * Math.exp(-t / 0.028))) * Math.exp(-t / 0.17) + 0.35 * Math.sin(6.283 * 176 * t) * Math.exp(-t / 0.06) + l * 1.6 * Math.exp(-t / 0.012)))),
  shime: () => perc(0.22, (t, n, l) => ring(t, [[412, 1, 0.035], [655, 0.6, 0.028], [990, 0.3, 0.016]]) + n * 0.55 * Math.exp(-t / 0.011)),
  ka: () => perc(0.12, (t, n) => ring(t, [[930, 1, 0.016], [1510, 0.7, 0.011], [2480, 0.3, 0.006]]) + n * 0.25 * Math.exp(-t / 0.003)),
  chan: () => perc(0.6, (t, n) => ring(t, [[2090, 1, 0.13], [3170, 0.8, 0.1], [4710, 0.6, 0.07], [6480, 0.4, 0.05]]) + n * 0.4 * Math.exp(-t / 0.004)),
  chi: () => perc(0.12, (t, n) => ring(t, [[2130, 1, 0.018], [3260, 0.8, 0.015], [4790, 0.6, 0.011]]) + n * 0.4 * Math.exp(-t / 0.003)),
  suzu: () => { let h = 0; return perc(0.5, (t, n) => { const e = (Math.exp(-t / 0.05) + 0.6 * Math.exp(-Math.abs(t - 0.09) / 0.03) + 0.35 * Math.exp(-Math.abs(t - 0.19) / 0.04)); const hp = n - h; h = n; return e * (hp * 0.25 + ring(t, [[5230, 0.5, 9], [6710, 0.4, 9], [8120, 0.3, 9]])); }); },
  kick: () => perc(0.4, (t, n, l, ph) => Math.tanh(2 * Math.sin(ph(48 + 130 * Math.exp(-t / 0.022))) * Math.exp(-t / 0.11)) + l * 1.2 * Math.exp(-t / 0.004)),
  snare: () => perc(0.3, (t, n) => 0.7 * Math.sin(6.283 * 192 * t) * Math.exp(-t / 0.04) + 0.4 * Math.sin(6.283 * 331 * t) * Math.exp(-t / 0.025) + n * 0.75 * Math.exp(-t / 0.055)),
  clap: () => perc(0.26, (t, n, l) => { const b = [0, 0.011, 0.023].reduce((a, q) => a + (t >= q ? Math.exp(-(t - q) / 0.004) : 0), 0) + (t > 0.023 ? 0.8 * Math.exp(-(t - 0.023) / 0.045) : 0); return (n - l * 2.2) * b; }),
  tom: () => perc(0.45, (t, n, l, ph) => Math.sin(ph(105 + 70 * Math.exp(-t / 0.04))) * Math.exp(-t / 0.13) + l * Math.exp(-t / 0.01)),
  timp: () => perc(1.3, (t, n, l) => ring(t, [[73.4, 1, 0.42], [110.5, 0.7, 0.32], [146, 0.4, 0.2], [184, 0.25, 0.12]]) + l * 1.4 * Math.exp(-t / 0.014)),
  hat: () => { let h = 0; return perc(0.07, (t, n) => { const v = n - h; h = n; return v * Math.exp(-t / 0.013); }); },
  ohat: () => { let h = 0; return perc(0.34, (t, n) => { const v = n - h; h = n; return v * Math.exp(-t / 0.09); }); },
  crash: () => { let h = 0; return perc(1.8, (t, n) => { const v = n - h * 0.8; h = n; return v * (Math.exp(-t / 0.5) + 0.8 * Math.exp(-t / 0.06)) + 0.25 * ring(t, [[3120, 1, 0.5], [4470, 1, 0.4], [5830, 1, 0.3]]); }); },
  tamb: () => { let h = 0; return perc(0.18, (t, n) => { const v = n - h; h = n; return v * 0.6 * Math.exp(-t / 0.03) + 0.5 * ring(t, [[6900, 1, 0.05], [8300, 0.8, 0.04], [5600, 0.5, 0.04]]); }); },
  cow: () => perc(0.25, (t) => Math.tanh(1.5 * ring(t, [[562, 1, 0.05], [845, 0.9, 0.05], [1690, 0.3, 0.02]]))),
  conga: () => perc(0.3, (t, n, l) => ring(t, [[238, 1, 0.07], [395, 0.35, 0.03]]) + l * 0.8 * Math.exp(-t / 0.006)),
  sha: () => { let h = 0; return perc(0.09, (t, n) => { const v = n - h; h = n; return v * Math.min(1, t / 0.008) * Math.exp(-t / 0.018); }); },
};

// 一定の波形をくり返す音（金管・弦・オルガンなど）。こもった波形と明るい波形を時間で混ぜる
const table = (f, amp) => { const T = new Float32Array(2049), K = Math.min(40, Math.floor(SR * 0.46 / f)); for (let k = 1; k <= K; k++) { const a = amp(k); if (a) for (let i = 0; i <= 2048; i++) T[i] += a * Math.sin(6.283185 * k * i / 2048); } return T; };
function wave(n, { dark, bright = dark, open = () => 0, att = 0.02, det = [0], vib = 0, vr = 5.4, vd = 0.25, trem = 0, sec = 2.4, dec = 0, air = 0, drive = 0 }) {
  const f = hz(n), a = table(f, dark), b = table(f, bright), L = Math.floor(SR * sec), y = new Float32Array(L), ph = det.map((_, i) => i * 700), dt = det.map((c) => f * 2 ** (c / 1200) * 2048 / SR); let l = 0;
  for (let i = 0; i < L; i++) { const t = i / SR, v = 1 + vib * Math.sin(6.283 * vr * t) * Math.min(1, Math.max(0, (t - vd) / 0.3)), o = open(t); let s = 0; for (let k = 0; k < ph.length; k++) { const p = ph[k] = (ph[k] + dt[k] * v) % 2048, q = p | 0, r = p - q; s += (a[q] + (a[q + 1] - a[q]) * r) * (1 - o) + (b[q] + (b[q + 1] - b[q]) * r) * o; } if (air) { l += (R() - l) * 0.4; s += l * air; } y[i] = s * Math.min(1, t / att) * (dec ? Math.exp(-t / dec) : 1) * (1 + trem * Math.sin(6.283 * 6.2 * t)); }
  norm(y); if (drive) { for (let i = 0; i < L; i++) y[i] = Math.tanh(y[i] * drive); norm(y); } return y;
}
const modal = (n, sec, parts, click = 0) => { const f = hz(n); return perc(sec, (t, r, l) => ring(t, parts.filter((p) => p[0] * f < SR * 0.45).map((p) => [p[0] * f, p[1], p[2]])) + l * click * Math.exp(-t / 0.004)); };
export const INST = {
  sha3: (n) => string(n, 1.0, { t60: 0.95, damp: 0.16, soft: 0.12, pos: 0.09, buzz: 1.3, slap: 0.5 }), koto: (n) => string(n, 2.0, { t60: 2.4, damp: 0.3, soft: 0.35, pos: 0.18, slap: 0.08 }),
  bass: (n) => string(n, 1.1, { t60: 1.3, damp: 0.45, soft: 0.5, pos: 0.2, buzz: 0.5, body: 0.7 }), fue: flute,
  harp: (n) => string(n, 2.2, { t60: 3, damp: 0.4, soft: 0.55, pos: 0.3 }), gtr: (n) => string(n, 1.6, { t60: 2, damp: 0.25, soft: 0.3, pos: 0.16, slap: 0.05 }), banjo: (n) => string(n, 0.8, { t60: 0.6, damp: 0.12, soft: 0.15, pos: 0.07, slap: 0.3 }), clav: (n) => string(n, 0.6, { t60: 0.5, damp: 0.08, soft: 0.1, pos: 0.05, buzz: 0.8 }),
  dist: (n) => { const y = string(n, 1.8, { t60: 5, damp: 0.3, soft: 0.4, pos: 0.13 }); let l = 0, m = 0; for (let i = 0; i < y.length; i++) { l += (Math.tanh(y[i] * 14) - l) * 0.42; m += (l - m) * 0.42; y[i] = m; } return norm(y); },
  brass: (n) => wave(n, { dark: (k) => k ** -1.9, bright: (k) => k ** -0.85 * (k > 14 ? 0.3 : 1), open: (t) => 0.12 + 0.75 * Math.min(1, t / 0.045) * (0.55 + 0.45 * Math.exp(-t / 0.12)), att: 0.028, det: [-4, 4], vib: 0.004, vd: 0.35 }),
  str: (n) => wave(n, { dark: (k) => k ** -1.25 * Math.exp(-k * hz(n) / 5200), det: [-11, 0, 9], att: 0.09, vib: 0.003 }), organ: (n) => wave(n, { dark: (k) => ({ 1: 1, 2: 0.8, 3: 0.55, 4: 0.4, 6: 0.22, 8: 0.16 })[k] || 0, det: [-2, 2], att: 0.008, trem: 0.1, air: 0.01 }),
  acc: (n) => wave(n, { dark: (k) => k ** -1.05 * (k % 2 ? 1 : 0.6) * Math.exp(-k / 14), det: [-7, 7], att: 0.035 }), syn: (n) => wave(n, { dark: (k) => k ** -2, bright: (k) => k ** -1, open: (t) => 0.25 + 0.6 * Math.exp(-t / 0.18), det: [-9, 0, 9], att: 0.006, vib: 0.004 }), sq: (n) => wave(n, { dark: (k) => (k % 2 ? k ** -1.4 : 0), det: [-3, 3], att: 0.006, vib: 0.004 }),
  sbs: (n) => wave(n, { dark: (k) => k ** -2.1, bright: (k) => k ** -0.95 * (k > 18 ? 0.2 : 1), open: (t) => 0.8 * Math.exp(-t / 0.09), det: [-4, 4], att: 0.004, sec: 0.9, dec: 0.5 }),
  mar: (n) => modal(n, 0.9, [[1, 1, 0.24], [3.93, 0.3, 0.06], [9.2, 0.1, 0.02]], 0.5), glock: (n) => modal(n, 2.2, [[1, 1, 0.7], [2.76, 0.35, 0.25], [5.4, 0.15, 0.08]], 0.2), box: (n) => modal(n, 1.8, [[1, 1, 0.5], [2.0, 0.25, 0.3], [3.01, 0.12, 0.2], [6.2, 0.12, 0.03]], 0.35),
  ep: (n) => { const f = hz(n); return perc(2, (t, r, l) => { const e = Math.exp(-t / 0.7); return Math.sin(6.28318 * f * t + 1.1 * Math.exp(-t / 0.25) * Math.sin(6.28318 * f * t)) * e + 0.12 * Math.sin(6.28318 * f * 7 * t) * Math.exp(-t / 0.05); }); },
};
// 聞こえる大きさをそろえる倍率：いちばん大きい 0.12 秒の平均の強さ（低すぎる音は除く）から決める
function gainOf(y, low) { const k = 1 - Math.exp(-6.283 * (low ? 70 : 180) / SR), W = Math.floor(SR * 0.06); let l = 0, e = 0, c = 0, best = 0, prev = 0; for (let i = 0; i < y.length; i++) { l += (y[i] - l) * k; const v = y[i] - l; e += v * v; if (++c === W) { best = Math.max(best, e + prev); prev = e; e = 0; c = 0; } } best = Math.max(best, e + prev); return Math.min(6, 0.2 / Math.sqrt(best / (2 * W) + 1e-9)); }
export function render(k, n) { const y = DRUM[k] ? DRUM[k]() : INST[k](n); return [y, gainOf(y, ['bass', 'sbs', 'kick', 'don', 'timp', 'tom'].includes(k))]; }

const WK = typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope;
if (WK) self.onmessage = (e) => { for (const [k, n] of e.data) { const [y, g] = render(k, n); self.postMessage([k, n, y, g], [y.buffer]); } self.postMessage(null); };
export function loadBank(list) {
  const b = {}, put = (k, n, y, g) => { const q = new AudioBuffer({ length: y.length, sampleRate: SR, numberOfChannels: 1 }); q.copyToChannel(y, 0); (b[k] ||= []).push([n, q, g]); }, done = () => { for (const k in b) b[k].sort((p, q) => p[0] - q[0]); return b; };
  const here = async () => { for (const [k, n] of list) { if (b[k]?.some((q) => q[0] === n)) continue; put(k, n, ...render(k, n)); await new Promise((r) => setTimeout(r, 0)); } return done(); };
  return new Promise((ok) => { let w; const fail = () => { w?.terminate(); ok(here()); }; try { w = new Worker(import.meta.url, { type: 'module' }); } catch { return fail(); } w.onerror = fail; w.onmessage = (e) => { if (e.data) put(...e.data); else { w.terminate(); ok(done()); } }; w.postMessage(list); });
}
