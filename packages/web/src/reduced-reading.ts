/** A one-off reading for shared collections deciding whether a decorative arrival may play. */
export const prefersReducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
