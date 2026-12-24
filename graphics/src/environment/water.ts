/** The surface and its reflection live at y = 0. A splash is a line segment
 * across a fall, in the horizontal plane, with its own length and agitation. */
export interface Runout{
   x:number
   z:number
   halfWidth:number
   yaw:number
   skew:number
   spread:number
}
export interface WaterProfile{
   /** Reach the horizon instead of the far bank of an enclosed lake. */
   openSea?:boolean
   /** Per-channel loss per metre, plus the light scattered back to the eye. */
   absorption?:readonly [number,number,number]
   scatter?:readonly [number,number,number]
   runout?:Runout
}
