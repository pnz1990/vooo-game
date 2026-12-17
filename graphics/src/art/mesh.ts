import * as T from 'three'
import {V} from '../math'

// Vertex colour is linear reflectance. Mask channels are specific to each
// surface family, e.g. cavity, wind response and variation for living things.
export class Draft {
 p:number[]=[]
 n:number[]=[]
 uv:number[]=[]
 c:number[]=[]
 mask:number[]=[]
 faces:number[]=[]
 get count(){return this.p.length/3}
 point(v:V,color:T.Color,u=0,w=0,r=1,g=0,b=0,n?:V){
   this.p.push(v.x,v.y,v.z)
   this.c.push(color.r,color.g,color.b)
   this.uv.push(u,w)
   this.mask.push(r,g,b)
   if(n)this.n.push(n.x,n.y,n.z)
   return this.count-1
 }
 triangle(a:number,b:number,c:number){this.faces.push(a,b,c)}
 quad(a:number,b:number,c:number,d:number,flip=false){
   if(flip)this.faces.push(a,d,b,d,c,b)
   else this.faces.push(a,b,d,b,c,d)
 }
 // Increasing U crossed into increasing V gives the outward normal.
 join(first:number,nx:number,ny:number,flip=false){
   const w=nx+1
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
     const a=first+j*w+i
     this.quad(a,a+1,a+w+1,a+w,flip)
   }
 }
 geometry(){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
   geo.setAttribute('mask',new T.Float32BufferAttribute(this.mask,3))
   geo.setIndex(this.faces)
   if(this.n.length===this.p.length)geo.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
   else geo.computeVertexNormals()
   geo.computeBoundingSphere()
   return geo
 }
 mesh(material:T.Material,name:string){
   const m=new T.Mesh(this.geometry(),material)
   m.name=name
   return m
 }
}
