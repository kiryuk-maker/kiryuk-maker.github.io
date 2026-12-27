// 出前ダッシュの曲。音源ファイルは使わず、三味線・箏・笛・太鼓・鉦の音を読み込み時に計算で作り、譜面どおりに並べて鳴らす
// 場面：title（タイトルと結果）／道中 A B C（昼）／N O（夜）／F（祭り）。A の旋律をタイトルではゆっくり弾く
const SR = 32000, hz = (n) => 440 * 2 ** ((n - 69) / 12);
let sd = 1; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647 * 2 - 1; };

// ===== 楽器の波形 =====
const norm = (y, p = 0.9) => { let m = 0; for (const v of y) m = Math.max(m, Math.abs(v)); for (let i = 0; i < y.length; i++) y[i] *= p / (m || 1); const f = Math.min(400, y.length); for (let i = 0; i < f; i++) y[y.length - 1 - i] *= i / f; return y; };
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
const DRUM = {
  don: () => perc(0.7, (t, n, l, ph) => Math.tanh(1.8 * (Math.sin(ph(68 + 75 * Math.exp(-t / 0.028))) * Math.exp(-t / 0.17) + 0.35 * Math.sin(6.283 * 176 * t) * Math.exp(-t / 0.06) + l * 1.6 * Math.exp(-t / 0.012)))),
  shime: () => perc(0.22, (t, n, l) => ring(t, [[412, 1, 0.035], [655, 0.6, 0.028], [990, 0.3, 0.016]]) + n * 0.55 * Math.exp(-t / 0.011)),
  ka: () => perc(0.12, (t, n) => ring(t, [[930, 1, 0.016], [1510, 0.7, 0.011], [2480, 0.3, 0.006]]) + n * 0.25 * Math.exp(-t / 0.003)),
  chan: () => perc(0.6, (t, n) => ring(t, [[2090, 1, 0.13], [3170, 0.8, 0.1], [4710, 0.6, 0.07], [6480, 0.4, 0.05]]) + n * 0.4 * Math.exp(-t / 0.004)),
  chi: () => perc(0.12, (t, n) => ring(t, [[2130, 1, 0.018], [3260, 0.8, 0.015], [4790, 0.6, 0.011]]) + n * 0.4 * Math.exp(-t / 0.003)),
  suzu: () => { let h = 0; return perc(0.5, (t, n) => { const e = (Math.exp(-t / 0.05) + 0.6 * Math.exp(-Math.abs(t - 0.09) / 0.03) + 0.35 * Math.exp(-Math.abs(t - 0.19) / 0.04)); const hp = n - h; h = n; return e * (hp * 0.25 + ring(t, [[5230, 0.5, 9], [6710, 0.4, 9], [8120, 0.3, 9]])); }); },
  sha: () => { let h = 0; return perc(0.09, (t, n) => { const v = n - h; h = n; return v * Math.min(1, t / 0.008) * Math.exp(-t / 0.018); }); },
};
const TONE = {
  sha3: [57, 90, (n) => string(n, 1.0, { t60: 0.95, damp: 0.16, soft: 0.12, pos: 0.09, buzz: 1.3, slap: 0.5 })],
  koto: [54, 90, (n) => string(n, 2.0, { t60: 2.4, damp: 0.3, soft: 0.35, pos: 0.18, slap: 0.08 })],
  bass: [33, 48, (n) => string(n, 1.1, { t60: 1.3, damp: 0.45, soft: 0.5, pos: 0.2, buzz: 0.5, body: 0.7 })],
  fue: [69, 93, flute],
};
let bank = null;
export async function build() { // 重くならないよう少しずつ作る
  if (bank) return bank; const b = {}; let t = performance.now(); const rest = async () => { if (performance.now() - t > 10) { await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }); t = performance.now(); } };
  const buf = (d) => { const q = new AudioBuffer({ length: d.length, sampleRate: SR, numberOfChannels: 1 }); q.copyToChannel(d, 0); return q; };
  for (const k in DRUM) { b[k] = buf(DRUM[k]()); await rest(); }
  for (const k in TONE) { const [lo, hi, f] = TONE[k]; b[k] = []; for (let n = lo; n <= hi; n += 3) { b[k].push([n, buf(f(n))]); await rest(); } }
  return bank = b;
}

