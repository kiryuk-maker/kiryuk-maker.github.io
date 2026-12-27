// 温泉街の描画：Blender で作って光を焼き込んだ区画をつなげる。太陽・空・提灯の 3 つの光を時刻で混ぜる
import * as THREE from '../kit/vendor/three.module.js';
const V = new URL(import.meta.url).searchParams.get('v') || '1', url = (f) => new URL(`./data/${f}?v=${V}`, import.meta.url).href, C3 = (h) => new THREE.Color(h), lerp = (a, b, t) => a + (b - a) * t;
export const U = { uT: { value: 0 }, uTex: { value: null }, uSun: { value: C3(0) }, uSky: { value: C3(0) }, uLamp: { value: C3(0) }, uFog: { value: C3(0) }, uFar: { value: 105 }, uBend: { value: new THREE.Vector2(0, 0.00085) }, uTop: { value: C3(0) }, uMid: { value: C3(0) }, uGlow: { value: C3(0) }, uNight: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, 0.3, -1) }, uExp: { value: 1 }, uFever: { value: 0 } };
// 遠くほど下がり、ゆるく曲がる道（頂点シェーダーと同じ式を人や物の位置にも使う）
export const bend = (z) => { const d = Math.max(0, -z); return [U.uBend.value.x * d * d, -U.uBend.value.y * d * d]; };
export const BEND = 'uniform vec2 uBend;vec4 bendV(vec4 v){float d=max(0.,-v.z);v.x+=uBend.x*d*d;v.y-=uBend.y*d*d;return v;}';
const TONE = 'vec3 tone(vec3 c){c*=uExp;c=c*(1.+c*.16)/(1.+c*.62);return clamp(c*1.14,0.,1.);}';
const VS = `attribute vec2 aLE;attribute vec3 aLit;attribute vec3 aTint;varying vec2 vU;varying vec3 vLit,vTint,vW;varying float vL,vE;${BEND}
#ifdef INST
attribute vec4 iPos;
#endif
void main(){vec3 p=position;
#ifdef INST
float c=cos(iPos.w),s=sin(iPos.w);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iPos.xyz;
#endif
vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vU=uv;vLit=aLit*aLit;vTint=pow(aTint*1.25,vec3(2.2));vL=aLE.x;vE=aLE.y;gl_Position=projectionMatrix*viewMatrix*bendV(w);}`;
const FS = `precision highp sampler2DArray;uniform sampler2DArray uTex;uniform vec3 uSun,uSky,uLamp,uFog,uTop,uGlow,uSunDir;uniform float uFar,uT,uExp,uNight,uFade;varying vec2 vU;varying vec3 vLit,vTint,vW;varying float vL,vE;${TONE}
void main(){float L=floor(vL+.5);vec3 t=texture(uTex,vec3(vU,L)).rgb,al=t*vTint;vec3 sh=vLit*vec3(2.,1.,1.6);
vec3 li=uSun*sh.x+uSky*sh.y+uLamp*sh.z;vec3 c=al*li;float em=vE*(L==7.||L==8.?smoothstep(.25,.7,t.r):1.);c+=al*em*mix(vec3(.42,.40,.36),vec3(2.35,1.75,1.15),uNight)*(L==0.?1.25:1.);
// Material-specific reflection, not a uniform metallic glare. Derivatives use actual surface orientation.
if(L==1.||L==3.||L==4.||L==5.||L==13.){
  vec3 vd=normalize(cameraPosition-vW), n=normalize(cross(dFdx(vW),dFdy(vW))); n*=dot(n,vd)<0.?-1.:1.;
  float f=pow(1.-max(dot(n,vd),0.),5.), rough=L==3.?24.:L==4.?16.:10.;
  float h=pow(max(dot(n,normalize(vd+uSunDir)),0.),rough);
  float k=L==4.?.11:L==3.?.085:.036;
  c+=uSun*sh.x*h*k*(.40+.60*dot(t,vec3(.333)));
  c+=(uLamp*sh.z*.26+uGlow*.075+uSky*sh.y*.055)*f*t*(L==4.?1.:.35);
}
float d=max(0.,-vW.z);float f=smoothstep(uFar*.18,uFar,d);c=mix(c,uFog,f*f*(3.-2.*f));gl_FragColor=vec4(tone(c),1.);
#include <colorspace_fragment>
}`;
const cache = {};
export const worldMat = (inst = false) => cache[+inst] ||= new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, defines: inst ? { INST: 1 } : {}, side: THREE.DoubleSide });
export async function loadBin(name, src = url(name + '.bin')) { // src: ほかのゲームの置き場所
  const r = await fetch(src); if (!r.ok) throw new Error(name + ' ' + r.status); const buf = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), h = new Uint32Array(buf, 0, 2), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, h[1]))), o0 = 8 + h[1];
  const geos = meta.parts.map((P) => {
    const n = P.n, d = new DataView(buf, o0 + P.o, n * 20), pos = new Float32Array(n * 3), le = new Uint8Array(n * 4), uv = new Float32Array(n * 2), lit = new Uint8Array(n * 4), tint = new Uint8Array(n * 4), b = new Uint8Array(buf, o0 + P.o, n * 20), s = [0, 1, 2].map((k) => (P.hi[k] - P.lo[k]) / 65535);
    for (let i = 0; i < n; i++) { const q = i * 20, x = P.lo[0] + d.getUint16(q, true) * s[0], y = P.lo[1] + d.getUint16(q + 2, true) * s[1], z = P.lo[2] + d.getUint16(q + 4, true) * s[2]; pos[i * 3] = x; pos[i * 3 + 1] = z; pos[i * 3 + 2] = -y; le[i * 4] = b[q + 6]; le[i * 4 + 1] = b[q + 7]; uv[i * 2] = d.getInt16(q + 8, true) / 1024; uv[i * 2 + 1] = d.getInt16(q + 10, true) / 1024; for (let k = 0; k < 3; k++) { lit[i * 4 + k] = b[q + 12 + k]; tint[i * 4 + k] = b[q + 16 + k]; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const u = new Float32Array(n * 2); for (let i = 0; i < n; i++) { u[i * 2] = le[i * 4]; u[i * 2 + 1] = le[i * 4 + 1] / 255; } g.setAttribute('aLE', new THREE.BufferAttribute(u, 2)); g.setAttribute('aLit', new THREE.BufferAttribute(lit, 4, true)); g.setAttribute('aTint', new THREE.BufferAttribute(tint, 4, true));
    const ib = o0 + P.o + n * 20; g.setIndex(new THREE.BufferAttribute(P.big ? new Uint32Array(buf.slice(ib, ib + P.t * 12)) : new Uint16Array(buf.slice(ib, ib + P.t * 6)), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  });
  return { meta, geos };
}
export async function loadTex(renderer, low) {
  const touch = matchMedia('(pointer: coarse)').matches || innerWidth < 600;
  const requestedLow = low || new URLSearchParams(location.search).get('quality') === 'low';
  let hd = true, im;
  try { const r = await fetch(url('tex_hd.webp')); if (!r.ok) throw new Error(r.status); im = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }); if (im.width !== im.height || im.width % 4 !== 0) throw new Error('Invalid HD atlas'); }
  catch (_) { hd = false; im = await createImageBitmap(await (await fetch(url('tex.webp'))).blob(), { colorSpaceConversion: 'none' }); }
  const N = 16, S = requestedLow ? 256 : hd && !touch ? 1024 : 512;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
  const data = new Uint8Array(S * S * N * 4), n = hd ? im.width / 4 : im.height / N;
  for (let k = 0; k < N; k++) {
    x.clearRect(0,0,S,S); x.drawImage(im, hd ? (k%4)*n : 0, hd ? Math.floor(k/4)*n : k*n, hd ? n : im.width,n,0,0,S,S);
    const d = x.getImageData(0,0,S,S).data;
    for (let y=0;y<S;y++) data.set(d.subarray((S-1-y)*S*4,(S-y)*S*4),(k*S+y)*S*4);
  }
  im.close?.();
  const t = new THREE.DataArrayTexture(data,S,S,N); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.minFilter=THREE.LinearMipmapLinearFilter; t.magFilter=THREE.LinearFilter; t.generateMipmaps=true; t.anisotropy=Math.min(requestedLow?4:12,renderer.capabilities.getMaxAnisotropy()); t.needsUpdate=true; U.uTex.value=t; return t;
}
// 提灯・行灯のにじみ
export function glowMesh(list) {
  const n = list.length, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; g.setAttribute('iG', new THREE.InstancedBufferAttribute(new Float32Array(list.flat()), 5 - 1 + 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3, -15), 30);
  g.deleteAttribute('iG'); g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((q) => q.slice(0, 4))), 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(list.map((q) => q[4])), 1));
  const m = new THREE.Mesh(g, glowMesh.m ||= new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 iA;attribute float iB;varying vec2 q;varying vec3 vC;uniform float uNight,uFar;${BEND}void main(){q=position.xy;vec4 w=modelMatrix*vec4(iA.xyz,1.);float d=max(0.,-w.z);w=viewMatrix*bendV(w);w.xy+=q*iA.w;w.z+=.35;vC=mix(vec3(1.,.30,.12),vec3(1.,.62,.26),iB)*(.10+.42*uNight)*(1.-smoothstep(uFar*.4,uFar*.95,d));gl_Position=projectionMatrix*w;}`, fragmentShader: 'varying vec2 q;varying vec3 vC;void main(){float r=1.-min(1.,length(q));gl_FragColor=vec4(vC*r*r*r,1.);}' })); return m;
}
// 空：時刻で変わる色・太陽・月・星・雲・遠い山なみ
export function skyMesh() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}', fragmentShader: `varying vec3 d;uniform vec3 uTop,uMid,uFog,uGlow,uSunDir;uniform float uT,uNight,uExp;${TONE}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}float fb(vec2 p){return ns(p)*.5+ns(p*2.1+3.)*.27+ns(p*4.3+7.)*.15+ns(p*8.7)*.08;}
void main(){vec3 v=normalize(d);float e=v.y,az=atan(v.x,-v.z);vec3 c=mix(uFog,uMid,smoothstep(0.,.20,e));c=mix(c,uTop,smoothstep(.12,.75,e));float s=max(0.,dot(v,uSunDir));c+=uGlow*(pow(s,7.)*.55+pow(s,60.)*.6+smoothstep(.9990,.9994,s)*2.5)*(1.-uNight);
vec3 md=normalize(vec3(.42,.46,-1.));float mm=dot(v,md);c+=uNight*(vec3(.95,.93,.80)*smoothstep(.99885,.9991,mm)*(.85+.15*ns(v.xy*60.))+vec3(.30,.34,.5)*pow(max(0.,mm),40.)*.5);
vec2 sp=vec2(az*42.,e*60.);float st=step(.986,h2(floor(sp)))*smoothstep(.32,.0,length(fract(sp)-.5));c+=st*uNight*smoothstep(.12,.4,e)*(.6+.4*sin(uT*2.+h2(floor(sp)+3.)*40.));
if(e>.02){vec2 q=vec2(az*2.2+uT*.006,e*9.);float f=fb(q+fb(q*.6)*.8),k=smoothstep(.50,.66,f)*smoothstep(.05,.18,e)*smoothstep(.85,.35,e);vec3 cl=mix(uMid*1.12+uGlow*.30,vec3(1.)*mix(1.15,.22,uNight)+uGlow*.25,smoothstep(.55,.80,f));c=mix(c,cl,k*.72);}
for(int i=0;i<3;i++){float g=float(i),a=az*(3.2-g*.55)+g*4.7,h=.150-.040*g+(.060-.010*g)*(ns(vec2(a,g))-.5)*2.+.022*ns(vec2(a*4.,g+5.))+.008*ns(vec2(a*11.,g));if(i==0)h=max(h,.30-.46*pow(abs(az+.32),.66)+.004*ns(vec2(az*60.,2.)));float k=smoothstep(h+.002,h-.002,e);vec3 mc=mix(uFog,mix(uMid*vec3(.46,.56,.86),uTop*.7,.45),.48+.17*g);if(i==0)mc=mix(mc,mix(vec3(.95,.96,1.)*mix(1.,.22,uNight),mc,.25),smoothstep(.185+.025*ns(vec2(az*40.,1.)),.215,e));c=mix(c,mix(mc,uFog,smoothstep(h,-.02,e)*.7),k);}
gl_FragColor=vec4(tone(c),1.);
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = -10; return m;
}
// 時刻（0 昼すぎ → 1 夕焼け → 2 夜 → 3 明け方 → 4 = 0）
const K = [
  { sun: [2.65, 2.36, 1.90], sky: [0.82, 1.02, 1.32], lamp: 0.10, fog: [0.74, 0.88, 1.0], top: [0.13, 0.36, 0.80], mid: [0.42, 0.70, 1.0], glow: [1.0, 0.86, 0.6], night: 0, exp: 1.0, ch: [1.0, 1.0, 1.0], sd: [0.5, 0.62, -1] },
  { sun: [3.5, 1.72, 0.80], sky: [0.92, 0.70, 0.98], lamp: 0.62, fog: [1.0, 0.60, 0.40], top: [0.20, 0.17, 0.46], mid: [0.95, 0.46, 0.44], glow: [1.25, 0.55, 0.22], night: 0.35, exp: 1.02, ch: [1.0, 0.92, 0.88], sd: [0.28, 0.13, -1] },
  { sun: [0.16, 0.24, 0.52], sky: [0.20, 0.27, 0.62], lamp: 1.30, fog: [0.20, 0.20, 0.44], top: [0.018, 0.028, 0.11], mid: [0.085, 0.10, 0.30], glow: [0.55, 0.28, 0.20], night: 1, exp: 1.1, ch: [0.86, 0.83, 0.94], sd: [0.28, -0.2, -1] },
  { sun: [1.7, 1.25, 1.25], sky: [0.74, 0.78, 1.10], lamp: 0.42, fog: [0.94, 0.76, 0.80], top: [0.20, 0.34, 0.68], mid: [0.72, 0.62, 0.82], glow: [1.1, 0.62, 0.52], night: 0.25, exp: 1.0, ch: [0.97, 0.93, 0.97], sd: [-0.4, 0.12, -1] },
];
export const chTint = new THREE.Color(1, 1, 1);
export function setTime(t) {
  t = ((t % 4) + 4) % 4; const a = K[Math.floor(t)], b = K[(Math.floor(t) + 1) % 4]; let f = t % 1; f = f < 0.45 ? 0 : (f - 0.45) / 0.55; f = f * f * (3 - 2 * f); const c = (u, k) => u.value.setRGB(lerp(a[k][0], b[k][0], f), lerp(a[k][1], b[k][1], f), lerp(a[k][2], b[k][2], f));
  c(U.uSun, 'sun'); c(U.uSky, 'sky'); c(U.uFog, 'fog'); c(U.uTop, 'top'); c(U.uMid, 'mid'); c(U.uGlow, 'glow'); const l = lerp(a.lamp, b.lamp, f); U.uLamp.value.setRGB(2.5 * l, 1.30 * l, 0.52 * l); U.uNight.value = lerp(a.night, b.night, f); U.uExp.value = lerp(a.exp, b.exp, f); chTint.setRGB(...[0, 1, 2].map((i) => lerp(a.ch[i], b.ch[i], f))); U.uSunDir.value.set(...[0, 1, 2].map((i) => lerp(a.sd[i], b.sd[i], f))).normalize();
}
