import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  root:'banana',
  resolve:{alias:[{find:/^\.\/orchestra\/player$/,replacement:resolve('shell/sound/player.ts')}]},
  base:'./',
  server:{host:'127.0.0.1',port:5198,fs:{allow:[resolve('..')]}},
  preview:{host:'127.0.0.1',port:4198},
  worker:{format:'es'},
  build:{target:'es2022',outDir:resolve('dist/banana'),emptyOutDir:true,chunkSizeWarningLimit:1200},
})
