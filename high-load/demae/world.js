// 温泉街の描画：Blender で作って光を焼き込んだ区画をつなげる。太陽・空・提灯の 3 つの光を時刻で混ぜる
import * as THREE from '../kit/vendor/three.module.js';
const V = new URL(import.meta.url).searchParams.get('v') || '1', url = (f) => new URL(`./data/${f}?v=${V}`, import.meta.url).href, C3 = (h) => new THREE.Color(h), lerp = (a, b, t) => a + (b - a) * t;
export const U = { uT: { value: 0 }, uTex: { value: null }, uSun: { value: C3(0) }, uSky: { value: C3(0) }, uLamp: { value: C3(0) }, uFog: { value: C3(0) }, uFar: { value: 105 }, uBend: { value: new THREE.Vector2(0, 0.00085) }, uTop: { value: C3(0) }, uMid: { value: C3(0) }, uGlow: { value: C3(0) }, uNight: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, 0.3, -1) }, uExp: { value: 1 }, uFever: { value: 0 }, uRealTex: {value:null}, uRealN: {value:null}, uPhotoSkyDay: {value:null}, uPhotoSkyDusk: {value:null}, uPhotoSkyNight: {value:null} };
// 遠くほど下がり、ゆるく曲がる道（頂点シェーダーと同じ式を人や物の位置にも使う）
export const bend = (z) => { const d = Math.max(0, -z); return [U.uBend.value.x * d * d, -U.uBend.value.y * d * d]; };
export const BEND = 'uniform vec2 uBend;vec4 bendV(vec4 v){float d=max(0.,-v.z);v.x+=uBend.x*d*d;v.y-=uBend.y*d*d;return v;}';
const TONE = 'vec3 tone(vec3 c){c=max(vec3(0.),c*uExp);return clamp((c*(2.12*c+.032))/(c*(2.22*c+.59)+.14),0.,1.);}';
const VS = `attribute vec2 aLE;attribute vec3 aLit;attribute vec3 aTint;varying vec2 vU;varying vec3 vLit,vTint,vW,vLocal;varying float vL,vE;${BEND}
#ifdef INST
attribute vec4 iPos;
#endif
void main(){vec3 p=position;
#ifdef INST
float c=cos(iPos.w),s=sin(iPos.w);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iPos.xyz;
#endif
vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vLocal=position;vU=uv;vLit=aLit*aLit;vTint=pow(aTint*1.25,vec3(2.2));vL=aLE.x;vE=aLE.y;gl_Position=projectionMatrix*viewMatrix*bendV(w);}`;
// Local CC0 photo sky for visible atmosphere and approximate reflection.
export const PHOTO_SKY=`uniform sampler2D uPhotoSkyDay,uPhotoSkyDusk,uPhotoSkyNight;
vec3 photoSky(vec3 d,float night){
  vec3 v=normalize(d);float az=atan(v.x,-v.z),e=v.y;
  vec2 q=vec2(az/6.2831853+.58,asin(clamp(e,-1.,1.))/3.14159265+.5);
  vec2 dx=dFdx(q),dy=dFdy(q);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
  vec3 day=textureGrad(uPhotoSkyDay,q,dx,dy).rgb,dusk=textureGrad(uPhotoSkyDusk,q+vec2(.22,0),dx,dy).rgb,nt=textureGrad(uPhotoSkyNight,q-vec2(.11,0),dx,dy).rgb;
  return night<.35?mix(day,dusk,clamp(night/.35,0.,1.)):mix(dusk,nt,clamp((night-.35)/.65,0.,1.));
}`;
const MAT_PHOTO=`uniform highp sampler2DArray uRealTex,uRealN;
vec3 safeN(vec3 v){return v*inversesqrt(max(dot(v,v),.000000001));}
vec3 surfN(vec3 N,vec3 p,vec2 q,vec3 nm,float k){
  vec3 dp1=dFdx(p),dp2=dFdy(p);vec2 duv1=dFdx(q),duv2=dFdy(q);
  vec3 dp2perp=cross(dp2,N),dp1perp=cross(N,dp1);
  vec3 T=dp2perp*duv1.x+dp1perp*duv2.x,B=dp2perp*duv1.y+dp1perp*duv2.y;
  float iv=inversesqrt(max(.00000001,max(dot(T,T),dot(B,B))));
  return safeN(N+T*iv*nm.x*k+B*iv*nm.y*k);
}
float hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n21(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);}
float photolum(vec3 c){return dot(c,vec3(.25,.63,.12));}
vec3 triplanar(sampler2DArray map,vec3 p,vec3 n,float scale,float layer){
  vec3 b=pow(abs(n),vec3(3.));b/=max(.001,b.x+b.y+b.z);
  return texture(map,vec3(p.zy*scale,layer)).rgb*b.x+texture(map,vec3(p.xz*scale,layer)).rgb*b.y+texture(map,vec3(p.xy*scale,layer)).rgb*b.z;
}`;
const FS = `precision highp sampler2DArray;uniform sampler2DArray uTex;
uniform vec3 uSun,uSky,uLamp,uFog,uTop,uGlow,uSunDir;uniform float uFar,uT,uExp,uNight,uFade,uPropStyle;
varying vec2 vU;varying vec3 vLit,vTint,vW,vLocal;varying float vL,vE;
${TONE}${PHOTO_SKY}${MAT_PHOTO}
void main(){
 float L=floor(vL+.5);vec3 oldTex=texture(uTex,vec3(vU,L)).rgb,t=oldTex;
 vec3 vd=safeN(cameraPosition-vW),N=safeN(cross(dFdx(vW),dFdy(vW)));N*=dot(N,vd)<0.?-1.:1.;
 vec2 q=vU;float layer=-1.,strength=.65,rough=.83,metal=0.;
 if(L==1.){layer=0.;rough=.79;strength=.74;}
 else if(L==2.){layer=1.;rough=.92;strength=.68;}
 else if(L==3.){layer=2.;rough=.61;strength=.65;}
 else if(L==4.){layer=3.;q=vLocal.xz*.44;rough=.81;strength=.88;}
 else if(L==5.){layer=4.;rough=.87;strength=.78;}
 else if(L==6.||L==12.){layer=5.;q=vLocal.xz*.55;rough=.92;strength=.68;}
 else if(L==9.){layer=6.;rough=.91;strength=.76;}
 else if(L==13.){layer=7.;rough=.78;strength=.67;}
 // Preserve authored tile layout, tint and signage while introducing real photographed variation.
 if(layer>=0.){
   vec3 photo=texture(uRealTex,vec3(q,layer)).rgb,nm=texture(uRealN,vec3(q,layer)).rgb*2.-1.;
   N=surfN(N,vW,q,nm,strength);
   if(L==1.||L==3.||L==9.||L==13.){
     float a=clamp(photolum(photo)*(L==1.?3.35:L==3.?4.2:L==9.?4.0:2.7),.38,1.55);
     t=mix(oldTex,oldTex*a,.78);t*=mix(vec3(1.),clamp(photo/max(.025,photolum(photo)),.72,1.24),.24);
   }else if(L==4.){
     // Photographed cut-stone slabs, stable street-space texture, authored edge wear still retained.
     t=mix(oldTex*.42,photo*1.37,.71);
     t*=.82+.32*n21(vLocal.xz*.30);
   }else if(L==2.){
     t=mix(oldTex,photo,.84);
     t*=.86+.18*n21(vLocal.xy*.42+vLocal.zy*.67);
   }else if(L==5.){t=mix(oldTex*.55,photo*1.15,.77);}
   else {t=mix(oldTex*.45,photo,.78);}
 }else if(L==10.||L==11.){
   // Blossom/leaf silhouettes remain user-authored; irregular micro-shading avoids flat uniform color.
   float f=n21(vLocal.xz*14.+vLocal.xy*11.);t*=.81+.25*f;rough=.94;
 }
 // Prop-specific material parameters: not a uniform gloss over the world.
 // Straw bales in hand-cart and bamboo tray food use physical woven-wood grain.
 if(uPropStyle==1.&&L==0.&&vLocal.y>.84&&vTint.r>vTint.b*1.25){
   vec3 photo=triplanar(uRealTex,vLocal,N,3.7,7.);float l=photolum(photo);
   t*=clamp(l*3.0,.39,1.44);rough=.89;
 }
 if(uPropStyle==2.&&L==0.&&vE<.1){
   float lo=min(vTint.r,min(vTint.g,vTint.b)),hi=max(vTint.r,max(vTint.g,vTint.b));
   rough=vTint.r>vTint.g*1.6?.27:hi<.19?.66:hi>.75&&lo>.55?.69:.47;
   if(vTint.r>vTint.g*1.6)rough=.29;else if(vTint.r>vTint.b*1.5&&vTint.g>vTint.b*1.3){metal=.48;rough=.34;}
 }
 if(uPropStyle==3.&&L==0.){metal=.27;rough=.54;}
 if(uPropStyle==4.&&L==0.){rough=.34;metal=0.;}
 if(uPropStyle==5.&&L==0.){rough=.94;float f=n21(vLocal.xz*130.+vLocal.xy*105.);t*=.88+.20*f;}
 if(uPropStyle==6.&&L==0.){rough=vLocal.y<.08?.29:.81;}
 if(uPropStyle==7.&&L==0.){rough=.23;}
 if(uPropStyle==8.&&L==0.){rough=.86;float f=n21(vLocal.xz*48.+vLocal.xy*38.);t*=.93+.14*f;}
 if(uPropStyle==9.&&L==0.){rough=.24;metal=.85;}
 if(L==7.||L==8.||L==14.||L==15.)rough=.95; // preserve signs/noren and shoji painted design.
 vec3 al=t*vTint;vec3 sh=vLit*vec3(2.,1.,1.6);
 float nd=max(0.,dot(N,uSunDir));vec3 li=uSun*sh.x*(.70+.38*nd)+uSky*sh.y*(.83+.19*max(0.,N.y))+uLamp*sh.z;
 vec3 c=al*li*(1.-.43*metal);
 float fr=pow(1.-max(0.,dot(N,vd)),5.),spec=pow(max(0.,dot(N,safeN(vd+uSunDir))),mix(94.,5.,rough*rough));
 vec3 specColor=mix(vec3(.055,.055,.055),al,metal);
 c+=uSun*sh.x*spec*specColor*(.23+.72*(1.-rough));
 if(rough<.69){
   vec3 reflection=photoSky(reflect(-vd,N),uNight);c+=reflection*mix(vec3(.055,.055,.055),al,metal)*(.13+.52*fr)*(1.-rough)*(.30+.70*sh.y);
 }
 if(L==4.){
   c+=(uLamp*sh.z*.23+uSky*sh.y*.048+uGlow*.06)*fr*t;
 }
 float em=vE*(L==7.||L==8.?smoothstep(.25,.7,oldTex.r):1.);
 c+=al*em*mix(vec3(.42,.40,.36),vec3(2.35,1.75,1.15),uNight)*(L==0.?1.25:1.);
 float d=max(0.,-vW.z),f=smoothstep(uFar*.19,uFar,d);c=mix(c,uFog,f*f*(3.-2.*f));
 gl_FragColor=vec4(tone(c),1.);
 #include <colorspace_fragment>
}`;
const cache = {};
export const worldMat=(inst=false,style=0)=>cache[(+inst)+':'+style] ||= new THREE.ShaderMaterial({uniforms:{...U,uPropStyle:{value:style}},vertexShader:VS,fragmentShader:FS,defines:inst?{INST:1}:{},side:THREE.DoubleSide});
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
// Demae-only photographed albedo/normal maps; other games using loadTex do not load these.
export async function loadRealTex(renderer){
  const touch=matchMedia('(pointer: coarse)').matches||innerWidth<600;
  const S=touch?512:1024, names=['wood-town','plaster-town','roof-town','street-paving','rock','forest','bark','basket'],N=names.length;
  const c=document.createElement('canvas');c.width=c.height=S;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingQuality='high';
  const fill=async(normal)=>{
    const data=new Uint8Array(S*S*N*4);
    // Sequential decoded images keep peak memory lower; original shared atlas unchanged.
    for(let k=0;k<N;k++){
      const f='real/'+names[k]+(normal?'-normal':'')+'.webp';const r=await fetch(url(f));if(!r.ok)throw new Error(f+' '+r.status);
      const img=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none'});ctx.clearRect(0,0,S,S);ctx.drawImage(img,0,0,S,S);img.close?.();
      const d=ctx.getImageData(0,0,S,S).data;for(let y=0;y<S;y++)data.set(d.subarray((S-1-y)*S*4,(S-y)*S*4),(k*S+y)*S*4);
    }
    const t=new THREE.DataArrayTexture(data,S,S,N);t.colorSpace=normal?THREE.NoColorSpace:THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(12,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t;
  };
  U.uRealTex.value=await fill(false);U.uRealN.value=await fill(true);
  const loader=new THREE.TextureLoader();await Promise.all([['Day',U.uPhotoSkyDay],['Dusk',U.uPhotoSkyDusk],['Night',U.uPhotoSkyNight]].map(async([n,u])=>{
    const t=await loader.loadAsync(url('real/sky-'+n.toLowerCase()+'.webp'));t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;u.value=t;
  }));
}
// 提灯・行灯のにじみ
export function glowMesh(list) {
  const n = list.length, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; g.setAttribute('iG', new THREE.InstancedBufferAttribute(new Float32Array(list.flat()), 5 - 1 + 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3, -15), 30);
  g.deleteAttribute('iG'); g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((q) => q.slice(0, 4))), 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(list.map((q) => q[4])), 1));
  const m = new THREE.Mesh(g, glowMesh.m ||= new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 iA;attribute float iB;varying vec2 q;varying vec3 vC;uniform float uNight,uFar;${BEND}void main(){q=position.xy;vec4 w=modelMatrix*vec4(iA.xyz,1.);float d=max(0.,-w.z);w=viewMatrix*bendV(w);w.xy+=q*iA.w;w.z+=.35;vC=mix(vec3(1.,.30,.12),vec3(1.,.62,.26),iB)*(.10+.42*uNight)*(1.-smoothstep(uFar*.4,uFar*.95,d));gl_Position=projectionMatrix*w;}`, fragmentShader: 'varying vec2 q;varying vec3 vC;void main(){float r=1.-min(1.,length(q));gl_FragColor=vec4(vC*r*r*r,1.);}' })); return m;
}
// 空：時刻で変わる色・太陽・月・星・雲・遠い山なみ
export function skyMesh(){
 const m=new THREE.Mesh(new THREE.SphereGeometry(300,48,28),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}',fragmentShader:`varying vec3 d;uniform vec3 uFog;uniform float uNight;${PHOTO_SKY}
 void main(){vec3 v=normalize(d);vec3 c=photoSky(v,uNight);c=mix(uFog*mix(.68,.40,uNight),c,smoothstep(-.14,.01,v.y));gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}));
 m.frustumCulled=false;m.renderOrder=-10;return m;
}

