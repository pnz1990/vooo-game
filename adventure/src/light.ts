import * as T from 'three';
import {clamp,cos,sin,tau,mix,random,smooth,wave} from './land';
import {solid,vector} from './forms';

// A wrapped value noise atlas. Each channel has an independent seed.
function field(){
  const n=256,data=new Uint8Array(n*n*4),rand=random(458);
  for(let i=0;i<data.length;i++)data[i]=rand()*256;
  const map=new T.DataTexture(data,n,n,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipMapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;return map
}
export const air={
  clock:{value:0},sunRay:{value:vector()},mist:{value:new T.Color()},zenith:{value:new T.Color()},
  cloud:{value:new T.Color()},gold:{value:new T.Color()},noiseMap:{value:field()},
  rain:{value:0},wet:{value:0},day:{value:1},player:{value:vector()},
  magic:{value:0},cave:{value:0}
};
export const common=`
  uniform float clock, rain, wet, day, magic, cave;
  uniform vec3 sunRay, mist, zenith, cloud, gold, player;
  uniform sampler2D noiseMap;
  float noise2D(vec2 p){return texture2D(noiseMap,p/256.).r;}
  float fb(vec2 p){
    mat2 rot=mat2(1.74,1.2,-1.2,1.74);
    return .54*noise2D(p)+.265*noise2D(rot*p)+.13*noise2D(rot*rot*p)+.065*noise2D(rot*rot*rot*p);
  }
  float rays(vec3 p){
    vec2 a=p.xz+p.y*sunRay.xz*.42;
    float f=noise2D(a*.6+clock*.26)+noise2D(a*.85-clock*.17);
    float g=noise2D(a*.82-clock*.35)+noise2D(a*1.13+clock*.15);
    return .5*smoothstep(.86,.997,1.-abs(f-1.))+.55*smoothstep(.9,.997,1.-abs(g-1.));
  }
  vec3 waterFog(vec3 d){
    return mix(vec3(.008,.071,.153),vec3(.054,.54,.57),clamp(.48+.52*d.y+cameraPosition.y*.018,0.,1.));
  }
`;
const skyFrag=common+`
varying vec3 sight;
void main(){
  vec3 d=normalize(sight);
  float a=dot(d,sunRay);
  float h=max(.0,d.y);
  vec3 col=mix(mist,zenith,pow(smoothstep(-.08,.66,h),.55));
  col+=gold*(.19*pow(max(a,0.),7.)+.32*pow(max(a,0.),75.));
  col+=vec3(2.,1.52,.93)*smoothstep(.99944,.9996,a)*(1.-rain*.8);
  float stars=noise2D(d.xz/(.28+h)*430.);
  col+=(1.-day)*smoothstep(.93,.996,stars)*smoothstep(.05,.32,h)*2.;
  col+=vec3(.85,.95,1.)*smoothstep(.9988,.999,-a)*(1.-rain*.8);
  vec2 p=d.xz/(.085+h)*1.47+vec2(clock*.019,clock*.006);
  float mass=fb(p)+.09*fb(p*3.)+.13*rain;
  float shadow=fb(p+sunRay.xz*.23+vec2(.08))+.1*fb(p*3.);
  float density=smoothstep(.504,.576,mass)*smoothstep(.04,.22,h);
  vec3 cumulus=mix(cloud,mix(zenith,mist,.5)*.84,smoothstep(.49,.73,shadow)*.86);
  cumulus+=gold*.27*max(.0,(mass-shadow)*6.)+gold*.15*pow(max(a,0.),8.);
  col=mix(col,cumulus,density);
  col=mix(col,waterFog(d),wet);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`;
const declaration='varying vec3 vWorld;\n';
export function pigment(kind:'stone'|'earth'|'crown'|'meadow'|'cloth'|'cascade',mat=solid.clone()){
  mat.customProgramCacheKey=()=>kind;
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,air);
    let wind='';
    if(kind==='meadow'||kind==='crown'){
      wind=`
        float bend=sin(dot(vWorld.xz,vec2(.37,.57))+clock*2.2)+.48*sin(clock*3.6+vWorld.z*1.7);
        float gust=(.52+.48*sin(.3*vWorld.x+clock*1.7))*(1.+rain);
        `+(kind==='meadow'?`
        vec2 away=vWorld.xz-player.xz;
        transformed.x+=.115*bend*gust*uv.y;
        transformed.xz+=away*uv.y*(1.-smoothstep(.1,.95,length(away)));
        transformed.y-=.16*uv.y*(1.-smoothstep(.0,.8,length(away)));`:`
        transformed.x+=bend*gust*.065;
        transformed.y+=.033*bend;`)
    }
    s.vertexShader=declaration+'uniform vec3 player;uniform float clock,rain;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec4 wp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wp=instanceMatrix*wp;
      #endif
      vWorld=(modelMatrix*wp).xyz;
      ${wind}
      #include <project_vertex>
    `);
    const cel=T.ShaderChunk.lights_lambert_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',
    'vec3 irradiance = (.64*dotNL+.24*smoothstep(.03,.19,dotNL)+.12*smoothstep(.6,.73,dotNL))*directLight.color;');
    const detail=kind==='earth'||kind==='stone'?`
      vec2 p=vWorld.xz+vWorld.y*vec2(.34,.78);
      float ink=noise2D(p*2.7)+noise2D(p*vec2(9.,14.))*.55+.25*noise2D(p*37.);
      diffuseColor.rgb*=.82+ink*.20;
      `:'';
    s.fragmentShader=declaration+common+s.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>',cel)
      .replace('#include <normal_fragment_begin>',kind==='meadow'?T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''):'#include <normal_fragment_begin>')
      .replace('#include <color_fragment>','#include <color_fragment>\n'+detail)
      .replace('#include <opaque_fragment>',`
        vec3 ray=vWorld-cameraPosition;
        float len=length(ray);
        vec3 dir=ray/max(.001,len);
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        float rim=pow(1.-abs(dot(dir,N)),3.);
        float back=max(.0,dot(sunRay,dir));
        float shine=pow(max(0.,dot(reflect(dir,N),sunRay)),32.);
        float cloudCover=smoothstep(.54,.81,noise2D(vWorld.xz*.034+clock*.013));
        outgoingLight*=1.-.17*cloudCover*day;
        outgoingLight+=gold*rim*.14*(.16+.84*back)+gold*shine*(.016+.18*rain)*max(0.,N.y);
        ${kind==='crown'||kind==='meadow'?'outgoingLight+=diffuseColor.rgb*(.17+.73*back*back)*day;':''}
        ${kind==='cascade'?'outgoingLight+=vec3(.28,.45,.56)*smoothstep(.35,.65,noise2D(vec2(vWorld.x*7.+vWorld.z*4.,vWorld.y*.6+clock*4.)));':''}
        if(vWorld.y<0.){
          outgoingLight*=vec3(.45,.89,1.);
          outgoingLight+=vec3(.16,.52,.46)*rays(vWorld)*(.28+day*.62);
        }
        float distFog=1.-exp(-pow(len*(.0052+.004*rain+.008*cave),1.48));
        vec3 haze=mix(mist,vec3(.27,.16,.45),cave*.76);
        outgoingLight=mix(outgoingLight,haze+gold*.14*pow(back,5.),distFog);
        if(wet>.0){
          float shafts=noise2D((dir.xz*22.+cameraPosition.xz*.7)/(.95+dir.y*.55)+clock*.16);
          outgoingLight=mix(outgoingLight,waterFog(dir),wet*(1.-exp(-len*.051)));
          outgoingLight+=wet*vec3(.06,.21,.24)*smoothstep(.54,.9,shafts)*(.7+dir.y*.42)*min(1.,len*.12);
        }
        #include <opaque_fragment>
      `);
  };return mat
}
pigment('stone',solid);
export const earth=pigment('earth'),crown=pigment('crown'),meadow=pigment('meadow'),cascade=pigment('cascade');

export type Weather='clear'|'rain'|'snow';
export class Light{
  sun=new T.DirectionalLight();
  sky=new T.Mesh(new T.SphereGeometry(620,36,20),new T.ShaderMaterial({
    uniforms:air,depthWrite:false,side:T.BackSide,
    vertexShader:'varying vec3 sight; void main(){sight=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:skyFrag
  }));
  hemi=new T.HemisphereLight();
  lamp=new T.PointLight(0xffcf70,2,6,1.7);
  constructor(scene:T.Scene){
    scene.add(this.sky,this.sun,this.sun.target,this.hemi,this.lamp);
    this.sky.renderOrder=10000;this.sky.frustumCulled=false;
    this.sun.castShadow=true;
    Object.assign(this.sun.shadow.camera,{left:-29,right:29,top:29,bottom:-29,near:1,far:135});
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.mapSize.set(1024,1024);
    this.sun.shadow.bias=-.00026;this.sun.shadow.normalBias=.036;this.sun.shadow.radius=2;
  }
  update(cam:T.Camera,pos:T.Vector3,t:number,hour:number,storm:number,cave:number,magic:number){
    air.clock.value=t;air.rain.value=storm;air.player.value.copy(pos);air.cave.value=cave;air.magic.value=magic;
    air.wet.value=smooth(.19,-.16,cam.position.y-wave(cam.position.x,cam.position.z,t));
    const a=(hour-6)*tau/24,e=sin(a),day=air.day.value=smooth(-.25,.21,e),warm=1-smooth(.02,.62,Math.abs(e));
    const ray=air.sunRay.value.set(-cos(a),e,.45*sin(a+.5)-.32).normalize();
    const sky=(c:T.Color,n:number,d:number,s:number,r:number)=>c.set(n).lerp(new T.Color(d),day).lerp(new T.Color(s),warm*.85).lerp(new T.Color(r),storm*.8*(.45+.55*day));
    sky(air.zenith.value,0x11224d,0x0875bf,0x6866a7,0x405e7a);
    sky(air.mist.value,0x43538a,0xb5e1eb,0xffb481,0x8cabbc);
    sky(air.cloud.value,0x526397,0xfffbed,0xffd1ae,0x97aab5);
    sky(air.gold.value,0x364a72,0xfff6cf,0xff9444,0x808080);
    this.sky.position.copy(cam.position);
    this.sun.target.position.copy(pos).round();
    this.sun.position.copy(this.sun.target.position).addScaledVector(ray,e<0?-64:64);
    this.sun.position.y=maxHeight(this.sun.position.y,this.sun.target.position.y+15);
    this.sun.color.set(0x91bbff).lerp(air.gold.value,day);
    this.sun.intensity=(1+day*2.5)*(1-.55*storm)*(1-.68*cave);
    this.hemi.color.set(0x9aadef).lerp(new T.Color(0xd5eeff),day).lerp(new T.Color(0xd7a0ff),cave*.7);
    this.hemi.groundColor.set(0x987384).lerp(new T.Color(0xffc183),day);
    this.hemi.intensity=mix(1.18,1.82,day)+.22*storm;
    this.lamp.position.copy(pos);this.lamp.position.y+=2;
    this.lamp.intensity=clamp(1-day+.7*cave+air.wet.value)*6+magic*3
  }
}
const maxHeight=Math.max;
