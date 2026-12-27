import type {Visibility} from './visibility'
import * as T from 'three'
import type {Painter} from '../gpu/painter'
import {V} from '../math'
import type {Fields} from './field'

export const STILL=1, LIVE=2
// What turns, swings or springs by itself, in the midst of things that stand
// still. Its shadow is drawn in every frame, whatever its group is entered as.
export function moving<O extends T.Object3D>(o:O){
   o.traverse(m=>{m.userData.moves=true;if(m.layers.isEnabled(STILL)){m.layers.disable(STILL);m.layers.enable(LIVE)}})
   return o
}
// Layers 3 to 18 are theirs.
const firstLayer=3,batches=16
// The sun never stands still, and a shadow that follows it in steps ticks like
// a clock. So each map is drawn anew all the time, a slice in every frame, out
// of sight, and is copied over the last one when it is done: its steps are
// smaller than one of its own dots, and no frame has to pay for all of it.
type Slot='wide'|'near'|'sunlit'
interface Work{next:Cascade;at:number;masks:number[]}

class Cascade {
 camera:T.OrthographicCamera
 target:T.WebGLRenderTarget
 transform=new T.Matrix4()
 focus=new V(Infinity,Infinity,Infinity)
 light=new V()
 constructor(readonly size:number,readonly width:number,layer:number){
   const r=width/2
   this.camera=new T.OrthographicCamera(-r,r,r,-r,.16,width*2+110)
   this.camera.layers.set(layer)
   // Without a colour: nobody would look at it, and a phone has to carry every dot of it out of the card and back.
   this.target=new T.WebGLRenderTarget(size,size,{count:0,depthBuffer:true,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
   const tex=this.target.depthTexture=new T.DepthTexture(size,size,T.UnsignedIntType)
   tex.minFilter=tex.magFilter=T.LinearFilter
   tex.compareFunction=T.LessEqualCompare
 }
 update(dir:V,focus:V,staticShadow:boolean){
   if(staticShadow&&this.light.distanceToSquared(dir)<1e-7&&this.focus.distanceToSquared(focus)<.01)return false
   const c=this.camera
   this.focus.copy(focus)
   this.light.copy(dir)
   c.position.copy(focus).addScaledVector(dir,this.width+55)
   c.lookAt(focus)
   c.updateMatrixWorld()
   c.updateProjectionMatrix()
   const step=this.size/2
   this.transform.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
   // Snap the projected world origin to a texel centre. Reduces shimmer when following Vooo.
   for(let i=0;i<2;i++){
     const value=this.transform.elements[12+i]*step
     this.transform.elements[12+i]+= (Math.round(value)-value)/step
   }
   c.projectionMatrix.multiplyMatrices(this.transform,c.matrixWorld)
   c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
   return true
 }
}

export class Shades{
 wide=new Cascade(2048,219,STILL)
 near=new Cascade(1536,33,STILL)
 sunlit=new Cascade(1536,14,STILL)
 through=new V()
 // He, whoever goes about, and all that moves, as far as one looks at shadows.
 actors=new Cascade(2048,16,LIVE)
 mid=new V(7,9,-85)
 dynamic=false
 cycling=false
 private casters:T.Mesh[]=[]
 private readonly among=new Map<number,T.Mesh[]>()
 private work:Partial<Record<Slot,Work>>={}
 private turn=0
 opaque=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
 private hasMotion=false
 constructor(readonly u:Fields){
   for(const [name,c] of [['wide',this.wide],['nearby',this.near],['glancing',this.sunlit],['actors',this.actors]]as const){
     u[name+'View']={value:c.transform}
     u[name+'Map']={value:c.target.depthTexture}
   }
   u.actorShade={value:0}
   u.actorsMap.value=this.near.target.depthTexture
 }
 register(parent:T.Object3D,layer=STILL) {
   parent.traverse(o=>{
     if(o instanceof T.Mesh && o.userData.noShade!==true)o.layers.enable(o.userData.moves?LIVE:layer)
   })
   this.casters.length=0
   if(layer===LIVE){this.hasMotion=true;this.u.actorShade.value=1}
   this.dirty()
 }
 /** Other things stand in the light now than before. */
 regroup(){this.casters.length=0;this.dirty()}
 dirty(){
   this.sunlit.focus.x=this.near.focus.x=this.wide.focus.x=Infinity
   for(const w of Object.values(this.work))w.at=-1
 }
 private collect(scene:T.Scene){
   const weights=new Float64Array(batches);this.among.clear()
   scene.traverse(o=>{
      if(o instanceof T.Mesh&&o.layers.isEnabled(STILL))this.casters.push(o)
   })
   // Keep every triangle of the far shadow. Split the casters by cost,
   // so advancing the sun never demands the entire island in one frame.
   const cost=(o:T.Mesh)=>(o.geometry.index?.count??o.geometry.attributes.position.count)*
      (o instanceof T.InstancedMesh?o.instanceMatrix.count:1)
   this.casters.sort((a,b)=>cost(b)-cost(a))
   for(const m of this.casters){
      let part=0
      for(let k=0;k<batches;k++){
         m.layers.disable(firstLayer+k)
         if(weights[k]<weights[part])part=k
      }
      weights[part]+=cost(m)
      m.layers.enable(firstLayer+part)
   }
 }
 private readonly dress=(o:T.Mesh)=>o.customDepthMaterial||this.opaque
 private paint(renderer:Painter,scene:T.Scene,c:Cascade,visibility:Visibility){
    visibility.select(c.camera,0,this.dress)
    renderer.setRenderTarget(c.target)
    const {mask}=c.camera.layers
    let few=this.among.get(mask)
    if(!few)this.among.set(mask,few=this.casters.filter(o=>o.layers.mask&mask))
    renderer.render(scene,c.camera,few)
 }
 // All of it at once, but a quarter after the other: the card has no room for more.
 private whole(renderer:Painter,scene:T.Scene,c:Cascade,visibility:Visibility){
    const clear=renderer.autoClear
    for(let i=0;i<4;i++){c.camera.layers.mask=15<<(firstLayer+i*4);renderer.autoClear=clear&&!i;this.paint(renderer,scene,c,visibility)}
    renderer.autoClear=clear;c.camera.layers.set(STILL)
 }
 // One slice of the next map. `parts` of them make a whole one.
 private advance(renderer:Painter,scene:T.Scene,visibility:Visibility,slot:Slot,parts:number,key:V,focus:V){
    const now=this[slot]
    let w=this.work[slot]
    if(!w){
       const each=batches/parts,masks=Array.from({length:parts},(_,i)=>((1<<each)-1)<<(firstLayer+i*each))
       w=this.work[slot]={next:new Cascade(now.size,now.width,STILL),at:-1,masks}
    }
    if(w.at<0){
       if(now.light.distanceToSquared(key)<1e-9&&now.focus.distanceToSquared(focus)<.01)return
       w.at=0
       w.next.update(key,focus,false)
    }
    const {next}=w,clear=renderer.autoClear
    next.camera.layers.mask=w.masks[w.at]
    renderer.autoClear=w.at===0
    this.paint(renderer,scene,next,visibility)
    renderer.autoClear=clear
    if(++w.at<parts)return
    next.camera.layers.set(STILL);w.at=-1
    // Every paint of the island holds the map one sees. If it were another one each time, all of them would have to be told.
    renderer.copyTextureToTexture(next.target.depthTexture!,now.target.depthTexture!)
    now.transform.copy(next.transform);now.focus.copy(next.focus);now.light.copy(next.light)
 }
 draw(renderer:Painter,scene:T.Scene,focus:V,visibility:Visibility){
   const key=this.u.keyLight.value
   const cached=!this.dynamic,moving=cached&&this.cycling
   const reset=!Number.isFinite(this.near.focus.x)||!Number.isFinite(this.wide.focus.x)
   this.through.copy(this.u.sun.value)
   this.through.y=Math.max(.111,this.through.y)
   this.through.normalize()
   // Whoever is suddenly somewhere else needs his shadows at once.
   const leapt=(c:Cascade,far:number)=>c.focus.distanceToSquared(focus)>far
   const whole=!moving||reset
   const w=whole&&this.wide.update(key,this.mid,cached)
   const n=(whole||leapt(this.near,30))&&this.near.update(key,cached&&!leapt(this.near,22)?this.near.focus:focus,cached)
   const s=(whole||leapt(this.sunlit,9))&&this.sunlit.update(this.through,cached&&!leapt(this.sunlit,5)?this.sunlit.focus:focus,cached)
   if(n&&this.work.near)this.work.near.at=-1
   if(s&&this.work.sunlit)this.work.sunlit.at=-1
   const a=this.hasMotion&&this.u.actorShade.value>.5&&this.actors.update(key,focus,false)
   // Every shadow map a paint names has to be there, even if it never looks into it.
   // Views opened without actors have never drawn into the actor depth target.
   this.u.actorsMap.value=(a?this.actors:this.near).target.depthTexture
   if(!this.casters.length)this.collect(scene)
   if(w)this.whole(renderer,scene,this.wide,visibility)
   if(n)this.whole(renderer,scene,this.near,visibility)
   if(s)this.whole(renderer,scene,this.sunlit,visibility)
   if(moving&&!w&&!n&&!s){
      // One slice in a frame: in turn one of the sixteen of the far map, and one
      // of the near ones, four of the ground about him and two of what lies
      // below the leaves. Five times a second is less than one dot of them.
      const day=this.u.day.value>.01,turn=this.turn=(this.turn+1)%(day?12:8)
      if(turn%2)this.advance(renderer,scene,visibility,'wide',batches,key,this.mid)
      else if(turn<8)this.advance(renderer,scene,visibility,'near',4,key,this.near.focus.distanceToSquared(focus)<2.5?this.near.focus:focus)
      else this.advance(renderer,scene,visibility,'sunlit',2,this.through,this.sunlit.focus.distanceToSquared(focus)<1?this.sunlit.focus:focus)
   }
   if(a){
      const previous=scene.overrideMaterial
      scene.overrideMaterial=this.opaque
      renderer.setRenderTarget(this.actors.target)
      renderer.render(scene,this.actors.camera)
      scene.overrideMaterial=previous
   }
   renderer.setRenderTarget(null)
 }
}

export const penumbra=/*glsl*/`
uniform highp sampler2DShadow wideMap,nearbyMap,actorsMap,glancingMap;
uniform mat4 wideView,nearbyView,actorsView,glancingView;
uniform float actorShade;
float pcf(highp sampler2DShadow slab,vec3 p, float s){
 float f=texture(slab,p)*2.;
 f+=texture(slab,p+vec3(-s*.37,s*.96,0.));
 f+=texture(slab,p+vec3(s*.97,s*.22,0.));
 f+=texture(slab,p+vec3(s*.19,-s*.89,0.));
 f+=texture(slab,p+vec3(-s*.93,-s*.31,0.));
 return f*(1./6.);
}
// The sun is no dot. What is thrown by a leaf at arm's length has an edge, what comes from a crown ten metres up has
// none: the farther off it hangs, the wider its rim. First a few looks for whoever stands in the way, and how far off,
// then as many for how much of the sun they leave. Each point and each picture looks elsewhere, and the afterimage lays
// it together. Under a roof of leaves far above only a dim shimmer would be left, and nobody would paint it so: there the
// patches of light keep their edge. \`span\`: how many metres the map is wide and deep.
const float widest=.12,sunSize=.017;
float thrown(highp sampler2DShadow slab,vec3 p,float s,float size,vec2 span){
 // One turn of the wheel from each look to the next, always the golden angle.
 float spin=6.2831853*sift(floor(gl_FragCoord.xy)),gaps=0.,count=0.;vec2 way=vec2(cos(spin),sin(spin));
 for(int i=0;i<4;i++){
  float r=sqrt((float(i)+.5)*.25)*widest;
  float gap=(p.z-texelFetch(slab,ivec2((p.xy+r/span.x*way)*size),0))*span.y;
  // What lies on the same slope is not in the way.
  if(gap>.05+1.3*r){gaps+=gap;count+=1.;}
  way=vec2(-.73737*way.x-.67549*way.y,.67549*way.x-.73737*way.y);
 }
 if(count<.5)return pcf(slab,p,s);
 float far=gaps/count,rim=min(widest,sunSize*far)*(1.-.75*smoothstep(8.,17.,far)),wide=max(s,rim/span.x),near=p.z-.8*rim/span.y,f=0.;
 for(int i=0;i<4;i++){
  f+=texture(slab,vec3(p.xy+sqrt((float(i)+.5)*.25)*wide*way,near));
  way=vec2(-.73737*way.x-.67549*way.y,.67549*way.x-.73737*way.y);
 }
 return f*.25;
}
// Keep the low visible sun separate from the high key used to shape
// clouds, cliffs and crowns. This light reaches under overhanging limbs.
float underLeaf(vec3 p,vec3 n){
 vec3 co=(glancingView*vec4(p+n*.0091+sun*.008,1.)).xyz*.5+.5;
 float coverage=smoothstep(.01,.121,.5-max(abs(co.x-.5),abs(co.y-.5)));
 return mix(1.,pcf(glancingMap,co,.989/1536.),coverage*shadow);
}
#if defined(ASH)||defined(PETAL)||defined(BRICK)||defined(MOOD)
const vec2 lift=vec2(.21,.047);
#else
const vec2 lift=vec2(.105,.016);
#endif
float shadeAt(vec3 p,vec3 n){
  #ifdef BRICK
  enter(p,n);
  #endif
  #ifdef HEART
  storey=smoothstep(47.,84.,p.y);
  #endif
  #ifdef INDOORS
  awake=woke(p);
  return 0.;
  #else
  #ifdef ROOF
  roofed=underRoof(p);awake=roofed>0.?woke(p):0.;
  if(roofed>.995)return 0.;
  #endif
  if(shadow<.001)return 1.;
  vec3 co=(wideView*vec4(p+n*lift.x+keyLight*.066,1.)).xyz*.5+.5;
  vec3 ci=(nearbyView*vec4(p+n*lift.y+keyLight*.016,1.)).xyz*.5+.5;
  float farCoverage=smoothstep(0.,.057,.5-max(abs(co.x-.5),abs(co.y-.5)));
  float nearCoverage=smoothstep(.01,.12,.5-max(abs(ci.x-.5),abs(ci.y-.5)));
  float v=1.;
  if(farCoverage>.001 && nearCoverage<.999)v=mix(1.,pcf(wideMap,co,1.04/2048.),farCoverage);
  if(nearCoverage>.001)v=mix(v,thrown(nearbyMap,ci,1.27/1536.,1536.,vec2(33.,175.8)),nearCoverage);
  if(actorShade>.5){
    vec3 ch=(actorsView*vec4(p+n*.0061+keyLight*.0074,1.)).xyz*.5+.5;
    float m=smoothstep(.01,.15,.5-max(abs(ch.x-.5),abs(ch.y-.5)));
    if(m>.0)v=min(v,mix(1.,thrown(actorsMap,ch,1.17/2048.,2048.,vec2(16.,141.8)),m));
  }
  v=mix(1.,v,sat(shadow));
  #ifdef LID
  v*=opened(p);
  #endif
  #ifdef ROOF
  v*=1.-roofed;
  #endif
  return v;
  #endif
}
`
