import * as T from 'three'
import type {Painter} from '../gpu/painter'
import {pageOf} from '../gpu/device'
import {Sum} from '../gpu/print'
import type {Fields} from './field'

// What things near each other do to each other's light. How far away everything is, is known before anything has its
// colour, so this is worked out first, and every paint finds its own spot of it (`nearby` in `field.ts`):
//
//   how much of the sky a spot sees past its neighbours. In corners, under leaves and between stones it gets dark.
//   what light those neighbours throw at it: green from the meadow, a glow from the lava, seen in the picture before.
//   whether something small stands between it and the sun: too small for the shadow maps, a pebble, a blade of grass.
//
// From every spot one looks around in a few slices. Each slice is a half circle of thirty-two parts, and whatever stands
// in the way covers some of them, as thick as it is taken to be: behind a blade of grass there is light again.

const common=/*wgsl*/`
fn far_(z:f32)->f32{return U.range.x*U.range.y/(U.range.y-z*(U.range.y-U.range.x));}
// Where a spot of the screen (0 to 1) stands that is so far away, seen from the lens.
fn place(uv:vec2f,d:f32)->vec3f{return vec3f((uv*2.-1.+U.lens.zw)/U.lens.xy*d,-d);}
fn spot(p:vec3f)->vec2f{return (p.xy*U.lens.xy/max(.0001,-p.z)-U.lens.zw)*.5+.5;}
fn dice(p:vec2f)->f32{return fract(52.9829189*fract(dot(p+5.588238*U.frame,vec2f(.06711056,.00583715))));}
`
const values={lens:'vec4',range:'vec2',size:'vec2',half:'vec2',frame:'float'}
const thin=common+/*wgsl*/`
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) g:vec3u){
 if(any(vec2f(g.xy)>=U.half)){return;}
 textureStore(flat_,g.xy,vec4f(far_(textureLoad(depth,min(g.xy*2u,vec2u(U.size)-1u),0)),0.,0.,0.));
}`
const look=common+/*wgsl*/`
fn at(p:vec2i)->f32{return textureLoad(flat_,clamp(p,vec2i(0),vec2i(U.half)-1),0).x;}
fn uvOf(p:vec2i)->vec2f{return (vec2f(p*2)+.5)/U.size;}
fn stand(p:vec2i)->vec3f{return place(uvOf(p),at(p));}
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) g:vec3u){
 if(any(vec2f(g.xy)>=U.half)){return;}
 let c=vec2i(g.xy);let d=at(c);
 if(d>U.range.y*.6){textureStore(into,g.xy,vec4f(0.,0.,0.,1.));return;}
 let P=place(uvOf(c),d);
 // Of two neighbours the one that lies on the same thing says how it faces.
 let a=stand(c+vec2i(1,0))-P;let b=P-stand(c-vec2i(1,0));let e=stand(c+vec2i(0,1))-P;let f=P-stand(c-vec2i(0,1));
 let N=normalize(cross(select(b,a,abs(a.z)<abs(b.z)),select(f,e,abs(e.z)<abs(f.z))));let V=normalize(-P);
 // As far as a stride nearby, as far as a house where the hills are.
 let reach=clamp(d*.2,1.1,18.);let wide=min(reach*U.lens.y*.5*U.half.y/d,U.half.y*.3);
 if(wide<1.5){textureStore(into,g.xy,vec4f(0.,0.,0.,1.));return;}
 let thick=reach*.24;let r0=dice(vec2f(g.xy));let r1=fract(r0*7.31+dice(vec2f(g.yx)+17.));
 var seen=0.;var light=vec3f(0.);
 for(var s=0;s<SLICES;s++){
  let phi=(f32(s)+r0)*3.14159265/f32(SLICES);let way=vec2f(cos(phi),sin(phi));
  let across=normalize(cross(vec3f(way,0.),V));let along=cross(V,across);let flat=N-across*dot(N,across);let l=max(1e-4,length(flat));
  let n=-sign(dot(flat,along))*acos(clamp(dot(flat,V)/l,-1.,1.));
  var shut=0u;
  for(var k=0;k<2;k++){
   let side=select(-1.,1.,k==0);
   for(var i=0;i<STEPS;i++){
    let t=(f32(i)+r1)/f32(STEPS);let q=c+vec2i(round(way*side*(1.+t*t*wide)));
    if(any(q<vec2i(0))||any(vec2f(q)>=U.half)){break;}
    let S=stand(q);let D=S-P;let m=length(D);if(m<1e-4||m>reach*1.6){continue;}
    let front=acos(clamp(dot(D/m,V),-1.,1.));let back=acos(clamp(dot(normalize(D-V*thick),V),-1.,1.));
    var u=saturate((vec2f(front,back)*-side-n+1.5707963)/3.14159265);if(side>0.){u=u.yx;}
    let first=u32(u.x*32.);let many=u32(ceil((u.y-u.x)*32.));if(many==0u||first>31u){continue;}
    let bits=select((1u<<many)-1u,0xffffffffu,many>31u)<<first;let fresh=bits&~shut;shut|=bits;
    if(fresh!=0u){
     let was=U.back*vec4f(S,1.);let o=was.xy/was.w*.5+.5;
     if(U.held>.5&&was.w>0.&&all(o>vec2f(0.))&&all(o<vec2f(1.))){
      light+=min(textureSampleLevel(past,soft,o,0.).rgb,vec3f(3.))*saturate(dot(N,D/m))*f32(countOneBits(fresh))/32.*(1.-smoothstep(.8,1.6,m/reach));
     }
    }
   }
  }
  seen+=1.-f32(countOneBits(shut))/32.;
 }
 textureStore(into,g.xy,vec4f(light/f32(SLICES)*2.,seen/f32(SLICES)));
}`
// A few looks more from the neighbours on the same thing, and from the pictures before.
const calm=common+/*wgsl*/`
fn good(x:f32)->f32{return select(0.,x,bitcast<u32>(x)<0x47800000u);}
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) g:vec3u){
 if(any(vec2f(g.xy)>=U.half)){return;}
 let c=vec2i(g.xy);let end=vec2i(U.half)-1;let d=textureLoad(flat_,c,0).x;let uv=(vec2f(c*2)+.5)/U.size;
 let dx=textureLoad(flat_,min(c+vec2i(1,0),end),0).x-textureLoad(flat_,max(c-vec2i(1,0),vec2i(0)),0).x;let dy=textureLoad(flat_,min(c+vec2i(0,1),end),0).x-textureLoad(flat_,max(c-vec2i(0,1),vec2i(0)),0).x;
 let slope=clamp(vec2f(dx,dy)*.5,vec2f(-d*.03),vec2f(d*.03));
 var sum=vec4f(0.);var all_=0.;var lo=vec4f(1e3);var hi=vec4f(-1e3);
 for(var j=-2;j<=2;j++){for(var i=-2;i<=2;i++){
  let o=vec2i(i,j);let q=clamp(c+o,vec2i(0),end);let v=textureLoad(raw,q,0);
  let off=abs(textureLoad(flat_,q,0).x-d-dot(slope,vec2f(o)));let w=max(0.,1.-off/(d*.012+.02))*(3.2-length(vec2f(o)))+.0001;
  sum+=v*w;all_+=w;if(abs(i)<2&&abs(j)<2){lo=min(lo,v);hi=max(hi,v);}
 }}
 var now=sum/all_;var many=1.;
 let was=U.back*vec4f(place(uv,d),1.);let o=was.xy/was.w*.5+.5;
 if(U.held>.5&&was.w>0.&&all(o>vec2f(0.))&&all(o<vec2f(1.))){
  let p=o*U.half-.25;let b=vec2i(floor(p-.5));let f=p-.5-floor(p-.5);var old=vec4f(0.);var w=0.;var n=0.;
  for(var k=0;k<4;k++){
   let i=vec2i(k&1,k>>1);let q=b+i;if(any(q<vec2i(0))||any(q>end)){continue;}
   let e=textureLoad(notes,q,0);if(abs(e.x-was.w)>was.w*.035+.02){continue;}
   let m=select(1.-f.x,f.x,i.x==1)*select(1.-f.y,f.y,i.y==1);old+=textureLoad(before,q,0)*m;n+=e.y*m;w+=m;
  }
  if(w>.05){
   let mid=now;let give=(hi-lo)*.6+.04;
   old=clamp(old/w,mid-give,mid+give);many=min(n/w+1.,14.);now=mix(old,now,1./many);
  }
 }
 textureStore(into,g.xy,vec4f(good(now.x),good(now.y),good(now.z),good(now.w)));textureStore(note,g.xy,vec4f(d,many,0.,0.));
}`
// Back to every point of the picture, from those four that lie on the same thing, and the small shadows with it.
const fit=common+/*wgsl*/`
fn at(uv:vec2f)->f32{return far_(textureLoad(depth,vec2i(clamp(uv*U.size,vec2f(0.),U.size-1.)),0));}
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) g:vec3u){
 if(any(vec2f(g.xy)>=U.size)){return;}
 let z=textureLoad(depth,g.xy,0);if(z>=1.){textureStore(into,g.xy,vec4f(0.,0.,0.,63.99));return;}
 let d=far_(z);let uv=(vec2f(g.xy)+.5)/U.size;let p=vec2f(g.xy)*.5;let b=vec2i(floor(p));let f=p-floor(p);let end=vec2i(U.half)-1;
 var sum=vec4f(0.);var w=0.;
 for(var k=0;k<4;k++){
  let i=vec2i(k&1,k>>1);let q=min(b+i,end);let e=textureLoad(notes,q,0).x;
  let m=(select(1.-f.x,f.x,i.x==1)*select(1.-f.y,f.y,i.y==1)+.03)/(.004+abs(e-d)/d);sum+=textureLoad(half_,q,0)*m;w+=m;
 }
 sum/=w;
 var lit=1.;
 if(U.sun.w>0.&&d<60.){
  // Towards the sun, as far as a hand is long, or an arm a little farther off.
  let P=place(uv,d)*(1.-.0012-.0004*d);let far=.10+.016*d;let r=dice(vec2f(g.xy));
  for(var i=0;i<8;i++){
   let t=(f32(i)+r)/8.;let S=P+U.sun.xyz*far*t*t;let q=spot(S);if(any(q<vec2f(0.))||any(q>vec2f(1.))){break;}
   let gap=-S.z-at(q);
   if(gap>.004+.0009*d&&gap<far*.5+.02){lit=min(lit,smoothstep(.45,1.,t));}
  }
  lit=mix(lit,1.,smoothstep(30.,60.,d));
 }
 textureStore(into,g.xy,vec4f(sum.rgb,floor(saturate(sum.a)*63.+dice(vec2f(g.yx)+31.)*.999)+clamp(lit,0.,1.)*.96+.02));
}`

