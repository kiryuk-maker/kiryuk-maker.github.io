'use strict';
// ===== 音（すべて計算で作る） =====
const Snd = (() => {
  let ac, sfx, mus, noise, vol = { s: 0.7, m: 0.5 }, cur = null, timer, next = 0, idx = 0, bar = 0;
  const ks = {};
  function init() {
    if (ac) { ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
    sfx = ac.createGain(); mus = ac.createGain(); sfx.connect(comp); mus.connect(comp);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setVol(vol.s, vol.m);
    timer = setInterval(tick, 60);
  }
  function setVol(s, m) { vol = { s, m }; if (ac) { sfx.gain.value = s * 0.6; mus.gain.value = m * 0.55; } }
  function env(g, t, a, v, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function osc(type, f0, f1, d, v, o = {}) {
    const t = o.t ?? ac.currentTime + (o.dl || 0), s = ac.createOscillator(), g = ac.createGain();
    s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    env(g, t, o.a || 0.004, v, d); s.connect(g); g.connect(o.out || sfx); s.start(t); s.stop(t + d + 0.05);
  }
  function nz(f0, f1, d, v, o = {}) {
    const t = o.t ?? ac.currentTime + (o.dl || 0), s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = noise; s.loop = true; f.type = o.type || 'bandpass'; f.Q.value = o.q || 1.2;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
    env(g, t, o.a || 0.005, v, d); s.connect(f); f.connect(g); g.connect(o.out || sfx); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
  }
  const F = {
    ui: () => osc('sine', 900, 1100, 0.05, 0.12), no: () => osc('square', 170, 150, 0.1, 0.09), pick: () => osc('triangle', 520, 700, 0.07, 0.16),
    come: () => { [0, 0.13].forEach(d => { osc('triangle', 1250, 1150, 0.06, 0.2, { dl: d }); nz(2600, 1800, 0.03, 0.25, { dl: d }); }); },
    seat: () => { nz(900, 300, 0.4, 0.55, { type: 'lowpass' }); nz(2600, 900, 0.22, 0.22, { dl: 0.03 }); osc('sine', 260, 90, 0.16, 0.25); },
    open: () => { osc('triangle', 330, 520, 0.09, 0.3); nz(700, 1500, 0.7, 0.28, { type: 'lowpass', a: 0.1 }); }, close: () => { osc('triangle', 420, 240, 0.1, 0.32); nz(1600, 500, 0.06, 0.4); },
    hot: () => { nz(350, 1700, 0.45, 0.45, { a: 0.08 }); osc('sine', 180, 330, 0.3, 0.16); }, cold: () => [1568, 2093, 2637].forEach((f, i) => osc('sine', f, f, 0.22, 0.1, { dl: i * 0.045 })),
    done: () => [1175, 1760].forEach((f, i) => osc('sine', f, f, 0.55, 0.17, { dl: i * 0.09 })), shift: () => [880, 660, 990].forEach((f, i) => osc('triangle', f, f, 0.1, 0.16, { dl: i * 0.08 })),
    pay: n => { const f = 880 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n - 1)] / 12), d = (n - 1) * 0.07; osc('square', f, f, 0.05, 0.07, { dl: d }); osc('sine', f * 1.5, f * 1.5, 0.35, 0.2, { dl: d + 0.05 }); },
    goku: () => { [587, 740, 880, 1175, 1480, 1760].forEach((f, i) => { osc('sine', f, f, 1.1, 0.19, { dl: 0.2 + i * 0.075 }); osc('triangle', f / 2, f / 2, 0.5, 0.12, { dl: 0.2 + i * 0.075 }); }); [0.2, 0.42, 0.65].forEach(d => osc('sine', 120, 48, 0.35, 0.6, { dl: d })); },
    angry: () => { osc('sawtooth', 240, 90, 0.4, 0.2); osc('square', 130, 70, 0.35, 0.12); }, warn: () => osc('sine', 700, 660, 0.09, 0.07),
    night: () => { osc('sine', 150, 48, 0.6, 0.7); osc('sine', 587, 585, 1.4, 0.16, { dl: 0.1 }); }, win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => osc('triangle', f, f, 0.7, 0.24, { dl: i * 0.1 })),
    lose: () => [440, 392, 349, 294].forEach((f, i) => osc('triangle', f, f * 0.98, 0.5, 0.22, { dl: i * 0.22 })),
  };
  const last = {};
  function play(n, x) {
    if (!ac || ac.state !== 'running' || !F[n]) return;
    const t = ac.currentTime; if (n !== 'pay' && t - (last[n] || 0) < 0.045) return; last[n] = t; F[n](x);
  }
  // ----- 曲：旋律は「音名:長さ(8分音符)」で書く -----
  const NM = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, Bb: 10, B: 11 };
  const mid = s => { const m = /^([A-G][b#]?)(\d)$/.exec(s); return m ? NM[m[1]] + 12 * (+m[2] + 1) : null; };
  const parse = s => { let p = 0; const r = []; for (const x of s.trim().split(/\s+/)) { const [n, l] = x.split(':'); r.push([p, mid(n), +l]); p += +l; } return { n: r, len: p }; };
  const SONG = {
    yado: { bpm: 88, lead: 'koto', drum: 0, mel: 'A4:2 B4:1 D5:1 E5:3 D5:1 B4:2 A4:2 G4:4 E4:2 G4:1 A4:1 B4:3 A4:1 D5:2 B4:2 A4:4 G5:3 E5:1 D5:2 E5:2 B4:3 D5:1 A4:4 G4:2 A4:2 B4:1 D5:1 B4:2 A4:2 G4:2 G4:4', bass: 'G2 C3 E2 D3 G2 D3 C3 G2' },
    yoi: { bpm: 112, lead: 'koto', drum: 1, mel: 'E5:1 D5:1 E5:2 G5:2 E5:2 D5:1 B4:1 A4:2 B4:4 D5:1 B4:1 D5:2 E5:2 D5:2 B4:1 A4:1 G4:2 A4:4 A5:2 G5:1 E5:1 G5:2 E5:2 D5:2 E5:1 D5:1 B4:4 A4:1 B4:1 D5:2 E5:1 D5:1 B4:2 A4:2 G4:1 A4:1 A4:4', bass: 'A2 E2 G2 D2 A2 G2 D2 A2' },
    hyakki: { bpm: 138, lead: 'both', drum: 2, mel: 'D5:1 D5:1 Eb5:1 D5:1 Bb4:2 A4:2 G4:1 A4:1 Bb4:2 A4:4 D5:1 Eb5:1 G5:2 Eb5:2 D5:2 Bb4:1 D5:1 A4:2 A4:4 A5:2 G5:1 Eb5:1 D5:2 G5:2 Eb5:1 D5:1 Bb4:2 D5:4 G4:1 A4:1 Bb4:1 D5:1 Eb5:2 D5:2 Bb4:2 A4:1 G4:1 D5:4', bass: 'D2 G2 Eb2 D2 G2 Bb2 G2 D2' },
  };
  for (const k in SONG) { SONG[k].m = parse(SONG[k].mel); SONG[k].b = SONG[k].bass.split(' ').map(mid); }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function pluck(m, dec = 0.996) {
    const key = m + '|' + dec; if (ks[key]) return ks[key];
    const sr = ac.sampleRate, n = Math.floor(sr * 1.8), N = sr / hz(m), L = Math.floor(N), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = i < L ? (Math.random() * 2 - 1) * Math.sin(Math.PI * i / L) * 0.9 : dec * 0.5 * (d[i - L] + d[Math.max(0, i - L - 1)]);
    for (let i = 0; i < 2000; i++) d[n - 1 - i] *= i / 2000;
    return ks[key] = b;
  }
  function koto(m, t, v) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = pluck(m); g.gain.value = v; s.connect(g); g.connect(mus); s.start(t); }
  function fue(m, t, d, v) {
    const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(), o2 = ac.createOscillator(), g2 = ac.createGain();
    o.frequency.setValueAtTime(hz(m) * 0.97, t); o.frequency.linearRampToValueAtTime(hz(m), t + 0.07); o2.frequency.value = hz(m) * 2; g2.gain.value = 0.22;
    l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(hz(m) * 0.012, t + d); l.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.06); g.gain.setValueAtTime(v, t + d * 0.75); g.gain.linearRampToValueAtTime(0.0001, t + d);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(mus); [o, o2, l].forEach(x => { x.start(t); x.stop(t + d + 0.05); });
  }
  const DR = ['................', 'O.......o...o...', 'O..o..o.O...o.oo', 'O.o.O.ooO.o.OoOo'];
  function tick() {
    if (!ac || ac.state !== 'running' || !cur) return;
    const S = SONG[cur], e = 30 / S.bpm;
    if (next < ac.currentTime - 0.5) next = ac.currentTime + 0.08;
    while (next < ac.currentTime + 0.25) {
      const pos = idx % S.m.len, br = Math.floor(idx / 8) % 8, st = idx % 8, t = next, rep = Math.floor(idx / S.m.len);
      for (const n of S.m.n) if (n[0] === pos && n[1]) {
        const f = S.lead === 'fue' || S.lead === 'both' || (rep % 2 === 1 && S.lead === 'koto');
        if (S.lead !== 'fue') koto(n[1], t, 0.75);
        if (f) fue(n[1], t, n[2] * e * 0.96, S.lead === 'koto' ? 0.1 : 0.17);
      }
      const b = S.b[br];
      if (st === 0) koto(b, t, 0.8); if (st === 4) koto(b + 7, t, 0.45); if (S.drum > 1 && st % 2 === 1) koto(b + 12, t, 0.28);
      if (st === 2 || st === 6) koto(b + 24, t, 0.2);
      for (let k = 0; k < 2; k++) {
        const c = DR[S.drum][(st * 2 + k) % 16], tt = t + k * e / 2;
        if (c === 'O') { osc('sine', 105, 46, 0.32, 0.8, { t: tt, out: mus }); nz(400, 120, 0.06, 0.3, { t: tt, out: mus }); }
        else if (c === 'o') osc('sine', 190, 110, 0.12, 0.28, { t: tt, out: mus });
      }
      next += e; idx++;
    }
  }
  function music(n) { if (cur === n) return; cur = n; idx = 0; if (ac) next = ac.currentTime + 0.15; }
  return { init, play, music, setVol, SONG, suspend: () => ac && ac.suspend(), resume: () => ac && ac.resume() };
})();
