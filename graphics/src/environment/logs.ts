import * as T from 'three'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {V,TAU,mix,noise,smooth} from '../math'

// Hollow logs. They carry water across a path, or Vooo across a gorge.
export interface Hollow{
   radius?:number;thick?:number
   /** The opening along its side: from where to where (0 to 1), and half its
    * width as an angle. It looks down; `turn` says where to otherwise. */
   slot?:readonly [from:number,to:number,half:number]
   turn?:number;tone?:number;seed?:number
}
/** From one end to the other. A.y in the mask is moss, patchUV runs along it. */
export function hollowLog(b:Draft,from:V,to:V,{radius=.6,thick=.11,slot,turn=0,tone=0x7a5f55,seed=1}:Hollow={}){
   const way=new V().subVectors(to,from),long=way.length(),q=new T.Quaternion().setFromUnitVectors(new V(1,0,0),way.normalize()),cols=48,rows=Math.max(16,Math.round(long*6.5)),p=new V(),c=new T.Color(),ends:number[][]=[]
   const gap=(f:number)=>slot?slot[2]*smooth(slot[0]-.02,slot[0]+.03,f)*(1-smooth(slot[1]-.03,slot[1]+.02,f)):0
   for(const inner of [0,1]){
      const first=b.count
      for(let j=0;j<=rows;j++){
         const f=j/rows,g=gap(f)
         for(let i=0;i<=cols;i++){
            // Zero looks down; the seam lies in the opening.
            const a=mix(g,TAU-g,i/cols),n=i===cols&&!g?0:a,knob=1+.05*Math.sin(3*n+f*4+seed)+.07*(noise(Math.cos(n)*2+seed,f*long*.7+Math.sin(n)*2)-.5),end=1+.07*smooth(.06,0,Math.min(f,1-f)*long*.4),w=(radius-inner*thick)*knob*end,b_=a+turn
            // Broken off, not sawn: longer here and shorter there, and the last hand's breadth of it goes along.
            const ragged=smooth(.45,0,Math.min(f,1-f)*long)*(noise(Math.cos(n)*3+seed*3,Math.sin(n)*3+(f<.5?0:7))-.5)*.38
            p.set(f*long+(f<.5?-ragged:ragged),-Math.cos(b_)*w,Math.sin(b_)*w).applyQuaternion(q).add(from)
            const up=smooth(-.1,.85,-Math.cos(b_))*(inner?0:1)
            c.set(tone).multiplyScalar(inner?.46:.82+.32*noise(n*2+seed,f*long))
            b.point(p,c,a/TAU*3,f*long,inner?mix(.35,.8,Math.pow(Math.abs(f*2-1),6)):1,up,seed*.173%1)
         }
      }
      b.join(first,cols,rows,!inner)
      ends.push([first,first+rows*(cols+1)])
   }
   // The two ends, and the lips of the opening.
   const [o,n]=ends
   const seam=(a:number,b0:number,step:number,many:number,flip:boolean)=>{for(let i=0;i<many;i++)b.quad(a+i*step,a+(i+1)*step,b0+(i+1)*step,b0+i*step,flip)}
   seam(o[0],n[0],1,cols,false);seam(o[1],n[1],1,cols,true)
   if(slot){seam(o[0],n[0],cols+1,rows,true);seam(o[0]+cols,n[0]+cols,cols+1,rows,false)}
}
/** Half a trunk with its cut side up, to sit on: bark below, a lip of it that stands up a little, and pale wood between.
 * `from` and `to` are the ends of its heart. Where the wood is cut A.y is 1 in the mask, and patchUV.x is how many metres
 * a point is from the heart: `logPaint` draws the years there, and the furrows of the bark everywhere else. */
