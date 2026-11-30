<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watchEffect } from 'vue'
import type { VirtualListHandle } from '@getcortexlabs/mavis-core'
import { useSharedNavigation } from '@getcortexlabs/mavis-core/vue'
import { useCatalog } from '../context'
import { useCatalogLocale } from '../locale'
import { allowsPostcardReturn, postcardPhotos, postcardTag, realizePostcard } from '../postcards'
import PostcardThumbnail from '../PostcardThumbnail.vue'

const { postcards, navigation } = useCatalog()
const { locale } = useCatalogLocale()
const pt = computed(() => locale.value === 'pt')
const shared = useSharedNavigation()
const list = ref<VirtualListHandle>()
const fallbackId = 'postcards-restore-order'
const focus = navigation.useReturnFocus?.(() => {
  const key = postcards.key.value
  return key && postcards.order.value.includes(key) && postcards.result.value !== 'unavailable'
    ? { list: 'postcards-list', tag: postcardTag(key) }
    : undefined
}, fallbackId)
if (focus) postcards.focus.value = focus
const items = computed(() => postcards.order.value.map((id) => ({ id, ...postcardPhotos[id]! })))
watchEffect(() => {
  if (list.value) postcards.list.value = list.value
})
onBeforeUnmount(() => {
  if (postcards.list.value === list.value) postcards.list.value = undefined
  if (postcards.focus.value === focus) postcards.focus.value = undefined
})

async function restore() {
  postcards.order.value = ['mountains', 'lake', 'coast']
  postcards.result.value = undefined
  await nextTick()
  list.value?.scrollToIndex(0)
}

function open(id: string) {
  const previous = postcards.entry.value
  if (previous && ['opening', 'tracking', 'returning'].includes(previous.state)) return
  previous?.dispose()
  postcards.result.value = undefined
  postcards.key.value = id
  postcards.refuse.value = false
  const entry = shared.entry({
    key: id,
    tag: postcardTag(id),
    gesture: 'photo',
    region: postcards.region,
    fallbackFocusId: fallbackId,
    onState(state) {
      if (state === 'returned') postcards.focus.value?.()
    },
    async back(opts) {
      if (opts.signal.aborted || !allowsPostcardReturn(postcards)) return false
      return navigation.back('/showcase/postcards', opts)
    },
    realize: (context) => realizePostcard(postcards, entry, context),
  })
  postcards.entry.value = entry
  void entry.open((opts) =>
    opts.signal.aborted ? false : navigation.push('/showcase/postcards/' + id, opts),
  )
}
</script>
<template>
  <m-screen scroll>
    <m-column padding="lg" gap="md">
      <m-text variant="overline" tone="primary">POSTCARDS</m-text>
      <m-text as="h1" variant="title">{{
        pt ? 'Coleção de cartões' : 'Postcard collection'
      }}</m-text>
      <m-text tone="muted">{{
        pt ? 'Escolha uma fotografia para ver de perto.' : 'Choose a photograph to see it up close.'
      }}</m-text>
      <m-virtual-list
        id="postcards-list"
        ref="list"
        :items="items"
        itemKey="id"
        :rowHeight="160"
        :height="230"
        :overscan="0"
        :animated="false"
        :label="pt ? 'Fotografias' : 'Photographs'"
      >
        <template #default="{ item }">
          <PostcardThumbnail
            :key="item.id"
            :item="item"
            :label="pt ? item.pt : item.en"
            :href="navigation.href('/showcase/postcards/' + item.id)"
            @open="open(item.id)"
          />
        </template>
      </m-virtual-list>
      <m-button id="postcards-restore-order" variant="secondary" @click="restore">{{
        pt ? 'Restaurar ordem da coleção' : 'Restore collection order'
      }}</m-button>
      <m-text v-if="postcards.result.value" id="postcard-return-status" variant="caption">{{
        postcards.result.value === 'found'
          ? pt
            ? 'Retorno à fotografia'
            : 'Returned to the photograph'
          : postcards.result.value === 'missing'
            ? pt
              ? 'Foto removida'
              : 'Photo removed'
            : pt
              ? 'Miniatura indisponível'
              : 'Thumbnail unavailable'
      }}</m-text>
    </m-column>
  </m-screen>
</template>
