import { hdStorage } from '../kit/hd-storage.js';
// 湯けむり出前ダッシュ：せいろを積んで温泉街を走り、待っている客に届ける
import * as THREE from '../kit/vendor/three.module.js';
import { loadHumans, makeHuman } from '../kit/human.js?v=20261227h';
import { makeAudio } from '../kit/audio.js?v=20261227h';
import { makeMusic, build as buildMusic } from './music.js?v=20261227h';
import { U, bend, BEND, worldMat, loadBin, loadTex, glowMesh, skyMesh, setTime, chTint } from './world.js?v=20261227h';

const $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search), BOT = Q.has('bot'), DEBUG = Q.has('debug'), rnd = (a = 1, b = 0) => b + (a - b) * Math.random(), pick = (a) => a[Math.floor(Math.random() * a.length)], clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, V3 = THREE.Vector3, sm = (t) => t * t * (3 - 2 * t);
const touch = matchMedia('(pointer: coarse)').matches || innerWidth < 600; document.body.classList.toggle('touch', touch);
const lowQuality = Q.get('quality') === 'low';
const loadWorldBin = n => lowQuality ? loadBin(n,new URL('./data/base/'+n+'.bin',import.meta.url).href) : loadBin(n);

const store = { get: (k, d) => { try { return hdStorage.getItem(k) ?? d; } catch { return d; } }, set: (k, v) => { try { hdStorage.setItem(k, v); } catch { /* 保存できない設定でも遊べる */ } } };
const R = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: DEBUG }); R.toneMapping = THREE.NoToneMapping;
let PR = Math.min(devicePixelRatio || 1, touch ? 1.75 : 2), low = lowQuality; const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.1, 400), sky = skyMesh(); S.add(sky);
const A = makeAudio({ music: 'onsen', amb: ['wind', 'crowd'], reverb: [1.2, 0.14], seed: 11 }); let mute = store.get('vrmini.demae.mute', '0') === '1';
const LX = 2.2, NEAR = 14, SK = 1.2, SH = 0.103, LIM = 0.52; // 車線の幅・手前に残す長さ・せいろの大きさと段の高さ・こぼれる傾き

// ===== 街：区画をつないで流す =====
const M = {}, chunks = [], ORDER = { s: ['s1', 's2', 's3', 'ry'], x: ['br', 'tr'] }; let chunkEnd = 0, seq = 0, lastC = '';
const water = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `varying vec3 w;${BEND}void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*bendV(p);}`, fragmentShader: `varying vec3 w;uniform vec3 uTop,uMid,uFog,uLamp,uGlow;uniform float uT,uExp,uFar;uniform vec2 uScroll;float h(vec2 p){p=fract(p*vec2(123.3,456.2));p+=dot(p,p+45.3);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 q=vec2(w.x*.5+uT*.5,(w.z-uT*0.)*1.1);float a=n(q+n(q*1.7+uT*.3)*1.2);float b=sin(w.x*6.5+w.z*.65+uT*1.3+n(q*.65)*4.0),k=sin(w.z*5.4-w.x*.72-uT*.95+n(q*.85+3.)*3.2);float rip=.6*b+.4*k;vec3 c=mix(uTop*.95,uMid,.34+.39*a);c+=(uFog*.45+uGlow*.35)*smoothstep(.75,.96,rip)*(.35+.65*a);c+=uLamp*.18*smoothstep(.68,.92,n(vec2(w.x*.78+n(q*.7)*.2,w.z*.22)))*(.62+.38*rip);float d=max(0.,-w.z),f=smoothstep(uFar*.18,uFar,d);c=mix(c,uFog,f*f);c*=uExp;c=c*(1.+c*.16)/(1.+c*.62)*1.14;gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
const wgeo = new THREE.PlaneGeometry(110, 21, 8, 6).rotateX(-Math.PI / 2).translate(0, -1.5, -15);
function addChunk(n) {
  const c = new THREE.Group(), m = new THREE.Mesh(M[n].geos[0], worldMat()); m.frustumCulled = false; c.add(m); const g = glowMesh(M[n].meta.glow); g.frustumCulled = false; g.renderOrder = 4; c.add(g); if (n === 'br') { const w = new THREE.Mesh(wgeo, water); w.frustumCulled = false; c.add(w); }
  c.s0 = chunkEnd; c.n = n; chunkEnd += M[n].meta.len; S.add(c); chunks.push(c); lastC = n; seq++;
}
function flowChunks() {
  while (chunkEnd < G.dist + U.uFar.value + 6) { const x = seq % 6 === 4; let n = x ? ORDER.x[Math.floor(seq / 6) % 2] : null; if (!n) { const L = ORDER.s.filter((k) => k !== lastC); n = seq < 3 ? ['s1', 's2', 'ry'][seq] : pick(L); } addChunk(M[n] ? n : 's1'); }
  for (let i = chunks.length - 1; i >= 0; i--) { const c = chunks[i]; if (c.s0 + 30 < G.dist - NEAR) { S.remove(c); c.children[1].geometry.dispose(); chunks.splice(i, 1); } else c.position.z = G.dist - c.s0; }
}

// ===== 小さな光・紙吹雪・土けむり =====
const PN = 420, pA = new Float32Array(PN * 4), pC = new Float32Array(PN * 4), parts = Array.from({ length: PN }, () => ({ t: 0 })); let pi = 0;
const pg = new THREE.InstancedBufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); pg.setIndex([0, 1, 2, 0, 2, 3]); pg.instanceCount = PN; const iA = new THREE.InstancedBufferAttribute(pA, 4), iC = new THREE.InstancedBufferAttribute(pC, 4); iA.setUsage(THREE.DynamicDrawUsage); iC.setUsage(THREE.DynamicDrawUsage); pg.setAttribute('iA', iA); pg.setAttribute('iC', iC);
const pm = new THREE.Mesh(pg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `attribute vec4 iA,iC;varying vec2 q;varying vec4 c;${BEND}void main(){q=position.xy;c=iC;vec4 w=viewMatrix*bendV(vec4(iA.xyz,1.));w.xy+=q*iA.w;gl_Position=projectionMatrix*w;}`, fragmentShader: 'varying vec2 q;varying vec4 c;void main(){float r=length(q);if(r>1.)discard;float k=c.a<0.?1.-r*r:pow(1.-r,1.6);gl_FragColor=c.a<0.?vec4(c.rgb*-c.a*k,-c.a*k):vec4(c.rgb*k*c.a,0.);}' })); pm.frustumCulled = false; pm.renderOrder = 8; S.add(pm);
function spark(p, n, col, { v = 4, up = 3, size = 0.09, life = 0.6, g = -9, solid = false, spread = 0.1, vz = 0 } = {}) { const c = new THREE.Color(col); for (let i = 0; i < n; i++) { const q = parts[pi = (pi + 1) % PN], a = rnd(6.283), e = rnd(); Object.assign(q, { x: p.x + rnd(spread, -spread), y: p.y + rnd(spread, -spread), z: p.z + rnd(spread, -spread), vx: Math.cos(a) * v * e, vy: up * rnd(1.2, 0.3), vz: Math.sin(a) * v * e + vz, t: life * rnd(1.2, 0.6), T: life, s: size * rnd(1.3, 0.6), g, c, solid }); } }
function updParts(dt) { for (let i = 0; i < PN; i++) { const q = parts[i], o = i * 4; if (q.t <= 0) { pA[o + 3] = 0; continue; } q.t -= dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += (q.vz + (q.solid ? G.v * 0.9 : G.v * 0.25)) * dt; if (q.y < 0.03) { q.y = 0.03; q.vy *= -0.4; } const k = clamp(q.t / q.T * 1.6, 0, 1); pA[o] = q.x; pA[o + 1] = q.y; pA[o + 2] = q.z; pA[o + 3] = q.s * (q.solid ? 1 + (1 - k) * 1.6 : 1); pC[o] = q.c.r; pC[o + 1] = q.c.g; pC[o + 2] = q.c.b; pC[o + 3] = q.solid ? -k * 0.55 : k * 1.2; } iA.needsUpdate = iC.needsUpdate = true; }
// 花びら：街じゅうを舞う
const petN = 150, petG = new THREE.InstancedBufferGeometry(); petG.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0, -0.32, 0, 0.55, 0, 0, 0, 0.32, 0], 3)); petG.setIndex([0, 1, 2, 0, 2, 3]); petG.instanceCount = petN; petG.setAttribute('iP', new THREE.InstancedBufferAttribute(Float32Array.from({ length: petN * 4 }, () => Math.random()), 4));
const pet = new THREE.Mesh(petG, new THREE.ShaderMaterial({ uniforms: { ...U, uD: { value: 0 } }, side: THREE.DoubleSide, vertexShader: `attribute vec4 iP;uniform float uT,uD;varying float k;${BEND}void main(){float z=-mod(iP.z*46.-uD,46.)+6.;float y=mod(iP.y*8.-uT*(.5+.4*iP.w),8.);float x=(iP.x-.5)*17.+sin(uT*(.7+iP.w)+iP.x*20.)*.8;float a=uT*(1.5+2.*iP.w)+iP.x*30.,b=uT*(1.+iP.y*2.);vec3 p=position*.13*(.7+.6*iP.w);p=vec3(p.x*cos(a)-p.y*sin(a),(p.x*sin(a)+p.y*cos(a))*cos(b),(p.x*sin(a)+p.y*cos(a))*sin(b));k=.75+.35*abs(cos(b));gl_Position=projectionMatrix*viewMatrix*bendV(vec4(p+vec3(x,y,z),1.));}`, fragmentShader: 'uniform vec3 uFog;uniform float uNight;varying float k;void main(){gl_FragColor=vec4(mix(vec3(1.,.70,.80),uFog,.18+.25*uNight)*k,1.);\n#include <colorspace_fragment>\n}' })); pet.frustumCulled = false; S.add(pet);
// 足もとの影
const shG = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), shM = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: `varying vec2 q;${BEND}void main(){q=position.xz;gl_Position=projectionMatrix*viewMatrix*bendV(modelMatrix*vec4(position,1.));}`, fragmentShader: 'varying vec2 q;void main(){float r=length(q);gl_FragColor=vec4(.06,.03,.10,.50*smoothstep(1.,.25,r));}' }), shadow = (r = 0.42) => { const m = new THREE.Mesh(shG, shM); m.scale.set(r, 1, r); m.position.y = 0.012; m.frustumCulled = false; m.renderOrder = 2; return m; };
// 届け先の目印：光る輪と光の柱
const ringM = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 q;varying float h;attribute float aH;${BEND}void main(){q=position.xz;h=aH;gl_Position=projectionMatrix*viewMatrix*bendV(modelMatrix*vec4(position,1.));}`, fragmentShader: 'varying vec2 q;varying float h;uniform float uT;void main(){float a;if(h<-.5){float r=length(q);a=smoothstep(1.02,.96,r)*(smoothstep(.80,.92,r)+.55*smoothstep(.12,.0,abs(fract(r*1.4-uT*.9)-.5)-.10)*r+.16);}else a=pow(1.-h,1.7)*(.42+.14*sin(atan(q.y,q.x)*10.+uT*5.));gl_FragColor=vec4(vec3(1.,.74,.22)*a,1.);}' });
const ringG = (() => { const a = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), b = new THREE.CylinderGeometry(0.97, 0.97, 1, 40, 1, true).translate(0, 0.5, 0), p = [], h = [], ix = []; for (const [g, f] of [[a, 0], [b, 1]]) { const o = p.length / 3, q = g.attributes.position; for (let i = 0; i < q.count; i++) { p.push(q.getX(i), q.getY(i) * 3.4, q.getZ(i)); h.push(f ? q.getY(i) : -1); } for (const i of g.index.array) ix.push(i + o); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(h, 1)); g.setIndex(ix); return g; })();

