import {roundsOf} from '../../src/gameplay/girth'
import {skirt} from '../../src/camera/skirt'
import {Group} from 'three'
import {V,clamp} from '../../src/math'
import {Solids} from '../../src/gameplay/solids'
import {bodyHeight} from '../../src/gameplay/contact'
import {isBox,type Drawn} from '../../src/gameplay/bodies'
import {drawn} from '../stage/drawn'
import {Grid,Slope,bodies,discs,posts,railHigh,shells,slopes,yard,type Body,type Post} from '../stage/plan'
import {bearing,meets,onBeam,passes,topOf,type Beam,type Shell,type Turntable} from '../../src/gameplay/round'
import type {Directory} from './places'

// Everything here is made of boxes, slopes and posts, and so are the rules.
// No mesh is asked anything: a foot, a shoulder, a pebble and the lens all
// look at the same plan, and a bot in a test walks on exactly what is drawn.
export const stepUp=.26,girth=.25
// A box that moves, or that somebody puts down somewhere else.
export interface Mover extends Body{vx?:number;vn?:number;vy?:number;gone?:boolean}
export type {Beam,Shell,Turntable}
const height=bodyHeight
const slopeTops=(s:Slope,at:number)=>{const top=s.height(at);return [top-s.way.thick,top] as const}

