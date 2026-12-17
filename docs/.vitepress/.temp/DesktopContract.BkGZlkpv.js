import { unref, useSSRContext } from "vue";
import { ssrInterpolate, ssrRenderList, ssrRenderAttr } from "vue/server-renderer";
import { _ as _export_sfc } from "./button-size.DFg7FDqN.js";
import "@rafaelaugusto/jolt/web/layout";
const rolling = "The number changes at once; rolling digits have no desktop driver yet.";
const lists = "The arrow keys move between the points of the plot itself; there is no list to label.";
const chartsContracts = Object.freeze({
  MChart: {
    props: [
      "id",
      "label",
      "description",
      "categories",
      "series",
      "type",
      "domain",
      "height",
      "modelValue",
      "disabled",
      "hiddenSeries",
      "animated",
      "formatValue",
      "showData",
      "showDataLabel",
      "hideDataLabel",
      "emptyLabel",
      "missingLabel",
      "clearLabel",
      "categoryLabel",
      "seriesLabel",
      "onUpdate:modelValue",
      "onUpdate:hiddenSeries"
    ],
    inert: { categoryLabel: lists, seriesLabel: lists }
  },
  MDonutChart: {
    props: [
      "id",
      "label",
      "segments",
      "modelValue",
      "size",
      "strokeWidth",
      "animated",
      "animateNumber",
      "disabled",
      "totalLabel",
      "emptyLabel",
      "formatValue",
      "onUpdate:modelValue"
    ],
    inert: { animateNumber: rolling }
  },
  MSparkline: {
    props: [
      "id",
      "label",
      "points",
      "domain",
      "height",
      "color",
      "animated",
      "marker",
      "showData",
      "dataLabel",
      "emptyLabel",
      "formatValue"
    ]
  },
  MHeatmap: {
    props: [
      "id",
      "label",
      "start",
      "end",
      "values",
      "modelValue",
      "colors",
      "cellSize",
      "weekStartsOn",
      "locale",
      "animated",
      "disabled",
      "missingLabel",
      "dataLabel",
      "lessLabel",
      "moreLabel",
      "formatValue",
      "onUpdate:modelValue"
    ]
  },
  MGauge: {
    props: [
      "id",
      "label",
      "value",
      "min",
      "max",
      "size",
      "strokeWidth",
      "semi",
      "animated",
      "animateNumber",
      "color",
      "zones",
      "suffix",
      "formatValue"
    ],
    inert: { animateNumber: rolling }
  }
});
const sized = ["id", "accessibilityHidden", "grow", "shrink", "width"];
const slider = [
  "id",
  "accessibilityHidden",
  "modelValue",
  "min",
  "max",
  "step",
  "disabled",
  "label",
  "showValue",
  "formatValue",
  "ticks",
  "hapticOnStep",
  "onUpdate:modelValue"
];
const sliderInert = { hapticOnStep: "Step haptics require a mobile device." };
const noForm$2 = "HTML form participation has no meaning outside the browser.";
const choicesContracts = Object.freeze({
  MCheckbox: {
    props: [
      ...sized,
      "modelValue",
      "indeterminate",
      "label",
      "helperText",
      "indeterminateLabel",
      "disabled",
      "onUpdate:modelValue",
      "onUpdate:indeterminate"
    ]
  },
  MSwitch: {
    props: [...sized, "modelValue", "label", "helperText", "disabled", "onUpdate:modelValue"]
  },
  MRadioGroup: {
    props: [
      ...sized,
      "modelValue",
      "options",
      "label",
      "helperText",
      "disabled",
      "onUpdate:modelValue"
    ]
  },
  MSegmentedControl: {
    props: [...sized, "options", "modelValue", "label", "disabled", "wrap", "onUpdate:modelValue"]
  },
  MSlider: { props: slider, inert: sliderInert },
  MRangeSlider: { inert: sliderInert, props: [...slider, "lowerLabel", "upperLabel", "readonly"] },
  MNumberInput: {
    props: [
      ...sized,
      "label",
      "disabled",
      "readonly",
      "helperText",
      "error",
      "modelValue",
      "draft",
      "min",
      "max",
      "step",
      "locale",
      "name",
      "placeholder",
      "incrementLabel",
      "decrementLabel",
      "onUpdate:modelValue",
      "onUpdate:draft",
      "onValidityChange",
      "onFocus",
      "onBlur"
    ],
    inert: { name: noForm$2 },
    handle: ["focus", "blur"]
  },
  MRating: {
    props: [
      "id",
      "label",
      "modelValue",
      "max",
      "step",
      "disabled",
      "readonly",
      "clearable",
      "clearLabel",
      "formatValue",
      "onUpdate:modelValue"
    ]
  },
  MPinInput: {
    props: [
      "id",
      "label",
      "modelValue",
      "length",
      "disabled",
      "readonly",
      "required",
      "name",
      "form",
      "error",
      "helperText",
      "onUpdate:modelValue",
      "onComplete",
      "onFocus",
      "onBlur"
    ],
    inert: { name: noForm$2, form: noForm$2 },
    handle: ["focus", "blur"]
  },
  MFormGroup: { props: ["id", "label", "description"], slots: ["default"] },
  MFormErrors: { props: ["form", "title", "announce", "onFocus"] }
});
const noForm$1 = "HTML form participation has no meaning outside the browser.";
const dateOptions = [
  "min",
  "max",
  "unavailableDates",
  "locale",
  "firstDayOfWeek",
  "today",
  "initialMonth"
];
const editing = [
  "onUpdate:modelValue",
  "onUpdate:draft",
  "onValidityChange",
  "onFocus",
  "onBlur"
];
const picker = [
  "id",
  "accessibilityHidden",
  "grow",
  "shrink",
  "width",
  ...dateOptions,
  "dateFormat",
  "label",
  "helperText",
  "error",
  "disabled",
  "readonly",
  "clearable",
  "clearLabel",
  "calendarLabel",
  "closeLabel",
  "draft",
  "modelValue",
  ...editing
];
const datesContracts = Object.freeze({
  MCalendar: {
    props: [
      "id",
      "label",
      "mode",
      "modelValue",
      ...dateOptions,
      "disabled",
      "readonly",
      "invalidRangeLabel",
      "onUpdate:modelValue",
      "onInvalid"
    ],
    slots: ["footer"]
  },
  MDatePicker: {
    props: [...picker, "name"],
    inert: { name: noForm$1 },
    handle: ["focus", "blur"]
  },
  MDateRangePicker: {
    props: [...picker, "startLabel", "endLabel", "startName", "endName"],
    inert: { startName: noForm$1, endName: noForm$1 },
    handle: ["focus", "blur"]
  },
  MTimePicker: {
    props: [
      "id",
      "label",
      "width",
      "grow",
      "shrink",
      "modelValue",
      "draft",
      "min",
      "max",
      "minuteStep",
      "locale",
      "hourCycle",
      "name",
      "disabled",
      "readonly",
      "required",
      "helperText",
      "error",
      "placeholder",
      "chooseLabel",
      "confirmLabel",
      "cancelLabel",
      "clearLabel",
      "hourLabel",
      "minuteLabel",
      "periodLabel",
      "invalidLabel",
      ...editing
    ],
    inert: { name: noForm$1 },
    handle: ["focus", "blur"]
  },
  MScheduler: {
    props: [
      "gestureFor",
      "id",
      "label",
      "modelValue",
      "date",
      "timeZone",
      "days",
      "startHour",
      "endHour",
      "slotMinutes",
      "hourHeight",
      "dayWidth",
      "now",
      "animated",
      "disabled",
      "disambiguation",
      "previousLabel",
      "nextLabel",
      "moveLabel",
      "resizeLabel",
      "earlierLabel",
      "laterLabel",
      "previousDayLabel",
      "nextDayLabel",
      "shorterLabel",
      "longerLabel",
      "emptyLabel",
      "onUpdate:modelValue",
      "onUpdate:date",
      "onChange",
      "onError",
      "onSelect"
    ],
    inert: { gestureFor: "The desktop host does not expose a Jolt recognizer for this control." }
  }
});
const feedbackContracts = Object.freeze({
  MBadge: {
    props: [
      "id",
      "accessibilityLabel",
      "accessibilityHidden",
      "text",
      "size",
      "tone",
      "visible",
      "appear",
      "pulse"
    ]
  },
  MChip: {
    props: [
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
      "label",
      "icon",
      "tone",
      "selectable",
      "modelValue",
      "removable",
      "removeLabel",
      "disabled",
      "onUpdate:modelValue",
      "onRemove"
    ]
  },
  MProgress: {
    props: [
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
      "value",
      "max",
      "indeterminate",
      "label",
      "indeterminateLabel",
      "size",
      "tone",
      "celebrate"
    ],
    inert: {
      celebrate: "Confetti has no desktop driver; reaching max is shown by the full bar."
    }
  },
  MSkeleton: {
    props: [
      "id",
      "grow",
      "shrink",
      "width",
      "height",
      "radius",
      "animated",
      "effect",
      "loading",
      "index"
    ],
    differs: {
      effect: "shimmer sweeps a highlight across the shape on the Mac; Windows, which does not clip a view to its corners yet (#478), pulses instead."
    },
    slots: ["default"]
  },
  MToast: {
    props: ["controller", "closeLabel", "countdown", "swipeable"],
    differs: {
      controller: "The Mac announces each notification as it arrives; Windows does not announce yet (#478)."
    }
  },
  MTooltip: {
    props: ["id", "text", "triggerLabel", "icon", "variant", "disabled", "delay", "placement"]
  },
  MNotificationCenter: {
    props: [
      "id",
      "label",
      "modelValue",
      "disabled",
      "animated",
      "filter",
      "allLabel",
      "unreadLabel",
      "readLabel",
      "unreadActionLabel",
      "readAllLabel",
      "dismissLabel",
      "emptyLabel",
      "ungroupedLabel",
      "onUpdate:modelValue",
      "onUpdate:filter",
      "onAction"
    ],
    inert: {
      animated: "The desktop notification list places its entries directly at their new positions."
    }
  }
});
const layout = ["grow", "shrink", "width"];
const noAnimation = "The desktop draws the change at once; it has no driver for this motion yet (#472).";
const fieldsContracts = Object.freeze({
  MSelect: {
    props: [
      "id",
      "accessibilityHidden",
      ...layout,
      "modelValue",
      "options",
      "label",
      "helperText",
      "disabled",
      "placeholder",
      "error",
      "closeLabel",
      "emptyText",
      "onUpdate:modelValue"
    ],
    inert: {
      closeLabel: "The list closes with Escape or a click outside it; it has no close button."
    }
  },
  MMultiSelect: {
    props: [
      "id",
      "accessibilityHidden",
      ...layout,
      "label",
      "disabled",
      "readonly",
      "helperText",
      "error",
      "modelValue",
      "options",
      "maxSelected",
      "placeholder",
      "searchLabel",
      "closeLabel",
      "emptyLabel",
      "removeLabel",
      "onUpdate:modelValue"
    ]
  },
  MCombobox: {
    props: [
      "id",
      "accessibilityLabel",
      "accessibilityHidden",
      ...layout,
      "modelValue",
      "query",
      "selectedOption",
      "search",
      "initialResults",
      "debounce",
      "minQueryLength",
      "maxResults",
      "label",
      "placeholder",
      "helperText",
      "error",
      "disabled",
      "clearable",
      "clearLabel",
      "closeLabel",
      "loadingText",
      "emptyText",
      "searchErrorText",
      "retryLabel",
      "idleText",
      "limitedText",
      "onUpdate:modelValue",
      "onUpdate:query",
      "onSelect",
      "onFocus",
      "onBlur"
    ],
    inert: {
      closeLabel: "The results close with Escape or when the field loses the keyboard."
    },
    handle: ["focus", "blur"]
  },
  MTreeSelect: {
    props: [
      "id",
      "label",
      "nodes",
      "modelValue",
      "expanded",
      "multiple",
      "disabled",
      "animated",
      "placeholder",
      "searchLabel",
      "clearLabel",
      "emptyLabel",
      "expandLabel",
      "collapseLabel",
      "onUpdate:modelValue",
      "onUpdate:expanded"
    ]
  },
  MTagInput: {
    props: [
      "id",
      "label",
      "placeholder",
      "disabled",
      "modelValue",
      "addLabel",
      "removeLabel",
      "maxTags",
      "onUpdate:modelValue"
    ],
    handle: ["focus", "blur"]
  },
  MSearchBar: {
    props: [
      "id",
      "label",
      "placeholder",
      "disabled",
      "modelValue",
      "clearLabel",
      "cancelLabel",
      "showCancel",
      "searching",
      "onUpdate:modelValue",
      "onSubmit",
      "onClear",
      "onCancel"
    ],
    handle: ["focus", "blur"]
  },
  MColorPicker: {
    props: [
      "id",
      "label",
      "modelValue",
      "disabled",
      "readonly",
      "alpha",
      "animated",
      "palette",
      "colorLabel",
      "hueLabel",
      "saturationLabel",
      "brightnessLabel",
      "alphaLabel",
      "paletteLabel",
      "invalidLabel",
      "onUpdate:modelValue"
    ],
    inert: { animated: noAnimation }
  },
  MFilePicker: {
    props: [
      "selection",
      "label",
      "disabled",
      "chooseLabel",
      "dropLabel",
      "dropActiveLabel",
      "hint",
      "uploadLabel",
      "cancelLabel",
      "retryLabel",
      "removeLabel",
      "emptyLabel",
      "pendingLabel",
      "statusLabels",
      "errorLabels",
      "formatSize",
      "celebrate"
    ],
    inert: { celebrate: "Confetti has no desktop driver yet (#472)." },
    handle: ["focus", "blur"]
  },
  MComposer: {
    props: [
      "id",
      "label",
      "modelValue",
      "placeholder",
      "disabled",
      "readonly",
      "loading",
      "maxLength",
      "rows",
      "error",
      "attachments",
      "attachable",
      "attachLabel",
      "removeLabel",
      "sendLabel",
      "sendingLabel",
      "followKeyboard",
      "keyboardOffset",
      "shortcut",
      "counter",
      "counterLabel",
      "onUpdate:modelValue",
      "onUpdate:attachments",
      "onSubmit",
      "onAttach",
      "onFocus",
      "onBlur"
    ],
    inert: {
      followKeyboard: "A desktop has no software keyboard to follow.",
      keyboardOffset: "A desktop has no software keyboard to follow."
    },
    differs: { shortcut: "Command-Return sends on the Mac and Control-Enter on Windows." },
    slots: ["default"],
    handle: ["focus", "blur"]
  },
  MTransferList: {
    props: [
      "id",
      "label",
      "options",
      "modelValue",
      "disabled",
      "animated",
      "availableLabel",
      "selectedLabel",
      "searchLabel",
      "addLabel",
      "removeLabel",
      "emptyLabel",
      "onUpdate:modelValue"
    ]
  }
});
const gesture = "Gesture relations coordinate touch recognizers; a desktop drag has one pointer.";
const mirrored = "Right-to-left order is not mirrored on desktop yet; the list reads left to right.";
const listsContracts = Object.freeze({
  MListItem: {
    props: [
      "id",
      "accessibilityLabel",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
      "title",
      "description",
      "interactive",
      "disabled",
      "onClick"
    ],
    slots: ["leading", "trailing"]
  },
  MAccordion: {
    props: [
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
      "items",
      "modelValue",
      "multiple",
      "disabled",
      "label",
      "expandedLabel",
      "collapsedLabel",
      "onUpdate:modelValue"
    ],
    slots: ["default"]
  },
  MTimeline: {
    props: ["id", "label", "items", "emptyLabel", "statusLabels"],
    slots: ["default"]
  },
  MDataTable: {
    props: [
      "id",
      "label",
      "virtual",
      "items",
      "itemKey",
      "columns",
      "sort",
      "selected",
      "selectable",
      "disabled",
      "loading",
      "rowDisabled",
      "rowLabel",
      "selectLabel",
      "selectAllLabel",
      "emptyLabel",
      "loadingLabel",
      "selectionLabel",
      "commitCell",
      "editLabel",
      "saveLabel",
      "cancelLabel",
      "retryLabel",
      "savingLabel",
      "savedLabel",
      "failedLabel",
      "changedLabel",
      "onUpdate:sort",
      "onUpdate:selected"
    ],
    differs: {
      commitCell: "The editor is a native field: an NSTextField on the Mac, a TextBox on Windows. Tab, Shift-Tab, Escape and Command/Control-Return reach the table before the field; keys an input method is composing with stay with it on the Mac.",
      editLabel: "The edit hint is the tooltip of the cell button."
    },
    inert: {
      virtual: "Only the Web renderer windows this collection. Desktop keeps every item mounted."
    },
    slots: ["cell", "actions", "footer", "empty"]
  },
  MTreeView: {
    props: [
      "id",
      "label",
      "nodes",
      "modelValue",
      "expanded",
      "loadingKeys",
      "disabled",
      "emptyLabel",
      "loadingLabel",
      "expandedLabel",
      "collapsedLabel",
      "onUpdate:modelValue",
      "onUpdate:expanded",
      "onLoad"
    ]
  },
  MKanban: {
    props: [
      "id",
      "label",
      "virtual",
      "columns",
      "modelValue",
      "query",
      "disabled",
      "animated",
      "draggable",
      "moveLabel",
      "upLabel",
      "downLabel",
      "emptyLabel",
      "fullLabel",
      "onUpdate:modelValue",
      "onMove"
    ],
    inert: {
      virtual: "Only the Web renderer windows this collection. Desktop keeps every item mounted."
    },
    slots: ["card"]
  },
  MSortableList: {
    props: [
      "id",
      "label",
      "modelValue",
      "itemKey",
      "itemLabel",
      "height",
      "orientation",
      "gridColumns",
      "direction",
      "disabled",
      "handleLabel",
      "moveUpLabel",
      "moveDownLabel",
      "emptyLabel",
      "gesture",
      "onUpdate:modelValue",
      "onReorder"
    ],
    inert: { direction: mirrored, gesture },
    slots: ["default", "empty"]
  },
  MSwipeActions: {
    props: [
      "label",
      "gesture",
      "modelValue",
      "start",
      "end",
      "disabled",
      "actionWidth",
      "direction",
      "actionsLabel",
      "closeLabel",
      "onUpdate:modelValue",
      "onAction"
    ],
    inert: { gesture },
    slots: ["default"]
  },
  MSwipeDeck: {
    props: [
      "id",
      "label",
      "items",
      "modelValue",
      "disabled",
      "animated",
      "height",
      "threshold",
      "acceptLabel",
      "rejectLabel",
      "undoLabel",
      "canUndo",
      "emptyLabel",
      "onUpdate:modelValue",
      "onDecide",
      "onUndo"
    ],
    slots: ["item"]
  }
});
const noFlight = "Shared navigation flights have no desktop driver yet (#472).";
const webHint = "A Web hint for choosing and fetching a picture; the hosts load src off the drawing thread.";
const mediaContracts = Object.freeze({
  MImage: {
    props: [
      "id",
      "accessibilityLabel",
      "accessibilityHidden",
      "grow",
      "shrink",
      "padding",
      "paddingX",
      "paddingY",
      "radius",
      "width",
      "height",
      "backgroundColor",
      "motionSurface",
      "src",
      "alt",
      "aspectRatio",
      "fit",
      "loadingLabel",
      "errorLabel",
      "reveal",
      "zoom",
      "gesture",
      "sharedTag",
      "returnEntry",
      "srcset",
      "sizes",
      "loading",
      "decoding",
      "fetchpriority",
      "onLoad",
      "onError",
      "onUpdate:src"
    ],
    inert: {
      sharedTag: noFlight,
      returnEntry: noFlight,
      srcset: webHint,
      sizes: webHint,
      loading: webHint,
      decoding: webHint,
      fetchpriority: webHint,
      zoom: "Pinch and double-tap zoom have no desktop gesture: the photo stays fitted. MImageViewer zooms.",
      gesture: "The photo has no zoom recognizers on desktop to relate.",
      "onUpdate:src": "Image effects that commit a new source have no desktop driver; it never fires."
    }
  },
  MAvatar: {
    props: ["id", "accessibilityLabel", "accessibilityHidden", "src", "name", "size", "shape"]
  },
  MAvatarGroup: { props: ["id", "members", "maxVisible", "size"] },
  MImageViewer: {
    props: [
      "label",
      "images",
      "modelValue",
      "open",
      "maxZoom",
      "disabled",
      "closeLabel",
      "previousLabel",
      "nextLabel",
      "zoomInLabel",
      "zoomOutLabel",
      "resetLabel",
      "errorLabel",
      "onUpdate:modelValue",
      "onUpdate:open",
      "onClose",
      "onError"
    ]
  },
  MImageCompare: {
    props: [
      "gesture",
      "label",
      "before",
      "after",
      "beforeLabel",
      "afterLabel",
      "modelValue",
      "step",
      "aspectRatio",
      "orientation",
      "disabled",
      "hint",
      "onUpdate:modelValue"
    ],
    inert: { gesture: "The desktop host does not expose a Jolt recognizer for this control." }
  },
  MImageCropper: {
    props: [
      "gesture",
      "id",
      "label",
      "src",
      "modelValue",
      "aspectRatio",
      "animated",
      "disabled",
      "output",
      "zoomLabel",
      "rotateLabel",
      "resetLabel",
      "exportLabel",
      "loadingLabel",
      "moveLabel",
      "leftLabel",
      "rightLabel",
      "upLabel",
      "downLabel",
      "onUpdate:modelValue",
      "onExport",
      "onLoad",
      "onError"
    ],
    inert: {
      gesture: "The desktop host does not expose a Jolt recognizer for this control.",
      output: "The hosts draw pictures and do not encode them: there is no export button, and export() reports an error with stage export. The crop rectangle in modelValue is the result.",
      exportLabel: "There is no export button on desktop.",
      onExport: "No picture is exported on desktop, so it never fires.",
      rotateLabel: "The hosts do not rotate a picture yet: there is no rotate button, and a crop with a rotation is reported through error."
    },
    differs: {
      modelValue: "The Mac measures a picture in points: one whose file declares a resolution other than 72 dpi is cropped in points, not pixels."
    },
    handle: ["export"]
  },
  MCarousel: {
    props: [
      "id",
      "label",
      "items",
      "itemKey",
      "modelValue",
      "disabled",
      "loop",
      "previousLabel",
      "nextLabel",
      "slideLabel",
      "emptyLabel",
      "gesture",
      "onUpdate:modelValue"
    ],
    inert: { gesture: "The swipe between slides has no recognizer on desktop to relate." },
    slots: ["default", "empty"]
  }
});
const unclipped = "Windows does not clip a view yet (#478): what moves can be drawn past its edges.";
const motionContracts = Object.freeze({
  MAnimatedText: {
    props: [
      "id",
      "text",
      "variant",
      "tone",
      "by",
      "duration",
      "stagger",
      "distance",
      "animated",
      "appear",
      "replayKey",
      "delay",
      "settle",
      "gradient"
    ],
    inert: {
      gradient: "The hosts have no fill clipped to glyphs; the text keeps its tone."
    },
    handle: ["replay"]
  },
  MNumberFlow: {
    props: [
      "id",
      "value",
      "locale",
      "format",
      "formatValue",
      "label",
      "variant",
      "tone",
      "duration",
      "animated",
      "announce",
      "direction",
      "bounce",
      "trend"
    ],
    differs: {
      announce: "Windows makes no announcement yet (#478); the name of the number still changes."
    }
  },
  MMarquee: {
    props: [
      "id",
      "label",
      "items",
      "autoplay",
      "paused",
      "speed",
      "direction",
      "itemWidth",
      "gap",
      "playLabel",
      "pauseLabel",
      "fade",
      "onUpdate:paused"
    ],
    inert: { fade: "The edges stay hard on desktop, as on NativeScript." },
    differs: { autoplay: unclipped }
  },
  MConfetti: {
    props: ["id", "colors", "trigger", "count", "disabled", "onBurst", "onSkipped"],
    slots: ["default"],
    handle: ["burst", "stop"]
  },
  MParticleField: {
    props: [
      "id",
      "colors",
      "height",
      "radius",
      "active",
      "density",
      "speed",
      "lifetime",
      "duration",
      "size",
      "shape",
      "backgroundColor"
    ],
    differs: { speed: unclipped },
    slots: ["default"]
  },
  MGradientBackground: {
    props: ["id", "colors", "height", "radius", "angle", "animated", "active", "duration"],
    slots: ["default"]
  }
});
const navigationContracts = Object.freeze({
  MAppBar: {
    props: [
      "material",
      "id",
      "title",
      "subtitle",
      "back",
      "backLabel",
      "navigateBack",
      "condensed",
      "motionScroll",
      "condenseDistance",
      "onBack",
      "onError"
    ],
    inert: { material: "Desktop uses the solid theme surface." },
    slots: ["leading", "actions"]
  },
  MTabBar: {
    props: [
      "material",
      "id",
      "label",
      "modelValue",
      "items",
      "disabled",
      "currentLabel",
      "safeArea",
      "onError"
    ],
    inert: {
      material: "Desktop uses the solid theme surface.",
      safeArea: "A window has no viewport inset of its own; MScreen keeps the host insets."
    }
  },
  MTabs: {
    inert: { swipe: "Use tab buttons and keyboard navigation on desktop." },
    props: [
      "swipe",
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
      "keepAlive",
      "modelValue",
      "tabs",
      "label",
      "disabled",
      "onUpdate:modelValue"
    ],
    slots: ["default"]
  },
  MNavigationRail: {
    props: [
      "id",
      "label",
      "groups",
      "modelValue",
      "collapsed",
      "disabled",
      "collapsible",
      "collapseLabel",
      "expandLabel",
      "currentLabel",
      "onUpdate:collapsed",
      "onError"
    ],
    slots: ["header", "footer"]
  },
  MBreadcrumb: { props: ["id", "label", "items", "maxItems", "expandLabel", "onError"] },
  MPagination: {
    props: [
      "modelValue",
      "total",
      "pageSize",
      "siblingCount",
      "label",
      "previousLabel",
      "nextLabel",
      "pageLabel",
      "currentLabel",
      "statusText",
      "emptyLabel",
      "invalidPageLabel",
      "loading",
      "disabled",
      "onUpdate:modelValue"
    ]
  },
  MSteps: {
    props: [
      "steps",
      "modelValue",
      "label",
      "disabled",
      "loading",
      "currentLabel",
      "completeLabel",
      "errorLabel",
      "onUpdate:modelValue"
    ]
  }
});
const mobileStops = "Desktop sheets use one height and have no snap handle.";
const returnFocus = "Web only in the published contract. On desktop the keyboard returns to the control that opened the panel.";
const popover = [
  "id",
  "open",
  "label",
  "triggerLabel",
  "icon",
  "variant",
  "disabled",
  "placement",
  "width",
  "padding",
  "role"
];
const overlaysContracts = Object.freeze({
  MSheet: {
    props: [
      "id",
      "accessibilityLabel",
      "open",
      "title",
      "dismissible",
      "fullscreen",
      "onUpdate:snap",
      "collapseLabel",
      "expandLabel",
      "formatSnap",
      "snap",
      "snapPoints",
      "closeLabel",
      "padding",
      "gap",
      "align",
      "gesture",
      "returnFocus",
      "onUpdate:open",
      "onClose",
      "onOpened"
    ],
    inert: {
      gesture: "A desktop sheet has no drag gesture to hand to the slot.",
      snapPoints: mobileStops,
      snap: mobileStops,
      formatSnap: mobileStops,
      expandLabel: mobileStops,
      collapseLabel: mobileStops,
      "onUpdate:snap": mobileStops,
      returnFocus
    },
    slots: ["default"]
  },
  MDialog: {
    props: [
      "id",
      "open",
      "title",
      "description",
      "confirmLabel",
      "cancelLabel",
      "loadingLabel",
      "tone",
      "loading",
      "dismissible",
      "interactive",
      "onUpdate:open",
      "onConfirm",
      "onClose"
    ],
    inert: {
      interactive: "Dragging the title down is a touch gesture; Escape and Cancel close the dialog."
    }
  },
  MPopover: {
    props: [...popover, "onUpdate:open", "onClose", "onOpened"],
    slots: ["default", "anchor"]
  },
  MMenu: {
    props: [...popover, "items", "onUpdate:open", "onSelect", "onClose"],
    inert: {
      role: "A menu always has the keyboard of a menu, as on the other renderers.",
      padding: "The rows of a menu bring their own padding, as on the other renderers."
    }
  },
  MCommandPalette: {
    props: [
      "id",
      "label",
      "open",
      "items",
      "query",
      "disabled",
      "loading",
      "shortcut",
      "searchLabel",
      "placeholder",
      "emptyLabel",
      "loadingLabel",
      "closeLabel",
      "returnFocus",
      "onUpdate:open",
      "onUpdate:query",
      "onSelect"
    ],
    inert: { returnFocus },
    differs: { shortcut: "Command-K on the Mac and Control-K on Windows." }
  },
  MTour: {
    props: [
      "id",
      "label",
      "steps",
      "modelValue",
      "animated",
      "spotlight",
      "nextLabel",
      "backLabel",
      "skipLabel",
      "finishLabel",
      "onUpdate:modelValue",
      "onFinish",
      "onMissing"
    ],
    slots: ["default"]
  },
  MTourTarget: { props: ["name"], slots: ["default"] },
  MSpeedDial: {
    props: [
      "material",
      "id",
      "label",
      "open",
      "disabled",
      "actions",
      "icon",
      "closeLabel",
      "direction",
      "onUpdate:open",
      "onSelect",
      "onClose"
    ],
    inert: { material: "Desktop uses the solid theme surface." }
  }
});
const regionNote = "Layout changes, entering and leaving children, viewport entrances, sequences, timelines and named states move on both hosts. Pointer input follows hover on both hosts. Physics, scroll headers, retained reorder, shared layout and seekable scenes rest at their final pose.";
const rows = ["itemKeys", "sourceKey", "id", "height"];
const structureContracts = Object.freeze({
  MStack: {
    props: [
      "id",
      "accessibilityLabel",
      "accessibilityHidden",
      "grow",
      "shrink",
      "padding",
      "paddingX",
      "paddingY",
      "radius",
      "width",
      "height",
      "backgroundColor",
      "gap",
      "justify",
      "align",
      "wrap",
      "motionRegion",
      "direction",
      "responsive"
    ],
    differs: { motionRegion: regionNote },
    slots: ["default"]
  },
  MSeparator: { props: ["id", "orientation", "length", "spacing", "inset"] },
  MPlatform: { props: ["only"], slots: ["default", "fallback"] },
  MMasonry: {
    props: ["id", "label", "items", "minColumnWidth", "columns", "gap", "animated", "emptyLabel"],
    slots: ["item"]
  },
  MResizablePanels: {
    props: [
      "gesture",
      "id",
      "label",
      "modelValue",
      "min",
      "max",
      "step",
      "snap",
      "orientation",
      "direction",
      "height",
      "collapsible",
      "disabled",
      "primaryLabel",
      "secondaryLabel",
      "collapseLabel",
      "expandLabel",
      "onUpdate:modelValue",
      "onResize"
    ],
    differs: {
      orientation: "The Mac shows a resize cursor over the divider; Windows keeps the arrow."
    },
    slots: ["primary", "secondary"],
    inert: { gesture: "The desktop host does not expose a Jolt recognizer for this control." }
  },
  MListDetail: {
    props: [
      "id",
      "label",
      "selected",
      "layout",
      "initialLayout",
      "breakpoint",
      "listWidth",
      "height",
      "grow",
      "direction",
      "animated",
      "listLabel",
      "detailLabel",
      "backLabel",
      "onUpdate:selected",
      "onLayout"
    ],
    slots: ["list", "detail", "empty"]
  },
  MVirtualList: {
    props: [
      "id",
      "label",
      "items",
      "itemKey",
      "rowHeight",
      "estimatedRowHeight",
      "height",
      "overscan",
      "initialIndex",
      "animated",
      "emptyLabel",
      "motionScroll"
    ],
    inert: {
      animated: "The virtual list places recycled rows directly at their measured offsets."
    },
    slots: ["default", "empty"],
    handle: ["scrollToIndex", "scrollToKey", "realizeKey"]
  },
  MCollapsibleHeader: {
    props: [
      ...rows,
      "title",
      "subtitle",
      "image",
      "expandedHeight",
      "collapsedHeight",
      "sectionHeight",
      "parallax",
      "backLabel",
      "back",
      "topLabel",
      "onBack"
    ],
    slots: ["default", "item", "artwork", "leading", "actions", "section"],
    handle: ["preserveAnchor", "scrollToTop"]
  },
  MRefreshControl: {
    props: [
      ...rows,
      "label",
      "refresh",
      "disabled",
      "threshold",
      "refreshLabel",
      "refreshingLabel",
      "successLabel",
      "errorLabel",
      "retryLabel",
      "cancelLabel",
      "onStateChange",
      "onError"
    ],
    inert: {
      threshold: "A desktop has no pull gesture: the content is refreshed from a button or a key."
    },
    differs: {
      refresh: "The key is Command-R on the Mac and Control-R on Windows; Windows does not announce the state (#478)."
    },
    slots: ["default", "item"],
    handle: ["preserveAnchor", "refresh", "cancel"]
  }
});
const commonAttributes = Object.freeze([
  "id",
  "testId",
  "role",
  "accessibilityLabel",
  "accessibilityHidden",
  "class"
]);
const view = ["id", "accessibilityLabel", "accessibilityHidden"];
const flex = ["grow", "shrink"];
const box = [
  ...view,
  ...flex,
  "padding",
  "paddingX",
  "paddingY",
  "radius",
  "width",
  "height",
  "backgroundColor"
];
const stack = [...box, "gap", "justify", "align", "wrap", "motionRegion"];
const navigation = ["href", "navigate", "target", "rel"];
const noForm = "HTML form participation has no meaning outside the browser.";
const elevation = "Windows draws the border without the shadow.";
const desktopComponents = Object.freeze({
  MScreen: {
    props: [...view, "scroll", "scrollAxis", "dismissKeyboard", "motionRegion", "motionScroll"],
    inert: {
      dismissKeyboard: "A desktop has no software keyboard to put away."
    },
    differs: { motionRegion: regionNote },
    slots: ["default", "overlay"]
  },
  MColumn: { props: stack, differs: { motionRegion: regionNote }, slots: ["default"] },
  MRow: { props: stack, differs: { motionRegion: regionNote }, slots: ["default"] },
  MBox: {
    props: [
      ...box,
      "borderWidth",
      "borderColor",
      "motionSurface",
      "motionRegion",
      "perspective",
      "sharedTag"
    ],
    inert: {
      perspective: "The desktop drivers animate in the plane only.",
      sharedTag: "Shared navigation flights have no desktop driver yet (#472)."
    },
    differs: { motionRegion: regionNote },
    slots: ["default"]
  },
  MGrid: {
    props: [...box, "gap", "columns", "minColumnWidth", "motionRegion"],
    differs: { motionRegion: regionNote },
    slots: ["default"]
  },
  MText: {
    props: [
      ...view,
      ...flex,
      "text",
      "as",
      "variant",
      "tone",
      "weight",
      "align",
      "wrap",
      "motionSurface",
      "maxLines",
      "selectable"
    ],
    slots: ["default"]
  },
  MSpan: { props: ["text", "weight", "tone", "emphasis"], slots: ["default"] },
  MIcon: {
    props: ["id", "name", "size", "tone", "label", "motionSurface", "systemName", "replace"],
    inert: {
      systemName: "SF Symbols are an iOS artwork source; the portable name is drawn.",
      replace: "Symbol replacement is an iOS effect; the glyph changes at once."
    }
  },
  MInput: {
    props: [
      "id",
      "accessibilityHidden",
      ...flex,
      "width",
      "modelValue",
      "label",
      "floatingLabel",
      "placeholder",
      "helperText",
      "error",
      "type",
      "name",
      "autocomplete",
      "required",
      "inputmode",
      "form",
      "disabled",
      "readonly",
      "multiline",
      "rows",
      "maxLength",
      "autocapitalize",
      "autocorrect",
      "returnKey",
      "trailingAction",
      "icon",
      "trailingIcon",
      "onUpdate:modelValue",
      "onSubmit",
      "onFocus",
      "onBlur",
      "onAction",
      "onEscape"
    ],
    inert: {
      floatingLabel: "The label stays above the field.",
      name: noForm,
      form: noForm,
      inputmode: "A hardware keyboard has one layout.",
      autocapitalize: "A hardware keyboard does not capitalize for the user.",
      returnKey: "The Return key has one caption."
    },
    differs: {
      autocomplete: "The Mac maps it to a content type; Windows keeps its own suggestions.",
      autocorrect: "The Mac turns spelling correction on or off; Windows turns spell checking."
    },
    handle: ["focus", "blur"]
  },
  MReveal: {
    props: [...box, "gap", "justify", "align", "wrap", "show"],
    slots: ["default"]
  },
  MButton: {
    props: [
      ...view,
      ...flex,
      ...navigation,
      "text",
      "variant",
      "size",
      "icon",
      "trailingIcon",
      "disabled",
      "loading",
      "loadingText",
      "loadingIndicator",
      "motionSurface",
      "type",
      "name",
      "value",
      "form",
      "reorderHandle",
      "shortcut",
      "onClick",
      "onError"
    ],
    inert: {
      type: noForm,
      name: noForm,
      value: noForm,
      form: noForm,
      target: "A destination outside the app always opens in the system browser.",
      rel: "Link relations belong to the browser."
    },
    refused: { reorderHandle: "Retained reorder has no desktop driver yet (#470)." },
    differs: {
      loadingIndicator: "Every indicator other than none is the system progress ring.",
      shortcut: "mod is Command on the Mac and Control on Windows."
    },
    slots: ["default", "leading", "trailing"]
  },
  MLink: {
    props: [...view, ...flex, ...navigation, "text", "disabled", "inline", "onClick", "onError"],
    inert: {
      target: "A destination outside the app always opens in the system browser.",
      rel: "Link relations belong to the browser."
    },
    slots: ["default"]
  },
  MCard: {
    props: [
      ...box,
      ...navigation,
      "gap",
      "elevation",
      "interactive",
      "disabled",
      "motionSurface",
      "sharedTag",
      "onClick",
      "onError"
    ],
    inert: {
      target: "A destination outside the app always opens in the system browser.",
      rel: "Link relations belong to the browser.",
      sharedTag: "Shared navigation flights have no desktop driver yet (#472)."
    },
    differs: { elevation },
    slots: ["default"]
  },
  MAlert: {
    props: [
      "id",
      "accessibilityHidden",
      ...flex,
      "width",
      "title",
      "description",
      "tone",
      "dismissible",
      "closeLabel",
      "announce",
      "open",
      "onClose",
      "onUpdate:open"
    ],
    slots: ["actions"]
  },
  MEmptyState: {
    props: [
      "id",
      "accessibilityHidden",
      ...flex,
      "width",
      "title",
      "description",
      "icon",
      "tone",
      "compact",
      "titleAs",
      "animated"
    ],
    inert: { animated: "The artwork is still on desktop (#455)." },
    slots: ["illustration", "actions"]
  },
  MThemeProvider: {
    props: [
      "theme",
      "themePair",
      "darkTheme",
      "appearance",
      "onUpdate:theme",
      "onUpdate:themePair",
      "onUpdate:appearance"
    ],
    slots: ["default"]
  },
  ...structureContracts,
  ...mediaContracts,
  ...feedbackContracts,
  ...overlaysContracts,
  ...choicesContracts,
  ...fieldsContracts,
  ...navigationContracts,
  ...listsContracts,
  ...datesContracts,
  ...chartsContracts,
  ...motionContracts
});
const gridItemAttributes = Object.freeze(["columnSpan"]);
const _sfc_main = {
  __name: "DesktopContract",
  __ssrInlineRender: true,
  props: { locale: { type: String, default: "en" } },
  setup(__props) {
    const props = __props;
    const pt = props.locale === "pt";
    const targets = ["macos", "windows"];
    const labels = {
      supported: pt ? "Sim" : "Yes",
      inert: pt ? "Aceita, sem efeito" : "Accepted, no effect",
      refused: pt ? "Recusada" : "Refused",
      unsupported: "—"
    };
    const written = (name) => /^on[A-Z]/.test(name) ? `@${name[2].toLowerCase()}${name.slice(3)}` : name;
    function rows2(component) {
      const names = [...component.props, ...targets.flatMap((target) => component[target] ?? [])];
      return [...new Set(names)].map((name) => {
        var _a, _b, _c;
        const support = (target) => {
          var _a2, _b2, _c2;
          return ((_a2 = component.refused) == null ? void 0 : _a2[name]) ? "refused" : !component.props.includes(name) && !((_b2 = component[target]) == null ? void 0 : _b2.includes(name)) ? "unsupported" : ((_c2 = component.inert) == null ? void 0 : _c2[name]) ? "inert" : "supported";
        };
        return {
          name: written(name),
          macos: support("macos"),
          windows: support("windows"),
          note: ((_a = component.refused) == null ? void 0 : _a[name]) ?? ((_b = component.inert) == null ? void 0 : _b[name]) ?? ((_c = component.differs) == null ? void 0 : _c[name]) ?? ""
        };
      });
    }
    const components = Object.entries(desktopComponents).map(([name, component]) => ({
      name,
      id: name.toLowerCase(),
      slots: component.slots ?? [],
      handle: component.handle ?? [],
      rows: rows2(component)
    }));
    return (_ctx, _push, _parent, _attrs) => {
      _push(`<!--[--><p data-v-a0512a80>${ssrInterpolate(pt ? "Em todos os componentes:" : "On every component:")} <!--[-->`);
      ssrRenderList(unref(commonAttributes), (name, index) => {
        _push(`<!--[--><code data-v-a0512a80>${ssrInterpolate(name)}</code>${ssrInterpolate(index < unref(commonAttributes).length - 1 ? ", " : ". ")}<!--]-->`);
      });
      _push(`<!--]--> ${ssrInterpolate(pt ? "Em um filho de MGrid:" : "On a child of MGrid:")} <!--[-->`);
      ssrRenderList(unref(gridItemAttributes), (name, index) => {
        _push(`<!--[--><code data-v-a0512a80>${ssrInterpolate(name)}</code>${ssrInterpolate(index < unref(gridItemAttributes).length - 1 ? ", " : ".")}<!--]-->`);
      });
      _push(`<!--]--></p><!--[-->`);
      ssrRenderList(unref(components), (component) => {
        _push(`<section class="desktop-contract" data-v-a0512a80><h3${ssrRenderAttr("id", component.id)} tabindex="-1" data-v-a0512a80>${ssrInterpolate(component.name)} <a class="header-anchor"${ssrRenderAttr("href", `#${component.id}`)}${ssrRenderAttr("aria-label", component.name)} data-v-a0512a80>​</a></h3>`);
        if (component.slots.length || component.handle.length) {
          _push(`<p class="desktop-contract-meta" data-v-a0512a80>`);
          if (component.slots.length) {
            _push(`<!--[-->Slots: <!--[-->`);
            ssrRenderList(component.slots, (slot, index) => {
              _push(`<!--[--><code data-v-a0512a80>${ssrInterpolate(slot)}</code>${ssrInterpolate(index < component.slots.length - 1 ? ", " : "")}<!--]-->`);
            });
            _push(`<!--]--><!--]-->`);
          } else {
            _push(`<!---->`);
          }
          if (component.handle.length) {
            _push(`<!--[-->${ssrInterpolate(component.slots.length ? " · " : "")}${ssrInterpolate(pt ? "Métodos" : "Methods")}: <!--[-->`);
            ssrRenderList(component.handle, (method, index) => {
              _push(`<!--[--><code data-v-a0512a80>${ssrInterpolate(method)}()</code>${ssrInterpolate(index < component.handle.length - 1 ? ", " : "")}<!--]-->`);
            });
            _push(`<!--]--><!--]-->`);
          } else {
            _push(`<!---->`);
          }
          _push(`</p>`);
        } else {
          _push(`<!---->`);
        }
        _push(`<table data-v-a0512a80><thead data-v-a0512a80><tr data-v-a0512a80><th data-v-a0512a80>${ssrInterpolate(pt ? "Propriedade" : "Property")}</th><th data-v-a0512a80>Mac</th><th data-v-a0512a80>Windows</th><th data-v-a0512a80>${ssrInterpolate(pt ? "Observação" : "Note")}</th></tr></thead><tbody data-v-a0512a80><!--[-->`);
        ssrRenderList(component.rows, (row) => {
          _push(`<tr data-v-a0512a80><td data-v-a0512a80><code data-v-a0512a80>${ssrInterpolate(row.name)}</code></td><td data-v-a0512a80>${ssrInterpolate(labels[row.macos])}</td><td data-v-a0512a80>${ssrInterpolate(labels[row.windows])}</td><td data-v-a0512a80>${ssrInterpolate(row.note)}</td></tr>`);
        });
        _push(`<!--]--></tbody></table></section>`);
      });
      _push(`<!--]--><!--]-->`);
    };
  }
};
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add(".vitepress/theme/DesktopContract.vue");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
const DesktopContract = /* @__PURE__ */ _export_sfc(_sfc_main, [["__scopeId", "data-v-a0512a80"]]);
export {
  DesktopContract as default
};
