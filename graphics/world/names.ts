import type {Island} from '../src/gameplay/journal'
// What a lantern is called on the card of its island.
export const lampName:Record<Island,Record<string,string>>={
   berry:{light1:'First lantern',light2:'Second lantern',light3:'Third lantern',light4:'Fourth lantern',light5:'Fifth lantern',light6:'Sixth lantern',light7:'Seventh lantern',keeper:'Jan’s little sprouts'},
   volcano:{isletLight:'The Hanging Gardens',footLight:'Foot of the mountain',light1:'First lantern',organLight:'The organ pipes',light2:'Second lantern',light3:'Third lantern',light4:'Fourth lantern',light5:'Fifth lantern',drum:'The mountain’s drum'},
   cherry:{lampLight:'Lamp isle',millLight:'The mill',pondLight:'The pond',light1:'Orchard Gate',farLight:'The far ledge',beachLight:'The beach',light2:'The great flower',trunkLight:'Foot of the trunk',westLight:'West window',light3:'Dancers’ Deck',
      perchLight:'End of the bough',eastLight:'Eastern bough',light4:'The crown',stepsLight:'First terrace',bellLight:'The bell house',light5:'The Song Gate',court:'The dancing floor'},
   banana:{craneLight:'The crane yard',beltLight:'The first tower',light1:'The landing',pressLight:'The stamping line',eastLight:'The walk in the east',boilerLight:'Between the boilers',walkLight:'Under the roof',light2:'The Underworks',bankLight:'The syrup lake',gantryLight:'Under the vault',light3:'The far shore',mailLight:'The reception',westLight:'The hanging presents',ringLight:'The sorting ring',streetLight:'The stamping street',crownLight:'The end of the trays',light4:'The clock chamber',campLight:'The roofers’ camp',hubLight:'The big banana',tankLight:'The water tank',whistleLight:'The great whistle',light5:'The big gate',depotLight:'The Shipping Hall'},
   grape:{hubLight:'The landing',fallsLight:'Lantern Falls',villageLight:'The village',headLight:'The Nodding Rock',groveLight:'Under the treetops',templeLight:'The top of the hill',courtLight:'The Turning Court',vineLight:'The terraces',drum:'The Vine Drum'},
   cotton:{hubLight:'The landing',hillLight:'The Rolling Hill',backLight:'Behind the hill',stepsLight:'The Singing Steps',nodLight:'Nod',meadowLight:'The meadow',coilLight:'The Coil',lake:'The lake'},
   mallow:{},
   bay:{},
   deep:{},
   castle:{}
}
