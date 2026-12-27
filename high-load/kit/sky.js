// 空：起動時に 1 回だけ立方体テクスチャへ描き（雲・星雲・山並み・街並み・オーロラ）、以後は貼るだけにする
import * as THREE from './vendor/three.module.js';
import {photoSky} from './realism-vr.js';
const V3 = THREE.Vector3;
const col = (c) => (c && c.isColor ? c : new THREE.Color(c));

const SKY_FRAG = `
precision highp float;
varying vec3 vD;
uniform vec3 uTop,uHor,uGround,uSun,uSunCol,uNebA,uNebB,uCloudLit,uCloudDark,uR0,uR1,uR2;
uniform float uExp,uGlow,uGlowP,uDisc,uDiscCos,uNeb,uStars,uCloud,uCloudCov,uCloudScale,uMilky,uAurora,uCity,uEnv,uSnow,uSeed,uTrees,uSpace;
uniform sampler2D uPhoto;
uniform float uPhotoMix,uPhotoHorizon;
uniform vec3 uRH; // 尾根の高さ（遠・中・近）
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
float star(vec3 d,float S,float th,float r){vec3 p=d*S,i=floor(p),f=fract(p)-.5;float h=h1(i+uSeed);if(h<th)return 0.;
 vec3 j=(vec3(h1(i+3.1),h1(i+5.7),h1(i+9.3))-.5)*.5;float q=length(f-j);return smoothstep(r,0.,q)*(.35+.65*h1(i+1.3));}
void main(){
 vec3 d=normalize(vD);float y=d.y;
 vec3 c=mix(uHor,uTop,pow(clamp(y,0.,1.),uExp));
 // Real panoramas supply cloud/light detail, while existing ridges and star/aurora cues remain.
 float photoBlend=uPhotoMix*smoothstep(-.04,.07,y)*(1.-uPhotoHorizon*smoothstep(.12,.46,y));
 if(photoBlend>0.){
   vec2 uv=vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(y,-1.,1.))/3.14159265+.5);
   c=mix(c,texture2D(uPhoto,uv).rgb,photoBlend);
 }
 float sd=max(dot(d,uSun),0.);
 c+=uSunCol*(pow(sd,uGlowP)*uGlow+pow(sd,uGlowP*8.)*uGlow*.8)*(1.-photoBlend*.65);
 if(uNeb>0.){float n=fbm(d*2.2+uSeed),m=fbm(d*3.1-uSeed+n*1.6);
  float a=smoothstep(.42,.78,n),b=smoothstep(.45,.8,m);c+=uNeb*(uNebA*a*a+uNebB*b*b*.8+mix(uNebA,uNebB,.5)*a*b*.8);}
 if(uMilky>0.){vec3 ax=normalize(vec3(.75,.35,.55));float t=dot(d,ax);float w=exp(-t*t*38.);
  float n=fbm(d*4.+3.),dk=smoothstep(.45,.72,fbm(d*6.5+11.));
  c+=uMilky*w*(vec3(.30,.34,.52)*(.35+n)+vec3(.35,.24,.22)*pow(w,3.)*n)*(1.-.75*dk*smoothstep(.3,.9,w));
  if(uEnv<.5)c+=uMilky*w*(star(d,170.,.80,.28)*.5+star(d,120.,.86,.2)*.6);}
 if(uStars>0.&&uEnv<.5){float tw=star(d,75.,.965,.16)*1.1+star(d,130.,.94,.2)*.55;
  vec3 tint=mix(vec3(.75,.85,1.),vec3(1.,.88,.72),h1(floor(d*75.)));c+=uStars*tint*tw*smoothstep(-.02,.2,y);}
 if(uAurora>0.&&y>0.){vec2 w=d.xz/max(length(d.xz),1e-3);
  for(int i=0;i<3;i++){float f=float(i);float base=.16+.13*f+.16*(fbm(vec3(w*(1.5+f*.5),f*5.+2.))-.5)*2.;
   float v=(y-base);float ray=.55+.45*n3(vec3(w*34.,f*9.+y*1.5));float s=smoothstep(0.,.03,v)*exp(-max(v,0.)*(6.5-f))*ray;
   c+=uAurora*s*smoothstep(.35,.65,fbm(vec3(w*1.25,f*3.+7.)))*smoothstep(.97,.62,y)*mix(vec3(.10,.95,.55),vec3(.45,.25,.95),clamp(v*3.6,0.,1.))*.5;}}
 c+=uSunCol*uDisc*smoothstep(uDiscCos-.00025,uDiscCos+.00015,sd)*(uEnv>.5?6.:1.)*(1.-photoBlend*.9);
 if(uCloud>0.&&y>0.005){vec2 u=d.xz/(y+.16)*uCloudScale;vec3 q=vec3(u,uSeed);float n=fbm(q+fbm(q*1.7)*.35);
  float de=smoothstep(uCloudCov,uCloudCov+.28,n);vec2 sl=normalize(uSun.xz+1e-4)*.16;float n2=fbm(q+vec3(sl,0.)+fbm((q+vec3(sl,0.))*1.7)*.35);
  float li=clamp(.55+(n-n2)*3.2,0.,1.);vec3 cc=mix(uCloudDark,uCloudLit,li)+uSunCol*pow(sd,6.)*.25*(1.-de*.6);
  c=mix(c,cc,de*uCloud*smoothstep(.01,.16,y)*(1.-photoBlend*.97));}
 float L=length(d.xz),el=y/max(L,1e-3);vec2 q=d.xz/max(L,1e-3);
 if(y<0.&&uSpace<.5){c=mix(uGround,uHor,exp(el*9.));}
 for(int k=0;k<3;k++){float fk=float(k);float H=k==0?uRH.x:k==1?uRH.y:uRH.z;if(H<=0.)continue;
  float fr=k==0?2.6:k==1?3.4:4.6;vec3 rc=k==0?uR0:k==1?uR1:uR2;
  float n=fbm(vec3(q*fr+fk*7.3,fk+uSeed));n=1.-abs(2.*n-1.);n=n*.75+.25*fbm(vec3(q*fr*4.,fk));
  float h=H*(.35+.9*n);if(k==2&&uTrees>0.)h+=uTrees*(.5+.5*n3(vec3(q*260.,1.)))*n3(vec3(q*90.,4.));
  float a=smoothstep(h+.0015,h-.0015,el);
  vec2 tq=normalize(q+vec2(-q.y,q.x)*.03);float n2=fbm(vec3(tq*fr+fk*7.3,fk+uSeed)+vec3(0.,0.,el*3.));n2=1.-abs(2.*n2-1.);
  float sh=clamp(.5+(n-n2)*4.5,0.,1.);float dt=fbm(vec3(q*34.,el*46.+fk));
  vec3 m=rc*(.62+.55*sh+.7*(dt-.5));
  float sn=uSnow*smoothstep(.45,.75,el/max(h,1e-3)+(dt-.5)*.7)*(k==2?0.:1.);m=mix(m,mix(uHor,vec3(.9,.94,1.)*max(max(uHor.r,uHor.g),uHor.b)*1.2,.6)*(.55+.6*sh),sn);
  m=mix(m,uHor,clamp(.45-el/max(h,1e-3)*.4,0.,.5)*(k==0?1.:.6));
  if(el<0.)m=mix(uGround,m,exp(el*9.));
  c=mix(c,m,a);}
 if(uCity>0.&&el>-.02){float az=atan(d.x,-d.z)/6.2831853+.5;for(int k=0;k<2;k++){float N=k==0?150.:96.;float id=floor(az*N),fx=fract(az*N);
   float r=h1(vec3(id,float(k)*3.,1.7)),r2=h1(vec3(id,float(k)*3.,5.1));float h=(k==0?.07:.045)+r*r*(k==0?.17:.12);float hw=.28+.2*r2;
   if(abs(fx-.5)<hw&&el<h){vec3 b=mix(uHor*.35,vec3(.012,.016,.035),k==0?.5:.85);
    vec2 w=vec2((fx-.5+hw)/(2.*hw)*(4.+floor(r2*5.)),el*210.);float lit=step(.62,h1(vec3(floor(w),id+float(k)*31.)));
    vec2 wf=abs(fract(w)-.5);lit*=step(wf.x,.3)*step(wf.y,.28);
    b+=uCity*lit*mix(vec3(1.,.72,.38),vec3(.55,.8,1.),step(.7,r2))*(.3+.7*h1(vec3(floor(w),id)));c=b;}}}
 if(uEnv<.5)c+=(h1(d*913.7)-.5)/160.;
 gl_FragColor=vec4(uEnv>.5?max(c,0.):pow(clamp(c,0.,1.),vec3(1./2.2)),1.);
}`;
const SKY_DEF = { top: 0x0a1030, hor: 0x24305c, ground: 0x05070f, exp: 0.55, sun: [0.3, 0.5, -0.8], sunCol: 0xffffff, glow: 0, glowP: 8, disc: 0, discSize: 0.02,
  nebA: 0x3a1a70, nebB: 0x10406a, neb: 0, stars: 0, cloud: 0, cloudCov: 0.5, cloudScale: 0.8, cloudLit: 0xffffff, cloudDark: 0x8a94b0, milky: 0, aurora: 0, city: 0, snow: 0, seed: 3.7,
  ridge: [0, 0, 0], ridgeCol: [0x1a2444, 0x121a34, 0x0a1024], trees: 0, space: 0 };
