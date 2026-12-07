// Builds the JS and CSS bundle for the WordPress theme (wp-theme/dist/covxess/assets).
import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  publicDir: false,
  build: {
    outDir: 'wp-theme/dist/covxess/assets',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      input: resolve(__dirname, 'src/main.js'),
      output: {
        entryFileNames: 'main.js',
        chunkFileNames: 'chunk-[name].js',
        assetFileNames: (a) => (a.name && a.name.endsWith('.css') ? 'main.css' : '[name][extname]')
      }
    }
  }
});
