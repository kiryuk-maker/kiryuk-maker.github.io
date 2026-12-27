// 峠の景色：道・地形・木・建物。光は Blender で焼いたもの（太陽・空・明かり）を時刻に合わせて混ぜる
import * as THREE from '../kit/vendor/three.module.js';
import { loadBin, loadTex, U as DU } from '../demae/world.js?v=20261228real1';
import { T, at, setTrack, dir } from './track.js?v=20261228real1';
export { at };
const V = new URL(import.meta.url).searchParams.get('v') || '1', url = (f) => new URL(`./data/${f}?v=${V}`, import.meta.url).href, C3 = (...a) => new THREE.Color(...a), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const U = { uTex: DU.uTex, uTx: { value: null }, uLR: { value: null }, uLT: { value: null }, uSun: { value: C3() }, uSky: { value: C3() }, uLamp: { value: C3() }, uFog: { value: C3() }, uTop: { value: C3() }, uMid: { value: C3() }, uGlow: { value: C3() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uNight: { value: 0 }, uExp: { value: 1 }, uFar: { value: 450 }, uT: { value: 0 }, uHP: { value: new THREE.Vector3(0, -99, 0) }, uHD: { value: new THREE.Vector3(0, 0, -1) }, uHK: { value: 0 }, uWet: { value: 0 } };
const TONE = 'vec3 tone(vec3 c){c=max(vec3(0.),c*uExp);return clamp((c*(2.12*c+.032))/(c*(2.22*c+.59)+.14),0.,1.);}', dec = 'vec3 dec(vec3 q){return q*q*vec3(2.,1.,1.6);}';
const HEAD = 'uniform vec3 uSun,uSky,uLamp,uFog,uGlow,uSunDir,uHP,uHD;uniform float uExp,uFar,uNight,uHK,uT;' + TONE + dec + `
vec3 beam(vec3 p){vec3 d=p-uHP;float l=length(d);d/=max(l,.01);vec3 s=normalize(cross(uHD,vec3(0.,1.,0.)));vec2 q=vec2(dot(d,s),d.y+.035);float a=exp(-pow(q.x*3.4,2.))*exp(-pow(q.y*7.5,2.))*step(0.,dot(d,uHD));return vec3(2.9,2.6,2.0)*uHK*a*smoothstep(1.5,7.,l)*(26./(l+14.))*exp(-l*.012);}
vec3 fogc(vec3 c,vec3 p){vec3 v=p-cameraPosition;float d=length(v),f=1.-exp(-pow(d/uFar,1.5)*2.2);f*=clamp(1.15-(p.y-10.)*.006,.35,1.);float s=pow(max(0.,dot(v/d,uSunDir)),5.);return mix(c,uFog+uGlow*s*.45,clamp(f,0.,1.));}`;
let SCN = null, HT = null; export const scene = () => SCN;
const OFF = (w, b) => { const a = [-(w + 6), -(w + 3), -(w + 0.5), -w, 0, w, w + 0.5, w + 3, w + 6]; return b ? a.map((x) => clamp(x, -(w + 0.9), w + 0.9)) : a; }, OZ = [-2.2, -0.06, 0, 0, 0, 0, 0, -0.06, -2.2], LW = 25;
const loadTrack = async () => setTrack(await (await fetch(url('track.json'))).json());
// 路面の光（影の絵を読む）：[太陽, 空, 明かり]
let LP = null; const LS = [1024, 256]; export function lightAt(s, d, o = [1, 1, 0]) { if (!LP) return o; if (dir() < 0) { s = -s; d = -d; } const n = T.n; let u = (((s / T.ds) % n) + n) % n; const per = n / 4, r = Math.min(3, Math.floor(u / per)), x = Math.round((u - r * per) / per * (LS[0] - 1)), v = (r + clamp(d / LW + 0.5, 0.05, 0.95)) / 4, y = clamp(Math.round((1 - v) * LS[1]), 0, LS[1] - 1), q = (y * LS[0] + clamp(x, 0, LS[0] - 1)) * 4, a = LP[q] / 255, b = LP[q + 1] / 255, c = LP[q + 2] / 255; o[0] = Math.min(1.1, a * a * 2 / 0.62); o[1] = b * b; o[2] = c * c * 1.6; return o; }
const img = async (f) => createImageBitmap(await (await fetch(url(f))).blob(), { colorSpaceConversion: 'none' });
async function lm(f) { const im = await img(f), t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return [t, im]; }
async function tex2(R, low) { const im = await img('tex2.webp'), S = low ? 256 : 512, N = 4, c = document.createElement('canvas'); c.width = S; c.height = S * N; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, S, S * N); const d = new Uint8Array(x.getImageData(0, 0, S, S * N).data.buffer), t = new THREE.DataArrayTexture(d, S, S, N); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); t.needsUpdate = true; U.uTx.value = t; }

