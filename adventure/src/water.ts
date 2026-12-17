import {seaGrid} from './lod';
import * as T from 'three';
import {air,common} from './light';
import {ground,clamp} from './land';
import {vector} from './forms';

const vertex=`
uniform float clock;
uniform vec3 player;
varying vec3 world;
varying vec4 reflection;
uniform mat4 mirrorMatrix;
void swell(inout vec3 p, vec2 wave,float amp,float rate){
  float a=dot(p.xz,wave)+rate*clock;
  p.y+=amp*sin(a);
  p.xz+=.58*amp*normalize(wave)*cos(a);
}
void main(){
  vec3 p=(modelMatrix*vec4(position,1.)).xyz;
  swell(p,vec2(.45,.27),.13,1.5);
  swell(p,vec2(-.43,.89),.066,2.1);
  swell(p,vec2(1.24,.51),.045,-2.6);
  float d=length(p.xz-player.xz);
  p.y+=sin(d*8.-clock*6.)*.065*exp(-d*.88)*exp(-abs(player.y+.5));
  p.y*=1.-smoothstep(40.,132.,length(p.xz-player.xz));
  world=p;
  reflection=mirrorMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const fragment=common+`
varying vec3 world;
varying vec4 reflection;
uniform sampler2D bottomMap,mirror;
uniform vec2 origin;
uniform float reflectScene;
uniform vec3 wake[8];
void main(){
  vec2 uv=(world.xz-origin)/384.+.5;
  float depth=max(0.,world.y-(texture2D(bottomMap,uv).r*80.-24.));
  vec3 v=normalize(cameraPosition-world);
  float d=distance(cameraPosition,world);
  vec2 p=world.xz;
  vec2 flow=vec2(.36,.21)*clock;
  vec2 rip=texture2D(noiseMap,(p*vec2(1.7,3.6)+flow)/256.).rg+
    texture2D(noiseMap,(p*vec2(4.5,9.7)-flow*1.7)/256.).gb-1.;
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  if(n.y<0.)n=-n;
  n=normalize(n+vec3(rip.x,0.,rip.y)*(.105+rain*.22));
  vec3 r=reflect(-v,n);
  float fresnel=.046+.954*pow(1.-abs(dot(v,n)),4.);
  vec3 sky=mix(mist,zenith,smoothstep(.04,.72,r.y));
  sky+=cloud*.22*smoothstep(.48,.7,fb(r.xz*6.+flow*.028));
  vec2 projected=reflection.xy/reflection.w*.5+.5+n.xz*.053;
  if(reflectScene>.5&&wet<.5){
    float edge=smoothstep(.0,.08,min(min(projected.x,projected.y),min(1.-projected.x,1.-projected.y)));
    sky=mix(sky,texture2D(mirror,projected).rgb,.88*edge);
  }
  float sun=max(0.,dot(sunRay,r));
  vec3 glint=gold*(pow(sun,85.)*.44+pow(sun,600.)*2.6+smoothstep(.998,.999,sun)*2.);
  float deep=1.-exp(-depth*.21);
  vec3 sea=mix(vec3(.087,.77,.65),vec3(.008,.165,.32),deep);
  sea*=.31+.69*day-rain*.08;
  vec3 color=mix(sea,sky,.13+.78*fresnel)+glint;
  float pattern=fb(p*.68+flow*.5);
  float foam=1.-smoothstep(.03,.32,depth-.21*pattern);
  foam+=.7*smoothstep(.84,.99,cos(depth*6.-clock*1.9+pattern*6.))*(1.-smoothstep(.25,1.7,depth))*pattern;
  foam+=smoothstep(.72,.9,pattern+world.y*.37)*.6;
  if(distance(player.xz,p)<12.)for(int i=0;i<8;i++){
    float age=clock-wake[i].z;
    float delta=abs(length(p-wake[i].xy)-.26-age*1.26);
    foam+=max(.0,1.-age*.63)*(1.-smoothstep(.019,.1,delta))*(.4+pattern);
  }
  color=mix(color,vec3(.87,1.,.99)*(.46+.54*day),clamp(foam,0.,1.));
  color=mix(color,mist,1.-exp(-pow(d*.0067,1.55)));
  if(wet>.0){
    vec3 under=mix(vec3(.019,.35,.49),vec3(.24,.84,.81),smoothstep(.44,.83,abs(dot(n,v))));
    color=mix(color,mix(under+glint*.5,waterFog(-v),1.-exp(-d*.032)),wet);
  }
  gl_FragColor=vec4(color,clamp(.17+.81*deep+foam+fresnel+.42*wet,.18,1.));
  #include <colorspace_fragment>
}`;

export class Ocean{
  buffer=new T.WebGLRenderTarget(512,288,{type:T.HalfFloatType});
  mirror=new T.PerspectiveCamera();
  terrain=new T.DataTexture(new Uint8Array(384*384),384,384,T.RedFormat);
  uniforms={...air,bottomMap:{value:this.terrain},mirror:{value:this.buffer.texture},
    reflectScene:{value:0},mirrorMatrix:{value:new T.Matrix4()},origin:{value:new T.Vector2(999,999)},
    wake:{value:Array.from({length:8},()=>vector(0,0,-10))}};
  water=new T.Mesh(seaGrid(),
    new T.ShaderMaterial({uniforms:this.uniforms,vertexShader:vertex,fragmentShader:fragment,
      transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false}));
  lastWake=-10;
  index=0;
  constructor(scene:T.Scene){
    this.terrain.magFilter=this.terrain.minFilter=T.LinearFilter;
    scene.add(this.water);this.water.renderOrder=1
  }
  update(pos:T.Vector3,t:number){
    const o=this.uniforms.origin.value;
    if(Math.abs(o.x-pos.x)>85||Math.abs(o.y-pos.z)>85){
      o.set(Math.round(pos.x),Math.round(pos.z));
      const data=this.terrain.image.data!;
      for(let j=0;j<384;j++)for(let i=0;i<384;i++)
        data[j*384+i]=Math.round(255*clamp((ground(o.x-191.5+i,o.y-191.5+j)+24)/80));
      this.terrain.needsUpdate=true;
    }
    this.water.position.set(Math.round(pos.x*1.75)/1.75,0,Math.round(pos.z*1.75)/1.75);
    if(t-this.lastWake>.25&&Math.abs(pos.y+.53)<1.1){
      this.lastWake=t;this.uniforms.wake.value[this.index++%8].set(pos.x,pos.z,t)
    }
  }
  reflect(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,enabled:boolean){
    this.uniforms.reflectScene.value=enabled?1:0;
    if(!enabled||camera.position.y<.04)return;
    const cam=this.mirror;
    cam.copy(camera);cam.position.y*=-1;
    cam.up.set(0,-1,0);
    const dir=camera.getWorldDirection(vector());dir.y*=-1;
    cam.lookAt(dir.add(cam.position));cam.updateMatrixWorld();
    this.uniforms.mirrorMatrix.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    this.water.visible=false;
    const shadow=renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate=false;
    renderer.clippingPlanes=[new T.Plane(vector(0,1,0),.12)];
    renderer.setRenderTarget(this.buffer);renderer.render(scene,cam);renderer.setRenderTarget(null);
    renderer.clippingPlanes=[];renderer.shadowMap.autoUpdate=shadow;this.water.visible=true
  }
}
