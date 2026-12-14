import { createApp, h, ref } from 'vue'
import { MIcon, MInput, MSwipeDeck } from '@getcortexlabs/mavis-web'
import { createMavisServices } from '@getcortexlabs/mavis-web/services'
import { createMotionSurface } from '@getcortexlabs/mavis-core/experimental'

const mark = createMotionSurface()
const state = ref(0)
const app = createApp({
  render() {
    return h('section', [
      h(MIcon, {
        label: 'Status',
        name: state.value === 1 ? 'sun' : 'check',
        replace: true,
        motionSurface: mark,
      }),
      h(MInput, { label: 'Name', modelValue: '', error: state.value ? 'Required' : '' }),
      h(MSwipeDeck, {
        label: 'Discover',
        modelValue: 'a',
        height: 300,
        items: [{ id: 'a', title: 'Coast', image: state.value ? '/photo.svg' : undefined }],
      }),
    ])
  },
})
mark.use((motion) => {
  const first = motion.symbolEffect('pulse')
  first.stop()
  void first.finished.then((done) => {
    document.body.dataset.cancelled = String(!done)
  })
})
app.use(createMavisServices()).mount('#app')
window.addEventListener('advance', () => state.value++)
window.addEventListener('dispose-page', () => app.unmount())
