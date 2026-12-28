import {celPaint} from '../cast/paint'
import * as T from 'three'
import {TAU,clamp,mix,rng} from '../math'
import {fracture} from '../art/rock'
import {closeup,closeupAlone} from './closeup'
import {crag} from './crag'
import {flowstone} from './flowstone'
import {slabs} from './slabs'
import {timber} from '../art/sweep'
import {texture,type Fields} from './field'
import {material} from './surface'

// Fallen petals, one tile. Green holds the rank of the petal on top, so a
// drift can thin out petal by petal: only ranks below its density show.
// The lowest ranks are painted last and never have a bite taken out.
export function litter(size=512){
   const mask=size-1,data=new Uint8Array(size*size*4),r=rng(77003),count=1150
   const lay=(x:number,y:number,a:number,long:number,rank:number,hue:number)=>{
      const c=Math.cos(a),s=Math.sin(a),R=Math.ceil(long)
      for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
         const u=(i*c+j*s)/long+.5,v=(j*c-i*s)/long
         if(u<0||u>1)continue
         const half=.37*Math.sin(Math.PI*Math.min(1,.08+u**.82*.92))**.8,notch=u>.9?(.055-Math.abs(v))*1.4:0
         const inside=Math.min(half-Math.abs(v),(1-notch-u)*.8)*long
         if(inside<=-.5)continue
         const k=4*(((Math.round(x)+i)&mask)+size*((Math.round(y)+j)&mask)),cover=clamp(inside+.5)
         const vein=.09*Math.max(0,1-Math.abs(v)*18),shade=clamp(.42+.5*u-vein+.24*v+hue*.16)
         data[k]=mix(data[k],255*shade,cover);data[k+1]=mix(data[k+3]?data[k+1]:255*rank,255*rank,cover)
         data[k+2]=mix(data[k+2],255*hue,cover);data[k+3]=Math.max(data[k+3],255*cover)
      }
   }
   for(let i=0;i<count;i++){
      const x=r(0,size),y=r(0,size),rank=1-i/count,hue=r()
      if(r()<.1){
         const a=r(0,TAU),l=r(11,14)
         for(let k=0;k<5;k++)lay(x+Math.cos(a+k*TAU/5)*l*.52,y+Math.sin(a+k*TAU/5)*l*.52,a+k*TAU/5,l,rank,hue)
      }else lay(x,y,r(0,TAU),r(12,20),rank,hue)
   }
   return texture(data,size)
}

