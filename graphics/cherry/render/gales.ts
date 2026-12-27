import * as T from 'three'
import {V,TAU,damp,mix,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {loft,oval} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import {globals,type Fields} from '../../src/render/field'
import {STILL} from '../../src/render/shadow'
import {Bees} from '../actors/bees'
import {Silks} from '../actors/silks'
import type {Run} from '../game/run'
import {taiko} from '../stage/arbour'
import {east,eye,levelOf,pillars,southEast,standOf,timekeeper,wheels,windRoad} from '../stage/canopy'
import {hue} from '../stage/turf'
import {Rocks,stone} from '../../src/art/rock'
import {cap,heart,isleOf} from '../stage/isles'
import {barrowSpot,rollsBy,stoneOut} from '../stage/knotwork'
import {granite} from '../../src/render/soils'
import type {Heaven} from './heaven'
import {lotus,small} from '../../src/environment/lotus'
import {blossom,gilt,token} from './props'
import {lit} from '../../src/render/glow'
import type {Realm} from './realm'
import {shy} from '../../src/render/shy'
import {Watcher} from './watcher'

// What moves in the crown, and what moves it: flowers the wind climbs out of,
// paper wheels that call it, carp that swim in it, and everybody who lives up
// there and has been waiting for company.
const vermilion=0xc9503c,cream=0xfbeed6,pink=0xeb9aa6,honey=0xe9b45c,ink=0x3b2a36,bamboo=0xc3a566
type Spin={value:number}
// The knots of a bamboo rod.
const node=(v:number)=>Math.exp(-((((v%1)-.5)/.05)**2))

// --------------------------------------------------------------- paper wheels
// Eight sheets, each folded over from one corner to the middle.
function wheel(u:Fields,inks:readonly [number,number],spin:Spin){
   const root=new T.Group(),paper=new Draft(),bits=new Draft(),c=new T.Color(),n=8,R=1.12
   for(let i=0;i<n;i++){
      const a=i*TAU/n,first=paper.count,cols=8,rows=8
      // A quarter of a turn from the flat edge to the corner at the pin.
      for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
         const f=j/rows,g=k/cols,b=a+g*TAU/n*.98,l=R*f*(1-.10*Math.sin(g*Math.PI)),curl=Math.sin(Math.PI*g)*.40*f**1.4+.30*g**2*f*(1-f*.4)
         c.set(inks[i%2]).multiplyScalar(mix(.82,1.06,g))
         paper.point(new V(Math.sin(b)*l,Math.cos(b)*l,curl),c,g,f,mix(.72,1,g),Number(f>.86),0)
      }
      paper.join(first,cols,rows)
      piping(paper,[new V(0,0,.03),new V(Math.sin(a)*R*.985,Math.cos(a)*R*.985,.0)],.010,inks[(i+1)%2],4,1)
   }
   oval(bits,new V(0,0,.13),.125,.125,.07,0xd9a94f,{segments:18,steps:8});blossom(bits,new V(0,0,.17),new V(1,0,0),up,.24,0xf7c3c6,0xffe6a8)
   const sheet=celPaint(u,shy+/*glsl*/`
      base=mix(base,dye(vec3(.985,.93,.80)),smoothstep(.02,.0,abs(patchUV.y-.80)-.018));
      base*=.94+.10*brush(P.xy*.9+P.z).r;
      float through=sat(dot(normalize(P-cameraPosition),keyLight));
      wrap=.34;rim=.24;spice=.2;add=base*(.10+.36*through*through)*day;`)
   sheet.side=T.DoubleSide
   const turn=new T.Group()
   turn.add(paper.mesh(sheet,'Paper wheel'),bits.mesh(celPaint(u,shy+'rim=.2;add=base*.1*day;'),'Wheel pin'))
   // The rush of a wheel at full speed: a painted ring, not a blur.
   const g=new T.PlaneGeometry(R*2.5,R*2.5),rush=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...u,spin},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:globals+'varying vec2 q;varying vec3 P;void main(){q=position.xy;P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}',fragmentShader:globals+/*glsl*/`
      uniform float spin;varying vec2 q;varying vec3 P;
      void main(){
         float r=length(q)/${R.toFixed(2)},a=atan(q.x,q.y);
         float hair=texture(randomField,vec2(r*1.9,a*.05-t*.09)).r*.6+texture(randomField,vec2(r*4.3+.2,a*.12-t*.16)).g*.4;
         float body=smoothstep(.50,.68,hair)*smoothstep(1.24,1.02,r)*smoothstep(.34,.8,r)*smoothstep(-.2,.5,sin(a*2.+t*6.+r*3.));
         if(body*spin<.01)discard;
         gl_FragColor=vec4(air(dye(vec3(1.,.93,.86))*mix(vec3(.4,.45,.8),vec3(1.12),day),P),body*spin*.62);
      }`}))
   rush.position.z=.22;rush.name='Rush of a wheel';rush.renderOrder=32;rush.userData.noShade=rush.userData.noClip=true
   root.add(turn,rush)
   root.userData.turn=turn
   return root
}
// --------------------------------------------------------------- carp streamers
// Long cloth fish that fill with wind. How far a point is from the mouth is
// in the mask, and the wind does the rest.
interface Carp{at:V;way:V;long:number;ink:number;belly:number;fin:number;late:number}
function school(u:Fields,list:readonly Carp[],blown:Spin){
   const b=new Draft(),c=new T.Color(),fade=new T.Color(),d=new V(),side=new V()
   list.forEach(o=>{
      const cols=16,rows=26,k0=b.count,R=o.long*.115
      side.crossVectors(up,o.way).normalize()
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
         const f=j/rows,a=i/cols*TAU,r=R*(f<.72?mix(1,.96,f)*(1+.10*Math.sin(Math.min(1,f*2.2)*Math.PI)):mix(1.02,.46,smooth(.72,.88,f))+1.5*smooth(.88,1,f))*(.92),flat=f>.86?mix(1,.14,smooth(.84,1,f)):1
         d.copy(o.at).addScaledVector(o.way,f*o.long).addScaledVector(side,Math.sin(a)*r*flat).addScaledVector(up,Math.cos(a)*r*(f>.9?1.25:1))
         fade.set(o.belly);c.set(o.ink).lerp(fade,smooth(.15,-.75,Math.cos(a))*(1-smooth(.80,.86,f)))
         b.point(d,c,i/cols,f,1,f,o.late)
      }
      b.join(k0,cols,rows)
      // Fins that trail, and an eye as big as a plate.
      for(const s of [-1,1])for(const [f0,w] of [[.30,.34],[.62,.22]] as const){
         const k=b.count,p=(f:number,q:number)=>o.at.clone().addScaledVector(o.way,f*o.long).addScaledVector(side,s*(R*.80+q)).addScaledVector(up,-R*.35-q*.55)
         c.set(o.fin)
         for(const [f,q] of [[f0,0],[f0+.13,0],[f0+.13+w*.5,w*o.long*.30],[f0+w*.62,w*o.long*.36]] as const)b.point(p(f,q),c,0,.5,1,f,o.late)
         b.quad(k,k+1,k+2,k+3)
      }
      for(const s of [-1,1])for(const [r,ink_,out] of [[.50,cream,.0],[.30,ink,.012],[.10,0xffffff,.02]] as const){
         const k=b.count,p=o.at.clone().addScaledVector(o.way,o.long*.115).addScaledVector(side,s*(R*1.0+out)).addScaledVector(up,R*.22+(r<.2?R*.12:0))
         c.set(ink_);b.point(p,c,0,0,1,.10,o.late)
         for(let i=0;i<=14;i++){const a=i/14*TAU;b.point(p.clone().addScaledVector(o.way,Math.cos(a)*R*r).addScaledVector(up,Math.sin(a)*R*r).addScaledVector(side,-s*R*.16*Math.abs(Math.sin(a))**2),c,0,0,1,.10,o.late)}
         for(let i=1;i<=14;i++)b.triangle(k,k+i,k+i+1)
      }
      piping(b,Array.from({length:17},(_,i)=>{const a=i/16*TAU;return o.at.clone().addScaledVector(side,Math.sin(a)*R*.93).addScaledVector(up,Math.cos(a)*R*.93)}),.022,0xf4e6c8,5,1)
   })
   const m=celPaint(u,shy+/*glsl*/`
      float f=patchUV.y,row=f*24.,q=fract(patchUV.x*11.+.5*mod(floor(row),2.))-.5,sc=fract(row);
      // Scales, painted with a broad brush, from behind the gills to the tail.
      float edge=abs(length(vec2(q,sc*.62))-.50),scale_=smoothstep(.11,.05,edge)*step(.20,f)*step(f,.86)*step(.001,A.y);
      base=mix(base,mix(base*1.5+.10,dye(vec3(.98,.90,.80)),.45),scale_*.62);
      base=mix(base,base*.62,smoothstep(.018,.008,abs(f-.195)));
      base*=.92+.16*brush(P.xy*.7+P.z*.4).r;
      float through=sat(dot(normalize(P-cameraPosition),keyLight));
      wrap=.34;rim=.24;spice=.3;add=base*(.10+.30*through*through)*day;`,{blown},`
      float f=A.y,late=A.z*6.283,ph=t*(2.6+3.4*blown)-f*6.4+late;
      // Slack, it droops from its line. Full, it swims.
      P.y-=f*f*mix(1.35,.10,blown);
      P+=vec3(sin(ph)*.26,sin(ph*.8+1.)*.16,cos(ph)*.26)*f*(.55+.6*blown);`)
   m.vertexShader='uniform float blown;\n'+m.vertexShader;m.side=T.DoubleSide
   return b.mesh(m,'Carp streamers')
}
// ---------------------------------------------------------------- light shafts
// Day that finds a way between the leaves. Each is a strip along the sun that
// turns its flat side to the lens.
const shafts:[x:number,n:number,y:number,wide:number,long:number][]=[[-2,-20,111,1.5,15],[-4.4,-25,112,1.1,16],[-3,-31,111,1.7,14],[1.6,-17,110,1.0,14],[20,-15,112,1.3,13],[26,-22,113.6,1.7,13],[31,-26,114,1.2,12],[24,-6,106,1.4,13],[31,-8,105.4,1.8,13],[37,-9.4,105,1.2,12],[21,12,106,1.5,13],[25.6,15,105.4,1.0,11],[26,5,121,1.4,12]]
function beamwork(u:Fields){
   const g=new T.InstancedBufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3])
   g.setAttribute('seat',new T.InstancedBufferAttribute(new Float32Array(shafts.flatMap(([x,n,y])=>[x,y,-n])),3))
   g.setAttribute('form',new T.InstancedBufferAttribute(new Float32Array(shafts.flatMap(([,,,w,l],i)=>[w,l,i*.37])),3))
   g.instanceCount=shafts.length
   const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,side:T.DoubleSide,vertexShader:globals+/*glsl*/`
      attribute vec3 seat,form;varying vec3 q;varying vec3 P;varying float power;
      void main(){
         vec3 way=-keyLight,mid_=seat+way*form.y*.5,side=normalize(cross(way,mid_-cameraPosition));
         P=seat+way*form.y*position.y+side*position.x*form.x*(1.+.25*position.y);
         float along=abs(dot(normalize(mid_-cameraPosition),way));
         power=bowered*day*(1.-smoothstep(.72,.96,along))*smoothstep(1.5,5.5,distance(P,cameraPosition))*(1.-smoothstep(30.,46.,distance(mid_,cameraPosition)));
         q=vec3(position.xy,form.z);
         gl_Position=power<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(P,1.);
      }`,fragmentShader:globals+/*glsl*/`
      varying vec3 q;varying vec3 P;varying float power;
      void main(){
         float hair=texture(randomField,vec2(q.x*.23+q.z,t*.004+q.z)).r*.55+texture(randomField,vec2(q.x*.61+q.z*2.,t*.007)).g*.45;
         float body=(1.-smoothstep(.2,1.,abs(q.x)))*smoothstep(.34,.66,hair)*smoothstep(0.,.10,q.y)*pow(1.-q.y,.9);
         gl_FragColor=vec4(mix(vec3(1.,.86,.74),vec3(1.,.72,.50),gold)*body*power*.30,1.);
      }`}))
   m.name='Light between the leaves';m.frustumCulled=false;m.renderOrder=31;m.userData.noShade=m.userData.noClip=true
   return m
}
// -------------------------------------------------------------- brushed petals
const tone=new T.Color()
export class Puffs{
   readonly mesh:T.InstancedMesh
   private pool=Array.from({length:72},()=>({p:new V(),v:new V(),born:-9,spin:0,size:0}))
   private next=0
   private r=rng(4401)
   private pose=new T.Object3D()
   constructor(u:Fields,readonly inks:readonly [number,number]=[0xf2a9b4,0xffdcd6]){
      const b=new Draft()
      petal(b,new V(0,-.5,0),new V(0,.5,0),new V(.34,0,0),0xffffff,new V(0,0,.16))
      const paint=celPaint(u,'wrap=.5;rim=.2;add=base*vec3(.22,.12,.10)*mix(.4,1.,day);',{},'C*=instanceColor;')
      paint.side=T.DoubleSide
      this.mesh=new T.InstancedMesh(b.geometry(),paint,this.pool.length)
      this.mesh.setColorAt(0,new T.Color());this.mesh.count=0;this.mesh.frustumCulled=false;this.mesh.name='Brushed petals'
      this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);this.mesh.userData.noShade=this.mesh.userData.noClip=true
   }
   burst(at:V,t:number,count:number,wide=.5,lift=1){
      const {r}=this
      for(let i=0;i<count;i++){const o=this.pool[this.next++%this.pool.length];o.p.set(at.x+r(-wide,wide),at.y+r(-.4,.5),at.z+r(-wide,wide));o.v.set(r(-1.5,1.5),r(.2,2)*lift,r(-1.5,1.5));o.born=t;o.spin=r(-5,5);o.size=r(.10,.19)}
   }
   render(t:number){
      const {mesh,pose}=this
      mesh.count=0
      for(const [i,o] of this.pool.entries()){
         const age=t-o.born
         if(age<0||age>1.9)continue
         const k=(1-Math.exp(-age*2.4))/2.4
         pose.position.set(o.p.x+o.v.x*k+.16*Math.sin(age*5+i),o.p.y+o.v.y*k-.55*age*age,o.p.z+o.v.z*k+.16*Math.cos(age*4+i))
         pose.rotation.set(age*o.spin,age*o.spin*.7+i,Math.sin(age*4+i));pose.scale.setScalar(o.size*(1-smooth(1.2,1.9,age)));pose.updateMatrix()
         mesh.setColorAt(mesh.count,tone.set(this.inks[i%3?0:1]));mesh.setMatrixAt(mesh.count++,pose.matrix)
      }
      mesh.visible=mesh.count>0
      if(!mesh.visible)return
      mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
   }
}
// ------------------------------------------------------------------ all of it
const v0=new V(),seen=(o:{x:number;n:number},y:number,eye_:V)=>eye_.distanceTo(v0.set(o.x,y,-o.n))
export class Gales{
   readonly root=new T.Group()
   private flowers:T.Group[]=[]
   private wheels:T.Group[]=[]
   private spins:Spin[]=wheels.map(()=>({value:0}))
   private blown={value:0}
   private carps:T.Mesh
   private poles=new T.Group()
   private watcher:Watcher
   private bees:Bees
   private silks:Silks
   private puffs:Puffs
   private drum=new T.Group()
   private stone:T.Mesh
   private warm={value:.25}
   private shafts:T.Mesh
   private marks:T.Mesh
   private bud:number[]=pillars.map(()=>-1)
   // How far each flower has really been bent open.
   private formed:number[]=pillars.map(()=>-1)
   // Two winds may come out of one flower: the second only blows higher.
   private twin=pillars.map((o,i)=>pillars.findIndex(q=>q.x===o.x&&q.n===o.n)<i)
   constructor(readonly g:Heaven,readonly run:Run,readonly realm:Realm){
      const {u,shades}=g,r=rng(9091),{root}=this,still=new T.Group(),live=new T.Group(),stones=new Rocks(9092),glow=new Draft(),wood=new Carpenter(6611,8),trim=new Draft(),paint=new Draft()
      root.name='Gales'
      // -- a flower at the foot of every pillar, in a ring of low stones
      const inks:[number,number,number][]=[[0xb0486a,0xec94a8,0xffdcd6],[0xb98a3c,0xf3c878,0xfff0cf],[0x9a5aa0,0xd9a0d6,0xfbe2f2]]
      pillars.forEach((o,i)=>{
         if(this.twin[i])return
         const main=i<3,tone=inks[i<3?i:0],f=lotus(u,small(...tone,main?1.18:1.02),{seed:30+i,heart:0xffdc8e,glow:0xffc0a8,stamens:main?26:16}),lean=o.id==='lookoutWell',isle=isleOf.get(o.id.slice(0,-4))??heart
         f.position.set(o.x,o.foot-.02,-o.n)
         f.traverse(q=>{q.userData.noClip=true})
         this.flowers[i]=f;live.add(f)
         if(lean)return
         // Some winds begin so close to a rim that part of the ring would lie in the air: there it is left out.
         const low=o.foot-.45
         for(let j=0;j<9;j++){
            const a=(j+r(-.2,.2))*TAU/9,x=o.x+Math.sin(a)*1.78,n=o.n-Math.cos(a)*1.78,y=cap(isle,x,n),wide=r(.20,.31),tall=r(.07,.15)
            if(y>low)stones.rest(x,y,-n,wide,tall,{moss:.4,color:hue,size:14})
         }
         for(let j=0;j<5;j++){
            const a=j*TAU/5
            if(cap(isle,o.x+Math.sin(a)*1.5,o.n-Math.cos(a)*1.5)>low)token(glow,o.x,-o.n,a,.74,1.42,.25,(x,z)=>Math.max(low,cap(isle,x,-z)))
         }
      })
      still.add(stones.mesh(stone(u),'Wind stones'))
      this.marks=glow.mesh(lit(u,this.warm,shy+'add=C*heat*(.30+.12*sin(t*2.1+P.x));rim=.14;wrap=.4;'),'Wind marks')
      this.marks.userData.noClip=this.marks.userData.noShade=true;root.add(this.marks)
      // -- three paper wheels on long bamboo rods
      const rods:[V,V][]=[[southEast.on(southEast.near(22.4,-21.6).s,-.55),new V(22.6,109,16.4)],[southEast.on(southEast.near(19,-18.4).s,.62),new V(17.4,107.2,21.4)],[new V(standOf.get('window')!.x+1.2,standOf.get('window')!.y-.4,-standOf.get('window')!.n+1.6),new V(31,110.4,27)]]
      wheels.forEach((o,i)=>{
         const [foot,from]=rods[i],w=wheel(u,([[vermilion,cream],[pink,cream],[honey,0xd98a94]] as const)[i],this.spins[i]),face=from.clone().sub(o.at).setY(0).normalize(),hub=o.at.clone().addScaledVector(face,-.16)
         w.position.copy(o.at);w.quaternion.setFromUnitVectors(new V(0,0,1),face)
         w.traverse(q=>{q.userData.noClip=true})
         this.wheels.push(w);live.add(w)
         const bend=foot.clone().lerp(hub,.5).add(new V(0,.55,0)),line=[foot,foot.clone().lerp(bend,.5).add(new V(0,.2,0)),bend,bend.clone().lerp(hub,.6).add(new V(0,.12,0)),hub]
         sweep(trim,line.map((p,j)=>ring(p,[.075,.066,.055,.045,.036][j])),new T.Color(bamboo),{sides:8,divisions:44,ribs:(_a,v)=>1+.16*node(v*11)})
         piping(trim,[hub,o.at.clone().addScaledVector(face,.05)],.026,0x8a6a48,6,1)
         // A twist of cord at the foot, and two ribbons under the hub.
         piping(trim,Array.from({length:22},(_,j)=>{const a=j*TAU/7;return foot.clone().lerp(bend,.06+.006*j).add(new V(Math.cos(a)*.10,0,Math.sin(a)*.10))}),.017,0xd8b98a,4,1)
         for(const s of [-1,1]){const k=paint.count,q=hub.clone().add(new V(0,-.05,0)),c=new T.Color(s>0?vermilion:cream);for(let j=0;j<=9;j++)for(const e of [-1,1])paint.point(q.clone().add(new V(s*.07*j*.12+e*.045,-j*.13,e*.02)),c,e,j/9,1,j/9,s*.3+i);paint.join(k,1,9)}
      })
      // -- carp at the two ends of the wind road
      const a0=windRoad.getTangentAt(.02).setY(0).normalize(),a1=windRoad.getTangentAt(.96).setY(0).normalize(),win=standOf.get('window')!,dock=standOf.get('dock')!
      const mast=(x:number,n:number,y:number,tall:number)=>{
         const p=new V(x,y-.5,-n),q=new V(x+.05,y+tall,-n)
         sweep(trim,[ring(p,.075),ring(p.clone().lerp(q,.5),.064),ring(q,.05)],new T.Color(bamboo),{sides:9,divisions:40,ribs:(_a,v)=>1+.14*node(v*9)})
         oval(trim,q.clone().add(new V(0,.10,0)),.12,.12,.12,gilt,{segments:14,steps:8})
         for(let i=0;i<8;i++){const g=i*TAU/8,d=new V(Math.cos(g),0,Math.sin(g));petal(trim,q.clone().add(new V(0,-.10,0)),q.clone().add(new V(0,-.10,0)).addScaledVector(d,.42),new V(-d.z,.5,d.x).multiplyScalar(.07),i%2?vermilion:gilt)}
         return q
      }
      const shoal:Carp[]=[],fleet=(top:V,way:V,late:number)=>{
         ;([[ink,0xe9dccb,0x7a4a58,2.9],[vermilion,0xffe9d2,0xe99a58,2.5],[0xe58a9a,0xfff1e4,0xc9606a,2.1]] as const).forEach(([a,b,f,long],i)=>shoal.push({at:top.clone().add(new V(0,-.42-.80*i,0)).addScaledVector(way,.10),way,long,ink:a,belly:b,fin:f,late:late+i*.23}))
      }
      const at=(o:{x:number;n:number;r:number;y:number},deg:number)=>[o.x+Math.cos(deg*Math.PI/180)*(o.r-.13),o.n+Math.sin(deg*Math.PI/180)*(o.r-.13)] as const
      const [wx,wn]=at(win,196),[dx,dn]=at(dock,306)
      fleet(mast(wx,wn,win.y,5.1),a0,0);fleet(mast(dx,dn,dock.y,4.9),a1,.5)
      this.carps=school(u,shoal,this.blown);this.carps.userData.noClip=true;this.carps.frustumCulled=false
      this.poles.name='Rods and masts'
      this.poles.add(trim.mesh(celPaint(u,shy+'vec3 g=brush(P.xy*vec2(.4,.9)+P.z);base*=.86+.3*g.r;rim=.2;wrap=.16;'),'Rods and masts'))
      this.poles.traverse(o=>{o.userData.noClip=true})
      still.add(this.poles)
      const tails=paint.mesh(celPaint(u,shy+'wrap=.34;rim=.2;add=base*.12*day;',{},'P+=vec3(sin(t*3.1+A.y*4.+A.z*9.),.1*sin(t*4.3),cos(t*2.6+A.y*3.+A.z*5.))*A.y*A.y*(.18+.5*wind);'),'Ribbons'),tm=tails.material as T.ShaderMaterial
      tm.side=T.DoubleSide;tails.userData.noClip=tails.userData.noShade=true;root.add(tails)
      // -- the drum on the eastern bough
      const skin={wood,paint:new Draft(),cords:new Draft(),metal:new Draft()},o=east.near(timekeeper.at.x,-timekeeper.at.z),face=new V(-o.way[0]*.35+o.way[1]*.94,.12,o.way[0]*.94+o.way[1]*.35).normalize().multiplyScalar(-1),mid=timekeeper.at.clone().setY(timekeeper.at.y+.82)
      taiko(skin,mid,face,timekeeper.at.y-.04)
      for(const [b,m,name] of [[skin.paint,celPaint(u,'vec3 g=brush(P.xy*.6+P.z*.5);base*=.88+.3*g.r;rim=.2;'),'Timekeeper'],[skin.cords,celPaint(u,'rim=.14;'),'Timekeeper cords'],[skin.metal,celPaint(u,'rim=.2;'),'Timekeeper studs']] as const){const q=b.mesh(m,name);q.geometry.translate(-mid.x,-mid.y,-mid.z);this.drum.add(q)}
      this.drum.position.copy(mid);live.add(this.drum)
      still.add(wood.mesh(joinery(u),'Timekeeper stand'))
      // -- the stone before the barrow, with the dancers' flower on it
      this.stone=this.quern(u);live.add(this.stone)
      this.watcher=new Watcher(u);live.add(this.watcher.root)
      this.bees=new Bees(u,run.trail.canopy.bees);this.silks=new Silks(u,run.silks)
      live.add(this.bees.root,this.silks.root,this.carps)
      this.puffs=new Puffs(u);this.shafts=beamwork(u)
      root.add(still,live,this.puffs.mesh,this.shafts)
      realm.open.add(root)
      shades.register(still,STILL);shades.register(live,2)
   }
   private quern(u:Fields){
      const b=new Draft(),q=new T.Quaternion().setFromUnitVectors(up,new V(0,0,1)),s=new T.Color()
      loft(b,[[-.20,1.02,1.02],[-.17,1.11,1.11],[0,1.14,1.14],[.17,1.11,1.11],[.20,1.02,1.02],[.17,.94,.94],[.165,.30,.30],[.19,.24,.24],[.19,0,0]],0xc4b8a8,{segments:44,steps:3,rotation:q,flatten:1,
         deform:(p,a,y)=>{const e=1+.022*Math.sin(a*7+y*9)+.016*Math.sin(a*13);p.x*=e;p.z*=e},pigment:(c,a,y)=>c.multiplyScalar(.90+.10*Math.sin(a*5+y*7)),mask:()=>[1,2,.34]})
      loft(b,[[-.20,1.02,1.02],[-.20,0,0]],0xb5a99a,{segments:44,steps:1,rotation:q,reverse:true,mask:()=>[1,2,.3]})
      const stone=b.mesh(granite(u),'Rolling stone'),f=new Draft()
      for(let i=0;i<8;i++){
         const a=i*TAU/8,d=new V(Math.sin(a),Math.cos(a),0),e=new V(d.y,-d.x,0)
         petal(f,d.clone().multiplyScalar(.30).setZ(.185),d.clone().multiplyScalar(.86).setZ(.185),e.multiplyScalar(.165),i%2?0xe07b86:0xeab86a,new V(0,0,.035))
      }
      s.set(gilt);oval(f,new V(0,0,.20),.17,.17,.05,gilt,{segments:16,steps:6})
      stone.add(f.mesh(lit(u,this.warm,'base*=.84+.34*brush(P.xy).r;add=C*heat*.26;rim=.16;wrap=.2;'),'Flower on the stone'))
      stone.quaternion.setFromUnitVectors(new V(0,0,1),barrowSpot(4,0,0).sub(barrowSpot(3,0,0)).normalize())
      stone.frustumCulled=false
      stone.userData.face=stone.quaternion.clone()
      return stone
   }
   render(t:number,dt:number){
      const {run,g,realm}=this,{canopy:c}=run.trail,eye_=g.camera.position,flags=run.journal.flags,{hero}=run,live=run.limit>3
      this.root.visible=live&&realm.open.visible
      // Nobody has to be near for a pillar to be seen: they are signposts.
      for(const o of pillars)realm.air.blow(o.id,Number(live&&c.blows(o)))
      const road=live&&flags.has('windRoad'),since=run.t-(run.trail.opened.get('windRoad')??-99)
      realm.air.blow('windRoad',road?Math.round(smooth(.2,3,since)*10)/10:0)
      if(!this.root.visible)return
      pillars.forEach((o,i)=>{
         if(this.twin[i])return
         const f=this.flowers[i],far=seen(o,o.foot,eye_)
         f.visible=far<(i<3?90:70)
         // A bud that is shut breathes by swelling. Bending its petals for that
         // would mean to shape every one of them anew in every single picture.
         const goal=c.blows(o)?1:.10
         // Whoever comes back to them finds them as he left them.
         this.bud[i]=this.bud[i]<0||Math.abs(goal-this.bud[i])<.006?goal:damp(this.bud[i],goal,2.1,dt)
         if(!f.visible)return
         f.userData.heat.value=c.blows(o)?.75+.35*Math.sin(t*2.2+i)+(c.pillar?.x===o.x?.5:0):.12
         f.rotation.y=t*.10*this.bud[i]
         const swell=.022*Math.sin(t*1.3+i)*(1-this.bud[i]);f.scale.set(1+swell,1-.6*swell,1+swell)
      })
      // Several may open at once. One is shaped in each picture, whichever is
      // furthest behind, and nobody can tell.
      let late=-1,most=.004
      this.flowers.forEach((f,i)=>{const d=f?.visible?Math.abs(this.bud[i]-this.formed[i]):0;if(d>most){most=d;late=i}})
      if(late>=0)this.flowers[late].userData.set(this.formed[late]=this.bud[late])
      const lookout=standOf.get('hollyhock')!;this.flowers[2].position.y=levelOf(lookout,lookout.x,lookout.n)-.02
      this.warm.value=damp(this.warm.value,(c.armed?.62:.12)+(run.t-c.beaten<3?.8:0),3,dt)
      this.wheels.forEach((w,i)=>{
         w.visible=eye_.distanceTo(wheels[i].at)<95
         const on=flags.has(wheels[i].id),age=run.t-c.spun[i],speed=on?5.2+15*Math.exp(-Math.max(0,age)*.55):.55+.4*Math.sin(t*.7+i*2)
         const turn=w.userData.turn as T.Object3D
         turn.rotation.z-=dt*speed
         // The jolt when a pebble lands on it.
         turn.position.z=age<.8?-.22*Math.exp(-age*7)*Math.cos(age*26):0
         this.spins[i].value=damp(this.spins[i].value,on?.55+.45*Math.exp(-Math.max(0,age)*.4):0,4,dt)
      })
      this.blown.value=damp(this.blown.value,road?.94+.06*Math.sin(t*.9):.22+.12*Math.sin(t*.5),1.6,dt)
      this.carps.visible=this.poles.visible=eye_.x>-6&&eye_.distanceTo(windRoad.points[4])<118
      this.shafts.visible=g.petal.bowered.value>.01
      // The skin of the drum jumps, and the stone it answers rolls aside.
      const beat=run.t-c.beaten,hit=beat>=0&&beat<1.2?Math.exp(-beat*6)*Math.cos(beat*42):0
      this.drum.visible=eye_.distanceTo(this.drum.position)<80
      this.drum.scale.setScalar(1+.10*hit)
      const f=smooth(0,1,c.rolled),side=f*rollsBy,p=barrowSpot(stoneOut,side,0),foot=cap(heart,p.x,-p.z)
      this.stone.position.set(p.x,foot+1.08,p.z)
      this.stone.quaternion.copy(this.stone.userData.face as T.Quaternion).multiply(spin.setFromAxisAngle(ahead,side/1.12))
      this.stone.visible=eye_.distanceTo(p)<80
      this.watcher.root.visible=eye_.distanceTo(eye.at)<80
      if(this.watcher.root.visible)this.watcher.render(t,dt,c.awake>0,flags.has('watcher'),c.ajar,hero.p)
      this.bees.render(t,dt,hero.p,eye_);this.silks.render(t,eye_)
      if(c.rustle>.86)this.puffs.burst(c.brushed,t,3)
      if(c.pillar&&c.age<.12)this.puffs.burst(v0.copy(hero.p).setY(hero.p.y+.3),t,2,.6,2.2)
      this.puffs.render(t)
   }
}
const spin=new T.Quaternion(),ahead=new V(0,0,1)
