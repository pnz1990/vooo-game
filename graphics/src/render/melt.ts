import {fracture} from '../art/rock'

// Everything thick and hot on the islands is painted by the same hand: four
// flat tones, laid along the current like gouache, and on them rafts of crust,
// with the glow showing between their plates. On the mountain it is lava, under
// the factory it is syrup. Only the colours differ, and how fast it runs.
export interface Melt{
   // What the surface looks like: from the coolest tone to the hottest, the
   // crust in its two shades, and what shines at the edge of a plate.
   tones:readonly [string,string,string,string]
   crust:readonly [string,string]
   ember:string
   // Where one is on it: whether it falls, whether it is open and wide, how
   // deep it is at the shore (0 to 1), and metres along and across the flow.
   falls?:string;wide?:string;depth?:string;along?:string
   // How fast it is, against lava.
   pace?:number
   // For whoever has something of his own to say about it.
   edge?:string;pour?:string;more?:string;last?:string
   beat?:string
}
export const melt=(o:Melt)=>{
   const {tones,crust,ember,falls='A.x<.5?1.:0.',wide='A.z',depth='A.y',along='patchUV',pace=1,edge='',pour='',more='',last='',beat='beat'}=o,s=(v:number)=>(v*pace).toFixed(5)
   return /*glsl*/`
   float fall=${falls},sea=fall>.5?0.:${wide},shoal=${depth};
   vec2 lane=${along};
   float away=distance(P.xz,cameraPosition.xz);
   vec2 q=mix(lane*vec2(.075,.155),P.xz*.021,sea)-vec2(t*mix(${s(.0165)},${s(.0012)},sea),0.);
   vec4 a=texture(randomField,q*.5+vec2(0.,t*${s(.0013)}));
   vec2 w=q+(a.gb-.5)*.46;
   vec4 b=texture(randomField,w*1.3-vec2(t*${s(.009)},0.));
   vec4 c=texture(randomField,w*3.7-vec2(t*${s(.019)},0.));
   float heat=.5+1.55*(b.r-.5)+.52*(c.g-.5)+.55*(a.r-.5)+.42*(1.-smoothstep(.02,.5,shoal))*(.5+c.b)*(1.-sea);
   vec4 crust=texture(plates,mix(lane*.047-vec2(t*${s(.0052)},0.),P.xz*.0052,sea)+(a.gb-.5)*.085);
   float raft=smoothstep(.475,.53,a.r*.46+b.g*.27+crust.b*.3+.075*sea-.2*(1.-smoothstep(.1,.45,shoal))*(1.-sea));
   float slab=smoothstep(.055,.15,crust.r+.05*(c.r-.5))*raft;
   float cooled=smoothstep(.15,.46,crust.r);
   if(fall>.5){
      vec2 s=vec2(lane.x*.62,lane.y*.062-t*${s(.17)});
      a=texture(randomField,s*vec2(.6,.5));
      b=texture(randomField,vec2(lane.x*1.3+(a.g-.5)*.34,lane.y*.105-t*${s(.33)}));
      c=texture(randomField,vec2(lane.x*3.3+(b.b-.5)*.2,lane.y*.21-t*${s(.61)}));
      float rim=abs(lane.x)+(b.g-.5)*.42+(c.r-.5)*.2;
      ${edge}
      heat=.66+1.05*(b.r-.5)+.72*(c.g-.5)-.62*smoothstep(.36,.95,rim)+.3*exp(-lane.y*.7)+.22*smoothstep(1.6,0.,P.y-A.z);
      slab=smoothstep(.71,.77,c.b)*.8*smoothstep(1.,3.,lane.y);cooled=.4;
   }
   heat+=.12*${beat};
   float soft=.022+.0011*min(away,60.);
   vec3 hot=${tones[0]};
   hot=mix(hot,${tones[1]},smoothstep(.31-soft,.31+soft,heat));
   hot=mix(hot,${tones[2]},smoothstep(.485-soft,.485+soft,heat));
   hot=mix(hot,${tones[3]},smoothstep(.69-soft,.69+soft,heat));
   hot*=.93+.14*c.r;
   if(fall>.5){
      ${pour}
   }${more}
   vec3 dark=mix(${crust[0]},${crust[1]},c.r*.7+.3*crust.a);
   dark+=${ember}*(1.-cooled)*.72;
   hot=mix(hot,dark,slab*mix(.97,.93,sea));
   ${last}
`}
export const plates=()=>fracture()
