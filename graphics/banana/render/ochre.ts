import * as T from 'three'
import {TAU,V,clamp,mix,smooth} from '../../src/math'
import {setLight,type Fields} from '../../src/render/field'
import type {LightStudy} from '../../src/state'
import {bodies,gable,grates,hall,pit,tide,ways,windows,Slope,type Body} from '../stage/plan'
import type {Lamp} from '../stage/lamps'

// The factory has its long side to the harbour in the north, and the sun goes
// by outside of it from morning to evening. So all day long there are beams
// in the hall, first slanting down towards the west, then towards the east.
export const dawnHour=9.4
export const bearingAt=(hour:number)=>.78-(hour-dawnHour)*TAU/24
export function setDay(u:Fields,state:LightStudy,time:number,cycling:boolean){
   setLight(u,state,time,cycling)
   const height=.74*Math.sin((18-state.hour)*TAU/24),level=Math.sqrt(1-height*height),a=bearingAt(state.hour)
   ;(u.sun.value as V).set(level*Math.sin(a),height,-level*Math.cos(a))
   const day=u.day.value=smooth(-.2,.05,height),night=1-day
   u.gold.value=(1-smooth(.08,.56,height))*smooth(-.2,-.01,height)
   // What makes the shadows is the sun itself, only never quite so low, or
   // the beams would not reach the floor any more. The moon stands where the
   // sun has been, so the windows never go blind.
   const key=u.keyLight.value as V,b=night>.5?.35*Math.sin((state.hour-24)*.5):clamp(a,-1.02,.9)
   const h=mix(.60,clamp(height,.44,.62),day),l=Math.sqrt(1-h*h)
   key.set(Math.sin(b)*l,h,-Math.cos(b)*l).normalize()
   u.exposure.value=state.exposure+.42*night
   u.shadow.value=state.shadow*(1-2.1*night*day)
}

