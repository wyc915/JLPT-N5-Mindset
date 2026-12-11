import { fileURLToPath } from 'node:url'
import vuetify from 'vite-plugin-vuetify'

// 靜態資源需加上部署子路徑（GitHub Pages：/repo 名稱/）
const base = process.env.NUXT_APP_BASE_URL || '/'

export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  devtools: { enabled: false },
  ssr: true,

  app: {
    // GitHub Pages 子路徑由 NUXT_APP_BASE_URL 注入（例：/JLPT-N5-Mindset/）
    head: {
      htmlAttrs: { lang: 'zh-Hant' },
      title: 'JLPT N5 Mindset',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: '日檢 JLPT N5 複習：50 音、單字、文法句型、日本旅遊住宿購物會話，附模擬考與發音' },
        { name: 'theme-color', content: '#6750A4' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: `${base}favicon.svg` },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: `${base}favicon-32.png` },
        { rel: 'apple-touch-icon', sizes: '180x180', href: `${base}apple-touch-icon.png` },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Noto+Sans+TC:wght@400;500;700&family=Noto+Sans+JP:wght@400;500;700&display=swap',
        },
      ],
    },
  },

  css: ['@mdi/font/css/materialdesignicons.css', '~/assets/main.scss'],

  build: { transpile: ['vuetify'] },

  hooks: {
    'vite:extendConfig': (config) => {
      config.plugins ||= []
      config.plugins.push(vuetify({ autoImport: true }))
    },
  },

  vite: {
    ssr: { noExternal: ['vuetify'] },
  },

  runtimeConfig: {
    // 內容來源：目前為 markdown，之後可改為 postgres
    contentSource: 'markdown',
    docsDir: fileURLToPath(new URL('../docs', import.meta.url)),
  },

  nitro: {
    prerender: {
      crawlLinks: true,
      routes: ['/', '/kana', '/exams', '/api/search-index.json'],
    },
  },
})
