<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue'
import {
  directSharedEntry,
  type SharedNavigationEntry,
} from '@getcortexlabs/mavis-core/experimental'
import { useCatalog } from '../context'
import { useCatalogLocale } from '../locale'
import { allowsPostcardReturn, postcardPhotos, postcardTag, realizePostcard } from '../postcards'

const props = defineProps<{ id: string }>()
const { postcards, navigation } = useCatalog()
const { locale } = useCatalogLocale()
const pt = computed(() => locale.value === 'pt')
watch(
  () => props.id,
  (id) => {
    if (postcards.key.value !== undefined && postcards.key.value !== id) {
      postcards.entry.value?.dispose()
      postcards.entry.value = undefined
      postcards.key.value = undefined
      postcards.refuse.value = false
    }
  },
  { immediate: true, flush: 'sync' },
)
const photo = computed(() => postcardPhotos[props.id])
const removed = computed(() => !postcards.order.value.includes(props.id))
let direct: SharedNavigationEntry | undefined
function directReturn() {
  const key = props.id
  const previous = postcards.entry.value
  if (direct && direct === previous && direct.state === 'idle') return direct
  previous?.dispose()
  const entry = directSharedEntry(
    {
      tag: postcardTag(key),
      key,
      region: postcards.region,
      gesture: 'photo',
      async back({ signal }) {
        if (signal.aborted || !allowsPostcardReturn(postcards)) return false
        const result = await navigation.back('/showcase/postcards', { animated: false })
        if (signal.aborted || result === false || result instanceof Error) return false
        return !signal.aborted
      },
      realize: (context) => realizePostcard(postcards, entry, context),
      onState(state) {
        if (state === 'returned' && entry === postcards.entry.value) postcards.focus.value?.()
      },
    },
    globalThis,
    'idle',
  )
  direct = entry
  postcards.entry.value = entry
  return entry
}
onBeforeUnmount(() => {
  if (direct?.state === 'idle') direct.dispose()
})
function back() {
  const entry = postcards.entry.value
  if (entry?.state === 'disposed' || !entry) directReturn().back()
  else entry.back()
}
function move() {
  postcards.order.value = [...postcards.order.value.filter((id) => id !== props.id), props.id]
}
</script>
<template>
  <m-screen scroll>
    <m-column padding="lg" gap="md">
      <m-text variant="overline" tone="primary">POSTCARDS</m-text>
      <template v-if="photo">
        <m-text as="h1" variant="title">{{ pt ? photo.pt : photo.en }}</m-text>
        <m-box
          id="postcard-photo-surface"
          :motionRegion="postcards.region"
          :sharedTag="postcardTag(id)"
        >
          <m-image
            id="postcard-photo"
            :returnEntry="postcards.entry.value"
            :src="photo.src"
            :alt="pt ? photo.pt : photo.en"
            :height="235"
            :zoom="4"
            fit="cover"
            reveal="none"
          />
        </m-box>
        <m-text tone="muted">{{
          pt
            ? 'Amplie com dois dedos. No tamanho original, puxe a foto para baixo para voltar.'
            : 'Pinch to zoom. At the original size, pull the picture down to return.'
        }}</m-text>
        <m-button id="postcard-back" @click="back">{{
          pt ? 'Voltar aos cartões' : 'Back to postcards'
        }}</m-button>
        <m-row gap="sm" wrap>
          <m-button id="postcard-veto" variant="ghost" @click="postcards.refuse.value = true">{{
            pt ? 'Manter esta foto aberta' : 'Keep this photo open'
          }}</m-button>
          <m-button id="postcard-move" variant="ghost" :disabled="removed" @click="move">{{
            pt ? 'Mover para o fim' : 'Move to end'
          }}</m-button>
          <m-button
            id="postcard-remove"
            variant="ghost"
            :disabled="removed"
            @click="postcards.order.value = postcards.order.value.filter((key) => key !== id)"
            >{{ pt ? 'Remover da coleção' : 'Remove from collection' }}</m-button
          >
        </m-row>
        <m-text v-if="postcards.refuse.value" variant="caption">{{
          pt
            ? 'O próximo retorno manterá a foto aberta.'
            : 'The next return will keep this photo open.'
        }}</m-text>
      </template>
      <m-button v-else @click="back">{{
        pt ? 'Voltar aos cartões' : 'Back to postcards'
      }}</m-button>
    </m-column>
  </m-screen>
</template>
