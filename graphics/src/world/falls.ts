import {Waterfall} from '../environment/waterfall'

// The stream has to curve between the two rock spurs. The foam reaches
// just beyond the shelf at the foot of the cliff.
export const silverThreads=new Waterfall({
   name:'Silver Threads',sill:[50.69,21.28,-116.32],width:8.92,launch:[-4.55,4.23],
   upstream:[-2.91,4.98],inletSeconds:6.16,skew:.11
})
export const berryLake={runout:{...silverThreads.runout,x:41.23,z:-107.47,halfWidth:4.9,skew:.108}}
