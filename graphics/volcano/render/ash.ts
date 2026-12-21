import * as T from 'three'
import {V,clamp,smooth} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {lava,relief,roomAt,skin,covered} from '../stage/mountain'

export const span={x:-66,n:168,w:132,d:180}
const W=264,H=360
// Where the fire is, how high it stands and which ground lies under a
// vault. Drawn once in plan, then read by every surface on the mountain.
export function heatMap(){
   const n=W*H,hot=new Float32Array(n),level=new Float32Array(n),cap=new Float32Array(n),shade=new Float32Array(n)
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const k=i+j*W,x=span.x+(i+.5)*span.w/W,no=span.n-(j+.5)*span.d/H
      const l=lava(x,no),y=relief(x,no)
      if(l>y+.05){hot[k]=1;level[k]=l}
      const h=roomAt(x,no,.9)
      if(h){
         const top=skin(x,no)
         if(covered(h,x,no,top)||h.open?.(x,no)){shade[k]=h.open?.(x,no)?.45:1;cap[k]=h.ceiling(x,no)}
      }
   }
   // Spread each pool's level outward before softening its warmth.
   for(let pass=0;pass<26;pass++){
      const from=level.slice(),roof=cap.slice()
      for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
         const k=i+j*W
         if(!level[k])level[k]=Math.max(from[k-1],from[k+1],from[k-W],from[k+W])
         if(!cap[k]&&pass<5)cap[k]=Math.max(roof[k-1],roof[k+1],roof[k-W],roof[k+W])
      }
   }
   const blur=(a:Float32Array,r:number,times:number)=>{
      const b=new Float32Array(n)
      for(let p=0;p<times;p++){
         for(const [from,to,step,length,rows,stride] of [[a,b,1,W,H,W],[b,a,W,H,W,1]] as const){
            for(let q=0;q<rows;q++){
               let sum=0
               const at=(i:number)=>from[q*stride+clamp(i,0,length-1)*step]
               for(let i=-r;i<=r;i++)sum+=at(i)
               for(let i=0;i<length;i++){to[q*stride+i*step]=sum/(2*r+1);sum+=at(i+r+1)-at(i-r)}
            }
         }
      }
   }
   blur(hot,5,3);blur(shade,1,1)
   const data=new Uint8Array(n*4)
   for(let k=0;k<n;k++){
      data[k*4]=255*smooth(0,.62,hot[k])
      data[k*4+1]=clamp(level[k]*5.1,0,255)
      data[k*4+2]=255*shade[k]
      data[k*4+3]=clamp((cap[k]||0)*5.1,0,255)
   }
   const map=new T.DataTexture(data,W,H,T.RGBAFormat)
   map.magFilter=map.minFilter=T.LinearFilter
   map.needsUpdate=true
   return map
}
export function ashUniforms():Fields{
   return {lavaMap:{value:heatMap()},lavaSpan:{value:new T.Vector4(span.x,-span.n,span.w,span.d)},beat:{value:0}}
}
// Everything that takes the painted light takes the fire's light with it.
export function kindle(root:T.Object3D,bank:Fields){
   root.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      const m=o.material
      if(!(m instanceof T.ShaderMaterial)||m.defines?.ASH!==undefined)return
      if(!/paintedLight\(|horizonTint\(/.test(m.fragmentShader))return
      m.defines={...m.defines,ASH:1}
      Object.assign(m.uniforms,bank)
      m.needsUpdate=true
   })
}

// Trodden ash over basalt. Gold dust gathers on the flats, and hexagonal
// joints open wherever the ground tilts far enough to shed it.
export const cinder=/*glsl*/`
   vec2 p=P.xz;
   float slope=1.-smoothstep(.45,.82,n.y);
   vec2 plane=p+vec2(.449,.286)*P.y;
   vec4 grit=texture(randomField,plane*vec2(.86,.71));
   vec4 paint=texture(randomField,plane*.089+vec2(.475,.21));
   vec4 pattern=texture(randomField,plane*.021);
   vec3 stroke=brush(plane*vec2(.214,.291)+.074*(pattern.gb-.5))*detail;
   vec4 plan=forge(P);
   float cave=sheltered(P,plan);
   float path=1.-smoothstep(-.12,.5,patchUV.x+(paint.g-.5)*.62+(grit.g-.5)*.2+(pattern.b-.5)*.5);
   path*=1.-cave*.7;
   vec3 basalt=mix(vec3(.205,.158,.168),vec3(.43,.335,.31),sat(paint.r*.9+.5*(grit.r-.4)+.4*stroke.x));
   vec3 dust=mix(vec3(.49,.35,.225),vec3(.83,.625,.31),sat(.42+1.3*(pattern.r-.5)+.9*(paint.g-.5)+.5*stroke.y));
   float settle=smoothstep(.36,.66,pattern.b*.52+paint.b*.34+.24*A.y+.1*stroke.x)*(1.-slope)*(1.-.86*cave);
   vec3 trail=mix(vec3(.52,.382,.305),vec3(.84,.655,.47),sat(.45+1.1*(paint.g-.5)+.4*(grit.g-.5)));
   vec3 wall=mix(vec3(.17,.125,.142),vec3(.455,.338,.302),sat(paint.r+.35*(grit.g-.5)));
   // Lava flows cooled in courses. Read them on the walls as bands.
   vec4 bed=texture(randomField,vec2(P.y*.071+.05*pattern.g,pattern.b*.3));
   vec2 around=vec2(P.x*.83+P.z*.61,P.z*.83-P.x*.61);
   vec4 joint=texture(randomField,vec2((abs(n.x)>abs(n.z)?around.y:around.x)*.105,P.y*.011));
   wall*=.72+.62*bed.r;
   wall*=mix(.6,1.,smoothstep(.0,.05,abs(joint.r-.5)+.02*grit.r));
   wall=mix(wall,vec3(.2,.165,.245),.55*cave);
   basalt=mix(basalt,vec3(.225,.188,.25),.5*cave);
   vec3 land=mix(basalt,dust,settle*.86);
   land=mix(land,trail,path*(1.-slope));
   land=mix(land,wall,slope);
   // Hairline cracks still glow near the pools.
   float vein=1.-smoothstep(.0,.022,abs(paint.r+.23*(grit.b-.5)-.52));
   float near=plan.r*(1.-smoothstep(.4,3.,P.y-plan.g*50.));
   land*=1.-.42*vein*(1.-path);
   base=dye(land)*mix(1.,.62+.3*grit.r+.36*paint.b+.3*stroke.y,detail);
   add=vec3(2.4,.46,.05)*vein*near*(1.-path)*(.6+.4*sin(t*1.3+p.x+p.y));
   n=normalize(n+vec3(grit.g-.5,0.,grit.b-.5)*.23*detail+vec3(paint.g-.5,0.,paint.b-.5)*.21*detail);
   ao=mix(.62,.97,paint.r)*mix(1.,.8,cave);
   rough=.93;
`
export const at=(x:number,n:number,y:number)=>new V(x,y,-n)
