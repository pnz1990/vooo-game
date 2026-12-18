import * as T from 'three'
import {Draft} from '../art/mesh'
import {blade,flower,pad} from '../art/petals'
import {V,TAU,rng,up} from '../math'
import {material} from '../render/surface'
import {sweep,ring} from '../art/sweep'
import type {Fields} from '../render/field'
import type {Solids} from './solids'

const bladePaint=/*glsl*/`
   vec4 ribbon=texture(randomField,P.xz*.136);
   base=C*(.81+.28*ribbon.g+.06*patchUV.y);
   thin=.72;
   rim=.27;
   rough=.81;
`
function lilyMaterial(u:Fields){
 const m=material(u,bladePaint)
 m.vertexShader='uniform sampler2D swell;\nuniform float waves;\n'+m.vertexShader.replace('gl_Position=projectionMatrix',`
   float lift=textureLod(swell,P.xz/18.,.0).r-.5;
   P.y+=lift*.20253*waves*(.343+wind);
   gl_Position=projectionMatrix`)
 return m
}

export function reedsMaterial(u:Fields){
 const m=material(u,bladePaint)
 m.vertexShader=m.vertexShader.replace('gl_Position=projectionMatrix',`
   float w=dot(P.xz,vec2(.84,.42));
   float a=wind*A.y;
   float underwater=1.-smoothstep(-.32,.02,P.y);
   float push=.15*sin(w-1.6*t)+.041*cos(w*4.7-t*3.3);
   push+=underwater*(.15*sin(w*.713+t*2.07+P.y)+.13);
   P.xz+=a*push*vec2(1.,.426);
   P.y-=a*push*push*.72;
   gl_Position=projectionMatrix`)
 return m
}

export function littoral(u:Fields,solids:Solids){
 const r=rng(304603),group=new T.Group()
 const floating=new Draft(),sedges=new Draft(),beds=new Draft(),spike=new Draft()
 const green=new T.Color(0x365422)
 function clump(x:number,z:number,h:number,below=false){
   const base=solids.top(x,z)
   if(base>1.03||base<-4.09)return
   const mass=r(.046,.138)
   const n=Math.floor(r(10,21))
   const sunny=new T.Color(below?0x81ac55:r()>.49?0xadbd28:0x86a837)
   for(let i=0;i<n;i++){
      const a=r(.0,TAU),len=h*r(.58,1.25)
      const v=new V(Math.cos(a),0,Math.sin(a))
      const p=new V(x,base-.04,z).addScaledVector(v,r(0,mass))
      const tip=p.clone().addScaledVector(v,len*r(.09,.87))
      tip.y+=len
      const bowed=new V(r(-.102,.104)*len,r(.117,.21)*len,0).addScaledVector(v,-len*.081)
      const width=new V().crossVectors(up,v).multiplyScalar(len*r(.014,.043))
      blade(below?beds:sedges,p,tip,bowed,width,green,sunny,{rows:5,cols:1,taper:-.836,wind:len*.71})
   }
   if(!below&&r()>.64){
      const y=h*r(1.1,1.5)
      const start=new V(x,base,z),end=new V(x+r(-.19,.19),base+y,z+r(-.17,.17))
      sweep(spike,[ring(start,.01),ring(end,.0061)],green,{sides:4})
      sweep(spike,[ring(end,.013),ring(end.clone().addScaledVector(up,.031),.028),ring(end.clone().addScaledVector(up,.155),.024),ring(end.clone().addScaledVector(up,.178),.006)],new T.Color(0x854320),{sides:7})
   }
 }
 for(const [x,z,h,num] of [[-16.39,-20.11,.78,19],[-17.8,-21.52,1.23,9],[-16.17,-22.47,.63,8],[-10.67,-19.82,.61,16],[-9.21,-22.32,1.27,14],[-8.75,-24.45,.87,13],[-16.96,-24.01,.58,7]]){
   for(let i=0;i<num;i++)clump(x+r(-.54,.63),z+r(-.73,.66),h*r(.6,1.53))
 }
 for(let i=0;i<285;i++){
    const x=r(-22,-7.1),z=r(-28.65,-14.43)
    const h=solids.top(x,z)
    if(h<-.36)clump(x,z,Math.min(-h*.57,r(.164,.791)),true)
 }
 const sites:V[]=[]
 function lilypad(x:number,z:number,size:number,hasFlower:boolean){
    if(solids.top(x,z)>-.11)return
    if(sites.some(p=>Math.hypot(p.x-x,p.z-z)<size+p.y-.02))return
    sites.push(new V(x,size,z))
    const o=new V(x,r(.024,.039),z)
    pad(floating,o,size,r(0,TAU),r()>.57?0x79a936:0x478654)
    if(hasFlower){
      const base=o.clone().addScaledVector(up,size*.22)
      const n=new V(r(-.19,.19),1,r(-.289,.295)).normalize()
      const colour=r()>.58?0xffacc2:0xfff9ea
      flower(floating,base,n,size*.61,11,0xffdc6a,colour,.482,1)
      flower(floating,base,n,size*.427,9,0xffd624,0xfffbea,1.05,2)
      flower(floating,base,n,size*.239,8,0xff9517,0xffd83e,1.12,.1)
      const foot=new V(x,solids.top(x,z),z)
      sweep(spike,[ring(foot,.007),ring(foot.clone().lerp(base,.51).add(new V(-.073,0,.054)),.01),ring(base,.008)],green,{sides:5,divisions:6})
    }
 }
 for(const [x,z,radius] of [[-15.28,-20.79,.266],[-15.46,-21.54,.214],[-10.78,-21.34,.301],[-10.32,-23.32,.22],[-12.44,-20.26,.172],[-15.56,-23.38,.239]]){
   lilypad(x,z,radius,true)
   for(let i=0;i<28;i++){
      const a=r(0,TAU),s=r(.22,.953)
      lilypad(x+Math.cos(a)*s,z+Math.sin(a)*s,r(.087,.209),r()>.87)
   }
 }
 group.name='Water gardens'
 group.add(floating.mesh(lilyMaterial(u),'Water lilies'),spike.mesh(material(u,bladePaint),'Reed heads'),
   sedges.mesh(reedsMaterial(u),'Sedges'),beds.mesh(reedsMaterial(u),'Eelgrass'))
 return group
}
