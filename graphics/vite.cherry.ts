import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  root:'cherry',
  resolve:{alias:[{find:/^\.\/orchestra\/player$/,replacement:resolve('berry/sound/player.ts')}]},
  base:'./',
  server:{host:'127.0.0.1',port:5197,fs:{allow:[resolve('..')]}},
  preview:{host:'127.0.0.1',port:4197},
  worker:{format:'es'},
  build:{target:'es2022',outDir:resolve('dist/cherry'),emptyOutDir:true,chunkSizeWarningLimit:1200},
})
