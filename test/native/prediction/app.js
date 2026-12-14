import { manual } from './manual.js'
import { Application, knownFolders } from '@nativescript/core'
import { createApp, h, ref, defineComponent, onMounted, provide } from 'nativescript-vue'
import {
  createMavis,
  MCarousel,
  MSwipeActions,
  MSwipeDeck,
  MToast,
  MScreen,
  MCard,
  MColumn,
  MText,
} from '@getcortexlabs/mavis/vue'
import { createToastController } from '@getcortexlabs/mavis-core'
import { touchPredictionKey } from '@getcortexlabs/mavis-core/vue'

const write = (payload) =>
  knownFolders.documents().getFile('prediction.json').writeTextSync(JSON.stringify(payload))
const wait = (time) => new Promise((resolve) => setTimeout(resolve, time))
const cases = []
for (let round = 1; round <= 3; round++)
  for (const name of ['MToast', 'MCarousel', 'MSwipeActions', 'MSwipeDeck'])
    for (const predict of round === 2 ? [true, false] : [false, true])
      cases.push({ name, predict, round })
const batch = ref(0)
const sampleId = ref(0)
const output = []
const events = []
const prompt = ref('Preparing')
const slides = ['Morning', 'Midday', 'Evening'].map((title, id) => ({ id, title }))
const Host = defineComponent({
  setup() {
    const { name, predict } = cases[batch.value]
    provide(touchPredictionKey, predict)
    const toast = createToastController()
    const model = ref(name === 'MCarousel' ? 1 : name === 'MSwipeActions' ? null : 0)
    const common = () => ({
      label: name,
      modelValue: model.value,
      'onUpdate:modelValue': (value) => {
        events.push(['update', value])
        model.value = value
      },
    })
    const card = (title) =>
      h(MCard, { height: 190, padding: 'lg' }, () => h(MText, { text: title, variant: 'title' }))
    onMounted(() => {
      if (name === 'MToast')
        toast.show({ message: 'Ticket saved', title: 'Trip to Lisbon', duration: 0 })
    })
    function surface() {
      if (name === 'MCarousel')
        return h(MCarousel, { ...common(), items: slides }, ({ item }) => card(item.title))
      if (name === 'MSwipeDeck')
        return h(MSwipeDeck, {
          ...common(),
          items: slides,
          onDecide: (event) => events.push(['decide', event.decision]),
        })
      if (name === 'MSwipeActions')
        return h(
          MSwipeActions,
          {
            ...common(),
            start: [{ value: 'a', label: 'Read' }],
            end: [{ value: 'b', label: 'Save' }],
          },
          () => h(MText, { text: 'Sunday in Lisbon', variant: 'heading' }),
        )
      return h(MToast, { controller: toast, closeLabel: 'Close', swipeable: true })
    }
    return () =>
      h(MColumn, { gap: 'lg', padding: 'lg' }, () => [
        h(MText, { text: manual ? name : 'Mavis · Android', variant: 'heading' }),
        h(MText, {
          text: manual ? prompt.value : name + ' · Prediction ' + (predict ? 'on' : 'off'),
        }),
        surface(),
      ])
  },
})
async function run() {
  write({ output })
  for (let index = 0; index < cases.length; index++) {
    const info = cases[index]
    batch.value = index
    for (const path of ['zigzag', 'circle', 'line', 'flick']) {
      sampleId.value++
      await wait(output.length ? 740 : 2200)
      Application.android.foregroundActivity.getWindow().getDecorView().setKeepScreenOn(true)
      const trace = globalThis.mavisTrace
      if (trace?.predict !== info.predict || !trace.view?.isLoaded)
        throw Error('Missing active drag ' + JSON.stringify(info))
      const view = trace.view.android
      trace.moves.length = 0
      trace.releases.length = 0
      events.length = 0
      const probe = new com.getcortexlabs.mavis.measure515.PredictionProbe(
        Application.android.foregroundActivity,
        view,
        path,
        info.name === 'MToast',
      )
      while (!probe.finished()) await wait(70)
      const sample = JSON.parse(probe.trace())
      await wait(520)
      const result = {
        ...info,
        path,
        attached: view.isAttachedToWindow(),
        ...sample,
        moves: trace.moves.slice(),
        offsets: trace.offsets.slice(),
        releases: trace.releases.slice(),
        events: events.slice(),
        finalX: view.getTranslationX() / sample.density,
      }
      output.push(result)
      write({ output })
      if (!result.moves.length || result.releases.length !== 1)
        throw Error('Missing gesture ' + JSON.stringify(info) + ' ' + path)
    }
  }
  Application.android.foregroundActivity.getWindow().getDecorView().setKeepScreenOn(false)
  write({ output, done: true })
}
function failure(error) {
  if (manual) prompt.value = 'Stopped. Save the trace and review the error.'
  else Application.android.foregroundActivity?.getWindow().getDecorView().setKeepScreenOn(false)
  write({ output, error: String(error), stack: error?.stack })
}
const app = createApp({
  setup() {
    onMounted(() => {
      const task = manual
        ? manual({ cases, batch, sampleId, prompt, events, output, write, wait })
        : run()
      void task.catch(failure)
    })
    return () => h('Frame', null, [h(MScreen, null, () => h(Host, { key: sampleId.value }))])
  },
})
app.config.errorHandler = failure
app.use(createMavis()).start()