const RF = {};
async function realMaterials(R) {
  const names = { asphalt:'asphalt', asphaltN:'asphalt-normal', asphaltR:'asphalt-rough', forest:'forest', forestN:'forest-normal', floor:'forest-leaves', rock:'rock', rockN:'rock-normal', bark:'bark', barkN:'bark-normal', foil:'foliage', fir:'fir', skyDay:'sky-day', skyDusk:'sky-dusk', skyNight:'sky-night', asphaltFine:'asphalt-fine', asphaltFineN:'asphalt-fine-normal', woodTown:'wood-town', woodTownN:'wood-town-normal', plasterTown:'plaster-town', plasterTownN:'plaster-town-normal', roofTown:'roof-town', roofTownN:'roof-town-normal', pavingTown:'paving-town', pavingTownN:'paving-town-normal' };
  const loader=new THREE.TextureLoader();
  await Promise.all(Object.entries(names).map(async ([k,n])=>{
    const t=await loader.loadAsync(url('real/'+n+'.webp'));
    t.wrapS=THREE.RepeatWrapping; t.wrapT=k.startsWith('sky')?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;
    t.colorSpace=k.endsWith('N')||k==='asphaltR'?THREE.NoColorSpace:THREE.SRGBColorSpace;
    t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=Math.min(12,R.capabilities.getMaxAnisotropy());t.needsUpdate=true;
    (U['uPhoto'+k] ||= {value:null}).value=t;RF[k]=t;
  }));
  const r=await fetch(url('real/plants.json.gz'));if(!r.ok)throw new Error('plant assets '+r.status);
  RF.plants=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
}
const photoHead = 'uniform sampler2D uPhotoasphalt,uPhotoasphaltN,uPhotoasphaltR,uPhotoasphaltFine,uPhotoasphaltFineN,uPhotoforest,uPhotoforestN,uPhotofloor,uPhotorock,uPhotorockN;';
const normalHead = `
vec3 surfaceNormal(vec3 N, vec3 p, vec2 q, vec3 nm, float k){
  vec3 dp1=dFdx(p),dp2=dFdy(p);vec2 duv1=dFdx(q),duv2=dFdy(q);
  vec3 dp2perp=cross(dp2,N), dp1perp=cross(N,dp1);
  vec3 T=dp2perp*duv1.x+dp1perp*duv2.x,B=dp2perp*duv1.y+dp1perp*duv2.y;
  float invmax=inversesqrt(max(max(dot(T,T),dot(B,B)),.00000001));
  return normalize(N+T*invmax*nm.x*k+B*invmax*nm.y*k);
}
vec3 triMap(sampler2D sm,vec3 p,vec3 n,float scale){
  vec3 b=pow(abs(n),vec3(3.));b/=max(.0001,b.x+b.y+b.z);
  return texture2D(sm,p.zy*scale).rgb*b.x+texture2D(sm,p.xz*scale).rgb*b.y+texture2D(sm,p.xy*scale).rgb*b.z;
}
`;

const heightAt = (x, z) => { const { x0, y0, g, nx, ny } = SCN.ter, u = clamp((x - x0) / g, 0, nx - 1.01), v = clamp((-z - y0) / g, 0, ny - 1.01), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, H = HT; return (H[j * nx + i] * (1 - a) + H[j * nx + i + 1] * a) * (1 - b) + (H[(j + 1) * nx + i] * (1 - a) + H[(j + 1) * nx + i + 1] * a) * b; }; export { heightAt };

