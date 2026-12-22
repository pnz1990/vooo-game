import {secondsPerHour} from '../../berry/game/day'
import {dawnHour} from '../render/petal'
// One island hour takes thirty seconds of play, as on the other islands.
// Up here the story starts in the morning.
export const hourAt=(seconds:number)=>(dawnHour+seconds/secondsPerHour)%24
