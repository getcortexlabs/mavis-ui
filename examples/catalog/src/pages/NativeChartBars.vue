<script setup lang="ts">
import { markRaw, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'nativescript-vue'
import { knownFolders, type View, type EventData, Device, isIOS } from '@nativescript/core'
import { ChartPlot } from '../../../../packages/nativescript/src/vue/components/ChartPlot'
import { createMotionSurface, type MotionDrawing } from '@getcortexlabs/mavis-core/experimental'
import {
  chartSeries,
  drawings,
  width,
  height,
  colors,
} from '../../../../test/performance/drawing-bars/geometry'
const mode = ref<'baseline' | 'drawing' | 'idle'>('idle'),
  data = shallowRef(chartSeries(7, 2)(0))
const surface = markRaw(createMotionSurface())
let drawing: MotionDrawing | undefined
const detach = surface.use((owner) => {
  drawing = owner.drawing({
    viewBox: [0, 0, width, height],
    items: drawings(data.value),
    styles: {
      grid: { stroke: '#cccccc', strokeWidth: 1 },
      ...Object.fromEntries(colors.map((fill, i) => ['s' + i, { fill }])),
    },
  })
  return () => {
    drawing = undefined
  }
})
onBeforeUnmount(detach)
const frame = () => new Promise<void>((done) => requestAnimationFrame(() => done()))
const now = () => (isIOS ? CACurrentMediaTime() * 1000 : Number(java.lang.System.nanoTime()) / 1e6)
const median = (list: number[]) =>
  Number([...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]!.toFixed(3))
let stage: View | undefined
function loaded(event: EventData) {
  stage = event.object as View
}
function children(view: any): number {
  let n = 0
  if (isIOS) {
    for (let i = 0; i < view.subviews.count; i++) n += 1 + children(view.subviews.objectAtIndex(i))
  } else if (typeof view.getChildCount === 'function')
    for (let i = 0; i < view.getChildCount(); i++) n += 1 + children(view.getChildAt(i))
  return n
}
const result: {
  done: boolean
  platform: string
  os: string
  model: string
  samples: object[]
  failures: string[]
} = {
  done: false,
  platform: isIOS ? 'iOS' : 'Android',
  os: Device.osVersion,
  model: Device.model,
  samples: [],
  failures: [],
}
function save() {
  knownFolders.documents().getFile('chart-bars-check.json').writeTextSync(JSON.stringify(result))
}
onMounted(async () => {
  try {
    await frame()
    await frame()
    for (const [count, series] of [
      [7, 2],
      [32, 4],
      [96, 6],
    ] as const)
      for (const backend of ['baseline', 'drawing'] as const) {
        const geometry = chartSeries(count, series)
        data.value = geometry(0)
        mode.value = backend
        await nextTick()
        await frame()
        await frame()
        for (
          let n = 0;
          n < 120 &&
          (!stage?.isLoaded ||
            !stage.getActualSize()?.width ||
            (backend === 'drawing' && !drawing));
          n++
        )
          await frame()
        const parent = stage
        if (!parent?.nativeViewProtected || (backend === 'drawing' && !drawing))
          throw Error(
            `Native ${backend} failed to mount (stage=${!!parent}, drawing=${!!drawing}).`,
          )
        const updates: number[] = [],
          intervals: number[] = []
        let last = now()
        for (let i = 0; i < 36; i++) {
          const start = now(),
            next = geometry(i + 1)
          if (backend === 'baseline') data.value = next
          else drawing!.update(drawings(next))
          await nextTick()
          const elapsed = now() - start
          await frame()
          const time = now()
          if (i >= 6) {
            updates.push(elapsed)
            intervals.push(time - last)
          }
          last = time
        }
        result.samples.push({
          backend,
          categories: count,
          series,
          bars: series * count,
          nativeDescendants: children(parent.nativeViewProtected),
          medianSubmitMs: median(updates),
          medianFrameIntervalMs: median(intervals),
        })
        mode.value = 'idle'
        await nextTick()
        await frame()
        if (drawing) throw Error('Previous native drawing is still attached.')
        save()
      }
  } catch (error) {
    result.failures.push(String(error))
  } finally {
    result.done = true
    save()
  }
})
</script>
<template>
  <MScreen
    ><MColumn padding="md"
      ><MText variant="title">Chart plot comparison</MText><MText>{{ mode }}</MText
      ><MBox @loaded="loaded" id="bars-stage" :width="width" :height="height"
        ><ChartPlot
          v-if="mode === 'baseline'"
          type="bar"
          :geometry="data"
          :colors="colors"
          :height="height"
          :animated="false" /><MBox
          v-if="mode === 'drawing'"
          :motionSurface="surface"
          :width="width"
          :height="height"
          accessibilityHidden /></MBox></MColumn
  ></MScreen>
</template>