// ===== 物の種類 =====
const KIND = { cart: { t: 'full', d: 1.25 }, rick: { t: 'full', d: 0.9 }, basha: { t: 'full', d: 0.6 }, daruma: { t: 'full', d: 0.6 }, tanuki: { t: 'full', d: 0.5 }, fence: { t: 'low', d: 0.25 }, oke: { t: 'low', d: 0.3 }, taru: { t: 'low', d: 0.35 }, neko: { t: 'low', d: 0.2 }, gate: { t: 'high', d: 0.2 }, ume: { t: 'high', d: 0.3 } }, FULL = ['cart', 'rick', 'basha', 'daruma', 'tanuki'], LOW = ['fence', 'oke', 'taru', 'fence', 'neko'], HIGH = ['gate', 'gate', 'ume'];
const PG = {}, PGL = {}, prop = (n) => { const m = new THREE.Mesh(PG[n], worldMat()); m.frustumCulled = false; if (PGL[n]?.length) { const g = glowMesh(PGL[n]); g.frustumCulled = false; g.renderOrder = 5; m.add(g); } return m; };
const kobG = new THREE.InstancedBufferGeometry(), KN = 160, kobA = new THREE.InstancedBufferAttribute(new Float32Array(KN * 4), 4); kobA.setUsage(THREE.DynamicDrawUsage); let kobM = null;

// ===== 走る人・客 =====
const HERO = { model: 'an_6', c1: 0xf08a3c, c2: 0x2c3c70, c3: 0xd8323c, skin: 0xffe2d2 }, GUEST = [{ model: 'an_1', c1: 0x7fa8dc, c2: 0xf4f6ff, c3: 0xe8b84a, skin: 0xffe4d6 }, { model: 'an_2', c1: 0x2f6a58, c2: 0xeef0e6, c3: 0x8a2f3a, skin: 0xfadcc8 }, { model: 'an_5', c1: 0x7a5aa8, c2: 0xeee6ff, c3: 0xd8a83a, skin: 0xf0ceb4 }];
let hero, bon, guests = []; const heroG = new THREE.Group(); S.add(heroG); const hSh = shadow(0.46); S.add(hSh);
const stackM = []; const tint = (f) => { f.mesh.material.color.copy(chTint); f.g.children[1]?.material?.color?.copy(chTint); };
const G = { mode: 'title', t: 0, dist: 0, v: 0, lane: 1, x: 0, y: 0, vy: 0, slide: 0, jt: 9, st: 9, lt: 9, from: 1, n: 0, th: 0, om: 0, life: 3, inv: 0, fever: 0, fg: 0, score: 0, shown: 0, combo: 0, ph: 0, ents: [], kob: [], nextRow: 0, rows: 0, path: 1, slow: 1, hs: 0, shake: 0, del: 0, big: 0, close: 0, trip: 0, buf: null, bufT: 0, nextCust: 7, cheer: 0, hop: 0 }; window.__g = G;

