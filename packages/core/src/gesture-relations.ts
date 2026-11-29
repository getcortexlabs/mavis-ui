import {
  motionResourceAdapter,
  onMotionResourceDispose,
  type MotionBinding,
  type MotionDrag,
  type MotionDragAdapter,
} from './experimental.js'

const timers = globalThis as unknown as {
  setTimeout(callback: () => void, delay: number): unknown
  clearTimeout(handle: unknown): void
}

export type MotionGestureRelationKind = 'simultaneous' | 'waitFor' | 'block'
export type MotionGestureKind = 'pan' | 'pinch' | 'rotate' | 'tap' | 'longPress'

/**
 * Experimental. A slot that a component fills with its own Jolt recognizer while that recognizer
 * is mounted. Pass it to a component's `gesture` prop; it never exposes the recognizer.
 */
export interface MotionGesture {
  readonly attached: boolean
}

export type MotionGestureParticipant = MotionDrag | MotionGesture

export interface MotionGestureRelation {
  /** `waitFor`: this gesture starts only after `other` fails. `block`: this gesture wins over `other`. */
  gesture: MotionGestureParticipant
  other: MotionGestureParticipant
  relation: MotionGestureRelationKind
  /** The recognizer of `gesture` to relate, for components with several (a photo has pan and pinch). */
  kind?: MotionGestureKind
  otherKind?: MotionGestureKind
}

export interface MotionGestureRelations extends MotionBinding {
  /** True while every participant is mounted and the renderer holds the relation. */
  readonly connected: boolean
}

/** Renderer side: Jolt's own relation factory over its mounted recognizers. */
export type MotionGestureRelate = (
  relations: readonly {
    gesture: object
    other: object
    relation: MotionGestureRelationKind
    kind?: MotionGestureKind
    otherKind?: MotionGestureKind
  }[],
) => { dispose(): void }

interface Attachment {
  gesture: object
  relate: MotionGestureRelate
}
interface Slot {
  current?: Attachment
  listeners: Set<() => void>
}

const relationKinds = new Set<MotionGestureRelationKind>(['simultaneous', 'waitFor', 'block'])
const gestureKinds = new Set<MotionGestureKind>(['pan', 'pinch', 'rotate', 'tap', 'longPress'])
const slots = new WeakMap<MotionGesture, Slot>()
const contactRetry = 120
const contactAttempts = 500

export function createMotionGesture(): MotionGesture {
  const slot: Slot = { listeners: new Set() }
  const gesture = Object.freeze({
    get attached() {
      return slot.current !== undefined
    },
  })
  slots.set(gesture, slot)
  return gesture
}

export function isMotionGesture(value: unknown): value is MotionGesture {
  return typeof value === 'object' && value !== null && slots.has(value as MotionGesture)
}

/**
 * Component side. Fills the slot with a mounted recognizer; the newest attachment wins, so a
 * late detach from a replaced recognizer never clears its replacement.
 */
export function attachMotionGesture(gesture: MotionGesture, attachment: Attachment): () => void {
  const slot = slots.get(gesture)
  if (!slot) throw new TypeError('Create gesture slots with createMotionGesture().')
  const current = { gesture: attachment.gesture, relate: attachment.relate }
  slot.current = current
  notify(slot)
  return () => {
    if (slot.current !== current) return
    slot.current = undefined
    notify(slot)
  }
}

/** Component side. Fills the slot with the recognizer of a surface drag until either goes away. */
export function attachMotionDrag(gesture: MotionGesture | undefined, drag: MotionDrag): () => void {
  if (!gesture) return () => {}
  const raw = motionResourceAdapter<MotionDragAdapter>(drag)
  if (!raw?.gesture || !raw.relate || drag.disposed) return () => {}
  const detach = attachMotionGesture(gesture, { gesture: raw.gesture, relate: raw.relate })
  const stop = onMotionResourceDispose(drag, detach)
  return () => {
    stop()
    detach()
  }
}

function notify(slot: Slot) {
  for (const listener of [...slot.listeners]) listener()
}

function isDrag(value: unknown): value is MotionDrag {
  return typeof value === 'object' && value !== null && motionResourceAdapter(value) !== undefined
}

