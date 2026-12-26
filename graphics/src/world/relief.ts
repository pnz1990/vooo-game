import * as T from 'three'
import {Draft} from '../art/mesh'
import {V,clamp,mix} from '../math'

// Land that is drawn and walked on from the same few numbers. A height for each
// crossing of a grid is worked out once. The tiles are drawn from those, and his
// feet ask for the very triangle they stand on, so that neither grass nor shoes
// ever hang in the air.
export type Axis=readonly (readonly [from:number,step:number])[]
function lines(anchors:Axis){
   const out:number[]=[]
   for(let j=0;j<anchors.length-1;j++){
      const [a,step]=anchors[j],b=anchors[j+1][0],count=Math.ceil((b-a)/step)
      for(let i=0;i<count;i++)out.push(mix(a,b,i/count))
   }
   out.push(anchors.at(-1)![0])
   return out
}
export interface Ink{colour:T.Color;u:number;v:number;mask:readonly [number,number,number]}
export class Relief{
   readonly xs:number[]
   readonly ns:number[]
   readonly heights:Float32Array
   private readonly find:[Uint16Array,Uint16Array]
   constructor(readonly height:(x:number,n:number)=>number,across:Axis,up:Axis){
      const xs=this.xs=lines(across),ns=this.ns=lines(up),w=xs.length
      this.heights=new Float32Array(w*ns.length)
      for(let j=0;j<ns.length;j++)for(let i=0;i<w;i++)this.heights[i+j*w]=height(xs[i],ns[j])
      // Which cell a coordinate lies in, asked for every quarter of a metre.
      const table=(a:number[])=>{const n=Math.ceil((a.at(-1)!-a[0])*4)+2,t=new Uint16Array(n);for(let i=0,k=0;i<n;i++){const x=a[0]+i/4;while(k<a.length-2&&a[k+1]<=x)k++;t[i]=k}return t}
      this.find=[table(xs),table(ns)]
   }
   /** Every square of four heights is cut along the diagonal that is more level, from a to c or from b to d. So the cuts
    * run along a slope and not across it, and neither a shore nor a ridge nor the foot of a cliff has teeth. */
   private level(a:number,b:number,c:number,d:number){return Math.abs(a-c)<Math.abs(b-d)}
   private cell(a:number[],t:Uint16Array,x:number){
      let k=t[clamp(Math.floor((x-a[0])*4),0,t.length-1)]
      while(k<a.length-2&&a[k+1]<x)k++
      return k
   }
   private first?:Float32Array
   /** For what can only be said once the whole land is there, as where its border runs: a new height for each crossing. */
   amend(f:(y:number,x:number,n:number)=>number){
      const {xs,ns,heights}=this,w=xs.length,was=this.first=heights.slice()
      for(let k=0;k<was.length;k++)heights[k]=f(was[k],xs[k%w],ns[Math.floor(k/w)])
   }
   /** The height of the drawn ground, to the triangle. An island that was sown when steep squares were still cut all the
    * same way asks with `rough`, the rise that counted as steep, wherever dice hang on the answer: or all that grows
    * after that would move. It is answered out of the land before it was amended, too. */
   at(x:number,n:number,rough=Infinity){
      const {xs,ns}=this,h=rough<Infinity&&this.first||this.heights,w=xs.length,i=this.cell(xs,this.find[0],x),j=this.cell(ns,this.find[1],n)
      const u=clamp((x-xs[i])/(xs[i+1]-xs[i])),v=clamp((n-ns[j])/(ns[j+1]-ns[j])),k=i+j*w
      const a=h[k],b=h[k+1],c=h[k+w+1],d=h[k+w]
      if(this.level(a,b,c,d)&&(rough===Infinity||Math.max(a,b,c,d)-Math.min(a,b,c,d)<rough))return u>v?a+(b-a)*u+(c-b)*v:a+(c-d)*u+(d-a)*v
      return u+v<1?a+(b-a)*u+(d-a)*v:c+(d-c)*(1-u)+(b-c)*(1-v)
   }
   normal(x:number,n:number,r=.4,out=new V()){
      return out.set(this.at(x-r,n)-this.at(x+r,n),r*2,this.at(x,n+r)-this.at(x,n-r)).normalize()
   }
   /** Tiles that are culled one by one. `ink` says what each point is painted with. */
   mesh(paint:T.Material,ink:(x:number,n:number,y:number,out:Ink)=>void,name='Land',step=48,gap?:(x:number,n:number)=>boolean){
      const {xs,ns,heights}=this,group=new T.Group(),w=xs.length,out:Ink={colour:new T.Color(1,1,1),u:0,v:0,mask:[1,0,0]},p=new V()
      group.name=name
      // Neighbouring tiles share their normals, or one would see the seams.
      const bend=(i:number,j:number,to:V)=>{
         const a=Math.max(0,i-1),b=Math.min(w-1,i+1),c=Math.max(0,j-1),d=Math.min(ns.length-1,j+1)
         return to.set(-(heights[b+j*w]-heights[a+j*w])/(xs[b]-xs[a]),1,(heights[i+d*w]-heights[i+c*w])/(ns[d]-ns[c])).normalize()
      }
      const lean=new V()
      for(let j=0;j<ns.length-1;j+=step)for(let i=0;i<w-1;i+=step){
         const b=new Draft(),nx=Math.min(step,w-1-i),nn=Math.min(step,ns.length-1-j)
         for(let k=0;k<=nn;k++)for(let l=0;l<=nx;l++){
            const x=xs[i+l],n=ns[j+k],y=heights[i+l+(j+k)*w]
            ink(x,n,y,out)
            b.point(p.set(x,y,-n),out.colour,out.u,out.v,...out.mask,bend(i+l,j+k,lean))
         }
         for(let k=0;k<nn;k++)for(let l=0;l<nx;l++){
            // Where there is a way down, the land is left out.
            if(gap?.((xs[i+l]+xs[i+l+1])/2,(ns[j+k]+ns[j+k+1])/2))continue
            const a=l+k*(nx+1),o=i+l+(j+k)*w
            if(this.level(heights[o],heights[o+1],heights[o+w+1],heights[o+w]))b.quad(a+1,a+nx+2,a+nx+1,a)
            else b.quad(a,a+1,a+nx+2,a+nx+1)
         }
         const m=b.mesh(paint,`${name} ${i}/${j}`)
         m.geometry.computeBoundingBox()
         group.add(m)
      }
      return group
   }
}
