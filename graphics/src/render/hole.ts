// A hole in the ground, without one: a flat disc lies where its mouth is, and every point of it shows what the eye
// would meet inside of a round shaft of rock. For `celPaint(u,hole(...),{heart,on})`, where `heart` is the middle of the
// shaft seen from above and `on` how much of the fire below it lights the walls. The disc may be larger than the shaft.
export const hole=(radius:number,{low='.30,.21,.20',high='.62,.45,.37',fire='1.5,.33,.04'}={})=>/*glsl*/`
   vec3 eye_=normalize(P-cameraPosition);vec2 from_=P.xz-heart,go_=eye_.xz;from_*=min(1.,${radius.toFixed(3)}/max(length(from_),1e-4));
   float a_=max(dot(go_,go_),1e-5),b_=dot(from_,go_),c_=dot(from_,from_)-${(radius*radius).toFixed(4)};
   float run_=(-b_+sqrt(max(0.,b_*b_-a_*c_)))/a_,deep_=run_*max(0.,-eye_.y);vec2 wall_=(from_+go_*run_)/${radius.toFixed(3)};
   vec4 grain_=texture(randomField,vec2(.31*wall_.x+.23*wall_.y,.17*deep_+.11*wall_.y));
   base=mix(vec3(${low}),vec3(${high}),sat(grain_.r*.8+.35*smoothstep(.3,.5,fract(deep_*1.9+1.1*grain_.g))))*.86*exp(-1.25*deep_);
   n=normalize(vec3(-wall_.x,.55,-wall_.y));ao=exp(-.9*deep_);rim=0.;
   add=vec3(${fire})*on*smoothstep(.1,1.7,deep_)*(.8+.2*sin(t*6.));
`