function roadMesh(G) {
  const n = T.n, br = (i) => { const [a, b] = SCN.br; return a <= b ? i >= a && i <= b : i >= a || i <= b; }, mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'attribute vec4 aR;varying vec3 vW,vN;varying vec2 vL;varying vec4 vR;void main(){vW=position;vN=normal;vL=uv;vR=aR;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `precision highp sampler2DArray;uniform sampler2DArray uTx;uniform sampler2D uLR;uniform float uWet;varying vec3 vW,vN;varying vec2 vL;varying vec4 vR;${HEAD}${photoHead}${normalHead}
void main(){
  vec3 L=dec(texture2D(uLR,vec2(vL.x,1.-vL.y)).rgb);
  float s=vR.x,d=vR.y,w=vR.z,k=vR.w,ad=abs(d),aa=fwidth(d)*.8+.012;vec2 q=vec2(d,s);
  vec2 aq=q*.53, gq=vW.xz*.48;
  vec3 a1=texture2D(uPhotoasphaltFine,aq).rgb,a2=texture2D(uPhotoasphaltFine,q.yx*.16+vec2(.21,.37)).rgb;
  float coarse=texture(uTx,vec3(q*.041,1.)).g;
  vec3 as=a1*(.79+.21*clamp(dot(a2,vec3(.333))*4.2,0.,1.3));
  vec2 crackUV=mat2(.75,-.66,.66,.75)*q*.36;float crackArea=smoothstep(.56,.69,texture(uTx,vec3(q*.019+.1,1.)).r);
  as=mix(as,texture2D(uPhotoasphalt,crackUV).rgb,crackArea*.46);
  float tire=exp(-pow((ad-w*.35)/.24,2.))*.62+exp(-pow((ad-w*.64)/.34,2.))*.48;
  as*=1.-.20*tire;as*=.86+.14*coarse;
  // Weathered asphalt repairs use actual aggregate surface variation.
  float repairMix=smoothstep(.48,.67,coarse)*smoothstep(.20,.41,a2.r);as=mix(as,as*.77,repairMix*.54);
  vec3 floorA=texture2D(uPhotoforest,gq).rgb, floorB=texture2D(uPhotofloor,gq*.66+.1).rgb;
  float noise=texture(uTx,vec3(vW.xz*.021,1.)).r;
  vec3 ground=mix(floorA,floorB,smoothstep(.33,.62,noise));ground=mix(ground,vec3(dot(ground,vec3(.25,.64,.11))),.22)*(.63+.20*noise);
  float on=1.-smoothstep(w+.38-aa,w+.54+aa,ad);vec3 c=mix(ground,as,on);
  float wear=.73+.27*smoothstep(.20,.78,coarse)*(.75+.25*smoothstep(.055,.18,a1.r));
  float ln=smoothstep(.09+aa,.09-aa*.15,abs(ad-(w-.35)));c=mix(c,vec3(.69,.68,.62),ln*wear*.90);
  float ds=step(fract(s/9.),.55);float ce=smoothstep(.075+aa,.075-aa*.15,ad)*mix(ds,1.,step(.012,abs(k)));
  c=mix(c,mix(vec3(.72,.70,.62),vec3(.73,.39,.045),step(.012,abs(k))),ce*wear*.92);
  float kb=smoothstep(.0135,.0165,abs(k))*step(0.,-d*sign(k)*-1.)*smoothstep(w-.05,w,ad)*(1.-smoothstep(w+.85,w+.9,ad));
  c=mix(c,mix(vec3(.48,.035,.018),vec3(.63,.64,.60),step(.5,fract(s/3.))),kb*step(.5,on+step(ad,w+.9)));
  float lf=texture2D(uPhotofloor,gq*1.13+.4).r;
  float lk=smoothstep(.14,.33,lf)*smoothstep(w*.72,w+.42,ad+(noise-.5)*1.18)*on;
  c=mix(c,floorB*.88,lk*.69);
  vec3 N=normalize(vN);if(N.y<0.)N=-N;
  vec3 normRoad=mix(texture2D(uPhotoasphaltFineN,aq).rgb,texture2D(uPhotoasphaltN,crackUV).rgb,crackArea*.35)*2.-1.,normGround=texture2D(uPhotoforestN,gq).rgb*2.-1.;
  N=surfaceNormal(N,vW,mix(gq,aq,on),mix(normGround,normRoad,on),mix(.65,.82,on));
  vec3 v=normalize(cameraPosition-vW);float nl=max(.0,dot(N,uSunDir));
  vec3 li=uSun*L.x*(.62+.50*nl)+uSky*L.y*(.64+.30*N.y)+uLamp*L.z+beam(vW);
  float rough=texture2D(uPhotoasphaltR,aq*.86).r*.50+.40;
  float fr=pow(1.-max(0.,dot(v,N)),5.)*on;vec3 r=reflect(-v,N);float sp=pow(max(0.,dot(r,uSunDir)),mix(72.,9.,rough));
  vec3 o=c*li+(uSun*L.x*sp*.020+uSky*L.y*fr*.035+uLamp*L.z*fr*.19)*on;
  gl_FragColor=vec4(tone(fogc(o,vW)),1.);
#include <colorspace_fragment>
}`, side: THREE.DoubleSide }), per = n / 4, CH = 20;
  for (let r = 0; r < 4; r++) for (let c = 0; c * CH < per; c++) { const p = [], uv = [], ar = [], ix = [], q = {}; for (let j = c * CH; j <= Math.min(per, (c + 1) * CH); j++) { const i = (r * per + j) % n, b = br(i), of = OFF(T.w[i], b), nx = -T.fz[i], nz = T.fx[i]; for (let m = 0; m < 9; m++) { const d = of[m], z = b && Math.abs(d) > T.w[i] + 0.6 ? -0.05 : OZ[m]; p.push(T.x[i] + nx * d, T.y[i] + d * T.b[i] + z, T.z[i] + nz * d); uv.push((1 + 2046 * j / per) / 2048, (r + d / LW + 0.5) / 4); ar.push((r * per + j) * T.ds, d, T.w[i], T.k[i]); } } const m = Math.min(per, (c + 1) * CH) - c * CH; for (let j = 0; j < m; j++) for (let k = 0; k < 8; k++) { const a = j * 9 + k; ix.push(a, a + 1, a + 10, a, a + 10, a + 9); } void q;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aR', new THREE.Float32BufferAttribute(ar, 4)); g.setIndex(ix); g.computeVertexNormals(); const me = new THREE.Mesh(g, mat); me.renderOrder = 1; G.add(me); }
}
function terrain(G, holes) {
  const { x0, y0, g, nx, ny } = SCN.ter, N = new Float32Array(nx * ny * 3); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = HT[j * nx + Math.max(0, i - 1)], b = HT[j * nx + Math.min(nx - 1, i + 1)], c = HT[Math.max(0, j - 1) * nx + i], d = HT[Math.min(ny - 1, j + 1) * nx + i], x = (a - b) / (2 * g), z = (d - c) / (2 * g), l = Math.hypot(x, 1, z), q = (j * nx + i) * 3; N[q] = x / l; N[q + 1] = 1 / l; N[q + 2] = z / l; }
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vW,vN;varying vec2 vL;void main(){vW=position;vN=normal;vL=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `precision highp sampler2DArray;uniform sampler2DArray uTx;uniform sampler2D uLT;varying vec3 vW,vN;varying vec2 vL;${HEAD}${photoHead}${normalHead}
void main(){
  vec3 L=dec(texture2D(uLT,vec2(vL.x,1.-vL.y)).rgb),N=normalize(vN);if(N.y<0.)N=-N;
  vec2 uv=vW.xz*.48;vec3 soil=texture2D(uPhotoforest,uv).rgb,leaves=texture2D(uPhotofloor,uv*.63+.12).rgb;
  float noise=texture(uTx,vec3(vW.xz*.013,1.)).r*.64+texture(uTx,vec3(vW.xz*.045,1.)).r*.36;
  vec3 c=mix(soil,leaves,smoothstep(.27,.60,noise));c=mix(c,vec3(dot(c,vec3(.25,.64,.11))),.24)*(.57+.24*noise);
  vec3 rk=triMap(uPhotorock,vW,N,.31),rk2=triMap(uPhotorock,vW+vec3(7.2,.12,2.9),N,.102);
  rk*=.74+.26*clamp(dot(rk2,vec3(1.5)),.4,1.5);
  float slope=1.-smoothstep(.49,.80,N.y+(noise-.5)*.24);c=mix(c,rk,slope);
  vec3 nf=texture2D(uPhotoforestN,uv).rgb*2.-1.;vec3 nr=triMap(uPhotorockN,vW,N,.31)*2.-1.;
  N=surfaceNormal(N,vW,uv,mix(nf,nr,slope),.68);
  float nd=max(.04,dot(N,uSunDir));vec3 li=uSun*L.x*(.49+.64*nd)+uSky*L.y*(.58+.31*max(0.,N.y))+uLamp*L.z+beam(vW);
  gl_FragColor=vec4(tone(fogc(c*li,vW)),1.);
#include <colorspace_fragment>
}` }), S = 24; for (let bj = 0; bj < ny - 1; bj += S) for (let bi = 0; bi < nx - 1; bi += S) { const w = Math.min(S, nx - 1 - bi), h = Math.min(S, ny - 1 - bj), p = [], u = [], nn = [], ix = []; for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const a = (bj + j) * nx + bi + i; p.push(x0 + (bi + i) * g, HT[a], -(y0 + (bj + j) * g)); u.push((bi + i) / (nx - 1), (bj + j) / (ny - 1)); nn.push(N[a * 3], N[a * 3 + 1], N[a * 3 + 2]); } for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (holes[(bj + j) * (nx - 1) + bi + i]) continue; const a = j * (w + 1) + i; ix.push(a, a + 1, a + w + 2, a, a + w + 2, a + w + 1); } if (!ix.length) continue; const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); e.setIndex(ix); const m = new THREE.Mesh(e, mat); m.renderOrder = 2; G.add(m); }
}
const OVS = (inst) => `attribute vec2 aLE;attribute vec3 aLit;attribute vec3 aTint;varying vec2 vU;varying vec3 vLit,vTint,vW;varying float vL,vE;uniform float uT;${dec}
${inst ? 'attribute vec4 iP;attribute vec3 iL;' : ''}
void main(){vec3 p=position;vLit=dec(aLit);${inst ? 'float sw=smoothstep(1.,7.,p.y);p*=iP.w;p.xz+=vec2(sin(uT*1.6+iP.x*.3+p.y*.4),cos(uT*1.3+iP.z*.3))*.10*sw;p+=iP.xyz;vLit*=dec(iL)*vec3(1.6,1.25,1.);' : ''}vW=p;vU=uv;vTint=pow(aTint*1.25,vec3(2.2));vL=aLE.x;vE=aLE.y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const OFS = `precision highp sampler2DArray;uniform sampler2DArray uTex;varying vec2 vU;varying vec3 vLit,vTint,vW;varying float vL,vE;${HEAD}${normalHead} uniform sampler2D uPhotowoodTown,uPhotowoodTownN,uPhotoplasterTown,uPhotoplasterTownN,uPhotoroofTown,uPhotoroofTownN,uPhotopavingTown,uPhotopavingTownN,uPhotorock,uPhotorockN;
void main(){float L=floor(vL+.5);vec3 t=texture(uTex,vec3(vU,L)).rgb;vec3 nm=vec3(0.5,0.5,1.);float useN=0.;vec3 photo=t;if(L==1.){photo=texture2D(uPhotowoodTown,vU).rgb;nm=texture2D(uPhotowoodTownN,vU).rgb;useN=.76;float l=dot(photo,vec3(.25,.64,.11));t=mix(t,t*clamp(l*3.3,.48,1.52),.78);}else if(L==2.){photo=texture2D(uPhotoplasterTown,vU).rgb;nm=texture2D(uPhotoplasterTownN,vU).rgb;useN=.68;t=mix(t,photo,.80);}else if(L==3.){photo=texture2D(uPhotoroofTown,vU).rgb;nm=texture2D(uPhotoroofTownN,vU).rgb;useN=.50;float l=dot(photo,vec3(.25,.64,.11));t=mix(t,t*clamp(l*4.2,.40,1.35),.64);}else if(L==4.){photo=texture2D(uPhotopavingTown,vU).rgb;nm=texture2D(uPhotopavingTownN,vU).rgb;useN=.72;t=mix(t,photo*1.18,.75);}else if(L==5.){photo=texture2D(uPhotorock,vU*.64).rgb;nm=texture2D(uPhotorockN,vU*.64).rgb;useN=.76;t=mix(t,photo*1.2,.80);}vec3 al=t*vTint;vec3 li=uSun*vLit.x+uSky*vLit.y+uLamp*vLit.z+beam(vW)*.8;vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));vec3 vd=normalize(cameraPosition-vW);n*=dot(n,vd)<0.?-1.:1.;n=surfaceNormal(n,vW,vU,nm*2.-1.,useN);float gloss=(L==1.||L==3.||L==5.||L==13.)?.10:.018;vec3 c=al*li*(.80+.30*max(.05,dot(n,uSunDir)))+uSun*vLit.x*pow(max(0.,dot(n,normalize(vd+uSunDir))),55.)*gloss;float em=vE*(L==7.||L==8.?smoothstep(.25,.7,t.r):1.);c+=al*em*mix(vec3(.42,.40,.36),vec3(2.35,1.75,1.15),uNight)*(L==0.?1.25:1.);if(L==11.){vec3 v=normalize(vW-cameraPosition);c+=al*uSun*vLit.x*pow(max(0.,dot(v,uSunDir)),3.)*.9;}
gl_FragColor=vec4(tone(fogc(c,vW)),1.);
#include <colorspace_fragment>
}`;
const objMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: OVS(false), fragmentShader: OFS, side: THREE.DoubleSide }), treeMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: OVS(true), fragmentShader: OFS, side: THREE.DoubleSide });
function glows(list) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = list.length; g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((q) => q.slice(0, 4))), 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(list.map((q) => q[4])), 1)); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 iA;attribute float iB;varying vec2 q;varying vec3 vC;uniform float uNight,uFar;void main(){q=position.xy;vec4 w=viewMatrix*vec4(iA.xyz,1.);float d=-w.z;w.xy+=q*iA.w;w.z+=.35;vC=mix(vec3(1.,.30,.12),vec3(1.,.62,.26),iB)*(.08+.46*uNight)*(1.-smoothstep(uFar*.3,uFar*.7,d));gl_Position=projectionMatrix*w;}', fragmentShader: 'varying vec2 q;varying vec3 vC;void main(){float r=1.-min(1.,length(q));gl_FragColor=vec4(vC*r*r*r,1.);}' })); m.frustumCulled = false; m.renderOrder = 9; return m; }
// 木：40m 四方の区画ごとに、近い区画は細かい形・遠い区画は粗い形で描く
const trees = { cells: [], near: [], far: [], tiny: [] };

