import * as T from 'three'
import {clamp,PI,rng,TAU} from '../math'
import {ray} from '../world/layout'
import {bake} from './bakery'
import {globals,texture,type Fields} from './field'

// A distant cloud deck is stored in cylindrical coordinates. Every point holds
// the near and far intersections with billows as well as local optical thickness.
// This avoids baking in either the viewing direction or the colour of the light.
export function bank(fair:boolean){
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
 // Round the rest of the sky.
 if(!fair)for(let i=0;i<79;i++){
    const x=rand(734,span-794)
    const h=rand(96,598)
    billow(x,h,rand(-21,19),rand(35,138),rand(17,82),rand(30,90),2)
 }
 // Or fair weather clouds over the open sea. Heads crowd towards the
 // middle, and all of them rest on the same calm base. The low ones are far
 // away and small, so that the sky has a floor one can see run out to sea.
 function heap(x:number,base:number,w:number,h:number,depth:number){
    billow(x,base+h*.17,depth,w,h*.21,h*.5,1)
    const n=3+Math.round(w/19)
    for(let i=0;i<n;i++){
       const f=clamp((i+.5+rand(-.38,.38))/n*2-1,-1,1),top=h*(1-.76*Math.pow(Math.abs(f+.16),1.5))*rand(.62,1.04),r=Math.max(6,Math.min(top*.55,w*.42))
       billow(x+f*w*.8,base+top-r,depth+rand(-9,17),r*rand(1.02,1.32),r,r*1.05,r>17?2:1)
       if(top>r*2.1)billow(x+f*w*.72+rand(-6,6),base+top*.36,depth+rand(-3,12),r*1.24,top*.33,r,1)
    }
 }
 if(fair){
    // A few great towers, each with its company of small ones to one side, and
    // clear blue in between.
    for(let i=0;i<9;i++){
       const x=790+(span-1640)*(i+.5+rand(-.24,.24))/9,base=rand(168,262),w=rand(118,206),side=i%2?1:-1
       heap(x,base,w,w*rand(.62,.96),rand(-12,16))
       heap(x+side*w*rand(.86,1.12),base+rand(-9,7),w*rand(.42,.6),w*rand(.2,.36),rand(-26,-8))
       for(let k=0;k<3;k++)heap(x+side*w*rand(1.3,2.5),base+rand(-46,96),rand(20,48),rand(12,27),rand(-14,12))
    }
    for(let i=0;i<13;i++)heap(734+(span-1528)*((i*.6180339887+.21)%1),rand(140,172),rand(30,84),rand(12,28),rand(-12,12))
    for(let i=0;i<8;i++){
       const x=760+(span-1580)*((i*.6180339887+.4)%1),y=rand(400,560),w=rand(70,150)
       heap(x,y,w,w*rand(.3,.5),rand(-12,12));if(i%2)heap(x+w*1.5,y+rand(-30,40),w*.4,w*.2,0)
    }
 }
 const data=new Uint8Array(width*height*4)
 for(let i=0;i<front.length;i++){
    const a=front[i],b=back[i]
    data[4*i]=clamp(a+77,0,255)
    data[4*i+1]=clamp((a-b)*1.75,0,255)
    data[4*i+2]=clamp(64+edge[i]*5,0,255)
    data[4*i+3]=clamp(b+150,0,255)
 }
 return data
}
export const cloudBank=(fair:boolean)=>bake(texture(new Uint8Array(4096*512*4),4096,512,false),'shared','bank',[fair],()=>bank(fair))

