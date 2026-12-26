import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {leaves} from '../../src/art/foliage'
import {celPaint} from '../../src/cast/paint'
import {Drift} from '../../src/environment/drift'
import {farGiant} from '../../src/environment/jungle'
import {cottage} from '../../src/environment/toadstool'
import {lightStrings} from '../../src/environment/lightstring'
import {V,TAU,mix,noise,smooth} from '../../src/math'
import {halo} from '../../src/render/glow'
import {steam} from '../../src/render/steam'
import type {Fields} from '../../src/render/field'
import {houses} from '../stage/village'
import {sole} from '../actors/mama'
import {giantBarkOf,violet} from './paints'

// The same crowns from above: no two alike, and the shadows of clouds go over them.
const cloud='(mix(.50,1.04,C.b)*mix(.46,1.,smoothstep(.36,.60,texture(randomField,P.xz*.0062+vec2(t*.006,.3)).g)))'
const below={lit:violet.lit+'*'+cloud,shade:violet.shade+'*mix(.8,1.,C.b)',open:violet.open+'*'+cloud}
/** So high above the forest floor lies the village. */
const knoll=11,ring_:V[]=[]
// What she walks through: the jungle from above, which has no end, and the
// village, which comes a little closer with every step.
export class March{
   readonly root=new T.Group()
   readonly wood:Drift
   readonly village=new T.Group()
   private readonly floor:T.Mesh
   private readonly shift={value:0}
   /** Metres walked, how far away the village is, and how high she stands: from 0, in the lake, to 1. */
   gone=0;away=220;risen=1
   constructor(u:Fields){
      const leaf=leaves(u,below),crown=(seed:number,thick:number)=>{const g=farGiant(seed*13,{tall:15,spread:5.6,thick}).canopy,{position:p,mask:m}=g.attributes;
         // From above one sees how deep it goes down between them.
         for(let i=0;i<p.count;i++)m.setX(i,m.getX(i)*mix(.16,1,smooth(8.4,16.4,p.getY(i))));return g},
         kinds=[5,6,7,8].map(seed=>({near:crown(seed,26),far:crown(seed,8),wood:farGiant(seed*13,{tall:15,spread:5.6}).wood}))
      this.wood=new Drift({kinds,paint:leaf.colour,bark:giantBarkOf(u),cutout:leaf.cutout,long:104,wide:170,gap:8.4,near:58,size:[.66,1.0],
         ground:(x,z)=>this.level-1.8+2.4*noise((x+this.gone)*.021+9,z*.021)+knoll*.8*smooth(44,20,Math.hypot(x-this.away,z)),
         ink:(r,c)=>{c.setRGB(r()<.82?r(.78,1):0,r(.05,.62),r())},
         bare:(x,z)=>Math.hypot((x-this.away)*(x<this.away?.62:.8),z)<25||Math.hypot(x+this.gone,z)<(z>0?76:48)})
      const b=new Draft(),p=new V(),c=new T.Color()
      for(let j=0;j<=30;j++)for(let i=0;i<=64;i++){const r=260*Math.pow(j/30,1.6),a=TAU*(i%64)/64;p.set(Math.cos(a)*r,0,Math.sin(a)*r);c.setRGB(.13,.115,.15);b.point(p,c,p.x,p.z,1,0,.5)}
      b.join(0,64,30,true)
      this.floor=b.mesh(celPaint(u,/*glsl*/`
         vec2 v_=patchUV+vec2(gone_,0.);float r_=length(v_),b_=atan(v_.x,-v_.y);
         vec4 g_=texture(randomField,v_*.024),h_=texture(randomField,v_*.11);
         base=mix(dye(vec3(.17,.20,.15)),dye(vec3(.30,.24,.34)),sat(.5+1.6*(g_.r-.5)+.6*(h_.g-.5)));wrap=.3;rim=0.;
         // What she has left behind: a round lake, a meadow with a road in it, and the wood round that.
         float home_=smoothstep(76.,60.,r_+9.*(g_.b-.5)),shore_=r_-(43.4+2.4*sin(2.*b_+.7)+1.5*sin(5.*b_+1.1)+.8*sin(9.*b_+2.)),lake_=smoothstep(.8,-.8,shore_);
         base=mix(base,mix(dye(vec3(.13,.22,.13)),dye(vec3(.46,.50,.20)),sat(.42+1.5*(g_.g-.5)+1.0*(h_.r-.5))),home_);
         base=mix(base,dye(vec3(.62,.46,.36)),.85*smoothstep(2.0,1.2,abs(r_-52.4-3.4*sin(b_*2.+2.2)+1.4*(h_.b-.5))));
         vec3 way_=normalize(P-cameraPosition),up_=normalize(vec3(way_.x+.10*(h_.g-.5),abs(way_.y)+.03,way_.z+.10*(h_.b-.5)));
         vec3 sky_=mix(horizonTint(up_),dye(vec3(.293,.592,.844)),smoothstep(.02,.64,up_.y));
         base*=1.-.86*lake_;add=lake_*(mix(dye(vec3(.07,.17,.25))*(.3+.7*day),sky_,.34+.5*pow(1.-up_.y,3.))+vec3(.35,.38,.40)*(.2+.8*day)*(.3+1.1*h_.r)*smoothstep(1.0,.1,abs(shore_+.8+1.8*(h_.a-.5))));`,{gone_:this.shift}),'The ground far below')
      const m=this.floor.material as T.ShaderMaterial;m.fragmentShader='uniform float gone_;\n'+m.fragmentShader
      this.floor.userData.noShade=this.floor.userData.noMirror=true;this.floor.frustumCulled=false
      // The same five houses, a little bigger than life, so that one knows them from up here.
      for(const [i,o] of houses.entries()){const h=cottage(u,o),a=TAU*i/5+.5;h.position.set(Math.cos(a)*11.5,0,Math.sin(a)*11.5);ring_.push(h.position.clone().setY(7.6));h.rotation.y=Math.atan2(-h.position.x,-h.position.z);h.scale.setScalar(1.55);h.traverse(q=>{q.userData.noShade=q.userData.noClip=true});this.village.add(h)}
      // It lies on a rise, in a clearing with lights in it, and its smoke stands above the trees.
      const hill=new Draft(),lawn=new T.Color(),turf=celPaint(u,'vec4 g_=texture(randomField,patchUV*.05),h_=texture(randomField,patchUV*.31);base=mix(base,base*1.5,sat(.5+1.5*(g_.g-.5)+.8*(h_.r-.5)));wrap=.3;rim=0.;add=vec3(.95,.46,.13)*exp(-dot(patchUV,patchUV)*.0075)*(1.-.5*day);')
      for(let j=0;j<=22;j++)for(let i=0;i<=56;i++){const f=j/22,q=46*f,a=TAU*(i%56)/56;p.set(Math.cos(a)*q,-knoll*smooth(.34,1,f)+.35*(noise(Math.cos(a)*q*.2+7,Math.sin(a)*q*.2)-.5),Math.sin(a)*q);lawn.setRGB(.17,.22,.10).lerp(c.setRGB(.13,.12,.14),smooth(.45,.95,f));hill.point(p,lawn,p.x,p.z,1,0,.5)}
      hill.join(0,56,22,true);const rise=hill.mesh(turf,'The rise the village lies on');rise.userData.noShade=rise.userData.noMirror=true;this.village.add(rise,
         lightStrings(u,ring_.map((q,i)=>[q,ring_[(i+1)%5],1.1] as const)),
         steam(u,[...ring_.slice(0,3).map((q,i)=>({at:q.clone().multiplyScalar(1.15).setY(9),rise:17+i*3,size:1.7,drift:new V(3,0,5),puffs:9,pace:.05,ink:0xd9c4d6,power:.42})),{at:new V(0,1,0),rise:32,size:2.8,drift:new V(6,0,9),puffs:16,pace:.035,ink:0xf0d3bf,power:.55}],'Smoke of the village'))
      const warm=halo(u,{size:27,ink:0xffa04a,power:.95,from:26});warm.position.y=5;this.village.add(warm)
      this.village.name='The village ahead';this.root.name='The way she takes';this.root.add(this.wood.root,this.floor,this.village);this.root.visible=false
   }
   /** Where her soles are. */
   get level(){return mix(-.6,sole,this.risen)}
   render(camera:T.PerspectiveCamera){
      const {level}=this
      this.shift.value=this.gone;this.floor.position.y=level;this.village.position.set(this.away,level+knoll,0);this.village.visible=this.away<235
      this.wood.render(camera,this.gone,camera.position.y<level+17)
   }
}
