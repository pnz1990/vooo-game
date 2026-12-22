import * as T from 'three'
import {clamp,PI,rng,TAU} from '../math'
import {ray} from '../world/layout'
import {globals,texture,type Fields} from './field'

// A distant cloud deck is stored in cylindrical coordinates. Every point holds
// the near and far intersections with billows as well as local optical thickness.
// This avoids baking in either the viewing direction or the colour of the light.
function cloudBank(){
 const width=4096,height=512,unit=1260,span=TAU*unit
 const f=width/span
 const rand=rng(10488)
 const front=new Float32Array(width*height).fill(-160)
 const back=new Float32Array(width*height).fill(160)
 const edge=new Float32Array(width*height).fill(-16)
 function billow(x:number,y:number,d:number,w:number,h:number,len:number,generations:number){
    const r=Math.ceil((w+16)*f),i0=Math.floor(x*f),j0=Math.max(0,Math.floor((y-h-16)*f)),j1=Math.min(height,Math.ceil((y+h+16)*f))
    for(let j=j0;j<j1;j++){
      const dy=(j/f-y)/h
      for(let i=i0-r;i<=i0+r;i++){
        const dx=(i/f-x)/w,q=1-dx*dx-dy*dy
        const k=((i+width)%width)+j*width
        edge[k]=Math.max(edge[k],Math.min(w,h)*.50*q)
        if(q<=0)continue
        const b=Math.sqrt(q)*len
        front[k]=Math.max(front[k],d+b)
        back[k]=Math.min(back[k],d-b)
      }
    }
    if(generations>0)for(let i=0,l=generations>2?11:6;i<l;i++){
      const theta=TAU*(i+rand(-.35,.35))/l
      const scale=rand(.225,.48),s=rand(.73,.9)
      const rr=Math.sqrt(w*h)*scale
      billow(x+w*s*Math.cos(theta),y+h*s*Math.sin(theta),d+len*rand(-.1,.65),rr*rand(.83,1.32),rr*rand(.72,1.03),rr*.89,generations-1)
    }
 }
 function cast(u:number,v:number,w:number,h:number,depth:number,g=2){
    const d=ray(u,v)
    billow(Math.atan2(d.x,-d.z)*unit,d.y*unit/Math.hypot(d.x,d.z)+114,depth,w,h,Math.sqrt(w*h)*.84,g)
 }
 // High anvils, then their flatter skirts. Leave a band of clear air around the sun.
 cast(970,50,32,30,2,3);cast(1008,84,54,31,17,3);cast(975,79,32,29,31,2);cast(957,103,16,22,68,2);cast(995,123,38,20,56,3);cast(955,145,99,37,21)
 cast(881,141,31,33,18);cast(851,166,48,16,53);cast(835,162,28,26,46);cast(802,182,93,24,7);cast(1039,100,28,29,15);cast(1011,170,166,37,19,2);cast(937,112,19,16,84);cast(990,98,31,26,57);cast(1110,119,47,37,25,2)
 cast(1168,130,59,22,-12);cast(1298,39,39,41,1,3)
 cast(1386,86,61,24,11);cast(1507,110,55,20,9)
 cast(1644,100,81,26,15);cast(735,161,60,20,7)
 cast(445,89,101,25,14);cast(627,72,73,18,36);cast(256,97,90,59,2,3)
 cast(25,116,154,57,0,3)
 for(let i=0;i<106;i++)cast(rand(25,826),rand(116,241),rand(6,79),rand(.82,6),rand(8,47),1)
 for(let i=0;i<79;i++){
    const x=rand(734,span-794)
    const h=rand(96,598)
    billow(x,h,rand(-21,19),rand(35,138),rand(17,82),rand(30,90),2)
 }
 const data=new Uint8Array(width*height*4)
 for(let i=0;i<front.length;i++){
    const a=front[i],b=back[i]
    data[4*i]=clamp(a+77,0,255)
    data[4*i+1]=clamp((a-b)*1.75,0,255)
    data[4*i+2]=clamp(64+edge[i]*5,0,255)
    data[4*i+3]=clamp(b+150,0,255)
 }
 return texture(data,width,height,false)
}

