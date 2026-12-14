vi.mock('@rafaelaugusto/jolt/glass', () => ({ GlassView: class {}, GlassContainer: class {} }))
// Native effect implementations are exercised by device probes, not this fake renderer.
vi.mock('@rafaelaugusto/jolt/sensors', () => ({ sensor: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/testing', () => ({ replaySensor: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/blur', () => ({ blur: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/shapes', () => ({ shape: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/physics', () => ({ physicsWorld: vi.fn() }))
// Native gesture behavior runs in the device probes; this renderer has no native backend.
vi.mock('@rafaelaugusto/jolt/reorder', () => ({ ReorderHandle: class {}, reorder: vi.fn() }))
import { nativeEvents } from './renderer.js'
vi.mock('@rafaelaugusto/jolt/web/vue', () => ({
  useWebMotion: () => ({ transition: {}, use: () => () => {} }),
}))
// This renderer verifies presence/semantics; browser tests exercise the real height host.
vi.mock('../packages/web/src/reveal-motion.ts', () => ({
  revealHost: () => ({
    animate: () => ({ finished: Promise.resolve(true), stop() {} }),
    interactive() {},
    captureFocus() {},
    restoreFocus() {},
    release() {},
  }),
}))
// Modal semantics are tested here; the real Jolt panel runs in sheet.browser.ts.
vi.mock('../packages/web/src/sheet-motion.ts', () => ({
  sheetMotion: (
    _dialog: unknown,
    _panel: unknown,
    _handle: unknown,
    _dismissible: unknown,
    closed: () => void,
  ) => ({
    show() {},
    hide: closed,
    refresh() {},
    dispose() {},
  }),
}))
// This renderer has no DOM. Real Jolt/input lifecycle runs in motion.browser.ts.
vi.mock('../packages/web/src/motion.ts', async (original) => ({
  ...(await original<typeof import('../packages/web/src/motion.js')>()),
  usePressFeedback: () => ({}),
}))
import type { ChoiceOption, ChoiceValue } from '../packages/core/src/choice.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { compileScript, parse } from '@vue/compiler-sfc'
import { ModuleKind, ScriptTarget, transpileModule } from 'typescript'
import * as vue from 'vue'
import * as coreVue from '@getcortexlabs/mavis-core/vue'
// @ts-expect-error The creator ships native ESM without declarations.
import { projectFiles } from '../packages/create-mavis/src/scaffold.mjs'
import {
  h,
  nextTick,
  ref,
  provide,
  onBeforeUnmount,
  onActivated,
  onDeactivated,
  type App,
  type Component,
} from 'vue'
import * as native from '../packages/nativescript/src/vue/index.js'
import * as web from '../packages/web/src/index.js'
import {
  createToastController,
  disposeToast,
  defineTheme,
  mavis,
  midnight,
  iconGlyph,
} from '../packages/core/src/index.js'
import { layoutDirection, useToast } from '@getcortexlabs/mavis-core/vue'
import { renderer, node, find, fire, type TestNode } from './renderer.js'

const applicationEvents = vi.hoisted(() => new Map<string, Set<() => void>>())
const dismissEditor = vi.hoisted(() => vi.fn())
vi.mock('@rafaelaugusto/jolt/gestures', () => ({ GestureSurface: class {} }))
vi.mock('@rafaelaugusto/jolt/interaction', () => ({ interaction: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/engine', () => ({ fullEngine: () => {} }))
vi.mock('@nativescript/core', () => ({
  Utils: { dismissKeyboard: dismissEditor },
  isAndroid: true,
  isIOS: false,
  Application: {
    suspended: false,
    systemAppearanceChangedEvent: 'systemAppearanceChanged',
    suspendEvent: 'suspend',
    resumeEvent: 'resume',
    launchEvent: 'launch',
    systemAppearance: () => 'light',
    on(name: string, handler: () => void) {
      if (!applicationEvents.has(name)) applicationEvents.set(name, new Set())
      applicationEvents.get(name)!.add(handler)
    },
    off(name: string, handler: () => void) {
      applicationEvents.get(name)?.delete(handler)
    },
  },
}))
vi.mock('@rafaelaugusto/jolt', () => ({
  listTransferOptions: vi.fn(),
  listTransferScroll: vi.fn(),
  press: () => () => {},
  onKeyboard: () => () => {},
  animate: () => ({ stop() {} }),
  set() {},
  onReducedMotion: () => () => {},
  reducedMotion: () => false,
  drag: () => ({ dragging: false, cancel() {}, pause() {}, play() {}, dispose() {} }),
}))
vi.mock('@rafaelaugusto/jolt/vue', async () => ({
  JoltTransition: (await import('vue')).BaseTransition,
}))
interface FakeSheet {
  options: {
    snap: unknown[]
    dismissible?: boolean
    accessibility?: { label?: string; dismiss?: string }
    predictiveBack?: unknown
    onChange?: (point: unknown, cause: string) => void
    onDismiss?: (cause: string) => void
  }
  isOpen: boolean
  disposed: boolean
  open(): void
  dismiss(): void
  dispose(): void
}
const sheets = vi.hoisted(() => ({ created: [] as FakeSheet[] }))
vi.mock('@rafaelaugusto/jolt/shared-navigation', () => ({ sharedNavigation: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/shared-layout', () => ({ sharedLayout: vi.fn() }))
vi.mock('@rafaelaugusto/jolt/bottom-sheet', () => ({
  GestureSurface: class {},
  bottomSheet(_panel: unknown, options: FakeSheet['options']) {
    const sheet: FakeSheet = {
      options,
      isOpen: false,
      disposed: false,
      open() {
        sheet.isOpen = true
        options.onChange?.(options.snap[0], 'program')
      },
      dismiss() {
        if (!sheet.isOpen) return
        sheet.isOpen = false
        options.onChange?.(null, 'program')
        options.onDismiss?.('program')
      },
      dispose() {
        sheet.disposed = true
      },
    }
    sheets.created.push(sheet)
    return sheet
  },
}))
// The test renderer has no NativeScript views; the sheet hands the rendered nodes to Jolt.
vi.mock('../packages/nativescript/src/vue/native-view.ts', () => ({
  nativeViewOf: (element: unknown) => element,
}))
const keyboard = vi.hoisted(() => ({
  calls: [] as { container: unknown; options: { tap: boolean; drag: boolean } }[],
  released: 0,
}))
vi.mock('../packages/nativescript/src/native/text-width.ts', () => ({ widestWord: () => 80 }))
vi.mock('../packages/nativescript/src/native/keyboard-dismiss.ts', () => ({
  dismissKeyboardOn(container: unknown, options: { tap: boolean; drag: boolean }) {
    keyboard.calls.push({ container, options })
    return () => {
      keyboard.released += 1
    }
  },
}))
vi.mock('vue', async (original) => {
  const vue = await original<typeof import('vue')>()
  return { ...vue, Transition: vue.BaseTransition }
})

const apps: App[] = []
afterEach(() => {
  for (const app of apps.splice(0)) app.unmount()
  sheets.created.splice(0)
  keyboard.calls.splice(0)
  keyboard.released = 0
  applicationEvents.clear()
  vi.unstubAllGlobals()
})
const settle = async () => {
  await nextTick()
  await nextTick()
}

function byId(root: TestNode, id: string): TestNode {
  if (root.props.id === id) return root
  for (const child of root.children) {
    try {
      return byId(child, id)
    } catch {
      /* Try the next subtree. */
    }
  }
  throw new Error(`Missing ${id}`)
}

function actionByLabel(root: TestNode, label: string): TestNode {
  if (root.props.accessibilityRole === 'button' && root.props.accessibilityLabel === label)
    return root
  for (const child of root.children) {
    try {
      return actionByLabel(child, label)
    } catch {
      /* next subtree */
    }
  }
  throw new Error(`Missing action ${label}`)
}

// Compile the generated SFCs and mount the real Mavis components with the fake native host.
// This catches invalid screen composition; it does not exercise a platform SDK or HMR.
describe('generated native starter composition', () => {
  function compileStarter(
    source: string,
    filename: string,
    imports: Record<string, unknown>,
  ): Component {
    const compilerOptions = { isCustomElement: (tag: string) => tag === 'Frame' || tag === 'Page' }
    const { descriptor } = parse(source, { filename, templateParseOptions: compilerOptions })
    const script = compileScript(descriptor, {
      id: filename,
      inlineTemplate: true,
      templateOptions: { compilerOptions },
    })
    const { outputText } = transpileModule(script.content, {
      compilerOptions: {
        module: ModuleKind.CommonJS,
        target: ScriptTarget.ES2022,
        esModuleInterop: false,
      },
    })
    const exports: { default?: Component } = {}
    new Function('require', 'exports', outputText)((name: string) => {
      if (!(name in imports)) throw new Error(`Unexpected starter import: ${name}`)
      return imports[name]
    }, exports)
    return exports.default!
  }

  it.each([
    { target: 'mobile', packageManager: 'npm' },
    { target: 'both', web: 'vite', packageManager: 'pnpm' },
    { target: 'both', web: 'nuxt', packageManager: 'yarn' },
  ])('mounts $target with $packageManager and one Page owned by a Frame', async (options) => {
    const { files } = await projectFiles({ name: 'native-startup', ...options })
    const shared = options.target === 'both' ? 'shared' : 'src/shared'
    const appFile = options.target === 'both' ? 'apps/mobile/src/App.vue' : 'src/App.vue'
    const welcome = compileStarter(files.get(`${shared}/Welcome.vue`), 'Welcome.vue', {
      vue,
      '#mavis': { ...coreVue, ...native },
      './services': { useProjectService: () => ({ save: async () => {} }) },
    })
    const component = compileStarter(files.get(appFile), 'App.vue', {
      vue,
      '#shared-ui/Welcome.vue': {
        default: welcome,
      },
    })
    const root = node('root')
    const app = renderer.createApp(component).use(native.createMavis())
    apps.push(app)
    app.mount(root)
    const pages: TestNode[] = []
    const visit = (current: TestNode) => {
      if (current.tag === 'Page') pages.push(current)
      current.children.forEach(visit)
    }
    visit(root)
    expect(pages).toHaveLength(1)
    const page = pages[0]!
    expect(page.parent?.tag).toBe('Frame')
    expect(page.props.actionBarHidden).toBe(true)
    expect(actionByLabel(page, 'Create project').props.accessibilityRole).toBe('button')
  })
})

for (const [name, ui, tags] of [
  [
    'NativeScript',
    native,
    {
      button: 'MavisButton',
      text: 'MavisLabel',
      slider: 'MavisSlider',
      screen: 'Page',
      icon: 'MavisIcon',
    },
  ],
  ['Web', web, { button: 'button', text: 'p', slider: 'input', screen: 'main', icon: 'span' }],
] as const) {
  const isNative = name === 'NativeScript'
  function mount(component: Component) {
    const root = node('root')
    const app = renderer.createApp(component)
    app.use(ui.createMavis())
    app.mount(root)
    apps.push(app)
    return root
  }
  const text = (el: TestNode) => (isNative ? el.props.text : el.text)
  const treeText = (el: TestNode): string =>
    [text(el) ?? '', ...el.children.map(treeText)].join(' ')
  const style = (el: TestNode) => el.props.style as Record<string, unknown>

  describe(`${name} shared component contract`, () => {
    it('installs services without global components and keeps selected registration explicit', () => {
      const app = renderer.createApp({ render: () => h(ui.MText, {}, () => 'Local component') })
      app.use(ui.createMavisServices())
      expect(Object.keys(app._context.components)).toEqual([])
      const root = node('root')
      app.mount(root)
      expect(find(root, tags.text)).toBeDefined()
      app.unmount()
    })
    it('keeps wayfinding names and structure while their motion state changes', async () => {
      const condensed = ref(false),
        current = ref<ChoiceValue>('a'),
        collapsed = ref(false),
        depth = ref(3),
        query = ref(''),
        searching = ref(false)
      const path = ['Home', 'Projects', 'Studio', 'Brand']
      const root = mount({
        render: () => [
          h(ui.MAppBar, { title: 'Library', subtitle: 'Saved', condensed: condensed.value }),
          h(ui.MNavigationRail, {
            label: 'Workspace',
            modelValue: current.value,
            collapsed: collapsed.value,
            groups: [
              {
                key: 'g',
                label: 'Group',
                items: [
                  { value: 'a', label: 'Alpha', href: '/a', icon: 'house', navigate: () => {} },
                  { value: 'b', label: 'Beta', href: '/b', navigate: () => {} },
                ],
              },
            ],
          }),
          h(ui.MBreadcrumb, {
            items: path
              .slice(0, depth.value)
              .map((label, key, all) =>
                key === all.length - 1
                  ? { key, label }
                  : { key, label, href: `/${key}`, navigate: () => {} },
              ),
          }),
          h(ui.MSearchBar, {
            label: 'Find',
            modelValue: query.value,
            searching: searching.value,
          }),
        ],
      })
      await nextTick()
      expect(treeText(root)).toContain('Library')
      expect(treeText(root)).toContain('Saved')
      condensed.value = true
      current.value = 'b'
      depth.value = 4
      query.value = 'lake'
      searching.value = true
      await nextTick()
      await nextTick()
      expect(treeText(root)).toContain('Library')
      expect(treeText(root)).toContain('Brand')
      const seek = (el: TestNode, test: (el: TestNode) => boolean): TestNode | undefined =>
        test(el) ? el : el.children.map((child) => seek(child, test)).find(Boolean)
      if (isNative) {
        expect(
          seek(
            root,
            (el) =>
              el.props.accessibilityRole === 'link' &&
              el.props.accessibilityLabel === 'Beta. Current page',
          ),
        ).toBeDefined()
        expect(actionByLabel(root, 'Clear search')).toBeDefined()
      } else {
        expect(
          seek(root, (el) => el.props['aria-current'] === 'page' && el.tag === 'a')?.props.href,
        ).toBe('/b')
        expect(seek(root, (el) => el.props['aria-busy'] === true)).toBeDefined()
        expect(seek(root, (el) => el.props['aria-label'] === 'Clear search')).toBeDefined()
      }
      collapsed.value = true
      depth.value = 2
      await nextTick()
      expect(treeText(root)).not.toContain('Brand')
    })
    // Web reveal and hint run in media-motion.browser.ts; this renderer has no DOM.
    it.skipIf(!isNative)(
      'keeps the settled Image placeholder readable and the compare hint off the model',
      async () => {
        const root = mount({
          render: () => [
            h(ui.MImage, { src: '/photo.png', alt: 'A photo', reveal: 'settle' }),
            h(ui.MImageCompare, {
              label: 'Compare',
              before: '/a.png',
              after: '/b.png',
              modelValue: 30,
              hint: true,
            }),
          ],
        })
        await nextTick()
        expect(treeText(root)).toContain('Loading image')
        expect(treeText(root)).not.toContain('Image unavailable')
        const slider = find(root, tags.slider)
        expect(slider?.props.value ?? slider?.props.modelValue).toBe(30)
      },
    )
    it('keeps keyed Grid editors when columns and slot order change', async () => {
      const columns = ref(3),
        order = ref([1, 2, 3])
      const root = mount({
        render: () =>
          h(ui.MGrid, { columns: columns.value, gap: 'md' }, () =>
            order.value.map((id) =>
              h(ui.MInput, {
                key: id,
                id: `grid-${id}`,
                label: `Cell ${id}`,
                modelValue: `Draft ${id}`,
              }),
            ),
          ),
      })
      const editor = (tree: TestNode): TestNode | undefined => {
        if (tree.props.id === 'grid-1' && tree.tag === (isNative ? 'MavisTextField' : 'input'))
          return tree
        for (const child of tree.children) {
          const found = editor(child)
          if (found) return found
        }
      }
      const before = editor(root)
      expect(before).toBeDefined()
      columns.value = 1
      order.value.reverse()
      await nextTick()
      expect(editor(root) === before).toBe(true)
      if (isNative) expect(find(root, 'GridLayout').props.columns).toBe('*')
    })
    it('clamps text, spans grid columns and reports Escape from the editor', () => {
      const escape = vi.fn()
      const root = mount({
        render: () => [
          h(ui.MText, { id: 'clamped', text: 'A long line', maxLines: 2 }),
          h(ui.MGrid, { columns: 3 }, () => [
            h(ui.MCard, { id: 'wide', columnSpan: 2 }),
            h(ui.MCard, { id: 'wider', columnSpan: 3 }),
            h(ui.MCard, { id: 'narrow' }),
          ]),
          h(ui.MInput, { label: 'Search', onEscape: escape }),
        ],
      })
      const all = (el: TestNode): TestNode[] => [el, ...el.children.flatMap(all)]
      const byId = (id: string) => all(root).find((el) => el.props.id === id)!
      const clamped = byId('clamped')
      if (isNative) expect(clamped.props.maxLines).toBe(2)
      else expect(style(clamped)).toMatchObject({ WebkitLineClamp: 2, overflow: 'hidden' })
      for (const id of ['wide', 'wider', 'narrow'])
        expect(byId(id).props.columnSpan, `${id} keeps columnSpan to the grid`).toBeUndefined()
      if (isNative) {
        // A child that does not fit in what is left of the row starts the next one.
        const cells = find(root, 'GridLayout').children.map((cell) => cell.props)
        expect(cells.map(({ col, row, colSpan }) => ({ col, row, colSpan }))).toEqual([
          { col: 0, row: 0, colSpan: 3 },
          { col: 0, row: 2, colSpan: 5 },
          { col: 0, row: 4, colSpan: undefined },
        ])
        expect(find(root, 'GridLayout').props.rows).toBe('auto,0,auto,0,auto')
      } else {
        expect(style(byId('wide')).gridColumn).toBe('span 2')
        expect(style(byId('wider')).gridColumn).toBe('span 3')
        expect(style(byId('narrow')).gridColumn).toBeUndefined()
        const field = find(root, 'input')
        fire(field, 'onKeydown', { key: 'Escape', isComposing: true })
        fire(field, 'onKeydown', { key: 'Escape' })
        expect(escape).toHaveBeenCalledOnce()
      }
      expect(() => mount({ render: () => h(ui.MText, { text: 'No lines', maxLines: 0 }) })).toThrow(
        /maxLines must be a positive integer/,
      )
    })
    it('applies scoped typography and component defaults with explicit root styles last', async () => {
      const local = defineTheme({
        name: 'contract-brand',
        typography: { body: { fontFamily: 'serif', lineHeight: 1.6 } },
        components: {
          card: { padding: 31, elevation: 'md' },
          input: { fontSize: 19, paddingX: 22 },
          button: { paddingY: 18 },
        },
      })
      const active = ref(local)
      const root = mount({
        render: () =>
          h(ui.MThemeProvider, { theme: active.value }, () => [
            h(ui.MText, {
              id: 'branded-text',
              text: 'Brand',
              weight: '500',
              style: { fontSize: 27 },
            }),
            h(ui.MButton, { id: 'branded-button', text: 'Save', style: { padding: 9 } }),
            h(ui.MCard, { id: 'branded-card', padding: 11, style: { borderRadius: 7 } }),
            h(ui.MInput, { id: 'branded-input', label: 'Brand email', icon: 'mail' }),
          ]),
      })
      expect(style(byId(root, 'branded-text'))).toMatchObject({
        fontSize: 27,
        fontWeight: '500',
        fontFamily: isNative ? 'serif' : 'var(--m-text-font-family, serif)',
      })
      expect(style(byId(root, 'branded-button')).padding).toBe(9)
      expect(style(byId(root, 'branded-card'))).toMatchObject({
        paddingLeft: isNative ? 11 : '11px',
        borderRadius: 7,
      })
      const input = find(byId(root, 'branded-input'), isNative ? 'MavisTextField' : 'input')
      expect(style(input).fontSize).toBe(isNative ? 19 : 'var(--m-input-font-size, 19px)')
      expect(style(input)[isNative ? 'paddingLeft' : 'paddingInlineStart']).toBe(
        isNative ? 52 : 'calc(var(--m-input-padding-x, 22px) + 30px)',
      )
      active.value = defineTheme({
        name: 'next-brand',
        typography: { body: { fontFamily: 'monospace' } },
      })
      await settle()
      expect(String(style(byId(root, 'branded-text')).fontFamily)).toContain('monospace')
      expect(style(byId(root, 'branded-text')).fontSize).toBe(27)
    })

    it('updates inline runs and returns to plain text without losing whitespace', async () => {
      const inline = ref(true),
        value = ref('first')
      const root = mount({
        render: () =>
          h(ui.MText, { id: 'inline' }, () =>
            inline.value
              ? [
                  'Read ',
                  h(ui.MSpan, { emphasis: 'strong', tone: 'primary' }, () => value.value),
                  ' now.',
                ]
              : 'Plain again.',
          ),
      })
      const content = (el: TestNode): string =>
        el.text +
        el.children
          .filter((child) => child.tag !== '#comment')
          .map(content)
          .join('')
      expect(isNative ? byId(root, 'inline').props.text : content(byId(root, 'inline'))).toBe(
        'Read first now.',
      )
      if (isNative)
        expect(
          find(root, 'FormattedString')
            .children.map((span) => span.props.text)
            .join(''),
        ).toBe('Read first now.')
      value.value = 'second'
      await settle()
      expect(isNative ? byId(root, 'inline').props.text : content(byId(root, 'inline'))).toBe(
        'Read second now.',
      )
      inline.value = false
      await settle()
      expect(text(byId(root, 'inline'))).toBe('Plain again.')
      if (isNative) {
        expect(byId(root, 'inline').props.formattedText).toBeNull()
        expect(() => find(root, 'FormattedString')).toThrow()
      }
    })

    it('lets a scrolling Screen and a Sheet own keyboard placement for a Composer inside them', async () => {
      const owners: Record<string, boolean> = {}
      const Probe = vue.defineComponent({
        props: { name: { type: String, required: true } },
        setup(props) {
          const owned = vue.inject(coreVue.keyboardViewportOwner, () => false)
          return () => {
            owners[props.name] = owned()
            return h(ui.MText, { text: props.name })
          }
        },
      })
      const scroll = ref(true)
      mount({
        render: () =>
          h(ui.MScreen, { scroll: scroll.value }, () => [
            h(Probe, { name: 'screen' }),
            h(ui.MSheet, { open: true, title: 'Keyboard sheet' }, () =>
              h(Probe, { name: 'sheet' }),
            ),
          ]),
      })
      await settle()
      expect(owners.screen).toBe(true)
      expect(owners.sheet).toBe(true)
      scroll.value = false
      await settle()
      expect(owners.screen).toBe(false)
    })

    if (isNative)
      it('keeps scoped fonts in Sheet, Dialog and Toast content mounted by Screen', async () => {
        const brand = defineTheme({
          name: 'overlay-brand',
          colors: { surface: '#443344' },
          typography: { heading: { fontFamily: 'serif' }, body: { fontFamily: 'monospace' } },
        })
        const open = ref('sheet')
        const controller = createToastController()
        const root = mount({
          render: () =>
            h(ui.MScreen, {}, () =>
              h(ui.MThemeProvider, { theme: brand }, () => [
                h(ui.MSheet, { open: open.value === 'sheet', title: 'Scoped sheet' }, () =>
                  h(ui.MText, { text: 'Scoped body' }),
                ),
                h(ui.MDialog, { open: open.value === 'dialog', title: 'Scoped dialog' }),
                h(ui.MToast, { controller }),
              ]),
            ),
        })
        const all = (el: TestNode): TestNode[] => [el, ...el.children.flatMap(all)]
        const heading = (label: string) => all(root).find((el) => text(el) === label)!
        await settle()
        expect(String(style(heading('Scoped sheet')).fontFamily)).toContain('serif')
        expect(style(find(root, 'MavisSheetPanel')).backgroundColor).toBe('#443344')
        fire(
          all(root).find((el) => el.props.height === 0 && el.props.onLoaded)!,
          'onLoaded',
          {},
        )
        open.value = 'dialog'
        await settle()
        expect(String(style(heading('Scoped dialog')).fontFamily)).toContain('serif')
        open.value = ''
        fire(
          all(root).find((el) => el.props.margin === 16 && el.props.onLoaded)!,
          'onLoaded',
          { object: {} },
        )
        controller.show({ message: 'Scoped notification', duration: 0 })
        await settle()
        expect(String(style(heading('Scoped notification')).fontFamily)).toContain('monospace')
        disposeToast(controller)
      })

    it('keeps Chip selection controlled and removal independent, including disabled actions', async () => {
      const selected = ref(false),
        disabled = ref(false),
        accept = ref(false)
      const requests = vi.fn((value: boolean) => {
        if (accept.value) selected.value = value
      })
      const remove = vi.fn()
      const root = mount({
        render: () =>
          h(ui.MChip, {
            label: 'Design',
            selectable: true,
            removable: true,
            removeLabel: 'Remove Design',
            modelValue: selected.value,
            disabled: disabled.value,
            'onUpdate:modelValue': requests,
            onRemove: remove,
          }),
      })
      const all = (el: TestNode): TestNode[] => [el, ...el.children.flatMap(all)]
      const select = () =>
        isNative
          ? all(root).find(
              (el) =>
                el.props.accessibilityRole === 'button' && el.props.accessibilityLabel === 'Design',
            )!
          : find(root, 'button')
      const removal = () =>
        all(root).find((el) =>
          isNative
            ? el.props.accessibilityRole === 'button' &&
              el.props.accessibilityLabel === 'Remove Design'
            : el.tag === 'button' && el.props['aria-label'] === 'Remove Design',
        )!
      fire(select(), isNative ? 'onTap' : 'onClick')
      await settle()
      expect(requests).toHaveBeenLastCalledWith(true)
      expect(selected.value).toBe(false)
      accept.value = true
      fire(select(), isNative ? 'onTap' : 'onClick')
      await settle()
      expect(selected.value).toBe(true)
      expect(select().props[isNative ? 'accessibilityState' : 'aria-pressed']).toBe(
        isNative ? 'selected' : true,
      )
      fire(removal(), isNative ? 'onTap' : 'onClick')
      await settle()
      expect(remove).toHaveBeenCalledTimes(1)
      expect(requests).toHaveBeenCalledTimes(2)
      expect(selected.value).toBe(true)
      expect(removal()).toBeDefined()
      disabled.value = true
      await settle()
      fire(select(), isNative ? 'onTap' : 'onClick')
      fire(removal(), isNative ? 'onTap' : 'onClick')
      expect(requests).toHaveBeenCalledTimes(2)
      expect(remove).toHaveBeenCalledTimes(1)
      expect(select().props[isNative ? 'isEnabled' : 'disabled']).toBe(!isNative)
      if (isNative) expect(select().props.accessibilityState).toBe('disabled')
    })
    it('keeps static Chip labels out of the interactive sequence', () => {
      const root = mount({ render: () => h(ui.MChip, { label: 'Editorial', modelValue: true }) })
      if (!isNative) expect(() => find(root, 'button')).toThrow()
      else {
        const all = (el: TestNode): TestNode[] => [el, ...el.children.flatMap(all)]
        expect(all(root).some((el) => el.props.accessibilityRole === 'button')).toBe(false)
        expect(
          all(root).find((el) => el.props.accessibilityLabel === 'Editorial')?.props.onTap,
        ).toBeUndefined()
      }
    })
    it('leaves EmptyState actions interactive and emits no implicit recovery', async () => {
      const recover = vi.fn(),
        title = ref('Nothing saved')
      const root = mount({
        render: () =>
          h(
            ui.MEmptyState,
            { title: title.value, titleAs: 'h3' },
            {
              illustration: () => h(ui.MIcon, { name: 'bookmark' }),
              actions: () => h(ui.MButton, { onClick: recover }, { default: () => 'Explore' }),
            },
          ),
      })
      expect(recover).not.toHaveBeenCalled()
      fire(find(root, tags.button), isNative ? 'onTap' : 'onClick')
      expect(recover).toHaveBeenCalledTimes(1)
      title.value = 'A new beginning'
      await settle()
      if (!isNative) {
        const heading = find(root, 'h3')
        expect(heading.text || heading.children.map((child) => child.text).join('')).toBe(
          'A new beginning',
        )
      }
    })
    it('keeps Accordion requests controlled and unmounts only closed bodies', async () => {
      const expanded = ref<ChoiceValue[]>([0]),
        multiple = ref(false),
        disabled = ref(false),
        accept = ref(true)
      const items = ref([
        { value: 0 as ChoiceValue, title: 'Number' },
        { value: '0' as ChoiceValue, title: 'String' },
        { value: 'off', title: 'Blocked', disabled: true },
      ])
      const dispose = vi.fn(),
        requests = vi.fn((values: ChoiceValue[]) => {
          if (accept.value) expanded.value = values
        })
      const Body = {
        setup() {
          onBeforeUnmount(dispose)
          return () => h(ui.MText, { text: 'Answer' })
        },
      }
      const root = mount({
        render: () =>
          h(
            ui.MAccordion,
            {
              items: items.value,
              modelValue: expanded.value,
              multiple: multiple.value,
              disabled: disabled.value,
              label: 'Help',
              expandedLabel: 'Aberto',
              collapsedLabel: 'Fechado',
              'onUpdate:modelValue': requests,
            },
            { default: () => h(Body) },
          ),
      })
      const all = (el: TestNode): TestNode[] => [el, ...el.children.flatMap(all)]
      const headers = () =>
        all(root).filter((el) =>
          isNative ? el.props.accessibilityRole === 'button' : el.tag === 'button',
        )
      const activate = (index: number) => fire(headers()[index]!, isNative ? 'onTap' : 'onClick')
      if (isNative) expect(headers()[0]!.props.accessibilityValue).toBe('Aberto')
      else expect(headers()[0]!.props['aria-expanded']).toBe(true)
      activate(2)
      expect(requests).not.toHaveBeenCalled()
      accept.value = false
      await settle()
      activate(1)
      await settle()
      expect(expanded.value).toEqual([0])
      expect(dispose).not.toHaveBeenCalled()
      accept.value = true
      await settle()
      activate(1)
      await settle()
      expect(expanded.value).toEqual(['0'])
      expect(dispose).toHaveBeenCalledOnce()
      multiple.value = true
      await settle()
      activate(0)
      await settle()
      expect(expanded.value).toEqual(['0', 0])
      disabled.value = true
      await settle()
      const count = requests.mock.calls.length
      activate(0)
      expect(requests).toHaveBeenCalledTimes(count)
      items.value = items.value.filter((item) => item.value !== 0)
      await settle()
      expect(expanded.value).toEqual(['0', 0])
      expect(dispose).toHaveBeenCalledTimes(2)
    })
    it('keeps SegmentedControl controlled through rejection, removal and disable', async () => {
      const selected = ref<ChoiceValue | null>(0),
        accept = ref(false),
        disabled = ref(false)
      const options = ref([
        { value: 0 as ChoiceValue, label: 'Number' },
        { value: '0' as ChoiceValue, label: 'String' },
        { value: 'off', label: 'Blocked', disabled: true },
      ])
      const requests = vi.fn((value: ChoiceValue) => {
        if (accept.value) selected.value = value
      })
      const root = mount({
        render: () =>
          h(ui.MSegmentedControl, {
            options: options.value,
            modelValue: selected.value,
            disabled: disabled.value,
            label: 'Period',
            'onUpdate:modelValue': requests,
          }),
      })
      const all = (el: TestNode): TestNode[] => [el, ...el.children.flatMap(all)]
      const buttons = () =>
        all(root).filter((el) => el.tag === (isNative ? 'MavisSegmentButton' : 'button'))
      const activate = (index: number) => fire(buttons()[index]!, isNative ? 'onTap' : 'onClick')
      activate(0)
      activate(2)
      expect(requests).not.toHaveBeenCalled()
      activate(1)
      await settle()
      expect(selected.value).toBe(0)
      expect(buttons()[0]!.props[isNative ? 'accessibilityState' : 'aria-checked']).toBe(
        isNative ? 'checked' : true,
      )
      accept.value = true
      await settle()
      activate(1)
      await settle()
      expect(selected.value).toBe('0')
      disabled.value = true
      await settle()
      if (isNative) expect(buttons()[1]!.props.accessibilityState).toBe('checked')
      activate(0)
      expect(requests).toHaveBeenCalledTimes(2)
      options.value = options.value.filter((option) => option.value !== '0')
      await settle()
      expect(selected.value).toBe('0')
      expect(
        buttons().some((el) =>
          isNative
            ? String(el.props.accessibilityState).split(',').includes('checked')
            : el.props['aria-checked'] === true,
        ),
      ).toBe(false)
    })

    it.runIf(isNative)(
      'breaks wrapped segments onto even rows once the row is measured',
      async () => {
        const wrap = ref(true)
        const options = ref(
          ['Todas · 1', 'Em andamento · 0', 'Falharam · 0', 'Encerradas · 1'].map(
            (label, value) => ({
              value,
              label,
            }),
          ),
        )
        const root = mount({
          render: () =>
            h(ui.MSegmentedControl, {
              options: options.value,
              modelValue: 0,
              label: 'Filter',
              wrap: wrap.value,
            }),
        })
        const all = (el: TestNode): TestNode[] => [el, ...el.children.flatMap(all)]
        const buttons = () => all(root).filter((el) => el.tag === 'MavisSegmentButton')
        const row = all(root).find((el) => el.props.onLayoutChanged)!
        const breaks = () => buttons().map((el) => Boolean(style(el).flexWrapBefore))
        expect(breaks()).toEqual([false, false, false, false])
        for (const button of buttons()) fire(button, 'onLoaded', { object: {} })
        // A label word of 80 points needs a segment of 100: four do not fit 300, two do.
        fire(row, 'onLoaded', { object: { getActualSize: () => ({ width: 300 }) } })
        await settle()
        expect(style(row).flexWrap).toBe('wrap')
        expect(breaks()).toEqual([false, false, true, false])
        options.value = [...options.value, { value: 4, label: 'Pausadas · 2' }]
        await settle()
        for (const button of buttons()) fire(button, 'onLoaded', { object: {} })
        await settle()
        // Five segments of 100 points take three rows in 300: two, two and one.
        expect(breaks()).toEqual([false, false, true, false, true])
        wrap.value = false
        await settle()
        expect(breaks()).toEqual([false, false, false, false, false])
        expect(style(row).flexWrap).toBe('nowrap')
      },
    )

    it('renders decorative Button slots with precedence, loading guards and a stable label', async () => {
      const loading = ref(false)
      const click = vi.fn()
      const root = mount({
        render: () =>
          h(
            ui.MButton,
            {
              id: 'composed',
              text: 'Continue',
              icon: 'heart',
              trailingIcon: 'arrow-right',
              loading: loading.value,
              loadingText: 'Working',
              onClick: click,
            },
            {
              leading: () => h(ui.MBadge, { text: 'Studio' }),
              trailing: () => h(ui.MText, { text: 'VIP' }),
            },
          ),
      })
      expect(treeText(root)).toContain('Studio')
      expect(treeText(root)).toContain('Continue')
      expect(treeText(root)).toContain('VIP')
      expect(treeText(root)).not.toContain(iconGlyph('heart'))
      const control = byId(root, 'composed')
      if (isNative) expect(control.props.accessibilityLabel).toBe('Continue')
      fire(control, isNative ? 'onTap' : 'onClick')
      expect(click).toHaveBeenCalledOnce()
      loading.value = true
      await settle()
      expect(treeText(root)).toContain('Working')
      expect(treeText(root)).toContain('Studio')
      fire(control, isNative ? 'onTap' : 'onClick')
      expect(click).toHaveBeenCalledOnce()
      expect(() =>
        mount({
          render: () =>
            h(
              ui.MButton,
              { text: 'Outer' },
              {
                leading: () => h(ui.MButton, { text: 'Inner' }),
              },
            ),
        }),
      ).toThrow(/decorative/)
      const CustomMark = { render: () => h(ui.MInput, { label: 'Nested editor' }) }
      expect(() =>
        mount({
          render: () =>
            h(
              ui.MButton,
              { text: 'Outer' },
              {
                leading: () => h(CustomMark),
              },
            ),
        }),
      ).toThrow(/interactive Mavis/)
    })

    it.runIf(isNative)('draws the Button loading indicator on Android', () => {
      const root = mount({
        render: () =>
          h(ui.MButton, {
            text: 'Save',
            loading: true,
            loadingText: 'Saving',
            loadingIndicator: 'dots',
          }),
      })
      const decorations: TestNode[] = []
      const visit = (current: TestNode) => {
        if (
          current.tag === 'MavisBox' &&
          current.props.accessible === false &&
          current.props.isUserInteractionEnabled === false
        )
          decorations.push(current)
        current.children.forEach(visit)
      }
      visit(root)
      expect(decorations).toHaveLength(1)
    })

    it('isolates application Toast queues and disposes them with the owning app', async () => {
      const queues: ReturnType<typeof useToast>[] = []
      const callers = ref(true)
      const Caller = {
        setup() {
          queues.push(useToast({ scope: 'app' }))
          return () => null
        },
      }
      mount({ render: () => (callers.value ? h('container', [h(Caller), h(Caller)]) : null) })
      mount(Caller)
      expect(queues[0]).toBe(queues[1])
      expect(queues[0]).not.toBe(queues[2])
      callers.value = false
      await settle()
      expect(queues[0]!.show({ message: 'After route unmount' })).toBeTypeOf('number')
      apps.splice(-2, 1)[0]!.unmount()
      expect(queues[0]!.show({ message: 'After app disposal' })).toBeUndefined()
      expect(queues[2]!.show({ message: 'Other app stays live' })).toBeTypeOf('number')
    })

    it('retains only visited Tabs, deactivates hidden content and evicts removed keys', async () => {
      vi.stubGlobal(
        'ResizeObserver',
        class {
          observe() {}
          disconnect() {}
        },
      )
      vi.stubGlobal('requestAnimationFrame', () => 0)
      vi.stubGlobal('cancelAnimationFrame', () => {})
      const value = ref<string | number>(0)
      const tabs = ref([
        { value: 0 as string | number, label: 'Number' },
        { value: '0' as string | number, label: 'String' },
      ])
      const created = vi.fn(),
        disposed = vi.fn(),
        activated = vi.fn(),
        deactivated = vi.fn()
      const Panel = {
        setup() {
          created()
          const count = ref(0)
          onBeforeUnmount(disposed)
          onActivated(() => activated())
          onDeactivated(() => deactivated())
          return () =>
            h(ui.MButton, {
              id: 'cached-action',
              text: `Count ${count.value}`,
              onClick: () => count.value++,
            })
        },
      }
      const root = mount({
        render: () =>
          h(
            ui.MTabs,
            { tabs: tabs.value, modelValue: value.value, label: 'Cached', keepAlive: true },
            { default: () => h(Panel) },
          ),
      })
      expect(created).toHaveBeenCalledOnce()
      fire(byId(root, 'cached-action'), isNative ? 'onTap' : 'onClick')
      await settle()
      expect(treeText(root)).toContain('Count 1')
      value.value = '0'
      await settle()
      expect(created).toHaveBeenCalledTimes(2)
      expect(treeText(root)).not.toContain('Count 1')
      expect(deactivated).toHaveBeenCalledOnce()
      value.value = 0
      tabs.value.reverse()
      await settle()
      expect(treeText(root)).toContain('Count 1')
      expect(created).toHaveBeenCalledTimes(2)
      expect(disposed).not.toHaveBeenCalled()
      expect(activated).toHaveBeenCalledTimes(3)
      tabs.value = tabs.value.filter((tab) => tab.value === 0)
      await settle()
      expect(disposed).toHaveBeenCalledOnce()
      tabs.value = []
      await settle()
      expect(disposed).toHaveBeenCalledTimes(2)
      expect(() => byId(root, 'cached-action')).toThrow()
    })

    it('keeps Tabs controlled, distinct by value type, and mounts only the active panel', async () => {
      if (!isNative) {
        // Layout is exercised in browsers; this renderer only checks state and slot lifetime.
        vi.stubGlobal(
          'ResizeObserver',
          class {
            observe() {}
            disconnect() {}
          },
        )
        vi.stubGlobal('requestAnimationFrame', () => 0)
        vi.stubGlobal('cancelAnimationFrame', () => {})
      }
      const value = ref<string | number | null>(0),
        reject = ref(false),
        disabled = ref(false)
      const options = ref([
        { value: 0 as string | number, label: 'Number' },
        { value: '0' as string | number, label: 'String' },
        { value: 'blocked', label: 'Blocked', disabled: true },
      ])
      const disposed = vi.fn(),
        changes = vi.fn((next: string | number) => {
          if (!reject.value) value.value = next
        })
      const Panel = {
        setup() {
          onBeforeUnmount(disposed)
          return () => h(ui.MText, { text: 'Panel content' })
        },
      }
      const root = mount({
        render: () =>
          h(
            ui.MTabs,
            {
              modelValue: value.value,
              tabs: options.value,
              label: 'Sections',
              disabled: disabled.value,
              'onUpdate:modelValue': changes,
            },
            { default: () => h(Panel) },
          ),
      })
      const all = (el: TestNode): TestNode[] => [el, ...el.children.flatMap(all)]
      const buttons = () =>
        all(root).filter((el) => el.tag === (isNative ? 'MavisTabButton' : 'button'))
      const click = (index: number) => fire(buttons()[index]!, isNative ? 'onTap' : 'onClick')
      click(0)
      click(2)
      expect(changes).not.toHaveBeenCalled()
      click(1)
      await settle()
      expect(value.value).toBe('0')
      expect(changes).toHaveBeenCalledExactlyOnceWith('0')
      expect(disposed).toHaveBeenCalledOnce()
      reject.value = true
      click(0)
      await settle()
      expect(value.value).toBe('0')
      expect(disposed).toHaveBeenCalledOnce()
      disabled.value = true
      await settle()
      click(0)
      expect(changes).toHaveBeenCalledTimes(2)
      options.value = options.value.filter((option) => option.value !== '0')
      await settle()
      expect(value.value).toBe('0')
      expect(disposed).toHaveBeenCalledTimes(2)
      expect(all(root).some((el) => text(el) === 'Panel content')).toBe(false)
      options.value.push({ value: '0', label: 'Restored' })
      await settle()
      expect(all(root).some((el) => text(el) === 'Panel content')).toBe(true)
      value.value = null
      await settle()
      expect(disposed).toHaveBeenCalledTimes(3)
    })

    if (isNative)
      it('presents Dialog only on its active page, blocks the background and releases on navigation', async () => {
        const open = ref(true),
          loading = ref(false)
        const close = vi.fn(),
          confirm = vi.fn()
        const root = mount({
          render: () =>
            h(
              ui.MScreen,
              { scroll: true },
              {
                default: () =>
                  h(ui.MDialog, {
                    open: open.value,
                    loading: loading.value,
                    title: 'Decision',
                    onConfirm: confirm,
                    'onUpdate:open': (value: boolean) => {
                      open.value = value
                    },
                    onClose: close,
                  }),
              },
            ),
        })
        await settle()
        const anchor = find(root, 'MavisBox')
        expect(find(root, 'MavisScreenScroll').props.accessibilityHidden).toBe(false)
        fire(anchor, 'onLoaded')
        await settle()
        expect(find(root, 'MavisScreenScroll').props.accessibilityHidden).toBe(true)
        const all = (el: TestNode): TestNode[] => [el, ...el.children.flatMap(all)]
        const buttons = all(root).filter((el) => el.tag === 'MavisButton')
        fire(buttons[1]!, 'onTap')
        expect(confirm).toHaveBeenCalledOnce()
        expect(open.value).toBe(true)
        loading.value = true
        await settle()
        fire(buttons[0]!, 'onTap')
        expect(open.value).toBe(true)
        const { Application } = await import('@nativescript/core')
        Object.assign(Application, { suspended: true })
        fire(anchor, 'onUnloaded')
        await settle()
        expect(open.value).toBe(true)
        expect(close).not.toHaveBeenCalled()
        Object.assign(Application, { suspended: false })
        fire(anchor, 'onLoaded')
        await settle()
        expect(find(root, 'MavisScreenScroll').props.accessibilityHidden).toBe(true)
        fire(anchor, 'onUnloaded')
        await settle()
        expect(open.value).toBe(false)
        expect(close).toHaveBeenCalledExactlyOnceWith('navigation')
        expect(find(root, 'MavisScreenScroll').props.accessibilityHidden).toBe(false)
      })

    if (isNative)
      it('keeps Toast non-modal, gives Sheet priority and clears a retained page on unload', async () => {
        const toast = createToastController()
        const open = ref(false)
        const root = mount({
          render: () =>
            h(
              ui.MScreen,
              { scroll: true },
              {
                default: () => [
                  h(ui.MButton, { text: 'Background action' }),
                  h(ui.MToast, { controller: toast }),
                  h(
                    ui.MSheet,
                    { open: open.value, title: 'Modal' },
                    { default: () => h(ui.MText, { text: 'Body' }) },
                  ),
                ],
              },
            ),
        })
        await settle()
        const layer = find(root, 'MavisBox')
        const parent = { getActualSize: () => ({ width: 390, height: 844 }), on() {}, off() {} }
        fire(layer, 'onLoaded', { object: { parent, isLoaded: true } })
        toast.show({ message: 'Notice', duration: 0 })
        await settle()
        expect(find(root, 'MavisScreenScroll').props.accessibilityHidden).toBe(false)
        expect(layer.props.visibility).toBe('visible')
        open.value = true
        await settle()
        expect(find(root, 'MavisScreenScroll').props.accessibilityHidden).toBe(true)
        expect(layer.props.visibility).toBe('collapse')
        open.value = false
        await settle()
        expect(find(root, 'MavisScreenScroll').props.accessibilityHidden).toBe(false)
        expect(layer.props.visibility).toBe('visible')
        for (const listener of applicationEvents.get('suspend') ?? []) listener()
        fire(layer, 'onUnloaded')
        await settle()
        expect(layer.props.visibility).toBe('visible')
        for (const listener of applicationEvents.get('resume') ?? []) listener()
        fire(layer, 'onLoaded', { object: { parent, isLoaded: true } })
        await settle()
        expect(layer.props.visibility).toBe('visible')
        fire(layer, 'onUnloaded')
        await settle()
        expect(toast.show({ message: 'Late work' })).toBeUndefined()
        expect(layer.props.visibility).toBe('collapse')
      })

    it('opens Select without changing the model, commits once and cancels quietly', async () => {
      const value = ref<ChoiceValue | null>(null)
      const disabled = ref(false)
      const changes = vi.fn((next: ChoiceValue) => {
        value.value = next
      })
      const root = mount({
        render: () =>
          h(
            ui.MScreen,
            {},
            {
              default: () =>
                h(ui.MSelect, {
                  id: 'select',
                  label: 'Interest',
                  placeholder: 'Choose',
                  modelValue: value.value,
                  disabled: disabled.value,
                  options: [
                    { value: 1, label: 'Number' },
                    { value: '1', label: 'String' },
                    { value: 'off', label: 'Off', disabled: true },
                  ],
                  'onUpdate:modelValue': changes,
                }),
            },
          ),
      })
      const all = (el: TestNode): TestNode[] => [el, ...el.children.flatMap(all)]
      const choices = () =>
        all(root).filter((el) =>
          isNative ? el.tag === 'MavisRadioButton' : el.props.role === 'option',
        )
      const show = async () => {
        fire(byId(root, 'select'), isNative ? 'onTap' : 'onClick')
        await settle()
      }
      const choose = async (index: number) => {
        fire(choices()[index]!, isNative ? 'onTap' : 'onClick')
        await settle()
      }
      await show()
      expect(changes).not.toHaveBeenCalled()
      if (isNative) expect(dismissEditor).toHaveBeenCalledOnce()
      expect(choices()).toHaveLength(3)
      await choose(2)
      expect(changes).not.toHaveBeenCalled()
      await choose(0)
      expect(changes.mock.calls).toEqual([[1]])
      await show()
      await choose(0)
      expect(changes).toHaveBeenCalledOnce()
      await show()
      await choose(1)
      expect(changes.mock.calls).toEqual([[1], ['1']])
      await show()
      const close = all(root).find(
        (el) =>
          (isNative ? el.props.accessibilityRole === 'button' : el.tag === tags.button) &&
          el.props[isNative ? 'accessibilityLabel' : 'aria-label'] === 'Close',
      )!
      fire(close, isNative ? 'onTap' : 'onClick')
      await settle()
      expect(changes).toHaveBeenCalledTimes(2)
      disabled.value = true
      await settle()
      await show()
      expect(choices()).toHaveLength(0)
      value.value = null
      await settle()
      expect(changes).toHaveBeenCalledTimes(2)
    })

    it('keeps Select controlled through rejection and live changes, and drops stale activations', async () => {
      const options = ref<ChoiceOption[]>([
        { value: 'a', label: 'Alpha' },
        { value: 'b', label: 'Beta' },
      ])
      const value = ref<ChoiceValue | null>('a')
      const disabled = ref(false)
      const requests = vi.fn()
      const root = mount({
        render: () =>
          h(
            ui.MScreen,
            {},
            {
              default: () =>
                h(ui.MSelect, {
                  id: 'select',
                  label: 'Interest',
                  modelValue: value.value,
                  options: options.value,
                  disabled: disabled.value,
                  'onUpdate:modelValue': requests,
                }),
            },
          ),
      })
      const all = (el: TestNode): TestNode[] => [el, ...el.children.flatMap(all)]
      const choices = () =>
        all(root).filter((el) =>
          isNative ? el.tag === 'MavisRadioButton' : el.props.role === 'option',
        )
      const show = async () => {
        fire(byId(root, 'select'), isNative ? 'onTap' : 'onClick')
        await settle()
      }
      const activate = (el: TestNode) => fire(el, isNative ? 'onTap' : 'onClick')
      await show()
      activate(choices()[1]!)
      await settle()
      expect(value.value).toBe('a')
      expect(requests.mock.calls).toEqual([['b']])
      await show()
      const stale = choices()[0]!
      options.value = [{ value: 'b', label: 'Translated', disabled: true }]
      await settle()
      activate(stale)
      activate(choices()[0]!)
      await settle()
      expect(requests).toHaveBeenCalledOnce()
      expect(value.value).toBe('a')
      value.value = null
      disabled.value = true
      await settle()
      expect(choices()).toHaveLength(0)
      expect(requests).toHaveBeenCalledOnce()
    })

    it('keeps Radio selection typed and suppresses repeated or disabled activation', async () => {
      const value = ref<ChoiceValue | null>(null)
      const changes: ChoiceValue[] = []
      const root = mount({
        render: () =>
          h(ui.MRadioGroup, {
            label: 'Pace',
            modelValue: value.value,
            options: [
              { value: 1, label: 'Number' },
              { value: '1', label: 'String' },
              { value: 'off', label: 'Disabled', disabled: true },
            ],
            'onUpdate:modelValue': (next: ChoiceValue) => {
              changes.push(next)
              value.value = next
            },
          }),
      })
      const collect = (el: TestNode): TestNode[] => [el, ...el.children.flatMap(collect)]
      const controls = () =>
        collect(root).filter((el) => el.tag === (isNative ? 'MavisRadioButton' : 'input'))
      const checked = (el: TestNode) =>
        isNative ? el.props.accessibilityState === 'checked' : el.props.checked
      const activate = (index: number) => fire(controls()[index]!, isNative ? 'onTap' : 'onChange')
      expect(controls().every((el) => !checked(el))).toBe(true)
      activate(0)
      await settle()
      expect(value.value).toBe(1)
      expect(checked(controls()[0]!)).toBe(true)
      activate(0)
      activate(2)
      await settle()
      expect(changes).toEqual([1])
      activate(1)
      await settle()
      expect(changes).toEqual([1, '1'])
      expect(controls().map(checked)).toEqual([false, true, false])
    })

    it('keeps Radio controlled through rejection, removal, disabling and external reset', async () => {
      const value = ref<ChoiceValue | null>('a')
      const options = ref<ChoiceOption[]>([
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B', helperText: 'Old help' },
      ])
      const disabled = ref(false)
      const changes = vi.fn()
      const root = mount({
        render: () =>
          h(ui.MRadioGroup, {
            label: 'Pace',
            modelValue: value.value,
            options: options.value,
            disabled: disabled.value,
            'onUpdate:modelValue': changes,
          }),
      })
      const collect = (el: TestNode): TestNode[] => [el, ...el.children.flatMap(collect)]
      const controls = () =>
        collect(root).filter((el) => el.tag === (isNative ? 'MavisRadioButton' : 'input'))
      const checked = (el: TestNode) =>
        isNative ? el.props.accessibilityState === 'checked' : el.props.checked
      fire(controls()[1]!, isNative ? 'onTap' : 'onChange')
      await settle()
      expect(changes.mock.calls).toEqual([['b']])
      expect(controls().map(checked)).toEqual([true, false])
      options.value[0]!.disabled = true
      await settle()
      expect(checked(controls()[0]!)).toBe(true)
      expect(controls()[0]!.props[isNative ? 'isEnabled' : 'disabled']).toBe(!isNative)
      options.value = [options.value[1]!]
      await settle()
      expect(controls().map(checked)).toEqual([false])
      options.value = [
        { value: 'b', label: 'B translated' },
        { value: 'a', label: 'A translated' },
      ]
      await settle()
      expect(controls().map(checked)).toEqual([false, true])
      if (isNative) expect(controls()[0]!.props.accessibilityHint).toBe('')
      value.value = null
      disabled.value = true
      await settle()
      fire(controls()[0]!, isNative ? 'onTap' : 'onChange')
      await settle()
      expect(changes).toHaveBeenCalledTimes(1)
      expect(controls().every((el) => !checked(el))).toBe(true)
    })

    it('resolves a mixed Checkbox to checked once, including a previously checked model', async () => {
      for (const initial of [false, true]) {
        const value = ref(initial)
        const mixed = ref(true)
        const events: unknown[][] = []
        const root = mount({
          render: () =>
            h(ui.MCheckbox, {
              label: 'All topics',
              modelValue: value.value,
              indeterminate: mixed.value,
              'onUpdate:indeterminate': (next: boolean) => {
                events.push(['mixed', next])
                mixed.value = next
              },
              'onUpdate:modelValue': (next: boolean) => {
                events.push(['checked', next])
                value.value = next
              },
            }),
        })
        const control = find(root, isNative ? 'MavisCheckboxButton' : 'input')
        fire(control, isNative ? 'onTap' : 'onChange', {
          target: { checked: false, indeterminate: false },
        })
        await settle()
        expect(events).toEqual([
          ['mixed', false],
          ['checked', true],
        ])
        expect(value.value).toBe(true)
        expect(mixed.value).toBe(false)
        fire(control, isNative ? 'onTap' : 'onChange', {
          target: { checked: false, indeterminate: false },
        })
        await settle()
        expect(events.at(-1)).toEqual(['checked', false])
        expect(events).toHaveLength(3)
      }
    })

    it('keeps Checkbox values controlled and does not emit for external or disabled changes', async () => {
      const value = ref(false)
      const mixed = ref(true)
      const disabled = ref(false)
      const checkedChange = vi.fn()
      const mixedChange = vi.fn()
      const root = mount({
        render: () =>
          h(ui.MCheckbox, {
            label: 'Topics',
            modelValue: value.value,
            indeterminate: mixed.value,
            disabled: disabled.value,
            'onUpdate:modelValue': checkedChange,
            'onUpdate:indeterminate': mixedChange,
          }),
      })
      const control = find(root, isNative ? 'MavisCheckboxButton' : 'input')
      const target = { checked: true, indeterminate: false }
      fire(control, isNative ? 'onTap' : 'onChange', { target })
      await settle()
      expect(checkedChange.mock.calls).toEqual([[true]])
      expect(mixedChange.mock.calls).toEqual([[false]])
      if (isNative) expect(control.props.accessibilityValue).toBe('Partially selected')
      else {
        expect(target).toEqual({ checked: false, indeterminate: true })
        expect(control.props['aria-checked']).toBe('mixed')
      }
      value.value = true
      mixed.value = false
      disabled.value = true
      await settle()
      fire(control, isNative ? 'onTap' : 'onChange', { target })
      await settle()
      expect(checkedChange).toHaveBeenCalledTimes(1)
      expect(mixedChange).toHaveBeenCalledTimes(1)
      if (isNative) expect(control.props.accessibilityValue).toBe('')
      expect(control.props[isNative ? 'isEnabled' : 'disabled']).toBe(!isNative)
      expect(control.props[isNative ? 'accessibilityState' : 'checked']).toBe(
        isNative ? 'checked' : true,
      )
    })

    it('keeps Switch controlled across user changes, external writes and disabled state', async () => {
      const value = ref(false)
      const disabled = ref(false)
      const changes = vi.fn()
      const root = mount({
        render: () =>
          h(ui.MSwitch, {
            id: 'preference',
            label: 'Notifications',
            helperText: 'People you follow',
            modelValue: value.value,
            disabled: disabled.value,
            'onUpdate:modelValue': changes,
          }),
      })
      const control = find(root, isNative ? 'Switch' : 'button')
      const state = () => control.props[isNative ? 'checked' : 'aria-checked']
      expect(state()).toBe(false)
      if (isNative) {
        const view = nativeEvents({ checked: false })
        fire(control, 'onLoaded', { object: view })
        view.checked = true
        fire(control, 'onCheckedChange', { object: view, value: true })
        await settle()
        expect(view.checked).toBe(false) // parent rejected the proposed value
      } else fire(control, 'onClick')
      expect(changes.mock.calls).toEqual([[true]])
      expect(state()).toBe(false)
      value.value = true
      await settle()
      expect(state()).toBe(true)
      if (isNative) fire(control, 'onCheckedChange', { object: {}, value: true })
      expect(changes).toHaveBeenCalledTimes(1)
      disabled.value = true
      await settle()
      fire(control, isNative ? 'onCheckedChange' : 'onClick', { object: {}, value: false })
      expect(changes).toHaveBeenCalledTimes(1)
      expect(control.props[isNative ? 'isEnabled' : 'disabled']).toBe(!isNative)
    })

    it('accepts each Switch activation once and reflects the parent boolean', async () => {
      const value = ref(false)
      const changes = vi.fn((next: boolean) => {
        value.value = next
      })
      const root = mount({
        render: () =>
          h(ui.MSwitch, {
            label: 'Notifications',
            modelValue: value.value,
            'onUpdate:modelValue': changes,
          }),
      })
      const control = find(root, isNative ? 'Switch' : 'button')
      for (const next of [true, false, true]) {
        fire(control, isNative ? 'onCheckedChange' : 'onClick', { object: {}, value: next })
        await settle()
        expect(value.value).toBe(next)
        expect(control.props[isNative ? 'checked' : 'aria-checked']).toBe(next)
      }
      expect(changes.mock.calls).toEqual([[true], [false], [true]])
    })

    if (isNative) {
      it('rejects a native vertical drag but preserves horizontal and later keyboard activation', async () => {
        vi.useFakeTimers()
        try {
          const changes = vi.fn()
          const root = mount({
            render: () => h(ui.MSwitch, { label: 'Updates', 'onUpdate:modelValue': changes }),
          })
          const control = find(root, 'Switch')
          const view = nativeEvents({ checked: false })
          fire(control, 'onLoaded', { object: view })
          const touch = (action: string, x: number, y: number) =>
            view.notify('touch', { action, getX: () => x, getY: () => y })
          touch('down', 10, 10)
          touch('move', 12, 45)
          touch('up', 12, 60)
          view.checked = true
          fire(control, 'onCheckedChange', { object: view, value: true })
          await settle()
          expect(changes).not.toHaveBeenCalled()
          expect(view.checked).toBe(false)
          vi.runAllTimers()
          fire(control, 'onCheckedChange', { object: view, value: true })
          expect(changes).toHaveBeenCalledTimes(1)
          touch('down', 10, 10)
          touch('move', 45, 12)
          touch('up', 60, 12)
          fire(control, 'onCheckedChange', { object: view, value: true })
          expect(changes).toHaveBeenCalledTimes(2)
          fire(control, 'onUnloaded')
          expect(vi.getTimerCount()).toBe(0)
        } finally {
          vi.useRealTimers()
        }
      })

      it('toggles from the label and cancels pending restoration after unload', async () => {
        const changes = vi.fn()
        const disabled = ref(false)
        const root = mount({
          render: () =>
            h(ui.MSwitch, {
              label: 'Notifications',
              disabled: disabled.value,
              'onUpdate:modelValue': changes,
            }),
        })
        const label = find(root, 'MavisLabel').parent!
        fire(label, 'onTap')
        expect(changes.mock.calls).toEqual([[true]])
        disabled.value = true
        await settle()
        fire(label, 'onTap')
        expect(changes).toHaveBeenCalledTimes(1)
        const control = find(root, 'Switch')
        const view = nativeEvents({ checked: true })
        fire(control, 'onLoaded', { object: view })
        view.checked = true
        fire(control, 'onCheckedChange', { object: view, value: true })
        fire(control, 'onUnloaded')
        await settle()
        expect(view.checked).toBe(true)
        fire(control, 'onLoaded', { object: view })
        expect(view.checked).toBe(false)
        expect(view.observerCount('touch')).toBe(1)
        fire(control, 'onUnloaded')
        expect(view.observerCount('touch')).toBe(0)
      })
    }

    if (isNative) {
      it('lays a floating label over the empty editor and keeps the placeholder for focus', async () => {
        const value = ref('')
        const root = mount({
          render: () =>
            h(ui.MInput, {
              label: 'City',
              floatingLabel: true,
              placeholder: 'Where?',
              icon: 'map-pin',
              modelValue: value.value,
            }),
        })
        const field = find(root, 'MavisTextField')
        const walk = (node: TestNode): TestNode[] => [node, ...node.children.flatMap(walk)]
        const labels = walk(root).filter(
          (node) => node.tag === 'MavisLabel' && node.props.text === 'City',
        )
        expect(labels).toHaveLength(1)
        expect(labels[0]!.props.row).toBe(1)
        expect(labels[0]!.props.isUserInteractionEnabled).toBe(false)
        expect(labels[0]!.props.accessibilityHidden).toBe(true)
        expect(field.props.accessibilityLabel).toBe('City')
        expect(field.props.hint).toBe('')
        fire(field, 'onFocus')
        await nextTick()
        expect(field.props.hint).toBe('Where?')
        fire(field, 'onBlur')
        value.value = 'Recife'
        await nextTick()
        expect(field.props.hint).toBe('Where?')
      })

      it('lets Android finish focusing before painting the focus ring and cancels stale feedback', async () => {
        vi.useFakeTimers()
        try {
          const focus = vi.fn()
          const visible = ref(true)
          const root = mount({
            render: () => (visible.value ? h(ui.MInput, { label: 'Name', onFocus: focus }) : null),
          })
          const field = find(root, 'MavisTextField')
          // The editor keeps its resting border; the focused one is a ring drawn over it.
          const ring = () => find(root, 'MavisBox')
          let hasFocus = true
          Object.assign(field, {
            nativeView: { isLoaded: true, android: { hasFocus: () => hasFocus } },
          })

          fire(field, 'onFocus')
          expect(focus).toHaveBeenCalledOnce()
          await nextTick()
          expect(style(ring()).borderColor).toBe(mavis.colors.border)
          vi.runAllTimers()
          await nextTick()
          expect(style(ring()).borderColor).toBe(mavis.colors.primary)
          expect(style(field).borderColor).toBe(mavis.colors.border)

          fire(field, 'onBlur')
          fire(field, 'onFocus')
          fire(field, 'onBlur')
          vi.runAllTimers()
          await nextTick()
          expect(style(ring()).borderColor).toBe(mavis.colors.border)

          fire(field, 'onFocus')
          hasFocus = false
          vi.runAllTimers()
          await nextTick()
          expect(style(ring()).borderColor).toBe(mavis.colors.border)

          fire(field, 'onFocus')
          fire(field, 'onUnloaded')
          expect(vi.getTimerCount()).toBe(0)
          fire(field, 'onFocus')
          visible.value = false
          await nextTick()
          expect(vi.getTimerCount()).toBe(0)
        } finally {
          vi.useRealTimers()
        }
      })
    }

    it('keeps Input actions separate from editing and blocks disabled/readonly activation', async () => {
      const disabled = ref(false),
        readonly = ref(false),
        actionDisabled = ref(false)
      const action = vi.fn(),
        edit = vi.fn()
      const root = mount({
        render: () =>
          h(ui.MInput, {
            label: 'Password',
            modelValue: 'secret',
            type: 'password',
            disabled: disabled.value,
            readonly: readonly.value,
            trailingAction: { icon: 'eye', label: 'Show password', disabled: actionDisabled.value },
            onAction: action,
            'onUpdate:modelValue': edit,
          }),
      })
      Object.assign(find(root, isNative ? 'MavisTextField' : 'input'), { blur: vi.fn() })
      const button = isNative ? actionByLabel(root, 'Show password') : find(root, tags.button)
      fire(button, isNative ? 'onTap' : 'onClick')
      expect(action.mock.calls).toEqual([[]])
      expect(edit).not.toHaveBeenCalled()
      if (!isNative) expect(button.props.type).toBe('button')
      for (const state of [disabled, readonly, actionDisabled]) {
        state.value = true
        await nextTick()
        fire(button, isNative ? 'onTap' : 'onClick')
        expect(action).toHaveBeenCalledOnce()
        state.value = false
        await nextTick()
      }
    })

    it('exposes a portable focus handle and blocks disabled focus', async () => {
      const handle = ref<import('../packages/core/src/input.js').InputHandle>()
      const disabled = ref(false)
      const root = mount({
        setup: () => () => h(ui.MInput, { ref: handle, label: 'Handle', disabled: disabled.value }),
      })
      const field = find(root, isNative ? 'MavisTextField' : 'input')
      const focus = vi.fn(),
        blur = vi.fn()
      Object.assign(
        field,
        isNative ? { nativeView: { focus, dismissSoftInput: blur } } : { focus, blur },
      )
      handle.value!.focus()
      expect(focus).toHaveBeenCalledOnce()
      handle.value!.blur()
      expect(blur).toHaveBeenCalledOnce()
      disabled.value = true
      await nextTick()
      expect(blur).toHaveBeenCalledTimes(2)
      handle.value!.focus()
      expect(focus).toHaveBeenCalledOnce()
    })

    it('preserves text edits and external resets without coercion or duplicate updates', async () => {
      const value = ref('001.20')
      const readonly = ref(false)
      const changes = vi.fn()
      const root = mount({
        render: () =>
          h(ui.MInput, {
            modelValue: value.value,
            label: 'Amount',
            readonly: readonly.value,
            maxLength: 12,
            'onUpdate:modelValue': (next: string) => {
              changes(next)
              value.value = next
            },
          }),
      })
      const field = find(root, isNative ? 'MavisTextField' : 'input')
      Object.assign(field, { nativeView: { dismissSoftInput: vi.fn() } })
      const edit = (value: string) =>
        fire(
          field,
          isNative ? 'onTextChange' : 'onInput',
          isNative ? { value } : { target: { value } },
        )
      for (const next of ['001.', '  São 日本  ', '']) {
        edit(next)
        await nextTick()
        expect(value.value).toBe(next)
        edit(next)
      }
      expect(changes.mock.calls).toEqual([['001.'], ['  São 日本  '], ['']])
      value.value = 'External text longer than maxLength'
      await nextTick()
      expect(field.props[isNative ? 'text' : 'value']).toBe(value.value)
      expect(changes).toHaveBeenCalledTimes(3)
      readonly.value = true
      await nextTick()
      edit('Rejected')
      expect(changes).toHaveBeenCalledTimes(3)
    })

    it('submits only single-line edits outside composition and keeps newline editing separate', async () => {
      const multiline = ref(false)
      const submit = vi.fn()
      const root = mount({
        render: () =>
          h(ui.MInput, { label: 'Message', multiline: multiline.value, onSubmit: submit }),
      })
      const field = find(root, isNative ? 'MavisTextField' : 'input')
      if (isNative) {
        fire(field, 'onReturnPress', { object: { text: '文', ios: { markedTextRange: {} } } })
        fire(field, 'onReturnPress', { object: { text: '文' } })
      } else {
        fire(field, 'onKeydown', { key: 'Enter', isComposing: true, target: { value: '文' } })
        fire(field, 'onKeydown', { key: 'Enter', preventDefault() {}, target: { value: '文' } })
      }
      expect(submit.mock.calls).toEqual([['文']])
      multiline.value = true
      await nextTick()
      const area = find(root, isNative ? 'MavisTextView' : 'textarea')
      fire(
        area,
        isNative ? 'onReturnPress' : 'onKeydown',
        isNative ? { object: { text: 'one\ntwo' } } : { key: 'Enter' },
      )
      expect(submit).toHaveBeenCalledOnce()
    })

    it('uses the same action defaults, explicit text precedence and payload-free events', async () => {
      const loading = ref(false)
      const label = ref('Confirmar escolha')
      const click = vi.fn()
      let setTheme!: (theme: typeof mavis) => void
      const root = mount({
        setup() {
          setTheme = ui.useMavisTheme().setTheme
          return () =>
            h(
              ui.MButton,
              {
                text: '',
                loading: loading.value,
                loadingText: 'Aguarde…',
                accessibilityLabel: label.value,
                id: 'action',
                style: { opacity: 0.8 },
                onClick: click,
              },
              { default: () => 'Ignored slot' },
            )
        },
      })
      const button = find(root, tags.button)
      expect(text(button)).toBe('')
      expect(style(button)).toMatchObject({ backgroundColor: mavis.colors.primary, opacity: 0.8 })
      expect(button.props[isNative ? 'accessibilityLabel' : 'aria-label']).toBe(label.value)
      fire(button, isNative ? 'onTap' : 'onClick', { platformEvent: true })
      expect(click.mock.calls).toEqual([[]])
      loading.value = true
      setTheme(midnight)
      await nextTick()
      // The Web label moves into its own element so loading can hand over to it.
      expect(treeText(button).trim()).toBe('Aguarde…')
      expect(button.props[isNative ? 'isEnabled' : 'disabled']).toBe(false)
      if (!isNative) expect(button.props['aria-disabled']).toBe(true)
      expect(style(button).backgroundColor).toBe(midnight.colors.primary)
      fire(button, isNative ? 'onTap' : 'onClick', { preventDefault: vi.fn() })
      expect(click).toHaveBeenCalledOnce()
      label.value = 'Nova ação'
      await nextTick()
      expect(button.props[isNative ? 'accessibilityLabel' : 'aria-label']).toBe('Nova ação')
    })

    it('keeps row/column defaults and explicit geometry consistent', () => {
      const root = mount({
        render: () =>
          h(
            ui.MColumn,
            { id: 'column', padding: 'lg', paddingX: 0 },
            {
              default: () =>
                h(
                  ui.MRow,
                  { id: 'row', gap: 'sm', wrap: true, width: '50%' },
                  {
                    default: () => h(ui.MText, { id: 'text', grow: 1, text: 'Content' }),
                  },
                ),
            },
          ),
      })
      expect(style(byId(root, 'column'))).toMatchObject({
        flexDirection: 'column',
        alignItems: isNative ? 'stretch' : 'var(--m-layout-align, stretch)',
        flexShrink: 0,
      })
      expect(style(byId(root, 'column'))).toMatchObject(
        isNative
          ? { paddingLeft: 0, paddingRight: 0, paddingTop: 24, paddingBottom: 24 }
          : { paddingLeft: '0px', paddingRight: '0px', paddingTop: '24px', paddingBottom: '24px' },
      )
      expect(style(byId(root, 'row'))).toMatchObject({
        flexDirection: 'row',
        alignItems: isNative ? 'center' : 'var(--m-layout-align, center)',
        flexWrap: 'wrap',
        width: '50%',
      })
      expect(style(byId(root, 'text'))).toMatchObject({ flexGrow: 1, flexShrink: 1 })
    })

    it('leaves the style of a layout prop alone until the prop is given', async () => {
      const radius = ref<number | undefined>(undefined)
      const root = mount({
        render: () =>
          h(
            ui.MRow,
            { id: 'row', radius: radius.value, paddingY: 'sm' },
            { default: () => h(ui.MBox, { id: 'box', backgroundColor: '#123456' }) },
          ),
      })
      const row = () => style(byId(root, 'row'))
      const box = () => style(byId(root, 'box'))
      expect(Object.keys(row())).toEqual(
        expect.not.arrayContaining([
          'borderRadius',
          'paddingLeft',
          'paddingRight',
          'width',
          'height',
          'backgroundColor',
        ]),
      )
      expect(row()).toMatchObject(
        isNative
          ? { paddingTop: 8, paddingBottom: 8 }
          : { paddingTop: '8px', paddingBottom: '8px' },
      )
      expect(Object.keys(box())).toEqual(expect.not.arrayContaining(['paddingTop', 'borderRadius']))
      expect(box().backgroundColor).toBe('#123456')
      radius.value = 12
      await settle()
      expect(row().borderRadius).toBe(isNative ? 12 : '12px')
      radius.value = undefined
      await settle()
      expect(Object.keys(row())).not.toContain('borderRadius')
    })

    it('renders decorative and labeled icons from the bundled font', () => {
      const root = mount({
        render: () =>
          h(
            ui.MRow,
            {},
            {
              default: () => [
                h(ui.MIcon, { id: 'plain', name: 'search' }),
                h(ui.MIcon, {
                  id: 'named',
                  name: 'circle-check',
                  label: 'Done',
                  tone: 'success',
                  size: 'lg',
                }),
              ],
            },
          ),
      })
      const plain = byId(root, 'plain')
      const named = byId(root, 'named')
      expect(plain.tag).toBe(tags.icon)
      const glyph = (el: TestNode) => (isNative ? el.props.text : el.text)
      expect(glyph(plain)).toBe(iconGlyph('search'))
      expect(glyph(named)).toBe(iconGlyph('circle-check'))
      if (isNative) {
        expect(plain.props).toMatchObject({ accessible: false, accessibilityHidden: true })
        expect(named.props).toMatchObject({
          accessible: true,
          accessibilityHidden: false,
          accessibilityRole: 'image',
          accessibilityLabel: 'Done',
        })
        expect(style(plain)).toMatchObject({ fontFamily: 'lucide', fontSize: 20, flexShrink: 0 })
        expect(style(named).fontSize).toBe(24)
      } else {
        expect(plain.props['aria-hidden']).toBe('true')
        expect(named.props).toMatchObject({ role: 'img', 'aria-label': 'Done' })
        expect(style(plain)).toMatchObject({ fontFamily: 'lucide', fontSize: '20px' })
        expect(style(named).fontSize).toBe('24px')
      }
      expect(style(named).color).toBe(mavis.colors.success)
      expect(() => mount({ render: () => h(ui.MIcon, { name: 'not-an-icon' as never }) })).toThrow(
        RangeError,
      )
    })

    it('draws button icons beside the text and requires a name for icon-only buttons', () => {
      const root = mount({
        render: () =>
          h(
            ui.MRow,
            {},
            {
              default: () => [
                h(ui.MButton, { id: 'add', icon: 'plus', text: 'Add' }),
                h(ui.MButton, {
                  id: 'next',
                  trailingIcon: 'arrow-right',
                  size: 'lg',
                  text: 'Next',
                }),
                h(ui.MButton, { id: 'only', icon: 'heart', accessibilityLabel: 'Favorite' }),
              ],
            },
          ),
      })
      const add = byId(root, 'add')
      const next = byId(root, 'next')
      const only = byId(root, 'only')
      if (isNative) {
        expect(text(find(add, 'MavisLabel'))).toBe('Add')
        expect(find(add, 'MavisIcon').props.text).toBe(iconGlyph('plus'))
        expect(style(find(add, 'MavisLabel')).fontSize).toBe(mavis.control.md.fontSize)
        expect(find(next, 'MavisIcon').props.text).toBe(iconGlyph('arrow-right'))
        expect(style(find(next, 'MavisIcon')).fontSize).toBe(24)
        expect(find(only, 'MavisIcon').props.text).toBe(iconGlyph('heart'))
        // Separate labels retain platform text scaling; no AbsoluteSizeSpan for text.
        expect(() => find(add, 'FormattedString')).toThrow()
        expect(only.props.accessibilityLabel).toBe('Favorite')
        expect(style(only).paddingLeft).toBe(style(only).paddingRight)
        expect(style(only).paddingLeft).toBeLessThan(style(add).paddingLeft as number)
      } else {
        const glyphs = (el: TestNode) =>
          el.children.filter((c) => c.props.class === 'm-icon').map((c) => c.text)
        expect(glyphs(add)).toEqual([iconGlyph('plus')])
        expect(add.children.map((c) => c.text ?? c.children.map((n) => n.text).join(''))).toContain(
          'Add',
        )
        expect(add.children[0]!.props['aria-hidden']).toBe('true')
        expect(glyphs(next)).toEqual([iconGlyph('arrow-right')])
        expect(style(next.children.at(-1)!).fontSize).toBe('24px')
        expect(only.props['aria-label']).toBe('Favorite')
        expect(style(add).display).toBe('inline-flex')
      }
      expect(() => mount({ render: () => h(ui.MButton, { icon: 'heart' }) })).toThrow(RangeError)
    })

    it('draws input icons inside the editor box without taking touches', () => {
      const root = mount({
        render: () =>
          h(ui.MInput, {
            id: 'field',
            label: 'Email',
            modelValue: '',
            icon: 'mail',
            trailingIcon: 'x',
            error: 'Check it',
          }),
      })
      const editor = byId(root, 'field')
      if (isNative) {
        const icons = editor.parent!.children.filter((c) => c.tag === 'MavisIcon')
        expect(icons.map((c) => c.props.text)).toEqual([iconGlyph('mail'), iconGlyph('x')])
        expect(icons[0]!.props).toMatchObject({
          row: 1,
          isUserInteractionEnabled: false,
          accessibilityHidden: true,
        })
        expect(style(icons[0]!)).toMatchObject({
          horizontalAlignment: 'left',
          color: mavis.colors.danger,
        })
        expect(style(icons[1]!).horizontalAlignment).toBe('right')
        expect(style(editor).paddingLeft).toBeGreaterThan(16)
        expect(style(editor).paddingRight).toBeGreaterThan(16)
      } else {
        const icons = editor.parent!.children.filter((c) => c.props.class === 'm-icon')
        expect(icons.map((c) => c.text)).toEqual([iconGlyph('mail'), iconGlyph('x')])
        expect(icons[0]!.props['aria-hidden']).toBe('true')
        expect(style(icons[0]!)).toMatchObject({
          position: 'absolute',
          pointerEvents: 'none',
          color: mavis.colors.danger,
        })
        expect(style(editor).paddingInlineStart).toBe('calc(var(--m-input-padding-x, 16px) + 30px)')
        expect(style(editor).paddingInlineEnd).toBe('calc(var(--m-input-padding-x, 16px) + 30px)')
      }
    })

    it('forwards root attributes and styles without leaking Mavis props', async () => {
      const hidden = ref(true)
      const root = mount({
        render: () =>
          h(
            ui.MBox,
            {
              id: 'box',
              class: 'consumer',
              radius: 0,
              height: 100,
              backgroundColor: '#112233',
              accessibilityLabel: 'Layer',
              accessibilityHidden: hidden.value,
              style: { opacity: 0.7 },
            },
            { default: () => h(ui.MText, { text: 'Layer' }) },
          ),
      })
      const box = byId(root, 'box')
      expect(box.tag).toBe(isNative ? 'MavisBox' : 'div')
      expect(box.props.class).toContain('consumer')
      expect(style(box)).toMatchObject({
        opacity: 0.7,
        backgroundColor: '#112233',
        borderRadius: isNative ? 0 : '0px',
      })
      expect(box.props[isNative ? 'accessibilityHidden' : 'aria-hidden']).toBe(true)
      expect(box.props.radius).toBeUndefined()
      hidden.value = false
      await nextTick()
      expect(box.props[isNative ? 'accessibilityHidden' : 'aria-hidden']).toBe(false)
    })

    it('reads a labelled card with no action as one element', async () => {
      const label = ref<string | undefined>('Projects in orbit: 10')
      const root = mount({
        render: () =>
          h('div', [
            h(
              ui.MCard,
              { id: 'tile', accessibilityLabel: label.value },
              { default: () => h(ui.MText, { text: '10' }) },
            ),
            h(
              ui.MCard,
              {
                id: 'group',
                accessibilityLabel: 'Team',
                ...(isNative ? { accessible: false } : { role: 'group' }),
              },
              { default: () => h(ui.MText, { text: 'Members' }) },
            ),
            h(
              ui.MCard,
              { id: 'claimed', accessible: true },
              { default: () => h(ui.MText, { text: 'Read as written' }) },
            ),
          ]),
      })
      const tile = byId(root, 'tile')
      if (isNative) {
        expect(tile.props.accessible).toBe(true)
        expect(tile.props.accessibilityLabel).toBe('Projects in orbit: 10')
        expect(tile.props.accessibilityRole || null).toBeNull()
        expect(find(tile, tags.text).props.accessibilityHidden).toBe(true)
        // The app's own accessible attribute decides, in both directions.
        const group = byId(root, 'group')
        expect(group.props.accessible).toBe(false)
        expect(find(group, tags.text).props.accessibilityHidden).toBe(false)
        const claimed = byId(root, 'claimed')
        expect(claimed.props.accessible).toBe(true)
        expect(find(claimed, tags.text).props.accessibilityHidden).toBe(false)
      } else {
        expect(tile.props.role).toBe('img')
        expect(tile.props['aria-label']).toBe('Projects in orbit: 10')
        expect(byId(root, 'group').props.role).toBe('group')
      }
      label.value = undefined
      await nextTick()
      if (isNative) {
        expect(tile.props.accessible).toBe(false)
        expect(find(tile, tags.text).props.accessibilityHidden).toBe(false)
      } else expect(tile.props.role ?? null).toBeNull()
    })

    it('can switch a card between passive, interactive and disabled states', async () => {
      const interactive = ref(false),
        disabled = ref(false),
        click = vi.fn()
      const root = mount({
        render: () =>
          h(
            ui.MCard,
            {
              id: 'card',
              interactive: interactive.value,
              disabled: disabled.value,
              backgroundColor: '#112233',
              accessibilityLabel: 'Open',
              onClick: click,
            },
            { default: () => h(ui.MText, { text: 'Collection' }) },
          ),
      })
      const card = byId(root, 'card')
      expect(style(card).backgroundColor).toBe('#112233')
      fire(card, isNative ? 'onTap' : 'onClick')
      expect(click).not.toHaveBeenCalled()
      interactive.value = true
      await nextTick()
      expect(
        (isNative ? card : find(card, 'button')).props[isNative ? 'accessibilityRole' : 'role'],
      ).toBe('button')
      if (isNative) expect(find(card, tags.text).props.accessibilityHidden).toBe(true)
      fire(card, isNative ? 'onTap' : 'onClick')
      expect(click.mock.calls).toEqual([[]])
      disabled.value = true
      await nextTick()
      fire(card, isNative ? 'onTap' : 'onClick')
      expect(click).toHaveBeenCalledOnce()
      interactive.value = false
      await nextTick()
      expect(card.props[isNative ? 'accessibilityRole' : 'role'] || null).toBeNull()
      if (isNative) expect(find(card, tags.text).props.accessibilityHidden).toBe(false)
      fire(card, isNative ? 'onTap' : 'onClick')
      expect(click).toHaveBeenCalledOnce()
      if (isNative) expect(style(card).opacity).toBe(1)
      else expect(style(card).filter).toBeUndefined()
    })

    it('keeps a child action enabled when only the card action is disabled', async () => {
      const disabled = ref(false),
        cardAction = vi.fn(),
        childAction = vi.fn()
      const root = mount({
        render: () =>
          h(
            ui.MCard,
            { id: 'card', interactive: true, disabled: disabled.value, onClick: cardAction },
            {
              default: () =>
                h(ui.MButton, { id: 'child-action', text: 'Child', onClick: childAction }),
            },
          ),
      })
      const card = byId(root, 'card'),
        child = byId(root, 'child-action')
      fire(child, isNative ? 'onTap' : 'onClick')
      expect(childAction).toHaveBeenCalledOnce()
      expect(cardAction).not.toHaveBeenCalled()
      disabled.value = true
      await nextTick()
      expect(child.props[isNative ? 'isEnabled' : 'disabled']).toBe(isNative)
      fire(child, isNative ? 'onTap' : 'onClick')
      fire(isNative ? card : find(card, 'button'), isNative ? 'onTap' : 'onClick')
      expect(childAction).toHaveBeenCalledTimes(2)
      expect(cardAction).not.toHaveBeenCalled()
    })

    if (!isNative)
      it('does not activate an interactive card from a descendant control or a prevented click', () => {
        const activate = vi.fn()
        const root = mount({
          render: () =>
            h(
              ui.MCard,
              { id: 'card', interactive: true, onClick: activate },
              { default: () => h(ui.MText, { text: 'Content' }) },
            ),
        })
        const card = byId(root, 'card')
        // The fake renderer has no DOM; supply the event path that browsers preserve through
        // nested icons and shadow roots. Browser fixtures exercise actual field/button clicks.
        class Element {
          constructor(readonly tag = 'span') {}
          matches(selector: string) {
            return selector.split(', ').includes(this.tag)
          }
        }
        const target = Object.assign(new Element('div'), {
          ownerDocument: { defaultView: { Element } },
        })
        const dispatch = (tag: string, prevented = false) => {
          const child = new Element(tag),
            leaf = new Element()
          fire(card, 'onClick', {
            currentTarget: target,
            target: leaf,
            defaultPrevented: prevented,
            composedPath: () => [leaf, child, target],
          })
        }
        for (const tag of [
          'button',
          'a[href]',
          'input',
          'select',
          'textarea',
          'label',
          '[tabindex]',
          '[role="button"]',
          '[role="checkbox"]',
        ])
          dispatch(tag)
        expect(activate).not.toHaveBeenCalled()
        dispatch('p', true)
        expect(activate).not.toHaveBeenCalled()
        dispatch('p')
        expect(activate).toHaveBeenCalledOnce()
      })

    it('keeps slider models controlled and emits only changed numeric values', async () => {
      const value = ref(0.96),
        disabled = ref(false),
        changes = vi.fn()
      const root = mount({
        render: () =>
          h(ui.MSlider, {
            min: 0,
            max: 1,
            step: 0.3,
            modelValue: value.value,
            label: 'Level',
            disabled: disabled.value,
            'onUpdate:modelValue': (next: number) => {
              changes(next)
              value.value = next
            },
          }),
      })
      const slider = find(root, tags.slider)
      expect(slider.props.value).toBe(4)
      expect(value.value).toBe(0.96)
      expect(changes).not.toHaveBeenCalled()
      const input = (index: number) =>
        fire(
          slider,
          isNative ? 'onValueChange' : 'onInput',
          isNative ? { value: index } : { target: { valueAsNumber: index } },
        )
      input(3)
      await nextTick()
      expect(changes.mock.calls).toEqual([[0.9]])
      input(3)
      expect(changes).toHaveBeenCalledOnce()
      value.value = 0.3
      disabled.value = true
      await nextTick()
      expect(slider.props.value).toBe(1)
      input(4)
      expect(changes).toHaveBeenCalledOnce()
    })

    it('declares Reveal layout props and applies them to the conditional content', async () => {
      const show = ref(false)
      const root = mount({
        render: () =>
          h(
            ui.MReveal,
            {
              show: show.value,
              id: 'details',
              gap: 'sm',
              padding: 'md',
              align: 'end',
            },
            { default: () => h(ui.MText, { text: 'Details' }) },
          ),
      })
      expect(() => byId(root, 'details')).toThrow()
      show.value = true
      await nextTick()
      const clip = byId(root, 'details').children[0]!
      const content = isNative ? clip.children[0]! : clip
      expect(style(content)).toMatchObject({
        alignItems: isNative ? 'flex-end' : 'var(--m-layout-align, flex-end)',
        gap: isNative ? 8 : 'var(--m-layout-gap, 8px)',
      })
      expect(text(find(root, tags.text))).toBe('Details')
      show.value = false
      await settle()
      expect(() => byId(root, 'details')).toThrow()
    })

    it('puts the keyboard away on a tap outside the editor and, when scrolling, on a drag', async () => {
      const scroll = ref(true)
      const dismiss = ref(true)
      const root = mount({
        render: () =>
          h(
            ui.MScreen,
            { scroll: scroll.value, dismissKeyboard: dismiss.value },
            { default: () => h(ui.MText, { id: 'body', text: 'Body' }) },
          ),
      })
      expect(text(byId(root, 'body'))).toBe('Body')
      if (!isNative) {
        const main = find(root, 'main')
        expect(main.props.dismissKeyboard).toBeUndefined()
        expect(typeof main.props.onTouchmovePassive).toBe('function')
        return
      }
      const container = find(root, 'MavisScreen')
      const view = { id: 'page-container' }
      expect(keyboard.calls).toHaveLength(0)
      fire(container, 'onLoaded', { object: view })
      expect(keyboard.calls).toEqual([{ container: view, options: { tap: true, drag: true } }])

      scroll.value = false
      await settle()
      expect(keyboard.released).toBe(1)
      expect(keyboard.calls.at(-1)).toEqual({
        container: view,
        options: { tap: true, drag: false },
      })

      dismiss.value = false
      await settle()
      expect(keyboard.released).toBe(2)
      expect(keyboard.calls).toHaveLength(2)

      dismiss.value = true
      await settle()
      expect(keyboard.calls).toHaveLength(3)
      fire(container, 'onUnloaded')
      expect(keyboard.released).toBe(3)
      fire(container, 'onLoaded', { object: view })
      expect(keyboard.calls).toHaveLength(4)
    })

    it('presents a named sheet above the screen and reports each close reason', async () => {
      const open = ref(false)
      const close = vi.fn()
      const dismissible = ref(true)
      const root = mount({
        render: () =>
          h(
            ui.MScreen,
            { scroll: true },
            {
              default: () => [
                h(ui.MButton, { id: 'trigger', text: 'Filters' }),
                h(
                  ui.MSheet,
                  {
                    open: open.value,
                    id: 'sheet',
                    title: 'Filters',
                    closeLabel: 'Dismiss',
                    dismissible: dismissible.value,
                    gap: 'sm',
                    'onUpdate:open': (value: boolean) => {
                      open.value = value
                    },
                    onClose: close,
                  },
                  { default: () => h(ui.MText, { id: 'body', text: 'Body' }) },
                ),
              ],
            },
          ),
      })
      const closeButton = () => {
        const control = (node: TestNode): TestNode | undefined => {
          if (
            (isNative ? node.props.accessibilityRole === 'button' : node.tag === tags.button) &&
            node.props[isNative ? 'accessibilityLabel' : 'aria-label'] === 'Dismiss'
          )
            return node
          for (const child of node.children) {
            const found = control(child)
            if (found) return found
          }
          return undefined
        }
        return control(root)
      }
      expect(() => byId(root, 'body')).toThrow()
      expect(closeButton()).toBeUndefined()

      open.value = true
      await settle()
      expect(text(byId(root, 'body'))).toBe('Body')
      const heading = find(root, isNative ? tags.text : 'h2')
      expect(text(heading)).toBe('Filters')
      expect(closeButton()).toBeDefined()
      if (isNative) {
        expect(heading.props.accessibilityRole).toBe('header')
        expect(find(root, 'MavisScreenScroll').props.accessibilityHidden).toBe(true)
        expect(sheets.created).toHaveLength(1)
        expect(sheets.created[0]!.options).toMatchObject({
          snap: ['content'],
          dismissible: true,
          accessibility: { label: 'Filters', dismiss: 'Dismiss' },
        })
      } else {
        const dialog = find(root, 'dialog')
        expect(dialog.props['aria-labelledby']).toBe(heading.props.id)
        expect(heading.tag).toBe('h2')
        expect(String(dialog.props.class)).toContain('m-sheet-open')
      }

      fire(closeButton()!, isNative ? 'onTap' : 'onClick')
      expect(close).toHaveBeenLastCalledWith('button')
      expect(open.value).toBe(false)
      await settle()
      expect(() => byId(root, 'body')).toThrow()
      if (isNative) {
        expect(sheets.created[0]!.disposed).toBe(true)
        expect(find(root, 'MavisScreenScroll').props.accessibilityHidden).toBe(false)
      }

      open.value = true
      await settle()
      if (isNative) {
        const sheet = sheets.created.at(-1)!
        sheet.isOpen = false
        sheet.options.onChange?.(null, 'backdrop')
        sheet.options.onDismiss?.('backdrop')
      } else {
        const dialog = find(root, 'dialog')
        fire(dialog, 'onPointerdown', { target: dialog, currentTarget: dialog })
        fire(dialog, 'onClick', { target: dialog, currentTarget: dialog })
      }
      expect(close).toHaveBeenLastCalledWith('backdrop')
      expect(open.value).toBe(false)
      await settle()
      expect(() => byId(root, 'body')).toThrow()

      open.value = true
      await settle()
      if (isNative) {
        const sheet = sheets.created.at(-1)!
        expect(sheet.options.predictiveBack).toBeUndefined()
        sheet.isOpen = false
        sheet.options.onChange?.(null, 'drag')
        sheet.options.onDismiss?.('drag')
        expect(close).toHaveBeenLastCalledWith('swipe')
      } else {
        const preventDefault = vi.fn()
        fire(find(root, 'dialog'), 'onCancel', { preventDefault })
        expect(preventDefault).toHaveBeenCalled()
        expect(close).toHaveBeenLastCalledWith('escape')
      }
      expect(open.value).toBe(false)
      await settle()

      if (isNative) {
        for (const [cause, reason] of [
          ['back', 'back'],
          ['accessibility', 'swipe'],
        ] as const) {
          open.value = true
          await settle()
          const sheet = sheets.created.at(-1)!
          sheet.isOpen = false
          sheet.options.onChange?.(null, cause)
          sheet.options.onDismiss?.(cause)
          expect(close).toHaveBeenLastCalledWith(reason)
          expect(open.value).toBe(false)
          await settle()
        }
      }

      open.value = true
      await settle()
      open.value = false
      await settle()
      expect(close).toHaveBeenLastCalledWith('program')
      expect(() => byId(root, 'body')).toThrow()

      dismissible.value = false
      open.value = true
      await settle()
      expect(closeButton()).toBeUndefined()
      if (isNative) {
        expect(sheets.created.at(-1)!.options.dismissible).toBe(false)
      } else {
        const preventDefault = vi.fn()
        fire(find(root, 'dialog'), 'onCancel', { preventDefault })
        expect(preventDefault).toHaveBeenCalled()
      }
      expect(open.value).toBe(true)
      expect(close).toHaveBeenCalledTimes(isNative ? 6 : 4)
    })

    it('requires an accessible name for a sheet', () => {
      expect(() =>
        mount({
          // @ts-expect-error: exercise the runtime guard for untyped consumers
          render: () => h(ui.MScreen, {}, { default: () => h(ui.MSheet, { open: true }) }),
        }),
      ).toThrow(RangeError)
    })

    it('validates Sheet names while closed and when their reactive values change', async () => {
      const title = ref('   '),
        label = ref('Fallback')
      const errors = vi.fn()
      const root = node('root')
      const app = renderer
        .createApp({
          render: () =>
            h(
              ui.MScreen,
              {},
              {
                default: () =>
                  h(ui.MSheet, {
                    title: title.value,
                    accessibilityLabel: label.value,
                    open: false,
                  }),
              },
            ),
        })
        .use(ui.createMavis())
      app.config.errorHandler = errors
      apps.push(app)
      app.mount(root)
      expect(errors).not.toHaveBeenCalled()
      title.value = 'Title'
      label.value = ' '
      await nextTick()
      expect(errors).not.toHaveBeenCalled()
      title.value = '\n\t '
      await nextTick()
      expect(errors.mock.calls[0]?.[0]).toBeInstanceOf(RangeError)
      label.value = 'Recovered'
      await nextTick()
      expect(errors).toHaveBeenCalledOnce()
    })

    it('starts a screen with column sizing and keeps the default slot content', () => {
      const root = mount({
        setup() {
          provide(layoutDirection, 'row')
          return () =>
            h(
              ui.MScreen,
              { scroll: true, id: 'screen', accessibilityLabel: 'Session' },
              {
                default: () => [h(ui.MText, { text: 'First' }), h(ui.MText, { text: 'Second' })],
                overlay: () => h(ui.MBox, { id: 'screen-overlay', height: 56 }),
              },
            )
        },
      })
      expect(byId(root, 'screen').tag).toBe(tags.screen)
      expect(style(find(root, tags.text)).flexShrink).toBe(0)
      expect(byId(root, 'screen').props[isNative ? 'accessibilityLabel' : 'aria-label']).toBe(
        'Session',
      )
      if (isNative) {
        expect(byId(root, 'screen-overlay').props.iosOverflowSafeArea).toBe(false)
        expect(style(find(root, 'MavisScreenScroll').children[0]!).paddingTop).toBe(0)
      }
    })
  })
}
