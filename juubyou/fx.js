'use strict';
// この作品だけのもの：音（柱時計・除夜の鐘・くじらの声・切符ばさみ・荷札・波）、とまる雪、結末の種類。sound.js のあと、engine.js のまえに読む
(() => {
  const $ = s => document.querySelector(s), base = { ...Snd };
  let ac, sfx, amb, noise, wet, vs = 0.7, now = 'none', nodes = [];
  // ---- 音 ----
  Snd.init = () => {
    base.init(); if (ac) { if (ac.state !== 'running' && !document.hidden) ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const c = ac.createDynamicsCompressor(); c.connect(ac.destination); [sfx, amb] = [ac.createGain(), ac.createGain()]; sfx.connect(c); amb.connect(c);
    const n = ac.sampleRate * 4; noise = ac.createBuffer(1, n, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    wet = ac.createDelay(1); wet.delayTime.value = 0.34; const fb = ac.createGain(), lp = ac.createBiquadFilter(); fb.gain.value = 0.46; lp.type = 'lowpass'; lp.frequency.value = 900; wet.connect(lp); lp.connect(fb); fb.connect(wet); lp.connect(sfx);
    level(); const a = now; now = 'none'; ambient(a);
  };
  const level = () => { if (ac) { sfx.gain.value = vs * 0.75; amb.gain.value = vs * 0.5; } };
  Snd.setVol = v => { base.setVol(v); vs = v.s; level(); };
  Snd.pause = p => { base.pause(p); if (ac) p ? ac.suspend() : ac.resume(); };
  function hiss(f0, f1, d, v, dl = 0, type = 'bandpass', out = sfx) { const t = ac.currentTime + dl, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = 1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.3, d * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 2); s.stop(t + d + 0.05); }
  // 鐘：割りきれない倍音を重ねる [倍率, 強さ, 長さ]
  function bell(f, parts, v, dl = 0) { const t = ac.currentTime + dl; hiss(f * 6, f * 2, 0.05, v * 0.8, dl, 'lowpass'); for (const [r, a, d] of parts) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * r; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * a, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(sfx); o.start(t); o.stop(t + d + 0.05); } }
  // くじら：低いところをゆっくり上下する。小さなスピーカーでも聞こえるように、上の音もまぜる
  function whale(v) { const t = ac.currentTime + 0.05, g = ac.createGain(), lp = ac.createBiquadFilter(), lf = ac.createOscillator(), lg = ac.createGain(); lp.type = 'lowpass'; lp.frequency.value = 760; lf.frequency.value = 4.2; lg.gain.value = 9; lf.connect(lg); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.7); g.gain.setValueAtTime(v, t + 2.2); g.gain.linearRampToValueAtTime(0.0001, t + 3.9); [[1, 'triangle', 0.8], [2, 'sine', 0.42], [3, 'sine', 0.2]].forEach(([r, w, a]) => { const o = ac.createOscillator(), k = ac.createGain(); o.type = w; k.gain.value = a; [[96, 0], [74, 1.1], [132, 2.3], [88, 3.8]].forEach(([f, d], i) => i ? o.frequency.exponentialRampToValueAtTime(f * r, t + d) : o.frequency.setValueAtTime(f * r, t)); lg.connect(o.detune); o.connect(k); k.connect(lp); o.start(t); o.stop(t + 4); }); lp.connect(g); g.connect(sfx); g.connect(wet); lf.start(t); lf.stop(t + 4); }
  const SE = {
    gong: () => [0.5, 0.42, 0.34].forEach((v, i) => bell(165, [[1, 1, 3.2], [2.02, 0.5, 2.2], [2.74, 0.28, 1.4], [3.95, 0.16, 0.9], [5.4, 0.08, 0.5]], v, i * 1.7)),
    temple: () => bell(98, [[1, 0.9, 7.5], [1.013, 0.6, 7.5], [2, 0.5, 5], [2.67, 0.34, 3.4], [4.1, 0.16, 1.8]], 0.5),
    whale: () => whale(0.42),
    punch: () => { hiss(3400, 2200, 0.03, 0.7); hiss(1500, 700, 0.05, 0.6, 0.02); bell(2480, [[1, 0.5, 0.09], [1.6, 0.3, 0.06]], 0.16, 0.01); hiss(2600, 1800, 0.03, 0.3, 0.14); },
    tagfly: () => { hiss(420, 2600, 1.5, 0.3); for (let i = 0; i < 36; i++) hiss(2400 + Math.random() * 2600, 3000 + Math.random() * 2600, 0.06, 0.1 + Math.random() * 0.16, i * 0.045 + Math.random() * 0.06); },
  };
  Snd.play = n => { if (!SE[n]) return base.play(n); if (ac && ac.state === 'running') SE[n](); };
  // 波と、くじらの低い音は、ここで鳴らしつづける
  function ambient(n) {
    if (n === now) return; now = n; if (!ac) return;
    nodes.forEach(x => { clearTimeout(x.tm); x.g.gain.cancelScheduledValues(ac.currentTime); x.g.gain.setTargetAtTime(0, ac.currentTime, 0.4); setTimeout(() => x.s.forEach(s => s.stop()), 2000); }); nodes = [];
    if (n === 'sea') {
      const g = ac.createGain(), x = { g, s: [] }; g.gain.value = 0; g.gain.setTargetAtTime(1, ac.currentTime, 0.6); g.connect(amb);
      const lay = (type, f, base) => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), k = ac.createGain(); s.buffer = noise; s.loop = true; q.type = type; q.frequency.value = f; k.gain.value = base; s.connect(q); q.connect(k); k.connect(g); s.start(0, Math.random() * 3); x.s.push(s); return k.gain; };
      const lo = lay('lowpass', 420, 0.3), hi = lay('highpass', 2300, 0.004);
      (function wave() { const t = ac.currentTime + 0.05, a = 0.7 + Math.random() * 0.5; if (ac.state === 'running') { lo.setTargetAtTime(0.75 * a, t, 0.9); lo.setTargetAtTime(0.28, t + 2.4, 1.3); hi.setTargetAtTime(0.055 * a, t + 1.5, 0.35); hi.setTargetAtTime(0.004, t + 2.6, 1.1); } x.tm = setTimeout(wave, 5600 + Math.random() * 2600); })(); nodes.push(x);
    } else if (n === 'hum') {
      const g = ac.createGain(), x = { g, s: [] }; g.gain.value = 0; g.gain.setTargetAtTime(0.4, ac.currentTime, 1); g.connect(amb);
      [[62, 0.8], [62.7, 0.5], [124, 0.35], [186, 0.14]].forEach(([f, v]) => { const o = ac.createOscillator(), k = ac.createGain(); o.frequency.value = f; k.gain.value = v; o.connect(k); k.connect(g); o.start(); x.s.push(o); }); nodes.push(x);
    }
  }
  Snd.amb = n => { const own = n === 'sea' || n === 'hum'; base.amb(own ? 'none' : n); ambient(own ? n : 'none'); };
  // ---- 雪：外の絵のときだけ降る。時刻が 23:59:5x のあいだは、宙でとまっている ----
  const cv = $('#snow'), g = cv.getContext('2d'), WIND = { bg_platform: 8, bg_platform2: 8, bg_bridge: 14, bg_beach0: 22, cg_tags: 0, cg_whale: 6, cg_train: 330, cg_ed8: 6, cg_ed12: 10 };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let F = [], W = 0, H = 0, wind = 0, frozen = false, shown = false, raf = 0, last = 0;
  function size() { const k = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * k; cv.height = H * k; g.setTransform(k, 0, 0, k, 0, 0); F = Array.from({ length: Math.round(Math.min(130, W * H / 7600)) }, () => ({ x: Math.random() * W, y: Math.random() * H, z: 0.35 + Math.random() * 0.65, p: Math.random() * 6.3 })); draw(); }
  function draw() { g.clearRect(0, 0, W, H); if (!shown) return; g.fillStyle = '#f4f0f6'; for (const f of F) { g.globalAlpha = 0.25 + f.z * 0.6; g.beginPath(); g.arc(f.x, f.y, f.z * 2.3, 0, 6.3); g.fill(); } }
  function tick(t) { raf = 0; const d = Math.min(0.05, (t - last) / 1000 || 0); last = t; for (const f of F) { f.y += (26 + f.z * 52) * d; f.x -= (wind * f.z + Math.sin(t / 1400 + f.p) * 9) * d; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } if (f.x < -4) f.x = W + 3; else if (f.x > W + 4) f.x = -3; } draw(); if (shown && !frozen && !document.hidden) raf = requestAnimationFrame(tick); }
  function look() {
    const b = $('#bg').lastElementChild, s = b ? b.dataset.s : ''; frozen = /23:59:5/.test($('#tm').textContent); shown = s in WIND; wind = WIND[s] || 0;
    document.body.classList.toggle('frozen', frozen); if (!W && shown) size(); draw(); if (shown && !frozen && !calm && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  const watch = (el, f) => new MutationObserver(f).observe(el, { childList: true, characterData: true, subtree: true });
  watch($('#bg'), look); watch($('#tm'), look); addEventListener('resize', () => W && size()); document.addEventListener('visibilitychange', look);
  // ---- 結末の種類：1 トゥルー　2〜9 ノーマル　10〜13 バッド ----
  watch($('#en'), () => { const m = /^結末 (\d+)$/.exec($('#en').textContent); if (!m) return; const n = +m[1]; $('#en').textContent = `結末 ${n}　${n === 1 ? 'トゥルーエンド' : n < 10 ? 'ノーマルエンド' : 'バッドエンド'}`; document.body.classList.toggle('badend', n > 9); document.body.classList.toggle('trueend', n === 1); });
})();
