import { defineConfig } from 'vite';

// Baby scripts (.baby) are authored content loaded as raw strings via `?raw`.
export default defineConfig({
  base: './',
  server: { host: true, port: 5173 },
  build: {
    target: 'es2021',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          phaser: ['phaser']
        }
      }
    }
  },
  assetsInclude: ['**/*.baby'],
});
