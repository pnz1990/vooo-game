import type {WaterProfile} from '../environment/water'
import type {Visibility} from './visibility'
import * as T from 'three'
import type {Painter} from '../gpu/painter'
import {V} from '../math'
import {colourTarget,pass} from './film'
import {Waves} from './waves'
import {globals,type Fields} from './field'
import {obscurance} from './obscurance'
import {penumbra} from './shadow'

const ripples=/*glsl*/`
 uniform sampler2D swell,silk;
 uniform float spectral;
 uniform vec4 pulses[12];

 vec3 train(vec2 x,vec2 k,float amplitude,float phase){
   float a=dot(x,k)+sqrt(9.81*length(k))*t+phase;
   return vec3(sin(a),k*cos(a))*amplitude;
 }
 vec3 gerstner(vec2 x){
   vec3 a=train(x,vec2(1.12,2.67),.019,.5);
   vec2 p=x-.107*a.yz;
   a+=train(p,vec2(-1.83,4.4),.013,2.3);
   a+=train(p,vec2(3.73,6.13),.0084,1.);
   a+=train(p,vec2(-4.41,9.24),.0048,.7);
   a+=train(p,vec2(.03,13.77),.0023,1.);
   return a;
 }
 float wave(vec2 p){
   float a=0.;
   if(spectral>.01)a=(textureLod(swell,p/18.,0.).r-.5)*.20253;
   if(spectral<.99)a=mix(gerstner(p).x,a,spectral);
   return a*waves*(.343+wind);
 }
 vec3 chop(vec2 p,float footprint){
   vec3 z=vec3(0.);
   float f=max(.001,footprint);
   if(spectral>.01){
     float lod=clamp(log2(f*7.111),0.,5.);
     vec4 a=textureLod(swell,p/18.,lod);
     vec4 b=textureLod(silk,p/3.73,clamp(lod+.68,0.,5.));
     z=vec3((a.r-.5)*.20253,(a.gb-.5)*.533+(b.gb-.5)*.256);
   }
   if(spectral<.99)z=mix(gerstner(p)*.537,z,spectral);
   vec4 cap=textureLod(randomField,(p*vec2(1.,2.96)+t*vec2(.245,.92))/6.71,clamp(log2(f*48.),0.,5.));
   vec4 free=textureLod(randomField,(p*-vec2(1.52,3.42)+t*vec2(.316,-.896))/4.69,clamp(log2(f*64.),0.,5.));
   float gust=.79+.98*(paper(p*.281-t*.021)-.5);
   z.yz+=((cap.gb-.5)*vec2(.034,.071)+(free.gb-.5)*vec2(.032,.051))*detail;
   return z*gust*waves*(.343+wind);
 }
 vec3 impact(vec2 p){
    vec3 total=vec3(0.);
    for(int i=0;i<12;i++){
      vec4 seed=pulses[i];
      float age=t-seed.z;
      if(seed.w==0.||age<0.||age>3.)continue;
      vec2 delta=p-seed.xy;
      float r=length(delta);
      float front=r-1.27*age;
      float s=seed.w*exp(-sq(front/(.21+.234*age))-1.25*age)*smoothstep(0.,.136,age);
      total.xy+=s*sin(31.*front+age*12.)*delta/max(.04,r);
      total.z+=s*2.3*smoothstep(.3,.87,sin(front*29.));
    }
    return total;
 }
`

