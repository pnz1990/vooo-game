import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {key} from '../../src/camera/scenes'
import type {Mark,Part} from '../../src/gameplay/parts'
import {V,TAU,damp,smooth} from '../../src/math'
import {material} from '../../src/render/surface'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import type {Isle} from '../stage/island'
import {lidAt,plough} from '../stage/lid'

// Below the seven biggest stars of the painted sky hangs one more each, on a long thread, as over a cradle. They wait for
// the moon. When it goes by they ring and shine for a while, and all seven at once have not shone for a hundred years.
export const lasts=26,heights=[6.4,7.2,8.0,7.0,6.0,6.6,7.4]
const notes=[65,72,71,69,67,69,77]
export const stars=plough.map(([x,n],i)=>new V(x,heights[i],-n))
export class Mobile implements Part<Place>{
   readonly left:number[]=stars.map(()=>0)
   private readonly pivots:T.Group[]
   private readonly swing=stars.map(()=>0)
   private told=0
   constructor(readonly r:Run,isle:Isle){
      const {site}=isle,{u}=site,d=new Draft(),brass=new T.Color(0xc9953c),c=new T.Color(),many=10
      // A star with a soft ridge along each of its rays.
      const rays=(i:number)=>i%2?.27:.60,first=d.count,rows=6
      for(const s of [1,-1])for(let j=0;j<=rows;j++)for(let i=0;i<=many*6;i++){const a=i/(many*6)*TAU,k=i/6,f=k-Math.floor(k),o=Math.floor(k)%many,q=(rays(o)*(1-f)+rays((o+1)%many)*f)*j/rows;c.copy(brass).multiplyScalar(.85+.3*(1-j/rows));d.point(new V(Math.sin(a)*q,Math.cos(a)*q,s*(.15*(1-j/rows)**.8+.012)),c,i/60,j/rows,1,0,0)}
      const one=(rows+1)*(many*6+1);d.join(first,many*6,rows,true);d.join(first+one,many*6,rows)
      sweep(d,Array.from({length:13},(_,i)=>{const a=i/12*TAU;return ring(new V(Math.sin(a)*.07,.66+Math.cos(a)*.07,0),.018)}),brass,{sides:7,divisions:20})
      const g=d.geometry()
      this.pivots=stars.map((p,i)=>{
         const lit={value:0}
         const m=material(u,'vec4 g_=texture(randomField,P.xy*.8+P.z*.5);base=C*(.62+.5*g_.r);add=vec3(1.,.72,.30)*lit*(.75+.25*sin(t*5.))*(1.25-.5*patchUV.y);rim=.5;rough=.75;ao=1.;',{lit},T.DoubleSide);m.fragmentShader='uniform float lit;\n'+m.fragmentShader
         const pivot=new T.Group(),star=new T.Mesh(g,m),top=lidAt(p.x,-p.z),rope=new Draft();pivot.position.set(p.x,top,p.z);star.position.y=p.y-top;star.name='Hanging star '+(i+1)
         sweep(rope,[ring(new V(0,0,0),.022),ring(new V(0,(p.y-top)*.5,0),.018),ring(new V(0,p.y-top+.72,0),.018)],new T.Color(0xd8b98a),{sides:6,divisions:4});const line=rope.mesh(material(u,'base=C*.8;rough=.9;rim=.3;'),'Thread');line.userData.noShade=line.userData.noClip=true
         pivot.name='Of the mobile';pivot.userData.noClip=true;star.userData.noClip=true;pivot.add(star,line);site.show(pivot,true);this.lit.push(lit);return pivot
      })
   }
   private readonly lit:{value:number}[]=[]
   get done(){return this.r.journal.flags.has('mobile')}
   get shining(){return this.left.filter(l=>l>0).length}
   reset(){this.left.fill(0)}
   marks(list:Mark[]){
      if(this.r.jan.battling)return
      // Whichever shines already does not get in the way of the next one.
      stars.forEach((at,i)=>(this.done||this.left[i]<lasts*.35)&&list.push({id:'star:'+i,at,high:true,thrown:20,hit:()=>this.hit(i)}))
   }
   private hit(i:number){
      const {r}=this,at=stars[i];this.swing[i]=1
      if(!r.sling.moon){r.cue('pebbleTink',at);if(this.told++%4===0)r.speak('It only swings. These stars are waiting for somebody of their own kind.',4);return}
      const fresh=this.left[i]<=0;this.left[i]=lasts;r.cue('silverNote',at,notes[i]);if(this.done||!fresh)return
      const n=this.shining
      if(n===1&&this.told++%3===0)r.speak('It shines! But not for long. All seven, at the same time …',3.8)
      if(n<stars.length)return
      const mid=new V(-9,7,-8.6);r.journal.flags.add('mobile');r.dirty=true;this.left.fill(999)
      r.trail.show({id:'mobile',span:7.4,glide:true,keys:[key(0,new V(-7,2.6,-24),mid,58,true),key(4,new V(-10,3.0,-24.6),mid,54),key(4.02,new V(-13.6,2.6,-23.6),new V(-11,1.8,-19.6),40,true),key(7.4,new V(-13.0,2.3,-22.8),new V(-11,1.5,-19.6),36)],says:[{t:.3,time:3.4,text:'All seven! It is a mobile, like the ones over a cradle.'},{t:4.2,time:3,text:'And one star has let go.'}]})
   }
   step(dt:number){
      if(this.done)return
      let went=false;for(let i=0;i<stars.length;i++)if(this.left[i]>0&&(this.left[i]-=dt)<=0)went=true
      if(went&&this.shining===0)this.r.cue('slip',stars[3])
   }
   draw(t:number,dt:number){
      this.pivots.forEach((g,i)=>{const s=this.swing[i]=damp(this.swing[i],0,.5,dt),on=this.done?1:smooth(0,3.5,this.left[i]);g.position.y=lidAt(stars[i].x,-stars[i].z)+46*this.r.stage.open;g.visible=this.r.stage.open<.95;this.lit[i].value=damp(this.lit[i].value,on*(this.left[i]<5&&!this.done?.6+.4*Math.sin(t*14):1),9,dt);g.rotation.set(.012*Math.sin(t*.6+i)+.05*s*Math.sin(t*3.1),this.done?t*.35+i:.5*Math.sin(t*.23+i*2)+s*5*Math.sin(t*2),.012*Math.sin(t*.5+i*2))})
   }
}
