import {clockFrom} from '../../src/day'
import type {SolarArc} from '../../src/render/lighting'

// On these isles the sun comes up to the right of the great tree, crosses
// behind its crown at noon and goes down over the western isles. The same
// clock as everywhere else, but the light is met face on all morning.
export const dawnHour=9
export const skyArc:SolarArc={hour:dawnHour,azimuth:.83,height:.71,direction:-1,dawn:.045,gold:[.1,.6,-.2],nightGain:.5,key:'side'}
export const hourAt=clockFrom(skyArc.hour)