const reservoir=globals+penumbra+ripples+/*glsl*/`
 #ifdef OPEN
 #define REACH 9000.
 #else
 #define REACH 390.
 #endif
 varying vec2 tex;
 uniform mat4 eyeAxes,invProjection,reflectLens,toPicture;
 uniform vec4 mirrorBounds;
 uniform sampler2D sceneColour,sceneZ,mirror;
 uniform float submerge;
 uniform vec3 absorption,scatterInk;
 ${obscurance}
 // The net of light on the bed is the work of the sun: lit is how much of that comes through where one looks.
 vec3 beneath(vec3 substrate,vec3 d,vec3 p,float travel,float lit){
    vec3 light=lightColour();
    vec3 attenuation=absorption*turbidity;
    vec3 T=exp(-travel*attenuation);
    float forward=pow(sat(dot(keyLight,d)),3.);
    vec3 fog=dye(scatterInk)*mix(.045,1.,day);
    fog*=.22+.61*(.57+.47*d.y)+.44*forward;
    float depth=max(.0,tide-p.y);
    vec2 q=p.xz+depth*keyLight.xz*.55;
    // Light gathers along the lines where two sets of waves cross, and runs together in knots.
    vec4 c=textureLod(swell,(q+vec2(0.,t*.021))/8.37,.4),c2=textureLod(silk,q/4.31,.5);
    float line=abs(c.r-.5+.62*(c2.r-.5)),knot=smoothstep(.25,.62,c.a);
    float caustic=.16+.95*sq(sat(1.-line*15.))*(.40+.85*knot)+.22*sat(1.-line*5.);
    // Far away the lines are thinner than a pixel.
    caustic=mix(.42,caustic,smoothstep(52.,17.,distance(p,cameraPosition)));
    float solar=exp(-depth*.26);
    vec3 bed=substrate*mix(vec3(1.),vec3(.396,.694,.715),sat(depth*1.32));
    bed+=caustic*solar*light*lit*vec3(.246,.368,.478)*smoothstep(.0,.31,depth)*waves;
    return T*bed+(1.-T)*fog;
 }
 vec3 volume(vec3 v,vec3 origin,float travel){
    // Integrate attenuated, caustic-modulated sunlight in water.
    float farDist=min(24.,travel);
    vec3 light=normalize(vec3(keyLight.x,.88,keyLight.z*.73));
    float beam=0.;
    float phase=pow(sat(dot(light,v)),3.);
    for(int i=0;i<10;i++){
      float a=(float(i)+.5)*farDist*.1;
      vec3 p=origin+v*a;
      vec2 q=p.xz-(p.y-tide)*light.xz/light.y;
      vec4 s=textureLod(swell,q/18.,2.);
      vec4 b=textureLod(randomField,(q*.044+t*.003),.79);
      float ray=smoothstep(.508,.691,1.66*(s.a-.283)+b.r+.027);
      beam+=ray*exp(-.115*a-.162*abs(p.y-tide));
    }
    return day*vec3(.087,.204,.264)*beam*farDist*.038*(.395+phase*1.77);
 }

 // What the water throws back is mostly in the picture already: the bank, the grass on it, himself. So the ray is followed
 // through the picture first, in strides that grow, and then the last stride is halved until the spot is found. How sure that
 // is comes with it. Only what is hidden, or beyond the edge, is left to the mirror, which is smaller and a little late.
 vec4 inPicture(vec3 p,vec3 r,float along){
    float start=.05+along*.006,grow=1.62,far=start,near_=0.,dice=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*frame,vec2(.06711056,.00583715))));
    far*=.55+.9*dice;
    for(int i=0;i<13;i++){
       vec4 c=toPicture*vec4(p+r*far,1.);
       if(c.w<.1)break;
       vec2 uv=.5+.5*c.xy/c.w;
       if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
       float gap=c.w-viewDepth(textureLod(sceneZ,uv,0.).r);
       if(gap>0.&&gap<(far-near_)*1.2+.25){
          float a=near_,b=far;
          for(int k=0;k<5;k++){
             float m=.5*(a+b);c=toPicture*vec4(p+r*m,1.);uv=.5+.5*c.xy/c.w;
             if(c.w>viewDepth(textureLod(sceneZ,uv,0.).r))b=m;else a=m;
          }
          c=toPicture*vec4(p+r*b,1.);uv=.5+.5*c.xy/c.w;
          float off=abs(c.w-viewDepth(textureLod(sceneZ,uv,0.).r));
          vec2 rest=min(uv,1.-uv);
          float sure=smoothstep(.0,.07,min(rest.x,rest.y))*smoothstep(.10+.02*b,.03+.008*b,off);
          return vec4(textureLod(sceneColour,uv,0.).rgb,sure);
       }
       near_=far;far*=grow;
    }
    return vec4(0.);
 }

 vec3 skyReflection(vec3 r){
   return mix(horizonTint(r),dye(vec3(.293,.592,.844)),smoothstep(.02,.64,r.y));
 }
 #ifdef RUNOUT
 uniform vec4 plunge;
 uniform vec3 plungeBasis;
 vec3 runout(vec2 point){
    vec2 offset=point-plunge.xy;
    vec2 halfSpan=plungeBasis.xy;
    float across=clamp(dot(offset,halfSpan),-plunge.z,plunge.z);
    offset-=across*(halfSpan+plunge.w*vec2(-halfSpan.y,halfSpan.x));
    offset/=plungeBasis.z;
    float d=length(offset);
    if(d>16.)return vec3(0.);
    vec2 dir=offset/max(d,.35);
    // Foam drifts outwards. Two layers of it take turns, each for some seconds: carried on for ever, points that lie side
    // by side would move apart without end, and after a quarter of an hour the foam would be nothing but rays and rings.
    vec2 off=offset/max(d,2.6)*.15;
    float turn=fract(t*.16),second=abs(turn*2.-1.);
    vec4 twist=mix(texture(randomField,point*.063-off*turn),texture(randomField,point*.063+vec2(.37,.61)-off*fract(turn+.5)),second);
    twist=.5+(twist-.5)/sqrt(second*second+(1.-second)*(1.-second));
    float choppy=texture(randomField,point*.207+twist.gb*.048+vec2(.005,-.17)*t).g;
    float edge=d+1.24*(twist.b-.5)+.72*(choppy-.5);
    float crest=sin(6.3*edge-t*6.7);
    float mixup=1.-smoothstep(1.,11.7,edge);
    float material=1.-smoothstep(.4,6.25,edge);
    float bubble=sat(.32+.41*crest+1.1*choppy);
    vec2 wave=dir*crest*.067*mixup+.46*(twist.bg-.5)*material;
    float white=sat(.33*material+material*bubble*.67+.38*mixup*smoothstep(.52,.74,twist.g)*bubble)*sat(.32+twist.r*.57+choppy*.5);
    return vec3(wave,white);
 }
 #endif
 vec3 surface(vec3 p, vec3 direction, float along, float opticalDepth, float footprint,bool below){
    vec2 xz=p.xz;
    float slopeGain=.69+.36*wind;
    vec3 motion=chop(xz,footprint);
    vec3 disturbance=impact(xz);
    #ifdef RUNOUT
    disturbance+=runout(xz);
    #endif
    vec2 slope=(motion.yz*slopeGain+disturbance.xy);
    float thickness=opticalDepth*abs(direction.y);
    if(!below)slope*=.64+.36*smoothstep(.04,.78,thickness);
    vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
    if(below)n=-n;
    vec3 r=reflect(direction,n);
    float nV=clamp(dot(-direction,n),.001,1.);
    float F=.02037+.97963*pow(1.-nV,5.);
    if(below)F=mix(1.,F,smoothstep(.637,.689,nV));
    vec4 clip=reflectLens*vec4(p+r*max(1.4,27.-along*.09),1.);
    vec2 uv=.5+.5*clip.xy/max(.001,clip.w);
    vec2 safe=min(uv-mirrorBounds.xy,mirrorBounds.zw-uv);
    float valid=smoothstep(0.,.027,min(safe.x,safe.y));
    vec3 probe=skyReflection(r);
    vec3 reflected=mix(probe,textureLod(mirror,clamp(uv,.001,.999),.63+smoothstep(21.,161.,along)*.74).rgb,valid*reflection);
    if(!below&&r.y>.004&&reflection>0.){vec4 own=inPicture(p,r,along);reflected=mix(reflected,own.rgb,own.a);}
    vec3 disturbanceV=mat3(viewMatrix)*vec3(slope.x,0.,slope.y);
    vec2 offset=vec2(disturbanceV.x,disturbanceV.z+disturbanceV.y)*.242;
    offset*=refraction*min(1.,opticalDepth/4.)*sat(16./max(.99,along));
    vec2 readUV=clamp(tex+offset,.001,.999);
    float path=viewDepth(texture(sceneZ,readUV).r)*length((invProjection*vec4(2.*readUV-1.,1.,1.)).xyz)-along;
    if(path<0.){readUV=tex;path=opticalDepth;}
    vec3 substrate=texture(sceneColour,readUV).rgb;
    if(below){
       vec3 outgoing=mix(substrate,reflected,F);
       return beneath(outgoing,direction,vec3(0.,tide,0.),along,1.)+volume(direction,cameraPosition,along);
    }
    vec3 sampleP=cameraPosition+direction*(along+path);
    float shadowing=shadeAt(p,vec3(0.,1.,0.));
    vec3 transmissionColour=beneath(substrate,direction,sampleP,path,shadowing);
    vec3 wet=transmissionColour*(.685+.315*shadowing);
    vec3 colour=mix(wet,reflected,F*.799+.063);
    // Conserve highlights at grazing angles using two finite sun lobes.
    vec3 halfRay=normalize(sun-direction);
    vec3 mirrorNormal=normalize(vec3(-slope.x*2.47,1.,-slope.y*2.34));
    vec2 alignment=halfRay.xz-mirrorNormal.xz;
    float k=dot(alignment,alignment*vec2(.205,.479));
    float flash=length(reflect(direction,mirrorNormal)-sun);
    float micro=textureLod(silk,p.xz*.118+vec2(0.,t*.055),.37).r;
    float ripple=exp(-sq(flash*44.))*smoothstep(.39,.69,micro)*1.68;
    float sunPath=length(normalize(direction.xz)-normalize(sun.xz));
    float swellMask=paper((xz+t*vec2(.29,.67))*vec2(.137,.446));
    float glitter=exp(-k*1652.)*(3.87+5.49*smoothstep(.29,.69,swellMask))+exp(-k*151.)*.268;
    float azimuth=exp(-sq(sunPath*12.));
    float range=exp(-18.*sq(direction.y+sun.y));
    vec3 shine=mix(vec3(1.,.962,.873),vec3(1.,.485,.171),gold)*day*sunlight*(1.-wetness*.72);
    colour+=shine*shadowing*(glitter+ripple+.112*azimuth*range);
    // Fresnel-response white water around intersections, fragmented by swash.
    vec4 foamDetail=texture(randomField,xz*.162+vec2(.012,-.006)*t);
    #ifdef OPEN
    // Round the rocks out at sea the surf is seen from far away.
    float swash=.21+.95*smoothstep(25.,150.,along);
    #else
    const float swash=.21;
    #endif
    float rim=1.-smoothstep(.005,swash,thickness+.15*(foamDetail.r-.45));
    // The last finger's breadth of it runs out unevenly over wet ground. Cut off where the land begins, it would show
    // every straight edge the land is made of.
    float film=smoothstep(.0,.055,thickness+.10*(foamDetail.r-.56)+.024*(foamDetail.b-.6));
    float foam=smoothstep(.28,.70,foamDetail.g)*rim*film*.623+disturbance.z;
    colour=mix(colour,vec3(.693,.94,.987)*mix(.085,1.,day)*(.49+.51*shadowing),sat(foam*crest));
    colour=mix(substrate*.80,colour,film);
    #ifdef OPEN
    // Miles of it: the far water goes up into the same haze as the coast.
    return mix(air(colour,p),horizonTint(direction),.82*(1.-exp(-max(0.,along-140.)*.0011)));
    #endif
    return air(colour,p);
 }
 // Thin warm light along the exposed silhouette, filtered in the
 // direction of the sun. Test actual disocclusion behind the surface,
 // so the keys and folds on the figure do not produce bright contours.
 float reveal(vec2 offset,float d){
    float z=viewDepth(texture(sceneZ,tex+offset).r);
    return smoothstep(.192,.471,z-d);
 }
 vec3 backlight(vec3 dir,float d,float mask){
    if(mask<.649||mask>.803||d>18.||day<.01)return vec3(0.);
    float through=sat((mask-.65)*6.63);
    float face=smoothstep(.48,.96,dot(dir,sun));
    vec2 disk=vec2(dot(eyeAxes[0].xyz,sun-dir),dot(eyeAxes[1].xyz,sun-dir));
    vec2 source=normalize(disk+vec2(.0,.307));
    vec2 crosswise=vec2(-source.y,source.x);
    vec2 scalePx=pixel*clamp(.0061/(pixel.y*d),.84,4.);
    vec2 a=scalePx*source,b=scalePx*crosswise;
    float edge=.46*reveal(a,d)+.21*reveal(1.77*a,d);
    edge+=.31*reveal(a*.68+b*.93,d)+.31*reveal(a*.68-b*.93,d);
    edge+=.23*reveal(-a*.31+1.02*b,d)+.23*reveal(-a*.31-1.02*b,d);
    edge+=.136*(reveal(b*1.77,d)+reveal(-b*1.77,d));
    edge+=.164*reveal(1.81*a+1.94*b,d)+.164*reveal(1.81*a-1.94*b,d);
    vec3 honey=mix(vec3(1.,.911,.727),vec3(1.57,.701,.153),gold);
    return honey*day*sunlight*(1.-.813*wetness)*face*(.336+.664*through)*edge;
 }
 void main(){
    vec3 ray=(invProjection*vec4(tex*2.-1.,1.,1.)).xyz;
    vec3 direction=normalize(mat3(eyeAxes)*ray);
    float solid=texture(sceneZ,tex).r;
    float toObject=viewDepth(solid)*length(ray);
    #ifdef OPEN
    if(solid>.999999)toObject=1e6;
    #endif
    // Whatever is drawn after this has to know how far away the water is.
    gl_FragDepth=solid;
    vec4 matte=texture(sceneColour,tex);
    // Whatever shines, and the sky, has no hollows: there nobody has to look for them.
    vec3 seenAt=ray*(toObject/length(ray)),dx=dFdx(seenAt),dy=dFdy(seenAt);
    vec3 behind=matte.rgb;
    if(matte.a<.996&&solid<.999999)behind*=mix(shadeCavities(seenAt,dx,dy),1.,matte.a);
    behind+=backlight(direction,toObject/length(ray),matte.a);
    float signY=direction.y>0.?1.:-1.;
    float denom=signY*max(abs(direction.y),.00016);
    float along=(tide-cameraPosition.y)/denom;
    vec3 stillPoint=cameraPosition+direction*along;
    float footprint=length(dFdx(stillPoint.xz))*.78+length(dFdy(stillPoint.xz))*.09;
    float h=wave(cameraPosition.xz);
    bool below=cameraPosition.y-tide<h;
    if((below?signY<.0:signY>.0)||along>min(REACH,toObject+.95)){
      if(below){
         vec3 p=cameraPosition+direction*toObject;
         behind=beneath(behind,direction,p,toObject,1.)+volume(direction,cameraPosition,toObject);
      }
      gl_FragColor=vec4(behind,1.);return;
    }
    float shift=0.;
    if(along<42.){
      for(int i=0;i<3;i++){
         vec2 uv=cameraPosition.xz+direction.xz*max(.001,along+shift);
         shift=mix(shift,wave(uv)/denom,.71);
      }
      along+=shift*(1.-smoothstep(17.,42.,along));
    }
    along=max(.012,along);
    if(along>=toObject){
       if(below)behind=beneath(behind,direction,cameraPosition+direction*toObject,toObject,1.);
       gl_FragColor=vec4(behind,1.);return;
    }
    vec3 point=cameraPosition+direction*along;
    gl_FragDepth=sat((viewFar-viewNear*viewFar*length(ray)/along)/(viewFar-viewNear));
    vec3 rgb=surface(point,direction,along,toObject-along,footprint,below);
    gl_FragColor=vec4(rgb,1.);
 }
`