// One coarse picture of the light in the hall and round it: what the lamps
// give, as its square root, and in the alpha how much of the windows can be
// seen from there. Every paint reads it once.
export const cell=2.5
export const volume={x:-7,y:-11,z:-87,w:48,h:28,d:48}
const solidAt=()=>{
   // Which cells of a finer grid are full.
   const c=1.25,nx=volume.w*2,ny=volume.h*2,nz=volume.d*2,full=new Uint8Array(nx*ny*nz)
   const fill=(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number)=>{
      const lo=(v:number,o:number)=>Math.max(0,Math.ceil((v-o)/c-.5)),hi=(v:number,o:number,n:number)=>Math.min(n-1,Math.floor((v-o)/c-.5))
      for(let k=lo(z0,volume.z);k<=hi(z1,volume.z,nz);k++)for(let j=lo(y0,volume.y);j<=hi(y1,volume.y,ny);j++)for(let i=lo(x0,volume.x);i<=hi(x1,volume.x,nx);i++)full[i+nx*(j+ny*k)]=1
   }
   const slim=(b:Body)=>b.y1-b.y0<1.2?[b.y0-.35,b.y1+.35]:[b.y0,b.y1]
   for(const b of bodies)if(!b.when&&!b.unless){
      // The walls themselves have windows in them, and the light starts there.
      if(b.look==='none'&&(b.thin||b.y0<0&&b.y1>40))continue
      const [y0,y1]=slim(b);fill(b.x0,b.x1,y0,y1,-b.n1,-b.n0)
   }
   for(const w of ways)if(w.half<20&&!w.stairs){
      const s=new Slope(w),p=new V()
      for(let d=0;d<=s.long;d+=.6){s.point(d,0,p);fill(p.x-w.half*Math.abs(s.dn)-.2,p.x+w.half*Math.abs(s.dn)+.2,p.y-.8,p.y+.2,p.z-w.half*Math.abs(s.dx)-.2,p.z+w.half*Math.abs(s.dx)+.2)}
   }
   return (x:number,y:number,z:number)=>{
      const i=Math.floor((x-volume.x)/c),j=Math.floor((y-volume.y)/c),k=Math.floor((z-volume.z)/c)
      return i>=0&&j>=0&&k>=0&&i<nx&&j<ny&&k<nz&&full[i+nx*(j+ny*k)]===1
   }
}
const within=(x:number,y:number,z:number)=>x>hall.x0-.6&&x<hall.x1+.6&&Math.abs(z)<hall.n+.6&&y<hall.eaves+1+Math.max(0,hall.n-Math.abs(z))/3
// Down in the cellar, where the lamps of the hall do not reach.
const sunken=(x:number,y:number,z:number)=>y<10.8&&x>20.6&&!(z>-pit.n1-1&&x<pit.x1+1&&x>pit.x0-1)
export function hallVolume(lamps:readonly Lamp[]){
   const {x,y,z,w,h,d}=volume,light=new Float32Array(w*h*d*3),open=new Float32Array(w*h*d).fill(1),full=solidAt()
   const inside=(o:{x:number;y:number;n:number})=>within(o.x,o.y,-o.n)
   for(const o of lamps){
      const r=o.reach,home=inside(o),deep=sunken(o.x,o.y,-o.n)
      const i0=Math.max(0,Math.floor((o.x-r-x)/cell)),i1=Math.min(w-1,Math.ceil((o.x+r-x)/cell)),j0=Math.max(0,Math.floor((o.y-r-y)/cell)),j1=Math.min(h-1,Math.ceil((o.y+r-y)/cell)),k0=Math.max(0,Math.floor((-o.n-r-z)/cell)),k1=Math.min(d-1,Math.ceil((-o.n+r-z)/cell))
      for(let k=k0;k<=k1;k++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
         const px=x+(i+.5)*cell,py=y+(j+.5)*cell,pz=z+(k+.5)*cell
         if(within(px,py,pz)!==home||home&&sunken(px,py,pz)!==deep)continue
         const d2=(px-o.x)**2+(py-o.y)**2+(pz+o.n)**2,f=1-d2/(r*r)
         if(f<=0)continue
         const e=o.power*f*f/(2.6+d2),q=3*(i+w*(j+h*k))
         for(let c=0;c<3;c++)light[q+c]+=o.ink[c]*e
      }
   }
   // Eleven windows and the strip along the ridge, each asked whether it can
   // be seen from here, and how large it is.
   const eyes:[number,number,number,number,number,number][]=[]
   for(const o of windows)for(const f of [.25,.78])eyes.push([o.x,mix(o.y0,o.y1+1,f),-hall.n+.4,0,1,40])
   for(const o of gable)eyes.push([hall.x1-.4,31,-o.n,-1,0,60])
   for(let i=0;i<4;i++)eyes.push([14+28*i,54,0,0,0,46])
   for(let k=0;k<d;k++)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const px=x+(i+.5)*cell,py=y+(j+.5)*cell,pz=z+(k+.5)*cell
      if(!within(px,py,pz))continue
      if(sunken(px,py,pz)){open[i+w*(j+h*k)]=0;continue}
      let sum=0
      for(const [ex,ey,ez,nx,nz,area] of eyes){
         const dx=ex-px,dy=ey-py,dz=ez-pz,d2=dx*dx+dy*dy+dz*dz,l=Math.sqrt(d2)
         const face=nx||nz?Math.max(.12,(-dx*nx-dz*nz)/l):Math.max(.1,dy/l)
         const steps=Math.ceil(l/1.3)
         let clear=1
         for(let s=1;s<steps-1&&clear>.1;s++){const t=(s+.4)/steps;if(full(px+dx*t,py+dy*t,pz+dz*t))clear*=.42}
         sum+=clear*area*face/(d2+90)
      }
      open[i+w*(j+h*k)]=clamp(1-Math.exp(-sum*.62))
   }
   // A little of it finds its way round every corner.
   const soft=new Float32Array(open)
   for(let k=1;k<d-1;k++)for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
      const q=i+w*(j+h*k)
      if(!within(x+(i+.5)*cell,y+(j+.5)*cell,z+(k+.5)*cell))continue
      let s=2*open[q],m=2
      for(const o of [1,-1,w,-w,w*h,-w*h])if(open[q+o]<1){s+=open[q+o];m++}
      soft[q]=s/m
   }
   const bytes=new Uint8Array(w*h*d*4)
   for(let i=0;i<open.length;i++){
      for(let c=0;c<3;c++)bytes[4*i+c]=255*Math.sqrt(clamp(light[3*i+c]/8))
      bytes[4*i+3]=255*soft[i]
   }
   const map=new T.Data3DTexture(bytes,w,h,d)
   map.magFilter=map.minFilter=T.LinearFilter
   map.needsUpdate=true
   return map
}
export function ochre(lamps:readonly Lamp[]):Fields{
   return {hallVolume:{value:hallVolume(lamps)},hallMin:{value:new V(volume.x,volume.y,volume.z)},hallSpan:{value:new V(volume.w*cell,volume.h*cell,volume.d*cell)},lamped:{value:0},inhall:{value:1},lake:{value:new T.Vector4(tide.high,1,0,0)},grate:{value:grates.map(o=>new V(o.x,-o.n,o.half))}}
}
// Everything that takes light or fades into the distance does it the way it
// is done here.
export function ochred(scene:T.Object3D,bank:Fields){
   const seen=new Set<T.ShaderMaterial>()
   scene.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      for(const m of (o.userData.paints??[o.material].flat()) as T.Material[])if(m instanceof T.ShaderMaterial&&!seen.has(m)){
         seen.add(m)
         if(m.defines?.BRICK!==undefined||!/paintedLight\(|horizonTint\(|air\(/.test(m.fragmentShader))continue
         m.defines={...m.defines,BRICK:1}
         m.fragmentShader=m.fragmentShader.replace(/if\(isMirror\*P\.y<-[\d.]+\)discard;/,'')
         Object.assign(m.uniforms,bank)
         m.needsUpdate=true
      }
   })
}

// The beams. A point in the hall is lit when the line from it to the sun goes
// through a window, and all the windows are in one wall. So a beam is a box
// that leans over, and how much of it lies between the eye and the wall can
// be worked out without walking there step by step.
export const beams=/*glsl*/`
   uniform vec4 pane[10];
   uniform float ajar;
   uniform vec4 lake;
   uniform vec3 grate[5];
   const vec2 lean=vec2(.16,.10);
   float chord(vec2 a,vec2 b,vec4 w,float far){
      vec2 inv=1./(b+vec2(step(abs(b.x),1e-5),step(abs(b.y),1e-5))*1e-5),u=(w.xz-a)*inv,v=(w.yw-a)*inv;
      vec2 lo=min(u,v),hi=max(u,v);
      return max(0.,min(min(hi.x,hi.y),far)-max(max(lo.x,lo.y),0.));
   }
   // Down there: five shafts of light that lean over, and a glow that lies on
   // the lake like mist.
   vec3 shafts(vec3 ray,float far){
      vec3 o=cameraPosition,ry=vec3(abs(ray.x)<1e-4?1e-4:ray.x,abs(ray.y)<1e-4?1e-4:ray.y,abs(ray.z)<1e-4?1e-4:ray.z);
      // Between the walls of the cave, and between its floor and its ceiling.
      vec3 inv=1./ry,u=(vec3(21.,-7.4,-29.4)-o)*inv,v=(vec3(108.,11.,7.6)-o)*inv,lo=min(u,v),hi=max(u,v);
      float a=max(0.,max(max(lo.x,lo.y),lo.z)),b=min(far,min(min(hi.x,hi.y),hi.z));
      vec3 sum=vec3(0.);
      if(b>a){
         float k=.62,h=max(0.,o.y+ry.y*a-lake.x),s=ry.y*k,l=b-a;
         float mist=exp(-k*h)*(abs(s*l)<1e-3?l:(1.-exp(-clamp(s*l,-9.,9.)))/s);
         float drift=.55+.9*texture(randomField,(o.xz+ray.xz*min(b,30.))*.011+t*.0021).g;
         sum+=vec3(.205,.122,.030)*min(mist,22.)*.060*drift*lake.y;
      }
      vec3 light=mix(vec3(.10,.15,.36),mix(vec3(1.,.80,.50),vec3(1.12,.60,.24),gold),day);
      float all=0.;
      for(int i=0;i<5;i++){
         // In a frame that leans with it, it is a square post.
         vec2 p=o.xz-grate[i].xy-lean*(11.-o.y),d=ray.xz+lean*ray.y;
         d+=vec2(step(abs(d.x),1e-5),step(abs(d.y),1e-5))*1e-5;
         vec2 e=(-grate[i].z-p)/d,f=(grate[i].z-p)/d,lo2=min(e,f),hi2=max(e,f);
         float base_=i==3?.7:lake.x,y0=(base_-o.y)*inv.y,y1=(11.-o.y)*inv.y;
         float s=max(max(lo2.x,lo2.y),max(min(y0,y1),0.)),z=min(min(hi2.x,hi2.y),min(max(y0,y1),far));
         if(z<=s)continue;
         float m=.5*(s+z);
         vec2 at=(p+d*m)/grate[i].z;
         float y=o.y+ray.y*m,dust=.55+.85*texture(randomField,vec2(at.x*.17+at.y*.11+float(i)*.31,y*.021-t*.0026)).r;
         float edge=(1.-smoothstep(.55,1.,abs(at.x)))*(1.-smoothstep(.55,1.,abs(at.y)));
         all+=(z-s)*dust*(.35+.65*edge)*(.38+.62*smoothstep(lake.x-1.,11.,y));
      }
      sum+=light*(1.-exp(-all*.055))*.62*haze;
      return sum;
   }
   vec3 beams(vec3 ray,float far){
      if(inhall<=0.)return vec3(0.);
      if(lake.w>0.)return shafts(ray,far);
      vec3 k=keyLight,o=cameraPosition;
      // Where the lines through the ray meet the wall, z=-30, and how that
      // point moves as one looks further along it.
      float s0=(-30.-o.z)/k.z,ds=-ray.z/k.z;
      vec2 a=o.xy+k.xy*s0,b=ray.xy+k.xy*ds;
      if(ds<-1e-4)far=min(far,s0/-ds);
      float light=0.;
      vec3 mid=o+ray*min(far,60.)*.5;
      for(int i=0;i<10;i++){
         float c=chord(a,b,pane[i],far);
         if(c<=0.)continue;
         // Bars and dust: where in its window this beam came through.
         vec2 lo=min((pane[i].xz-a)/b,(pane[i].yw-a)/b),hi=max((pane[i].xz-a)/b,(pane[i].yw-a)/b);
         float near=max(max(lo.x,lo.y),0.),end=min(min(hi.x,hi.y),far),m=.5*(near+end);
         vec2 at=(a+b*m-pane[i].xz)/(pane[i].yw-pane[i].xz);
         vec3 p=o+ray*m;
         float deep=max(0.,(s0+ds*m));
         float bars=.80+.20*sin(at.x*31.4+1.)*exp(-deep*.05);
         float dust=.62+.76*texture(randomField,vec2(at.x*.21+float(i)*.37+t*.0021,at.y*.05+t*.0013)).r;
         float ends=smoothstep(0.,.10,at.x)*smoothstep(1.,.90,at.x)*mix(1.,smoothstep(1.,.86,at.y+.9*sq(at.x-.5)),step(float(i),7.5));
         light+=c*bars*dust*mix(.55,1.,ends)*exp(-deep*.026)*(i==9?ajar:1.);
      }
      float toward=dot(ray,k),phase=.42+1.15*pow(sat(.5+.5*toward),3.);
      vec3 warm=mix(vec3(.10,.15,.34),mix(vec3(1.,.735,.40),vec3(1.12,.52,.17),gold),day);
      return warm*haze*phase*(1.-exp(-light*.026))*1.25;
   }
`
export const panesOf=()=>[...windows.map(o=>new T.Vector4(o.x-o.half,o.x+o.half,o.y0,o.y1+1.7)),new T.Vector4(16,21,21,26.2),new T.Vector4(33.2,36.8,23.3,27.3)]
