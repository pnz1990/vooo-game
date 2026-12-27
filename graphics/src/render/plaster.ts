import {brickPaint} from './buildings'
import {material} from './surface'
import type {Fields} from './field'

// What people put on a wall of bricks to make it theirs: glazed tiles as high
// as a hand cart, painted plaster above, a frieze of stencils, and a sign as
// tall as a door here and there. Then came the years, and the bricks look out
// again. Everything is measured in metres of the world.
export interface Coat{
   // Where the tiles end, and where they stand.
   floor:number;tiles:number
   glaze?:readonly [string,string,string]
   // The row of tiles on top.
   edge?:string
   // Plaster from the bottom up: the height at which each tone begins.
   tones:readonly (readonly [number,string])[]
   frieze?:{y:number;half?:number;every?:number;inks:readonly [string,string,string,string];line:string}
   // One sign to every bay: where the first one is, how far to the next.
   signs?:{y:number;first:number;every:number;size:number;inks:readonly [string,string,string]}
   // From where to where there is any at all. Everywhere, if nobody says.
   where?:readonly (readonly [number,number])[]
   // How much of it has come off, .5 much to .6 hardly any.
   wear?:number
   // Something of his own to say about the plaster, before it wears.
   more?:string
   // And about the whole wall, bricks and all, when it is done.
   last?:string
}
const n1=(v:number)=>v.toFixed(3)
// A banana, a star, a leaf and a present, round the origin and about a metre
// tall. `q` is where one looks, `which` counts.
export const stencil=/*glsl*/`
float stencilOf(vec2 q,float which){
   float a=atan(q.x,q.y),r=length(q);
   return which<.5?max(length(q-vec2(0.,.12))-.42,.35-length(q-vec2(0.,.32))):which<1.5?r-(.26+.095*cos(5.*a)):which<2.5?max(max(abs(q.x),abs(q.y))-.29-.05*cos(4.*a),-(min(abs(q.x),abs(q.y))-.045)):length(vec2(q.x*(2.0+1.5*q.y),q.y))-.38;
}`
export const coated=(o:Coat)=>{
   const {floor,tiles,tones,frieze,signs,where,wear=.565,more='',last='',edge='vec3(.50,.215,.090)',glaze=['vec3(.070,.225,.215)','vec3(.135,.335,.300)','vec3(.50,.36,.17)']}=o
   return brickPaint+/*glsl*/`
   if(A.y>-.5&&an.y<.62){
      float h=P.y,u=w.x,soft=.010+fwidth(u)*.7,sh=.010+fwidth(h)*.8;
      vec3 tone=${tones[0][1]};
      ${tones.slice(1).map(([y,c])=>`tone=mix(tone,${c},smoothstep(${n1(y)}-sh,${n1(y)}+sh,h));`).join('\n')}
      float mark=0.;vec3 tint=tone;
      ${frieze?/*glsl*/`{
         float k=u/${n1(frieze.every??1.5)},id=floor(k),row=h-${n1(frieze.y)},which=mod(id,4.),half_=${n1(frieze.half??.78)};
         vec2 q=vec2((k-id-.5)*${n1(frieze.every??1.5)},row);
         mark=(1.-smoothstep(-soft,soft,stencilOf(q/${n1((frieze.half??.78)/.78)},which)))*step(abs(row),half_);
         mark=max(mark,1.-smoothstep(.035,.035+sh,abs(abs(row)-half_+.12)));mark=max(mark,1.-smoothstep(.018,.018+sh,abs(abs(row)-half_+.02)));
         tint=which<.5?${frieze.inks[0]}:which<1.5?${frieze.inks[1]}:which<2.5?${frieze.inks[2]}:${frieze.inks[3]};
         tint=mix(tint,${frieze.line},step(half_-.18,abs(row)));
      }`:''}
      ${signs?/*glsl*/`{
         float k=(u-(${n1(signs.first)}))/${n1(signs.every)}+.5,id=floor(k),which=mod(id+80.,3.);
         vec2 q=vec2((k-id-.5)*${n1(signs.every)},h-${n1(signs.y)})/${n1(signs.size)};float r=length(q),wd=1.2*fwidth(q.x)+.008;
         float d=stencilOf(q*.62,which>1.5?3.:which),shape=1.-smoothstep(-wd,wd,d),ring_=1.-smoothstep(.020,.020+wd,abs(r-.86)),rays=step(.93,r)*step(r,1.10)*smoothstep(-.12,.12,cos(atan(q.x,q.y)*22.));
         float disc=1.-smoothstep(-wd,wd,r-.80);
         vec3 ink=which<.5?${signs.inks[0]}:which<1.5?${signs.inks[1]}:${signs.inks[2]};
         float s=max(max(ring_,rays),max(disc*.34,shape));
         tint=mix(tint,ink,step(.01,s));mark=max(mark,s*.86);
      }`:''}
      vec3 coat=mix(tone,tint,mark*(.72+.28*smoothstep(.3,.6,quick.r)));
      ${more}
      coat*=.84+.24*quick.g+.34*stroke.x-.14*stroke.z+.10*(fine.g-.5);
      coat*=(1.-.24*smoothstep(.50,.72,run))*(1.+.30*pit);
      float hem=smoothstep(${n1(tiles+.02)}-sh,${n1(tiles+.02)}+sh,h);
      float worn_=slow.g*.50+quick.r*.36+fine.r*.12+.10*pit,off=smoothstep(${n1(wear)},${n1(wear+.012)},worn_)*hem,lip=smoothstep(${n1(wear-.025)},${n1(wear)},worn_)*(1.-off);
      coat*=1.-.22*lip;
      vec2 t_=vec2(u,h-${n1(floor)})/vec2(.374,.30);t_.x+=.5*mod(floor(t_.y),2.);vec2 i_=floor(t_),f_=t_-i_;float one=fract(sin(dot(i_,vec2(12.9,78.2)))*437.5);
      vec2 e_=min(f_,1.-f_)*vec2(.374,.30);float gap=1.-smoothstep(.008,.022+soft,min(e_.x,e_.y)),fade=1.-smoothstep(.10,.30,fwidth(u));
      vec3 glaze=mix(${glaze[0]},${glaze[1]},one*fade+.5*(1.-fade));glaze=mix(glaze,${glaze[2]},step(.93,one)*fade);
      glaze*=.82+.30*quick.g+.30*stroke.x+.16*smoothstep(.2,.9,f_.y)*fade;glaze=mix(glaze,vec3(.055,.045,.04),gap*fade*.8);
      glaze=mix(glaze,${edge}*(.62+.24*one*fade+.5*quick.g+.3*stroke.x)*(1.-.5*gap*fade),smoothstep(${n1(tiles-.40)}-sh,${n1(tiles-.40)}+sh,h)*smoothstep(${n1(tiles-.12)}+sh,${n1(tiles-.12)}-sh,h));
      // Where the wall goes on below the floor, there are only bricks.
      float under=1.-smoothstep(${n1(floor)}-sh,${n1(floor)}+sh,h);
      ${where?`{float in_=0.,rag=h+.5*(slow.r-.5)+.7*(quick.g-.5);${where.map(([a,b])=>`in_=max(in_,smoothstep(${n1(a-.02)},${n1(a+.02)},${a===floor?'h':'rag'})*smoothstep(${n1(b+.02)},${n1(b-.02)},rag));`).join('')}off=max(off,1.-in_);}`:''}
      vec3 bricks_=base*(1.-.30*smoothstep(${n1(wear+.012)},${n1(wear+.017)},worn_)*smoothstep(${n1(wear+.036)},${n1(wear+.017)},worn_)*hem);
      base=mix(mix(glaze,coat,hem),bricks_,max(off,under));
      base*=1.-.30*smoothstep(1.1,0.,h-${n1(floor)})*(1.-under);
      vec3 flat_=normalize(N);if(!gl_FrontFacing)flat_=-flat_;
      n=normalize(mix(n,flat_,(1.-max(off,under))*.85)+vec3(fine.g-.5,0.,fine.b-.5)*.07*detail);
      // Plaster is as thick as a finger, and tiles have round edges.
      n=emboss(n,P,((.016*hem*(1.-off)+.007*(1.-hem)*(1.-gap)*fade)*(1.-under)*near(P,8.,24.)+.007*hem*pit)*detail);
      rough=mix(mix(.80,.95,hem),rough,under);
   }
   ${last}
`}
export const plaster=(u:Fields,o:Coat)=>{const m=material(u,coated(o));m.fragmentShader=stencil+'\n'+m.fragmentShader;return m}
