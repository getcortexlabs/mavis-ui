import { defineComponent, h, ref } from 'vue'
import {
  MAlert,
  MButton,
  MCard,
  MColumn,
  MEmptyState,
  MGrid,
  MIcon,
  MInput,
  MLink,
  MReveal,
  MRow,
  MScreen,
  MSpan,
  MText,
  MThemeProvider,
  defineTheme,
} from '../../packages/desktop/src/index'
import { Section as ChartsSection } from './sections/charts'
import { Section as ChoicesSection } from './sections/choices'
import { Section as DatesSection } from './sections/dates'
import { Section as FeedbackSection } from './sections/feedback'
import { Section as FieldsSection } from './sections/fields'
import { Section as ListsSection } from './sections/lists'
import { Section as MediaSection } from './sections/media'
import { Section as MotionSection } from './sections/motion'
import { Section as NavigationSection } from './sections/navigation'
import { Section as OverlaysSection } from './sections/overlays'
import { Section as RegionSection } from './sections/regions'
import { Section as ReplacedSection } from './sections/replaced'
import { Section as StructureSection } from './sections/structure'

export const brand = defineTheme({
  name: 'brand',
  colors: { primary: '#0055AA', surface: '#F2F6FB' },
  radius: { md: 9 },
  typography: {
    title: {
      fontFamily: { web: 'Georgia, serif', ios: 'Georgia', android: 'serif' },
      fontSize: 30,
    },
  },
  control: { md: { height: 40, padding: 18, fontSize: 15 } },
  components: { button: { radius: 6 }, card: { padding: 'md', radius: 'md', elevation: 'sm' } },
})

/** One opaque pixel, as a picture that needs no file and no network. */
export const pixel =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

