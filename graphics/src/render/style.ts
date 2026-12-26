import type {LightStudy} from '../state'

// Common art direction. Leave time of day, focus and local lights to
// the scene. The graphics lab keeps its own experimental settings.
export const islandLook={
   glow:1,wind:.2,scale:.77,exposure:0,haze:1,cloud:1,
   grade:1,indirect:1,ambientOcclusion:1,shadow:1,detail:1,aa:1
} as const satisfies Partial<LightStudy>

export function renderScale(quality:number,auto:number){
   return [auto,islandLook.scale,.67,.5][quality]??islandLook.scale
}
