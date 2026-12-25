import { defineConfig } from 'vitest/config';
export default defineConfig({
  base:'./',
  // Somebody walks through half an island in one check: on a busy machine that takes its time.
  test:{include:['checks/**/*.spec.ts'],testTimeout:60000,hookTimeout:120000},
  build:{target:'es2022',chunkSizeWarningLimit:1200},
});
