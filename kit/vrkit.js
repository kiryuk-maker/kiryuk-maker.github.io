// VR ミニゲーム共通部品：レンダラー・VR 開始・両手・頭・音（立体音響つき）・BGM・演出・文字
import * as THREE from './vendor/three.module.js';
export { THREE };

export const V3 = THREE.Vector3;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const Q = new URLSearchParams(location.search);
export const BOT = Q.has('bot');
export const DEBUG = Q.has('debug');
export const FONT = 'system-ui, "Segoe UI", "Hiragino Sans", "Noto Sans JP", sans-serif';
export const COL = { c: 0x34dcff, a: 0xffa43a, r: 0xff4fd8, j: 0xffd23a, g: 0x5dff8a, w: 0xf4f6fb, bad: 0xff3b3b, v: 0x9b6bff };
export const CSS = { c: '#34dcff', a: '#ffa43a', r: '#ff4fd8', j: '#ffd23a', g: '#5dff8a', w: '#f4f6fb', bad: '#ff3b3b', v: '#9b6bff' };

export function canvasPlane(w, h, cw, ch) {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  return { cv, ctx: cv.getContext('2d'), tex, mesh };
}
export function outlined(ctx, text, x, y, fill, lw = 10) {
  ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(0,0,0,.85)';
  ctx.strokeText(text, x, y); ctx.fillStyle = fill; ctx.fillText(text, x, y);
}
// 中心が明るく外へ消える丸（光の玉の後光に使う）
let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(cv); glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}
export function glowSprite(color, size) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.setScalar(size); return s;
}
export const best = (key) => +(localStorage.getItem('vrmini.' + key) || 0);
export const setBest = (key, v) => localStorage.setItem('vrmini.' + key, String(v));

