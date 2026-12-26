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
        background_color: '#171615',
        theme_color: '#171615',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
})
