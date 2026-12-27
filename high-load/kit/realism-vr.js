// Photo-sourced surface library for the optional high-load VR editions only.
// This module is inert unless a game explicitly requests its own profile.
import * as THREE from './vendor/three.module.js';
const ROOT = new URL('./real-vr/', import.meta.url);
const profiles = {
  'prism-rally': { surfaces: ['metal','concrete'] },
  'gate-rush': { surfaces: ['metal','rock'] },
  'toss': { surfaces: ['grass','wood','metal'], trees: true, sky:['sky-dusk',.85,0] },
  'echo-hunt': { surfaces: ['forest','rock','wood'], trees: true, sky:['sky-night',.78,1] },
  'punch-pop': { surfaces: ['metal','concrete','floor','fabric'] },
  'home-run': { surfaces: ['grass','dirt','wood','concrete'], sky:['sky-night',.42,1] },
  'bow': { surfaces: ['grass','stone','wood','rock'], trees:true, sky:['sky-day',.92,0] },
  'parry': { surfaces: ['stone','rock','metal'] },
  'star-link': { surfaces: ['forest','wood','rock'], trees:true, sky:['sky-night',.82,1] },
  'pose': { surfaces: ['floor','metal','concrete','fabric'] },
  'egg-catch': { surfaces: ['grass','clay','wood','metal','rock'], trees:true, sky:['sky-day',.93,0] },
  'light-trace': { surfaces: ['wood','rock'], trees:true, sky:['sky-night',.8,1] },
  'baseball': { surfaces: ['grass','dirt','wood','concrete'], trees:true, sky:['sky-day',.92,0] },
  'ping-pong': { surfaces: ['floor','wood','snow','stone','rock','plaster'], trees:true },
  'ice-hockey': { surfaces: ['snow','metal','concrete'] },
};
const roughAssets = new Set(['grass','dirt','clay','floor','metal','concrete','snow','fabric','plaster']);
let profile={}, game='', treeData=[], prep;
const sources=new Map(), maps=new Map(), trees=new Map();
function image(name, srgb, sky=false) {
  if (sources.has(name)) return sources.get(name);
  const job = new THREE.TextureLoader().loadAsync(new URL(name+'.webp', ROOT).href).then(t=>{
    t.wrapS=THREE.RepeatWrapping; t.wrapT=sky?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;
    t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace; t.anisotropy=8;
    maps.set(name,t); return t;
  }).catch(e=>{console.warn('High-load visual asset unavailable: '+name,e);return null;});
  sources.set(name,job); return job;
}
async function readTrees() {
  try {
    const r=await fetch(new URL('trees.bin',ROOT));if(!r.ok)throw new Error('HTTP '+r.status);
    const b=await r.arrayBuffer(), d=new DataView(b); let p=8;
    if(d.getUint32(0,false)!==0x52565031||d.getUint32(4,true)!==5)throw new Error('Invalid tree header');
    const arr=[];
    for(let i=0;i<5;i++) {
      if(p+8>b.byteLength)throw new Error('Truncated tree asset');
      let n=d.getUint32(p,true), split=d.getUint32(p+4,true);p+=8;
      if(!n||n>50000||split>n||n%3||split%3||p+n*32>b.byteLength)throw new Error('Invalid tree ranges');
      const f=k=>{const v=new Float32Array(b,p,n*k);p+=n*k*4;return v};
      arr.push({n,split,pos:f(3),nor:f(3),uv:f(2)});
    }
    if(p!==b.byteLength)throw new Error('Trailing tree data');
    treeData=arr;
  } catch(e) { console.warn('High-load tree fallback',e); }
}
export function prepareRealism(id) {
  if(prep)return prep;
  game=id; profile=profiles[id]||{};
  const pending=[];
  for(const name of profile.surfaces||[]) {
    pending.push(image(name,true),image(name+'-n',false));
    if(roughAssets.has(name))pending.push(image(name+'-r',false));
  }
  if(profile.sky)pending.push(image(profile.sky[0],true,true));
  if(profile.trees)pending.push(readTrees(),image('bark',true),image('bark-n',false),image('foliage',true),image('fir',true));
  prep=Promise.allSettled(pending);
  return prep;
}
function tile(name,rep=[1,1]) {
  const t=maps.get(name);if(!t)return null;
  const u=t.clone();u.repeat.set(...rep);u.needsUpdate=true;return u;
}
const surfaceKey = (kind,o)=>{
  if(kind==='grass')return game==='echo-hunt'||game==='star-link'?'forest':'grass';
  if(kind==='dirt')return game==='baseball'||game==='home-run'?'dirt':game==='egg-catch'?'clay':game==='gate-rush'?'rock':'forest';
  if(kind==='wood')return game==='pose'||game==='ping-pong'?'floor':'wood';
  if(kind==='panel'||kind==='brushed')return 'metal';
  if(kind==='stone')return 'stone';
  return kind;
};
export function photoMaterial(kind,o={},rep=1,m={}) {
  const name=surfaceKey(kind,o), r=Array.isArray(rep)?rep:[rep,rep];
  if(!maps.has(name))return null;
  // One physical tile is smaller than the original procedural repeat for sports grass and indoor floors.
  const s = name==='grass'?2.3 : name==='dirt'||name==='clay'?1.65 : name==='metal'?1.4 : name==='floor'?1.2 : 1.3;
  const uv=r.map(x=>x*s), {metal=0,...rest}=m;
  const tint=new THREE.Color(0xffffff);
  if(name==='grass') tint.set(game==='baseball'||game==='home-run'?0xb8ef9a:0xd5f2af);
  if(name==='metal') {
    tint.set(o.b??0x9daabf);
    // Keep coloured sci-fi lighting but avoid multiplying two already dark surfaces.
    tint.lerp(new THREE.Color(0xffffff),.55);
  }
  if(name==='rock'&&game==='gate-rush')tint.set(0xa0b7ff);
  if(name==='stone'&&game==='parry')tint.set(0xc5b9dc);
  const normal=tile(name+'-n',uv), rough=tile(name+'-r',uv);
  return new THREE.MeshStandardMaterial({
    map:tile(name,uv),color:tint,normalMap:normal,normalScale:new THREE.Vector2(.78,.78).multiplyScalar(o.bump??1),
    roughnessMap:rough,roughness: rough?(kind==='panel'?.70:kind==='wood'?.83:1):(o.rough??.9),
    metalness:metal,envMapIntensity:kind==='panel'?1.2:kind==='wood'?.9:.55,...rest
  });
}
// Physical material on already-authored non-human static objects. Triplanar-style per-face UVs
// use local positions and the dominant face normal; all vertices/indices and bounds stay intact.
const detailMaps=new Map();
function detailMap(name) {
  if(detailMaps.has(name))return detailMaps.get(name);
  const src=maps.get(name);if(!src?.image)return null;
  const c=document.createElement('canvas');c.width=c.height=768;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(src.image,0,0,c.width,c.height);
  const im=ctx.getImageData(0,0,c.width,c.height),a=im.data;
  let l=0;
  for(let i=0;i<a.length;i+=4)l+=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];
  const avg=l/(a.length/4);
  // Use photo luminance as an albedo modulation, not an additional baked shadow.
  for(let i=0;i<a.length;i+=4){
    const y=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2],v=Math.max(120,Math.min(255,225+(y-avg)*.85));
    a[i]=a[i+1]=a[i+2]=v;a[i+3]=255;
  }
  ctx.putImageData(im,0,0);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;
  detailMaps.set(name,t);return t;
}
export function photoNormal(name,rep=[1,1]) { return tile(name+'-n',rep); }
export function photoDetail(mesh, name, density=.8, bump=.55) {
  const base=maps.get(name); if(!base||!mesh?.isMesh||!mesh.geometry?.attributes?.normal||Array.isArray(mesh.material))return mesh;
  const g=mesh.geometry, p=g.attributes.position, n=g.attributes.normal, uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++) {
    const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));let u,v;
    if(ay>=ax&&ay>=az){u=p.getX(i);v=p.getZ(i)}
    else if(ax>=az){u=p.getZ(i);v=p.getY(i)}
    else{u=p.getX(i);v=p.getY(i)}
    uv[i*2]=u*density;uv[i*2+1]=v*density;
  }
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  const m=mesh.material;
  m.map=detailMap(name);
  if(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial){m.normalMap=tile(name+'-n');m.normalScale.setScalar(bump);}
  // Retain the separate game cues encoded in vertex colours/emission. Do not change shadow flags.
  m.color?.lerp(new THREE.Color(0xffffff),.15);m.needsUpdate=true;
  return mesh;
}
export function photoSky() {
  if(!profile.sky)return null;
  const [name,strength,horizon]=profile.sky,t=maps.get(name);
  return t?{t,strength,horizon}:null;
}
export function realTreeData(o) {
  if(!treeData.length||!maps.has('bark')||!maps.has(o.pine?'fir':'foliage'))return null;
  const idx=(o.pine?0:2)+(Math.abs(o.seed|0)%(o.pine?2:3));
  const d=treeData[idx], key=idx+':'+(o.leafTop===0xe8f0ff?'snow':'natural');
  if(trees.has(key))return trees.get(key);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(d.pos,3));
  g.setAttribute('normal',new THREE.BufferAttribute(d.nor,3));
  g.setAttribute('uv',new THREE.BufferAttribute(d.uv,2));
  g.addGroup(0,d.split,0);g.addGroup(d.split,d.n-d.split,1);
  g.computeBoundingBox();g.computeBoundingSphere();
  const bark=new THREE.MeshStandardMaterial({map:tile('bark'),normalMap:tile('bark-n'),normalScale:new THREE.Vector2(.68,.68),roughness:.94,color:0xf2e7dc});
  const leaf=new THREE.MeshLambertMaterial({map:tile(o.pine?'fir':'foliage'),side:THREE.DoubleSide,alphaTest:.43,transparent:false,color:o.leafTop===0xe8f0ff?0xddede5:0xffffff});
  const res={g,materials:[bark,leaf]}; trees.set(key,res);return res;
}
export function realIceMaps() {
  // Photo-captured frost relief; leave existing rink markings untouched.
  const normal=tile('snow-n',[9,18]),rough=tile('snow-r',[7,14]);
  if(!normal)return {};
  return {normalMap:normal,normalScale:new THREE.Vector2(.17,.17),roughnessMap:rough,roughness:.42};
}

export function realisticRock(geometry) {
  if(!maps.has('rock'))return null;
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,envMapIntensity:.48});
  const tmp=new THREE.Mesh(geometry,m);
  photoDetail(tmp,'rock',2.2,.62);
  return m;
}
