import {defaults} from './state'

// Journal time is active play in seconds. Menus, dialogue and practice
// suspend the adventure. Existing saves keep their position in the day.
export const secondsPerHour=30
export const clockFrom=(start:number)=>(seconds:number)=>(start+seconds/secondsPerHour)%24
export const hourAt=clockFrom(defaults.hour)
export function clockText(hour:number){
   const minutes=Math.floor(hour*60+1e-8)%1440
   return `${Math.floor(minutes/60)%12||12}:${String(minutes%60).padStart(2,'0')} ${minutes>=720?'pm':'am'}`
}