// ===== 譜面 =====  音名:長さ（8 分音符がいくつ分か）、- は休み。1 小節は 8
const NM = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, midi = (s) => NM[s[0]] + (s.includes('#') ? 1 : 0) + 12 * (+s.at(-1) + 1);
export const line = (s) => { let t = 0; const o = []; for (const w of s.trim().split(/[\s|]+/)) { const [n, d] = w.split(':'); if (n !== '-') o.push([t * 2, midi(n), +d]); t += +d; } o.len = t / 8; return o; }; // [16 分の位置, 音, 長さ]
export const CH = { D: [50, 54, 57], Bm: [47, 50, 54], G: [43, 47, 50], A: [45, 49, 52], Fm: [42, 45, 49], Em: [40, 43, 47], Fs: [42, 47, 49] };
const mel = {
  A: 'd5:1 d5:1 e5:1 f#5:1 a5:2 f#5:1 e5:1 | d5:1 b4:1 d5:1 e5:1 f#5:3 -:1 | b5:2 a5:1 f#5:1 a5:1 f#5:1 e5:1 d5:1 | e5:3 f#5:1 e5:2 -:2 | d5:1 d5:1 e5:1 f#5:1 a5:2 f#5:1 e5:1 | d5:1 b4:1 d5:1 e5:1 f#5:2 a5:2 | b5:1 b5:1 a5:1 f#5:1 e5:1 f#5:1 e5:1 d5:1 | d5:4 -:4',
  B: 'b5:3 a5:1 b5:2 d6:2 | a5:3 f#5:1 e5:2 f#5:1 a5:1 | f#5:2 a5:1 f#5:1 e5:1 d5:1 e5:1 f#5:1 | d5:2 b4:4 -:2 | b5:3 a5:1 b5:2 d6:2 | e6:2 d6:1 b5:1 a5:2 b5:1 a5:1 | f#5:1 a5:1 f#5:1 e5:1 d5:2 e5:2 | d5:5 -:3',
  C: 'b4:.5 b4:.5 d5:.5 e5:.5 f#5:1 e5:.5 d5:.5 b4:1 -:1 a4:1 b4:1 | b4:.5 b4:.5 d5:.5 e5:.5 f#5:1 a5:1 f#5:2 -:2 | g5:.5 g5:.5 a5:.5 b5:.5 a5:1 f#5:1 d5:1 -:1 d5:1 e5:1 | e5:.5 e5:.5 f#5:.5 e5:.5 c#5:1 e5:1 a5:2 -:2 | b5:.5 b5:.5 a5:.5 f#5:.5 a5:1 f#5:.5 e5:.5 f#5:1 -:1 d5:1 e5:1 | b5:.5 b5:.5 a5:.5 f#5:.5 a5:1 b5:1 d6:2 -:2 | b5:1 a5:1 f#5:1 d5:1 e5:1 f#5:1 a5:1 b5:1 | a5:2 e5:1 f#5:1 e5:2 -:2',
  N: 'f#5:3 g5:1 f#5:2 d5:2 | c#5:2 d5:1 c#5:1 b4:4 | b4:1 c#5:1 d5:2 g5:2 f#5:2 | f#5:6 -:2 | b5:3 g5:1 f#5:2 g5:1 f#5:1 | e5:2 d5:1 b4:1 g4:2 b4:2 | c#5:3 d5:1 c#5:2 f#4:2 | b4:6 -:2',
  O: 'd5:3 e5:1 g5:2 a5:2 | a5:3 f#5:1 e5:4 | f#5:2 e5:1 d5:1 f#5:2 b5:2 | a5:6 -:2 | b5:3 a5:1 g5:2 d5:2 | e5:2 f#5:1 e5:1 c#5:2 a4:2 | b4:2 c#5:1 d5:1 f#5:2 c#5:2 | b4:6 -:2',
  F: 'a5:1 b5:.5 a5:.5 f#5:1 a5:1 b5:1 d6:1 b5:1 a5:1 | f#5:1 a5:.5 f#5:.5 e5:1 d5:1 e5:1 f#5:1 a5:2 | b5:1 d6:.5 b5:.5 a5:1 b5:1 d6:1 e6:1 d6:1 b5:1 | a5:1 b5:.5 a5:.5 f#5:1 e5:1 d5:3 -:1',
};
export const SEC = { // ch：小節ごとの和音（/ で半分ずつ）
  A: { ch: 'D Bm G A D Bm G/A D' }, B: { ch: 'G A Fm Bm G A D D/A' }, C: { ch: 'Bm Bm G A Bm Bm G A' },
  N: { ch: 'Bm Fs G Fs Bm Em Fs Bm', night: 1 }, O: { ch: 'G A Bm D G A Bm Bm', night: 1 }, F: { ch: 'D D/A G/A D', fest: 1 },
  T: { ch: 'D Bm G A D Bm G/A D', calm: 1, use: 'A' }, U: { ch: 'G A Fm Bm G A D D/A', calm: 1, use: 'B' },
};
for (const k in SEC) { const s = SEC[k], m = line(mel[s.use || k]); s.bars = m.len; s.at = {}; for (const e of m) s.at[e[0]] = e; s.ch = s.ch.split(' ').map((c) => c.split('/')); }
const P = { // 打楽器の型（16 分）
  don: ['x.....x...x.....', 'x.....x...x...x.', 'x...x...x...x...'], shime: ['....x.......x...', '....x.......x.xx', '....x..x....x.xx'], chi: '..x...x...x...x.', fill: 'x.....x.x.x.xxxx',
  fdon: 'X..xx...X.xxx.x.', fkane: 'X.xxX.xxX.xxX.xx', fshime: '..x...x...x...xx', ndon: 'x.........x.....', nshime: '........x.....x.',
};
const PAN = { sha3: -0.08, koto: 0.34, fue: -0.24, bass: 0, don: 0, shime: 0.16, ka: -0.3, chan: 0.3, chi: 0.3, suzu: -0.36, sha: -0.4, pad: 0 };
export const MIX = { sha3: 0.85, koto: 0.42, fue: 0.19, bass: 0.34, don: 0.24, shime: 0.36, ka: 0.30, chan: 0.20, chi: 0.24, suzu: 0.14, sha: 0.20, pad: 0.030 }; // 旋律（三味線・笛）が太鼓より前に出る割合。書き出して測った値で決めた

