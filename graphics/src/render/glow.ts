import * as T from 'three'
import {celPaint} from '../cast/paint'
import {globals,type Fields} from './field'

// Paint that lights up by itself, as strongly as its `heat` says.
export function lit(u:Fields,heat:{value:number},glsl='add=C*heat;rim=.17;spice=0.;'){
   const m=celPaint(u,glsl,{heat})
   m.fragmentShader='uniform float heat;\n'+m.fragmentShader
   return m
}

/** The light that hangs over a place with many lamps, seen from far away. It is gone before one gets there. */
export function halo(u:Fields,{size,ink,power=.5,from=30}:{size:number;ink:number;power?:number;from?:number}){
   const quad=new T.PlaneGeometry(2,2),m=new T.Mesh(quad,new T.ShaderMaterial({uniforms:{...u,ink_:{value:new T.Color(ink)}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
      varying vec2 q;varying float on;
      void main(){vec4 at=viewMatrix*vec4(modelMatrix[3].xyz,1.);on=smoothstep(${from.toFixed(1)},${(from*3).toFixed(1)},-at.z);at.xy+=position.xy*${size.toFixed(1)};q=position.xy;gl_Position=projectionMatrix*at;}`,
      fragmentShader:globals+`
      uniform vec3 ink_;varying vec2 q;varying float on;
      void main(){float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(ink_*${power.toFixed(3)}*on*(1.-.45*day)*(exp(-r*5.)*(1.-r))*(.94+.06*sin(t*1.7)),1.);}`}))
   m.name='Light over a place';m.renderOrder=19;m.userData.noShade=m.userData.noMirror=m.userData.noClip=true
   return m
}
