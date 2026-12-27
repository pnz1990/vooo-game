import * as T from 'three'
import {TAU,clamp,rng,smooth} from '../../src/math'
import {bake} from '../../src/render/bakery'
import {globals,texture,type Fields} from '../../src/render/field'
import {cloudBank,cloudDeck} from '../../src/render/sky'

// A quilt of cloud tops seen from above, on a torus. Red is the height,
// green and blue its two slopes, alpha how deep a fold lies between domes.
export function quilt(size:number){
   const mask=size-1,h=new Float32Array(size*size),r=rng(40417)
   const dome=(x:number,y:number,rad:number,base:number,rise:number,young:number)=>{
      const R=Math.ceil(rad)
      for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
         const d=(i*i+j*j)/(rad*rad)
         if(d>=1)continue
         const k=((Math.round(x)+i)&mask)+size*((Math.round(y)+j)&mask),v=base+rise*Math.sqrt(1-d)
         if(v>h[k])h[k]=v
      }
      if(!young)return
      const count=young>1?9:6,turn=r(0,TAU)
      for(let i=0;i<count;i++){
         const a=turn+i*TAU/count+r(-.3,.3),out=r(.42,.86),s=rad*r(.3,.52)
         dome(x+Math.cos(a)*rad*out,y+Math.sin(a)*rad*out,s,base+rise*(Math.sqrt(1-out*out)-.12),rise*s/rad*1.25,young-1)
      }
   }
   for(let i=0;i<64;i++){
      const s=r()<.34?r(46,78):r(22,44)
      dome(r(0,size),r(0,size),s,r(0,9),s*r(.42,.7),2)
   }
   // One soft pass keeps the billows from looking like beads.
   const soft=(from:Float32Array,times:number)=>{
      let a=from.slice(),b=new Float32Array(a.length)
      for(let n=0;n<times;n++){
         for(let j=0;j<size;j++)for(let i=0;i<size;i++){
            const J=j*size
            b[J+i]=.4*a[J+i]+.15*(a[J+(i-1&mask)]+a[J+(i+1&mask)]+a[(j-1&mask)*size+i]+a[(j+1&mask)*size+i])
         }
         [a,b]=[b,a]
      }
      return a
   }
   const top=soft(h,2),broad=soft(top,34)
   let hi=0
   for(const v of top)hi=Math.max(hi,v)
   const data=new Uint8Array(size*size*4)
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const k=j*size+i,at=(a:number,b:number)=>top[(a&mask)+size*(b&mask)]
      data[4*k]=255*top[k]/hi
      data[4*k+1]=clamp(128+42*(at(i+1,j)-at(i-1,j)),0,255)
      data[4*k+2]=clamp(128+42*(at(i,j+1)-at(i,j-1)),0,255)
      data[4*k+3]=255*smooth(-7,6,top[k]-broad[k])
   }
   return data
}

