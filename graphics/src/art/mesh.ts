import * as T from 'three'
import {V} from '../math'

// The same normals three works out, to the last digit, without going through
// a vector object for every corner. The islands have millions of them.
export function normals(geo:T.BufferGeometry){
   const {index,attributes}=geo,p=(attributes.position as T.BufferAttribute).array
   if(!index)return geo.computeVertexNormals()
   const f=index.array,n=new Float32Array(p.length)
   for(let i=0;i<f.length;i+=3){
      const a=3*f[i],b=3*f[i+1],c=3*f[i+2],bx=p[b],by=p[b+1],bz=p[b+2]
      const cx=p[c]-bx,cy=p[c+1]-by,cz=p[c+2]-bz,ax=p[a]-bx,ay=p[a+1]-by,az=p[a+2]-bz
      const x=cy*az-cz*ay,y=cz*ax-cx*az,z=cx*ay-cy*ax
      n[a]+=x;n[a+1]+=y;n[a+2]+=z
      n[b]+=x;n[b+1]+=y;n[b+2]+=z
      n[c]+=x;n[c+1]+=y;n[c+2]+=z
   }
   for(let i=0;i<n.length;i+=3){
      const x=n[i],y=n[i+1],z=n[i+2],l=1/(Math.sqrt(x*x+y*y+z*z)||1)
      n[i]=x*l;n[i+1]=y*l;n[i+2]=z*l
   }
   geo.setAttribute('normal',new T.BufferAttribute(n,3))
}

// Vertex colour is linear reflectance. Mask channels are specific to each
// surface family, e.g. cavity, wind response and variation for living things.
// The lists have room to spare, so go by `count`, never by their length, and do not keep one of them while points are
// being added: when the room runs out they are moved. Growing a plain list number by number took three times as long.
export class Draft {
 p=new Float64Array(384)
 uv=new Float64Array(256)
 c=new Float64Array(384)
 mask=new Float64Array(384)
 n:number[]=[]
 faces:number[]=[]
 count=0
 // What the second mask says of all that is swept, lofted or turned in here. With 1 the paint of a wall takes it for
 // one piece, hewn or fired, and draws no courses on it.
 piece=0
 private grow(){
   const wider=(a:Float64Array)=>{const b=new Float64Array(a.length*4);b.set(a);return b}
   this.p=wider(this.p);this.uv=wider(this.uv);this.c=wider(this.c);this.mask=wider(this.mask)
 }
 point(v:V,color:T.Color,u=0,w=0,r=1,g=0,b=0,n?:V){
   const k=this.count++,i=3*k,j=2*k
   if(i>=this.p.length)this.grow()
   const {p,c,uv,mask}=this
   p[i]=v.x;p[i+1]=v.y;p[i+2]=v.z
   c[i]=color.r;c[i+1]=color.g;c[i+2]=color.b
   uv[j]=u;uv[j+1]=w
   mask[i]=r;mask[i+1]=g;mask[i+2]=b
   if(n)this.n.push(n.x,n.y,n.z)
   return k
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
 /** Like join from the first point on, for land that is seen from above: every square is cut along the diagonal that is
  * more level, or an edge that runs across the net has teeth. Remembers how many points stand in one row. */
 drape(nx:number,ny:number){
   const w=nx+1,p=this.p
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
     const a=j*w+i,c=a+w+1
     if(Math.abs(p[3*a+1]-p[3*c+1])<Math.abs(p[3*a+4]-p[3*c-2]))this.quad(a+1,c,c-1,a)
     else this.quad(a,a+1,c,c-1)
   }
   this.across=w
 }
 private across?:number
 geometry(){
   const geo=new T.BufferGeometry()
   if(this.across)geo.userData.across=this.across
   geo.setAttribute('position',new T.BufferAttribute(new Float32Array(this.p.subarray(0,3*this.count)),3))
   geo.setAttribute('color',new T.BufferAttribute(new Float32Array(this.c.subarray(0,3*this.count)),3))
   geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(this.uv.subarray(0,2*this.count)),2))
   geo.setAttribute('mask',new T.BufferAttribute(new Float32Array(this.mask.subarray(0,3*this.count)),3))
   geo.setIndex(this.faces)
   if(this.n.length===3*this.count)geo.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
   else normals(geo)
   geo.computeBoundingSphere()
   // A point that is nowhere (no ground below it, a root of something negative) spoils the whole shape. While building, say so where it is made.
   if(import.meta.env?.DEV&&!Number.isFinite(geo.boundingSphere!.radius))throw new Error(`point ${Math.floor(this.p.findIndex(v=>!Number.isFinite(v))/3)} of a shape is nowhere`)
   return geo
 }
 mesh(material:T.Material,name:string){
   const m=new T.Mesh(this.geometry(),material)
   m.name=name
   return m
 }
}
