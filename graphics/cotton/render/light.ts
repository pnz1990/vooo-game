import type {SolarArc} from '../../src/render/lighting'
import {clockFrom} from '../../src/day'
import type {Palette} from '../../src/render/mood'

// The day only comes in through the hole in the sky, so it stands high and is soft, and most of the light is what the walls
// and the floss hand on: rose from below, lilac from above. By night the crystals and the buds keep it.
export const hourAt=clockFrom(10.4)
export const arc:SolarArc={hour:10.4,azimuth:.34,height:.90,direction:1,dawn:.05,gold:[.16,.46,-.20],nightGain:.62,key:'roof'}
export const palette:Palette={
   day:{key:[2.05,1.60,1.16],sky:[.255,.205,.345],ground:[.120,.078,.105],near:[.95,.68,.72],far:[.60,.42,.68],zenith:[.46,.42,.72],glow:[.10,.07,.06]},
   gold:{key:[1.85,1.08,.60],sky:[.300,.215,.385],ground:[.140,.084,.100],near:[.84,.54,.50],far:[.46,.31,.52],zenith:[.38,.28,.54],glow:[.34,.17,.10]},
   night:{key:[.46,.50,.95],sky:[.130,.108,.245],ground:[.055,.042,.090],near:[.34,.27,.50],far:[.25,.19,.40],zenith:[.10,.08,.24],glow:[.02,.02,.05]},
   air:[.0007,.0006,.0036,.24]
}