const plantVS=`attribute float aPlant;attribute vec4 iP;attribute vec3 iL;varying vec2 vUv;varying vec3 vW,vN,vL;varying float vPlant,vRand,vY;uniform float uT;
void main(){
  float q=fract(sin(dot(iP.xz,vec2(12.9898,78.233)))*43758.5453);float ang=q*6.2831853;mat2 rot=mat2(cos(ang),-sin(ang),sin(ang),cos(ang));
  vec3 p=position;vec3 n=normal;p.xz=rot*p.xz;n.xz=rot*n.xz;
  float sw=smoothstep(1.,8.,p.y);vY=p.y;p.xz*=.92+.18*fract(q*8.73);
  p.xz+=vec2(sin(uT*1.42+iP.x*.29+p.y*.34),cos(uT*1.21+iP.z*.27+p.y*.31))*.055*sw;
  p*=iP.w;p+=iP.xyz;vW=p;vUv=uv;vN=n;vL=iL*iL*vec3(2.,1.,1.6);vPlant=aPlant;vRand=q;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const plantFS=`varying vec2 vUv;varying vec3 vW,vN,vL;varying float vPlant,vRand,vY;uniform sampler2D uPhotobark,uPhotobarkN,uPhotofoil,uPhotofir;uniform vec3 uLeafColor;uniform float uIsFir,uLeafLOD;${HEAD}${normalHead}
