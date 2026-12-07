import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const buildId = process.env.LITTLEWORLD_BUILD_ID ?? Date.now().toString(36)
const appVersion = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version

function offlineInventory(): Plugin {
  return {
    name: 'littleworld-offline-inventory',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const md5 = (source: string | Uint8Array) => createHash('md5').update(source).digest('hex')
        const files = Object.entries(bundle)
          .filter(([name]) => /\.(js|css|html|webmanifest)$/.test(name))
          .map(([url, asset]) => ({
            url,
            revision: url.startsWith('assets/')
              ? null
              : md5(asset.type === 'chunk' ? asset.code : asset.source),
          }))
        const publicFiles = [
          ...readdirSync('public/audio').map((name) => `audio/${name}`),
          ...readdirSync('public/fonts').map((name) => `fonts/${name}`),
          ...readdirSync('public/animals').map((name) => `animals/${name}`),
          'icon.svg',
          'icon-192.png',
          'icon-512.png',
        ]
        for (const url of publicFiles)
          files.push({ url, revision: md5(readFileSync(`public/${url}`)) })
        this.emitFile({
          type: 'asset',
          fileName: 'offline-assets.json',
          source: JSON.stringify({ version: buildId, files }),
        })
      },
    },
  }
}

export default defineConfig({
  define: {
    __BUILD_ID__: JSON.stringify(buildId),
    __APP_VERSION__: JSON.stringify(appVersion),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  plugins: [
    react(),
    tailwindcss(),
    cloudflare(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      outDir: 'dist',
      includeAssets: [],
      manifest: {
        name: 'LittleWorld — Play, Discover, Learn',
        short_name: 'LittleWorld',
        description: 'A calm playground for little hands and big discoveries.',
        theme_color: '#f8f7ef',
        background_color: '#f8f7ef',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,svg,png,webp,mp3,json,webmanifest,woff2,txt}'],
        globIgnores: ['wrangler.json', 'client/**', '**/*.map'],
        maximumFileSizeToCacheInBytes: 1024 * 1024,
        skipWaiting: false,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/audio\//, /^\/assets\//, /\.[a-z0-9]+$/i],
      },
      devOptions: { enabled: false },
    }),
    offlineInventory(),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5173, strictPort: true },
  preview: { port: 5174, strictPort: true },
})
