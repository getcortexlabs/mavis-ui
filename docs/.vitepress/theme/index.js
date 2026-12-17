import './orbit-signature.css'
import { defineAsyncComponent } from 'vue'
import DefaultTheme from 'vitepress/theme'
import DocsLayout from './DocsLayout.vue'
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import '@getcortexlabs/mavis-web/style.css'
import './custom.css'
import './experience/experience.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.use(createMavisServices())
    app.component(
      'ComponentPreview',
      defineAsyncComponent(() => import('./ComponentPreview.vue')),
    )
    app.component(
      'CapabilityTable',
      defineAsyncComponent(() => import('./CapabilityTable.vue')),
    )
    app.component(
      'ContractReference',
      defineAsyncComponent(() => import('./ContractReference.vue')),
    )
    app.component(
      'DesktopContract',
      defineAsyncComponent(() => import('./DesktopContract.vue')),
    )
    app.component(
      'HomeExperience',
      defineAsyncComponent(() => import('./experience/HomeExperience.vue')),
    )
    app.component(
      'ShowcaseCollection',
      defineAsyncComponent(() => import('./experience/ShowcaseCollection.vue')),
    )
  },
  Layout: DocsLayout,
}
