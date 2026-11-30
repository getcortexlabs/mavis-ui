<script setup lang="ts">
import { computed, markRaw, onBeforeUnmount, ref } from 'vue'
import {
  createMotionRegion,
  createMotionSurface,
  type MotionControlledPlayback,
  type MotionDiagnostics,
} from '@getcortexlabs/mavis-core/experimental'
import { useCatalogLocale } from '../locale'
import { replayCatalogDrag, type InspectSession, type InspectTools } from '../field/inspection'
const props = defineProps<{ tools: InspectTools }>()
const { locale } = useCatalogLocale()
const pt = computed(() => locale.value === 'pt')
const region = markRaw(createMotionRegion()),
  tile = markRaw(createMotionSurface()),
  replayTile = markRaw(createMotionSurface())
const mounted = ref(true),
  sample = ref(''),
  result = ref(''),
  code = ref(''),
  running = ref(false),
  controls = ref(false),
  diagnostics = ref('')
let session: InspectSession | undefined,
  motion: MotionControlledPlayback | undefined,
  removeTrack: (() => void) | undefined
let collector: MotionDiagnostics | undefined
const offRegion = region.onAvailable(() => {
  collector = region.diagnostics({
    development: true,
    identity: 'catalog-inspection',
    maxEvents: 32,
  })
  return () => {
    collector?.dispose()
    collector = undefined
  }
})
const off = props.tools.inspect(region, (tools) => {
  session = tools
  tools.watch('tile', tile)
  return () => {
    session = undefined
    controls.value = false
    removeTrack?.()
  }
})
const clearTile = tile.onAvailable(() => () => {
  removeTrack?.()
  motion = undefined
  controls.value = false
})
onBeforeUnmount(() => {
  off()
  offRegion()
  clearTile()
})
function start(duration = 1200, bounce = 0.1) {
  if (!session || !tile.available) return
  removeTrack?.()
  motion?.stop()
  motion = tile.animate({ x: [0, 120] }, { type: 'spring', duration, bounce })
  removeTrack = session.track('slide', motion)
  session.control('slide', 'pause')
  controls.value = true
  const current = motion
  void current.finished.then(() => {
    if (motion === current) controls.value = false
  })
}
function seek() {
  if (!session || !motion) return
  session.control('slide', 'seek', 0.5)
  sample.value = session.observe(null, 'seek')
  diagnostics.value = collector?.snapshot().identity || ''
}
function stop() {
  session?.control('slide', 'stop')
  controls.value = false
}
function tune() {
  session?.tune({ duration: 800, bounce: 0.2 }, (spring) => {
    start(spring.duration, spring.bounce)
    code.value =
      'tile.animate({ x: [0, 120] }, ' +
      JSON.stringify({ type: 'spring', duration: spring.duration, bounce: spring.bounce }) +
      ')'
  })
}
const readCost = ref(''),
  copyState = ref('')
function measure() {
  if (!session) return
  const now = () => globalThis.performance?.now() ?? Date.now()
  const start = now()
  for (let i = 0; i < 64; i++) session.read()
  readCost.value = '64 reads · ' + (now() - start).toFixed(2) + ' ms'
}
async function copy() {
  try {
    await props.tools.copyCode(code.value)
    copyState.value = pt.value ? 'Copiado' : 'Copied'
  } catch {
    copyState.value = pt.value ? 'Copie o exemplo acima.' : 'Select the example above to copy.'
  }
}
function disconnect() {
  off()
  diagnostics.value =
    collector && !collector.disposed ? collector.snapshot().identity + ' · active' : 'disposed'
}
async function replay() {
  if (running.value) return
  running.value = true
  try {
    const { passed, remainingResources, observations, errors } = await replayCatalogDrag(
      replayTile,
      props.tools.replay,
    )
    result.value = passed
      ? `${observations.length}/3 · ${remainingResources} resources`
      : errors.join(' ') || 'Checkpoint failed'
  } catch (error) {
    result.value = String(error)
  } finally {
    running.value = false
  }
}
</script>
<template>
  <m-screen scroll
    ><m-column padding="lg" gap="md">
      <m-text variant="title">{{ pt ? 'Inspeção de movimento' : 'Motion inspection' }}</m-text>
      <m-box :motionRegion="region" padding="md"
        ><m-column gap="md">
          <m-box
            v-if="mounted"
            id="inspect-tile"
            :motionSurface="tile"
            :width="54"
            :height="54"
            backgroundColor="#9158ad"
            radius="lg"
          />
          <m-row wrap gap="sm">
            <m-button id="inspect-start" @click="start()">{{
              pt ? 'Iniciar em pausa' : 'Start paused'
            }}</m-button>
            <m-button id="inspect-seek" :disabled="!controls" @click="seek">50%</m-button>
            <m-button
              id="inspect-play"
              :disabled="!controls"
              @click="session?.control('slide', 'play')"
              >{{ pt ? 'Continuar' : 'Play' }}</m-button
            >
            <m-button id="inspect-stop" :disabled="!controls" @click="stop">{{
              pt ? 'Parar' : 'Stop'
            }}</m-button>
            <m-button id="inspect-tune" @click="tune">{{
              pt ? 'Ajustar mola' : 'Apply spring'
            }}</m-button>
            <m-button id="inspect-remount" variant="secondary" @click="mounted = !mounted">{{
              pt ? 'Trocar alvo' : 'Toggle target'
            }}</m-button></m-row
          >
          <m-text id="inspect-sample" variant="caption">{{ sample }}</m-text
          ><m-row wrap gap="sm"
            ><m-button id="inspect-copy" variant="secondary" :disabled="!code" @click="copy">{{
              pt ? 'Copiar código' : 'Copy code'
            }}</m-button
            ><m-button id="inspect-measure" variant="secondary" @click="measure">{{
              pt ? 'Medir leituras' : 'Measure reads'
            }}</m-button></m-row
          >
          <m-text id="inspect-cost" variant="caption">{{ readCost }}</m-text
          ><m-text variant="caption">{{ copyState }}</m-text>
          <m-text id="inspect-code" variant="caption">{{ code }}</m-text>
          <m-text id="inspect-collector" variant="caption">{{ diagnostics }}</m-text>
          <m-box
            id="inspect-drag"
            :motionSurface="replayTile"
            :width="36"
            :height="36"
            backgroundColor="#437c90"
            radius="full"
          />
          <m-button id="inspect-replay" :disabled="running" @click="replay">{{
            pt ? 'Reproduzir arraste sintético' : 'Replay synthetic drag'
          }}</m-button>
          <m-button id="inspect-disconnect" variant="ghost" @click="disconnect">{{
            pt ? 'Encerrar inspeção' : 'End inspection'
          }}</m-button>
          <m-text id="inspect-outcome" variant="caption">{{ result }}</m-text>
        </m-column></m-box
      ></m-column
    ></m-screen
  >
</template>
