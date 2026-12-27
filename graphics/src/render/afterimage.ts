import * as T from 'three'
import type {Painter} from '../gpu/painter'
import {pageOf} from '../gpu/device'
import {Print} from '../gpu/print'
import type {Fields} from './field'

// What the eye still holds of the pictures before. Each picture is painted with fewer points than it takes to look
// sharp, and through a lens that stands a part of a point further on every time. The last few are kept just as they were
// painted. A spot of the screen gathers what they saw of it: every point is carried along to where it stands now, which
// is known from how far away it was, and counts the more the nearer it comes to that spot. Nothing is painted over again
// and again, so nothing gets softer on the way. What stands in front of it by now does not count. Of whatever moves by
// itself the painter tells how far each point has come (`steps`), so it is looked up where it was one picture ago.
//
// While the lens stands still everything falls on the same points, and there one picture grows out of all of them.
const kept=5
const common=/*wgsl*/`
fn squash(c:vec3f)->vec3f{return c/(1.+max(c.r,max(c.g,c.b)));}
fn spread(c:vec3f)->vec3f{return c/max(.0002,1.-max(c.r,max(c.g,c.b)));}
// One point that is not a number would grow to a black patch. By its bits it is larger than any number.
fn good(x:f32)->f32{return select(0.,x,bitcast<u32>(x)<0x47800000u);}
fn sound(c:vec3f)->vec3f{return vec3f(good(c.r),good(c.g),good(c.b));}
`
// Bright dots count no more than others, or one spark would light up a whole neighbourhood. Beside the colour stands how
// far away it is, below nought for whoever goes about by himself.
const store=common+/*wgsl*/`
@fragment fn main(@builtin(position) at:vec4f)->@location(0) vec4f{
   let p=vec2i(at.xy);let z=textureLoad(depth,p,0);
   var far=U.range.x*U.range.y/(U.range.y-z*(U.range.y-U.range.x));
   // Only the bottom of the lake is known, and what one sees is what is on top of it.
   let way=U.ray*vec3f((at.xy-U.shift)*U.grid*2.-1.,1.);
   if(U.sea>.5&&U.eye.y>0.&&U.eye.y+way.y*far<0.){far=-U.eye.y/way.y;}
   let own=textureLoad(steps,p,0).x<8.;
   return vec4f(squash(sound(textureLoad(colour,p,0).rgb)),select(far,-far,own));
}`
const gather=common+/*wgsl*/`
struct Out{@location(0) colour:vec4f,@location(1) note:vec2f}
fn apart(c:vec3f)->vec3f{return vec3f(dot(c,vec3f(.25,.5,.25)),dot(c,vec3f(.5,0.,-.5)),dot(c,vec3f(-.25,.5,-.25)));}
fn again(c:vec3f)->vec3f{let q=c.x-c.z;return vec3f(q+c.y,c.x+c.z,q-c.y);}
// How much a point counts that lies so far from the middle of this one, in points of the screen.
fn near_(d:vec2f)->f32{let r=dot(d,d);return exp(-U.tune.x*r)+.012*exp(-.6*r);}

// What one of the pictures before saw of a spot that has only moved because the lens did.
fn from_(p:texture_2d<f32>,j:u32,spot:vec3f,here:vec2f,q:vec2f,finer:vec2f,span:vec2f,lo:vec3f,hi:vec3f)->vec4f{
   if(U.shift[j].z<.5||f32(j)>U.test.y||(U.test.w<-.5&&f32(j)!=-U.test.w)){return vec4f(0.);}
   let there=U.lens[j]*vec4f(spot,1.);
   if(there.w<.01){return vec4f(0.);}
   let at=q+.5*(there.xy/there.w-here)*U.grid.xy+U.shift[j].xy;let end=vec2i(U.grid.xy)-1;
   if(any(at<vec2f(0.))||any(at>U.grid.xy)){return vec4f(0.);}
   let b=vec2i(floor(at-.5));var sum=vec4f(0.);
   for(var k=0;k<4;k++){
      let i=clamp(b+vec2i(k&1,k>>1),vec2i(0),end);let c=textureLoad(p,i,0);
      if(c.a<0.){continue;}
      // Where on the screen this point stands by now, and whether it can still be seen.
      let place=U.eye[j].xyz+U.ray[j]*vec3f((vec2f(i)+.5-U.shift[j].xy)*U.grid.zw*2.-1.,1.)*c.a;
      let now=U.lens[0]*vec4f(place,1.);
      if(now.w<span.x||now.w>span.y){continue;}
      let stands=(now.xy/now.w*.5+.5)*U.grid.xy;
      let top=abs(textureLoad(p0,clamp(vec2i(floor(stands+U.shift[0].xy)),vec2i(0),end),0).a);
      if(now.w>top*1.02+.01){continue;}
      sum+=vec4f(clamp(c.rgb,lo,hi),1.)*near_((stands-q)*finer);
   }
   return sum;
}
// The same for one that has moved by itself: it is known how far, since the last picture.
fn moved(way:vec2f,q:vec2f,finer:vec2f,span:vec2f,lo:vec3f,hi:vec3f)->vec4f{
   if(U.shift[1].z<.5||U.test.z<.5){return vec4f(0.);}
   let at=q+.5*way*U.grid.xy+U.shift[1].xy;let end=vec2i(U.grid.xy)-1;let b=vec2i(floor(at-.5));var sum=vec4f(0.);
   for(var k=0;k<4;k++){
      let i=b+vec2i(k&1,k>>1);if(any(i<vec2i(0))||any(i>end)){continue;}
      let c=textureLoad(p1,i,0);
      if(c.a>0.||-c.a<span.x*.9||-c.a>span.y*1.1){continue;}
      sum+=vec4f(clamp(c.rgb,lo,hi),1.)*near_((vec2f(i)+.5-at)*finer);
   }
   return sum;
}
// The one picture between its points: sixteen of them, weighed so that it does not get softer each time, in five looks.
fn before(uv:vec2f)->vec3f{
   let p=uv*U.full;let c=floor(p-.5)+.5;let f=p-c;
   let w0=f*(-.5+f*(1.-.5*f));let w1=1.+f*f*(-2.5+1.5*f);let w2=f*(.5+f*(2.-1.5*f));let w3=f*f*(-.5+.5*f);let w12=w1+w2;
   let a=(c-1.)/U.full;let b=(c+w2/w12)/U.full;let d=(c+2.)/U.full;
   let s=squash(textureSampleLevel(past,soft,b,0.).rgb)*w12.x*w12.y+squash(textureSampleLevel(past,soft,vec2f(b.x,a.y),0.).rgb)*w12.x*w0.y+squash(textureSampleLevel(past,soft,vec2f(a.x,b.y),0.).rgb)*w0.x*w12.y
      +squash(textureSampleLevel(past,soft,vec2f(d.x,b.y),0.).rgb)*w3.x*w12.y+squash(textureSampleLevel(past,soft,vec2f(b.x,d.y),0.).rgb)*w12.x*w3.y;
   return max(s/(w12.x*w12.y+w12.x*w0.y+w0.x*w12.y+w3.x*w12.y+w12.x*w3.y),vec3f(0.));
}
@fragment fn main(@builtin(position) at_:vec4f)->Out{
   let tex=at_.xy/U.full;let q=tex*U.grid.xy;let shift=U.shift[0].xy;
   let home=vec2i(floor(q+shift));let end=vec2i(U.grid.xy)-1;let finer=U.full*U.grid.zw;
   var sum=vec4f(0.);var sure=0.;var near=1e9;var deep=0.;var front=q+shift;var rear=front;var own=false;var other=false;
   var lo=vec3f(1e3);var hi=vec3f(-1e3);var m1=vec3f(0.);var m2=vec3f(0.);var least=vec3f(1e3);var most=vec3f(-1e3);
   for(var k=0;k<9;k++){
      let i=clamp(home+vec2i(k%3-1,k/3-1),vec2i(0),end);let c=textureLoad(p0,i,0);let far=abs(c.a);
      let w=near_((vec2f(i)+.5-shift-q)*finer);
      sum+=vec4f(c.rgb,1.)*w;sure=max(sure,w);
      lo=min(lo,c.rgb);hi=max(hi,c.rgb);let y=apart(c.rgb);m1+=y;m2+=y*y;least=min(least,y);most=max(most,y);
      if(far>deep){deep=far;rear=vec2f(i)+.5;other=c.a<0.;}
      if(far<near){near=far;front=vec2f(i)+.5;own=c.a<0.;}
   }
   // The nearest thing round here says how all of it has moved, so that its outline comes along.
   let spot=U.eye[0].xyz+U.ray[0]*vec3f((front-shift)*U.grid.zw*2.-1.,1.)*near;
   let now=U.lens[0]*vec4f(spot,1.);let here=now.xy/now.w;let then=U.lens[1]*vec4f(spot,1.);
   var way=then.xy/then.w-here;var back=then.w;
   if(own){way=textureLoad(steps,vec2i(front),0).xy;back=near;}
   let speed=length(.5*way*U.full);let old=tex+.5*way;
   let give=(hi-lo)*U.tune.y+.004;let low=lo-give;let high=hi+give;let span=vec2f(near*(1.-U.tune.z)-.01,deep*(1.+U.tune.z)+.01);
   var whole=sum;
   let still=U.test.x*U.held*(1.-smoothstep(.02,U.tune.w,speed));
   if(still<1.){
      // At an edge two things meet, and each has come from somewhere else. Both are looked up, or the nearer one grows fat.
      let middle=.5*(near+deep);let split=deep>near*1.04+.02;let first=vec2f(span.x,select(span.y,middle,split));
      if(own){whole+=moved(way,q,finer,span,low,high);}
      else{whole+=from_(p1,1u,spot,here,q,finer,first,low,high)+from_(p2,2u,spot,here,q,finer,first,low,high)
         +from_(p3,3u,spot,here,q,finer,first,low,high)+from_(p4,4u,spot,here,q,finer,first,low,high);}
      if(split&&!other){
         let back=U.eye[0].xyz+U.ray[0]*vec3f((rear-shift)*U.grid.zw*2.-1.,1.)*deep;let seen=U.lens[0]*vec4f(back,1.);let far=seen.xy/seen.w;let second=vec2f(middle,span.y);
         whole+=from_(p1,1u,back,far,q,finer,second,low,high)+from_(p2,2u,back,far,q,finer,second,low,high)
            +from_(p3,3u,back,far,q,finer,second,low,high)+from_(p4,4u,back,far,q,finer,second,low,high);
      }
   }
   if(U.test.w<.5&&whole.a-sum.a>.3){whole-=sum;}
   var result=whole.rgb/whole.a;var count=whole.a;
   if(still>0.&&back>0.&&all(old>=vec2f(0.))&&all(old<=vec2f(1.))){
      let noted=textureLoad(notes,vec2i(old*U.full),0).rg;
      let slack=select(.02,.06,own)+.35*(deep-near)/max(.05,back);
      let same=1.-smoothstep(slack,slack*2.+.03,(back-noted.r)/max(.05,back));
      // Colours that cannot be found near this point any more belong to something that has gone. What stands still and
      // is finer than a point is missed now and then: it is not forgotten at once.
      let mean=m1/9.;let reach=sqrt(max(vec3f(0.),m2/9.-mean*mean))*1.75+.0015;
      let below=min(mean-reach,mix(mean,least,.5));let above=max(mean+reach,mix(mean,most,.5));let middle=.5*(below+above);let half_=.5*(above-below);
      let a=apart(before(old));let off=(a-middle)/half_;let out_=max(abs(off.x),max(abs(off.y),abs(off.z)));
      var memory=a;var many=noted.g*mix(.2,1.,same);
      if(out_>1.){let firm=max(select(.5,1.,own),1.-same);memory=mix(a,middle+off/out_*half_,firm);many*=mix(1.,.45,firm*saturate((out_-1.)*.7));}
      many=min(many,select(26.,8.,own));
      let fresh=apart(sum.rgb/sum.a);let share=max(sure/(many+sure+.0001),step(many,.01));
      result=mix(result,max(again(mix(memory,fresh,share)),vec3f(0.)),still);count=mix(count,many+max(sure,.12),still);
   }
   return Out(vec4f(sound(spread(clamp(result,vec3f(0.),vec3f(.9998)))),1.),vec2f(near,count));
}`