export function halfLog(b:Draft,from:V,to:V,{radius=.42,deep=.34,tone=0x7a573d,wood=0xdcb680,seed=1}:{radius?:number;deep?:number;tone?:number;wood?:number;seed?:number}={}){
   const way=new V().subVectors(to,from),long=way.length();way.normalize()
   const side=new V(way.z,0,-way.x).normalize(),rise=new V().crossVectors(way,side).normalize();if(rise.y<0)rise.negate()
   const cols=26,rows=Math.max(8,Math.round(long*6)),p=new V(),c=new T.Color(),pale=new T.Color(wood),lip=.022
   const wide=(a:number,f:number)=>radius*(1+.05*Math.sin(3*a+f*5+seed)+.10*(noise(Math.cos(a)*1.8+seed,f*long*.9+Math.sin(a))-.5))*(1-.045*smooth(.035,0,Math.min(f,1-f)))
   const put=(f:number,x:number,y:number)=>p.copy(from).lerp(to,f).addScaledVector(side,x).addScaledVector(rise,y)
   const row=(f:number)=>f*f*(3-2*f)*.35+f*.65
   let first=b.count
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const f=row(j/rows),a=-Math.PI*i/cols,w=wide(a,f),edge=Math.min(i,cols-i);put(f,Math.cos(a)*w,edge?Math.sin(a)*w*deep/radius:lip)
      c.set(tone).multiplyScalar(.74+.44*noise(a*4+seed,f*long*2.2));b.point(p,c,a*radius,f*long,mix(.55,1,smooth(-1,-.1,Math.sin(a))),0,seed*.17%1)
   }
   b.join(first,cols,rows,true)
   // Over the lip and across. A bench on which many have sat is a little hollow.
   first=b.count
   const across=[-1,-.955,-.93,-.7,-.42,-.14,.14,.42,.7,.93,.955,1]
   for(let j=0;j<=rows;j++)for(const u of across){
      const f=row(j/rows),w=wide(u<0?-Math.PI:0,f),cut=Math.abs(u)<.94,e=Math.abs(u)
      put(f,u*w,e===1?lip:e>.94?lip*.9:-.018*(1-u*u)*Math.sin(Math.PI*f)-.012*smooth(.08,0,Math.min(f,1-f)))
      if(cut)c.copy(pale).multiplyScalar(.92+.14*noise(u*3+seed,f*long));else c.set(tone).multiplyScalar(.95)
      b.point(p,c,u*radius,f*long,cut?.96:.8,cut?1:0,seed*.17%1)
   }
   b.join(first,across.length-1,rows)
   for(const end of [0,1]){
      first=b.count
      for(let j=0;j<=6;j++)for(let i=0;i<=cols;i++){
         const a=-Math.PI*i/cols,q=j/6,w=wide(a,end)*q;put(end,Math.cos(a)*w,Math.sin(a)*w*deep/radius-.012*(1-q)).addScaledVector(way,(end?1:-1)*.03*(1-q*q))
         if(q<.95)c.copy(pale).multiplyScalar(.86+.1*noise(a*2+seed,q*4));else c.set(tone);b.point(p,c,w,a*radius*.3,.9,q<.95?1:0,seed*.17%1)
      }
      b.join(first,cols,6,!end)
   }
}
/** For the paint of what is made of halfLog: rings where it is cut, furrows where it is not. */
export const logPaint=/*glsl*/`
   if(A.y>.5){
      vec4 g_=texture(randomField,vec2(patchUV.x*.9,patchUV.y*.09+A.z));
      float d_=abs(patchUV.x)*24.+2.4*(g_.r-.5),year_=abs(fract(d_)-.5)*2.,soft_=smoothstep(.9,.3,fwidth(d_));
      base*=mix(.93,.80+.24*smoothstep(.05,.55,year_),soft_)*(.86+.28*g_.g);
      base*=1.-.34*smoothstep(.62,.72,texture(randomField,vec2(patchUV.x*2.6+A.z,patchUV.y*.13)).b);
   }else{
      vec4 k_=texture(randomField,vec2(patchUV.x*1.5+A.z,patchUV.y*.20)),l_=texture(randomField,vec2(patchUV.x*5.,patchUV.y*.7));
      base*=(.60+.52*k_.g+.30*l_.r)*(1.-.34*smoothstep(.16,.0,abs(k_.b-.47)));
      n=normalize(n+(k_.grb-.5)*.42+(l_.bgr-.5)*.2);
   }
`
/** A forked branch that holds one up: `top` is right under it, `along` the way it runs, and the prongs stand on either side
 * of it, `wide` metres from its middle. */
export function prop(b:Draft,foot:V,top:V,wide:number,along:V,tone=0x8a6c58){
   const ink=new T.Color(tone),rise=top.clone().sub(foot).normalize(),side=new V(-along.z,0,along.x).normalize().multiplyScalar(wide),fork=top.clone().addScaledVector(rise,-.21)
   const at=(from:V,up:number,out:number,high=0)=>from.clone().addScaledVector(rise,up).addScaledVector(side,out).add(new V(0,high,0))
   sweep(b,[ring(foot.clone().add(new V(0,-.6,0)),.165),ring(foot.clone().lerp(fork,.52).add(new V(.06,0,.04)),.135),ring(at(fork,.06,0),.125)],ink,{sides:9,divisions:8,length:1,ribs:(a,v)=>1+.07*Math.sin(3*a+v*5)})
   for(const e of [-1,1])sweep(b,[ring(at(fork,-.10,0),.10),ring(at(fork,.02,e*.52,.05),.105),ring(at(top,0,e*.98,.16),.086),ring(at(top,0,e*1.14,.52+.10*e),.050)],ink,{sides:8,divisions:9,length:1})
}
