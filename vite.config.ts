import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: '/deadhang/',
  plugins: [
    react(),
    VitePWA({
      // Yeni sürüm hazır olunca kullanıcıya sorulur; antrenman ortasında yenilenmez.
      registerType: 'prompt',
      includeAssets: ['apple-touch-icon.png', 'favicon.svg'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Bildirimi gösteren parça, üretilen service worker'a eklenir
        importScripts: ['push-sw.js'],
        globIgnores: ['**/*vietnamese*'],
      },
      manifest: {
        name: 'Deadhang',
        short_name: 'Deadhang',
        description: 'Calisthenics ve günlük hedef takibi',
        lang: 'tr',
        display: 'standalone',
        start_url: '/deadhang/',
        scope: '/deadhang/',
        background_color: '#1b1918',
        theme_color: '#1b1918',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts', 'server/**/*.test.ts'],
    // İskelet testleri çok kare hesaplar; bilgisayar yüklüyken 5 sn yetmeyebiliyor
    testTimeout: 20_000,
    // Cloudflare'in modülü yalnızca kendi ortamında var; testte küçük bir taklidi kullanılır
    alias: { 'cloudflare:workers': new URL('./server/test/workers.ts', import.meta.url).pathname },
  },
})