// Spots that fill a square evenly, however many of them one takes.
const halton=(i:number,b:number)=>{let f=1,r=0;for(;i>0;i=Math.floor(i/b)){f/=b;r+=f*(i%b)}return r}
const spots=Array.from({length:32},(_,i)=>[halton(i+1,2)-.5,halton(i+1,3)-.5] as const)
// A picture, and beside it for every point how far away it was and how many pictures there are in it.
function page(){
   const o=new T.WebGLRenderTarget(1,1,{count:2,type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false}),[,note]=o.textures
   note.format=T.RGFormat;note.minFilter=note.magFilter=T.NearestFilter
   return o
}
const plate=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})

/** One of the pictures before: through which lens, and from where. */
class Look{
   readonly plate=plate()
   readonly lens=new T.Matrix4()
   /** From a spot on the screen (-1 to 1) to where it points: one step along it is one step into the picture. */
   readonly ray=new T.Matrix3()
   readonly eye=new T.Vector4()
   readonly shift=new T.Vector4()
}

export class Afterimage{
   private readonly pages=[page(),page()] as [T.WebGLRenderTarget,T.WebGLRenderTarget]
   private readonly looks=Array.from({length:kept},()=>new Look())
   private readonly clean=new T.Matrix4()
   private readonly cleanBack=new T.Matrix4()
   private readonly turn=new T.Quaternion()
   private readonly steps=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,format:T.RGFormat,depthBuffer:false,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
   private readonly grid=new T.Vector4()
   private readonly store:Print
   private readonly gather:Print
   private readonly soft:GPUSampler
   private frame=0
   private held=false
   private lens=0
   /** There is water at height nought, and the depth only knows what lies below it. */
   sea=false
   /** How sharply a point counts, how far a colour may lie outside of what is seen now, how far a point may stand before or
    * behind it, and from which speed on nothing is painted over any more. */
   readonly tune=new T.Vector4(2.6,.25,.03,.3)
   readonly test=new T.Vector4(1,9,1,1)
   sharp=.6
   constructor(readonly u:Fields,private readonly painter:Painter){
      this.store=new Print(painter,{label:'afterimage: keep',values:{ray:'mat3',eye:'vec3',range:'vec2',grid:'vec2',shift:'vec2',sea:'float'},stuff:{colour:'texture_2d<f32>',depth:'texture_depth_2d',steps:'texture_2d<f32>'},into:['rgba16float'],code:store})
      this.gather=new Print(painter,{label:'afterimage: gather',values:{lens:`mat4[${kept}]`,ray:`mat3[${kept}]`,eye:`vec4[${kept}]`,shift:`vec4[${kept}]`,grid:'vec4',tune:'vec4',test:'vec4',full:'vec2',held:'float'},
         stuff:{...Object.fromEntries(Array.from({length:kept},(_,i)=>['p'+i,'texture_2d<f32>'])),steps:'texture_2d<f32>',past:'texture_2d<f32>',notes:'texture_2d<f32>',soft:'sampler'},into:['rgba16float','rg16float'],code:gather})
      this.soft=painter.device.createSampler({minFilter:'linear',magFilter:'linear'})
   }
   resize(w:number,h:number){for(const o of this.pages)o.setSize(w,h);this.forget()}
   /** A cut: nothing of what was there belongs to what comes. */
   forget(){this.held=false;for(const l of this.looks)l.shift.z=0}
   /** Moves the lens on by a part of a point. Everything of this picture has to be painted between this and `resolve`. */
   shake(camera:T.PerspectiveCamera,w:number,h:number){
      const [x,y]=spots[this.frame++%spots.length],e=camera.projectionMatrix.elements,wide=this.pages[0].width
      this.clean.copy(camera.projectionMatrix);this.cleanBack.copy(camera.projectionMatrixInverse)
      const old=this.looks.pop()!;this.looks.unshift(old)
      old.shift.set(x,y,0,0)
      e[8]-=2*x/w;e[9]-=2*y/h
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      this.u.frame.value=this.frame%64
      // There are more points on the screen than in this picture, and there will be more still in all of them together.
      this.u.finer.value=Math.log2(w/wide)-this.sharp
   }
   resolve(camera:T.PerspectiveCamera,colour:T.Texture,raw:T.WebGLRenderTarget){
      const {looks,grid,steps,pages:[now,past]}=this,look=looks[0],{width:w,height:h}=raw
      camera.projectionMatrix.copy(this.clean);camera.projectionMatrixInverse.copy(this.cleanBack)
      this.u.finer.value=0
      const e=camera.projectionMatrix.elements,m=camera.matrixWorld.elements,zoom=e[5],r=look.ray.elements
      // He is somewhere else all of a sudden, or looks another way: that is a cut, whoever made it.
      const last=looks[1].eye
      if(Math.hypot(last.x-m[12],last.y-m[13],last.z-m[14])>2.6||Math.abs(this.turn.dot(camera.quaternion))<.955||Math.abs(zoom/this.lens-1)>.2)this.forget()
      look.lens.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      for(let i=0;i<3;i++){r[i]=m[i]/e[0];r[3+i]=m[4+i]/e[5];r[6+i]=-m[8+i]+r[i]*e[8]+r[3+i]*e[9]}
      look.eye.set(m[12],m[13],m[14],0);look.shift.z=1
      if(look.plate.width!==w||look.plate.height!==h){steps.setSize(w,h);for(const l of looks){l.plate.setSize(w,h);if(l!==look)l.shift.z=0}}
      grid.set(w,h,1/w,1/h)
      const jolt=({shift:{x,y}}:Look)=>new T.Vector2(2*x/w,2*y/h)
      this.painter.steps(steps,jolt(look),jolt(looks[1]))
      this.store.set({ray:look.ray,eye:look.eye,range:{x:camera.near,y:camera.far},grid:{x:1/w,y:1/h},shift:look.shift,sea:this.sea?1:0})
         .draw([pageOf(look.plate.texture)],{colour,depth:raw.depthTexture!,steps:steps.texture})
      this.gather.set({lens:looks.map(l=>l.lens),ray:looks.map(l=>l.ray),eye:looks.map(l=>l.eye),shift:looks.map(l=>l.shift),grid,tune:this.tune,test:this.test,full:{x:now.width,y:now.height},held:this.held?1:0})
         .draw(now.textures.map(pageOf),{...Object.fromEntries(looks.map((l,i)=>['p'+i,l.plate.texture])),steps:steps.texture,past:past.textures[0],notes:past.textures[1],soft:this.soft})
      this.pages.reverse();this.held=true
      this.turn.copy(camera.quaternion);this.lens=zoom
      return now.textures[0]
   }
}
