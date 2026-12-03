import { deflateSync } from 'node:zlib'
import { defineComponent, h, ref } from 'vue'
import {
  MAvatar,
  MAvatarGroup,
  MButton,
  MCard,
  MCarousel,
  MColumn,
  MImage,
  MImageCompare,
  MImageCropper,
  MImageViewer,
  MRow,
  MText,
  avatarSizes,
  type ChoiceValue,
  type ImageCrop,
  type NativeNode,
} from '../../../packages/desktop/src/index'
import type { AppKitContext, XamlContext } from './context'

const crcTable = Array.from({ length: 256 }, (_, entry) => {
  let value = entry
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  return value >>> 0
})
function crc(bytes: Uint8Array) {
  let value = 0xffffffff
  for (const byte of bytes) value = crcTable[(value ^ byte) & 0xff]! ^ (value >>> 8)
  return (value ^ 0xffffffff) >>> 0
}
function chunk(type: string, data: Uint8Array) {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const check = Buffer.alloc(4)
  check.writeUInt32BE(crc(body))
  return Buffer.concat([length, body, check])
}

/** A PNG with no file and no network, painted by a function of each point. */
export function picture(
  width: number,
  height: number,
  paint: (x: number, y: number) => [number, number, number],
) {
  const rows = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) rows.set(paint(x, y), y * (width * 3 + 1) + 1 + x * 3)
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([8, 2, 0, 0, 0], 8)
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', new Uint8Array()),
  ])
  return `data:image/png;base64,${png.toString('base64')}`
}

const red: [number, number, number] = [208, 64, 48]
const blue: [number, number, number] = [48, 80, 208]
const blend = (from: number[], to: number[], part: number) =>
  from.map((channel, index) => Math.round(channel + (to[index]! - channel) * part)) as [
    number,
    number,
    number,
  ]
export const before = picture(120, 80, () => red)
export const after = picture(120, 80, () => blue)
export const landscape = picture(240, 160, (x, y) =>
  y > 100 ? [40, 110, 70] : blend([250, 190, 120], [120, 160, 230], x / 240),
)
export const portrait = picture(120, 200, (_x, y) => blend([60, 40, 90], [240, 200, 120], y / 200))
export const cover = picture(320, 200, (x, y) =>
  (Math.floor(x / 40) + Math.floor(y / 40)) % 2 ? [230, 225, 215] : [70, 90, 120],
)
/** No file is there: the picture fails to load on both hosts. */
export const missing = '/mavis-gallery/missing/picture.png'

const people = [
  'Ada Lovelace',
  'Grace Hopper',
  'Alan Turing',
  'Katherine Johnson',
  'Edsger Dijkstra',
].map((name, index) => ({ id: `person-${index}`, name, src: index === 0 ? portrait : undefined }))
const places = [
  { id: 'harbour', name: 'Harbour', note: 'Boats at dawn' },
  { id: 'tower', name: 'Tower', note: 'Open until six' },
  { id: 'square', name: 'Square', note: 'Market on Saturdays' },
]

