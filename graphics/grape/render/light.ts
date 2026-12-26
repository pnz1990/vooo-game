import type {SolarArc} from '../../src/render/lighting'
import {clockFrom} from '../../src/day'
import type {Den,Palette} from '../../src/render/mood'

// It is always a little later here than one thinks. One comes in the last gold
// of the afternoon, then everything goes violet, and by night the lake shines.
// Nearly all of it lies in the shade of the crowns, so by night it is the sky, not the moon, that shows him the way.
export const hourAt=clockFrom(15.6)
export const arc:SolarArc={hour:15.6,azimuth:-.42,height:.62,direction:1,dawn:.05,gold:[.24,.62,-.20],nightGain:.62,key:'rim'}
export const palette:Palette={
   day:{key:[1.34,1.18,.92],sky:[.50,.52,.72],ground:[.16,.17,.12],near:[.99,.90,.80],far:[.66,.62,.84],zenith:[.42,.46,.80],glow:[.16,.11,.05]},
   gold:{key:[2.02,1.18,.50],sky:[.47,.37,.66],ground:[.19,.13,.12],near:[1.08,.74,.50],far:[.56,.42,.68],zenith:[.35,.27,.57],glow:[.46,.23,.07]},
   night:{key:[.27,.32,.66],sky:[.205,.195,.470],ground:[.070,.085,.180],near:[.29,.28,.55],far:[.205,.185,.42],zenith:[.08,.075,.23],glow:[.014,.019,.05]},
   air:[.0016,.0046,.0044,.10]
}
// Inside the hill: plum-coloured dusk, and whatever the fires give to it.
export const den:Den={day:.10,air:[.0105,0,.006,.12],tone:{key:[.05,.045,.09],sky:[.150,.104,.205],ground:[.075,.042,.060],near:[.150,.085,.150],far:[.105,.062,.130],zenith:[.07,.05,.12],glow:[0,0,0]}}