// uv holds the way to the nearest path and in from the rim. The mask is
// occlusion, how thick the petals lie, and where flagstones are set.
const lawn=/*glsl*/`
   vec2 p=P.xz+P.y*vec2(.449,.286);
   vec4 wide=texture(randomField,p*.0193);
   vec4 paint=texture(randomField,p*.083+vec2(.475,.21));
   vec4 grit=texture(randomField,p*vec2(.86,.71));
   vec3 stroke=brush(p*vec2(.187,.263)+.074*(wide.gb-.5))*detail;
   float fall=distance(cameraPosition,P);
   float hang=smoothstep(.0,-1.2,patchUV.y);
   float tone=sat(.5+1.25*(wide.r-.5)+.8*(paint.r-.5)+.55*stroke.x+.2*(grit.r-.5));
   vec3 grass=mix(vec3(.275,.318,.182),vec3(.545,.548,.262),tone);
   grass=mix(grass,vec3(.655,.605,.325),.55*smoothstep(.47,.78,wide.b+.55*stroke.y));
   grass=mix(grass,vec3(.335,.445,.262),.42*smoothstep(.55,.8,wide.g+.4*stroke.z));
   // The turf thickens to a bright lip and darkens in its own shade below.
   grass*=mix(1.,.62+.2*grit.r,hang);
   grass+=vec3(.075,.082,.02)*smoothstep(.75,.05,patchUV.y)*(1.-hang);
   vec3 land=grass;
   // Under water lie pebbles, washed round, with sand between them. Along the
   // edge the ground stays damp.
   float wet=smoothstep(.30,.62,-A.z+.24*(grit.r-.5)+.16*(paint.b-.5));
   if(A.z<-.01){
      vec4 small=texture(plates,p*.235+.01*(grit.gb-.5)),tiny=texture(plates,p*.53+.31);
      vec3 sand=mix(vec3(.60,.52,.44),vec3(.79,.70,.58),sat(.5+.9*(paint.r-.5)+.5*stroke.x+.4*(grit.g-.5)));
      vec3 grain=mix(mix(vec3(.50,.47,.50),vec3(.74,.66,.60),tiny.a),vec3(.80,.62,.58),smoothstep(.72,.9,tiny.b));
      sand=mix(sand*mix(1.,.80,smoothstep(.10,.03,tiny.r)),grain,.55*smoothstep(.09,.17,tiny.r)*step(.35,tiny.b));
      vec3 stone=mix(mix(vec3(.40,.40,.45),vec3(.72,.67,.64),small.a),mix(vec3(.66,.50,.47),vec3(.47,.54,.46),step(.5,fract(small.b*5.))),smoothstep(.55,.8,small.b));
      stone*=.88+.3*smoothstep(.10,.30,small.r)+.2*stroke.y;
      float lies=smoothstep(.075,.13,small.r)*step(.42,fract(small.b*3.7+.2));
      land=mix(land*mix(1.,.72,smoothstep(.0,.35,-A.z)),mix(sand*mix(1.,.72,(1.-lies)*smoothstep(.13,.02,small.r)*step(.42,fract(small.b*3.7+.2))),stone,lies),wet);
      n=normalize(n+vec3(small.b-.5,0.,small.a-.5)*.3*lies*wet*detail);
   }
   // Flagstones, each with its own tilt, grown round by the grass.
   float laid=0.;
   if(A.z>.01){
      Slab lies=slabsOf(plates,p*.0705+.006*(paint.gb-.5)+.0025*(grit.gb-.5),.0705,P,n,.085);vec4 flag=lies.cell;
      laid=smoothstep(.085,.155,flag.r-.09*(grit.g-.5))*smoothstep(.28,.5,A.z+.55*(flag.b-.5)+.25*(paint.b-.5));
      vec3 slab=mix(vec3(.525,.485,.468),vec3(.80,.742,.655),sat(.42+.8*(flag.a-.5)+.5*(paint.r-.5)+.4*stroke.x));
      slab=mix(slab,vec3(.56,.585,.405),.6*smoothstep(.56,.74,paint.g+.25*grit.b));
      slab+=vec3(.10,.085,.06)*smoothstep(.21,.13,flag.r);
      float gap=smoothstep(.0,.12,flag.r)*(1.-laid);
      land*=1.-.4*gap*smoothstep(.3,.6,A.z);
      float bed_=smoothstep(.3,.6,A.z);land*=1.-.34*lies.shade*bed_*(1.-laid);
      land=mix(land,slab*(1.-.40*lies.shade),laid);
      n=normalize(mix(n,emboss(n,P,lies.metres),max(laid,.6*bed_)));
      n=normalize(n+vec3(flag.b-.5,0.,flag.a-.5)*.2*laid*detail);
   }
   // Petals, sharp where the eye can tell them apart.
   vec4 petal=texture(petals,p*.43);
   float dens=sat(A.y+.42*(paint.b-.5)+.2*(grit.g-.5)-.28*laid-.55*wet)*(1.-hang);
   float keen=smoothstep(dens+.015,dens-.03,petal.g)*smoothstep(.3,.62,petal.a);
   float blur=smoothstep(.12,.92,dens)*.9;
   float fallen=mix(keen,blur,smoothstep(15.,40.,fall));
   vec3 pink=mix(vec3(.80,.475,.55),vec3(.985,.795,.79),petal.r);
   pink=mix(pink,vec3(1.,.89,.862),.55*smoothstep(.62,.95,petal.b));
   pink=mix(pink,mix(vec3(.90,.625,.65),vec3(.975,.775,.765),tone),smoothstep(12.,34.,fall));
   land*=1.-.2*dens*(1.-fallen);
   land=mix(land,pink,fallen);
   base=dye(land)*mix(1.,.80+.22*grit.r+.22*paint.b+.2*stroke.y,detail*(1.-.55*fallen));
   n=normalize(n+vec3(grit.g-.5,0.,grit.b-.5)*.17*detail*(1.-.5*laid)+vec3(paint.g-.5,0.,paint.b-.5)*.15*detail);
   n=normalize(n+fallen*(1.-smoothstep(9.,22.,fall))*vec3(petal.r-.6,0.,petal.b-.5)*.24);
   ao=A.x*mix(.8,1.,paint.r)*mix(1.,.72,hang);
   // From below there is only the earth that the roots hold together.
   if(!gl_FrontFacing){base=dye(mix(vec3(.30,.245,.21),vec3(.40,.38,.235),tone))*mix(.7,1.,grit.r);ao*=.7;}
   closeup(n,base,ao,mix(.62,1.,max(laid,wet))*(1.-.7*fallen),dFdx(P),dFdy(P));
   thin=.3*hang;rim=.2;rough=.94;
`
/** What stands up from it, for `sward` (src/art/sward.ts). Where petals lie thick the blades are few. */
export const lawnGrowth=/*glsl*/`
   vec2 p=P.xz+P.y*vec2(.449,.286);
   vec4 wide=texture(randomField,p*.0193),paint=texture(randomField,p*.083+vec2(.475,.21)),grit=texture(randomField,p*vec2(.86,.71));
   vec3 stroke=brush(p*vec2(.187,.263)+.074*(wide.gb-.5))*detail;
   float tone=sat(.5+1.25*(wide.r-.5)+.8*(paint.r-.5)+.55*stroke.x+.2*(grit.r-.5));
   vec3 grass=mix(vec3(.275,.318,.182),vec3(.545,.548,.262),tone);
   grass=mix(grass,vec3(.655,.605,.325),.55*smoothstep(.47,.78,wide.b+.55*stroke.y));
   grass=mix(grass,vec3(.335,.445,.262),.42*smoothstep(.55,.8,wide.g+.4*stroke.z));
   grass+=vec3(.075,.082,.02)*smoothstep(.75,.05,patchUV.y);
   base=dye(grass)*mix(1.,.80+.22*grit.r+.22*paint.b+.2*stroke.y,detail);
   float dens=sat(A.y+.42*(paint.b-.5)+.2*(grit.g-.5));
   grows=smoothstep(.02,.22,patchUV.y)*smoothstep(.62,.85,n.y)*(1.-.85*smoothstep(.10,.55,dens));
`
export function turf(u:Fields){
   u.plates??={value:fracture()}
   u.petals??={value:litter()}
   const m=material(u,lawn)
   m.fragmentShader='uniform sampler2D plates,petals;\n'+m.fragmentShader.replace('void main(){',closeupAlone+slabs+'\nvoid main(){')
   return m
}

