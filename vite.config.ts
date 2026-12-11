import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    build: single ? { outDir: 'dist-single', assetsInlineLimit: 100_000_000 } : {},
    resolve: single
      ? { alias: { 'virtual:pwa-register': '/src/ui/pwa-stub.ts' } }
      : {},
    plugins: single
      ? [viteSingleFile()]
      : [
          VitePWA({
            registerType: 'autoUpdate',
            injectRegister: false,
            includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
            manifest: {
              name: 'Ombrefort',
              short_name: 'Ombrefort',
              description: 'Roguelike de tower defense : descendez douze étages et construisez votre deck.',
              lang: 'fr',
              start_url: './',
              scope: './',
              display: 'standalone',
              orientation: 'portrait',
              background_color: '#14301f',
              theme_color: '#14301f',
              icons: [
                { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
                { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
                { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
                { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
              ],
            },
            workbox: {
              globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
              navigateFallback: 'index.html',
            },
          }),
        ],
    test: {
      include: ['tests/**/*.test.ts'],
    },
  };
});
