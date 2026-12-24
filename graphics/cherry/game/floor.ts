import {skirt} from '../../src/camera/skirt'
import {bodyHeight,Contact,wayside} from '../../src/gameplay/contact'
import type {Stop} from '../../berry/game/floor'
import {sample} from '../../berry/stage/course'
import {TAU,V} from '../../src/math'
import type {Solids} from '../../src/gameplay/solids'
import {aloft,core,cut,drum,hedge,hollow as heart,rails as railings,reachOf,sound as standing,vine,wayOf} from '../stage/heartwood'
import {free,nest,nestGap,nestGate,poles as crooks,railAt,rails as fences,standOf,steady,timekeeper} from '../stage/canopy'
import {thicket} from '../stage/crown'
import {flower,lenses,limbs,roofed,sound} from '../stage/hollows'
import {cap,deckOf,decks,inset,isleAt,isles,rails,terrace,tread,vestibule,type Isle} from '../stage/isles'
import {highLanterns,lamps,poles,posts,stoneLanterns} from '../stage/lamps'
import {trees} from '../stage/sakura'
import {ball,carpet,carpetHalf,courtPosts,fences as wings,fenceTop,onBall,paling} from '../stage/court'
import {court,forecourt,grand,grandHalf,settled,standing as terracePosts} from '../stage/terraces'
import {holds,type Directory} from './places'

// How high a foot goes by itself.
const stepUp=.26
const key=(x:number,z:number)=>Math.floor(x*.25)*8192+Math.floor(z*.25)
const noStops:Stop[]=[],none:Isle[]=[],near=sample()

