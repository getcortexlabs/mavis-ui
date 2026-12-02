import { describe, expect, it } from 'vitest'
import { componentProps } from '../packages/core/src/vue/props'
import { componentProps as registry } from '../packages/core/src/vue/component-props'
import {
  MSpan,
  MThemeProvider,
  notificationCenterProps,
  tooltipProps,
  avatarGroupProps,
  carouselProps,
  imageCompareProps,
  imageCropperProps,
  imageProps,
  imageViewerProps,
  appBarProps,
  breadcrumbProps,
  navigationRailProps,
  paginationProps,
  stepsProps,
  tabBarProps,
  MPlatform,
  collapsibleHeaderProps,
  masonryProps,
  refreshControlProps,
  resizablePanelsProps,
  virtualListProps,
} from '../packages/core/src/vue/index'
import { formErrorsProps, formGroupProps } from '../packages/core/src/vue/workflow-props'
import { numberInputProps } from '../packages/core/src/vue/configurator-props'
import { rangeSliderProps, ratingProps } from '../packages/core/src/vue/discovery-props'
import { pinInputProps } from '../packages/core/src/vue/screen-component-props'
import {
  checkRefused,
  commonAttributes,
  desktopComponents,
  type DesktopComponent,
} from '../packages/desktop/src/contract'
import * as desktop from '../packages/desktop/src/index'

/** Attributes the desktop hosts add to a published contract. */
const desktopOnly: Record<string, string[]> = {
  MText: ['maxLines', 'selectable'],
  MButton: ['shortcut'],
  MInput: ['onEscape'],
}
const published: Record<string, Record<string, unknown>> = {
  ...componentProps,
  MSpan: MSpan.props,
  MThemeProvider: MThemeProvider.props,
  MTooltip: tooltipProps,
  MNotificationCenter: notificationCenterProps,
  MImage: imageProps,
  MAvatarGroup: avatarGroupProps,
  MImageViewer: imageViewerProps,
  MImageCompare: imageCompareProps,
  MImageCropper: imageCropperProps,
  MCarousel: carouselProps,
  MAppBar: appBarProps,
  MTabBar: tabBarProps,
  MNavigationRail: navigationRailProps,
  MBreadcrumb: breadcrumbProps,
  MPagination: paginationProps,
  MSteps: stepsProps,
  MRangeSlider: rangeSliderProps,
  MNumberInput: numberInputProps,
  MRating: ratingProps,
  MPinInput: pinInputProps,
  MFormGroup: formGroupProps,
  MFormErrors: formErrorsProps,
  MPlatform: MPlatform.props,
  MMasonry: masonryProps,
  MResizablePanels: resizablePanelsProps,
  MVirtualList: virtualListProps,
  MCollapsibleHeader: collapsibleHeaderProps,
  MRefreshControl: refreshControlProps,
  MPopover: registry.MPopover,
  MMenu: registry.MMenu,
  MCommandPalette: registry.MCommandPalette,
  MTour: registry.MTour,
  MTourTarget: registry.MTourTarget,
  MSpeedDial: registry.MSpeedDial,
}
const listener = (name: string) => /^on[A-Z]/.test(name)

describe('desktop contract', () => {
  it('describes exactly the components the package exports', () => {
    const exported = Object.keys(desktop).filter((name) => /^M[A-Z]/.test(name))
    expect(exported.sort()).toEqual(Object.keys(desktopComponents).sort())
  })

  it.each(Object.entries(desktopComponents))(
    'accepts, marks inert or refuses every published property of %s',
    (name, component: DesktopComponent) => {
      const contract = published[name]
      expect(contract, `${name} has a published contract`).toBeDefined()
      const known = [
        ...component.props,
        ...(component.macos ?? []),
        ...(component.windows ?? []),
        ...Object.keys(component.refused ?? {}),
      ]
      expect(Object.keys(contract!).filter((prop) => !known.includes(prop))).toEqual([])
      // Nothing is accepted that the published contract or this list does not name.
      const extra = component.props.filter(
        (prop) =>
          !(prop in contract!) && !listener(prop) && !(desktopOnly[name] ?? []).includes(prop),
      )
      expect(extra).toEqual([])
      for (const note of ['inert', 'refused', 'differs'] as const)
        for (const prop of Object.keys(component[note] ?? {}))
          expect(known, `${name}.${prop} is ${note} and listed`).toContain(prop)
      for (const prop of Object.keys(component.inert ?? {}))
        expect(component.refused?.[prop], `${name}.${prop} is inert or refused`).toBeUndefined()
      // A common attribute is listed only where the published contract has a property of that
      // name: the role of MPopover chooses its keyboard, and is not the role of a view.
      expect(
        component.props.filter(
          (prop) =>
            commonAttributes.includes(prop as never) &&
            !['id', 'accessibilityLabel', 'accessibilityHidden'].includes(prop) &&
            !(prop in contract!),
        ),
      ).toEqual([])
    },
  )

  it('refuses a property with the reason the contract gives', () => {
    expect(() => checkRefused('MButton', { reorderHandle: true })).toThrow(
      'MButton.reorderHandle is not available on desktop. Retained reorder has no desktop driver yet (#470).',
    )
    expect(() => checkRefused('MButton', { reorderHandle: false })).not.toThrow()
    expect(() => checkRefused('MText', { text: 'Plain' })).not.toThrow()
  })
})
