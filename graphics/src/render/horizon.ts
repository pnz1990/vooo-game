import {Mesh,type Group,type Vector3,type Box3} from 'three'

// This occluder deliberately knows only about the continuous, solid
// heightfield. Bridges, roofs and foliage can never seal a hole in it.
// Build a lower bound for each cell from every triangle touching it. A
// triangle's entire XZ rectangle and its lowest corner are conservative.
const stride=512
const sectors=256,turn=sectors/(2*Math.PI),halfAngle=Math.PI/sectors
const pitch=1.125,steps=112,cosine=Math.cos(halfAngle)
const width=Math.tan(halfAngle)
const far=steps*pitch
const dx=new Float64Array(sectors),dz=new Float64Array(sectors)
for(let i=0;i<sectors;i++){
   dx[i]=Math.cos((i+.5)/turn)
   dz[i]=Math.sin((i+.5)/turn)
}

// Whatever can tell that a thing is hidden from where the lens is.
export interface Cover{
   begin(eye:Vector3):void
   box(b:Box3,pad?:number):boolean
   // The same for a row of boxes: the lowest corner, then the highest.
   cell?(boxes:Float64Array,i:number,pad?:number):boolean
   hidden(x:number,z:number,top:number,radius:number):boolean
}
export class Horizon implements Cover{
   private minimum=[new Float32Array(stride*stride).fill(Infinity)]
   private upper=new Float32Array(stride*stride).fill(-Infinity)
   private profile=new Float32Array(sectors*(steps+1))
   private ready=new Uint8Array(sectors)
   private x=Infinity
   private y=Infinity
   private z=Infinity
   private active=false
   constructor(readonly tiles:Group,private west=-88,private south=-196,private unit=.5,private clearance=.052){
      for(const tile of tiles.children){
         if(!(tile instanceof Mesh))continue
         const {geometry}=tile
         if(!geometry.boundingBox)geometry.computeBoundingBox()
         const pos=geometry.attributes.position.array,indices=geometry.index.array
         for(let t=0;t<indices.length;t+=3){
            const a=3*indices[t],b=3*indices[t+1],c=3*indices[t+2]
            const x0=Math.max(0,Math.floor((Math.min(pos[a],pos[b],pos[c])-west)/unit))
            const x1=Math.min(stride-1,Math.floor((Math.max(pos[a],pos[b],pos[c])-west)/unit))
            const z0=Math.max(0,Math.floor((Math.min(pos[a+2],pos[b+2],pos[c+2])-south)/unit))
            const z1=Math.min(stride-1,Math.floor((Math.max(pos[a+2],pos[b+2],pos[c+2])-south)/unit))
            const lo=Math.min(pos[a+1],pos[b+1],pos[c+1])
            const hi=Math.max(pos[a+1],pos[b+1],pos[c+1])
            for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
               const k=j*stride+i
               if(lo<this.minimum[0][k])this.minimum[0][k]=lo
               if(hi>this.upper[k])this.upper[k]=hi
            }
         }
      }
      const first=this.minimum[0]
      for(let i=0;i<first.length;i++)if(!Number.isFinite(first[i]))first[i]=-Infinity
      // A minimum pyramid lets a cross-section touch at most four cells.
      for(let n=stride/2;n>=16;n/=2){
         const prev=this.minimum.at(-1)!,next=new Float32Array(n*n)
         for(let j=0;j<n;j++)for(let i=0;i<n;i++){
            const a=4*j*n+2*i,b=a+2*n
            next[j*n+i]=Math.min(prev[a],prev[a+1],prev[b],prev[b+1])
         }
         this.minimum.push(next)
      }
   }
   // In the garden a terrace can rise by a metre within one coarse bin.
   // In that case bound the plane of each overlapping triangle above the
   // small near-plane footprint before declaring the view obstructed.
   private clear(radius:number){
      const {x,y,z}=this
      let covered=false
      for(const tile of this.tiles.children){
         if(!(tile instanceof Mesh))continue
         const geo=tile.geometry,bounds=geo.boundingBox
         if(bounds.min.x>x+radius||bounds.max.x<x-radius||bounds.min.z>z+radius||bounds.max.z<z-radius)continue
         covered=true
         if(bounds.max.y<y-radius)continue
         const pos=geo.attributes.position.array,idx=geo.index.array
         for(let k=0;k<idx.length;k+=3){
            const a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3
            if(Math.max(pos[a+1],pos[b+1],pos[c+1])<y-radius||
               Math.min(pos[a],pos[b],pos[c])>x+radius||Math.max(pos[a],pos[b],pos[c])<x-radius||
               Math.min(pos[a+2],pos[b+2],pos[c+2])>z+radius||Math.max(pos[a+2],pos[b+2],pos[c+2])<z-radius)continue
            const u=pos[b]-pos[a],v=pos[b+2]-pos[a+2],p=pos[c]-pos[a],q=pos[c+2]-pos[a+2]
            const r=pos[b+1]-pos[a+1],s=pos[c+1]-pos[a+1],det=u*q-v*p
            if(!det)return false
            const dx=(q*r-v*s)/det,dz=(u*s-p*r)/det
            const h=pos[a+1]+dx*(x-pos[a])+dz*(z-pos[a+2])
            if(h+(Math.abs(dx)+Math.abs(dz))*radius>=y-radius)return false
         }
      }
      return covered
   }
   begin(eye:Vector3){
      if(eye.x===this.x&&eye.y===this.y&&eye.z===this.z)return
      this.x=eye.x;this.y=eye.y;this.z=eye.z
      this.ready.fill(0)
      // Never use the horizon with an eye or near plane below terrain.
      const x=(eye.x-this.west)/this.unit,z=(eye.z-this.south)/this.unit
      this.active=false
      if(x<1||z<1||x>=stride-1||z>=stride-1)return
      for(let j=Math.floor(z-.36);j<=z+.36;j++)for(let i=Math.floor(x-.36);i<=x+.36;i++){
         const top=this.upper[j*stride+i]
         if(!Number.isFinite(top))return
         if(top>eye.y-.18){this.active=this.clear(.105);return}
      }
      this.active=true
   }
   private trace(sector:number){
      const x=this.x-this.west,z=this.z-this.south,ax=dx[sector],az=dz[sector]
      let slope=-Infinity,scale=this.unit,level=0,n=stride
      const start=sector*(steps+1)
      this.profile[start]=slope
      // At radius r in the bisector direction every ray in this wedge
      // crosses the short perpendicular segment, at distance [r,r/cos].
      for(let j=1;j<=steps;j++){
         const r=j*pitch,w=r*width
         if(2*w>scale){scale*=2;n/=2;level++}
         const px=x+ax*r,pz=z+az*r
         const i0=Math.floor((px-w)/scale),k0=Math.floor((pz-w)/scale)
         const i1=Math.floor((px+w)/scale),k1=Math.floor((pz+w)/scale)
         if(i0>=0&&k0>=0&&i1<n&&k1<n){
            const map=this.minimum[level],a=k0*n,b=k1*n
            const h=Math.min(map[a+i0],map[a+i1],map[b+i0],map[b+i1])-this.y-this.clearance
            slope=Math.max(slope,h*(h>0?cosine:1)/r)
         }
         this.profile[start+j]=slope
      }
      this.ready[sector]=1
   }
   box(b:Box3,pad=0){
      if(!this.active)return false
      const {min,max}=b
      const x=(min.x+max.x)*.5,z=(min.z+max.z)*.5
      const w=max.x-x+pad,d=max.z-z+pad
      return this.hidden(x,z,max.y+pad,Math.sqrt(w*w+d*d))
   }
   cell(boxes:Float64Array,i:number,pad=0){
      if(!this.active)return false
      const a=6*i,x=(boxes[a]+boxes[a+3])*.5,z=(boxes[a+2]+boxes[a+5])*.5
      const w=boxes[a+3]-x+pad,d=boxes[a+5]-z+pad
      return this.hidden(x,z,boxes[a+4]+pad,Math.sqrt(w*w+d*d))
   }
   hidden(x:number,z:number,top:number,radius:number){
      if(!this.active)return false
      x-=this.x;z-=this.z
      const d=Math.sqrt(x*x+z*z)
      if(d<=radius+pitch+.1)return false
      const near=d-radius,h=top-this.y
      const slope=h/(h>0?near:d+radius)
      const stop=Math.floor(Math.min(far,(near-.01)*cosine)/pitch)
      const axis=Math.atan2(z,x)*turn,span=Math.asin(radius/d)*turn+.0001
      const end=Math.floor(axis+span)
      for(let i=Math.floor(axis-span);i<=end;i++){
         const s=i&(sectors-1)
         if(!this.ready[s])this.trace(s)
         if(this.profile[s*(steps+1)+stop]<=slope+.00015)return false
      }
      return true
   }
}