// What grows where the sun never comes: the same strokes, in deeper and
// bluer moss, with loam showing between the cushions.
export function humus(u:Fields){
   const m=turf(u)
   const swap=(a:string,b:string)=>{if(!m.fragmentShader.includes(a))throw new Error('No such stroke: '+a);m.fragmentShader=m.fragmentShader.replace(a,b)}
   swap('mix(vec3(.275,.318,.182),vec3(.545,.548,.262),tone)','mix(vec3(.17,.235,.215),vec3(.43,.51,.335),tone)')
   swap('vec3(.655,.605,.325)','vec3(.565,.595,.385)')
   swap('vec3(.335,.445,.262)','vec3(.215,.395,.365)')
   swap('vec3 land=grass;','vec3 land=mix(grass,mix(vec3(.27,.215,.235),vec3(.47,.385,.36),paint.b),.75*smoothstep(.56,.72,wide.a*.2+paint.g*.55+.3*wide.r+.12*grit.g));')
   return m
}
/** The same, down there: low, and only on the cushions. */
export const humusGrowth=lawnGrowth.replace('mix(vec3(.275,.318,.182),vec3(.545,.548,.262),tone)','mix(vec3(.17,.235,.215),vec3(.43,.51,.335),tone)').replace('vec3(.655,.605,.325)','vec3(.565,.595,.385)').replace('vec3(.335,.445,.262)','vec3(.215,.395,.365)')
   +'grows*=1.-smoothstep(.52,.66,wide.a*.2+paint.g*.55+.3*wide.r+.12*grit.g);'

