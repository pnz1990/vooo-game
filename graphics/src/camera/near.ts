import {FrontSide,InstancedMesh,Matrix4,Mesh,SkinnedMesh,type BufferAttribute,type BufferGeometry,type Material,type Object3D,type PerspectiveCamera,type ShaderMaterial} from 'three'
import {givesWay} from '../render/shy'
import {V} from '../math'

// Every island tells the lens what to keep out of. But beams, bells, rails, cogs
// and flags let the boom pass, or it would never come to rest, and there is
// always something nobody has thought of. Whenever the lens came through such a
// thing, there was nothing else to see for some pictures. This knows of
// everything that is drawn, without being told: it reads the shapes themselves, a
// little with every picture, as soon as an island stands.
//
// Leaves, grass and petals are not in it. They give way to the lens, see `shy.ts`.

/** So far ahead of the lens a thing fills the picture. */
export const close=1.05
const fine=.1,reach=14,finger=.03
// One number for three. Each goes in after the one before has been stirred, or the left side of a thing ends up with its right.
const mixed=(i:number,j:number,k:number)=>{let h=Math.imul(i+0x1f35,0x9e3779b1);h=Math.imul((h^h>>>15)+j|0,0x85ebca77);h=Math.imul((h^h>>>13)+k|0,0xc2b2ae3d);return h^h>>>16||1}

/** Where a shape has a surface: small cells, thirty-two of them to an entry, and which ways the surface looks there. */
export class Cells{
   private keys=new Int32Array(64)
   private bits=new Int32Array(64)
   private ways=new Uint8Array(64)
   private many=0
   // Sixteen cells wide: whether there is anything at all.
   private readonly rough=new Set<number>()
   // From where to where that goes. Beyond it nobody has to look.
   private readonly from=[Infinity,Infinity,Infinity]
   private readonly to=[-Infinity,-Infinity,-Infinity]
   // The way of the triangle that is being read: two bits for each axis.
   private way=63
   /** `size` is how wide one cell is, in the measure of the shape. */
   constructor(readonly size:number){}
   private slot(key:number){
      const {keys}=this,mask=keys.length-1
      let at=key&mask
      while(keys[at]&&keys[at]!==key)at=at+1&mask
      return at
   }
   private li=NaN;private lj=0;private lk=0
   mark(x:number,y:number,z:number){
      const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
      // Small triangles lie next to each other: as a rule it is the cell just marked.
      if(i===this.li&&j===this.lj&&k===this.lk)return
      this.li=i;this.lj=j;this.lk=k
      const key=mixed(i>>2,j>>1,k>>2)
      let at=this.slot(key)
      if(!this.keys[at]){
         if(++this.many>this.keys.length*.6){this.grow();at=this.slot(key)}
         this.keys[at]=key;this.rough.add(mixed(i>>4,j>>4,k>>4));this.reaches(i>>4,j>>4,k>>4)
      }
      this.bits[at]|=1<<(i&3|(k&3)<<2|(j&1)<<4);this.ways[at]|=this.way
   }
   private reaches(i:number,j:number,k:number){
      const {from,to}=this
      if(i<from[0])from[0]=i;if(i>to[0])to[0]=i;if(j<from[1])from[1]=j;if(j>to[1])to[1]=j;if(k<from[2])from[2]=k;if(k>to[2])to[2]=k
   }
   /** Can there be anything within `r` cells of a place? A thing that has shrunk to nothing makes `r` as large as the world:
    * the search ends where the shape does. */
   any(x:number,y:number,z:number,r:number){
      const {from,to}=this,i1=Math.min(to[0],Math.floor((x+r)/16)),j1=Math.min(to[1],Math.floor((y+r)/16)),k1=Math.min(to[2],Math.floor((z+r)/16))
      const i0=Math.max(from[0],Math.floor((x-r)/16)),j0=Math.max(from[1],Math.floor((y-r)/16)),k0=Math.max(from[2],Math.floor((z-r)/16))
      for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)for(let k=k0;k<=k1;k++)if(this.rough.has(mixed(i,j,k)))return true
      return false
   }
   /** Is there something that looks one of these ways? */
   has(x:number,y:number,z:number,ways=63){
      const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),at=this.slot(mixed(i>>2,j>>1,k>>2))
      return (this.bits[at]>>>(i&3|(k&3)<<2|(j&1)<<4)&1)===1&&(this.ways[at]&ways)!==0
   }
   private grow(){
      const {keys,bits,ways}=this
      this.keys=new Int32Array(keys.length*2);this.bits=new Int32Array(keys.length*2);this.ways=new Uint8Array(keys.length*2)
      for(let i=0;i<keys.length;i++)if(keys[i]){const at=this.slot(keys[i]);this.keys[at]=keys[i];this.bits[at]=bits[i];this.ways[at]=ways[i]}
   }
   /** A triangle, in cells: rows of points along its longest side, as close together as the cells are. Says how much work it was. */
   triangle(ax:number,ay:number,az:number,bx:number,by:number,bz:number,cx:number,cy:number,cz:number,both=false):number{
      const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az,wx=cx-bx,wy=cy-by,wz=cz-bz
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
      this.way=both?63:facing(nx,ny,nz)
      const u=ux*ux+uy*uy+uz*uz,v=vx*vx+vy*vy+vz*vz,w=wx*wx+wy*wy+wz*wz
      // Its corners belong to its neighbours as well.
      if(u<.16&&v<.16&&w<.16){this.li=NaN;this.mark(ax+(ux+vx)/3,ay+(uy+vy)/3,az+(uz+vz)/3);return 1}
      if(v>u&&v>=w)return this.triangle(cx,cy,cz,ax,ay,az,bx,by,bz,both)
      if(w>u&&w>=v)return this.triangle(bx,by,bz,cx,cy,cz,ax,ay,az,both)
      this.li=NaN
      const long=Math.sqrt(u),rows=Math.ceil(Math.sqrt((nx*nx+ny*ny+nz*nz)/u)/.85)
      let marks=0
      for(let j=0;j<=rows;j++){
         const f=rows?j/rows:0,n=Math.ceil(long*(1-f)/.85)
         for(let i=0;i<=n;i++){const g=n?i/n*(1-f):0;this.mark(ax+ux*g+vx*f,ay+uy*g+vy*f,az+uz*g+vz*f)}
         marks+=n+1
      }
      return marks
   }
}

