import type {Run} from './run'

// Pitt's three dances start at safe landings. The two optional cloud jumps,
// the drum and the flight up through the parasol are still the player's.
export const dances=[
   {seed:'star1',lamp:'pondLight',name:'Pond'},
   {seed:'star2',lamp:'eastLight',name:'East bough'},
   {seed:'star3',lamp:'court',name:'Court'}
]
export function encore(r:Run){
   const {journal:j,hero:{p},book}=r
   const cloud=!j.inventory.has('star1'),drum=!j.inventory.has('star2'),roof=!j.inventory.has('star3')
   const at=(id:string,hint:string)=>({at:book.get(id).at,hint})
   if(roof&&r.trail.court.here)return r.trail.court.beyond()
   if(cloud&&p.distanceTo(book.get('pondLight').at)<32){
      const puff=book.slabs.find(s=>s.id==='puff1')!
      if(p.distanceTo(puff.home)<2.6||p.y>41.5)return {at:book.items.find(o=>o.id==='star1')!.at,hint:'Double jump to the high cloud'}
      return {at:puff.home,hint:'Jump from the cloud bridge to the little puff'}
   }
   if(drum&&j.flags.has('barrow')&&p.distanceTo(book.get('barrowChest').at)<80)return at('barrowChest','Glide to the open barrow on the orchard floor')
   if(drum&&p.distanceTo(book.get('timekeeper').at)<23)return at('timekeeper','Beat the drum on the eastern bough')
   if(roof)return at('court','Map · Ride to the court for the roof seed')
   if(drum)return at('eastLight','Map · Ride to the east bough for the drum')
   if(cloud)return at('pondLight','Map · Ride to the pond for the cloud seed')
   return at('court','Explore Cherry Sky')
}