// Tall split blocks. uv runs across each face and down it, so the light can
// catch the chipped arrises the way a loaded brush would. Every block is a piece
// of rock of its own, cracked and layered like the rock of the other islands,
// and laid on from the side it shows, so nothing runs down it in streaks.
const bluff=(stone:string)=>/*glsl*/`
   vec3 px_=dFdx(P),py_=dFdy(P),way_=facing(n,px_,py_),own_=P+A.y*vec3(13.7,5.1,9.3);
   Faces f_=facesOf(own_,way_,px_,py_);
   vec4 warp_=lay(randomField,f_,.055,vec2(0.),6.),grain_=lay(randomField,f_,.43,vec2(0.)),paint=lay(randomField,f_,.13,vec2(.31));
   vec3 stroke=brush(f_.a*vec2(.214,.171)+.074*(warp_.gb-.5))*detail*smoothstep(.46,.20,f_.k);
   ${stone}
   // Worn arrises are paler, and the foot of a block sits in shadow.
   float arris=smoothstep(.80,.97,abs(patchUV.x)+.16*(grain_.g-.5))*smoothstep(.36,.62,paint.g+.2*grain_.r);
   rock+=vec3(.115,.10,.082)*arris;
   rock*=C;
   float moss=A.z*smoothstep(.36,.62,paint.g*.55+grain_.b*.2+.34*stroke.z+.32*(1.-patchUV.y)+.25*max(0.,n.y));
   rock=mix(rock,mix(vec3(.302,.352,.192),vec3(.60,.615,.29),sat(tone+.2*stroke.y)),moss);
   base=dye(rock)*mix(1.,.86+.16*grain_.r+.14*paint.b+.18*stroke.y,detail);
   ao=A.x*mix(.84,1.,warp_.g);
   n=normalize(n+tilt*(1.-.6*moss));
   closeup(n,base,ao,.9,px_,py_);
   rim=.2;rough=.95;
`
// Out in the open: warm where the morning finds it, lilac in between.
const isleRock=bluff(`Crag c=cragOf(own_,way_,px_,py_,warp_,grain_,stroke.x);float tone=mix(.56,c.tone,mix(.12,1.,cracked));vec3 tilt=c.tilt;
   vec3 rock=mix(vec3(.315,.265,.305),vec3(.725,.615,.505),tone);
   rock=mix(rock,vec3(.545,.505,.555),.50*smoothstep(.48,.70,warp_.g+.3*stroke.y));
   rock=mix(rock,vec3(.80,.60,.45),.32*smoothstep(.52,.72,warp_.b+.3*stroke.z));
   rock*=mix(1.,c.worn,cracked);tilt*=smoothstep(.40,.80,cracked);
   rock=mix(rock,vec3(.655,.665,.735)*mix(.80,1.16,tone),cool);`)
// Under the ground: great planes that lean this way and that, plum and umber,
// with a pale vein through them here and there.
const caveRock=bluff(`Flow c=flowOf(own_,way_,px_,py_,warp_,grain_);float tone=c.tone;vec3 tilt=c.tilt;
   vec3 rock=mix(vec3(.300,.250,.345),vec3(.735,.610,.545),tone);
   rock=mix(rock,vec3(.445,.500,.520),.45*smoothstep(.48,.70,warp_.g+.3*stroke.y));
   rock=mix(rock,vec3(.780,.560,.430),.34*smoothstep(.52,.72,warp_.b+.3*stroke.z));
   rock=mix(rock*mix(1.,c.worn,cracked),vec3(.86,.74,.66),c.vein*cracked);tilt*=smoothstep(.40,.80,cracked);`)
/** `cracked` is how old it looks: 1 is a cliff, about a third is stone that somebody has dressed. `cool` makes it pale
 *  and grey, for a path that has to show between warm walls. */
export function cliff(u:Fields,{cave=false,cracked=.8,cool=0}={}){
   u.plates??={value:fracture()}
   const m=material(u,`const float cracked=${cracked.toFixed(2)},cool=${cool.toFixed(2)};\n`+(cave?caveRock:isleRock))
   m.fragmentShader=m.fragmentShader.replace('void main(){',(cave?flowstone:crag)+closeup+'\nvoid main(){')
   return m
}
// Dressed stone, set by people long ago: pale, brushed in broad strokes, cool
// where it is worn, with moss on every ledge. The third mask says how much.
export function granite(u:Fields,first=''){
   return celPaint(u,first+`
      vec3 g=brush(P.xz*.42+P.y*vec2(.31,.57)),h=brush(vec2(P.x+P.z*.8,P.y)*1.15);
      base*=.80+.30*g.r+.18*h.g;
      base=mix(base,base*vec3(.80,.80,.92),smoothstep(.50,.78,h.b)*.55);
      base=mix(base,base*vec3(1.12,1.02,.88),smoothstep(.55,.80,g.b)*.5);
      base=mix(base,dye(vec3(.47,.50,.28)),sat(smoothstep(.30,.85,n.y+.7*(g.g-.5))+.35*smoothstep(.62,.80,g.g))*A.z);
      rim=.22;wrap=.16;spice=.2;`)
}
// Bark without the lake's green moss on every limb.
export function bark(u:Fields,side:T.Side=T.DoubleSide,first='',last=''){
   return material(u,first+timber.replace('base=mix(base,dye(vec3(.281,.325,.063)),moss*detail);','base=mix(base,dye(vec3(.42,.44,.19)),.5*moss*detail*sat(A.z));')+last,{},side)
}
