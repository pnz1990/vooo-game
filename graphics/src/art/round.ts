// Nobody sees the corners of a round thing whose outline stays that close to the curve: from two metres away, where the
// lens is when he stands against a wall, four millimetres are two dots of the picture. Beyond two dozen sides one does
// not see them on anything, however thick it is.
export const slack=(from:number)=>.004*from/3
/** The sides that a round thing of that radius needs, when nobody comes closer than `from`. Whatever has fewer than six
 * is meant to have corners. */
export const roundness=(radius:number,sides:number,from=3,most=24)=>{
   const off=slack(from)
   return sides<6||radius<=off*2?sides:Math.max(sides,Math.min(most,Math.ceil(Math.PI/Math.acos(1-off/radius))))
}