const K = [
  { sun: [2.15, 1.94, 1.68], sky: [0.70, 0.80, 0.97], lamp: 0.10, fog: [0.57, 0.66, 0.75], top: [0.13, 0.36, 0.80], mid: [0.42, 0.70, 1.0], glow: [1.0, 0.86, 0.6], night: 0, exp: 1.0, ch: [1.0, 1.0, 1.0], sd: [0.5, 0.62, -1] },
  { sun: [2.90, 1.60, 0.88], sky: [0.71, 0.62, 0.86], lamp: 0.62, fog: [0.65, 0.49, 0.45], top: [0.20, 0.17, 0.46], mid: [0.95, 0.46, 0.44], glow: [1.25, 0.55, 0.22], night: 0.35, exp: 1.02, ch: [1.0, 0.92, 0.88], sd: [0.28, 0.13, -1] },
  { sun: [0.16, 0.24, 0.52], sky: [0.20, 0.27, 0.62], lamp: 1.30, fog: [0.10, 0.14, 0.23], top: [0.018, 0.028, 0.11], mid: [0.085, 0.10, 0.30], glow: [0.55, 0.28, 0.20], night: 1, exp: 1.1, ch: [0.86, 0.83, 0.94], sd: [0.28, -0.2, -1] },
  { sun: [1.7, 1.25, 1.25], sky: [0.74, 0.78, 1.10], lamp: 0.42, fog: [0.94, 0.76, 0.80], top: [0.20, 0.34, 0.68], mid: [0.72, 0.62, 0.82], glow: [1.1, 0.62, 0.52], night: 0.25, exp: 1.0, ch: [0.97, 0.93, 0.97], sd: [-0.4, 0.12, -1] },
];
export const chTint = new THREE.Color(1, 1, 1);
export function setTime(t) {
  t = ((t % 4) + 4) % 4; const a = K[Math.floor(t)], b = K[(Math.floor(t) + 1) % 4]; let f = t % 1; f = f < 0.45 ? 0 : (f - 0.45) / 0.55; f = f * f * (3 - 2 * f); const c = (u, k) => u.value.setRGB(lerp(a[k][0], b[k][0], f), lerp(a[k][1], b[k][1], f), lerp(a[k][2], b[k][2], f));
  c(U.uSun, 'sun'); c(U.uSky, 'sky'); c(U.uFog, 'fog'); c(U.uTop, 'top'); c(U.uMid, 'mid'); c(U.uGlow, 'glow'); const l = lerp(a.lamp, b.lamp, f); U.uLamp.value.setRGB(2.5 * l, 1.30 * l, 0.52 * l); U.uNight.value = lerp(a.night, b.night, f); U.uExp.value = lerp(a.exp, b.exp, f); chTint.setRGB(...[0, 1, 2].map((i) => lerp(a.ch[i], b.ch[i], f))); U.uSunDir.value.set(...[0, 1, 2].map((i) => lerp(a.sd[i], b.sd[i], f))).normalize();
}
