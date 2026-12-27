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
    slash: () => nz(rnd(2200, 3000), 700, 0.13, 0.5), heavy: () => nz(1300, 260, 0.24, 0.8), stab: () => nz(3600, 1500, 0.09, 0.45),
    bow: () => { osc('triangle', 520, 150, 0.09, 0.3); nz(3000, 5000, 0.08, 0.2); }, card: () => nz(4200, 2400, 0.1, 0.35, { q: 3 }),
    hit: () => { osc('triangle', rnd(200, 260), 70, 0.09, 0.45); nz(1500, 500, 0.06, 0.35); },
    crit: () => { osc('square', 320, 60, 0.13, 0.22); nz(3400, 700, 0.13, 0.6); osc('sine', 1650, 1500, 0.2, 0.12); },
    kill: () => { nz(900, 160, 0.22, 0.5, { type: 'lowpass' }); osc('sine', 180, 46, 0.2, 0.4); },
    hurt: () => { osc('sawtooth', 210, 80, 0.2, 0.28); nz(700, 200, 0.15, 0.4); },
    dash: () => nz(600, 2600, 0.18, 0.4), coin: () => { osc('sine', 1568, 1568, 0.07, 0.13); osc('sine', 2093, 2093, 0.13, 0.13, { dl: 0.05 }); },
    pot: () => [523, 659, 784].forEach((f, i) => osc('sine', f, f * 1.02, 0.18, 0.2, { dl: i * 0.06 })),
    boom: () => { nz(900, 90, 0.5, 1, { type: 'lowpass' }); osc('sine', 120, 32, 0.45, 0.8); },
    zap: () => { nz(5200, 1200, 0.2, 0.5, { q: 4 }); osc('sawtooth', 1200, 120, 0.16, 0.16); },
    ice: () => [1800, 2400, 3100, 3900].forEach((f, i) => osc('sine', f, f * 0.96, 0.35, 0.09, { dl: i * 0.025 })),
    pot2: () => { nz(2600, 1200, 0.12, 0.45, { q: 3 }); osc('triangle', 900, 400, 0.07, 0.15); },
    drop0: () => osc('triangle', 660, 640, 0.09, 0.14), drop1: () => { osc('sine', 880, 880, 0.14, 0.15); },
    drop2: () => [784, 988, 1175].forEach((f, i) => osc('sine', f, f, 0.3, 0.17, { dl: i * 0.07 })),
    drop3: () => { [587, 784, 1175, 1568, 2349].forEach((f, i) => osc('sine', f, f, 0.9, 0.2, { dl: i * 0.08 })); osc('triangle', 98, 96, 1.1, 0.4); },
    level: () => [523, 659, 784, 1047, 1319].forEach((f, i) => osc('triangle', f, f, 0.45, 0.24, { dl: i * 0.07 })),
    ui: () => osc('sine', 900, 1100, 0.05, 0.12), no: () => osc('square', 170, 150, 0.1, 0.09), equip: () => { nz(2400, 900, 0.09, 0.4); osc('triangle', 420, 640, 0.1, 0.2); },
    forge: () => { osc('square', 1900, 1850, 0.25, 0.1); nz(4200, 2000, 0.1, 0.6); osc('sine', 2840, 2800, 0.6, 0.12); },
    boss: () => { osc('sawtooth', 75, 42, 1.3, 0.5); nz(300, 80, 1.2, 0.9, { type: 'lowpass' }); osc('sine', 330, 311, 1.6, 0.14); },
    die: () => { osc('sine', 300, 50, 1.3, 0.5); osc('triangle', 147, 73, 1.8, 0.3); }, down: () => { osc('sine', 500, 90, 0.8, 0.3); nz(900, 200, 0.8, 0.3); },
    warn: () => osc('sine', 440, 520, 0.09, 0.06),
  };
  const last = {};
  function play(n) {
    if (!ac || ac.state !== 'running' || !F[n]) return;
    const t = ac.currentTime; if (t - (last[n] || 0) < 0.045) return; last[n] = t; F[n]();
  }
  // ----- 曲：旋律は「音名:長さ(8分音符)」で書く -----
  const NM = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, Bb: 10, B: 11 };
  const mid = s => { const m = /^([A-G][b#]?)(\d)$/.exec(s); return m ? NM[m[1]] + 12 * (+m[2] + 1) : null; };
  const parse = s => { let p = 0; const r = []; for (const x of s.trim().split(/\s+/)) { const [n, l] = x.split(':'); r.push([p, mid(n), +l]); p += +l; } return { n: r, len: p }; };
  const SONG = {
    village: { bpm: 92, lead: 'koto', drum: 0, mel: 'D5:2 E5:1 G5:1 A5:3 G5:1 E5:2 D5:2 B4:4 A4:2 B4:1 D5:1 E5:3 D5:1 B4:2 A4:2 G4:4 G4:2 A4:1 B4:1 D5:3 E5:1 G5:2 E5:2 D5:4 B4:2 D5:1 B4:1 A4:3 G4:1 A4:2 B4:2 D5:4', bass: 'G2 D3 E2 B2 G2 D3 E2 D3' },
    well: { bpm: 84, lead: 'koto', drum: 1, mel: 'D5:3 Eb5:1 D5:2 Bb4:2 A4:6 D4:2 G4:2 A4:2 Bb4:3 A4:1 G4:4 Eb4:2 D4:2 A4:3 Bb4:1 D5:2 Eb5:2 G5:4 Eb5:2 D5:2 Bb4:2 A4:2 G4:2 Eb4:2 D4:6 A4:2', bass: 'D2 D2 G2 G2 D2 Eb2 G2 D2' },
    torii: { bpm: 108, lead: 'koto', drum: 2, mel: 'A4:1 Bb4:1 D5:2 Eb5:1 D5:1 Bb4:2 A4:2 D5:2 A4:4 G4:1 A4:1 Bb4:2 D5:1 Bb4:1 A4:2 G4:2 Eb4:2 D4:4 D5:1 Eb5:1 G5:2 A5:1 G5:1 Eb5:2 D5:2 Bb4:2 D5:4 A5:2 G5:1 Eb5:1 D5:2 Bb4:2 A4:2 Bb4:1 A4:1 D4:4', bass: 'D2 A2 G2 D2 D2 G2 Bb2 D2' },
    kama: { bpm: 116, lead: 'fue', drum: 2, mel: 'D5:4 Eb5:2 D5:2 A4:4 Bb4:2 A4:2 G4:3 A4:1 Bb4:2 D5:2 A4:8 D5:2 Eb5:2 G5:4 A5:3 G5:1 Eb5:2 D5:2 Bb4:2 D5:2 Eb5:2 Bb4:2 A4:8', bass: 'D2 D2 Eb2 D2 G2 G2 Bb2 A2' },
    boss: { bpm: 152, lead: 'both', drum: 3, mel: 'D5:2 D5:1 Eb5:1 D5:1 Bb4:1 A4:2 D5:2 D5:1 Eb5:1 G5:2 Eb5:2 A5:2 G5:1 Eb5:1 D5:1 Eb5:1 D5:1 Bb4:1 A4:4 Bb4:2 D5:2 G4:2 G4:1 A4:1 Bb4:1 A4:1 G4:2 Bb4:2 Bb4:1 D5:1 Eb5:2 D5:2 A5:2 Bb5:1 A5:1 G5:1 Eb5:1 D5:2 A4:2 D5:6', bass: 'D2 D2 Eb2 D2 G2 G2 A2 D2' },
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