export class Lake {
 mirror=colourTarget(1,1,true)
 out=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,generateMipmaps:false})
 reflected=new T.PerspectiveCamera()
 focus=new V()
 cached=new T.Matrix4()
 readonly bounds=new T.Vector4(0,0,1,1)
 private crop=new T.Matrix4()
 private lastEye=new V()
 private lastTurn=new T.Quaternion()
 private lastFov=0
 last=-100
 hour=-1
 private level=0
 waves=new Waves()
 pulses=Array.from({length:12},()=>new T.Vector4(0,0,0,0))
 end=0
 surface
 constructor(readonly u:Fields,profile:WaterProfile={}) {
   this.mirror.texture.generateMipmaps=true
   this.mirror.texture.minFilter=T.LinearMipmapLinearFilter
   u.swell={value:this.waves.swell};u.silk={value:this.waves.silk}
   u.spectral={value:1};u.pulses={value:this.pulses};u.submerge={value:0}
   const {runout,openSea,absorption=[.42,.16,.121],scatter=[.058,.53,.677]}=profile
   this.surface=pass(reservoir,{...u,absorption:{value:new V(...absorption)},scatterInk:{value:new V(...scatter)},
     mirror:{value:this.mirror.texture},mirrorBounds:{value:this.bounds},eyeAxes:{value:null},toPicture:{value:new T.Matrix4()},
     invProjection:{value:null},reflectLens:{value:new T.Matrix4()},sceneColour:{value:null},sceneZ:{value:null}})
   const {uniforms,defines}=this.surface.material
   Object.assign(this.surface.material,{transparent:true,blending:T.NoBlending,depthTest:true,depthFunc:T.AlwaysDepth,depthWrite:true})
   this.surface.name='The lake'
   if(openSea)defines.OPEN=1
   if(runout){
      const {x,z,yaw,skew,halfWidth,spread}=runout
      uniforms.plunge={value:new T.Vector4(x,z,halfWidth,skew)}
      uniforms.plungeBasis={value:new V(Math.cos(yaw),-Math.sin(yaw),spread)}
      defines.RUNOUT=1
   }
 }
 impulse(x:number,z:number,t:number,force=.226){
    this.pulses[this.end].set(x,z,t,force)
    this.end=(this.end+1)%12
 }
 resize(w:number,h:number){
    this.mirror.setSize(Math.ceil(w*.58),Math.ceil(h*.58))
    this.out.setSize(w,h)
 }
 prepare(renderer:Painter,scene:T.Scene,camera:T.PerspectiveCamera,visibility:Visibility,rect?:T.Vector4){
    const {u,reflected:cam}=this
    const eye=camera.position
    if(u.spectral.value>0)this.waves.update(renderer,u.t.value)
    const below=this.waves.below(eye.x,eye.y-u.tide.value,eye.z,u.waves.value)
    u.submerge.value=Number(below)
    if(u.reflection.value===0)return
    camera.updateMatrixWorld()
    const instant=u.t.value
    const age=instant-this.last
    // The cached matrix is still the projection of the previous mirror.
    // Reproject the current wavy surface into it between reflection frames.
    // An orbit, a camera cut or approaching the surface forces a refresh.
    if(age>=0&&age<1/15-.0001){
       if(this.hour===u.hour.value&&this.level===u.tide.value&&this.cached.equals(camera.matrixWorld))return
       const b=this.bounds
       const corner=rect&&(b.z-b.x)*(b.w-b.y)<.404&&rect.x>b.x-.102&&rect.y>b.y-.102&&
          rect.z<b.z+.102&&rect.w<b.w+.102
       if((corner||age<1/24-.0001)&&u.followTarget.value.w>0&&camera.position.y-u.tide.value>1.15&&this.level===u.tide.value&&
          Math.abs(this.hour-u.hour.value)<.017&&this.lastEye.distanceToSquared(camera.position)<(corner?.227:.061)&&
          Math.abs(this.lastTurn.dot(camera.quaternion))>(corner?.99898:.9994)&&Math.abs(camera.fov-this.lastFov)<1.79)return
    }
    this.lastEye.copy(camera.position)
    this.lastTurn.copy(camera.quaternion)
    this.lastFov=camera.fov
    this.cached.copy(camera.matrixWorld);this.last=instant;this.hour=u.hour.value;this.level=u.tide.value
    cam.position.copy(camera.position);cam.position.y=2*u.tide.value-cam.position.y
    camera.getWorldDirection(this.focus)
    this.focus.y*=-1;this.focus.add(cam.position)
    cam.up.set(0,1,0).applyQuaternion(camera.quaternion).multiplyScalar(-1)
    cam.up.y*=-1
    cam.lookAt(this.focus)
    cam.projectionMatrix.copy(camera.projectionMatrix)
    cam.projectionMatrix.elements[0]*=.796
    cam.projectionMatrix.elements[5]*=.737
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    cam.updateMatrixWorld()
    this.surface.material.uniforms.reflectLens.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    this.bounds.set(0,0,1,1)
    const m=this.mirror
    m.viewport.set(0,0,m.width,m.height)
    if(rect&&!below&&(rect.x+rect.y>0||rect.z+rect.w<2)){
       const x=Math.floor(rect.x*m.width),y=Math.floor(rect.y*m.height)
       const w=Math.ceil(rect.z*m.width)-x,h=Math.ceil(rect.w*m.height)-y
       m.viewport.set(x,y,w,h)
       this.bounds.set(x/m.width,y/m.height,(x+w)/m.width,(y+h)/m.height)
       // Keep the full projection in reflectLens. Clip just the draw
       // camera to a texel-aligned subfrustum in the original target.
       this.crop.makeScale(m.width/w,m.height/h,1)
       this.crop.setPosition((m.width-2*x-w)/w,(m.height-2*y-h)/h,0)
       cam.projectionMatrix.premultiply(this.crop)
       cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    }
    u.isMirror.value=below?-1:1
    visibility.select(cam,u.isMirror.value)
    renderer.setRenderTarget(this.mirror)
    renderer.render(scene,cam)
    u.isMirror.value=0
 }
 private plain?:ReturnType<typeof pass>
 /** Without any water: the picture as it is, but in a canvas of its own, so that
  * whatever is drawn on top may still read how far away things are. */
 dry(renderer:Painter,camera:T.PerspectiveCamera,source:T.WebGLRenderTarget){
    this.plain??=pass('varying vec2 tex;uniform sampler2D scene;void main(){gl_FragColor=vec4(texture2D(scene,tex).rgb,1.);}',{scene:{value:null}})
    this.plain.material.uniforms.scene.value=source.texture
    renderer.setRenderTarget(this.out);renderer.render(this.plain,camera)
    return this.out.texture
 }
 /** The `scene` with this lake in it: first all that is solid, into `solid`, then the water over it, and then whatever one
  * can see through. Mist, spray and sparks hang before the water as well, and any sooner it would wash them away. */
 draw(renderer:Painter,scene:T.Scene,camera:T.PerspectiveCamera,solid:T.WebGLRenderTarget,on:{before?():void;after?():void}={}){
    const {surface,out,u}=this,f=surface.material.uniforms
    f.eyeAxes.value=camera.matrixWorld
    f.invProjection.value=camera.projectionMatrixInverse
    f.toPicture.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    f.sceneColour.value=solid.texture
    f.sceneZ.value=solid.depthTexture
    // Whoever is under water sees all of it through the water.
    surface.renderOrder=u.submerge.value?1e9:-1e9
    surface.userData.into=out
    surface.onBeforeRender=()=>on.before?.()
    surface.onAfterRender=()=>on.after?.()
    scene.add(surface)
    renderer.setRenderTarget(solid)
    renderer.render(scene,camera)
    surface.removeFromParent()
    return out.texture
 }
}
