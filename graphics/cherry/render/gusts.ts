import {windLines} from '../stage/canopy'
import type {Current} from '../../src/render/currents'

// The wind that carries a parasol, as currents of petals: pillars that climb
// out of a flower, and one long road round the shoulder of the crown. They
// sleep until somebody has woken them.
const near=new Set(['gulf','eastWell','lookoutWell'])
export const gusts:Current[]=windLines.map(({id,line,r})=>{
   if(id==='windRoad')return {id,line,wide:r*.80,petals:2400,strokes:16,ribbons:13,core:.42,turns:4,speed:.125,thick:.035,span:.10}
   const tall=line[8].y-line[0].y,main=near.has(id)
   return {id,line,wide:r*.74,petals:Math.round(tall*(main?13:5)),strokes:main?8:5,ribbons:main?6:3,core:.36,turns:tall/15,speed:6.6/tall,thick:.028,span:Math.min(.42,8/tall)}
})