function skyMaterial(o, env) {
  const s = { ...SKY_DEF, ...o }, u = (v) => ({ value: v }), ph=photoSky();
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    uniforms: {uPhoto:u(ph?.t??null),uPhotoMix:u(ph?.strength??0),uPhotoHorizon:u(ph?.horizon??0), uTop: u(col(s.top)), uHor: u(col(s.hor)), uGround: u(col(s.ground)), uSun: u(new V3(...s.sun).normalize()), uSunCol: u(col(s.sunCol)), uNebA: u(col(s.nebA)), uNebB: u(col(s.nebB)),
      uCloudLit: u(col(s.cloudLit)), uCloudDark: u(col(s.cloudDark)), uR0: u(col(s.ridgeCol[0])), uR1: u(col(s.ridgeCol[1])), uR2: u(col(s.ridgeCol[2])), uRH: u(new V3(...s.ridge)),
      uExp: u(s.exp), uGlow: u(s.glow), uGlowP: u(s.glowP), uDisc: u(s.disc), uDiscCos: u(Math.cos(s.discSize)), uNeb: u(s.neb), uStars: u(s.stars), uCloud: u(s.cloud), uCloudCov: u(s.cloudCov), uCloudScale: u(s.cloudScale),
      uMilky: u(s.milky), uAurora: u(s.aurora), uCity: u(s.city), uEnv: u(env ? 1 : 0), uSnow: u(s.snow), uSeed: u(s.seed), uTrees: u(s.trees), uSpace: u(s.space) },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKY_FRAG });
}
// panels: 反射にだけ映る照明板 [{ p:[x,y,z], w, h, c, i }]
export function bakeSky(renderer, scene, o, { size = 1024, panels = [], envIntensity = 1 } = {}) {
  const geo = new THREE.SphereGeometry(10, 48, 32);
  const bs = new THREE.Scene(), bm = new THREE.Mesh(geo, skyMaterial(o, false)); bs.add(bm);
  const rt = new THREE.WebGLCubeRenderTarget(size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cc = new THREE.CubeCamera(0.1, 50, rt), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  cc.update(renderer, bs);
  const es = new THREE.Scene(); es.add(new THREE.Mesh(geo, skyMaterial(o, true)));
  for (const p of panels) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), new THREE.MeshBasicMaterial({ color: col(p.c).clone().multiplyScalar(p.i || 4), side: THREE.DoubleSide }));
    m.position.set(...p.p); m.lookAt(0, 0, 0); es.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(es, 0, 0.1, 50).texture; pm.dispose();
  renderer.toneMapping = tm;
  scene.environment = env; scene.environmentIntensity = envIntensity;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { uT: { value: rt.texture }, uDim: { value: 1 } },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position.z=gl_Position.w*.999999;}',
    fragmentShader: 'uniform samplerCube uT;uniform float uDim;varying vec3 vD;void main(){vec3 c=textureCube(uT,normalize(vD)).rgb;gl_FragColor=vec4(pow(c,vec3(2.2))*uDim,1.);\n#include <colorspace_fragment>\n}' }));
  dome.renderOrder = 900; // 不透明な物を描いた後の、空いている所だけ塗る
  dome.frustumCulled = false; scene.add(dome);
  bm.material.dispose();
  return { dome, cube: rt.texture, env };
}
