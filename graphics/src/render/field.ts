import {gouache} from '../art/gouache'
import {bake} from './bakery'
import {unlit} from './lattice'
import {crumple} from './crumple'
import * as T from 'three'
import {V} from '../math'
import {star} from '../world/layout'
import {defaults} from '../state'

export function texture(data:Uint8Array, w:number,h=w,repeat=true) {
 const t=new T.DataTexture(data,w,h,T.RGBAFormat,T.UnsignedByteType)
 t.wrapS=T.RepeatWrapping
 t.wrapT=repeat?T.RepeatWrapping:T.ClampToEdgeWrapping
 t.magFilter=T.LinearFilter
 t.minFilter=T.LinearMipmapLinearFilter
 t.generateMipmaps=true
 t.needsUpdate=true
 return t
}

const square=(size:number)=>texture(new Uint8Array(size*size*4),size)
export const grain=(size=512)=>bake(square(size),'shared','crumple',[size],()=>crumple(size))

export type Fields=Record<string,T.IUniform>
export function lights():Fields{
 const f:Fields={
  t:{value:0},sun:{value:star.clone()},keyLight:{value:new V()},day:{value:1},gold:{value:1},isMirror:{value:0},
  pixel:{value:new T.Vector2(1/1672,1/941)},randomField:{value:grain()},daubs:{value:bake(square(512),'shared','gouache',[512],()=>gouache(512))},
  pipLight:{value:new T.Vector4(0,0,0,0)},
  followTarget:{value:new T.Vector4(0,0,0,0)},
  // A wall that makes way as a whole: two corners of a box, and how far.
  stageLow:{value:new T.Vector4(0,0,0,0)},stageHigh:{value:new T.Vector4(0,0,0,0)},
  viewNear:{value:.045},viewFar:{value:1850},
  // How high the water stands. The Tide Song moves it; everywhere else it is the zero of the map.
  tide:{value:0},
  ...unlit(),
  // Which of the pictures this is that come together to one, see afterimage.ts.
  frame:{value:0},
  // By how much finer textures are looked up than the points of the picture ask for, in halvings.
  finer:{value:0},
 }
 for(const [k,v] of Object.entries(defaults)) f[k]={value:v}
 return f
}
export {setLight} from './lighting'

