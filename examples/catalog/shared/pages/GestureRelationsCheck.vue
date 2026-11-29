<script setup lang="ts">
import { markRaw, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ChoiceValue, SwipeAction, SwipeSide } from '@getcortexlabs/mavis-core'
import {
  createMotionGesture,
  createMotionSurface,
  relateMotionGestures,
  type MotionBinding,
  type MotionDrag,
  type MotionGesture,
  type MotionGestureRelationKind,
  type MotionGestureRelations,
} from '@getcortexlabs/mavis-core/experimental'
import { mountains, lake, coast } from '../atlas/photos'
import { useCatalogLocale } from '../locale'

type Mode = 'inner' | 'outer'
const { locale } = useCatalogLocale()
const pt = () => locale.value === 'pt'
const t = (en: string, br: string) => (pt() ? br : en)

const tray = markRaw(createMotionSurface())
const card = markRaw(createMotionSurface())
const mode = ref<Mode>('inner')
const moves = ref({ tray: 0, card: 0 })
const relation = ref('none')
const ready = ref(0)
let trayDrag: MotionDrag | undefined, cardDrag: MotionDrag | undefined
let link: MotionBinding | undefined

const relate = () => {
  link?.dispose()
  link = undefined
  relation.value = 'none'
  if (!trayDrag || !cardDrag || trayDrag.disposed || cardDrag.disposed) return
  const pairs: Record<Mode, [MotionDrag, MotionDrag, MotionGestureRelationKind]> = {
    inner: [trayDrag, cardDrag, 'waitFor'],
    outer: [cardDrag, trayDrag, 'waitFor'],
  }
  const [gesture, other, kind] = pairs[mode.value]
  link = relateMotionGestures([{ gesture, other, relation: kind }])
  relation.value = mode.value
}
const stops = [
  tray.use((motion) => {
    trayDrag = motion.drag({
      axis: 'x',
      bounds: { left: -140, right: 140 },
      snap: { x: [0] },
      rubberband: true,
      onMove: () => moves.value.tray++,
    })
    ready.value++
    return () => {
      trayDrag = undefined
      relation.value = 'none'
    }
  }),
  card.use((motion) => {
    cardDrag = motion.drag({
      axis: 'x',
      bounds: { left: -90, right: 90 },
      snap: { x: [0] },
      rubberband: true,
      onMove: () => moves.value.card++,
    })
    ready.value++
    return () => {
      cardDrag = undefined
      relation.value = 'none'
    }
  }),
]
watch([mode, ready], relate, { flush: 'post' })
const choose = (value: Mode) => {
  mode.value = value
  moves.value = { tray: 0, card: 0 }
}

const sheetGesture = markRaw(createMotionGesture())
const photoGesture = markRaw(createMotionGesture())
const photoLink: MotionGestureRelations = relateMotionGestures([
  { gesture: sheetGesture, other: photoGesture, relation: 'waitFor', otherKind: 'pan' },
  { gesture: photoGesture, kind: 'pinch', other: sheetGesture, relation: 'block' },
])
const photos = [mountains, lake, coast]
const photoIndex = ref(0)
const photoOpen = ref(false)
const photoState = ref('waiting')

const slides = [
  { id: 'harbor', en: 'Harbor walk', br: 'Caminhada no porto', photo: coast },
  { id: 'ridge', en: 'Ridge at dawn', br: 'Serra ao amanhecer', photo: mountains },
  { id: 'still', en: 'Still water', br: 'Água parada', photo: lake },
]
const carouselGesture = markRaw(createMotionGesture())
const slide = ref<ChoiceValue | null>('harbor')
const opened = ref<string[]>([])

const listGesture = markRaw(createMotionGesture())
const rows = ref([
  { id: 'pack', en: 'Pack the tent', br: 'Arrumar a barraca' },
  { id: 'map', en: 'Print the trail map', br: 'Imprimir o mapa da trilha' },
  { id: 'water', en: 'Fill the water bottles', br: 'Encher as garrafas' },
])
type Row = (typeof rows.value)[number]
const rowLabel = (item: unknown) => t((item as Row).en, (item as Row).br)
const rowGestures = new Map<string, MotionGesture>()
const rowGesture = (id: string) => {
  let gesture = rowGestures.get(id)
  if (!gesture) rowGestures.set(id, (gesture = markRaw(createMotionGesture())))
  return gesture
}
const sides = ref<Record<string, SwipeSide>>({})
const done = ref<string[]>([])
const reorders = ref(0)
const actions = (): SwipeAction[] => [{ value: 'done', label: t('Done', 'Feito'), icon: 'check' }]
let rowLink: MotionGestureRelations | undefined
const relateRows = () => {
  rowLink?.dispose()
  rowLink = rows.value.length
    ? relateMotionGestures(
        rows.value.map((row) => ({
          gesture: listGesture,
          kind: 'longPress' as const,
          other: rowGesture(row.id),
          relation: 'block' as const,
        })),
      )
    : undefined
}
watch(() => rows.value.map((row) => row.id).join(), relateRows, { immediate: true })
function open(id: string, side: SwipeSide) {
  sides.value = { ...sides.value, [id]: side }
}
function finish(id: string) {
  done.value = [...done.value, id]
  sides.value = { ...sides.value, [id]: null }
}