/**
 * Experimental. Declares how gestures share one contact, before contact begins. Participants are
 * live `surface.drag()` handles or component gesture slots. Jolt arbitrates; Mavis only maps
 * handles, reconnects when a component replaces its recognizer, and ends the relation when a
 * participating drag is disposed.
 */
export function relateMotionGestures(
  relations: readonly MotionGestureRelation[],
): MotionGestureRelations {
  if (!Array.isArray(relations) || !relations.length || relations.length > 128)
    throw new RangeError('Declare 1–128 gesture relations.')
  const drags = new Set<MotionDrag>()
  const gestures = new Set<MotionGesture>()
  for (const item of relations) {
    if (!item || !relationKinds.has(item.relation))
      throw new TypeError('A relation is simultaneous, waitFor or block.')
    for (const kind of [item.kind, item.otherKind])
      if (kind !== undefined && !gestureKinds.has(kind))
        throw new TypeError('A gesture kind is pan, pinch, rotate, tap or longPress.')
    for (const participant of [item.gesture, item.other]) {
      if (isMotionGesture(participant)) gestures.add(participant)
      else if (isDrag(participant)) {
        const raw = motionResourceAdapter<MotionDragAdapter>(participant)
        if (participant.disposed || !raw?.gesture || !raw.relate)
          throw new TypeError(
            'Relate live drags created by surface.drag() on a supported renderer.',
          )
        drags.add(participant)
      } else
        throw new TypeError('Relate surface drags or gesture slots from createMotionGesture().')
    }
    if (item.gesture === item.other && item.kind === item.otherKind)
      throw new TypeError('A gesture cannot relate to itself.')
  }

  let disposed = false,
    control: { dispose(): void } | undefined,
    retry: unknown,
    attempts = 0
  const resolve = (participant: MotionGestureParticipant): Attachment | undefined => {
    if (isMotionGesture(participant)) return slots.get(participant)!.current
    const raw = motionResourceAdapter<MotionDragAdapter>(participant)
    return raw?.gesture && raw.relate ? { gesture: raw.gesture, relate: raw.relate } : undefined
  }
  const map = () => {
    let relate: MotionGestureRelate | undefined
    const mapped = []
    for (const item of relations) {
      const gesture = resolve(item.gesture),
        other = resolve(item.other)
      if (!gesture || !other) return undefined
      for (const side of [gesture, other]) {
        if (relate && relate !== side.relate)
          throw new TypeError('Related gestures must belong to the same renderer.')
        relate = side.relate
      }
      if (gesture.gesture === other.gesture && item.kind === item.otherKind)
        throw new TypeError('A gesture cannot relate to itself.')
      mapped.push({
        gesture: gesture.gesture,
        other: other.gesture,
        relation: item.relation,
        ...(item.kind ? { kind: item.kind } : {}),
        ...(item.otherKind ? { otherKind: item.otherKind } : {}),
      })
    }
    return { relate: relate!, mapped }
  }
  const disconnect = () => {
    if (retry !== undefined) timers.clearTimeout(retry)
    retry = undefined
    const previous = control
    control = undefined
    previous?.dispose()
  }
  const connect = (initial: boolean) => {
    disconnect()
    if (disposed) return
    const plan = map()
    if (!plan) return
    try {
      control = plan.relate(plan.mapped)
      attempts = 0
    } catch (error) {
      if (initial && !(error instanceof Error && /contact/i.test(error.message))) throw error
      if (error instanceof Error && /contact/i.test(error.message) && attempts++ < contactAttempts)
        retry = timers.setTimeout(() => connect(false), contactRetry)
    }
  }
  const stops: (() => void)[] = []
  const dispose = () => {
    if (disposed) return
    disposed = true
    for (const stop of stops) stop()
    disconnect()
  }
  for (const gesture of gestures) {
    const listener = () => connect(false)
    const slot = slots.get(gesture)!
    slot.listeners.add(listener)
    stops.push(() => slot.listeners.delete(listener))
  }
  for (const drag of drags) stops.push(onMotionResourceDispose(drag, dispose))
  try {
    connect(true)
  } catch (error) {
    dispose()
    throw error
  }
  return {
    get disposed() {
      return disposed
    },
    get connected() {
      return control !== undefined
    },
    dispose,
  }
}
