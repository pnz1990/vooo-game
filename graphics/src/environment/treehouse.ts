import * as T from 'three'
import type {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {V,TAU,clamp,mix,noise,rng,smooth,wrap} from '../math'
import {stoneRing} from './ringstones'

// What people build in big trees: round decks of boards that lie like the
// slices of a cake, on a hoop of boughs, with struts down to the trunk and a
// railing of posts and rope; and shelves that nobody has built, of fungus.
export interface DeckStyle{
   /** The middle of it, where one's feet are. */
   at:V
   inner:number;outer:number
   /** Where its boards are missing, and where only its railing is, as angles:
    * east is 0, north a quarter turn. */
   hole?:readonly [from:number,to:number]
   gaps?:readonly (readonly [from:number,to:number])[]
   /** The trunk is this thick below it. */
   trunk:number
   seed?:number
}
const planks=[0xb8926a,0xc7a278,0xa9835f,0xd0b088],pole=0x8a6a50,cord=0xb79a68
export const round=(at:V,a:number,d:number,y=0)=>new V(at.x+Math.cos(a)*d,at.y+y,at.z-Math.sin(a)*d)
/** Boards, hoops and struts go into `wood`, with feet above them; what comes
 * back are the tops of the posts, for lamps. */
export function treeDeck(wood:Draft,b:Draft,{at,inner,outer,hole,gaps=[],trunk,seed=1}:DeckStyle){
   const r=rng(seed*37+5),arc:readonly [number,number]=hole?[hole[1],hole[0]+TAU]:[0,TAU],span=arc[1]-arc[0]
   stoneRing(wood,{inner,outer:outer+.10,stones:Math.round(span*outer/.46),deep:.13,seed:seed*7+2,tones:planks,arc,ragged:.26})
   const bark=new T.Color(pole),rope=new T.Color(cord),steps=Math.round(span*outer/.55)
   // The boards stand round the middle of their own mesh, the rest where it belongs.
   for(const [d,y,w] of [[outer-.34,-.24,.115],[mix(inner,outer,.42),-.24,.10]] as const)sweep(b,Array.from({length:steps+1},(_,i)=>{const a=mix(arc[0],arc[1],i/steps);return ring(round(at,a,d+.03*Math.sin(i*2.1),y+.02*Math.sin(i*1.3)),w*r(.9,1.1))}),bark,{sides:8,divisions:steps*2,length:1})
   const struts=Math.round(span/.78)
   for(let i=0;i<struts;i++){
      const a=arc[0]+(i+.5)/struts*span+r(-.06,.06),foot=round(at,a+r(-.05,.05),trunk*.93,-1.9+r(-.25,.2)),head=round(at,a,outer-.40,-.28)
      sweep(b,[ring(foot,.13),ring(foot.clone().lerp(head,.5).add(new V(0,-.10,0)),.105),ring(head,.10)],bark,{sides:7,divisions:8,length:1})
   }
   const open=(a:number)=>gaps.some(([p,q])=>{const m=(p+q)/2;return Math.abs(wrap(a-m))<(q-p)/2}),many=Math.max(2,Math.round(span*outer/1.35)),posts:V[]=[]
   let before:{top:V;a:number}|undefined
   for(let i=0;i<=many;i++){
      const a=mix(arc[0],arc[1],i/many)
      if(!hole&&i===many){if(before&&!open(a-.5*span/many)&&!open(a)){line(before.top,posts[0])}break}
      if(open(a)){before=undefined;continue}
      const high=r(.92,1.06),foot=round(at,a,outer-.17,-.12),top=round(at,a+r(-.02,.02),outer-.13,high)
      sweep(b,[ring(foot,.074),ring(foot.clone().lerp(top,.5),.062),ring(top,.056),ring(top.clone().setY(top.y+.05),.02)],bark,{sides:7,divisions:6,length:1})
      sweep(b,[ring(top.clone().setY(top.y-.17),.088),ring(top.clone().setY(top.y-.06),.088)],rope,{sides:8,divisions:2})
      if(before&&!open((a+before.a)/2))line(before.top,top)
      before={top,a};posts.push(top)
   }
   function line(p:V,q:V){for(const [y,sag] of [[-.11,.10],[-.52,.13]] as const)sweep(b,[0,.25,.5,.75,1].map(f=>{const m=p.clone().lerp(q,f);m.y+=y-sag*4*f*(1-f);return ring(m,.030)}),rope,{sides:5,divisions:10,length:1})}
   return posts
}
/** A shelf of fungus on a trunk. `at` is the middle of its top. */
export function shelfFungus(b:Draft,at:V,size:number,{seed=1,inks=[0x7a4a2c,0xb0672f,0xd98f45,0xf0dcb4],thick=.42}:{seed?:number;inks?:readonly number[];thick?:number}={}){
   const cols=54,rows=11,c=new T.Color(),p=new V(),tones=inks.map(i=>new T.Color(i)),pale=new T.Color(0xf3e4c6),r=rng(seed*91+7),turn=r(0,TAU)
   const edge=(a:number)=>size*(1+.055*Math.sin(a*3+turn)+.03*Math.sin(a*7+turn*2)+.03*(noise(Math.cos(a)*2.4+seed,Math.sin(a)*2.4)-.5))
   for(const under of [false,true]){
      const first=b.count
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
         const f=j/rows,a=i%cols/cols*TAU,w=edge(a)*(under?f*(.985):f),band=f*4.6+.5*noise(a*2+seed,f*3)
         if(under)p.set(Math.cos(a)*w,mix(-thick*1.9,-.10-.02*Math.sin(a*30),Math.pow(f,.62)),Math.sin(a)*w)
         else p.set(Math.cos(a)*w,.035*Math.sin(band*3.1)*smooth(.2,.5,f)*(1-smooth(.8,1,f))-.13*Math.pow(f,9),Math.sin(a)*w)
         const k=clamp(band/4.6)*3,n=Math.min(2,Math.floor(k));c.copy(tones[n]).lerp(tones[n+1],smooth(.3,.8,k-n)).multiplyScalar(.86+.22*noise(a*5,f*6+seed))
         if(under)c.copy(pale).multiplyScalar(mix(.55,.92,f)*(1-.10*Math.pow(Math.sin(a*30),8)))
         b.point(p.add(at),c,a/TAU*8,f*2,under?mix(.5,.85,f):mix(.82,1,f),0,seed*.31%1)
      }
      b.join(first,cols,rows,!under)
   }
   const n=cols+1,top=b.count-(rows+1)*n*2+rows*n,low=b.count-n
   for(let i=0;i<cols;i++)b.quad(top+i,top+i+1,low+i+1,low+i,true)
}
