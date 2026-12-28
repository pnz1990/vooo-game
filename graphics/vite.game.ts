import {defineConfig,type Plugin} from 'vite'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {loader,voyage,voyageStyle,type Port} from './shell/voyage.html'
import {open} from './src/gpu/open'

// The whole game: the little sea and its islands. Pages that
// share what they have in common, so the next one is mostly there already.
// The card is asked for while the game is still on its way here.
const card=`<script>window.__vooCard=(${open})()</script>`
const travel:Plugin={name:'voyage',transformIndexHtml:html=>html.replace(/<!--voyage:(\w+)-->/,(_,to:Port)=>voyage(to)+loader(to)).replace('</head>',`<link rel="manifest" href="../manifest.webmanifest" />\n<style>${voyageStyle}</style>\n${card}\n</head>`)}
// The front door: whoever comes to the address itself stands before the little
// sea, and what has been here once plays without a connection.
const door:Plugin={name:'door',apply:'build',generateBundle:{order:'post',handler(_,bundle){
  const names=Object.keys(bundle).filter(f=>!f.endsWith('.map')).sort()
  const files=['./',...names.map(f=>'./'+f.replace(/(^|\/)index\.html$/,'$1')),'./icon.svg','./manifest.webmanifest']
  const build=createHash('sha256').update(names.map(f=>{const o=bundle[f];return f+(o.type==='asset'?o.source.toString():'')}).join()).digest('hex').slice(0,10)
  for(const f of ['index.html','icon.svg','manifest.webmanifest','sw.js'])this.emitFile({type:'asset',fileName:f,
    source:readFileSync(resolve('door',f),'utf8').replace('__BUILD__',build).replace('__FILES__',JSON.stringify(files))})
}}}
const page=(name:string)=>resolve(name+'/index.html')
export default defineConfig({
  plugins:[travel,door],
  resolve:{alias:[{find:/^\.\/orchestra\/player$/,replacement:resolve('shell/sound/player.ts')}]},
  base:'./',
  // Work trees share one node_modules by a link. Were this kept in there, the servers of two of them would change it under
  // each other's feet, and pages would never load.
  cacheDir:resolve('dist/.vite'),
  server:{host:'127.0.0.1',port:5199,fs:{allow:[resolve('..')]},open:false},
  preview:{host:'127.0.0.1',port:4199},
  worker:{format:'es'},
  build:{target:'es2022',outDir:resolve('dist/game'),emptyOutDir:true,assetsDir:'isles',chunkSizeWarningLimit:1400,
    rollupOptions:{input:Object.fromEntries(['world','berry','volcano','cherry','banana','grape','cotton','mallow','bay','deep','castle'].filter(o=>existsSync(page(o))).map(o=>[o,page(o)]))}},
})
