<script setup lang="ts">
import { KeepAlive, markRaw, onBeforeUnmount, ref } from 'vue'
import {
  createMotionSurface,
  type MotionSensor,
  type MotionSensorReplay,
} from '@getcortexlabs/mavis-core/experimental'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import { checkReplayOwnership } from '../field/replay-check'
import FieldScene from '../field/FieldScene.vue'
import { useCatalog } from '../context'
const { navigation } = useCatalog()
const { theme } = useMavisTheme()
const active = ref(true)

const checking = ref(false),
  replayResult = ref('')
const turned = markRaw(createMotionSurface()),
  bystander = markRaw(createMotionSurface()),
  screen = markRaw(createMotionSurface()),
  device = markRaw(createMotionSurface())
const states = ref({ turned: 'idle', bystander: 'idle' }),
  outcome = ref(''),
  error = ref('')
let rotation: MotionSensor | undefined,
  pulls: MotionSensor[] = [],
  manual: MotionSensorReplay | undefined
const turn = (degrees: number) => {
  const half = (degrees * Math.PI) / 360
  return [0, 0, Math.sin(half), Math.cos(half)]
}
const stops = [
  turned.use((value) => {
    rotation = value.sensor('rotation', {
      onStatus: (status) => (states.value = { ...states.value, turned: status }),
    })
    value.bind({ rotate: rotation.z.to([-Math.PI, Math.PI], [-180, 180]) })
    return () => (rotation = undefined)
  }),
  bystander.use((value) => {
    const other = value.sensor('rotation', {
      onStatus: (status) => (states.value = { ...states.value, bystander: status }),
    })
    value.bind({ rotate: other.z.to([-Math.PI, Math.PI], [-180, 180]) })
  }),
  screen.use((value) => {
    const pull = value.sensor('gravity', { coordinates: 'interface' })
    pulls[0] = pull
    value.bind({ x: pull.x.to([-9.80665, 9.80665], [-56, 56]) })
  }),
  device.use((value) => {
    const pull = value.sensor('gravity', { coordinates: 'device' })
    pulls[1] = pull
    value.bind({ x: pull.x.to([-9.80665, 9.80665], [-56, 56]) })
  }),
]
onBeforeUnmount(() => stops.forEach((stop) => stop()))

function attempt(work: () => void) {
  error.value = ''
  try {
    work()
  } catch (problem) {
    error.value = (problem as Error).message
  }
}
async function checkOwnership() {
  if (checking.value) return
  checking.value = true
  replayResult.value = ''
  try {
    const checks = await checkReplayOwnership(turned, bystander)
    replayResult.value = checks.join(' · ')
  } catch (problem) {
    replayResult.value = 'Failed: ' + String(problem)
  } finally {
    checking.value = false
  }
}
function startManual() {
  attempt(() => {
    manual = rotation!.replay(
      [
        { time: 0, values: turn(0) },
        { time: 100, values: turn(60) },
        { time: 200, values: turn(60) },
        { time: 300, values: turn(90) },
      ],
      { manual: true },
    )
    void manual.finished.then((completed) => (outcome.value = completed ? 'finished' : 'stopped'))
  })
}
function advance(time: number) {
  attempt(() => manual?.advanceTo(time))
}
function sideways() {
  attempt(() => {
    for (const pull of pulls)
      pull.replay([
        { time: 0, values: [0, -9.80665, 0], orientation: 90 },
        { time: 16, values: [0, -9.80665, 0], orientation: 90 },
      ])
  })
}
</script>
<template>
  <m-screen scroll
    ><m-column padding="lg" gap="md">
      <m-row gap="sm" wrap>
        <m-button id="field-check-toggle" @click="active = !active">{{
          active ? 'Deactivate' : 'Activate'
        }}</m-button>
        <m-button id="field-check-leave" variant="secondary" @click="navigation.push('/showcase')"
          >Leave</m-button
        >
      </m-row>
      <m-text variant="title">Synthetic sensor fixtures</m-text>
      <m-row gap="lg" padding="lg" :backgroundColor="theme.colors.elevated" radius="lg">
        <m-box
          id="sensor-turned"
          :motionSurface="turned"
          :width="48"
          :height="48"
          :backgroundColor="theme.colors.primary"
          radius="md"
        />
        <m-box
          id="sensor-bystander"
          :motionSurface="bystander"
          :width="48"
          :height="48"
          :backgroundColor="theme.colors.accent"
          radius="md"
        />
        <m-box
          id="sensor-interface"
          :motionSurface="screen"
          :width="24"
          :height="24"
          :backgroundColor="theme.colors.text"
          radius="full"
        />
        <m-box
          id="sensor-device"
          :motionSurface="device"
          :width="24"
          :height="24"
          :backgroundColor="theme.colors.muted"
          radius="full"
        />
      </m-row>
      <m-row gap="sm" wrap>
        <m-button id="sensor-manual" @click="startManual">Manual replay</m-button>
        <m-button id="sensor-advance-0" variant="secondary" @click="advance(0)">0 ms</m-button>
        <m-button id="sensor-recenter" variant="secondary" @click="rotation?.recenter()"
          >Recenter</m-button
        >
        <m-button id="sensor-advance-100" variant="secondary" @click="advance(100)"
          >100 ms</m-button
        >
        <m-button id="sensor-advance-200" variant="secondary" @click="advance(200)"
          >200 ms</m-button
        >
        <m-button id="sensor-advance-300" variant="secondary" @click="advance(300)"
          >300 ms</m-button
        >
        <m-button id="sensor-stop" variant="ghost" @click="manual?.stop()">Stop</m-button>
        <m-button id="sensor-sideways" variant="ghost" @click="sideways">Sideways</m-button>
      </m-row>
      <m-button id="sensor-ownership" :disabled="checking" @click="checkOwnership"
        >Check replay ownership</m-button
      >
      <m-text id="sensor-ownership-result" variant="caption">{{ replayResult }}</m-text>
      <m-text id="sensor-states" variant="caption"
        >{{ states.turned }} / {{ states.bystander }}</m-text
      >
      <m-text id="sensor-outcome" variant="caption">{{ outcome }}</m-text>
      <m-text id="sensor-error" variant="caption">{{ error }}</m-text>
      <KeepAlive><FieldScene v-if="active" /></KeepAlive> </m-column
  ></m-screen>
</template>
