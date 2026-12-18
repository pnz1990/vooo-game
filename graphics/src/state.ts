export interface LightStudy {
  hour:number
  wind:number
  haze:number
  cloud:number
  exposure:number
  glow:number
  indirect:number
  ambientOcclusion:number
  shadow:number
  atmosphere:number
  transmission:number
  detail:number
  spectral:number
  waves:number
  reflection:number
  refraction:number
  turbidity:number
  sunlight:number
  crest:number
  wetness:number
  grade:number
  focus:number
  aa:number
  scale:number
}
export const defaults:LightStudy={
  hour:17.64,wind:.52,haze:1,cloud:1,exposure:0,glow:.5,indirect:1,ambientOcclusion:1,shadow:1,atmosphere:1,transmission:1,
  detail:1,spectral:1,waves:1,reflection:1,refraction:1,turbidity:1,sunlight:1,crest:1,wetness:0,grade:1,focus:0,aa:1,scale:1,
}
export type Knob=keyof LightStudy
export const fresh=():LightStudy=>({...defaults})
export type Lab=ReturnType<typeof fresh>

