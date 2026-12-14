import { jolt } from '@rafaelaugusto/jolt/vite'
import { mavisWeb } from '@getcortexlabs/mavis-web/vite'
import { fileURLToPath } from 'node:url'
export default defineNuxtConfig({
  compatibilityDate: '2026-11-02',
  alias: {
    '#shared-ui': fileURLToPath(new URL('__MAVIS_SHARED_ROOT__', import.meta.url)),
    '#mavis': fileURLToPath(new URL('./app/mavis.ts', import.meta.url)),
  },
  vite: {
    plugins: [jolt(), mavisWeb()],
    // Nuxt's async transforms and runtime must resolve unctx the same way in Vite 8.
    ssr: { noExternal: ['unctx'] },
    resolve: {
      dedupe: [
        'vue',
        '@vue/runtime-core',
        '@vue/reactivity',
        '@vue/shared',
        '@getcortexlabs/mavis-core',
      ],
    },
  },
  devtools: { enabled: false },
  css: ['@getcortexlabs/mavis-web/style.css', '~/assets/main.css'],
  app: { head: { title: '__MAVIS_NAME__', htmlAttrs: { lang: 'en' } } },
})
