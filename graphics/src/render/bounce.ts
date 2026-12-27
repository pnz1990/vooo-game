// Light that bounces, from everywhere in a place and not only from what is in the picture. A lattice of points fills the
// place. From each of them rays go out in all directions until they hit the land or the roof over it, and bring back what
// the sun leaves there, in the colour of what it fell on. Twice: the second time the first bounce counts as light as well.
//
// The land is a sheet of heights, so nothing but numbers goes in and out, and another core can work it out (`bakery.ts`).
export interface Plan{
   /** The lattice: its corner, how many points, and how far apart. y is up, z is south. */
   box:{x:number;y:number;z:number;w:number;h:number;d:number;cell:number}
   /** The sheet: its corner, how many squares, and how wide one is. */
   sheet:{x:number;z:number;w:number;d:number;step:number}
   /** For each square: how high the land is, how high the roof, how much of the sun gets there, and 1 where the roof is open. */
   land:Float32Array;roof:Float32Array;sun:Float32Array;open:Float32Array
   /** What colour it has, three numbers a square, and the roof from below. */
   pigment:Float32Array;roofInk:readonly [number,number,number]
   /** The way to the sun. */
   key:readonly [number,number,number]
   rays?:number
}
export const range=2
/** Four bytes a point: the root of the bounced light for a sun of one, and how much of the open sky is to be seen. */
export function bounce({box,sheet,land,roof,sun,open,pigment,roofInk,key,rays=48}:Plan){
   const {w,h,d,cell}=box,n=w*h*d,{step}=sheet,W=sheet.w,D=sheet.d,first=new Float32Array(n*3),second=new Float32Array(n*3),sky=new Float32Array(n)
   const at=(x:number,z:number)=>{const i=(x-sheet.x)/step|0,k=(z-sheet.z)/step|0;return i<0||k<0||i>=W||k>=D?-1:i+k*W}
   const way:number[]=[];for(let i=0;i<rays;i++){const y=1-2*(i+.5)/rays,r=Math.sqrt(1-y*y),a=i*2.39996323;way.push(Math.cos(a)*r,y,Math.sin(a)*r)}
   const near=(src:Float32Array,x:number,y:number,z:number,out:number[])=>{
      const i=Math.max(0,Math.min(w-1,(x-box.x)/cell|0)),j=Math.max(0,Math.min(h-1,(y-box.y)/cell|0)),k=Math.max(0,Math.min(d-1,(z-box.z)/cell|0)),q=3*(i+w*(j+h*k))
      out[0]=src[q];out[1]=src[q+1];out[2]=src[q+2]
   }
   const got=[0,0,0]
   const pass=(from:Float32Array|undefined,to:Float32Array)=>{
      for(let k=0;k<d;k++)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
         const px=box.x+(i+.5)*cell,py=box.y+(j+.5)*cell,pz=box.z+(k+.5)*cell,q=i+w*(j+h*k),here=at(px,pz)
         // Inside of the rock it is as bright as right above it, so that no wall is dark at its foot.
         const y0=here<0?py:Math.max(py,land[here]+.6);let r=0,g=0,b=0,seen=0
         for(let a=0;a<rays;a++){
            const dx=way[3*a],dy=way[3*a+1],dz=way[3*a+2];let s=cell*.4,leap=cell*.45,x=px,y=y0,z=pz
            for(let e=0;e<22;e++,s+=leap,leap*=1.16){
               x=px+dx*s;y=y0+dy*s;z=pz+dz*s;const c=at(x,z);if(c<0)break
               if(y>roof[c]){
                  if(open[c]>.5){seen++;break}
                  if(from){near(from,x,roof[c]-cell,z,got);r+=got[0]*roofInk[0];g+=got[1]*roofInk[1];b+=got[2]*roofInk[2]}
                  break
               }
               if(y<land[c]){
                  // Which way it faces there: out of the heights beside it.
                  const l=c>0?land[c-1]:land[c],o=c+1<land.length?land[c+1]:land[c],u=c>=W?land[c-W]:land[c],v=c+W<land.length?land[c+W]:land[c]
                  const nx=(l-o)/(2*step),nz=(u-v)/(2*step),m=1/Math.hypot(nx,1,nz),face=Math.max(0,(nx*key[0]+key[1]+nz*key[2])*m)
                  let lr=sun[c]*face,lg=lr,lb=lr
                  if(from){near(from,x-dx*cell,y-dy*cell,z-dz*cell,got);lr+=got[0];lg+=got[1];lb+=got[2]}
                  r+=lr*pigment[3*c];g+=lg*pigment[3*c+1];b+=lb*pigment[3*c+2];break
               }
            }
         }
         to[3*q]=r/rays;to[3*q+1]=g/rays;to[3*q+2]=b/rays;sky[q]=seen/rays
      }
   }
   pass(undefined,first);pass(first,second)
   const out=new Uint8Array(4*n)
   for(let q=0;q<n;q++){for(let c=0;c<3;c++)out[4*q+c]=Math.min(255,255*Math.sqrt(second[3*q+c]/range));out[4*q+3]=Math.min(255,255*Math.sqrt(sky[q]*4))}
   return out
}
