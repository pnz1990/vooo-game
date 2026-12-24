import * as T from 'three'
import {V,mix} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {bakeLamps,type Aperture} from '../../src/render/lamps'
import {bodies,gable,grates,hall,pit,tide,ways,windows,Slope,type Body} from '../stage/plan'
import {arches,dial} from '../stage/mailroom'
import {inTower,tower} from '../stage/tower'
import {apex,depot,domeAt,inDepot,lights} from '../stage/depot'
import type {Lamp} from '../stage/lamps'

// One coarse picture of the light in the hall and round it: what the lamps
// give, as its square root, and in the alpha how much of the windows can be
// seen from there. Every paint reads it once.
export const cell=2.5
export const volume={x:-7,y:-11,z:-87,w:48,h:28,d:48}
// The Shipping Hall in the east is a room of its own, and lies in the same
// picture: whoever looks through the gate sees both.
export const annex={x:113,y:9,z:-32,w:21,h:16,d:22}
export const wing=volume.w+annex.w
// The tower has one of its own, with the clock on top.
export const shaftVolume={x:31.25,y:22.5,z:43.25,w:15,h:34,d:15}
const solidAt=(volume:{x:number;y:number;z:number;w:number;h:number;d:number},skip:(b:Body)=>boolean)=>{
   // Which cells of a finer grid are full.
   const c=1.25,nx=volume.w*2,ny=volume.h*2,nz=volume.d*2,full=new Uint8Array(nx*ny*nz)
   const fill=(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number)=>{
      const lo=(v:number,o:number)=>Math.max(0,Math.ceil((v-o)/c-.5)),hi=(v:number,o:number,n:number)=>Math.min(n-1,Math.floor((v-o)/c-.5))
      for(let k=lo(z0,volume.z);k<=hi(z1,volume.z,nz);k++)for(let j=lo(y0,volume.y);j<=hi(y1,volume.y,ny);j++)for(let i=lo(x0,volume.x);i<=hi(x1,volume.x,nx);i++)full[i+nx*(j+ny*k)]=1
   }
   const slim=(b:Body)=>b.y1-b.y0<1.2?[b.y0-.35,b.y1+.35]:[b.y0,b.y1]
   for(const b of bodies)if(!b.when&&!b.unless){
      // The walls themselves have windows in them, and the light starts there.
      if(b.look==='none'&&(b.thin||b.id==='cage')||skip(b))continue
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
   // Eleven windows and the strip along the ridge, each asked whether it can
   // be seen from here, and how large it is.
   const eyes:Aperture[]=[]
   for(const o of windows)for(const f of [.25,.78])eyes.push([o.x,mix(o.y0,o.y1+1,f),-hall.n+.4,0,1,40])
   for(const o of gable)eyes.push([hall.x1-.4,31,-o.n,-1,0,60])
   for(let i=0;i<4;i++)eyes.push([14+28*i,54,0,0,0,46])
   return bakeLamps({...volume,cell},lamps,{falloff:2.6,range:8,room:(x,y,z)=>within(x,y,z)?sunken(x,y,z)?2:1:0,dark:sunken,windows:eyes,occupied:solidAt(volume,b=>b.look==='none'&&b.y0<0&&b.y1>40)})
}
export function towerVolume(lamps:readonly Lamp[]){
   const {x0,x1,n0,n1,ceil}=tower,eyes:Aperture[]=[],o=arches.high,mid=(o.y0+o.y1)/2+1
   for(const u of [-12,-4,4,12]){
      eyes.push([tower.x+u,mid,-n1+.4,0,1,46],[tower.x+u,mid,-n0-.4,0,-1,34],[x1-.4,mid,-tower.n-u,-1,0,38],[x0+.4,mid,-tower.n-u,1,0,38])
      eyes.push([tower.x+u,87,-n0-.4,0,-1,18],[x1-.4,87,-tower.n-u,-1,0,18],[x0+.4,87,-tower.n-u,1,0,18])
   }
   eyes.push([tower.x,dial.y,-n1+.4,0,1,150])
   const within_=(x:number,y:number,z:number)=>inTower(x,-z,y,.4)
   return bakeLamps({...shaftVolume,cell},lamps,{falloff:2.6,range:8,room:(x,y,z)=>within_(x,y,z)?y>ceil+.5?2:1:0,windows:eyes,occupied:solidAt(shaftVolume,b=>b.look==='none'&&!(b.id==='letters')||b.id==='bars')})
}
export function depotVolume(lamps:readonly Lamp[]){
   const eyes:Aperture[]=[[depot.x,apex.y,-depot.n,0,0,130]],{x,n}=depot
   for(let i=0;i<8;i++){const g=(i+.5)*Math.PI/4;eyes.push([x+Math.sin(g)*11,domeAt(11)-.6,-(n+Math.cos(g)*11),0,0,52])}
   for(const g of lights)eyes.push([x+Math.sin(g)*(depot.r-.4),24,-(n+Math.cos(g)*(depot.r-.4)),-Math.sin(g),Math.cos(g),26])
   return bakeLamps({...annex,cell},lamps,{falloff:2.6,range:8,room:(x_,y,z)=>inDepot(x_,-z,y)?1:0,windows:eyes})
}
// Two pictures side by side in one.
function join(hall_:T.Data3DTexture,side:T.Data3DTexture){
   const {w,h,d}=volume,W=wing,a=hall_.image.data as Uint8Array,b=side.image.data as Uint8Array,all=new Uint8Array(W*h*d*4),j0=Math.round((annex.y-volume.y)/cell),k0=Math.round((annex.z-volume.z)/cell)
   for(let k=0;k<d;k++)for(let j=0;j<h;j++){
      const row=4*W*(j+h*k);all.set(a.subarray(4*w*(j+h*k),4*w*(j+h*k+1)),row);for(let i=w;i<W;i++)all[row+4*i+3]=255
      const v=j-j0,u=k-k0;if(v>=0&&u>=0&&v<annex.h&&u<annex.d)all.set(b.subarray(4*annex.w*(v+annex.h*u),4*annex.w*(v+annex.h*u+1)),row+4*w)
   }
   const map=new T.Data3DTexture(all,W,h,d);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
   return map
}
// And one for everything over the hall, by night: pools of light on the zinc.
export const roofGrid={x:-10,y:46,z:-88,w:44,h:17,d:50,cell:3}
export const roofVolume=(lamps:readonly Lamp[])=>bakeLamps(roofGrid,lamps,{falloff:2.6,range:8})
export interface House{map:T.Data3DTexture;min:V;span:V;wall:number;panes:T.Vector4[]}
export function houses(all:readonly Lamp[]):{hall:House;tower:House;roof:House;depot:House}{
   const lamps=all.filter(o=>!o.roof&&!o.depot),both=join(hallVolume(lamps),depotVolume(all.filter(o=>o.depot))),long={...volume,w:wing}
   const of=(v:typeof volume,map:T.Data3DTexture,wall:number,panes:T.Vector4[]):House=>({map,min:new V(v.x,v.y,v.z),span:new V(v.w*cell,v.h*cell,v.d*cell),wall,panes}),o=arches.high,h=2.9
   const none=new T.Vector4(-1e3,-999,-1e3,-999)
   return {roof:{map:roofVolume(all.filter(o=>o.roof||o.y>44&&!o.tower)),min:new V(roofGrid.x,roofGrid.y,roofGrid.z),span:new V(roofGrid.w,roofGrid.h,roofGrid.d).multiplyScalar(roofGrid.cell),wall:-30,panes:panesOf()},
      hall:of(long,both,-30,panesOf()),depot:of(long,both,-(depot.n+depot.r+.6),domePanes(none)),tower:of(shaftVolume,towerVolume(lamps),-tower.n1,[...[-12,-4,4,12].map(u=>new T.Vector4(tower.x+u-h,tower.x+u+h,o.y0,o.y1+1.7)),none,none,none,none,none,new T.Vector4(tower.x-dial.r*.84,tower.x+dial.r*.84,dial.y-dial.r*.84,dial.y+dial.r*.84)])}
}
export function ochre(hall:House):Fields{
   return {hallVolume:{value:hall.map},hallMin:{value:hall.min},hallSpan:{value:hall.span},lamped:{value:0},inhall:{value:1},lake:{value:new T.Vector4(tide.high,1,0,0)},grate:{value:grates.map(o=>new V(o.x,-o.n,o.half))},
      // Somebody who looks for Vooo in the dark: where his lamp is and how bright,
      // which way it points, and what stands in its light.
      seek:{value:new T.Vector4(0,0,0,0)},seekWay:{value:new T.Vector4(1,0,12,.4)},cover:{value:Array.from({length:8},()=>new V(0,0,-1))}}
}
// The sun stands in the north. What comes in over the edge of the wall goes
// through the dome, and its ribs cut the light into strips.
function domePanes(none:T.Vector4){
   const l:T.Vector4[]=[];for(let i=0;i<7;i++){const a=-1+2*i/7,b=a+2/7;l.push(new T.Vector4(depot.x+a*16.4+.35,depot.x+b*16.4-.35,28.3,29+30*Math.sqrt(1-((a+b)/2)**2*.8)))}
   return [...l,none,none,none]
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
   uniform float ajar,wallAt;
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
      float s0=(wallAt-o.z)/k.z,ds=-ray.z/k.z;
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
