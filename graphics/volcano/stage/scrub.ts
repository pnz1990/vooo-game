import * as T from 'three'
import {V,TAU,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Rocks,stone} from '../../src/art/rock'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {charred,crystal} from '../render/props'
import {basalt,causeway} from './basalt'
import {clusters} from './lamps'
import {beyond,indoors,lava,lake,relief,trodden} from './mountain'

// Everything heavy: crags at the feet of the walls, obsidian, dead trees.
export function crags(u:Fields,taken:(x:number,n:number,r:number)=>boolean){
   const root=new T.Group(),r=rng(9917),b=new Rocks(2203),loose=new Rocks(71),steps=new Draft(),clumps:number[][]=[],glass=new Draft(),wood=new Draft()
   root.name='Crags'
   const violet=()=>new T.Color(0x6e4bb5).lerp(new T.Color(0xb57be8),r())
   const cluster=(x:number,n:number,y:number,s:number)=>{
      for(let i=0;i<6;i++){
         const a=r(0,TAU),d=r(0,.42)*s
         crystal(glass,new V(x+Math.sin(a)*d,y-.12*s,-n+Math.cos(a)*d),r(.55,1.5)*s,r(.1,.2)*s,new V(Math.sin(a)*r(.08,.5),0,Math.cos(a)*r(.08,.5)),violet())
      }
   }
   let trees=0,shards=0
   for(let i=0;i<9000;i++){
      const x=r(-44,56),n=r(-18,142),bare=trodden(x,n),out=beyond(x,n)
      if(bare<1.35||out>9)continue
      const y=relief(x,n)
      if(indoors(x,n,y)||lava(x,n)>y-.2)continue
      const g=Math.hypot(relief(x+.5,n)-relief(x-.5,n),relief(x,n+.5)-relief(x,n-.5))
      if(Math.hypot(x,n-100)<18.8||taken(x,n,2))continue
      if(Math.abs(x-lake.x)<lake.w+1.6&&n>76&&n<101.6)continue
      if(g<.7&&bare>2.2&&out>-1&&r()<.05){
         const s=r(.55,1.5)
         if(taken(x,n,s+1.4)||clumps.some(o=>Math.hypot(o[0]-x,o[1]-n)<(o[2]+s)*1.15))continue
         clumps.push([x,n,s])
         causeway(steps,x,n,s,r)
         for(let k=0;k<4;k++){
            const a=r(0,TAU),d=s*r(1,1.5),px=x+Math.sin(a)*d,pn=n+Math.cos(a)*d,q=r(.12,.34)
            if(trodden(px,pn)>.6)b.add(px,relief(px,pn)+q*.2,-pn,q*r(.9,1.5),q*r(.5,.9),q,{moss:r(.3,.8),color:0x75625f,cut:1.2,shape:.5,size:8})
         }
         if(shards<30&&r()<.5){shards++;cluster(x+s*r(.9,1.3),n+r(-.6,.6)*s,y,r(.6,1.1))}
      }else if(g<.6&&r()<.05)loose.add(x,y+.03,-n,r(.09,.3),r(.08,.2),r(.09,.27),{moss:0,color:0x84675a,size:7})
      else if(trees<20&&n>31&&g<.5&&bare>2.6&&y<24&&r()<.02&&Math.hypot(x+5,n+10)>13){trees++;charred(wood,new V(x,y-.1,-n),r(2.2,4.3),()=>r())}
   }
   for(const c of clusters)cluster(c.x,c.n,c.y,c.s)
   const rock=stone(u)
   for(const [d,name] of [[b,'Broken stone'],[loose,'Clinker']] as const){
      const m=d.mesh(rock,name)
      m.userData.noClip=true
      root.add(m)
   }
   root.add(steps.mesh(basalt(u),'Causeways'))
   // Obsidian: almost black, with something violet still burning inside.
   const gems=glass.mesh(celPaint(u,`
      vec3 facet=normalize(cross(dFdx(P),dFdy(P)));
      vec3 look=normalize(cameraPosition-P);
      if(dot(facet,look)<0.)facet=-facet;
      float cut=fract(sin(dot(floor(facet*3.1+.5),vec3(12.9,78.2,37.7)))*437.5);
      float glance=pow(1.-sat(dot(facet,look)),2.4),deep=sheltered(P,forge(P));
      float heart=exp(-patchUV.y*2.3)*(.86+.14*sin(t*1.3+P.x*2.+P.z));
      base*=mix(.14,.62,cut);
      n=normalize(mix(n,facet,.85));rim=.6;
      add=C*(1.15*heart*mix(.55,1.15,cut)+.5*glance+.24*step(.72,cut))*mix(.42,1.2,deep);`),'Obsidian')
   root.add(gems,wood.mesh(celPaint(u,'rim=.13;'),'Charred trees'))
   return root
}
