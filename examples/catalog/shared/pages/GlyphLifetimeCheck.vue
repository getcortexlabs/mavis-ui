<script setup lang="ts">
import { KeepAlive, markRaw, onBeforeUnmount, ref } from 'vue'
import {
  createMotionSurface,
  type MotionDrawing,
  type MotionShape,
} from '@getcortexlabs/mavis-core/experimental'
import type { IconName } from '@getcortexlabs/mavis-core'
import GlyphLifetimeScene from './GlyphLifetimeScene.vue'

const active = ref(true),
  mounted = ref(true),
  replace = ref(true),
  tone = ref<'text' | 'primary' | 'accent'>('text'),
  icon = ref<IconName>('sun'),
  events = ref<string[]>([])
const longText = ref(false)
const combining = 'e\u0301'
const textValue = () => combining.repeat(longText.value ? 257 : 32)
const record = (event: string) => {
  events.value = [...events.value, event]
}

const round = 'M50 8 C73 8 92 27 92 50 C92 73 73 92 50 92 C27 92 8 73 8 50 C8 27 27 8 50 8 Z'
const star = 'M50 2 C58 30 70 42 98 50 C70 58 58 70 50 98 C42 70 30 58 2 50 C30 42 42 30 50 2 Z'
const shapeOptions = (d: string) => ({
  d,
  viewBox: [0, 0, 100, 100] as [number, number, number, number],
  fill: '#F6DBED',
  stroke: '#B83670',
  strokeWidth: 3,
})
const keeper = markRaw(createMotionSurface({ lifetime: 'retained' })),
  leaver = markRaw(createMotionSurface({ lifetime: 'retained' })),
  failing = markRaw(createMotionSurface())
const leaverShown = ref(true),
  failure = ref(''),
  morphs = ref(0),
  stopped = ref(0)
let kept: MotionShape | undefined,
  starred = false

const drawing = markRaw(createMotionSurface({ lifetime: 'retained' }))
const released = ref(0)
const drawingState = ref('')
function readDrawing() {
  drawingState.value = batch
    ? [
        batch.suspended ? 'paused' : 'playing',
        batch.snapshot().attached ? 'attached' : 'detached',
        batch.snapshot().items,
      ].join(' · ')
    : 'released'
}
let batch: MotionDrawing | undefined
const dot = (x: number) => ({
  id: 'point',
  kind: 'circle' as const,
  style: 'ink',
  cx: x,
  cy: 16,
  radius: 6,
})
const stop = [
  drawing.use((surface) => {
    batch = surface.drawing({
      viewBox: [0, 0, 48, 32],
      styles: { ink: { fill: '#4262C4' } },
      items: [dot(8)],
    })
    return () => {
      released.value++
      batch = undefined
    }
  }),
  keeper.use((motion) => {
    kept = motion.shape(shapeOptions(round))
    return () => {
      kept = undefined
    }
  }),
  leaver.use((motion) => {
    motion.shape(shapeOptions(star))
  }),
]
onBeforeUnmount(() => stop.forEach((release) => release()))

function morph() {
  if (!kept) return
  starred = !starred
  void kept
    .animate({ d: starred ? star : round }, { type: 'tween', duration: 300 })
    .finished.then((completed) => {
      if (completed) morphs.value++
      else stopped.value++
    })
}
function runFailing() {
  try {
    stop.push(
      failing.use((motion) => {
        motion.shape(shapeOptions(round))
        throw new Error('Setup failed after its first shape.')
      }),
    )
  } catch (error) {
    failure.value = error instanceof Error ? error.message : String(error)
  }
}
</script>
<template>
  <m-screen scroll>
    <m-column padding="lg" gap="lg">
      <m-text as="h1" variant="title">Glyph lifetimes</m-text>
      <m-row gap="sm" wrap>
        <m-button id="lt-toggle" @click="active = !active">Toggle KeepAlive</m-button>
        <m-button id="lt-unmount" variant="secondary" @click="mounted = !mounted"
          >Toggle mount</m-button
        >
        <m-button
          id="lt-tone"
          variant="secondary"
          @click="tone = tone === 'text' ? 'accent' : 'text'"
          >Change tone</m-button
        >
        <m-button
          id="lt-swap-icon"
          variant="secondary"
          @click="icon = icon === 'sun' ? 'moon' : 'sun'"
          >Swap icon</m-button
        >
        <m-button id="lt-replace" variant="secondary" @click="replace = !replace">{{
          replace ? 'Disable icon transition' : 'Enable icon transition'
        }}</m-button>
      </m-row>
      <m-column v-if="mounted">
        <KeepAlive>
          <GlyphLifetimeScene
            v-if="active"
            :tone="tone"
            :icon="icon"
            :replace="replace"
            :drawing="drawing"
            @event="record"
          />
        </KeepAlive>
      </m-column>
      <m-row wrap gap="sm">
        <m-button id="lt-edit-drawing" @click="batch?.update([dot(36)])"
          >Move retained point</m-button
        >
        <m-button id="lt-pause-drawing" @click="batch?.suspend()">Pause drawing</m-button>
        <m-button id="lt-play-drawing" @click="batch?.resume()">Resume drawing</m-button>
      </m-row>
      <m-button id="lt-read-drawing" @click="readDrawing">Read drawing state</m-button>
      <m-text id="lt-drawing-state">{{ drawingState }}</m-text>
      <m-text id="lt-drawing-releases">{{ released }}</m-text>
      <m-text id="lt-events" variant="caption">{{ events.join(' ') }}</m-text>
      <m-row gap="md">
        <m-box id="lt-keeper" :motionSurface="keeper" :width="80" :height="80" />
        <m-box v-if="leaverShown" id="lt-leaver" :motionSurface="leaver" :width="80" :height="80" />
        <m-box id="lt-failing" :motionSurface="failing" :width="80" :height="80" />
      </m-row>
      <m-row gap="sm" wrap>
        <m-button id="lt-leave" variant="secondary" @click="leaverShown = false"
          >Remove second shape</m-button
        >
        <m-button id="lt-morph" @click="morph">Morph first shape</m-button>
        <m-button id="lt-fail" variant="ghost" @click="runFailing">Run failing setup</m-button>
      </m-row>
      <m-text id="lt-morphs" variant="caption">{{ morphs }}</m-text>
      <m-text id="lt-stopped" variant="caption">{{ stopped }}</m-text>
      <m-button id="lt-text-budget" @click="longText = !longText">Change text length</m-button>
      <m-animated-text id="lt-budget-heading" :text="textValue()" by="letter" />
      <m-number-flow id="lt-budget-counter" :value="longText ? 2 : 1" :formatValue="textValue" />
      <m-text id="lt-failure" variant="caption">{{ failure }}</m-text>
    </m-column>
  </m-screen>
</template>
