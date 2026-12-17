import type { AccordionPanelProps } from '../accordion.js'
import type { TabPanelProps } from '../tabs.js'
import type { CivilDate, DateRange, DateRangeDraft, DateValidation } from '../date.js'
import type { ChoiceValue, ChoiceOption } from '../choice.js'
import type { DefineComponent } from '@vue/runtime-core'
import type { ComponentProps } from './component-props.js'
import type { DialogCloseReason } from '../dialog.js'
import type { SheetCloseReason, SheetSnap } from '../sheet.js'
import type { InputHandle, InputActionHandle } from '../input.js'

type Action = { onClick?: () => void; onError?: (error: unknown) => void }
type Model = { 'onUpdate:modelValue'?: (value: number) => void }
type InputEvents = {
  onAction?: () => void
  'onUpdate:modelValue'?: (value: string) => void
  onFocus?: () => void
  onBlur?: () => void
  onSubmit?: (value: string) => void
}

/** Additional input attributes supplied by a renderer, without DOM dependencies in core. */
export interface InputPlatformAttributes {}

/** Action attributes supplied by the card renderer. */
export interface CardPlatformAttributes {}
type SheetEvents = {
  'onUpdate:snap'?: (value: SheetSnap) => void
  'onUpdate:open'?: (value: boolean) => void
  onClose?: (reason: SheetCloseReason) => void
  onOpened?: () => void
}

/** Template props come from the same declarations used by both renderers. */
declare module '@vue/runtime-core' {
  /** Any component placed in an MGrid may take more than one of its columns. */
  export interface AllowedComponentProps {
    columnSpan?: number
  }
  export interface GlobalComponents {
    MTreeSelect: DefineComponent<
      ComponentProps['MTreeSelect'] & {
        'onUpdate:modelValue'?: (value: string[]) => void
        'onUpdate:expanded'?: (value: string[]) => void
      }
    >
    MMasonry: DefineComponent<ComponentProps['MMasonry']> & {
      new (): {
        $slots: {
          item?: (props: {
            item: import('../advanced-collections.js').MasonryItem
            index: number
            width: number
          }) => unknown
        }
      }
    }
    MHeatmap: DefineComponent<
      ComponentProps['MHeatmap'] & { 'onUpdate:modelValue'?: (date: CivilDate) => void }
    >
    MNotificationCenter: DefineComponent<
      ComponentProps['MNotificationCenter'] & {
        'onUpdate:modelValue'?: (
          items: import('../advanced-collections.js').MavisNotification[],
        ) => void
        'onUpdate:filter'?: (filter: 'all' | 'unread') => void
        onAction?: (id: string) => void
      }
    >
    MImageCropper: DefineComponent<
      ComponentProps['MImageCropper'] & {
        'onUpdate:modelValue'?: (crop: import('../image-crop.js').ImageCrop) => void
        onExport?: (image: import('../image-crop.js').CropExport) => void
        onError?: (failure: { stage: 'load' | 'export'; message: string }) => void
        onLoad?: (size: { width: number; height: number }) => void
      }
    > & { new (): { export(): Promise<import('../image-crop.js').CropExport | undefined> } }
    MScheduler: DefineComponent<
      ComponentProps['MScheduler'] & {
        'onUpdate:modelValue'?: (events: import('../scheduler.js').SchedulerEvent[]) => void
        'onUpdate:date'?: (date: string) => void
        onChange?: (change: import('../scheduler.js').SchedulerChange) => void
        onSelect?: (id: string) => void
        onError?: (message: string) => void
      }
    >
    MKanban: DefineComponent<
      ComponentProps['MKanban'] & {
        'onUpdate:modelValue'?: (cards: import('../dashboard.js').KanbanCard[]) => void
        onMove?: (move: import('../dashboard.js').KanbanMove) => void
      }
    > & {
      new (): {
        $slots: {
          card?: (props: {
            card: import('../dashboard.js').KanbanCard
            column: import('../dashboard.js').KanbanColumn
          }) => unknown
        }
      }
    }
    MDonutChart: DefineComponent<
      ComponentProps['MDonutChart'] & { 'onUpdate:modelValue'?: (value: string | null) => void }
    >
    MSparkline: DefineComponent<ComponentProps['MSparkline']>
    MGradientBackground: DefineComponent<ComponentProps['MGradientBackground']>
    MParticleField: DefineComponent<ComponentProps['MParticleField']>
    MConfetti: DefineComponent<
      ComponentProps['MConfetti'] & {
        onBurst?: () => void
        onSkipped?: (reason: 'disabled' | 'reduced-motion' | 'unavailable') => void
      }
    > & { new (): { burst(): void; stop(): void } }

