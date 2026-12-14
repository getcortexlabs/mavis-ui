import { defineAsyncComponent } from 'vue'
import { installComponents, type CatalogOptions as MavisOptions } from './registration.js'
export type { CatalogOptions as MavisOptions } from './registration.js'
import { MThemeProvider, MPlatform, MSpan } from '@getcortexlabs/mavis-core/vue'
import { MScreen } from './components/MScreen.js'
import { MBox, MRow, MColumn } from './components/layout.js'
import { MLink } from './components/MLink.js'
import { MCard } from './components/MCard.js'
import { MText } from './components/MText.js'
import { MButton } from './components/MButton.js'
import { MChip } from './components/MChip.js'
import { MSeparator } from './components/MSeparator.js'
import { MAvatar } from './components/MAvatar.js'
import { MInput } from './components/MInput.js'
import { MIcon } from './components/MIcon.js'
import { MSheet } from './components/MSheet.js'

/** Keep the shell synchronous. Each deferred control installs its own motion dependencies. */
export function createMavis(options: MavisOptions = {}) {
  return installComponents(options, () => ({
    MTreeSelect: defineAsyncComponent(() =>
      import('./components/MTreeSelect.js').then((module) => module.MTreeSelect),
    ),
    MMasonry: defineAsyncComponent(() =>
      import('./components/MMasonry.js').then((module) => module.MMasonry),
    ),
    MHeatmap: defineAsyncComponent(() =>
      import('./components/MHeatmap.js').then((module) => module.MHeatmap),
    ),
    MImageCropper: defineAsyncComponent(() =>
      import('./components/MImageCropper.js').then((module) => module.MImageCropper),
    ),
    MScheduler: defineAsyncComponent(() =>
      import('./components/MScheduler.js').then((module) => module.MScheduler),
    ),
    MNotificationCenter: defineAsyncComponent(() =>
      import('./components/MNotificationCenter.js').then((module) => module.MNotificationCenter),
    ),
    MKanban: defineAsyncComponent(() =>
      import('./components/MKanban.js').then((module) => module.MKanban),
    ),
    MDonutChart: defineAsyncComponent(() =>
      import('./components/dashboard.js').then((module) => module.MDonutChart),
    ),
    MSparkline: defineAsyncComponent(() =>
      import('./components/dashboard.js').then((module) => module.MSparkline),
    ),
    MGradientBackground: defineAsyncComponent(() =>
      import('./components/dashboard.js').then((module) => module.MGradientBackground),
    ),
    MParticleField: defineAsyncComponent(() =>
      import('./components/dashboard.js').then((module) => module.MParticleField),
    ),
    MConfetti: defineAsyncComponent(() =>
      import('./components/dashboard.js').then((module) => module.MConfetti),
    ),
    MColorPicker: defineAsyncComponent(() =>
      import('./components/MColorPicker.js').then((module) => module.MColorPicker),
    ),
    MSwipeDeck: defineAsyncComponent(() =>
      import('./components/MSwipeDeck.js').then((module) => module.MSwipeDeck),
    ),
    MGauge: defineAsyncComponent(() =>
      import('./components/MGauge.js').then((module) => module.MGauge),
    ),
    MTour: defineAsyncComponent(() =>
      import('./components/MTour.js').then((module) => module.MTour),
    ),
    MTourTarget: defineAsyncComponent(() =>
      import('./components/creative.js').then((module) => module.MTourTarget),
    ),
    MTransferList: defineAsyncComponent(() =>
      import('./components/MTransferList.js').then((module) => module.MTransferList),
    ),
    MMarquee: defineAsyncComponent(() =>
      import('./components/MMarquee.js').then((module) => module.MMarquee),
    ),
    MCollapsibleHeader: defineAsyncComponent(() =>
      import('./components/screen-components.js').then((module) => module.MCollapsibleHeader),
    ),
    MRefreshControl: defineAsyncComponent(() =>
      import('./components/screen-components.js').then((module) => module.MRefreshControl),
    ),
    MTagInput: defineAsyncComponent(() =>
      import('./components/screen-components.js').then((module) => module.MTagInput),
    ),
    MAvatarGroup: defineAsyncComponent(() =>
      import('./components/screen-components.js').then((module) => module.MAvatarGroup),
    ),
    MSearchBar: defineAsyncComponent(() =>
      import('./components/screen-components.js').then((module) => module.MSearchBar),
    ),
    MComposer: defineAsyncComponent(() =>
      import('./components/MComposer.js').then((module) => module.MComposer),
    ),
    MSpeedDial: defineAsyncComponent(() =>
      import('./components/MSpeedDial.js').then((module) => module.MSpeedDial),
    ),
    MPinInput: defineAsyncComponent(() =>
      import('./components/MPinInput.js').then((module) => module.MPinInput),
    ),
    MAnimatedText: defineAsyncComponent(() =>
      import('./components/MAnimatedText.js').then((module) => module.MAnimatedText),
    ),
    MImageViewer: defineAsyncComponent(() =>
      import('./components/MImageViewer.js').then((module) => module.MImageViewer),
    ),
    MNumberFlow: defineAsyncComponent(() =>
      import('./components/MNumberFlow.js').then((module) => module.MNumberFlow),
    ),
    MSortableList: defineAsyncComponent(() =>
      import('./components/MSortableList.js').then((module) => module.MSortableList),
    ),
    MSwipeActions: defineAsyncComponent(() =>
      import('./components/MSwipeActions.js').then((module) => module.MSwipeActions),
    ),
    MResizablePanels: defineAsyncComponent(() =>
      import('./components/MResizablePanels.js').then((module) => module.MResizablePanels),
    ),
    MListDetail: defineAsyncComponent(() =>
      import('./components/MListDetail.js').then((module) => module.MListDetail),
    ),
    MImageCompare: defineAsyncComponent(() =>
      import('./components/MImageCompare.js').then((module) => module.MImageCompare),
    ),
    MThemeProvider,
    MPlatform,
    MSpan,
    MScreen,
    MBox,
    MRow,
    MColumn,
    MStack: defineAsyncComponent(() => import('./components/MStack.js').then((m) => m.MStack)),
    MGrid: defineAsyncComponent(() => import('./components/MGrid.js').then((m) => m.MGrid)),
    MLink,
    MCard,
    MText,
    MButton,
    MSlider: defineAsyncComponent(() =>
      import('./components/MSlider.js').then((module) => module.MSlider),
    ),
    MSwitch: defineAsyncComponent(() =>
      import('./components/MSwitch.js').then((module) => module.MSwitch),
    ),
    MCheckbox: defineAsyncComponent(() =>
      import('./components/MCheckbox.js').then((module) => module.MCheckbox),
    ),
    MRadioGroup: defineAsyncComponent(() =>
      import('./components/MRadioGroup.js').then((module) => module.MRadioGroup),
    ),
    MSelect: defineAsyncComponent(() =>
      import('./components/MSelect.js').then((module) => module.MSelect),
    ),
    MToast: defineAsyncComponent(() => import('./components/MToast.js').then((m) => m.MToast)),
    MDialog: defineAsyncComponent(() => import('./components/MDialog.js').then((m) => m.MDialog)),
    MTabs: defineAsyncComponent(() =>
      import('./components/MTabs.js').then((module) => module.MTabs),
    ),
    MSkeleton: defineAsyncComponent(() =>
      import('./components/MSkeleton.js').then((m) => m.MSkeleton),
    ),
    MChip,
    MEmptyState: defineAsyncComponent(() =>
      import('./components/MEmptyState.js').then((module) => module.MEmptyState),
    ),
    MProgress: defineAsyncComponent(() =>
      import('./components/MProgress.js').then((m) => m.MProgress),
    ),
    MAccordion: defineAsyncComponent(() =>
      import('./components/MAccordion.js').then((module) => module.MAccordion),
    ),
    MSegmentedControl: defineAsyncComponent(() =>
      import('./components/MSegmentedControl.js').then((module) => module.MSegmentedControl),
    ),
    MAlert: defineAsyncComponent(() => import('./components/MAlert.js').then((m) => m.MAlert)),
    MListItem: defineAsyncComponent(() =>
      import('./components/MListItem.js').then((module) => module.MListItem),
    ),
    MSeparator,
    MAvatar,
    MBadge: defineAsyncComponent(() => import('./components/MBadge.js').then((m) => m.MBadge)),
    MInput,
    MIcon,
    MReveal: defineAsyncComponent(() => import('./components/MReveal.js').then((m) => m.MReveal)),
    MSheet,
    MDatePicker: defineAsyncComponent(() =>
      import('./components/MDatePicker.js').then((module) => module.MDatePicker),
    ),
    MDateRangePicker: defineAsyncComponent(() =>
      import('./components/MDatePicker.js').then((module) => module.MDateRangePicker),
    ),
    MNumberInput: defineAsyncComponent(() =>
      import('./components/configurator.js').then((module) => module.MNumberInput),
    ),
    MMultiSelect: defineAsyncComponent(() =>
      import('./components/configurator.js').then((module) => module.MMultiSelect),
    ),
    MImage: defineAsyncComponent(() => import('./components/MImage.js').then((m) => m.MImage)),
    MCombobox: defineAsyncComponent(() =>
      import('./components/MCombobox.js').then((module) => module.MCombobox),
    ),
    MFilePicker: defineAsyncComponent(() =>
      import('./components/MFilePicker.js').then((module) => module.MFilePicker),
    ),
    MFormGroup: defineAsyncComponent(() =>
      import('./components/workflows.js').then((module) => module.MFormGroup),
    ),
    MFormErrors: defineAsyncComponent(() =>
      import('./components/workflows.js').then((module) => module.MFormErrors),
    ),
    MSteps: defineAsyncComponent(() =>
      import('./components/workflows.js').then((module) => module.MSteps),
    ),
    MPagination: defineAsyncComponent(() =>
      import('./components/workflows.js').then((module) => module.MPagination),
    ),
    MPopover: defineAsyncComponent(() =>
      import('./components/MPopover.js').then((module) => module.MPopover),
    ),
    MMenu: defineAsyncComponent(() =>
      import('./components/MMenu.js').then((module) => module.MMenu),
    ),
    MAppBar: defineAsyncComponent(() =>
      import('./components/navigation.js').then((module) => module.MAppBar),
    ),
    MTabBar: defineAsyncComponent(() =>
      import('./components/navigation.js').then((module) => module.MTabBar),
    ),
    MTimePicker: defineAsyncComponent(() =>
      import('./components/MTimePicker.js').then((module) => module.MTimePicker),
    ),
    MVirtualList: defineAsyncComponent(() =>
      import('./components/MVirtualList.js').then((module) => module.MVirtualList),
    ),
    MDataTable: defineAsyncComponent(() =>
      import('./components/MDataTable.js').then((module) => module.MDataTable),
    ),
    MCarousel: defineAsyncComponent(() =>
      import('./components/MCarousel.js').then((module) => module.MCarousel),
    ),
    MRangeSlider: defineAsyncComponent(() =>
      import('./components/MRangeSlider.js').then((module) => module.MRangeSlider),
    ),
    MCalendar: defineAsyncComponent(() =>
      import('./components/discovery.js').then((module) => module.MCalendar),
    ),
    MRating: defineAsyncComponent(() =>
      import('./components/discovery.js').then((module) => module.MRating),
    ),
    MTreeView: defineAsyncComponent(() =>
      import('./components/MTreeView.js').then((module) => module.MTreeView),
    ),
    MCommandPalette: defineAsyncComponent(() =>
      import('./components/wayfinding.js').then((module) => module.MCommandPalette),
    ),
    MNavigationRail: defineAsyncComponent(() =>
      import('./components/wayfinding.js').then((module) => module.MNavigationRail),
    ),
    MBreadcrumb: defineAsyncComponent(() =>
      import('./components/wayfinding.js').then((module) => module.MBreadcrumb),
    ),
    MTooltip: defineAsyncComponent(() =>
      import('./components/MTooltip.js').then((module) => module.MTooltip),
    ),
    MTimeline: defineAsyncComponent(() =>
      import('./components/wayfinding.js').then((module) => module.MTimeline),
    ),
    MChart: defineAsyncComponent(() =>
      import('./components/wayfinding.js').then((module) => module.MChart),
    ),
  }))
}
