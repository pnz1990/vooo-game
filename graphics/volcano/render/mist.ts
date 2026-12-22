import * as T from 'three'
import {rng,V} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {globals,type Fields} from '../../src/render/field'

// Banks of vapour along the cold edges. Each bank is a loose stack of
// lobes, not a screen-space veil. The canyon cuts into them, and the wind
// pushes their tops away from the fire. Keep the camera's near field clear.
export function fumaroles(u:Fields){
   const b=new Draft(),r=rng(552661),p=new V(),c=new T.Color()
   function bank(x:number,n:number,y:number,reach:number,size:number,count:number,bright=.8){
      for(let i=0;i<count;i++){
         const k=b.count,a=i*2.39996,d=r()**.66*reach
         p.set(x+d*Math.sin(a),y+r(-.21,.21)*size,-n+d*Math.cos(a))
         c.setRGB(r(.72,1.23),r(),bright*r(.62,1))
         const radius=size*r(.64,1.14),tall=r(.38,.96),seed=r()
         for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])b.point(p,c,x,y,radius,tall,seed)
         b.quad(k,k+1,k+2,k+3)
      }
   }
   bank(-50,-79,9.16,3.4,4.6,11)
   bank(-42,-81,3.45,2.4,3.3,7)
   bank(-44,-96,8.45,4.5,4.81,9)
   bank(-34,-85,4.29,4.7,3.6,8)
   bank(-51,-64,11.57,4.1,3.91,12)
   bank(-31,-60,11.86,2.1,2.31,7)
   bank(-30,-72,11.26,3.1,2.98,8)
   bank(-16,-46,7.12,6.59,7.2,12)
   bank(-8,-30,1.35,3.84,4.2,7)
   bank(-48,-38,6.3,6.1,6.3,10)
   bank(-58,-33,4.59,5,4.74,5)
   bank(-77,-18,6.94,6,6.13,9)
   bank(22,-22,6,7,6.23,6)
   for(let i=0;i<17;i++)bank(-168+i*19.5,r(6,47),r(7,12),14.72,r(8.9,14.9),7,.47)
   const mat=new T.ShaderMaterial({uniforms:u,vertexColors:true,transparent:true,depthWrite:false,
      vertexShader:`
      uniform float t,wind;
      attribute vec3 mask;
      varying vec2 q;varying vec3 seed;varying float life,fade;
      void main(){
         q=uv;seed=color;
         life=fract(.076*t*color.x+mask.z);
         float size=mask.x;
         vec3 p=position+vec3((.48+wind)*life*life,1.26*life,-.281*life)*size;
         vec4 eye=viewMatrix*vec4(p,1.);
         float near=smoothstep(max(3.,size*.74),max(6.,size*1.65),-eye.z);
         float d=near*(1.-smoothstep(84.,177.,-eye.z));
         float r=size*(.742+.589*life)*d;
         eye.xy+=q*vec2(1.34,mask.y)*r;
         fade=d*smoothstep(0.,.31,life)*(1.-smoothstep(.46,1.,life))*color.b;
         gl_Position=projectionMatrix*eye;
      }`,fragmentShader:globals+`
      varying vec2 q;varying vec3 seed;varying float life,fade;
      void main(){
         vec2 v=q*.127+seed.xy;
         vec4 a=texture(randomField,v*.712+vec2(-.014*life,-.104*life));
         vec4 b=texture(randomField,v*1.72+.074*a.bg-vec2(0.,life*.102));
         vec4 c=texture(randomField,v*4.41+.032*b.rg);
         vec2 edge=q+.45*(a.bg-.5)+.216*(b.gr-.5);
         float d=1.3*dot(edge,edge)+.266*(c.g-.5)+.142*(b.r-.5);
         float soft=1.-smoothstep(.143,1.17,d);
         float body=1.-smoothstep(.5,.66,d);
         float top=sat(.426+.4*q.y+.41*b.g+.36*a.b-.27*life+.09*c.r);
         vec3 cool=mix(vec3(.058,.051,.13),vec3(.48,.51,.65),day);
         vec3 warm=mix(vec3(.71,.17,.066),vec3(1.48,.75,.349),day);
         vec3 light=mix(cool,warm,sat(.94-.71*life-.38*q.y+.4*gold+.3*(a.r-.5)));
         gl_FragColor=vec4(light*(.75+.35*top),fade*(.501*soft+.135*body));
      }`})
   const m=b.mesh(mat,'Vapour over the falls')
   m.userData.noShade=m.userData.noClip=true
   m.renderOrder=21
   m.geometry.computeBoundingSphere()
   m.geometry.boundingSphere!.radius+=27
   return m
}
