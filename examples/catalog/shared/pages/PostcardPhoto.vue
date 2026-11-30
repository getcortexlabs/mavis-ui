<script setup lang="ts">
import { computed, watch } from 'vue'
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
let returning = false
async function back() {
  const entry = postcards.entry.value
  if (entry && entry.state !== 'disposed') {
    entry.back()
    return
  }
  // Putting a NativeScript Frame in the background disposes its visual entry.
  // A fresh Back activation still owns its guard, route and collection focus.
  if (returning || !allowsPostcardReturn(postcards)) return
  returning = true
  const key = props.id
  try {
    const result = await navigation.back('/showcase/postcards', { animated: false })
    if (!entry || result === false || result instanceof Error || entry !== postcards.entry.value)
      return
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 1500)
    try {
      await realizePostcard(postcards, entry, {
        key,
        tag: postcardTag(key),
        signal: controller.signal,
      })
      if (entry === postcards.entry.value) postcards.focus.value?.()
    } finally {
      clearTimeout(timeout)
    }
  } finally {
    returning = false
  }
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
        <m-box :motionRegion="postcards.region">
          <m-image
            id="postcard-photo"
            :sharedTag="postcardTag(id)"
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
