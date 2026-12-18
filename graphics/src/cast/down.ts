import * as T from 'three'
import {Draft} from '../art/mesh'
import {V,TAU,up,smooth,clamp,rng} from '../math'
import {celPaint} from './paint'
import type {Fields} from '../render/field'

// Quadratic arc with lenticular cross sections. Rotating the plane of
// the blade makes a fine cut edge visible as a feather folds over itself.
export function plumule(b:Draft,a:V,bend:V,c:V,width:number,depth:number,twist:number,base:number,mark=1.3,rough=.11){
 const rows=22,sides=18,k=b.count
 const tip=new V(),n=new V(),side=new V(),top=new V(),d=new V(),previous=new V()
 const q=new T.Quaternion(),warm=new T.Color(base),tint=new T.Color()
 const guide=new T.QuadraticBezierCurve3(a,bend,c)
 for(let j=0;j<=rows;j++){
    const t=j/rows,f=.5-.5*Math.cos(Math.PI*t)
    const p=guide.getPoint(f)
    guide.getTangent(f,d)
    if(j===0){
       side.copy(up)
       if(Math.abs(side.dot(d))>.92)side.set(1,0,0)
       side.addScaledVector(d,-side.dot(d)).normalize().applyAxisAngle(d,twist)
    }else{
       side.applyQuaternion(q.setFromUnitVectors(previous,d))
       side.applyAxisAngle(d,(.26*twist+.38)/rows)
    }
    top.crossVectors(d,side)
    previous.copy(d)
    const weight=Math.pow(Math.max(.00012,Math.sin(Math.PI*f)),.849)*(1.142-.41*f)
    const tapered=weight*(.93+.104*Math.cos(TAU*f))
    for(let i=0;i<=sides;i++){
       const theta=TAU*i/sides,x=Math.cos(theta),y=Math.sin(theta)
       const barb=1-rough*smooth(.4,.726,f)*(.5+.5*Math.sin(5*TAU*f+2*x))**4
       tip.copy(p).addScaledVector(side,x*weight*width*barb)
       tip.addScaledVector(top,tapered*(y*depth+.329*depth*x*x))
       tint.copy(warm).multiplyScalar(.787+.183*f+.073*y+.131*x)
       const edge=mark+.071*x-.043*Math.cos(x*10.1+1.34*f)
       n.copy(side).multiplyScalar(x*.613).addScaledVector(top,y).addScaledVector(d,(f-.42)*1.104).normalize()
       b.point(tip,tint,x,f,clamp(.64+.36*smooth(.072,.5,f)),f-edge,1,n)
    }
 }
 b.join(k,sides,rows)
}

export const down=/*glsl*/`
   wrap=.248;spice=.81;rim=.326;softShadow=.78;
   // Honey on the belly, lilac on the tips in shade.
   float blue=smoothstep(-.019,.021,A.y);
   base=mix(base,dye(mix(vec3(.075,.447,.81),vec3(.207,.794,1.),sat(.29+n.y*.54+patchUV.y*.495))),blue);
   float tip=1.-smoothstep(.04,.471,abs(dot(normalize(cameraPosition-P),n)));
   add=vec3(.098,.048,.026)*day*(1.-blue)*ao;
   add+=vec3(.16,.129,.074)*ao*tip*day*spice*(1.-blue);
   add+=mix(vec3(.012,.005,.0),vec3(.0,.084,.138),blue)*ao;
`

export const fur=/*glsl*/`
   wrap=.212;spice=.844;rim=.344;softShadow=.672;
   float velvet=.7+.3*smoothstep(-.52,.84,n.y);
   float tip=1.-smoothstep(.03,.448,abs(dot(normalize(cameraPosition-P),n)));
   float dusk=smoothstep(.18,.88,1.-day);
   float grain=texture(daubs,vec2(cos(6.283*patchUV.x),patchUV.y)).r;
   base*=.974+.062*grain;
   add=vec3(.076,.04,.023)*day*ao*velvet;
   add+=vec3(.141,.098,.039)*tip*(.48+.52*day);
   add+=vec3(.133,.077,.021)*dusk*ao;
`

// The down around the cheek and throat only breaks the contour in a few
// groups. The centre of the face is left clean for the eyes.
export function garnish(u:Fields){
 const b=new Draft(),r=rng(711)
 for(let i=0;i<18;i++){
   const a=r(.861,TAU-.861)
   const x=Math.sin(a),z=Math.cos(a)
   const h=r(.036,.079),squeeze=smooth(.026,.079,h)
   const arm=r(.089,.111)+squeeze*.015
   const p=new V(.085*x,h+.039,.014+.083*z)
   plumule(b,p,new V(x*arm,h+.027,z*arm),new V(x*arm+.008*z,h,z*arm-.008*x),r(.005,.012),.0037,1.482,0xffe6b8)
 }
 for(let i=0;i<9;i++){
   const a=r(-.943,.927),rise=.244+r(-.003,.023)
   const p=new V(.023*Math.sin(a),.217,.031*a)
   plumule(b,p,new V(1.85*p.x,rise,p.z-.012),new V(p.x*1.52,rise+.016,p.z-.041),.007,.0046,1,0xfff9e2)
 }
 return b.mesh(celPaint(u,down),'Feathering')
}

export function leaf(u:Fields,side:number){
 const b=new Draft()
 // The translucent-looking blue tips echo the seed spirit's wings.
 const c=new V(side*.035,-.03,-.293)
 plumule(b,new V(),new V(side*.048,.035,-.141),c,.047,.019,side*-.23,0xffead3,.714,.069)
 plumule(b,new V(.013*side,-.006,-.009),new V(side*.042,.012,-.119),new V(.034*side,-.042,-.22),.039,.012,side*-.33,0xffd7a5,.956)
 const ear=b.mesh(celPaint(u,down),'Azure wing')
 ear.position.set(side*.101,.164,-.029)
 return ear
}
