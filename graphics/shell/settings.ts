import type {CameraMode} from '../berry/actors/chase'

// Sound, picture and camera are chosen once, for the whole journey.
export interface Settings{quality:number;mute:boolean;camera:CameraMode}
const key='vooo.settings.v1',older=['vooo.cherry.light','vooo.volcano.light','vooo.berry.light']
export function settings():Settings{
   const out:Settings={quality:0,mute:false,camera:'auto'}
   try{
      const kept=[key,...older].map(k=>localStorage.getItem(k)).find(v=>v)
      const [quality,mute,mode]=JSON.parse(kept??'[]')
      if([0,1,2,3].includes(quality))out.quality=quality
      if(mode==='manual')out.camera=mode
      out.mute=mute===true
   }catch{ /* defaults */ }
   return out
}
export function keep({quality,mute,camera}:Settings){
   try{localStorage.setItem(key,JSON.stringify([quality,mute,camera]))}catch{ /* private context */ }
}
