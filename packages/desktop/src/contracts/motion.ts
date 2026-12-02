import type { DesktopComponent } from '../contract.js'

const unclipped = 'Windows does not clip a view yet (#478): what moves can be drawn past its edges.'

/** The desktop contract of the motion family. Data only: it imports no code. */
export const motionContracts: Readonly<Record<string, DesktopComponent>> = Object.freeze({
  MAnimatedText: {
    props: [
      'id',
      'text',
      'variant',
      'tone',
      'by',
      'duration',
      'stagger',
      'distance',
      'animated',
      'appear',
      'replayKey',
      'delay',
      'settle',
      'gradient',
    ],
    inert: {
      settle:
        'The desktop drivers scale from the top-left corner (jolt#570), so the line does not lift after it lands.',
      gradient: 'The hosts have no fill clipped to glyphs; the text keeps its tone.',
    },
    handle: ['replay'],
  },
  MNumberFlow: {
    props: [
      'id',
      'value',
      'locale',
      'format',
      'formatValue',
      'label',
      'variant',
      'tone',
      'duration',
      'animated',
      'announce',
      'direction',
      'bounce',
      'trend',
    ],
    inert: { bounce: 'The desktop drivers run eased tweens, not springs.' },
    differs: {
      announce: 'Windows makes no announcement yet (#478); the name of the number still changes.',
    },
  },
  MMarquee: {
    props: [
      'id',
      'label',
      'items',
      'autoplay',
      'paused',
      'speed',
      'direction',
      'itemWidth',
      'gap',
      'playLabel',
      'pauseLabel',
      'fade',
      'onUpdate:paused',
    ],
    inert: { fade: 'The edges stay hard on desktop, as on NativeScript.' },
    differs: { autoplay: unclipped },
  },
  MConfetti: {
    props: ['id', 'colors', 'trigger', 'count', 'disabled', 'onBurst', 'onSkipped'],
    slots: ['default'],
    handle: ['burst', 'stop'],
  },
  MParticleField: {
    props: [
      'id',
      'colors',
      'height',
      'radius',
      'active',
      'density',
      'speed',
      'lifetime',
      'duration',
      'size',
      'shape',
      'backgroundColor',
    ],
    differs: { speed: unclipped },
    slots: ['default'],
  },
  MGradientBackground: {
    props: ['id', 'colors', 'height', 'radius', 'angle', 'animated', 'active', 'duration'],
    slots: ['default'],
  },
})
