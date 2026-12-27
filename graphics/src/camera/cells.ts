// What `near.ts` knows of a shape, and how it is read. Nothing here knows of the game: `reader.ts` does the same on a thread of its own.
// One number for three. Each goes in after the one before has been stirred, or the left side of a thing ends up with its right.
const mixed=(i:number,j:number,k:number)=>{let h=Math.imul(i+0x1f35,0x9e3779b1);h=Math.imul((h^h>>>15)+j|0,0x85ebca77);h=Math.imul((h^h>>>13)+k|0,0xc2b2ae3d);return h^h>>>16||1}


export interface Found{keys:Int32Array<ArrayBuffer>;bits:Int32Array<ArrayBuffer>;ways:Uint8Array<ArrayBuffer>;many:number;rough:Int32Array<ArrayBuffer>;from:number[];to:number[]}
/** Where a shape has a surface: small cells, thirty-two of them to an entry, and which ways the surface looks there. */
export class Cells{
   private keys:Int32Array<ArrayBuffer>=new Int32Array(64)
   private bits:Int32Array<ArrayBuffer>=new Int32Array(64)
   private ways:Uint8Array<ArrayBuffer>=new Uint8Array(64)
   private many=0
   // Sixteen cells wide: whether there is anything at all.
   private rough=new Set<number>()
   // From where to where that goes. Beyond it nobody has to look.
   private from=[Infinity,Infinity,Infinity]
   private to=[-Infinity,-Infinity,-Infinity]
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
   /** What a reader on another thread has found out. */
   get found():Found{const {keys,bits,ways,many,rough,from,to}=this;return {keys,bits,ways,many,rough:Int32Array.from(rough),from,to}}
   set found(o:Found){this.keys=o.keys;this.bits=o.bits;this.ways=o.ways;this.many=o.many;this.rough=new Set(o.rough);this.from=o.from;this.to=o.to}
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
export function facing(x:number,y:number,z:number){
   const l=.3*Math.sqrt(x*x+y*y+z*z)
   return Number(x>l)|Number(x<-l)<<1|Number(y>l)<<2|Number(y<-l)<<3|Number(z>l)<<4|Number(z<-l)<<5
}


/** A shape to be read: its corners, three numbers each, and which of them belong together. Of what is as large as a hill, and stands at
 * `land`, only the part round about the `spots` counts. */
export interface Shape{corners:ArrayLike<number>;index?:ArrayLike<number>;both:boolean;land?:ArrayLike<number>}
export const spotOf=(x:number,z:number)=>Math.floor(x/8)*4096+Math.floor(z/8)
/** Reads on from the corner `at` until `until`. Answers with the corner to go on from, or -1 when all of it has been read. */
export function read(cells:Cells,{corners:p,index:f,both,land:e}:Shape,spots:ReadonlySet<number>,at=0,until=Infinity){
   const n=f?f.length:p.length/3,k=1/cells.size
   let marks=0
   for(let i=at;i<n;i+=3){
      const a=3*(f?f[i]:i),x=p[a],y=p[a+1],z=p[a+2]
      if(!e||spots.has(spotOf(e[0]*x+e[4]*y+e[8]*z+e[12],e[2]*x+e[6]*y+e[10]*z+e[14]))){
         const b=3*(f?f[i+1]:i+1),c=3*(f?f[i+2]:i+2)
         marks+=cells.triangle(x*k,y*k,z*k,p[b]*k,p[b+1]*k,p[b+2]*k,p[c]*k,p[c+1]*k,p[c+2]*k,both)
      }else marks+=.2
      if(marks>2000){marks=0;if(performance.now()>until)return i+3}
   }
   return -1
}
