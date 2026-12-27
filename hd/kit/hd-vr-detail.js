// Runtime bridge for Blender-authored relief and bevel detail.
// Original maps remain the color/style source; this layer adds micro-relief without more draw calls.
import * as THREE from './vendor/three.module.js';
import { HD_RES as N, HD_SURF, HD_GEO } from './hd-vr-assets.js';
import { HD_TREES } from './hd-vr-trees.js';
const surfaces = new Map(), geos = new Map(), n1 = N-1;
function data(kind) {
  if (!surfaces.has(kind) && HD_SURF[kind]) {
    surfaces.set(kind, Uint8Array.from(atob(HD_SURF[kind]), c => c.charCodeAt(0)));
  }
  return surfaces.get(kind);
}
export function hdSampler(kind) {
  const a = data(kind);
  if (!a) return null;
  const scale = kind === 'grass' || kind === 'dirt' ? 2 : 1;
  // [height, albedo] signed, periodic bilinear sample, reusable output
  const out = [0,0];
  return (u,v) => {
    const x = ((u*scale)%1+1)%1*N, y = ((v*scale)%1+1)%1*N;
    const i = Math.floor(x)%N,j = Math.floor(y)%N, tx=x-Math.floor(x),ty=y-Math.floor(y);
    const i1=i===n1?0:i+1,j1=j===n1?0:j+1;
    for(let c=0;c<2;c++){
      const k0=(j*N+i)*2+c,k1=(j*N+i1)*2+c,k2=(j1*N+i)*2+c,k3=(j1*N+i1)*2+c;
      out[c]=((a[k0]*(1-tx)+a[k1]*tx)*(1-ty)+(a[k2]*(1-tx)+a[k3]*tx)*ty-128)/127;
    }
    return out;
  };
}
export function hdGeometry(name){
  if(!geos.has(name)){
    const d=HD_GEO[name], g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(d.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(d.n,3));
    g.setIndex(d.i);g.computeBoundingBox();g.computeBoundingSphere();
    geos.set(name,g);
  }
  return geos.get(name);
}

const treeCache=new Map();
export function hdTreeGeometry(kind,lod,variant,part){
  const key=kind+lod+variant+part;
  if(!treeCache.has(key)){
    const d=HD_TREES[key], raw=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
    const p=Float32Array.from(new Int16Array(raw(d.p).buffer),v=>v/4096),
          n=Float32Array.from(new Int8Array(raw(d.n).buffer),v=>v/127),
          ix=new Uint16Array(raw(d.i).buffer);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(p,3));
    g.setAttribute('normal',new THREE.BufferAttribute(n,3));
    g.setIndex(new THREE.BufferAttribute(ix,1));g.computeBoundingBox();g.computeBoundingSphere();
    treeCache.set(key,g);
  }
  return treeCache.get(key);
}
let ice=null;
export function hdIceMaps(){
  if(ice)return ice;
  const sample=hdSampler('ice'), res=512, h = new Float32Array(res*res);
  const normal=new Uint8Array(res*res*4), rough=new Uint8Array(res*res*4);
  for(let y=0;y<res;y++)for(let x=0;x<res;x++){
    const d=sample(x/res,y/res),k=(y*res+x)*4;h[k/4]=d[0];
    // The bright hairline scratches are rougher than freshly polished ice.
    const r=THREE.MathUtils.clamp(.20+d[1]*.55,.10,.5);
    rough.set([255,Math.round(r*255),255,255],k);
  }
  for(let y=0;y<res;y++)for(let x=0;x<res;x++){
    const k=(y*res+x)*4,l=h[y*res+(x+res-1)%res],r=h[y*res+(x+1)%res],
      t=h[((y+res-1)%res)*res+x],b=h[((y+1)%res)*res+x];
    const nx=(l-r)*14,ny=(b-t)*14,f=1/Math.hypot(nx,ny,1);
    normal.set([(nx*f*.5+.5)*255,(ny*f*.5+.5)*255,(f*.5+.5)*255,255],k);
  }
  const mk=(a)=>{
    const c=document.createElement('canvas');c.width=c.height=res;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(a),res,res),0,0);
    const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(7,14);t.anisotropy=4;
    return t;
  };
  ice={normalMap:mk(normal),roughnessMap:mk(rough),normalScale:new THREE.Vector2(.27,.27),roughness:1};
  return ice;
}

