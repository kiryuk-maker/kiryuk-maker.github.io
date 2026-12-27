// 車の表示：外板の映り込み・ガラス・灯火。モデルは Blender で作った data/cars.bin
import * as THREE from '../kit/vendor/three.module.js';
const V = new URL(import.meta.url).searchParams.get('v') || '1'; let lib = null, realismTextures = Object.create(null);
export const LU = { uSunDir: { value: new THREE.Vector3(0.4, 0.6, 0.5).normalize() }, uSun: { value: new THREE.Color(2, 1.8, 1.5) }, uSky: { value: new THREE.Color(0.7, 0.85, 1.1) }, uGnd: { value: new THREE.Color(0.3, 0.27, 0.24) }, uEnv: { value: null }, uExp: { value: 1 }, uNight: { value: 0 } };
export async function loadCars() {
  if (lib) return lib; const r = await fetch(new URL(`./data/cars.bin?v=${V}`, import.meta.url)); if (!r.ok) throw new Error('cars ' + r.status); const buf = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), h = new Uint32Array(buf, 0, 2), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, h[1]))), o0 = 8 + h[1]; lib = {};
  for (const k in meta.cars) { const C = meta.cars[k], L = lib[k] = { ...C }; for (const t of ['body1', 'body0', 'wheel1', 'wheel0']) { const { o, n, t: nt } = C[t], d = new DataView(buf, o0 + o, n * 12), p = new Float32Array(n * 3), q = new Float32Array(n * 2), nn = new Int8Array(n * 4); for (let i = 0; i < n; i++) { const b = i * 12; for (let j = 0; j < 3; j++) { p[i * 3 + j] = d.getInt16(b + j * 2, true) / 8000; nn[i * 4 + j] = d.getInt8(b + 8 + j); } q[i * 2] = d.getUint8(b + 6); q[i * 2 + 1] = d.getUint8(b + 7) / 255; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(q, 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(o0 + o + n * 12, o0 + o + n * 12 + nt * 6)), 1)); g.computeBoundingSphere(); L[t] = g; } }
  await Promise.all(['hatch','kei','coupe'].map(loadRealismCar));
  return lib;
}
// Realism vehicle body: source CC0 Mint asset fitted in Blender. Runtime keeps the old physics/pivots.
async function loadRealismCar(type) {
  const url = name => new URL('./data/'+name+'?v=realism2', import.meta.url);
  const r = await fetch(url('realism-'+type+'.bin')); if (!r.ok) throw new Error('realism vehicle '+type+' '+r.status);
  const buf = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), h = new Uint32Array(buf,0,2);
  if(h[0]!==0x5243) throw new Error('Bad realism vehicle data '+type);
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,h[1]))), start=8+h[1], L=lib[type];
  if (meta.wr!==L.wr || meta.wx!==L.wx || meta.wy.some((x,i)=>x!==L.wy[i])) throw new Error('Vehicle pivot mismatch '+type);
  for(const name of ['body','wheel','wheel0']) {
    if(!meta.mesh[name])continue;
    const {offset,n,t}=meta.mesh[name], a=new Float32Array(buf,start+offset,n*10), g=new THREE.BufferGeometry();
    const p=new Float32Array(n*3), nn=new Float32Array(n*3), uv=new Float32Array(n*2), m=new Float32Array(n*2);
    for(let i=0;i<n;i++){ const j=i*10; p.set(a.subarray(j,j+3),3*i); nn.set(a.subarray(j+3,j+6),3*i); uv.set(a.subarray(j+6,j+8),2*i); m.set(a.subarray(j+8,j+10),2*i); }
    g.setAttribute('position',new THREE.BufferAttribute(p,3)); g.setAttribute('normal',new THREE.BufferAttribute(nn,3));
    g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.setAttribute('aM',new THREE.BufferAttribute(m,2));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(start+offset+n*40,start+offset+n*40+t*6)),1));
    g.computeBoundingSphere(); if(name==='wheel0') L.wheel0=g; else {L[name+'1']=g;L[name+'0']=g;}
  }
  const loader=new THREE.TextureLoader(); const textures=await Promise.all(['color.jpg','orm.jpg','normal.jpg','mask.png'].map(n=>loader.loadAsync(url('realism-'+type+'-'+n).href)));
  for(const tx of textures){tx.anisotropy=8;tx.wrapS=tx.wrapT=THREE.ClampToEdgeWrapping;}
  textures[0].colorSpace=THREE.SRGBColorSpace;
  realismTextures[type]=textures;
}

