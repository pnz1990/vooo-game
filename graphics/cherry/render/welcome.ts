import * as T from 'three'
import {V,TAU,clamp,mix,noise,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {loft,oval} from '../../src/art/loft'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {carpet,carpetHalf,ring} from '../stage/court'
import {sheer,shy} from '../../src/render/shy'

const vermilion=0xb8503f,rust=0x8f3f36,gilt=0xd09a45,cream=0xf0e0c4

// ------------------------------------------------------- the gate of ten buds
// Two sliding doors of paper in the red gate, turned into swinging ones by a
// king who likes to make an entrance. Across both of them runs a stave, and on
// it sits a bud for every note of the waltz, as high as the note.
export const budAt=(i:number)=>({x:(i-(ring.length-1)/2)*.415,y:1.62+(ring[i].tone-69)*.078})
export function songGate(u:Fields){
   const root=new T.Group(),doors:T.Group[]=[],wake={value:ring.map(()=>0)},wide=2.27,high=2.86
   for(const s of [-1,1]){
      const door=new T.Group(),wood=new Carpenter(71+s,8),paper=new Draft(),trim=new Draft(),bloom=new Draft(),pivot:number[]=[],x=(f:number)=>-s*wide*f,c=new T.Color()
      door.position.set(s*wide,0,0)
      // The frame, and thin bars before the paper.
      for(const f of [.025,.975])wood.beam(new V(x(f),.05,0),new V(x(f),high,0),.055,.06,vermilion,0,1)
      for(const [h,w] of [[.09,.06],[.72,.05],[high-.05,.06]] as const)wood.beam(new V(x(.0),h,0),new V(x(1),h,0),w,.055,vermilion,0,1)
      for(let i=1;i<7;i++)wood.beam(new V(x(i/7),.74,.018),new V(x(i/7),high-.08,.018),.013,.018,rust,0,1)
      for(const h of [1.02,2.24,2.55])wood.beam(new V(x(.03),h,.02),new V(x(.97),h,.02),.013,.016,rust,0,1)
      for(const [z,flip] of [[.006,false],[-.012,true]] as const){
         const k=paper.count
         for(let j=0;j<=8;j++)for(let i=0;i<=10;i++){const f=mix(.03,.97,i/10),h=mix(.74,high-.08,j/8);c.setHex(cream).multiplyScalar(mix(.93,1.05,noise(f*5+s,h*3)));paper.point(new V(x(f),h,z),c,f,h,1,0,0)}
         paper.join(k,10,8,flip!==(s>0))
      }
      // The lower panel is solid, with a wave of petals in brass.
      wood.beam(new V(x(.5),.11,-.004),new V(x(.5),.70,-.004),wide*.468,.026,0x9c4438,0,1)
      for(let i=0;i<5;i++)for(let j=0;j<3;j++){const a=(j-1)*.85,p=new V(x(.14+i*.18),.24,.03);petal(trim,p,p.clone().add(new V(Math.sin(a)*.20,Math.cos(a)*.28,0)),new V(Math.cos(a)*.05,-Math.sin(a)*.05,0),gilt,new V(0,0,.012))}
      for(let i=0;i<5;i++){const h=1.36+i*.13;piping(trim,[new V(x(.035),h,.034),new V(x(.965),h,.034)],.0075,i===2?gilt:0xc59a63,4,1)}
      // Half a sun where they meet, and a ring to pull at.
      piping(trim,Array.from({length:17},(_,i)=>{const a=i/16*Math.PI;return new V(x(1)+s*Math.sin(a)*.20,1.02+Math.cos(a)*.20-.02,.06)}),.02,gilt,6,1)
      piping(trim,Array.from({length:19},(_,i)=>{const a=i*TAU/18;return new V(x(.92)+Math.sin(a)*.055,.98+Math.cos(a)*.055,.085)}),.011,gilt,5,1)
      // Buds. Closed they are plump and green at the foot; a note opens them.
      ring.forEach((_,i)=>{
         const o=budAt(i)
         if(Math.sign(o.x)!==s)return
         const p=new V(o.x-s*wide,o.y,.05),first=bloom.count
         piping(bloom,[p.clone().add(new V(0,-.30,-.006)),p.clone().add(new V(.012,-.16,0)),p.clone().add(new V(0,-.05,.01))],.012,0x7f8f3c,5,3)
         for(const w of [-1,1])petal(bloom,p.clone().add(new V(0,-.20,0)),p.clone().add(new V(w*.10,-.13,.02)),new V(.01,.026,0),0x8fa24a)
         while(pivot.length<bloom.count*3)pivot.push(0,0,-9)
         loft(bloom,[[-.075,0,0],[-.06,.034,.030],[0,.062,.052],[.06,.040,.036],[.105,0,0]],0xd9697a,{origin:p,segments:12,steps:2,pigment:(q,a,y)=>q.multiplyScalar(mix(.80,1.24,smooth(-.05,.09,y))*(1+.10*Math.cos(a*5))),mask:()=>[1,i,0]})
         for(let j=0;j<4;j++){const a=j*TAU/4+.4,d=new V(Math.sin(a),0,Math.cos(a));petal(bloom,p.clone().addScaledVector(d,.030).add(new V(0,-.075,0)),p.clone().addScaledVector(d,.060).add(new V(0,.015,0)),new V(d.z,0,-d.x).multiplyScalar(.024),0x8fa24a)}
         for(let e=first;e<bloom.count;e++)if(pivot.length<=e*3)pivot.push(p.x,p.y,p.z)
         const open=bloom.count
         for(let j=0;j<5;j++){const a=j*TAU/5,d=new V(Math.sin(a),Math.cos(a),0);petal(bloom,p.clone().addScaledVector(d,.02).add(new V(0,0,.04)),p.clone().addScaledVector(d,.195).add(new V(0,0,.055)),new V(d.y,-d.x,0).multiplyScalar(.062),0xf3a6ae,new V(0,0,.03))}
         for(let j=0;j<5;j++){const a=(j+.5)*TAU/5,d=new V(Math.sin(a),Math.cos(a),0);petal(bloom,p.clone().addScaledVector(d,.02).add(new V(0,0,.055)),p.clone().addScaledVector(d,.115).add(new V(0,0,.085)),new V(d.y,-d.x,0).multiplyScalar(.036),0xffd9d0,new V(0,0,.02))}
         oval(bloom,p.clone().add(new V(0,0,.075)),.030,.030,.022,0xffe6a0,{segments:9,steps:4})
         for(let e=open;e<bloom.count;e++){pivot.push(p.x,p.y,p.z);bloom.mask[e*3+1]=i;bloom.mask[e*3+2]=1}
      })
      const flowers=celPaint(u,sheer+/*glsl*/`
         float hot=wake[int(A.y+.5)]*step(-1.,centre_);
         wrap=.4;rim=.16;
         add=base*vec3(.12,.08,.07)*day+C*vec3(1.,.72,.62)*(.10+hot*mix(1.10,.36,day))*A.z;`,{wake},/*glsl*/`
         centre_=pivot.z;
         if(pivot.z>-1.){
            float o_=wake[int(A.y+.5)],e_=min(1.,o_),s_=A.z>.5?smoothstep(.10,.95,e_)*(1.+.26*max(0.,o_-1.)):1.-smoothstep(.05,.45,e_);
            P=(modelMatrix*vec4(pivot+(position-pivot)*max(.001,s_),1.)).xyz;
         }`)
      flowers.vertexShader=`attribute vec3 pivot;varying float centre_;uniform float wake[${ring.length}];\n`+flowers.vertexShader
      flowers.fragmentShader=`varying float centre_;uniform float wake[${ring.length}];\n`+flowers.fragmentShader
      const petals=bloom.mesh(flowers,'Buds of the king’s gate');petals.geometry.setAttribute('pivot',new T.Float32BufferAttribute(pivot,3));petals.userData.noShade=true
      const leaf=paper.mesh(celPaint(u,sheer+/*glsl*/`
         vec3 g=brush(patchUV*vec2(.62,.41)+${s}.*.3),h=texture(randomField,patchUV*vec2(.21,1.7)).rgb;
         base*=.90+.16*g.r+.10*(h.g-.5);
         // A few petals were pressed into the paper.
         float through=sat(dot(normalize(P-cameraPosition),sun));
         wrap=.3;rim=.08;add=base*vec3(1.,.82,.66)*(.05+.30*through*through)*day+base*vec3(1.,.56,.27)*(1.-day)*.30;`),'Paper of the king’s gate')
      door.add(wood.mesh(joinery(u,sheer),'Frame of the king’s gate'),leaf,trim.mesh(celPaint(u,sheer+'rim=.18;'),'Brass of the king’s gate'),petals)
      doors.push(door);root.add(door)
   }
   root.userData.wake=wake
   root.userData.move=(f:number)=>{const e=f*f*(3-2*f);doors[0].rotation.y=1.66*e;doors[1].rotation.y=-1.66*e}
   root.userData.move(0)
   return root
}

// ----------------------------------------------------------------- the carpet
// Red velvet with a golden hem, sixteen metres long. What has not rolled out
// yet is still wound up at the front of it.
const velvet=/*glsl*/`
   float s_=patchUV.y,x_=patchUV.x*${carpetHalf.toFixed(2)},e_=${carpetHalf.toFixed(2)}-abs(x_),px=fwidth(x_)+.001;
   vec3 g=brush(vec2(x_*.36,s_*.21)),brass=vec3(.70,.475,.17);
   if(A.y>.5){
      base=mix(dye(vec3(.60,.165,.185)),dye(vec3(.755,.255,.25)),sat(.5+.9*g.r+.5*g.g));
      // A garland of blossoms down the middle.
      float cell=1.18,k=floor(s_/cell+.5),w=.16*sin(k*2.6);vec2 q=vec2(x_-w,s_-k*cell);
      float d=length(q),a=atan(q.x,q.y)+k*1.7,f=abs(fract(a*5./6.2831853)-.5)*2.,leaf=mix(.15,.275,pow(1.-f,.6))-.03*smoothstep(.25,.0,1.-f);
      float vine=abs(x_-.16*sin(s_*2.6/cell)*.9);
      base=mix(base,dye(vec3(.80,.53,.30)),1.-smoothstep(.012,.022+px,vine));
      base=mix(base,mix(dye(vec3(.90,.55,.53)),dye(vec3(.97,.80,.72)),sat(d*3.4)),1.-smoothstep(-.004,.008+px,d-leaf));
      base=mix(base,dye(vec3(.88,.66,.33)),1.-smoothstep(.048,.058+px,d));
      // Hem: two golden lines, and little arches between them.
      float hem=min(abs(e_-.075),abs(e_-.30)),arch=abs(length(vec2((fract(s_*3.4)-.5)/3.4,e_-.085))-.115);
      base=mix(base,brass*(1.05+.4*g.g),max(1.-smoothstep(.016,.026+px,hem),(1.-smoothstep(.009,.018+px,arch))*step(.09,e_)*step(e_,.29)));
      base=mix(base,dye(vec3(.45,.12,.16)),1.-smoothstep(.05,.055+px,e_));
      ao=mix(.80,1.,smoothstep(0.,.10,e_));
   }else base=mix(dye(vec3(.42,.15,.165)),dye(vec3(.53,.235,.215)),sat(.5+g.r))*(1.-.25*smoothstep(.10,.05,abs(e_-.10)));
   wrap=.14;rim=.24;spice=.15;`
const step_=.22,thick=.045,across=6
export class Carpet{
   readonly root=new T.Group()
   private cloth:T.Mesh
   private parasols:T.InstancedMesh
   private lights:T.InstancedMesh
   private tassels:T.InstancedMesh
   private shown=-1
   private posts:{at:V;yaw:number;s:number;late:number}[]=[]
   private pose=new T.Object3D()
   constructor(u:Fields){
      const b=new Draft(),rows=Math.ceil(carpet.length/step_),c=new T.Color(1,1,1),n=new V(0,1,0)
      this.root.name='The king’s carpet'
      // Two sheets, one to walk on and one for whoever looks up from below.
      for(const top of [1,0])for(let j=0;j<=rows;j++)for(let i=0;i<=across;i++)b.point(new V(),c,i/across*2-1,j/rows*carpet.length,1,top,0,n)
      b.join(0,across,rows,true);b.join((rows+1)*(across+1),across,rows)
      this.cloth=b.mesh(celPaint(u,velvet),'Carpet');this.cloth.frustumCulled=false
      ;(this.cloth.geometry.getAttribute('position') as T.BufferAttribute).setUsage(T.DynamicDrawUsage);(this.cloth.geometry.getAttribute('normal') as T.BufferAttribute).setUsage(T.DynamicDrawUsage)
      // To the left and the right float little parasols of paper, and each of
      // them carries a light.
      const paper=new Draft(),lamp=new Draft(),ribs=12
      for(const under of [0,1]){
         const k=paper.count
         for(let j=0;j<=5;j++)for(let i=0;i<=ribs*2;i++){const f=j/5,a=i*TAU/(ribs*2),r=.40*f*(i%2?.955:1),y=.24*(1-f*f)*.9-(i%2?.012*f:0)-under*.006;c.setHex(f>.72&&f<.95||f<.14?0xc25146:0xf3dcc0).multiplyScalar(i%2?.94:1.05);paper.point(new V(Math.sin(a)*r,y,Math.cos(a)*r),c,i,f,1,under,0)}
         paper.join(k,ribs*2,5,!!under)
      }
      loft(paper,[[.20,.022,.022],[.26,.03,.03],[.33,0,0]],gilt,{segments:8,steps:1})
      piping(paper,[new V(0,.22,0),new V(0,-.20,0)],.011,0x8f6544,5,1)
      loft(paper,[[-.22,.05,.05],[-.205,.085,.085],[-.185,.05,.05]],0x3c3540,{segments:10,steps:1});loft(paper,[[-.475,.03,.03],[-.455,.08,.08],[-.43,.085,.085]],0x3c3540,{segments:10,steps:1})
      piping(paper,[new V(0,-.47,0),new V(0,-.62,0)],.012,0xb8433f,4,1)
      loft(lamp,[[-.445,.075,.075],[-.38,.125,.125],[-.32,.135,.135],[-.26,.115,.115],[-.20,.065,.065]],0xffc262,{segments:12,steps:2,pigment:(q,a,y)=>q.multiplyScalar(1.18-Math.abs(y+.32)*2.2+.06*Math.cos(a*6))})
      const many=6
      for(let i=0;i<many;i++)for(const s of [-1,1]){const at=mix(1.5,carpet.length-2.6,i/(many-1)),p=carpet.at(at,s*(carpetHalf+.42));this.posts.push({at:p,yaw:i*1.3+s,s:at,late:s>0?.12:0})}
      this.parasols=new T.InstancedMesh(paper.geometry(),celPaint(u,shy+'wrap=.34;rim=.18;add=base*(.10*day+.16*(1.-day))*vec3(1.,.8,.6);'),this.posts.length)
      this.lights=new T.InstancedMesh(lamp.geometry(),celPaint(u,shy+'float lamp=mix(1.75,.46,day)*(.94+.06*sin(t*2.3+P.x*3.+P.z*2.));add=C*vec3(1.,.72,.38)*lamp;rim=.12;spice=.5;'),this.posts.length)
      // Fringe with a tassel at both ends of the cloth.
      const fringe=new Draft();for(let i=0;i<9;i++){const x=(i/8*2-1)*(carpetHalf-.06);piping(fringe,[new V(x,0,0),new V(x*1.01,-.012,.16)],.013,0xe0b25a,4,1);oval(fringe,new V(x*1.01,-.014,.18),.02,.02,.03,gilt,{segments:6,steps:4})}
      this.tassels=new T.InstancedMesh(fringe.geometry(),celPaint(u,'rim=.13;'),2)
      for(const m of [this.parasols,this.lights,this.tassels]){m.frustumCulled=false;m.userData.noClip=m.userData.noShade=true}
      this.parasols.name='Parasols along the carpet';this.lights.name='Lights along the carpet';this.tassels.name='Fringe of the carpet'
      this.root.add(this.cloth,this.parasols,this.lights,this.tassels)
   }
   // Lay the first `f` of it on its way. True when the shape has changed.
   private lay(f:number){
      if(Math.abs(f-this.shown)<1e-5)return false
      this.shown=f
      const L=carpet.length,out=f*L,R=Math.sqrt(Math.max(0,L-out)*thick/Math.PI),pos=this.cloth.geometry.getAttribute('position') as T.BufferAttribute,nor=this.cloth.geometry.getAttribute('normal') as T.BufferAttribute,rows=Math.ceil(L/step_),per=across+1
      const foot=carpet.at(out),a=carpet.at(Math.max(0,out-.15)),d=carpet.at(Math.min(L,out+.15)).sub(a).setY(0).normalize(),side=new V().crossVectors(d,up),p=new V(),n=new V()
      for(let j=0;j<=rows;j++){
         const s=j/rows*L,free=s<=out
         // On the roll: how far round, and how far out of its middle.
         const w=s-out,q=Math.min(1,w/Math.max(.001,L-out)),r=R*Math.sqrt(1-q)*.92+.03,turn=R>.02?Math.min(60,2*Math.PI*(R/thick)*(1-Math.sqrt(1-q))):0
         const e0=free?carpet.at(Math.max(0,s-.12)):a,e1=free?carpet.at(Math.min(L,s+.12)):a
         const slope=free?e1.clone().sub(e0).normalize():d
         for(let i=0;i<per;i++){
            const x=(i/across*2-1)*carpetHalf
            if(free){
               const o=carpet.at(s,x)
               p.set(o.x,o.y+.012-.014*Math.abs(i/across*2-1)**3,o.z);n.crossVectors(new V(-slope.z,0,slope.x),slope).normalize();if(n.y<0)n.negate()
            }else{
               p.copy(foot).addScaledVector(side,x).addScaledVector(d,Math.sin(turn)*r).setY(foot.y+R*.95-Math.cos(turn)*r+.02)
               n.copy(d).multiplyScalar(-Math.sin(turn)).setY(Math.cos(turn))
            }
            const k=j*per+i,m=k+(rows+1)*per
            pos.setXYZ(k,p.x,p.y,p.z);nor.setXYZ(k,n.x,n.y,n.z)
            pos.setXYZ(m,p.x-n.x*.022,p.y-n.y*.022,p.z-n.z*.022);nor.setXYZ(m,-n.x,-n.y,-n.z)
         }
      }
      pos.needsUpdate=nor.needsUpdate=true
      return true
   }
   render(t:number,rolled:number,settled:boolean,fight=0){
      const changed=this.lay(rolled),{pose}=this,out=rolled*carpet.length
      this.posts.forEach((o,i)=>{
         const e=clamp((out-o.s-o.late)/1.5)*(o.s>carpet.length-7?1-fight:1),grow=e<=0?0:1-(1-e)**3*Math.cos(e*7.5),sway=Math.sin(t*.9+i*1.7)
         pose.position.set(o.at.x+.03*sway,o.at.y+1.62+.055*Math.sin(t*1.2+i*2.1)-.5*(1-e),o.at.z+.03*Math.cos(t*.8+i));pose.rotation.set(.06*Math.sin(t*1.1+i),o.yaw+t*.16,.07*sway);pose.scale.setScalar(Math.max(.0001,grow));pose.updateMatrix()
         this.parasols.setMatrixAt(i,pose.matrix);this.lights.setMatrixAt(i,pose.matrix)
      })
      this.parasols.instanceMatrix.needsUpdate=this.lights.instanceMatrix.needsUpdate=true
      for(const [i,s] of [0,out].entries()){
         const p=carpet.at(s),e=carpet.at(clamp(s+(i?-.3:.3),0,carpet.length)),yaw=Math.atan2(p.x-e.x,p.z-e.z)
         pose.position.copy(p).setY(p.y+.02);pose.rotation.set(0,yaw,0);pose.scale.setScalar(i&&!settled?.0001:1);pose.updateMatrix();this.tassels.setMatrixAt(i,pose.matrix)
      }
      this.tassels.instanceMatrix.needsUpdate=true
      return changed
   }
}
