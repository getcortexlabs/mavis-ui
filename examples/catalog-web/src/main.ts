import { catalogLocaleKey, createCatalogLocale } from '../../catalog/shared/locale'
import { createApp, nextTick } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import { createMavis, mavis, midnight } from '@getcortexlabs/mavis-web'
import { createCatalog, catalogKey } from '../../catalog/shared/context'
import { catalogRoutes } from '../../catalog/shared/routes'
import App from './App.vue'
import '@getcortexlabs/mavis-web/style.css'
import './style.css'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    ...catalogRoutes,
    { path: '/checks/windowed-order', component: () => import('./WindowedOrder.vue') },
    { path: '/checks/inspection', component: () => import('./InspectorHost.vue') },
    { path: '/showcase/horizons', component: () => import('./Horizons.vue') },
    { path: '/showcase/passage', component: () => import('./Passage.vue') },
    { path: '/showcase/gallery', component: () => import('./Gallery.vue') },
    { path: '/showcase/connections', component: () => import('./WebMotion.vue') },
    { path: '/checks/sheet-close', component: () => import('./SheetCloseCheck.vue') },
    { path: '/checks/adoption', component: () => import('./AdoptionCheck.vue') },
    { path: '/checks/route-motion/:view?', component: () => import('./RouteMotionCheck.vue') },
    { path: '/checks/portable/:view?', component: () => import('./PlatformMotionHost.vue') },
    { path: '/checks/navigation', component: () => import('./NavigationCheck.vue') },
    { path: '/checks/list-detail-route/:id?', component: () => import('./ListDetailRoute.vue') },
    { path: '/checks/reduced-motion', component: () => import('./ReducedMotionCheck.vue') },
    { path: '/checks/header-reduced', component: () => import('./HeaderReducedCheck.vue') },
    { path: '/checks/preference-race', component: () => import('./PreferenceRaceCheck.vue') },
    {
      path: '/checks/forms',
      component: () => import('../../../test/consumers/WebForms.vue'),
    },
    ...(import.meta.env.VITE_PERFORMANCE_CHECK === 'true'
      ? [
          {
            path: '/checks/performance',
            component: () => import('../../catalog/shared/checks/performance/Performance.vue'),
          },
        ]
      : []),
    {
      path: '/preview/:id',
      component: () => import('./Preview.vue'),
      props: (route) => ({
        id: route.params.id,
        appearance: route.query.theme,
        lang: route.query.lang === 'en' ? 'en' : 'pt',
      }),
    },
    { path: '/details', redirect: '/showcase/vehicle/details' },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

const query = new URLSearchParams(location.hash.split('?')[1])
const language = query.get('lang')
const locale = createCatalogLocale(language === 'en' ? 'en' : 'pt')
const app = createApp(App)
app.provide(catalogLocaleKey, locale)
app.use(
  createMavis({
    theme: mavis,
    darkTheme: midnight,
    touchPrediction: query.has('touch-prediction'),
  }),
)
app.provide(
  catalogKey,
  createCatalog({
    push: (path) => router.push(path),
    href: (path) => router.resolve(path).href,
    useReturnFocus(current, fallback) {
      return () => {
        const request = current()
        const card =
          request &&
          document
            .getElementById(request.list)
            ?.querySelector<HTMLElement>(`[data-mavis-shared-tag="${CSS.escape(request.tag)}"]`)
        ;(card ?? document.getElementById(fallback))?.focus({ preventScroll: true })
      }
    },
    back: (fallback = '/') => {
      if (!window.history.state?.back) return router.replace(fallback)
      return new Promise<void>((resolve) => {
        const stop = router.afterEach(() => {
          stop()
          resolve()
        })
        router.back()
      })
    },
  }),
)
app.use(router)
router.afterEach(async () => {
  await nextTick()
  document.title = router.currentRoute.value.path.startsWith('/showcase')
    ? 'Showcase · Mavis UI'
    : 'Componentes · Mavis UI'
  const path = router.currentRoute.value.path
  // These checks move focus themselves when their route changes.
  if (
    !path.startsWith('/checks/route-motion') &&
    !path.startsWith('/checks/portable') &&
    !path.startsWith('/checks/list-detail-route')
  )
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
})
router.isReady().then(async () => {
  if (import.meta.env.VITE_PERFORMANCE_CHECK === 'true') {
    const { setupPerformance } = await import('./performance-check')
    setupPerformance(router)
  }
  app.mount('#app')
})
