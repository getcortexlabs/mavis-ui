<script setup lang="ts">
import { defineComponent, h, onBeforeUnmount, ref, resolveComponent, KeepAlive } from 'vue'

const parked = ref(false)
const reason = ref('none')
let timer: ReturnType<typeof setTimeout> | undefined
const parkSoon = () => {
  timer = setTimeout(() => (parked.value = true), 900)
}
onBeforeUnmount(() => clearTimeout(timer))
const Holder = defineComponent({
  name: 'DialogHolder',
  setup() {
    const open = ref(false)
    return () =>
      h(resolveComponent('m-column'), { gap: 'sm' }, () => [
        h(
          resolveComponent('m-button'),
          { id: 'kept-open', onClick: () => (open.value = true) },
          () => 'Open kept dialog',
        ),
        h(resolveComponent('m-text'), { id: 'kept-state' }, () => `Open: ${open.value}`),
        h(resolveComponent('m-dialog'), {
          interactive: true,
          open: open.value,
          title: 'Kept dialog',
          description: 'Parking the page closes this dialog with the navigation reason.',
          confirmLabel: 'Fine',
          cancelLabel: 'Close',
          'onUpdate:open': (value: boolean) => (open.value = value),
          onClose: (value: string) => (reason.value = value),
        }),
      ])
  },
})
const Parked = defineComponent({
  name: 'ParkedPage',
  setup: () => () => h(resolveComponent('m-text'), { id: 'parked' }, () => 'Parked'),
})
</script>
<template>
  <m-screen scroll>
    <m-column padding="lg" gap="md">
      <m-text as="h1" variant="heading">Dialog KeepAlive</m-text>
      <m-button id="park" @click="parked = !parked">Park: {{ parked }}</m-button>
      <m-button id="park-soon" variant="secondary" @click="parkSoon">Park soon</m-button>
      <m-text id="kept-reason">Closed: {{ reason }}</m-text>
      <KeepAlive>
        <component :is="parked ? Parked : Holder" />
      </KeepAlive>
    </m-column>
  </m-screen>
</template>
