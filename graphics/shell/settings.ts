import type {CameraMode} from '../src/camera/follow'

// Sound and camera are chosen once, for the whole journey.
export interface Settings{mute:boolean;camera:CameraMode}
// The first slot used to store picture quality. Leave sound and camera in their original slots.
const key='vooo.settings.v1',older=['vooo.cherry.light','vooo.volcano.light','vooo.berry.light']
export function settings():Settings{
   const out:Settings={mute:false,camera:'auto'}
   try{
      const kept=[key,...older].map(k=>localStorage.getItem(k)).find(v=>v)
      const [,mute,mode]=JSON.parse(kept??'[]')
      if(mode==='manual')out.camera=mode
      out.mute=mute===true
   }catch{ /* defaults */ }
   return out
}
export function keep({mute,camera}:Settings){
   try{localStorage.setItem(key,JSON.stringify([null,mute,camera]))}catch{ /* private context */ }
}
