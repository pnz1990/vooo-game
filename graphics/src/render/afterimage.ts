import * as T from 'three'
import type {Painter} from '../gpu/painter'
import {V} from '../math'
import {globals,type Fields} from './field'
import {pass} from './film'

// What the eye still holds of the pictures before. Each picture is painted with fewer points than the screen has, and
// through a lens that stands a part of a point further on every time. Where a spot was a moment ago is known from how
// far away it is and how the lens has moved, so the points of many pictures come together to one, finer than any of them
// and finer than the screen. What has moved by itself, or was hidden until now, does not fit what is round it any more
// and is let go.
export const recall=globals+/*glsl*/`
 varying vec2 tex;
 layout(location=1) out highp vec2 note;
 uniform sampler2D now,past,notes,zMap,matte;
 // The small picture: its size, and one point of it. The large one: its size.
 uniform vec4 grid;
 uniform vec2 full;
 // How far on the lens stood this time, in points of the small picture.
 uniform vec2 shift;
 uniform mat4 unproject,wasLens,nowLens;
 uniform vec3 eye;
 // Who goes about by himself: where he is and how wide, and how far he has gone since the last picture.
 uniform vec4 walker[2];
 uniform vec3 stride[2];
 // Is there a picture before this one? Is there water at height nought?
 uniform float held,sea;
 uniform vec4 tuneA,tuneB,tuneC;

 // Bright dots count no more than others, or one spark would light up a whole neighbourhood.
 vec3 squash(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
 vec3 spread(vec3 c){return c/max(.0002,1.-max(c.r,max(c.g,c.b)));}
 vec3 apart(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
 vec3 again(vec3 c){float q=c.x-c.z;return vec3(q+c.y,c.x+c.z,q-c.y);}
 vec3 sound(vec3 c){return vec3(c.r>=0.&&c.r<6e4&&!isnan(c.r)?c.r:0.,c.g>=0.&&c.g<6e4&&!isnan(c.g)?c.g:0.,c.b>=0.&&c.b<6e4&&!isnan(c.b)?c.b:0.);}
 // The picture before between its points: sixteen of them, weighed so that it does not get softer each time, in five looks.
 vec3 before(vec2 uv){
    vec2 p=uv*full,c=floor(p-.5)+.5,f=p-c;
    vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;
    vec2 a=(c-1.)/full,b=(c+w2/w12)/full,d=(c+2.)/full;
    vec3 s=squash(textureLod(past,b,0.).rgb)*w12.x*w12.y+squash(textureLod(past,vec2(b.x,a.y),0.).rgb)*w12.x*w0.y+squash(textureLod(past,vec2(a.x,b.y),0.).rgb)*w0.x*w12.y
       +squash(textureLod(past,vec2(d.x,b.y),0.).rgb)*w3.x*w12.y+squash(textureLod(past,vec2(b.x,d.y),0.).rgb)*w12.x*w3.y;
    return max(s/(w12.x*w12.y+w12.x*w0.y+w0.x*w12.y+w3.x*w12.y+w12.x*w3.y),vec3(0.));
 }
 void main(){
    vec2 q=tex*grid.xy;
    ivec2 home=ivec2(floor(q+shift)),end=ivec2(grid.xy)-1;
    float finer_=full.x*grid.z;
    vec3 total=vec3(0.),m1=vec3(0.),m2=vec3(0.),lo=vec3(1e3),hi=vec3(-1e3);
    float weight=0.,sure=0.,near=1.,deep=0.;
    vec2 front=q;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
       ivec2 at=clamp(home+ivec2(i,j),ivec2(0),end);
       vec3 c=apart(squash(sound(texelFetch(now,at,0).rgb)));
       // Where on the screen this point really is.
       vec2 far=(vec2(at)+.5-shift-q)*finer_;
       float w=exp(-tuneA.x*dot(far,far));
       total+=c*(w+.0004);weight+=w+.0004;sure=max(sure,w);
       m1+=c;m2+=c*c;lo=min(lo,c);hi=max(hi,c);
       float z=texelFetch(zMap,at,0).r;
       deep=max(deep,z);
       if(z<near){near=z;front=vec2(at)+.5;}
    }
    vec3 fresh=total/weight;
    m1/=9.;m2=sqrt(max(vec3(0.),m2/9.-m1*m1));
    // The nearest thing round here says how all of it has moved, so that its outline comes along.
    vec4 w=unproject*vec4(front*grid.zw*2.-1.,2.*near-1.,1.);
    vec3 spot=w.xyz/w.w;
    if(sea>.5&&eye.y>0.&&spot.y<0.)spot=mix(eye,spot,eye.y/(eye.y-spot.y));
    vec3 from=spot;
    bool figure=texelFetch(matte,clamp(ivec2(front),ivec2(0),end),0).a>.5;
    if(figure)for(int i=0;i<2;i++){vec3 off=(spot-walker[i].xyz)*vec3(1.,.72,1.);if(dot(off,off)<walker[i].w*walker[i].w){from=spot-stride[i];break;}}
    vec4 then=wasLens*vec4(from,1.),here=nowLens*vec4(spot,1.);
    vec2 way=.5*(then.xy/then.w-here.xy/here.w),old=tex+way;
    float speed=length(way*full);
    bool lost=held<.5||then.w<=0.||any(lessThan(old,vec2(0.)))||any(greaterThan(old,vec2(1.)));
    // Was the same thing there before, just as far away? What was in front of it then has nothing to say now.
    vec2 noted=lost?vec2(0.):textureLod(notes,old,0.).rg;
    float slack=.02+.35*(viewDepth(deep)-viewDepth(near))/max(.05,then.w),apart_=(then.w-noted.r)/max(.05,then.w);
    float same=lost?0.:1.-smoothstep(slack,slack*2.+.03,apart_);
    vec3 memory=lost?fresh:apart(before(old));
    float count=lost?0.:noted.g*mix(tuneB.w,1.,same);
    // Colours that cannot be found near this point any more belong to something that has gone. What stands still and is
    // finer than a point is missed now and then: it is not forgotten at once.
    float moving=sat(speed*tuneC.x);
    float loose=mix(tuneA.y,tuneA.z,moving);
    vec3 reach=m2*loose+.0015;
    vec3 low=min(m1-reach,mix(m1,lo,tuneC.y)),high=max(m1+reach,mix(m1,hi,tuneC.y));
    vec3 centre=.5*(low+high),half_=max(.5*(high-low),vec3(.0005)),off2=(memory-centre)/half_;
    float out_=max(abs(off2.x),max(abs(off2.y),abs(off2.z)));
    if(out_>1.){
       vec3 held_=centre+(memory-centre)/out_;
       float firm=max(mix(tuneB.x,tuneB.y,moving),1.-same);
       memory=mix(memory,held_,firm);
       count*=mix(1.,tuneB.z,firm*sat((out_-1.)*.7));
    }
    count=min(count,mix(tuneA.w,tuneA.w*tuneC.z,sat(speed*.06)));
    if(figure)count=min(count,tuneC.w);
    // For a spot nobody has seen before, the small picture has to do.
    float share=max(sure/(count+sure+.0001),step(count,.01));
    vec3 result=mix(memory,fresh,share);
    gl_FragColor=vec4(sound(spread(clamp(again(result),0.,.9998))),1.);
    note=vec2(viewDepth(near),count+max(sure,.12));
 }
`

