import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {leaves} from '../../src/art/foliage'
import {celPaint} from '../../src/cast/paint'
import {Drift,outsideFirst} from '../../src/environment/drift'
import {farGiant} from '../../src/environment/jungle'
import {cottage} from '../../src/environment/toadstool'
import {lightStrings} from '../../src/environment/lightstring'
import {V,TAU,mix,noise,rng,smooth} from '../../src/math'
import {halo} from '../../src/render/glow'
import {pebbles} from '../../src/render/pebbles'
import {steam} from '../../src/render/steam'
import type {Fields} from '../../src/render/field'
import {houses} from '../stage/village'
import {sole} from '../actors/mama'
import {violet} from './paints'
import {giantBarkOf} from '../../src/render/wildwood'

// The same crowns from above: no two alike, and the shadows of clouds go over them.
const cloud='(mix(.50,1.04,C.b)*mix(.46,1.,smoothstep(.36,.60,texture(randomField,P.xz*.0062+vec2(t*.006,.3)).g)))'
const below={lit:violet.lit+'*'+cloud,shade:violet.shade+'*mix(.8,1.,C.b)',open:violet.open+'*'+cloud}
/** The clearing round the lake: no two sides of it are alike, and here and there a tree stands in front of the others. */
const clearing=(x:number,z:number)=>Math.hypot(x,z)<57+34*noise(x*.034+3,z*.034+11)
/** So high above the forest floor lies the village. */
const knoll=11,ring_:V[]=[]
// What she walks through: the jungle from above, which has no end, and the
// village, which comes a little closer with every step.
export class March{
   readonly root=new T.Group()
   readonly wood:Drift
   readonly village=new T.Group()
   private readonly floor:T.Mesh
   private readonly bushes=new T.Group()
   private readonly shift={value:0}
   /** Metres walked, how far away the village is, and how high she stands: from 0, in the lake, to 1. */
   gone=0;away=220;risen=1
   constructor(u:Fields,afloat:T.Object3D){
      const leaf=leaves(u,below),crown=(seed:number,thick:number,heads=13)=>{const g=farGiant(seed*13,{tall:15,spread:5.6,thick,heads}).canopy,{position:p,mask:m}=g.attributes;
         // From above one sees how deep it goes down between them.
         for(let i=0;i<p.count;i++)m.setX(i,m.getX(i)*mix(.16,1,smooth(8.4,16.4,p.getY(i))));return g},
         kinds=[5,6,7,8].map(seed=>({near:crown(seed,26),far:crown(seed,8),last:crown(seed,6,5),wood:farGiant(seed*13,{tall:15,spread:5.6}).wood}))
      this.wood=new Drift({kinds,paint:leaf.colour,bark:giantBarkOf(u),cutout:leaf.cutout,long:104,wide:285,gap:8.4,near:58,far:165,last:285,size:[.66,1.0],
         // The land rises towards the mountains, so that the wood goes on to the foot of them.
         ground:(x,z)=>this.level-1.8+2.4*noise((x+this.gone)*.021+9,z*.021)+knoll*.8*smooth(44,20,Math.hypot(x-this.away,z))+13*smooth(175,285,Math.hypot(x,z)),
         ink:(r,c)=>{c.setRGB(r()<.82?r(.78,1):0,r(.05,.62),r())},
         bare:(x,z)=>Math.hypot((x-this.away)*(x<this.away?.62:.8),z)<25||clearing(x+this.gone,z)})
      const b=new Draft(),p=new V(),c=new T.Color()
      for(let j=0;j<=30;j++)for(let i=0;i<=64;i++){const r=310*Math.pow(j/30,1.4),a=TAU*(i%64)/64;p.set(Math.cos(a)*r,13*smooth(175,285,r),Math.sin(a)*r);c.setRGB(.13,.115,.15);b.point(p,c,p.x,p.z,1,0,.5)}
      b.join(0,64,30,true)
      this.floor=b.mesh(celPaint(u,/*glsl*/`
         vec2 v_=patchUV+vec2(gone_,0.);float r_=length(v_),b_=atan(v_.x,-v_.y);
         vec4 g_=texture(randomField,v_*.024),h_=texture(randomField,v_*.11),f_=texture(randomField,v_*.47),k_=texture(randomField,v_*1.6);
         vec3 stroke_=brush(v_*vec2(.190,.260)+.09*(h_.gb-.5)),tuft_=brush(v_*vec2(.62,.80)+.12*(f_.gb-.5));
         base=mix(dye(vec3(.15,.19,.15)),dye(vec3(.27,.23,.32)),sat(.5+1.4*(g_.r-.5)+.6*(h_.g-.5)));wrap=.3;rim=0.;broad=.3;
         // What she has left behind: a round lake with stones about it, a meadow with bushes and a road in it, and the wood round that.
         float home_=smoothstep(104.,78.,r_+22.*(g_.b-.5)+8.*(h_.g-.5)),shore_=r_-(43.4+2.4*sin(2.*b_+.7)+1.5*sin(5.*b_+1.1)+.8*sin(9.*b_+2.)+1.6*(h_.b-.5)),lake_=smoothstep(.5,-.5,shore_);
         vec3 turf_=mix(dye(vec3(.105,.205,.140)),dye(vec3(.500,.585,.210)),sat(.40+1.3*(g_.g-.5)+.7*(h_.r-.5)+.62*stroke_.x+.50*tuft_.x-.22*stroke_.z+.45*(k_.g-.5)));
         turf_=mix(turf_,dye(vec3(.665,.640,.260)),.42*smoothstep(.52,.80,g_.b+.6*stroke_.y+.3*tuft_.y));
         base=mix(base,turf_*(.80+.40*k_.r),home_);
         float bend_=abs(r_-52.4-3.4*sin(b_*2.+2.2)+1.2*(h_.b-.5)+.5*(f_.r-.5)),out_=mix(9.,abs(v_.y-3.*sin(v_.x*.09)+1.2*(h_.b-.5)),smoothstep(50.,54.,v_.x));
         float road_=smoothstep(1.9,1.1,min(bend_+9.*smoothstep(.55,.95,sin(b_+.9)),out_)),wild_=smoothstep(2.2,4.6,shore_)*(1.-road_);
         vec4 bloom_=pebbles(v_*1.55+.5*f_.rg,.62*smoothstep(.47,.60,g_.b+.35*(h_.g-.5)),mat2(1.)),rock_=pebbles(v_/2.5,.8,mat2(1.));
         base=mix(base,mix(dye(vec3(.60,.42,.76)),dye(vec3(.86,.76,.70)),bloom_.z)*(.8+.3*bloom_.y),bloom_.x*wild_*home_*.62);
         base=mix(base,mix(dye(vec3(.44,.32,.28)),dye(vec3(.70,.53,.42)),sat(.5+1.1*(h_.g-.5)+.7*(f_.b-.5))),road_*max(home_,step(50.,v_.x)*smoothstep(150.,120.,r_)));
         base=mix(base,dye(vec3(.50,.43,.38))*(.8+.4*f_.g),smoothstep(2.6,.4,shore_+1.6*(h_.a-.5))*home_);
         // Whatever stands there keeps the sun off the ground beside it.
         base*=1.-.62*texture(shades_,v_/180.+.5).r*step(max(abs(v_.x),abs(v_.y)),88.);
         float bank_=smoothstep(3.0,1.0,abs(shore_-.2));
         base*=1.-.5*rock_.w*bank_;base=mix(base,mix(dye(vec3(.27,.24,.33)),dye(vec3(.68,.62,.66)),sat(.36+.5*rock_.y+.3*rock_.z+.3*(f_.g-.5))),rock_.x*bank_);
         vec3 way_=normalize(P-cameraPosition);vec4 wave_=texture(randomField,v_*vec2(.13,.31)+vec2(t*.012,-t*.007)),long_=texture(randomField,v_*vec2(.034,.075)-vec2(t*.006,0.));
         vec3 up_=normalize(vec3(way_.x+.22*(wave_.g-.5),abs(way_.y)+.03,way_.z+.22*(wave_.b-.5)));
         vec3 sky_=mix(horizonTint(up_),mix(dye(moodZenith),dye(vec3(.293,.592,.844)),day),smoothstep(.02,.64,up_.y));
         float water_=lake_*(1.-rock_.x*bank_),deep_=smoothstep(0.,17.,-shore_+7.*(g_.r-.5));
         vec3 wet_=mix(dye(vec3(.30,.47,.42)),dye(vec3(.065,.135,.215)),smoothstep(0.,1.,deep_))*(.35+.65*day)*(.78+.5*wave_.r);
         float skim_=smoothstep(.30,.66,wave_.r+.4*(long_.g-.5))*smoothstep(1.3,.1,abs(shore_+.55))*.34,glint_=(1.-smoothstep(.0,.055,abs(wave_.g-.5+.7*(long_.r-.5))))*.10*smoothstep(-1.,-5.,shore_);
         wet_=mix(wet_,sky_,(.20+.46*pow(1.-up_.y,3.))*(.56+.86*smoothstep(.22,.78,long_.g)))+vec3(.42,.46,.48)*(.2+.8*day)*(skim_+glint_);
         // The way of the sun across it, or that of the moon.
         vec3 lies_=normalize(vec3(.42*(wave_.g-.5)+.16*(long_.r-.5),1.,.42*(wave_.b-.5)));
         wet_+=mix(vec3(.30,.36,.62),mix(vec3(1.10,.98,.80),vec3(1.5,.82,.36),gold),day)*pow(sat(dot(reflect(way_,lies_),normalize(sun))),46.)*1.15;
         base*=1.-water_;add=water_*wet_;`,{gone_:this.shift,shades_:{value:this.meadow(leaf)}}),'The ground far below')
      const m=this.floor.material as T.ShaderMaterial;m.fragmentShader=m.fragmentShader.replace('void main(){','uniform float gone_;uniform sampler2D shades_;'+pebbles+'\nvoid main(){')
      this.floor.userData.noShade=this.floor.userData.noMirror=true;this.floor.frustumCulled=false
      // The wood covers most of it, and what is covered is not painted.
      this.floor.renderOrder=4
      // The lilies are the ones he has just been standing beside, with their lights.
      afloat.traverse(o=>{if(o instanceof T.Mesh&&/^Lil|^Lotus/.test(o.name)){const m=new T.Mesh(o.geometry,o.material);m.name=o.name+' far below';m.userData.noShade=m.userData.noMirror=m.userData.noClip=m.userData.loose=true;this.bushes.add(m)}})
      // The same five houses, a little bigger than life, so that one knows them from up here. Out here they stand in the full sun.
      for(const [i,o] of houses.entries()){const h=cottage(u,{...o,dots:0x9f929f,walls:0xb0a08c}),a=TAU*i/5+.5;h.position.set(Math.cos(a)*11.5,0,Math.sin(a)*11.5);ring_.push(h.position.clone().setY(7.6));h.rotation.y=Math.atan2(-h.position.x,-h.position.z);h.scale.setScalar(1.55);h.traverse(q=>{q.userData.noShade=q.userData.noClip=true});this.village.add(h)}
      // It lies on a rise, in a clearing with lights in it, and its smoke stands above the trees.
      const hill=new Draft(),lawn=new T.Color(),turf=celPaint(u,'vec4 g_=texture(randomField,patchUV*.05),h_=texture(randomField,patchUV*.31);base=mix(base,base*1.5,sat(.5+1.5*(g_.g-.5)+.8*(h_.r-.5)));wrap=.3;rim=0.;add=vec3(.95,.46,.13)*exp(-dot(patchUV,patchUV)*.0075)*(1.-.5*day);')
      for(let j=0;j<=22;j++)for(let i=0;i<=56;i++){const f=j/22,q=46*f,a=TAU*(i%56)/56;p.set(Math.cos(a)*q,-knoll*smooth(.34,1,f)+.35*(noise(Math.cos(a)*q*.2+7,Math.sin(a)*q*.2)-.5),Math.sin(a)*q);lawn.setRGB(.17,.22,.10).lerp(c.setRGB(.13,.12,.14),smooth(.45,.95,f));hill.point(p,lawn,p.x,p.z,1,0,.5)}
      hill.join(0,56,22,true);const rise=hill.mesh(turf,'The rise the village lies on');rise.userData.noShade=rise.userData.noMirror=true;this.village.add(rise,
         lightStrings(u,ring_.map((q,i)=>[q,ring_[(i+1)%5],1.1] as const)),
         steam(u,[...ring_.slice(0,3).map((q,i)=>({at:q.clone().multiplyScalar(1.15).setY(9),rise:17+i*3,size:1.7,drift:new V(3,0,5),puffs:9,pace:.05,ink:0xd9c4d6,power:.42})),{at:new V(0,1,0),rise:32,size:2.8,drift:new V(6,0,9),puffs:16,pace:.035,ink:0xf0d3bf,power:.55}],'Smoke of the village'))
      const warm=halo(u,{size:27,ink:0xffa04a,power:.95,from:26});warm.position.y=5;this.village.add(warm)
      this.village.name='The village ahead';this.root.name='The way she takes';this.root.add(this.wood.root,this.floor,this.bushes,this.village);this.root.visible=false
   }
   /** Bushes in the meadow round the lake, and the shadows they lay on it: a picture of them, seen from above. */
   private meadow(leaf:ReturnType<typeof leaves>){
      const r=rng(733),many=340,size=256,ink=new Uint8Array(size*size),pose=new T.Object3D(),c=new T.Color(),kinds=[3,4].map(k=>outsideFirst(farGiant(k*29,{tall:4,spread:3.4,thick:15,heads:6}).canopy)),sorts=kinds.map(g=>new T.InstancedMesh(g,leaf.colour,many)),n=[0,0]
      const shade=(x:number,z:number,wide:number,deep:number)=>{
         const X=(x/180+.5)*size,Y=(z/180+.5)*size,w=wide/180*size
         for(let j=Math.floor(Y-w);j<=Y+w;j++)for(let i=Math.floor(X-w);i<=X+w;i++)if(i>=0&&j>=0&&i<size&&j<size){const d=Math.hypot(i+.5-X,j+.5-Y)/w,o=j*size+i;ink[o]=Math.max(ink[o],255*deep*smooth(1,.35,d))}
      }
      for(let i=0;i<many;i++){
         const a=r(0,TAU),q=i%6?56+38*r()**.8:r(46,50),x=Math.sin(a)*q,z=-Math.cos(a)*q,s=q<51?r(.16,.26):r(.20,.50)*(r()<.25?1.5:1)*mix(.8,1.25,smooth(58,84,q))
         // Not on the road, and none in the middle of another.
         if(q>51&&Math.abs(q-52.4-3.4*Math.sin(a*2+2.2))<2.4||x>48&&Math.abs(z)<4||clearing(x,z)===false)continue
         const k=i%2;pose.position.set(x,-.9*s,z);pose.rotation.set(0,r(0,TAU),0);pose.scale.set(s,s*r(.72,1.0),s);pose.updateMatrix();sorts[k].setMatrixAt(n[k],pose.matrix);sorts[k].setColorAt(n[k]++,c.setRGB(r()<.30?r(.7,1):0,r(.05,.62),r(.4,1)))
         shade(x+2.4*s,z+2.6*s,7.4*s,.95)
      }
      sorts.forEach((m,k)=>{m.count=n[k];m.name='Bushes round the lake '+k;m.renderOrder=1;m.frustumCulled=false;m.userData.noShade=m.userData.noMirror=m.userData.noClip=m.userData.loose=true;this.bushes.add(m)})
      const map=new T.DataTexture(ink,size,size,T.RedFormat);map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.needsUpdate=true
      return map
   }
   /** Where her soles are. */
   get level(){return mix(-.6,sole,this.risen)}
   render(camera:T.PerspectiveCamera){
      const {level}=this
      this.shift.value=this.gone;this.floor.position.y=level;this.bushes.position.set(-this.gone,level,0);this.bushes.visible=this.gone<240;this.village.position.set(this.away,level+knoll,0);this.village.visible=this.away<235
      this.wood.render(camera,this.gone,camera.position.y<level+17)
   }
}