const linkState = ref({ photo: false, rows: false })
let refresh: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  refresh = setInterval(() => {
    linkState.value = { photo: photoLink.connected, rows: Boolean(rowLink?.connected) }
  }, 200)
})
onBeforeUnmount(() => {
  clearInterval(refresh)
  link?.dispose()
  photoLink.dispose()
  rowLink?.dispose()
  stops.forEach((stop) => stop())
})
</script>
<template>
  <m-screen scroll>
    <m-column padding="lg" gap="lg">
      <m-column gap="xs">
        <m-text variant="overline" tone="primary">{{
          t('ONE TOUCH, ONE WINNER', 'UM TOQUE, UM VENCEDOR')
        }}</m-text>
        <m-text as="h1" variant="title">{{
          t('Two drags, one touch', 'Dois gestos, um toque')
        }}</m-text>
        <m-text tone="muted">{{
          t(
            'The card sits inside the tray. Choose who answers first when you drag the card.',
            'O cartão fica dentro da bandeja. Escolha quem responde primeiro quando você arrasta o cartão.',
          )
        }}</m-text>
      </m-column>
      <m-segmented-control
        :label="t('Who answers', 'Quem responde')"
        :modelValue="mode"
        :options="[
          { value: 'inner', label: t('Card first', 'Cartão primeiro') },
          { value: 'outer', label: t('Tray first', 'Bandeja primeiro') },
        ]"
        @update:modelValue="(value) => choose(value as Mode)"
      />
      <m-box
        id="relation-tray"
        :motionSurface="tray"
        padding="lg"
        radius="lg"
        backgroundColor="#DCE6DF"
      >
        <m-column gap="md">
          <m-text variant="overline">{{ t('TRAY', 'BANDEJA') }}</m-text>
          <m-box
            id="relation-card"
            :motionSurface="card"
            padding="lg"
            radius="lg"
            backgroundColor="#4262C4"
            :height="120"
          >
            <m-text variant="heading" :style="{ color: '#FFFFFF' }">{{
              t('Drag the card', 'Arraste o cartão')
            }}</m-text>
          </m-box>
        </m-column>
      </m-box>
      <m-text id="relation-state" :accessibilityHidden="true"
        >{{ relation }} · tray {{ moves.tray }} · card {{ moves.card }}</m-text
      >

      <m-separator />
      <m-column gap="xs">
        <m-text variant="overline" tone="primary">{{
          t('01 / A PHOTO IN A SHEET', '01 / UMA FOTO NA FOLHA')
        }}</m-text>
        <m-text variant="heading">{{
          t('Pull the sheet, or explore the photo.', 'Puxe a folha ou explore a foto.')
        }}</m-text>
        <m-text tone="muted">{{
          t(
            'At its smallest the photo lets a downward drag move the sheet. Double-tap or pinch to zoom: then dragging pans the photo, and a pinch always wins.',
            'No menor tamanho, a foto deixa um arraste para baixo mover a folha. Toque duas vezes ou faça pinça para ampliar: aí arrastar move a foto, e a pinça sempre vence.',
          )
        }}</m-text>
      </m-column>
      <m-button
        id="relation-open-photo"
        icon="image"
        :text="t('Open the photo', 'Abrir a foto')"
        @click="photoOpen = true"
      />
      <m-text id="relation-photo-link" variant="caption" tone="muted" :accessibilityHidden="true">{{
        linkState.photo ? 'photo connected' : 'photo waiting'
      }}</m-text>
      <m-sheet
        v-model:open="photoOpen"
        :title="t('Above the clouds', 'Acima das nuvens')"
        :closeLabel="t('Close', 'Fechar')"
        :gesture="sheetGesture"
      >
        <m-image
          id="relation-photo"
          :src="photos[photoIndex]!"
          :alt="t('A mountain ridge above the clouds', 'Uma serra acima das nuvens')"
          :aspectRatio="4 / 3"
          :zoom="3"
          :gesture="photoGesture"
          @load="photoState = 'ready'"
        />
        <m-row gap="sm" wrap>
          <m-button
            id="relation-swap-photo"
            variant="secondary"
            icon="refresh-cw"
            :text="t('Another photo', 'Outra foto')"
            @click="photoIndex = (photoIndex + 1) % photos.length"
          />
          <m-text variant="caption" tone="muted" :accessibilityHidden="true">{{
            photoState
          }}</m-text>
        </m-row>
      </m-sheet>

      <m-separator />
      <m-column gap="xs">
        <m-text variant="overline" tone="primary">{{
          t('02 / CARDS IN A CAROUSEL', '02 / CARTÕES NUM CARROSSEL')
        }}</m-text>
        <m-text variant="heading">{{
          t(
            'Drag the photo to travel. Tap Open to go.',
            'Arraste a foto para viajar. Toque em Abrir para ir.',
          )
        }}</m-text>
        <m-text tone="muted">{{
          t(
            'The photo belongs to the carousel and the button to the trip, so a drag never opens a trip and a tap on Open never slides.',
            'A foto é do carrossel e o botão é da viagem, então um arraste nunca abre uma viagem e um toque em Abrir nunca desliza.',
          )
        }}</m-text>
      </m-column>
      <m-carousel
        id="relation-carousel"
        v-model="slide"
        :items="slides"
        :label="t('Trips', 'Viagens')"
        :gesture="carouselGesture"
        :previousLabel="t('Previous trip', 'Viagem anterior')"
        :nextLabel="t('Next trip', 'Próxima viagem')"
        :slideLabel="t('Trip', 'Viagem')"
      >
        <template #default="{ item }">
          <m-card :id="`relation-slide-${item.id}`" padding="none">
            <m-image
              :src="item.photo"
              :alt="t(item.en, item.br)"
              :aspectRatio="16 / 10"
              radius="none"
            />
            <m-row padding="md" gap="sm" align="center" justify="between">
              <m-text variant="heading" :shrink="1">{{ t(item.en, item.br) }}</m-text>
              <m-button
                :id="`relation-open-${item.id}`"
                size="sm"
                variant="secondary"
                :text="t('Open', 'Abrir')"
                :accessibilityLabel="`${t('Open', 'Abrir')} ${t(item.en, item.br)}`"
                @click="opened = [...opened, item.id]"
              />
            </m-row>
          </m-card>
        </template>
      </m-carousel>
      <m-text
        id="relation-carousel-state"
        variant="caption"
        tone="muted"
        :accessibilityHidden="true"
        >{{ slide }} · opened {{ opened.join(',') || '—' }}</m-text
      >

      <m-separator />
      <m-column gap="xs">
        <m-text variant="overline" tone="primary">{{
          t('03 / A LIST THAT SWIPES', '03 / UMA LISTA QUE DESLIZA')
        }}</m-text>
        <m-text variant="heading">{{
          t(
            'Hold the handle to reorder. Swipe to finish.',
            'Segure a alça para reordenar. Deslize para concluir.',
          )
        }}</m-text>
        <m-text tone="muted">{{
          t(
            'The reorder wins over a swipe on the same row, so a held row never opens its actions halfway.',
            'Reordenar vence o deslizar na mesma linha, então uma linha segurada nunca abre as ações pela metade.',
          )
        }}</m-text>
      </m-column>
      <m-sortable-list
        id="relation-list"
        v-model="rows"
        :label="t('Trip checklist', 'Lista da viagem')"
        :itemLabel="rowLabel"
        :height="340"
        :gesture="listGesture"
        :handleLabel="t('Reorder', 'Reordenar')"
        :moveUpLabel="t('Move up', 'Mover para cima')"
        :moveDownLabel="t('Move down', 'Mover para baixo')"
        @reorder="reorders++"
      >
        <template #default="{ item }">
          <m-swipe-actions
            :modelValue="sides[item.id] ?? null"
            :label="t(item.en, item.br)"
            :end="actions()"
            :gesture="rowGesture(item.id)"
            :actionWidth="88"
            :actionsLabel="t('Actions', 'Ações')"
            :closeLabel="t('Close actions', 'Fechar ações')"
            @update:modelValue="(value) => open(item.id, value)"
            @action="finish(item.id)"
          >
            <m-row gap="sm" align="center">
              <m-icon
                :name="done.includes(item.id) ? 'circle-check' : 'circle'"
                :tone="done.includes(item.id) ? 'success' : 'muted'"
              />
              <m-text :id="`relation-row-${item.id}`" weight="600">{{
                t(item.en, item.br)
              }}</m-text>
            </m-row>
          </m-swipe-actions>
        </template>
      </m-sortable-list>
      <m-text id="relation-list-state" variant="caption" tone="muted" :accessibilityHidden="true"
        >{{ rows.map((row) => row.id).join(',') }} · reorders {{ reorders }} · done
        {{ done.join(',') || '—' }} ·
        {{ linkState.rows ? 'rows connected' : 'rows waiting' }}</m-text
      >
    </m-column>
  </m-screen>
</template>