// Towers of cumulus round the whole horizon, as a painted cylinder. Red and
// green lean with the surface, blue is the way in from the ragged edge and
// alpha how high a point sits in its own bank.
const span=TAU*1000,wide=3072,tall=640,unit=wide/span
export function banks(){
   const front=new Float32Array(wide*tall).fill(-1e4),lean=new Float32Array(wide*tall*2)
   const edge=new Float32Array(wide*tall).fill(-40),level=new Float32Array(wide*tall),r=rng(9031)
   let floor=0,crown=1
   const ball=(x:number,y:number,z:number,w:number,h:number,young:number)=>{
      const R=Math.ceil((w+22)*unit),i0=Math.round(x*unit),j0=Math.max(0,Math.floor((y-h-22)*unit)),j1=Math.min(tall,Math.ceil((y+h+22)*unit))
      const size=Math.min(w,h)
      for(let j=j0;j<j1;j++){
         const dy=(j/unit-y)/h,row=j*wide,rim=size*-1.5,rise=clamp((j/unit-floor)/(crown-floor))
         for(let i=i0-R;i<=i0+R;i++){
            const dx=(i/unit-x)/w,q=1-dx*dx-dy*dy,k=row+(i<0?(i%wide+wide)%wide:i<wide?i:i%wide),e=q>-3?size*.5*q:rim
            if(e>edge[k])edge[k]=e
            if(q<=0)continue
            const s=Math.sqrt(q),d=z+s*size
            if(d<=front[k])continue
            front[k]=d;lean[2*k]=dx;lean[2*k+1]=dy
            level[k]=rise
         }
      }
      if(!young)return
      const count=young>1?10:7
      for(let i=0;i<count;i++){
         // More growth on the crown than on the flat foot of a cloud.
         const a=Math.PI*(-.12+1.24*(i+r(0,1))/count),s=r(.27,.5),out=r(.72,.95)
         ball(x+Math.cos(a)*w*out,y+Math.sin(a)*h*out,z+size*r(-.05,.5),w*s*r(.8,1.15),h*s*r(.85,1.2),young-1)
      }
   }
   // Azimuth in degrees east of north, then the foot, the width, the height.
   const bank=(az:number,foot:number,w:number,h:number,seed=3)=>{
      const x=az/360*span
      floor=foot;crown=foot+h*1.15
      for(let i=0;i<seed;i++){
         const f=seed>1?i/(seed-1)*2-1:0,s=1-.5*f*f
         ball(x+f*w*.62+r(-.06,.06)*w,foot+h*.3*s,r(-20,20),w*r(.3,.42)*(1.15-.3*Math.abs(f)),h*s*r(.5,.68),2)
      }
   }
   bank(-29,96,120,150,4);bank(-37.5,44,150,120,4);bank(-22,64,90,46,3);bank(33,20,190,100,4);bank(40,54,130,110,3);bank(22,8,150,52,3)
   bank(6,6,200,44,4);bank(-10,8,170,40,4)
   for(let i=0;i<26;i++)bank(60+i*9.6+r(-3,3),r(12,110),r(90,200),r(50,150),Math.floor(r(3,5)))
   for(let i=0;i<34;i++)bank(r(0,360),r(-14,22),r(80,190),r(20,50),3)
   const data=new Uint8Array(wide*tall*4)
   for(let k=0;k<wide*tall;k++){
      data[4*k]=127.5+127*clamp(lean[2*k],-1,1)
      data[4*k+1]=127.5+127*clamp(lean[2*k+1],-1,1)
      data[4*k+2]=clamp(96+edge[k]*3,0,255)
      data[4*k+3]=255*level[k]
   }
   return data
}