// ===== 演奏 =====
// open(): AudioContext と出力先, tick(状態): 毎フレーム呼ぶ。状態 { v 速さ, night 0〜1, fever, n 枚数, dist }
export function makeMusic() {
  let ac = null, dest = null, song = null; const M = { log: null, get now() { return song && { mode: song.mode, sec: song.sec, bar: song.bar, bpm: song.bpm }; } };
  M.attach = (a, d) => { ac = a; dest = d; };
  const ch = (k) => song.ch[k] ||= (() => { const g = ac.createGain(), p = ac.createStereoPanner?.(); g.gain.value = MIX[k]; if (p) { p.pan.value = PAN[k]; g.connect(p).connect(song.out); } else g.connect(song.out); return g; })();
  function hit(k, t, v = 1) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bank[k]; g.gain.value = v; s.connect(g).connect(ch(k)); s.start(t); if (M.log) M.log.push([t, k, 0, v]); }
  function play(k, n, t, dur, v = 1, rel = 0.12) {
    const b = bank[k], i = Math.max(0, Math.min(b.length - 1, Math.round((n - b[0][0]) / 3))), s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b[i][1]; s.playbackRate.value = 2 ** ((n - b[i][0]) / 12);
    if (k === 'fue') { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.035); } else g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + Math.max(0.04, dur)); g.gain.exponentialRampToValueAtTime(0.001, t + Math.max(0.04, dur) + rel); s.connect(g).connect(ch(k)); s.start(t); s.stop(t + Math.max(0.04, dur) + rel + 0.02); if (M.log) M.log.push([t, k, n, v]);
  }
  function pad(ns, t, dur) { const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + dur * 0.35); g.gain.linearRampToValueAtTime(0, t + dur * 1.12); f.connect(g).connect(ch('pad')); for (const n of ns) for (const c of [-5, 5]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = c; o.connect(f); o.start(t); o.stop(t + dur * 1.12 + 0.02); } }
  const pat = (p, i, k, t, v) => { const c = p[i]; if (c !== '.') hit(k, t, c === 'X' ? v * 1.25 : v); };
  M.stop = (fade = 0.25) => { if (!song) return; const o = song.out; o.gain.setTargetAtTime(0, ac.currentTime, fade / 3); setTimeout(() => o.disconnect(), fade * 1000 + 600); song = null; };
  M.play = (mode, delay = 0.1, vol = 1) => { M.want = [mode, delay, vol]; if (!ac || !bank) return; M.want = null; M.stop(); const out = ac.createGain(); out.gain.value = vol; out.connect(dest); song = { mode, out, ch: {}, next: ac.currentTime + delay, i: 0, bar: 0, sec: { title: 'T', night: 'N' }[mode] || 'A', day: 0, ngt: 0, fc: 0, rep: 0, bpm: mode === 'title' ? 92 : 132, bars: 0 }; };
  function nextSec(s, st) { // 曲のつなぎ：昼は A A B C、夜は N O
    if (s.mode === 'title') { s.sec = s.sec === 'T' ? 'U' : 'T'; return; } if (st.night > 0.5) s.sec = 'NO'[s.ngt++ % 2]; else s.sec = 'AABC'[(s.day = s.day + 1) % 4];
  }
  function sixteenth(s, st, t, d) {
    const S = SEC[s.sec], i = s.i, bar = s.bar, pos = bar * 16 + i, cs = S.ch[bar], c = CH[cs[i >= 8 && cs[1] ? 1 : 0]], half = cs[1] && i === 8, m = S.at[pos], hot = st.dist > 250 || st.n >= 5, e8 = d * 2, last = bar === S.bars - 1;
    const bn = c[0] >= 47 ? c[0] - 12 : c[0];
    if (m) { const L = m[2] * e8; // 旋律
      if (S.calm) { if (s.sec === 'T') { play('koto', m[1], t, L + 0.6, 1.25, 0.5); if (s.bars >= 16) play('fue', m[1] + 0, t, L * 0.94, 0.5); } else { play('fue', m[1], t, L * 0.95, 0.85); play('koto', m[1] - 12, t, L + 0.4, 0.55, 0.4); } }
      else if (S.night) { play('fue', m[1], t, L * 0.96, 1); play('sha3', m[1] - 12, t, L, 0.55); }
      else if (S.fest) { play('fue', m[1], t, L * 0.85, 1.15); play('sha3', m[1] - 12, t, L, 0.8); }
      else { play('sha3', m[1], t, L, 1); play('sha3', m[1] - 12, t + 0.008, L, 0.42); if (s.sec === 'B' || (s.sec === 'A' && s.day % 4 === 1)) play('fue', m[1], t, L * 0.9, 0.8); if (s.sec === 'C' && m[2] >= 1) play('fue', m[1], t, L * 0.7, 0.5); }
    }
    const V = [c[0] + 12, c[1] + 12, c[2] + 12, c[0] + 24]; // 伴奏の箏
    if (S.calm) { if (i % 4 === 0) play('koto', V[[0, 2, 1, 3][i / 4]], t, e8 * 3, 0.55, 0.5); if (i === 0 || half) { play('bass', bn, t, e8 * (cs[1] ? 3.4 : 6), 0.6, 0.3); } if (i === 0) pad(V, t, d * 16); if (i === 0 && bar % 2 === 0) hit('suzu', t, 0.6); if (i === 8 && bar % 4 === 3) hit('ka', t, 0.5); return; }
    if (S.night) { if (i % 2 === 0) play('koto', V[[0, 2, 1, 2, 3, 2, 1, 2][i / 2]], t, e8 * 1.6, i % 8 ? 0.6 : 0.85, 0.3); if (i === 0) pad(V, t, d * 16); if (i === 0 || i === 6 || i === 10) play('bass', i === 10 ? bn + 7 : bn, t, e8 * 2, 0.85); if (last) pat(P.fill, i, 'don', t, 0.6); else { pat(P.ndon, i, 'don', t, 0.8); pat(P.nshime, i, 'shime', t, 0.6); } if (i % 8 === 4) hit('suzu', t, 0.8); if (hot && i % 2 === 0) hit('sha', t, i % 4 ? 0.9 : 0.5); return; }
    if (S.fest) { pat(P.fdon, i, 'don', t, 0.85); pat(P.fshime, i, 'shime', t, 1); const k = P.fkane[i]; if (k !== '.') hit(k === 'X' ? 'chan' : 'chi', t, k === 'X' ? 1.3 : 1); if (i % 2 === 0) play('bass', i % 8 === 6 ? bn + 7 : i % 4 === 2 ? bn + 12 : bn, t, e8 * 0.8, 0.9); if (i % 4 === 2) for (const n of V.slice(1)) play('koto', n, t, e8 * 0.6, 0.6); if (i % 8 === 4) hit('ka', t, 1.2); return; }
    // 昼の道中
    const lv = s.sec === 'C' ? 2 : hot ? 1 : 0; if (last) { pat(P.fill, i, 'don', t, 0.8); if (i >= 8 && i % 2 === 0) hit('ka', t, 0.8); } else { pat(P.don[lv], i, 'don', t, i ? 0.8 : 1); pat(P.shime[lv], i, 'shime', t, 1); }
    if (i % 2 === 0) hit('sha', t, i % 4 ? 1.2 : 0.7); if (hot) pat(P.chi, i, 'chi', t, 0.9); if (st.n >= 9 && i % 2) hit('shime', t, 0.35); /* 高く積むほど太鼓が細かくなる */ if (i === 0 && bar % 4 === 0) hit('chan', t, 0.9);
    if (i === 0 || i === 6 || i === 8 || i === 12 || (lv && i === 14)) play('bass', i === 12 ? bn + 7 : i === 14 ? bn + 7 : bn, t, e8 * (i === 0 ? 2.4 : 1.4), i ? 0.8 : 1);
    if (i % 4 === 2) { const q = [1, 2, 3, 2][(i - 2) / 4]; play('koto', V[q], t, e8 * 0.9, 0.9); play('koto', V[q - 1], t, e8 * 0.9, 0.6); }
  }
  M.tick = (st, now = ac?.currentTime, ahead = 0.22) => {
    if (M.want && ac && bank) M.play(...M.want); if (!song) return; const s = song; if (s.next < now) s.next = now + 0.03; // 止まっていたぶんは飛ばして続きから
    while (s.next < now + ahead) {
      if (s.mode === 'run') { const fe = SEC[s.sec].fest; if (st.fever > 0 && !fe && s.i % 4 === 0) { s.sec = 'F'; s.bar = s.i = 0; } else if (!(st.fever > 0) && fe && s.i === 0) { const q = s.fc++ % 3; if (st.night > 0.5) s.sec = 'NO'[s.ngt++ % 2]; else { s.sec = 'BCA'[q]; s.day = [2, 3, 0][q]; } s.bar = 0; } if (s.i === 0) s.bpm += (Math.min(160, 132 + Math.max(0, st.v - 8) * 1.7) + (SEC[s.sec].fest ? 6 : 0) - s.bpm) * 0.5; }
      const d = 15 / s.bpm, sw = s.mode === 'run' && s.i % 2 ? d * 0.14 : 0; sixteenth(s, st, s.next + sw, d); s.next += d;
      if (++s.i === 16) { s.i = 0; s.bars++; if (++s.bar === SEC[s.sec].bars) { s.bar = 0; if (!SEC[s.sec].fest) nextSec(s, st); } }
    }
  };
  return M;
}
