import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref, type Ref } from 'vue'
import {
  MAvatar,
  MAvatarGroup,
  MCarousel,
  MColumn,
  MImage,
  MImageCompare,
  MImageCropper,
  MImageViewer,
  MScreen,
  MText,
  avatarSizes,
  fitImageCrop,
  mavis,
  type ChoiceValue,
  type ImageCrop,
  type NativeNode,
} from '../packages/desktop/src/index'
import { harness } from './desktop-harness'

type View = ReturnType<typeof harness>
const frame = (node: NativeNode) => [
  node.frame!.x,
  node.frame!.y,
  node.frame!.width,
  node.frame!.height,
]
const images = (view: View, under: NativeNode = view.host.root) =>
  view.all(under).filter((node) => node.kind === 'image')
/** Reports a picture as decoded, the way a backend does once it has the bitmap. */
async function load(view: View, node: NativeNode, width: number, height: number) {
  node.state.natural = { width, height }
  node.props.onLoad?.({ width, height })
  view.host.layout()
  await view.settle()
}
const press = (node: NativeNode, key: string, modifiers: { shift?: boolean } = {}) =>
  node.props.onKey({ key, shift: false, mod: false, alt: false, ...modifiers })
const labelled = (view: View, label: string) => {
  const node = view.all().find((entry) => entry.props.label === label)
  if (!node) throw new Error(`Nothing is labelled ${label}`)
  return node
}