/** The part of the gallery that shows the media family. */
export const Section = defineComponent({
  name: 'MediaSection',
  setup() {
    const open = ref(false)
    const shown = ref<ChoiceValue | null>(null)
    const split = ref(50)
    const crop = ref<ImageCrop | null>(null)
    const place = ref<ChoiceValue | null>(null)
    const saved = ref<string[]>([])
    return () =>
      h('view', { identifier: 'media-section', direction: 'column', gap: 16 }, [
        h(MText, { text: 'Pictures and people', variant: 'heading', as: 'h2' }),
        h(MRow, { gap: 'md', align: 'start' }, () => [
          h(MImage, {
            id: 'media-image',
            src: landscape,
            alt: 'Hills',
            width: 240,
            aspectRatio: 1.5,
            radius: 'md',
          }),
          h(MImage, {
            id: 'media-missing',
            src: missing,
            alt: 'Lost photo',
            width: 160,
            aspectRatio: 1,
            fit: 'contain',
          }),
          h(MColumn, { gap: 'sm' }, () => [
            h(MRow, { gap: 'sm', align: 'center' }, () => [
              h(MAvatar, { id: 'media-avatar', name: 'Ada Lovelace', src: portrait, size: 'lg' }),
              h(MAvatar, { id: 'media-initials', name: 'Grace Hopper', shape: 'square' }),
              h(MAvatar, { id: 'media-anonymous', size: 'sm' }),
            ]),
            h(MAvatarGroup, { id: 'media-group', members: people, maxVisible: 3, size: 'md' }),
          ]),
        ]),
        h(MImageViewer, {
          id: 'media-viewer',
          label: 'Holiday pictures',
          images: [
            { key: 'harbour', src: landscape, alt: 'Harbour', caption: 'The harbour at dusk' },
            { key: 'tower', src: portrait, alt: 'Tower', aspectRatio: 0.6 },
            { key: 'square', src: cover, alt: 'Square' },
          ],
          modelValue: shown.value,
          open: open.value,
          maxZoom: 3,
          'onUpdate:modelValue': (key: ChoiceValue) => {
            shown.value = key
          },
          'onUpdate:open': (value: boolean) => {
            open.value = value
          },
        }),
        h(MImageCompare, {
          id: 'media-compare',
          label: 'Before and after',
          before,
          after,
          aspectRatio: 3,
          modelValue: split.value,
          'onUpdate:modelValue': (value: number) => {
            split.value = value
          },
        }),
        h(MImageCropper, {
          id: 'media-cropper',
          label: 'Profile picture',
          src: cover,
          aspectRatio: 1,
          modelValue: crop.value,
          'onUpdate:modelValue': (value: ImageCrop) => {
            crop.value = value
          },
        }),
        h(
          MCarousel,
          {
            id: 'media-carousel',
            label: 'Places to visit',
            items: places,
            modelValue: place.value,
            previousLabel: 'Previous place',
            nextLabel: 'Next place',
            slideLabel: 'Place',
            'onUpdate:modelValue': (value: ChoiceValue) => {
              place.value = value
            },
          },
          {
            default: ({ item }: { item: (typeof places)[number] }) =>
              h(MCard, { gap: 'xs' }, () => [
                h(MText, { text: item.name, variant: 'heading' }),
                h(MText, { text: item.note, tone: 'muted' }),
                h(MButton, {
                  id: `media-save-${item.id}`,
                  size: 'sm',
                  variant: 'secondary',
                  text: `Save ${item.name}`,
                  onClick: () => (saved.value = [...saved.value, item.id]),
                }),
              ]),
          },
        ),
        h(MText, { id: 'media-saved', text: `saved:${saved.value.join(',') || 'none'}` }),
      ])
  },
})

const waitFor = async (
  delay: (milliseconds: number) => Promise<void>,
  done: () => boolean,
  attempts = 80,
) => {
  for (let attempt = 0; attempt < attempts && !done(); attempt++) await delay(50)
  return done()
}
const findLabel = (nodes: Iterable<NativeNode>, test: (label: string) => boolean) =>
  [...nodes].find((node) => typeof node.props.label === 'string' && test(node.props.label))

