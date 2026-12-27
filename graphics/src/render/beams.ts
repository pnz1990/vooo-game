import * as T from 'three'
import {pageOf} from '../gpu/device'
import type {Painter} from '../gpu/painter'
import {Print} from '../gpu/print'
import {colourTarget,pass} from './film'
import {globals,type Fields} from './field'
import {penumbra} from './shadow'

// Air one can see. Wherever the sun finds a way through leaves, past a cliff or in at a window, the dust and the mist in
// between light up, and where something stands in its way they stay dark: beams, without anybody having put one there.
//
// From the eye through every other point of the picture, a few looks at the air on the way: does the sun reach it? Each
// point and each picture looks at other places, and its neighbours and the pictures before fill in what lies between.
// The colour of the light, the hour and the weather are those of the island's own paints (`field.ts`).
const looks=14,reach=78
const march=globals+penumbra+/*glsl*/`
 varying vec2 tex;
 uniform sampler2D zMap;
 uniform mat4 unproject;
 uniform vec3 eye;
 // How bright, how fast it thins out with height, and from what height on.
 uniform vec3 dust;
 float reaches(vec3 p){
   vec3 co=(nearbyView*vec4(p,1.)).xyz*.5+.5;
   vec3 off=abs(co-.5);
   if(max(off.x,off.y)<.49)return texture(nearbyMap,co);
   co=(wideView*vec4(p,1.)).xyz*.5+.5;off=abs(co-.5);
   return max(off.x,off.y)<.495?texture(wideMap,co):1.;
 }
 void main(){
   vec4 w=unproject*vec4(tex*2.-1.,2.*texture2D(zMap,tex).r-1.,1.);
   vec3 way=w.xyz/w.w-eye;
   float d=length(way),far=min(d,float(REACH)),at=sift(gl_FragCoord.xy),sum=0.;
   way/=d;
   for(int i=0;i<LOOKS;i++){
     float s=(float(i)+at)/float(LOOKS),t=far*s*s;
     vec3 p=eye+way*t;
     sum+=reaches(p)*exp(-max(0.,p.y-dust.z)*dust.y)*s;
   }
   sum*=far*2./float(LOOKS);
   // Dust throws the light on, much more than back.
   float towards=sat(.5+.5*dot(way,keyLight)),phase=.07+.93*pow(towards,7.);
   // The sky has its own light around the sun; beams only show faintly before it.
   phase*=mix(1.,.7,smoothstep(120.,620.,d));
   gl_FragColor=vec4(lightColour()*(1.-exp(-sum*dust.x*haze*mix(.35,1.,day)))*phase*shadow,d);
 }
`
const lay=/*wgsl*/`
@fragment fn main(@builtin(position) at:vec4f)->@location(0) vec4f{
   let far=U.range.x*U.range.y/(U.range.y-textureLoad(depth,vec2i(at.xy),0)*(U.range.y-U.range.x));let q=at.xy*.5-.5;let b=vec2i(floor(q));let f=q-floor(q);let end=vec2i(textureDimensions(beams))-1;
   var sum=vec3f(0.);var all_=0.;
   for(var j=-1;j<=2;j++){for(var i=-1;i<=2;i++){
      let c=textureLoad(beams,clamp(b+vec2i(i,j),vec2i(0),end),0);let o=abs(vec2f(f32(i),f32(j))-f);
      let w=(2.2-o.x)*(2.2-o.y)/(.02+abs(c.a-far)/far);sum+=c.rgb*w;all_+=w;
   }}
   // Lit air also hides what is behind it, so a picture that is bright already never burns out.
   let light=max(sum/all_,vec3f(0.));let l=max(light.r,max(light.g,light.b));return vec4f(light,l/(1.+l));
}`
export class Beams{
   private readonly into=colourTarget(1,1)
   private readonly march
   private readonly lay
   /** How bright the air is in the sun, how fast it thins out with height, and from what height on. */
   readonly dust=new T.Vector3(.0055,.035,4)
   constructor(u:Fields,private readonly painter:Painter){
      const m=this.march=pass(march.replaceAll('LOOKS',String(looks)).replaceAll('REACH',String(reach)),{...u,zMap:{value:null},unproject:{value:new T.Matrix4()},eye:{value:new T.Vector3()},dust:{value:this.dust}})
      m.name='Air in the sun'
      this.lay=new Print(painter,{label:'beams',values:{range:'vec2'},stuff:{depth:'texture_depth_2d',beams:'texture_2d<f32>'},into:['rgba16float'],code:lay,
         blend:{color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'zero',dstFactor:'one'}}})
   }
   /** The light of an island whose paints have words of their own. */
   dress(defines:Record<string,number>,given:Fields={}){const m=this.march.material;m.defines={...m.defines,...defines};Object.assign(m.uniforms,given);m.needsUpdate=true}
   resize(w:number,h:number){this.into.setSize(Math.ceil(w/2),Math.ceil(h/2))}
   draw(camera:T.PerspectiveCamera,depth:T.Texture,picture:T.Texture){
      if(this.dust.x<=0)return
      const {uniforms:q}=this.march.material,{painter}=this,before=painter.getRenderTarget()
      q.zMap.value=depth;q.unproject.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);q.eye.value.setFromMatrixPosition(camera.matrixWorld)
      painter.setRenderTarget(this.into);painter.render(this.march,camera)
      this.lay.set({range:{x:camera.near,y:camera.far}}).draw([pageOf(picture)],{depth,beams:this.into.texture},{keep:true})
      // Whoever paints next (Pip's glow) goes on where they were.
      painter.setRenderTarget(before)
   }
}
