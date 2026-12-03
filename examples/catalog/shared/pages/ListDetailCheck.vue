<script setup lang="ts">
import { ref } from 'vue'
import ListDetailDemo from '../demos/ListDetailDemo.vue'

// Container widths, not the window: the composition measures its own box.
const width = ref<number | undefined>(undefined)
const rtl = ref(false)
</script>
<template>
  <MScreen scroll
    ><MColumn padding="md" gap="md"
      ><MRow gap="sm" wrap
        ><MButton id="list-detail-narrow" text="Narrow" size="sm" @click="width = 360" /><MButton
          id="list-detail-wide"
          text="Wide"
          size="sm"
          @click="width = 900" /><MButton
          id="list-detail-fluid"
          text="Fluid"
          size="sm"
          @click="width = undefined" /><MButton
          id="list-detail-direction"
          :text="rtl ? 'Left to right' : 'Right to left'"
          size="sm"
          variant="secondary"
          @click="rtl = !rtl" /></MRow
      ><MBox :width="width ?? '100%'"
        ><ListDetailDemo lang="en" :height="440" :direction="rtl ? 'rtl' : 'ltr'" /></MBox></MColumn
  ></MScreen>
</template>
