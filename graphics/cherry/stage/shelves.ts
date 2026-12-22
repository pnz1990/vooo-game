import {V,mix,smooth} from '../../src/math'
import {brackets as below,polar,taproot} from './hollows'
import {brackets,core,fungus,off,seat} from './heartwood'

// Fungus that grows in shelves one can stand on. The picture and the feet go
// by the same line, from the lip all the way back to the wood.
export interface Growth{at:V;out:V;reach:number;w:number;seed:number}
// How far it reaches at an angle from straight out: round in front, and back
// to the wood behind.
export function lobed({w,reach,seed}:Pick<Growth,'w'|'reach'|'seed'>,a:number){
   const lobe=1+.045*Math.sin(a*5+seed)+.03*Math.sin(a*11+seed*2)
   return mix(w*lobe,Math.max(w,reach/Math.max(.35,-Math.cos(a))),smooth(1.7,3.05,Math.abs(a)))
}
export const rimOf=(g:Growth)=>(dx:number,dn:number)=>lobed(g,Math.atan2(dx*g.out.z+dn*g.out.x,dx*g.out.x-dn*g.out.z))
// On the taproot, in the trunk and out on its bark.
export const shelfHall:Growth[]=below.map(([deg,r,y,w],i)=>{const [x,n]=polar(deg,r),at=new V(x,y,-n);return {at,out:new V(x,0,-n).normalize(),reach:r-taproot(y)+.5,w:w*1.04,seed:i*1.7+.3}})
export const shelfTrunk:Growth[]=brackets.map(([deg,r,y,w],i)=>{const at=seat(deg,r,y);return {at,out:seat(0,0,y).sub(at).setY(0).normalize(),reach:core(deg,y)-r+.4,w:w*1.03,seed:i*1.9+.4}})
export const shelfBark:Growth=(()=>{const at=off(fungus);return {at,out:at.clone().sub(seat(0,0,at.y)).setY(0).normalize(),reach:fungus[3]+.5,w:fungus[2]*1.02,seed:2.2}})()
// A flake of loose bark is a little wider than its measure.
export const flaky=1.13
