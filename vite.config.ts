import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

// Только для сборки: в dev-режиме Vite нужны встроенные скрипты и WebSocket.
const csp: Plugin = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      injectTo: 'head-prepend',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content:
          "default-src 'self'; connect-src 'self' https://www.googleapis.com; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'",
      },
    },
  ],
};

// Тестам нужны две разные версии с постоянной датой, не трогая package.json.
const version = process.env.KLIENT_VERSION ?? pkg.version;
const date = process.env.KLIENT_DATE ?? new Date().toLocaleDateString('ru');

// По этому файлу ./klient узнаёт, какая версия сейчас на сайте.
const versionFile: Plugin = {
  name: 'version-file',
  apply: 'build',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) });
  },
};

export default defineConfig({
  base: './',
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __BUILD_DATE__: JSON.stringify(date),
  },
  plugins: [
    react(),
    csp,
    versionFile,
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
        name: 'Klient',
        short_name: 'Klient',
        lang: 'ru',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#f5f5f6',
        theme_color: '#ffffff',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
});
