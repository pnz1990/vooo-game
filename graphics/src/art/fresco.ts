import * as T from 'three'
import {noise,rng} from '../math'

// A picture on an old wall, painted with a broad brush by somebody who had six
// colours. Everything is told in heights of the picture: y runs down from 0 to
// 1, x from 0 to `wide`. No line is quite straight, and none is as thick at the
// end as it was at the beginning.
export type Dab=readonly [x:number,y:number]
export const pigments={chalk:'#efe2c4',sand:'#dcc79c',ochre:'#d9973f',rust:'#b2502f',plum:'#6b3f7c',grape:'#8f5fae',night:'#2f3558',lake:'#4f8794',leaf:'#6f8a45',soot:'#33232b',rose:'#d98a7a'}
export type Pigment=keyof typeof pigments
/** A soft line through all the points: Catmull-Rom, cut into short pieces. */
export function flow(points:readonly Dab[],closed=false,steps=10):Dab[]{
   const n=points.length,out:Dab[]=[],at=(i:number)=>closed?points[(i%n+n)%n]:points[Math.max(0,Math.min(n-1,i))]
   for(let i=0;i<(closed?n:n-1);i++){
      const [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)]
      for(let k=0;k<steps;k++){
         const t=k/steps,q=(j:0|1)=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)
         out.push([q(0),q(1)])
      }
   }
   if(!closed)out.push(points[n-1])
   return out
}
export class Fresco{
   readonly canvas:HTMLCanvasElement
   private readonly pen:CanvasRenderingContext2D
   private seed=1
   constructor(readonly wide=1.72,readonly size=560,ground:Pigment='sand'){
      const c=this.canvas=document.createElement('canvas');c.width=Math.round(wide*size);c.height=size
      const p=this.pen=c.getContext('2d')!,r=rng(size+wide*100);p.lineCap=p.lineJoin='round'
      p.fillStyle=pigments[ground];p.fillRect(0,0,c.width,c.height)
      // Laid on with a wide brush: one still sees the strokes.
      for(let i=0;i<220;i++){const y=r(0,size),x=r(-.1,wide)*size,l=r(.15,.6)*size;p.strokeStyle=r()<.5?'rgba(255,246,220,.10)':'rgba(120,80,50,.07)';p.lineWidth=r(4,22);p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(x+l/2,y+r(-9,9),x+l,y+r(-6,6));p.stroke()}
   }
   private shaky([x,y]:Dab,w=.004):Dab{const s=this.seed;return [(x+(noise(x*19+s,y*19)-.5)*w*2)*this.size,(y+(noise(x*19,y*19+s+40)-.5)*w*2)*this.size]}
   private trace(line:readonly Dab[]){const {pen:p}=this;p.beginPath();line.forEach((d,i)=>{const [x,y]=this.shaky(d);if(i)p.lineTo(x,y);else p.moveTo(x,y)});}
   /** A shape, filled, with a dark line round it. */
   shape(points:readonly Dab[],ink:Pigment|string,{edge='soot',thick=.009,sharp=false,alpha=1}:{edge?:Pigment|'';thick?:number;sharp?:boolean;alpha?:number}={}){
      const {pen:p}=this,line=sharp?[...points]:flow(points,true);this.seed+=7
      this.trace(line);p.closePath();p.globalAlpha=alpha;p.fillStyle=pigments[ink as Pigment]??ink;p.fill();p.globalAlpha=1
      if(edge)this.stroke([...line,line[0]],edge,thick,true)
      return this
   }
   /** One stroke of the brush: it swells and thins out. */
   stroke(points:readonly Dab[],ink:Pigment,thick=.009,sharp=false){
      const {pen:p,size}=this,line=sharp?points:flow(points);p.strokeStyle=pigments[ink];this.seed+=3
      for(let i=1;i<line.length;i++){const a=this.shaky(line[i-1]),b=this.shaky(line[i]),f=i/line.length;p.lineWidth=thick*size*(.62+.75*noise(i*.13+this.seed,2.7))*(sharp?1:Math.min(1,f*7+.35,(1-f)*7+.35));p.beginPath();p.moveTo(...a);p.lineTo(...b);p.stroke()}
      return this
   }
   dot(x:number,y:number,r:number,ink:Pigment,edge:Pigment|''='soot',thick=.007){return this.shape(Array.from({length:9},(_,i)=>{const a=i/9*Math.PI*2;return [x+Math.cos(a)*r,y+Math.sin(a)*r] as Dab}),ink,{edge,thick})}
   /** A border along the top or the bottom: waves, or steps. */
   border(y:number,high:number,ink:Pigment,kind:'wave'|'step'|'tooth'='step'){
      const n=Math.round(this.wide/(high*1.5)),w=this.wide/n
      this.stroke([[0,y],[this.wide,y]],ink,high*.13);this.stroke([[0,y+high],[this.wide,y+high]],ink,high*.13)
      for(let i=0;i<n;i++){
         const x=i*w,a=y+high*.2,b=y+high*.8
         if(kind==='wave')this.stroke([[x,b],[x+w*.35,a],[x+w*.72,a+high*.14],[x+w*.62,(a+b)/2],[x+w*.45,(a+b)/2]],ink,high*.13)
         else if(kind==='tooth')this.shape([[x+w*.08,b],[x+w*.5,a],[x+w*.92,b]],ink,{edge:'',sharp:true})
         else this.stroke([[x,b],[x,a],[x+w*.68,a],[x+w*.68,b-high*.1],[x+w*.34,b-high*.1],[x+w*.34,a+high*.26]],ink,high*.12,true)
      }
      return this
   }
   texture(){const t=new T.CanvasTexture(this.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t}
}
/** How the plaster has fared: cracks, washed out places, and holes where it has come off. For celPaint, with patchUV over the picture. */
export const weathered=(wide:number,loss=.5)=>/*glsl*/`
   vec2 f_=patchUV*vec2(${wide.toFixed(3)},1.);
   vec4 a_=texture(randomField,f_*.43+.17),b_=texture(randomField,f_*1.7+.61),c_=texture(randomField,f_*6.1);
   float rim_=min(min(f_.x,${wide.toFixed(3)}-f_.x),min(f_.y,1.-f_.y)),hole_=rim_-.085*a_.g-.05*b_.r-.028*c_.g+.030;
   hole_=min(hole_,(.80-a_.b*.62-b_.g*.38)*.55+${(.16-.14*loss).toFixed(3)});
   if(hole_<0.)discard;
   vec3 picture_=texture(fresco,vec2(patchUV.x,patchUV.y)).rgb;
   float gone_=smoothstep(.46,.66,b_.b*.55+a_.r*.45+.10*(c_.r-.5))*${(.75*loss).toFixed(2)};
   float crack_=min(abs(a_.a-.5)*1.6,abs(b_.a-.5)*3.2);crack_=smoothstep(.030,.006,crack_);
   base=mix(picture_,vec3(.60,.50,.38),gone_);
   base*=.66+.30*c_.g+.14*(b_.r-.5);
   base*=1.-.46*crack_;
   base=mix(base,base*vec3(.50,.44,.46),smoothstep(.030,.0,hole_));
   base=mix(base,base*vec3(.62,.66,.52),.6*smoothstep(.34,.0,f_.y)*smoothstep(.35,.65,a_.g));
   wrap=.22;rim=.05;`
