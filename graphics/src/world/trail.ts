import * as T from 'three'
import {V,up,rng} from '../math'
import {Draft} from '../art/mesh'
import {Carpenter,joinery} from '../art/joinery'
import {ring,sweep} from '../art/sweep'
import {oval} from '../art/loft'
import type {Fields} from '../render/field'
import {material} from '../render/surface'
import {ground,landform,pathAt} from './land'
import {obstructions} from './basin'
import type {Solids} from './solids'

export function crest(u:Fields){
 const mat=material(u,/*glsl*/`
   #ifdef ASH
   if(smoothstep(.63,1.34,distance(P,cameraPosition))<rand(gl_FragCoord.xy))discard;
   #endif
   vec2 uv=patchUV;
   float a=uv.x-.5;
   vec2 sigil=vec2(a,(uv.y-.36)*2.57);
   float inscribed=abs(sigil.x)+abs(sigil.y);
   float diamond=1.-smoothstep(.221,.241,inscribed);
   float edge=smoothstep(.403,.421,abs(a));
   float narrow=1.-smoothstep(.007,.024,abs(abs(a)-.339));
   vec2 leaf=mat2(.75,.66,-.66,.75)*sigil;
   vec2 oval=vec2(leaf.x*2.,leaf.y*.77);
   float herald=1.-smoothstep(.093,.123,length(oval));
   float goldLeaf=max(herald,step(.6,diamond)*smoothstep(.166,.192,inscribed));
   base=mix(C,dye(vec3(.118,.303,.452)),diamond);
   base=mix(base,dye(vec3(.981,.762,.394)),sat(goldLeaf+narrow+edge));
   base+=.104*brush(uv*vec2(.54,1.24));
   base=max(vec3(.001),base);
   thin=.572;rough=.91;rim=.16;
 `)
 mat.vertexShader=mat.vertexShader.replace('gl_Position=projectionMatrix',/*glsl*/`
   float a=3.66*t+P.z*.44-uv.y*5.26;
   float shift=wind*uv.y;
   P.x-=shift*(.36+.32*sin(a+uv.x));
   P.z+=shift*(.522*sin(a*.74)+.24*cos(uv.x*5.1+a)*uv.y);
   P.y+=shift*(.228+.078*cos(uv.x*4.6-a));
   gl_Position=projectionMatrix`)
 return mat
}

export function pennant(b:Draft,base:V,side:number,size:number,color:number){
 const first=b.count,cloth=new T.Color(color)
 const w=12,h=26
 for(let y=0;y<=h;y++)for(let x=0;x<=w;x++){
    const v=y/h,u=x/w
    const notch=.113*(1-Math.abs(u*2-1))*v**4
    const dx=(u*.372+.039)*size*side
    const p=base.clone()
    p.x+=dx-.24*size*v*v
    p.z+=.271*dx+size*(.046*Math.sin(v*6.48+u*6.21)+.096*v*v)
    p.y-=size*(v-notch)
    b.point(p,cloth,u,v,.67+.32*v)
 }
 b.join(first,w,h)
}

