import * as T from 'three'
import {Draft} from '../art/mesh'
import {loft} from '../art/loft'
import {ring,sweep} from '../art/sweep'
import {celPaint} from '../cast/paint'
import {hollowLog} from '../environment/logs'
import {crown,veil} from '../environment/spout'
import {V,clamp,mix,smooth} from '../math'
import type {Fields} from '../render/field'
import type {Sfx} from '../../../src/audio/audio'
import type {Placed} from './directory'
import type {Wet} from './fire'
import type {Mark,Part} from './parts'

// A hollow log over a doorway, with a hole in its belly: water stands in the
// door like a curtain. A pebble against the paddle rolls the log over, the hole
// looks up, and for a while it is dry. Then the log rolls back.
export interface GutterPlan{
   id:string
   from:V;to:V;radius:number
   /** The hole, as shares of its length. */
   slot:readonly [number,number]
   /** Where on the log the paddle stands, and to which side it looks. */
   paddle:number;face:1|-1
   /** From the log down to the ground. */
   high:number
   seconds:number
}
export class RollingGutter<P extends Placed=Placed> implements Part<P>{
   readonly node=new T.Group()
   readonly log=new T.Group()
   readonly paddle=new V()
   /** How far it is rolled over, and for how long it stays so. */
   turn=0;left=0
   private readonly sheet
   private readonly foam:T.Mesh
   private readonly middle:V
   private readonly half:number
   private edge={top:-.4,foot:99}
   private ticked=0
   constructor(readonly r:{t:number;readonly hero:{p:V};cue(kind:Sfx,at:V,tone?:number):void},u:Fields,readonly o:GutterPlan,wood:T.Material){
      const {from,to,radius,slot,paddle,high}=o,way=new V().subVectors(to,from),long=way.length(),b=new Draft(),d=new Draft()
      this.node.name='Rolling log';this.node.position.copy(from);this.node.quaternion.setFromUnitVectors(new V(1,0,0),way.normalize())
      hollowLog(b,new V(),new V(long,0,0),{radius,slot:[slot[0],slot[1],.62],seed:4})
      // The paddle stands up from it on a forked arm, painted so that one sees it.
      const x=paddle*long,up=radius+.92
      const arm=new Draft();for(const e of [-1,1])sweep(arm,[ring(new V(x+e*.13,radius*.8,0),.075),ring(new V(x+e*.20,radius+.42,0),.055),ring(new V(x+e*.12,up-.1,0),.045)],new T.Color(0x8a6c58),{sides:7,divisions:6,length:1})
      for(const [w,y,ink] of [[.52,0,0x8d5a3a],[.45,.035,0xf0e2c2],[.31,.055,0xb0447a],[.17,.075,0xffcf6a]] as const)
         for(const s of [-1,1])loft(d,[[0,0,0],[0,w,w],[.05+y*.5,w*.98,w*.98],[.06+y,w*.9,w*.9],[.065+y,0,0]],ink,{origin:new V(x,up,0),rotation:new T.Quaternion().setFromAxisAngle(new V(1,0,0),s*Math.PI/2),segments:30,steps:1})
      // It leans towards whoever comes, so that one sees it from below.
      const lever=new T.Group();lever.rotation.x=o.face*.95
      lever.add(arm.mesh(wood,'Arm'),d.mesh(celPaint(u,'float g_=texture(randomField,P.xy*1.4).g;base*=.86+.28*g_;rim=.3;'),'Paddle'))
      this.log.add(b.mesh(wood,'Hollow log'),lever);this.node.add(this.log)
      this.middle=new V((slot[0]+slot[1])/2*long,-radius*.72,0);this.half=(slot[1]-slot[0])/2*long
      this.sheet=veil(u,high,this.half*2,.10);this.sheet.mesh.position.copy(this.middle)
      this.foam=crown(u,.6);this.foam.position.copy(this.middle).y-=high-.03;this.foam.scale.set(this.half/.62,.8,.62)
      this.node.add(this.sheet.mesh,this.foam)
      this.node.updateWorldMatrix(true,true)
      this.local=new V(x,up,0).applyEuler(lever.rotation)
      this.draw()
   }
   private readonly local:V
   get dry(){return this.edge.top>this.o.high-.5}
   readonly wet=(p:V):Wet=>{
      const q=this.node.worldToLocal(spot.copy(p)),{high}=this.o,y=this.middle.y-q.y
      // Through it, he has to go close by.
      return Math.abs(q.x-this.middle.x)<this.half+.25&&Math.abs(q.z)<.42&&this.edge.top<y-.5&&this.edge.foot>y-1.5&&y<high+.8?2:0
   }
   roll(){
      const at=this.paddle
      if(!this.left)this.r.cue('grind',at)
      this.r.cue('thud',at);this.left=this.o.seconds;this.ticked=0
   }
   marks(list:Mark[]){list.push({id:this.o.id,at:this.paddle,bell:this,high:true,hit:()=>this.roll()})}
   reset(){this.left=0;this.turn=0;this.edge={top:-.4,foot:99}}
   step(dt:number){
      const {r,o,edge}=this,was=this.left
      this.left=Math.max(0,was-dt)
      if(this.left>0&&this.left<3&&this.left<3-this.ticked*.5){this.ticked++;r.cue('tick',this.paddle)}
      if(was&&!this.left)r.cue('grind',this.paddle)
      this.turn=clamp(this.turn+(this.left>0?dt/.42:-dt/.7))
      if(this.turn>.42)edge.top+=9.5*dt
      else if(edge.top>0){edge.top=-.4;edge.foot=0}
      if(edge.foot<o.high+1){edge.foot+=7.5*dt;if(edge.foot>=o.high&&edge.foot-7.5*dt<o.high)r.cue('splash',spot.copy(this.middle).setY(this.middle.y-o.high).applyMatrix4(this.node.matrixWorld))}
      edge.top=Math.min(edge.top,o.high+2)
   }
   draw(){
      const {o,edge,left}=this,f=this.turn,k=left>0?smooth(0,1,f)*(1+.10*Math.sin(f*Math.PI)):smooth(0,1,f),tremble=left>0&&left<1.6?Math.sin(this.r.t*41)*.03:0
      this.log.rotation.x=-o.face*(mix(0,2.15,k)+tremble)
      this.log.updateWorldMatrix(true,false);this.log.localToWorld(this.paddle.copy(this.local))
      this.sheet.mesh.visible=edge.top<o.high;this.sheet.span.set(edge.top<0?-9:edge.top,edge.foot>o.high?99:edge.foot)
      this.foam.visible=edge.foot>=o.high&&edge.top<o.high
   }
}
const spot=new V()
