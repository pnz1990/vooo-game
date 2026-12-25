import * as T from 'three'
import {Draft} from '../art/mesh'
import {V,TAU,mix} from '../math'

/** What feet and lens feel under a floor of boards or stones: one plate, never
 * drawn. Between two boards there is a crack, and nobody is to fall into it. */
export const unseen=()=>new T.MeshBasicMaterial({visible:false,side:T.DoubleSide})
/** A ring, or a part of one, round the origin. Its top is at `y`. */
export function plate(inner:number,outer:number,{deep=.14,y=0,arc=[0,TAU]}:{deep?:number;y?:number;arc?:readonly [from:number,to:number]}={}){
   const b=new Draft(),none=new T.Color(1,1,1),cols=Math.max(6,Math.ceil((arc[1]-arc[0])*outer/.45)),cut=[[inner,y],[outer,y],[outer,y-deep],[inner,y-deep],[inner,y]] as const
   for(let i=0;i<=cols;i++){const a=mix(arc[0],arc[1],i/cols);for(const [r,h] of cut)b.point(new V(Math.cos(a)*r,h,-Math.sin(a)*r),none)}
   b.join(0,cut.length-1,cols)
   if(arc[1]-arc[0]<TAU-.01)for(const first of [0,cols*cut.length])b.quad(first,first+1,first+2,first+3)
   const m=b.mesh(unseen(),'Plate');m.castShadow=m.receiveShadow=false
   return m
}
