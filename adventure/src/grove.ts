import {resolutions} from './lod';
import {puzzlePoint} from './places';
import * as T from 'three';
import {group,bake,mesh,solid,branch,vector,blade,tint,type XYZ} from './forms';
import {cos,sin,tau,mix,clamp,smooth,min,abs,hypot,random,noise,ground,nearest,local,heights,div,step,span,path,type Site,sites} from './land';
import {earth,crown,meadow} from './light';
import {Space} from './collision';

export function terrain(i:number,j:number){
  const data=heights(i,j);
  const geo=new T.PlaneGeometry(span,span,div,div).rotateX(-Math.PI/2).translate((i+.5)*span,0,(j+.5)*span);
  const pos=geo.attributes.position,col=[],norm=geo.attributes.normal;
  for(let k=0;k<pos.count;k++){
    const x=pos.getX(k),z=pos.getZ(k),h=data[k];
    pos.setY(k,h);
    const slopeX=ground(x-step,z)-ground(x+step,z),slopeZ=ground(x,z-step)-ground(x,z+step);
    const n=vector(slopeX,step*2,slopeZ).normalize();
    norm.setXYZ(k,n.x,n.y,n.z);
    const s=nearest(x,z),q=local(s,x,z),w=noise(x,z,.15),m=noise(x,z,.066),a=hypot(q.x,q.z+34);
    const road=min(path(q.x,q.z),abs(a-9)*1.6)+w*.94;
    const color=tint(s.shade,s.grass,clamp(.57+w*.59+m*.84));
    const rock=tint(s.rock,0xd1a584,.12+w*.19);
    color.lerp(rock,smooth(.91,.63,n.y+w*.11));
    if(s.id===6)color.lerp(new T.Color(0xfffaff),smooth(21,33,h)*smooth(.62,.94,n.y));
    if(s.id!==8)color.lerp(tint(0xf7dd9e,0xc49a6e,.25+w*.5),smooth(3.4,1,h)*smooth(.51,.79,n.y));
    const roadColor=s.id===8?0x698bb0:s.id===6?0xcac0d8:s.id===1?0xb36142:0xe0b677;
    color.lerp(tint(roadColor,0xfce7ab,.14+.12*m),smooth(2.7,.94,road)*smooth(57,47,hypot(q.x,q.z))*.96);
    color.multiplyScalar((1+w*.14+.1*noise(x,z,.55))*mix(.65,1,smooth(-10,.6,h)));
    col.push(color.r,color.g,color.b)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  geo.setIndex(resolutions[0]);geo.computeBoundingBox();geo.computeBoundingSphere();
  const m=new T.Mesh(geo,earth);m.receiveShadow=m.castShadow=true;return m
}

function clump(seed:number,rock=false){
  const geo=rock?new T.DodecahedronGeometry(1,1):new T.SphereGeometry(1,14,10);
  const a=geo.attributes.position,colors=[];
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
    const k=1+.35*noise(x+z+seed,y-z,1.74)+.12*noise(x-z,y+z,4.8);
    a.setXYZ(i,x*k,rock?Math.min(.77,y*k):y*k,z*k);
    const l=.6+.4*y+.25*noise(x+seed,z-y,3);
    colors.push(l+.11,l+.09,l+.21)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();return geo
}

function tree(seed:number,type:number){
  const g=group(),rand=random(seed),leaves=group();
  const wood=type===2?0x674452:0x795640;
  const bend=(rand()-.5)*1.7;
  const trunk:XYZ[]=[[0,-.7,0],[0,.42,0],[bend,2.3,.3],[bend*.6,4.5,.1],[bend,6.4,-.35]];
  const radii=[.94,.58,.42,.3,.12];
  for(let i=1;i<trunk.length;i++)branch(g,wood,trunk[i-1],trunk[i],radii[i-1],radii[i],8);
  for(let i=0;i<5;i++){
    const a=i*2.4;
    branch(g,wood,[0,.8,0],[sin(a)*1.36,-.32,cos(a)*1.36],.32,.15,6)
  }
  const palm=type===7||type===4;
  if(palm){
    for(let i=0;i<14;i++){
      const l=blade(leaves,i%2?0xfffada:0xb9d99a,2.8+rand()*1.4,1.3,rand()*.55);
      l.position.set(bend,6.35,-.35);l.rotation.order='YXZ';l.rotation.y=i*2.4;l.rotation.x=-.43+i*.064
    }
  }else for(let i=0;i<9;i++){
    const a=i*2.4+rand()*.5,r=(1-i/11)*2.6,h=3.7+i*.41+rand()*.57;
    const end:XYZ=[bend*.6+sin(a)*r,h,cos(a)*r];
    const mid:XYZ=[bend*.74+sin(a)*r*.66,h-.92,cos(a)*r*.72];
    branch(g,wood,[bend*.78,h-1.96,.14],mid,.21,.13,6);
    branch(g,wood,mid,end,.14,.06,6);
    if(type===1&&i%2===0)continue;
    const color=tint(0xb3ceac,0xfff8d6,clamp(i*.12+rand()*.25));
    const m=mesh(leaves,clumps[i%3],color,...end);
    m.scale.set(1.52+rand()*.8,1.05+rand()*.63,1.5+rand()*.9);
    m.rotation.y=a;
    // Smaller serrations around the broad painted mass.
    for(let j=0;j<18;j++){
      const b=j*2.4,rad=1.6+rand()*.6;
      const leaf=mesh(leaves,leafGeo,j%3?color:0xfff4bc,end[0]+sin(b)*rad,h+rand()*.97-.57,end[2]+cos(b)*rad);
      leaf.rotation.set(rand()-.5,b,rand()-.5);leaf.scale.set(.32,.25,.57)
    }
  }
  bake(g);bake(leaves,crown);
  return [(g.children[0] as T.Mesh).geometry,(leaves.children[0] as T.Mesh).geometry] as T.BufferGeometry[]
}
const clumps=[clump(17),clump(1),clump(771)],rocks=[clump(2,true),clump(6,true)];
const leafGeo=new T.OctahedronGeometry(1);
const trees=new Map<number,T.BufferGeometry[]>();
function treeModel(type:number,variant:number){
  const key=type*10+variant;
  if(!trees.has(key))trees.set(key,tree(key*378+27,type));
  return trees.get(key)!
}

class Scatter{
  list=new Map<T.BufferGeometry,{material:T.Material,items:[T.Matrix4,T.Color][]}>();
  add(geo:T.BufferGeometry,material:T.Material,x:number,y:number,z:number,scale:number,height:number,yaw:number,c:T.Color){
    let bin=this.list.get(geo);
    if(!bin){bin={material,items:[]};this.list.set(geo,bin)}
    bin.items.push([new T.Matrix4().makeRotationY(yaw).scale(vector(scale,height,scale)).setPosition(x,y,z),c])
  }
  finish(p:T.Group){
    for(const [geo,{items,material}] of this.list){
      const m=new T.InstancedMesh(geo,material,items.length);
      items.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,c)});
      m.receiveShadow=m.castShadow=true;p.add(m)
    }
  }
}
export function reserved(s:Site,x:number,z:number){
  const q=local(s,x,z);
  for(let n=0;n<3;n++){const p=puzzlePoint(s,n);if(hypot(p.x-x,p.z-z)<4.5)return true}
  return path(q.x,q.z)<3.8||hypot(q.x,q.z+34)<17||hypot(q.x,q.z-45)<8||
    hypot(q.x+4,q.z-27)<6||hypot(q.x+39,q.z+26)<5||hypot(q.x-45,q.z-26)<4||
    hypot(q.x+27,q.z-39)<5||hypot(q.x-13,q.z-6)<5||hypot(q.x-7,q.z-21)<4||
    hypot(q.x+20,q.z-9)<4||hypot(q.x+15,q.z+7)<4||hypot(q.x-24,q.z+12)<4
}
export function grove(s:Site,space:Space){
  const g=group(),rand=random(3201+s.id*755),scatter=new Scatter();
  const type=[0,1,2,0,4,2,2,7,1,2][s.id];
  for(let i=0;i<540;i++){
    const x=s.x+rand()*144-72,z=s.z+rand()*144-72,y=ground(x,z);
    if(reserved(s,x,z)||nearest(x,z)!==s)continue;
    const yaw=rand()*tau,b=rand(),slope=abs(ground(x+1,z)-y)+abs(ground(x,z+1)-y);
    const grow=s.id===8?y<-5:y>1.3;
    if(grow&&slope<1.17&&noise(x+100,z,.058)>.04&&b<(s.id===4?.85:s.id===3?.22:.48)){
      const size=(.58+rand()*.69)*(s.id===4?1.5:1);
      const [wood,leaves]=treeModel(type,i%2);
      scatter.add(wood,solid,x,y,z,size,size,yaw,new T.Color(s.id===8?0x937bc7:0xffffff));
      scatter.add(leaves,crown,x,y,z,size,size,yaw,tint(s.leaf,s.id===2?0xffebe8:0xffe165,rand()*.21));
      space.add({x,z},.49*size,5*size,y-.3,false);
    }else if((slope>.76||y<1.6||b<.26)&&y> -20){
      const size=.4+rand()**2*2.55,h=size*(.49+rand()*.84);
      scatter.add(rocks[i%2],solid,x,y-.16,z,size,h,yaw,tint(s.rock,0xfce6bd,rand()*.42));
      if(h>.66)space.add({x,z},size*.8,h*.78+.88,y-1)
    }else if(grow){
      const size=.48+rand();
      scatter.add(clumps[0],crown,x,y,z,size,size*.73,yaw,tint(s.leaf,s.shade,.12+rand()*.72))
    }
  }
  scatter.finish(g);return g
}