// Spots that fill a square evenly, however many of them one takes.
const halton=(i:number,b:number)=>{let f=1,r=0;for(;i>0;i=Math.floor(i/b)){f/=b;r+=f*(i%b)}return r}
const spots=Array.from({length:32},(_,i)=>[halton(i+1,2)-.5,halton(i+1,3)-.5] as const)
// A picture, and beside it for every point how far away it was and how many pictures there are in it.
function page(){
   const o=new T.WebGLRenderTarget(1,1,{count:2,type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false}),[,note]=o.textures
   note.format=T.RGFormat;note.minFilter=note.magFilter=T.NearestFilter
   return o
}

/** Somebody who moves by himself: his middle, and how wide he is. */
export interface Walker{at:T.Vector3|T.Vector4;wide:number}

export class Afterimage{
   private pages=[page(),page()] as [T.WebGLRenderTarget,T.WebGLRenderTarget]
   private readonly pass:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
   private readonly clean=new T.Matrix4()
   private readonly cleanBack=new T.Matrix4()
   private readonly was=new T.Matrix4()
   private readonly eye=new V()
   private readonly turn=new T.Quaternion()
   private readonly before=[new V(),new V()]
   private frame=0
   private held=false
   private lens=0
   /** There is water at height nought, and the depth only knows what lies below it. */
   sea=false
   constructor(readonly u:Fields){
      this.pass=pass(recall,{...u,now:{value:null},past:{value:null},notes:{value:null},zMap:{value:null},matte:{value:null},grid:{value:new T.Vector4()},full:{value:new T.Vector2()},shift:{value:new T.Vector2()},
         unproject:{value:new T.Matrix4()},wasLens:{value:this.was},nowLens:{value:new T.Matrix4()},eye:{value:new V()},held:{value:0},sea:{value:0},
         walker:{value:[new T.Vector4(),new T.Vector4()]},stride:{value:[new V(),new V()]},
         tuneA:{value:new T.Vector4(2.2,1.75,1.25,26)},tuneB:{value:new T.Vector4(.5,1,.45,.2)},tuneC:{value:new T.Vector4(1.4,.5,.6,26)}})
   }
   resize(w:number,h:number){for(const o of this.pages)o.setSize(w,h);this.forget()}
   /** A cut: nothing of what was there belongs to what comes. */
   forget(){this.held=false}
   /** Moves the lens on by a part of a point. Everything of this picture has to be painted between this and `resolve`. */
   shake(camera:T.PerspectiveCamera,w:number,h:number){
      const s=this.pass.material.uniforms,[x,y]=spots[this.frame++%spots.length],e=camera.projectionMatrix.elements,wide=this.pages[0].width
      this.clean.copy(camera.projectionMatrix);this.cleanBack.copy(camera.projectionMatrixInverse)
      s.shift.value.set(x,y)
      e[8]-=2*x/w;e[9]-=2*y/h
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      this.u.frame.value=this.frame%64
      // There are more points on the screen than in this picture, and there will be more still in all of them together.
      this.u.finer.value=Math.log2(w/wide)-this.sharp
   }
   sharp=.6
   resolve(renderer:Painter,camera:T.PerspectiveCamera,colour:T.Texture,raw:T.WebGLRenderTarget,who:readonly Walker[]){
      const s=this.pass.material.uniforms,[now,past]=this.pages
      s.unproject.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
      camera.projectionMatrix.copy(this.clean);camera.projectionMatrixInverse.copy(this.cleanBack)
      this.u.finer.value=0
      s.nowLens.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      // He is somewhere else all of a sudden, or looks another way: that is a cut, whoever made it.
      const zoom=camera.projectionMatrix.elements[5]
      if(this.eye.distanceTo(camera.position)>2.6||Math.abs(this.turn.dot(camera.quaternion))<.955||Math.abs(zoom/this.lens-1)>.2)this.held=false
      who.forEach(({at:{x,y,z},wide},i)=>{
         const old=this.before[i],gone=s.stride.value[i] as V
         gone.set(x-old.x,y-old.y,z-old.z);if(gone.lengthSq()>1)gone.set(0,0,0)
         old.set(x,y,z);s.walker.value[i].set(x,y,z,wide)
      })
      s.now.value=colour;s.past.value=past.textures[0];s.notes.value=past.textures[1];s.zMap.value=raw.depthTexture;s.matte.value=raw.texture
      s.grid.value.set(raw.width,raw.height,1/raw.width,1/raw.height);s.full.value.set(now.width,now.height)
      s.eye.value.copy(camera.position);s.held.value=this.held?1:0;s.sea.value=this.sea?1:0
      renderer.setRenderTarget(now);renderer.render(this.pass,camera)
      this.pages.reverse();this.held=true
      this.was.copy(s.nowLens.value);this.eye.copy(camera.position);this.turn.copy(camera.quaternion);this.lens=zoom
      return now.textures[0]
   }
}
