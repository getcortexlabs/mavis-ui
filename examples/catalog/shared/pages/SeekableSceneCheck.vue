<script setup lang="ts">
import { markRaw, onBeforeUnmount, ref } from 'vue'
import {
  createMotionRegion,
  createMotionSurface,
  whenMotionAvailable,
  type MotionControlledPlayback,
  type MotionValue,
} from '@getcortexlabs/mavis-core/experimental'
import { useCatalogLocale } from '../locale'

const { locale } = useCatalogLocale()
const t = (en: string, pt: string) => (locale.value === 'pt' ? pt : en)
const region = markRaw(createMotionRegion())
const cover = markRaw(createMotionSurface())
const stamp = markRaw(createMotionSurface())
const mounted = ref(true)
const status = ref('')
let playback: MotionControlledPlayback | undefined
let color: MotionValue | undefined
let previous: MotionControlledPlayback | undefined
let generation = 0
function read() {
  status.value = JSON.stringify({
    generation,
    paused: playback?.paused,
    progress: playback?.progress,
    value: color && !color.disposed ? color.get() : null,
  })
}
const release = whenMotionAvailable([region, cover, stamp], () => {
  generation++
  color = cover.motionValue(0)
  const paint = color.to([0, 1], ['#744fd7', '#ed7b45'])
  const binding = cover.bind({ backgroundColor: paint })
  const transition = { duration: 1600, ease: 'linear' as const }
  playback = region.seekableTimeline(
    [
      { target: cover, keyframes: { x: [-36, 36] }, transition },
      { value: color, keyframes: [0, 1], transition },
      {
        at: 400,
        steps: [
          {
            target: stamp,
            keyframes: { rotate: [-25, 25], opacity: [0.4, 1] },
            transition: { duration: 800, ease: 'linear' },
          },
        ],
      },
    ],
    { paused: true },
  )
  read()
  return () => {
    previous = playback
    playback?.stop()
    binding.dispose()
    paint.dispose()
    color?.dispose()
    playback = undefined
    color = undefined
    read()
  }
})
function play() {
  playback?.resume()
  read()
}
function pause() {
  playback?.pause()
  read()
}
function seek(progress: number) {
  if (!playback) return
  playback.pause()
  playback.progress = progress
  read()
}
function takeover() {
  cover.set({ x: 9 })
  color?.set(0.2)
  read()
}
function stale() {
  try {
    if (previous) previous.progress = 0.75
    status.value = 'unexpected'
  } catch {
    status.value = 'released'
  }
}
onBeforeUnmount(release)
</script>
<template>
  <MScreen scroll>
    <MColumn :motionRegion="region" padding="lg" gap="lg">
      <MText variant="overline" tone="primary">MAVIS / MOTION</MText>
      <MText variant="heading">{{ t('An edition in motion', 'Uma edição em movimento') }}</MText>
      <MBox :height="170" backgroundColor="#203032" radius="lg">
        <MColumn align="center" justify="center" gap="sm">
          <MBox
            v-if="mounted"
            id="scene-cover"
            :motionSurface="cover"
            :height="70"
            :width="138"
            radius="md"
            backgroundColor="#744fd7"
          />
          <MBox
            id="scene-stamp"
            :motionSurface="stamp"
            :height="16"
            :width="48"
            radius="full"
            backgroundColor="#ddebad"
          />
        </MColumn>
      </MBox>
      <MRow gap="sm" wrap>
        <MButton
          id="scene-play"
          :text="t('Play', 'Reproduzir')"
          @click="play"
        />
        <MButton
          id="scene-pause"
          variant="secondary"
          :text="t('Pause', 'Pausar')"
          @click="pause"
        />
        <MButton
          id="scene-start"
          variant="secondary"
          :text="t('Rewind', 'Voltar ao início')"
          @click="seek(0)"
        />
        <MButton
          id="scene-mid"
          variant="secondary"
          :text="t('Midpoint', 'Meio')"
          @click="seek(0.5)"
        />
        <MButton id="scene-end" variant="secondary" :text="t('End', 'Fim')" @click="seek(1)" />
      </MRow>
      <MRow gap="sm" wrap>
        <MButton
          id="scene-takeover"
          variant="ghost"
          :text="t('Replace position and color', 'Substituir posição e cor')"
          @click="takeover"
        />
        <MButton
          id="scene-toggle"
          variant="ghost"
          :text="mounted ? t('Unmount cover', 'Desmontar capa') : t('Mount cover', 'Montar capa')"
          @click="mounted = !mounted"
        />
        <MButton
          id="scene-stale"
          variant="ghost"
          :text="t('Check old scene', 'Verificar cena anterior')"
          @click="stale"
        />
        <MButton
          id="scene-read"
          variant="ghost"
          :text="t('Read scene', 'Ler cena')"
          @click="read"
        />
      </MRow>
      <MText id="scene-state" variant="caption" :text="status" />
    </MColumn>
  </MScreen>
</template>
