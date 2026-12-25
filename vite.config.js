import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// base './' para que el build funcione abierto desde cualquier carpeta o subruta.
export default defineConfig({
  base: './',
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        render: resolve(import.meta.dirname, 'render.html'),
      },
    },
  },
});
