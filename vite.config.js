import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  appType: 'mpa',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        prodotti: resolve(__dirname, 'prodotti.html'),
        prenota: resolve(__dirname, 'prenota.html'),
        privacy: resolve(__dirname, 'privacy.html'),
        cookie: resolve(__dirname, 'cookie.html'),
        termini: resolve(__dirname, 'termini.html'),
        notFound: resolve(__dirname, '404.html'),
      },
    },
  },
});
