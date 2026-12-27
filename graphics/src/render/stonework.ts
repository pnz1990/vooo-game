import type {Fields} from './field'
import {material} from './surface'

// The paint of whatever a Mason lays (src/environment/masonry.ts). Every block tells it by A.y how far a point is
// from the nearest edge of its face: .4 in the middle, 0 at the edge. Above .5 the stone is carved, and patchUV
// runs along the band. So the edges are pale where they have been knocked, moss comes in from the joints, and
// where feet go the stone shows. Below nought A.z says that patchUV goes round a column. Coordinates are those of the world: no two blocks have the same picture on them.
const running=/*glsl*/`
 float slot(vec2 p,vec2 a,vec2 b){vec2 d=abs(p-.5*(a+b))-.5*(b-a);return max(d.x,d.y);}
 // One turn of a running key, eight wide and seven high. Below nought it is cut into the stone.
 float runningKey(vec2 q){
   q.x=mod(q.x,8.);
   float d=min(min(slot(q,vec2(-1.,-1.),vec2(9.,1.)),slot(q,vec2(0.),vec2(1.,7.))),slot(q,vec2(0.,6.),vec2(7.,8.)));
   d=min(d,min(slot(q,vec2(6.,2.),vec2(7.)),slot(q,vec2(2.),vec2(7.,3.))));
   d=min(d,min(slot(q,vec2(2.),vec2(3.,5.)),slot(q,vec2(2.,4.),vec2(5.))));
   return min(d,slot(q,vec2(8.,0.),vec2(9.,7.)));
 }
`
export interface Stonework{
   /** How much feet have kept the moss off: 0 for a ledge, 1 for a floor on which it only sits in the joints. */
   worn?:number
   /** How much moss there is at all. */
   moss?:number
}
const paint=({worn=0,moss=1}:Stonework)=>/*glsl*/`
   vec3 w=abs(n);
   vec2 face_=w.y>.72?P.xz:A.z<0.?patchUV:w.x>w.z?vec2(P.z,P.y):vec2(P.x,P.y);
   vec4 a=texture(randomField,face_*.11+A.z),g=texture(randomField,face_*.74),h=texture(randomField,face_*vec2(.40,.06)+.4),f=texture(randomField,face_*2.6+.37);
   vec3 stroke=brush(face_*.23)*detail;
   float carved=step(.5,A.y),inner=sat(A.y*2.5)*(1.-carved);
   // Laid on in two hues, one of the shade and one of the sun.
   base*=mix(vec3(.92,.955,1.07),vec3(1.10,1.02,.89),smoothstep(.34,.66,a.b+.40*(g.r-.5)+.30*stroke.y));
   base*=.72+.50*a.r+.30*(g.g-.5)+.36*stroke.x+.20*(f.r-.5)*detail;
   base*=1.-.32*smoothstep(.55,.70,g.r*.6+a.b*.45)-.16*smoothstep(.60,.72,f.g*.7+g.b*.3)*detail;
   if(carved>.5){
      vec2 q=vec2(patchUV.x*8.,clamp(patchUV.y,.001,.999)*7.);
      float soft_=.10+.75*(fwidth(q.x)+fwidth(q.y)),key_=smoothstep(soft_,-soft_,runningKey(q)),over=smoothstep(soft_,-soft_,runningKey(q+vec2(.06,.30)));
      // Weather has taken the edges off, here more and there less. Light falls in from above.
      float left_=mix(.26,1.,smoothstep(.62,.40,a.g*.55+g.b*.45))*mix(.45,1.,detail);
      base*=1.-left_*key_*(.40+.26*(1.-over));
      base*=1.+left_*(1.-key_)*over*.34;
   }
   float knocked=smoothstep(.17,.0,inner)*(1.-carved)*smoothstep(.40,.60,g.b*.55+f.b*.45);
   base*=1.+.34*knocked*detail;
   float trodden=inner*smoothstep(.40,.58,.36*a.r+.64*nearer(randomField,face_*.47+.21,1.6).g+.18*stroke.z);
   float pit=grit(face_,near(P,3.,14.)*detail);
   base*=1.+.60*pit;
   float grow=n.y*.72+.30*pit+a.g*.42+.20*(g.r-.5)+.05*(f.r-.5)-.04-${worn.toFixed(2)}*(.40-.62*(1.-A.x))-${(.62*(1-.5*worn)).toFixed(3)}*trodden*sat(n.y)-${(.45*(1-moss)).toFixed(3)};
   float tight=.10*near(P,4.,15.)*detail,ledge=smoothstep(.40+tight,.72-tight,grow);
   float hang=smoothstep(.55,.72,h.r+.20*A.x)*(1.-smoothstep(.3,.8,n.y))*${moss.toFixed(2)};
   float tone=sat(.40+1.25*(g.r-.5)+.95*(a.g-.5)+.55*(f.g-.5)+.55*stroke.y+.10*n.y+.9*pit);
   vec3 green_=mix(mix(dye(vec3(.130,.195,.125)),dye(vec3(.330,.405,.170)),smoothstep(.0,.55,tone)),dye(vec3(.560,.590,.255)),smoothstep(.50,1.,tone));
   float cushion=sat(ledge*.96+hang*.42)*detail;
   // It has a thickness: a dark line where it ends.
   base*=1.-.30*smoothstep(.02,.30,ledge)*smoothstep(.75,.30,ledge)*detail;
   base=mix(base,green_,cushion);
   n=normalize(n+(g.rgb-.5)*mix(.34,.62,cushion)*detail+(f.gbr-.5)*mix(.16,.40,cushion)*detail+(a.gbr-.5)*.20*detail);
   n=emboss(n,P,((.026*cushion+.012*g.r)*near(P,8.,28.)+(.011+.012*cushion)*pit)*detail);
   ao=A.x*mix(1.,.80+.40*g.r,cushion);rim=.16;rough=.95;
`
export function stonework(u:Fields,style:Stonework={}){
   const m=material(u,paint(style))
   m.fragmentShader=m.fragmentShader.replace('void main(){',running+'\nvoid main(){')
   return m
}