// Isles, crossings and floating stones in thin air. The atlas says where a
// foot finds hold. The rock itself is what a shoulder meets, and the lens
// also minds the turf and the planks.
export class Floor{
   private grid=new Map<number,Stop[]>()
   private direction=new V()
   private goal=new V()
   readonly contact?:Contact
   // Which deeds are done in the run that owns this floor.
   done:(id:string)=>boolean=()=>true
   // Rock behind a closed gate. Whatever gap a leap may find, it ends here.
   shut:(x:number,n:number,y:number)=>boolean=()=>false
   // What a head meets that is not rock.
   ceiling?:(x:number,z:number,y:number)=>number
   // Something alive that can be stood on.
   back?:(x:number,n:number,limit:number)=>number
   // What only a lens minds, and what comes and goes: from where, which way and
   // how far at most, to how far.
   readonly screens:((from:V,ray:V,far:number)=>number)[]=[]
   constructor(readonly book:Directory,readonly rock?:Solids,readonly veil?:Solids){
      if(rock)this.contact=new Contact(rock)
      // Handlines hold a running child. A jump clears them.
      const post=(p:V,radius=.093,top=.86)=>this.add({x:p.x,z:p.z,radius,bottom:p.y-.06,top:p.y+top,smallProp:true})
      for(const {road,half,rail,build} of decks){
         if(!rail&&build!=='root'&&build!=='stair')continue
         // A rope bridge hangs from four logs.
         if(build==='rope')for(const edge of [-1,1])for(const d of [.02,road.length-.02])post(road.at(d,edge*(half+.18)),.16,1.46)
         for(const edge of [-1,1])for(let d=.1;d<road.length;d+=.21){
            if(build==='root')post(road.at(d,edge*(half+.3)),.24,.44)
            else post(road.at(d,edge*(half+.05)))
         }
      }
      const fence=(line:readonly (readonly [number,number])[],y:number,high?:number)=>{for(let i=0;i<line.length-1;i++){
         const [a,b]=[line[i],line[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1])
         for(let d=0;d<=l;d+=.21)post(new V(a[0]+(b[0]-a[0])*d/l,y,-(a[1]+(b[1]-a[1])*d/l)),high?.13:undefined,high)
      }}
      for(const line of rails)fence(line,terrace.y)
      for(const {line,y} of railings)fence(line,y)
      // A cord round the court, and a red fence on either side of his gate.
      for(const line of paling)fence(line,court.y)
      for(const line of wings)fence(line,forecourt.y,fenceTop)
      // The hedge round the deck in the crown is higher than any leap. Whoever
      // has a parasol comes and goes over the top of it.
      for(let i=1;i<hedge.length;i++){
         const [a,b]=[hedge[i-1],hedge[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1])
         for(let d=0;d<=l;d+=.21){
            const o={x:a[0]+(b[0]-a[0])*d/l,z:-(a[1]+(b[1]-a[1])*d/l),radius:.16,smallProp:true}
            this.add({...o,bottom:aloft.y-.6,top:aloft.y+1.7});this.add({...o,bottom:aloft.y+1.7,top:aloft.y+9,when:()=>!this.done('parasol')})
         }
      }
      this.add({x:drum.x,z:-drum.n,radius:drum.r,bottom:aloft.y-.2,top:aloft.y+1.45,smallProp:true})
      // Poles and rails in the crown, and the rim of the nest.
      for(const o of crooks)this.add({x:o.foot.x,z:o.foot.z,smallProp:true,radius:.075,bottom:o.foot.y-.3,top:o.top.y})
      for(const o of fences)for(let d=o.from;d<=o.to+.1;d+=5){const p=railAt(standOf.get(o.stand)!,d);this.add({x:p.x,z:p.z,smallProp:true,radius:.10,bottom:p.y-.3,top:p.y+1})}
      for(let a=nestGap;a<TAU-nestGap;a+=.075)this.add({x:nest.x+Math.cos(nestGate+a)*(nest.r+.10),z:-(nest.n+Math.sin(nestGate+a)*(nest.r+.10)),smallProp:true,radius:.22,bottom:nest.y-.8,top:nest.y+.52})
      for(const t of trees)if(!t.far)this.add({x:t.x,z:-t.n,radius:t.girth*.86,bottom:t.y-1,top:t.y+t.tall*.5})
      for(const o of [...stoneLanterns,...highLanterns])this.add({x:o.x,z:-o.n,smallProp:true,radius:.42,bottom:o.y-.3,top:o.y+1.62})
      for(const o of [...posts,...poles])this.add({x:o.x,z:-o.n,smallProp:true,radius:.13,bottom:o.y-.3,top:o.y+3.2})
      for(const o of [...terracePosts,...courtPosts])this.add({x:o.x,z:-o.n,smallProp:true,radius:o.r,bottom:o.y-.3,top:o.y+o.tall})
      for(const p of book.places)if(p.kind==='sign'||p.kind==='lantern'){
         const {x,y,z}=p.at,a=(p.angle??0)-.32
         this.add({x,z,smallProp:true,radius:wayside[p.kind].r,bottom:y-.12,top:y+wayside[p.kind].tall})
         // The boards of a sign stick out on either side.
         if(p.kind==='sign')for(const s of [-.3,.3])this.add({x:x+Math.cos(a)*s,z:z-Math.sin(a)*s,smallProp:true,radius:.1,bottom:y+.4,top:y+1})
      }
      for(const p of book.places)if(p.kind==='stall')this.add({x:p.at.x,z:p.at.z,smallProp:true,radius:wayside.stall.r,bottom:p.at.y-.2,top:p.at.y+wayside.stall.tall})
      // Dewdrops stand on a stump and lie in a cup of leaves.
      for(const o of lenses){
         this.add({x:o.at.x,z:o.at.z,smallProp:true,radius:.42,bottom:o.foot-.2,top:o.at.y+3})
         this.add({x:o.at.x,z:o.at.z,smallProp:true,radius:.72,bottom:o.at.y-.7,top:o.at.y+3})
      }
      // A lamp on a chain is no matter to a boy. The lens keeps its nose out of it.
      for(const o of lamps)if(!stoneLanterns.some(s=>s.x===o.x&&s.n===o.n)&&!highLanterns.some(s=>s.x===o.x&&s.n===o.n))this.add({x:o.x,z:-o.n,radius:.32,bottom:o.y-.5,top:o.y+.45,smallProp:true,air:true})
      // The great flower is a shut bud, until it wakes.
      this.add({x:flower.x,z:-flower.n,radius:.92,bottom:flower.y-.3,top:flower.y+3,when:()=>!this.done('bloom')})
      // The drum on the eastern bough.
      this.add({x:timekeeper.at.x,z:timekeeper.at.z,smallProp:true,radius:timekeeper.r,bottom:timekeeper.at.y-.3,top:timekeeper.at.y+1.4})
   }
   add(o:Stop){
      const r=o.radius+.6
      for(let i=Math.floor((o.x-r)*.25);i<=Math.floor((o.x+r)*.25);i++)
         for(let j=Math.floor((o.z-r)*.25);j<=Math.floor((o.z+r)*.25);j++){
            const k=i*8192+j
            if(!this.grid.has(k))this.grid.set(k,[])
            this.grid.get(k)!.push(o)
         }
   }
   land(x:number,z:number,limit=Infinity){
      let y=tread(x,-z,limit,this.done)
      for(const s of this.book.slabs)if(s.y>y&&s.y<=limit&&holds(s,x,-z))y=s.y
      return this.back?Math.max(y,this.back(x,-z,limit)):y
   }
   surface(x:number,z:number,limit=Infinity){
      const y=this.land(x,z,limit)
      if(!this.rock)return y
      // Boulders and roots. Nothing further down than a long drop matters.
      const top=Math.min(176,limit),low=Math.max(y,top-14),hit=this.rock.support(x,z,low,top)
      return hit>low?hit:y
   }
   // Is this ground that will still be there, with room to stand around it?
   firm(x:number,z:number,y:number,margin=.9){
      const n=-z
      if(Math.abs(x-terrace.x)<terrace.w-margin&&Math.abs(n-terrace.n)<terrace.d-margin&&Math.abs(y-terrace.y)<.2)return true
      if(Math.abs(x-vestibule.x)<vestibule.wide-.4&&n>vestibule.from&&n<vestibule.to&&Math.abs(y-vestibule.y)<.2)return true
      if(roofed(x,n,y))return sound(x,n,y,margin)
      if(y>150&&onBall(x,n)&&Math.abs(y-ball.y)<.2)return onBall(x,n,margin*.6)
      if(heart(x,n,y)||y>60)return standing(x,n,y,margin)||y>78&&steady(x,n,y,margin*.6)||y>100&&settled(x,n,y,margin)
      const s=isleAt(x,n,y)
      return !!s&&Math.abs(y-s.y)<4&&inset(s,x,n)>margin
   }
   // Where to set Vooo down after a fall that began near here.
   haven(p:V,out:V){
      if(this.firm(p.x,p.z,p.y)){out.copy(p);return true}
      for(const d of decks){
         if(d.needs&&!this.done(d.needs)||d.build==='cloud')continue
         d.road.near(p.x,-p.z,near)
         if(near.distance<d.half&&Math.abs(near.y-p.y)<.3){out.set(near.x,near.y,-near.n);return true}
      }
      // On the ramp and the great roots, but not on a fern that rolls up.
      if(p.y>69&&p.y<74){
         vine.road.near(p.x,-p.z,near)
         if(near.distance<vine.half*.8&&Math.abs(near.y-p.y)<.3&&near.station>.6&&near.station<vine.road.length-.6){out.set(near.x,near.y,-near.n);return true}
      }
      // Nobody is sent back to a stair that may still fall apart.
      if(p.y>grand.at(0).y&&this.done('grandStair')){
         grand.near(p.x,-p.z,near)
         if(near.distance<grandHalf*.8&&Math.abs(near.y-p.y)<.3){out.set(near.x,near.y,-near.n);return true}
      }
      if(p.y>153&&this.done('songGate')){
         carpet.near(p.x,-p.z,near)
         if(near.distance<carpetHalf*.8&&Math.abs(near.y-p.y)<.3){out.set(near.x,near.y,-near.n);return true}
      }
      if(p.y>27&&p.y<38)for(const o of limbs){
         if(o.needs)continue
         o.road.near(p.x,-p.z,near)
         if(near.distance<o.half*.8&&Math.abs(near.y-p.y)<.3&&near.station>.6&&near.station<o.road.length-.6){out.set(near.x,near.y,-near.n);return true}
      }
      return false
   }
   resolve(p:V,previous:V){
      if(!this.contact)return 0
      const {goal}=this
      goal.copy(p)
      const sign=this.settle(p,previous)
      if(!p.equals(previous)||goal.y===previous.y)return sign
      // Wedged in a corner, the whole step was refused. Give up the sideways
      // part only, or he would hang in the air for as long as he pushes.
      p.set(previous.x,goal.y,previous.z)
      const less=this.settle(p,previous)
      return p.equals(previous)?goal.y>previous.y?-1:1:less
   }
   private settle(p:V,previous:V){
      const contact=this.contact!,sign=contact.solve(p,previous)
      if(this.shut(p.x,-p.z,p.y)&&!this.shut(previous.x,-previous.z,previous.y)){p.x=previous.x;p.z=previous.z}
      const y=this.land(p.x,p.z,p.y+.142)
      if(y>p.y+.0001){
         if(y-p.y>.195){p.copy(previous);return 0}
         p.y=y
         if(contact.penetration(p)>.003){p.copy(previous);return 0}
         return sign<0?-1:1
      }
      return sign
   }
   move(p:V,dx:number,dz:number){
      const x=p.x,z=p.z
      let u=x+dx,v=z+dz
      for(let pass=0;pass<2;pass++)for(const s of this.grid.get(key(u,v))||noStops){
         if(s.air||p.y>s.top-.02||p.y+bodyHeight<s.bottom||(s.when&&!s.when()))continue
         const cx=u-s.x,cz=v-s.z,r=s.radius+.191,l=cx*cx+cz*cz
         if(l>=r*r)continue
         const d=Math.sqrt(Math.max(1.e-9,l))
         // Whoever comes down on top of a post slides off, and does not jump aside.
         const q=(s.top-s.bottom>1&&p.y>s.top-.45?Math.min(r,d+.03):r)/d-1
         u+=q*cx;v+=q*cz
      }
      const fx=Math.sign(u-x),fz=Math.sign(v-z)
      const free=this.shut(x,-z,p.y),pass=(a:number,b:number,up:number)=>this.land(a,b,p.y+.48)<=p.y+up&&(free||!this.shut(a,-b,p.y))
      if(pass(u,z,stepUp)&&pass(u+fx*.171,z,.287))p.x=u
      if(pass(p.x,v,stepUp)&&pass(p.x,v+fz*.171,.287))p.z=v
      // A ledge no higher than a stair does not take a jump.
      const y=this.land(p.x,p.z,p.y+stepUp)
      if(y>p.y+.12)p.y=y
   }
   skirt(lens:V,forward:V){
      const {x,y,z}=lens
      for(const o of this.grid.get(key(x,z))||noStops)if(o.smallProp&&y<o.top+.2&&y>o.bottom-.2&&(!o.when||o.when()))skirt(lens,forward,o.x,o.z,o.radius)
   }
   hides(lens:V,him:V){
      const l=Math.hypot(lens.x-him.x,lens.z-him.z)
      // Twigs, wreaths and beams that the boom itself reaches past.
      if(this.rock){const from=this.goal.copy(him),way=this.direction.copy(lens);from.y+=.95;way.sub(from);const far=way.length();if(this.rock.hit(from,way.divideScalar(far),far-.2))return true}
      for(let d=.5;d<l-.1;d+=.12){
         const f=d/l,x=him.x+(lens.x-him.x)*f,z=him.z+(lens.z-him.z)*f,y=him.y+.6+(lens.y-him.y-.6)*f
         for(const o of this.grid.get(key(x,z))||noStops)if(o.smallProp&&(o.x-x)**2+(o.z-z)**2<(o.radius*.85)**2&&y+.3<o.top&&y>o.bottom&&(!o.when||o.when()))return true
      }
      return false
   }
   cameraDistance(origin:V,arm:V){
      const max=arm.length(),ray=this.direction.copy(arm).normalize()
      let length=this.rock?.arm(origin,ray,max)??max
      if(this.veil)length=this.veil.arm(origin,ray,length)
      for(const s of this.screens)length=s(origin,ray,length)
      const nave=heart(origin.x,-origin.z,origin.y)
      // Isles this arm could reach into. Their turf is no body of its own: from
      // a stone below the rim one would look straight into the soil.
      const hills=origin.y<162&&!nave?isles.filter(s=>origin.y+Math.min(0,arm.y)<s.y+2&&origin.y+Math.max(0,arm.y)>s.y-3.4&&Math.hypot(origin.x-s.x,origin.z+s.n)<1.4*Math.max(s.w,s.d)+max):none
      let was=nave?reachOf(origin.x,-origin.z,origin.y):0,among=origin.y>77&&thicket(origin.x,-origin.z,origin.y)<.24
      for(let step=.28;step<length+.134;step+=.131){
         const x=origin.x+step*ray.x,y=origin.y+step*ray.y,z=origin.z+step*ray.z
         // The flutes of the trunk stand out further than its smooth wall. On
         // the way out from between them there is nothing to run into.
         if(nave&&step>.4){const d=wayOf(x,-z,y),r=reachOf(x,-z,y);if(r>was-.004&&r>core(d,y)-(y<52?.62:.42)&&r<core(d,y)+.4&&!cut(d,y,-.12))return Math.max(.09,step-.16);was=r}
         // Nor does the lens look out of the middle of a bough of blossom,
         // unless somebody has cut a way through it. Where Vooo is among the
         // blossom himself, it is better off outside.
         if(y>78){const deep=thicket(x,-z,y)<.24&&free(x,-z,y)>-.16;if(deep&&!among)return Math.max(.09,step-.2);among&&=deep}
         for(const s of hills){const edge=inset(s,x,-z);if(edge>.05){const top=cap(s,x,-z,edge);if(y<top+.05&&y>top-3.2)return Math.max(.09,step-.24)}}
         for(const o of this.grid.get(key(x,z))||noStops){
            if(o.smallProp||(o.top-o.bottom<1.74&&y>o.top-.22))continue
            if(y>o.top+.13||y<o.bottom-.11||(o.when&&!o.when()))continue
            // Nothing it stands beside is in the way of leaving it.
            if((o.x-x)**2+(o.z-z)**2<(o.radius+.179)**2&&((o.x-origin.x)**2+(o.z-origin.z)**2>(o.radius+.2)**2||(o.x-origin.x)*ray.x+(o.z-origin.z)*ray.z>0))return Math.max(.09,step-.174)
         }
         for(const s of this.book.slabs)if(s.kind!=='cloud'&&!s.thin&&y<s.y+.19&&y>s.y-.7&&holds(s,x,-z,.11))return Math.max(.09,step-.19)
      }
      return Math.max(.072,length)
   }
   // The stretch of a called crossing, for whoever draws it.
   way(id:string){return deckOf.get(id)!}
}
