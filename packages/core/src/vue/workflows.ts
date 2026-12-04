import {
  layoutKeys,
  useComponentLayout,
  useComponentMoment,
  useComponentSelection,
  useComponentState,
} from './component-motion.js'
import { createTurn, useReplacement } from './replacement.js'
import {
  computed,
  defineComponent,
  h,
  mergeProps,
  shallowRef,
  watch,
  onScopeDispose,
  onBeforeUpdate,
  onUpdated,
  nextTick,
  useId,
  type Component,
  type PropType,
} from '@vue/runtime-core'
import { choiceKey, type ChoiceValue } from '../choice.js'
import { pagination, validateSteps, type StepOption } from '../navigation.js'
import { formErrorsProps, formGroupProps, stepsProps, paginationProps } from './workflow-props.js'
import { useMavisTheme } from './theme.js'
import { componentMotion } from '../motion.js'
import type { MotionPlayback } from '../experimental.js'

interface Primitives {
  Column: Component
  Row: Component
  Text: Component
  Button: Component
  Box: Component
  Icon: Component
  /** A field message that eases its height and crosses one text into the next. */
  FieldMessage: Component
  preserveFocus?: (root: unknown) => ((currentId: string, loading: boolean) => void) | undefined
  holdsFocus?: (root: unknown) => boolean
}

