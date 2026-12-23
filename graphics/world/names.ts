import type {Island} from '../berry/game/journal'
// What a lantern is called on the card of its island.
export const lampName:Record<Island,Record<string,string>>={
   berry:{light1:'First lantern',light2:'Second lantern',light3:'Third lantern',light4:'Fourth lantern',light5:'Fifth lantern',light6:'Sixth lantern',light7:'Seventh lantern',keeper:'Jan’s little sprouts'},
   volcano:{isletLight:'The Hanging Gardens',footLight:'Foot of the mountain',light1:'First lantern',organLight:'The organ pipes',light2:'Second lantern',light3:'Third lantern',light4:'Fourth lantern',light5:'Fifth lantern',drum:'The mountain’s drum'},
   cherry:{lampLight:'Lamp isle',millLight:'The mill',pondLight:'The pond',light1:'Orchard Gate',farLight:'The far ledge',beachLight:'The beach',light2:'The great flower',trunkLight:'Foot of the trunk',westLight:'West window',light3:'Dancers’ Deck',
      perchLight:'End of the bough',eastLight:'Eastern bough',light4:'The crown',stepsLight:'First terrace',bellLight:'The bell house',light5:'The Song Gate',court:'The dancing floor'},
   banana:{craneLight:'The crane yard',beltLight:'The first tower',light1:'The landing'}
}
