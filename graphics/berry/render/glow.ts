import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'

// Paint that lights up by itself, as strongly as its `heat` says.
export function lit(u:Fields,heat:{value:number},glsl='add=C*heat;rim=.17;spice=0.;'){
   const m=celPaint(u,glsl,{heat})
   m.fragmentShader='uniform float heat;\n'+m.fragmentShader
   return m
}
