<script setup lang="ts">
import { nextTick, onMounted } from 'nativescript-vue'
import { isAndroid, knownFolders } from '@nativescript/core'
import { mavis, midnight } from '@getcortexlabs/mavis-core'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import Timeline from '../../shared/demos/TimelineDemo.vue'
import Tour from '../../shared/demos/TourDemo.vue'
import SwipeActions from '../../shared/demos/SwipeActionsDemo.vue'
import SegmentedRows from '../../shared/pages/SegmentedRowsCheck.vue'
import Removals from '../../shared/pages/RemovalCheck.vue'
import Pagination from '../../shared/demos/PaginationDemo.vue'
import { useCatalogLocale } from '../../shared/locale'
import Combined from '../../shared/pages/CombinedValuesCheck.vue'
import Scene from '../../shared/pages/SeekableSceneCheck.vue'
import Section from '../../shared/pages/ScrollExecutionCheck.vue'
import Exits from './NativePlatformMotionCheck.vue'
import Sortable from '../../shared/demos/SortableListDemo.vue'
import {
  recordGraphDemo,
  frameGraphDemo,
  type GraphMotionDemo,
} from '../checks/graph-motion-recording'
import { checkLayout } from '../checks/catalog-layout'
import { observeSwipeActionsForSystemInput } from '../checks/swipe-actions-layout'
const demos = {
  'segmented-rows': SegmentedRows,
  removals: Removals,
  timeline: Timeline,
  tour: Tour,
  'swipe-actions': SwipeActions,
  pagination: Pagination,
}
const graphDemos = {
  'combined-values': Combined,
  'seekable-scene': Scene,
  'section-scroll': Section,
  'list-exits': Exits,
  'horizontal-sortable': Sortable,
}
const input = knownFolders.documents().getFile('catalog-interaction-request.json')
const config = JSON.parse(input.readTextSync() || '{}') as {
  demo: keyof typeof demos | GraphMotionDemo
  theme: 'mavis' | 'midnight'
  lang: 'en' | 'pt'
  waitForCapture?: boolean
  manualInput?: boolean
}
const graph = config.demo in graphDemos ? (config.demo as GraphMotionDemo) : undefined
const component = graph ? graphDemos[graph] : demos[config.demo as keyof typeof demos]
useCatalogLocale().setLanguage(config.lang)
const { setTheme } = useMavisTheme()
setTheme(config.theme === 'midnight' ? midnight : mavis)
onMounted(async () => {
  const result = knownFolders.documents().getFile('catalog-interaction-result.json')
  try {
    if (!component) throw new Error('Unknown catalog interaction demo')
    if (graph) {
      await nextTick()
      await frameGraphDemo(graph)
    }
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
      : graph
        ? await recordGraphDemo(graph)
        : await checkLayout(config.demo as keyof typeof demos)
    result.writeTextSync(JSON.stringify({ config, evidence }))
  } catch (error) {
    result.writeTextSync(JSON.stringify({ config, error: String((error as Error).stack ?? error) }))
  }
})
</script>
<template>
  <component
    v-if="
      config.demo === 'segmented-rows' ||
      config.demo === 'removals' ||
      (graph && graph !== 'horizontal-sortable')
    "
    :is="component"
  />
  <MScreen v-else scroll>
    <MColumn padding="lg" gap="md" id="catalog-demo-boundary">
      <component :is="component" :lang="config.lang" />
    </MColumn>
  </MScreen>
</template>
