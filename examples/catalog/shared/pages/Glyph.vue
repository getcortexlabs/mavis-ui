<script setup lang="ts">
import { computed, markRaw, onBeforeUnmount, ref, watch } from 'vue'
import {
  createMotionSurface,
  type MotionControlledPlayback,
  type MotionDrawing,
  type MotionDrawingItem,
  type MotionPlayback,
  type MotionShape,
  type MotionSurface,
  type MotionTextGradientOptions,
} from '@getcortexlabs/mavis-core/experimental'
import { useMavisTheme } from '@getcortexlabs/mavis-core/vue'
import type { ChoiceValue } from '@getcortexlabs/mavis-core'
import { useCatalog } from '../context'
import { useCatalogLocale } from '../locale'
import ThemeSwitch from '../ThemeSwitch.vue'

const { navigation } = useCatalog(),
  { locale } = useCatalogLocale(),
  { theme } = useMavisTheme()
const pt = computed(() => locale.value === 'pt')
const dark = computed(() => theme.value.name === 'midnight')

const headline = computed(() =>
  pt.value
    ? ['A luz encontra as letras.', 'Cada palavra tem seu brilho.']
    : ['Light finds the letters.', 'Every word keeps its glow.'],
)
const line = ref(0),
  replay = ref(0),
  lumens = ref(1280)
const gradient = computed<MotionTextGradientOptions>(() => ({
  colors: dark.value ? ['#F2A9C8', '#ADC1FF', '#E9BF74'] : ['#B83670', '#4262C4', '#B8862E'],
  angle: 20,
  sheen: { color: dark.value ? '#FFFFFF' : '#FFF4FA', width: 0.28 },
}))

const bell = markRaw(createMotionSurface()),
  signal = markRaw(createMotionSurface()),
  spark = markRaw(createMotionSurface()),
  heart = markRaw(createMotionSurface())
const subscribed = ref(true),
  connecting = ref(false),
  held = ref(false),
  liked = ref(false),
  iconStatus = ref('ready')
let pulse: MotionPlayback | undefined, hold: MotionPlayback | undefined
function track(name: string, playback: MotionPlayback) {
  iconStatus.value = `${name}: playing`
  void playback.finished.then((completed) => {
    iconStatus.value = `${name}: ${completed ? 'completed' : 'stopped'}`
  })
  return playback
}
const ring = () => bell.available && track('bounce', bell.symbolEffect('bounce'))
function connect() {
  connecting.value = !connecting.value
  pulse?.stop()
  pulse = undefined
  if (connecting.value && signal.available)
    pulse = track('pulse', signal.symbolEffect('pulse', { repeat: true }))
}
function toggleHold() {
  held.value = !held.value
  hold?.stop()
  hold = undefined
  if (held.value && spark.available) hold = track('scale', spark.symbolEffect('scale'))
}
function like() {
  liked.value = !liked.value
  if (heart.available) track('bounce', heart.symbolEffect('bounce'))
}

const tab = ref<ChoiceValue | null>('shape')
const tabs = computed(() => [
  { value: 'shape' as const, label: pt.value ? 'Forma' : 'Shape' },
  { value: 'sky' as const, label: pt.value ? 'Constelação' : 'Constellation' },
])
const outline = markRaw(createMotionSurface({ lifetime: 'retained' })),
  sky = markRaw(createMotionSurface({ lifetime: 'retained' }))
const round = 'M50 8 C73 8 92 27 92 50 C92 73 73 92 50 92 C27 92 8 73 8 50 C8 27 27 8 50 8 Z'
const star = 'M50 2 C58 30 70 42 98 50 C70 58 58 70 50 98 C42 70 30 58 2 50 C30 42 42 30 50 2 Z'
let shape: MotionShape | undefined,
  trace: MotionControlledPlayback | undefined,
  outlineMotion: MotionSurface | undefined
