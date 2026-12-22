import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// base 用相对路径：既能在 Web 上部署到任意子目录，也能被 Capacitor 以 file:// 方式加载
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'favicon.svg'],
      manifest: {
        name: '网道阅读器',
        short_name: '网道',
        description: '网道（WangDoc.com）文档的移动端阅读器：离线缓存、阅读记录、章节收藏、便捷目录',
        lang: 'zh-CN',
        theme_color: '#0f172a',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './index.html',
        scope: './',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // 正文由 IndexedDB 兜底，这里只缓存应用外壳与站点静态资源
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/wangdoc\.com\/.*\.(css|js|png|jpg|svg|woff2?)$/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'wangdoc-assets', expiration: { maxEntries: 120 } },
          },
        ],
      },
    }),
  ],
  build: {
    target: 'es2018',
    outDir: 'dist',
  },
  server: { host: true, port: 5173 },
})
