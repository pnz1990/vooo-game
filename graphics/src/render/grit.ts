// The skin of a thing, seen with the lens a stride away: pores of a brick, grains of a stone, fibres of a board. Paints
// have patterns a hand wide at the finest, and from near that is a blur. This is two finer ones that never fall into
// step, laid on in the paint's own metres `w`, so it runs with the thing and costs nothing where it cannot be seen.
//   float pit=grit(w,near(P,3.,13.)*detail);  base*=1.+.5*pit;  n=emboss(n,P,.010*pit+…);
// It is between -.5 and .5, and nothing beyond `near`. For fibres hand it a `w` that is squeezed along them.
// Every paint made by `material` knows it. Ground has `closeup`, which asks the world and not the thing.
export const grit=/*glsl*/`
float grit(vec2 w,float how){
   vec2 x=dFdx(w),y=dFdy(w);
   if(how<.01)return 0.;
   return how*(.60*textureGrad(randomField,w*1.83+.37,x*1.83,y*1.83).r+.40*textureGrad(randomField,w*4.7+.71,x*4.7,y*4.7).g-.5);
}
`
