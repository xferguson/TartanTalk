/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves the app from /TartanTalk/; the deploy workflow sets VITE_BASE.
const base = process.env.VITE_BASE ?? '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2,json}'],
        // All content is bundled into the main chunk, which passed Workbox's 2 MiB default as sentences grew
        // (2.1 MB raw, about 270 kB gzipped). Anything over the limit is silently left out of the precache,
        // which would break offline use. Lazy-loading content per topic would be the longer-term fix.
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
      includeAssets: ['icons/favicon-32.png', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Tartan Talk',
        short_name: 'Tartan Talk',
        description: 'Learn Scottish Gaelic by weaving tartan scarves.',
        theme_color: '#6b3b5a',
        background_color: '#efe4d2',
        display: 'standalone',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    include: ['tests/unit/**/*.test.{ts,tsx}'],
    environment: 'node',
    // Component tests opt in per file with: // @vitest-environment jsdom
    setupFiles: ['tests/setup.ts'],
  },
});