function reset() {
  document.body.classList.remove('end');
  for (const e of G.ents) S.remove(e.o); for (const g of guests) g.busy = false, g.f.g.visible = g.ring.visible = g.flag.visible = g.sh.visible = false; for (const f of flying) S.remove(f.m); flying.length = 0;
  Object.assign(G, { dist: 0, v: 0, lane: 1, x: 0, y: 0, vy: 0, slide: 0, jt: 9, st: 9, lt: 9, from: 1, n: 3, th: 0, om: 0, life: 3, inv: 0, fever: 0, fg: 0, score: 0, shown: 0, combo: 0, ents: [], kob: [], nextRow: 34, rows: 0, path: 1, slow: 1, hs: 0, shake: 0, del: 0, big: 0, close: 0, trip: 0, buf: null, nextCust: 5, cheer: 0, runT: 0, lesson: 0 });
  for (const c of chunks) { S.remove(c); c.children[1].geometry.dispose(); } chunks.length = 0; chunkEnd = -30; seq = 0; lastC = 's3'; addChunk('s1'); seq = 1; flowChunks(); drawLife(); document.body.classList.remove('fever'); bar(); 
}
// ===== 並べ方：必ず通れる道（path）を 1 本残す =====
const put = (n, lane, s) => { const o = prop(n), k = KIND[n]; o.position.x = (lane - 1) * LX; if (n === 'neko') { o.scale.setScalar(1.55); o.rotation.y = rnd(0.8, -0.8); } if (n === 'tanuki' || n === 'daruma') o.rotation.y = rnd(0.25, -0.25); if (n === 'cart' && Math.random() < 0.5) o.rotation.y = Math.PI; S.add(o); G.ents.push({ o, s, lane, n, t: k.t, d: k.d }); };
const seiro = (lane, s, y = 0, n = 1) => { for (let i = 0; i < n; i++) { const o = prop('seiro'); o.scale.setScalar(1.9); o.rotation.x = 0.35; S.add(o); G.ents.push({ o, s: s + i * 2.2, lane, n: 'seiro', t: 'item', d: 0.5, y: 0.62 + y }); } };
const coins = (lane, s, n, arc = 0) => { for (let i = 0; i < n; i++) G.kob.push({ s: s + i * 1.5, x: (lane - 1) * LX, y: 0.62 + (arc ? 1.15 * Math.max(0, 1 - ((i - (n - 1) / 2) / ((n) / 2)) ** 2) : 0) }); };
function row() {
  const s = G.nextRow, r = G.rows++, hard = clamp((G.dist - 60) / 1500, 0, 1), gap = 5 + G.v * lerp(0.80, 0.62, hard); let p = G.path;
  if (r === 0) { put('cart', 1, s); coins(0, s - 6, 5); coins(2, s - 6, 5); seiro(2, s + 5); G.lesson = 1e3; G.hint = [s, '← →', '左右にスワイプ', 'よける']; G.nextRow = s + 19; return; }
  if (r === 1) { [0, 1, 2].forEach((l) => put('fence', l, s)); coins(0, s - 3, 5, 1); coins(1, s - 3, 5, 1); coins(2, s - 3, 5, 1); G.hint2 = [s, '↑', '上にスワイプ', '跳ぶ']; seiro(1, s + 7); G.nextRow = s + 21; return; }
  if (r === 2) { [0, 1, 2].forEach((l) => put('gate', l, s)); G.hint3 = [s, '↓', '下にスワイプ', 'くぐる']; seiro(0, s + 6); seiro(2, s + 6); G.nextRow = s + 22; G.lesson = s + 2; return; }
  if (r >= G.nextCust) { // 客：道のわきで待つ。輪の上を通ると届く
    const g = guests.filter((q) => !q.busy); if (g.length) { const side = Math.random() < 0.5 ? 0 : 2, q = pick(g); guest(q, side, s + 4); const o = 2 - side; if (hard > 0.15) { put(pick(FULL), o, s + 2); if (Math.random() < hard * 0.7) put(pick(LOW), 1, s + 3); } coins(side, s - 5, 4); if (Math.random() < 0.5) seiro(o, s + 6.5); G.path = side; G.nextCust = r + 6 + Math.floor(rnd(4)); G.nextRow = s + gap + 5; return; }
  }
  const mv = rnd(); p = clamp(p + (mv < 0.40 ? -1 : mv < 0.80 ? 1 : 0), 0, 2); const k = rnd(), T = [null, null, null];
  if (k < 0.10 + 0.10 * hard) { const L = Math.random() < 0.5 ? pick(LOW) : pick(['gate', 'gate', 'ume']); T.fill(L); } else if (k < 0.22 + 0.10 * hard) { for (let l = 0; l < 3; l++) T[l] = Math.random() < 0.5 ? pick(LOW) : pick(HIGH); } else for (let l = 0; l < 3; l++) { if (l === p) T[l] = Math.random() < 0.20 + 0.32 * hard ? pick(Math.random() < 0.6 ? LOW : HIGH) : null; else { const q = rnd(); T[l] = q < 0.42 + 0.18 * hard ? pick(FULL) : q < 0.62 + 0.2 * hard ? pick(LOW) : q < 0.76 + 0.2 * hard ? pick(HIGH) : null; } }
  T.forEach((n, l) => n && put(n, l, s + (KIND[n].t === 'full' ? rnd(0.8) : 0))); G.path = p; const pt = T[p] && KIND[T[p]].t;
  if (pt === 'low') coins(p, s - 3.2, 5, 1); else coins(p, s - 4 - rnd(2), 5 + Math.floor(rnd(3)));
  if (Math.random() < 0.96) { const o = Math.random() < 0.5 ? p : clamp(p + pick([-1, 1]), 0, 2); const f = T[o] && KIND[T[o]].t === 'full'; seiro(o, s + (f ? 4.5 : 3.6), 0, Math.random() < 0.36 ? 2 : 1); }
  G.nextRow = s + gap + rnd(3);
}
function guest(q, side, s) { q.busy = true; q.told = 0; q.s = s; q.side = side; q.done = 0; q.f.g.visible = q.ring.visible = q.flag.visible = q.sh.visible = true; q.f.face(0); q.x = side ? 3.45 : -3.45; q.f.g.rotation.y = side ? Math.PI - 0.75 : Math.PI + 0.75; }

