<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { createMavisNavigation, MScreen } from '@getcortexlabs/mavis-web'

const route = useRoute()
const router = useRouter()
const outlet = ref<HTMLElement>()
const detail = computed(() => route.params.view === 'night')
const protect = ref(false)
const refused = ref(false)
const calls = ref(0)
const home = '/checks/route-motion'
const stop = router.beforeEach((to) => {
  if (protect.value && to.path === home) {
    refused.value = true
    return false
  }
})
const navigation = createMavisNavigation(
  {
    options: router.options,
    beforeResolve: router.beforeResolve,
    afterEach: router.afterEach,
    onError: router.onError,
    push: router.push,
    replace: router.replace,
    resolve: router.resolve,
    back() {
      calls.value++
      router.back()
    },
  },
  {
    transition: { name: route.query.fade ? 'fade' : 'slide', duration: 450 },
    outlet: route.query.implicit ? undefined : () => outlet.value ?? null,
    edgeSwipe: !route.query.disabled,
  },
)
onBeforeUnmount(() => {
  stop()
  navigation.dispose()
})
</script>

<template>
  <div class="stage">
    <article
      ref="outlet"
      v-bind="{ 'data-mavis-route': '', 'data-calls': calls }"
      :class="{ night: detail }"
    >
      <MScreen scroll>
        <div class="page">
          <div class="edition">FIELD NOTES <span>OSLO &nbsp; / &nbsp; 01</span></div>
          <div class="sky"><div class="sun"></div></div>
          <h1>{{ detail ? 'Blue hour' : 'By the fjord' }}</h1>
          <p>
            {{
              detail
                ? 'Swipe from the left edge to return to the walk.'
                : 'Follow the waterfront from the opera house to the last ferry.'
            }}
          </p>
          <template v-if="detail">
            <button @click="router.back()">Back to the walk</button>
            <label
              ><input type="checkbox" v-model="protect" @change="refused = false" /> Keep this page
              open</label
            >
            <p v-if="refused" role="status">Back cancelled. Your page is still here.</p>
          </template>
          <button v-else id="open-night" @click="navigation.push(home + '/night')">
            See the evening route →
          </button>
        </div>
      </MScreen>
    </article>
  </div>
</template>

<style scoped>
.stage {
  background: #122630;
  overflow: hidden;
}
article {
  --paper: #fbf3df;
  --ink: #163e43;
  --sky: #8ccbce;
  --sun: #ffd676;
  --cliff: #377078;
  background: var(--paper);
  touch-action: pan-y pinch-zoom;
}
article.night {
  --paper: #172d4d;
  --ink: #e1f6fc;
  --sky: #355d96;
  --sun: #ffeab5;
  --cliff: #1f4262;
}
article :deep(main) {
  background: var(--paper) !important;
}
.page {
  touch-action: pan-y pinch-zoom;
  min-height: 100dvh;
  background: var(--paper);
  max-width: 520px;
  margin: auto;
  padding: 42px 28px;
  color: var(--ink);
  font: 17px/1.5 system-ui;
}
.edition {
  display: flex;
  justify-content: space-between;
  font: bold 12px/1.3 system-ui;
  letter-spacing: 2px;
}
.sky {
  position: relative;
  overflow: hidden;
  margin: 28px 0;
  height: 34vh;
  border-radius: 140px 140px 12px 12px;
  background: linear-gradient(var(--sky), var(--sun) 72%, var(--sky) 72%);
}
.sun {
  position: absolute;
  top: 27%;
  right: 20%;
  background: var(--sun);
  width: 68px;
  height: 68px;
  border-radius: 50%;
}
.sky:after,
.sky:before {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--cliff);
  clip-path: polygon(0 36%, 12% 43%, 26% 41%, 43% 65%, 55% 77%, 0 77%);
}
.sky:after {
  transform: scaleX(-1) translateY(12%);
  background: #102d38;
}
h1:focus:not(:focus-visible) {
  outline: none;
}
h1 {
  margin: 0;
  font:
    52px/1.1 Georgia,
    serif;
  letter-spacing: -2px;
}
p {
  margin: 14px 0 24px;
}
button {
  display: block;
  width: 100%;
  font: bold 16px system-ui;
  color: var(--paper);
  background: var(--ink);
  padding: 17px 20px;
  border: none;
  border-radius: 26px;
  cursor: pointer;
}
label {
  display: block;
  margin: 24px 0 0;
}
</style>
