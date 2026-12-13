<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { MButton } from '@getcortexlabs/mavis-web'

const hydrated = ref(false)
const seats = ref(0)
const notes = ['Doors open at eight.', 'Bring someone curious.', 'Stay for the last song.']
onMounted(() => (hydrated.value = true))
</script>
<template>
  <main class="compiled-scene" :data-hydrated="hydrated">
    <h1
      id="compiled-title"
      v-motion="[
        { y: [22, 0], opacity: [0, 1] },
        { duration: 850, bounce: 0.08 },
      ]"
    >
      Tonight, in the garden.
    </h1>
    <p class="compiled-lead">
      The garden opens after sunset for one long table, a few friends of the house and a band that
      plays quietly enough to talk over. Seats are free and kept for whoever arrives first.
    </p>
    <ul class="compiled-notes">
      <li
        v-for="(note, index) in notes"
        :key="note"
        :style="{ '--i': index }"
        v-motion="['fadeInUp', { stagger: 80 }]"
      >
        {{ note }}
      </li>
    </ul>
    <a id="compiled-link" href="#compiled-plans" v-motion:hover="{ y: -2 }" v-motion:press
      >See the plans</a
    >
    <MButton id="compiled-seat" @click="seats++">Save a seat · {{ seats }}</MButton>
    <section id="compiled-plans" v-motion:inview="'zoomIn'">
      <h2>The plans</h2>
      <p>A long table, three courses and a quiet band.</p>
    </section>
  </main>
</template>
<style scoped>
.compiled-scene {
  display: grid;
  gap: 20px;
  padding: 32px;
  max-width: 640px;
}
.compiled-notes {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
#compiled-link {
  justify-self: start;
}
#compiled-plans {
  margin-top: 160vh;
  margin-bottom: 40vh;
  padding: 24px;
  border-radius: 16px;
  background: #f4e8f0;
}
</style>