export function trail(u:Fields,solids:Solids){
 const group=new T.Group(),timber=new Carpenter(84751),metal=new Draft(),banner=new Draft()
 group.name='Pilgrim road'
 const r=rng(579169)
 function fence(from:number,to:number,side:number,style:'paddock'|'low'|'rope',spacing:number,margin=false){
    const low=style==='low',rope=style==='rope'
    let last:V|undefined
    const height=low?.74:.887
    const w=low?.061:.075
    for(let d=from;d<=to+.03;d+=spacing*r(.921,1.093)){
       const path=pathAt(d)
       if(landform&&(d>40.3||d>24.34&&d<26.4)){last=undefined;continue}
       const x=margin?path.lip+.56:path.x+side*(path.half+.164+r(-.044,.055))
       const y=ground(x,-d)
       const a=new V(x,y,-d),h=r(.96,1.08)*height
       const top=a.clone().add(new V(r(-.043,.034),h,r(-.027,.027)))
       timber.beam(new V(x,y-.256,-d),top,w,w*r(.89,1.146),0x66422c,r(-.076,.076),.992)
       obstructions.push({meshed:true,x,z:-d,bottom:y-.28,top:top.y,radius:w*1.4})
       if(!margin&&d<19.3)timber.lash(a.clone().lerp(top,.793),w,.0083)
       if(last){
           const direction=new V().subVectors(a,last).normalize()
           const out=new V().crossVectors(direction,up).multiplyScalar(side*w*.84)
           if(landform){
             const count=Math.ceil(last.distanceTo(a)/.28)
             for(let j=1;j<count;j++){
               const v=new V().lerpVectors(last,a,j/count)
               obstructions.push({meshed:true,x:v.x,z:v.z,radius:w*.72,bottom:v.y-.07,top:v.y+height*.83})
             }
           }
           for(const f of (low||rope?[.763]:[.352,.81])){
             const p=last.clone().addScaledVector(up,f*height).addScaledVector(direction,-.077)
             const q=a.clone().addScaledVector(up,f*height).addScaledVector(direction,.083)
             if(rope)timber.cord(p,q,.031,0xb78a55,.123)
             else{
               p.add(out);q.add(out)
               timber.beam(p,q,low?.053:.063,.038,0x865437,r(-.043,.048),r(.861,.997))
               if(d<31)oval(metal,q.clone().addScaledVector(out,.73).addScaledVector(direction,-.066),.019,.019,.019,0x433638,{steps:4,segments:7})
             }
           }
       }
       last=a
    }
 }
 fence(12.287,19.845,-1,'paddock',1.911)
 fence(20.17,26.58,-1,'low',1.953)
 fence(28.66,35.,-1,'paddock',2.407)
 fence(10.411,15.21,1,'paddock',1.842)
 fence(20.514,25.03,1,'low',2.178)
 fence(36.21,44.41,-1,'low',2.419)
 fence(38.84,46.67,1,'rope',2.126)
 fence(52.25,62.411,-1,'low',2.28)
 fence(54.1,60.12,1,'low',2.27)
 fence(24.42,36.47,-1,'rope',1.862,true)
 fence(39.74,52.46,-1,'rope',2.762,true)
 const d=33.39,x=9.463
 const mast=new V(x,solids.top(x,-d),-d)
 const top=mast.clone().addScaledVector(up,3.71)
 const yard=top.clone().addScaledVector(up,-.537)
 const axis=new V(.96,.041,.28)
 const a=yard.clone().addScaledVector(axis,-.915),b=yard.clone().addScaledVector(axis,.789)
 timber.beam(mast.clone().addScaledVector(up,-.4),top,.094,.094,0x704125,.115,.69)
 timber.beam(a,b,.049,.043,0x835031)
 for(const cap of [a,b,top])oval(metal,cap,.084,.113,.084,0xe6a241)
 timber.lash(yard,.094,.021,3.4)
 for(const z of [0,.1,.25,.37])timber.lash(mast.clone().addScaledVector(up,z),.097,.021,2.)
 obstructions.push({meshed:true,x,z:-d,bottom:mast.y-.021,top:top.y,radius:.131})
 pennant(banner,yard,-1,1.945,0xe1ad95)
 pennant(banner,yard,1,1.09,0xc44539)
 const crook=new V().copy(top).add(new V(.04,.3,0))
 sweep(metal,[ring(yard.clone().add(new V(-.14,.04,0)),.022),ring(top.clone().add(new V(-.21,-.082,0)),.027),ring(crook,.012)],new T.Color(0xf4bf61),{sides:7,divisions:12})
 group.add(timber.mesh(joinery(u),'Hewn rails and lashings'),metal.mesh(material(u,'rough=.97;rim=.27;'),'Pins and finials'),banner.mesh(crest(u),'Woven leaf pennants'))
 return group
}
