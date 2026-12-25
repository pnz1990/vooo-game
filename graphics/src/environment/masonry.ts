import * as T from 'three'
import type {Course} from './course'
import {Draft} from '../art/mesh'
import {V,TAU,clamp,fbm,mix,noise,rng,smooth,up} from '../math'

// Old stonework. Every block is worn round at its edges and chipped, no two are
// alike, and none is laid quite straight. A.y in the mask says that a face
// carries a carved band, and patchUV then runs along it (see ruinPaint).
type Dice=ReturnType<typeof rng>
export interface BlockStyle{
   /** Turned about the vertical, and tipped. */
   yaw?:number;tip?:number;roll?:number
   round?:number;chip?:number;tone?:number
   /** Which part of its height is carved with a key pattern. */
   band?:readonly [from:number,to:number]
   /** Faces nobody can see. */
   bare?:string
   cells?:number
}
export class Mason extends Draft{
   readonly r:Dice
   /** For what is mostly seen from afar: one row of points less along each edge. */
   plain=false
   constructor(seed=11,readonly tones:readonly number[]=[0x77708a,0x827a90,0x6d6780,0x8b8296]){super();this.r=rng(seed)}
   private readonly ink=new T.Color()
   private readonly treads=new Draft()
   /** `at` is the middle of the block, `half` half of its size. */
   block(at:V,half:V,{yaw=0,tip=0,roll=0,round=.09,chip=1,tone,band,bare='',cells}:BlockStyle={}){
      const {r,ink}=this,q=new T.Quaternion().setFromEuler(new T.Euler(tip,yaw,roll,'YXZ')),seed=r(0,90)
      ink.set(tone??this.tones[Math.floor(r()*this.tones.length)]).multiplyScalar(r(.86,1.12))
      const rad=Math.min(round,half.x*.7,half.y*.7,half.z*.7),shift=r(0,1),p=new V(),inner=new V(),n=new V(),c=new T.Color()
      const faces:[string,V,V,V][]=[['+x',new V(1,0,0),new V(0,0,-1),new V(0,1,0)],['-x',new V(-1,0,0),new V(0,0,1),new V(0,1,0)],['+z',new V(0,0,1),new V(1,0,0),new V(0,1,0)],['-z',new V(0,0,-1),new V(-1,0,0),new V(0,1,0)],
         ['+y',new V(0,1,0),new V(1,0,0),new V(0,0,-1)],['-y',new V(0,-1,0),new V(1,0,0),new V(0,0,1)]]
      for(const [name,out,a,b] of faces){
         if(bare.includes(name))continue
         const wide=Math.abs(a.dot(half)),tall=Math.abs(b.dot(half)),side=name[1]!=='y'
         // Cells of half a metre, and always one along each worn edge.
         const div=(l:number)=>{const m=cells??Math.max(1,Math.min(9,Math.round((l-rad)*2/.62))),t=this.plain?[-1,-1+rad*.9/l]:[-1,-1+rad*.45/l,-1+rad*1.1/l];for(let i=1;i<m;i++)t.push(mix(-1+rad*1.1/l,1-rad*1.1/l,i/m));if(this.plain)t.push(1-rad*.9/l,1);else t.push(1-rad*1.1/l,1-rad*.45/l,1);return t}
         const us=div(wide),vs=div(tall)
         if(band&&side){for(const f of band)vs.push(f*2-1);vs.sort((x,y)=>x-y)}
         const first=this.count
         for(const v of vs)for(const s of us){
            p.copy(out).multiplyScalar(Math.abs(out.dot(half))).addScaledVector(a,s*wide).addScaledVector(b,v*tall)
            inner.set(clamp(p.x,-half.x+rad,half.x-rad),clamp(p.y,-half.y+rad,half.y-rad),clamp(p.z,-half.z+rad,half.z-rad))
            n.subVectors(p,inner);if(n.lengthSq()<1e-9)n.copy(out);n.normalize()
            const edge=Math.max(Math.abs(s),Math.abs(v)),wx=p.x*1.3+seed,wy=p.y*1.3+p.z*1.7+seed*2
            const worn=(noise(wx,wy)-.5)*.10+(noise(wx*3.1,wy*3.1)-.5)*.045,corner=smooth(1-rad*3/Math.max(wide,tall),1,edge)*Math.max(0,noise(wx*1.7+9,wy*1.7)-.52)*.62
            p.copy(inner).addScaledVector(n,rad+(worn*Math.min(1,rad*9)-corner*rad*2.2)*chip)
            const low=smooth(-half.y,-half.y*.35,p.y),y01=(p.y+half.y)/(2*half.y)
            const carved=band&&side&&y01>=band[0]-1e-4&&y01<=band[1]+1e-4&&Math.abs(s)<.999?1:0
            c.copy(ink).multiplyScalar(.88+.24*noise(wx*.6,wy*.6))
            const along=(s*wide)/(tall*2*((band?.[1]??1)-(band?.[0]??0)))/1.14+.5
            p.applyQuaternion(q).add(at)
            this.point(p,c,carved?along:s,carved&&band?(y01-band[0])/(band[1]-band[0]):v,mix(.62,1,low)*(name==='-y'?.55:1),carved,shift,n.clone().applyQuaternion(q))
         }
         this.join(first,us.length-1,vs.length-1)
      }
   }
   /** A wall of courses from a to b, as high as told, with broken places at the top. */
   wall(a:V,b:V,high:number,deep:number,{course=.8,wide=1.5,ruin=0,band=-1,round=.08,tone}:{course?:number;wide?:number;ruin?:number;band?:number;round?:number;tone?:number}={}){
      const {r}=this,along=new V().subVectors(b,a).setY(0),long=along.length(),yaw=Math.atan2(-along.z,along.x),rows=Math.max(1,Math.round(high/course)),h=high/rows,seed=r(0,50)
      along.normalize()
      for(let j=0;j<rows;j++){
         const many=Math.max(1,Math.round(long/wide)),step=long/many,off=j%2?.5:0
         for(let i=0;i<many+(off?1:0);i++){
            const f0=clamp((i-off)*step/long),f1=clamp((i+1-off)*step/long)
            if(f1-f0<.02)continue
            const mid=(f0+f1)/2*long,top=high*(1-ruin*(.25+.95*noise(mid*.35+seed,2.2)))
            if(j&&(j+.6)*h>top)continue
            const w=(f1-f0)*long/2
            this.block(a.clone().addScaledVector(along,mid).add(new V(0,(j+.5)*h+mix(a.y,b.y,mid/long)-a.y,0)),new V(w-.012,h/2-.008,deep/2*r(.95,1.04)),
               {yaw:yaw+r(-.012,.012),tip:r(-.012,.012),round,tone,band:j===band?[.12,.88]:undefined})
         }
      }
   }
   /** A round, fluted column of drums. `broken` cuts it off somewhere. */
   column(foot:V,radius:number,high:number,{broken=0,flutes=14,lean=0,turn=0,capital=true}:{broken?:number;flutes?:number;lean?:number;turn?:number;capital?:boolean}={}){
      const {r}=this,tall=high*(1-broken),n=flutes*4,rows=Math.max(6,Math.round(tall*2.6)),tilt=new T.Quaternion().setFromAxisAngle(new V(Math.cos(turn),0,Math.sin(turn)),lean),seed=r(0,60)
      const tone=new T.Color(this.tones[Math.floor(r()*this.tones.length)]),c=new T.Color(),p=new V(),first=this.count,shift=r(),drum=tall/Math.max(2,Math.round(tall/1.15))
      for(let j=0;j<=rows+3;j++){
         const f=Math.min(1,j/rows),y=f*tall,joint=1-.045*smooth(.10,.0,Math.abs(((y/drum+.5)%1)-.5)*drum)
         for(let i=0;i<=n;i++){
            const a=i%n/n*TAU,flute=1-.075*Math.pow(Math.abs(Math.sin(a*flutes/2)),.7),foot_=1+.20*smooth(.42,.0,y)+(capital&&!broken?.30*smooth(tall-.5,tall,y):0)
            const jag=broken?(noise(Math.cos(a)*2+seed,Math.sin(a)*2+7)-.5)*radius*1.6*smooth(.72,1,f):0,cap=j>rows?1-(j-rows)*.42:1
            const w=Math.max(.02,radius*foot_*mix(flute,1,smooth(.42,.12,y))*joint*(1-.09*f)*(1+.05*(noise(a*3+seed,y*1.4)-.5))*cap)
            p.set(Math.cos(a)*w,y+jag*(j>rows?.5:1),Math.sin(a)*w).applyQuaternion(tilt).add(foot)
            c.copy(tone).multiplyScalar(.86+.28*noise(a*2+seed,y*.9))
            this.point(p,c,i/n*4,y,mix(.62,1,smooth(0,.9,y)),0,shift)
         }
      }
      this.join(first,n,rows+3,true)
   }
   /** Steps from one point up to another. Nobody climbs a riser with his shins:
    * for the feet each has a short ramp in front of it that is never drawn. */
   stair(from:V,to:V,half:number,{rise=.24,deep,tone}:{rise?:number;deep?:number;tone?:number}={}){
      const {r}=this,way=new V().subVectors(to,from),up_=way.y;way.setY(0)
      const long=way.length(),many=Math.max(1,Math.round(Math.abs(up_)/rise)),d=long/many,yaw=Math.atan2(way.x,way.z)
      way.normalize()
      for(let i=0;i<many;i++){
         const y=from.y+up_*(i+1)/many
         this.block(from.clone().addScaledVector(way,(i+.5)*d+.12).setY(y-.34),new V(half*r(.97,1.03),.34,d/2+(deep??.16)),{yaw:yaw+r(-.02,.02),round:.055,chip:.8,tone,bare:'-y',cells:Math.max(2,Math.round(half*1.5))})
      }
      const b=this.treads,side=new V(way.z,0,-way.x),h=up_/many,easy=Math.min(d*.92,Math.max(.2,Math.abs(h)*1.02)),first=b.count,front=.12-(deep??.16),ink=this.ink
      const put=(s:number,y:number)=>{for(const e of [-1,1])b.point(new V().copy(from).addScaledVector(way,s).addScaledVector(side,e*(half-.03)).setY(y),ink)}
      if(h<=0)return
      for(let i=0;i<many;i++){const nose=i*d+front;put(nose-easy,from.y+h*i+(i?.004:-.05));put(nose,from.y+h*(i+1)+.004)}
      put(long+.3,to.y+.004)
      b.join(first,1,many*2)
   }
   /** Steps along a way that winds, all of them equally high, as deep as the way is steep. Each has its front square
    * to the way, and its back lies under the next. Where it is nearly level a step is paved with several stones. For
    * the feet there is one slope from edge to edge, in strips, so that only the inside of a bend is steep. `y` says how high it is at a station, if not as the way itself. */
   flight(way:Course,half:number,{from=0,to=way.length,rise=.19,thick=.62,y=(s:number)=>way.at(s).y}:{from?:number;to?:number;rise?:number;thick?:number;y?(s:number):number}={}){
      const {r,treads:b,ink}=this,low=y(from),up_=y(to)-low,many=Math.max(1,Math.round(up_/rise)),h=up_/many,noses=[from],p=new V(),q=new V()
      for(let s=from,i=1;i<many;s+=.01)if(y(s)>=low+h*i||s>=to){noses.push(s);i++}
      noses.push(to)
      const facing=(s:number)=>{way.at(Math.max(0,s-.6),0,p);way.at(Math.min(way.length,s+.6),0,q);return Math.atan2(q.x-p.x,q.z-p.z)}
      const row=(s:number,high:number)=>{const a=facing(s);way.at(s,0,p);for(let k=0;k<=6;k++){const e=(k/3-1)*(half-.03);b.point(new V(p.x+Math.cos(a)*e,high,p.z-Math.sin(a)*e),ink)}},first=b.count
      row(from-.34,low-.05)
      for(let i=0;i<many;i++){
         const a=noses[i],z=noses[i+1],top=low+h*(i+1),cut=Math.max(1,Math.round((z-a)/.95))
         for(let k=0;k<cut;k++){
            const s=a+(z-a)*k/cut,e=a+(z-a)*(k+1)/cut,yaw=facing(s),turn=Math.abs(Math.atan2(Math.sin(facing(e)-yaw),Math.cos(facing(e)-yaw))),deep=(e-s+(i<many-1||k<cut-1?.12+half*Math.tan(Math.min(turn,.9)):0))/2
            way.at(s,0,p);this.block(new V(p.x+Math.sin(yaw)*deep,top-thick/2-(k%2)*.012,p.z+Math.cos(yaw)*deep),new V(half*r(.97,1.03),thick/2,deep),{yaw:yaw+r(-.012,.012),round:.055,chip:.8,bare:'-y',cells:3})
         }
         row(a-.04,top+.006)
      }
      row(to,low+up_+.006);b.join(first,6,many+1)
   }
   override mesh(material:T.Material,name=''){
      const m=super.mesh(material,name)
      if(this.treads.count){const f=this.treads.mesh(new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}),'Treads');f.castShadow=f.receiveShadow=false;m.add(f)}
      return m
   }
   /** Lying about, half sunk. */
   rubble(x:number,y:number,z:number,wide:number,many:number){
      const {r}=this
      for(let i=0;i<many;i++){
         const a=r(0,TAU),d=wide*Math.sqrt(r()),s=r(.16,.52)
         this.block(new V(x+Math.cos(a)*d,y+s*.28,z+Math.sin(a)*d),new V(s*r(.8,1.5),s*r(.5,.8),s),{yaw:r(0,TAU),tip:r(-.4,.4),roll:r(-.4,.4),round:.08,cells:2})
      }
   }
}
export {fbm,up}