describe('desktop media components', () => {
  it('keeps the frame of a picture while it loads, and tells loading from failing', async () => {
    const view = harness()
    const src = ref('photo.png')
    const events: string[] = []
    await view.mount(() =>
      h(MScreen, () =>
        h(MColumn, { width: 300 }, () => [
          h(MImage, {
            id: 'photo',
            src: src.value,
            alt: 'A lake',
            aspectRatio: 1.5,
            radius: 'sm',
            srcset: 'photo@2x.png 2x',
            sizes: '300px',
            loading: 'lazy',
            sharedTag: 'lake',
            onLoad: (value: string) => events.push(`load ${value}`),
            onError: (value: string) => events.push(`error ${value}`),
          }),
          h(MImage, { id: 'empty', src: ' ', alt: 'Nothing' }),
        ]),
      ),
    )
    const photo = view.find('photo')
    expect(frame(photo)).toEqual([0, 0, 300, 200])
    expect(photo.props).toMatchObject({
      role: 'img',
      label: 'A lake: Loading image',
      radius: mavis.radius.sm,
      backgroundColor: mavis.colors.elevated,
      state: 'loading',
    })
    expect(view.texts()).toContain('Loading image')
    const [picture] = images(view, photo)
    expect(picture!.props).toMatchObject({ source: 'photo.png', fit: 'cover', absolute: true })
    expect(frame(picture!)).toEqual([0, 0, 300, 200])

    await load(view, picture!, 1200, 800)
    expect(photo.props).toMatchObject({ label: 'A lake', state: 'ready' })
    expect(view.texts()).not.toContain('Loading image')
    expect(events).toEqual(['load photo.png'])
    expect(
      view.log.animations
        .filter((entry) => entry.node === picture)
        .map((entry) => [entry.property, entry.to]),
    ).toEqual([
      ['opacity', 0],
      ['opacity', 1],
    ])

    // A source that changes forgets what the previous one reported.
    src.value = 'other.png'
    await view.settle()
    picture!.props.onLoad?.({ width: 10, height: 10 })
    await view.settle()
    expect(photo.props.state).toBe('loading')
    // The picture that was shown stays under the next one, the same node, until that one settles.
    const [held, next] = images(view, photo)
    expect(held).toBe(picture)
    expect(held!.props).toMatchObject({ source: 'photo.png', accessibilityHidden: true })
    expect(view.texts()).not.toContain('Loading image')
    next!.props.onError()
    await view.settle()
    expect(
      view.log.animations
        .filter((entry) => entry.node === held)
        .map((entry) => [entry.property, entry.to]),
    ).toContainEqual(['opacity', 0])
    expect(images(view, photo)).toEqual([next])
    expect(photo.props).toMatchObject({ state: 'error', label: 'A lake: Image unavailable' })
    expect(view.texts()).toContain('Image unavailable')
    expect(events).toEqual(['load photo.png', 'error other.png'])
    expect(view.find('empty').props.state).toBe('error')
    expect(images(view, view.find('empty'))).toEqual([])
  })

  it('refuses what the contract does not take and an impossible ratio or zoom', async () => {
    await expect(
      harness().mount(() => h(MImage, { src: 'a.png', alt: 'A', placeholder: 'x' })),
    ).rejects.toThrow('MImage does not take placeholder on desktop.')
    await expect(
      harness().mount(() => h(MImage, { src: 'a.png', alt: 'A', aspectRatio: 0 })),
    ).rejects.toThrow('aspectRatio must be finite and positive.')
    await expect(
      harness().mount(() => h(MImage, { src: 'a.png', alt: 'A', zoom: 9 })),
    ).rejects.toThrow('zoom must be between 1 and 8.')
    const view = harness()
    await view.mount(() => h(MImage, { id: 'still', src: 'a.png', alt: 'A', zoom: 3 }))
    expect(view.find('still').props.state).toBe('loading')
  })

  it('shows initials until a photo can be shown, in the sizes and shapes of the theme', async () => {
    const view = harness()
    const src = ref('ada.png')
    await view.mount(() =>
      h(MScreen, () => [
        h(MAvatar, { id: 'ada', name: 'Ada Lovelace', src: src.value, size: 'lg' }),
        h(MAvatar, { id: 'square', name: 'Grace', shape: 'square', size: 'xl' }),
        h(MAvatar, { id: 'nobody' }),
      ]),
    )
    const ada = view.find('ada')
    expect(frame(ada).slice(2)).toEqual([avatarSizes.lg, avatarSizes.lg])
    expect(ada.props).toMatchObject({
      role: 'img',
      label: 'Ada Lovelace',
      radius: avatarSizes.lg / 2,
      backgroundColor: mavis.colors.primarySoft,
    })
    const initials = () => ada.children.find((child) => child.kind === 'text')!
    expect(initials().props).toMatchObject({ text: 'AL', color: mavis.colors.primary })
    expect(view.find('square').props.radius).toBe(avatarSizes.xl / 4)
    const square = view.find('square').children.find((child) => child.kind === 'text')!
    expect(square.props.text).toBe('G')
    // With no name it is a decoration, drawn with the person icon.
    const nobody = view.find('nobody')
    expect(nobody.props.accessibilityHidden).toBe(true)
    expect(nobody.children[0]!.children.some((child) => child.props.icon)).toBe(true)

    // The initials fade out as the photo arrives and back as it goes: they are never hidden.
    const fades = () =>
      view.log.animations
        .filter((entry) => entry.node === initials() && entry.property === 'opacity')
        .map((entry) => entry.to)
    const [photo] = images(view, ada)
    photo!.props.onError()
    await view.settle()
    expect(initials().props.hidden).toBeUndefined()
    expect(fades().at(-1)).toBe(1)
    await load(view, photo!, 200, 200)
    expect(fades().at(-1)).toBe(0)
    expect(photo!.props).toMatchObject({ fit: 'cover', radius: avatarSizes.lg / 2 })
    src.value = 'grace.png'
    await view.settle()
    // The previous photo stays over the initials until the next source settles.
    const [held, next] = images(view, ada)
    expect(held).toBe(photo)
    expect(fades().at(-1)).toBe(0)
    await load(view, next!, 200, 200)
    expect(images(view, ada)).toEqual([next])
    expect(fades().at(-1)).toBe(0)
    src.value = ''
    await view.settle()
    expect(fades().at(-1)).toBe(1)
  })

  it('overlaps a group of people and counts the ones that do not fit', async () => {
    const view = harness()
    const members = [
      'Ada Lovelace',
      'Grace Hopper',
      'Alan Turing',
      'Edsger Dijkstra',
      'Barbara Liskov',
    ]
    await view.mount(() =>
      h(MScreen, () =>
        h(MAvatarGroup, {
          id: 'team',
          size: 'sm',
          maxVisible: 3,
          members: members.map((name, index) => ({ id: String(index), name })),
        }),
      ),
    )
    const team = view.find('team')
    const size = avatarSizes.sm
    const stride = Math.ceil(size * 0.82)
    expect(team.props.role).toBe('group')
    expect(frame(team).slice(2)).toEqual([size + 3 * stride, size])
    const cells = team.children.filter((child) => child.kind === 'view')
    expect(cells.map((cell) => cell.frame!.x)).toEqual([0, stride, stride * 2, stride * 3])
    expect(view.texts()).toEqual(['AL', 'GH', 'AT', '+2'])
    expect(labelled(view, '+2').props.color).toBe(mavis.colors.onPrimary)

    team.props.onHover(true)
    await view.settle()
    const faces = cells.map((cell) => cell.children[0])
    const spread = view.log.animations.filter((entry) => faces.includes(entry.node))
    expect(spread.map((entry) => entry.to)).toEqual([-6, -2, 2, 6])
    await expect(
      harness().mount(() =>
        h(MAvatarGroup, {
          members: [
            { id: 'a', name: 'A' },
            { id: 'a', name: 'B' },
          ],
        }),
      ),
    ).rejects.toThrow('Avatar members require unique ids.')
  })

  it('opens a picture above the screen, zooms and moves it, and gives the keyboard back', async () => {
    const view = harness({ width: 900, height: 700 })
    const open = ref(false)
    const selected: Ref<ChoiceValue | null> = ref(null)
    const closed: string[] = []
    const failed: string[] = []
    const pictures = [
      { key: 'lake', src: 'lake.png', alt: 'A lake', caption: 'Morning' },
      { key: 'hill', src: 'hill.png', alt: 'A hill', aspectRatio: 1 },
      { key: 'road', src: 'road.png', alt: 'A road' },
    ]
    await view.mount(() =>
      h(MScreen, () =>
        h(MImageViewer, {
          id: 'viewer',
          label: 'Trip',
          images: pictures,
          modelValue: selected.value,
          open: open.value,
          maxZoom: 2,
          'onUpdate:modelValue': (key: ChoiceValue) => {
            selected.value = key
          },
          'onUpdate:open': (value: boolean) => {
            open.value = value
          },
          onClose: (reason: string) => closed.push(reason),
          onError: (image: { key: ChoiceValue }) => failed.push(String(image.key)),
        }),
      ),
    )
    expect(view.find('viewer').props).toMatchObject({ role: 'group', label: 'Trip' })
    const thumbnail = labelled(view, 'A hill')
    expect(thumbnail.kind).toBe('press')
    expect(images(view, thumbnail)[0]!.props).toMatchObject({ source: 'hill.png', aspectRatio: 1 })
    thumbnail.props.onPress()
    await view.settle()
    await view.settle()
    expect([open.value, selected.value]).toEqual([true, 'hill'])
    const dialog = view.find('viewer-dialog')
    expect(dialog.parent).toBe(view.host.overlay)
    expect(dialog.props).toMatchObject({ role: 'dialog', label: 'Trip' })
    expect(view.texts()).toContain('2 / 3 · A hill')
    const stage = labelled(view, 'A hill, 100%')
    expect(view.log.focused).toBe(stage)
    const [photo] = images(view, dialog)
    const area = stage.parent!
    expect(photo!.props.fit).toBe('contain')
    expect(frame(photo!).slice(2)).toEqual(frame(area).slice(2))
    await load(view, photo!, 800, 800)

    expect(press(stage, '+')).toBe(true)
    await view.settle()
    expect(stage.props.label).toBe('A hill, 150%')
    expect(frame(photo!)[2]).toBe(Math.round(area.frame!.width * 1.5))
    expect(press(stage, '+')).toBe(true)
    expect(press(stage, '+')).toBe(true)
    await view.settle()
    expect(stage.props.label).toBe('A hill, 200%')
    // Zoomed in, the arrow keys and a drag move the picture within its edges.
    const centre = photo!.frame!.y
    expect(press(stage, 'ArrowUp')).toBe(true)
    await view.settle()
    expect(photo!.frame!.y).toBe(centre + 48)
    stage.props.onDrag({ phase: 'start', x: 0, y: 0, dx: 0, dy: 0 })
    stage.props.onDrag({ phase: 'move', x: 0, y: 5000, dx: 0, dy: 5000 })
    await view.settle()
    const reach = Math.round((area.frame!.height * 2 - area.frame!.height) / 2)
    expect(photo!.frame!.y).toBe(centre + reach)
    expect(press(stage, '0')).toBe(true)
    await view.settle()
    expect(stage.props.label).toBe('A hill, 100%')
    // At the fitted size the arrows and a sideways drag turn the page.
    expect(press(stage, 'ArrowRight')).toBe(true)
    await view.settle()
    expect(selected.value).toBe('road')
    const next = labelled(view, 'A road, 100%')
    next.props.onDrag({ phase: 'start', x: 0, y: 0, dx: 0, dy: 0 })
    next.props.onDrag({ phase: 'end', x: 0, y: 0, dx: 120, dy: 4 })
    await view.settle()
    expect(selected.value).toBe('hill')
    expect(press(labelled(view, 'A hill, 100%'), 'Home')).toBe(true)
    await view.settle()
    expect(selected.value).toBe('lake')
    expect(view.texts()).toContain('Morning')
    images(view, view.find('viewer-dialog'))[0]!.props.onError()
    await view.settle()
    expect(failed).toEqual(['lake'])
    expect(view.texts()).toContain('Image unavailable')

    expect(view.key('Escape')).toBe(true)
    await view.settle()
    await view.settle()
    expect(closed).toEqual(['escape'])
    expect(open.value).toBe(false)
    expect(view.host.find('viewer-dialog')).toBeUndefined()
    expect(view.log.focused).toBe(thumbnail)

    labelled(view, 'A road').props.onPress()
    await view.settle()
    await view.settle()
    labelled(view, 'Close viewer').props.onPress()
    await view.settle()
    await view.settle()
    expect(closed).toEqual(['escape', 'button'])
    expect(view.log.focused).toBe(labelled(view, 'A road'))
  })

  it('moves the divider of a comparison by dragging and by the keyboard', async () => {
    const view = harness()
    const value = ref(50)
    await view.mount(() =>
      h(MScreen, () =>
        h(MColumn, { width: 600 }, () =>
          h(MImageCompare, {
            id: 'compare',
            label: 'Renovation',
            before: 'before.png',
            after: 'after.png',
            aspectRatio: 2,
            modelValue: value.value,
            'onUpdate:modelValue': (next: number) => {
              value.value = next
            },
          }),
        ),
      ),
    )
    await view.settle()
    const compare = view.find('compare')
    expect(compare.props).toMatchObject({ role: 'group', label: 'Renovation' })
    const control = labelled(view, 'Renovation: Before 50%')
    expect(control.props.cursor).toBe('resize-x')
    const stage = control.parent!
    expect(frame(stage).slice(2)).toEqual([600, 300])
    const cut = () => stage.children.find((child) => child.props.clip && child.kind === 'view')!
    expect(cut().frame!.width).toBe(300)
    expect(press(control, 'ArrowRight')).toBe(true)
    await view.settle()
    expect(value.value).toBe(51)
    expect(press(control, 'ArrowLeft', { shift: true })).toBe(true)
    await view.settle()
    expect(value.value).toBe(41)
    expect(press(control, 'End')).toBe(true)
    await view.settle()
    expect(value.value).toBe(100)
    expect(cut().frame!.width).toBe(600)
    control.props.onDrag({ phase: 'start', x: 150, y: 10, dx: 0, dy: 0 })
    await view.settle()
    expect(value.value).toBe(25)
    control.props.onDrag({ phase: 'move', x: 450, y: 10, dx: 300, dy: 0 })
    await view.settle()
    expect(value.value).toBe(75)
    expect(cut().frame!.width).toBe(450)
    // Escape during a drag gives the divider back to where it was before the drag.
    expect(press(control, 'Escape')).toBe(true)
    await view.settle()
    expect(value.value).toBe(100)
    expect(press(control, 'Escape')).toBe(false)
    expect(press(control, 'a')).toBe(false)
  })

  it('crops a rectangle of the picture with the pointer, the keys and the zoom', async () => {
    const view = harness()
    const crop: Ref<ImageCrop | null> = ref(null)
    const disabled = ref(false)
    const events: unknown[] = []
    const cropper = ref<{ export(): Promise<unknown> }>()
    await view.mount(() =>
      h(MScreen, () =>
        h(MColumn, { width: 400 }, () =>
          h(MImageCropper, {
            ref: cropper,
            id: 'cropper',
            label: 'Cover',
            src: 'cover.png',
            aspectRatio: 1,
            modelValue: crop.value,
            disabled: disabled.value,
            'onUpdate:modelValue': (value: ImageCrop) => {
              crop.value = value
            },
            onLoad: (size: unknown) => events.push(['load', size]),
            onError: (error: unknown) => events.push(['error', error]),
          }),
        ),
      ),
    )
    await view.settle()
    const cropperNode = view.find('cropper')
    expect(cropperNode.props).toMatchObject({ role: 'group', label: 'Cover' })
    expect(view.texts()).toContain('Loading image')
    const [picture] = images(view, cropperNode)
    expect(picture!.props.fit).toBe('contain')
    await load(view, picture!, 800, 400)
    expect(events).toEqual([['load', { width: 800, height: 400 }]])
    const fit = fitImageCrop({ width: 800, height: 400 }, 1)
    const box = picture!.parent!
    expect(frame(box).slice(2)).toEqual([400, 200])
    const handle = labelled(view, 'Move image: 200, 0, 400 × 400')
    expect(frame(handle)).toEqual([100, 0, 200, 200])
    expect(fit).toEqual({ x: 200, y: 0, width: 400, height: 400, rotation: 0 })
    // The rest of the picture is shaded on both sides of the frame.
    const shades = box.children.filter((child) => child.props.backgroundColor === '#00000080')
    expect(shades.map((child) => frame(child)[2])).toEqual([400, 400, 100, 100])

    expect(press(handle, 'ArrowRight')).toBe(true)
    await view.settle()
    expect(crop.value).toMatchObject({ x: 220, y: 0, width: 400 })
    expect(press(handle, '+')).toBe(true)
    await view.settle()
    expect(crop.value!.width).toBe(320)
    const zoomed = labelled(view, 'Move image: 260, 40, 320 × 320')
    expect(frame(zoomed)).toEqual([130, 20, 160, 160])
    zoomed.props.onDrag({ phase: 'start', x: 0, y: 0, dx: 0, dy: 0 })
    zoomed.props.onDrag({ phase: 'move', x: 0, y: 0, dx: -40, dy: 10 })
    await view.settle()
    expect(frame(zoomed).slice(0, 2)).toEqual([90, 30])
    expect(crop.value!.x).toBe(260)
    zoomed.props.onDrag({ phase: 'end', x: 0, y: 0, dx: -40, dy: 10 })
    await view.settle()
    expect(crop.value).toMatchObject({ x: 180, y: 60, width: 320 })
    labelled(view, 'Reset').props.onPress()
    await view.settle()
    expect(crop.value).toEqual(fit)
    const zoom = view.all(cropperNode).find((node) => String(node.props.label).startsWith('Zoom'))!
    expect(press(zoom, 'End')).toBe(true)
    await view.settle()
    expect(crop.value!.width).toBe(50)

    expect(await cropper.value!.export()).toBeUndefined()
    expect(events.at(-1)).toEqual([
      'error',
      {
        stage: 'export',
        message:
          'MImageCropper cannot encode a picture on desktop. The crop rectangle in modelValue is the result.',
      },
    ])
    disabled.value = true
    await view.settle()
    const before = crop.value
    labelled(view, 'Reset').props.onPress()
    expect(crop.value).toBe(before)

    disabled.value = false
    crop.value = { ...fit, rotation: 90 }
    await view.settle()
    expect(
      view.all(cropperNode).some((node) => node.kind === 'press' && node.props.borderWidth),
    ).toBe(false)
    expect(events.at(-1)).toMatchObject(['error', { stage: 'load' }])
    expect(view.texts().some((text) => text.includes('a rotation of 90 degrees'))).toBe(true)
  })

  it('reports a picture the cropper cannot use as a load error', async () => {
    const view = harness()
    const errors: unknown[] = []
    await view.mount(() =>
      h(MScreen, () =>
        h(MImageCropper, {
          id: 'cropper',
          label: 'Cover',
          src: 'huge.png',
          onError: (error: unknown) => errors.push(error),
        }),
      ),
    )
    const [picture] = images(view, view.find('cropper'))
    await load(view, picture!, 8000, 6000)
    expect(errors).toEqual([
      { stage: 'load', message: 'ImageCropper supports decoded images up to 40 megapixels.' },
    ])
    expect(images(view, view.find('cropper'))).toEqual([])
  })

  it('turns the pages of a carousel by button, key and drag', async () => {
    const view = harness()
    const current: Ref<ChoiceValue | null> = ref(null)
    const items = ref([
      { id: 'a', title: 'Alpha' },
      { id: 'b', title: 'Beta' },
      { id: 'c', title: 'Gamma' },
    ])
    const loop = ref(false)
    await view.mount(() =>
      h(MScreen, () =>
        h(
          MCarousel,
          {
            id: 'carousel',
            label: 'Places',
            items: items.value,
            modelValue: current.value,
            loop: loop.value,
            'onUpdate:modelValue': (value: ChoiceValue) => {
              current.value = value
            },
          },
          {
            default: ({ item, index }: { item: { title: string }; index: number }) =>
              h(MText, { text: `${index}: ${item.title}` }),
            empty: () => h(MText, { text: 'Nothing here' }),
          },
        ),
      ),
    )
    expect(view.find('carousel').props).toMatchObject({ role: 'group', label: 'Places' })
    expect(view.texts()).toEqual(expect.arrayContaining(['Places', '1 / 3', '0: Alpha']))
    expect(labelled(view, 'Previous slide').props.disabled).toBe(true)
    labelled(view, 'Next slide').props.onPress()
    await view.settle()
    expect(current.value).toBe('b')
    expect(view.texts()).toEqual(expect.arrayContaining(['2 / 3', '1: Beta']))
    const slide = labelled(view, 'Slide 2 / 3')
    expect(
      view.log.animations
        .filter((entry) => entry.node === slide)
        .map((entry) => [entry.property, entry.to]),
    ).toEqual([
      ['x', 48],
      ['opacity', 0.55],
      ['x', 0],
      ['opacity', 1],
    ])
    expect(view.log.announcements.at(-1)).toBe('Slide 2 / 3')

    const second = labelled(view, 'Slide 2')
    expect(second.props.backgroundColor).toBe(mavis.colors.primary)
    expect(press(second, 'ArrowRight')).toBe(true)
    await view.settle()
    expect(current.value).toBe('c')
    expect(view.log.focused).toBe(labelled(view, 'Slide 3'))
    expect(press(labelled(view, 'Slide 3'), 'ArrowRight')).toBe(true)
    await view.settle()
    expect(current.value).toBe('c')
    expect(press(labelled(view, 'Slide 3'), 'Home')).toBe(true)
    await view.settle()
    expect(current.value).toBe('a')

    // A short drag springs back; a long one turns the page; the first page resists going back.
    const track = labelled(view, 'Slide 1 / 3').parent!
    expect(track.props.cursor).toBe('grab')
    track.props.onDrag({ phase: 'start', x: 0, y: 0, dx: 0, dy: 0 })
    track.props.onDrag({ phase: 'move', x: 0, y: 0, dx: 30, dy: 0 })
    track.props.onDrag({ phase: 'end', x: 0, y: 0, dx: 30, dy: 0 })
    await view.settle()
    const first = labelled(view, 'Slide 1 / 3')
    expect(
      view.log.animations
        .filter((entry) => entry.node === first && entry.property === 'x')
        .map((entry) => entry.to)
        .slice(-2),
    ).toEqual([9, 0])
    expect(current.value).toBe('a')
    track.props.onDrag({ phase: 'start', x: 0, y: 0, dx: 0, dy: 0 })
    track.props.onDrag({ phase: 'end', x: 0, y: 0, dx: -90, dy: 3 })
    await view.settle()
    expect(current.value).toBe('b')

    loop.value = true
    current.value = 'c'
    await view.settle()
    labelled(view, 'Next slide').props.onPress()
    await view.settle()
    expect(current.value).toBe('a')

    items.value = []
    await view.settle()
    expect(view.texts()).toEqual(expect.arrayContaining(['0 / 0', 'Nothing here']))
    await expect(
      harness().mount(() =>
        h(MCarousel, {
          label: 'Twice',
          items: [{ id: 'a' }, { id: 'a' }],
        }),
      ),
    ).rejects.toThrow()
  })

  it('cuts a comparison and a zoomed picture with a scroll viewer on Windows', async () => {
    const view = harness({ width: 800, height: 600 }, 'windows')
    await view.mount(() =>
      h(MScreen, () =>
        h(MColumn, { width: 400 }, () =>
          h(MImageCompare, { id: 'compare', label: 'Split', before: 'a.png', after: 'b.png' }),
        ),
      ),
    )
    await view.settle()
    const stage = labelled(view, 'Split: Before 50%').parent!
    const cut = stage.children.find((child) => child.props.clip && child.kind === 'scroll')!
    expect(cut.frame!.width).toBe(200)
    expect(cut.props.radius).toBeUndefined()
  })
})
