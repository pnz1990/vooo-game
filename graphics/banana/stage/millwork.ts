import {V,TAU} from '../../src/math'
import type {Side} from './fittings'
import {Smith,at,brass,bronze,copper,cream,dark,iron,steel} from './smith'
import {chute,floorY,highDeck,hung,landingY,lowDeck,nook,perch,press,racks,slabs,vents} from './plan'
import {driven,driver,plate,slots,wallN} from './wheels'

// What stands still in the machine: the cage of the stamping line, the rig
// from which three floors hang, pipes and vents, the gutter, the gear board,
// and the first room of the cellar.
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1),yellow=0xc8892b,frame=0x3b6d66
export function millwork({iron:s,slab,brick:b,post:slim=s}:Side){
   // ------------------------------------------------------ the stamping line
   {
      const {x0,x1,n0,n1,roof,stamps,half,cell,door}=press,y=floorY,post=(x:number,n:number,w=.17)=>slim.lathe(x,n,[[w*1.7,y],[w*1.7,y+.10],[w*1.2,y+.20],[w*.86,y+.30],[w*.86,y+1.62],[w*1.25,y+1.66],[w*1.25,y+1.74],[w*.86,y+1.78],[w*.86,roof-.1],[w*1.5,roof+.16],[w*1.5,roof+.24],[w*.7,roof+.28],[w*1.0,roof+.40],[w*.7,roof+.54],[0,roof+.58]],frame,12,v=>v>roof+.2||Math.abs(v-y-1.7)<.06?brass:frame)
      const marks=[x0,...stamps.flatMap(x=>[x-half-.35,x+half+.35]),cell,x1]
      for(const n of [n0+.15,n1-.15]){
         for(const x of marks)post(x,n)
         for(const h of [y+.25,y+3.4,roof])slim.beam(at(x0,n,h),at(x1,n,h),.16,.24,0x6a5a48,{skip:'ew'})
         // Wire between the posts: one can look through, and not walk through.
         for(let i=1;i<marks.length;i++){
            const a=marks[i-1],e=marks[i],m=Math.max(2,Math.round((e-a)/.42))
            if(n<press.mid&&a>=cell)continue
            for(let k=1;k<m;k++){const x=a+(e-a)*k/m;slim.drum(at(x,n,y+.3),at(x,n,roof),.026,dark,{sides:4,caps:''})}
         }
      }
      // Beside the door of the last cell.
      for(const [a,e] of [[cell,door[0]],[door[1],x1]] as const){const m=Math.max(2,Math.round((e-a)/.42));for(let k=1;k<m;k++){const x=a+(e-a)*k/m;slim.drum(at(x,n0+.15,y+.3),at(x,n0+.15,roof),.026,dark,{sides:4,caps:''})}}
      for(const x of door)post(x,n0+.15,.2);for(let k=1;k<6;k++){const x=door[0]+(door[1]-door[0])*k/6;slim.drum(at(x,n0+.15,y+3.4),at(x,n0+.15,roof),.026,dark,{sides:4,caps:''})}
      for(let k=1;k<15;k++){const n=n0+(n1-n0)*k/15;slim.drum(at(x1,n,y+.3),at(x1,n,roof),.026,dark,{sides:4,caps:''})}
      for(const h of [y+.25,y+3.4,roof])slim.beam(at(x1,n0,h),at(x1,n1,h),.16,.24,0x6a5a48,{skip:'ew'})
      // Guides and a press frame over every stamp, and stripes on the floor.
      for(const x of stamps){
         // Cast, not nailed together: two turned columns on each side, and over them an arch with the drum hung in it.
         const spring=roof+3.05,rise=1.25,arc=(f:number)=>at(x,n0+.15+(n1-n0-.3)*f,spring+rise*Math.sin(f*Math.PI))
         for(const n of [n0+.15,n1-.15]){
            s.box(x-half-.4,x+half+.4,n-.24,n+.24,roof-.1,roof+.35,yellow)
            for(const u of [-.42,.42])s.lathe(x+u,n,[[.30,roof+.35],[.30,roof+.47],[.20,roof+.56],[.17,roof+.72],[.15,roof+1.7],[.20,roof+1.76],[.20,roof+1.88],[.15,roof+1.94],[.17,spring-.34],[.27,spring-.18],[.27,spring-.04]],frame,14,v=>Math.abs(v-roof-1.82)<.08||v>spring-.25?brass:frame)
            s.box(x-.80,x+.80,n-.34,n+.34,spring-.06,spring+.28,frame,{soft:.08})
         }
         for(const u of [-.42,.42])for(let i=0;i<14;i++){const p=arc(i/14),q=arc((i+1)/14);p.x+=u;q.x+=u;p.y+=.18;q.y+=.18;s.beam(p,q,.20,.62,frame,{skip:'az'})}
         for(let i=1;i<7;i++){const p=arc(i/7);p.y+=.18;s.drum(p.clone().setX(x-.44),p.clone().setX(x+.44),.09,brass,{sides:10})}
         s.drum(at(x-.62,press.mid,roof+3.8),at(x+.62,press.mid,roof+3.8),.62,0x8a8378,{sides:22});for(const u of [-.58,.58])s.drum(at(x+u-.05,press.mid,roof+3.8),at(x+u+.05,press.mid,roof+3.8),.70,brass,{sides:22})
         for(const n of [press.mid-1.35,press.mid+1.35])s.box(x-.5,x+.5,n-.28,n+.28,roof-.12,roof+.3,steel)
         for(const e of [-1,1])for(let i=0;i<7;i++){const n=press.mid-2.55+5.1*i/6;s.box(x+e*(half+.12)-.09,x+e*(half+.12)+.09,n-.24,n+.24,press.y+.004,press.y+.016,i%2?0x2f2826:0xd8a13a,{skip:'bnesw'})}
      }
      // Its mouth in the west, with a board over it: five stamps in a row.
      s.box(x0-.25,x0+.25,n0-.2,n1+.2,roof-.9,roof+.5,yellow);for(let i=0;i<9;i++)s.solid(at(x0-.27,n0+.5+i*.7,roof-.2),new V(0,.8,.6),new V(0,-.6,.8),X,.62,.13,.02,dark)
      b.box(cell-.1,x1+.2,n1-.5,n1-.31,y,y+1.2,0x7a4a3a);s.box(x1-1.2,x1-.35,n1-1.2,n1-.4,press.y,press.y+.9,0x4f6f68)
   }
   // ------------------------------------------------ the floors on their rig
   {
      const top=26.8,n0=-13.5,n1=-.5,a=racks[0],e=racks[3]
      for(const n of [n0,n1]){s.truss(at(a-.4,n,top),at(e+.4,n,top),1.1,22,.2,yellow);}
      for(const x of racks){s.beam(at(x,n0,top+1.1),at(x,n1,top+1.1),.26,.34,iron);s.box(x-.42,x+.42,n0-.42,n0+.42,floorY,floorY+.5,steel);if(x===a||x===e)s.box(x-.42,x+.42,n1-.42,n1+.42,floorY,floorY+.5,steel)}
      // Teeth all the way up, so that no floor hangs askew.
      for(const [x,n] of [...racks.map(x=>[x,n0] as const),[a,n1] as const,[e,n1] as const])for(let y=floorY+.8;y<top-.4;y+=.46)s.box(x-.10,x+.10,n+(n===n0?.24:-.36),n+(n===n0?.36:-.24),y,y+.2,0x8a8378)
      for(const x of [a+4.4,(racks[1]+racks[2])/2,e-4.4])s.beam(at(x,-7,top+1.6),at(x,-7,43),.05,.05,dark,{skip:'ew'})
      for(const x of [a,e])for(const n of [n0,n1])s.beam(at(x,n,top+1.1),at(x,n,42.6),.12,.12,dark,{skip:'ew'})
      // A yellow line round the place where they come down.
      for(const q of slabs)for(const [x0,x1,n0,n1] of [[q.x0-.12,q.x1+.12,q.n1+.1,q.n1+.28],[q.x0-.12,q.x1+.12,q.n0-.28,q.n0-.1]] as const)slab.box(x0,x1,n0,n1,floorY+.003,floorY+.012,0xc8932f,{skip:'bnesw'})
      // Down in the hole: planks, a rung or two.
      for(const y of [nook.y+.7,nook.y+1.35])s.box(nook.x0+1,nook.x0+1.9,nook.n1-.12,nook.n1,y,y+.07,steel)
   }
   // --------------------------------------------- decks, rods, pipes, vents
   const rod=(x:number,n:number,y:number)=>s.drum(at(x,n,y),at(x,n,43.2),.045,dark,{sides:5,caps:''})
   for(const d of [perch,highDeck])for(const x of [d.x0+.1,d.x1-.1])for(const n of [d.n0+.1,d.n1-.1])rod(x,n,d.y)
   for(const x of [lowDeck.x0+.4,lowDeck.x1-.4])for(const n of [-4.8,5])s.beam(at(x,n,lowDeck.y-2.6),at(x+(x<78?1.7:-1.7),n,lowDeck.y-.4),.12,.16,iron)
   for(const v of vents){
      // An iron collar with a grate in it.
      s.lathe(v.x,v.n,[[1.75,v.y],[1.75,v.y+.10],[1.6,v.y+.18],[1.42,v.y+.18],[1.42,v.y+.03]],0x8a5a3a,24)
      for(let i=-3;i<=3;i++){const l=Math.sqrt(Math.max(.1,1.4*1.4-(i*.4)**2));s.beam(at(v.x-l,v.n+i*.4,v.y+.09),at(v.x+l,v.n+i*.4,v.y+.09),.07,.07,dark)}
      for(let i=0;i<8;i++){const g=(i+.5)/8*TAU;s.drum(at(v.x+Math.cos(g)*1.62,v.n+Math.sin(g)*1.62,v.y+.16),at(v.x+Math.cos(g)*1.62,v.n+Math.sin(g)*1.62,v.y+.24),.07,brass,{sides:6})}
   }
   // From the boiler to one vent, and up along the deck to the other.
   s.pipe([at(74.9,5.2,13.2),at(74.9,8.9,13.2),at(76.4,8.9,13.2),at(76.9,8.9,12.2)],.34,copper,{turn:.8});s.pipe([at(74.9,8.9,13.2),at(74.9,10.8,13.2),at(81.3,10.8,13.2),at(81.3,10.8,12.3)],.12,copper,{turn:.3,every:2})
   s.pipe([at(75.2,3.2,19.4),at(75.6,3.2,20.4),at(78.5,3.2,20.4),at(78.5,-3.3,20.4),at(78.5,-3.3,21.2)],.34,copper,{turn:.8});s.pipe([at(78.5,3.2,20.4),at(79.9,3.2,20.4),at(79.9,4.6,20.4),at(79.9,4.6,21.4)],.12,copper,{turn:.3,every:2})
   // ------------------------------------------------------------- the gutter
   {
      const seg=8
      for(let i=1;i<chute.length;i++){
         const a=chute[i-1],e=chute[i],d=e.clone().sub(a),flat=new V(d.x,0,d.z).normalize(),side=new V(-flat.z,0,flat.x),dir=d.clone().normalize(),high=new V().crossVectors(side,dir)
         if(high.y<0)high.negate()
         // Half a pipe, open to the sky.
         for(let k=0;k<seg;k++){
            const g=(k+.5)/seg*Math.PI,r=1.02,c=side.clone().multiplyScalar(Math.cos(g)*r).addScaledVector(high,r*.62-Math.sin(g)*r*.66),t=side.clone().multiplyScalar(-Math.sin(g)).addScaledVector(high,-Math.cos(g)*.66).normalize(),nor=new V().crossVectors(dir,t).normalize()
            s.solid(a.clone().add(e).multiplyScalar(.5).add(c),dir,nor,t,d.length()/2+.06,.035,.215,k===3||k===4?0x8f8a80:0x776a5c)
         }
         for(const m of [-1,1])s.beam(a.clone().addScaledVector(side,m*1.04).addScaledVector(high,.66),e.clone().addScaledVector(side,m*1.04).addScaledVector(high,.66),.12,.12,yellow)
         // Legs that hang it from the roof.
         if(i<chute.length)for(const m of [-1.1,1.1]){const f=e.clone().addScaledVector(side,m);if(i<3)s.drum(f.clone().setY(f.y+.6),f.clone().setY(43.2),.04,dark,{sides:5,caps:''})}
      }
      const w=hung[hung.length-1];s.beam(at(w.x+.05,-w.z-1.3,34.1),at(w.x+.05,-w.z+1.3,34.1),.14,.2,yellow)
   }
   // --------------------------------------------------------- the gear board
   {
      const n=wallN-.42,x0=31.9,x1=45.5,y0=landingY+.5,y1=landingY+5.0,front=(x:number,y:number,out=0)=>at(x,n+.12+out,y)
      s.box(37.95,x1,n-.1,n+.1,y0+.1,y1,0x41524e,{skip:'n'});s.box(x0,37.85,n-.1,n+.1,y0+.1,y0+2.6,0x41524e)
      for(const [a,e,c,d] of [[37.8,x1+.1,y1-.05,y1+.17],[37.8,x1+.1,y0-.05,y0+.17],[x0-.1,37.8,y0+2.5,y0+2.72],[x0-.1,37.8,y0-.05,y0+.17]] as const)s.box(a,e,n-.16,n+.2,c,d,bronze)
      for(const [x,h] of [[37.85,y1],[x1,y1],[x0,y0+2.6]] as const)s.box(x-.12,x+.12,n-.16,n+.2,landingY,h,bronze)
      // Pegs: a brass pin in an iron cup, and round each a ring of chalk.
      for(const o of slots){
         s.drum(front(o.x,o.y),front(o.x,o.y,.10),.16,dark,{sides:16});s.drum(front(o.x,o.y),front(o.x,o.y,.34),.062,brass,{sides:12})
         if(!o.rack)for(let i=0;i<14;i++){const g=i/14*TAU;s.solid(front(o.x+Math.cos(g)*.30,o.y+Math.sin(g)*.30,.012),new V(-Math.sin(g),Math.cos(g),0),new V(Math.cos(g),Math.sin(g),0),Z,.045,.012,.004,cream)}
      }
      for(const o of [driver,driven])s.drum(front(o.x,o.y,-.3),front(o.x,o.y,.30),.10,dark,{sides:12})
      // From the great belt to the first wheel, and from the last to the lift.
      s.drum(at(35,-22.4,driver.y+.7),at(35,n+.5,driver.y+.7),.09,dark,{sides:8});s.box(34.7,35.3,n-.05,n+.6,driver.y+.35,driver.y+1.05,0x8a8378)
      s.pipe([front(driven.x,driven.y+1.5,.1),front(driven.x,driven.y+3.4,.1),at(47.2,n+.22,driven.y+3.4)],.13,bronze,{turn:.5,every:3});s.box(driven.x-.34,driven.x+.34,n,n+.4,driven.y+1.02,driven.y+1.6,bronze)
      // A rail in front of it with a little hoist: that is what holds a wheel
      // while he makes up his mind.
      s.girder(at(x0-.5,n+.92,y1+.62),at(x1+.5,n+.92,y1+.62),.16,.26,yellow);for(const x of [x0-.1,37.85,x1])s.beam(at(x,n-.3,y1+.62),at(x,n+1,y1+.62),.10,.14,iron)
      // A plate that says what it is for. The arrow on it turns (render/mill.ts).
      s.box(plate.x-.35,plate.x+.35,plate.n-.05,plate.n-.01,plate.y-.45,plate.y+.45,cream)
   }
}
void Y;void Smith
