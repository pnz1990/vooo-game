import {ink,type Smith} from './smith'
import {TAU,V,mix,up,xAxis} from '../math'
import {material} from '../render/surface'
import type {Fields} from '../render/field'

// Sugar that has had a hundred years. Where syrup dries on a wall it grows
// into crystals, and where it drips from a ceiling it hangs there as amber.
// Light goes in at one side and comes out honey.
export const amberPaint=/*glsl*/`
   vec3 v=normalize(cameraPosition-P);
   vec4 g=texture(randomField,P.xz*.61+P.y*.43),h=texture(randomField,(P.xy+v.xy*.35)*1.9);
   float edge=pow(1.-abs(dot(n,v)),1.7),inside=smoothstep(.30,.72,h.r*.6+g.g*.4),root=A.x;
   base=C*(.34+.34*g.r);
   add=C*(.30+.62*inside+.80*edge)*mix(.24,1.,root)*(1.+.12*sin(t*.8+P.x+P.z));
   add+=vec3(1.,.86,.55)*pow(sat(dot(reflect(-v,n),normalize(vec3(.3,.9,.2)))),9.)*.34*root;
   thin=.8;rim=.5;rough=.5;
`
export const amberOf=(u:Fields)=>material(u,amberPaint)
const honey=[0xe08a1e,0xf0a42c,0xc9701c,0xf3b94a] as const
// One crystal: six sides that are not quite even, and a crooked point.
export function crystal(d:Smith,foot:V,dir:V,long:number,r:number){
   const w=d.dice,x=new V().crossVectors(dir,Math.abs(dir.y)>.9?xAxis:up).normalize(),z=new V().crossVectors(dir,x),tone=ink(honey[Math.floor(w(0,3.999))]).clone().multiplyScalar(w(.8,1.1)),turn=w(0,TAU),p=new V()
   const wide=Array.from({length:6},()=>w(.82,1.14)),tip=foot.clone().addScaledVector(dir,long).addScaledVector(x,r*w(-.3,.3)),neck=Array.from({length:6},()=>long*w(.66,.82))
   const on=(k:number,f:0|1)=>{const g=turn+k/6*TAU,q=r*wide[k%6]*(f?.86:1.);return p.copy(foot).addScaledVector(dir,f?neck[k%6]:-.06).addScaledVector(x,Math.cos(g)*q).addScaledVector(z,Math.sin(g)*q)}
   for(let k=0;k<6;k++){
      const first=d.count
      d.point(on(k,0),tone,0,0,.25,0,0);d.point(on(k+1,0),tone,1,0,.25,0,0);d.point(on(k+1,1),tone,1,1,.86,0,0);d.point(on(k,1),tone,0,1,.86,0,0)
      d.quad(first,first+1,first+2,first+3)
      const top=d.count
      d.point(on(k,1),tone,0,0,.86,0,0);d.point(on(k+1,1),tone,1,0,.86,0,0);d.point(tip,tone,.5,1,1,0,0)
      d.triangle(top,top+1,top+2)
   }
}
// A bunch of them, the tallest in the middle, leaning out of the wall.
export function cluster(d:Smith,foot:V,dir:V,size:number,many=7){
   const w=d.dice,x=new V().crossVectors(dir,Math.abs(dir.y)>.9?xAxis:up).normalize(),z=new V().crossVectors(dir,x)
   for(let i=0;i<many;i++){
      const f=i/many,g=i*2.4+w(-.3,.3),o=Math.sqrt(f)*size*.52,lean=mix(.05,.95,f),q=foot.clone().addScaledVector(x,Math.cos(g)*o).addScaledVector(z,Math.sin(g)*o)
      const way=dir.clone().addScaledVector(x,Math.cos(g)*lean).addScaledVector(z,Math.sin(g)*lean).normalize()
      crystal(d,q,way,size*mix(1.12,.34,f)*w(.85,1.15),size*mix(.16,.085,f))
   }
}
// A drop that never fell, and the ones beside it that are still growing.
export function drip(d:Smith,top:V,long:number,r:number){
   const w=d.dice,tone=ink(honey[Math.floor(w(0,3.999))])
   d.lathe(top.x,-top.z,[[r*1.9,top.y+.03],[r*1.15,top.y-long*.10],[r*.72,top.y-long*.34],[r*.42,top.y-long*.68],[r*.34,top.y-long*.84],[r*.52,top.y-long*.93],[r*.36,top.y-long*.985],[0,top.y-long]],tone,7)
}
export function drips(d:Smith,top:V,wide:number,long:number,many=6){
   const w=d.dice
   for(let i=0;i<many;i++){const g=i*2.4,o=Math.sqrt(i/many)*wide;drip(d,top.clone().add(new V(Math.cos(g)*o,0,Math.sin(g)*o)),long*mix(1,.28,i/many)*w(.8,1.2),mix(.085,.045,i/many))}
}