/** One screen that uses every property the desktop contract accepts for the first components. */
export const Gallery = defineComponent({
  name: 'Gallery',
  setup() {
    const name = ref('Ada Lovelace')
    const password = ref('secret')
    const hidden = ref(true)
    const notes = ref('First line\nSecond line')
    const saved = ref(true)
    const count = ref(0)
    const pointer = ref('idle')
    return () =>
      h(MScreen, { id: 'gallery', scroll: true }, () =>
        h(MColumn, { id: 'page', padding: 'lg', gap: 'lg' }, () => [
          h(MRow, { id: 'header', justify: 'between', align: 'center' }, () => [
            h(MColumn, { gap: 'xs' }, () => [
              h(MText, { id: 'title', text: 'Mavis on the desktop', variant: 'title', as: 'h1' }),
              h(MText, { id: 'lead', tone: 'muted' }, () => [
                'Native controls, ',
                h(MSpan, { emphasis: 'strong', tone: 'primary' }, () => 'one shared screen'),
                '.',
              ]),
            ]),
            h(MRow, { gap: 'sm' }, () => [
              h(MButton, {
                id: 'ghost',
                variant: 'ghost',
                icon: 'settings',
                accessibilityLabel: 'Settings',
              }),
              h(MButton, {
                id: 'primary',
                text: `Saved ${count.value}`,
                icon: 'check',
                shortcut: 'mod+s',
                onClick: () => count.value++,
              }),
            ]),
          ]),
          h(MRow, { id: 'buttons', gap: 'sm', wrap: true, align: 'center' }, () => [
            h(MButton, { id: 'small', size: 'sm', variant: 'secondary', text: 'Small' }),
            h(MButton, {
              id: 'medium',
              variant: 'secondary',
              text: 'Medium',
              trailingIcon: 'arrow-right',
            }),
            h(MButton, { id: 'large', size: 'lg', text: 'Large' }),
            h(MButton, {
              id: 'loading',
              text: 'Save',
              loading: true,
              loadingIndicator: 'ring',
              loadingText: 'Saving',
            }),
            h(MButton, { id: 'disabled', text: 'Disabled', disabled: true }),
            h(MLink, {
              id: 'link',
              href: 'https://mavis-ui.getcortexlabs.com',
              text: 'Documentation',
            }),
          ]),
          h(MGrid, { id: 'grid', minColumnWidth: 220, gap: 'md' }, () => [
            h(MCard, { id: 'card', gap: 'sm' }, () => [
              h(MRow, { gap: 'sm', align: 'center' }, () => [
                h(MIcon, { name: 'map-pin', tone: 'primary' }),
                h(MText, { text: 'Community garden', variant: 'heading' }),
              ]),
              h(MText, {
                id: 'clamped',
                tone: 'muted',
                maxLines: 2,
                text: 'A long description that keeps going well past the width of its card so that the clamp has something to cut after the second line of text.',
              }),
            ]),
            h(
              MCard,
              {
                id: 'action-card',
                interactive: true,
                elevation: 'lg',
                radius: 'lg',
                backgroundColor: '#FBEFF5',
                accessibilityLabel: 'Open library',
                onClick: () => count.value++,
              },
              () => [
                h(MText, { text: 'Library', variant: 'heading' }),
                h(MText, { text: 'Open until eight', tone: 'muted' }),
              ],
            ),
            h(MCard, { id: 'wide', padding: 'none', columnSpan: 2 }, () =>
              h(MRow, { padding: 'md', gap: 'md', justify: 'around' }, () => [
                h(MText, { text: 'Left', align: 'left' }),
                h(MText, { text: 'Centre', weight: '800', align: 'center', selectable: true }),
                h(MText, { text: 'Right', align: 'right' }),
              ]),
            ),
          ]),
          h(MRow, { id: 'form', gap: 'md', align: 'start' }, () => [
            h(MColumn, { gap: 'md', grow: 1, width: 0 }, () => [
              h(MInput, {
                id: 'name',
                label: 'Name',
                modelValue: name.value,
                placeholder: 'Your name',
                helperText: 'As it appears on the door',
                icon: 'user',
                'onUpdate:modelValue': (value: string) => {
                  name.value = value
                },
              }),
              h(MInput, {
                id: 'password',
                label: 'Password',
                modelValue: password.value,
                type: hidden.value ? 'password' : 'text',
                autocomplete: 'current-password',
                required: true,
                maxLength: 16,
                trailingAction: { icon: hidden.value ? 'eye' : 'eye-off', label: 'Show password' },
                onAction: () => {
                  hidden.value = !hidden.value
                },
                'onUpdate:modelValue': (value: string) => {
                  password.value = value
                },
              }),
            ]),
            h(MColumn, { gap: 'md', grow: 1, width: 0 }, () => [
              h(MInput, {
                id: 'notes',
                label: 'Notes',
                modelValue: notes.value,
                multiline: true,
                rows: 3,
                'onUpdate:modelValue': (value: string) => {
                  notes.value = value
                },
              }),
              h(MInput, {
                id: 'broken',
                label: 'Email',
                modelValue: 'ada@',
                type: 'email',
                error: 'Enter a full address',
              }),
            ]),
          ]),
          h(
            MAlert,
            {
              id: 'alert',
              title: 'Saved on this computer',
              description: 'Nothing leaves the device.',
              tone: 'success',
              dismissible: true,
              open: saved.value,
              'onUpdate:open': (value: boolean) => {
                saved.value = value
              },
            },
            {
              actions: () =>
                h(MButton, { id: 'undo', size: 'sm', variant: 'secondary', text: 'Undo' }),
            },
          ),
          h(MAlert, { id: 'error', title: 'Could not reach the server', tone: 'error' }),
          h(MReveal, { id: 'reveal', show: saved.value }, () =>
            h(MText, { text: 'Revealed with the alert', tone: 'muted' }),
          ),
          h(
            MEmptyState,
            {
              id: 'empty',
              title: 'No places yet',
              description: 'Add the first one to see it here.',
              icon: 'map-pin',
              compact: true,
            },
            { actions: () => h(MButton, { id: 'add', text: 'Add a place', icon: 'plus' }) },
          ),
          // What the components are built from: the host elements and what they report.
          h('view', { identifier: 'primitives', direction: 'column', gap: 12 }, [
            h('view', {
              identifier: 'handle',
              height: 24,
              backgroundColor: '#D8D4DC',
              radius: 6,
              tooltip: 'Drag to resize',
              cursor: 'resize-x',
              onHover: (inside: boolean) => {
                pointer.value = inside ? 'inside' : 'outside'
              },
              onDrag: (event: { phase: string; dx: number }) => {
                pointer.value = `${event.phase} ${event.dx}`
              },
            }),
            h('press', {
              identifier: 'stepper',
              height: 32,
              label: 'Step',
              onKey: (event: { key: string; shift: boolean }) => {
                pointer.value = `${event.shift ? 'shift ' : ''}${event.key}`
                return event.key.startsWith('Arrow')
              },
            }),
            h(
              'scroll',
              {
                identifier: 'strip',
                scroll: 'y',
                height: 80,
                direction: 'column',
                onScroll: (at: { y: number }) => {
                  pointer.value = `scrolled ${at.y}`
                },
              },
              [h('view', { height: 300 })],
            ),
            h('image', {
              identifier: 'picture',
              source: pixel,
              aspectRatio: 4,
              radius: 8,
              fit: 'cover',
              label: 'A pixel',
              onLoad: (size: { width: number; height: number }) => {
                pointer.value = `loaded ${size.width}x${size.height}`
              },
            }),
            h('spinner', { identifier: 'meter', size: 24, value: 0.25 }),
            // Vector shapes and gradient paint: what charts, gauges and backgrounds draw with.
            h('view', { identifier: 'drawing', direction: 'row', gap: 8, height: 40 }, [
              h('shape', {
                identifier: 'triangle',
                width: 40,
                height: 40,
                path: 'M0 0 L10 0 L0 10 Z',
                viewBox: '0 0 10 10',
                fill: '#FF0000',
                label: 'A triangle',
                role: 'image',
              }),
              h('shape', {
                identifier: 'ring',
                width: 40,
                height: 40,
                path: 'M20 4 A16 16 0 1 1 19.99 4',
                stroke: '#0000FF',
                strokeWidth: 4,
                lineCap: 'round',
                dash: [4, 2],
              }),
              h('view', {
                identifier: 'fade',
                width: 80,
                height: 40,
                radius: 8,
                gradient: { colors: ['#FF0000', '#0000FF'], angle: 90 },
              }),
            ]),
            // What an overlay keeps the keyboard in: controls, one that is skipped, an editor.
            h(
              'view',
              {
                identifier: 'scope',
                direction: 'row',
                gap: 8,
                align: 'center',
                onContext: (at: { x: number; y: number }) => {
                  pointer.value = `context ${Math.round(at.x)},${Math.round(at.y)}`
                },
                onDrop: (paths: string[]) => {
                  pointer.value = `dropped ${paths.map((path) => path.split(/[\\/]/).pop()).join(' ')}`
                },
                onDropHover: (inside: boolean) => {
                  pointer.value = inside ? 'drop over' : 'drop left'
                },
              },
              [
                h('press', { identifier: 'scope-first', width: 60, height: 28, label: 'First' }),
                h('press', {
                  identifier: 'scope-skipped',
                  width: 60,
                  height: 28,
                  label: 'Skipped',
                  focusable: false,
                }),
                h('input', {
                  identifier: 'scope-field',
                  width: 120,
                  value: '',
                  label: 'Filter',
                  onKey: (event: { key: string }) => {
                    pointer.value = `field ${event.key}`
                    return event.key === 'ArrowDown'
                  },
                }),
                h('press', { identifier: 'scope-last', width: 60, height: 28, label: 'Last' }),
              ],
            ),
            h(MText, { id: 'pointer', text: pointer.value }),
          ]),
          h(StructureSection),
          h(MediaSection),
          h(FeedbackSection),
          h(OverlaysSection),
          h(ChoicesSection),
          h(FieldsSection),
          h(NavigationSection),
          h(ListsSection),
          h(DatesSection),
          h(ChartsSection),
          h(ReplacedSection),
          h(MotionSection),
          h(RegionSection),
          h(MThemeProvider, { theme: brand }, () =>
            h(MCard, { id: 'brand-card', gap: 'sm' }, () => [
              h(MText, { id: 'brand-title', variant: 'title', text: 'A project theme' }),
              h(MRow, () => h(MButton, { id: 'brand-action', text: 'Continue' })),
            ]),
          ),
        ]),
      )
  },
})
