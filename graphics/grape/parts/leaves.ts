import {Color} from 'three'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {key} from '../../src/camera/scenes'
import {celPaint} from '../../src/cast/paint'
import {lightStrings} from '../../src/environment/lightstring'
import {plate} from '../../src/environment/plate'
import {round,shelfFungus,treeDeck} from '../../src/environment/treehouse'
import {Caps} from '../../src/gameplay/caps'
import {DryVines} from '../../src/gameplay/dryvines'
import type {Bowl,Fires} from '../../src/gameplay/fire'
import {RolledBridge} from '../../src/gameplay/unroll'
import {SwingingVine} from '../../src/gameplay/vine'
import {V,TAU} from '../../src/math'
import {fireBowl,rim} from '../../src/render/flames'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import {bronzeOf,frondOf,giantBarkOf,woodOf} from '../../src/render/wildwood'
import {decks,fromC,onDeck,shelfA,swing,toA,toB,toC,toLake} from '../stage/hearths'
import type {Isle} from '../stage/island'
import {ground} from '../stage/land'
import type {Gate} from './gate'

// The Flame of Leaves. Up into the big trees by two mushrooms, with fire in
// hand. Across the gap one goes by vine, and that takes both hands: so the fire
// has to go first, by sling. On the other side it burns the knot that holds a
// bridge, and over there it lights what has been dark for longest.
export function treetops(r:Run,isle:Isle,fires:Fires<Place>,gate:Gate){
   const {site}=isle,{u}=site,{a,b,c}=decks,has=(id:string)=>r.journal.flags.has(id),wood=woodOf(u),bark=giantBarkOf(u),leaf=frondOf(u)
   const bronze=new Draft(),beams=new Draft(),fungus=new Draft(),post:V[][]=[]
   r.trail.add(new Caps(r))
   // ---- the decks
   for(const [i,[o,hole,gaps]] of ([[a,[shelfA.a-.62,shelfA.a+.62],[[toB-.32,toB+.32]]],[b,undefined,[[toA-.34,toA+.34],[toC-.29,toC+.29]]],[c,undefined,[[fromC-.32,fromC+.32],[toLake-.30,toLake+.30]]]] as [typeof a,[number,number]|undefined,[number,number][]][]).entries()){
      const boards=new Draft(),at=new V(o.x,o.y,-o.n)
      post.push(treeDeck(boards,beams,{at,inner:1.0,outer:o.outer,hole,gaps,trunk:1.42,seed:i+3}))
      const m=boards.mesh(wood,'Deck '+i),feet=plate(1.0,o.outer+.04,hole?{arc:[hole[1],hole[0]+TAU]}:{});m.position.copy(at);feet.position.copy(at);site.show(m);site.set(feet)
   }
   {const {a:e,d,y,size}=shelfA,mid=new V(a.x+Math.cos(e)*d,y,-a.n-Math.sin(e)*d);shelfFungus(fungus,mid,size,{seed:4});
      // More of them further round, only to look at.
      for(const [o,e2,h,s] of [[a,-1.35,3.6,.8],[a,-2.9,4.5,.95],[a,-2.55,3.0,.6],[b,2.3,4.4,.9],[b,3.1,6.1,.7],[c,-2.4,5.2,.9],[c,-1.9,7.0,.7]] as const)shelfFungus(fungus,round(new V(o.x,h,-o.n),e2,1.75+s*.35),s,{seed:s*9,thick:.3})}
   site.set(fungus.mesh(celPaint(u,'vec4 g_=texture(randomField,patchUV*vec2(.6,1.3));base*=.82+.34*g_.g;rim=.26;ao=A.x;'),'Shelves of fungus'))
   // ---- the vine, and the bough it hangs from: two trees have grown together
   const ink=new Color(0x6d5560),s=swing.at
   sweep(beams,[ring(new V(a.x+.2,13.6,-a.n),.62),ring(new V(63.0,16.9,-40.6),.46),ring(new V(s.x,s.y+.22,s.z),.37),ring(new V(72.0,17.4,-35.6),.45),ring(new V(b.x-.2,14.4,-b.n),.62)],ink,{sides:11,divisions:30,length:1,ribs:(q,v)=>1+.08*Math.sin(3*q+v*6)})
   sweep(beams,[ring(new V(s.x-.24,s.y+.02,s.z-.1),.10),ring(new V(s.x,s.y+.62,s.z),.13),ring(new V(s.x+.24,s.y+.02,s.z+.1),.10)],new Color(0x7f7b48),{sides:7,divisions:9})
   const vine=r.trail.add(new SwingingVine(r,site,swing,bark,leaf,{taken:()=>{
      if(r.trail.ember>0)fires.quench('Both hands for the vine! The flame is out.')
   }}))
   // ---- fire
   const knot=onDeck(c,fromC,c.outer-.1,0),heart=onDeck(c,2.62,2.55,0)
   const nest=r.trail.add(new DryVines(fires,site,{id:'leafKnot',at:heart,wide:1.36,high:2.1,strands:58}))
   const bowls:Bowl[]=[
      {id:'groveFire',at:new V(61.2,ground(61.2,34.4)+.98+rim,-34.4),source:true},
      {id:'leafA',at:onDeck(a,toB-.62,2.8,.02+rim),reach:1.55},
      {id:'leafB',at:onDeck(b,toC-.62,2.8,.02+rim),reach:1.55},
      {id:'flameLeaves',at:heart.clone().setY(c.y+.62+rim*1.35),size:1.35,reach:2,shut:()=>!nest.gone,lit:()=>gate.show(3,[
         key(0,new V(c.x-9.5,c.y+4.2,-c.n+3.5),heart.clone().setY(c.y+1),50,true),key(2.1,new V(c.x-8.2,c.y+3.0,-c.n+4.6),heart.clone().setY(c.y+1.3),44)])}
   ]
   fires.add({bowls})
   fireBowl(bronze,bowls[0].at.clone().setY(bowls[0].at.y-rim-.04),1);for(const o of [bowls[1],bowls[2]])fireBowl(bronze,o.at.clone().setY(o.at.y-rim-.04),1)
   gate.stand(3,heart,.92,0,.62);fireBowl(bronze,heart.clone().setY(c.y+.57),1.35)
   // A stump to put the first bowl on.
   {const p=bowls[0].at,y=p.y-rim-.98;sweep(beams,[ring(new V(p.x,y-.2,p.z),.62),ring(new V(p.x,y+.2,p.z),.44),ring(new V(p.x,y+.72,p.z),.40),ring(new V(p.x,y+.94,p.z),.47)],ink,{sides:14,divisions:10,length:1,ribs:q=>1+.06*Math.sin(5*q)})}
   // ---- what is dry, and the bridge behind it
   r.trail.add(new DryVines(fires,site,{id:'leafTie',at:knot.clone().setY(c.y-.02),wide:1.12,high:1.86,deep:.96,yaw:fromC+Math.PI/2,soft:true,strands:40,burnt:()=>r.speak('It has let go! There comes the bridge.',3.4)}))
   r.trail.add(new RolledBridge(r,site,{from:onDeck(c,fromC,c.outer-.02),to:onDeck(b,toC,b.outer-.02),sag:.85,wide:.95,when:()=>has('leafTie')},wood,wood))
   // ---- lamps along the railings
   const lines:[V,V,number?][]=[];for(const p of post)for(let i=0;i+2<p.length;i+=2)if(p[i].distanceTo(p[i+2])<3.4)lines.push([p[i].clone(),p[i+2].clone(),.24])
   site.show(lightStrings(u,lines))
   site.set(beams.mesh(bark,'Timber in the trees'));site.set(bronze.mesh(bronzeOf(u),'Fire bowls'))
   return vine
}
