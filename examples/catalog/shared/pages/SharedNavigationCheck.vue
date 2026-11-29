<script lang="ts">
import { ref } from 'vue'
const calls = ref(0)
const second = ref('')
</script>
<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import { useSharedNavigation } from '@getcortexlabs/mavis-core/vue'
import type { SharedNavigationFlight } from '@getcortexlabs/mavis-core/experimental'
import { useCatalog } from '../context'
import { describeVoyage, lastVoyage } from '../voyage'

const { navigation } = useCatalog()
const shared = useSharedNavigation()
let flight: SharedNavigationFlight | undefined
let alive = true
onBeforeUnmount(() => {
  alive = false
})
const record = (operation: SharedNavigationFlight) => {
  flight = operation
  void operation.finished.then((result) => {
    lastVoyage.value = result
    if (alive) flight = undefined
  })
  return operation
}
function go(mode: 'ok' | 'refuse' | 'reject' | 'hang' | 'twice') {
  const route = (options: Readonly<{ animated: false }>) => {
    calls.value++
    if (mode === 'refuse') return false
    if (mode === 'reject') return Promise.reject(new Error('The guard said no.'))
    if (mode === 'hang') return new Promise(() => {})
    return navigation.push('/checks/shared-navigation/next', options)
  }
  record(shared.navigate({ tag: 'check-card', navigate: route }))
  if (mode === 'twice')
    void shared.navigate({ tag: 'check-card', navigate: route }).finished.then((result) => {
      second.value = describeVoyage(result)
    })
}
</script>
<template>
  <m-screen scroll>
    <m-column padding="lg" gap="lg">
      <m-text as="h1" variant="title">Shared navigation check</m-text>
      <m-box
        sharedTag="check-card"
        :height="96"
        :width="160"
        radius="lg"
        backgroundColor="#4262C4"
      />
      <m-row gap="sm" wrap>
        <m-button id="check-ok" @click="go('ok')">Go</m-button>
        <m-button id="check-twice" @click="go('twice')">Go twice</m-button>
        <m-button id="check-refuse" variant="secondary" @click="go('refuse')">Refuse</m-button>
        <m-button id="check-reject" variant="secondary" @click="go('reject')">Reject</m-button>
        <m-button id="check-hang" variant="secondary" @click="go('hang')">Hang</m-button>
        <m-button id="check-cancel" variant="ghost" @click="flight?.cancel()">Cancel</m-button>
      </m-row>
      <m-text id="check-result">{{ describeVoyage(lastVoyage) }}</m-text>
      <m-text id="check-calls">{{ calls }}</m-text>
      <m-text id="check-second">{{ second }}</m-text>
    </m-column>
  </m-screen>
</template>
