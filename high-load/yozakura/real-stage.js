// Yozakura high-load environmental graphics only. No character, song, judgement or motion changes.
// Six 1K CC0 photographic surfaces and normals, physically modeled stage props, HDR panorama.
import * as THREE from '../kit/vendor/three.module.js';
const V=new URL(import.meta.url).searchParams.get('v')||'1';
const src=f=>new URL('./data/'+f+'?v='+V,import.meta.url).href;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const N=1024, layers=6;
async function surfaceArray(file,srgb){
 const blob=await fetch(src(file)).then(r=>{if(!r.ok)throw Error('stage '+r.status);return r.blob()});
 const im=await createImageBitmap(blob,{colorSpaceConversion:'none'});
 if(im.width!==N*3||im.height!==N*2)throw Error('stage texture size');
 const c=document.createElement('canvas');c.width=N;c.height=N;const ctx=c.getContext('2d',{willReadFrequently:true});
 const data=new Uint8Array(N*N*layers*4);
 for(let j=0;j<layers;j++){
  ctx.clearRect(0,0,N,N);ctx.drawImage(im,j%3*N,Math.floor(j/3)*N,N,N,0,0,N,N);
  const q=ctx.getImageData(0,0,N,N).data;
  for(let y=0;y<N;y++)data.set(q.subarray((N-1-y)*N*4,(N-y)*N*4),(j*N+y)*N*4);
 }
 im.close();const t=new THREE.DataArrayTexture(data,N,N,layers);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;
}
async function loadPanorama(f){
 const t=await new THREE.TextureLoader().loadAsync(src(f));t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=4;return t;
}
export async function loadRealStage(U){
 const [photo,normal,day,dusk,night]=await Promise.all([surfaceArray('stage-real-albedo.webp',true),surfaceArray('stage-real-normal.webp',false),loadPanorama('stage-sky-day.webp'),loadPanorama('stage-sky-dusk.webp'),loadPanorama('stage-sky-night.webp')]);
 const uniforms={...U,uPhoto:{value:photo},uNormal:{value:normal}};
 const material=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,
  vertexShader:'attribute vec2 aLE;attribute vec3 aLit,aTint;varying vec2 vU;varying vec3 vLit,vTint,vW,vN;varying float vL,vE;void main(){vec4 p=modelMatrix*vec4(position,1.);vW=p.xyz;vN=mat3(modelMatrix)*normal;vU=uv;vLit=aLit*aLit;vTint=pow(max(aTint*1.25,vec3(.001)),vec3(2.2));vL=aLE.x;vE=aLE.y;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:
  'precision highp sampler2DArray;uniform sampler2DArray uTex,uPhoto,uNormal;uniform vec3 uSun,uSky,uLamp,uFog,uTop,uGlow,uSunDir;uniform float uFar,uT,uExp,uNight;varying vec2 vU;varying vec3 vLit,vTint,vW,vN;varying float vL,vE;'+
  'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}float lum(vec3 a){return dot(a,vec3(.2126,.7152,.0722));}'+
  'vec3 surfN(vec3 N,vec3 p,vec2 q,vec3 nm,float s){vec3 dp1=dFdx(p),dp2=dFdy(p);vec2 du1=dFdx(q),du2=dFdy(q);vec3 a=cross(dp2,N),b=cross(N,dp1);vec3 T=a*du1.x+b*du2.x,B=a*du1.y+b*du2.y;float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-14));return normalize(N+(T*nm.x+B*nm.y)*k*s);}'+
  'vec3 photo(vec2 uv,float layer){return texture(uPhoto,vec3(uv,layer)).rgb;}vec3 normPhoto(vec2 uv,float layer){return texture(uNormal,vec3(uv,layer)).rgb*2.-1.;}'+
  'vec3 tone(vec3 c){c=max(c,vec3(0.));c*=uExp;return clamp(c*(1.+.20*c)/(1.+.82*c),0.,1.);}'+
  'void main(){float L=floor(vL+.5);vec3 V=normalize(cameraPosition-vW),N=normalize(vN);if(dot(N,V)<0.)N=-N;'+
  'vec3 old=L<16.?texture(uTex,vec3(vU,clamp(L,0.,15.))).rgb:vec3(1.);vec3 al=old*vTint;float rough=.75,metal=0.,em=vE;float phot=-1.;vec2 uv=vU;float ns=.26;'+
  'bool floorMat=L==1.&&abs(vW.y)<.075&&abs(vW.x)<5.15&&vW.z>-4.6&&vW.z<2.7&&N.y>.45;'+
  'bool screen=L==7.&&abs(vW.z+4.45)<.16&&length(vec2(vW.x,vW.y-2.35))<2.07;'+
  'if(floorMat){phot=0.;uv=vec2(vW.z*.72,vW.x*.16);float seams=1.-smoothstep(.004,.018,abs(fract((vW.z+4.6)/.5214)-.5));float stripe=noise(vec2(floor((vW.z+4.6)/.5214),3.));vec3 w=photo(uv,0.);al=mix(vec3(.23,.108,.050),w*vec3(.88,.71,.54),.80)*(.72+.30*stripe)*(1.-.40*seams);rough=.36;ns=.30;em=0.;}'+
  'else if(screen){float d=length(vec2(vW.x,vW.y-2.35))/2.05;float f=noise(vW.xy*105.)*.055+noise(vW.xy*550.)*.025;al=vec3(.92,.69,.39)*(1.-f);rough=.96;em=.58+.28*(1.-d*d);ns=0.;}'+
  'else if(L==20.){float y=abs(vU.y-.5)*2.;float rib=.95+.05*sin(vU.y*75.4);float fiber=.90+.10*noise(vU*vec2(420.,180.));al=vTint*rib*fiber;rough=.94;em=.60+.35*(1.-y*y);ns=0.;}'+
  'else if(L==16.){phot=0.;uv=vU*vec2(.20,1.2);float t=lum(photo(uv,0.));al=vTint*(.65+.53*t);rough=.36;ns=.12;em=0.;}'+
  'else if(L==17.||L==9.){phot=4.;uv=vec2(vU.x*1.8,vU.y*.83);vec3 p=photo(uv,4.);al=mix(vec3(.072,.036,.029),p*vec3(.74,.54,.48),.79);rough=.88;ns=.43;em=0.;}'+
  'else if(L==18.){al=vTint*(.82+.18*smoothstep(.05,.90,vU.y));rough=.78;em=.025;}'+
  'else if(L==19.){al=vTint;rough=.32;metal=.62;em=0.;}'+
  'else if(L==1.||L==13.){phot=0.;uv=vU*vec2(.52,.84);float w=lum(photo(uv,0.));al=vTint*(.40+1.00*w);rough=.48;ns=.24;}'+
  'else if(L==2.){phot=1.;al=photo(vU*1.35,1.)*vTint*.88;rough=.94;ns=.29;em=0.;}'+
  'else if(L==3.){phot=2.;uv=vU*.84;al=photo(uv,2.)*mix(vec3(.68,.72,.82),vTint*1.8,.50);rough=.54;ns=.24;em=0.;}'+
  'else if(L==4.||L==5.){phot=3.;uv=vU*.95;al=photo(uv,3.)*mix(vec3(.75),vTint*1.6,.48);rough=.79;ns=.44;}'+
  'else if(L==7.||L==8.){float f=.89+.11*noise(vW.xy*120.);al=old*vTint*f;rough=.91;em*=.62;}'+
  'else if(L==10.||L==11.||L==12.){al=old*vTint;rough=.93;em*=.16;}'+
  'else if(L==0.){float wh=lum(vTint);bool gilt=vTint.r>vTint.b*2.0&&vTint.g>vTint.b*1.6&&wh>.18;float w=lum(photo(vU*vec2(.44,.92),0.));al=vTint*(.74+.40*w);rough=gilt?.29:.49;metal=gilt?.53:0.;em*=.50;}'+
  'if(phot>=0.)N=surfN(N,vW,uv,normPhoto(uv,phot),ns);'+
  'vec3 sky=uSky*max(.18,vLit.y)*vec3(.85,.95,1.08);vec3 lit=uSun*max(.04,vLit.x*1.55)+sky+uLamp*max(.07,vLit.z*.95);vec3 c=al*lit;'+
  'vec3 Lw=normalize(vec3(0.,2.4,-4.3)-vW);vec3 H=normalize(V+Lw);float facing=max(0.,dot(N,Lw));float nh=max(0.,dot(N,H));float nv=max(0.,dot(N,V));float fr=pow(1.-nv,5.);float spot=exp(-pow((vW.x)*.22,2.))*exp(-pow((vW.z+3.5)*.18,2.));'+
  'vec3 practical=uLamp*(.09+.24*spot)*vec3(1.08,.88,.66);c+=al*practical*facing;vec3 F0=mix(vec3(.045),al,metal);c+=practical*(F0+fr*.10)*pow(nh,mix(88.,6.,rough))*(1.-rough)*2.0;'+
  'if(floorMat){float r0=exp(-pow(vW.x*.47,2.));float r1=exp(-pow((vW.z+1.9)*.43,2.));float varied=.82+.18*noise(vec2(vW.z*4.,vW.x*26.));c+=uLamp*vec3(.15,.085,.032)*r0*r1*varied*(.56+.44*fr);c+=uLamp*vec3(.06,.035,.018)*pow(nh,14.)*spot;}'+
  'if(screen)c=al*(vec3(.37,.32,.27)+uLamp*em*.43+uSky*.17);else if(L==20.)c=al*(.24+em*(.72+uNight*.68))*vec3(1.10,.85,.58)+al*lit*.15;else c+=al*em*mix(vec3(.22,.19,.15),vec3(1.05,.69,.38),uNight);'+
  'float dist=length(cameraPosition-vW);c=mix(c,uFog*.55,smoothstep(28.,130.,dist)*.73);gl_FragColor=vec4(tone(c),1.);\n#include <colorspace_fragment>\n}'
 });
 const sky=new THREE.Mesh(new THREE.SphereGeometry(300,48,28),new THREE.ShaderMaterial({uniforms:{uD:{value:day},uE:{value:dusk},uN:{value:night},uNight:U.uNight,uFog:U.uFog},side:THREE.BackSide,depthWrite:false,
 vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}',
 fragmentShader:'varying vec3 vD;uniform sampler2D uD,uE,uN;uniform float uNight;uniform vec3 uFog;void main(){vec3 d=normalize(vD);vec2 uv=vec2(fract(atan(d.z,d.x)/6.2831853+.72),asin(clamp(d.y,-1.,1.))/3.14159265+.5);vec3 col=mix(texture2D(uD,uv).rgb,texture2D(uE,uv).rgb,smoothstep(.04,.40,uNight));col=mix(col,texture2D(uN,uv).rgb,smoothstep(.38,.89,uNight));gl_FragColor=vec4(col*.76,1.);\n#include <colorspace_fragment>\n}'}));
 sky.renderOrder=-10;sky.frustumCulled=false;
 return {material,sky};
}
// Remove only original paper lantern surfaces (emissive layer 0) and the flat
// decorative twig in front of the shoji. All frozen stage geometry and props remain.
export function prepareStageGeo(g,glows){
 const pos=g.getAttribute('position'),le=g.getAttribute('aLE'),idx=g.index.array,keep=[];
 const lamps=glows.filter(q=>q[3]>.45&&q[3]<1.6&&q[1]>.35&&q[2]<2.85&&q[2]>-5.0);
 for(let i=0;i<idx.length;i+=3){
  const a=idx[i],b=idx[i+1],c=idx[i+2],x=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3,y=(pos.getY(a)+pos.getY(b)+pos.getY(c))/3,z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3,l=le.getX(a),em=le.getY(a);
  let cut=false;
  if(l===0&&em>.70)for(const q of lamps){const r=q[3]/5.5;if((x-q[0])**2+(z-q[2])**2<(r*1.2)**2&&Math.abs(y-q[1])<r*1.43){cut=true;break;}}
  if((l===0||l===10)&&Math.abs(x)<2.0&&y>.87&&y<3.45&&z>-4.39&&z<-4.14&&Math.hypot(x,y-2.35)<2.00)cut=true;
  if(!cut)keep.push(a,b,c);
 }
 g.setIndex(new THREE.BufferAttribute(pos.count>65535?new Uint32Array(keep):new Uint16Array(keep),1));g.computeVertexNormals();return g;
}
class Batch{
 constructor(){this.p=[];this.n=[];this.u=[];this.le=[];this.lit=[];this.tint=[];this.i=[];this.count=0;}
 add(g,mat,tint,em=0,matrix=null){
  const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,ix=g.index?.array,nm=matrix?new THREE.Matrix3().getNormalMatrix(matrix):null,x=new THREE.Vector3(),y=new THREE.Vector3();const c=tint.map(v=>Math.max(.001,Math.min(1,v/1.25)));
  for(let j=0;j<p.count;j++){
   x.fromBufferAttribute(p,j);y.fromBufferAttribute(n,j);if(matrix){x.applyMatrix4(matrix);y.applyMatrix3(nm).normalize();}
   this.p.push(x.x,x.y,x.z);this.n.push(y.x,y.y,y.z);this.u.push(u?u.getX(j):0,u?u.getY(j):0);this.le.push(mat,em);this.lit.push(.68,.83,.56);this.tint.push(...c);
  }
  if(ix)for(const j of ix)this.i.push(this.count+j);else for(let j=0;j<p.count;j++)this.i.push(this.count+j);
  this.count+=p.count;g.dispose();
 }
 mesh(material){
  const g=new THREE.BufferGeometry();
  for(const [k,a,n] of [['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['aLE',this.le,2],['aLit',this.lit,3],['aTint',this.tint,3]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i),1));g.computeBoundingSphere();return new THREE.Mesh(g,material);
 }
}
const identity=new THREE.Quaternion();
const matrix=(p,q=identity,s=new THREE.Vector3(1,1,1))=>new THREE.Matrix4().compose(new THREE.Vector3(...p),q,s);
const rngSeed=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
export function realStageDetails(material,glows){
 const B=new Batch(),rand=rngSeed(113812);
 const box=(p,s,k,t,e=0)=>B.add(new THREE.BoxGeometry(...s),k,t,e,matrix(p));
 const tube=(a,b,r0,r1,k,t,n=9)=>{const p=new THREE.Vector3(...a),v=new THREE.Vector3(...b).sub(p),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize());B.add(new THREE.CylinderGeometry(r1,r0,v.length(),n,1,false),k,t,0,matrix(p.addScaledVector(v,.5).toArray(),q));};
 const ring=(p,r,w,k,t,em=0)=>{const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2);B.add(new THREE.TorusGeometry(r,w,5,28),k,t,em,matrix(p,q));};
 const dark=[.29,.16,.10],wood=[.50,.29,.20],gold=[.88,.66,.31],paper=[.98,.82,.52];
 // Real slim timber lattice, fitted to the exact circular screen opening.
 for(let i=-4;i<=4;i++){const x=i*.41,r=Math.sqrt(Math.max(0,2.037**2-x*x));
  box([x,2.35,-4.404],[.036,r*2,.045],16,wood);box([x-.010,2.35,-4.376],[.007,r*2,.012],16,[.72,.43,.26]);
 }
 for(let i=-4;i<=4;i++){const dy=i*.425,r=Math.sqrt(Math.max(0,2.037**2-dy*dy));
  box([0,2.35+dy,-4.40],[r*2,.039,.050],16,wood);
  box([0,2.35+dy+.012,-4.371],[r*2,.007,.012],16,[.72,.43,.26]);
 }
 // Rebuilt paper lanterns: smooth round surfaces, dark collars, nine bamboo ribs each.
 const lanterns=glows.filter(q=>q[3]>.45&&q[3]<1.6&&q[1]>.35&&q[2]<2.85&&q[2]>-5);
 for(const a of lanterns){
  const [x,y,z,r0,cream]=a,r=r0/5.5,h=r*1.25;const points=[];
  for(let i=0;i<=22;i++){const u=i/22*2-1;points.push(new THREE.Vector2(r*(1-.62*Math.abs(u)**3.2),u*h));}
  const c=cream?[1.0,.83,.58]:[1.0,.33,.22];
  B.add(new THREE.LatheGeometry(points,32),20,c,1,matrix([x,y,z]));
  for(let i=1;i<=9;i++){const u=(i-5)/5,rr=r*(1-.62*Math.abs(u)**3.2)+.0017;
    ring([x,y+u*h,z],rr,r*.010,16,cream?[.50,.34,.20]:[.35,.14,.09]);}
  for(const sd of [-1,1]){
   const cy=y+sd*(h+.015);
   tube([x,cy-.018,z],[x,cy+.018,z],r*.43,r*.43,16,dark,24);
   ring([x,cy,z],r*.43,r*.014,19,gold);
  }
 }
 // Additional carved lattice and gilded mountings where lanterns meet the main frame.
 for(const sd of [-1,1])for(const x of [2.76,5.00]){
  for(const y of [.29,1.38,2.35,3.32,4.35]){
   box([sd*x,y,-4.25],[.26,.070,.053],16,wood);box([sd*x,y+.037,-4.218],[.20,.024,.012],19,gold);
  }
 }
 // Natural cherry blossom petals: folded cupped geometry, individual pistil, multiple angles.
 const petal=(center,n,rot,rad,tint)=>{
  const Z=new THREE.Vector3(...n).normalize(),X=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,.1),Z).normalize(),Y=new THREE.Vector3().crossVectors(Z,X).normalize();
  if(X.lengthSq()<.001){X.set(1,0,0);Y.crossVectors(Z,X);}
  const c=new THREE.Vector3(...center),p=[],norm=[],uv=[],ix=[];
  for(let j=0;j<5;j++){
   const a=rot+j*Math.PI*2/5,D=X.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y,Math.sin(a)),T=new THREE.Vector3().crossVectors(Z,D);const off=p.length/3;
   for(let u=0;u<=4;u++)for(let v=0;v<=4;v++){const q=u/4,w=v/4*2-1,k=Math.sin(Math.PI*q)*.46;const P=c.clone().addScaledVector(D,rad*(.08+.97*q)).addScaledVector(T,rad*k*w).addScaledVector(Z,rad*(.13*Math.sin(q*Math.PI)+.10*w*w*q));p.push(...P.toArray());norm.push(...Z.toArray());uv.push(v/4,q);}
   for(let u=0;u<4;u++)for(let v=0;v<4;v++){const a0=off+u*5+v;ix.push(a0,a0+1,a0+6,a0,a0+6,a0+5);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();B.add(g,18,tint);
  const k=c.clone().addScaledVector(Z,rad*.13);B.add(new THREE.SphereGeometry(rad*.12,8,6),19,[.88,.69,.31],0,matrix(k.toArray()));
  for(let j=0;j<4;j++){const ang=rot+j*1.57;const e=k.clone().addScaledVector(X,Math.cos(ang)*rad*.21).addScaledVector(Y,Math.sin(ang)*rad*.21).addScaledVector(Z,.02);tube(k.toArray(),e.toArray(),rad*.024,rad*.013,19,[.84,.59,.29],5);}
 };
 const twig=(pts,r0,r1)=>{for(let j=0;j<pts.length-1;j++)tube(pts[j],pts[j+1],r0+(r1-r0)*j/(pts.length-1),r0+(r1-r0)*(j+1)/(pts.length-1),17,[.38,.22,.19],10);};
 const blooms=(c,rad,n,count)=>{
  for(let i=0;i<count;i++){const o=[(rand()-.5)*rad,(rand()-.5)*rad,(rand()-.5)*rad*.46],p=c.map((x,k)=>x+o[k]),sz=.030+rand()*.034;
   petal(p,[n[0]+(rand()-.5)*.7,n[1]+(rand()-.5)*.7,n[2]],rand()*6.283,sz,rand()>.30?[.99,.76,.82]:[.89,.55,.66]);}
 };
 // The screen's central display is a real curved flowering branch rather than a pale billboard.
 const trunk=[[-1.88,1.03,-4.20],[-1.47,1.37,-4.17],[-.96,1.62,-4.17],[-.48,1.83,-4.14],[.02,2.18,-4.16],[.43,2.44,-4.20],[1.12,2.63,-4.22]];
 twig(trunk,.062,.012);
 for(let i=1;i<trunk.length;i++){
  const c=trunk[i];const end=[c[0]+.11+(rand()-.5)*.17,c[1]+.36+rand()*.30,c[2]+.015];twig([c,[c[0]+.03,c[1]+.15,c[2]-.015],end],.021,.005);blooms(end,.22,[0,.2,1],8);
  if(i<6){const e=[c[0]+.23+(rand()-.3)*.27,c[1]+.15,c[2]+.07];twig([c,e],.013,.003);blooms(e,.18,[.1,.1,1],6);}
 }
 // Foreground garden detail away from the performance floor, layered branches and blossoms.
 for(const sd of [-1,1]){
  const x=sd*6.7;
  const start=[sd*8.3,-.70,-1.7],path=[start,[sd*8.0,1.05,-1.55],[sd*7.5,2.40,-1.80],[sd*7.0,3.83,-2.26],[x,5.10,-2.62]];
  twig(path,.24,.067);
  for(let j=1;j<path.length;j++){const a=path[j],c=[a[0]-sd*(.45+rand()*.42),a[1]+.7+rand()*.5,a[2]+.15];twig([a,[a[0]-sd*.2,a[1]+.34,a[2]+.08],c],.054,.009);blooms(c,.48,[-sd*.2,.1,1],20);}
 }
 const mesh=B.mesh(material);mesh.name='Real stage | lattice, lanterns, bark and blossoms';return mesh;
}
