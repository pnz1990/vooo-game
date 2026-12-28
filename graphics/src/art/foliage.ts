import * as T from 'three'
import { Draft } from './mesh'
import {V, rng, TAU} from '../math'
import {globals,type Fields} from '../render/field'
import {penumbra} from '../render/shadow'
import {sprays} from '../render/shy'

// Four independently grown terminal shoots. A texel carries leaflet angle,
// hue variation, relative height, and its cutout. The atlas never stores lighting.
function shoots(){
 const size=256
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=2*size
 const c=canvas.getContext('2d')!
 const r=rng(31214)
 for(let k=0;k<4;k++){
    c.save();c.translate((k%2)*size,Math.floor(k/2)*size);c.beginPath();c.rect(1,1,254,254);c.clip()
    const stalk=(x:number,y:number,a:number,w:number,n:number)=>{
       const dx=Math.cos(a),dy=Math.sin(a)
       const length=n*w*1.32
       c.strokeStyle='rgb(56,110,51)';c.lineWidth=w*.171
       c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+length*dx*.48+7,y+length*dy*.48,x+length*dx,y+length*dy);c.stroke()
       for(let j=0;j<=n;j++){
          const f=j/n
          for(const side of j===n?[0]:[-1,1]){
             const px=x+length*dx*f+13*f*(1-f),py=y+length*dy*f
             const angle=a+r(.687,1.322)*side
             const l=w*r(1.66,2.61),h=l*r(.241,.41)
             c.save();c.translate(px,py)
             c.rotate(angle)
             c.beginPath();c.moveTo(0,0)
             c.bezierCurveTo(l*.22,-h*1.32,l*.69,-h*1.08,l,0)
             c.bezierCurveTo(l*.68,h*.73,l*.32,h*1.34,0,0)
             c.fillStyle='rgb('+r(38,232)+','+r(50,216)+','+r(73,242)+')'
             c.fill()
             c.restore()
          }
       }
    }
    const count=8+k
    for(let i=0;i<count;i++){
       const a=TAU*(i+r(-.22,.22))/count
       stalk(128+r(-19,19),127+r(-16,16),a,r(10,14),Math.floor(r(3.7,5.72)))
    }
    for(let i=0;i<4;i++)stalk(r(107,158),r(92,139),r(0,TAU),r(9,13),2)
    c.restore()
 }
 const map=new T.CanvasTexture(canvas)
 map.name='Terminal shoots'
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.anisotropy=4
 return map
}

export class Crown extends Draft {
 add(start:V,radius:number,colour:T.Color,r:ReturnType<typeof rng>,density:number,tilt:number,light:number){
   const up=new V(0,1,0),center=new V(),across=new V(),along=new V(),normal=new V(),p=new V(),outer=new V()
   for(let i=0;i<density;i++){
      const a=TAU*(i*.618033989+r(-.063,.063))
      const y=r(-.54,1),s=Math.sqrt(1-y*y)
      const x=Math.cos(a)*s,z=Math.sin(a)*s
      const size=radius*r(.405,.836)
      normal.set(x,y,z)
      center.copy(start).addScaledVector(normal,radius*r(.41,.79))
      center.y=start.y+(center.y-start.y)*.73
      normal.y+=tilt
      normal.normalize()
      across.crossVectors(normal,up).normalize().applyAxisAngle(normal,r(-.74,.74))
      along.crossVectors(normal,across)
      const variant=Math.floor(r(0,4))
      const shade=r(.65,.99),hue=r(-.089,.096)
      const k=this.count
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
         p.copy(center).addScaledVector(across,u*size).addScaledVector(along,v*size)
         outer.copy(p).sub(start).normalize()
         outer.y+=.19
         outer.normalize()
         this.point(p,colour,(variant%2+(u*.5+.5))*.5,(Math.floor(variant/2)+(v*.5+.5))*.5,
           shade*light,p.y,hue,outer)
      }
      this.quad(k,k+1,k+2,k+3)
   }
 }
}