// Long soft shafts that fan out from the sun. The resolve lays them over
// the sky and, more faintly, over whatever stands far away in front of it.
export const shafts=/*glsl*/`
vec3 shafts(vec3 d){
   vec3 side=normalize(cross(sun,vec3(0.,1.,0.)));
   vec3 over=cross(side,sun);
   vec2 q=vec2(dot(d,side),dot(d,over));
   float a=length(d-sun),ray=atan(q.x,-q.y);
   float comb=texture(randomField,vec2(ray*.62+.013*t*wind,.137)).g*.6+texture(randomField,vec2(ray*1.7-.021*t*wind,.61)).b*.4;
   float beam=smoothstep(.47,.66,comb)*exp(-a*1.5)*smoothstep(.02,.3,a);
   return day*mix(vec3(.17,.125,.07),vec3(.34,.16,.055),gold)*beam*smoothstep(-.05,.25,sun.y);
}
`
const seaTop=17,seaFoot=1.5,tile=560
// The colours of all clouds here, from the shade of a fold to the lit head.
const inks=/*glsl*/`
vec3 cloudInk(float light,float toSun){
   vec3 shade=mix(vec3(.654,.62,.777),vec3(.867,.747,.751),toSun);
   vec3 half1=mix(vec3(.872,.80,.838),vec3(.972,.878,.818),toSun);
   vec3 lit=mix(vec3(1.008,.945,.918),vec3(1.005,.957,.878),toSun);
   vec3 dusk0=mix(vec3(.405,.318,.505),vec3(.63,.384,.452),toSun);
   vec3 dusk1=mix(vec3(.655,.462,.6),vec3(.965,.585,.468),toSun);
   vec3 dusk2=mix(vec3(.905,.655,.66),vec3(1.12,.796,.522),toSun);
   vec3 dim0=vec3(.092,.096,.215),dim1=vec3(.178,.186,.358),dim2=vec3(.342,.368,.572);
   shade=mix(dim0,mix(shade,dusk0,gold),day);
   half1=mix(dim1,mix(half1,dusk1,gold),day);
   lit=mix(dim2,mix(lit,dusk2,gold),day);
   vec3 c=mix(shade,half1,smoothstep(.04,.42,light));
   return dye(mix(c,lit,smoothstep(.46,.86,light)));
}
#define CLOUD_INK(light,near) cloudInk(.15+.79*light,near)
`
const paint=globals+inks+'#define FAIR\n'+cloudDeck+/*glsl*/`
uniform sampler2D quilt,banks;
varying vec3 skyDir;
float hills(vec2 p,float lod){
   vec2 q=p*${(1/tile).toFixed(7)}+t*wind*vec2(.0031,.0011);
   float a=textureLod(quilt,q,lod).r;
   float b=textureLod(quilt,q.yx*.371+vec2(.31,.17)-t*wind*vec2(.0007,.0004),max(0.,lod-1.4)).r;
   return sat(a*.72+b*.5-.11);
}
vec3 heaven(vec3 d){
   float a=sunward(d),y=max(0.,d.y);
   vec3 veil=horizonTint(d);
   float away=smoothstep(.42,1.3,a);
   vec3 blue=mix(vec3(.655,.735,.865),vec3(.40,.56,.81),smoothstep(.1,.8,y));
   vec3 dusk=mix(vec3(.62,.475,.68),vec3(.285,.305,.565),smoothstep(.05,.8,y));
   vec3 dark=mix(vec3(.128,.14,.31),vec3(.045,.06,.175),smoothstep(.02,.75,y));
   vec3 deep=dye(mix(dark,mix(blue,dusk,gold),day));
   vec3 c=mix(veil,deep,smoothstep(.015,mix(.62,.36,away),y)*mix(.5,1.,away));
   c+=day*mix(vec3(.30,.215,.10),vec3(.55,.235,.05),gold)*exp(-a*a*7.);
   c+=day*vec3(1.1,.74,.38)*(.006/(a+.03))*smoothstep(-.1,.05,sun.y);
   c+=day*vec3(3.2,2.5,1.5)*(1.-smoothstep(.0215,.0245,a));
   if(day<1.){
      vec2 g=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)))*230.;
      float seed=rand(floor(g)+3.7);
      vec2 f=fract(g)-.5;
      float star=smoothstep(.985,.999,seed)*exp(-dot(f,f)*mix(30.,90.,fract(seed*77.)))*(.7+.3*sin(t*1.7+seed*90.));
      c+=vec3(1.05,1.02,1.3)*star*(1.-day)*smoothstep(.02,.24,d.y);
      vec4 milk=texture(randomField,vec2(d.x*.5+d.z*.3,d.y*.7)*.9);
      float band=exp(-sq((d.x*.6+d.y*.55+d.z*.32)*3.4));
      c+=vec3(.052,.048,.12)*band*smoothstep(.35,.7,milk.g)*(1.-day)*smoothstep(0.,.3,d.y);
      float moon=length(d+sun);
      vec3 disc=vec3(1.7,1.62,1.36)*(1.-smoothstep(.043,.0455,moon))*(.8+.35*texture(randomField,(d.xy+sun.xy)*4.).g);
      c+=(1.-day)*(disc+vec3(.34,.38,.62)*.012/(moon+.03)*smoothstep(.75,.05,moon));
   }
   return c;
}
void ragged(vec2 s,out vec2 pull,out vec3 stroke){
   vec2 warp=(texture(randomField,s/610.).gb-.5)*15.+(texture(randomField,s/150.).gb-.5)*7.;
   stroke=brush(s*vec2(.0044,.0072)+.03*warp);
   pull=warp+(texture(randomField,s/39.).gb-.5)*4.+stroke.rg*5.;
}
vec3 towers(vec3 d,vec3 under){
   float h=d.y/max(.0001,length(d.xz));
   if(h>.62||h<-.02)return under;
   float az=azimuth(d);
   vec2 s=vec2(1000.*az-t*wind*1.7,1000.*h);
   vec2 pull;vec3 stroke;
   ragged(s,pull,stroke);
   float other=seam(az);
   if(other>0.){
      vec2 pull1;vec3 stroke1;
      ragged(s-vec2(6283.18531*sign(az),0.),pull1,stroke1);
      pull=mix(pull,pull1,other);stroke=mix(stroke,stroke1,other);
   }
   vec2 uv=(s+pull)*vec2(${(1/span).toPrecision(9)},${(unit/tall).toPrecision(9)});
   vec4 c=texture(banks,uv);
   float inward=(c.b*255.-96.)/3.;
   float alpha=smoothstep(-2.2,3.4,inward+3.*stroke.b);
   if(alpha<.003)return under;
   vec2 tilt=c.rg*2.-1.;
   vec3 n=vec3(tilt,sqrt(max(0.,1.-dot(tilt,tilt))));
   vec3 L=keyLight;
   float da=atan(L.x,-L.z)-az,flat1=length(L.xz);
   vec3 local=normalize(vec3(sin(da)*flat1,L.y+.12,-cos(da)*flat1*.55));
   float toSun=exp(-sq(sunward(d))*1.25);
   float edgeLight=exp(-max(0.,inward)*.075)*toSun;
   float light=sat(.36+.62*dot(n,local)+.24*(c.a-.35)+.16*stroke.x+.5*edgeLight);
   vec3 ink=cloudInk(light,toSun);
   // The foot of each bank dissolves into the haze it stands in.
   float foot=smoothstep(-.02,.2,h)*mix(.55,1.,c.a);
   return mix(under,mix(horizonTint(d),ink,mix(.30,.98,foot)),alpha*min(cloud,1.));
}
vec3 streaks(vec3 d,vec3 under){
   float h=d.y/max(.0001,length(d.xz));
   if(h<.06)return under;
   vec2 p=d.xz/(d.y+.16);
   vec2 q=mat2(.86,.5,-.5,.86)*p;
   vec4 a=texture(randomField,q*vec2(.052,.27)+vec2(t*wind*.0011,0.));
   vec4 b=texture(randomField,q*vec2(.17,.62)+a.gb*.09);
   float wisp=smoothstep(.55,.83,a.g*.72+b.r*.42)*smoothstep(.06,.2,h)*(1.-smoothstep(.9,2.2,h));
   float toSun=exp(-sq(sunward(d))*1.1);
   return mix(under,cloudInk(.72+.3*(b.g-.5),toSun),wisp*.5);
}
vec3 sea(vec3 d,vec3 veil){
   float down=max(.004,-d.y),eye=cameraPosition.y;
   float enter=max(0.,(eye-${seaTop.toFixed(1)})/down),thick=${(seaTop-seaFoot).toFixed(1)}/down;
   float haze1=1.-exp(-enter*.00245);
   if(haze1>.985)return veil;
   vec2 from=cameraPosition.xz+d.xz*enter,way=d.xz*min(thick,190.);
   float lod=clamp(log2(enter*pixel.y*1.05/${(tile/512).toFixed(4)}),0.,6.);
   float f=0.,step1=1./11.,h=0.;
   float last=0.,lastH=1.;
   for(int i=0;i<11;i++){
      f=(float(i)+.6)*step1;
      h=hills(from+way*f,lod);
      if(h>=1.-f)break;
      last=f;lastH=h;
   }
   float a0=(1.-last)-lastH,a1=h-(1.-f);
   f=mix(last,f,sat(a0/max(.0001,a0+a1)));
   vec2 at=from+way*f;
   vec2 q=at*${(1/tile).toFixed(7)}+t*wind*vec2(.0031,.0011);
   vec4 near1=textureLod(quilt,q,lod);
   vec4 broad=textureLod(quilt,q.yx*.371+vec2(.31,.17)-t*wind*vec2(.0007,.0004),max(0.,lod-1.4));
   vec3 stroke=brush(at*.0132+.05*near1.gb);
   vec3 n=normalize(vec3(-(near1.g-.502)*5.2-(broad.b-.502)*2.6,1.,-(near1.b-.502)*5.2-(broad.g-.502)*2.6)+vec3(stroke.r,0.,stroke.g)*.34);
   float toSun=exp(-sq(sunward(normalize(vec3(d.x,.1,d.z))))*.9);
   float high=hills(at,lod);
   float light=sat(.1+.52*dot(n,normalize(keyLight*vec3(1.,.8,1.)))+.36*(high-.3)+.22*(near1.a-.5)+.15*stroke.x);
   vec3 c=cloudInk(light,toSun*.8);
   return mix(c,veil,haze1);
}
vec3 vault(vec3 d){
   // Thin veils high up, the great banks along the edge of the world, and before
   // them the clouds that hang over every island.
   vec3 bare=heaven(d),c=clouds(d,towers(d,mix(bare,streaks(d,bare),.35)));
   float dip=smoothstep(.004,-.05,d.y);
   if(dip>0.)c=mix(c,sea(d,horizonTint(d)),dip);
   return c;
}
`
// The same sky for whatever mirrors it.
export const skyPaint=paint.replace('varying vec3 skyDir;\n','')
export function firmament(u:Fields){
   const mat=new T.ShaderMaterial({uniforms:{...u,columns:{value:cloudBank(true)},quilt:{value:bake(texture(new Uint8Array(512*512*4),512),'cherry','quilt',[512],()=>quilt(512))},
      banks:{value:bake(texture(new Uint8Array(wide*tall*4),wide,tall,false),'cherry','banks',[],banks)}},
      vertexShader:`varying vec3 skyDir;
      void main(){skyDir=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
      fragmentShader:paint+'void main(){gl_FragColor=vec4(vault(normalize(skyDir)),1.);}',side:T.BackSide,depthWrite:false})
   const sky=new T.Mesh(new T.SphereGeometry(1260,48,30),mat)
   sky.name='Firmament';sky.renderOrder=900;sky.frustumCulled=false
   return sky
}
