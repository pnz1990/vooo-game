import * as T from 'three'
import type {Painter} from '../gpu/painter'
import { globals, type Fields } from './field'

export const fullVert=`
 varying vec2 tex;
 void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}
`
export function pass(fs:string,uniforms:Fields){
 const mat=new T.ShaderMaterial({vertexShader:fullVert,fragmentShader:fs,uniforms,depthTest:false,depthWrite:false})
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat)
 mesh.frustumCulled=false
 return mesh
}
// three.js gives the depth a new size only when the target itself is bound.
// A paint that read it before that brought it back in the old size, for good,
// and the card then refused the whole picture: no land, no sky.
class Canvas extends T.WebGLRenderTarget{
 override setSize(w:number,h:number,layers=1){
  if(this.depthTexture)Object.assign(this.depthTexture.image,{width:w,height:h})
  super.setSize(w,h,layers)
 }
}
export function colourTarget(w:number,h:number,depth=false){
 const buffer=new Canvas(w,h,{type:T.HalfFloatType,depthBuffer:depth,generateMipmaps:false})
 if(depth)buffer.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType)
 return buffer
}

// One dot that is not a number would grow to a black patch in the glow, and
// what is not a number is not the same on every card.
const sound=/*glsl*/`
 vec3 sound(vec3 c){return vec3(c.r>=0.&&c.r<6e4&&!isnan(c.r)?c.r:0.,c.g>=0.&&c.g<6e4&&!isnan(c.g)?c.g:0.,c.b>=0.&&c.b<6e4&&!isnan(c.b)?c.b:0.);}
`
const softLight=globals+sound+/*glsl*/`
 varying vec2 tex;
 uniform sampler2D source;
 uniform vec2 stepPx;
 uniform bool threshold;
 void main(){
  vec3 total=vec3(0.);
  for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
    vec2 p=vec2(float(i),float(j));
    vec3 a=sound(texture2D(source,tex+p*stepPx).rgb);
    if(threshold)a=max(vec3(0.),min(a,vec3(5.))-.793);
    total+=a*(3.-abs(p.x))*(3.-abs(p.y));
  }
  gl_FragColor=vec4(total/81.,1.);
 }
`

