<script setup lang="ts">
import { computed, ref } from 'vue'
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import type { ListDetailKey, ListDetailReason } from '@getcortexlabs/mavis-web'
import ListDetailDemo from '../../catalog/shared/demos/ListDetailDemo.vue'

// The route owns the selection: browser back, Back and a refused guard all read the same key.
const route = useRoute()
const router = useRouter()
const base = '/checks/list-detail-route'
const selected = computed(() => (route.params.id ? String(route.params.id) : null))
const hold = ref(false)
const refused = ref(0)

onBeforeRouteUpdate((to, from) => {
  if (hold.value && from.params.id && to.params.id !== from.params.id) {
    refused.value++
    return false
  }
})
function navigate(key: ListDetailKey | null, reason: ListDetailReason) {
  if (key !== null) return router.push(`${base}/${encodeURIComponent(String(key))}`)
  if (reason === 'back' && window.history.state?.back?.startsWith(base)) return router.back()
  return router.replace(base)
}
</script>
<template>
  <MScreen scroll
    ><MColumn padding="md" gap="md"
      ><MSwitch id="list-detail-hold" v-model="hold" label="Hold this message open" /><MText
        id="list-detail-refused"
        :text="`Refused ${refused}`"
        variant="caption"
        tone="muted" /><ListDetailDemo
        lang="en"
        :height="440"
        :selected="selected"
        :navigate="navigate" /></MColumn
  ></MScreen>
</template>
