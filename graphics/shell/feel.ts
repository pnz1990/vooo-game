// What one feels in the hands: a short hum of the pad for the moments that have
// some weight. A pad without a motor stays quiet, and so does everybody else.
interface Motor{playEffect?(type:'dual-rumble',o:{duration:number;strongMagnitude:number;weakMagnitude:number}):Promise<unknown>}
const pulses:Record<string,[ms:number,strong:number,weak:number]>={
   hurt:[170,.8,.5],death:[300,1,.7],stomp:[60,.35,.6],guard:[55,.35,.5],block:[55,.35,.5],pebbleHit:[45,.2,.5],crumble:[120,.4,.3],
   bossLand:[150,.75,.3],bossHit:[130,.7,.6],bossDefeat:[420,1,1],explode:[180,.8,.5],thud:[80,.5,.2],gate:[220,.45,.25],
   itemGet:[120,.15,.45],chestOpen:[90,.2,.45],heart:[90,.15,.4],spring:[60,.2,.45],boing:[60,.2,.45],zoomGo:[110,.3,.4],ignite:[90,.15,.35],slash:[35,.1,.4]
}
let last=0
export function feel(kind:string,near:number,pad:Gamepad|undefined,now=performance.now()){
   const p=pulses[kind],k=Math.min(1,near*1.25)
   if(!p||!pad||k<.3||now-last<70)return
   const motor=(pad as unknown as {vibrationActuator?:Motor}).vibrationActuator
   if(!motor?.playEffect)return
   last=now
   motor.playEffect('dual-rumble',{duration:p[0],strongMagnitude:p[1]*k,weakMagnitude:p[2]*k})?.catch?.(()=>{})
}
