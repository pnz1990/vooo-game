import {secondsPerHour} from '../../berry/game/day'
import {dawnHour} from '../render/ochre'
// One island hour takes thirty seconds of play, as on the other islands. The
// shift begins in the morning.
export const hourAt=(seconds:number)=>(dawnHour+seconds/secondsPerHour)%24
