import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {cos,sin,tau,mix} from './land';

export type Parent=T.Object3D;
export type Paint=T.ColorRepresentation|T.Material;
export type XYZ=[number,number,number];
export const vector=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export function group(parent?:Parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g
}
const paints=new Map<number,T.MeshLambertMaterial>();
export function paint(c:Paint):T.Material{
  if(c instanceof T.Material)return c;
  const hex=typeof c==='number'?c:new T.Color(c).getHex();
  let mat=paints.get(hex);
  if(!mat){mat=new T.MeshLambertMaterial({color:hex,side:T.DoubleSide});paints.set(hex,mat)}
  return mat
}
export const lit=(color:number)=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
export function mesh(parent:Parent,geo:T.BufferGeometry,c:Paint,x=0,y=0,z=0){
  const m=new T.Mesh(geo,paint(c));m.position.set(x,y,z);parent.add(m);
  m.castShadow=m.receiveShadow=true;return m
}
const sphere=new T.SphereGeometry(1,20,14), small=new T.SphereGeometry(1,10,7),bead=new T.SphereGeometry(1,8,5);
const cube=new T.BoxGeometry(),crystal=new T.OctahedronGeometry(1);
export function oval(p:Parent,c:Paint,x:number,y:number,z:number,w:number,h=w,d=w,low=false){
  const size=Math.max(w,h,d);
  const m=mesh(p,size<.071?bead:low||size<.156?small:sphere,c,x,y,z);m.scale.set(w,h,d);return m
}
export function gem(p:Parent,c:Paint,x:number,y:number,z:number,w:number,h=w,d=w){
  const m=mesh(p,crystal,c,x,y,z);m.scale.set(w,h,d);return m
}
export function box(p:Parent,c:Paint,x:number,y:number,z:number,w:number,h:number,d:number,r=0){
  const m=mesh(p,r?new RoundedBoxGeometry(w,h,d,1,r):cube,c,x,y,z);if(!r)m.scale.set(w,h,d);return m
}
export function cyl(p:Parent,c:Paint,x:number,y:number,z:number,top:number,bottom:number,h:number,n=16){
  return mesh(p,new T.CylinderGeometry(top,bottom,h,n),c,x,y,z)
}
export function hoop(p:Parent,c:Paint,x:number,y:number,z:number,r:number,thick:number,n=28){
  return mesh(p,new T.TorusGeometry(r,thick,6,n),c,x,y,z)
}
export function branch(p:Parent,c:Paint,a:XYZ,b:XYZ,ra:number,rb=ra,n=9){
  const A=vector(...a),B=vector(...b),mid=A.clone().lerp(B,.5);
  const m=cyl(p,c,mid.x,mid.y,mid.z,rb,ra,A.distanceTo(B),n);
  m.quaternion.setFromUnitVectors(vector(0,1,0),B.sub(A).normalize());return m
}
export function stroke(p:Parent,c:Paint,r:number,pts:XYZ[],n=12,sides=6){
  const path=new T.CatmullRomCurve3(pts.map(v=>vector(...v)));
  return mesh(p,new T.TubeGeometry(path,n,r,sides,false),c)
}
export function surface(u:number,v:number,coord:(i:number,j:number)=>XYZ,wrap=false){
  const pos=[],ix=[];
  for(let j=0;j<=v;j++)for(let i=0;i<(wrap?u:u+1);i++){
    pos.push(...coord(i/u,j/v));
    if(i<u&&j<v){
      const w=wrap?u:u+1,a=i+j*w,b=(i+1)%w+j*w;
      ix.push(a,b,a+w,a+w,b,b+w)
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setIndex(ix);g.computeVertexNormals();return g
}
// Horizontal section rings [height, half width, half depth, centre z, centre x].
type Ring=[number,number,number?,number?,number?];
export function shape(p:Parent,c:Paint,rings:Ring[],n=22,pleat=0){
  const geo=surface(n,rings.length-1,(t,f)=>{
    const [,rx,rz=rx,z=0,x=0]=rings[Math.round(f*(rings.length-1))];
    const a=t*tau,k=1+pleat*cos(7*a+f);
    return [x+k*rx*sin(a),rings[Math.round(f*(rings.length-1))][0],z+k*rz*cos(a)]
  },true);
  return mesh(p,geo,c)
}
// A tapered sweep with elliptical cross sections, useful for hair, roots, petals and horns.
export function quill(p:Parent,c:Paint,points:XYZ[],radius:number,flat=.65,n=9,power=1){
  const path=new T.CatmullRomCurve3(points.map(a=>vector(...a)));
  const frames=path.computeFrenetFrames(n,false);
  const geo=surface(8,n,(u,t)=>{
    const i=Math.round(t*n),v=path.getPointAt(t),r=radius*Math.pow(1-t,power)*(.66+1.1*sin(t*3));
    v.addScaledVector(frames.normals[i],r*cos(u*tau)).addScaledVector(frames.binormals[i],flat*r*sin(u*tau));
    return v.toArray()
  },true);
  return mesh(p,geo,c)
}
export const solid=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
export const bright=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
export class Batch{
  pos:number[]=[];norm:number[]=[];col:number[]=[];ix:number[]=[];
  add(geo:T.BufferGeometry,mat:T.Matrix4,c:T.Color){
    const start=this.pos.length/3,attr=geo.attributes,v=vector(),normal=new T.Matrix3().getNormalMatrix(mat);
    for(let i=0;i<attr.position.count;i++){
      v.fromBufferAttribute(attr.position,i).applyMatrix4(mat);this.pos.push(v.x,v.y,v.z);
      v.fromBufferAttribute(attr.normal,i).applyNormalMatrix(normal);this.norm.push(v.x,v.y,v.z);
      const co=attr.color;
      if(co)this.col.push(co.getX(i)*c.r,co.getY(i)*c.g,co.getZ(i)*c.b);
      else this.col.push(c.r,c.g,c.b)
    }
    const ix=geo.index;
    for(let i=0;i<(ix?.count??attr.position.count);i++)this.ix.push(start+(ix?ix.getX(i):i))
  }
  build(){
    const g=new T.BufferGeometry();
    for(const [name,data] of [['position',this.pos],['normal',this.norm],['color',this.col]] as const)
      g.setAttribute(name,new T.Float32BufferAttribute(data,3));
    g.setIndex(this.ix);g.computeBoundingSphere();return g
  }
}
// Bake local transforms and pigments while keeping articulated child groups separate.
export function bake(p:T.Group,material:T.Material=solid){
  const normal=new Batch(),glow=new Batch();
  for(const child of p.children){
    child.updateWorldMatrix(true,true)
  }
  const inv=p.matrixWorld.clone().invert(),tmp=new T.Matrix4();
  p.traverse(o=>{
    if(o instanceof T.Mesh){
      const batch=o.material.isMeshBasicMaterial?glow:normal;
      batch.add(o.geometry,tmp.multiplyMatrices(inv,o.matrixWorld),o.material.color)
    }
  });
  p.clear();
  if(normal.ix.length)mesh(p,normal.build(),material);
  if(glow.ix.length)mesh(p,glow.build(),bright).castShadow=false;
  return p
}
export function tint(a:number,b:number,t:number){return new T.Color(a).lerp(new T.Color(b),t)}
export function blade(p:Parent,c:Paint,length:number,width:number,droop:number){
  return mesh(p,surface(4,6,(u,t)=>[(u-.5)*width*(.03+sin(t*3.14)**.7),
    length*(.34*sin(t*2.9)-droop*t*t)-width*.3*Math.abs(u-.5)*sin(t*3.14),mix(0,length,t)]),c)
}
