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
//
// Lamps, fires and braziers light the air round them as well. Where an island has their light as a volume, every look asks
// that too: it is brightest near the lamp, and thins out in the dark of the room.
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
 // How bright the air is that lamps shine on, a metre of it.
 uniform float smoke;
 vec3 lamplit(vec3 p){
   #if defined(MOOD)
   vec3 lit=lampAt(p);
   for(int i=0;i<4;i++){vec3 f=moodFires[i].xyz-p;float d2=dot(f,f),k=sat(1.-d2*.028);lit+=vec3(1.35,.62,.20)*moodFires[i].w*k*k/(.8+d2)*mix(1.,.45,day);}
   #ifdef LANTERN
   lit+=lantern(p)*.5;
   #endif
   return lit;
   #elif defined(BRICK)
   vec3 cell=(p-hallMin)/hallSpan;
   if(any(lessThan(cell,vec3(0.)))||any(greaterThan(cell,vec3(1.))))return vec3(0.);
   vec3 lamp=textureLod(hallVolume,cell,0.).rgb;return lamp*lamp*8.*mix(mix(.30,1.,lamped)*mix(2.1,.55,day),1.25,cellar(p));
   #elif defined(PETAL)
   vec3 cell=(p-lampMin)/lampSpan;
   if(any(lessThan(cell,vec3(0.)))||any(greaterThan(cell,vec3(1.))))return vec3(0.);
   vec3 lamp=textureLod(lampVolume,cell,0.).rgb;return lamp*lamp*7.5*mix(1.,.3,day);
   #elif defined(ASH)
   // Over a pool of fire the air glows as well, and most of all under a vault.
   vec4 plan=forge(p),lamp=textureLod(glowMap,planned(p),0.);
   float cave=sheltered(p,plan),above=p.y-lamp.a;
   return vec3(3.5,1.12,.13)*plan.r*exp(-max(0.,p.y-plan.g*50.)*.34)*mix(.10,.24,cave)+.16*lamp.rgb*exp(-above*above*.16)*mix(1.,.45,day*(1.-cave));
   #else
   return vec3(0.);
   #endif
 }
 void main(){
   vec4 w=unproject*vec4(tex*2.-1.,2.*texture2D(zMap,tex).r-1.,1.);
   vec3 way=w.xyz/w.w-eye;
   float d=length(way),far=min(d,float(REACH)),at=sift(gl_FragCoord.xy),sum=0.;vec3 warm=vec3(0.);
   way/=d;
   for(int i=0;i<LOOKS;i++){
     float s=(float(i)+at)/float(LOOKS),t=far*s*s;
     vec3 p=eye+way*t;
     sum+=reaches(p)
     #ifdef LID
      *beamed(p)
     #endif
      *exp(-max(0.,p.y-dust.z)*dust.y)*s;
     #ifdef LAMPS
     warm+=lamplit(p)*s;
     #endif
   }
   sum*=far*2./float(LOOKS);
   // Dust throws the light on, much more than back.
   float towards=sat(.5+.5*dot(way,keyLight)),phase=.07+.93*pow(towards,7.);
   // The sky has its own light around the sun; beams only show faintly before it.
   phase*=mix(1.,.7,smoothstep(120.,620.,d));
   gl_FragColor=vec4(lightColour()*(1.-exp(-sum*dust.x*haze*mix(.35,1.,day)))*phase*shadow+(1.-exp(-warm*far*2./float(LOOKS)*smoke*haze)),d);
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
   /** How bright a metre of it is in the light of a lamp. */
   readonly smoke={value:.017}
   constructor(u:Fields,private readonly painter:Painter){
      const m=this.march=pass(march.replaceAll('LOOKS',String(looks)).replaceAll('REACH',String(reach)),{...u,zMap:{value:null},unproject:{value:new T.Matrix4()},eye:{value:new T.Vector3()},dust:{value:this.dust},smoke:this.smoke})
      m.name='Air in the sun'
      this.lay=new Print(painter,{label:'beams',values:{range:'vec2'},stuff:{depth:'texture_depth_2d',beams:'texture_2d<f32>'},into:['rgba16float'],code:lay,
         blend:{color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'zero',dstFactor:'one'}}})
   }
   /** The light of an island whose paints have words of their own. */
   dress(defines:Record<string,number>,given:Fields={}){const m=this.march.material;m.defines={...m.defines,...defines,LAMPS:1};Object.assign(m.uniforms,given);m.needsUpdate=true}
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