const finish=globals+sound+/*glsl*/`
 varying vec2 tex;
 uniform sampler2D scene, halo,wide,zMap;
 uniform float lensDistance, portraitDepth;
 #ifdef WOOD_WINDOWS
 uniform mat4 inverseLens;
 vec3 sunshafts(vec3 col){
    vec3 local=(inverseLens*vec4(2.*tex-1.,1.,1.)).xyz;
    vec3 ray=transpose(mat3(viewMatrix))*local;
    float distanceToSurface=viewDepth(texture(zMap,tex).r)*length(ray);
    ray=normalize(ray);
    float far=min(26.,distanceToSurface);
    float stepSize=far/14.;
    float light=0.;
    float mist=0.;
    for(int i=0;i<14;i++){
       vec3 p=cameraPosition+ray*((float(i)+.5)*stepSize);
       float elevation=smoothstep(1.,6.,p.y)*(1.-smoothstep(15.,26.,p.y));
       vec3 beams=textureLod(crownMap,openingUV(p),2.21).rgb;
       light+=elevation*beams.r*(.22+.77*beams.g)*stepSize;
       mist+=elevation*stepSize;
    }
    float toward=sat(.52+.48*dot(normalize(raySlant),ray));
    float veil=inWood*(1.-exp(-mist*.009))*haze;
    float warm=inWood*day*light*.0096*(.71+1.42*toward*toward);
    return mix(col,vec3(.22,.392,.516),veil)+vec3(1.,.773,.427)*warm;
 }
 #endif
 vec3 negative(vec2 uv){
   vec3 hdr=sound(texture2D(scene,uv).rgb)*exp2(exposure);
   vec3 shoulder=max(hdr-.708,vec3(0.));
   vec3 mapped=min(vec3(.708),hdr)+.292*(1.-exp(-shoulder/.292));
   return mix(clamp(hdr,0.,1.),mapped,grade);
 }
 vec3 antialias(vec2 st){
   vec3 m=negative(st);
   if(aa<.5)return m;
   // Small edge-directed spatial resolve in display-referred light.
   vec3 a=negative(st+pixel*vec2(-1.,1.));
   vec3 b=negative(st+pixel*vec2(1.,1.));
   vec3 c=negative(st+pixel*vec2(-1.,-1.));
   vec3 d=negative(st+pixel*vec2(1.,-1.));
   vec4 l=sqrt(vec4(luma(a),luma(b),luma(c),luma(d)));
   float hi=max(max(l.x,l.y),max(l.z,l.w)),lo=min(min(l.x,l.y),min(l.z,l.w));
   float range=hi-lo;
   if(range<max(.054,.13*hi))return m;
   vec2 dir=vec2(l.z+l.w-l.x-l.y,l.y+l.w-l.x-l.z);
   dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+.073),vec2(-4.),vec2(4.))*pixel;
   vec3 s=.5*(negative(st-.1667*dir)+negative(st+.1667*dir));
   vec3 q=.5*s+.25*(negative(st-.5*dir)+negative(st+.5*dir));
   float y=sqrt(luma(q));
   return mix(m,y<lo||y>hi?s:q,.76);
 }
 // A near-field circle of confusion. Distance scenes remain sharp. The
 // blur expands only in front of the plane of the pair, with a soft knee.
 vec3 lens(vec2 uv){
   if(focus<.001)return antialias(uv);
   float dist=viewDepth(texture(zMap,uv).r);
   float defocus=1.-smoothstep(.51,1.,dist/lensDistance);
   // During a discovery keep both hands, the item and Vooo's face
   // sharp. Pull attention away from far paths, lamps and pickups.
   float beyond=0.;
   if(portraitDepth>.01){
      beyond=smoothstep(.31,3.18,dist-portraitDepth);
      defocus=max(defocus,beyond);
   }
   float radius=min(10.,focus*.0084/pixel.y)*defocus;
   if(radius<.46)return antialias(uv);
   vec3 total=negative(uv);
   vec2 v=vec2(0.,1.);
   for(int i=1;i<=16;i++){
     v=mat2(-.73737,.67549,-.67549,-.73737)*v;
     total+=negative(uv+v*pixel*radius*sqrt(float(i)/16.));
   }
   vec3 colour=mix(antialias(uv),total*(1./17.),smoothstep(.42,1.4,radius));
   return colour*(1.-.11*beyond*focus);
 }
 // Stretched to sixteen times its size a dot of light comes out square. Four
 // looks in the right places weigh sixteen dots like a bell, and it is round.
 vec3 bell(sampler2D map,vec2 uv){
   vec2 size=vec2(textureSize(map,0)),p=uv*size-.5,f=fract(p),g=1.-f;p+=.5-f;
   vec2 w0=g*g*g/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,a=w0+w1,b=1.-a,l=(p+w1/a-1.)/size,r=(p+w3/b+1.)/size;
   return a.y*(a.x*texture(map,l).rgb+b.x*texture(map,vec2(r.x,l.y)).rgb)+b.y*(a.x*texture(map,vec2(l.x,r.y)).rgb+b.x*texture(map,r).rgb);
 }
 void main(){
   vec3 col=lens(tex);
   #ifdef WOOD_WINDOWS
   if(inWood>.001)col=sunshafts(col);
   #endif
   col+=glow*(texture(halo,tex).rgb*.435+bell(wide,tex)*.56);
   col=mix(col,col*vec3(1.,.994,.992)+vec3(.0034,.002,.0036),grade);
   float frame=sq(length((tex-.5)*vec2(.99,.76)));
   col*=1.-grade*.23*frame*frame;
   col=pow(max(col,vec3(0.)),vec3(.45454545));
   col+=(rand(gl_FragCoord.xy)-.5)/255.;
   gl_FragColor=vec4(col,1.);
 }
`

export class Film {
 halo=colourTarget(1,1)
 wide=colourTarget(1,1)
 lens:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
 blur:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
 constructor(readonly u:Fields){
   this.lens=pass(finish,{...u,scene:{value:null},zMap:{value:null},halo:{value:this.halo.texture},wide:{value:this.wide.texture},lensDistance:{value:4.026},portraitDepth:{value:0}})
   this.blur=pass(softLight,{...u,source:{value:null},stepPx:{value:new T.Vector2()},threshold:{value:true}})
 }
 resize(w:number,h:number){this.halo.setSize(Math.ceil(w/4),Math.ceil(h/4));this.wide.setSize(Math.ceil(w/16),Math.ceil(h/16))}
 draw(renderer:Painter,camera:T.Camera,source:T.Texture,z:T.Texture){
   const b=this.blur.material.uniforms,fx=this.lens.material.uniforms
   fx.scene.value=source
   fx.zMap.value=z
   if(this.u.glow.value>0) {
     b.threshold.value=true
     b.source.value=source
     b.stepPx.value.copy(this.u.pixel.value).multiplyScalar(1.44)
     renderer.setRenderTarget(this.halo); renderer.render(this.blur,camera)
     b.threshold.value=false;b.source.value=this.halo.texture
     b.stepPx.value.multiplyScalar(3.8)
     renderer.setRenderTarget(this.wide);renderer.render(this.blur,camera)
   }
   renderer.setRenderTarget(null)
   renderer.render(this.lens,camera)
 }
}
