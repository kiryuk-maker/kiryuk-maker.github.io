// 音の共通部品：残響・環境音・楽器・BGM・素材ごとの効果音。音源ファイルは使わず、その場で合成する
// 使い方：const A = makeAudio({ music, amb, reverb }); 最初の操作で A.open() を呼ぶ
import { makeSong } from './songs.js?v=20261228real1';
const PENTA = [0, 2, 4, 7, 9], MINOR = [0, 3, 5, 7, 10];
const rnd = (a, b) => a + Math.random() * (b - a), hz = (n) => 440 * 2 ** ((n - 69) / 12); // n: MIDI 番号

// 曲の性格。root: 低音の MIDI 番号, prog: 1 小節ごとの和音（度数）, scale: 旋律の音階
const STYLES = {
  synth: { root: 45, prog: [0, -4, 3, -2], minor: true, drums: 1, bass: 'sawtooth', lead: 'saw', pad: 0.5 },
  dark: { root: 40, prog: [0, 0, -4, -2], minor: true, drums: 1, bass: 'sawtooth', lead: 'pluck', pad: 0.8 },
  fair: { root: 48, prog: [0, 5, 7, 0], drums: 0.55, bass: 'triangle', lead: 'bell', pad: 0.25, oom: true },
  funk: { root: 43, prog: [0, 0, 5, 3], minor: true, drums: 1.15, bass: 'square', lead: 'saw', pad: 0.3, sync: true },
  organ: { root: 48, prog: [0, 5, 0, 7], drums: 0.8, bass: 'triangle', lead: 'organ', pad: 0.3 },
  sky: { root: 50, prog: [0, 7, 9, 5], drums: 0.7, bass: 'triangle', lead: 'flute', pad: 0.9 },
  epic: { root: 38, prog: [0, -4, -2, 0], minor: true, drums: 1.2, bass: 'sawtooth', lead: 'organ', pad: 0.9 },
  night: { root: 45, prog: [0, 5, 9, 7], drums: 0.25, bass: 'sine', lead: 'bell', pad: 1.3 },
  disco: { root: 45, prog: [0, 5, -2, 3], minor: true, drums: 1.1, bass: 'square', lead: 'pluck', pad: 0.5, octave: true },
  onsen: { root: 50, prog: [0, 5, 0, 7], drums: 0.4, bass: 'triangle', lead: 'pluck', pad: 0.2, oom: true },
  rink: { root: 40, prog: [0, 0, 3, 5], minor: true, drums: 1.2, bass: 'sawtooth', lead: 'organ', pad: 0.4 },
  farm: { root: 43, prog: [0, 5, 0, 7], drums: 0.6, bass: 'triangle', lead: 'pluck', pad: 0.15, oom: true },
};

