import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {key} from '../../src/camera/scenes'
import {container} from '../../src/environment/treasure'
import {finishAt} from '../../src/gameplay/guardian'
import type {Mover} from '../../src/gameplay/matter'
import type {Cut} from '../../src/gameplay/blade'
import type {Mark,Part} from '../../src/gameplay/parts'
import {V,TAU,clamp,damp,mix,smooth} from '../../src/math'
import {material} from '../../src/render/surface'
import {Floofalot} from '../../src/cast/keepers/floofalot'
import {high,phrases} from '../game/knight'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import type {Isle} from '../stage/island'
import {hub,stage} from '../stage/land'

// The round thing in the lake. It comes up when all three play and somebody plays the Lullaby to them, and it turns. Who
// has stood on it, and what it is, one sees at the very end.
export const steps=[{x:1.4,n:-16.4,r:1.25},{x:2.7,n:-13.7,r:1.25},{x:1.8,n:-11.0,r:1.2}] as const
const lullaby=[65,72,71,69,67,69,65],beats=[1,2,1,2,1,2,3]
export class Stage implements Part<Place>{
   readonly disc:Mover
   readonly stones:Mover[]
   /** How far the sky stands open. */
   open=0
   private readonly body:Floofalot
   private readonly prize:ReturnType<typeof container>
   private turn=0
   private sung=0
   private since=-9
   constructor(readonly r:Run,isle:Isle){
      const {site}=isle,{u}=site,d=new Draft(),p=new V(),c=new T.Color(),cream=new T.Color(0xb9a298),pink=new T.Color(0xbd6f8d),gold=new T.Color(0xb98638),side=new T.Color(0xc9849f),root=new T.Group();root.name='The round thing in the lake'
      const R=stage.r,rings=[[0,0],[2,0],[4,0],[6,0],[7.6,0],[8.5,.0],[8.62,.06],[R-.12,.07],[R,-.03],[R,-.34],[R-.35,-.52],[R-.5,-1.1],[R-1.6,-1.5],[3,-1.9]] as const,many=132
      for(let i=0;i<=many;i++)for(let j=0;j<rings.length;j++){const [q,y]=rings[j],a=i%many/many*TAU;c.copy(j>5&&j<10?gold:j>9?side:cream);d.point(p.set(Math.sin(a)*q,y,Math.cos(a)*q),c,i/many,q,j>9?.6:1,j>5?1:0,y)}
      const row=rings.length;for(let i=0;i<many;i++)for(let j=0;j<row-1;j++)d.quad(i*row+j,i*row+j+1,(i+1)*row+j+1,(i+1)*row+j)
      const top=material(u,/*glsl*/`
         vec4 g_=texture(randomField,P0.xz*.09),h_=texture(randomField,P0.xz*.61);float r_=length(P0.xz),a_=atan(P0.x,P0.z)/6.2831853;
         // Wound up out of two colours, like everything one may lick, and worn pale where somebody has turned on one spot.
         float w_=fract(a_*6.+r_*.23),band_=smoothstep(.0,.03,w_)*smoothstep(.5,.47,w_)*(1.-A.y);
         base=mix(C,dye(vec3(.62,.39,.50)),band_)*(.62+.44*g_.r+.24*h_.g)*(1.-.22*smoothstep(.55,.72,texture(randomField,P0.xz*.23+.4).b));
         float ring_=smoothstep(.16,.08,abs(r_-7.55))+smoothstep(.09,.04,abs(r_-7.05));base=mix(base,dye(vec3(.56,.42,.72)),ring_*(1.-A.y)*.8);
         base=mix(base,dye(vec3(.72,.63,.60)),smoothstep(2.1,.3,r_+.6*(g_.b-.5))*.6);
         n=normalize(n+(h_.gbr-.5)*.16*detail);ao=A.x;rough=.9;rim=.2;`,{},T.DoubleSide)
      top.vertexShader=top.vertexShader.replace('void main(){','varying vec3 P0;\nvoid main(){').replace('C=color;','C=color;P0=position;');top.fragmentShader='varying vec3 P0;\n'+top.fragmentShader
      root.add(d.mesh(top,'The stage'));root.position.set(stage.x,-2.7,-stage.n);this.disc=site.mover(root)
      const sugar=material(u,'vec4 g_=texture(randomField,P.xz*.8);base=C*(.78+.36*g_.r);ao=A.x;rough=.9;rim=.24;thin=.1;',{},T.DoubleSide)
      this.stones=steps.map(({x,n,r},k)=>{const g=new T.Group(),q=new Draft();for(let i=0;i<=48;i++)for(const [o,y,s] of [[0,0,0],[.55,.02,0],[.86,.0,.2],[1,-.10,1],[.96,-.34,1],[.5,-.6,1]]){const a=i%48/48*TAU,w=1+.05*Math.sin(a*3+k);c.copy(cream).lerp(pink,s);q.point(p.set(Math.sin(a)*r*o*w,y,Math.cos(a)*r*o*w),c,i/48,o,1-.3*s,0,0)}for(let i=0;i<48;i++)for(let j=0;j<5;j++)q.quad(i*6+j,i*6+j+1,(i+1)*6+j+1,(i+1)*6+j)
         g.add(q.mesh(sugar,'Sugar stone'));g.name='Stone to the stage '+(k+1);g.position.set(x,-3,-n);return site.mover(g)})
      this.body=new Floofalot(u);site.show(this.body.root,true);for(const o of this.body.extras)site.show(o,true)
      this.prize=container(u,r as never);site.show(this.prize.root,true);this.prize.root.visible=false
      this.reset()
   }
   private has(id:string){return this.r.journal.flags.has(id)}
   get busy(){return false}
   reset(){this.open=this.has('home')?1:0;this.sung=0;this.since=-9;if(this.r.jan)this.r.jan.dancing=this.has('home')}
   /** The Lullaby has been played to all three. */
   rise(){
      const {r}=this,m=(x:number,y:number,n:number)=>new V(x,y,-n);r.jan.rouse()
      r.trail.show({id:'rise',span:9.6,glide:true,cut:true,keys:[key(0,m(15,5.6,-17.5),m(stage.x,.6,stage.n),52,true),key(4.4,m(13,4.2,-15.4),m(stage.x,1.0,stage.n),48),key(6.2,m(5.6,2.3,-10.4),m(stage.x,1.7,stage.n),44),key(9.6,m(4.4,2.2,-8.6),m(stage.x,1.8,stage.n),40)],
         shake:a=>a>1.8&&a<6?.028*smooth(1.8,2.6,a)*smooth(6,5,a):0,says:[{t:.8,time:4,text:'The three rings meet. Something is coming up!'},{t:5.8,time:3.6,text:'Somebody is standing on it. And he looks tired. And cross.'}]})
   }
   /** Everything plays, and the sky opens. */
   private finale(){
      const {r}=this,h=r.hero,m=(x:number,y:number,n:number)=>new V(x,y,-n);this.since=r.t;this.sung=0;r.jan.dancing=true;r.jan.p.set(stage.x,high,-stage.n)
      h.set(m(stage.x+1.2,high+.03,-5.6),Math.PI)
      r.trail.show({id:'finale',span:23,glide:false,keys:[
         key(0,m(stage.x+3.4,2.4,-10.6),m(stage.x,1.7,0),46,true),key(5.4,m(stage.x+6.2,2.6,-8.2),m(stage.x-.4,1.9,0),44),
         key(5.42,m(-5.6,13.6,35.5),m(4,3,-4),60,true),key(12.4,m(-5.6,12.6,38.5),m(6,19,-16),66),
         key(12.42,m(47,6.4,1.4),m(62,3.8,5),52,true),key(16.4,m(48.6,5.8,2.0),m(62,3.9,5),47),
         key(16.42,m(stage.x-5.4,2.5,8.6),m(stage.x+.6,2.0,0),48,true),key(23,m(stage.x-7.0,2.0,12.4),m(stage.x+3,9.0,-8),60)],
         says:[{t:1.0,time:4.2,text:'The hill plays, the Steps play, the Coil turns. And he turns with them!'},{t:6.6,time:5,text:'The whole cave is a music box. And somebody has opened the lid!'},{t:13,time:3,text:'Psst. They are asleep. All of them.'},{t:17.4,time:4.6,text:'So he was never the guard. He is the dancer!'}]},
         ()=>{this.open=1;const b=r.book.get('hubLight').at;finishAt(r,'hubLight',b)})
   }
   before(dt:number){
      const {r,disc,stones}=this,k=r.jan,up=k.up
      this.turn+=dt*(up<1?0:k.battling?.11:k.dancing?.42:.07)*(r.trail.scene?.id==='finale'?1.6:1);disc.root.position.y=k.top;disc.root.rotation.y=this.turn
      stones.forEach((s,i)=>{const f=smooth(i*.22,.45+i*.22,up);s.root.position.y=mix(-2.6,.40+.02*Math.sin(r.t*1.3+i),f)})
   }
   step(dt:number){
      const {r}=this,k=r.jan,scene=r.trail.scene
      if(k.dancing){k.yaw+=dt*2.9;k.stride+=dt*3}
      if(this.has('container')&&!this.has('home')&&!scene&&this.since<0&&k.picked>=0&&r.t-k.picked>3.4&&r.hero.grounded&&!r.spill){this.finale()}
      if(scene?.id==='finale'){
         this.open=damp(this.open,smooth(5.6,11.6,scene.age),6,dt)
         let due=.4;for(let i=0;i<21;i++){if(i===this.sung&&scene.age>=due){r.cue('silverNote',r.hero.p,lullaby[i%7]+(i>=14?12:0));this.sung++}due+=beats[i%7]*.62}
      }else if(this.has('home'))this.open=1
   }
   marks(list:Mark[]){this.r.jan.marks(list)}
   cuts(list:Cut[]){this.r.jan.cuts(list)}
   draw(t:number,_dt:number,eye:V){this.body.render(this.r.jan,t,this.r.weather.fall);this.prize.change(t,eye);void clamp;void phrases;void hub}
}