// One compact indexed mesh per meadow patch. The tip weight doubles as wind compliance.
export function lawn(i:number,j:number){
  const width=16,rand=random(27117*i+613*j+5137);
  const pos:number[]=[],clr:number[]=[],ix:number[]=[],uv:number[]=[],nor:number[]=[];
  const v=(x:number,y:number,z:number,c:T.Color,l:number,u:number)=>{
    pos.push(x,y,z);clr.push(c.r*l,c.g*l,c.b*l);uv.push(0,u);nor.push(0,1,0)
  };
  for(let n=0;n<925;n++){
    const x=(i+rand())*width,z=(j+rand())*width,h=ground(x,z),s=nearest(x,z);
    if(h<1&&s.id!==8)continue;
    const q=local(s,x,z),road=path(q.x,q.z),k=noise(x,z,.24);
    if(road<1.6+rand()*.8+k||abs(ground(x+.6,z)-h)>.56||noise(x,z,.113)<-.42)continue;
    const size=(.16+rand()*.24+.21*k)*(s.id===8?2.5:s.id===6?.39:1);
    const c=tint(s.shade,s.grass,clamp(.58+noise(x,z,.07)+rand()*.43));
    for(let a=0;a<4;a++){
      const b=a*2.4,dx=cos(b),dz=sin(b),r=.07+rand()*.15;
      const X=x+r*dx,Z=z+r*dz,Y=ground(X,Z)-.045;
      const base=pos.length/3,H=size*(.53+rand()*.64),w=.024+rand()*.024;
      v(X-w*dz,Y,Z+w*dx,c,.52,0);v(X+w*dz,Y,Z-w*dx,c,.59,0);
      v(X+.38*H*dx,Y+H,Z+.41*H*dz,c,1.46,1);ix.push(base,base+2,base+1);
    }
    if(rand()<.12+.14*k){
      const f=new T.Color(rand()<.46?s.accent:rand()<.63?0xfffee2:0xffce44);
      const y=h+size*1.22,idx=pos.length/3;
      v(x-.013,h,z,c,.7,0);v(x+.013,h,z,c,.77,0);v(x,y,z,c,1,1);ix.push(idx,idx+2,idx+1);
      for(let a=0;a<5;a++){
        const b=a*tau/5,r=.084+rand()*.052,d=pos.length/3;
        v(x,y,z,f,.86,1);v(x+r*cos(b-.55),y+r*.34,z+r*sin(b-.55),f,1.33,1);
        v(x+r*cos(b),y+r*.73,z+r*sin(b),f,1.5,1);v(x+r*cos(b+.55),y+r*.34,z+r*sin(b+.55),f,1.23,1);
        ix.push(d,d+2,d+1,d,d+3,d+2)
      }
    }
  }
  const geo=new T.BufferGeometry();
  for(const [name,data] of [['position',pos],['color',clr],['uv',uv],['normal',nor]] as const)
    geo.setAttribute(name,new T.Float32BufferAttribute(data,name==='uv'?2:3));
  geo.setIndex(ix);const m=new T.Mesh(geo,meadow);m.receiveShadow=true;return m
}
export class Wilds{
  chunks:T.Mesh[]=[];
  islands:T.Group[]=[];
  fields=new Map<number,T.Mesh>();
  cached=new Map<number,T.Mesh>();
  constructor(readonly root:T.Scene,space:Space){
    for(let j=-7;j<=6;j++)for(let i=-10;i<=6;i++){
      const m=terrain(i,j);root.add(m);this.chunks.push(m)
    }
    for(const s of sites){
      const g=grove(s,space);root.add(g);this.islands.push(g)
    }
  }
  update(x:number,z:number,full=false,radius=30){
    for(const m of this.chunks){
      const p=m.geometry.boundingSphere!;
      const d=hypot(p.center.x-x,p.center.z-z);
      m.visible=d<255&&(d<67||m.geometry.boundingBox!.max.y>-9);
      if(!m.visible)continue;
      m.castShadow=d<88;
      m.geometry.setIndex(resolutions[d<64?0:d<108?1:d<177?2:3])
    }
    this.islands.forEach((g,i)=>{g.visible=hypot(sites[i].x-x,sites[i].z-z)<151});
    const wanted=new Set<number>();
    const patches=[];
    for(let j=Math.floor((z-radius)/16);j<=Math.floor((z+radius)/16);j++)
      for(let i=Math.floor((x-radius)/16);i<=Math.floor((x+radius)/16);i++){
        const d=hypot(i*16+8-x,j*16+8-z);
        if(d>radius+5)continue;
        const key=i*1111+j;wanted.add(key);
        if(!this.fields.has(key))patches.push({i,j,key,d})
      }
    for(const [key,m] of this.fields)if(!wanted.has(key)){
      this.root.remove(m);this.fields.delete(key);this.cached.set(key,m);
      if(this.cached.size>30){
        const oldest=this.cached.keys().next().value!;
        this.cached.get(oldest)!.geometry.dispose();this.cached.delete(oldest)
      }
    }
    for(const {i,j,key} of patches.sort((a,b)=>a.d-b.d).slice(0,full?Infinity:1)){
      const m=this.cached.get(key)??lawn(i,j);this.cached.delete(key);this.root.add(m);this.fields.set(key,m)
    }
  }
}
