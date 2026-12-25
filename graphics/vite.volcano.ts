import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  root:'volcano',
  resolve:{alias:[{find:/^\.\/orchestra\/player$/,replacement:resolve('shell/sound/player.ts')}]},
  base:'./',
  server:{host:'127.0.0.1',port:5196,fs:{allow:[resolve('..')]}},
  preview:{host:'127.0.0.1',port:4196},
  worker:{format:'es'},
  build:{target:'es2022',outDir:resolve('dist/volcano'),emptyOutDir:true,chunkSizeWarningLimit:1200},
})
