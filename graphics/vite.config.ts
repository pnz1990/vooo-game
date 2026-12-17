import { defineConfig } from 'vitest/config';
export default defineConfig({
  base:'./',
  test:{include:['checks/**/*.spec.ts']},
  build:{target:'es2022',chunkSizeWarningLimit:1200},
});
