// 選手・対戦相手のモデル（Blender で作った体・服・道具を骨で動かす）。姿勢の決め方は figure.js と同じ P / solve()
// 使い方：await loadHumans(['ball_fielder']); const f = makeHuman({ model: 'ball_fielder', c1, c2, c3, skin }); f.P を書いて f.solve()
import * as THREE from './vendor/three.module.js';
import { joint, Model } from './gfx.js?v=20261227h';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, UP = new V3(0, 1, 0), S = Math.sin, C = Math.cos, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const B = {}; ['pelvis', 'sp1', 'sp2', 'sp3', 'neck', 'head', ...['L', 'R'].flatMap((a) => ['cl', 'ua', 'fa', 'ha', 'th', 'sh', 'ft', 'to'].map((b) => b + a))].forEach((n, i) => { B[n] = i; });
const lib = {}, V = new URL(import.meta.url).searchParams.get('v') || '1';
const url = (f) => new URL(`./chara/${f}?v=${V}`, import.meta.url).href;

export async function loadHumans(names, aniso = 4) {
  const tl = new THREE.TextureLoader(), tex = async (f, srgb) => { const t = await tl.loadAsync(url(f)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  await Promise.all(names.filter((n) => !lib[n]).map(async (n) => {
    const an = n.startsWith('an_'), [buf, base, mask, nor, fmask] = await Promise.all([fetch(url(n + '.bin')).then((r) => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.arrayBuffer(); }), tex(n + '_base.webp', 1), tex(n + '_mask.webp'), an ? tex(n + '_face.webp', 1) : tex(n + '_nor.webp'), an ? tex(n + '_fmask.webp') : null]);
    const h = new Uint32Array(buf, 0, 2), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, h[1]))), o0 = 8 + h[1];
    const geos = meta.lods.map((L) => {
      const g = new THREE.BufferGeometry(), at = (k, T, s) => new T(buf, o0 + L.o[k], L.n * s), p = at('p', Uint16Array, 4), pos = new Float32Array(L.n * 3); for (let i = 0; i < L.n; i++) for (let j = 0; j < 3; j++) pos[i * 3 + j] = L.lo[j] + p[i * 4 + j] / 65535 * (L.hi[j] - L.lo[j]);
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(at('n', Int8Array, 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(at('u', Uint16Array, 2), 2, true));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(at('i', Uint8Array, 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(at('w', Uint8Array, 4), 4, true)); g.setAttribute('aPart', new THREE.BufferAttribute(at('a', Uint8Array, 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, o0 + L.o.f, L.t * 3), 1)); g.boundingSphere = new THREE.Sphere(new V3(0, 0.9, 0), 1.6); return g;
    });
    const J = {}, v = (a) => new V3(...a); Object.values(meta.J).forEach((p, i) => { J[i] = v(p); }); (meta.X || []).forEach((x, i) => { J[22 + i] = v(x.head); }); const hand = {}; for (const [a, k] of [['L', 'l'], ['R', 'r']]) { const f = meta.hand[k]; hand[a] = { F: v(f.F), S: v(f.S), P: v(f.P), grip: v(f.grip).sub(v(f.w)) }; }
    lib[n] = { meta, geos, J, hand, tex: { base, mask, nor, fmask }, mats: {}, rest: restOf(J, hand) };
  }));
}
// 観客 4 種（両手上げ・片手・拍手・ひざに手）。服だけに個体の色がかかる
export async function fanGeos() {
  const r = await fetch(url('fans.json')); if (!r.ok) throw new Error('fans ' + r.status);
  return (await r.json()).map((f) => { const g = new THREE.BufferGeometry(), n = f.p.length / 3, c = new Float32Array(n * 3), m = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = new THREE.Color().setRGB(f.c[i * 4], f.c[i * 4 + 1], f.c[i * 4 + 2], THREE.SRGBColorSpace); c.set([k.r, k.g, k.b], i * 3); m.set([0.85, f.c[i * 4 + 3], 0], i * 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(f.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(f.n, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aRme', new THREE.BufferAttribute(m, 3)); g.setIndex(f.i); return g; });
}
// 席を方角ごとに 5 つへ分け、見えていない方角の観客を描かずにすむようにする。make(k, 席の配列) が InstancedMesh を返す（k は姿勢の番号）
export function crowdBySector(seats, n, K, make, cz = 0, sectors = 5) {
  const S = seats.slice(0, n).sort((a, b) => Math.atan2(a[0], a[2] - cz) - Math.atan2(b[0], b[2] - cz)), m = Math.floor(S.length / sectors), out = [];
  for (let s = 0; s < sectors; s++) {
    const c = S.slice(s * m, (s + 1) * m); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
    for (let k = 0; k < 4; k++) { const im = make(k, c.filter((_, i) => i % 4 === k)), full = im.count; im.boundingSphere.radius += 1; const low = { get visible() { return im.count === full; }, set visible(v) { im.count = v ? full : full >> 1; } }; K.lowHide.push(low); out.push(im); }
  }
  return out;
}
// ペンライトを持って手を上げている観客（正面が +Z）。stick が 0 なら何も持たない
export function fanStick(geos, k, stick = 0) {
  const g = geos[k % 2], P = g.attributes.position; let b = 0; for (let i = 0; i < P.count; i++) if (P.getX(i) < -0.1 && (P.getX(b) >= -0.1 || P.getY(i) > P.getY(b))) b = i;
  const M = new Model(); M.add(g, { keep: true, rot: [0, Math.PI, 0] }); if (stick) M.add(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 5), { c: stick, e: 3, m: 1, p: [-P.getX(b), P.getY(b) + 0.1, -P.getZ(b)], rot: [0.2, 0, -0.3] }); return M.build();
}
// 付け根→先の向きと、関節が張り出す向きから回転を作る
const _x = new V3(), _y = new V3(), _z = new V3(), _m = new M4();
const basis = (dir, out, q) => { _y.copy(dir).normalize(); _z.copy(out).addScaledVector(_y, -out.dot(_y)); if (_z.lengthSq() < 1e-9) _z.set(0, 0, 1).addScaledVector(_y, -_y.z); _z.normalize(); _x.crossVectors(_y, _z); return q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); };
function restOf(J, hand) {
  const R = { q: {}, len: {} }, d = new V3(), e = new V3();
  for (const a of ['L', 'R']) {
    const s = J[B['ua' + a]], l = J[B['fa' + a]], w = J[B['ha' + a]], h = J[B['th' + a]], k = J[B['sh' + a]], f = J[B['ft' + a]]; R.len[a] = { ua: s.distanceTo(l), fa: l.distanceTo(w), th: h.distanceTo(k), sh: k.distanceTo(f), an: f.y };
    d.subVectors(w, s).normalize(); e.subVectors(l, s); const el = e.clone().addScaledVector(d, -e.dot(d)); R.q['ua' + a] = basis(d.clone().subVectors(l, s), el, new Q4()).invert(); R.q['fa' + a] = basis(new V3().subVectors(w, l), el, new Q4()).invert();
    const kn = new V3(0, 0, -1); R.q['th' + a] = basis(new V3().subVectors(k, h), kn, new Q4()).invert(); R.q['sh' + a] = basis(new V3().subVectors(f, k), kn, new Q4()).invert(); R.q['ha' + a] = basis(hand[a].F, hand[a].P, new Q4()).invert(); R.el = R.el || {}; R.el[a] = el;
    R['cl' + a] = new V3().subVectors(s, J[B['cl' + a]]);
  }
  return R;
}

function humanMat(L, o) {
  const key = [o.c1, o.c2, o.c3, o.skin, o.lit ?? 1].join(); if (L.mats[key]) return L.mats[key];
  const m = new THREE.MeshStandardMaterial({ map: L.tex.base, normalMap: L.tex.nor, roughness: 1, metalness: 1, side: THREE.DoubleSide, envMapIntensity: 0.8 }), U = { uMask: { value: L.tex.mask }, uC1: { value: new THREE.Color(o.c1) }, uC2: { value: new THREE.Color(o.c2) }, uC3: { value: new THREE.Color(o.c3) }, uSkin: { value: new THREE.Color(o.skin) }, uLit: { value: o.lit ?? 1 } };
  m.normalScale.set(1, 1); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aPart;varying vec3 vPart;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart=aPart.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPart;uniform sampler2D uMask;uniform vec3 uC1,uC2,uC3,uSkin;uniform float uLit;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 mk=texture2D(uMask,vMapUv).rgb;float ms=clamp(1.-mk.r-mk.g-mk.b,0.,1.);float sk=vPart.x*ms;diffuseColor.rgb*=mk.r*uC1+mk.g*uC2+mk.b*uC3+ms*mix(vec3(1.),uSkin,vPart.x);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(vPart.y,.85,vPart.x*(1.-ms));').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=vPart.z;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(uLit*.06+sk*vec3(.10,.035,.02));');
  };
  m.customProgramCacheKey = () => 'human1'; return (L.mats[key] = m);
}

// アニメ調（名前が an_ で始まるモデル）：2 段の影・輪郭線・絵で描いた顔（表情の切りかえと視線）
function animeMats(L, o) {
  const f = L.meta.face, col = (c) => ({ value: new THREE.Color(c) }), U = { uMask: { value: L.tex.mask }, uFace: { value: L.tex.nor }, uFm: { value: L.tex.fmask }, uC1: col(o.c1), uC2: col(o.c2), uC3: col(o.c3), uSkin: col(o.skin), uL: { value: new V3(-0.35, 0.62, 0.7).normalize() }, uFc: { value: new THREE.Vector4(...f.c, f.s) }, uHc: { value: new V3(...L.meta.hc) }, uEx: { value: new THREE.Vector2(0, 0) }, uGz: { value: new THREE.Vector2(0, 0) }, uIr: { value: new V3(...(f.iris || [0.085, 0.107, 0])) }, uRg: { value: new V3(...(f.ring || [0.33, 0.25, 0.22])) } };
  const V0 = '#include <common>\nattribute vec4 aPart;varying vec3 vPart;varying vec3 vRest;varying vec3 vNn;', V1 = '#include <begin_vertex>\nvPart=vec3(floor(aPart.x*255./40.+.5),aPart.yz);vRest=position;', COL = 'vec3 mk=texture2D(uMask,vMapUv).rgb;float ms=clamp(1.-mk.r-mk.g-mk.b,0.,1.);int kd=int(vPart.x+.5);diffuseColor.rgb*=mk.r*uC1+mk.g*uC2+mk.b*uC3+ms*((kd==0||kd==3)?uSkin:vec3(1.));';
  const F0 = '#include <common>\nvarying vec3 vPart;varying vec3 vRest;varying vec3 vNn;uniform sampler2D uMask,uFace,uFm;uniform vec3 uC1,uC2,uC3,uSkin,uL,uHc;uniform vec4 uFc;uniform vec2 uEx,uGz;uniform vec3 uIr,uRg;vec2 cell(vec2 p,float e){return vec2((mod(e,2.)+p.x)*.5,1.-(floor(e*.5+.01)+1.-p.y)*.5);}';
  const m = new THREE.MeshBasicMaterial({ map: L.tex.base, side: THREE.DoubleSide, toneMapped: false }), ol = new THREE.MeshBasicMaterial({ map: L.tex.base, side: THREE.BackSide, toneMapped: false });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', V0).replace('#include <begin_vertex>', V1).replace('#include <project_vertex>', '#include <project_vertex>\nvNn=normalize(transformedNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', F0).replace('#include <map_fragment>', `#include <map_fragment>
${COL}
vec3 N=normalize(vNn);bool bk=!gl_FrontFacing&&kd!=1;if(bk)N=-N;float h=dot(N,normalize((viewMatrix*vec4(uL,0.)).xyz))*.5+.5-vPart.z*.5;if(kd==3)h=mix(h,.60,.55);float li=(kd==0||kd==3)?smoothstep(.27,.64,h):smoothstep(.26,.68,h);
float lnA=0.;vec3 sh=kd==0||kd==3?vec3(.96,.76,.70):kd==1?vec3(.68,.57,.72):kd==4?vec3(.79,.79,.92):vec3(.62,.56,.72);
if(kd==3){vec2 q=vec2(-(vRest.x-uFc.x),vRest.y-uFc.y)/uFc.w/.16+vec2(.5,.625);if(vRest.z<uFc.z-.015&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
 vec2 g=q-vec2(.5,.625);float e=q.y>.475?uEx.x:uEx.y;vec2 dx=dFdx(q)*.5,dy=dFdy(q)*.5;vec4 fm=textureGrad(uFm,cell(q,e),dx,dy),ln=textureGrad(uFace,cell(q,e),dx,dy);
 vec3 ey=vec3(1.,.985,.98);vec2 ip=vec2(abs(g.x)-.2038,g.y+.0050-uIr.z);ip.x-=uGz.x*sign(g.x);ip.y-=uGz.y;ip.x*=sign(g.x);vec2 iu=ip/uIr.xy;vec4 ir=vec4(0.);if(max(abs(iu.x),abs(iu.y))<1.){ir=textureGrad(uFace,vec2(.5,.25)+(iu*.5+.5)*.25,dx*3.,dy*3.);}
 ey=mix(ey*mix(vec3(1.),vec3(.55,.52,.70),fm.g),ir.rgb*mix(1.,.80,fm.g),ir.a);diffuseColor.rgb=mix(diffuseColor.rgb,ey,fm.r);li=mix(li,1.,fm.r);sh=mix(sh,vec3(1.),fm.r);diffuseColor.rgb=mix(diffuseColor.rgb,ln.rgb,ln.a);li=mix(li,1.,ln.a*.45);lnA=max(ln.a,fm.r);}}
vec3 vd=normalize(vViewPosition0);float nv=clamp(dot(N,vd),0.,1.);vec3 Lv=normalize((viewMatrix*vec4(uL,0.)).xyz),Hv=normalize(Lv+vd),al=diffuseColor.rgb;float nh=clamp(dot(N,Hv),0.,1.);
diffuseColor.rgb*=mix(sh,vec3(1.),li);
if(kd==0||kd==3){float k=kd==3?1.-lnA:1.;diffuseColor.rgb+=al*vec3(.16,.02,.0)*4.*li*(1.-li)*k+vec3(1.,.93,.88)*(pow(nh,26.)*.03)*li*k+vec3(1.,.80,.74)*pow(1.-nv,3.5)*.16*k;}
else if(kd==1){vec3 q=normalize(vRest-uHc);float a=atan(q.x,-q.z),el=asin(clamp(q.y,-1.,1.))-dot(vd,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)*.10,w=.5+.5*sin(a*26.+sin(a*7.)*1.25),w2=.5+.5*sin(a*48.+1.7),lo=.61-.09*w*w-.025*w2,up=.71+.022*w2;float rg=smoothstep(lo-.026,lo+.026,el)*(1.-smoothstep(up-.018,up+.034,el))*step(uHc.y,vRest.y);float second=smoothstep(lo-.14,lo-.085,el)*(1.-smoothstep(lo-.085,lo-.035,el));vec3 silk=al*1.11+uRg*.75;diffuseColor.rgb=mix(diffuseColor.rgb,silk,rg*(.34+.66*li)*.78);diffuseColor.rgb+=al*second*.045*li+al*pow(1.-nv,3.)*.14;}
else{float st=mk.b;float sheen=pow(nh,15.)*.32+pow(nh,40.)*.12;diffuseColor.rgb+=al*pow(1.-nv,2.7)*(bk?0.:.17)+(al*.65+.085)*sheen*st*li;}
if(bk)diffuseColor.rgb*=kd==4?vec3(.80,.78,.92):vec3(.60,.48,.62);`).replace('#include <common>', '#include <common>\nvarying vec3 vViewPosition0;'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vViewPosition0;').replace('vNn=normalize', 'vViewPosition0=-mvPosition.xyz;vNn=normalize'); };
  ol.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', V0).replace('#include <begin_vertex>', V1).replace('#include <skinning_vertex>', '#include <skinning_vertex>\nfloat od=length((modelViewMatrix*vec4(transformed,1.)).xyz);transformed+=normalize(objectNormal)*aPart.y*.00072*clamp(od,.5,2.4);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', F0).replace('#include <map_fragment>', '#include <map_fragment>\nif(vPart.y<.01)discard;' + COL + 'diffuseColor.rgb=diffuseColor.rgb*((kd==0||kd==3)?vec3(.60,.34,.29):kd==4?vec3(.42,.32,.42):kd==1?vec3(.34,.24,.24):vec3(.26,.16,.22));'); };
  m.customProgramCacheKey = () => 'anime'; ol.customProgramCacheKey = () => 'animeOl'; return { m, ol, U };
}

const I = new M4(), ONE = new V3(1, 1, 1);
export function makeHuman(o = {}) {
  o = { c1: 0xf2f4f8, c2: 0xf2f4f8, c3: 0x1c4f97, skin: 0xe0ac88, lod: 0, ...o }; const L = lib[o.model]; if (!L) throw new Error('loadHumans が先: ' + o.model); const J = L.J, R = L.rest, HL = L.hand;
  const g = new THREE.Group(), X = L.meta.X || [], NB = 22 + X.length, bones = Array.from({ length: NB }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; g.add(b); return b; }), AM = L.meta.anime ? animeMats(L, o) : null, mesh = new THREE.SkinnedMesh(L.geos[Math.min(o.lod, L.geos.length - 1)], AM ? AM.m : humanMat(L, o));
  g.add(mesh); mesh.bind(new THREE.Skeleton(bones, bones.map(() => I.clone())), I.clone()); mesh.frustumCulled = false; mesh.castShadow = o.shadow !== false; mesh.receiveShadow = !!o.recv && !AM;
  const line = AM && o.line !== false ? new THREE.SkinnedMesh(mesh.geometry, AM.ol) : null; if (line) { g.add(line); line.bind(mesh.skeleton, I.clone()); line.frustumCulled = false; }
  const prop = new THREE.Group(); prop.matrixAutoUpdate = false; prop.visible = false; g.add(prop); if (o.prop) prop.add(o.prop);
  const P = { hip: new V3(0, 0.9, 0), hipYaw: 0, lean: 0, twist: 0, roll: 0, headYaw: 0, headPitch: 0, L: new V3(-0.25, 0.85, -0.1), R: new V3(0.25, 0.85, -0.1), fL: new V3(-0.12, 0, 0), fR: new V3(0.12, 0, 0), yL: 0.12, yR: -0.12, tL: 0, tR: 0, elbow: new V3(0, -1, 0.5), knee: new V3(0, 0.1, -1), prop: new V3(), propQ: new Q4() };
  const rot = Array.from({ length: NB }, () => new Q4()), pos = Array.from({ length: NB }, () => new V3()), _p = new V3(), _q = new Q4(), _r = new Q4(), _e = new THREE.Euler(), a1 = new V3(), a2 = new V3(), a3 = new V3(), a4 = new V3(), a5 = new V3(), a6 = new V3(), q1 = new Q4(), q2 = new Q4(), t0 = new Q4(), pole = new V3();
  // 骨 i を、もとの付け根 J[i] が pos[i] に来て rot[i] だけ回った状態にする
  const put = (i) => { _p.copy(J[i]).applyQuaternion(rot[i]).negate().add(pos[i]); bones[i].matrix.compose(_p, rot[i], ONE); bones[i].matrixWorldNeedsUpdate = true; }, child = (i, par, out) => out.subVectors(J[i], J[par]).applyQuaternion(rot[par]).add(pos[par]);
  // 揺れる髪：骨の先を質点として追いかけさせる（部屋の座標で計算するので、横移動でも揺れる）
  const SP = X.map((x) => ({ par: x.par, k: x.k, d: new V3(...x.tip).sub(new V3(...x.head)), len: new V3(...x.tip).distanceTo(new V3(...x.head)), p: null, q: new V3(), c: null, m: 0 })), s1 = new V3(), s2 = new V3(), s3 = new V3(), gq = new Q4(); X.forEach((x, i) => { const s = SP[i], t = new V3(...x.tip).sub(J[3]); s.c = new V3(t.x, 0, t.z).normalize(); s.m = t.dot(s.c) - 0.012; }); /* 体の外側の向きと、離れておく距離 */ let sT = 0, blink = 2 + Math.random() * 3, eEye = 0, eMouth = 0;
  const lq = new Q4(), lp = new V3(1e3, 0, 0), swing = (fix) => {
    const now = o.clock ? o.clock() : performance.now() / 1000, dt = fix || clamp(now - sT, 0, 0.2); sT = now; gq.copy(g.quaternion); if (lq.angleTo(gq) > 0.6 || lp.distanceTo(g.position) > 0.5) for (const s of SP) s.p = null; /* 急に向きや場所が変わったら合わせ直す */ lq.copy(gq); lp.copy(g.position); const n = Math.max(1, Math.round(dt * 90)), h = dt / n;
    SP.forEach((s, j) => { const i = 22 + j; child(i, s.par, pos[i]); s1.copy(pos[i]).applyQuaternion(gq).add(g.position); s2.copy(s.d).applyQuaternion(rot[s.par]).multiplyScalar(0.2).add(_p.copy(s.d).applyAxisAngle(UP, P.hipYaw + P.twist).multiplyScalar(0.8)).setLength(s.len).applyQuaternion(gq); /* 頭が傾いても、ほぼ真下に垂れる */ s3.copy(s1).add(s2);
      if (!s.p || s.p.distanceTo(s3) > 1) { s.p = s3.clone(); s.q.set(0, 0, 0); } /* s.q は速さ */
      for (let k = 0; k < n; k++) { _p.subVectors(s3, s.p).multiplyScalar(s.k * 900); _p.y -= 2.2; s.q.addScaledVector(_p, h).multiplyScalar(Math.exp(-6.5 * h)); s.p.addScaledVector(s.q, h); _p.subVectors(s.p, s3); if (_p.length() > s.len * 0.5) { s.p.copy(s3).add(_p.setLength(s.len * 0.5)); s.q.multiplyScalar(0.6); } _p.subVectors(s.p, s1).setLength(s.len); s.p.copy(s1).add(_p); }
      a1.copy(s.p).sub(g.position).applyQuaternion(_q.copy(gq).invert()); a3.copy(s.c).applyQuaternion(rot[3]); const e = s.m - a4.subVectors(a1, pos[3]).dot(a3); if (e > 0 && a1.y < pos[4].y + 0.03) { a1.addScaledVector(a3, e); s.p.copy(a1).applyQuaternion(gq).add(g.position); }
      a1.sub(pos[i]).normalize(); a2.copy(s.d).applyQuaternion(rot[s.par]).normalize(); rot[i].setFromUnitVectors(a2, a1).multiply(rot[s.par]); put(i); });
    if ((blink -= dt) < 0) blink = Math.random() < 0.2 ? 0.22 : 2 + Math.random() * 3.5; AM.U.uEx.value.set(blink < 0.11 ? 1 : eEye, eMouth);
  };
  const axis = new V3(); // 持っている棒の向き
  const F = { g, mesh, P, bones, prop, wL: new V3(), wR: new V3(), held: false, grips: o.grips ?? 'LR', palm: o.palm || {}, L,
    arm(s) {
      const a = s < 0 ? 'L' : 'R', cl = B['cl' + a], ua = B['ua' + a], fa = B['fa' + a], ha = B['ha' + a], len = R.len[a], T = P[a], hd = HL[a], grip = F.held && F.grips.includes(a);
      child(cl, 3, pos[cl]); a1.copy(R['cl' + a]).applyQuaternion(rot[3]).add(pos[cl]); a2.subVectors(T, a1).normalize(); a3.set(0, 1, 0).applyQuaternion(rot[3]); const up = clamp(a2.dot(a3) + 0.35, 0, 1.3) * 0.42; a4.set(0, 0, -1).applyQuaternion(rot[3]); const fw = clamp(a2.dot(a4) - 0.2, -0.6, 1) * 0.28;
      rot[cl].copy(rot[3]).premultiply(q1.setFromAxisAngle(a4, -s * -up)).premultiply(q1.setFromAxisAngle(a3, s * fw)); child(ua, cl, pos[ua]); const sh = pos[ua];
      pole.set(P.elbow.x + s * 0.5, P.elbow.y, P.elbow.z).applyQuaternion(t0); a6.copy(T); let sl = 0;
      for (let k = 0; k < (grip ? 5 : 1); k++) {
        if (grip) { // 手首の位置は、にぎった手の中心が棒に乗るように決める
          a5.copy(T).sub(P.prop); const u = a5.dot(axis) + sl; a5.copy(P.prop).addScaledVector(axis, u); a4.subVectors(k ? pos[ha] : T, k ? pos[fa] : sh); a4.normalize(); const ax = a4.dot(axis); a4.addScaledVector(axis, -ax).normalize().addScaledVector(axis, clamp(ax * 0.7, -0.55, 0.55)).normalize(); // 指の付け根の向き（棒に対して少しななめも許す）
          _y.copy(a4); _z.crossVectors(_y, axis).multiplyScalar(s < 0 ? 1 : -1); q2.copy(basis(_y.clone(), _z.clone(), q1)).multiply(R.q['ha' + a]); a6.copy(hd.grip).applyQuaternion(q2).negate().add(a5);
        }
        a3.subVectors(a6, sh); const m = (len.ua + len.fa) * 0.985, ov = a3.length() - m; if (grip && ov > 0 && k < 4) { const w = a3.dot(axis); sl -= Math.sign(w) * Math.min(Math.abs(w), ov * a3.length() / Math.max(0.12, Math.abs(w))); /* 届かないときは棒に沿って手をすべらせる */ } if (a3.length() > m) a6.copy(sh).addScaledVector(a3, m / a3.length()); joint(sh, a6, len.ua, len.fa, pole, pos[fa]); pos[ha].copy(a6);
      }
      a1.subVectors(pos[fa], sh); a2.subVectors(pos[ha], pos[fa]); a3.subVectors(pos[ha], sh).normalize(); a4.copy(a1).addScaledVector(a3, -a1.dot(a3)); if (a4.lengthSq() < 1e-6) a4.copy(pole);
      basis(a1, a4, rot[ua]).multiply(R.q['ua' + a]); basis(a2, a4, rot[fa]).multiply(R.q['fa' + a]);
      if (!grip) { q2.copy(rot[fa]); const pm = F.palm[a]; if (pm) { a5.set(...pm).applyQuaternion(t0); a4.copy(a2).normalize(); a4.y += F.palmUp ?? 0.6; basis(a4, a5, q1); q2.copy(q1).multiply(R.q['ha' + a]); } else { a5.copy(hd.P).applyQuaternion(rot[fa]); a4.copy(hd.F).applyQuaternion(rot[fa]); a4.lerp(_p.copy(a2).normalize(), 0.5); a5.lerp(_p.set(-s, 0, 0.25).applyQuaternion(t0), 0.55); basis(a4, a5, q1); q2.copy(q1).multiply(R.q['ha' + a]); } }
      rot[ha].copy(q2); // 前腕は手のひねりの半分だけ回す
      _q.copy(rot[fa]).invert().premultiply(q2); a2.normalize(); let w = 2 * Math.atan2(_q.x * a2.x + _q.y * a2.y + _q.z * a2.z, _q.w); w = Math.atan2(S(w), C(w)); rot[fa].premultiply(q1.setFromAxisAngle(a2, w * 0.5));
      put(cl); put(ua); put(fa); put(ha); (s < 0 ? F.wL : F.wR).copy(pos[ha]);
    },
    leg(s) {
      const a = s < 0 ? 'L' : 'R', T = s < 0 ? P.fL : P.fR, yaw = P.hipYaw + (s < 0 ? P.yL : P.yR), tilt = s < 0 ? P.tL : P.tR, th = B['th' + a], sh = B['sh' + a], ft = B['ft' + a], to = B['to' + a], len = R.len[a]; child(th, 0, pos[th]);
      a1.set(0, len.an, 0); if (tilt < 0) { a1.set(0, 0, -0.13); a2.set(0, len.an, 0.13).applyAxisAngle(_x.set(1, 0, 0), tilt); a1.add(a2); } else a1.applyAxisAngle(_x.set(1, 0, 0), tilt); a1.applyAxisAngle(UP, yaw).add(T); a3.subVectors(a1, pos[th]); const m = (len.th + len.sh) * 0.997; if (a3.length() > m) a1.copy(pos[th]).addScaledVector(a3, m / a3.length());
      pole.copy(P.knee).applyAxisAngle(UP, P.hipYaw + (s < 0 ? P.yL : P.yR) * 0.6); joint(pos[th], a1, len.th, len.sh, pole, pos[sh]); pos[ft].copy(a1);
      a4.set(0, 0, -1).applyAxisAngle(UP, yaw * 0.6 + P.hipYaw * 0.4); a2.subVectors(pos[sh], pos[th]); basis(a2, a4, rot[th]).multiply(R.q['th' + a]); a2.subVectors(pos[ft], pos[sh]); a4.set(0, 0, -1).applyAxisAngle(UP, yaw); a4.y = 0.001; if (Math.abs(a2.clone().normalize().dot(a4)) > 0.9) a4.set(0, 1, 0); basis(a2, a4, rot[sh]).multiply(R.q['sh' + a]);
      rot[ft].setFromEuler(_e.set(tilt, yaw, 0, 'YXZ')); child(to, ft, pos[to]); rot[to].setFromEuler(_e.set(tilt < 0 ? tilt * 0.35 : tilt, yaw, 0, 'YXZ')); put(th); put(sh); put(ft); put(to);
    },
    solve() {
      t0.setFromEuler(_e.set(-P.lean, P.hipYaw + P.twist, P.roll, 'YXZ')); _q.setFromAxisAngle(UP, P.hipYaw); axis.copy(UP).applyQuaternion(P.propQ);
      pos[0].copy(P.hip); pos[0].y += J[0].y - 0.9; rot[0].copy(_q).slerp(t0, 0.32); put(0); for (const [i, k] of [[1, 0.55], [2, 0.8], [3, 1]]) { child(i, i - 1, pos[i]); rot[i].copy(_q).slerp(t0, k); put(i); }
      q2.setFromEuler(_e.set(P.headPitch, P.hipYaw + P.twist * 0.4 + P.headYaw, 0, 'YXZ')); child(4, 3, pos[4]); rot[4].copy(t0).slerp(q2, 0.5); put(4); child(5, 4, pos[5]); rot[5].copy(q2); put(5);
      F.arm(-1); F.arm(1); F.leg(-1); F.leg(1); prop.visible = F.held; if (F.held) { prop.matrix.compose(P.prop, P.propQ, ONE); prop.matrixWorldNeedsUpdate = true; } F.held = !!o.keep; if (AM) swing(); return F;
    },
    settle(sec = 1) { if (AM) for (let t = 0; t < sec; t += 0.04) swing(0.04); return F; }, face(eye = 0, mouth = eye) { eEye = eye; eMouth = mouth; return F; }, /* 0 ふつう・1 笑い・2 くやしい */ gaze(x = 0, y = 0) { if (AM) AM.U.uGz.value.set(clamp(x, -1, 1) * 0.026, clamp(y, -1, 1) * 0.018); return F; },
    stand(t = 0) { const b = S(t * 2) * 0.006; P.hip.set(0, 0.9 + b, 0); P.hipYaw = P.twist = P.roll = P.headYaw = P.headPitch = 0; P.lean = 0.04; P.L.set(-0.29, 0.9 + b, -0.08); P.R.set(0.29, 0.9 + b, -0.08); P.fL.set(-0.13, 0, 0); P.fR.set(0.13, 0, 0); P.yL = 0.16; P.yR = -0.16; P.tL = P.tR = 0; return F; },
    crouch(d = 0.2, w = 0.24, t = 0) { F.stand(t); P.hip.y = 0.9 - d; P.hip.z = 0.08 + d * 0.3; P.lean = 0.35 + d; P.headPitch = -0.02; P.fL.x = -w; P.fR.x = w; P.yL = 0.3; P.yR = -0.3; P.L.set(-0.2, 0.62 - d * 0.4, -0.42); P.R.set(0.2, 0.62 - d * 0.4, -0.42); return F; },
    run(ph, k = 1) { const a = S(ph), c = C(ph); P.hip.set(0, 0.87 + Math.abs(c) * 0.05 * k, 0); P.hipYaw = -a * 0.12 * k; P.twist = a * 0.34 * k; P.roll = 0; P.lean = 0.2 * k + 0.04; P.headYaw = 0; P.headPitch = 0; P.yL = 0.06; P.yR = -0.06; P.fL.set(-0.09, Math.max(0, c) * 0.34 * k, a * 0.44 * k); P.fR.set(0.09, Math.max(0, -c) * 0.34 * k, -a * 0.44 * k); P.tL = -Math.max(0, a) * 0.8 * k; P.tR = -Math.max(0, -a) * 0.8 * k; P.L.set(-0.27 + Math.max(0, a) * 0.1, 1.06 + a * 0.12 * k, -0.1 - a * 0.3 * k); P.R.set(0.27 - Math.max(0, -a) * 0.1, 1.06 - a * 0.12 * k, -0.1 + a * 0.3 * k); return F; },
    skate(ph, k = 1) { const a = S(ph), l = Math.max(0, a), r = Math.max(0, -a); P.hip.set(a * -0.05 * k, 0.8, 0.02); P.hipYaw = 0; P.twist = a * 0.12 * k; P.roll = a * 0.06 * k; P.lean = 0.5; P.headPitch = -0.05; P.headYaw = 0; P.fL.set(-0.14 - l * 0.26 * k, l * 0.1 * k, 0.06 + l * 0.42 * k); P.fR.set(0.14 + r * 0.26 * k, r * 0.1 * k, 0.06 + r * 0.42 * k); P.yL = 0.15 + l * 0.6 * k; P.yR = -0.15 - r * 0.6 * k; P.tL = -l * 0.35 * k; P.tR = -r * 0.35 * k; return F; },
    hold(a, b, roll = 0) { P.prop.copy(a); a1.subVectors(b, a).normalize(); P.propQ.setFromUnitVectors(UP, a1); if (roll.isVector3) { a2.copy(roll).addScaledVector(a1, -roll.dot(a1)).normalize().negate(); P.propQ.setFromRotationMatrix(_m.makeBasis(a3.crossVectors(a1, a2), a1, a2)); } else if (roll) P.propQ.multiply(q1.setFromAxisAngle(UP, roll)); F.held = true; return F; } };
  F.low = { get visible() { return mesh.geometry === L.geos[0]; }, set visible(v) { mesh.geometry = L.geos[v ? Math.min(o.lod, L.geos.length - 1) : L.geos.length - 1]; if (line) line.geometry = mesh.geometry; } }; // K.lowHide に入れると、重い端末で軽い形に変わる
  F.stand().solve(); return F;
}
