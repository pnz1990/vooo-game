import {relief} from './mountain'

// The ground, measured once every half metre. Reading the mountain's own
// functions is exact and slow, so anything that only needs to know where
// it is steep looks here.
export const span={x:-82,n:168,w:148,d:288}
export const W=296,H=576,cell=span.w/W
export const plot=(i:number,j:number)=>[span.x+(i+.5)*cell,span.n-(j+.5)*cell] as const
let heights:Float32Array|undefined
export function survey(){
   if(!heights){
      heights=new Float32Array(W*H)
      for(let j=0;j<H;j++)for(let i=0;i<W;i++)heights[i+j*W]=relief(...plot(i,j))
   }
   return heights
}
