// Generated from @getcortexlabs/mavis-desktop by scripts/sync-creator-desktop.mjs.
// Do not edit: change packages/desktop/src/contract.ts and run the script.
export const commonAttributes = [
  "id",
  "testId",
  "role",
  "accessibilityLabel",
  "accessibilityHidden",
  "class"
]
export const gridItemAttributes = [
  "columnSpan"
]
export const desktopComponents = {
  "MScreen": {
    "props": [
      "id",
      "accessibilityLabel",
      "accessibilityHidden",
      "scroll",
      "scrollAxis",
      "dismissKeyboard",
      "motionRegion",
      "motionScroll"
    ],
    "inert": {
      "dismissKeyboard": "A desktop has no software keyboard to put away."
    },
    "differs": {
      "motionRegion": "Layout changes, entering and leaving children, viewport entrances, sequences, timelines and named states move on both hosts. Pointer input follows hover on both hosts. Physics, scroll headers, retained reorder, shared layout and seekable scenes rest at their final pose."
    },
    "slots": [
      "default",
      "overlay"
    ]
  },
  "MColumn": {
    "props": [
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
      "motionRegion"
    ],
    "differs": {
      "motionRegion": "Layout changes, entering and leaving children, viewport entrances, sequences, timelines and named states move on both hosts. Pointer input follows hover on both hosts. Physics, scroll headers, retained reorder, shared layout and seekable scenes rest at their final pose."
    },
    "slots": [
      "default"
    ]
  },
  "MRow": {
    "props": [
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
      "motionRegion"
    ],
    "differs": {
      "motionRegion": "Layout changes, entering and leaving children, viewport entrances, sequences, timelines and named states move on both hosts. Pointer input follows hover on both hosts. Physics, scroll headers, retained reorder, shared layout and seekable scenes rest at their final pose."
    },
    "slots": [
      "default"
    ]
  },
  "MBox": {
    "props": [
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
      "borderWidth",
      "borderColor",
      "motionSurface",
      "motionRegion",
      "perspective",
      "sharedTag"
    ],
    "inert": {
      "perspective": "The desktop drivers animate in the plane only.",
      "sharedTag": "Shared navigation flights have no desktop driver yet (#472)."
    },
    "differs": {
      "motionRegion": "Layout changes, entering and leaving children, viewport entrances, sequences, timelines and named states move on both hosts. Pointer input follows hover on both hosts. Physics, scroll headers, retained reorder, shared layout and seekable scenes rest at their final pose."
    },
    "slots": [
      "default"
    ]
  },
  "MGrid": {
    "props": [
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
      "columns",
      "minColumnWidth",
      "motionRegion"
    ],
    "differs": {
      "motionRegion": "Layout changes, entering and leaving children, viewport entrances, sequences, timelines and named states move on both hosts. Pointer input follows hover on both hosts. Physics, scroll headers, retained reorder, shared layout and seekable scenes rest at their final pose."
    },
    "slots": [
      "default"
    ]
  },
  "MText": {
    "props": [
      "id",
      "accessibilityLabel",
      "accessibilityHidden",
      "grow",
      "shrink",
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
    "slots": [
      "default"
    ]
  },
  "MSpan": {
    "props": [
      "text",
      "weight",
      "tone",
      "emphasis"
    ],
    "slots": [
      "default"
    ]
  },
  "MIcon": {
    "props": [
      "id",
      "name",
      "size",
      "tone",
      "label",
      "motionSurface",
      "systemName",
      "replace"
    ],
    "inert": {
      "systemName": "SF Symbols are an iOS artwork source; the portable name is drawn.",
      "replace": "Symbol replacement is an iOS effect; the glyph changes at once."
    }
  },
  "MInput": {
    "props": [
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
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
    "inert": {
      "floatingLabel": "The label stays above the field.",
      "name": "HTML form participation has no meaning outside the browser.",
      "form": "HTML form participation has no meaning outside the browser.",
      "inputmode": "A hardware keyboard has one layout.",
      "autocapitalize": "A hardware keyboard does not capitalize for the user.",
      "returnKey": "The Return key has one caption."
    },
    "differs": {
      "autocomplete": "The Mac maps it to a content type; Windows keeps its own suggestions.",
      "autocorrect": "The Mac turns spelling correction on or off; Windows turns spell checking."
    },
    "handle": [
      "focus",
      "blur"
    ]
  },
  "MReveal": {
    "props": [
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
      "show"
    ],
    "slots": [
      "default"
    ]
  },
  "MButton": {
    "props": [
      "id",
      "accessibilityLabel",
      "accessibilityHidden",
      "grow",
      "shrink",
      "href",
      "navigate",
      "target",
      "rel",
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
    "inert": {
      "type": "HTML form participation has no meaning outside the browser.",
      "name": "HTML form participation has no meaning outside the browser.",
      "value": "HTML form participation has no meaning outside the browser.",
      "form": "HTML form participation has no meaning outside the browser.",
      "target": "A destination outside the app always opens in the system browser.",
      "rel": "Link relations belong to the browser."
    },
    "refused": {
      "reorderHandle": "Retained reorder has no desktop driver yet (#470)."
    },
    "differs": {
      "loadingIndicator": "Every indicator other than none is the system progress ring.",
      "shortcut": "mod is Command on the Mac and Control on Windows."
    },
    "slots": [
      "default",
      "leading",
      "trailing"
    ]
  },
  "MLink": {
    "props": [
      "id",
      "accessibilityLabel",
      "accessibilityHidden",
      "grow",
      "shrink",
      "href",
      "navigate",
      "target",
      "rel",
      "text",
      "disabled",
      "inline",
      "onClick",
      "onError"
    ],
    "inert": {
      "target": "A destination outside the app always opens in the system browser.",
      "rel": "Link relations belong to the browser."
    },
    "slots": [
      "default"
    ]
  },
  "MCard": {
    "props": [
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
      "href",
      "navigate",
      "target",
      "rel",
      "gap",
      "elevation",
      "interactive",
      "disabled",
      "motionSurface",
      "sharedTag",
      "onClick",
      "onError"
    ],
    "inert": {
      "target": "A destination outside the app always opens in the system browser.",
      "rel": "Link relations belong to the browser.",
      "sharedTag": "Shared navigation flights have no desktop driver yet (#472)."
    },
    "differs": {
      "elevation": "Windows draws the border without the shadow."
    },
    "slots": [
      "default"
    ]
  },
  "MAlert": {
    "props": [
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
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
    "slots": [
      "actions"
    ]
  },
  "MEmptyState": {
    "props": [
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
      "title",
      "description",
      "icon",
      "tone",
      "compact",
      "titleAs",
      "animated"
    ],
    "inert": {
      "animated": "The artwork is still on desktop (#455)."
    },
    "slots": [
      "illustration",
      "actions"
    ]
  },
  "MThemeProvider": {
    "props": [
      "theme",
      "themePair",
      "darkTheme",
      "appearance",
      "onUpdate:theme",
      "onUpdate:themePair",
      "onUpdate:appearance"
    ],
    "slots": [
      "default"
    ]
  },
  "MStack": {
    "props": [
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
    "differs": {
      "motionRegion": "Layout changes, entering and leaving children, viewport entrances, sequences, timelines and named states move on both hosts. Pointer input follows hover on both hosts. Physics, scroll headers, retained reorder, shared layout and seekable scenes rest at their final pose."
    },
    "slots": [
      "default"
    ]
  },
  "MSeparator": {
    "props": [
      "id",
      "orientation",
      "length",
      "spacing",
      "inset"
    ]
  },
  "MPlatform": {
    "props": [
      "only"
    ],
    "slots": [
      "default",
      "fallback"
    ]
  },
  "MMasonry": {
    "props": [
      "id",
      "label",
      "items",
      "minColumnWidth",
      "columns",
      "gap",
      "animated",
      "emptyLabel"
    ],
    "slots": [
      "item"
    ]
  },
  "MResizablePanels": {
    "props": [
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
    "differs": {
      "orientation": "The Mac shows a resize cursor over the divider; Windows keeps the arrow."
    },
    "slots": [
      "primary",
      "secondary"
    ]
  },
  "MListDetail": {
    "props": [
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
    "slots": [
      "list",
      "detail",
      "empty"
    ]
  },
  "MVirtualList": {
    "props": [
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
    "inert": {
      "animated": "The virtual list places recycled rows directly at their measured offsets."
    },
    "slots": [
      "default",
      "empty"
    ],
    "handle": [
      "scrollToIndex",
      "scrollToKey",
      "realizeKey"
    ]
  },
  "MCollapsibleHeader": {
    "props": [
      "itemKeys",
      "sourceKey",
      "id",
      "height",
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
    "slots": [
      "default",
      "item",
      "artwork",
      "leading",
      "actions",
      "section"
    ],
    "handle": [
      "preserveAnchor",
      "scrollToTop"
    ]
  },
  "MRefreshControl": {
    "props": [
      "itemKeys",
      "sourceKey",
      "id",
      "height",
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
    "inert": {
      "threshold": "A desktop has no pull gesture: the content is refreshed from a button or a key."
    },
    "differs": {
      "refresh": "The key is Command-R on the Mac and Control-R on Windows; Windows does not announce the state (#478)."
    },
    "slots": [
      "default",
      "item"
    ],
    "handle": [
      "preserveAnchor",
      "refresh",
      "cancel"
    ]
  },
  "MImage": {
    "props": [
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
    "inert": {
      "sharedTag": "Shared navigation flights have no desktop driver yet (#472).",
      "returnEntry": "Shared navigation flights have no desktop driver yet (#472).",
      "srcset": "A Web hint for choosing and fetching a picture; the hosts load src off the drawing thread.",
      "sizes": "A Web hint for choosing and fetching a picture; the hosts load src off the drawing thread.",
      "loading": "A Web hint for choosing and fetching a picture; the hosts load src off the drawing thread.",
      "decoding": "A Web hint for choosing and fetching a picture; the hosts load src off the drawing thread.",
      "fetchpriority": "A Web hint for choosing and fetching a picture; the hosts load src off the drawing thread.",
      "zoom": "Pinch and double-tap zoom have no desktop gesture: the photo stays fitted. MImageViewer zooms.",
      "gesture": "The photo has no zoom recognizers on desktop to relate.",
      "onUpdate:src": "Image effects that commit a new source have no desktop driver; it never fires."
    }
  },
  "MAvatar": {
    "props": [
      "id",
      "accessibilityLabel",
      "accessibilityHidden",
      "src",
      "name",
      "size",
      "shape"
    ]
  },
  "MAvatarGroup": {
    "props": [
      "id",
      "members",
      "maxVisible",
      "size"
    ]
  },
  "MImageViewer": {
    "props": [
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
  "MImageCompare": {
    "props": [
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
    ]
  },
  "MImageCropper": {
    "props": [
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
    "inert": {
      "output": "The hosts draw pictures and do not encode them: there is no export button, and export() reports an error with stage export. The crop rectangle in modelValue is the result.",
      "exportLabel": "There is no export button on desktop.",
      "onExport": "No picture is exported on desktop, so it never fires.",
      "rotateLabel": "The hosts do not rotate a picture yet: there is no rotate button, and a crop with a rotation is reported through error."
    },
    "differs": {
      "modelValue": "The Mac measures a picture in points: one whose file declares a resolution other than 72 dpi is cropped in points, not pixels."
    },
    "handle": [
      "export"
    ]
  },
  "MCarousel": {
    "props": [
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
    "inert": {
      "gesture": "The swipe between slides has no recognizer on desktop to relate."
    },
    "slots": [
      "default",
      "empty"
    ]
  },
  "MBadge": {
    "props": [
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
  "MChip": {
    "props": [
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
  "MProgress": {
    "props": [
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
    "inert": {
      "celebrate": "Confetti has no desktop driver; reaching max is shown by the full bar."
    }
  },
  "MSkeleton": {
    "props": [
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
    "differs": {
      "effect": "shimmer sweeps a highlight across the shape on the Mac; Windows, which does not clip a view to its corners yet (#478), pulses instead."
    },
    "slots": [
      "default"
    ]
  },
  "MToast": {
    "props": [
      "controller",
      "closeLabel",
      "countdown",
      "swipeable"
    ],
    "differs": {
      "controller": "The Mac announces each notification as it arrives; Windows does not announce yet (#478)."
    }
  },
  "MTooltip": {
    "props": [
      "id",
      "text",
      "triggerLabel",
      "icon",
      "variant",
      "disabled",
      "delay",
      "placement"
    ]
  },
  "MNotificationCenter": {
    "props": [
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
    "inert": {
      "animated": "The desktop notification list places its entries directly at their new positions."
    }
  },
  "MSheet": {
    "props": [
      "id",
      "accessibilityLabel",
      "open",
      "title",
      "dismissible",
      "fullscreen",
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
    "inert": {
      "gesture": "A desktop sheet has no drag gesture to hand to the slot.",
      "returnFocus": "Web only in the published contract. On desktop the keyboard returns to the control that opened the panel."
    },
    "slots": [
      "default"
    ]
  },
  "MDialog": {
    "props": [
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
    "inert": {
      "interactive": "Dragging the title down is a touch gesture; Escape and Cancel close the dialog."
    }
  },
  "MPopover": {
    "props": [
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
      "role",
      "onUpdate:open",
      "onClose",
      "onOpened"
    ],
    "slots": [
      "default",
      "anchor"
    ]
  },
  "MMenu": {
    "props": [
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
      "role",
      "items",
      "onUpdate:open",
      "onSelect",
      "onClose"
    ],
    "inert": {
      "role": "A menu always has the keyboard of a menu, as on the other renderers.",
      "padding": "The rows of a menu bring their own padding, as on the other renderers."
    }
  },
  "MCommandPalette": {
    "props": [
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
    "inert": {
      "returnFocus": "Web only in the published contract. On desktop the keyboard returns to the control that opened the panel."
    },
    "differs": {
      "shortcut": "Command-K on the Mac and Control-K on Windows."
    }
  },
  "MTour": {
    "props": [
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
    "slots": [
      "default"
    ]
  },
  "MTourTarget": {
    "props": [
      "name"
    ],
    "slots": [
      "default"
    ]
  },
  "MSpeedDial": {
    "props": [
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
    ]
  },
  "MCheckbox": {
    "props": [
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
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
  "MSwitch": {
    "props": [
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
      "modelValue",
      "label",
      "helperText",
      "disabled",
      "onUpdate:modelValue"
    ]
  },
  "MRadioGroup": {
    "props": [
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
      "modelValue",
      "options",
      "label",
      "helperText",
      "disabled",
      "onUpdate:modelValue"
    ]
  },
  "MSegmentedControl": {
    "props": [
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
      "options",
      "modelValue",
      "label",
      "disabled",
      "wrap",
      "onUpdate:modelValue"
    ]
  },
  "MSlider": {
    "props": [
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
      "onUpdate:modelValue"
    ]
  },
  "MRangeSlider": {
    "props": [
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
      "onUpdate:modelValue",
      "lowerLabel",
      "upperLabel",
      "readonly"
    ]
  },
  "MNumberInput": {
    "props": [
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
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
    "inert": {
      "name": "HTML form participation has no meaning outside the browser."
    },
    "handle": [
      "focus",
      "blur"
    ]
  },
  "MRating": {
    "props": [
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
  "MPinInput": {
    "props": [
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
    "inert": {
      "name": "HTML form participation has no meaning outside the browser.",
      "form": "HTML form participation has no meaning outside the browser."
    },
    "handle": [
      "focus",
      "blur"
    ]
  },
  "MFormGroup": {
    "props": [
      "id",
      "label",
      "description"
    ],
    "slots": [
      "default"
    ]
  },
  "MFormErrors": {
    "props": [
      "form",
      "title",
      "announce",
      "onFocus"
    ]
  },
  "MSelect": {
    "props": [
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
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
    "inert": {
      "closeLabel": "The list closes with Escape or a click outside it; it has no close button."
    }
  },
  "MMultiSelect": {
    "props": [
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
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
  "MCombobox": {
    "props": [
      "id",
      "accessibilityLabel",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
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
    "inert": {
      "closeLabel": "The results close with Escape or when the field loses the keyboard."
    },
    "handle": [
      "focus",
      "blur"
    ]
  },
  "MTreeSelect": {
    "props": [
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
  "MTagInput": {
    "props": [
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
    "handle": [
      "focus",
      "blur"
    ]
  },
  "MSearchBar": {
    "props": [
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
    "handle": [
      "focus",
      "blur"
    ]
  },
  "MColorPicker": {
    "props": [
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
    "inert": {
      "animated": "The desktop draws the change at once; it has no driver for this motion yet (#472)."
    }
  },
  "MFilePicker": {
    "props": [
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
    "inert": {
      "celebrate": "Confetti has no desktop driver yet (#472)."
    },
    "handle": [
      "focus",
      "blur"
    ]
  },
  "MComposer": {
    "props": [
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
    "inert": {
      "followKeyboard": "A desktop has no software keyboard to follow.",
      "keyboardOffset": "A desktop has no software keyboard to follow."
    },
    "differs": {
      "shortcut": "Command-Return sends on the Mac and Control-Enter on Windows."
    },
    "slots": [
      "default"
    ],
    "handle": [
      "focus",
      "blur"
    ]
  },
  "MTransferList": {
    "props": [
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
  },
  "MAppBar": {
    "props": [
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
    "slots": [
      "leading",
      "actions"
    ]
  },
  "MTabBar": {
    "props": [
      "id",
      "label",
      "modelValue",
      "items",
      "disabled",
      "currentLabel",
      "safeArea",
      "onError"
    ],
    "inert": {
      "safeArea": "A window has no viewport inset of its own; MScreen keeps the host insets."
    }
  },
  "MTabs": {
    "props": [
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
    "slots": [
      "default"
    ]
  },
  "MNavigationRail": {
    "props": [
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
    "slots": [
      "header",
      "footer"
    ]
  },
  "MBreadcrumb": {
    "props": [
      "id",
      "label",
      "items",
      "maxItems",
      "expandLabel",
      "onError"
    ]
  },
  "MPagination": {
    "props": [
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
  "MSteps": {
    "props": [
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
  },
  "MListItem": {
    "props": [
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
    "slots": [
      "leading",
      "trailing"
    ]
  },
  "MAccordion": {
    "props": [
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
    "slots": [
      "default"
    ]
  },
  "MTimeline": {
    "props": [
      "id",
      "label",
      "items",
      "emptyLabel",
      "statusLabels"
    ],
    "slots": [
      "default"
    ]
  },
  "MDataTable": {
    "props": [
      "id",
      "label",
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
    "differs": {
      "commitCell": "The editor is a native field: an NSTextField on the Mac, a TextBox on Windows. Tab, Shift-Tab, Escape and Command/Control-Return reach the table before the field; keys an input method is composing with stay with it on the Mac.",
      "editLabel": "The edit hint is the tooltip of the cell button."
    },
    "slots": [
      "cell",
      "actions",
      "footer",
      "empty"
    ]
  },
  "MTreeView": {
    "props": [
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
  "MKanban": {
    "props": [
      "id",
      "label",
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
    "slots": [
      "card"
    ]
  },
  "MSortableList": {
    "props": [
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
    "inert": {
      "direction": "Right-to-left order is not mirrored on desktop yet; the list reads left to right.",
      "gesture": "Gesture relations coordinate touch recognizers; a desktop drag has one pointer."
    },
    "slots": [
      "default",
      "empty"
    ]
  },
  "MSwipeActions": {
    "props": [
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
    "inert": {
      "gesture": "Gesture relations coordinate touch recognizers; a desktop drag has one pointer."
    },
    "slots": [
      "default"
    ]
  },
  "MSwipeDeck": {
    "props": [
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
    "slots": [
      "item"
    ]
  },
  "MCalendar": {
    "props": [
      "id",
      "label",
      "mode",
      "modelValue",
      "min",
      "max",
      "unavailableDates",
      "locale",
      "firstDayOfWeek",
      "today",
      "initialMonth",
      "disabled",
      "readonly",
      "invalidRangeLabel",
      "onUpdate:modelValue",
      "onInvalid"
    ],
    "slots": [
      "footer"
    ]
  },
  "MDatePicker": {
    "props": [
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
      "min",
      "max",
      "unavailableDates",
      "locale",
      "firstDayOfWeek",
      "today",
      "initialMonth",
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
      "onUpdate:modelValue",
      "onUpdate:draft",
      "onValidityChange",
      "onFocus",
      "onBlur",
      "name"
    ],
    "inert": {
      "name": "HTML form participation has no meaning outside the browser."
    },
    "handle": [
      "focus",
      "blur"
    ]
  },
  "MDateRangePicker": {
    "props": [
      "id",
      "accessibilityHidden",
      "grow",
      "shrink",
      "width",
      "min",
      "max",
      "unavailableDates",
      "locale",
      "firstDayOfWeek",
      "today",
      "initialMonth",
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
      "onUpdate:modelValue",
      "onUpdate:draft",
      "onValidityChange",
      "onFocus",
      "onBlur",
      "startLabel",
      "endLabel",
      "startName",
      "endName"
    ],
    "inert": {
      "startName": "HTML form participation has no meaning outside the browser.",
      "endName": "HTML form participation has no meaning outside the browser."
    },
    "handle": [
      "focus",
      "blur"
    ]
  },
  "MTimePicker": {
    "props": [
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
      "onUpdate:modelValue",
      "onUpdate:draft",
      "onValidityChange",
      "onFocus",
      "onBlur"
    ],
    "inert": {
      "name": "HTML form participation has no meaning outside the browser."
    },
    "handle": [
      "focus",
      "blur"
    ]
  },
  "MScheduler": {
    "props": [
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
    ]
  },
  "MChart": {
    "props": [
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
    "inert": {
      "categoryLabel": "The arrow keys move between the points of the plot itself; there is no list to label.",
      "seriesLabel": "The arrow keys move between the points of the plot itself; there is no list to label."
    }
  },
  "MDonutChart": {
    "props": [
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
    "inert": {
      "animateNumber": "The number changes at once; rolling digits have no desktop driver yet."
    }
  },
  "MSparkline": {
    "props": [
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
  "MHeatmap": {
    "props": [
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
  "MGauge": {
    "props": [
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
    "inert": {
      "animateNumber": "The number changes at once; rolling digits have no desktop driver yet."
    }
  },
  "MAnimatedText": {
    "props": [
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
    "inert": {
      "gradient": "The hosts have no fill clipped to glyphs; the text keeps its tone."
    },
    "handle": [
      "replay"
    ]
  },
  "MNumberFlow": {
    "props": [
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
    "differs": {
      "announce": "Windows makes no announcement yet (#478); the name of the number still changes."
    }
  },
  "MMarquee": {
    "props": [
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
    "inert": {
      "fade": "The edges stay hard on desktop, as on NativeScript."
    },
    "differs": {
      "autoplay": "Windows does not clip a view yet (#478): what moves can be drawn past its edges."
    }
  },
  "MConfetti": {
    "props": [
      "id",
      "colors",
      "trigger",
      "count",
      "disabled",
      "onBurst",
      "onSkipped"
    ],
    "slots": [
      "default"
    ],
    "handle": [
      "burst",
      "stop"
    ]
  },
  "MParticleField": {
    "props": [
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
    "differs": {
      "speed": "Windows does not clip a view yet (#478): what moves can be drawn past its edges."
    },
    "slots": [
      "default"
    ]
  },
  "MGradientBackground": {
    "props": [
      "id",
      "colors",
      "height",
      "radius",
      "angle",
      "animated",
      "active",
      "duration"
    ],
    "slots": [
      "default"
    ]
  }
}
export const desktopExports = [
  "AppIconError",
  "MAccordion",
  "MAlert",
  "MAnimatedText",
  "MAppBar",
  "MAvatar",
  "MAvatarGroup",
  "MBadge",
  "MBox",
  "MBreadcrumb",
  "MButton",
  "MCalendar",
  "MCard",
  "MCarousel",
  "MChart",
  "MCheckbox",
  "MChip",
  "MCollapsibleHeader",
  "MColorPicker",
  "MColumn",
  "MCombobox",
  "MCommandPalette",
  "MComposer",
  "MConfetti",
  "MDataTable",
  "MDatePicker",
  "MDateRangePicker",
  "MDialog",
  "MDonutChart",
  "MEmptyState",
  "MFilePicker",
  "MFormErrors",
  "MFormGroup",
  "MGauge",
  "MGradientBackground",
  "MGrid",
  "MHeatmap",
  "MIcon",
  "MImage",
  "MImageCompare",
  "MImageCropper",
  "MImageViewer",
  "MInput",
  "MKanban",
  "MLink",
  "MListDetail",
  "MListItem",
  "MMarquee",
  "MMasonry",
  "MMenu",
  "MMultiSelect",
  "MNavigationRail",
  "MNotificationCenter",
  "MNumberFlow",
  "MNumberInput",
  "MPagination",
  "MParticleField",
  "MPinInput",
  "MPlatform",
  "MPopover",
  "MProgress",
  "MRadioGroup",
  "MRangeSlider",
  "MRating",
  "MRefreshControl",
  "MResizablePanels",
  "MReveal",
  "MRow",
  "MScheduler",
  "MScreen",
  "MSearchBar",
  "MSegmentedControl",
  "MSelect",
  "MSeparator",
  "MSheet",
  "MSkeleton",
  "MSlider",
  "MSortableList",
  "MSpan",
  "MSparkline",
  "MSpeedDial",
  "MStack",
  "MSteps",
  "MSwipeActions",
  "MSwipeDeck",
  "MSwitch",
  "MTabBar",
  "MTabs",
  "MTagInput",
  "MText",
  "MThemeProvider",
  "MTimePicker",
  "MTimeline",
  "MToast",
  "MTooltip",
  "MTour",
  "MTourTarget",
  "MTransferList",
  "MTreeSelect",
  "MTreeView",
  "MVirtualList",
  "VirtualRows",
  "acceptedProps",
  "acceptsFile",
  "accordionFocusTarget",
  "addCivilDays",
  "addCivilMonths",
  "addDesktopCommands",
  "adjacentCell",
  "alertAppearance",
  "avatarInitials",
  "avatarSizes",
  "badgeColors",
  "badgePulse",
  "bounded",
  "breadcrumbParts",
  "buttonIconPose",
  "calendarDayLabel",
  "calendarMonth",
  "canChoose",
  "cellDraft",
  "cellEditValue",
  "cellEditor",
  "changeSchedulerEvent",
  "chartEmphasis",
  "chartEntranceMotion",
  "chartGeometry",
  "chartHitTest",
  "chartInk",
  "checkAlertLabels",
  "checkChipLabels",
  "checkDialogLabels",
  "checkEmptyStateTitle",
  "checkIconOnly",
  "checkListDetailKey",
  "checkListWidth",
  "checkPhotoZoom",
  "checkProgressLabels",
  "checkSheetName",
  "checkShortcut",
  "chipColors",
  "choiceKey",
  "choiceMotion",
  "civilDate",
  "civilDaysBetween",
  "civilWeekday",
  "collectionKeys",
  "colorContrast",
  "colorHex",
  "colorHsv",
  "colorLuminance",
  "comboboxHighlight",
  "comboboxMove",
  "comboboxSelected",
  "commonAttributes",
  "componentContracts",
  "componentMotion",
  "componentNames",
  "connectToast",
  "createAppIconController",
  "createComboboxSearch",
  "createDesktopApp",
  "createDesktopFilePicker",
  "createDesktopFileSource",
  "createDesktopHost",
  "createDesktopNavigation",
  "createDesktopSharedNavigation",
  "createFileSelection",
  "createFormController",
  "createMavis",
  "createRouterNavigation",
  "createToastController",
  "cropOutputSize",
  "cropPresentation",
  "dashboardNumber",
  "dateAvailability",
  "dateInputPlaceholder",
  "dateLocales",
  "dateTimeMilliseconds",
  "dateValidationMessage",
  "dayPart",
  "daysInMonth",
  "deckDecision",
  "deckLean",
  "deckReturn",
  "defineNavigationTransition",
  "defineTheme",
  "describeContract",
  "desktopComponents",
  "desktopHostKey",
  "desktopRenderer",
  "dialOrder",
  "dialogCloseReasons",
  "dialogSwipe",
  "directionalArrival",
  "disposeToast",
  "donutGeometry",
  "donutHitTest",
  "donutPath",
  "donutPull",
  "donutSweep",
  "dragMotion",
  "effectColors",
  "elasticSelection",
  "emphasisMotion",
  "entranceShare",
  "fileKind",
  "fileKindIcons",
  "fileSizeText",
  "filterCommands",
  "finiteRange",
  "fitImageCrop",
  "fixedAlignment",
  "floatingLabelOffset",
  "floatingLabelPose",
  "focusRingPose",
  "fontFamily",
  "formatCivilDate",
  "formatDateInput",
  "formatNumber",
  "formatTime",
  "gaugeBands",
  "gaugeEscalates",
  "gaugeGeometry",
  "gaugeZone",
  "getDesktopFile",
  "gridColumns",
  "gridSpan",
  "heatmapCalendar",
  "heatmapColor",
  "heatmapWave",
  "hsvColor",
  "iconFontFamily",
  "iconFontVersion",
  "iconGesture",
  "iconGlyph",
  "iconSizes",
  "icons",
  "inputActionSize",
  "interpolateChart",
  "invalidNumberMessage",
  "isAppDestination",
  "isChoiceValue",
  "isCivilDate",
  "isListDetailKey",
  "layoutTree",
  "linkDestination",
  "linkRel",
  "listDetailEntrance",
  "listDetailLayout",
  "listDetailPanes",
  "listItemLabel",
  "localTime",
  "masonryLayout",
  "mavis",
  "menuChoiceHold",
  "menuItemMotion",
  "midnight",
  "mixEmphasis",
  "momentMotion",
  "momentStagger",
  "motionRecipe",
  "moveImageCrop",
  "moveItem",
  "moveKanban",
  "moveRange",
  "nextDataSort",
  "nonNegative",
  "normalizePin",
  "numberFlowFractionDigits",
  "overlayMotion",
  "overlayOrigin",
  "overlayOriginFraction",
  "pageCount",
  "pagination",
  "panelValue",
  "parseCivilDate",
  "parseColor",
  "parseDateInput",
  "parseNumberDraft",
  "parseTime",
  "pinLength",
  "placePopover",
  "positiveSize",
  "pressMotion",
  "progressFollow",
  "progressLoop",
  "progressMotion",
  "progressSizes",
  "progressState",
  "progressTravel",
  "rangeValue",
  "ratingValue",
  "readCellDraft",
  "readCellResult",
  "readableInk",
  "removalMotion",
  "removalSnapshotPixels",
  "resolveDateInputFormat",
  "resolveDateTimeOptions",
  "resolveDimension",
  "resolveIconSize",
  "resolveNavigation",
  "resolveNumberFlowFormat",
  "resolveRadius",
  "resolveSpace",
  "revealMotion",
  "rotatedImage",
  "schedulerCivilFromUTC",
  "schedulerInstant",
  "schedulerLayout",
  "schedulerOffset",
  "segmentGap",
  "segmentWords",
  "segmentedColumns",
  "segmentedFocusTarget",
  "segmentedMotion",
  "segmentedTracks",
  "selectPage",
  "selectionDirection",
  "settleMotion",
  "shadowStyle",
  "sheetCloseReasons",
  "sheetHandleMotion",
  "skeletonCycle",
  "skeletonPulse",
  "skeletonWave",
  "sliderScale",
  "sparklineGeometry",
  "stackDirection",
  "stackLayout",
  "stepNumber",
  "swipeDestination",
  "swipeReveal",
  "swipeRevealPose",
  "tabFocusTarget",
  "tabScrollOffset",
  "targetCapabilities",
  "textLines",
  "themeContract",
  "timeMinutes",
  "timeOptions",
  "toastMotion",
  "toastSwipe",
  "toggleAccordion",
  "toggleMultiSelection",
  "toggleTreeSelection",
  "tooltipLean",
  "transferValues",
  "treeBranch",
  "treeEntries",
  "treeSelectRows",
  "uniqueActions",
  "uniqueAdvanced",
  "updateNotifications",
  "useDesktopCommands",
  "useDesktopHost",
  "useMavisNavigation",
  "useMavisPlatform",
  "useMavisTheme",
  "useToast",
  "useWindowTitle",
  "validateAccordion",
  "validateActions",
  "validateCards",
  "validateCellEditor",
  "validateChoices",
  "validateColumns",
  "validateComboboxPolicy",
  "validateDateConstraints",
  "validateDateDraft",
  "validateDateInput",
  "validateDateRangeDraft",
  "validateDateRangeInput",
  "validateGaugeZones",
  "validateImageCrop",
  "validateInput",
  "validateKanban",
  "validateMenu",
  "validateMultiSelection",
  "validateNavigation",
  "validateNumberConstraints",
  "validateRail",
  "validateSchedulerEvents",
  "validateSegments",
  "validateSteps",
  "validateTabs",
  "validateTime",
  "validateTimeline",
  "validateTour",
  "validateViewer",
  "validateWeight",
  "virtualAlignment",
  "virtualAnchor",
  "virtualKeys",
  "virtualRowHeight",
  "virtualWindow",
  "visibleTreeSelection",
  "zoomImageCrop"
]