const VS = 'attribute vec2 aM;varying vec3 vN,vP,vL;varying vec2 vUV;varying float vM,vA;void main(){vM=aM.x;vA=aM.y;vL=position;vUV=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const FS = `varying vec3 vN,vP,vL;varying vec2 vUV;varying float vM,vA;uniform vec3 uSunDir,uSun,uSky,uGnd,uC1,uC2,uLit;uniform samplerCube uEnv;uniform sampler2D uCo,uOrm,uNr,uMask;uniform float uExp,uNight,uBrake,uHead,uBoost,uGhost,uCarKind;
vec3 tone(vec3 c){c*=uExp;c=c*(1.+c*.16)/(1.+c*.62);return clamp(c*1.14,0.,1.);}
void main(){int m=int(vM+.5);vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 v=normalize(cameraPosition-vP),r=reflect(-v,N);float nv=clamp(dot(N,v),0.,1.),nl=max(0.,dot(N,uSunDir)),fr=pow(1.-nv,5.);
// Physically based textured coupe body, driven by existing game's directional and cube lighting.
if(m==21){
  vec3 tex=texture2D(uCo,vUV).rgb, orm=texture2D(uOrm,vUV).rgb;
  float paint=texture2D(uMask,vUV).r;
  float luminance=dot(tex,vec3(.2126,.7152,.0722));
  vec3 al=mix(tex,uC1*mix(.52,1.24,smoothstep(.06,.40,luminance)),paint);
  // Near-neutral upper-cabin map areas are smoked glass, reflective rather than baked silver.
  float glass=smoothstep(uCarKind==1.?.86:.66,uCarKind==1.?1.05:.81,vL.y)*(1.-paint)*(1.-smoothstep(uCarKind==1.?-.25:1.1,uCarKind==1.?.10:1.52,vL.z))*(1.-smoothstep(.03,.12,max(tex.r,max(tex.g,tex.b))-min(tex.r,min(tex.g,tex.b))));
  al=mix(al,vec3(.018,.025,.035),glass*.89);
  vec3 dp1=dFdx(vP),dp2=dFdy(vP);vec2 du1=dFdx(vUV),du2=dFdy(vUV);
  float det=du1.x*du2.y-du1.y*du2.x;
  if(abs(det)>1e-9){
    vec3 T=normalize((dp1*du2.y-dp2*du1.y)*sign(det));
    vec3 B=normalize((dp2*du1.x-dp1*du2.x)*sign(det));
    vec3 normalTex=texture2D(uNr,vUV).xyz*2.-1.;
    N=normalize(N*max(.2,normalTex.z)+(.45*normalTex.x*T+.45*normalTex.y*B)*(1.-glass));
  }
  nv=max(.002,dot(N,v));nl=max(0.,dot(N,uSunDir));r=reflect(-v,N);
  float rough=mix(max(.30,orm.g),.22,paint);rough=mix(rough,.10,glass);
  float metal=mix(orm.b,.63,paint)*(1.-glass);
  vec3 f0=mix(vec3(.04),al,metal);vec3 H=normalize(v+uSunDir);
  float nh=max(0.,dot(N,H)),vh=max(0.,dot(v,H));
  vec3 F=f0+(1.-f0)*pow(1.-vh,5.);float a=rough*rough,a2=a*a,d=nh*nh*(a2-1.)+1.;
  float D=a2/(3.14159265*d*d+.00001), k=(rough+1.)*(rough+1.)*.125;
  float G=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k+.0001);
  vec3 direct=al*(1.-metal)*(1.-F)*.3183*uSun*nl*uLit.x + min(vec3(3.),F*D*G/(4.*nv*max(.001,nl)))*uSun*nl*uLit.x;
  vec3 hemi=mix(uGnd,uSky*uLit.y,N.y*.5+.5);
  vec3 amb=al*(1.-metal)*hemi*mix(.55,1.,orm.r)*.77;
  vec3 e=textureCube(uEnv,vec3(-r.x,r.yz),rough*4.).rgb;
  e=e*e*1.6;
  vec3 Fr=f0+(1.-f0)*pow(1.-nv,5.);
  vec3 c=direct+amb+e*Fr*(1.1-rough*.35)*mix(.50,1.,max(uLit.x,uLit.y));
  // Dielectric clearcoat: a crisp reflection over the metallic diffuse.
  c+=e*(.035+.40*pow(1.-nv,5.))*paint*(1.-rough*.45);
  float rearLamp=smoothstep(1.59,1.94,vL.z)*smoothstep(.34,.48,vL.y)*(1.-smoothstep(.76,.9,vL.y))*smoothstep(.28,.5,abs(vL.x))*smoothstep(.015,.09,tex.r-max(tex.g,tex.b));
  float frontLamp=smoothstep(1.65,2.02,-vL.z)*smoothstep(.32,.48,vL.y)*(1.-smoothstep(.65,.78,vL.y))*smoothstep(.35,.50,abs(vL.x))*(1.-paint)*smoothstep(.12,.32,luminance);
  c+=vec3(3.1,.045,.032)*rearLamp*(.20*uHead+1.35*uBrake)+vec3(2.6,2.5,2.26)*frontLamp*uHead;
  c+=uC1*uBoost*pow(1.-nv,4.)*.55; c=mix(c,vec3(.5,.8,1.),uGhost*.35);
  gl_FragColor=vec4(tone(c),1.);
} else {
vec3 al=vec3(.5),em=vec3(0.);float re=0.,rm=0.,sp=0.,sh=60.,ao=mix(.25,1.,vA);
if(m==0||m==12){al=m==0?uC1:uC2;re=.055+.60*fr;sp=1.05;sh=520.;al*=1.+.12*pow(nv,3.);}else if(m==9){al=vec3(.80,.80,.78);re=.04+.5*fr;sp=.8;sh=300.;}else if(m==1){al=vec3(.012,.016,.022);re=.10+.85*fr;sp=3.;sh=1400.;}else if(m==2){al=vec3(.028);re=.015+.12*fr;sp=.12;sh=24.;}else if(m==3){al=vec3(.30);re=.62;rm=1.;sp=1.2;sh=200.;}
else if(m==4){al=vec3(.72,.74,.78);re=.25+.6*fr;sp=2.;sh=500.;em=vec3(2.6,2.35,1.9)*uHead*(.55+.45*step(.35,fract(vL.x*9.)));al*=.75+.25*step(.12,fract(vL.x*22.));}else if(m==5){al=vec3(.46,.012,.014);re=.10+.6*fr;sp=1.5;sh=500.;em=vec3(1.9,.05,.04)*(uBrake*1.25+uHead*.30);al*=.75+.25*step(.12,fract(vL.x*26.));}else if(m==8){al=vec3(.85,.30,.03);re=.10+.5*fr;sp=1.;sh=400.;}
else if(m==6){float ang=atan(vL.y,vL.z),rr=length(vL.yz);float a=fract(ang*9.5+abs(vL.x)*11.);float tread=smoothstep(.055,.13,min(a,1.-a));float ribs=1.-.32*(1.-smoothstep(.006,.013,abs(abs(vL.x)-.035)));float shoulder=smoothstep(.062,.093,abs(vL.x));al=vec3(.029,.031,.034)*mix(.60+.40*tread*ribs,1.,shoulder);re=.008;sp=.07;sh=18.;ao=max(ao,.57);}else if(m==7){al=vec3(.62,.62,.64);re=.28+.4*fr;sp=1.;sh=120.;}else if(m==11){al=vec3(.82,.87,.82);re=.055;sp=.12;sh=40.;}else if(m==13){al=vec3(.49,.31,.15)*(.87+.08*sin(vL.y*183.)+.04*sin(vL.x*47.+vL.z*13.));sp=.06;sh=13.;}else if(m==14){al=vec3(.95,.38,.03);re=.03;sp=.25;sh=40.;}else if(m==15){al=vec3(.53,.57,.59);re=.42;rm=.58;sp=.75;sh=105.;}else if(m==16){al=vec3(.050,.059,.066);re=.07;sp=.28;sh=55.;}else if(m==17){al=vec3(.021,.023,.026);re=.018;sp=.11;sh=20.;}else if(m==18){al=vec3(.015,.14,.065);sp=.04;}else if(m==19){al=vec3(.64,.70,.73);re=.30+.3*fr;sp=.95;sh=300.;}else if(m==20){al=vec3(.59,.61,.63)*(.90+.10*sin(vL.y*980.));re=.38;rm=.45;sp=.9;sh=115.;}else if(m==23){al=vec3(.17,.19,.21);re=.42;rm=.78;sp=.94;sh=220.;}else if(m==24){al=vec3(.36,.38,.40);re=.36;rm=.68;sp=.65;sh=105.;}else if(m==25){float grain=fract(sin(dot(floor(vL*840.),vec3(13.91,67.53,41.79)))*43758.54);al=vec3(.93,.32,.029)*(.82+.18*grain);re=.04;sp=.22;sh=47.;}
vec3 amb=mix(uGnd,uSky*uLit.y,N.y*.5+.5)*ao+uLit.z*vec3(1.6,.95,.45)*ao;vec3 c=al*(amb+uSun*uLit.x*nl*mix(.55,1.,vA))*(1.-rm);
vec3 e=textureCube(uEnv,vec3(-r.x,r.yz)).rgb;e=e*e*1.6;c+=e*(rm>.5?al*2.:vec3(1.))*re*mix(.45,1.,vA)*(.30+.70*max(uLit.x,uLit.y));float rh=max(0.,dot(r,uSunDir));float hl=pow(rh,sh);if(m==0||m==12)hl+=.13*pow(rh,44.);c+=uSun*hl*sp*uLit.x*(.35+.65*vA);
c+=em;c+=uC1*uBoost*fr*1.6;c=mix(c,vec3(.5,.8,1.),uGhost*.35);gl_FragColor=vec4(tone(c),1.);
}
#include <colorspace_fragment>
}`;
export const TYPES = { hatch: { name: '山道ハッチ', note: '曲がる・伸びるのつり合いがよい' }, kei: { name: 'みかん軽トラ', note: '加速が鋭く、横滑りさせやすい' }, coupe: { name: '流星クーペ', note: '最高速が高い。曲がり角は早めの減速で' } };
const shG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { k: { value: 0.85 } }, vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform float k;void main(){vec2 d=max(abs(q)-vec2(.52,.70),0.)/vec2(.48,.30);float a=1.-smoothstep(0.,1.,length(d));gl_FragColor=vec4(.02,.02,.04,a*k);}' });
export function makeCar(type, { c1 = 0xd8232a, c2 = 0x1c1e24, low = false } = {}) {
  const L = lib[type], U = { ...LU, uC1: { value: new THREE.Color(c1) }, uC2: { value: new THREE.Color(c2) }, uLit: { value: new THREE.Vector3(1, 1, 0) }, uBrake: { value: 0 }, uHead: { value: 0 }, uBoost: { value: 0 }, uGhost: { value: 0 }, uCarKind: {value: type==='kei'?1:type==='hatch'?2:0}, uCo: {value: realismTextures[type][0]}, uOrm: {value: realismTextures[type][1]}, uNr: {value: realismTextures[type][2]}, uMask: {value: realismTextures[type][3]} }, mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide });
  const g = new THREE.Group(), tilt = new THREE.Group(), body = new THREE.Mesh(low ? L.body0 : L.body1, mat), W = [], sh = new THREE.Mesh(shG, shM); g.add(sh, tilt); tilt.add(body); sh.scale.set(2.35, 1, L.len[0] - L.len[1] + 0.9); sh.position.set(0, 0.03, -(L.len[0] + L.len[1]) / 2); sh.renderOrder = 1;
  for (const [i, y] of L.wy.entries()) for (const s of [1, -1]) { const p = new THREE.Group(), w = new THREE.Mesh(low ? L.wheel0 : L.wheel1, mat); if (s < 0) w.scale.x = -1; p.position.set(s * L.wx, L.wr, -y); p.add(w); g.add(p); W.push({ p, w, f: i === 0, s }); }
  return { g, tilt, body, W, U, mat, L, type, sh, low(v) { body.geometry = v ? L.body0 : L.body1; W.forEach((q) => { q.w.geometry = v ? L.wheel0 : L.wheel1; }); }, wheels(steer, spin) { for (const q of W) { if (q.f) q.p.rotation.y = steer; q.w.rotation.x = -spin; } } };
}
