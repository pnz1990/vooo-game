import {islandLook} from '../../src/render/style'
import {defaults} from '../../src/state'

// Journal time is active play in seconds. Menus, dialogue and practice
// suspend the adventure. Existing saves keep their position in the day.
export const secondsPerHour=30
export {islandLook}
export const hourAt=(seconds:number)=>(defaults.hour+seconds/secondsPerHour)%24
export function clockText(hour:number){
   const minutes=Math.floor(hour*60+1e-8)%1440
   return `${Math.floor(minutes/60)%12||12}:${String(minutes%60).padStart(2,'0')} ${minutes>=720?'pm':'am'}`
}
export function renderScale(quality:number,auto:number){
   return [auto,islandLook.scale,1,.75][quality]??islandLook.scale
}
