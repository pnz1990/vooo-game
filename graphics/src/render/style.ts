import type {LightStudy} from '../state'

// Common art direction. Leave time of day, focus and local lights to
// the scene. The graphics lab keeps its own experimental settings.
export const islandLook={
   glow:1,wind:.2,scale:.75,exposure:0,haze:1,cloud:1,
   grade:1,indirect:1,ambientOcclusion:1,shadow:1,detail:1
} as const satisfies Partial<LightStudy>

/** Native resolution is reserved for explicit QA captures. */
export const gameScale=(params:URLSearchParams)=>params.has('qa')&&params.has('native')?1:islandLook.scale
