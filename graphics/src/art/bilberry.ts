import * as T from 'three'
import {V,TAU,mix,clamp,rng,up,zAxis} from '../math'
import {Draft} from './mesh'
import {sweep,ring} from './sweep'
import {axes,loft,oval} from './loft'
import {material} from '../render/surface'
import type {Fields} from '../render/field'

function sprigMaterial(u:Fields,body:string){
 const m=material(u,body)
 m.vertexShader=m.vertexShader.replace('gl_Position=projectionMatrix',`
   float gust=.95*sin(dot(P.xz,vec2(.88,.54))-t*1.9)+.56*sin(P.x*2.83-t*1.16);
   float flutter=.29*sin(t*3.71+P.z*4.27+P.x*3.9);
   vec3 motion=vec3(.6*gust+flutter,.28*gust-.48*flutter,.47*gust+flutter);
   P+=A.y*motion*wind;
   gl_Position=projectionMatrix`)
 return m
}
export class Bilberry {
 twigs=new Draft()
 leaves=new Draft()
 berries=new Draft()
 dryWood=new T.Color(0x593e2a)
 reed=new T.Color(0x646524)
 calyx=new T.Color(0x302245)
 random
 constructor(seed:number){this.random=rng(seed)}
 stem(a:V,b:V,c:V,thickness:number,bend=0,mature=false){
    const color=mature?this.dryWood:this.reed
    sweep(this.twigs,[ring(a,thickness*1.46),ring(b,thickness),ring(c,thickness*.73)],color,{sides:mature?9:5,divisions:mature?7:4,cavity:.62,bend})
 }
 leaf(start:V,end:V,radius:number,roll:number,shade:number,bend=.027){
    const r=this.random
    const b=this.leaves,k=b.count
    const direction=new V().subVectors(end,start).normalize()
    const broadside=new V().crossVectors(direction,zAxis)
    if(broadside.length()<.08)broadside.crossVectors(direction,up)
    broadside.normalize().applyAxisAngle(direction,roll)
    const face=new V().crossVectors(broadside,direction)
    const curvature=r(-.76,.41),bendDown=r(.23,.87),curl=r(-.57,.57)
    const length=end.distanceTo(start)
    const id=r()
    const hue=clamp(.285*id+.62*shade)
    const low=new T.Color(0x173828).lerp(new T.Color(0x566024),hue)
    const tip=new T.Color(0x446738).lerp(new T.Color(0xa6af29),hue)
    const rows=10,cols=4,p=new V(),c=new T.Color(),spine=new V()
    for(let i=0;i<=rows;i++){
       const v=i/rows,bulge=4*v*(1-v)
       const g=Math.max(0,Math.sin(Math.PI*(v+.085*bulge)))
       const wid=radius*Math.pow(g,.737)*(i%2?.98:1.056)
       spine.copy(start).lerp(end,v).addScaledVector(up,length*bulge*.145*bendDown)
       spine.addScaledVector(broadside,radius*curvature*bulge*.382)
       for(let j=0;j<=cols;j++){
          const x=2*j/cols-1
          const fold=.113*(1-Math.abs(x))-.163*Math.abs(x)+curl*(v-.36)*x
          p.copy(spine).addScaledVector(broadside,x*wid).addScaledVector(face,wid*(fold+.39*bulge))
          c.copy(low).lerp(tip,.252+.61*v+.057*x)
          b.point(p,c,x,v,mix(.71,.98,Math.sqrt(v)),bend*v*v,id)
       }
    }
    b.join(k,cols,rows)
 }
 fruit(center:V,radius:number,north:V,id:number,bend=.007){
   const r=this.random
   const frame=axes(north)
   const width=radius*r(.9,1.097),h=radius*r(.93,1.12)
   const body=new T.Color(0x384294).lerp(new T.Color(0x5475c5),r(.13,.97))
   const b=this.berries
   loft(b,[
     [-.775*h,0,0],[-.956*h,.43*width,.42*width],[-.751*h,.757*width,.718*width],
     [-.114*h,.992*width,.98*width],[.371*h,.96*width,.92*width],[.799*h,.704*width,.689*width],
     [.968*h,.358*width,.379*width],[.87*h,0,0],
   ],body,{steps:2,segments:17,origin:center,rotation:frame,
      deform:(v,a,_,f)=>{const d=1+.029*Math.cos(a*5+f*3.2+id);v.x*=d;v.z*=d},
      mask:(_,__,v)=>[.63+.31*Math.sin(v*Math.PI),bend,id],
      pigment:(c,a,_,s)=>{c.multiplyScalar(.42+.64*s+.096*Math.cos(a*3+id)).lerp(new T.Color(0xa3bbef),.191*s*s)}
   })
   const pole=new V().copy(center).addScaledVector(north,-h*.884)
   oval(b,pole,.233*radius,.076*h,.235*radius,this.calyx,{steps:4,segments:10,rotation:frame,mask:()=>[.63,bend,-1]})
   const base=b.count
   for(let j=0;j<2;j++)for(let i=0;i<11;i++){
      const a=i*TAU/10,scale=j===0?.286:i%2?.19:.346
      const v=new V(Math.cos(a)*width*scale,h*(j===0?-.891:i%2?-.987:-1.128),Math.sin(a)*width*scale)
      b.point(v.applyQuaternion(frame).add(center),this.calyx,i/10,j,.73,bend,-.1)
   }
   b.join(base,10,1)
 }
 bunch(parent:V,centers:V[],scale:number,bend=.007){
    const r=this.random
    const mean=new V()
    for(const q of centers)mean.add(q)
    mean.multiplyScalar(1/centers.length)
    const mid=parent.clone().lerp(mean,.347)
    mid.x+=r(-.018,.018)
    this.stem(parent,parent.clone().lerp(mid,.49).add(new V(.009,0,.006)),mid,scale*.126,bend*.5,true)
    for(const c of centers){
       const stem=c.clone().lerp(mid,.469).add(new V(r(-.025,.025),.021,r(-.023,.032)))
       const n=new V().subVectors(stem,c).normalize()
       this.stem(mid,stem,c,scale*.066,bend)
       this.fruit(c,scale,n,r(),bend)
    }
 }
 addTo(group:T.Group,u:Fields){
   const wood=sprigMaterial(u,`
     base=C*(.74+.4*patchUV.x);
     rough=.988;rim=.13;
   `)
   const leaf=sprigMaterial(u,`
     float x=abs(patchUV.x),v=patchUV.y;
     float midrib=1.-smoothstep(.005,.032+.013*fwidth(patchUV.x),x);
     float spacing=abs(fract((v-x*.219+.126*x*x)*6.29)-.5);
     float veins=(1.-smoothstep(.015,.048+fwidth(v),spacing))*(1.-smoothstep(.69,1.,x));
     vec3 dyePatch=brush(P.xy*.92+P.z*vec2(.81,.29));
     base=C*(.96+.23*dyePatch.r+.08*sign(patchUV.x));
     base+=vec3(.104,.071,.015)*(midrib+.28*veins)*(.31+.66*sat(v*8.));
     float sunward=sat(dot(normalize(P-cameraPosition),keyLight));
     thin=.44+.616*sunward;
     rough=.993;rim=.146;
     float lit=underLeaf(P+.014*sun,n);
     float leafTop=smoothstep(10.64,11.6,P.y);
     float grazing=sat(.46+dot(normalize(P-cameraPosition),sun)*.45);
     float hue=.75+.51*A.z;
     base*=mix(vec3(.61,1.,.58),vec3(.81,.593,.267),leafTop)*hue;
     float facing=dot(n,sun);
     float reflected=smoothstep(-.11,.43,facing);
     float back=transmission*(.071+.206*abs(facing)+.196*x*x);
     float mid=1.-smoothstep(-.13,.074,facing);
     add=lightColour()*mix(lit,.41*lit,leafTop)*day*(base*(reflected+back)+vec3(.106,.136,.008)*back*(.36+v+.13*A.z)*mid);
     add+=vec3(.028,.009,0.)*day*gold*sunward;
     add+=lightColour()*sat((1.-leafTop)*(.063+.38*lit))*grazing*base;
     add+=day*vec3(.031,.055,.004)*grazing*(1.-leafTop)*transmission*sat(A.z+.16)*sat(facing+.33)*1.29;
   `)
   const berry=sprigMaterial(u,`
     vec3 bruise=brush(P.xy*3.2+P.z*.44);
     float dust=smoothstep(.07,.25,bruise.g);
     if(A.z>=0.){
       float tint=smoothstep(.19,.72,n.y+bruise.b*.64);
       base=C*(1.+.26*bruise.r)+vec3(.018,.018,.043)*dust;
       vec3 v=normalize(cameraPosition-P);
       float edge=1.-smoothstep(.04,.183,abs(dot(v,n)));
       float rimLight=smoothstep(-.253,.098,dot(n,sun));
       float lit=mix(.45,1.,underLeaf(P+sun*.016,n));
       add=day*(vec3(.041,.06,.143)*tint+vec3(.013,.004,.037));
       add+=lightColour()*lit*(edge*rimLight*1.01+vec3(.119,.181,.341)*rimLight*.74);
       add+=day*vec3(.037,.012,.056)*sat(-n.y)*lit;
       add+=day*vec3(.026,.044,.064)*sat(.21+n.y)*lit*1.733;
     }
     rough=.99;rim=.047;
   `)
   leaf.fragmentShader=leaf.fragmentShader.replace("air(colour,P),0.", "air(colour,P),1.")
   group.add(this.twigs.mesh(wood,'Berry stalks'),this.leaves.mesh(leaf,'Bilberry leaves'),this.berries.mesh(berry,'Powder blue berries'))
 }
}