/** Checks on real AppKit views, with no window on screen. */
export async function appkit(context: AppKitContext) {
  const { api, host, find, labelled, frame, textOf, settle, delay, pass } = context
  const assert: AppKitContext['assert'] = context.assert
  const wait = (done: () => boolean) => waitFor(delay, done)
  const key = (code: number, characters: string, flags = 0) =>
    host.sendEvent(
      api.NSEvent.keyEventWithTypeLocationModifierFlagsTimestampWindowNumberContextCharactersCharactersIgnoringModifiersIsARepeatKeyCode(
        api.NSEventType.KeyDown,
        { x: 0, y: 0 },
        flags,
        0,
        host.window.windowNumber,
        null,
        characters,
        characters,
        false,
        code,
      ),
    )
  const right = () => key(124, String.fromCharCode(0xf703))
  const pixel = (node: NativeNode, x: number, y: number) => {
    const view = node.native
    const bitmap = view.bitmapImageRepForCachingDisplayInRect(view.bounds)
    view.cacheDisplayInRectToBitmapImageRep(view.bounds, bitmap)
    const scale = Number(bitmap.pixelsWide) / Number(view.bounds.size.width)
    const tint = bitmap.colorAtXY(Math.round(x * scale), Math.round(y * scale))
    return tint
      ? [tint.redComponent, tint.greenComponent, tint.blueComponent].map((channel: number) =>
          Math.round(channel * 255),
        )
      : [0, 0, 0]
  }
  const drag = (node: NativeNode, phase: number, x: number, y: number, dx: number, dy: number) =>
    node.state.pan.target.activate({
      state: phase,
      locationInView: () => ({ x, y }),
      translationInView: () => ({ x: dx, y: dy }),
    })

  const image = find('media-image')
  assert.ok(await wait(() => image.props.state === 'ready'), 'The picture loads')
  const photo = image.children.find((child) => child.kind === 'image')!
  assert.ok(photo.native.layer.contents, 'The picture is the contents of its layer')
  assert.equal(frame(image).width, 240)
  assert.equal(frame(image).height, 160)
  assert.equal(String(image.native.accessibilityRole), 'AXImage')
  assert.equal(String(image.native.accessibilityLabel), 'Hills')
  const lost = find('media-missing')
  assert.ok(await wait(() => lost.props.state === 'error'), 'A missing picture fails')
  assert.equal(String(lost.native.accessibilityLabel), 'Lost photo: Image unavailable')
  assert.ok(
    lost.children.some((child) => child.kind === 'view'),
    'and says so in its frame',
  )
  pass('A picture keeps its frame while it loads, and one that fails says so')

  const avatar = find('media-avatar')
  const initials = avatar.children.find((child) => child.kind === 'text')!
  // The initials fade under the photo as it arrives.
  assert.ok(
    await wait(() => Number(initials.native.layer.opacity) === 0),
    'The photo replaces the initials',
  )
  const face = avatar.children.find((child) => child.kind === 'image')!
  assert.ok(face.native.layer.contents)
  assert.equal(avatar.native.layer.cornerRadius, avatarSizes.lg / 2)
  assert.equal(String(avatar.native.accessibilityLabel), 'Ada Lovelace')
  const square = find('media-initials')
  assert.equal(textOf(square.children.find((child) => child.kind === 'text')!), 'GH')
  assert.equal(square.native.layer.cornerRadius, avatarSizes.md / 4)
  assert.equal(find('media-anonymous').native.accessibilityHidden, true)
  const group = find('media-group')
  const cells = group.children.filter((child) => child.kind === 'view')
  assert.equal(cells.length, 4)
  assert.equal(frame(cells[1]!).x, Math.ceil(avatarSizes.md * 0.82))
  assert.equal(textOf(labelled('+2')), '+2')
  pass('An avatar puts a photo over its initials, and a group counts who does not fit')

  const control = labelled('Before and after: Before 50%')
  const stage = control.parent!
  const cut = stage.children.find((child) => child.kind === 'view' && child.props.clip)!
  const width = frame(stage).width
  assert.equal(frame(stage).height, Math.round(width / 3))
  assert.equal(frame(cut).width, Math.round(width / 2))
  assert.ok(await wait(() => Boolean(cut.children[0]?.props.state === 'ready')))
  await settle()
  const [leftRed, , leftBlue] = pixel(stage, width * 0.25, frame(stage).height / 2)
  const [rightRed, , rightBlue] = pixel(stage, width * 0.75, frame(stage).height / 2)
  assert.ok(leftRed! > 150 && leftBlue! < 100, `The first picture is left of the divider`)
  assert.ok(rightBlue! > 150 && rightRed! < 100, `and the second right of it`)
  host.backend.focus(control)
  right()
  assert.ok(
    await wait(() => findLabel(host.nodes, (label) => label.endsWith('Before 51%')) !== undefined),
  )
  drag(control, 1, width * 0.25, 10, 0, 0)
  drag(control, 3, width * 0.25, 10, 0, 0)
  await settle()
  assert.equal(String(control.native.accessibilityLabel), 'Before and after: Before 25%')
  assert.equal(frame(cut).width, Math.round(width / 4))
  pass('A comparison cuts the first picture at the divider, moved by a key and a drag')

  labelled('Tower').native.performClick(null)
  await settle()
  const dialog = find('media-viewer-dialog')
  assert.equal(dialog.parent, host.overlay)
  const area = labelled('Tower, 100%')
  assert.equal(host.backend.focused(), area, 'The picture takes the keyboard')
  const shown = area.parent!.children.find((child) => child.kind === 'image')!
  assert.ok(await wait(() => Boolean(shown.native.layer.contents)), 'The picture loads')
  key(24, '+', api.NSEventModifierFlags.Shift)
  await settle()
  assert.equal(String(area.native.accessibilityLabel), 'Tower, 150%')
  assert.equal(frame(shown).width, Math.round(frame(area.parent!).width * 1.5))
  key(53, String.fromCharCode(27))
  await settle()
  assert.equal(host.find('media-viewer-dialog'), undefined)
  assert.equal(host.backend.focused(), labelled('Tower'), 'The keyboard returns to the picture')
  pass('The viewer opens above the screen, zooms with the keyboard and closes back to its picture')

  const handle = () => findLabel(host.nodes, (label) => label.startsWith('Move image'))
  assert.ok(await wait(() => handle() !== undefined), 'The cropper loads its picture')
  const frameOf = handle()!
  const box = frameOf.parent!
  const scale = frame(box).width / 320
  assert.equal(String(frameOf.native.accessibilityLabel), 'Move image: 60, 0, 200 × 200')
  assert.equal(frame(frameOf).height, frame(box).height)
  assert.ok(Math.abs(frame(frameOf).x - 60 * scale) <= 1)
  host.backend.focus(frameOf)
  right()
  assert.ok(await wait(() => String(frameOf.props.label) === 'Move image: 70, 0, 200 × 200'))
  drag(frameOf, 1, 0, 0, 0, 0)
  drag(frameOf, 2, 0, 0, -10 * scale, 0)
  drag(frameOf, 3, 0, 0, -10 * scale, 0)
  assert.ok(await wait(() => String(frameOf.props.label) === 'Move image: 60, 0, 200 × 200'))
  pass('The cropper frames a square of the picture that the keyboard and a drag move')

  labelled('Next place').native.performClick(null)
  assert.ok(
    await wait(() => findLabel(host.nodes, (label) => label === 'Place 2 / 3') !== undefined),
  )
  const dot = labelled('Place 2')
  host.backend.focus(dot)
  right()
  assert.ok(
    await wait(() => findLabel(host.nodes, (label) => label === 'Place 3 / 3') !== undefined),
  )
  assert.equal(host.backend.focused(), labelled('Place 3'), 'The indicator of the page keeps it')
  const slide = findLabel(host.nodes, (label) => label === 'Place 3 / 3')!
  assert.ok(frame(slide).height > 0)
  pass('A carousel turns its pages by its buttons and by the arrow keys on its indicators')

  const { mouse } = context
  const saved = () => textOf(find('media-saved'))
  const save = find('media-save-square')
  const pressed: boolean[] = []
  // The button reports its press through this property: record what it is told.
  const listen = () => {
    const report = save.props.onPressChange
    pressed.length = 0
    save.props.onPressChange = (value: boolean) => {
      pressed.push(value)
      report?.(value)
    }
  }
  const middle = { x: frame(save).width / 2, y: frame(save).height / 2 }
  listen()
  mouse(save, 'down', middle)
  mouse(save, 'up', { x: middle.x + 2, y: middle.y })
  assert.ok(await wait(() => saved() === 'saved:square'), saved())
  assert.deepEqual(pressed, [true, false], 'A click inside a slide presses its button')
  assert.ok(findLabel(host.nodes, (label) => label === 'Place 3 / 3'))
  // A drag that starts on the button moves the slide: its view takes the pointer once the drag
  // begins, and the button lets the click go.
  const viewport = slide.parent!
  assert.equal(viewport.native.gestureRecognizers.count, 1)
  listen()
  mouse(save, 'down', middle)
  mouse(save, 'dragged', { x: middle.x + 3, y: middle.y })
  assert.deepEqual(pressed, [true], 'A small move is still a click')
  drag(viewport, 1, 200, 20, 6, 0)
  assert.deepEqual(pressed, [true, false], 'The drag of the slide lets the press go')
  mouse(save, 'dragged', { x: middle.x + 80, y: middle.y })
  drag(viewport, 2, 280, 20, 80, 0)
  drag(viewport, 3, 280, 20, 80, 0)
  mouse(save, 'up', { x: middle.x + 80, y: middle.y })
  assert.ok(
    await wait(() => findLabel(host.nodes, (label) => label === 'Place 2 / 3') !== undefined),
    'A drag from a button inside a slide turns the page',
  )
  assert.equal(saved(), 'saved:square', 'The drag is not a click of the button')
  pass('A drag from a button inside a slide turns the page, and a click still presses it')
}