// Every sky of the game is hung with these clouds. `under` is the bare sky
// behind them. With FAIR they stand over the open and are lit from above.
export const cloudDeck=/*glsl*/`
uniform sampler2D columns;
const vec2 spread=vec2(${(1/(TAU*1260)).toPrecision(11)},${(4096/512/(TAU*1260)).toPrecision(11)});
// Where south is, east meets west. Four neighbouring pixels must not stand on
// both ends of the picture at once, or a line runs down through the clouds.
// All four have to be asked, on either side, before anybody is moved.
float azimuth(vec3 d){float a=atan(d.x,-d.z),jump=fwidth(a);return a<0.&&jump>3.?a+6.28318531:a;}
// The brush does not come round to where it began. Close to the seam both ends
// are painted over each other: this says how much of the other one.
float seam(float a){return .5-.5*smoothstep(0.,.21,3.14159265-abs(a));}
// How the brush pulls at an outline: where to, the long pull, the pigment and its density.
void strokes(vec2 s,float blow,out vec2 pull,out vec2 streak,out vec3 palette,out float m){
 vec2 delta=texture(randomField,s/574.+vec2(.0009*blow,0.)).gb-.5;
 streak=texture(randomField,s/171.-vec2(.0015,.001)*blow).gb-.5;
 vec2 fine=texture(randomField,s/43.).gb-.5;
 palette=brush(s*vec2(.0051,.0093));
 pull=delta*7.1+streak*3.8+fine*1.32+palette.gb*3.;
 m=texture(randomField,s/82.).r;
}
vec3 clouds(vec3 d,vec3 under){
 float h=d.y/max(.0001,length(d.xz));
 if(h<-.079 || h>.69||cloud<.001)return under;
 float a=azimuth(d);
 vec2 s=vec2(1260.*a,1260.*h+114.);
 float blow=t*wind;
 s.x-=blow*.78;
 vec2 pull,streak;vec3 palette;float m;
 strokes(s,blow,pull,streak,palette,m);
 float other=seam(a);
 if(other>0.){
   vec2 pull1,streak1;vec3 palette1;float m1;
   strokes(s-vec2(7916.81349*sign(a),0.),blow,pull1,streak1,palette1,m1);
   pull=mix(pull,pull1,other);streak=mix(streak,streak1,other);palette=mix(palette,palette1,other);m=mix(m,m1,other);
 }
 vec2 q=(s+pull)*spread;
 vec4 c=texture(columns,q);
 float dist=(255.*c.b-64.)*.2;
 float alpha=smoothstep(-1.4,1.7,dist);
 if(alpha<.001)return under;
 float opt=c.g;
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
 float contrast=sat(scatter*.11+glowEdge*glowEdge*.76+(.5-m)*.089);
 float nearSun=exp(-length(sv)*2.47);
 // By day the light falls from above: white heads, each one round for itself,
 // over a belly that takes the blue of the air below.
 // In the evening that holds for those the sun does not shine through: it
 // reaches their heads from the side, and their bellies go mauve.
 #ifdef FAIR
 float fair=(1.-gold*day)*(1.-wetness);
 #else
 const float fair=0.;
 #endif
 float across=max(fair,smoothstep(.34,.95,length(sv*vec2(1.,.6)))*gold*day);
 if(across>.001){
   vec2 up=vec2(clamp(sv.x*1.4,-.55,.55),1.);
   float over=(255.*texture(columns,q+up*spread*25.).b-64.)*.2+streak.x*13.;
   float crown=1.-smoothstep(-9.,25.,over);
   float swell=sat(.42+(c.r-texture(columns,q+up*spread*9.).r)*8.5),lobe=sat(.5+(c.r-texture(columns,q+up*spread*3.4).r)*15.);
   float form=sat(crown*.60+swell*.34+lobe*.24-.20+(m-.5)*.16+fillet*.10);
   contrast=mix(contrast,form*form*(3.-2.*form),across);
 }
 vec3 shade=mix(mix(vec3(.596,.675,.819),vec3(.655,.745,.888),fair),mix(vec3(.51,.524,.683),vec3(1.16,.697,.318),nearSun),gold);
 shade=mix(shade,pow(min(vec3(1.),under),vec3(.454545)),.24);
 vec3 lit=mix(vec3(.993,.994,.97),mix(vec3(1.03,.768,.716),vec3(1.19,.929,.557),nearSun),gold);
 #ifdef ASH
 shade=mix(shade,mix(vec3(.674,.4,.508),vec3(1.13,.642,.368),nearSun),gold*.79);
 lit=mix(lit,mix(vec3(1.15,.681,.542),vec3(1.18,.937,.661),nearSun),gold*.8);
 #endif
 vec3 col=mix(dye(shade),dye(lit),contrast)*(1.+detail*.206*palette.r);
 col+=mix(vec3(1.),vec3(1.,.602,.245),gold)*max(0.,glowEdge-.83)*(.168+.59*nearSun)*sunlight;
 col+=vec3(.266,.033,.002)*nearSun*gold*scatter;
 #ifdef FAIR
 // By night the moon does it, more softly.
 col=mix(mix(vec3(.026,.036,.112),vec3(.118,.142,.292),contrast)*(1.+detail*.16*palette.r),col,day);
 #else
 col=mix(vec3(.034,.043,.128)*(1.37-contrast),col,day);
 #endif
 // An island with colours of its own dips the same clouds into them.
 #if defined(MOOD)&&!defined(CLOUD_INK)
 #define CLOUD_INK(c,s) mix(dye(mix(mix(moodZenith,moodFar,.62),moodNear*.94,.5*s)),dye(mix(moodFar*1.16+.05,moodNear*1.13,sat(.25+s))),c)
 #endif
 #ifdef CLOUD_INK
 col=CLOUD_INK(contrast,nearSun)*(1.+detail*.12*palette.r);
 #endif
 col=mix(col,vec3(.23,.272,.339),wetness*.72);
  // Over the open sea the far ones drown in the haze instead of being cut off.
 #ifdef FAIR
 float low=smoothstep(-.004,.105,h);
 #else
 float low=smoothstep(-.06,.043,h);
 #endif
 return mix(under,col,alpha*min(cloud,1.)*low*(1.-smoothstep(.54,.69,h)));
}
`

const fs=globals+cloudDeck+/*glsl*/`
varying vec3 skyDir;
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
 #ifdef MOOD
 sky=mix(dye(moodZenith),horizonTint(normalize(vec3(d.x,.0001,d.z))),exp(-y*3.7));
 sky+=moodGlow*(1.5*exp(-a*3.4)+.05/(.05+a));
 #endif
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

void main(){
 vec3 d=normalize(skyDir);
 vec3 under=skyBase(d);
 vec3 rgb=clouds(d,under);

 gl_FragColor=vec4(rgb,1.);
}
`

// With `fair` the sky is one of high white clouds over the sea, lit from above.
// Without it, it is the evening that was composed for the valley.
export function makeSky(u:Fields,{fair=false}={}){
 const geo=new T.SphereGeometry(1260,32,20,0,PI*2)
 const mat=new T.ShaderMaterial({uniforms:{...u,columns:{value:cloudBank(fair)}},defines:fair?{FAIR:1}:{},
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
