<script setup lang="ts">
import { ref } from 'vue'
import { postcardTag } from './postcards'
defineProps<{ item: { id: string; src: string }; label: string; href: string }>()
const emit = defineEmits<{ open: [] }>()
const loaded = ref<string>()
</script>
<template>
  <m-card
    :id="'postcard-card-' + item.id"
    :href="href"
    :navigate="() => emit('open')"
    :accessibilityLabel="label"
    :sharedTag="loaded === item.src ? postcardTag(item.id) : undefined"
    padding="sm"
    gap="xs"
  >
    <m-image
      :src="item.src"
      alt=""
      :height="100"
      fit="cover"
      reveal="none"
      @load="loaded = $event"
    />
    <m-text variant="heading">{{ label }}</m-text>
  </m-card>
</template>