/** Checks on real XAML elements. They also run against the model, on any machine. */
export async function xaml(context: XamlContext) {
  const { Xaml, host, find, labelled, click, settle, delay, check } = context
  const assert: XamlContext['assert'] = context.assert
  const wait = (done: () => boolean) => waitFor(delay, done, 100)
  const keyDown = (node: NativeNode, code: number) => {
    const event = { Key: code, Handled: false }
    node.native.KeyDown(null, event)
    return event
  }

  await check('A picture is an image in a border, and one that fails says so', async () => {
    const image = find('media-image')
    assert.ok(await wait(() => image.props.state === 'ready'), 'The picture loads')
    const photo = image.children.find((child) => child.kind === 'image')!
    assert.equal(photo.native.Child, photo.state.image, 'The image sits in a border')
    assert.equal(photo.state.image.Stretch, Xaml.Media.Stretch.UniformToFill)
    const lost = find('media-missing')
    assert.ok(await wait(() => lost.props.state === 'error'), 'A missing picture fails')
    const fitted = lost.children.find((child) => child.kind === 'image')
    if (fitted) assert.equal(fitted.state.image.Stretch, Xaml.Media.Stretch.Uniform)
  })

  await check('An avatar shows its initials, and a group counts who does not fit', () => {
    const square = find('media-initials')
    const initials = square.children.find((child) => child.kind === 'text')!
    assert.equal(String(initials.native.Text), 'GH')
    assert.equal(String(labelled('+2').native.Text), '+2')
    assert.equal(find('media-group').children.filter((child) => child.kind === 'view').length, 4)
  })

  await check(
    'A comparison cuts the first picture with a scroll viewer, moved by a key',
    async () => {
      const control = findLabel(host.nodes, (label) =>
        label.startsWith('Before and after: Before'),
      )!
      const stage = control.parent!
      const cut = stage.children.find((child) => child.kind === 'scroll' && child.props.clip)
      assert.ok(cut, 'The cut is a scroll viewer')
      const cutsAtValue = () =>
        Math.abs(Number(cut.native.Width) - Number(stage.native.Width) * split(control)) <= 1
      assert.ok(cutsAtValue(), 'The cut is as wide as the value')
      const before = split(control)
      assert.equal(keyDown(control, 39).Handled, true)
      await settle()
      assert.notEqual(split(control), before)
      assert.ok(cutsAtValue(), 'and follows it')
    },
  )

  await check('The viewer opens above the screen and closes back to its picture', async () => {
    const thumbnail = labelled('Tower')
    await click(thumbnail)
    await settle()
    const dialog = find('media-viewer-dialog')
    assert.equal(dialog.parent, host.overlay)
    const area = findLabel(host.nodes, (label) => label.startsWith('Tower, '))
    assert.ok(area, 'The picture is shown')
    assert.equal(host.backend.focused(), area, 'and takes the keyboard')
    host.root.native.PreviewKeyDown(null, { Key: 27, Handled: false })
    await settle()
    assert.equal(host.find('media-viewer-dialog'), undefined)
    assert.equal(host.backend.focused(), thumbnail)
  })

  await check('The cropper frames the picture once it loads', async () => {
    assert.ok(
      await wait(
        () => findLabel(host.nodes, (label) => label.startsWith('Move image')) !== undefined,
      ),
      'The crop frame appears',
    )
  })

  await check('A carousel turns its pages by its buttons and its indicators', async () => {
    const slide = () => findLabel(host.nodes, (label) => /^Place \d \/ 3$/.test(label))
    const before = String(slide()!.props.label)
    await click(labelled('Next place'))
    await settle()
    assert.notEqual(String(slide()!.props.label), before)
    const dot = findLabel(host.nodes, (label) => label === 'Place 1')!
    assert.equal(keyDown(dot, 39).Handled, true)
  })
}

/** The share of the first picture a comparison shows, from the value its control reads out. */
const split = (control: NativeNode) =>
  Number(/(\d+)%$/.exec(String(control.props.label))?.[1] ?? 0) / 100