const fs=globals+/*glsl*/`
uniform sampler2D columns;
varying vec3 skyDir;
const vec2 spread=vec2(${(1/(TAU*1260)).toPrecision(11)},${(4096/512/(TAU*1260)).toPrecision(11)});
vec3 skyBase(vec3 d){
 float y=max(d.y,0.);
 float a=length(d-sun);
 float hot=exp(-a*a*12.9);
 vec3 daytime=mix(vec3(.785,.899,.972),vec3(.168,.492,.832),1.-exp(-y*3.46));
 vec3 edge=mix(vec3(.688,.683,.826),vec3(.213,.42,.658),1.-exp(-y*1.044));
 vec3 evening=mix(edge,vec3(1.014,.672,.31),hot);
 evening+=vec3(.069,.037,.069)*exp(-a*a*4.8)+vec3(0.,.052,.038)*exp(-sq((a-.287)*9.86));
 vec3 rgb=mix(daytime,evening,gold);
 vec3 night=mix(vec3(.209,.255,.438),vec3(.026,.065,.194),1.-exp(-y*4.9));
 rgb=mix(night,rgb,day);
 vec3 sky=dye(rgb);
 sky+=gold*vec3(.442,.265,.017)*exp(-a*15.);
 sky+=day*vec3(1.,.75,.4)*(.004/(a+.045))*mix(1.,.36,gold);
 sky+=day*vec3(1.15,.45,.001)*.055/(.081+a)*exp(-a*29.);
 if(day<1.){
   vec2 dp=vec2(atan(d.x,-d.z),asin(d.y))*410.;
   float star=rand(floor(dp)+9.47);
   sky+=vec3(1.,1.11,1.46)*smoothstep(.9967,.9998,star)*(1.-day)*smoothstep(.06,.29,d.y)*exp(-24.*dot(fract(dp)-.5,fract(dp)-.5));
 }
 #ifdef ASH
 // Silica dust makes for a coral transition below a violet cloud shelf.
 float deck=1.-exp(-y*6.57);
 vec3 mauve=mix(vec3(1.057,.589,.387),vec3(.252,.283,.569),deck);
 float column=exp(-a*a*19.);
 mauve=mix(mauve,vec3(1.19,.775,.299),column);
 mauve+=vec3(.064,.046,.026)*exp(-abs(y-.095)*10.);
 vec3 rose=dye(mauve)+vec3(.48,.169,.015)*exp(-a*11.);
 sky=mix(sky,rose,gold*day*.94);
 sky+=vec3(.18,.043,.019)*exp(-y*15.)*(1.-day);
 #endif
 #ifdef ASH
 float cover=1.-smoothstep(.0184,.0201,a);
 #else
 float cover=1.-smoothstep(.0149,.0175,a);
 #endif
 #ifdef ASH
 sky+=day*vec3(.278,.156,.789)*cover;
 #else
 sky+=day*vec3(1.57,1.123,.927)*cover*(1.-abs(isMirror))*(1.-gold*.89*smoothstep(.51,.63,noise2(vec2(d.x*64.,d.y*980.)+t*.029)));
 #endif
 float moon=length(d+sun);
 sky+=(1.-day)*vec3(.5,.79,1.)*(.001/(moon+.009)+2.5*(1.-smoothstep(.0174,.0189,moon)));
 return mix(sky,mix(vec3(.034,.061,.099),vec3(.50,.55,.62),day),.64*wetness);
}

vec3 clouds(vec3 d,vec3 under){
 float h=d.y/max(.0001,length(d.xz));
 if(h<-.079 || h>.69||cloud<.001)return under;
 float a=atan(d.x,-d.z);
 vec2 s=vec2(1260.*a,1260.*h+114.);
 float blow=t*wind;
 s.x-=blow*.78;
 vec2 delta=texture(randomField,s/574.+vec2(.0009*blow,0.)).gb-.5;
 vec2 streak=texture(randomField,s/171.-vec2(.0015,.001)*blow).gb-.5;
 vec2 fine=texture(randomField,s/43.).gb-.5;
 vec3 palette=brush(s*vec2(.0051,.0093));
 vec2 q=(s+delta*7.1+streak*3.8+fine*1.32+palette.gb*3.)*spread;
 vec4 c=texture(columns,q);
 float dist=(255.*c.b-64.)*.2;
 float alpha=smoothstep(-1.4,1.7,dist);
 if(alpha<.001)return under;
 float opt=c.g;
 float m=texture(randomField,s/82.).r;
 float fillet=exp(-max(dist,0.)*.26);
 vec2 sv=vec2(atan(sun.x,-sun.z)-a,sun.y/max(length(sun.xz),.02)-h);
 sv.x=atan(sin(sv.x),cos(sv.x));
 vec2 L=normalize(vec2(sv.x,mix(.245,.46,1.-gold)+sv.y*.56)+vec2(.0001));
 float deltaZ=texture(columns,q+L*spread*4.).r;
 float larger=texture(columns,q+L*spread*18.).r;
 float rim=1.-smoothstep(.02,.61,texture(columns,q+L*spread*5.).g);
 float surface=sat((c.r-deltaZ)*12.+.12);
 float tilt=sat((c.r-larger)*4.6+.079);
 float scatter=1.-smoothstep(.018,.57,opt+.125*(m-.5));
 float edgeFacing=sat(.22+2.4*(c.g-texture(columns,q+L*spread*3.5).g));
 float glowEdge=((rim*.45+fillet*.953)*sat(edgeFacing+.13)+tilt*.38+surface*.53)*(.79+.42*m);
 float contrast=sat(scatter*.11+glowEdge*glowEdge*.76+(.5-m)*.089+.56*smoothstep(.37,.56,a)*gold);
 float nearSun=exp(-length(sv)*2.47);
 vec3 shade=mix(vec3(.596,.675,.819),mix(vec3(.51,.524,.683),vec3(1.16,.697,.318),nearSun),gold);
 shade=mix(shade,pow(min(vec3(1.),under),vec3(.454545)),.24);
 vec3 lit=mix(vec3(.993,.994,.97),mix(vec3(1.03,.768,.716),vec3(1.19,.929,.557),nearSun),gold);
 #ifdef ASH
 shade=mix(shade,mix(vec3(.674,.4,.508),vec3(1.13,.642,.368),nearSun),gold*.79);
 lit=mix(lit,mix(vec3(1.15,.681,.542),vec3(1.18,.937,.661),nearSun),gold*.8);
 #endif
 vec3 col=mix(dye(shade),dye(lit),contrast)*(1.+detail*.206*palette.r);
 col+=mix(vec3(1.),vec3(1.,.602,.245),gold)*max(0.,glowEdge-.83)*(.168+.59*nearSun)*sunlight;
 col+=vec3(.266,.033,.002)*nearSun*gold*scatter;
 col=mix(vec3(.034,.043,.128)*(1.37-contrast),col,day);
 col=mix(col,vec3(.23,.272,.339),wetness*.72);
 return mix(under,col,alpha*min(cloud,1.)*smoothstep(-.06,.043,h)*(1.-smoothstep(.54,.69,h)));
}
void main(){
 vec3 d=normalize(skyDir);
 vec3 under=skyBase(d);
 vec3 rgb=clouds(d,under);

 gl_FragColor=vec4(rgb,1.);
}
`

export function makeSky(u:Fields){
 const geo=new T.SphereGeometry(1260,32,20,0,PI*2)
 const mat=new T.ShaderMaterial({uniforms:{...u,columns:{value:cloudBank()}},
  vertexShader:`
   varying vec3 skyDir;
   void main(){
    skyDir=position;
    gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
   }`,fragmentShader:fs,side:T.BackSide,depthWrite:false})
 const sky=new T.Mesh(geo,mat)
 sky.name='Cloud deck'; sky.renderOrder=900;sky.frustumCulled=false
 return sky
}