void main(){
  vec3 n=normalize(vN),v=normalize(cameraPosition-vW);if(dot(n,v)<0.)n=-n;float nd=max(.0,dot(n,uSunDir)),hemi=clamp(n.y*.45+.55,.25,1.);
  vec3 al;vec3 li;
  if(vPlant<.5){
    al=texture2D(uPhotobark,vUv).rgb*(.76+.35*vRand);n=surfaceNormal(n,vW,vUv,texture2D(uPhotobarkN,vUv).rgb*2.-1.,.65);nd=max(0.,dot(n,uSunDir));
    float ao=smoothstep(-.2,1.,vY)*.24+.76;
    li=(uSun*vL.x*(.20+.82*nd)+uSky*vL.y*(.49+.42*hemi)+uLamp*vL.z+beam(vW)*.85)*ao;
  }else{
    vec4 f=uIsFir>.5?texture2D(uPhotofir,vUv):texture2D(uPhotofoil,vUv);
    if(f.a<mix(.45,.26,uLeafLOD))discard;
    float lum=dot(f.rgb,vec3(.25,.63,.12));
    al=uLeafColor*clamp(lum*5.0,.27,1.59)*(.82+.28*vRand);
    float wrap=.25+.75*abs(dot(n,uSunDir));float back=pow(max(.0,dot(-v,uSunDir)),2.);
    li=uSun*vL.x*(wrap*.68+back*.23)+uSky*vL.y*(.65+.21*hemi)+uLamp*vL.z+beam(vW)*.45;
   }
   gl_FragColor=vec4(tone(fogc(al*li,vW)),1.);
   #include <colorspace_fragment>
}`;
const PLANT_COLORS=[[.074,.145,.052],[.057,.100,.035],[.34,.064,.014],[.42,.165,.024],[.47,.29,.034],[.11,.16,.046],[.092,.17,.035]];
function nearestRoad(x,z) {
  let best=1e20,idx=0;for(let i=0;i<T.n;i+=2){let d=(x-T.x[i])**2+(z-T.z[i])**2;if(d<best){best=d;idx=i;}}
  return Math.sqrt(best)-T.w[idx];
}
function triangulatedHeight(x,z){
 const {x0,y0,g,nx,ny}=SCN.ter,u=clamp((x-x0)/g,0,nx-1.001),v=clamp((-z-y0)/g,0,ny-1.001),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*nx+i;
 return a>b?HT[k]*(1-a)+HT[k+1]*(a-b)+HT[k+nx+1]*b:HT[k]*(1-b)+HT[k+nx]*(b-a)+HT[k+nx+1]*a;
}
function understory(){
 const all=SCN.trees.slice();
 const h=(n)=>{const x=Math.sin(n*91.345+31.233)*43758.5453;return x-Math.floor(x);};
 for(let i=0;i<SCN.trees.length;i++){
   const t=SCN.trees[i];if(t[0]>=5||h(i*7+1)>.70||nearestRoad(t[1],t[3])>25)continue;
   const n=h(i*7+2)<.45?1:2;
   for(let j=0;j<n;j++){
    const a=h(i*7+j*2+3)*6.28318,r=.8+h(i*7+j*2+4)*2.4,x=t[1]+Math.cos(a)*r,z=t[3]+Math.sin(a)*r,dy=triangulatedHeight(x,z);
    if(nearestRoad(x,z)<2.5||Math.abs(dy-t[2])>1.3)continue;
    all.push([5,x,dy-.035,z,.44+.87*h(i*13+j*3),Math.min(220,t[5]*.92),t[6]*.95,t[7]]);
   }
 }
 return all;
}
function rootShadows(G,all) {
 const p=[],uv=[],ix=[];
 for(const t of all){if(t[0]===5)continue;const s=.67*t[4]+.22,x=t[1],z=t[3];if(Math.abs(triangulatedHeight(x,z)-t[2])>.9)continue;
   const b=p.length/3;for(const q of [[-1,-1],[1,-1],[1,1],[-1,1]]){const X=x+q[0]*s,Z=z+q[1]*s;p.push(X,triangulatedHeight(X,Z)+.052,Z);uv.push(...q);}ix.push(b,b+1,b+2,b,b+2,b+3);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,side:THREE.DoubleSide,
  vertexShader:'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float uNight;varying vec2 vU;varying vec3 vW;void main(){float f=(1.-smoothstep(.08,1.,length(vU)))*(1.-smoothstep(65.,115.,distance(vW,cameraPosition)));gl_FragColor=vec4(.018,.023,.020,f*(.32+.13*uNight));}'}));m.renderOrder=4;G.add(m);
}
function treeSetup(G,D) {
  void D;const cell=25,M=new Map(),visualTrees=understory();rootShadows(G,visualTrees);G.userData.realEnvironment={sourceTrees:SCN.trees.length,visualPlants:visualTrees.length,understory:visualTrees.length-SCN.trees.length,clearance:visualTrees.slice(SCN.trees.length).reduce((v,t)=>Math.min(v,nearestRoad(t[1],t[3])),Infinity),lodTriangles:Object.fromEntries(Object.entries(RF.plants).map(([k,v])=>[k,v.p.length/9]))};
  for(const t of visualTrees){const key=Math.floor(t[1]/cell)+','+Math.floor(t[3]/cell);if(!M.has(key))M.set(key,{x:0,y:0,z:0,n:0,t:[]});const c=M.get(key);c.t.push(t);c.x+=t[1];c.y+=t[2];c.z+=t[3];c.n++;}
  for(const c of M.values()){c.x/=c.n;c.y/=c.n;c.z/=c.n;c.s=new THREE.Sphere(new THREE.Vector3(c.x,c.y+5,c.z),cell*.80+7);trees.cells.push(c);}
  const cnt=[0,0,0,0,0,0,0];visualTrees.forEach(t=>cnt[t[0]]++);
  for(let lod=0;lod<3;lod++)for(let k=0;k<7;k++){
    const src=RF.plants[k+':'+lod],g=new THREE.InstancedBufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(src.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(src.n,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(src.uv,2));g.setAttribute('aPlant',new THREE.Float32BufferAttribute(src.m,1));
    const m=Math.max(1,cnt[k]),p=new THREE.InstancedBufferAttribute(new Float32Array(m*4),4),l=new THREE.InstancedBufferAttribute(new Uint8Array(m*3),3,true);
    p.setUsage(THREE.DynamicDrawUsage);l.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iP',p);g.setAttribute('iL',l);g.instanceCount=0;
    const mat=new THREE.ShaderMaterial({uniforms:{...U,uLeafColor:{value:C3(...PLANT_COLORS[k])},uIsFir:{value:k<2?1:0},uLeafLOD:{value:lod/2}},vertexShader:plantVS,fragmentShader:plantFS,side:THREE.DoubleSide});
    const me=new THREE.Mesh(g,mat);me.frustumCulled=false;me.renderOrder=3;G.add(me);trees[['near','far','tiny'][lod]].push({me,p,l,n:0});
  }
}

const chunks = []; const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sp = new THREE.Sphere(); export const TQ = { near: 40, mid: 92, far: 390 };
export function updateTrees(cam, mirror = 1) { const cx = cam.position.x * mirror, cz = cam.position.z, cy = cam.position.y; pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm); for (const m of chunks) { const b = m.geometry.boundingSphere; m.visible = Math.hypot(b.center.x - cx, b.center.z - cz) - b.radius < TQ.far * 0.8; } for (const a of [trees.near, trees.far, trees.tiny]) for (const q of a) q.n = 0; for (const c of trees.cells) { sp.center.set(c.s.center.x * mirror, c.s.center.y, c.s.center.z); sp.radius = c.s.radius; const d = Math.hypot(c.x - cx, c.y - cy, c.z - cz); if (d > TQ.far + 26 || !fr.intersectsSphere(sp)) continue; const L = d < TQ.near ? trees.near : d < TQ.mid ? trees.far : trees.tiny; for (const t of c.t) { if (t[0] === 5 && d > TQ.near * 1.5) continue; const td=Math.hypot(t[1]-cx,t[2]-cy,t[3]-cz),LL=td<TQ.near?trees.near:td<TQ.mid?trees.far:trees.tiny; const q = LL[t[0]] || trees.far[t[0]], i = q.n++; q.p.array[i * 4] = t[1]; q.p.array[i * 4 + 1] = t[2]; q.p.array[i * 4 + 2] = t[3]; q.p.array[i * 4 + 3] = t[4]; q.l.array[i * 3] = t[5]; q.l.array[i * 3 + 1] = t[6]; q.l.array[i * 3 + 2] = t[7]; } } for (const a of [trees.near, trees.far, trees.tiny]) for (const q of a) { q.me.geometry.instanceCount = q.n; q.me.visible = q.n > 0; if (q.n) { q.p.clearUpdateRanges(); q.p.addUpdateRange(0, q.n * 4); q.l.clearUpdateRanges(); q.l.addUpdateRange(0, q.n * 3); q.p.needsUpdate = q.l.needsUpdate = true; } } }
export function skyMesh() {
  const m=new THREE.Mesh(new THREE.SphereGeometry(900,56,32),new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*mat3(modelMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}',fragmentShader:`varying vec3 d;uniform vec3 uFog,uGlow;uniform float uNight;uniform sampler2D uPhotoskyDay,uPhotoskyDusk,uPhotoskyNight;
  void main(){
    vec3 v=normalize(d);float az=atan(v.x,-v.z),e=v.y;
    vec2 q=vec2(az/6.2831853+.58,asin(clamp(e,-1.,1.))/3.14159265+.5);
    vec2 dx=dFdx(q),dy=dFdy(q);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);vec3 day=textureGrad(uPhotoskyDay,q,dx,dy).rgb,dusk=textureGrad(uPhotoskyDusk,q+vec2(.22,0),dx,dy).rgb,night=textureGrad(uPhotoskyNight,q+vec2(-.11,0),dx,dy).rgb;
    vec3 c=uNight<.4?mix(day,dusk,clamp(uNight/.4,0.,1.)):mix(dusk,night,clamp((uNight-.4)/.6,0.,1.));
    // Mix the lower hemisphere into aerial perspective; never tile the photographed foreground road.
    vec3 fog=uFog*mix(.72,.40,uNight);c=mix(fog,c,smoothstep(-.16,-.015,e));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`}));
  m.frustumCulled=false;m.renderOrder=20;return m;
}
function water(G) { const [x, y, z] = SCN.water, i = (SCN.br[0] + SCN.br[1]) >> 1, m = new THREE.Mesh(new THREE.PlaneGeometry(26, 190, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vW;varying vec2 q;void main(){q=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `precision highp sampler2DArray;uniform sampler2DArray uTx;uniform vec3 uTop,uMid;varying vec3 vW;varying vec2 q;${HEAD}
void main(){float a=texture(uTx,vec3(q*vec2(3.,20.)+vec2(0.,uT*.22),1.)).r,b=texture(uTx,vec3(q*vec2(7.,46.)+vec2(.3,uT*.35),1.)).g;vec3 v=normalize(cameraPosition-vW);float f=.08+.8*pow(1.-clamp(v.y,0.,1.),4.);vec3 c=mix(vec3(.03,.13,.15),vec3(.10,.30,.30),a)*(uSky+uSun*.35);c=mix(c,uMid*.9+uGlow*.2,f);c+=(uSky+uSun)*smoothstep(.80,.98,a*.5+b*.6)*.5;gl_FragColor=vec4(tone(fogc(c,vW)),1.);
#include <colorspace_fragment>
}` })); m.position.set(x, y, z); m.rotation.y = Math.atan2(T.fx[i], T.fz[i]) + Math.PI / 2; m.renderOrder = 4; G.add(m); }
export async function build(R, low, tick = (p) => p) {
  const [, sc, hb, r, t, o, tr, detail] = await Promise.all([tick(loadTrack()), tick(fetch(url('scene.json')).then((q) => q.json())), tick(fetch(url('terrain.bin')).then((q) => new Response(q.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())), tick(lm('lm_road.webp')), tick(lm('lm_ter.webp')), tick(loadBin('obj', url('obj.bin'))), tick(loadBin('trees', url('trees.bin'))), tick(loadBin('obj-detail', url('obj-detail.bin'))), tick(loadTex(R, low)), tick(tex2(R, low)), tick(realMaterials(R))]);
  SCN = sc; const { nx, ny, lo, hi } = sc.ter, q = new Uint16Array(hb, 0, nx * ny); HT = new Float32Array(nx * ny); for (let i = 0; i < q.length; i++) HT[i] = lo + q[i] / 65535 * (hi - lo); U.uLR.value = r[0]; U.uLT.value = t[0]; const c = document.createElement('canvas'); [c.width, c.height] = LS; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(r[1], 0, 0, ...LS); LP = x.getImageData(0, 0, ...LS).data; U.uSunDir.value.set(...sc.sun).normalize();
  const G = new THREE.Group(); roadMesh(G); terrain(G, new Uint8Array(hb, nx * ny * 2)); for (const g of [...o.geos, ...detail.geos]) { g.computeBoundingSphere(); const m = new THREE.Mesh(g, objMat); m.renderOrder = 0; G.add(m); chunks.push(m); } G.add(glows(o.meta.glow)); treeSetup(G, tr); water(G); G.sky = skyMesh(); G.add(G.sky); return G;
}
const K = { // 時刻
  day: { sun: [2.12, 1.91, 1.62], sky: [0.66, 0.76, 0.92], lamp: 0.35, fog: [0.57, 0.66, 0.75], top: [0.10, 0.30, 0.74], mid: [0.40, 0.68, 1.0], glow: [1.0, 0.86, 0.6], night: 0, exp: 1.0, hk: 0 },
  dusk: { sun: [2.80, 1.56, 0.80], sky: [0.57, 0.55, 0.77], lamp: 0.65, fog: [0.62, 0.50, 0.47], top: [0.16, 0.15, 0.44], mid: [0.92, 0.46, 0.42], glow: [1.35, 0.60, 0.24], night: 0.40, exp: 1.02, hk: 0.35 },
  night: { sun: [0.18, 0.25, 0.40], sky: [0.09, 0.13, 0.27], lamp: 1.25, fog: [0.035, 0.047, 0.086], top: [0.014, 0.022, 0.09], mid: [0.06, 0.08, 0.25], glow: [0.10, 0.10, 0.2], night: 1, exp: 1.15, hk: 2.1 },
};
export function setTime(n) { const k = K[n]; for (const [u, a] of [[U.uSun, k.sun], [U.uSky, k.sky], [U.uFog, k.fog], [U.uTop, k.top], [U.uMid, k.mid], [U.uGlow, k.glow]]) u.value.setRGB(...a); U.uLamp.value.setRGB(2.5 * k.lamp, 1.30 * k.lamp, 0.52 * k.lamp); U.uNight.value = k.night; U.uExp.value = k.exp; U.uHK.value = k.hk; return k; }
