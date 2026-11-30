
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/mizania/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'LA3BEID FINANCE',
        short_name: 'LA3BEID',
        description: 'مساعدك المالي الشخصي',
        lang: 'ar',
        dir: 'rtl',
        theme_color: '#071f20',
        background_color: '#071f20',
        display: 'standalone',
        start_url: '/mizania/',
        scope: '/mizania/',
        icons: [
          {
            src: '/mizania/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        navigateFallback: '/mizania/index.html'
      }
    })
  ]
})