// ===== 積んだせいろ =====
const flying = [], HP = new V3(); // 飛んでいくせいろ
const levelPos = (i, out, n = G.n) => { const h = SH, a = G.th * (i + 1) / Math.max(4, n); let x = 0, y = 0; for (let k = 0; k <= i; k++) { const b = G.th * (k + 0.5) / Math.max(5, n) * 1.6; x += Math.sin(b) * h; y += Math.cos(b) * h; } return out.set(HP.x + x, HP.y + y - h + 0.03, HP.z), a; };
function toss(n, mode, to) { // 上から n 枚を飛ばす
  for (let i = 0; i < n; i++) { const k = G.n - 1 - i, m = prop('seiro'); m.scale.setScalar(SK); levelPos(k, m.position); S.add(m); flying.push({ m, t: -i * (mode === 'give' ? 0.045 : 0.02), a: m.position.clone(), mode, to, i, v: new V3(rnd(3, -3) + Math.sign(G.th) * 2, rnd(5, 2), rnd(-1, -5)), w: rnd(8, -8) }); } G.n -= n;
}
function updFly(dt) { for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i]; f.t += dt; const t = f.t; if (t < 0) continue; if (f.mode === 'give') { const k = Math.min(1, t / 0.42), g = f.to, tx = g.x - Math.sign(g.x) * 0.25, tz = -(g.s - G.dist) + 0.35; f.m.position.set(lerp(f.a.x, tx, k), lerp(f.a.y, 0.95 + f.idx * SH, k) + Math.sin(k * Math.PI) * 1.1, lerp(f.a.z, tz, k)); f.m.rotation.y += dt * 9; if (k >= 1 && !f.land) { f.land = 1; f.m.rotation.y = 0; } if (tz > 7) { S.remove(f.m); flying.splice(i, 1); } } else { f.v.y -= 18 * dt; f.m.position.addScaledVector(f.v, dt); f.m.position.z += G.v * dt * 0.8; f.m.rotation.x += f.w * dt; f.m.rotation.z += f.w * 0.7 * dt; if (f.m.position.y < 0.06 && f.v.y < 0) { f.v.y *= -0.35; f.m.position.y = 0.06; } if (t > 1.6) { S.remove(f.m); flying.splice(i, 1); } } } }

// ===== 操作 =====
function act(k) {
  if (G.mode !== 'run' || G.pause) return; if (k === 'L' || k === 'R') { const d = k === 'L' ? -1 : 1, l = G.lane + d; if (l < 0 || l > 2) { G.om -= d * (0.4 + 0.05 * G.n); A.fx.wood(0.25); return; } G.from = G.lane; G.lane = l; G.lt = 0; G.om -= d * (0.08 + 0.142 * G.n); A.fx.swish(0.55); return; }
  if (k === 'U') { if (G.y <= 0.001 || G.jt < 0.02) { G.vy = 6.7; G.y = 0.01; G.jt = 0; G.slide = 0; A.fx.pop(0.5); A.fx.swish(0.35); spark(new V3(G.x, 0.08, 0.2), 7, 0xe8d8c4, { solid: true, size: 0.16, v: 1.6, up: 0.8, g: 0, life: 0.45 }); } else { G.buf = 'U'; G.bufT = 0.16; } }
  if (k === 'D') { if (G.y > 0.02) { G.vy = -13; G.buf = 'D'; G.bufT = 0.4; } else { G.slide = 0.62; G.st = 0; A.hiss({ dur: 0.35, vol: 0.22, f: 900, to: 400 }); spark(new V3(G.x, 0.08, 0.1), 9, 0xe8d8c4, { solid: true, size: 0.18, v: 1.4, up: 0.7, g: 0, life: 0.5 }); } }
}
const KEY = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', Space: 'U', ArrowDown: 'D', KeyS: 'D' };
addEventListener('keydown', (e) => { const k = KEY[e.code]; if (e.code === 'Escape' || e.code === 'KeyP') { if (G.mode === 'run') pause(!G.pause); return; } if (k && G.mode === 'run') { e.preventDefault(); if (!e.repeat) act(k); } else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat && document.activeElement?.tagName !== 'BUTTON' && document.activeElement?.tagName !== 'A') { if (G.mode === 'title' && !$('go').disabled) start(); else if (G.mode === 'result' && G.t - G.endT > 1.2) start(); } });
let sw = null; const cv = $('cv'); cv.addEventListener('pointerdown', (e) => { sw = { id: e.pointerId, x: e.clientX, y: e.clientY }; }); addEventListener('pointermove', (e) => { if (!sw || e.pointerId !== sw.id) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y, m = 26; if (Math.max(Math.abs(dx), Math.abs(dy)) < m) return; act(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'L' : 'R') : dy < 0 ? 'U' : 'D'); sw.x = e.clientX; sw.y = e.clientY; sw.lock = 1; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { sw = null; });
addEventListener('contextmenu', (e) => e.preventDefault());

// ===== 画面の表示 =====
const fmt = (n) => Math.round(n).toLocaleString('ja-JP'), drawLife = () => { $('life').innerHTML = [0, 1, 2].map((i) => `<i class="${i < G.life ? '' : 'off'}">命</i>`).join(''); }, bar = () => { $('fev').firstElementChild.style.width = `${clamp(G.fever > 0 ? G.fever / 6 : G.fg, 0, 1) * 100}%`; };
const call = (t) => { const c = $('call'); c.textContent = t; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }, pv = new V3(), W2S = (p) => { const b = bend(p.z); pv.set(p.x + b[0], p.y + b[1], p.z).project(cam); return [(pv.x * 0.5 + 0.5) * innerWidth, (0.5 - pv.y * 0.5) * innerHeight]; };
const pops = []; function pop(txt, p, cls = '', life = 0.9) { if (pops.length > 9) { const o = pops.shift(); o.e.remove(); } const e = document.createElement('span'); e.textContent = txt; e.className = cls; $('pops').append(e); const [x, y] = W2S(p); pops.push({ e, x, y, t: 0, life }); }
const updPops = (dt) => { for (let i = pops.length - 1; i >= 0; i--) { const q = pops[i]; q.t += dt; const k = q.t / q.life; if (k >= 1) { q.e.remove(); pops.splice(i, 1); continue; } const s = k < 0.15 ? 0.5 + k * 4 : 1.1 - 0.1 * Math.min(1, (k - 0.15) * 5); q.e.style.transform = `translate(${clamp(q.x, 60, innerWidth - 60)}px,${q.y - 70 * k}px) translate(-50%,-50%) scale(${s})`; q.e.style.opacity = k > 0.7 ? (1 - k) / 0.3 : 1; } };
const add = (n) => { G.score += n * (G.fever > 0 ? 2 : 1); };
const gauge = (k) => { if (G.fever > 0) return; G.fg += k; if (G.fg >= 1) { G.fg = 0; G.fever = 6; A.jingle.fever(); call('祭りだ！'); document.body.classList.add('fever'); G.shake = 0.4; spark(new V3(G.x, 1.2, 0), 60, 0xffc850, { v: 7, up: 6, size: 0.12, life: 0.9 }); } bar(); };

