import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {key,type Key} from '../../src/camera/scenes'
import {bunch,crystalPaint,hues,prism,type Hue} from '../../src/environment/crystals'
import type {Part} from '../../src/gameplay/parts'
import {V,damp,rng,up} from '../../src/math'
import {material} from '../../src/render/surface'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import type {Isle} from '../stage/island'
import {mere,stage} from '../stage/land'
import {moon} from '../stage/lid'

// By each of the three things that have stopped stands a crystal as high as a house. When its thing goes again it lights
// up, and one ring more shines on the lake.
export const works=['hill','steps','coil'] as const
export type Work=typeof works[number]
const names:Record<Work,string>={hill:'The hill',steps:'The Steps',coil:'The Coil'},tone:Record<Work,Hue>={hill:'rose',steps:'sky',coil:'honey'}
const paint=crystalPaint+'add+=C*heat*(.42+.55*cloud_+.30*glance+.14*sin(t*1.6+P.y*1.3));base*=mix(.82,1.1,heat);'
export class Great implements Part<Place>{
   readonly heat=works.map(()=>({value:0}))
   readonly rings=works.map(()=>({value:0}))
   /** It is lit when everybody is looking. */
   private due?:Work
   private at=0
   constructor(readonly r:Run,readonly isle:Isle,readonly where:Partial<Record<Work,V>>){
      const {site,flora}=isle,{u}=site
      works.forEach((id,i)=>{
         const p=where[id];if(!p)return
         const d=new Draft(),w=rng(500+i*7),foot=new V(p.x,p.y-.3,p.z)
         prism(d,w,foot,new V(.05,1,.03).normalize(),4.6,.74,tone[id]);bunch(d,w,foot,up,1.9,[tone[id],'lilac'],9)
         const m=material(u,paint,{...flora.to,heat:this.heat[i]},T.FrontSide);m.fragmentShader='uniform vec4 lure,chime;uniform float chimeFar,heat;\n'+m.fragmentShader
         const o=d.mesh(m,'Great crystal of '+id);site.set(o)
      })
      // Three rings of light on the water, one within the other, where the round thing lies.
      works.forEach((id,i)=>{
         const d=new Draft(),r0=3.1+2.5*i,many=120,c=new T.Color(hues[tone[id]][0]);for(let j=0;j<=many;j++){const a=j/many*Math.PI*2;for(const s of [0,1,2])d.point(new V(stage.x+Math.cos(a)*(r0+s*.42),.035,-stage.n+Math.sin(a)*(r0+s*.42)),c,j/many*24,s/2)}
         d.join(0,2,many)
         const m=new T.ShaderMaterial({uniforms:{...u,heat:this.rings[i]},vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
            vertexShader:'varying vec2 st;varying vec3 C,P;void main(){st=uv;C=color;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
            fragmentShader:'uniform float heat,t;varying vec2 st;varying vec3 C,P;void main(){float e=1.-abs(st.y*2.-1.);float w=.72+.28*sin(st.x*6.283*.5+t*1.1);gl_FragColor=vec4(C*heat*e*e*w*1.1,1.);}'})
         const o=d.mesh(m,'Ring on the lake');o.userData.noShade=o.userData.noClip=o.userData.noMirror=true;o.renderOrder=22;site.show(o)
      })
      this.reset()
   }
   has(id:Work){return this.r.journal.flags.has('works:'+id)}
   private known(id:Work){return this.has(id)&&this.due!==id}
   get done(){return works.filter(id=>this.has(id)).length}
   get all(){return this.done===works.length}
   reset(){this.due=undefined;works.forEach((id,i)=>{this.heat[i].value=this.rings[i].value=this.has(id)?1:0})}
   /** It goes again. First one sees that, and then what it does to the lake. */
   wake(id:Work,there:Key[],says=''){
      const {r}=this;if(this.has(id))return
      r.journal.flags.add('works:'+id);r.dirty=true;this.due=id
      const cut=there.at(-1)!.t+.01,n=this.done,p=this.where[id]!,from_=Math.atan2(p.x-mere.x,p.z+mere.n),e=(far:number,y:number)=>new V(mere.x+Math.sin(from_+.5)*far,y,-mere.n+Math.cos(from_+.5)*far)
      this.at=there.length>1?there.at(-1)!.t*.42:.6
      r.trail.show({id:'great:'+id,span:cut+5.8,glide:true,cut:true,keys:[...there,key(cut,e(21,6.4),new V(stage.x,.4,-stage.n),50,true),key(cut+3.2,e(17,5.6),new V(stage.x,.6,-stage.n),47),key(cut+5.8,e(15.4,6.2),new V(moon.x,3.6,-moon.n),50)],
         says:[...says?[{t:this.at+.5,time:4.4,text:says}]:[],{t:cut+1.5,time:5.2,text:n===3?'All three rings! Now the lake is waiting for something. A song, I should think.':n===1?`${names[id]} goes again, and there is a ring of light on the lake. There is room for two more.`:'Two rings! One is still missing.'}]})
   }
   step(dt:number){
      const {r}=this,s=r.trail.scene,mine=s?.id.startsWith('great:')
      if(this.due&&(!mine||s!.age>this.at)){const p=this.where[this.due]!;this.due=undefined;r.cue('bellRing',p,60);r.cue('checkpoint',p);const {to}=this.isle.flora;to.chime.value.set(p.x,p.y+2,p.z,1);this.wave=0}
      if(this.wave>=0){this.wave+=dt;const {to}=this.isle.flora;to.chimeFar.value=this.wave*17;to.chime.value.w=Math.max(0,1-this.wave/6);if(this.wave>6)this.wave=-1}
      works.forEach((id,i)=>{const on=this.known(id)?1:0;this.heat[i].value=damp(this.heat[i].value,on,2.2,dt);this.rings[i].value=damp(this.rings[i].value,on&&(!mine||s!.age>(s!.span-4.9))?1:0,1.8,dt)})
   }
   private wave=-1
   prompt(o:Place){return o.kind==='crystal'?'':undefined}
}
