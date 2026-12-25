import type {Stop} from '../../src/gameplay/atlas'
import * as T from 'three'
import {V,TAU,noise,rng,fbm,smooth} from '../../src/math'
import {Rocks} from '../../src/art/rock'
import {Draft} from '../../src/art/mesh'
import {sweep,ring} from '../../src/art/sweep'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {relief,trodden} from './mountain'
import {lookout,landingView,heads,spans} from './gardens'

// Site the floating orchards by sighting over the landing. Project a ray
// once, then leave each island fixed as Vooo travels under it.
function key(u:number,v:number,depth:number,w:number,tail:number){
   const yaw=landingView.yaw,p=landingView.pitch
   const x=(u-836)/1260,a=(470.5-v)/1260
   const z=Math.cos(p)+a*Math.sin(p),y=a*Math.cos(p)-Math.sin(p)
   return {x:lookout.x+depth*(x*Math.cos(yaw)+z*Math.sin(yaw)),
      n:-lookout.z+depth*(z*Math.cos(yaw)-x*Math.sin(yaw)),y:lookout.y+depth*y,
      r:depth*w/1260,tail:depth*tail/1260}
}
export const aeries=[
   key(602,82,82,94,131),key(401,199,104,41,52),key(1356,151,174,56,85),
   key(724,219,245,32,37),key(1750,36,125,78,116),
   {x:-118,n:-74,y:49,r:7.8,tail:12},{x:-88,n:-129,y:45,r:4.74,tail:7.1},
   {x:-5,n:-179,y:46,r:5.74,tail:8.8},{x:48,n:-93,y:55,r:9.42,tail:14.1},
   {x:127,n:105,y:56,r:8.68,tail:13.6},{x:83,n:126,y:46,r:5.19,tail:8.34},
   {x:-86,n:143,y:53,r:7.74,tail:8.8},{x:-116,n:125,y:46,r:4.5,tail:6.1}
]

export function gardenStone(u:Fields){
   return material(u,`
      vec3 facet=normalize(cross(dFdx(P),dFdy(P)));
      vec3 face=normalize(mix(n,facet,.36));
      vec2 q=P.xz+P.y*vec2(.641,.472);
      vec4 drift=texture(randomField,q*.082);
      vec4 stone=texture(plates,q*.05+.024*(drift.gb-.5));
      vec3 slip=brush(vec2(P.x+.76*P.z,P.y)*vec2(.187,.105)+.142*drift.rb);
      vec4 small=texture(randomField,q*.51);
      float chip=smoothstep(.48,.57,small.g*.36+stone.a*.37+drift.r*.31+.42*slip.x);
      float moss=smoothstep(.744,1.006,patchUV.y+.241*face.y+.17*slip.z+.38*(drift.r-.5)+.27*(small.b-.5))*A.z;
      vec3 fern=mix(vec3(.191,.233,.087),vec3(.61,.633,.193),sat(.18+.45*drift.g+.23*chip+.27*slip.y+.13*small.b));
      float seam=1.-smoothstep(.03,.129,stone.r);
      base=mix(C*(.49+.36*drift.r+.23*stone.b+.13*small.g-.29*seam+.291*chip+.49*slip.x),dye(fern),moss);
      ao=A.x*(.78+.23*drift.g);
      n=normalize(face+detail*(.26*(drift.rgb-.5)+.17*(stone.abr-.5)+.37*slip));
      float underneath=exp(-max(P.y-1.35,0.)*.19)*sat(.59-.8*n.y);
      add+=vec3(.238,.026,.001)*underneath*(.69+.62*small.r);
      rim=.22;rough=.96;`)
}
function stone(u:Fields){
   const m=gardenStone(u)
   m.fragmentShader='uniform sampler2D plates;\n'+m.fragmentShader
   return m
}

