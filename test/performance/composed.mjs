// This fixture is copied unchanged into both production builds. No test mode in the library.
import { createApp, h, KeepAlive, markRaw, nextTick, onBeforeUnmount, ref, shallowRef } from 'vue'
import {
  MBox,
  MColumn,
  MInput,
  MKanban,
  MSheet,
  MVirtualList,
  MGauge,
  MCard,
  createMavis,
} from '@getcortexlabs/mavis-web'
import { createMotionSurface } from '@getcortexlabs/mavis-core/experimental'
import '@getcortexlabs/mavis-web/style.css'

const frame = () => new Promise(requestAnimationFrame)
const requireState = (ok, message) => {
  if (!ok) throw Error(message)
}
const root = document.querySelector('main')
const edit = (field, text) => {
  field.value = text
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

function board() {
  const query = ref('')
  const columns = [
    { id: 'next', title: 'Next' },
    { id: 'done', title: 'Done' },
  ]
  const cards = Array.from({ length: 24 }, (_, id) => ({
    id: String(id),
    column: id % 2 ? 'done' : 'next',
    title: (id % 3 ? 'Book ' : 'Map ') + id,
  }))
  return {
    render: () =>
      h(MColumn, { gap: 'sm' }, () =>
        h(MCard, { padding: 'sm' }, () => [
          h(MInput, {
            label: 'Filter',
            modelValue: query.value,
            'onUpdate:modelValue': (v) => (query.value = v),
          }),
          h(MBox, null, () =>
            h(MKanban, {
              columns,
              modelValue: cards,
              query: query.value,
              label: 'Board',
              moveLabel: 'Move',
              upLabel: 'Up',
              downLabel: 'Down',
              emptyLabel: 'Empty',
              fullLabel: 'Full',
            }),
          ),
        ]),
      ),
    async update(i) {
      root.style.width = i % 2 ? '340px' : '380px'
      edit(root.querySelector('input'), i % 2 ? 'Map' : 'Book')
      await nextTick()
      const filtered = () =>
        root.textContent.includes(i % 2 ? 'Map 0' : 'Book 1') &&
        !root.textContent.includes(i % 2 ? 'Book 1' : 'Map 0')
      for (let n = 0; n < 30 && !filtered(); n++) await frame()
      requireState(
        filtered(),
        'Filter did not commit ' + query.value + ' ' + root.textContent.slice(0, 140),
      )
    },
  }
}

function list() {
  const rows = shallowRef(Array.from({ length: 1000 }, (_, id) => ({ id })))
  let editor,
    calls = 0
  return {
    render: () =>
      h(
        MVirtualList,
        {
          items: rows.value,
          itemKey: 'id',
          rowHeight: 44,
          height: 352,
          label: 'Inbox',
          initialIndex: 970,
          animated: false,
        },
        {
          default: ({ item }) => {
            calls++
            return h('input', { 'aria-label': 'Item ' + item.id })
          },
        },
      ),
    async update(i) {
      const target = root.querySelector('.m-virtual-list')
      if (!editor) {
        editor = target.querySelector('[aria-label="Item 970"]')
        editor.focus({ preventScroll: true })
        edit(editor, 'draft')
      }
      const start = calls
      // Alternate immutable updates with five scroll events inside the same row.
      if (i % 6 === 0) rows.value = [...rows.value.slice(1), rows.value[0]]
      target.scrollTop = 44 * (i % 12 < 6 ? 200 : 660) + 1 + (i % 6)
      target.dispatchEvent(new Event('scroll'))
      await nextTick()
      requireState(document.activeElement === editor && editor.value === 'draft', 'Lost editor')
      const live = target.querySelectorAll('[role=listitem]').length
      requireState(live > 0 && live <= 16, 'Unbounded virtual list')
      return { live, slots: calls - start }
    },
  }
}

function sheet() {
  const open = ref(false)
  const draft = ref('')
  return {
    render: () =>
      h(MSheet, { open: open.value, title: 'Editor', closeLabel: 'Close' }, () =>
        h(MInput, {
          label: 'Notes',
          modelValue: draft.value,
          'onUpdate:modelValue': (v) => (draft.value = v),
        }),
      ),
    async update(i) {
      open.value = !open.value
      await nextTick()
      const find = () => document.querySelector('dialog[open] input')
      for (let step = 0; step < 60 && Boolean(find()) !== open.value; step++) await frame()
      requireState(Boolean(find()) === open.value, 'Sheet lifecycle')
      if (open.value) {
        edit(find(), 'Edit ' + i)
        await nextTick()
        requireState(draft.value === 'Edit ' + i, 'Editor update')
      }
    },
  }
}

function drawing() {
  const shown = ref(true)
  let created = 0,
    disposed = 0,
    batch
  const screen = {
    setup() {
      const surface = markRaw(createMotionSurface({ lifetime: 'retained' }))
      const release = surface.use((owner) => {
        created++
        batch = owner.drawing({
          viewBox: [0, 0, 48, 32],
          styles: { ink: { fill: '#4262C4' } },
          items: [{ id: 'point', kind: 'circle', style: 'ink', cx: 8, cy: 16, radius: 6 }],
        })
        return () => {
          disposed++
        }
      })
      onBeforeUnmount(release)
      return () => h(MBox, { motionSurface: surface, width: 96, height: 64 })
    },
  }
  const other = { render: () => h('div', 'Other route') }
  return {
    render: () => h(KeepAlive, { max: 2 }, () => h(shown.value ? screen : other)),
    async update() {
      shown.value = false
      await nextTick()
      requireState(batch?.suspended && created - disposed === 1, 'Cached drawing must be suspended')
      shown.value = true
      await nextTick()
      requireState(batch.snapshot().attached && created === 1, 'Drawing must be reused')
      return { retained: created - disposed }
    },
    verify() {
      requireState(created === 1 && disposed === 1, 'Drawing survived cache eviction')
    },
  }
}

function dashboard() {
  const n = ref(0)
  return {
    render: () =>
      h(MColumn, { gap: 'sm' }, () =>
        [0, 1, 2, 3].map((id) =>
          h(MGauge, {
            key: id,
            label: 'Load ' + id,
            value: 20 + id + n.value,
            suffix: '%',
            animated: true,
            animateNumber: true,
          }),
        ),
      ),
    async update(i) {
      n.value = i % 2 ? 50 : 10
      await nextTick()
      requireState(root.textContent.includes(String(20 + n.value)), 'Gauge did not settle')
    },
  }
}

const suites = { board, list, sheet, drawing, dashboard }
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
window.measureMavis = async (name, fault) => {
  const workload = suites[name]()
  const stats = { update: [], layout: [], nextFrame: [], observations: [] }
  const start = performance.now()
  const baseline = document.body.querySelectorAll('*').length
  const app = createApp({ render: workload.render })
  const errors = []
  app.config.errorHandler = (error) => errors.push(String(error))
  app.use(createMavis())
  app.mount(root)
  await nextTick()
  requireState(errors.length === 0, errors.join(', '))
  await document.fonts.ready
  await frame()
  stats.readyMs = performance.now() - start
  try {
    for (let i = 0; i < 36; i++) {
      const before = performance.now()
      const observation = await workload.update(i)
      if (fault === 'delay') await pause(85)
      const commit = performance.now()
      if (!i) stats.firstUpdateMs = commit - start
      // Measure synchronous layout separately from the next animation callback.
      void document.body.offsetHeight
      const layout = performance.now()
      await frame()
      if (i < 6) continue
      stats.update.push(commit - before)
      stats.layout.push(layout - commit)
      stats.nextFrame.push(performance.now() - before)
      stats.observations.push({ ...observation, nodes: document.body.querySelectorAll('*').length })
    }
  } finally {
    app.unmount()
  }
  await nextTick()
  await frame()
  await frame()
  workload.verify?.()
  // Sample after two paint opportunities and the final cache eviction.
  const idleStart = await window.idleCounts()
  let mutations = 0
  const observer = new MutationObserver((list) => {
    mutations += list.length
  })
  observer.observe(document.body, {
    attributes: true,
    childList: true,
    subtree: true,
    characterData: true,
  })
  if (fault === 'retained')
    root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1000, iterations: Infinity })
  await pause(250)
  observer.disconnect()
  const idleEnd = await window.idleCounts()
  stats.idle = {
    mutations,
    frames: idleEnd.frames - idleStart.frames,
    layouts: idleEnd.layouts - idleStart.layouts,
    animations: document.getAnimations().length,
    extraNodes: document.body.querySelectorAll('*').length - baseline,
  }
  requireState(errors.length === 0, errors.join(', '))
  return stats
}