const PENTA = [0, 2, 4, 7, 9];
export const note = (i) => 2 ** ((PENTA[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12);

export function createKit(opt = {}) {
  const { bg = 0x05060c, fog = [8, 30], deskCam = [0, 1.6, 0], deskLook = [0, 1.5, -3], fov = 70 } = opt;
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  document.body.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  if (fog) scene.fog = new THREE.Fog(bg, fog[0], fog[1]);
  const camera = new THREE.PerspectiveCamera(fov, innerWidth / innerHeight, 0.03, 150);
  scene.add(camera);

  const K = {
    THREE, renderer, scene, camera,
    head: new V3(0, 1.6, 0), headQ: new THREE.Quaternion(), headFwd: new V3(0, 0, -1), flatFwd: new V3(0, 0, -1),
    xr: false, desk: false, bot: BOT, t: 0, dt: 0, keys: new Set(), mouse: new THREE.Vector2(0, -0.1),
    mouseDown: false, mouseRight: false, deskDepth: 0.55, deskPos: new V3(...deskCam), deskLook: new V3(...deskLook),
    deskDrive: null, anyTriggerDown: false, hands: [], forceDt: 0,
  };
  K.deskCamera = () => { camera.position.copy(K.deskPos); camera.lookAt(K.deskLook); };
  K.deskCamera();
  addEventListener('resize', () => {
    if (renderer.xr.isPresenting) return;
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
  });

  // ===== 入力（PC） =====
  addEventListener('pointermove', (e) => K.mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1));
  addEventListener('pointerdown', (e) => { if (!K.desk) return; K.audio(); if (e.button === 2) K.mouseRight = true; else K.mouseDown = true; });
  addEventListener('pointerup', (e) => { if (e.button === 2) K.mouseRight = false; else K.mouseDown = false; });
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => { K.keys.add(e.code); if (K.desk && e.code.startsWith('Arrow')) e.preventDefault(); });
  addEventListener('keyup', (e) => K.keys.delete(e.code));
  addEventListener('blur', () => { K.keys.clear(); K.mouseDown = K.mouseRight = false; });

  // ===== 両手 =====
  const tq = new THREE.Quaternion(), ts = new V3(), FWD = new V3(0, 0, -1);
  const raycaster = new THREE.Raycaster();
  K.mouseRay = () => { raycaster.setFromCamera(K.mouse, camera); return raycaster.ray; };
  function makeHand(i) {
    const h = {
      index: i, side: i === 0 ? 'left' : 'right',
      grip: renderer.xr.getControllerGrip(i), ray: renderer.xr.getController(i), root: new THREE.Group(),
      pos: new V3(), prev: new V3(), q: new THREE.Quaternion(), dir: new V3(0, 0, -1), rayPos: new V3(),
      vel: new V3(), speed: 0, hist: Array.from({ length: 8 }, () => ({ p: new V3(), t: -1 })), hi: 0,
      trigger: false, triggerDown: false, triggerUp: false, squeeze: false, squeezeDown: false, squeezeUp: false,
      active: false, source: null, fresh: true,
    };
    scene.add(h.grip, h.ray, h.root); h.root.visible = false;
    h.grip.addEventListener('connected', (e) => { h.source = e.data; h.side = e.data.handedness === 'left' ? 'left' : 'right'; h.fresh = true; K.onHandSide?.(h); });
    h.grip.addEventListener('disconnected', () => { h.source = null; });
    h.haptic = (v, ms) => { try { h.source?.gamepad?.hapticActuators?.[0]?.pulse?.(v, ms); } catch (_) { /* 未対応 */ } };
    return h;
  }
  K.hands = [makeHand(0), makeHand(1)];
  K.hand = (side) => K.hands.find((h) => h.side === side) || K.hands[side === 'left' ? 0 : 1];
  // PC：マウスで右手（Shift を押している間は左手）を動かす。左ボタンがトリガー
  function deskHand(h) {
    const mouseSide = K.keys.has('ShiftLeft') || K.keys.has('ShiftRight') ? 'left' : 'right';
    camera.updateMatrixWorld();
    if (h.side === mouseSide) {
      const r = K.mouseRay();
      h.pos.copy(r.origin).addScaledVector(r.direction, K.deskDepth);
      h.dir.copy(r.direction); h.rayPos.copy(h.pos);
      h.trigger = K.mouseDown;
    } else {
      h.pos.set(h.side === 'left' ? -0.22 : 0.22, -0.32, -0.42); camera.localToWorld(h.pos);
      h.dir.set(0, 0, -1).applyQuaternion(camera.quaternion); h.rayPos.copy(h.pos);
      h.trigger = false;
    }
    h.q.setFromUnitVectors(FWD, h.dir);
  }
  function updateHands(dt) {
    for (const h of K.hands) {
      const pt = h.trigger, ps = h.squeeze;
      h.prev.copy(h.pos);
      if (K.xr) {
        h.active = !!h.source;
        if (h.active) {
          h.grip.updateMatrixWorld(true); h.ray.updateMatrixWorld(true);
          h.grip.matrixWorld.decompose(h.pos, h.q, ts);
          h.ray.matrixWorld.decompose(h.rayPos, tq, ts);
          h.dir.set(0, 0, -1).applyQuaternion(tq);
          const gp = h.source.gamepad;
          h.trigger = !!gp && (gp.buttons[0]?.value || 0) > 0.5;
          h.squeeze = !!gp && (gp.buttons[1]?.value || 0) > 0.5;
        } else { h.trigger = h.squeeze = false; }
      } else if (K.desk) {
        h.active = true;
        if (!(K.deskDrive && K.deskDrive(h, dt))) deskHand(h);
        h.squeeze = false;
      } else { h.active = false; h.trigger = h.squeeze = false; }
      h.triggerDown = h.trigger && !pt; h.triggerUp = !h.trigger && pt;
      h.squeezeDown = h.squeeze && !ps; h.squeezeUp = !h.squeeze && ps;
      // 速度は直近 0.06 秒ぶんの移動から出す（投げる・殴る判定用）
      if (h.fresh || !h.active) { for (const e of h.hist) e.t = -1; h.prev.copy(h.pos); h.fresh = !h.active; }
      h.hi = (h.hi + 1) % h.hist.length; h.hist[h.hi].p.copy(h.pos); h.hist[h.hi].t = K.t;
      let old = null;
      for (let k = 1; k < h.hist.length; k++) {
        const e = h.hist[(h.hi - k + h.hist.length) % h.hist.length];
        if (e.t < 0) break;
        old = e; if (K.t - e.t >= 0.06) break;
      }
      if (old && K.t - old.t > 1e-4) h.vel.subVectors(h.pos, old.p).divideScalar(K.t - old.t); else h.vel.set(0, 0, 0);
      h.speed = h.vel.length();
      h.root.position.copy(h.pos); h.root.quaternion.copy(h.q); h.root.visible = h.active;
    }
    K.anyTriggerDown = K.hands.some((h) => h.active && (h.triggerDown || h.squeezeDown));
  }
  const hm = new THREE.Matrix4();
  function updateHead() {
    if (K.xr) { const xc = renderer.xr.getCamera(); xc.updateMatrixWorld(true); hm.copy(xc.matrixWorld); }
    else { camera.updateMatrixWorld(true); hm.copy(camera.matrixWorld); }
    hm.decompose(K.head, K.headQ, ts);
    K.headFwd.set(0, 0, -1).applyQuaternion(K.headQ);
    K.flatFwd.set(K.headFwd.x, 0, K.headFwd.z);
    if (K.flatFwd.lengthSq() < 1e-4) K.flatFwd.set(0, 0, -1); K.flatFwd.normalize();
  }
  K.frontOf = (dist, dy = 0, out = new V3()) => out.copy(K.head).addScaledVector(K.flatFwd, dist).setY(K.head.y + dy);

  // ===== 音 =====
  let ac = null, master = null, noiseBuf = null;
  K.audio = () => {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ac.createDynamicsCompressor(); master = ac.createGain(); master.gain.value = 0.9;
      master.connect(comp).connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  };
  K.ac = () => ac;
  K.tone = (f, dur = 0.12, type = 'sine', vol = 0.18, when = 0, slide = 0, dest = null) => {
    if (!ac) return;
    const t0 = ac.currentTime + Math.max(0, when);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(dest || master); o.start(t0); o.stop(t0 + dur + 0.03);
  };
  K.noise = (dur = 0.04, vol = 0.06, when = 0, hp = 6000, dest = null) => {
    if (!ac) return;
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t0 = ac.currentTime + Math.max(0, when);
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(dest || master); src.start(t0); src.stop(t0 + dur + 0.03);
  };
  // 立体音響：HRTF で頭の向きに合わせて左右・前後・上下が聞き分けられる
  K.panner = () => {
    if (!ac) return null;
    const p = new PannerNode(ac, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 1.2, rolloffFactor: 0.9 });
    p.connect(master); return p;
  };
  K.setPannerPos = (p, v) => { if (!p) return; p.positionX.value = v.x; p.positionY.value = v.y; p.positionZ.value = v.z; };
  const up = new V3();
  function updateListener() {
    if (!ac) return;
    const L = ac.listener;
    up.set(0, 1, 0).applyQuaternion(K.headQ);
    if (L.positionX) {
      L.positionX.value = K.head.x; L.positionY.value = K.head.y; L.positionZ.value = K.head.z;
      L.forwardX.value = K.headFwd.x; L.forwardY.value = K.headFwd.y; L.forwardZ.value = K.headFwd.z;
      L.upX.value = up.x; L.upY.value = up.y; L.upZ.value = up.z;
    } else {
      L.setPosition(K.head.x, K.head.y, K.head.z);
      L.setOrientation(K.headFwd.x, K.headFwd.y, K.headFwd.z, up.x, up.y, up.z);
    }
  }
  K.sfx = {
    pop: (i = 0, vol = 0.16) => { K.tone(523.25 * note(i), 0.16, 'triangle', vol); K.tone(1046.5 * note(i), 0.06, 'square', vol * 0.25); },
    coin: (n = 1) => { for (let i = 0; i < n; i++) { K.tone(1976, 0.06, 'square', 0.06, i * 0.07); K.tone(2637, 0.2, 'square', 0.06, i * 0.07 + 0.06); } },
    bad: () => { K.tone(220, 0.35, 'sawtooth', 0.14, 0, 0.4); K.noise(0.2, 0.12, 0, 400); },
    soft: () => K.tone(180, 0.08, 'sine', 0.12, 0, 0.7),
    whoosh: (vol = 0.08) => K.noise(0.25, vol, 0, 900),
    up: (m) => { K.tone(392 * note(m), 0.12, 'sawtooth', 0.08); K.tone(392 * note(m + 2), 0.2, 'sawtooth', 0.08, 0.08); },
    fever: () => { for (let i = 0; i < 10; i++) K.tone(330 * note(i), 0.14, 'sawtooth', 0.09, i * 0.05); K.noise(0.6, 0.1, 0.5, 1500); },
    fanfare: () => { [0, 4, 7, 12].forEach((s, i) => K.tone(392 * 2 ** (s / 12), 0.6, 'triangle', 0.14, i * 0.09)); },
    tick: () => K.tone(1200, 0.03, 'square', 0.04),
    over: () => { [12, 7, 4, 0].forEach((s, i) => K.tone(330 * 2 ** (s / 12), 0.5, 'triangle', 0.12, i * 0.14)); },
  };

  // ===== BGM（ゲーム時間で拍を刻み、少し先に音を予約する） =====
  const B = K.beat = { on: false, bpm: 120, level: 0, n: 0, next: 0, origin: 0, pulse: 0, fns: [] };
  const BASS = [0, 0, 7, 5, 0, 0, 10, 7];
  K.onBeat = (fn) => B.fns.push(fn);
  function updateBeat() {
    const quarter = 60 / B.bpm;
    if (!B.on) { B.next = K.t + 0.15; B.origin = B.next; B.n = 0; B.pulse = 0; return; }
    const step = quarter / 2;
    while (B.next < K.t + 0.1) {
      const when = B.next - K.t, i = B.n++, lv = B.level;
      if (ac && !K.forceDt) {
        if (i % 2 === 0) K.tone(110, 0.16, 'sine', 0.22, when, 0.35);
        if (lv >= 1) K.noise(0.03, i % 2 ? 0.045 : 0.02, when);
        if (lv >= 2) K.tone(55 * 2 ** (BASS[i % 8] / 12) * (lv >= 4 ? 2 : 1), step * 0.9, 'sawtooth', 0.045, when);
        if (lv >= 3 && i % 2 === 1) K.tone(440 * note((i * 3) % 9), 0.08, 'square', 0.025, when);
      }
      for (const f of B.fns) f(i, B.next, step);
      B.next += step;
    }
    const ph = ((K.t - B.origin) / quarter) % 1;
    B.pulse = ph < 0 ? 0 : (1 - ph) ** 3;
  }

  // ===== 演出：破片・衝撃波・得点の文字・煽り文字 =====
  const PN = 600;
  const partGeo = new THREE.OctahedronGeometry(0.028);
  const parts = new THREE.InstancedMesh(partGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), PN);
  parts.frustumCulled = false; parts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const pP = new Float32Array(PN * 3), pV = new Float32Array(PN * 3), pL = new Float32Array(PN), pM = new Float32Array(PN), pG = new Float32Array(PN), pS = new Float32Array(PN);
  const pc = new THREE.Color(), pm = new THREE.Matrix4(), pq = new THREE.Quaternion(), pv = new V3(), psc = new V3();
  for (let i = 0; i < PN; i++) { parts.setMatrixAt(i, pm.makeScale(0, 0, 0)); parts.setColorAt(i, pc.set(0xffffff)); }
  scene.add(parts);
  let pi = 0;
  function spawnPart(p, color, spd, life, grav, size) {
    const i = pi = (pi + 1) % PN;
    const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u), s = spd * (0.4 + Math.random() * 0.8);
    pP[i * 3] = p.x; pP[i * 3 + 1] = p.y; pP[i * 3 + 2] = p.z;
    pV[i * 3] = r * Math.cos(th) * s; pV[i * 3 + 1] = u * s + spd * 0.3; pV[i * 3 + 2] = r * Math.sin(th) * s;
    pL[i] = pM[i] = life * (0.6 + Math.random() * 0.6); pG[i] = grav; pS[i] = size;
    parts.setColorAt(i, typeof color === 'number' ? pc.setHex(color) : color);
  }
  K.burst = (p, color, n = 24, spd = 2.6, life = 0.8, size = 1) => { for (let k = 0; k < n; k++) spawnPart(p, color, spd, life, 3.5, size); parts.instanceColor.needsUpdate = true; };
  K.confetti = (p, n = 80) => { for (let k = 0; k < n; k++) spawnPart(p, pc.setHSL(Math.random(), 1, 0.6), 3.2, 1.8, 1.6, 1.3); parts.instanceColor.needsUpdate = true; };
  function updateParts(dt) {
    for (let i = 0; i < PN; i++) {
      if (pL[i] <= 0) continue;
      pL[i] -= dt;
      if (pL[i] <= 0) { parts.setMatrixAt(i, pm.makeScale(0, 0, 0)); continue; }
      pV[i * 3 + 1] -= pG[i] * dt;
      const drag = 1 - dt * 1.2;
      pV[i * 3] *= drag; pV[i * 3 + 1] *= drag; pV[i * 3 + 2] *= drag;
      pP[i * 3] += pV[i * 3] * dt; pP[i * 3 + 1] += pV[i * 3 + 1] * dt; pP[i * 3 + 2] += pV[i * 3 + 2] * dt;
      const k = pL[i] / pM[i];
      pq.setFromAxisAngle(pv.set(1, 1, 0).normalize(), (1 - k) * 12 + i);
      parts.setMatrixAt(i, pm.compose(pv.set(pP[i * 3], pP[i * 3 + 1], pP[i * 3 + 2]), pq, psc.setScalar(pS[i] * Math.min(1, k * 1.6))));
    }
    parts.instanceMatrix.needsUpdate = true;
  }

  const rings = [];
  const ringGeo = new THREE.RingGeometry(0.86, 1, 48);
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    m.visible = false; scene.add(m); rings.push({ m, t: 0, dur: 0.45, r: 1 });
  }
  let ri = 0;
  const rv = new V3();
  K.ring = (p, color, normal = null, r = 0.8, dur = 0.45) => {
    const R = rings[ri = (ri + 1) % rings.length];
    R.m.position.copy(p); R.m.material.color.setHex(color); R.t = 0; R.dur = dur; R.r = r; R.m.visible = true;
    if (normal) R.m.lookAt(rv.copy(p).add(normal)); else R.m.lookAt(K.head);
  };
  function updateRings(dt) {
    for (const R of rings) {
      if (!R.m.visible) continue;
      R.t += dt; const k = R.t / R.dur;
      if (k >= 1) { R.m.visible = false; continue; }
      R.m.scale.setScalar(0.05 + R.r * (1 - (1 - k) ** 3)); R.m.material.opacity = (1 - k) * 0.9;
    }
  }

  const pops = [];
  for (let i = 0; i < 14; i++) {
    const p = canvasPlane(1, 0.25, 512, 128); p.mesh.visible = false; p.mesh.renderOrder = 8; scene.add(p.mesh);
    pops.push({ ...p, life: 0 });
  }
  let poi = 0;
  K.popText = (pos, text, color = '#ffffff', scale = 1) => {
    const p = pops[poi = (poi + 1) % pops.length], { ctx, cv } = p;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.font = `italic 900 92px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    outlined(ctx, text, 256, 66, color, 14);
    p.tex.needsUpdate = true; p.mesh.position.copy(pos); p.mesh.scale.setScalar(0.4 * scale); p.base = scale; p.life = 1; p.mesh.visible = true;
  };
  function updatePops(dt) {
    for (const p of pops) {
      if (!p.mesh.visible) continue;
      p.life -= dt;
      if (p.life <= 0) { p.mesh.visible = false; continue; }
      p.mesh.position.y += dt * 0.45; p.mesh.lookAt(K.head);
      p.mesh.material.opacity = Math.min(1, p.life * 2.5);
      p.mesh.scale.setScalar(Math.min(p.base, p.mesh.scale.x + dt * 6 * p.base));
    }
  }

  const hypeP = canvasPlane(3.0, 0.9, 1024, 307);
  hypeP.mesh.visible = false; hypeP.mesh.renderOrder = 9; scene.add(hypeP.mesh);
  let hypeT = 0, hypeDur = 1;
  K.hype = (text, color, sub = '', dur = 1.1, dist = 3.4, at = null) => {
    const { ctx, cv } = hypeP;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let size = sub ? 150 : 170; ctx.font = `italic 900 ${size}px ${FONT}`;
    while (ctx.measureText(text).width > 980 && size > 60) { size -= 10; ctx.font = `italic 900 ${size}px ${FONT}`; }
    const grad = ctx.createLinearGradient(0, 40, 0, 240);
    grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.55, color); grad.addColorStop(1, color);
    outlined(ctx, text, 512, sub ? 120 : 150, grad, 18);
    if (sub) { ctx.font = `800 64px ${FONT}`; outlined(ctx, sub, 512, 252, '#ffffff', 10); }
    hypeP.tex.needsUpdate = true; hypeP.mesh.visible = true; hypeT = hypeDur = dur;
    if (at) hypeP.mesh.position.copy(at); else K.frontOf(dist, 0.75, hypeP.mesh.position);
    hypeP.mesh.lookAt(K.head);
  };
  function updateHype(dt) {
    if (hypeT <= 0) return;
    hypeT -= dt;
    const age = hypeDur - hypeT;
    const s = age < 0.12 ? 0.4 + (age / 0.12) * 0.85 : age < 0.22 ? 1.25 - (age - 0.12) * 2.5 : 1;
    hypeP.mesh.scale.setScalar(s);
    hypeP.mesh.material.opacity = Math.min(1, hypeT * 3);
    if (hypeT <= 0) hypeP.mesh.visible = false;
  }

  // 説明・結果の看板（頭の正面 2.4m に置く。頭には固定しない）
  const board = canvasPlane(2.2, 1.24, 1024, 576);
  board.mesh.visible = false; board.mesh.renderOrder = 10; scene.add(board.mesh);
  K.showBoard = (title, lines = [], color = '#ffffff', dist = 2.4) => {
    const { ctx, cv } = board;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = 'rgba(6,8,18,.82)'; ctx.beginPath(); ctx.roundRect(8, 8, cv.width - 16, cv.height - 16, 36); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = color; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let size = 104; ctx.font = `italic 900 ${size}px ${FONT}`;
    while (ctx.measureText(title).width > 940 && size > 50) { size -= 6; ctx.font = `italic 900 ${size}px ${FONT}`; }
    outlined(ctx, title, 512, 108, color, 12);
    let y = 210;
    for (const l of lines) {
      const L = typeof l === 'string' ? { t: l } : l;
      const sz = L.size || 46; ctx.font = `${L.w || 700} ${sz}px ${FONT}`;
      ctx.fillStyle = L.color || '#e8ecf5'; ctx.fillText(L.t, 512, y); y += sz * 1.35;
    }
    board.tex.needsUpdate = true; board.mesh.visible = true;
    K.frontOf(dist, -0.05, board.mesh.position); board.mesh.lookAt(K.head.x, board.mesh.position.y, K.head.z);
  };
  K.hideBoard = () => { board.mesh.visible = false; };
  K.board = board;

  // 得点板（看板とは別に、ゲームが置き場所を決める）
  K.makeHud = (w = 2.6, h = 0.5) => {
    const p = canvasPlane(w, h, 1024, Math.round(1024 * h / w));
    scene.add(p.mesh);
    p.draw = (cols, gauge = null) => {
      const { ctx, cv } = p, W = cv.width, H = cv.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(6,8,18,.6)'; ctx.beginPath(); ctx.roundRect(4, 4, W - 8, H - 8, 24); ctx.fill();
      const cw = W / cols.length, gh = gauge ? 26 : 0;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      cols.forEach((c, i) => {
        const x = cw * (i + 0.5);
        ctx.font = `700 ${Math.round(H * 0.16)}px ${FONT}`; ctx.fillStyle = '#9aa3b8'; ctx.fillText(c.label, x, H * 0.24);
        let sz = Math.round(H * 0.4); ctx.font = `900 ${sz}px ${FONT}`;
        while (ctx.measureText(c.value).width > cw - 20 && sz > 20) { sz -= 4; ctx.font = `900 ${sz}px ${FONT}`; }
        ctx.fillStyle = c.color || '#ffffff'; ctx.fillText(c.value, x, H * 0.58 - gh * 0.3);
      });
      if (gauge) {
        const gx = 40, gy = H - gh - 18, gw = W - 80;
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(gx, gy, gw, gh);
        ctx.fillStyle = gauge.color; ctx.fillRect(gx, gy, gw * clamp(gauge.value, 0, 1), gh);
        if (gauge.label) { ctx.font = `800 20px ${FONT}`; ctx.fillStyle = '#ffffff'; ctx.fillText(gauge.label, W / 2, gy + gh / 2 + 1); }
      }
      p.tex.needsUpdate = true;
    };
    return p;
  };

  // 床のグリッドと星
  K.gridFloor = (size = 40, color = 0x1c2a52, div = 40) => {
    const g = new THREE.GridHelper(size, div, color, color); g.material.transparent = true; g.material.opacity = 0.8;
    scene.add(g); return g;
  };
  K.stars = (n = 600, r = 60, color = 0xbfd0ff) => {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 1.6 - 0.6, th = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      pos[i * 3] = s * Math.cos(th) * r; pos[i * 3 + 1] = u * r; pos[i * 3 + 2] = s * Math.sin(th) * r;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size: 0.18, fog: false, sizeAttenuation: true }));
    scene.add(pts); return pts;
  };

  // ===== 画面の開始ボタン =====
  K.bindOverlay = ({ vrNote, onStart, onEnd }) => {
    const overlay = document.getElementById('overlay'), vrBtn = document.getElementById('vr');
    document.getElementById('pc').addEventListener('click', () => { K.audio(); K.desk = true; overlay.classList.add('hidden'); onStart('pc'); });
    if (navigator.xr) {
      navigator.xr.isSessionSupported('immersive-vr').then((ok) => {
        if (ok) { vrBtn.disabled = false; if (vrNote) document.getElementById('vrnote').textContent = vrNote; }
      }).catch(() => {});
    }
    vrBtn.addEventListener('click', async () => {
      K.audio();
      try {
        const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] });
        await renderer.xr.setSession(session);
        overlay.classList.add('hidden'); K.desk = false;
        setTimeout(() => onStart('vr'), 300);
        session.addEventListener('end', () => { overlay.classList.remove('hidden'); K.deskCamera(); onEnd?.(); });
      } catch (e) { alert('VR を開始できませんでした: ' + e.message); }
    });
    if (BOT) { K.desk = true; overlay.classList.add('hidden'); setTimeout(() => onStart('bot'), 50); }
  };

  // ===== ループ =====
  const clock = new THREE.Clock();
  let update = () => {};
  function frame() {
    const dt = K.forceDt || Math.min(clock.getDelta(), 1 / 30);
    K.dt = dt; K.t += dt; K.xr = renderer.xr.isPresenting;
    updateHead(); updateHands(dt);
    update(dt, K.t);
    updateBeat(); updateListener();
    updateParts(dt); updateRings(dt); updatePops(dt); updateHype(dt);
    if (!K.forceDt) renderer.render(scene, camera);
  }
  K.start = (fn) => { update = fn; renderer.setAnimationLoop(frame); };
  // デバッグ：固定 1/60 秒で早送り（描画しない）
  K.run = (sec) => { K.forceDt = 1 / 60; for (let i = 0; i < sec * 60; i++) frame(); K.forceDt = 0; clock.getDelta(); renderer.render(scene, camera); };
  return K;
}
