import { defineComponent, h, ref } from 'vue'
import {
  MAvatar,
  MBadge,
  MButton,
  MColumn,
  MImage,
  MInput,
  MRow,
  MSkeleton,
  MSpeedDial,
  MSteps,
  MText,
  type NativeNode,
} from '../../../packages/desktop/src/index'
import type { AppKitContext, XamlContext } from './context'
import { landscape, portrait } from './media'

/** Content that is replaced in place: each press of Next changes all of it at once. */
export const Section = defineComponent({
  name: 'ReplacedSection',
  setup() {
    const round = ref(0)
    return () => {
      const odd = round.value % 2 === 1
      return h(MColumn, { id: 'replaced-section', gap: 'md' }, () => [
        h(MText, { text: 'Replaced in place', variant: 'heading', as: 'h2' }),
        h(MButton, {
          id: 'replaced-next',
          text: 'Next',
          size: 'sm',
          variant: 'secondary',
          onClick: () => round.value++,
        }),
        h(MColumn, { id: 'replaced-field' }, () =>
          h(MInput, {
            id: 'replaced-input',
            label: 'Name',
            modelValue: '',
            helperText: 'As on your card',
            error: odd ? 'Enter your name' : undefined,
          }),
        ),
        h(MRow, { gap: 'md', align: 'center' }, () => [
          h(MImage, {
            id: 'replaced-image',
            src: round.value === 3 ? '' : odd ? portrait : landscape,
            alt: 'A picture',
            width: 120,
            aspectRatio: 1,
          }),
          h(MAvatar, {
            id: 'replaced-avatar',
            name: 'Ada Lovelace',
            src: odd ? portrait : '',
            size: 'lg',
          }),
          h(MBadge, { id: 'replaced-badge', text: round.value + 3, tone: 'primary' }),
          h(MSpeedDial, {
            id: 'replaced-dial',
            label: 'Create',
            open: odd,
            direction: 'down',
            actions: [{ value: 'note', label: 'Note', icon: 'file-text' }],
          }),
        ]),
        h(MColumn, { id: 'replaced-skeleton-row', gap: 'xs' }, () => [
          h(MSkeleton, { id: 'replaced-skeleton', loading: !odd, height: 40, radius: 'md' }, () =>
            h(MText, { id: 'replaced-content', text: 'Your note is ready to read.' }),
          ),
        ]),
        h(MSteps, {
          id: 'replaced-steps',
          label: 'Checkout',
          modelValue: 'pay',
          steps: [
            { value: 'cart', label: 'Cart', status: odd ? 'complete' : undefined },
            { value: 'pay', label: 'Pay' },
          ],
        }),
      ])
    }
  },
})

const own = (node: NativeNode) => node.children.filter((child) => child.native)
/** The copies of a field message, last in the field's own column. */
const messages = (field: NativeNode) => own(own(own(field)[0]!).at(-1)!)
const images = (node: NativeNode) => node.children.filter((child) => child.kind === 'image')

