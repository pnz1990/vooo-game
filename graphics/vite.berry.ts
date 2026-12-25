import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  root:'berry',
  resolve:{alias:[{find:/^\.\/orchestra\/player$/,replacement:resolve('shell/sound/player.ts')}]},
  base:'./',
  server:{host:'127.0.0.1',port:5195,fs:{allow:[resolve('..')]}},
  preview:{host:'127.0.0.1',port:4195},
  worker:{format:'es'},
  build:{target:'es2022',outDir:resolve('dist/chapter'),emptyOutDir:true,chunkSizeWarningLimit:1200},
})
