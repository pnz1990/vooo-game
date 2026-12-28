import type {SolarArc} from '../../src/render/lighting'
import {clockFrom} from '../../src/day'
import type {Den,Palette} from '../../src/render/mood'

export const hourAt=clockFrom(9.6)
export const arc:SolarArc={hour:9.6,azimuth:-.5,height:.66,direction:1,dawn:.05,gold:[.20,.52,-.20],nightGain:.62,key:'rim'}
export const palette:Palette={
   day:{key:[1.42,1.28,1.08],sky:[.66,.76,.90],ground:[.20,.19,.17],near:[1.0,.94,.86],far:[.64,.76,.92],zenith:[.34,.52,.82],glow:[.12,.09,.05]},
   gold:{key:[1.98,1.16,.56],sky:[.62,.60,.74],ground:[.22,.16,.13],near:[1.08,.74,.52],far:[.58,.50,.74],zenith:[.34,.34,.62],glow:[.42,.22,.08]},
   night:{key:[.28,.34,.66],sky:[.17,.19,.40],ground:[.06,.07,.14],near:[.26,.29,.52],far:[.16,.19,.38],zenith:[.06,.08,.22],glow:[.014,.019,.05]},
   air:[.0010,.0022,.0020,.10]
}
/** Where it is dark. */
export const den:Den={day:.04,air:[.010,0,.004,.12],tone:{key:[.02,.02,.04],sky:[.050,.052,.082],ground:[.026,.022,.030],near:[.040,.042,.070],far:[.028,.030,.054],zenith:[.02,.02,.05],glow:[0,0,0]}}
