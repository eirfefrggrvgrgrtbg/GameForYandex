import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // Use relative paths for Yandex Games compatibility
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    minify: 'terser',
    emptyOutDir: true,
    target: 'es2020',
  },
  server: {
    open: true, // Automatically open the browser
  },
});