export function skyGardens(u:Fields){
   const root=new T.Group(),r=rng(62038),b=new Draft(),facets=new Rocks(78104)
   const granite=new T.Color(0x604257),feldspar=new T.Color(0x8b6152)
   for(const {x,n,y,r:rad,tail} of aeries){
      const first=b.count,seg=48,layers=11,seed=r(0,79)
      const centre=new V(x,y,-n)
      for(let j=0;j<=layers;j++)for(let k=0;k<=seg;k++){
         const a=k%seg*TAU/seg,si=Math.sin(a),co=Math.cos(a),v=j/layers
         const rib=fbm(si*4+seed,co*4+v*.82,3)
         const width=v<.86?Math.pow(v/.86,.72):v<.997?1:0
         const w=rad*width*(.968+.265*rib+.051*Math.sin(a*7))
         const h=j===layers?0:tail*(-(1-v)+.1*v+.149*rib*(1-v))
         const p=centre.clone().add(new V(si*w+.23*rad*(1-v),h,co*w))
         b.point(p,granite.clone().lerp(feldspar,noise(si*7,co*7+seed)),k/seg,v,.78+.22*v,0,smooth(.82,.955,v))
      }
      b.join(first,seg,layers)
      for(let k=0;k<65;k++){
         const a=TAU*k*.381966,h=r(.26,.95),d=rad*(.91*h**.65)
         const px=x+Math.sin(a)*d,pz=-n+Math.cos(a)*d
         const g=rad*r(.072,.204),depth=tail*(1-h)
         facets.add(px,y-depth,pz,g,g*r(1.17,2.1),g*r(.72,1.44),{size:7,color:r()<.46?0x785554:0x533e4f,moss:smooth(.81,.93,h)})
      }
      for(let i=0;i<22;i++){
         const a=TAU*i/22,w=r(.849,.99)*rad
         const tip=centre.clone().add(new V(Math.sin(a)*w,-.03*rad,Math.cos(a)*w))
         const path=[]
         const len=r(.21,.77)*tail
         for(let j=0;j<=6;j++){
            tip.y-=len/7
            tip.x+=r(-.057,.04)*rad
            tip.z+=r(-.052,.045)*rad
            path.push(ring(tip.clone(),rad*(.015-j*.0023)))
         }
         sweep(b,path,new T.Color(0x4c352f),{sides:4})
      }
   }
   const rock=stone(u)
   root.add(b.mesh(rock,'Hanging garden roots'),facets.mesh(rock,'Pendent crystals'))
   root.traverse(m=>{m.userData.noClip=m.userData.noShade=true})
   return root
}

// Seat splintered outcrops against the sloping sides. Keep the cap open
// to the sweep of the camera and all of the footpaths free of loose rocks.
export function bluffs(u:Fields,bodies:Stop[]=[]){
   const root=new T.Group(),r=rng(467),mat=stone(u)
   for(const [i,[x,n,w,d,y]] of heads.entries()){
      const b=new Rocks(7523+i)
      const many=Math.round((w+d)*3.7)
      for(let j=0;j<many;j++){
         const a=j*2.39996+r(-.2,.2),s=r(.94,1.09)
         const px=x+Math.sin(a)*w*s,pn=n+Math.cos(a)*d*s
         if(relief(px,pn)>y-.82||trodden(px,pn)<2.16)continue
         if(spans.some(o=>o.road.near(px,pn).distance<2.66))continue
         const size=Math.min(1.44,Math.min(w,d)*.19)*r(.52,1.36)
         const h=Math.min(y*.27,size*r(1.52,3.43)),top=y-r(.21,1.49)
         if(n< -95&&n> -112&&x> -46&&px> -41.93&&px< -37.28&&pn> -103.72)continue
         if(Math.abs(pn+66.3)<1.58&&px< -51||Math.abs(pn+79.6)<.89&&px< -49)continue
         // Sink each block into its host cliff. Detached rocks spoil the
         // otherwise weighty silhouette when seen from the neighbouring bank.
         const bury=Math.max(0,s-.922)/s
         const low=!!(j%3)
         const z=low?top-r(2,12):top
         const deep=size*r(.6,1.2),bx=px-(px-x)*bury,bz=-pn+(pn-n)*bury,round=Math.min(size,deep)
         // For shoulders only, like the columns: no rock here is a step.
         for(const k of [-.55,0,.55]){const along=size>deep?[k*size,0]:[0,k*deep];if(k&&Math.abs(size-deep)<.3)continue;bodies.push({x:bx+along[0],z:bz+along[1],radius:round*.72,bottom:z-2*h,top:z-.55,smallProp:true})}
         b.add(bx,z-h,bz,size,h,deep,{size:9,tilt:r(-.27,.3),moss:low?.03:.727,
            color:r()>.48?0x4d394d:0x674546,cut:1.23,shape:r(.38,.8)})
      }
      if(!b.count)continue
      const m=b.mesh(mat,'Lava scarp')
      m.userData.noShade=m.userData.noClip=true
      m.userData.viewDistance=177
      root.add(m)
   }
   return root
}
