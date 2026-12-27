import type * as T from 'three'
import type {Painter} from '../gpu/painter'
import {colourTarget} from './film'

// Has every paint made and every shape handed over while the title is up. The first strawberry or geyser to come into
// view would otherwise hold the picture until its program is there. While nobody plays it is done as fast as it goes.
// Once he is on his way, only a little of it at a time.
export async function warmUp({renderer,scene}:{renderer:Painter;scene:T.Scene},idle:()=>boolean,roots:readonly T.Object3D[]=scene.children){
   // What the card makes, it makes for one kind of picture: for the one an island is painted in.
   const small=colourTarget(16,9,true),list:T.Mesh[]=[]
   for(const r of roots)r.traverse(o=>{if((o as T.Mesh).isMesh)list.push(o as T.Mesh)})
   await renderer.prepare(list,small,()=>idle()?40:2)
   small.dispose()
}
