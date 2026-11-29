<script setup lang="ts">
import { KeepAlive, markRaw, onBeforeUnmount, ref, watch } from 'vue'
import KeyboardProbe from './KeyboardProbe.vue'
import {
  createMotionRegion,
  createMotionScrollSource,
  createMotionSurface,
  whenMotionAvailable,
  type MotionKeyboardState,
} from '@getcortexlabs/mavis-core/experimental'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'

const { theme } = useMavisTheme()
const scroll = markRaw(createMotionScrollSource())
const section = markRaw(createMotionRegion())
const artwork = markRaw(createMotionSurface())
const progress = markRaw(createMotionSurface())
const card = markRaw(createMotionSurface())
const intro = ref(240)
const sectionHeight = ref(520)
const execution = ref('released')

const stopLinks = whenMotionAvailable([scroll, section, artwork, progress], () => {
  const sectionLink = artwork.scrollSection(scroll, section, { y: [48, -48], opacity: [0.4, 1] })
  const pageLink = progress.scrollLinked(scroll, { scaleX: [0.05, 1] }, { range: [0, 1400] })
  execution.value = `${sectionLink.execution} / ${pageLink.execution}`
  return () => {
    sectionLink.dispose()
    pageLink.dispose()
    execution.value = 'released'
  }
})
onBeforeUnmount(stopLinks)

const report = ref('No conflict yet')
const conflictName = ref('')
const conflictElement = ref('')
function pulse() {
  try {
    card.animate({ scale: [1, 1.04, 1] }, { duration: 260 })
    report.value = 'Animated'
    conflictName.value = conflictElement.value = ''
  } catch (error) {
    const reported = error as Error & { element?: string }
    conflictName.value = reported.name
    conflictElement.value = reported.element ?? ''
    report.value = reported.message
  }
}

const observing = ref(true)
const keyboardRegion = markRaw(createMotionRegion())
const keyboard = ref<MotionKeyboardState>()
let stopKeyboard: (() => void) | undefined
watch(
  observing,
  (on) => {
    stopKeyboard?.()
    stopKeyboard = undefined
    keyboard.value = undefined
    if (!on) return
    stopKeyboard = keyboardRegion.onAvailable(() => {
      const observer = keyboardRegion.onKeyboard((state) => {
        keyboard.value = state
      })
      keyboard.value = observer.snapshot()
      return () => observer.dispose()
    })
  },
  { immediate: true },
)
onBeforeUnmount(() => stopKeyboard?.())
const draft = ref('')
const kept = ref(true)
</script>
<template>
  <MScreen scroll :motionScroll="scroll">
    <MColumn gap="lg" padding="lg">
      <MText as="h1" variant="title">Scroll and keyboard</MText>
      <MBox :height="6" radius="sm" :backgroundColor="theme.colors.border">
        <MBox
          id="scroll-progress"
          :motionSurface="progress"
          :height="6"
          radius="sm"
          :backgroundColor="theme.colors.primary"
        />
      </MBox>
      <MText id="scroll-execution">{{ execution }}</MText>
      <MRow gap="sm" wrap>
        <MButton
          id="grow-intro"
          text="Grow the introduction"
          variant="secondary"
          @click="intro = intro === 240 ? 520 : 240"
        />
        <MButton
          id="grow-section"
          text="Grow the section"
          variant="secondary"
          @click="sectionHeight = sectionHeight === 520 ? 780 : 520"
        />
      </MRow>
      <MCard id="intro" :height="intro" padding="lg">
        <MText>Content above the section changes height.</MText>
      </MCard>
      <MBox id="scroll-section" :motionRegion="section" :height="sectionHeight">
        <MCard id="section-artwork" :motionSurface="artwork" padding="lg" gap="sm">
          <MText variant="heading">Section-linked artwork</MText>
          <MText tone="muted">It rises while its section crosses the viewport.</MText>
        </MCard>
      </MBox>
      <MCard id="diagnostic-card" :motionSurface="card" padding="lg" gap="sm">
        <MText variant="heading">Surface diagnostics</MText>
        <MButton id="pulse" text="Pulse the card" @click="pulse" />
        <MText id="conflict-name">{{ conflictName }}</MText>
        <MText id="conflict-element">{{ conflictElement }}</MText>
        <MText id="conflict-report" variant="caption">{{ report }}</MText>
      </MCard>
      <MSwitch v-model="observing" label="Observe the keyboard" />
      <MBox v-if="observing" :motionRegion="keyboardRegion">
        <MCard padding="lg" gap="sm">
          <MInput v-model="draft" label="Type here" />
          <MText id="keyboard-state">{{
            keyboard
              ? `${keyboard.backend} · ${keyboard.accuracy} · ${keyboard.visible ? 'visible' : 'hidden'} · ${Math.round(keyboard.height)}`
              : 'waiting'
          }}</MText>
        </MCard>
      </MBox>
      <MSwitch v-model="kept" label="Show the kept observer" />
      <KeepAlive><KeyboardProbe v-if="kept" /></KeepAlive>
      <MBox :height="900" />
    </MColumn>
  </MScreen>
</template>