/** Which ways something looks that points there: +x, -x, +y, -y, +z, -z. */
function facing(x:number,y:number,z:number){
   const l=.3*Math.sqrt(x*x+y*y+z*z)
   return Number(x>l)|Number(x<-l)<<1|Number(y>l)<<2|Number(y<-l)<<3|Number(z>l)<<4|Number(z<-l)<<5
}

interface Body{mesh:Mesh;cells:Cells;at:V;radius:number;scale:number;first:number;all?:Float32Array}
interface Job{cells:Cells;geometry:BufferGeometry;done:number;both:boolean;land?:Matrix4}

export class Near{
   private readonly bodies:Body[]=[]
   private readonly shapes=new Map<BufferGeometry,Cells>()
   private readonly known=new WeakSet<Object3D>()
   private queue:Job[]=[]
   // The bodies about him, looked up again a few times a second, and which of the many of one kind. Then those the boom meets: each with the
   // way into its own measure.
   private about:{body:Body;which?:number[]}[]=[]
   private turn=0
   private readonly round=new V(NaN,0,0)
   private readonly met:{cells:Cells;back:Matrix4;first:number;mesh:Mesh;at:V;radius:number;size:number}[]=[]
   private met_=0
   private readonly spots=new Set<number>()
   private readonly m=new Matrix4()
   private readonly c=new V()
   private readonly e=new V()
   private readonly rays=Array.from({length:15},()=>new V())
   private readonly local=new V()
   /** `places` is wherever there is something to do: nobody needs the far side of the hills. `aside` are he and whoever flies along. */
   constructor(private readonly scene:Object3D,private readonly lens:PerspectiveCamera,places:Iterable<{x:number;z:number}>,private readonly aside:readonly Object3D[]=[]){
      for(const p of places)for(const [x,z] of [[0,0],[reach,0],[-reach,0],[0,reach],[0,-reach],[10,10],[10,-10],[-10,10],[-10,-10]])this.spots.add(this.spot(p.x+x,p.z+z))
   }
   private spot(x:number,z:number){return Math.floor(x/8)*4096+Math.floor(z/8)}
   get waiting(){return this.queue.length}
   /** Whatever has come into the scene since the last time. */
   survey(){
      const take=(o:Object3D)=>{
         if(this.aside.includes(o))return
         for(const c of o.children)take(c)
         if(!(o instanceof Mesh)||o instanceof SkinnedMesh||this.known.has(o))return
         const {geometry}=o,m=o.material as Material|Material[],one=Array.isArray(m)?m[0]:m,all=o.userData.all as Float32Array|undefined
         // None of them may be there yet.
         if(o instanceof InstancedMesh&&!all&&!o.count)return
         this.known.add(o)
         if(!geometry.attributes.position?.count||one.transparent||!one.depthWrite||!one.colorWrite||!this.lens.layers.test(o.layers)||/afar|· reduced|^Far /.test(o.name)||givesWay(one as ShaderMaterial))return
         if(!geometry.boundingSphere)geometry.computeBoundingSphere()
         o.updateWorldMatrix(true,false)
         const {center,radius}=geometry.boundingSphere!
         let scale=o.matrixWorld.getMaxScaleOnAxis()
         if(o instanceof InstancedMesh){
            const from=all??o.instanceMatrix.array as Float32Array,n=all?all.length/16:o.count
            let most=0;for(let i=0;i<n;i++)most=Math.max(most,this.m.fromArray(from,16*i).getMaxScaleOnAxis())
            scale*=most
            // A thousand blades of grass, and what is hardly bigger than a hand.
            if(n>1200)return
            // Flowers may only just be coming out.
            if(radius*scale<.24){if(scale<.3)this.known.delete(o);return}
         }
         if(!(scale>1e-4)){this.known.delete(o);return}
         // Most paints take away what the lens is about to touch, see `touching` in `shy.ts`.
         this.bodies.push({mesh:o,cells:this.cellsOf(o,scale),at:center,radius,scale,all,first:/c<0\.420&&/.test((one as ShaderMaterial).fragmentShader??'')?.29:this.lens.near})
      }
      take(this.scene)
   }
   /** Its shape in cells, fine enough for something as large as this. All that have the same shape share them. */
   private cellsOf(o:Mesh,scale:number){
      const {geometry,material:m}=o,had=this.shapes.get(geometry);if(had&&had.size*scale<2.5*fine)return had
      const cells=new Cells(fine/scale);this.shapes.set(geometry,cells)
      // What is as large as this stays where it is: only what lies near to a place is read.
      this.queue.push({cells,geometry,done:0,both:(Array.isArray(m)?m[0]:m).side!==FrontSide||o.matrixWorld.determinant()<0,land:!(o instanceof InstancedMesh)&&geometry.boundingSphere!.radius*scale>16?o.matrixWorld.clone():undefined})
      return cells
   }
   private next=0
   /** Reads on for so many milliseconds. Now and then it looks whether something new has come. */
   work(ms:number){
      const now=performance.now(),until=now+ms
      if(now>=this.next){this.next=now+3000;this.survey()}
      while(this.queue.length){
         if(!this.read(this.queue[0],until))return
         this.queue.shift()
      }
   }
   private read(job:Job,until:number){
      const {geometry,cells,land,both}=job,{index}=geometry,position=geometry.attributes.position as BufferAttribute,p=position.array,n=index?index.count:position.count,k=1/cells.size,f=index?.array,{spots}=this,e=land?.elements
      let marks=0
      for(let i=job.done;i<n;i+=3){
         const a=3*(f?f[i]:i),x=p[a],y=p[a+1],z=p[a+2]
         if(!e||spots.has(this.spot(e[0]*x+e[4]*y+e[8]*z+e[12],e[2]*x+e[6]*y+e[10]*z+e[14]))){
            const b=3*(f?f[i+1]:i+1),c=3*(f?f[i+2]:i+2)
            marks+=cells.triangle(x*k,y*k,z*k,p[b]*k,p[b+1]*k,p[b+2]*k,p[c]*k,p[c+1]*k,p[c+2]*k,both)
         }else marks+=.2
         if(marks>2000){marks=0;if(performance.now()>until){job.done=i+3;return false}}
      }
      return true
   }
   /** Everything at once, for whoever has the time. */
   finish(){this.next=0;this.work(Infinity)}
   private shown(o:Object3D|null){for(;o;o=o.parent)if(!o.visible)return false;return true}
   /** What there is within `far` metres of a place: to be called before `fills`. */
   gather(p:V,far:number){
      if(this.turn--<=0||!(p.distanceTo(this.round)<4)){
         this.turn=40;this.round.copy(p);this.about.length=0
         for(const body of this.bodies){
            const {mesh,all,at,radius,scale}=body
            if(!(mesh instanceof InstancedMesh)){if(this.c.copy(at).applyMatrix4(mesh.matrixWorld).distanceTo(p)<radius*mesh.matrixWorld.getMaxScaleOnAxis()+far+10)this.about.push({body});continue}
            // Those that stand still are in `all` places at once, whether they are drawn just now or not. Others take turns in their places.
            const from=all??mesh.instanceMatrix.array as Float32Array,n=all?all.length:16*mesh.count,which:number[]=[],r=(at.length()+radius)*scale+far+10
            for(let i=0;i<n;i+=16)if(this.c.set(from[i+12],from[i+13],from[i+14]).applyMatrix4(mesh.matrixWorld).distanceTo(p)<r)which.push(i)
            if(which.length)this.about.push(all?{body,which}:{body})
         }
      }
      this.met_=0
      for(const {body:b,which} of this.about){
         const {mesh}=b
         if(!(mesh instanceof InstancedMesh)){
            const size=mesh.matrixWorld.getMaxScaleOnAxis();if(!(b.radius*size>finger))continue
            if(this.c.copy(b.at).applyMatrix4(mesh.matrixWorld).distanceToSquared(p)>(b.radius*size+far)**2||!this.shown(mesh))continue
            // It has grown a good deal since it was read: its cells would be as large as doors.
            if(size>2.5*b.scale){b.scale=size;b.cells=this.cellsOf(mesh,size)}
            this.meet(b,mesh.matrixWorld,size);continue
         }
         if(!mesh.count||!this.shown(mesh))continue
         const from=b.all??mesh.instanceMatrix.array as Float32Array,n=which?which.length:mesh.count,r=((b.at.length()+b.radius)*b.scale+far)**2
         for(let q=0;q<n;q++){
            const i=which?which[q]:16*q
            if(this.c.set(from[i+12],from[i+13],from[i+14]).applyMatrix4(mesh.matrixWorld).distanceToSquared(p)>r)continue
            const size=this.m.fromArray(from,i).premultiply(mesh.matrixWorld).getMaxScaleOnAxis()
            // Shrunk to less than a finger, it hides nothing, and nobody can turn it round to look into it.
            if(!(b.radius*size>finger))continue
            if(this.c.copy(b.at).applyMatrix4(this.m).distanceToSquared(p)<(b.radius*size+far)**2)this.meet(b,this.m,size)
         }
      }
   }
   // `c` is where its middle is.
   private meet({cells,first,mesh,radius}:Body,m:Matrix4,size:number){
      const o=this.met[this.met_]??={cells,back:new Matrix4(),first,mesh,at:new V(),radius,size};this.met_++
      o.size=size;o.cells=cells;o.first=first;o.mesh=mesh;o.radius=radius*size;o.at.copy(this.c);o.back.copy(m).invert()
   }
   /** What it is that `fills` the picture, by name and how much of it. For the tools. */
   names(eye:V,ahead:V){
      const {met,met_:n}=this,all=met.slice(0,n),said:[string,number][]=[]
      for(const o of all){met[0]=o;this.met_=1;const f=this.fills(eye,ahead);if(f)said.push([o.mesh.name||o.mesh.parent?.name||'?',f])}
      all.forEach((o,i)=>{met[i]=o});this.met_=n
      return said.sort((a,b)=>b[1]-a[1])
   }
   /** How much of the picture, from 0 to 1, is taken up by something right before the lens, if it were at `eye` and looked that way.
    * With `all` also by what has gone there because the lens is about to touch it, and by whatever one is in the middle of and sees nothing of:
    * nobody stops there. */
   fills(eye:V,ahead:V,all=false){
      const {rays,lens,e,local}=this,h=Math.tan(lens.fov*Math.PI/360),w=h*lens.aspect,l=Math.hypot(ahead.x,ahead.z)||1,rx=-ahead.z/l,rz=ahead.x/l
      const ux=-ahead.y*ahead.x/l,uy=l,uz=-ahead.y*ahead.z/l
      for(let i=0;i<15;i++){const a=(i%5-2)*.36*w,b=((i/5|0)-1)*.6*h;rays[i].set(ahead.x+rx*a+ux*b,ahead.y+uy*b,ahead.z+rz*a+uz*b).normalize()}
      let left=15,free=32767
      for(let q=0;q<this.met_&&left;q++){
         const {cells,back,first,at,radius,size}=this.met[q],k=1/cells.size
         if(at.distanceToSquared(eye)>(radius+close)**2)continue
         e.copy(eye).applyMatrix4(back)
         if(!cells.any(e.x*k,e.y*k,e.z*k,close/size*k))continue
         for(let i=0;i<15;i++){
            if(!(free>>i&1))continue
            local.copy(rays[i]).transformDirection(back)
            // `transformDirection` makes it one long again: the measure of the shape comes back in here.
            const s=1/this.stretch(back,rays[i]),ways=all?63:facing(-local.x,-local.y,-local.z)
            for(let t=all?.05:first;t<close;t+=.085)if(cells.has((e.x+local.x*t*s)*k,(e.y+local.y*t*s)*k,(e.z+local.z*t*s)*k,ways)){free&=~(1<<i);left--;break}
         }
      }
      return 1-left/15
   }
   /** Is there a wall between the two? Five lines side by side: a beam or a post only stops some of them. What lies right before either end does not count. */
   parts(eye:V,him:V){
      const {local,e}=this,far=eye.distanceTo(him),x=(him.x-eye.x)/far,y=(him.y-eye.y)/far,z=(him.z-eye.z)/far,l=Math.hypot(x,z)||1
      let shut=0
      for(const [a,b] of [[0,0],[.34,0],[-.34,0],[0,.3],[0,-.3]]){
         const ox=eye.x-z/l*a-y*x/l*b,oy=eye.y+l*b,oz=eye.z+x/l*a-y*z/l*b
         search:for(let q=0;q<this.met_;q++){
            const {cells,back}=this.met[q],k=1/cells.size
            local.set(x,y,z).transformDirection(back);const ways=facing(-local.x,-local.y,-local.z)
            for(let t=close;t<far-.6;t+=.085)if(cells.has((e.set(ox+x*t,oy+y*t,oz+z*t).applyMatrix4(back)).x*k,e.y*k,e.z*k,ways)){shut++;break search}
         }
      }
      return shut>3
   }
   private stretch(m:Matrix4,d:V){
      const e=m.elements,x=e[0]*d.x+e[4]*d.y+e[8]*d.z,y=e[1]*d.x+e[5]*d.y+e[9]*d.z,z=e[2]*d.x+e[6]*d.y+e[10]*d.z
      return 1/Math.hypot(x,y,z)
   }
}