const outlineShape = (motion: MotionSurface) =>
  motion.shape({
    d: starred.value ? star : round,
    viewBox: [0, 0, 100, 100],
    fill: dark.value ? '#3A2E5C' : '#F6DBED',
    stroke: dark.value ? '#F2A9C8' : '#B83670',
    strokeWidth: 3,
    lineCap: 'round',
    lineJoin: 'round',
  })
const starred = ref(false),
  shapeStatus = ref('ready'),
  shapeSetups = ref(0)
function draw() {
  if (!shape) return
  trace?.stop()
  shape.set({ strokeStart: 0, strokeEnd: 0 })
  trace = shape.animate({ strokeEnd: 1 }, { type: 'tween', duration: 2400, ease: 'easeInOut' })
  shapeStatus.value = 'playing'
  const current = trace
  void current.finished.then((completed) => {
    if (trace === current) shapeStatus.value = completed ? 'drawn' : 'stopped'
  })
}
function pauseDraw() {
  if (!trace || shapeStatus.value === 'drawn') return
  if (trace.paused) {
    trace.resume()
    shapeStatus.value = 'playing'
  } else {
    trace.pause()
    shapeStatus.value = 'paused'
  }
}
function morph() {
  starred.value = !starred.value
  shape?.animate(
    { d: starred.value ? star : round },
    { type: 'spring', duration: 900, bounce: 0.18 },
  )
}

let drawing: MotionDrawing | undefined
const skySetups = ref(0),
  seed = ref(7),
  skyItems = ref(0),
  overflow = ref('')
function random(state: { value: number }) {
  state.value = (state.value * 16807) % 2147483647
  return state.value / 2147483647
}
function constellation(from: number): MotionDrawingItem[] {
  const state = { value: from },
    stars: MotionDrawingItem[] = []
  const points: [number, number][] = []
  for (let index = 0; index < 96; index++) {
    const x = 8 + random(state) * 304,
      y = 8 + random(state) * 164
    points.push([x, y])
    stars.push({
      id: `star-${index}`,
      style: index % 9 === 0 ? 'bright' : 'star',
      kind: 'circle',
      cx: x,
      cy: y,
      radius: index % 9 === 0 ? 2.6 : 0.8 + random(state) * 1.2,
    })
  }
  const lines = [0, 9, 18, 27, 36, 45, 54, 63, 72].map((start, index) => {
    const a = points[start]!,
      b = points[start + 9] ?? points[0]!
    return {
      id: `line-${index}`,
      style: 'line',
      kind: 'path' as const,
      d: `M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}`,
    }
  })
  return [...lines, ...stars]
}
function shuffle() {
  if (!drawing) return
  seed.value = (seed.value * 31 + 11) % 997 || 7
  drawing.update(constellation(seed.value))
  skyItems.value = drawing.snapshot().items
}
function tooMany() {
  if (!drawing) return
  overflow.value = ''
  try {
    drawing.set({
      items: Array.from({ length: 1500 }, (_, index) => ({
        id: `dust-${index}`,
        style: 'star',
        kind: 'circle' as const,
        cx: index % 320,
        cy: (index * 7) % 180,
        radius: 0.6,
      })),
    })
  } catch (error) {
    if (!(error instanceof RangeError)) throw error
    overflow.value = pt.value
      ? 'Um desenho aceita até 1.024 itens. Resuma os dados ou divida o céu em partes.'
      : 'A drawing holds up to 1,024 items. Summarize the data or split the sky.'
  }
  skyItems.value = drawing.snapshot().items
}

