import * as T from 'three'
import {Floor} from '../volcano/game/floor'
import {Journal} from '../volcano/game/journal'
import {Directory} from '../volcano/game/places'
import {Run} from '../volcano/game/run'
import {earth} from '../src/world/land'
import {Solids} from '../src/world/solids'
import {lights} from '../src/render/field'
import {Works} from '../volcano/render/works'
import type {Forge} from '../volcano/render/forge'

// The same rock the player collides with: terrain walls, vaults, crags,
// columns and props, all in the real triangle search.
export const book=new Directory(),solids=new Solids(new T.Group())
const studio={u:lights(),solids,terraces:earth(new T.MeshBasicMaterial()),scene:new T.Scene(),ash:{beat:{value:0}},
   room:{hero:{node:new T.Group()}},visibility:{register(){},subdivide(){},cut(){}},shades:{register(){}}} as unknown as Forge
export const works=new Works(studio,new Run(new Floor(book,solids),new Journal(),5))
export const fresh=(checkpoint?:string,completed=0,flags:string[]=[],limit=5)=>{
   const j=new Journal()
   if(checkpoint)j.checkpoint=checkpoint
   j.completed=completed;flags.forEach(f=>j.flags.add(f))
   const run=new Run(new Floor(new Directory(),solids),j,limit)
   run.enemies.length=0
   return run
}
