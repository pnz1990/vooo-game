// Bearings use metres east and north of the camera at Grandmother's bluff.
// Three's forward axis faces north (-Z). Keep that conversion in one place.
export type Point = readonly [east:number, north:number]
export type Road = readonly Point[]
export interface Section {
 name:string
 mark:Point
 label:Point
 route:Road
 branches:readonly Road[]
 blurb:string
}
export const titles=['Sunrise Meadow','Hollow Hill','Strawberry Fields','The Old Canopy','The Waterfall Cliff','The Windy Highlands','The Royal Garden'] as const
export const areas:Section[]=[
 {
   name:titles[0],mark:[0,4],label:[-14,13],
   route:[[-1.29,4.2],[2.49,5.5],[5.55,11.5],[5.92,17.5],[8.74,23.4],[12.3,28],[16.61,34],[22.72,41]],
   branches:[[[10,25],[15.8,25.2],[19.28,29],[19,34],[21,39]]],
   blurb:'Leave Bramble’s tree. Cross the split meadow and follow the pennants to the first lantern.'
 },
 {
   name:titles[1],mark:[34.5,51],label:[10,42],
   route:[[22.72,41],[24.7,44.5],[29.2,47.2],[35.6,51],[36.25,57.5],[35,63.2],[39.4,69]],
   branches:[[[29.2,47.2],[27.5,50.4],[30.3,56],[33.6,59.4]],[[35.6,51],[39.7,53.6],[41.3,58.8],[36.25,57.5]]],
   blurb:'Take up the Acorn Shield. Look above the hill for the switch that opens the vault below.'
 },
 {
   name:titles[2],mark:[62,64.5],label:[72,48],
   route:[[39.4,69],[43.8,71.2],[51.2,67.5],[61,63],[69,65.5],[76.3,73.5],[85.8,78.5]],
   branches:[[[47,69],[53.9,73.4],[65.6,75.4],[74.7,79.4],[85.8,78.5]]],
   blurb:'Find Bramble’s blue melodica. Jump the streams below or take the high road over the fruit.'
 },
 {
   name:titles[3],mark:[99.3,94.4],label:[93,118],
   route:[[85.8,78.5],[86.4,84.2],[88.55,87.6],[94.5,89.1],[99.6,95],[96.9,103.3],[88.1,107.2],[79.9,103.4]],
   branches:[[[87.91,87.16],[84.34,90.38],[83.78,96.19],[84.45,98.51],[89,101.37],[91.25,101.27],[94.84,97.85],[94.91,95.39],[91.945,92.693]]],
   blurb:'The Echo Tablet keeps the Song of Sprouting. Listen, play, then look for a path among the branches.'
 },
 {
   name:titles[4],mark:[57.59,115.17],label:[36,96],
   route:[[79.9,103.4],[71,98.9],[63.2,98.4],[54.6,100.4],[50.6,105.68],[57.59,115.17],[62.6,120.5],[60.3,125.1],[50.1,126.1],[45.2,124.2]],
   branches:[[[71,98.9],[69.7,95.31],[66.2,94.5],[63.2,94.8],[63.2,98.4]]],
   blurb:'Wake the sleeping flower on the cliff. Ride the rising wind up beside the falls.'
 },
 {
   name:titles[5],mark:[16,144],label:[34,157],
   route:[[45.2,124.2],[42.3,125.9],[38.7,131.1],[33.1,136.3],[26.9,138.6],[17.8,141.6],[10.5,145.7],[4.8,145.7],[-2.2,144.3],[-8.7,137.1],[-8.8,133]],
   branches:[[[4.8,145.7],[4.7,147.9],[.5,152.1],[-3,153]],[[5.45,145.78],[3.1,141.1],[1,139.18],[-2,139],[-5.2,141.7]]],
   blurb:'Cross the wind gap. The Garden Gate listens for two seals, one high and one low.'
 },
 {
   name:titles[6],mark:[1.3,88.8],label:[-16,72],
   route:[[-8.8,133],[-11.22,127.67],[-15.14,121.97],[-15.3,119.64],[-12.14,114.27],[-3.02,109],[.72,105.59],[1.3,98],[1.3,88.8],[1.3,79]],
   branches:[],
   blurb:'Play the song at the final seal and help Jan remember why he grew so tall.'
 }
]
export const stars:Point[]=[[33.6,59.4],[91.945,92.693],[-3,153]]
export const distance=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function closest(road:Road,x:number,n:number){
 let best=Infinity
 for(let i=1;i<road.length;i++){
    const a=road[i-1],b=road[i],dx=b[0]-a[0],dn=b[1]-a[1]
    const u=x-a[0],v=n-a[1]
    const t=Math.max(0,Math.min(1,(u*dx+v*dn)/Math.max(.00001,dx*dx+dn*dn)))
    const d=(u-t*dx)**2+(v-t*dn)**2
    if(d<best)best=d
 }
 return Math.sqrt(best)
}
