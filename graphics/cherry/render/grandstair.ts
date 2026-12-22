import * as T from 'three'
import {V,TAU,clamp,mix,noise,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {petal} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {pillar} from '../stage/crag'
import {court,grand,grandHalf,landing,slabAt,slabs} from '../stage/terraces'

// The grand stair of the king: thirty-six slabs of pale stone with four steps
// on each. Until the waltz calls them they drift round his rock, and then they
// fly in one after the other. How far each has come is worked out here, and
// the rest in the vertex shader: a slab knows its place in the row, where that
// is, and which way round it idles.
const treads=4,long=grand.length/slabs
class Flying extends Draft{
   pivot:number[]=[];home:number[]=[];rank:number[]=[]
   seal(rank:number,pivot:V,home:[number,number,number,number]){while(this.rank.length<this.count){this.rank.push(rank);this.pivot.push(pivot.x,pivot.y,pivot.z);this.home.push(...home)}}
   build(paint:T.Material,name:string,depth:T.Material){
      const g=this.geometry()
      g.setAttribute('pivot',new T.Float32BufferAttribute(this.pivot,3));g.setAttribute('home',new T.Float32BufferAttribute(this.home,4));g.setAttribute('rank',new T.Float32BufferAttribute(this.rank,1))
      const m=new T.Mesh(g,paint);m.name=name;m.customDepthMaterial=depth
      m.frustumCulled=false;m.userData.noClip=true
      return m
   }
}
const declare=`attribute vec3 pivot;attribute vec4 home;attribute float rank;uniform float due[${slabs}],sour;\n`
const fly=/*glsl*/`
   float k_=due[int(rank+.5)],in_=k_*k_*(3.-2.*k_),off_=1.-in_;
   float a_=home.x+t*.045,g_=off_*(home.w+t*(.11+.05*sin(rank*2.4)));
   vec3 idle_=vec3(${court.x.toFixed(2)}+cos(a_)*home.y,home.z+.9*sin(t*.5+rank*1.7),${(-court.n).toFixed(2)}-sin(a_)*home.y);
   vec3 p_=P-pivot;
   float c_=cos(g_),s_=sin(g_),tilt_=off_*.22*sin(t*.4+rank);
   p_=vec3(c_*p_.x+s_*p_.z,p_.y+tilt_*p_.x,c_*p_.z-s_*p_.x);
   P=p_+mix(idle_,pivot,in_)+vec3(0.,6.8*in_*off_+.05*sour*sin(t*37.+rank*2.),0.);`
export function grandStair(u:Fields){
   const root=new T.Group(),due={value:Array.from({length:slabs},()=>0)},sour={value:0},warm={value:.3},plate=new Flying(),rock=new Flying(),trim=new Flying(),r=rng(3607),c=new T.Color()
   root.name='Grand stair'
   const depth=new T.ShaderMaterial({uniforms:{t:u.t,due,sour},side:T.DoubleSide,colorWrite:false,
      vertexShader:declare+'uniform float t;void main(){vec3 P=position;'+fly+'gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}',fragmentShader:'void main(){}'})
   for(let i=0;i<slabs;i++){
      const s=slabAt(i),mid=grand.at(s),a=grand.at(Math.max(0,s-.3)),b=grand.at(Math.min(grand.length,s+.3)),d=b.clone().sub(a).setY(0).normalize(),q=new V().crossVectors(up,d).normalize()
      // The landing has a stone of its own, broad enough for two.
      const under=mid.distanceTo(new V(landing.x,landing.y,-landing.n))<landing.r-.5
      const home:[number,number,number,number]=[i*2.39996,court.w+5.2+r(0,5.4),court.y-7-r(0,21),r(0,TAU)],half=grandHalf+r(-.05,.10),first=s-long/2+.035,last=s+long/2-.035
      if(under)continue
      const on=(at:number,side:number,drop:number)=>{const f=at-s;return mid.clone().addScaledVector(d,f).addScaledVector(q,side).setY(grand.at(at).y-drop)}
      for(let j=0;j<treads;j++){
         const f0=mix(first,last,j/treads),f1=mix(first,last,(j+1)/treads),y=grand.at((f0+f1)/2).y,low=j?grand.at((f0+f0-(f1-f0))/2).y:y-.34,n=8
         // The tread, worn in the middle, and the riser before it.
         const k=plate.count
         for(const [e,h,lit] of [[f0,low-.02,.62],[f0,y-.035,.84],[f0+.03,y,1.04],[f1+.02,y,.94]] as const)for(let m=0;m<=n;m++){
            const x=(m/n*2-1),rim=smooth(.93,1,Math.abs(x)),p=on(e,x*half,0).setY(h-.030*(1-x*x)*Number(h>=y-.04)-.05*rim)
            c.setHex(0xf2d3ae).multiplyScalar(lit*mix(.90,1.08,noise(i*3.1+m*.9,j*2.7+e)))
            plate.point(p,c,x*half,e,mix(.62,1,smooth(.7,1,lit)),i*.37,.25+.5*rim)
         }
         plate.join(k,n,3,true)
         for(const side of [-1,1]){
            const e=plate.count
            for(const [at,h] of [[f0,y-.05],[f1+.02,y-.05],[f1+.02,y-.62],[f0,y-.62]] as const){c.setHex(0xd6b08e).multiplyScalar(h>y-.1?.95:.62);plate.point(on(at,side*half,0).setY(h),c,at,h,h>y-.1?1:.6,i*.37,.3)}
            plate.quad(e,e+1,e+2,e+3)
         }
         // A line of light along the edge of every step.
         const e=trim.count
         for(const [at,h] of [[f0+.035,y+.008],[f0+.085,y+.008]] as const)for(let m=0;m<=n;m++){const x=(m/n*2-1)*.90;trim.point(on(at,x*half,0).setY(h-.030*(1-x*x)),c.setHex(j%2?0xffc9a0:0xf3a2ad),x,m/n,1,i,0)}
         trim.join(e,n,1,true)
      }
      for(const [e,h,shade] of [[first,1,.55],[last,1,.5]] as const){const k=plate.count,y=grand.at(e).y;for(const [x,g] of [[-1,.05],[1,.05],[1,.70],[-1,.70]] as const){c.setHex(0xd6b08e).multiplyScalar(shade*h);plate.point(on(e,x*half,0).setY(y-g-(e===last?-.10:.10)),c,x,g,.7,i*.37,.3)}plate.quad(k,k+1,k+2,k+3)}
      // Rough rock below, as if each had been broken out of the king's own.
      const y=mid.y
      for(let j=0;j<5;j++){const f=j/4-1/2,p=on(clamp(s+r(-.3,.3)*long,first,last),f*half*1.45,0);pillar(rock,p,y-.30-.10*Math.abs(f),y-r(.8,1.05)-.75*(1-Math.abs(f)*1.7)*r(.6,1),r(.42,.58),new V(-q.x*f*.4,0,-q.z*f*.4),r,.3,r(),r(.95,1.15))}
      // Petals of brass let into the second step.
      if(i%3===1)for(let j=0;j<5;j++){
         const a0=j*TAU/5,e=q.clone().multiplyScalar(Math.sin(a0)).addScaledVector(d,Math.cos(a0)),w=q.clone().multiplyScalar(Math.cos(a0)).addScaledVector(d,-Math.sin(a0)),p=on(mix(first,last,.625),0,0);p.y=grand.at(mix(first,last,.625)).y-.022
         petal(trim,p.clone().addScaledVector(e,.03),p.clone().addScaledVector(e,.155),w.multiplyScalar(.055),0xffdf9a,new V(0,.006,0))
      }
      for(const b_ of [plate,rock,trim])b_.seal(i,mid,home)
   }
   const extra={due,sour,warm},dress=(m:T.ShaderMaterial,more='')=>{m.vertexShader=declare+m.vertexShader;m.fragmentShader=more+m.fragmentShader;return m}
   root.add(plate.build(dress(celPaint(u,/*glsl*/`
         vec3 g=brush(patchUV*vec2(.42,.31)+A.y*3.1),h=brush(patchUV.yx*1.35+A.y);
         base*=.88+.26*g.r+.12*h.g;
         base=mix(base,base*dye(vec3(.86,.79,.86)),smoothstep(.5,.8,h.b)*.45);
         base=mix(base,dye(vec3(.52,.53,.32))*(.75+.5*g.g),.75*sat(A.z*1.1*smoothstep(.48,.80,g.b+.2*n.y)));
         rim=.16;wrap=.14;`,extra,fly+'\n N=normalize(vec3(c_*N.x+s_*N.z,N.y,c_*N.z-s_*N.x));')),'Slabs of the grand stair',depth),
      rock.build(dress(celPaint(u,/*glsl*/`
         vec3 g=brush(P.xz*.0+patchUV*vec2(.5,1.7)+A.y*7.),h=brush(vec2(A.y*11.+patchUV.x,patchUV.y*3.));
         base=dye(vec3(.535,.475,.45))*C.r*(.70+.40*g.r+.24*h.g);
         base=mix(base,dye(vec3(.45,.48,.29)),A.z*smoothstep(.4,.8,g.g));
         rim=.15;wrap=.08;`,extra,fly+'\n N=normalize(vec3(c_*N.x+s_*N.z,N.y,c_*N.z-s_*N.x));')),'Rock of the grand stair',depth),
      trim.build(dress(celPaint(u,'add=C*warm*(.75+.25*sin(t*2.-A.y*.55));rim=.12;wrap=.4;',extra,fly),'uniform float warm;\n'),'Light on the grand stair',depth))
   root.children[2].userData.noShade=true
   // How many have been called, and of how many the bells have spoken.
   let last=-1
   root.userData.call=(called:number,row:number,shiver:number,light:number,dt:number)=>{
      const jump=last<0||Math.abs(called-last)>.3,ahead=clamp((called-last)*slabs/Math.max(.004,dt)*1.05,3,9),list=due.value
      last=called;sour.value=shiver;warm.value=light
      for(let i=0;i<slabs;i++){
         const on=i<row*slabs/3&&called*slabs>i-ahead,goal=Number(on)
         list[i]=jump?Number(called*slabs>i):goal>list[i]?Math.min(1,list[i]+dt/1.02):Math.max(goal,list[i]-dt/.8)
      }
   }
   return root
}