// ===== 出来事 =====
function hit(e) {
  if (G.fever > 0) { e.fly = { v: new V3((e.lane - 1) * 3 + rnd(5, -5), rnd(9, 6), -rnd(16, 9)), w: rnd(9, -9) }; add(200); pop('+400', e.o.position.clone().add(new V3(0, 1.4, 0)), 'g'); A.fx.punch(0.9); A.fx.wood(0.7); G.shake = 0.35; spark(e.o.position.clone().add(new V3(0, 0.8, 0)), 18, 0xffb040, { v: 6, up: 5 }); return; }
  if (G.inv > 0) return; const les = G.dist < G.lesson; if (!les) G.life--; /* 最初の 3 つは練習なので減らない */ G.inv = 1.9; G.slow = 0.25; G.shake = 0.8; G.hs = 0.07; G.combo = 0; G.trip = 0.7; A.fx.punch(1.1); A.fx.wood(1); A.duck(0.3, 0.6); if (G.n) { toss(G.n, 'drop'); A.fx.glass(0.4); } G.th = G.om = 0; hero.face(2); const x = $('fx'); x.classList.add('hit'); setTimeout(() => x.classList.remove('hit'), 130); drawLife(); if (e.n === 'neko') { e.fly = { v: new V3(e.lane === 0 ? -4 : 4, 5, -3), w: 0 }; pop('にゃっ！', e.o.position.clone().add(new V3(0, 1, 0)), 'r'); } else pop('あいたっ！', new V3(G.x, 1.9, 0), 'r'); if (les) pop('練習中なので減点なし', new V3(0, 2.8, -1), 'g', 1.8); if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(60); if (G.life <= 0) finish();
}
function near(e) { G.close++; add(100); gauge(0.09); pop('ギリギリ！', new V3(G.x + 0.6, 1.7, 0), 'g'); A.fx.chime(6 + (G.close % 4), 0.6); A.fx.swish(0.7); }
function deliver(q) {
  if (q.done) return; q.done = 1; if (!G.n) { q.f.face(2); pop('そば、まだ？', new V3(q.x, 2.1, -1), 'r', 1.2); A.tone(300, 0.2, 'triangle', 0.15, 0, 0.7); q.done = 2; return; }
  const n = G.n, pts = n * (n + 1) / 2 * 100, k = 1 + Math.min(G.combo, 8) * 0.25; G.combo++; G.del += n; G.big = Math.max(G.big, n); add(pts * k); q.got = n; const b = flying.length; toss(n, 'give', q); for (let i = b; i < flying.length; i++) flying[i].idx = i - b; G.th *= 0.2; G.om = 0; q.f.face(1); G.cheer = 1; hero.face(1); gauge(0.05 + n * 0.035); pop(`+${fmt(pts * k * (G.fever > 0 ? 2 : 1))}`, new V3(G.x * 0.6, 2.3, -1), 'l', 1.3); pop(n >= 8 ? `${n}枚！おみごと！` : n >= 5 ? `${n}枚、まいど！` : 'まいど！', new V3(q.x * 0.8, 1.5, -1), '', 1.3); $('mul').textContent = G.combo > 1 ? `連続お届け ${G.combo}` : '';
  for (let i = 0; i < Math.min(n, 10); i++) A.fx.chime(i, 0.55, null, 0.05 + i * 0.05); A.fx.wood(0.4); if (n >= 5) A.fx.cheer(0.35 + n * 0.03, 1.5); spark(new V3(q.x * 0.8, 1.2, -1), 10 + n * 4, 0xffd15c, { v: 3 + n * 0.3, up: 5, size: 0.1, life: 0.9 }); $('score').classList.remove('up'); void $('score').offsetWidth; $('score').classList.add('up'); if (n >= 5) G.shake = 0.2;
}

function start() { wake(); reset(); G.mode = 'run'; G.pause = false; G.v = 7; document.body.classList.add('play'); $('result').hidden = $('paused').hidden = true; document.activeElement?.blur?.(); A.jingle.start(); hero.face(0); call('出前、まいります！'); music.play('run', 0.75, 0.95); $('mul').textContent = ''; loadGuests(); }
function finish() { G.mode = 'over'; G.endT = G.t; music.stop(0.2); A.jingle.over(); G.hs = 0.25; }
const RANK = [[100000, '特'], [50000, '優'], [22000, '良'], [8000, '可'], [0, '並']];
function result() { G.mode = 'result'; document.body.classList.add('end'); const s = Math.round(G.score), b = +store.get('vrmini.demae', 0), nb = s > b; if (nb && !BOT) store.set('vrmini.demae', s); const r = RANK.find((q) => s >= q[0])[1]; if (nb && !BOT) store.set('vrmini.rank.demae', r); $('rank').textContent = r; $('rt').textContent = 'おつかれさま'; $('rs').textContent = fmt(s); $('rb').textContent = nb ? '自己ベスト更新！' : `自己ベスト ${fmt(b)}`; $('r1').textContent = `${G.del} 枚`; $('r2').textContent = `${G.big} 枚`; $('r3').textContent = `${fmt(G.dist)} m`; $('r4').textContent = `${G.close} 回`; $('result').hidden = false; document.body.classList.remove('fever'); if (nb) A.jingle.record(); music.play('title', nb ? 2.2 : 0.5, 1.2); }
function title() { G.mode = 'title'; reset(); G.n = innerWidth < innerHeight ? 5 : 7; G.v = 0; music.play('title', 0.3, 1.5); document.body.classList.remove('play'); $('result').hidden = $('paused').hidden = true; const b = +store.get('vrmini.demae', 0); $('best').textContent = b ? `自己ベスト ${fmt(b)}　評価 ${store.get('vrmini.rank.demae', '並')}` : ''; hero?.face(0); }
function pause(p) { if (G.mode !== 'run') return; G.pause = p; $('paused').hidden = !p; if (p) A.ac?.suspend?.(); else { A.ac?.resume?.(); last = performance.now(); } }
function setMute() { $('snd').textContent = mute ? '音 オフ' : '音 オン'; if (A.ac) A.volume(mute ? 0 : 1); }
$('go').onclick = $('again').onclick = start; $('back').onclick = $('quit').onclick = () => { A.ac?.resume?.(); title(); }; $('pause').onclick = () => pause(true); $('resume').onclick = () => pause(false); $('snd').onclick = () => { mute = !mute; store.set('vrmini.demae.mute', mute ? '1' : '0'); setMute(); }; document.addEventListener('visibilitychange', () => { if (document.hidden && !BOT) pause(true); });

// ===== 曲 =====
const music = makeMusic(); let wired = false; buildMusic();
function wake() { const ac = A.open(); if (!wired && ac) { wired = true; music.attach(ac, A.bus); setMute(); } } // 音はブラウザの決まりで最初の操作から鳴る
const first = () => { if (!G.pause) wake(); if (A.ac?.state === 'running') for (const e of ['pointerup', 'click', 'keydown']) removeEventListener(e, first, true); }; for (const e of ['pointerup', 'click', 'keydown']) addEventListener(e, first, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden && G.pause) A.ac?.suspend?.(); });
const mst = {}; function updMusic() { mst.v = G.v; mst.night = U.uNight.value; mst.fever = G.fever; mst.n = G.n; mst.dist = G.dist; music.tick(mst); }

// ===== 自動プレイ（確認用） =====
function bot() {
  if (G.lt < 0.22 || G.y > 0.02) return; const L = [0, 1, 2].map((l) => { let c = Math.abs(l - G.lane) * 0.4, a = null; for (const e of G.ents) { if (e.lane !== l || e.t === 'item' || e.gone || e.fly) continue; const z = e.s - G.dist; if (z < -e.d - 0.4 || z > G.v * 0.95 + 3) continue; if (e.t === 'full') c += z < 2 + G.v * 0.1 ? 200 : 60; else { c += 2; if (!a || z < a.z) a = { z, t: e.t, d: e.d }; } } for (const e of G.ents) if (e.t === 'item' && e.lane === l && !e.gone && e.s - G.dist > 0 && e.s - G.dist < 14) c -= G.n < (G.botMax ?? 8) ? 3 : 0; for (const g of guests) if (g.busy && !g.done && g.side === l && g.s - G.dist < 20 && g.s > G.dist) c -= G.n > 2 ? 12 : 0; return { c, a }; });
  let b = G.lane; for (const l of [0, 1, 2]) if (L[l].c < L[b].c - 0.5) b = l; if (b !== G.lane) { const d = Math.sign(b - G.lane), n = G.lane + d, side = G.ents.some((e) => e.lane === n && e.t !== 'item' && !e.gone && !e.fly && Math.abs(e.s - G.dist) < e.d + 0.8 + G.v * 0.12); if (!side) { act(d < 0 ? 'L' : 'R'); return; } }
  const a = L[G.lane].a; if (a && a.z < G.v * 0.24 + a.d && a.z > 0) { if (a.t === 'low') act('U'); else if (G.slide < 0.1) act('D'); }
}

