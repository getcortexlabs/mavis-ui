import type { Directive } from 'vue'

declare module 'vue' {
  interface GlobalDirectives {
    vMotion: Directive<HTMLElement, unknown, string, 'hover' | 'press' | 'inview'>
  }
}
