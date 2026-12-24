import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

// Только для сборки: в dev-режиме Vite нужны встроенные скрипты и WebSocket.
const csp: Plugin = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: () => [{
    tag: 'meta',
    injectTo: 'head-prepend',
    attrs: {
      'http-equiv': 'Content-Security-Policy',
      content: "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'",
    },
  }],
};

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_DATE__: JSON.stringify(new Date().toLocaleDateString('ru')),
  },
  plugins: [
    react(),
    csp,
    VitePWA({
      registerType: 'autoUpdate',
      // Регистрация своя, в src/update.ts: перезагружаемся только там, где это не сотрёт незаконченную форму.
      injectRegister: false,
      includeManifestIcons: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,png}'],
        // Без этого новая версия скачается, но не включится, пока приложение не закроют полностью.
        skipWaiting: true,
        clientsClaim: true,
      },
      manifest: {
        name: 'Cosmo',
        short_name: 'Cosmo',
        lang: 'ru',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#faf6f5',
        theme_color: '#faf6f5',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
});