export const globals=/*glsl*/`
uniform float t,day,gold,wind,haze,cloud,exposure,glow,indirect,ambientOcclusion,shadow,atmosphere,transmission,detail,waves,reflection,refraction,turbidity,sunlight,crest,wetness,grade,focus,scale;
uniform vec3 sun,keyLight;
uniform vec4 pipLight,followTarget,stageLow,stageHigh;
uniform float isMirror,viewNear,viewFar,frame,finer,tide;
uniform vec2 pixel;
uniform sampler2D randomField,daubs;
uniform highp sampler2D neighbourLight;
uniform float neighbourOn;
uniform highp sampler3D latticeVolume;
uniform vec3 latticeMin,latticeSpan;
uniform vec4 latticeTune;
uniform vec3 latticeFire;
// A picture has fewer points than the screen: textures are looked up as if it had as many. three.js calls what goes into a
// corner of a triangle an attribute, and only there one may not ask for that.
#ifndef attribute
vec4 nearer(sampler2D s,vec2 p,float by){return texture(s,p,by+finer);}
#define texture(S,P) texture(S,P,finer)
#endif
float sat(float x){return clamp(x,0.,1.);}
// What everything round about throws back of a sun of one, and how much of the sky is open there. Two looks, a step and
// three steps out from the surface, so a wall takes its light from what it faces. See lattice.ts.
#ifdef BRICK
// Inside the factory ambientSky knows by itself how much of the windows one sees, and the lamps are not always lit.
uniform float lamped;
uniform vec4 lake;
float housedAt=0.,sunken=0.;
#endif
// How far the lattice reaches here: nothing outside its box, where every paint keeps the light it has without one.
float knows=0.,openly=1.;
vec4 rung(vec3 a,float layer){if(latticeFire.y>0.)a.y=clamp(a.y*.5,latticeFire.z,.5-latticeFire.z)+layer;return textureLod(latticeVolume,a,0.);}
vec4 lattice(vec3 p,vec3 n){
   if(latticeTune.y<=0.)return vec4(0.,0.,0.,1.);
   vec3 a=(p+n*latticeTune.z-latticeMin)/latticeSpan,b=(p+n*latticeTune.w-latticeMin)/latticeSpan,e=min(a,1.-a);
   vec4 q=rung(a,0.),w=rung(b,0.);q=.6*q*q+.4*w*w;
   knows=smoothstep(0.,.03,min(e.x,min(e.y,e.z)))*latticeTune.y;
   openly=mix(1.,q.a,knows);
   q=mix(vec4(0.,0.,0.,1.),q*vec4(2.,2.,2.,1.),knows);
   #ifdef BRICK
   q.a=mix(q.a,.88,housedAt*knows);
   // A room lives on what is thrown back, much more so than the harbour, where walls of cream plaster stand in full sun
   // already. And next to a patch of sun neither may burn out.
   float thrown=dot(q.rgb,vec3(.3,.5,.2));
   q.rgb=mix(q.rgb*.45/(1.+3.*thrown),mix(vec3(thrown),q.rgb,.82)*5./(1.+7.*thrown),housedAt);
   #endif
   return q;
}
// And what it throws back of whatever burns there, by day and by night. In the upper half of the volume, on islands that have it.
vec3 embers(vec3 p,vec3 n){
   if(latticeFire.x<=0.)return vec3(0.);
   vec3 a=(p+n*latticeTune.z-latticeMin)/latticeSpan,b=(p+n*latticeTune.w-latticeMin)/latticeSpan,e=min(a,1.-a),q=rung(a,.5).rgb,w=rung(b,.5).rgb;
   // In the dark rock of the volcano the fire is all the light there is. Under the open sky of the day one hardly sees it.
   #ifdef ASH
   float eyes=mix(1.32,.46,openly*day);q*=eyes;w*=eyes;
   #endif
   float burns=1.;
   #ifdef BRICK
   burns=mix(mix(.46,1.,lamped)*mix(3.8,1.73,day),lake.y*.62,sunken);
   #endif
   return (.6*q*q+.4*w*w)*2.*burns*latticeFire.x*smoothstep(0.,.03,min(e.x,min(e.y,e.z)))*(.93+.07*sin(t*1.3+p.x*.21+p.z*.17));
}
// What stands near does this to the light of the point that is being painted, see aura.ts: how much of the sky it leaves,
// how much of the sun, and what it throws back itself.
float skyLeft=1.,sunLeft=1.;
vec3 neighbourGlow=vec3(0.);
// The sun shines through blades and leaves: thin things take little from each other.
void sheer(float how){sunLeft=mix(sunLeft,1.,how);skyLeft=mix(skyLeft,1.,how*.8);}
void nearby(){
#if !defined(attribute)&&!defined(CLEAR)
 if(neighbourOn<.5)return;
 vec4 a=texelFetch(neighbourLight,ivec2(gl_FragCoord.xy),0);
 skyLeft=floor(a.a)/63.;skyLeft*=mix(skyLeft,1.,.25);sunLeft=sat((fract(a.a)-.02)/.96);neighbourGlow=a.rgb*2.2*neighbourOn;
#endif
}
float sq(float x){return x*x;}
float luma(vec3 x){return dot(x,vec3(.2126,.7152,.0722));}
vec3 dye(vec3 srgb){return pow(max(srgb,vec3(.0)),vec3(2.2));}
float noise2(vec2 p){return texture(randomField,p*.03125).g;}
float paper(vec2 p){return texture(randomField,p*.125).r;}
// Two passes of pigment. Coordinates remain attached to the object or terrain.
vec3 brush(vec2 p) {
 vec3 under=texture(daubs,p).rgb;
 vec2 q=mat2(2.71,.69,-.69,2.71)*p;
 vec3 marks=texture(daubs,q+under.rb*.034).rgb;
 return (under-.423)*.65+(marks-.428)*.53;
}
float rand(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// The same, but another one for every picture: what is let through by it dot by dot looks like a veil after a few of them.
float sift(vec2 p){return rand(p+5.588238*frame);}
float viewDepth(float z){return viewNear*viewFar/(viewFar-z*(viewFar-viewNear));}
float sunward(vec3 dir){return length(dir-sun);}
// Inside the great isle of the third chapter there is no sky. A paint that
// is only used in the open knows nothing of that (PETAL alone). One that goes
// in and out asks at every point (HOLLOWS), and one that never leaves the hall
// need not ask (INDOORS). roofed says how far in the point is that is being
// painted, and nook how much of the light in there still finds it. Both are
// set where its shade is looked up. The hollow trunk above has a light of its
// own and the same three kinds of paint (HEART instead of HOLLOWS).
#if defined(HOLLOWS)||defined(HEART)
#define ROOF
#endif
#ifdef PETAL
uniform float woken,within,bowered;
uniform vec4 murk;
#endif
#ifdef ROOF
uniform vec4 spark[5],blot[6];
uniform vec3 sparkInk[5];
#ifdef INDOORS
const float roofed=1.;
#else
float roofed=0.;
#endif
float nook=1.,awake=0.,storey=0.;
#endif
#ifdef HEART
uniform highp sampler3D heartVolume,gapVolume;
uniform vec3 heartMin,heartSpan;
uniform vec4 gapOpen,beamFoot[5],beamWay[5];
uniform vec2 breath;
uniform float cored,crowned;
// What lies below the top of the wind is awake. Above it the tree sleeps.
float woke(vec3 p){return smoothstep(breath.x+8.,breath.x-7.,p.y);}
// Lanterns up there go on one after the other, as the wind reaches them.
float kindled(float y){return mix(.15,1.,smoothstep(breath.x+3.4,breath.x-1.4,y));}
float underRoof(vec3 p){
   if(p.y<45.2||p.y>87.)return 0.;
   float wide=mix(11.3,8.1,smoothstep(47.,57.,p.y));
   return 1.-smoothstep(wide-.7,wide+.7,length(p.xz-vec2(.1,0.)));
}
#endif
#ifdef HOLLOWS
uniform highp sampler3D glowVolume,dawnVolume;
uniform vec3 glowMin,glowSpan;
uniform vec4 wellFoot[3],wellWay[3];
// The light of the great flower does not fill the hall at once. It rolls out
// from the middle of the floor with a bright crest, and stays where it was.
float front(vec3 p){return woken*52.-4.-distance(p,vec3(0.,28.6,0.));}
float woke(vec3 p){return smoothstep(0.,9.,front(p));}
float surge(vec3 p){return woken>0.&&woken<1.?exp(-sq(front(p)-1.6)*.11)*smoothstep(0.,.08,woken)*smoothstep(1.,.9,woken):0.;}
float underRoof(vec3 p){
   float r=length(p.xz);
   if(r>36.||p.y<22.||p.y>43.)return 0.;
   float wide=min(22.9,19.3+.355*max(0.,p.y-26.));
   if(p.x<-15.&&p.z<.5&&p.z>-9.5&&p.y<33.)wide+=3.4;
   if(r<wide&&p.y<43.-.3*max(0.,r-15.))return 1.;
   return p.z>0.&&abs(p.x-4.9)<3.3&&p.y>36.3&&p.y<41.6?smoothstep(34.6,26.5,p.z):0.;
}
#endif
// The Banana Factory is one great hall with the harbour outside. Inside, the
// sky is only what the windows let in: a coarse volume knows for every point
// what the lamps give (rgb) and how much daylight finds its way there (a).
#ifdef BRICK
uniform highp sampler3D hallVolume;
uniform vec3 hallMin,hallSpan;
uniform float inhall;
// Below the floor of the hall there is no daylight but what falls through a
// few iron grates (x, z, half as wide as it is), and a lake that glows: how
// high it stands, how strong, how far the roots have come into bloom, and
// whether the eye is down there.
uniform vec3 grate[5];
const vec2 lean=vec2(.16,.10);
vec4 hall=vec4(0.);
float cellar(vec3 p){return step(20.6,p.x)*step(p.x,109.4)*step(abs(p.z),30.6)*smoothstep(11.25,10.85,p.y);}
// Somebody with two lamps looks for somebody else: where he is and how bright
// they are, which way they point, how far they reach and half of how wide. A
// round box in between throws its shadow.
uniform vec4 seek,seekWay;
uniform vec3 cover[8];
vec3 searched(vec3 p,vec3 n){
 vec2 d=p.xz-seek.xy;float l=length(d);
 if(l>seekWay.z*1.25||p.y>seek.z+4.)return vec3(0.);
 vec2 e=d/max(l,.01);float side=acos(clamp(dot(e,seekWay.xy),-1.,1.)),wide=seekWay.w;
 float cone=smoothstep(wide+.06,wide-.05,side)*smoothstep(seekWay.z*1.16,seekWay.z*.9,l)*smoothstep(.5,1.6,l);
 if(cone<=0.)return vec3(0.);
 for(int i=0;i<8;i++){
  if(cover[i].z<=0.)continue;
  vec2 c=cover[i].xy-seek.xy;float s=dot(c,e);
  if(s>0.&&s<l-.2)cone*=smoothstep(cover[i].z-.12,cover[i].z+.10,abs(c.x*e.y-c.y*e.x)+step(1.55,p.y-seek.z)*9.);
 }
 vec3 to=normalize(vec3(seek.x-p.x,seek.z+2.2-p.y,seek.y-p.z));
 return vec3(1.55,1.18,.58)*cone*seek.w*(.42+.58*sat(dot(n,to)))*mix(1.25,.72,l/seekWay.z)*(.86+.14*sin(side*60.));
}
// The round Shipping Hall under its dome, and the vault that leads into it.
float rounded(vec3 p){
 float q=length(p.xz-vec2(139.,-4.5)),k=sat((q-4.4)/17.5);
 float r=(1.-smoothstep(20.5,21.1,q))*smoothstep(.3,-.3,p.y-(q<4.6?46.:41.25-13.6*k*k));
 vec2 v=abs(p.xz-vec2(116.4,-4.5))-vec2(4.2,5.);
 return max(r,(1.-smoothstep(-.4,.3,max(v.x,v.y)))*step(p.y,20.3))*step(8.,p.y);
}
float housed(vec3 p){
 if(p.x>112.4)return rounded(p);
 vec2 d=abs(p.xz-vec2(56.,0.))-vec2(56.6,30.6);
 vec2 e=abs(p.xz-vec2(50.,62.))-vec2(16.6);
 // The hall under its long roof, and the tower on the hill behind it.
 return max((1.-smoothstep(-.45,.35,max(d.x,d.y)))*smoothstep(.5,-.5,p.y-46.3-max(0.,30.-abs(p.z))*.3333)*step(-20.,p.y),(1.-smoothstep(-.5,.5,max(e.x,e.y)))*step(20.,p.y)*step(p.y,112.));
}
void enter(vec3 p,vec3 n){
 housedAt=housed(p);sunken=cellar(p);
 vec3 cell=(p+n*.9-hallMin)/hallSpan;
 hall=all(greaterThan(cell,vec3(0.)))&&all(lessThan(cell,vec3(1.)))?texture(hallVolume,cell):vec4(0.,0.,0.,1.);
}
#endif
// An island that brings only a palette (src/render/mood.ts). What the hour does
// to it is worked out once a frame, and every paint reads the result.
#ifdef MOOD
uniform vec3 moodKey,moodSky,moodGround,moodNear,moodFar,moodZenith,moodGlow;
uniform vec4 moodAir;
uniform highp sampler3D lampVolume;
uniform vec3 lampMin,lampSpan;
uniform vec4 moodFires[4];
// The Miner's Lamp at his belt, for islands with dark places in them (the word LANTERN in Mood.words): where, and how bright.
#ifdef LANTERN
uniform vec4 moodLamp;
vec3 lantern(vec3 p){vec3 f=moodLamp.xyz-p;float d2=dot(f,f),k=sat(1.-d2*.0062);return vec3(1.30,.80,.40)*moodLamp.w*k*k*2.6/(2.2+d2*.42);}
#endif
vec3 lampAt(vec3 pos){
   vec3 cell=(pos-lampMin)/lampSpan;
   if(any(lessThan(cell,vec3(0.)))||any(greaterThan(cell,vec3(1.))))return vec3(0.);
   vec3 lamp=texture(lampVolume,cell).rgb;
   #ifdef LID
   return lamp*lamp*7.5*mix(1.,.72,day);
   #endif
   return lamp*lamp*7.5*mix(1.,.34,day);
}
// Under a roof with holes in it, see roof.ts. How much of the sun gets to a point: all of it below a hole, and a little
// that has lost its way everywhere else. And what everything round about throws back.
#ifdef LID
uniform vec4 lidMoon,lidGap;
uniform vec3 lidStar[7];
uniform highp sampler3D bounceVolume;
uniform vec3 bounceMin,bounceSpan;
float beamed(vec3 p){
   float high=lidMoon.w-p.y;if(high<0.)return 1.;
   vec2 q=p.xz+keyLight.xz*high/max(keyLight.y,.4)-lidMoon.xy;
   float edge=.10+.011*high,in_=min(lidMoon.z-length(q),length(q-lidGap.xy)-lidGap.z),sum=smoothstep(-edge,edge,in_);
   for(int i=0;i<7;i++){vec2 e=q+lidMoon.xy-lidStar[i].xy;float r=lidStar[i].z;sum+=smoothstep(r+edge,max(0.,r-edge),length(e))*step(.01,r)*.8;}
   return mix(.76*min(1.,sum),1.,lidGap.w);
}
float opened(vec3 p){
   vec2 q=p.xz-lidMoon.xy;
   return max(.70*beamed(p),mix(.13+.25*exp(-dot(q,q)*.0011),1.,lidGap.w));
}
vec4 bounced(vec3 p){
   vec3 cell=(p-bounceMin)/bounceSpan;
   vec4 b=texture(bounceVolume,clamp(cell,vec3(.004),vec3(.996)));return b*b*vec4(2.,2.,2.,.25);
}
#endif
#endif
vec3 lightColour(){
 #ifdef MOOD
 return moodKey*sunlight*(1.-.61*wetness);
 #endif
 #ifdef BRICK
 return (1.-sunken)*(1.+.18*housedAt*latticeTune.y)*mix(vec3(.20,.25,.52),mix(vec3(1.42,1.15,.79),vec3(1.80,1.02,.47),gold),day)*sunlight;
 #endif
 #ifdef PETAL
 return mix(vec3(.235,.27,.56),mix(vec3(1.27,1.10,.855),vec3(1.72,.99,.54),gold),day)*sunlight;
 #endif
 return mix(vec3(.185,.26,.52),mix(vec3(1.07,1.02,.94),vec3(1.78,1.029,.41),gold),day)*sunlight*(1.-.61*wetness);
}
vec3 ambientSky(){
 #ifdef MOOD
 return moodSky;
 #endif
 #ifdef BRICK
 vec3 sky=mix(vec3(.064,.080,.185),mix(vec3(.60,.66,.80),vec3(.60,.50,.66),gold),day);
 vec3 room=mix(vec3(.112,.092,.122),mix(vec3(.345,.290,.262),vec3(.36,.240,.195),gold),day)+hall.a*mix(vec3(.03,.035,.07),vec3(.52,.445,.350),day);
 // The light of the windows is that of the sky, so what lies in the shade is cool. What is warm in there comes from the
 // floor and the walls the sun falls on, and the lattice knows how much of it.
 room=mix(room,mix(vec3(.088,.080,.128),mix(vec3(.190,.190,.240),vec3(.225,.165,.205),gold),day)+hall.a*mix(vec3(.03,.04,.085),mix(vec3(.38,.46,.58),vec3(.46,.40,.50),gold),day),latticeTune.y);
 room=mix(room,mix(vec3(.105,.092,.150),vec3(.128,.136,.196),day)*mix(1.,.48,latticeTune.y),sunken);
 return mix(sky,room,housedAt);
 #endif
 #ifdef PETAL
 vec3 open=mix(vec3(.082,.088,.205),mix(vec3(.63,.615,.80),vec3(.60,.50,.75),gold),day);
 #ifdef HOLLOWS
 open=mix(open,mix(vec3(.165,.128,.285),vec3(.325,.235,.43),awake),roofed);
 #endif
 #ifdef HEART
 open=mix(open,mix(vec3(.150,.100,.215),mix(vec3(.225,.150,.285),vec3(.33,.225,.335),storey),awake)*mix(.62,1.,day),roofed);
 #endif
 return open;
 #endif
 return mix(vec3(.048,.074,.159),mix(vec3(.61,.766,.956),vec3(.508,.622,.957),gold),day);
}
vec3 horizonTint(vec3 dir){
 float a=sunward(dir);
 #ifdef MOOD
 return dye(mix(moodFar,moodNear,1.-smoothstep(.22,1.46,a))*mix(vec3(1.),vec3(.80,.88,.93),smoothstep(0.,-.45,dir.y)));
 #endif
 #ifdef BRICK
 float toSun=1.-smoothstep(.3,1.5,a);
 vec3 morning=mix(vec3(.700,.780,.840),vec3(1.,.905,.735),toSun);
 vec3 evening_=mix(vec3(.560,.490,.640),vec3(1.10,.700,.400),toSun);
 return dye(mix(vec3(.140,.165,.310),mix(morning,evening_,gold),day)*mix(vec3(1.),vec3(.86,.93,.95),smoothstep(0.,-.4,dir.y)));
 #endif
 #ifdef PETAL
 // Cream towards the sun, rose and lavender away from it, and a little
 // deeper where the eye looks down into the clouds.
 float near=1.-smoothstep(.34,1.47,a);
 vec3 dawnVeil=mix(vec3(.868,.79,.85),vec3(.992,.905,.778),near);
 vec3 duskVeil=mix(vec3(.61,.475,.665),vec3(1.09,.688,.43),near);
 vec3 dimVeil=mix(vec3(.148,.152,.318),vec3(.268,.272,.462),1.-smoothstep(.3,1.5,length(dir+sun)));
 vec3 hue=mix(dimVeil,mix(dawnVeil,duskVeil,gold),day);
 return dye(hue*mix(vec3(1.),vec3(.955,.878,.93),smoothstep(-.02,-.42,dir.y)));
 #endif
 #ifdef ASH
 vec3 mist=mix(vec3(.706,.78,.906),vec3(.883,.566,.64),gold);
 vec3 light=mix(vec3(.998,.90,.716),vec3(1.066,.734,.426),gold);
 return mix(vec3(.041,.052,.139),dye(mix(mist,light,exp(-a*a*7.8))),day);
 #endif
 vec3 cool=mix(vec3(.8,.91,1.),vec3(.794,.795,.902),gold);
 vec3 warm=mix(vec3(1.,.967,.87),vec3(1.,.723,.461),gold);
 vec3 sky=mix(cool,warm,.96*exp(-a*a*8.3));
 return mix(vec3(.026,.044,.103),dye(sky),day);
}
// Chapters can bind a small bank of diffuse point sources. Each bank
// has an outer volume so distant fragments skip the individual samples.
#ifdef LOCAL_LAMPS
uniform vec4 localLamp[LOCAL_LAMPS],localInk[LOCAL_LAMPS];
uniform vec3 bankMin,bankMax;
#endif
#ifdef WOOD_WINDOWS
 uniform sampler2D crownMap;
 uniform vec3 raySlant;
 uniform float inWood;
 // Project the skylight openings back to the height of the forest floor.
 // Both the shaft integral and its landing on an object use this map.
 vec2 openingUV(vec3 p){
    vec2 q=p.xz-raySlant.xz*(p.y-4.);
    q+=.043*wind*vec2(sin(.84*t+q.y*.79),cos(.743*t+q.x));
    return (q-vec2(71.,-119.))/48.;
 }
#endif
// A volcanic chapter draws its light into three small plans. lavaMap holds
// the heat of the nearest pool, its level, where a vault covers the floor
// and how high it stands. glowMap is the light of every lamp and crystal
// and its height. aimMap points to the fire and to the lamps.
#ifdef ASH
uniform sampler2D lavaMap,glowMap,aimMap;
uniform vec4 lavaSpan;
// The wayside lamp he stands beside: where its flame is, and how far it has been lit.
uniform vec4 camp;
uniform float beat;
vec2 planned(vec3 pos){return (pos.xz-lavaSpan.xy)/lavaSpan.zw;}
vec4 forge(vec3 pos){return textureLod(lavaMap,planned(pos),0.);}
float sheltered(vec3 pos,vec4 plan){return plan.b*(1.-smoothstep(-.8,1.1,pos.y-plan.a*50.));}
vec3 underglow(vec3 lit,vec3 pigment,vec3 normal,vec3 pos){
   vec4 plan=forge(pos);
   vec2 at=planned(pos);
   vec4 aim=textureLod(aimMap,at,0.)*2.-1.;
   float cave=sheltered(pos,plan);
   // No sky under a vault. What is left is a low violet, the same all day.
   vec3 dim=(pigment*mix(mix(vec3(.25,.2,.34),vec3(.4,.31,.4),sat(.5+.5*normal.y)),mix(vec3(.12,.13,.27),vec3(.25,.24,.37),sat(.5+.5*normal.y)),latticeFire.y*knows)+vec3(.0035,.0025,.007))*sat(indirect*4.);
   lit=mix(lit,dim+lit*.34,cave);
   // The fire lies low and to one side. What faces it is painted by it.
   float rise=max(0.,pos.y-plan.g*50.);
   float heat=plan.r*exp(-rise*mix(.2,.165,cave))*(.88+.12*sin(t*1.37+pos.x*.31+pos.z*.27))*(1.+.35*beat);
   float side=length(aim.xy);
   vec3 toFire=normalize(vec3(aim.x*1.7,-.3-1.1*(1.-side)-.05*rise,aim.y*1.7));
   float face=dot(normal,toFire);
   float lick=.07+.26*sat(face)+.67*smoothstep(.0,.58,face);
   lit*=mix(vec3(1.),vec3(.95,.7,.46),sat(heat*1.15));
   lit+=(pigment+vec3(.014,.009,.003))*vec3(3.5,1.12,.13)*heat*lick*mix(.8,1.4,cave);
   vec4 lamp=textureLod(glowMap,at,0.);
   float above=pos.y-lamp.a;
   vec3 toLamp=normalize(vec3(aim.z,.16-above*.42,aim.w)+vec3(0.,.001,0.));
   float turn=dot(normal,toLamp);
   lit+=(pigment+vec3(.016))*lamp.rgb*exp(-above*above*.085)*(.2+.34*sat(turn)+.46*smoothstep(.05,.44,turn))*mix(1.,.55,day*(1.-cave));
   if(camp.w>0.){
      vec3 q=camp.xyz-pos;float d2=dot(q,q);
      if(d2<56.)lit+=(pigment+vec3(.012,.008,.004))*vec3(4.6,2.35,.76)*camp.w*(.22+.78*smoothstep(-.15,.6,dot(normal,q)*inversesqrt(d2+.02)))*sq(1.-d2/56.)/(.8+d2*.62)*mix(1.,.45,day*(1.-cave));
   }
   return lit;
}
#endif
// The isles float in open air. Clouds below throw a rose light up at what
// faces down, and every lantern is baked into one coarse volume that all
// paints read, so a hundred of them cost a single lookup.
#ifdef PETAL
uniform highp sampler3D lampVolume;
uniform vec3 lampMin,lampSpan;
#ifdef HOLLOWS
// The light of the hollows comes from what grows there, from three wells in
// the turf, and most of all from the middle of the room.
vec3 hollowLight(vec3 lit,vec3 pigment,vec3 normal,vec3 pos){
   vec3 cell=(pos+normal*.8-glowMin)/glowSpan;
   vec3 a=texture(glowVolume,cell).rgb,b=texture(dawnVolume,cell).rgb;
   float on=woke(pos);
   vec3 glow=a*a*6.+b*b*6.*on+vec3(2.1,1.3,.68)*surge(pos);
   vec3 way=vec3(0.,clamp(pos.y+1.5,29.,38.),0.)-pos;
   float far=dot(way,way),face=dot(normal,way)*inversesqrt(far+.01);
   glow+=mix(vec3(.24,.125,.215),vec3(1.32,.82,.55),on)*(.16+.84*smoothstep(-.3,.9,face))/(1.+far*.0065);
   for(int i=0;i<5;i++){
      if(spark[i].w<=0.)continue;
      vec3 q=spark[i].xyz-pos;
      float d=dot(q,q);
      glow+=sparkInk[i]*spark[i].w*(.34+.66*sat(dot(normal,q)*inversesqrt(d+.02)))/(.7+d);
   }
   float speck=.9*(texture(randomField,pos.xz*.11+pos.y*.07).r-.5);
   vec3 well=lightColour();
   for(int i=0;i<3;i++){
      vec3 q=pos-wellFoot[i].xyz,w=wellWay[i].xyz;
      float s=dot(q,w),r=length(q-w*s)+speck;
      glow+=well*wellWay[i].w*smoothstep(wellFoot[i].w,wellFoot[i].w*.62,r)*step(-1.4,s)*(.2+.8*sat(dot(normal,w)));
   }
   // Eyes get used to a bright spot, and petals keep their colour in it.
   float glare=dot(glow,vec3(.3333));
   if(glare>1.15)glow*=(1.15+(glare-1.15)*.2)/glare;
   // No sun to throw a shadow. A soft one at his feet shows where Vooo is.
   // Walls take none.
   float foot=0.,flat_=sat(normal.y*1.6);
   if(flat_>0.){
      vec3 q=pos-followTarget.xyz;
      float drop=max(0.,-.80-q.y);
      foot=followTarget.w*.62*exp(-dot(q.xz,q.xz)*mix(9.,2.4,sat(drop*.3))-drop*.42)*smoothstep(-.5,-.8,q.y)*flat_;
      for(int i=0;i<6;i++){
         if(blot[i].w<=0.)continue;
         vec3 k=pos-blot[i].xyz;
         float low=max(0.,-.1-k.y);
         foot+=(1.-foot)*.56*exp(-dot(k.xz,k.xz)/(blot[i].w*blot[i].w)*mix(1.7,.7,sat(low*.3))-low*.36)*smoothstep(-.05,-.35,k.y)*flat_;
      }
   }
   return (lit+(pigment+vec3(.010,.008,.014))*glow*nook)*(1.-foot);
}
#endif
#ifdef HEART
// In the trunk: what burns there, what the openings let in, the wind in the
// middle that carries petals and their light, and beams that cross the shaft.
vec3 heartLight(vec3 lit,vec3 pigment,vec3 normal,vec3 pos){
   vec3 cell=(pos+normal*.7-heartMin)/heartSpan;
   vec3 a=texture(heartVolume,cell).rgb;
   vec4 seen=texture(gapVolume,cell);
   seen*=seen*2.;
   vec3 sun_=lightColour(),sap=vec3(1.7,.72,.16)*mix(.14,.62,day),outside=sun_*1.25+mix(vec3(.10,.12,.28),vec3(.62,.60,.74),day);
   vec3 glow=a*a*6.*mix(1.12,.82,awake)*kindled(pos.y)+sap*dot(seen,1.-gapOpen);
   vec2 way=vec2(.15,0.)-pos.xz;
   // The petals carry the light along as they turn, so it falls on every
   // flute a little from one side.
   float far=length(way),up_=1.2+.16*clamp(breath.x-pos.y,0.,16.),face=dot(normal,normalize(vec3(way.x*.50+way.y*.87,up_,way.y*.50-way.x*.87))),risen=smoothstep(breath.x+2.5,breath.x-3.5,pos.y);
   float shape=.07+.30*sat(.5+.5*face)+.70*smoothstep(.04,.62,face),turned=mix(1.,.40+.80*shape,.35+.65*crowned);
   glow+=outside*dot(seen,gapOpen)*1.05*turned;
   glow+=mix(vec3(.10,.055,.115),mix(vec3(.92,.45,.47),vec3(.98,.63,.47),storey)*mix(.55,1.,day),risen)*shape*(1.+1.2*breath.y*risen)/(1.+far*far*.018);
   for(int i=0;i<5;i++){
      if(spark[i].w<=0.)continue;
      vec3 q=spark[i].xyz-pos;
      float d=dot(q,q);
      glow+=sparkInk[i]*spark[i].w*(.34+.66*sat(dot(normal,q)*inversesqrt(d+.02)))/(.7+d);
   }
   float speck=.5*(texture(randomField,pos.xz*.13+pos.y*.09).r-.5);
   for(int i=0;i<5;i++){
      if(beamWay[i].w<=0.)continue;
      vec3 q=pos-beamFoot[i].xyz,w=beamWay[i].xyz;
      float s=dot(q,w),r=length(q-w*s)+speck,wide=beamFoot[i].w*(1.+.012*s);
      glow+=sun_*beamWay[i].w*smoothstep(wide,wide*.66,r)*step(-1.,s)*exp(-s*.022)*(.16+.84*sat(-dot(normal,w)));
   }
   // Whatever the crown lets in falls on all that looks up.
   glow+=outside*crowned*turned*(.12+.42*sat(normal.y))*exp((pos.y-86.)*.028)*(1.-.5*smoothstep(3.5,8.,far));
   // With every window open there is light to spare, and eyes get used to it.
   float glare=dot(glow,vec3(.3333));
   glow/=1.+.62*crowned*glare;glare/=1.+.62*crowned*glare;
   if(glare>1.2)glow*=(1.2+(glare-1.2)*.24)/glare;
   float foot=0.,flat_=sat(normal.y*1.6);
   if(flat_>0.){
      vec3 q=pos-followTarget.xyz;
      float drop=max(0.,-.80-q.y);
      foot=followTarget.w*.62*exp(-dot(q.xz,q.xz)*mix(9.,2.4,sat(drop*.3))-drop*.42)*smoothstep(-.5,-.8,q.y)*flat_;
      for(int i=0;i<6;i++){
         if(blot[i].w<=0.)continue;
         vec3 k=pos-blot[i].xyz;
         float low=max(0.,-.1-k.y);
         foot+=(1.-foot)*.56*exp(-dot(k.xz,k.xz)/(blot[i].w*blot[i].w)*mix(1.7,.7,sat(low*.3))-low*.36)*smoothstep(-.05,-.35,k.y)*flat_;
      }
   }
   return (lit+(pigment+vec3(.012,.008,.010))*glow*nook)*(1.-foot);
}
#define hollowLight heartLight
#endif
vec3 petalLight(vec3 lit,vec3 pigment,vec3 normal,vec3 pos){
   #ifdef INDOORS
   lit=hollowLight(lit,pigment,normal,pos);
   #else
   float under=sat(.42-.58*normal.y);
   vec3 cloudGlow=mix(vec3(.035,.036,.085),mix(vec3(.335,.262,.292),vec3(.43,.232,.236),gold),day);
   #ifdef ROOF
   under*=1.-roofed;
   #endif
   lit+=pigment*cloudGlow*under;
   #ifdef ROOF
   if(roofed>0.)lit=mix(lit,hollowLight(lit,pigment,normal,pos),roofed);
   #endif
   #endif
   vec3 cell=(pos+normal*.7-lampMin)/lampSpan;
   if(all(greaterThan(cell,vec3(0.)))&&all(lessThan(cell,vec3(1.)))){
      vec3 lamp=texture(lampVolume,cell).rgb;
      lit+=(pigment+vec3(.012))*lamp*lamp*7.5*mix(1.,.3,day);
   }
   return lit;
}
#endif
#ifdef BRICK
vec3 workLight(vec3 lit,vec3 pigment,vec3 normal,vec3 pos){
 vec3 lamp=hall.rgb*hall.rgb*8.;
 lit+=(pigment+vec3(.013,.009,.006))*lamp*mix(mix(mix(.30,.46,latticeTune.y),1.,lamped)*mix(2.1,mix(.55,.95,latticeTune.y),day),1.25,sunken);
 if(sunken>0.){
  // The syrup gives light like embers do, from below and not very far.
  float high=max(0.,pos.y-lake.x),below=.24+.86*sat(.42-.62*normal.y);
  float over=smoothstep(8.4,7.2,pos.z)*lake.y*exp(-high*.25);
  float ditch=step(8.6,pos.z)*exp(-max(0.,76.6-pos.x)*.24-max(0.,pos.x-84.)*.5-max(0.,pos.y+.3)*.20)*step(60.,pos.x);
  lit+=(pigment+vec3(.02,.012,.004))*vec3(1.34,.80,.225)*below*(over*1.15+ditch*1.1)*mix(1.,.50,latticeTune.y);
  // Daylight through the grates, with their bars in it.
  vec3 sunny=mix(vec3(.30,.38,.80),mix(vec3(2.5,2.05,1.35),vec3(2.7,1.65,.80),gold),day);
  for(int i=0;i<5;i++){
   vec2 q=abs(pos.xz-grate[i].xy-lean*(11.-pos.y));
   float soft=.10+.05*(11.-pos.y),in_=smoothstep(grate[i].z+soft*.4,grate[i].z-soft,max(q.x,q.y));
   if(in_<=0.)continue;
   vec2 bar=abs(fract(q/.62)-.5);
   float bars=mix(1.,smoothstep(.02,.16,min(bar.x,bar.y)),.62*exp(-(11.-pos.y)*.11));
   lit+=(pigment+vec3(.01))*sunny*in_*bars*sat(.10+.95*normal.y+.25*abs(normal.x));
  }
 }
 if(seek.w>0.&&pos.x>113.)lit+=(pigment+vec3(.02))*searched(pos,normal);
 // Lamps throw no shadow of their own. A soft one at his feet says where
 // Vooo is, wherever the sun does not say it already.
 float up_=sat(normal.y*1.6);
 if(up_>0.&&followTarget.w>0.){
  vec3 q=pos-followTarget.xyz;
  float drop=max(0.,-.80-q.y);
  lit*=1.-followTarget.w*mix(.30,.60,housedAt)*exp(-dot(q.xz,q.xz)*mix(9.,2.4,sat(drop*.3))-drop*.30)*smoothstep(-.5,-.8,q.y)*up_;
 }
 return lit;
}
#endif
#ifdef MOOD
// What lamps and flames give. Leaves have a light of their own, and ask for this one besides.
vec3 lampsNear(vec3 pigment,vec3 normal,vec3 pos){
 vec3 lit=(pigment+vec3(.012))*lampAt(pos+normal*.7);
 // Flames that are carried about or were lit just now: the four nearest.
 for(int i=0;i<4;i++){
    vec3 f=moodFires[i].xyz-pos;float d2=dot(f,f);
    lit+=(pigment+vec3(.012))*vec3(1.35,.62,.20)*moodFires[i].w*sat(.45+.55*dot(f,normal)*inversesqrt(d2+.02))*sat(1.-d2*.028)*sat(1.-d2*.028)/(.8+d2)*mix(1.,.45,day);
 }
 #ifdef LANTERN
 if(moodLamp.w>0.){vec3 f=normalize(moodLamp.xyz+vec3(0.,.5,0.)-pos);lit+=(pigment+vec3(.008))*lantern(pos)*sat(.35+.65*dot(f,normal));}
 #endif
 return lit;
}
#endif
vec3 paintedLight(vec3 sunlit,vec3 pigment,vec3 normal,vec3 pos){
 #ifdef WOOD_WINDOWS
 if(inWood>.001&&pos.y<28.&&pos.x>69.&&pos.x<112.&&pos.z< -74.&&pos.z> -118.){
    vec3 windowLight=textureLod(crownMap,openingUV(pos),.32).rgb;
    float layer=inWood*smoothstep(75.,88.,-pos.z)*(1.-smoothstep(18.,28.,pos.y));
    float face=sat(.36+.64*dot(normal,normalize(raySlant)));
    float pool=windowLight.r*.49+smoothstep(.29,.61,windowLight.g)*windowLight.r*.81;
    vec3 goldleaf=vec3(1.,.696,.267)*day*(.28+.78*face);
    sunlit=mix(sunlit,sunlit*vec3(.872,1.06,1.084)+pigment*goldleaf*pool,layer);
 }
 #endif
 #ifdef LOCAL_LAMPS
 if(all(greaterThan(pos,bankMin))&&all(lessThan(pos,bankMax))){
    vec3 energy=vec3(0.);
    for(int i=0;i<LOCAL_LAMPS;i++){
       vec3 dir=localLamp[i].xyz-pos;
       float d=dot(dir,dir);
       float reach=sat(1.-d*localInk[i].w);
       float face=sat(.29+.71*dot(normal,dir)*inversesqrt(.073+d));
       float gain=reach*reach*localLamp[i].w/(.587+d);
       energy+=localInk[i].rgb*gain*(.26+.67*face+.13*smoothstep(.27,.71,face));
    }
    vec3 margin=min(pos-bankMin,bankMax-pos);
    float fade=smoothstep(.0,.796,min(min(margin.x,margin.y),margin.z));
    sunlit+=energy*(pigment+vec3(.021))*fade/(1.+.16*max(energy.x,energy.y));
 }
 #endif
 #ifdef ASH
 sunlit=underglow(sunlit,pigment,normal,pos);
 #endif
 #ifdef PETAL
 sunlit=petalLight(sunlit,pigment,normal,pos);
 #endif
 #ifdef BRICK
 sunlit=workLight(sunlit,pigment,normal,pos);
 #endif
 #ifdef MOOD
 // What faces down gets its light from the ground, and by night every lamp
 // and every glowing flower counts.
 #ifdef LID
 // Two looks at the lattice, a step and three steps out from the surface: so a wall takes its light from what it faces.
 vec4 back=.6*bounced(pos+normal*1.5)+.4*bounced(pos+normal*4.2);
 sunlit+=pigment*(back.rgb*moodKey*3.0*sunlight+back.a*moodSky*2.6)*mix(.35,1.,skyLeft);
 // Where the light comes down is the brightest spot there is, and all planes that look towards it stand out for that.
 vec3 there=vec3(lidMoon.x,9.,lidMoon.y)-pos;float off_=dot(there,there),turned_=dot(normal,there)*inversesqrt(off_+.5);
 sunlit+=pigment*moodKey*sunlight*(1.-lidGap.w)*(.05+.95*smoothstep(-.05,.55,turned_)*(.6+.4*smoothstep(.45,.62,turned_)))*.34/(1.+off_*.00042)*mix(.4,1.,skyLeft);
 #endif
 sunlit+=pigment*moodGround*sat(.42-.58*normal.y)+lampsNear(pigment,normal,pos);
 #endif
 #ifndef LID
 #ifdef HOLLOWS
 // Worked out while the great flower sleeps. When it wakes the whole hall throws back more, and warmer.
 // By night the wells bring moonlight, so there is less of it.
 // Right beside a lamp the lamp itself is enough: there it levels off, or the great flower would burn out.
 if(latticeFire.x>0.&&roofed>0.){vec3 thrown=embers(pos,normal)*mix(vec3(1.6*mix(.55,1.,day)),vec3(2.3,1.75,1.55),woke(pos));sunlit+=(pigment+vec3(.006))*thrown/(1.+1.1*dot(thrown,vec3(.3333)))*roofed*mix(.4,1.,skyLeft);}
 #else
 if(latticeFire.x>0.)sunlit+=(pigment+vec3(.006))*embers(pos,normal)*mix(.4,1.,skyLeft);
 #endif
 #endif
 return sunlit;
}
vec3 air(vec3 radiance, vec3 P){
 vec3 lantern=P-pipLight.xyz;
 float kernel=dot(lantern,lantern);
 float influence=(1.-smoothstep(.041,2.56,kernel))*smoothstep(.027,.065,kernel);
 radiance+=vec3(1.,.624,.136)*radiance*influence*pipLight.w*.62/(.187+kernel);
 if(followTarget.w>0.&&day<1.){
    float aura=(1.-smoothstep(1.8,13.,kernel))/(.93+kernel);
    radiance+=vec3(.061,.036,.008)*aura*pipLight.w*(1.-day);
 }
 vec3 delta=P-cameraPosition;
 float distanceToEye=length(delta);
 vec3 dir=delta/max(.001,distanceToEye);
 float nearSun=exp(-sq(sunward(dir))*23.);
 #ifdef ASH
 // A low, peach-coloured inversion at the foot of the volcano and a
 // thinner, cooler air above it. Preserve the hot cores of lava veins.
 float high=smoothstep(6.,53.,P.y);
 float path=max(0.,distanceToEye-5.);
 float scatter=1.-exp(-haze*path*(.00435-.00246*high+.002*nearSun));
 vec3 farInk=horizonTint(dir);
 vec3 ridge=mix(vec3(.089,.136,.302),vec3(.31,.19,.342),gold);
 ridge=mix(vec3(.029,.035,.087),ridge,day);
 vec3 fill=mix(ridge,farInk,sat(.56-.4*high+.64*nearSun+.32*smoothstep(280.,680.,path)));
 vec3 steam=mix(vec3(.196,.046,.068),mix(vec3(.926,.655,.565),vec3(1.04,.405,.235),gold),day);
 float heightFog=(1.-smoothstep(.8,20.,P.y))*smoothstep(16.,119.,path);
 fill=mix(fill,steam,.71*heightFog);
 fill+=vec3(.48,.173,.042)*nearSun*gold*exp(-path*.0032);
 vec3 result=mix(radiance,fill,scatter);
 #elif defined(BRICK)
 // A hundred metres of flour dust and steam, lit from the windows. Outside,
 // the haze of a warm morning over the sea.
 float path=max(0.,distanceToEye-5.);
 vec3 open=horizonTint(dir);
 float thick=1.-exp(-haze*path*(.00155+.0016*nearSun)*mix(1.,.55,smoothstep(20.,70.,P.y)));
 vec3 outside=mix(radiance,open+day*vec3(.20,.12,.04)*nearSun*(1.+gold),thick);
 vec3 result=outside;
 float share=inhall*housed(P);
 if(share>0.){
  float height=smoothstep(8.,44.,mix(cameraPosition.y,P.y,.7));
  float north=smoothstep(26.,-26.,mix(cameraPosition.z,P.z,.75));
  vec3 dust=mix(vec3(.046,.038,.056),mix(mix(vec3(.190,.180,.190),vec3(.80,.605,.360),north),mix(vec3(.17,.085,.045),vec3(.70,.34,.12),north),gold*.8)*mix(.80,1.12,height),day);
  dust+=.42*hall.rgb*hall.rgb*mix(.3,1.,lamped)*mix(1.,.4,day);
  float down=cellar(P);
  dust=mix(dust,vec3(.074,.070,.098)+vec3(.225,.142,.040)*mix(1.,.42,latticeTune.y)*lake.y*exp(-max(0.,P.y-lake.x)*.30),down);
  // The nearest things stand clear of it, like the front of a stage.
  float deep=max(0.,path-5.);deep*=deep/(deep+16.);
  // Thin enough for the far wall to keep its colours, and cool where no beam lights it up.
  dust=mix(dust,mix(dust,vec3(luma(dust))*vec3(.90,.97,1.12),.55*day*(1.-down))*mix(1.,.86,day),latticeTune.y);
  result=mix(result,mix(radiance,dust,1.-exp(-haze*deep*mix(.0068,.0046,latticeTune.y))),share);
 }
 #elif defined(MOOD)
 // Layers of air: thicker low down over the water, and bright towards the sun.
 float path=max(0.,distanceToEye-4.);
 float low=exp(-max(0.,mix(P.y,cameraPosition.y,.35))*moodAir.w);
 float scatter=1.-exp(-haze*path*(moodAir.x+moodAir.y*nearSun+moodAir.z*low));
 vec3 fill=horizonTint(dir)+moodGlow*nearSun*(.35+.65*low);
 vec3 result=mix(radiance,fill,scatter);
 #elif defined(PETAL)
 // A painter's distance. What is near and in the middle keeps its colour,
 // and what lies behind it is laid in with one pale wash.
 float path=max(0.,distanceToEye-5.);
 float far=path/258.;
 float low=smoothstep(37.,11.,P.y);
 float scatter=1.-exp(-haze*(sq(sq(far))*far+path*(.00026+.0005*nearSun+.0021*low)));
 vec3 fill=horizonTint(dir);
 fill+=day*vec3(.21,.115,.04)*nearSun*(1.+gold);
 vec3 result=mix(radiance,fill,scatter);
 #if !defined(INDOORS)
 if(bowered>0.){
    // Within the crown of the great tree the light is the colour of petals.
    // The further back a wall of blossom stands, the paler it is, and all
    // that lies outside is seen through as much of it as there is on the way.
    vec3 span=vec3(.0185,.040,.0192),o=(cameraPosition-vec3(0.,101.,0.))*span,w=dir*span;
    float b=dot(o,w),a=dot(w,w);
    float leave=(sqrt(max(0.,b*b-a*(dot(o,o)-1.)))-b)/a;
    float inside=max(0.,min(distanceToEye,leave)-7.);
    float toSun=smoothstep(1.7,.15,sunward(dir));
    vec3 rosy=mix(vec3(.885,.655,.725),vec3(1.05,.85,.76),toSun)*mix(.88,1.07,smoothstep(88.,118.,mix(cameraPosition.y,P.y,.6)));
    rosy=mix(vec3(.105,.095,.225),mix(rosy,rosy*vec3(1.05,.80,.76),gold),day);
    result=mix(result,rosy,bowered*haze*(1.-exp(-inside*.0140)));
 }
 #endif
 #ifdef HOLLOWS
 #ifndef INDOORS
 if(P.z>34.3||distanceToEye>62.)return mix(result,murk.rgb,murk.a);
 #endif
 if(within>0.){
    // Air one can see: it takes the colour of whatever glows on the way.
    // Awake, it is gold over the water and lilac under the vault.
    vec3 heart=mix(cameraPosition,P,.62),cell=(heart-glowMin)/glowSpan;
    vec3 a=texture(glowVolume,cell).rgb,b=texture(dawnVolume,cell).rgb;
    float on=woke(heart);
    vec3 mist=mix(vec3(.066,.049,.118),mix(vec3(.47,.28,.25),vec3(.315,.225,.375),smoothstep(28.,40.,heart.y)),on)+1.15*a*a+.7*b*b*on+vec3(.5,.3,.15)*surge(heart);
    float veil=1.-exp(-max(0.,distanceToEye-3.)*mix(.0235,.0112,on));
    result=mix(result,mix(radiance,mist,veil*haze),within);
 }
 #else
 // From below, the world outside is seen through all the air of the hall. It
 // is a small hole far away, so one colour does for the lot.
 result=mix(result,murk.rgb,murk.a);
 #endif
 #ifdef HEART
 #ifndef INDOORS
 float inhale=cored*underRoof(P);
 #else
 float inhale=cored;
 #endif
 if(inhale>0.){
    // Forty metres of air that takes the colour of the light in it.
    vec3 heart=mix(cameraPosition,P,.6),cell=(heart-heartMin)/heartSpan;
    vec3 a=texture(heartVolume,cell).rgb;
    vec4 seen=texture(gapVolume,cell);
    float on=woke(heart),level=smoothstep(47.,85.,heart.y);
    vec3 mist=mix(vec3(.072,.044,.082),mix(vec3(.36,.205,.20),vec3(.80,.56,.42),level),on)*mix(.5,1.,day)+.8*a*a*kindled(heart.y);
    mist+=dot(seen*seen,mix(vec4(.35),vec4(1.),gapOpen))*mix(vec3(.10,.12,.24),vec3(.95,.62,.34),day)*.8+crowned*day*vec3(.42,.32,.25)*level;
    result=mix(result,mix(radiance,mist,(1.-exp(-max(0.,distanceToEye-4.)*mix(.015,.0105,on)))*haze),inhale);
 }
 #endif
 #else
 float height=max(0.,.5*(P.y+cameraPosition.y)-10.);
 float thickness=(.00183+.00088*nearSun+.0026*wetness)*exp(-height*.022);
 float z=max(0.,distanceToEye-2.);
 float scatter=1.-exp(-z*thickness*haze);
 vec3 veil=horizonTint(dir);
 vec3 fill=mix(veil*vec3(.326,.516,.838),veil,mix(.06,.91,nearSun*gold));
 vec3 result=mix(radiance,fill,scatter);
 result+=vec3(.468,.195,.054)*nearSun*gold*scatter*exp(-z*.005);
 #endif
 return mix(radiance,result,atmosphere);
}
`

