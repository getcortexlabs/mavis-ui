import './orbit-signature.css'
import { defineAsyncComponent } from 'vue'
import DefaultTheme from 'vitepress/theme'
import DocsLayout from './DocsLayout.vue'
import ComponentPreview from './ComponentPreview.vue'
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import '@getcortexlabs/mavis-web/style.css'
import CapabilityTable from './CapabilityTable.vue'
import ContractReference from './ContractReference.vue'
import DesktopContract from './DesktopContract.vue'
import './custom.css'
import './experience/experience.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.use(createMavisServices())
    app.component('ComponentPreview', ComponentPreview)
    app.component('CapabilityTable', CapabilityTable)
    app.component('ContractReference', ContractReference)
    app.component('DesktopContract', DesktopContract)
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