const canopyVertex=/*glsl*/`
 attribute vec3 mask;
 varying vec3 P,N,A,C;
 varying vec2 shoot;
 uniform float t,wind;
 void main(){
   vec4 pos=vec4(position,1.);
   vec3 n=normal;
   vec4 anchor=modelMatrix[3];
   float unit=1.;
   #ifdef USE_INSTANCING
    pos=instanceMatrix*pos;
    anchor=instanceMatrix[3];
    n=mat3(instanceMatrix)*n;
    unit=length(instanceMatrix[1].xyz);
   #endif
   C=color;
   #ifdef USE_INSTANCING_COLOR
    C*=instanceColor;
   #endif
   shoot=uv;A=mask;
   P=(modelMatrix*pos).xyz;
   N=normalize(mat3(modelMatrix)*n);
   float phase=t*1.54-dot(P.xz,vec2(.78,.26));
   float sway=.056*sin(phase)+.041*sin(phase*.571+anchor.x);
   float beat=sin(P.x*4.5+P.z*2.6+t*3.4);
   P+=vec3(sway+.018*beat,.024*beat,.42*sway)*wind*mask.y*sqrt(unit);
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }
`
const shadeFragment=/*glsl*/`
 uniform sampler2D sprig;
 varying vec2 shoot;
 void main(){
   if(texture2D(sprig,shoot).a<.49)discard;
   gl_FragColor=vec4(1.);
 }
`
// What the crowns wear in bloom: in the light, in the shade, and in between.
export interface Bloom{lit:string;shade:string;open:string}
const peach:Bloom={lit:'vec3(1.194,.706,.714)',shade:'vec3(.369,.219,.391)',open:'vec3(.46,.319,.293)'}
const leafFragment=(bloom:Bloom)=>globals+penumbra+sprays+/*glsl*/`
 uniform sampler2D sprig;
 varying vec2 shoot;
 varying vec3 P,N,A,C;
 void main(){
   if(isMirror*P.y<-.05)discard;
   // Whatever would stand between the lens and him makes way, spray by spray. Shadows stay as they are.
   vec2 middle=(floor(shoot*2.)+.5)*.5,off=(shoot-middle)/max(.02,spared(P,shoot,middle,.25));
   vec4 leaf=nearer(sprig,middle+off,-.32);
   if(leaf.a<.325||max(abs(off.x),abs(off.y))>.249)discard;
   vec3 dir=normalize(P-cameraPosition);
   vec3 normal=normalize(N+vec3(leaf.r-.5,leaf.b-.5,leaf.g-.5)*.47);
   vec3 stroke=texture(daubs,P.xz*.156+P.y*vec2(.059,.312)).rgb-.447;
   float nL=dot(normal,keyLight)+stroke.x*.21*detail;
   nearby();sheer(.6);
   float visibility=shadeAt(P+.136*keyLight,normal)*sunLeft;
   float flare=sat(dot(dir,keyLight));
   float openSky=sat(A.x+.22*normal.y+.26*(leaf.g-.5));
   float direct=smoothstep(-.092,.602,nL+.46*(leaf.b-.5)+.127*(leaf.r-.5));
   float luminous=smoothstep(.20,.69,openSky)*direct*(.28+.72*visibility);
   float lightness=sat(.24+openSky*.63+.13*normal.y+leaf.b*.29);
   float lime=sat(C.g+A.z+(leaf.r-.5)*.5);
   float rose=C.r;
   vec3 lower=mix(vec3(.094,.166,.193),vec3(.188,.264,.183),lime);
   vec3 fresh=mix(vec3(.127,.307,.288),vec3(.388,.516,.189),lime);
   vec3 shaded=mix(lower,fresh,.67*lightness*(.84+.26*normal.y)*openSky);
   vec3 upper=mix(vec3(.654,.762,.392),vec3(.899,.759,.311),gold);
   upper*=.75+.34*leaf.g+.234*stroke.y*detail;
   upper+=vec3(.132,.103,.049)*transmission*flare;
   upper=mix(upper,${bloom.lit},rose);
   shaded=mix(shaded,${bloom.shade}+${bloom.open}*lightness*openSky,rose);
   float high=smoothstep(.61,.91,luminous);
   shaded=mix(shaded,vec3(.123,.223,.285),.132*gold*(1.-visibility)*(1.-rose));
   vec3 reflected=mix(dye(shaded),dye(upper),sat(luminous*.47+high*.54)*sunlight*(1.-wetness*.67));
   vec3 colour=reflected*mix(vec3(.074,.104,.265),vec3(1.),day);
   colour*=mix(.34,1.,indirect)*mix(1.,(.77+.38*A.x)*mix(1.,skyLeft,.6),ambientOcclusion);
   #ifndef LID
   vec4 around=lattice(P,normal);colour*=mix(1.,mix(.62,1.04,around.a),latticeTune.y);colour+=dye(mix(shaded,upper,.45))*(around.rgb*lightColour()*latticeTune.x*.5+embers(P,normal)*.7);
   #endif
   colour+=dye(mix(shaded,upper,.45))*neighbourGlow*.7;
   #ifdef MOOD
   // By night a torch shines into the bushes too.
   colour+=lampsNear(dye(mix(shaded,upper,.45)),normal,P)*mix(.62,1.,openSky);
   #endif
   gl_FragColor=vec4(air(colour,P),0.);
 }
`

export function leaves(u:Fields,bloom:Bloom=peach){
 // Collision tests build the same trees without a canvas or a renderer.
 const sprig={value:typeof document==='undefined'?null:shoots()}
 const params={uniforms:{...u,sprig},vertexShader:canopyVertex,side:T.DoubleSide,vertexColors:true}
 return {
  colour:new T.ShaderMaterial({...params,fragmentShader:leafFragment(bloom)}),
  cutout:new T.ShaderMaterial({...params,fragmentShader:shadeFragment,colorWrite:false})
 }
}
