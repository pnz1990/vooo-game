import {clockFrom} from '../../src/day'
import type {SolarArc} from '../../src/render/lighting'

// The factory has its long side to the harbour in the north, and the sun goes
// by outside of it from morning to evening. So all day long there are beams
// in the hall, first slanting down towards the west, then towards the east.
export const dawnHour=9.4
export const skyArc:SolarArc={hour:dawnHour,azimuth:.78,height:.74,direction:-1,dawn:.05,gold:[.08,.56,-.2],nightGain:.42,key:'windows'}
export const hourAt=clockFrom(skyArc.hour)