const sides=[...Array.from({length:8},(_,i)=>new V(Math.sin(i*Math.PI/4),0,Math.cos(i*Math.PI/4))),new V(0,1,0),new V(0,-1,0)]
class Walls extends Solids{
   constructor(private readonly f:Floor){super(new Group())}
   override hit(from:V,dir:V,max=Infinity){
      const far=Math.min(max,90),d=this.f.ray(from,dir,far,0,false)
      return d<far?{distance:d,point:from.clone().addScaledVector(dir,d)} as never:null
   }
   // The plan has no faces, but it says where a look to each side ends.
   override gap(at:V,room:number,away:V){
      let gap=room
      for(const way of sides){const d=this.f.ray(at,way,gap,0,false);if(d<gap){gap=d;away.copy(way).negate()}}
      return gap
   }
   override arm(from:V,dir:V,span:number){return this.f.ray(from,dir,span,.12,true)}
   override support(x:number,z:number,floor:number,limit:number){return Math.max(floor,this.f.land(x,z,limit))}
}
export class Floor{
   private boxes=new Grid<Body>()
   private hills=new Grid<Slope>()
   private posts=new Grid<Post>()
   private walls=new Grid<Shell>()
   readonly movers:Mover[]=[]
   // What turns or moves is looked at every time, the rest lies in the grid.
   readonly rings:Turntable[]=[]
   private still=new Grid<Turntable>()
   private near:Turntable[]=[]
   private round(x:number,n:number){
      const l=this.near;l.length=0
      for(const o of this.still.at(x,n))l.push(o)
      for(const o of this.rings)if(!o.gone&&Math.abs(x-o.x)<o.r1+1.6&&Math.abs(n-o.n)<o.r1+1.6)l.push(o)
      return l
   }
   readonly beams:Beam[]=[]
   readonly rock:Walls=new Walls(this)
   // Which deeds are done in the run that owns this floor.
   done:(id:string)=>boolean=()=>false
   constructor(readonly book:Directory){
      for(const b of bodies)this.boxes.add(b,b.x0,b.x1,b.n0,b.n1,.8)
      for(const s of slopes){
         const {from:a,to:b,half}=s.way
         this.hills.add(s,Math.min(a.x,b.x)-half,Math.max(a.x,b.x)+half,Math.min(-a.z,-b.z)-half,Math.max(-a.z,-b.z)+half,.8)
      }
      for(const p of posts)this.add(p)
      // Pillars, pipes, trusses, plinths: whatever is drawn solid is solid.
      const thick=stoutOf(drawn)
      for(const o of drawn){
         const stout=thick.has(o)
         if(isBox(o)){const [x0,x1,n0,n1,y0,y1]=o;this.box({look:'none',x0,x1,n0,n1,y0,y1,thin:true,soft:true,stout})}
         else{const [x,n,r,y0,y1]=o;this.add({x,n,r,y0,y1,thin:true,soft:true,stout})}
      }
      for(const o of discs)this.still.add(o,o.x-o.r1,o.x+o.r1,o.n-o.r1,o.n+o.r1,1.7)
      for(const o of shells)this.walls.add(o,o.x-o.r,o.x+o.r,o.n-o.r,o.n+o.r,.8)
      for(const p of book.places){
         const {x,y,z}=p.at
         for(const b of roundsOf(p))if(p.kind!=='chest'||b.opened)this.add({x:b.x,n:-b.z,r:b.radius,y0:b.bottom,y1:b.top,thin:true,...(b.opened?{when:p.id}:{})})
         if(p.solid)this.add({x,n:-z,r:p.solid[0],y0:y-.2,y1:y+p.solid[1],thin:true})
         if(p.kind==='chest'){
            const turned=Math.abs(Math.sin(p.angle??0))>.7,w=turned?.33:.45,d=turned?.45:.33
            this.box({look:'none',x0:x-w,x1:x+w,n0:-z-d,n1:-z+d,y0:y,y1:y+.64,thin:true})
         }
      }
   }
   add(p:Post){this.posts.add(p,p.x-p.r,p.x+p.r,p.n-p.r,p.n+p.r,.8)}
   box(b:Body){this.boxes.add(b,b.x0,b.x1,b.n0,b.n1,.8);return b}
   there(b:{when?:string;unless?:string}){return !(b.when&&!this.done(b.when))&&!(b.unless&&this.done(b.unless))}
   // The highest thing to stand on that is not above `limit`.
   land(x:number,z:number,limit=Infinity){
      const n=-z
      let y=-60
      for(const b of this.boxes.at(x,n))if(b.y1>y&&b.y1<=limit&&x>=b.x0&&x<=b.x1&&n>=b.n0&&n<=b.n1&&this.there(b))y=b.y1
      for(const s of this.hills.at(x,n)){
         if(!s.holds(x,n)||!this.there(s.way))continue
         const h=s.height(s.along(x,n))
         if(h>y&&h<=limit)y=h
      }
      for(const b of this.movers)if(!b.gone&&b.y1>y&&b.y1<=limit&&x>=b.x0&&x<=b.x1&&n>=b.n0&&n<=b.n1)y=b.y1
      for(const o of this.round(x,n)){
         if(!this.over(o,x,n))continue
         const h=o.top?topOf(o,Math.hypot(x-o.x,n-o.n)):o.y
         if(h>y&&h<=limit)y=h
      }
      for(const o of this.beams){
         const {u,w}=onBeam(o,x,n)
         if(Math.abs(u)>o.long||Math.abs(w)>o.wide(u))continue
         const h=o.top(u)
         if(h>y&&h<=limit)y=h
      }
      return y
   }
   surface(x:number,z:number,limit=Infinity){return this.land(x,z,limit)}
   private over(o:Turntable,x:number,n:number,pad=0){const d=Math.hypot(x-o.x,n-o.n);return d>=o.r0-pad&&d<=o.r1+pad}
   // The slope or box he has under his feet.
   under(x:number,z:number,y:number):{slope?:Slope;mover?:Mover;ring?:Turntable;beam?:Beam}{
      const n=-z
      for(const o of this.round(x,n))if(this.over(o,x,n)&&Math.abs(topOf(o,Math.hypot(x-o.x,n-o.n))-y)<.12)return {ring:o}
      for(const o of this.beams){const {u,w}=onBeam(o,x,n);if(Math.abs(u)<=o.long&&Math.abs(w)<=o.wide(u)&&Math.abs(o.top(u)-y)<.16)return {beam:o}}
      for(const b of this.movers)if(!b.gone&&Math.abs(b.y1-y)<.12&&x>=b.x0&&x<=b.x1&&n>=b.n0&&n<=b.n1)return {mover:b}
      for(const s of this.hills.at(x,n))if(s.holds(x,n)&&this.there(s.way)&&Math.abs(s.height(s.along(x,n))-y)<.12)return {slope:s}
      return {}
   }
   ceiling(x:number,z:number,y:number){
      const n=-z,waist=y+.85,r=.12
      let low=Infinity
      const cap=(b:Body)=>{if(b.y0>waist&&b.y0<low&&x>=b.x0-r&&x<=b.x1+r&&n>=b.n0-r&&n<=b.n1+r)low=b.y0}
      for(const b of this.boxes.at(x,n))if(this.there(b))cap(b)
      for(const b of this.movers)if(!b.gone)cap(b)
      for(const o of this.round(x,n)){if(!this.over(o,x,n,r))continue;const h=(o.top?topOf(o,Math.min(o.r1,Math.hypot(x-o.x,n-o.n)+r)):o.y)-o.thick;if(h>waist&&h<low)low=h}
      for(const o of this.beams){const {u,w}=onBeam(o,x,n);if(Math.abs(u)>o.long+r||Math.abs(w)>o.wide(u)+r)continue;const h=o.top(u)-o.deep(u);if(h>waist&&h<low)low=h}
      for(const s of this.hills.at(x,n))if(s.holds(x,n,r)&&this.there(s.way)){const h=s.height(s.along(x,n))-s.way.thick;if(h>waist&&h<low)low=h}
      return low
   }
   // Out of everything a shoulder could be in, by the shortest way.
   private push(p:V){
      const r=girth,top=p.y+height,step=p.y+stepUp
      let hit=false
      const against=(b:Body)=>{
         if(b.y1<=step||b.y0>=top)return
         const x=p.x,n=-p.z,qx=clamp(x,b.x0,b.x1),qn=clamp(n,b.n0,b.n1),dx=x-qx,dn=n-qn,d2=dx*dx+dn*dn
         if(d2>=r*r)return
         hit=true
         if(d2>1e-10){const k=r/Math.sqrt(d2);p.x=qx+dx*k;p.z=-(qn+dn*k);return}
         const w=x-b.x0,e=b.x1-x,s=n-b.n0,o=b.n1-n,m=Math.min(w,e,s,o)
         if(m===w)p.x=b.x0-r;else if(m===e)p.x=b.x1+r;else if(m===s)p.z=-(b.n0-r);else p.z=-(b.n1+r)
      }
      for(const b of this.boxes.at(p.x,-p.z))if(this.there(b))against(b)
      for(const b of this.movers)if(!b.gone)against(b)
      for(const o of this.round(p.x,-p.z)){
         if(o.y-o.thick>=top||!o.top&&o.y<=step)continue
         const dx=p.x-o.x,dn=-p.z-o.n,d=Math.hypot(dx,dn)||1e-6
         if(d<=o.r0-r||d>=o.r1+r)continue
         if(o.top){
            // A dome is hollow. Whoever is more below it than above it is inside.
            const h=o.top(Math.min(d,o.r1))
            if(h<=step)continue
            if(h-p.y>.9){if(d<o.r1&&d>.3&&o.top(Math.min(d+r,o.r1))-o.thick<top-.05){hit=true;p.x-=dx/d*.06;p.z+=dn/d*.06}continue}
         }
         const to=o.r0>0&&d-o.r0<o.r1-d?o.r0-r:o.r1+r
         hit=true;p.x=o.x+dx/d*to;p.z=-(o.n+dn/d*to)
      }
      for(const o of this.beams){
         const {u,w}=onBeam(o,p.x,-p.z),half=o.wide(u)
         if(Math.abs(u)>=o.long||Math.abs(w)>=half+r)continue
         const h=o.top(u)
         if(h<=step+.1||h-o.deep(u)>=top)continue
         const k=(half+r-Math.abs(w))*(w<0?-1:1)
         hit=true;p.x-=Math.sin(o.angle)*k;p.z-=Math.cos(o.angle)*k
      }
      for(const o of this.walls.at(p.x,-p.z)){
         if(o.y1<=step||o.y0>=top||!this.there(o))continue
         const dx=p.x-o.x,dn=-p.z-o.n,d=Math.hypot(dx,dn)||1e-6,off=d-o.r,wide=o.t/2+r
         if(Math.abs(off)>=wide||passes(o,bearing(dx,dn),p.y,top))continue
         const to=off<0?o.r-wide:o.r+wide
         hit=true;p.x=o.x+dx/d*to;p.z=-(o.n+dn/d*to)
      }
      for(const s of this.hills.at(p.x,-p.z)){
         const w=s.way,n=-p.z
         if(!s.holds(p.x,n,r)||!this.there(w))continue
         const along=s.along(p.x,n),aside=s.aside(p.x,n),[low,high]=slopeTops(s,along)
         // Railings along both of its sides, from inside and from outside.
         if(w.rails&&along>0&&along<s.long&&high+railHigh>step&&high-.4<top&&high-.4<p.y+railHigh){
            const over=Math.abs(aside)-w.half,k=over<0?-(r+over):r-over
            if(Math.abs(over)<r){hit=true;const m=k*(aside<0?-1:1);p.x+=s.dn*m;p.z+=s.dx*m;continue}
         }
         if(high<=step||low>=top)continue
         hit=true
         // Beside it, off its end, or back to where there is room beneath it.
         const side=w.half+r-Math.abs(aside),ends=Math.min(along+r,s.long+r-along)
         let move=Infinity
         if(Math.abs(s.rise)>.02){
            const free=(top+w.thick+.01-w.from.y)/s.rise,over=(step-.01-w.from.y)/s.rise
            for(const to of [free,over])if(to>-r&&to<s.long+r&&Math.abs(to-along)<Math.abs(move))move=to-along
         }
         if(Math.abs(move)<side&&Math.abs(move)<ends){p.x+=s.dx*move;p.z-=s.dn*move}
         else if(side<=ends){const k=side*(aside<0?-1:1);p.x+=s.dn*k;p.z+=s.dx*k}
         else{const k=along+r<s.long+r-along?-(along+r):s.long+r-along;p.x+=s.dx*k;p.z-=s.dn*k}
      }
      for(const o of this.posts.at(p.x,-p.z)){
         if(o.y1<=step||o.y0>=top||!this.there(o))continue
         const dx=p.x-o.x,dn=-p.z-o.n,d=Math.hypot(dx,dn),reach=o.r+r
         if(d>=reach)continue
         hit=true
         const k=d>1e-5?reach/d:0
         p.x=o.x+(k?dx*k:reach);p.z=-(o.n+dn*k)
      }
      return hit
   }
   move(p:V,dx:number,dz:number){
      const x=p.x,z=p.z,steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.17))
      for(let k=0;k<steps;k++){
         p.x+=dx/steps;p.z+=dz/steps
         for(let pass=0;pass<3&&this.push(p);pass++){/* until nothing is in the way */}
      }
      // Wedged between two of them: stay.
      if(this.blocked(p)){p.x=x;p.z=z}
      // But somebody who has come down in the middle of things, and gets
      // nowhere however he pushes, is let out again.
      const wish=Math.hypot(dx,dz)
      if(wish>1e-4&&Math.hypot(p.x-x,p.z-z)<wish*.2&&!this.roomy(p))this.release(p,dx,dz)
      const y=this.land(p.x,p.z,p.y+stepUp)
      if(y>p.y+.12)p.y=y
   }
   // Free, and not just a crack in the middle of things.
   private roomy(p:V){
      if(this.blocked(p))return false
      const {x,z}=p
      let ways=0
      for(let k=0;k<8&&ways<2;k++){
         p.x=x+Math.sin(k*Math.PI/4)*.3;p.z=z+Math.cos(k*Math.PI/4)*.3
         if(!this.blocked(p))ways++
      }
      p.x=x;p.z=z
      return ways>1
   }
   // The nearest free spot, rather where he wants to go than behind him, and
   // never on the other side of a wall.
   private release(p:V,dx:number,dz:number){
      const {way,spot}=this,wish=Math.atan2(dx,dz)
      for(let r=.08;r<1.5;r+=.08)for(let k=0;k<12;k++){
         const a=wish+(k+1>>1)*(k%2?1:-1)*Math.PI/6
         spot.set(p.x+Math.sin(a)*r,p.y,p.z+Math.cos(a)*r)
         if(!this.roomy(spot))continue
         way.set(Math.sin(a),0,Math.cos(a))
         let clear=true
         for(const h of [.42,.9,1.32]){spot.y=p.y+h;const {x,z}=spot;spot.x=p.x;spot.z=p.z;if(this.ray(spot,way,r,.1,false)<r-1e-4)clear=false;spot.x=x;spot.z=z}
         if(!clear)continue
         // Not in one go: it should look like squeezing out.
         const k2=Math.min(1,.045/r);p.x+=way.x*r*k2;p.z+=way.z*r*k2
         return
      }
   }
   // Is somebody standing inside of something here?
   blocked(p:V,slack=.03){
      const r=girth-slack,top=p.y+height,step=p.y+stepUp,x=p.x,n=-p.z
      const inside=(b:Body)=>b.y1>step&&b.y0<top&&Math.hypot(x-clamp(x,b.x0,b.x1),n-clamp(n,b.n0,b.n1))<r
      for(const b of this.boxes.at(x,n))if(inside(b)&&this.there(b))return true
      for(const b of this.movers)if(!b.gone&&inside(b))return true
      for(const o of this.posts.at(x,n))if(o.y1>step&&o.y0<top&&Math.hypot(x-o.x,n-o.n)<o.r+r&&this.there(o))return true
      for(const o of this.walls.at(x,n))if(o.y1>step&&o.y0<top&&Math.abs(Math.hypot(x-o.x,n-o.n)-o.r)<o.t/2+r&&this.there(o)&&!passes(o,bearing(x-o.x,n-o.n),p.y,top))return true
      return false
   }
   // Firm ground with room all round, that will still be there afterwards.
   haven(p:V,out:V){
      const {slope,mover,ring,beam}=this.under(p.x,p.z,p.y)
      if(slope||mover||beam||ring&&!ring.firm)return false
      for(const [a,b] of [[.6,0],[-.6,0],[0,.6],[0,-.6]])if(Math.abs(this.land(p.x+a,p.z+b,p.y+.2)-p.y)>.06)return false
      out.copy(p)
      return true
   }
   // How far one can look from here in this direction. `lens` looks past what
   // is thin, and keeps a hand's breadth away from everything else. `all` is
   // for what one sees: pipes and rails count as well.
   ray(from:V,dir:V,far:number,pad:number,lens:boolean,all=false){
      const ox=from.x,on=-from.z,oy=from.y,dx=dir.x,dn=-dir.z,dy=dir.y,seen=this.seen
      let best=far
      const slab=(b:Body)=>{
         let a=0,z=best
         for(const [o,d,l,h] of [[ox,dx,b.x0-pad,b.x1+pad],[on,dn,b.n0-pad,b.n1+pad],[oy,dy,b.y0-pad,b.y1+pad]] as const){
            if(Math.abs(d)<1e-7){if(o<l||o>h)return;continue}
            let u=(l-o)/d,v=(h-o)/d
            if(u>v){const w=u;u=v;v=w}
            if(u>a)a=u
            if(v<z)z=v
            if(a>z)return
         }
         // Whoever starts inside of it has to get out first.
         if(a>0)best=Math.min(best,a)
      }
      seen.clear()
      const long=Math.hypot(dx,dn)*far,cuts=Math.max(1,Math.ceil(long/2.4))
      for(let i=0;i<=cuts;i++){
         const f=far*i/cuts,x=ox+dx*f,n=on+dn*f
         for(const b of this.boxes.at(x,n))if(!seen.has(b)){seen.add(b);if((all||(lens?b.stout||!b.soft&&!b.thin:!b.soft))&&this.there(b))slab(b)}
         for(const s of this.hills.at(x,n))if(!seen.has(s)){seen.add(s);if(!(lens&&s.way.thin)&&this.there(s.way))best=Math.min(best,this.pierce(s,ox,on,oy,dx,dn,dy,best,pad))}
         for(const o of this.walls.at(x,n))if(!seen.has(o)){seen.add(o);if(!(lens&&o.thin)&&this.there(o))best=Math.min(best,meets(o,ox,on,oy,dx,dn,dy,best,pad))}
         for(const o of this.posts.at(x,n))if(!seen.has(o)){seen.add(o);if((all||(lens?o.stout||!o.soft&&!o.thin:!o.soft))&&this.there(o))best=Math.min(best,round(o,ox,on,oy,dx,dn,dy,best,pad))}
      }
      for(const b of this.movers)if(!b.gone&&!(lens&&b.thin))slab(b)
      if(Math.abs(dy)>1e-6)for(const l of [this.rings,discs])for(const o of l){
         if(o.gone||o.thin||Math.abs(o.x-ox)>best+o.r1||Math.abs(o.n-on)>best+o.r1)continue
         if(o.top){best=dome(o,o.top,ox,on,oy,dx,dn,dy,best,pad);continue}
         for(const h of [o.y+pad,o.y-o.thick-pad]){
            const t=(h-oy)/dy
            if(t>0&&t<best&&this.over(o,ox+dx*t,on+dn*t,pad))best=t
         }
      }
      return best
   }
   private seen=new Set<object>()
   private way=new V()
   private spot=new V()
   // A sloping plank is a box in its own frame.
   private pierce(s:Slope,ox:number,on:number,oy:number,dx:number,dn:number,dy:number,far:number,pad:number){
      const w=s.way,a0=(ox-w.from.x)*s.dx+(on+w.from.z)*s.dn,b0=(ox-w.from.x)*s.dn-(on+w.from.z)*s.dx,da=dx*s.dx+dn*s.dn,db=dx*s.dn-dn*s.dx
      const h0=oy-w.from.y-s.rise*a0,dh=dy-s.rise*da
      let a=0,z=far
      for(const [o,d,l,h] of [[a0,da,-pad,s.long+pad],[b0,db,-w.half-pad,w.half+pad],[h0,dh,-w.thick-pad*1.2,pad*1.2]] as const){
         if(Math.abs(d)<1e-7){if(o<l||o>h)return far;continue}
         let u=(l-o)/d,v=(h-o)/d
         if(u>v){const q=u;u=v;v=q}
         a=Math.max(a,u);z=Math.min(z,v)
         if(a>z)return far
      }
      return a>0?a:far
   }
   skirt(lens:V,forward:V){
      const {x,y}=lens,n=-lens.z
      for(const o of this.posts.at(x,n))if(o.thin&&o.r<.36&&y<o.y1+.2&&y>o.y0-.2&&this.there(o))skirt(lens,forward,o.x,-o.n,o.r)
   }
   hides(lens:V,him:V){
      const {glance:o,line:d}=this
      for(const h of [.55,1]){
         o.copy(him).y+=h;const l=d.subVectors(lens,o).length();d.multiplyScalar(1/Math.max(1e-6,l))
         if(l<.9||this.ray(o,d,l-.1,0,false,true)>l-.12)return false
      }
      return true
   }
   private glance=new V()
   private line=new V()
   cameraDistance(origin:V,arm:V){
      const max=arm.length(),dir=this.dir.copy(arm).multiplyScalar(1/Math.max(1e-6,max))
      return Math.max(.09,this.ray(origin,dir,max,.17,true))
   }
   private dir=new V()
}
// Pillars, piers and the rim of the clock are entered in many small pieces.
// What is tall and as wide as a man, taken together, is no rail and no pipe.
function stoutOf(l:Drawn){
   const out=new Set<Drawn[number]>(),tall=l.filter(o=>isBox(o)?o[5]-o[4]>=3:o[4]-o[3]>=3&&o[2]>=.36),boxes=tall.filter(isBox).sort((a,b)=>a[0]-b[0]),root=boxes.map((_,i)=>i)
   for(const o of tall)if(!isBox(o))out.add(o)
   const find=(i:number):number=>{while(root[i]!==i)i=root[i]=root[root[i]];return i}
   for(let i=0;i<boxes.length;i++){
      const a=boxes[i]
      for(let j=i+1;j<boxes.length&&boxes[j][0]<=a[1]+.02;j++){
         const b=boxes[j]
         if(b[2]<=a[3]+.02&&a[2]<=b[3]+.02&&Math.min(a[5],b[5])-Math.max(a[4],b[4])>2)root[find(i)]=find(j)
      }
   }
   const size=new Map<number,number[]>()
   boxes.forEach((o,i)=>{const k=find(i),s=size.get(k);if(s){s[0]=Math.min(s[0],o[0]);s[1]=Math.max(s[1],o[1]);s[2]=Math.min(s[2],o[2]);s[3]=Math.max(s[3],o[3])}else size.set(k,[...o])})
   boxes.forEach((o,i)=>{const s=size.get(find(i))!;if(Math.max(s[1]-s[0],s[3]-s[2])>=.6)out.add(o)})
   return out
}
// The skin of a dome, for whoever is below it as for whoever is on it.
function dome(o:Turntable,top:(d:number)=>number,ox:number,on:number,oy:number,dx:number,dn:number,dy:number,far:number,pad:number){
   const over=(t:number)=>{const d=Math.hypot(ox+dx*t-o.x,on+dn*t-o.n);return d>o.r1?0:oy+dy*t-top(d)},from=over(0),room=from>0?pad:o.thick+pad
   if(Math.abs(from)<=room)return far
   const meets=(t:number)=>{const h=over(t);return h!==0&&(from>0?h<room:h>-room)}
   for(let t=0;t<far;){
      const next=Math.min(far,t+.3)
      if(meets(next)){let a=t,b=next;for(let i=0;i<6;i++){const m=(a+b)/2;if(meets(m))b=m;else a=m}return a}
      t=next
   }
   return far
}
function round(o:Post,ox:number,on:number,oy:number,dx:number,dn:number,dy:number,far:number,pad:number){
   const x=ox-o.x,n=on-o.n,r=o.r+pad,a=dx*dx+dn*dn,b=x*dx+n*dn,c=x*x+n*n-r*r
   if(c<0||a<1e-9)return far
   const q=b*b-a*c
   if(q<0)return far
   const t=(-b-Math.sqrt(q))/a,y=oy+dy*t
   return t>0&&t<far&&y>o.y0-pad&&y<o.y1+pad?t:far
}
export const inYard=(x:number,n:number)=>x>yard.x0&&x<yard.x1&&n>yard.n0&&n<yard.n1
