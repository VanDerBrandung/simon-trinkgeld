/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

const base = '/simon-trinkgeld/';

export default defineConfig({
  base,
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        name: 'Trinkgeld',
        short_name: 'Trinkgeld',
        description: 'Trinkgeld einer Schicht nach Arbeitsstunden verteilen',
        lang: 'de',
        start_url: base,
        scope: base,
        display: 'standalone',
        theme_color: '#0B0B0B',
        background_color: '#0B0B0B',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,png,woff2}'] },
    }),
  ],
  test: { environment: 'jsdom' },
});