/** Checks on real AppKit views, with no window on screen. */
export async function appkit(context: AppKitContext) {
  const { api, host, find, labelled, frame, textOf, settle, delay, pass } = context
  const assert: AppKitContext['assert'] = context.assert
  host.setReducedMotion(false)
  await settle()
  // The Jolt drivers settle at once when the system reduces motion, as on a hosted runner; then
  // only the end of each replacement can be checked.
  const moving = !api.NSWorkspace.sharedWorkspace.accessibilityDisplayShouldReduceMotion
  const animating = (node: NativeNode, key: string) =>
    Boolean(node.native.layer.animationForKey(`jolt.${key}`))
  const opacity = (node: NativeNode) => Number(node.native.layer.opacity)
  const wait = async (done: () => boolean) => {
    for (let attempt = 0; attempt < 60 && !done(); attempt++) await delay(25)
    return done()
  }

  const field = find('replaced-field')
  assert.deepEqual(
    messages(field).map((node) => textOf(node)),
    ['As on your card'],
  )
  const skeletonRow = find('replaced-skeleton-row')
  const avatar = find('replaced-avatar')
  const initials = avatar.children.find((child) => child.kind === 'text')!
  assert.equal(opacity(initials), 1)

  const glyphInk = (node: NativeNode): unknown =>
    node.kind === 'text'
      ? node.props.color
      : own(node)
          .map(glyphInk)
          .find((color) => color !== undefined)
  const originalInk = glyphInk(own(labelled('1. Cart'))[0]!)
  assert.ok(originalInk, 'The initial step number has a colour')

  find('replaced-next').native.performClick(null)
  await delay(16)

  // The field is described by the error at once; the helper fades on top of it.
  assert.equal(
    String(find('replaced-input').state.editor.accessibilityHelp),
    'Enter your name',
    'The field takes the error as its help at once',
  )
  const crossing = messages(field)
  assert.deepEqual(
    crossing.map((node) => textOf(node)),
    ['As on your card', 'Enter your name'],
  )
  assert.ok(crossing[0]!.native.accessibilityHidden, 'The outgoing helper is not read')
  if (moving) {
    assert.ok(animating(crossing[0]!, 'opacity'), 'The helper fades out')
    assert.ok(animating(crossing[1]!, 'transform.translation.y'), 'The error rises in')
  }

  // The count rolls and the step mark turns.
  const pill = own(find('replaced-badge')).at(-1)!
  const counts = own(own(pill)[0]!)
  assert.deepEqual(
    counts.map((node) => textOf(node)),
    ['3', '4'],
  )
  if (moving) assert.ok(animating(counts[1]!, 'transform.translation.y'), 'The next count rises')
  const cart = labelled('1. Cart. Complete')
  const turn = own(cart)[0]!
  assert.equal(own(turn).length, 2, 'The number and the check cross')
  assert.equal(glyphInk(own(turn)[0]!), originalInk, 'The leaving number retains its ink')
  assert.notEqual(glyphInk(own(turn)[1]!), originalInk, 'The incoming check uses its own ink')
  if (moving) assert.ok(animating(own(turn)[1]!, 'transform.rotation.z'), 'The check turns in')

  // The placeholder stays over the content that arrives, out of the layout.
  const skeleton = find('replaced-content')
  const ghost = own(own(skeletonRow)[0]!).at(-1)!
  assert.notEqual(ghost, skeleton)
  if (moving) assert.ok(animating(ghost, 'opacity'), 'The placeholder fades out')
  await settle()
  const arrived = frame(skeletonRow).height

  await delay(900)
  assert.deepEqual(
    messages(field).map((node) => textOf(node)),
    ['Enter your name'],
  )
  assert.equal(opacity(messages(field)[0]!), 1)
  assert.deepEqual(
    own(own(pill)[0]!).map((node) => textOf(node)),
    ['4'],
  )
  assert.equal(own(turn).length, 1)
  assert.equal(Number(own(turn)[0]!.native.layer.valueForKeyPath('transform.rotation.z')), 0)
  assert.equal(own(own(skeletonRow)[0]!).length, 1, 'The placeholder is gone')
  assert.equal(frame(skeletonRow).height, arrived, 'and nothing moved when it went')
  pass('A field message crosses into the next and is read at once, a count rolls, a mark turns')

  // A photo that arrives crosses over the initials; a new picture crosses over the previous one.
  const image = find('replaced-image')
  assert.ok(
    await wait(() => image.props.state === 'ready' && images(avatar).length === 1),
    'The pictures load',
  )
  await wait(() => images(image).length === 1)
  if (moving) await delay(400)
  assert.equal(opacity(initials), 0, 'The initials have faded under the photo')
  find('replaced-next').native.performClick(null)
  await delay(16)
  assert.equal(images(image).length, 2, 'The previous picture stays under the next one')
  assert.ok(await wait(() => image.props.state === 'ready'), 'The next picture loads')
  if (moving) {
    const [held, next] = images(image)
    if (held && next) {
      assert.ok(animating(held, 'opacity'), 'The previous picture fades out')
      assert.ok(animating(next, 'opacity'), 'as the next one fades in')
    }
  }
  assert.ok(await wait(() => images(image).length === 1), 'and the previous one is let go')
  assert.equal(opacity(images(image)[0]!), 1)
  assert.ok(
    await wait(() => opacity(initials) === 1 && images(avatar).length === 0),
    'Clearing the avatar shows the initials and releases the photo',
  )
  find('replaced-next').native.performClick(null)
  assert.ok(
    await wait(() => image.props.state === 'error' && images(image).length === 0),
    'An empty image source releases the old photo after its exit',
  )
  pass('A picture crosses into the next one and initials cross with a photo, both ways')
}

/** The same on real XAML elements, or the model of them. */
export async function xaml(context: XamlContext) {
  const { find, labelled, click, delay, check } = context
  const assert: XamlContext['assert'] = context.assert
  await check('Replaced content settles on the new value', async () => {
    const field = find('replaced-field')
    assert.deepEqual(
      messages(field).map((node) => String(node.native.Text)),
      ['As on your card'],
    )
    await click(find('replaced-next'))
    await delay(900)
    assert.deepEqual(
      messages(field).map((node) => String(node.native.Text)),
      ['Enter your name'],
    )
    const pill = own(find('replaced-badge')).at(-1)!
    assert.deepEqual(
      own(own(pill)[0]!).map((node) => String(node.native.Text)),
      ['4'],
    )
    assert.equal(own(own(labelled('1. Cart. Complete'))[0]!).length, 1)
    assert.equal(own(own(find('replaced-skeleton-row'))[0]!).length, 1)
  })
}
