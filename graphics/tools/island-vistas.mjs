// SCREEN can focus one or more views. Example:
// W=848 SCREEN=gate,cave,look UNCUT=1 LABEL=ref- node tools/island-vistas.mjs
// W=848 SCREEN=gate,cave,look REF=ref- LABEL=test- node tools/island-vistas.mjs
const scenes={
   start:{},
   look:[1.7,5.1,-1,0.19],
   meadow:[16.211,31.124,0.568,0.103],
   bend:[22.15,42.46,0.1,0.2],
   shield:{pos:[25.126,42.88,4.46],yaw:0.848,pitch:0.225,lamp:1},
   cave:{pos:[29.64,53.8,3.6],yaw:0.361,pitch:0.157,lamp:1,flags:['shield','cloud','veil1','veil2'],ember:10,steps:8},
   house:{pos:[39.17,68.64],yaw:0.97,pitch:0.261,lamp:1,flags:['shield','cloud','veil1','veil2'],ember:0,steps:8},
   ford:[51.2,67.5,1.836,0.214],
   wood:{pos:[85.37,77.169],yaw:0.32,pitch:0.21},
   upper:{pos:[74.381,96.724],yaw:-1.996,pitch:0.208},
   falls:[50.6,105.68,0.86,0.117],
   bluff:[6.111,12.262,1.19,0.309],
   sky:[60.21,121.638,-1.416,0.212],
   ridge:[-8.721,132.53,-2.72,0.391],
   walk:[-12.495,126.435,-2.69,0.328],
   gate:[-4.553,108.856,1.786,0.261],
   jan:[1.303,92.16,3.133,0.189],
   back:{pos:[2.139,80.529],flags:['awake','shield','melodica','tablet','sprout','wind3','valve','sun','moon','garden','songGate','jan','memory','container','home'],yaw:-2.923,pitch:0.261},
   blue:[54.821,129.119,-0.87,0.19],
   tree:[84.42,88.225,0.98,-0.04],
   branch:[99.6,95,-0.46,0.15],
   mill:[27.74,138.6,-1.3,0.126],
   cliff:[57.59,115.17,1.28,0.163]
}
for(const key of process.env.SCREEN?.split(',')??Object.keys(scenes)){
   const scene=scenes[key]
   if(!scene)throw Error('Unknown vista '+key)
   const [x,n,yaw,pitch]=Array.isArray(scene)?scene:[]
   const options=Array.isArray(scene)?{pos:[x,n],yaw,pitch}:scene
   process.argv.push(key+'@'+JSON.stringify(options))
}
process.env.FULL_MIRROR='1'
await import('./berry.mjs')
