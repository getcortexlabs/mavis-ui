import { unref, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrInterpolate, ssrRenderList } from "vue/server-renderer";
import { c as componentContracts } from "./contracts.BLi9R_Md.js";
const componentNames = [
  "MTreeSelect",
  "MMasonry",
  "MHeatmap",
  "MImageCropper",
  "MScheduler",
  "MNotificationCenter",
  "MKanban",
  "MDonutChart",
  "MSparkline",
  "MGradientBackground",
  "MParticleField",
  "MConfetti",
  "MColorPicker",
  "MSwipeDeck",
  "MGauge",
  "MTour",
  "MTourTarget",
  "MTransferList",
  "MMarquee",
  "MCollapsibleHeader",
  "MRefreshControl",
  "MTagInput",
  "MAvatarGroup",
  "MSearchBar",
  "MComposer",
  "MSpeedDial",
  "MPinInput",
  "MAnimatedText",
  "MSortableList",
  "MSwipeActions",
  "MNumberFlow",
  "MResizablePanels",
  "MListDetail",
  "MImageCompare",
  "MImageViewer",
  "MScreen",
  "MRow",
  "MColumn",
  "MStack",
  "MGrid",
  "MLink",
  "MBox",
  "MCard",
  "MText",
  "MSpan",
  "MThemeProvider",
  "MPlatform",
  "MIcon",
  "MButton",
  "MInput",
  "MSlider",
  "MSwitch",
  "MCheckbox",
  "MRadioGroup",
  "MSelect",
  "MSheet",
  "MDialog",
  "MToast",
  "MTabs",
  "MChip",
  "MEmptyState",
  "MAccordion",
  "MSegmentedControl",
  "MSkeleton",
  "MProgress",
  "MAlert",
  "MAvatar",
  "MBadge",
  "MListItem",
  "MSeparator",
  "MReveal",
  "MDatePicker",
  "MDateRangePicker",
  "MNumberInput",
  "MMultiSelect",
  "MImage",
  "MCombobox",
  "MFilePicker",
  "MFormGroup",
  "MFormErrors",
  "MSteps",
  "MPagination",
  "MPopover",
  "MMenu",
  "MAppBar",
  "MTabBar",
  "MTimePicker",
  "MVirtualList",
  "MDataTable",
  "MCarousel",
  "MRangeSlider",
  "MCalendar",
  "MRating",
  "MTreeView",
  "MCommandPalette",
  "MNavigationRail",
  "MBreadcrumb",
  "MTooltip",
  "MTimeline",
  "MChart"
];
const nativeFoundation = {
  renderer: "nativescript",
  status: "experimental",
  availability: "0.1.0-rc.15",
  authoring: "direct",
  generator: "unsupported",
  scaffold: "experimental",
  creator: { targets: ["native"], workflow: ".github/workflows/native-creator.yml" },
  components: Object.keys(componentContracts),
  componentCapabilities: {
    MBox: { status: "experimental", composition: "native-children", motion: "surface-and-region" },
    MRow: { status: "experimental", composition: "native-children", motion: "region" },
    MColumn: { status: "experimental", composition: "native-children", motion: "region" },
    MText: {
      status: "partial",
      composition: "plain-text",
      spans: "unsupported",
      motion: "surface"
    },
    MButton: {
      status: "partial",
      composition: "plain-text-and-icon-props",
      decorations: "unsupported",
      loadingIndicator: ["none"],
      reorderHandle: [false],
      motion: "surface-and-press"
    },
    MInput: { status: "experimental", composition: "controlled-editor", motion: "press-and-focus" }
  },
  rendering: {
    client: "experimental",
    serverImport: "unsupported",
    serverHTML: "unsupported",
    hydration: "unsupported",
    ssg: "unsupported",
    streaming: "unsupported",
    rsc: "unsupported"
  },
  motion: { engine: "jolt", minimum: "0.1.0", start: "native-loaded" },
  lifecycle: { unload: "release-native-resources", reload: "reattach", dispose: "final" },
  compatibility: {
    node: "22.23.3",
    typescript: "6.0.3",
    nativeCore: "9.1.4",
    ios: "9.1.0",
    android: "9.1.1",
    jolt: "0.1.0",
    peerOverrides: "examples/native-adapters/package.json",
    upstreamIssue: "https://github.com/rafaelaugustos/jolt/issues/517"
  },
  validation: {
    example: "examples/native-adapters",
    workflow: ".github/workflows/native-adapters.yml",
    behavior: "scripts/check-native-adapters.mjs",
    platforms: ["ios", "android"]
  }
};
const targetCapabilities = {
  targets: [
    {
      id: "vue-web",
      framework: "vue",
      renderer: "dom",
      status: "stable",
      components: componentNames,
      rendering: {
        client: "stable",
        serverImport: "experimental",
        serverHTML: "experimental",
        hydration: "experimental",
        ssg: "experimental",
        streaming: "unverified",
        rsc: "unsupported"
      },
      motion: { engine: "jolt", minimum: "0.1.0", start: "client-mount" },
      ssr: {
        availability: "0.1.0-alpha.5",
        host: "nuxt",
        hostVersion: "4.6.3",
        vueVersion: "3.5.44",
        nodeVersion: "22.23.3",
        preset: "node-server",
        deferred: [
          "sheet-dialog-presentation",
          "select-popup",
          "date-calendar",
          "combobox-results",
          "file-selection",
          "toast-presentation",
          "motion-measurement"
        ],
        preHydrationEditors: [
          "MInput",
          "MCheckbox",
          "MRadioGroup",
          "MSlider",
          "MDatePicker",
          "MDateRangePicker",
          "MCombobox"
        ]
      }
    },
    {
      id: "vue-nativescript",
      framework: "vue",
      renderer: "nativescript",
      status: "stable",
      components: componentNames,
      rendering: {
        client: "stable",
        serverImport: "unsupported",
        serverHTML: "unsupported",
        hydration: "unsupported",
        ssg: "unsupported",
        streaming: "unsupported",
        rsc: "unsupported"
      },
      motion: { engine: "jolt", minimum: "0.1.0", start: "native-loaded" }
    },
    ...[
      {
        id: "vue-appkit",
        platform: "macos",
        renderer: "nativescript-appkit",
        runtime: "@nativescript/macos-node-api",
        version: "0.5.0-beta.0"
      },
      {
        id: "vue-windows",
        platform: "windows",
        renderer: "nativescript-xaml",
        runtime: "@nativescript/windows-napi",
        version: "1.0.0-beta.20"
      }
    ].map((host) => ({
      ...host,
      framework: "vue",
      status: "experimental",
      availability: "0.1.0-rc.15",
      distribution: "package",
      entrypoint: "@getcortexlabs/mavis-desktop",
      scaffold: "experimental",
      components: [
        "MScreen",
        "MColumn",
        "MRow",
        "MBox",
        "MGrid",
        "MText",
        "MSpan",
        "MIcon",
        "MInput",
        "MReveal",
        "MButton",
        "MLink",
        "MCard",
        "MAlert",
        "MEmptyState",
        "MThemeProvider",
        "MStack",
        "MSeparator",
        "MPlatform",
        "MMasonry",
        "MResizablePanels",
        "MListDetail",
        "MVirtualList",
        "MCollapsibleHeader",
        "MRefreshControl",
        "MImage",
        "MAvatar",
        "MAvatarGroup",
        "MImageViewer",
        "MImageCompare",
        "MImageCropper",
        "MCarousel",
        "MBadge",
        "MChip",
        "MProgress",
        "MSkeleton",
        "MToast",
        "MTooltip",
        "MNotificationCenter",
        "MSheet",
        "MDialog",
        "MPopover",
        "MMenu",
        "MCommandPalette",
        "MTour",
        "MTourTarget",
        "MSpeedDial",
        "MCheckbox",
        "MSwitch",
        "MRadioGroup",
        "MSegmentedControl",
        "MSlider",
        "MRangeSlider",
        "MNumberInput",
        "MRating",
        "MPinInput",
        "MFormGroup",
        "MFormErrors",
        "MSelect",
        "MMultiSelect",
        "MCombobox",
        "MTreeSelect",
        "MTagInput",
        "MSearchBar",
        "MColorPicker",
        "MFilePicker",
        "MComposer",
        "MTransferList",
        "MAppBar",
        "MTabBar",
        "MTabs",
        "MNavigationRail",
        "MBreadcrumb",
        "MPagination",
        "MSteps",
        "MListItem",
        "MAccordion",
        "MTimeline",
        "MDataTable",
        "MTreeView",
        "MKanban",
        "MSortableList",
        "MSwipeActions",
        "MSwipeDeck",
        "MCalendar",
        "MDatePicker",
        "MDateRangePicker",
        "MTimePicker",
        "MScheduler",
        "MChart",
        "MDonutChart",
        "MSparkline",
        "MHeatmap",
        "MGauge",
        "MAnimatedText",
        "MNumberFlow",
        "MMarquee",
        "MConfetti",
        "MParticleField",
        "MGradientBackground"
      ],
      contract: "packages/desktop/src/contract.ts",
      validation: {
        workflow: ".github/workflows/desktop-creator.yml",
        behavior: "scripts/check-desktop-created.mjs"
      },
      rendering: {
        client: "experimental",
        serverImport: "unsupported",
        serverHTML: "unsupported",
        hydration: "unsupported",
        ssg: "unsupported",
        streaming: "unsupported",
        rsc: "unsupported"
      }
    })),
    ...[
      {
        id: "react-nativescript",
        framework: "react",
        entrypoint: "@getcortexlabs/mavis-react-nativescript",
        versions: { react: "18.3.1", "react-nativescript": "5.0.0" }
      },
      {
        id: "angular-nativescript",
        framework: "angular",
        entrypoint: "@getcortexlabs/mavis-angular-nativescript",
        versions: { "@angular/core": "22.3.0", "@nativescript/angular": "22.0.2" }
      },
      {
        id: "svelte-nativescript",
        framework: "svelte",
        entrypoint: "@getcortexlabs/mavis-svelte-nativescript",
        versions: { svelte: "4.2.20", "@nativescript-community/svelte-native": "1.0.32" }
      },
      {
        id: "solid-nativescript",
        framework: "solid",
        entrypoint: "@getcortexlabs/mavis-solid-nativescript",
        versions: {
          "solid-js": "2.0.0",
          "@nativescript-community/solid-js": "2.0.1",
          dominative: "0.1.3"
        }
      },
      {
        id: "typescript-nativescript",
        framework: "typescript",
        entrypoint: "@getcortexlabs/mavis/native",
        versions: {}
      }
    ].map((adapter) => ({ ...nativeFoundation, ...adapter }))
  ]
};
const _sfc_main = {
  __name: "CapabilityTable",
  __ssrInlineRender: true,
  props: { locale: { type: String, default: "en" } },
  setup(__props) {
    const targets = targetCapabilities.targets;
    return (_ctx, _push, _parent, _attrs) => {
      _push(`<table${ssrRenderAttrs(_attrs)}><thead><tr><th>${ssrInterpolate(__props.locale === "pt" ? "Integração" : "Integration")}</th><th>Client</th><th>HTML / hydration / SSG</th><th>${ssrInterpolate(__props.locale === "pt" ? "Validação" : "Validation")}</th></tr></thead><tbody><!--[-->`);
      ssrRenderList(unref(targets), (target) => {
        _push(`<tr><td><code>${ssrInterpolate(target.id)}</code></td><td>${ssrInterpolate(target.rendering.client)}</td><td>${ssrInterpolate(target.rendering.serverHTML)} / ${ssrInterpolate(target.rendering.hydration)} / ${ssrInterpolate(target.rendering.ssg)}</td>`);
        if (target.ssr) {
          _push(`<td> Nuxt ${ssrInterpolate(target.ssr.hostVersion)}, Vue ${ssrInterpolate(target.ssr.vueVersion)}, Node ${ssrInterpolate(target.ssr.nodeVersion)} · ${ssrInterpolate(target.ssr.preset)} · ${ssrInterpolate(target.ssr.availability)}</td>`);
        } else if (target.entrypoint === "@getcortexlabs/mavis-desktop") {
          _push(`<td>${ssrInterpolate(target.platform)} · ${ssrInterpolate(target.components.length)} ${ssrInterpolate(__props.locale === "pt" ? "componentes · experimental" : "components · experimental")} · ${ssrInterpolate(target.availability)}</td>`);
        } else if (target.authoring === "direct") {
          _push(`<td> iOS / Android · ${ssrInterpolate(target.components.length)} ${ssrInterpolate(__props.locale === "pt" ? "componentes de fundação" : "foundation components")} · ${ssrInterpolate(target.availability)}</td>`);
        } else {
          _push(`<td>iOS / Android</td>`);
        }
        _push(`</tr>`);
      });
      _push(`<!--]--></tbody></table>`);
    };
  }
};
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add(".vitepress/theme/CapabilityTable.vue");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
export {
  _sfc_main as default
};
