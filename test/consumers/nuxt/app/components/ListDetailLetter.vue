<script setup lang="ts">
import { onMounted, ref } from 'vue'
defineProps<{ letter: string }>()
const emit = defineEmits<{ mounted: [] }>()
const reply = ref('')
onMounted(() => emit('mounted'))
</script>
<template>
  <MColumn padding="md" gap="sm">
    <MText :text="`Letter ${letter}`" variant="heading" as="h2" />
    <MInput id="list-detail-reply" v-model="reply" label="Reply" />
  </MColumn>
</template>
