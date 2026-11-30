<script setup lang="ts">
import { onMounted } from 'nativescript-vue'
import { isAndroid, knownFolders } from '@nativescript/core'
import { mavis, midnight } from '@getcortexlabs/mavis-core'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import Timeline from '../../shared/demos/TimelineDemo.vue'
import Tour from '../../shared/demos/TourDemo.vue'
import SwipeActions from '../../shared/demos/SwipeActionsDemo.vue'
import Pagination from '../../shared/demos/PaginationDemo.vue'
import { checkLayout } from '../checks/catalog-layout'
import { observeSwipeActionsForSystemInput } from '../checks/swipe-actions-layout'
const demos = {
  timeline: Timeline,
  tour: Tour,
  'swipe-actions': SwipeActions,
  pagination: Pagination,
}
const input = knownFolders.documents().getFile('catalog-interaction-request.json')
const config = JSON.parse(input.readTextSync() || '{}') as {
  demo: keyof typeof demos
  theme: 'mavis' | 'midnight'
  lang: 'en' | 'pt'
  waitForCapture?: boolean
  manualInput?: boolean
}
const component = demos[config.demo]
const { setTheme } = useMavisTheme()
setTheme(config.theme === 'midnight' ? midnight : mavis)
onMounted(async () => {
  const result = knownFolders.documents().getFile('catalog-interaction-result.json')
  try {
    if (!component) throw new Error('Unknown catalog interaction demo')
    if (config.waitForCapture) {
      const folder = knownFolders.documents()
      const go = folder.getFile('catalog-interaction-start.txt')
      folder.getFile('catalog-interaction-ready.txt').writeTextSync('ready')
      let timeout = 300
      while (go.readTextSync() !== 'start' && --timeout)
        await new Promise((resolve) => setTimeout(resolve, 100))
      if (!timeout) throw new Error('Timed out waiting for the capture runner')
    }
    const evidence = config.manualInput
      ? isAndroid && config.demo === 'swipe-actions'
        ? await observeSwipeActionsForSystemInput(config.lang)
        : { input: 'external OS touch driver' }
      : await checkLayout(config.demo)
    result.writeTextSync(JSON.stringify({ config, evidence }))
  } catch (error) {
    result.writeTextSync(JSON.stringify({ config, error: String((error as Error).stack ?? error) }))
  }
})
</script>
<template>
  <MScreen scroll>
    <MColumn padding="lg" gap="md" id="catalog-demo-boundary">
      <component :is="component" :lang="config.lang" />
    </MColumn>
  </MScreen>
</template>