const sheet=(format:T.PixelFormat,type:T.TextureDataType)=>{
   const t=new T.WebGLRenderTarget(1,1,{format,type,depthBuffer:false,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter});(t.texture as unknown as {isStorageTexture:boolean}).isStorageTexture=true
   return t
}
export class Aura{
   private readonly flat=sheet(T.RedFormat,T.FloatType)
   private readonly raw=sheet(T.RGBAFormat,T.HalfFloatType)
   private readonly pages=[0,1].map(()=>({light:sheet(T.RGBAFormat,T.HalfFloatType),note:sheet(T.RGBAFormat,T.HalfFloatType)}))
   /** Bounced light, and in one number how much sky (whole steps up to 63) and how much sun (what is behind the point). */
   readonly whole=sheet(T.RGBAFormat,T.HalfFloatType)
   private readonly steps:Sum[]
   private readonly soft:GPUSampler
   private readonly back=new T.Matrix4()
   private readonly was=new T.Matrix4()
   private readonly sun=new T.Vector3()
   private held=false
   private past?:T.Texture
   constructor(private readonly u:Fields,painter:Painter,slices=2,steps=5){
      const fine={slices,steps},code=(s:string)=>s.replaceAll('SLICES',String(fine.slices)).replaceAll('STEPS',String(fine.steps)),again={...values,back:'mat4',held:'float'},store='texture_storage_2d<rgba16float,write>',look_='loose texture_2d<f32>'
      this.steps=[
         new Sum(painter,{label:'aura, thin',values,stuff:{depth:'texture_depth_2d',flat_:'texture_storage_2d<r32float,write>'},code:thin}),
         new Sum(painter,{label:'aura, look',values:again,stuff:{flat_:look_,past:'texture_2d<f32>',soft:'sampler',into:store},code:code(look)}),
         new Sum(painter,{label:'aura, calm',values:again,stuff:{flat_:look_,raw:look_,before:look_,notes:look_,into:store,note:store},code:calm}),
         new Sum(painter,{label:'aura, fit',values:{...values,sun:'vec4'},stuff:{depth:'texture_depth_2d',half_:look_,notes:look_,into:store},code:fit})]
      this.soft=painter.device.createSampler({minFilter:'linear',magFilter:'linear'})
      u.neighbourLight={value:this.whole.texture};u.neighbourOn={value:0}
   }
   resize(w:number,h:number){
      const a=Math.ceil(w/2),b=Math.ceil(h/2)
      for(const o of [this.flat,this.raw,...this.pages.flatMap(p=>[p.light,p.note])])o.setSize(a,b)
      this.whole.setSize(w,h);this.held=false
   }
   forget(){this.held=false}
   /** `past` is the picture before, in the colours it had before it went on film. */
   before(past:T.Texture|undefined){this.past=past;if(!past)this.held=false}
   update(camera:T.PerspectiveCamera,depth:T.Texture){
      const {steps:[thin,look,calm,fit],pages:[now,old],whole,flat,raw,soft}=this,e=camera.projectionMatrix.elements,{width:w,height:h}=whole,a=flat.width,b=flat.height
      const past=this.past??old.light.texture,given={lens:{x:e[0],y:e[5],z:e[8],w:e[9]},range:{x:camera.near,y:camera.far},size:{x:w,y:h},half:{x:a,y:b},frame:this.u.frame.value,back:this.back.multiplyMatrices(this.was,camera.matrixWorld),held:this.held&&this.past?1:0}
      const small=[Math.ceil(a/8),Math.ceil(b/8)] as const,page=(t:T.WebGLRenderTarget)=>pageOf(t.texture)
      this.sun.copy(this.u.keyLight.value).transformDirection(camera.matrixWorldInverse)
      thin.set(given).run(small,{depth,flat_:page(flat)})
      look.set(given).run(small,{flat_:page(flat),past,soft,into:page(raw)})
      calm.set(given).run(small,{flat_:page(flat),raw:page(raw),before:page(old.light),notes:page(old.note),into:page(now.light),note:page(now.note)})
      fit.set({...given,sun:{x:this.sun.x,y:this.sun.y,z:this.sun.z,w:this.u.shadow.value}}).run([Math.ceil(w/8),Math.ceil(h/8)],{depth,half_:page(now.light),notes:page(now.note),into:page(whole)})
      this.pages.reverse();this.held=true
   }
   /** The lens of this picture, without its shaking: the next one looks back through it. */
   keep(lens:T.Matrix4){this.was.copy(lens)}
}
