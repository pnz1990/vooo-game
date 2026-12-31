/// <reference types="@webgpu/types" />
import {WebGPURenderer} from 'three/webgpu'
import type * as T from 'three'
import {open} from './open'
import {trouble} from './trouble'
import {gentler} from '../render/quality'

// The card, asked for once and before anything else. It is opened by us and not by three.js, because whoever draws the
// islands and three.js have to share one. Checks run without a browser: there is no card, and nobody draws.
export interface Card{
   device:GPUDevice
   /** What the canvas likes best on this machine. */
   format:GPUTextureFormat
   /** Knows every texture and canvas of the game, and runs what is written as nodes. */
   three:WebGPURenderer
   has(feature:string):boolean
}
let left=false
/** The card is gone for good. A driver that starts anew takes everything with it. Whatever he has done is saved when the
 * page goes, so it comes back where he was: but not again and again, if the card does not recover. */
export function gone(why:string){
   if(left)return
   left=true;trouble('The card is gone: '+why)
   // Most likely it was too much for it. So he comes back to a smaller picture, and to the smallest one after that.
   const now=Date.now(),lately=(sessionStorage.getItem('vooo.card')??'').split(',').map(Number).filter(t=>t&&now-t<9e4)
   if(lately.length>=2)return
   gentler(lately.length>0)
   sessionStorage.setItem('vooo.card',[...lately,now].join());location.reload()
}
async function prepare():Promise<Card|undefined>{
   // The page has asked for it already, if it is one of ours.
   const early=globalThis as {__vooCard?:Promise<GPUDevice|undefined>},device=await (early.__vooCard??open())
   if(!device)return
   const three=new WebGPURenderer({device,antialias:false} as ConstructorParameters<typeof WebGPURenderer>[0])
   await three.init()
   device.onuncapturederror=e=>trouble('The card refused: '+e.error.message)
   void device.lost.then(({reason,message})=>{if(reason!=='destroyed')gone(message)})
   return {device,three,format:navigator.gpu.getPreferredCanvasFormat(),has:f=>device.features.has(f)}
}
export const card=await prepare()

/** Safari checks for itself whatever order to draw the card has written, and keeps old answers for a list of corners that is
 * new: rocks fly about, and there is no ground. There the card gets every order from the game. All browsers on an iPhone are
 * Safari underneath. `?hand` tries it anywhere. */
export const byHand=typeof navigator!=='undefined'&&(/AppleWebKit\//.test(navigator.userAgent)&&!/Chrome\//.test(navigator.userAgent)||/[?&]hand\b/.test(globalThis.location?.search??''))

interface Known{texture:GPUTexture;format:GPUTextureFormat}
const whole=new WeakMap<GPUTexture,GPUTextureView>(),first=new WeakMap<GPUTexture,GPUTextureView>()
// Many materials ask for the same textures on every pass. Remember the upload
// on the backend record, which three.js discards on disposal or reallocation.
const uploaded=new WeakMap<Known,number>()
/** A texture of three.js on the card, as it is by now. */
export function onCard(t:T.Texture):Known{
   const {three}=card!,backend=three.backend as unknown as {get(o:object):Known}
   const before=backend.get(t)
   if(before.texture&&uploaded.get(before)===t.version)return before
   three.initTexture(t)
   const now=backend.get(t)
   if(now.texture)uploaded.set(now,t.version)
   return now
}
/** All of it, for whoever looks something up. */
export function viewOf(t:T.Texture){
   const {texture}=onCard(t)
   let view=whole.get(texture)
   if(!view)whole.set(texture,view=texture.createView())
   return view
}
/** Its finest level alone, for whoever paints into it. */
export function pageOf(t:T.Texture){
   const {texture}=onCard(t)
   let view=first.get(texture)
   if(!view)first.set(texture,view=texture.createView({mipLevelCount:1}))
   return view
}