    MColorPicker: DefineComponent<
      ComponentProps['MColorPicker'] & { 'onUpdate:modelValue'?: (value: string) => void }
    >
    MGauge: DefineComponent<ComponentProps['MGauge']>
    MSwipeDeck: DefineComponent<
      ComponentProps['MSwipeDeck'] & {
        'onUpdate:modelValue'?: (value: ChoiceValue | null) => void
        onDecide?: (event: {
          item: import('../creative-controls.js').SwipeCard
          decision: import('../creative-controls.js').SwipeDecision
        }) => void
        onUndo?: () => void
      }
    >
    MTour: DefineComponent<
      ComponentProps['MTour'] & {
        'onUpdate:modelValue'?: (value: string | null) => void
        onMissing?: (id: string) => void
        onFinish?: (reason: string) => void
      }
    >
    MTourTarget: DefineComponent<ComponentProps['MTourTarget']>
    MTransferList: DefineComponent<
      ComponentProps['MTransferList'] & { 'onUpdate:modelValue'?: (values: ChoiceValue[]) => void }
    >
    MMarquee: DefineComponent<
      ComponentProps['MMarquee'] & { 'onUpdate:paused'?: (paused: boolean) => void }
    >

    MAnimatedText: DefineComponent<ComponentProps['MAnimatedText']> & { new (): { replay(): void } }
    MPinInput: DefineComponent<
      ComponentProps['MPinInput'] & InputEvents & { onComplete?: (value: string) => void },
      InputHandle
    >
    MSpeedDial: DefineComponent<
      ComponentProps['MSpeedDial'] & {
        'onUpdate:open'?: (open: boolean) => void
        onSelect?: (
          value: ChoiceValue,
          action: import('../screen-components.js').SpeedDialAction,
        ) => void
        onClose?: (reason: string) => void
      }
    >
    MAvatarGroup: DefineComponent<ComponentProps['MAvatarGroup']>
    MSearchBar: DefineComponent<
      ComponentProps['MSearchBar'] &
        Pick<InputEvents, 'onUpdate:modelValue' | 'onSubmit'> & {
          onClear?: () => void
          onCancel?: () => void
        },
      InputHandle
    >
    MTagInput: DefineComponent<
      ComponentProps['MTagInput'] & { 'onUpdate:modelValue'?: (tags: string[]) => void },
      InputHandle
    >
    MComposer: DefineComponent<
      ComponentProps['MComposer'] &
        Omit<InputEvents, 'onSubmit'> & {
          onSubmit?: (message: import('../screen-components.js').ComposerMessage) => void
          onAttach?: () => void
          'onUpdate:attachments'?: (
            items: import('../screen-components.js').ComposerAttachment[],
          ) => void
        },
      InputHandle
    > & { new (): { $slots: { default?: () => unknown } } }
    MCollapsibleHeader: DefineComponent<
      ComponentProps['MCollapsibleHeader'] & { onBack?: () => void }
    > & {
      new (): {
        scrollToTop(animated?: boolean): void
        preserveAnchor(change: () => void | Promise<void>): Promise<void>
        $slots: {
          item?: (scope: { itemKey: string; index: number }) => unknown
          default?: () => unknown
          artwork?: () => unknown
          leading?: () => unknown
          actions?: () => unknown
          section?: () => unknown
        }
      }
    }
    MRefreshControl: DefineComponent<
      ComponentProps['MRefreshControl'] & {
        onStateChange?: (state: import('../screen-components.js').RefreshState) => void
        onError?: (error: unknown) => void
      }
    > & {
      new (): {
        refresh(): Promise<boolean>
        cancel(): void
        preserveAnchor(change: () => void | Promise<void>): Promise<void>
        $slots: {
          item?: (scope: { itemKey: string; index: number }) => unknown
          default?: (scope: {
            state: import('../screen-components.js').RefreshState
            refresh(): Promise<boolean>
            cancel(): void
          }) => unknown
        }
      }
    }

