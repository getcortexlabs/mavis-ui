import { mapMotionItems } from '@getcortexlabs/mavis-core/experimental'
import {
  scrollHeader as webScrollHeader,
  scrollLinked,
  viewportEnter,
} from '@rafaelaugusto/jolt/web/scroll'
import { webRegion } from '../motion-region.js'
import { webScrollElement, webScrollGeometry } from '../scroll-motion.js'
import { webSectionScroll } from '../section-scroll.js'
import type { WebMotionFeature } from '../motion-features.js'

/** Poses that follow a scrolling MScreen, over a range or across a section. */
export const scroll: WebMotionFeature = {
  name: 'scroll',
  surface: ({ target, owner, sections, interrupt }) => ({
    scrollSection(source, section, frames, options) {
      interrupt(Object.keys(frames))
      const link = webSectionScroll(
        owner,
        webScrollElement(source),
        webRegion(section).target,
        target,
        frames,
        options,
        webScrollGeometry(source).anchor,
      )
      sections.add(link)
      return {
        get execution() {
          return link.execution
        },
        refresh: () => link.refresh(),
        dispose() {
          sections.delete(link)
          link.dispose()
        },
      }
    },
    scrollLinked(source, frames, options) {
      interrupt(Object.keys(frames))
      return scrollLinked(owner, webScrollElement(source), target, frames, options)
    },
  }),
}

/** Region surfaces that enter as they come into view, in the order they arrive. */
export const viewport: WebMotionFeature = {
  name: 'viewport',
  region: ({ runtime, target, resolve }) => ({
    viewportEnter(surfaces, options) {
      const control = viewportEnter(runtime, surfaces.map(resolve), {
        keyframes: options.frames ?? { opacity: [0, 1], y: [20, 0] },
        transition: {
          ...(options.transition?.type === 'gravity'
            ? options.transition
            : { duration: 450, ...options.transition }),
          stagger: options.stagger ?? 70,
        },
        root: options.root && webScrollElement(options.root),
        rootMargin: `${options.margin ?? 0}px`,
        threshold: options.threshold,
        once: options.once,
        disabled: options.disabled,
      })
      return {
        execution: target.ownerDocument.defaultView!.IntersectionObserver
          ? 'intersection-observer'
          : 'static',
        get pending() {
          return control.pending
        },
        get completed() {
          return control.completed
        },
        update: (state) => control.update(state),
        refresh: () => control.refresh(),
        dispose: () => control.dispose(),
      }
    },
  }),
}

/** A header that condenses with the scroll of the MScreen inside its region. */
export const scrollHeader: WebMotionFeature = {
  name: 'scrollHeader',
  region: ({ runtime, target, resolve }) => ({
    scrollHeader(source, options) {
      const scroll = webScrollElement(source)
      if (!target.contains(scroll))
        throw new TypeError('Declare MScreen inside the header motion region.')
      const { header, artwork, title, toolbar, toolbarTitle, section, items, ...rest } = options
      const headerElement = resolve(header),
        sectionElement = resolve(section)
      const originalMargin = sectionElement.style.marginTop
      let writtenMargin: string | undefined
      const restoreSection = () => {
        if (sectionElement.style.marginTop === writtenMargin)
          sectionElement.style.marginTop = originalMargin
      }
      let control
      try {
        control = webScrollHeader(runtime, scroll, {
          ...rest,
          header: headerElement,
          artwork: resolve(artwork),
          title: resolve(title),
          toolbarTitle: resolve(toolbarTitle),
          section: sectionElement,
          // Native owns the section's absolute offset; Web translates its resting layout.
          // Reuse Jolt's geometry reads so resizing never needs another observer or clock.
          expanded: () => {
            const height = options.expanded ?? headerElement.offsetHeight
            if (writtenMargin === undefined || sectionElement.style.marginTop === writtenMargin) {
              writtenMargin = `${height}px`
              sectionElement.style.marginTop = writtenMargin
            }
            return height
          },
          minimum: options.minimum ?? (() => resolve(toolbar).getBoundingClientRect().height),
          items: () => mapMotionItems(items(), resolve),
        })
      } catch (error) {
        restoreSection()
        throw error
      }
      return {
        ready: true,
        get state() {
          return { offset: control.state.offset, refreshing: control.state.refreshing }
        },
        refresh: () => control.refresh(),
        cancelRefresh: () => control.cancelRefresh(),
        remeasure: async () => {
          control.remeasure()
        },
        preserveAnchor: async (change) => {
          await control.preserveAnchor(change)
        },
        scrollToItem: (key, animated = true) =>
          control.scrollToItem(key, { behavior: animated ? 'smooth' : 'instant' }),
        scrollToTop: (animated = true) =>
          control.scrollToTop({ behavior: animated ? 'smooth' : 'instant' }),
        pause: () => control.pause(),
        play: () => control.play(),
        dispose: () => {
          try {
            control.dispose()
          } finally {
            restoreSection()
          }
        },
      }
    },
  }),
}
