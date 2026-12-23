import {defineConfig,type Plugin} from 'vite'
import {resolve} from 'node:path'
import {loader,voyage,voyageStyle,type Port} from './shell/voyage.html'

// The whole game: the little sea and its islands. Pages that
// share what they have in common, so the next one is mostly there already.
const travel:Plugin={name:'voyage',transformIndexHtml:html=>html.replace(/<!--voyage:(\w+)-->/,(_,to:Port)=>voyage(to)+loader(to)).replace('</head>',`<style>${voyageStyle}</style>\n</head>`)}
const page=(name:string)=>resolve(name+'/index.html')
export default defineConfig({
  plugins:[travel],
  resolve:{alias:[{find:/^\.\/orchestra\/player$/,replacement:resolve('berry/sound/player.ts')}]},
  base:'./',
  server:{host:'127.0.0.1',port:5199,fs:{allow:[resolve('..')]},open:false},
  preview:{host:'127.0.0.1',port:4199},
  worker:{format:'es'},
  build:{target:'es2022',outDir:resolve('dist/game'),emptyOutDir:true,assetsDir:'isles',chunkSizeWarningLimit:1400,
    rollupOptions:{input:{world:page('world'),berry:page('berry'),volcano:page('volcano'),cherry:page('cherry'),banana:page('banana')}}},
})