    MSortableList: import('./interactive-components.js').SortableListComponent
    MNumberFlow: DefineComponent<ComponentProps['MNumberFlow']>
    MSwipeActions: DefineComponent<
      ComponentProps['MSwipeActions'] & {
        'onUpdate:modelValue'?: (side: import('../interactive.js').SwipeSide) => void
        onAction?: (action: import('../interactive.js').SwipeAction) => void
      }
    > & { new (): { $slots: { default?: () => unknown } } }
    MResizablePanels: DefineComponent<
      ComponentProps['MResizablePanels'] & Model & { onResize?: (value: number) => void }
    > & {
      new (): { $slots: { primary?: () => unknown; secondary?: () => unknown } }
    }
    MListDetail: DefineComponent<
      ComponentProps['MListDetail'] & {
        'onUpdate:selected'?: (
          key: import('../list-detail.js').ListDetailKey | null,
          reason: import('../list-detail.js').ListDetailReason,
        ) => void
        onLayout?: (layout: import('../list-detail.js').ListDetailLayout) => void
      }
    > & {
      new (): {
        $slots: {
          list?: (scope: import('./list-detail.js').ListDetailListScope) => unknown
          detail?: (scope: import('./list-detail.js').ListDetailDetailScope) => unknown
          empty?: (scope: import('./list-detail.js').ListDetailEmptyScope) => unknown
        }
      }
    }
    MImageCompare: DefineComponent<ComponentProps['MImageCompare'] & Model>
    MImageViewer: DefineComponent<
      ComponentProps['MImageViewer'] & {
        'onUpdate:modelValue'?: (key: ChoiceValue) => void
        'onUpdate:open'?: (open: boolean) => void
        onClose?: (reason: string) => void
        onError?: (image: import('../interactive.js').ViewerImage) => void
      }
    >

    MCommandPalette: DefineComponent<
      ComponentProps['MCommandPalette'] & {
        'onUpdate:open'?: (open: boolean) => void
        'onUpdate:query'?: (query: string) => void
        onSelect?: (key: ChoiceValue, item: import('../wayfinding.js').CommandItem) => void
      }
    >
    MNavigationRail: DefineComponent<
      ComponentProps['MNavigationRail'] & {
        'onUpdate:collapsed'?: (collapsed: boolean) => void
        onError?: (error: unknown) => void
      }
    > & {
      new (): {
        $slots: {
          header?: (scope: { collapsed: boolean }) => unknown
          footer?: (scope: { collapsed: boolean }) => unknown
        }
      }
    }
    MBreadcrumb: DefineComponent<
      ComponentProps['MBreadcrumb'] & { onError?: (error: unknown) => void }
    >
    MTooltip: DefineComponent<ComponentProps['MTooltip']>
    MTimeline: DefineComponent<ComponentProps['MTimeline']> & {
      new (): {
        $slots: {
          default?: (scope: {
            item: import('../wayfinding.js').TimelineItem
            index: number
          }) => unknown
        }
      }
    }
    MChart: DefineComponent<
      ComponentProps['MChart'] & {
        'onUpdate:modelValue'?: (value: import('../chart.js').ChartSelection | null) => void
        'onUpdate:hiddenSeries'?: (keys: ChoiceValue[]) => void
      }
    >