const stop = [
  outline.use((motion) => {
    shapeSetups.value++
    outlineMotion = motion
    shape = outlineShape(motion)
    return () => {
      shape = outlineMotion = undefined
      trace = undefined
    }
  }),
  sky.use((motion) => {
    skySetups.value++
    drawing = motion.drawing({
      viewBox: [0, 0, 320, 180],
      items: constellation(seed.value),
      styles: {
        star: { fill: '#F6DBED' },
        bright: { fill: '#E9BF74' },
        line: { stroke: '#8E7CC3', strokeWidth: 0.7, lineCap: 'round' },
      },
    })
    skyItems.value = drawing.snapshot().items
    return () => {
      drawing = undefined
    }
  }),
]
watch(dark, () => {
  if (!outlineMotion || !shape) return
  trace?.stop()
  shape.dispose()
  shape = outlineShape(outlineMotion)
  if (shapeStatus.value !== 'ready') shapeStatus.value = 'drawn'
})
onBeforeUnmount(() => {
  pulse?.stop()
  hold?.stop()
  stop.forEach((off) => off())
})
</script>

<template>
  <m-screen scroll>
    <m-column padding="lg" gap="lg">
      <m-row justify="between"
        ><m-button variant="ghost" size="sm" @click="navigation.back('/showcase')"
          >← Showcase</m-button
        ><ThemeSwitch
      /></m-row>
      <m-text variant="overline" tone="accent">21 / GLYPH</m-text>
      <m-animated-text
        id="glyph-headline"
        :text="headline[line]!"
        variant="display"
        :gradient="gradient"
        :replayKey="replay"
      />
      <m-text tone="muted">{{
        pt
          ? 'Letras, ícones e traços que respondem a cada gesto.'
          : 'Letters, icons and strokes that answer every gesture.'
      }}</m-text>
      <m-row wrap gap="sm">
        <m-button id="glyph-replay" variant="secondary" @click="replay++">{{
          pt ? 'Mostrar de novo' : 'Play again'
        }}</m-button>
        <m-button id="glyph-line" variant="secondary" @click="line = line ? 0 : 1">{{
          pt ? 'Trocar a frase' : 'Change the line'
        }}</m-button>
      </m-row>
      <m-card gap="sm">
        <m-text variant="overline" tone="primary">{{
          pt ? 'LUZ DO ESTÚDIO' : 'STUDIO LIGHT'
        }}</m-text>
        <m-number-flow
          id="glyph-lumens"
          :value="lumens"
          :locale="pt ? 'pt-BR' : 'en-US'"
          :label="pt ? 'Lúmens' : 'Lumens'"
          variant="display"
          trend
        />
        <m-row wrap gap="sm">
          <m-button id="glyph-brighter" size="sm" @click="lumens += 240">{{
            pt ? 'Mais luz' : 'Brighter'
          }}</m-button>
          <m-button id="glyph-dimmer" size="sm" variant="secondary" @click="lumens -= 180">{{
            pt ? 'Menos luz' : 'Dimmer'
          }}</m-button>
        </m-row>
      </m-card>

      <m-card gap="md">
        <m-text variant="overline" tone="primary">{{
          pt ? 'ÍCONES QUE RESPONDEM' : 'ICONS THAT ANSWER'
        }}</m-text>
        <m-row wrap gap="lg" align="center">
          <m-icon
            id="glyph-bell"
            :name="subscribed ? 'bell' : 'bell-off'"
            :systemName="subscribed ? 'bell' : 'bell.slash'"
            replace
            :motionSurface="bell"
            :size="40"
            tone="primary"
            :label="
              subscribed
                ? pt
                  ? 'Avisos ligados'
                  : 'Notifications on'
                : pt
                  ? 'Avisos desligados'
                  : 'Notifications off'
            "
          />
          <m-icon
            id="glyph-signal"
            name="wifi"
            systemName="wifi"
            :motionSurface="signal"
            :size="40"
            :tone="connecting ? 'accent' : 'muted'"
            :label="
              connecting ? (pt ? 'Conectando' : 'Connecting') : pt ? 'Sem conexão' : 'Offline'
            "
          />
          <m-icon
            id="glyph-spark"
            name="sparkles"
            systemName="sparkles"
            :motionSurface="spark"
            :size="40"
            tone="primary"
            :label="pt ? 'Destaque' : 'Highlight'"
          />
        </m-row>
        <m-row wrap gap="sm">
          <m-button id="glyph-subscribe" size="sm" @click="subscribed = !subscribed">{{
            subscribed ? (pt ? 'Silenciar' : 'Mute') : pt ? 'Ativar avisos' : 'Turn on'
          }}</m-button>
          <m-button id="glyph-ring" size="sm" variant="secondary" @click="ring">{{
            pt ? 'Tocar' : 'Ring'
          }}</m-button>
          <m-button id="glyph-connect" size="sm" variant="secondary" @click="connect">{{
            connecting ? (pt ? 'Parar' : 'Stop') : pt ? 'Conectar' : 'Connect'
          }}</m-button>
          <m-button id="glyph-hold" size="sm" variant="secondary" @click="toggleHold">{{
            held ? (pt ? 'Soltar' : 'Release') : pt ? 'Segurar destaque' : 'Hold highlight'
          }}</m-button>
        </m-row>
        <m-button id="glyph-like" :variant="liked ? 'primary' : 'secondary'" @click="like">
          <template #leading
            ><m-icon
              name="heart"
              systemName="heart.fill"
              :motionSurface="heart"
              :tone="liked ? 'onPrimary' : 'primary'"
          /></template>
          {{ liked ? (pt ? 'Você curtiu' : 'You like this') : pt ? 'Curtir' : 'Like' }}
        </m-button>
        <m-text id="glyph-icon-status" variant="caption" tone="muted">{{ iconStatus }}</m-text>
      </m-card>

      <m-card gap="md">
        <m-text variant="overline" tone="primary">{{
          pt ? 'TRAÇOS QUE FICAM' : 'STROKES THAT STAY'
        }}</m-text>
        <m-tabs
          v-model="tab"
          :tabs="tabs"
          :label="pt ? 'Desenhos' : 'Drawings'"
          keepAlive
          #default="{ value }"
        >
          <m-column v-if="value === 'shape'" gap="md" padding="md">
            <m-box
              id="glyph-shape"
              :motionSurface="outline"
              :width="180"
              :height="180"
              :accessibilityHidden="true"
            />
            <m-row wrap gap="sm">
              <m-button id="glyph-draw" size="sm" @click="draw">{{
                pt ? 'Desenhar' : 'Draw'
              }}</m-button>
              <m-button id="glyph-pause" size="sm" variant="secondary" @click="pauseDraw">{{
                shapeStatus === 'paused' ? (pt ? 'Continuar' : 'Resume') : pt ? 'Pausar' : 'Pause'
              }}</m-button>
              <m-button id="glyph-morph" size="sm" variant="secondary" @click="morph">{{
                starred ? (pt ? 'Arredondar' : 'Soften') : pt ? 'Virar estrela' : 'Make a star'
              }}</m-button>
            </m-row>
            <m-text id="glyph-shape-status" variant="caption" tone="muted"
              >{{ shapeStatus }} · {{ shapeSetups }}</m-text
            >
          </m-column>
          <m-column v-else gap="md" padding="md">
            <m-box
              id="glyph-sky"
              :motionSurface="sky"
              :height="180"
              radius="md"
              backgroundColor="#1B1530"
              :accessibilityHidden="true"
            />
            <m-row wrap gap="sm">
              <m-button id="glyph-shuffle" size="sm" @click="shuffle">{{
                pt ? 'Novo céu' : 'New sky'
              }}</m-button>
              <m-button id="glyph-overflow" size="sm" variant="secondary" @click="tooMany">{{
                pt ? 'Tentar 1.500 estrelas' : 'Try 1,500 stars'
              }}</m-button>
            </m-row>
            <m-text id="glyph-sky-status" variant="caption" tone="muted"
              >{{ skyItems }} · {{ skySetups }}</m-text
            >
            <m-text v-if="overflow" id="glyph-overflow-message" variant="caption" tone="danger">{{
              overflow
            }}</m-text>
          </m-column>
        </m-tabs>
      </m-card>
    </m-column>
  </m-screen>
</template>
