import * as T from 'three'
import type {Sfx} from '../../../src/audio/audio'
import {weathered,type Fresco} from '../art/fresco'
import {Draft} from '../art/mesh'
import {key,type Scene} from '../camera/scenes'
import {celPaint} from '../cast/paint'
import type {Mason} from '../environment/masonry'
import {V,noise} from '../math'
import type {Placed} from './directory'
import {DryVines} from './dryvines'
import type {Fires} from './fire'
import type {Part} from './parts'
import type {Site} from './site'

// Old walls with a picture on them, and dry vines before the picture. Whoever
// burns them off sees what is on it, and can look at it again whenever he likes.
export interface PaintedWall{
   /** Also the name of the place in front of it, and of the flag that says it is free. */
   id:string
   /** On the ground, under the middle of the wall. */
   at:V
   /** Which way it looks. */
   yaw:number
   picture():Fresco
   says:string
}
interface Host{t:number;readonly hero:{p:V};readonly journal:{flags:Set<string>};speak(text:string,time?:number,id?:string):void;cue(kind:Sfx,at:V):void
   readonly trail:{scene?:Scene;show(scene:Omit<Scene,'age'>,then?:()=>void):void;add<Q extends Part<never>>(part:Q):Q}}
const aspect=1.72,tall=2.35,low=.36,deep=.62
/** Where one stands to look at it. */
export const before=(at:V,yaw:number,d=2.1)=>at.clone().add(new V(Math.sin(yaw)*d,0,Math.cos(yaw)*d))
export class PaintedWalls<P extends Placed=Placed,F=never> implements Part<P>{
   private wait?:{o:PaintedWall;at:number}
   constructor(readonly r:Host,site:Site<P,F>,fires:Fires<P>,m:Mason,readonly walls:readonly PaintedWall[]){
      for(const o of walls){
         const face=new V(Math.sin(o.yaw),0,Math.cos(o.yaw)),side=new V(face.z,0,-face.x),on=(x:number,y:number,z:number)=>o.at.clone().addScaledVector(side,x).addScaledVector(face,z).add(new V(0,y,0)),half=tall*aspect/2
         m.wall(on(-half-.12,-.2,0),on(half+.12,-.2,0),tall+low+.62,deep,{course:.6,wide:1.25,ruin:.12})
         for(const e of [-1,1]){m.block(on(e*(half+.5),1.18,.06),new V(.40,1.5,.46),{yaw:o.yaw+m.r(-.02,.02),round:.1,cells:3});m.block(on(e*(half+.5),2.82,.06),new V(.52,.17,.58),{yaw:o.yaw,round:.07,cells:3,band:[.12,.88]})}
         m.block(on(0,.02,.52),new V(half+.1,.20,.24),{yaw:o.yaw,round:.07,cells:6});m.rubble(on(half+1.35,0,.2).x,o.at.y,on(half+1.35,0,.2).z,.55,3)
         // The picture: plaster on the stones, not quite flat any more.
         const b=new Draft(),c=new T.Color(1,1,1),nx=26,ny=15
         for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=i/nx,y=j/ny;b.point(on((x-.5)*2*half,low+y*tall,deep/2+.045+.022*(noise(x*7+o.at.x,y*4)-.5)),c,x,y,1,0,.5)}
         b.join(0,nx,ny)
         const map=typeof document==='undefined'?new T.DataTexture(new Uint8Array([220,200,160,255]),1,1):o.picture().texture(),paint=celPaint(site.u,weathered(aspect,.5),{fresco:{value:map}})
         paint.fragmentShader='uniform sampler2D fresco;\n'+paint.fragmentShader
         const plaster=b.mesh(paint,'Picture on the wall');plaster.userData.noShade=true;plaster.userData.noClip=true;site.show(plaster)
         r.trail.add(new DryVines<P,F>(fires,site,{id:o.id,at:on(0,.02,.78),wide:half+.10,high:tall+.52,deep:.20,yaw:o.yaw,strands:74,burnt:()=>{this.wait={o,at:r.t+2.1}}}) as never)
      }
   }
   get read(){return this.walls.filter(o=>this.r.journal.flags.has(o.id)).length}
   private look(o:PaintedWall){
      // Over his head: he stands before it, as anybody would who looks at a picture.
      const face=new V(Math.sin(o.yaw),0,Math.cos(o.yaw)),side=new V(face.z,0,-face.x),mid=o.at.clone().add(new V(0,low+tall/2,0)),{r}=this
      const eye=(x:number,d:number,y:number)=>mid.clone().addScaledVector(side,x).addScaledVector(face,d).add(new V(0,y,0)),look=(x:number)=>mid.clone().addScaledVector(side,x)
      r.speak(o.says,5.2)
      r.trail.show({id:o.id,span:6,glide:false,keys:[key(0,eye(-.55,3.9,1.15),look(-.5),44,true),key(6,eye(.45,3.5,1.10),look(.42),43)]})
   }
   prompt(o:P){return this.walls.some(w=>w.id===o.id)?this.r.journal.flags.has(o.id)?'Look':'':undefined}
   use(o:P){const w=this.walls.find(w=>w.id===o.id);if(!w)return false;if(this.r.journal.flags.has(w.id))this.look(w);return true}
   reset(){this.wait=undefined}
   step(){
      const {wait,r}=this
      if(wait&&r.t>wait.at&&!r.trail.scene){this.wait=undefined;r.cue('silverNote',r.hero.p);this.look(wait.o)}
   }
}