    MPopover: DefineComponent<
      ComponentProps['MPopover'] & {
        'onUpdate:open'?: (open: boolean) => void
        onClose?: (reason: import('../popover.js').PopoverCloseReason) => void
        onOpened?: () => void
      }
    > & { new (): { $slots: { default?: (scope: { close(): void }) => unknown } } }
    MMenu: DefineComponent<
      ComponentProps['MMenu'] & {
        'onUpdate:open'?: (open: boolean) => void
        onClose?: (reason: import('../popover.js').PopoverCloseReason) => void
        onSelect?: (value: ChoiceValue, item: import('../collections.js').MenuAction) => void
      }
    >
    MAppBar: DefineComponent<
      ComponentProps['MAppBar'] & { onBack?: () => void; onError?: (error: unknown) => void }
    > & {
      new (): { $slots: { leading?: () => unknown; actions?: () => unknown } }
    }
    MTabBar: DefineComponent<ComponentProps['MTabBar'] & { onError?: (error: unknown) => void }>
    MTimePicker: DefineComponent<
      ComponentProps['MTimePicker'] & {
        'onUpdate:modelValue'?: (value: string | null) => void
        'onUpdate:draft'?: (value: string) => void
        onValidityChange?: (value: import('../time.js').TimeValidation) => void
        onFocus?: () => void
        onBlur?: () => void
      },
      InputHandle
    >
    MVirtualList: import('./virtual-list.js').VirtualListComponent
    MThemeProvider: typeof import('./theme-provider.js').MThemeProvider
    MPlatform: typeof import('./platform.js').MPlatform
    MSpan: typeof import('./inline-content.js').MSpan
    MDatePicker: DefineComponent<
      ComponentProps['MDatePicker'] & {
        'onUpdate:modelValue'?: (value: CivilDate | null) => void
        'onUpdate:draft'?: (value: string) => void
        onValidityChange?: (value: DateValidation) => void
        onFocus?: () => void
        onBlur?: () => void
      },
      InputHandle
    >
    MDateRangePicker: DefineComponent<
      ComponentProps['MDateRangePicker'] & {
        'onUpdate:modelValue'?: (value: DateRange) => void
        'onUpdate:draft'?: (value: DateRangeDraft) => void
        onValidityChange?: (value: DateValidation) => void
        onFocus?: () => void
        onBlur?: () => void
      },
      InputHandle
    >
    MCombobox: DefineComponent<
      ComponentProps['MCombobox'] & {
        'onUpdate:modelValue'?: (value: ChoiceValue | null) => void
        'onUpdate:query'?: (value: string) => void
        onSelect?: (value: ChoiceOption | null) => void
        onFocus?: () => void
        onBlur?: () => void
      },
      InputHandle
    >
    MNumberInput: DefineComponent<
      ComponentProps['MNumberInput'] & {
        'onUpdate:modelValue'?: (value: number | null) => void
        'onUpdate:draft'?: (value: string) => void
        onValidityChange?: (value: import('../number-input.js').NumberDraft) => void
        onFocus?: () => void
        onBlur?: () => void
      },
      InputHandle
    >
    MMultiSelect: DefineComponent<
      ComponentProps['MMultiSelect'] & { 'onUpdate:modelValue'?: (value: ChoiceValue[]) => void }
    >
    MImage: DefineComponent<
      ComponentProps['MImage'] & { onLoad?: (src: string) => void; onError?: (src: string) => void }
    >
    MFilePicker: DefineComponent<ComponentProps['MFilePicker'], InputHandle>
    MFormGroup: DefineComponent<ComponentProps['MFormGroup']>
    MFormErrors: DefineComponent<
      ComponentProps['MFormErrors'] & { onFocus?: (field: string, focused: boolean) => void }
    >
    MSteps: DefineComponent<
      ComponentProps['MSteps'] & { 'onUpdate:modelValue'?: (value: ChoiceValue) => void }
    >
    MPagination: DefineComponent<
      ComponentProps['MPagination'] & { 'onUpdate:modelValue'?: (value: number) => void }
    >
    MDataTable: import('./discovery-components.js').DataTableComponent
    MCarousel: import('./discovery-components.js').CarouselComponent
    MRangeSlider: DefineComponent<
      ComponentProps['MRangeSlider'] & {
        'onUpdate:modelValue'?: (value: import('../discovery.js').RangeValue) => void
      }
    >
    MCalendar: DefineComponent<
      ComponentProps['MCalendar'] & {
        'onUpdate:modelValue'?: (
          value: import('../date.js').CivilDate | import('../date.js').DateRange | null,
        ) => void
        onInvalid?: () => void
      }
    > & { new (): { $slots: { footer?: () => unknown } } }
    MRating: DefineComponent<
      ComponentProps['MRating'] & { 'onUpdate:modelValue'?: (value: number) => void }
    >
    MTreeView: DefineComponent<
      ComponentProps['MTreeView'] & {
        'onUpdate:modelValue'?: (key: ChoiceValue) => void
        'onUpdate:expanded'?: (keys: ChoiceValue[]) => void
        onLoad?: (node: import('../discovery.js').TreeNode) => void
      }
    >
    MScreen: DefineComponent<ComponentProps['MScreen']>
    MRow: DefineComponent<ComponentProps['MRow']>
    MColumn: DefineComponent<ComponentProps['MColumn']>
    MStack: DefineComponent<ComponentProps['MStack']>
    MGrid: DefineComponent<ComponentProps['MGrid']>
    MLink: DefineComponent<
      ComponentProps['MLink'] & Action & { onError?: (error: unknown) => void }
    >
    MBox: DefineComponent<ComponentProps['MBox']>
    MCard: DefineComponent<ComponentProps['MCard'] & Action & CardPlatformAttributes>
    MText: DefineComponent<ComponentProps['MText']>
    MButton: DefineComponent<ComponentProps['MButton'] & Action> & {
      new (): {
        $slots: { default?: () => unknown; leading?: () => unknown; trailing?: () => unknown }
      }
    }
    MSlider: DefineComponent<ComponentProps['MSlider'] & Model>
    MSwitch: DefineComponent<
      ComponentProps['MSwitch'] & { 'onUpdate:modelValue'?: (value: boolean) => void }
    >
    MCheckbox: DefineComponent<
      ComponentProps['MCheckbox'] & {
        'onUpdate:modelValue'?: (value: boolean) => void
        'onUpdate:indeterminate'?: (value: boolean) => void
      }
    >
    MRadioGroup: DefineComponent<
      ComponentProps['MRadioGroup'] & { 'onUpdate:modelValue'?: (value: ChoiceValue) => void }
    >
    MInput: DefineComponent<
      ComponentProps['MInput'] & InputEvents & InputPlatformAttributes,
      InputActionHandle
    >
    MSelect: DefineComponent<
      ComponentProps['MSelect'] & { 'onUpdate:modelValue'?: (value: ChoiceValue) => void }
    >
    MTabs: DefineComponent<
      ComponentProps['MTabs'] & { 'onUpdate:modelValue'?: (value: ChoiceValue) => void }
    > & {
      new (): { $slots: { default?: (props: TabPanelProps) => unknown } }
    }
    MListItem: DefineComponent<ComponentProps['MListItem'] & Action> & {
      new (): { $slots: { leading?: () => unknown; trailing?: () => unknown } }
    }
    MSeparator: DefineComponent<ComponentProps['MSeparator']>
    MAvatar: DefineComponent<ComponentProps['MAvatar']>
    MBadge: DefineComponent<ComponentProps['MBadge']>
    MSkeleton: DefineComponent<ComponentProps['MSkeleton']> & {
      new (): { $slots: { default?: () => unknown } }
    }
    MChip: DefineComponent<
      ComponentProps['MChip'] & {
        'onUpdate:modelValue'?: (value: boolean) => void
        onRemove?: () => void
      }
    >
    MEmptyState: DefineComponent<ComponentProps['MEmptyState']> & {
      new (): { $slots: { illustration?: () => unknown; actions?: () => unknown } }
    }
    MProgress: DefineComponent<ComponentProps['MProgress']>
    MAccordion: DefineComponent<
      ComponentProps['MAccordion'] & { 'onUpdate:modelValue'?: (value: ChoiceValue[]) => void }
    > & {
      new (): { $slots: { default?: (props: AccordionPanelProps) => unknown } }
    }
    MSegmentedControl: DefineComponent<
      ComponentProps['MSegmentedControl'] & { 'onUpdate:modelValue'?: (value: ChoiceValue) => void }
    >

    MAlert: DefineComponent<
      ComponentProps['MAlert'] & {
        onClose?: () => void
        'onUpdate:open'?: (value: boolean) => void
      }
    > & {
      new (): { $slots: { actions?: () => unknown } }
    }
    MToast: DefineComponent<ComponentProps['MToast']>
    MDialog: DefineComponent<
      ComponentProps['MDialog'] & {
        'onUpdate:open'?: (value: boolean) => void
        onConfirm?: () => void
        onClose?: (reason: DialogCloseReason) => void
      }
    >
    MIcon: DefineComponent<ComponentProps['MIcon']>
    MReveal: DefineComponent<ComponentProps['MReveal']>
    MSheet: DefineComponent<ComponentProps['MSheet'] & SheetEvents>
  }
}