export function makeAudio({ music = 'synth', amb = [], reverb = [1.4, 0.16], seed = 7, song = null } = {}) {
  const SONG = song ? makeSong(song) : null; SONG?.load(); // 曲は kit/songs.js。できるまでは下の自動生成の伴奏でつなぐ
  let ac = null, master, sfx, mus, duck, ambBus, wet, noiseBuf, brownBuf; const ambT = [];
  const S = STYLES[music] || STYLES.synth, SC = S.minor ? MINOR : PENTA;
  const A = { style: S, get ac() { return ac; }, get master() { return sfx; }, get bus() { return mus; }, song: SONG, quiet: false };
  const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  function ir(sec) { // 残響：時間とともに高い音から消える
    const n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, k = 0.75 * (1 - t) + 0.06; lp += ((Math.random() * 2 - 1) - lp) * k; d[i] = lp * (1 - t) ** 2.6 * (i < 400 ? i / 400 : 1); } }
    return b;
  }
  A.open = () => {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18;
      master = G(1.5, null); const lim = ac.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, m = Math.abs(x); cv[i] = Math.sign(x) * (m < 0.7 ? m : 0.7 + 0.27 * Math.tanh((m - 0.7) / 0.27)); } lim.curve = cv; // 割れそうな山をなめらかに抑える
      master.connect(comp).connect(lim).connect(ac.destination);
      const conv = ac.createConvolver(); conv.buffer = ir(reverb[0]); wet = G(1); wet.connect(conv).connect(G(0.9, master));
      sfx = G(1.55, master); sfx.connect(G(reverb[1], wet));
      duck = G(1, master); mus = G(0.8, duck); mus.connect(G(reverb[1] * 0.8, wet)); ambBus = G(0, master);
      const mk = (f) => { const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0); f(d); return b; };
      noiseBuf = mk((d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
      brownBuf = mk((d) => { let v = 0; for (let i = 0; i < d.length; i++) { v = (v + (Math.random() * 2 - 1) * 0.04) * 0.996; d[i] = v * 3.2; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[d.length - 4000 + i] * (1 - k); } });
      SONG?.attach(ac, mus); for (const a of amb) AMB[a]?.();
      ambBus.gain.setTargetAtTime(1, ac.currentTime, 1.2);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  };
  // 画面を離れている間は止める
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.visibilityState === 'hidden' && !A.keep?.()) ac.suspend?.(); else ac.resume?.(); });

  // ----- 基本の音 -----
  const env = (g, t, v, a, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  A.tone = (f, dur = 0.12, type = 'sine', vol = 0.18, when = 0, slide = 0, dest = null) => {
    if (!ac) return; const t = ac.currentTime + Math.max(0, when), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
    env(g, t, vol, 0.006, dur); o.connect(g).connect(dest || sfx); o.start(t); o.stop(t + dur + 0.05);
  };
  // 帯域をしぼった雑音。type: highpass / bandpass / lowpass, to: 終わりの周波数
  A.hiss = ({ dur = 0.1, vol = 0.1, when = 0, f = 2000, to = 0, q = 0.8, type = 'bandpass', a = 0.003, dest = null, brown = false }) => {
    if (!ac) return; const t = ac.currentTime + Math.max(0, when), s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); vol *= type === 'bandpass' ? 1.9 : 1.2; // 帯域をしぼると小さくなるぶんを補う
    s.buffer = brown ? brownBuf : noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
    env(g, t, vol, a, dur); s.connect(b).connect(g).connect(dest || sfx); s.start(t, Math.random() * 2); s.stop(t + a + dur + 0.05);
  };
  A.noise = (dur = 0.04, vol = 0.06, when = 0, hp = 6000, dest = null) => A.hiss({ dur, vol, when, f: hp, type: 'highpass', q: 0.5, dest });
  A.panner = () => { if (!ac) return null; const p = new PannerNode(ac, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 1.2, rolloffFactor: 0.9 }); p.connect(sfx); return p; };
  A.volume = (v) => { if (ac) master.gain.setTargetAtTime(1.5 * v, ac.currentTime, 0.03); }; // 全体の音量（0 で消音）
  A.duck = (k = 0.45, t = 0.5) => { if (!ac) return; const g = duck.gain, n = ac.currentTime; g.cancelScheduledValues(n); g.setTargetAtTime(k, n, 0.02); g.setTargetAtTime(1, n + t, 0.25); };
  // 鳴っている向き（立体音響）の短い音のための置き場所
  A.at = (p, life = 1.5) => { const n = A.panner(); if (!n) return null; n.positionX.value = p.x; n.positionY.value = p.y; n.positionZ.value = p.z; setTimeout(() => n.disconnect(), life * 1000 + 300); return n; };

  // ----- 素材ごとの効果音（dest を渡すとその方向から聞こえる） -----
  A.fx = {
    wood: (v = 1, d) => { A.tone(1250, 0.035, 'square', 0.16 * v, 0, 0.7, d); A.tone(620, 0.09, 'triangle', 0.3 * v, 0, 0.75, d); A.tone(190, 0.16, 'sine', 0.35 * v, 0, 0.5, d); A.hiss({ dur: 0.05, vol: 0.4 * v, f: 3200, q: 0.7, dest: d }); },
    thud: (v = 1, d) => { A.tone(150, 0.18, 'sine', 0.5 * v, 0, 0.35, d); A.hiss({ dur: 0.07, vol: 0.35 * v, f: 900, to: 250, dest: d }); },
    punch: (v = 1, d) => { A.tone(170, 0.2, 'sine', 0.55 * v, 0, 0.28, d); A.hiss({ dur: 0.05, vol: 0.5 * v, f: 1800, to: 400, q: 0.6, dest: d }); A.hiss({ dur: 0.12, vol: 0.14 * v, f: 5200, type: 'highpass', dest: d }); },
    metal: (v = 1, d) => { for (const [f, a, t] of [[1180, 0.16, 0.5], [1893, 0.11, 0.42], [2777, 0.08, 0.3], [4120, 0.05, 0.2]]) A.tone(f * rnd(0.99, 1.01), t, 'sine', a * v, 0, 0.995, d); A.hiss({ dur: 0.03, vol: 0.4 * v, f: 5000, type: 'highpass', dest: d }); A.tone(240, 0.09, 'triangle', 0.25 * v, 0, 0.6, d); },
    glass: (v = 1, d) => { A.hiss({ dur: 0.16, vol: 0.3 * v, f: 6500, type: 'highpass', dest: d }); for (let i = 0; i < 6; i++) A.tone(rnd(2200, 6200), rnd(0.07, 0.24), 'sine', 0.07 * v, rnd(0, 0.09), 0.98, d); },
    pop: (v = 1, d) => { A.tone(420, 0.06, 'sine', 0.35 * v, 0, 3.2, d); A.hiss({ dur: 0.035, vol: 0.55 * v, f: 1500, q: 0.5, dest: d }); },
    energy: (v = 1, d) => { A.tone(1400, 0.22, 'sawtooth', 0.1 * v, 0, 0.18, d); A.tone(700, 0.26, 'sine', 0.2 * v, 0, 0.25, d); A.hiss({ dur: 0.2, vol: 0.16 * v, f: 3800, to: 700, q: 1.5, dest: d }); },
    boom: (v = 1, d) => { A.tone(110, 0.6, 'sine', 0.6 * v, 0, 0.3, d); A.hiss({ dur: 0.55, vol: 0.45 * v, f: 1400, to: 120, type: 'lowpass', dest: d }); A.hiss({ dur: 0.3, vol: 0.14 * v, f: 4200, when: 0.04, dest: d }); },
    egg: (v = 1, d) => { A.hiss({ dur: 0.04, vol: 0.5 * v, f: 3600, q: 1.2, dest: d }); A.hiss({ dur: 0.03, vol: 0.35 * v, when: 0.035, f: 5200, dest: d }); A.tone(210, 0.12, 'sine', 0.2 * v, 0.03, 0.5, d); },
    twang: (v = 1, d) => { for (const [f, a] of [[196, 0.28], [294, 0.14], [588, 0.07]]) A.tone(f, 0.32, 'triangle', a * v, 0, 0.92, d); A.hiss({ dur: 0.22, vol: 0.28 * v, f: 2600, to: 600, q: 0.8, dest: d }); },
    swish: (v = 1, d) => A.hiss({ dur: 0.2, vol: 0.3 * v, f: 500, to: 2400, q: 1.1, a: 0.07, dest: d }),
    chime: (n = 0, v = 1, d = null, w = 0) => { const f = hz(S.root + 36 + SC[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)); A.tone(f, 0.7, 'sine', 0.16 * v, w, 0, d); A.tone(f * 2.01, 0.4, 'sine', 0.06 * v, w, 0, d); if (f < 4000) A.tone(f * 3.98, 0.15, 'sine', 0.035 * v, w, 0, d); },
    cheer: (v = 1, sec = 2.6) => { for (const [f, q, k] of [[700, 0.7, 1], [1500, 0.9, 0.7], [2600, 1.2, 0.35]]) A.hiss({ dur: sec, vol: 0.2 * v * k, f, to: f * 1.15, q, a: 0.35 }); for (let i = 0; i < 9 * v; i++) { const f = rnd(700, 1500), w = rnd(0.1, sec * 0.6); A.tone(f, rnd(0.2, 0.5), 'sine', 0.018, w, rnd(1.1, 1.6)); } for (let i = 0; i < 40 * v; i++) A.hiss({ dur: 0.02, vol: rnd(0.02, 0.07), when: rnd(0.2, sec), f: rnd(1300, 2600), q: 0.7 }); },
    splash: (v = 1, d) => { A.hiss({ dur: 0.35, vol: 0.25 * v, f: 2400, to: 700, dest: d }); A.tone(300, 0.2, 'sine', 0.12 * v, 0.04, 2.2, d); },
  };

  // ----- 楽器 -----
  const note = (f, t, dur, type, vol, { a = 0.006, cut = 0, res = 1, det = 0, to = mus } = {}) => {
    const g = ac.createGain(); env(g, t, vol, a, dur); let out = g; if (cut) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = res; b.frequency.setValueAtTime(cut, t); b.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + dur); g.connect(b); out = b; } out.connect(to);
    for (const c of det ? [-det, det] : [0]) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = c; o.connect(g); o.start(t); o.stop(t + a + dur + 0.05); }
  };
  const LEAD = {
    saw: (f, t, d, v) => note(f, t, d, 'sawtooth', 0.05 * v, { cut: 3200, res: 3, det: 7 }),
    pluck: (f, t, d, v) => { note(f, t, d * 1.2, 'triangle', 0.11 * v, { cut: 4200 }); note(f * 2, t, d * 0.4, 'square', 0.018 * v, { cut: 5000 }); },
    bell: (f, t, d, v) => { note(f, t, d * 2.4, 'sine', 0.085 * v); note(f * 2.76, t, d, 'sine', 0.022 * v); note(f * 2, t, d * 1.6, 'sine', 0.03 * v); },
    organ: (f, t, d, v) => { for (const [k, a] of [[1, 0.05], [2, 0.035], [3, 0.02], [4, 0.012]]) note(f * k, t, d, 'sine', a * v, { a: 0.02 }); },
    flute: (f, t, d, v) => { note(f, t, d * 1.4, 'sine', 0.09 * v, { a: 0.05 }); note(f * 2, t, d, 'triangle', 0.014 * v, { a: 0.05 }); },
  };
  const D = S.drums;
  const kick = (t, v = 1) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(155, t); o.frequency.exponentialRampToValueAtTime(43, t + 0.13); env(g, t, 0.42 * v * D, 0.002, 0.24); o.connect(g).connect(mus); o.start(t); o.stop(t + 0.32); };
  const hit = (t, dur, vol, f, type = 'highpass', q = 0.7) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.value = f; b.Q.value = q; env(g, t, vol * D, 0.001, dur); s.connect(b).connect(g).connect(mus); s.start(t, Math.random() * 2.5); s.stop(t + dur + 0.05); };
  const snare = (t, v = 1) => { hit(t, 0.14, 0.17 * v, 1700, 'bandpass', 0.5); note(190, t, 0.08, 'triangle', 0.12 * v * D); };
  // 旋律：2 小節の型を作り、A A B A で繰り返す（同じゲームならいつも同じ曲になる）
  let sd = seed; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const motif = (busy) => { const m = []; let d = 5 + Math.floor(R() * 3); for (let i = 0; i < 16; i++) { if (i % 4 === 0 || R() < busy) { d += Math.floor(R() * 5) - 2; d = Math.max(2, Math.min(11, d)); m.push(d); } else m.push(null); } return m; };
  const mA = motif(0.42), mB = motif(0.55);
  const deg = (d) => SC[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5);
  // i: 8 分音符の通し番号, when: 何秒後に鳴らすか, step: 8 分音符の長さ, lv: 盛り上がり 0〜4
  A.beat = (i, when, step, lv) => {
    if (!ac) return; if (SONG?.ready) { SONG.beat(i, ac.currentTime + Math.max(0, when), step, lv); return; } const t = ac.currentTime + Math.max(0, when), bar = Math.floor(i / 8), s = i % 8, root = S.root + S.prog[bar % 4], fever = lv >= 4, third = S.minor ? (S.prog[bar % 4] === 0 || S.prog[bar % 4] === 5 ? 3 : 4) : (S.prog[bar % 4] === 9 ? 3 : 4);
    if (s === 0 && S.pad) for (const n of [0, 7, 12 + third, 19]) note(hz(root + 12 + n), t, step * 7.5, S.lead === 'organ' ? 'triangle' : 'sawtooth', 0.011 * S.pad, { a: step * 1.2, cut: 900 + lv * 350, det: 6 });
    if (D > 0.3 || fever) { if (fever ? s % 2 === 0 : S.sync ? s === 0 || s === 3 || s === 6 : s % 4 === 0 || (lv >= 2 && s === 6 && bar % 2)) kick(t, fever ? 1.05 : 1); if (lv >= 1 && s % 4 === 2) snare(t, lv >= 2 ? 1 : 0.6); }
    if (lv >= 1 && (D > 0.3 || fever)) { hit(t, s % 2 ? 0.06 : 0.025, s % 2 ? 0.055 : 0.035, 7600); if (lv >= 3) hit(t + step / 2, 0.02, 0.025, 9000); }
    if (fever && s === 0 && bar % 2 === 0) hit(t, 0.9, 0.07, 5200);
    const bv = 0.085; if (S.oom ? s % 2 === 0 : lv >= 1 || s % 4 === 0) { const n = S.oom ? (s % 4 === 0 ? 0 : s === 2 ? 7 : 5) : (S.octave || fever) && s % 2 ? 12 : [0, 0, 7, 0, 0, 12, 7, 10][s] === 10 ? (lv >= 2 ? 10 : 7) : [0, 0, 7, 0, 0, 12, 7, 0][s]; note(hz(root + n - (root > 47 ? 12 : 0)), t, step * 0.85, S.bass, (S.bass === 'sine' || S.bass === 'triangle' ? bv * 1.9 : bv * 0.75), { cut: S.bass === 'sine' ? 0 : 520 + lv * 160, res: 4 }); }
    if (S.oom && lv >= 1 && s % 2 === 1) for (const n of [12, 12 + third, 19]) note(hz(root + 12 + n), t, step * 0.35, 'triangle', 0.03);
    if (lv >= 2 && !S.oom) { const ar = [0, 7, 12, 12 + third, 19, 12 + third, 12, 7]; for (const k of lv >= 3 ? [0, 0.5] : [0]) { const q = (i * (lv >= 3 ? 2 : 1) + (k ? 1 : 0)) % 8; note(hz(root + 24 + ar[q]), t + k * step, step * 0.35, 'square', 0.013, { cut: 2600 + lv * 500 }); } }
    const m = (bar >> 1) % 4 === 2 ? mB : mA, d = m[i % 16]; if (d !== null && (lv >= 2 || S.drums < 0.3)) LEAD[S.lead](hz(S.root + 24 + deg(d)), t, step * (S.drums < 0.3 ? 2.2 : 1.1), fever ? 1.25 : 0.95);
  };

  // 開始前と結果画面のゆっくりした曲。毎フレーム、鳴らすかどうかを渡す
  let rest = 0; A.calm = (on) => { if (!ac || !SONG) return; if (!on) { rest = ac.currentTime + 1.6; SONG.calm(false); } else if (ac.currentTime > rest) SONG.calm(true); };
  // 一覧から来たときは最初から鳴る。ブラウザが止めているときは、最初に触ったときから
  A.auto = () => { A.open(); const f = () => { A.open(); if (ac.state === 'running') for (const e of ['pointerup', 'click', 'keydown']) removeEventListener(e, f, true); }; for (const e of ['pointerup', 'click', 'keydown']) addEventListener(e, f, true); };

  // ----- 環境音 -----
  const loop = (buf, f, q, type, vol, { lfo = 0, rate = 0.1, pan = 0, to = ambBus } = {}) => {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner?.(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = vol;
    if (lfo) { const o = ac.createOscillator(), k = ac.createGain(); o.frequency.value = rate; k.gain.value = vol * lfo; o.connect(k).connect(g.gain); o.start(); const o2 = ac.createOscillator(), k2 = ac.createGain(); o2.frequency.value = rate * 0.37; k2.gain.value = f * 0.25; o2.connect(k2).connect(b.frequency); o2.start(); }
    s.connect(b).connect(g); if (p) { p.pan.value = pan; g.connect(p).connect(to); } else g.connect(to); s.start(0, Math.random() * 2); return g;
  };
  // every: 不規則な間隔で fn(dest) を鳴らす。dist: 聞き手のまわりのどのくらい遠くから聞こえるか
  const every = (a, b, dist, fn) => ambT.push({ t: rnd(0, b), a, b, dist, fn });
  const AMB = {
    wind: () => { loop(brownBuf, 420, 0.6, 'lowpass', 0.016, { lfo: 0.6, rate: 0.09, pan: -0.5 }); loop(brownBuf, 620, 0.7, 'bandpass', 0.014, { lfo: 0.7, rate: 0.06, pan: 0.5 }); },
    crickets: () => every(0.5, 1.6, [5, 14], (d) => { const f = rnd(3900, 4700), n = 3 + Math.floor(rnd(0, 3)); for (let i = 0; i < n; i++) A.tone(f, 0.03, 'sine', 0.05, i * 0.055, 0, d); }),
    owl: () => every(9, 20, [12, 20], (d) => { A.tone(390, 0.28, 'sine', 0.2, 0, 0.93, d); A.tone(370, 0.5, 'sine', 0.22, 0.42, 0.9, d); }),
    birds: () => every(1.2, 4, [7, 18], (d) => { const f = rnd(2300, 3800), n = 2 + Math.floor(rnd(0, 4)); for (let i = 0; i < n; i++) A.tone(f * rnd(0.9, 1.15), rnd(0.05, 0.11), 'sine', 0.06, i * rnd(0.09, 0.15), rnd(0.75, 1.35), d); }),
    hens: () => every(1.5, 5, [2, 5], (d) => { const f = rnd(420, 560), n = 2 + Math.floor(rnd(0, 3)); for (let i = 0; i < n; i++) { A.tone(f * (i === n - 1 ? 1.35 : 1), i === n - 1 ? 0.2 : 0.07, 'sawtooth', 0.035, i * 0.16, i === n - 1 ? 0.75 : 1.12, d); } }),
    water: () => { loop(noiseBuf, 520, 0.8, 'bandpass', 0.0077, { lfo: 0.7, rate: 0.16, pan: 0.3 }); loop(brownBuf, 300, 0.6, 'lowpass', 0.022, { lfo: 0.5, rate: 0.11, pan: -0.3 }); every(1.5, 5, [2, 7], (d) => A.hiss({ dur: 0.4, vol: 0.06, f: 700, to: 420, a: 0.12, dest: d })); },
    crowd: () => { loop(noiseBuf, 480, 0.9, 'bandpass', 0.2, { lfo: 0.4, rate: 0.13, pan: -0.5 }); loop(noiseBuf, 900, 1, 'bandpass', 0.12, { lfo: 0.5, rate: 0.19, pan: 0.5 }); every(3, 9, [12, 24], (d) => { A.tone(rnd(500, 900), 0.4, 'triangle', 0.07, 0, rnd(0.8, 1.4), d); A.hiss({ dur: 0.9, vol: 0.14, f: 1000, a: 0.25, dest: d }); }); },
    hum: () => { for (const [f, v] of [[55, 0.012], [82.5, 0.008], [110.4, 0.005]]) { const o = ac.createOscillator(), g = G(v, ambBus); o.type = 'triangle'; o.frequency.value = f; o.connect(g); o.start(); } loop(noiseBuf, 1700, 4, 'bandpass', 0.006, { lfo: 0.6, rate: 0.07 }); every(5, 12, [6, 14], (d) => A.tone(rnd(900, 1600), 0.12, 'sine', 0.05, 0, 0, d)); },
    space: () => { loop(brownBuf, 170, 0.9, 'lowpass', 0.0187, { lfo: 0.5, rate: 0.05 }); every(6, 14, [10, 18], (d) => { A.tone(rnd(180, 320), 2.2, 'sine', 0.1, 0, rnd(0.6, 1.5), d); }); },
    city: () => { loop(brownBuf, 260, 0.7, 'lowpass', 0.0192, { lfo: 0.3, rate: 0.07 }); every(6, 16, [16, 30], (d) => { A.tone(rnd(300, 420), 0.35, 'triangle', 0.09, 0, 1, d); }); },
    fair: () => { loop(noiseBuf, 620, 0.9, 'bandpass', 0.13, { lfo: 0.4, rate: 0.15 }); every(2.5, 7, [8, 18], (d) => { for (let i = 0; i < 4; i++) A.tone(hz(84 + PENTA[Math.floor(rnd(0, 5))]), 0.25, 'sine', 0.05, i * 0.13, 0, d); }); },
  };
  A.cue = (a, b, dist, fn) => every(a, b, dist, fn);
  A.tick = (dt, head) => {
    if (!ac || A.quiet) return;
    for (const e of ambT) { e.t -= dt; if (e.t > 0) continue; e.t = rnd(e.a, e.b); let p; if (typeof e.dist === 'function') p = e.dist(); else { const a = rnd(0, 6.283), r = rnd(...e.dist); p = { x: head.x + Math.sin(a) * r, y: head.y + rnd(-0.5, 2.5), z: head.z + Math.cos(a) * r }; } const d = A.at(p, 2.5); if (d) { d.refDistance = 4; e.fn(d); } }
  };
  A.ambLevel = (v) => { if (ac) ambBus.gain.setTargetAtTime(v, ac.currentTime, 0.4); };
  // 決まったフレーズ
  A.jingle = {
    start: () => { [0, 2, 4, 5].forEach((n, i) => { A.fx.chime(n, 0.5, null, i * 0.085 + 0.02); A.tone(hz(S.root + 24 + deg(n)), 0.4, 'triangle', 0.07, i * 0.085 + 0.02); }); A.hiss({ dur: 0.5, vol: 0.1, f: 3000, type: 'highpass', when: 0.28 }); },
    fever: () => { for (let i = 0; i < 12; i++) A.tone(hz(S.root + 24 + deg(i)), 0.16, 'sawtooth', 0.07, i * 0.042); A.hiss({ dur: 0.55, vol: 0.2, f: 400, to: 6000, q: 1.4, a: 0.45 }); A.fx.boom(0.8); for (const n of [0, 2, 4]) A.tone(hz(S.root + 36 + deg(n)), 0.9, 'sawtooth', 0.05, 0.52); },
    over: () => { A.duck(0.2, 1.6); [4, 2, 1, 0].forEach((n, i) => { A.tone(hz(S.root + 24 + deg(n)), 0.55, 'triangle', 0.13, i * 0.15); A.tone(hz(S.root + 12 + deg(n)), 0.6, 'sine', 0.1, i * 0.15); }); },
    record: () => { A.duck(0.2, 2.2); [0, 0, 0, 2, 1, 2, 4, 5].forEach((n, i) => { const w = [0, 0.12, 0.24, 0.36, 0.56, 0.7, 0.84, 1.02][i]; A.tone(hz(S.root + 24 + deg(n)), i === 7 ? 1.1 : 0.2, 'sawtooth', 0.07, w); A.tone(hz(S.root + 36 + deg(n)), i === 7 ? 1.1 : 0.2, 'triangle', 0.09, w); }); A.fx.cheer(0.7, 2.4); },
  };
  return A;
}