/** Composed controls share behavior; each supplied primitive owns its platform rendering. */
export function createWorkflows(ui: Primitives, platform: 'web' | 'native') {
  const Turn = createTurn(ui)
  const MFormGroup = defineComponent({
    name: 'MFormGroup',
    inheritAttrs: false,
    props: formGroupProps,
    setup(props, { attrs, slots }) {
      const generatedId = `m-form-group-${useId()}`
      return () => {
        if (!props.label.trim()) throw new TypeError('Form groups require a visible label.')
        const id = props.id ?? generatedId
        return h(
          ui.Column,
          mergeProps(
            { gap: 'md', id },
            attrs,
            platform === 'web'
              ? {
                  role: 'group',
                  'aria-labelledby': `${id}-label`,
                  'aria-describedby': props.description ? `${id}-description` : undefined,
                }
              : {},
          ),
          () => [
            h(ui.Text, { id: `${id}-label`, as: 'h2', variant: 'heading', text: props.label }),
            h(ui.FieldMessage, {
              id: `${id}-description`,
              text: props.description,
              tone: 'muted',
              variant: 'body',
              gap: 'md',
            }),
            slots.default?.(),
          ],
        )
      }
    },
  })
  const MFormErrors = defineComponent({
    name: 'MFormErrors',
    inheritAttrs: false,
    props: formErrorsProps,
    emits: { focus: (_field: string, _focused: boolean) => true },
    setup(props, { attrs, emit }) {
      const { theme } = useMavisTheme()
      const id = `m-form-errors-${useId()}`
      const revision = shallowRef(0)
      const layout = useComponentLayout(() => {
        void revision.value
        return props.form.state.errors.map((error, index) => `${error.field}:${index}`)
      })
      // One summary that follows its errors in place, then leaves the way it arrived.
      const panel = useReplacement(
        () => {
          void revision.value
          const { errors } = props.form.state
          return errors.length ? errors.slice() : null
        },
        { motion: 'panel', appear: true, same: () => true },
      )
      let release: (() => void) | undefined
      watch(
        () => props.form,
        (form) => {
          release?.()
          release = form.subscribe(() => {
            revision.value++
          })
          revision.value++
        },
        { immediate: true },
      )
      onScopeDispose(() => release?.())
      return () => {
        void revision.value
        if (!panel.value.length) return null
        return h(ui.Box, attrs, () =>
          panel.value.map((copy) => {
            const live = !copy.leaving
            return h(
              ui.Column,
              {
                key: copy.key,
                gap: 'sm',
                padding: 'md',
                radius: 'md',
                backgroundColor: theme.value.colors.surface,
                motionRegion: live ? layout : undefined,
                motionSurface: copy.surface,
                // A summary on its way out is no longer read, and its buttons do nothing.
                ...(live
                  ? platform === 'web'
                    ? { role: props.announce ? 'alert' : 'region', 'aria-labelledby': id }
                    : {}
                  : { accessibilityHidden: true }),
              },
              () => [
                h(ui.Text, {
                  id: live ? id : undefined,
                  as: 'h2',
                  variant: 'heading',
                  tone: 'danger',
                  text: props.title,
                }),
                ...copy.value.map((error, index) =>
                  h(ui.Button, {
                    key: `${error.field}:${index}`,
                    variant: 'ghost',
                    disabled: !props.form.has(error.field),
                    text: props.form.label(error.field)
                      ? `${props.form.label(error.field)}: ${error.message}`
                      : error.message,
                    onClick: async () => {
                      if (live) emit('focus', error.field, await props.form.focusError(error.field))
                    },
                  }),
                ),
              ],
            )
          }),
        )
      }
    },
  })
  const mark = { width: 32, height: 32 }
  const Step = defineComponent({
    name: 'MStep',
    inheritAttrs: false,
    props: {
      step: { type: Object as PropType<StepOption>, required: true as const },
      index: { type: Number, required: true as const },
      current: Boolean,
      passed: Boolean,
      last: Boolean,
      disabled: Boolean,
      loading: Boolean,
      status: { type: String, required: true as const },
    },
    emits: { choose: () => true },
    setup(props, { emit }) {
      const { theme } = useMavisTheme()
      const emphasis = useComponentMoment(
        () => props.current,
        (current) => (current ? 'bump' : false),
      )
      const outcome = useComponentMoment(
        () => props.step.status,
        (status) => (status === 'complete' ? 'pop' : status === 'error' ? 'shake' : false),
      )
      const progress = useComponentState(
        () => ({ scaleX: props.passed ? 1 : 0, opacity: props.passed ? 1 : 0 }),
        'layout',
      )
      return () => {
        const { colors } = theme.value
        const { step, index, current } = props
        const failed = step.status === 'error'
        const done = step.status === 'complete'
        const ink = current ? 'onPrimary' : failed ? 'danger' : done ? 'primary' : 'muted'
        return h(
          ui.Column,
          { gap: 'xs', grow: props.last ? 0 : 1, shrink: props.last ? 0 : 1 },
          () => [
            h(ui.Row, { align: 'center', gap: 'xs' }, () => [
              h(
                ui.Button,
                {
                  variant: 'ghost',
                  size: 'sm',
                  disabled: props.disabled || step.disabled || (props.loading && !current),
                  loading: props.loading && current,
                  loadingText: '',
                  accessibilityLabel: `${index + 1}. ${step.label}${props.status ? `. ${props.status}` : ''}`,
                  ...(platform === 'web'
                    ? {
                        'aria-current': current ? 'step' : undefined,
                        class: 'm-step',
                        style: { '--m-button-padding-x': '6px', '--m-button-padding-y': '6px' },
                      }
                    : {}),
                  onClick: () => emit('choose'),
                },
                {
                  leading: () =>
                    h(
                      ui.Box,
                      {
                        ...mark,
                        radius: 'full',
                        backgroundColor: current
                          ? colors.primary
                          : done
                            ? colors.primarySoft
                            : colors.elevated,
                        motionSurface: emphasis.surface,
                        ...(platform === 'web'
                          ? { class: 'm-step-mark', 'data-state': step.status ?? 'pending' }
                          : {}),
                      },
                      // The number, the loading mark and the outcome turn into one another.
                      () =>
                        h(
                          Turn,
                          {
                            ...mark,
                            value:
                              props.loading && current
                                ? 'loading'
                                : failed
                                  ? 'error'
                                  : done
                                    ? 'complete'
                                    : 'number',
                            ink,
                            label: String(index + 1),
                          },
                          {
                            default: ({
                              value,
                              ink: markInk,
                              label,
                              leaving,
                            }: {
                              value: string
                              ink: typeof ink
                              label: string
                              leaving: boolean
                            }) =>
                              h(ui.Row, { ...mark, align: 'center', justify: 'center' }, () =>
                                value === 'loading'
                                  ? h(ui.Icon, { name: 'ellipsis', size: 'sm', tone: markInk })
                                  : value === 'error' || value === 'complete'
                                    ? h(ui.Icon, {
                                        name: value === 'error' ? 'circle-alert' : 'check',
                                        size: 'sm',
                                        tone: markInk,
                                        motionSurface: leaving ? undefined : outcome.surface,
                                      })
                                    : h(ui.Text, {
                                        text: label,
                                        variant: 'caption',
                                        weight: '700',
                                        tone: markInk,
                                      }),
                              ),
                          },
                        ),
                    ),
                },
              ),
              props.last
                ? null
                : h(
                    ui.Box,
                    {
                      grow: 1,
                      height: 3,
                      radius: 'full',
                      backgroundColor: colors.border,
                      accessibilityHidden: true,
                    },
                    () =>
                      h(ui.Box, {
                        width: '100%',
                        height: 3,
                        radius: 'full',
                        backgroundColor: colors.primary,
                        motionSurface: progress,
                        ...(platform === 'web' ? { class: 'm-step-progress' } : {}),
                      }),
                  ),
            ]),
            h(ui.Text, {
              text: step.label,
              variant: 'caption',
              weight: '600',
              tone: failed ? 'danger' : current || done ? 'text' : 'muted',
              accessibilityHidden: true,
            }),
            props.status
              ? h(ui.Text, {
                  variant: 'caption',
                  tone: failed ? 'danger' : 'muted',
                  text: props.status,
                  accessibilityHidden: true,
                })
              : null,
          ],
        )
      }
    },
  })
  const MSteps = defineComponent({
    name: 'MSteps',
    inheritAttrs: false,
    props: stepsProps,
    emits: { 'update:modelValue': (_value: ChoiceValue) => true },
    setup(props, { attrs, emit }) {
      const layout = useComponentLayout(() => props.steps.map((step) => step.value))
      return () => {
        if (!props.label.trim()) throw new TypeError('Steps require a navigation label.')
        validateSteps(props.steps, props.modelValue)
        const position = props.steps.findIndex((step) => step.value === props.modelValue)
        return h(
          ui.Row,
          mergeProps(
            { gap: 'xs', align: 'start', motionRegion: layout },
            attrs,
            platform === 'web' ? { role: 'navigation', 'aria-label': props.label } : {},
          ),
          () =>
            props.steps.map((step, index) => {
              const current = step.value === props.modelValue
              const status = [
                current ? props.currentLabel : '',
                step.status === 'error'
                  ? props.errorLabel
                  : step.status === 'complete'
                    ? props.completeLabel
                    : '',
              ]
                .filter(Boolean)
                .join(' · ')
              return h(Step, {
                key: choiceKey(step.value),
                step,
                index,
                current,
                passed: index < position,
                last: index === props.steps.length - 1,
                disabled: props.disabled,
                loading: props.loading,
                status,
                onChoose: () => {
                  if (!props.disabled && !props.loading && !step.disabled && !current)
                    emit('update:modelValue', step.value)
                },
              })
            }),
        )
      }
    },
  })
  const track = { width: 18, height: 3 }
  const MPagination = defineComponent({
    name: 'MPagination',
    inheritAttrs: false,
    props: paginationProps,
    emits: { 'update:modelValue': (_page: number) => true },
    setup(props, { attrs, emit }) {
      const { theme } = useMavisTheme()
      const root = shallowRef<unknown>()
      // A marker under the current page travels to the next one, across rows when they wrap.
      const selection = useComponentSelection(() => props.modelValue)
      const state = computed(() =>
        pagination(props.total, props.pageSize, props.modelValue, props.siblingCount),
      )
      let shifting: MotionPlayback | undefined
      const stopShift = () => {
        shifting?.stop()
        shifting = undefined
      }
      if (platform === 'web') {
        watch(
          layoutKeys(() =>
            state.value.items.map((item) => (item.kind === 'page' ? item.page : item.key)),
          ),
          () => {
            stopShift()
            if (selection.region.available && !ui.holdsFocus?.(root.value))
              shifting = selection.region.animateLayout(() => {}, {
                transition: componentMotion(theme.value, 'layout'),
                size: false,
                enter: true,
              })
          },
          { flush: 'pre' },
        )
        onScopeDispose(stopShift)
      }
      const id = `m-pagination-${useId()}`
      let restore: ReturnType<NonNullable<Primitives['preserveFocus']>>
      onBeforeUpdate(() => {
        restore ??= ui.preserveFocus?.(root.value)
      })
      onUpdated(() => {
        if (!restore) return
        const currentId = `${id}-page-${props.modelValue}`
        if (props.loading) {
          // Observe the OS focus fallback synchronously when the controls become disabled.
          restore(currentId, true)
          return
        }
        const apply = restore
        restore = undefined
        void nextTick(() => apply(currentId, false))
      })
      const request = (page: number | null) => {
        if (page !== null && page !== props.modelValue && !props.disabled && !props.loading)
          emit('update:modelValue', page)
      }
      return () => {
        if (!props.label.trim()) throw new TypeError('Pagination requires a navigation label.')
        const pages = state.value
        return h(
          ui.Column,
          mergeProps(
            { gap: 'sm', ref: root },
            attrs,
            platform === 'web'
              ? { role: 'navigation', 'aria-label': props.label, onFocusin: stopShift }
              : {},
          ),
          () => [
            props.statusText
              ? h(ui.Text, {
                  text: props.statusText,
                  variant: 'caption',
                  tone: 'muted',
                  ...(platform === 'web'
                    ? { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' }
                    : { accessibilityLiveRegion: 'polite' }),
                })
              : null,
            pages.count === 0 ? h(ui.Text, { tone: 'muted', text: props.emptyLabel }) : null,
            pages.outOfRange ? h(ui.Text, { tone: 'danger', text: props.invalidPageLabel }) : null,
            h(ui.Row, { gap: 'sm', wrap: true, motionRegion: selection.region }, () => [
              h(ui.Button, {
                variant: 'secondary',
                text: props.previousLabel,
                disabled: props.disabled || pages.previous === null,
                loading: props.loading,
                loadingText: props.previousLabel,
                onClick: () => request(pages.previous),
              }),
              ...pages.items.map((item) =>
                item.kind === 'gap'
                  ? h(ui.Text, { key: item.key, text: '…', accessibilityHidden: true })
                  : h(
                      ui.Column,
                      {
                        key: item.page,
                        gap: 3,
                        align: 'center',
                        // The marker hangs into the row gap: page actions keep their alignment.
                        ...(platform === 'web'
                          ? { style: { marginBottom: '-6px' } }
                          : { marginBottom: -6 }),
                      },
                      () => {
                        const current = item.page === props.modelValue
                        return [
                          h(ui.Button, {
                            text: String(item.page),
                            accessibilityLabel: `${props.pageLabel} ${item.page}${platform === 'native' && current ? `. ${props.currentLabel}` : ''}`,
                            variant: current ? 'primary' : 'ghost',
                            id: `${id}-page-${item.page}`,
                            disabled: props.disabled,
                            loading: props.loading,
                            loadingText: String(item.page),
                            ...(platform === 'web'
                              ? { 'aria-current': current ? 'page' : undefined }
                              : {}),
                            onClick: () => request(item.page),
                          }),
                          h(ui.Box, { ...track, accessibilityHidden: true }, () =>
                            current
                              ? h(ui.Box, {
                                  ...track,
                                  radius: 'full',
                                  backgroundColor: theme.value.colors.primary,
                                  motionSurface: selection.marker,
                                  accessibilityHidden: true,
                                  ...(platform === 'web' ? { class: 'm-pagination-marker' } : {}),
                                })
                              : null,
                          ),
                        ]
                      },
                    ),
              ),
              h(ui.Button, {
                variant: 'secondary',
                text: props.nextLabel,
                disabled: props.disabled || pages.next === null,
                loading: props.loading,
                loadingText: props.nextLabel,
                onClick: () => request(pages.next),
              }),
            ]),
          ],
        )
      }
    },
  })
  return { MFormGroup, MFormErrors, MSteps, MPagination }
}