// ===== 1 コマ =====
let last = 0, fast = false; const tmp = new V3(), tmp2 = new V3();
function step(dt) {
  G.t += dt; const run = G.mode === 'run', over = G.mode === 'over' || G.mode === 'result'; if (G.hs > 0) { G.hs -= dt; dt *= 0.12; } U.uT.value += dt;
  if (run) {
    G.runT += dt; if (BOT) bot(); const vt = 11.5 + 13.5 * (1 - Math.exp(-G.dist / 1500)); G.slow = Math.min(1, G.slow + dt * 0.55); G.v = lerp(G.v, vt * (0.35 + 0.65 * G.slow) * (G.fever > 0 ? 1.22 : 1), 1 - Math.exp(-dt * 3.2)); G.dist += G.v * dt; add(G.v * dt * 2);
  } else if (G.mode === 'over') { G.v = Math.max(0, G.v - dt * 16); G.dist += G.v * dt; if (G.t - G.endT > 1.7) result(); } else if (G.mode === 'title') { G.v = 0; }
  const D = G.dist; while (run && G.nextRow < D + U.uFar.value * 0.92) row(); flowChunks(); setTime(G.mode === 'title' ? 0.86 : 0.30 + D / 620);
  U.uBend.value.x = lerp(U.uBend.value.x, G.mode === 'title' ? 0 : Math.sin(D / 170) * 0.0011, 1 - Math.exp(-dt * 2));
  // 自分の動き
  G.jt += dt; G.st += dt; G.lt += dt; G.bufT -= dt; const tx = (G.lane - 1) * LX, px = G.x; G.x = lerp(G.x, tx, 1 - Math.exp(-dt * 15)); if (Math.abs(G.x - tx) < 0.004) G.x = tx; const vx = dt > 0 ? (G.x - px) / dt : 0;
  if (G.y > 0 || G.vy > 0) { G.vy -= 21.5 * dt; G.y += G.vy * dt; if (G.y <= 0) { const h = G.vy < -9; G.y = 0; G.vy = 0; A.fx.thud(0.35); G.om += rnd(0.05, -0.05) * G.n; spark(new V3(G.x, 0.06, 0), h ? 10 : 5, 0xe8d8c4, { solid: true, size: 0.17, v: 1.7, up: 0.7, g: 0, life: 0.4 }); if (G.bufT > 0 && G.buf) { const b = G.buf; G.buf = null; act(b); } } }
  if (G.slide > 0) G.slide -= dt; if (G.inv > 0) G.inv -= dt; if (G.trip > 0) { G.trip -= dt; if (G.trip <= 0 && run) hero.face(0); }
  if (G.fever > 0) { G.fever -= dt; bar(); if (G.fever <= 0) { G.fever = 0; G.inv = Math.max(G.inv, 1); document.body.classList.remove('fever'); bar(); } }
  // せいろの揺れ
  const kk = 42 / (1 + G.n * 0.24); G.om += (-kk * G.th - 2.1 * G.om) * dt; G.th += G.om * dt; if (run && G.n > 3 && Math.abs(G.th) > LIM) { const n = Math.ceil(G.n * 0.4); toss(n, 'drop'); pop(`${n}枚こぼした！`, new V3(G.x, 2.4, 0), 'r', 1.1); A.fx.wood(0.8); A.fx.glass(0.3); G.om *= -0.2; G.th *= 0.5; G.shake = 0.25; }
  // 物との当たり
  const xl = Math.abs(G.x - tx) < 1.05 ? G.lane : G.from, mag = G.fever > 0 ? 2.6 : 0.95;
  for (let i = G.ents.length - 1; i >= 0; i--) {
    const e = G.ents[i], o = e.o, z = -(e.s - D); if (e.fly) { const f = e.fly; f.v.y -= 16 * dt; o.position.addScaledVector(f.v, dt); o.rotation.x += f.w * dt; o.rotation.z += f.w * 0.6 * dt; e.ft = (e.ft || 0) + dt; if (e.ft > 1.6) { S.remove(o); G.ents.splice(i, 1); } continue; } o.position.z = z; if (e.t === 'high' && z > 0.7) o.position.y += (4 + o.position.y * 6) * dt; /* くぐった後は上へ逃がして視界をふさがない */ if (z > NEAR - 6) { S.remove(o); G.ents.splice(i, 1); continue; } o.visible = z > -U.uFar.value;
    if (e.t === 'item') { o.position.y = e.y + Math.sin(G.t * 4 + e.s) * 0.08; o.rotation.y = G.t * 2.2; if (run && Math.abs(z) < 0.8 + G.v * 0.02 && Math.abs(G.x - o.position.x) < mag && G.y < 1.3) { S.remove(o); G.ents.splice(i, 1); if (G.n < 20) G.n++; add(30); G.hop = 1; A.fx.chime(Math.min(G.n, 14), 0.5); A.fx.wood(0.35); spark(new V3(G.x + 0.3, 1.5, 0), 6, 0xffe6a0, { v: 2, up: 2.5, size: 0.07, life: 0.4 }); if (G.n % 5 === 0) pop(`${G.n}枚！`, new V3(G.x, 2.2, 0), 'g'); } continue; }
    if (!run || e.gone) continue; const w = e.d + 0.32, dx = Math.abs(G.x - (e.lane - 1) * LX); if (Math.abs(z) < w && dx < 1.0) { const ok = e.t === 'low' ? G.y > 0.42 : e.t === 'high' ? G.slide > 0 || G.st < 0.70 : false; if (!ok) { e.gone = 1; hit(e); if (G.mode !== 'run') break; continue; } if (!e.pass) { e.pass = 1; e.tight = (e.t === 'low' ? G.jt : G.st) < 0.16; } }
    if (z > w && !e.gone) { e.gone = 1; if (e.pass ? e.tight : (e.lane === G.from && G.from !== G.lane && G.lt < 0.30)) near(e); }
  }
  // 小判
  let kn = 0; const ka = kobA.array; for (let i = G.kob.length - 1; i >= 0; i--) { const k = G.kob[i], z = -(k.s - D); if (z > 5) { G.kob.splice(i, 1); continue; } if (run && Math.abs(z) < 0.7 + G.v * 0.02 && Math.abs(G.x - k.x) < mag && Math.abs(k.y - G.y - 0.75) < (G.fever > 0 ? 3 : 1.15)) { G.kob.splice(i, 1); add(50); G.kc = G.t - (G.kt || 0) < 0.4 ? (G.kc || 0) + 1 : 0; G.kt = G.t; A.fx.chime(5 + G.kc % 10, 0.32); gauge(0.010); spark(new V3(G.x, k.y, 0), 3, 0xffd15c, { v: 2, up: 2, size: 0.06, life: 0.35 }); continue; } if (kn < KN && z > -70) { const o = kn++ * 4; ka[o] = k.x; ka[o + 1] = k.y; ka[o + 2] = z; ka[o + 3] = G.t * 3.4 + k.s * 0.35; } } kobG.instanceCount = kn; kobA.needsUpdate = true; if (kobM) kobM.visible = kn > 0;
  // 客
  for (const q of guests) { if (!q.busy) continue; const z = -(q.s - D), b = bend(z); q.f.g.position.set(q.x + b[0], b[1], z); q.sh.position.set(q.x, 0.012, z); q.ring.position.set((q.side - 1) * LX, 0.03, z); q.flag.position.set(q.x + Math.sign(q.x) * 0.55, 0.08, z - 0.5); q.f.g.position.y += 0.08; q.f.g.visible = z > -62; q.ring.visible = !q.done; if (q.f.g.visible) { const f = q.f, P = f.P, w = Math.sin(G.t * 9 + q.k); f.low.visible = !low && z > -13; f.stand(G.t + q.k); if (!q.done) { P.R.set(0.36 + w * 0.10, 1.78, -0.12); P.roll = w * 0.03; P.hip.y += Math.abs(Math.sin(G.t * 5 + q.k)) * 0.03; } else if (q.done === 1) { P.L.set(-0.17, 0.98, -0.40); P.R.set(0.17, 0.98, -0.40); P.headPitch = 0.05; } else { P.headPitch = -0.25; } f.solve(); tint(f); } if (run && !q.done && z > -0.6 && Math.abs(G.x - (q.side - 1) * LX) < 1.15) deliver(q); if (z > NEAR - 5) { q.busy = false; q.f.g.visible = q.ring.visible = q.flag.visible = q.sh.visible = false; if (!q.done && G.n) { G.combo = 0; $('mul').textContent = ''; } } }
  pose(dt, vx, run, over); updFly(dt); updParts(dt); pet.material.uniforms.uD.value = D; camera(dt); updPops(dt); if (!fast) A.tick(dt, cam.position); hud(dt);
}
let ph = 0; function pose(dt, vx, run, over) {
  if (!hero) return; const f = hero, P = f.P; ph += dt * (7.5 + G.v * 0.34); const k = clamp(G.v / 11, 0, 1);
  if (G.mode === 'title') { f.stand(G.t); f.g.rotation.y = Math.PI - 0.22; P.R.set(0.33, 1.30, -0.16); P.L.set(-0.30, 1.0 + Math.sin(G.t * 1.7) * 0.01, -0.02); P.elbow.set(0, -1, 0.4); P.twist = -0.08; P.headYaw = 0.12 + 0.05 * Math.sin(G.t * 0.7); P.hip.x = Math.sin(G.t * 1.1) * 0.015; f.gaze(-0.2, 0); if (Math.floor(G.t / 4) % 2) f.face(G.t % 4 < 2 ? 1 : 0, 1); else f.face(0); }
  else { f.g.rotation.y = lerp(f.g.rotation.y, 0, 1 - Math.exp(-dt * 12));
    if (over || G.trip > 0) { f.crouch(0.32, 0.22, G.t); P.lean = 0.55; P.headPitch = -0.3; P.L.set(-0.22, 0.55, -0.4); P.R.set(0.30, 0.85, -0.35); f.face(2); if (G.trip > 0 && !over) { const q = 1 - G.trip / 0.7; if (q > 0.35) { f.run(ph, k); } } }
    else if (G.y > 0) { const a = clamp(G.vy / 6.7, -1, 1); f.run(0.9, 1); P.hip.y = 0.92; P.fL.set(-0.10, 0.34 + a * 0.05, -0.34); P.fR.set(0.10, 0.22, 0.46); P.tL = 0; P.tR = -0.9; P.lean = 0.12; P.twist = 0; P.L.set(-0.55, 1.25 + a * 0.1, -0.05); }
    else if (G.slide > 0) { f.crouch(0.42, 0.10, 0); P.hip.set(0, 0.40, 0.18); P.lean = -0.50; P.hipYaw = 0.25; P.headPitch = 0.12; P.fL.set(-0.06, 0.05, -0.62); P.fR.set(0.16, 0.0, -0.10); P.tL = 0.5; P.L.set(-0.42, 0.20, 0.42); }
    else { f.run(ph, k); if (Math.floor(ph / Math.PI) !== G.stp) { G.stp = Math.floor(ph / Math.PI); if (run) A.hiss({ dur: 0.035, vol: 0.10, f: 1500, q: 0.8 }); if (run && G.v > 9) spark(new V3(G.x, 0.05, 0.35), 1, 0xe8d8c4, { solid: true, size: 0.12, v: 0.6, up: 0.4, g: 0, life: 0.35 }); } }
    P.roll = clamp(-vx * 0.035, -0.28, 0.28); if (!over && !(G.trip > 0)) { const sl = G.slide > 0; P.twist *= 0.45; P.R.set(0.34, sl ? 0.86 : 1.34 + (G.y > 0 ? 0.03 : Math.abs(Math.cos(ph)) * 0.025), sl ? -0.02 : -0.10); } if (G.cheer > 0) { G.cheer -= dt; if (G.y === 0 && G.slide <= 0) P.L.set(-0.34, 1.72 + Math.sin(G.t * 14) * 0.05, -0.15); if (G.cheer <= 0) f.face(0); } }
  f.palm = { R: [0, 1, 0.05] }; f.palmUp = 0.0; f.g.position.set(G.x, G.y, 0); f.solve(); f.g.updateMatrixWorld(true); tint(f); const bl = G.inv > 0 && G.fever <= 0 && run ? Math.floor(G.t * 14) % 2 === 0 : true; f.g.visible = bl;
  HP.copy(f.wR).applyAxisAngle(tmp.set(0, 1, 0), f.g.rotation.y).add(f.g.position); HP.y += 0.055; tmp2.set(0, 0, -0.07).applyAxisAngle(tmp, f.g.rotation.y); HP.add(tmp2); hSh.position.set(G.x, 0.014, 0); const sc = 0.46 * (1 - clamp(G.y * 0.28, 0, 0.5)); hSh.scale.set(sc, 1, sc);
  const hold = G.trip <= 0.25 && !over; bon.visible = hold && bl; bon.position.copy(HP); bon.rotation.set(0, 0, 0); if (G.hop > 0) G.hop = Math.max(0, G.hop - dt * 5); for (let i = 0; i < stackM.length; i++) { const m = stackM[i]; m.visible = i < G.n && hold; if (!m.visible) continue; levelPos(i, m.position); m.position.y += 0.02 + (i === G.n - 1 ? Math.sin(G.hop * Math.PI) * 0.12 : 0); m.rotation.z = -G.th * (i + 0.5) / Math.max(5, G.n) * 1.6; m.rotation.y = Math.sin(i * 2.3) * 0.10; }
}
const cp = new V3(0, 3, 6), cl = new V3(0, 1.2, -5); function camera(dt) {
  const asp = innerWidth / innerHeight, tall = asp < 0.85, sq = tall ? clamp((0.85 - asp) / 0.4, 0, 1) : 0; let fov = tall ? lerp(58, 64, sq) : 56, p, l;
  if (G.mode === 'title') { const w = Math.sin(G.t * 0.25) * 0.12; if (tall) { p = [-0.06 + w, 1.40, 4.3]; l = [-0.13, 1.06, 0]; fov = 41; } else { p = [-0.30 + w, 1.36, 3.35]; l = [-0.62, 1.16, 0]; fov = 40; } }
  else { const fv = G.fever > 0 ? 9 : 0; fov += fv + clamp((G.v - 11) * 0.35, 0, 6); p = [G.x * (tall ? 0.80 : 0.62), 2.75 + sq * 0.75 + G.y * 0.18, 4.55 + sq * 1.35]; l = [G.x * (tall ? 0.86 : 0.70), 1.22 + G.y * 0.1, -5.5]; if (G.mode !== 'run') { p = [G.x * 0.7 + 0.8, 1.9, 3.9]; l = [G.x, 0.9, -0.5]; } }
  const k = G.snap ? 1 : 1 - Math.exp(-dt * (G.mode === 'title' ? 4 : 9)); G.snap = 0; cp.lerp(tmp.set(...p), k); cl.lerp(tmp.set(...l), k); cam.position.copy(cp); if (G.shake > 0) { G.shake = Math.max(0, G.shake - dt * 1.8); const s = G.shake * G.shake * 0.35; cam.position.x += rnd(s, -s); cam.position.y += rnd(s, -s); } cam.fov += (fov - cam.fov) * k; cam.aspect = asp; cam.updateProjectionMatrix(); cam.lookAt(cl); cam.updateMatrixWorld();
}
let hs = ''; function hud() {
  if (G.mode === 'title') return; G.shown = G.score - G.shown < 2 ? G.score : lerp(G.shown, G.score, 0.22); const s = fmt(G.shown); if (s !== hs) $('score').textContent = hs = s; $('dist').textContent = `${fmt(G.dist)} m`;
  const st = $('stack'); if (G.n && G.mode === 'run') { levelPos(G.n - 1, tmp); const [x, y] = W2S(tmp.setY(tmp.y + 0.28)), d = Math.abs(G.th) / LIM, w = Math.sqrt((G.th * G.th + G.om * G.om / (42 / (1 + G.n * 0.24)))) / LIM; st.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%) scale(${1 + clamp(w, 0, 1) * 0.35})`; st.style.color = w > 0.72 ? '#ff6a50' : w > 0.45 ? '#ffd15c' : ''; st.style.opacity = 1; st.firstElementChild.textContent = G.n; if (w > 0.8 && G.t - (G.wt || 0) > 1.4 && G.n > 3) { G.wt = G.t; pop('おっとっと', new V3(G.x - 0.6, 2.2, 0), 'r', 0.7); } } else st.style.opacity = 0;
  let h = ''; for (const q of [G.hint, G.hint2, G.hint3]) if (q && q[0] - G.dist > -1 && q[0] - G.dist < 24 && G.mode === 'run') { h = `<kbd>${touch ? q[2] : q[1]}</kbd>${q[3]}`; break; } if (!h && G.mode === 'run') { const g = guests.find((q) => q.busy && !q.done && q.s - G.dist < 34 && q.s > G.dist); if (g && (G.told || 0) < 2 && G.n) { h = '光の輪を通って届ける'; g.told ||= (G.told = (G.told || 0) + 1, 1); } else if (g?.told) h = '光の輪を通って届ける'; } const he = $('hint'); if (h) { if (he._h !== h) he.innerHTML = he._h = h; } he.classList.toggle('on', !!h);
}
// ===== 大きさ・重さの調整 =====
function size() { R.setPixelRatio(PR); R.setSize(innerWidth, innerHeight, false); } addEventListener('resize', size);
let ft = 0, fn = 0; function tune(dt) { if (document.hidden || dt > 0.2) return; ft += dt; if (++fn < 90) return; const a = ft / fn; ft = fn = 0; if (a > 1 / 42 && PR > 0.8) { PR = Math.max(0.75, PR * 0.82); size(); if (PR < 1.1 && !low) { low = true; U.uFar.value = 80; hero.low.visible = false; } } }
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); const raw = (now - last) / 1000; last = now; if (G.pause || G.hold) return; step(dt); updMusic(); R.render(S, cam); if (G.mode === 'run') tune(raw); }
let gl = null; function loadGuests() { return gl ||= (async () => { for (const [i, o] of GUEST.entries()) { try { await loadHumans([o.model]); } catch { continue; } const f = makeHuman({ ...o, shadow: false }), q = { f, ring: new THREE.Mesh(ringG, ringM), flag: prop('maru'), sh: shadow(0.42), k: i * 2, busy: false }; q.ring.scale.set(1.0, 1, 1.0); q.ring.frustumCulled = false; q.ring.renderOrder = 6; f.g.visible = q.ring.visible = q.flag.visible = q.sh.visible = false; S.add(f.g, q.ring, q.flag, q.sh); guests.push(q); } })(); }
async function boot() {
  size(); if(lowQuality) U.uFar.value=80; let n = 0; const N = 9, tick = (p) => p.then((r) => { $('go').textContent = `読み込み中 ${Math.round(++n / N * 100)}%`; return r; });
  const [, pr] = await Promise.all([tick(loadTex(R, lowQuality)), tick(loadWorldBin('props')), tick(loadHumans(['an_6'])), ...['s1', 's2', 's3', 'ry', 'br', 'tr'].map((k) => tick(loadWorldBin(k).then((r) => { M[k] = r; })))]);
  pr.meta.names.forEach((k, i) => { PG[k] = pr.geos[i]; PGL[k] = pr.meta.glow[i]; }); const kg = PG.koban; for (const a of ['position', 'uv', 'aLE', 'aLit', 'aTint']) kobG.setAttribute(a, kg.getAttribute(a)); kobG.setIndex(kg.index); kobG.setAttribute('iPos', kobA); kobM = new THREE.Mesh(kobG, worldMat(true)); kobM.frustumCulled = false; S.add(kobM);
  hero = makeHuman({ ...HERO, shadow: false }); S.add(hero.g); bon = prop('bon'); bon.scale.setScalar(0.86); S.add(bon); for (let i = 0; i < 20; i++) { const m = prop('seiro'); m.scale.setScalar(SK); m.visible = false; S.add(m); stackM.push(m); }
  setMute(); title(); G.snap = 1; step(0.016); hero.settle(1); $('go').disabled = false; $('go').textContent = '走る'; if (!touch) $('go').focus({ preventScroll: true }); document.body.classList.remove('load'); requestAnimationFrame((t) => { last = t; frame(t); }); loadGuests(); if (BOT) { await gl; start(); } else wake(); /* 一覧から来たときはそのまま鳴る。鳴らせないブラウザでは最初に触ったときから */
}
// 確認用：早送りと撮影
G.api = { act, start, title, step, cam, R, S, guests, hero: () => hero, run(sec) { fast = true; const n = Math.round(sec * 60); for (let i = 0; i < n; i++) step(1 / 60); fast = false; hero.settle(0.3); R.render(S, cam); return { mode: G.mode, d: Math.round(G.dist), s: Math.round(G.score), n: G.n, life: G.life, v: +G.v.toFixed(1), del: G.del, big: G.big, close: G.close }; }, draw() { R.render(S, cam); }, music, A };
boot().catch((e) => { console.error(e); $('go').textContent = '読み込めませんでした'; });
