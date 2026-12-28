'use strict';
// 音はすべて計算で作る。曲は短い和音の進行と旋律（音名:8分音符の長さ、R は休み）
const Snd = (() => {
  let ac, sfx, mus, ambG, rev, noise, vol = { m: 0.5, s: 0.7 }, cur = null, want = 'none', amb = 'none', ambNodes = [], timer, nextT = 0, step = 0, bus = null;
  const NM = { C: 0, 'C#': 1, D: 2, Eb: 3, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, Bb: 10, B: 11 };
  const mid = s => { const m = /^([A-G][b#]?)(\d)$/.exec(s); return m ? NM[m[1]] + 12 * (+m[2] + 1) : null; };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const parse = s => { let p = 0; const n = []; for (const x of s.trim().split(/\s+/)) { const [a, l] = x.split(':'); n.push([p, mid(a), +l]); p += +l; } return { n, len: p }; };
  // 曲は config.js の GAME.songs。ch：1小節（8分 bar 個）ごとの和音  st：arp/stab/low/waltz  inst：ep（電気ピアノ）/reed（鍵盤ハーモニカ）/pluck
  const SONG = window.GAME.songs;
  for (const k in SONG) { const s = SONG[k]; s.m = parse(s.mel); s.c = s.ch.split(' ').map(c => c.match(/[A-G][b#]?\d/g).map(mid)); s.bar = s.bar || 8; s.sw = s.sw || 0; s.len = s.c.length * s.bar; }
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
    sfx = ac.createGain(); mus = ac.createGain(); ambG = ac.createGain(); [sfx, mus, ambG].forEach(g => g.connect(comp));
    const sr = ac.sampleRate; noise = ac.createBuffer(1, sr * 2, sr); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = ac.createBuffer(2, sr * 1.6, sr); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
    rev = ac.createConvolver(); rev.buffer = ir; const rg = ac.createGain(); rg.gain.value = 0.2; rev.connect(rg); rg.connect(mus);
    setVol(vol); timer = setInterval(tick, 80); const w = want, a = amb; want = 'none'; amb = 'none'; bgm(w); ambient(a);
  }
  function setVol(v) { vol = { m: v.m, s: v.s }; if (ac) { mus.gain.value = vol.m * 0.8; sfx.gain.value = vol.s * 0.7; ambG.gain.value = vol.s * 0.35; } }
  // 電気ピアノ風：正弦波を別の正弦波で軽く揺らす
  function ep(m, t, d, v, out) {
    const f = hz(m), c = ac.createOscillator(), o = ac.createOscillator(), og = ac.createGain(), g = ac.createGain();
    c.frequency.value = f; o.frequency.value = f * 2; og.gain.setValueAtTime(f * 1.1 * v * 5, t); og.gain.exponentialRampToValueAtTime(f * 0.02 + 0.01, t + 0.35);
    o.connect(og); og.connect(c.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.7);
    c.connect(g); g.connect(out); c.start(t); o.start(t); c.stop(t + d + 0.8); o.stop(t + d + 0.8);
  }
  // 鍵盤ハーモニカ風：のこぎり波を丸めて、息の揺れをつける
  function reed(m, t, d, v, out) { const g = ac.createGain(), f = ac.createBiquadFilter(), lfo = ac.createOscillator(), lg = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 1700; lfo.frequency.value = 5; lg.gain.value = 5; lfo.connect(lg); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.42, t + 0.05); g.gain.setValueAtTime(v * 0.38, t + Math.max(0.06, d - 0.05)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.08); [['sawtooth', -4], ['square', 5]].forEach(([w, c]) => { const o = ac.createOscillator(); o.type = w; o.frequency.value = hz(m); o.detune.value = c; lg.connect(o.detune); o.connect(f); o.start(t); o.stop(t + d + 0.1); }); f.connect(g); g.connect(out); lfo.start(t); lfo.stop(t + d + 0.1); }
  function pluck(m, t, d, v, out) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.5); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.8, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.5); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.55); }
  function bass(m, t, d, v, out) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = hz(m); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05); }
  function brush(t, v, out) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = 5200; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + 0.12); }
  function tick() {
    if (!cur || ac.state !== 'running') return;
    const S = SONG[cur], e = 30 / S.bpm; if (nextT < ac.currentTime - 0.5) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.3) {
      const i = step % S.len, b = i % S.bar, c = S.c[(i / S.bar) | 0], lead = S.inst === 'reed' ? reed : S.inst === 'pluck' ? pluck : ep, t = nextT + (i % 2 ? e * S.sw : 0) + Math.random() * 0.006, round = (step / S.len) | 0;
      if (b === 0) bass(c[0] - 12, t, e * 5, 0.22, bus); if (b === 5 && S.st !== 'low') bass(c[0] - 12, t, e * 2.4, 0.13, bus);
      if (S.st === 'arp' && b !== 5) ep(c[[0, 2, 1, 3, 2, 0, 3, 1][b]], t, e * 2, 0.055, bus);
      if (S.st === 'stab') { if (b === 0 || b === 3 || b === 6) c.slice(1).forEach(m => ep(m, t, e * 0.7, 0.045, bus)); if (b % 2 === 0) brush(t, b % 4 === 2 ? 0.05 : 0.02, bus); }
      if (S.st === 'waltz' && (b === 2 || b === 4)) c.slice(1).forEach(m => ep(m, t, e * 1.1, 0.04, bus));
      if (S.st === 'low' && (b === 0 || b === 4)) c.slice(b ? 2 : 1).forEach(m => ep(m, t, e * 4, 0.04, bus));
      if (round % 3 !== 2 || S.st === 'low') for (const [p, m, l] of S.m.n) if (p === i && m) lead(m, t, l * e * 0.9, 0.11 + Math.random() * 0.02, bus);
      nextT += e; step++;
    }
  }
  function bgm(n) {
    if (n === want) return; want = n; if (!ac) return;
    if (bus) { const o = bus; o.gain.setTargetAtTime(0, ac.currentTime, 0.35); setTimeout(() => o.disconnect(), 2500); bus = null; }
    cur = SONG[n] ? n : null; if (cur) { bus = ac.createGain(); bus.connect(mus); bus.connect(rev); step = 0; nextT = ac.currentTime + 0.5; }
  }
  function ambient(n) {
    if (n === amb) return; amb = n; if (!ac) return;
    ambNodes.forEach(x => { try { clearInterval(x.iv); x.g.gain.setTargetAtTime(0, ac.currentTime, 0.3); setTimeout(() => x.s && x.s.stop(), 1500); } catch (e) {} }); ambNodes = [];
    if (n === 'none') return;
    const g = ac.createGain(); g.connect(ambG);
    if (n === 'clock') { g.gain.value = 1; ambNodes.push({ g, iv: setInterval(() => ac.state === 'running' && nz(2600, 2200, 0.025, 0.25, 0, 'bandpass', g), 1000) }); return; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; s.loop = true; const A = { water: ['bandpass', 1500, 0.5, 0.3], rain: ['bandpass', 1100, 0.3, 0.3], rainin: ['lowpass', 520, 0.3, 0.3], river: ['lowpass', 380, 0.4, 0.9], train: ['lowpass', 170, 0.6, 0.8], proj: ['bandpass', 900, 0.4, 0.07], crowd: ['bandpass', 520, 0.9, 0.22], hiss: ['highpass', 4800, 0.4, 0.03] }[n] || ['bandpass', 420, 0.7, 0.12]; f.type = A[0]; f.frequency.value = A[1]; f.Q.value = A[2];
    if (n === 'train') ambNodes.push({ g, iv: setInterval(() => { if (ac.state === 'running') [0, 0.16].forEach(d => nz(260, 110, 0.09, 0.9, d, 'lowpass', g)); }, 1300) });
    if (n === 'proj') ambNodes.push({ g, iv: setInterval(() => ac.state === 'running' && nz(1500, 900, 0.018, 0.5, 0, 'bandpass', g), 84) });
    g.gain.value = 0; g.gain.setTargetAtTime(A[3], ac.currentTime, 0.4); s.connect(f); f.connect(g); s.start(); ambNodes.push({ g, s });
  }
  function nz(f0, f1, d, v, dl = 0, type = 'bandpass', out = sfx) { const t = ac.currentTime + dl, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = 1.1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + 0.03); }
  function tone(f, d, v, dl = 0, type = 'sine', f1 = f) { const t = ac.currentTime + dl, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(sfx); o.start(t); o.stop(t + d + 0.03); }
  const coin = (dl, v = 1) => { const k = 0.96 + Math.random() * 0.08; [4180, 6230, 9100].forEach((f, i) => tone(f * k, 0.16 - i * 0.04, 0.07 * v / (i + 1), dl)); nz(6000, 4000, 0.02, 0.15 * v, dl); };
  const F = {
    ui: () => nz(1800, 1200, 0.03, 0.3), pick: () => { nz(2400, 900, 0.07, 0.35); tone(300, 0.05, 0.1); },
    ring: () => [0, 1.6].forEach(d => { for (let i = 0; i < 14; i++) tone(i % 2 ? 1050 : 880, 0.05, 0.16, d + i * 0.055, 'square'); }),
    hook: () => { nz(1400, 500, 0.05, 0.7); tone(180, 0.06, 0.3, 0.02); }, busy: () => [0, 0.6, 1.2].forEach(d => tone(420, 0.3, 0.18, d)),
    jingle: () => [[784, 0], [1047, 0.16], [1319, 0.32], [1175, 0.52]].forEach(([f, d]) => tone(f, 0.7, 0.16, d)),
    chime: () => [[659, 0], [523, 0.45], [587, 0.9], [392, 1.35]].forEach(([f, d]) => tone(f, 0.9, 0.16, d)),
    depart: () => [0, 0.22, 0.44, 0.66].forEach((d, i) => tone([988, 1175, 988, 1175][i], 0.24, 0.12, d, 'triangle')),
    lid: () => { tone(1900, 0.25, 0.14); tone(2850, 0.18, 0.08); nz(3000, 1800, 0.05, 0.3); },
    crunch: () => [0, 0.09, 0.15].forEach(d => nz(2600, 1200, 0.05, 0.5, d)),
    rattle: () => [0, 0.11, 0.24, 0.31].forEach(d => nz(1300, 500, 0.06, 0.6, d)),
    collapse: () => { tone(70, 2.4, 0.9, 0, 'sine', 28); nz(300, 60, 2.6, 1, 0, 'lowpass'); [0.2, 0.7, 1.1].forEach(d => { tone(190, 1.1, 0.14, d, 'sawtooth', 120); nz(900, 200, 0.5, 0.6, d); }); },
    reel: () => { for (let i = 0; i < 12; i++) nz(1700, 900, 0.03, 0.35, i * (0.09 - i * 0.004)); nz(400, 900, 0.7, 0.25); },
    flap: () => { for (let i = 0; i < 9; i++) nz(2300, 700, 0.045, 0.5, i * 0.13); },
    cue: () => { tone(1568, 0.5, 0.12); tone(2350, 0.25, 0.05); },
    clap: () => { for (let i = 0; i < 46; i++) nz(1500 + Math.random() * 900, 800, 0.03, 0.12 + Math.random() * 0.2, Math.random() * 1.9); },
    whistle: () => { [[466, 0], [554, 3], [698, -4]].forEach(([f, c]) => { tone(f * 0.97, 0.12, 0.02, 0, 'triangle', f); tone(f, 1.7, 0.13, 0.08, 'triangle', f * 0.985 + c * 0.1); }); nz(1800, 1500, 1.6, 0.1); },
    off: () => { nz(1200, 200, 0.12, 0.8, 0, 'lowpass'); tone(240, 0.6, 0.2, 0, 'sine', 40); },
    coin: () => [0, 0.09, 0.17, 0.3].forEach(d => coin(d)),
    roll: () => { tone(150, 0.16, 0.7, 0, 'sine', 70); nz(500, 200, 0.12, 0.7, 0, 'lowpass'); [0.02, 0.05, 0.09].forEach(d => coin(d, 0.7)); },
    chair: () => { nz(900, 500, 0.22, 0.4); nz(600, 250, 0.16, 0.6, 0.3, 'lowpass'); },
    door: () => { nz(500, 900, 0.32, 0.35); nz(700, 200, 0.09, 0.9, 0.32, 'lowpass'); },
    step: () => [0, 0.36, 0.72, 1.08].forEach((d, i) => { nz(420, 160, 0.07, 0.6, d, 'lowpass'); nz(1800, 1400, 0.03, i % 2 ? 0.05 : 0.08, d); }),
    paper: () => [0, 0.08, 0.2].forEach(d => nz(3800, 5200, 0.07, 0.18, d)),
    clang: () => { [212, 547, 803, 1330].forEach((f, i) => tone(f, 0.9 / (i + 1), 0.16)); nz(900, 300, 0.12, 0.8); nz(1500, 700, 0.4, 0.25, 0.1); },
    clock: () => [0, 1, 2].forEach(d => nz(2600, 2200, 0.025, 0.3, d)),
    stamp: () => { nz(420, 120, 0.1, 1, 0, 'lowpass'); tone(110, 0.1, 0.5, 0, 'sine', 60); },
  };
  return { init, setVol, bgm, amb: ambient, play: n => { if (ac && ac.state === 'running' && F[n]) F[n](); }, pause: p => { if (ac) p ? ac.suspend() : ac.resume(); } };
})();
