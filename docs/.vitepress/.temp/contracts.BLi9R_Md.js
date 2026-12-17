function property() {
  return (definition) => definition;
}
const text = property();
const number = property();
const boolean = property();
const optionalText = text({ kind: "string", default: void 0 });
const flag = boolean({ kind: "boolean", default: false });
const spacingProperty = property()({
  kind: ["string", "number"],
  default: void 0,
  token: "space",
  units: "layout"
});
const radiusProperty = property()({
  kind: ["string", "number"],
  default: void 0,
  token: "radius",
  units: "layout"
});
const dimensionProperty = property()({
  kind: ["number", "string"],
  default: void 0,
  units: "dimension"
});
const weightProperty = property()({
  kind: "string",
  default: void 0,
  token: "fontWeight"
});
const icon = property()({ kind: "string", default: void 0, token: "icon" });
const viewContract = {
  id: optionalText,
  accessibilityLabel: optionalText,
  accessibilityHidden: boolean({ kind: "boolean", default: void 0 })
};
const flexContract = {
  grow: number({ kind: "number", default: 0 }),
  shrink: number({ kind: "number", default: void 0 })
};
const boxContract = {
  ...viewContract,
  ...flexContract,
  padding: spacingProperty,
  paddingX: spacingProperty,
  paddingY: spacingProperty,
  radius: radiusProperty,
  width: dimensionProperty,
  height: dimensionProperty,
  backgroundColor: text({ kind: "string" })
};
const motionBoxContract = {
  ...boxContract,
  borderWidth: number({ kind: "number", units: "layout", default: void 0 }),
  borderColor: optionalText,
  motionSurface: property()({
    kind: "object",
    default: void 0,
    runtimeOnly: true
  }),
  motionRegion: property()({ kind: "object", default: void 0, runtimeOnly: true }),
  perspective: number({ kind: "number", default: void 0 }),
  sharedTag: text({ kind: "string", default: void 0 })
};
const layout = {
  ...boxContract,
  gap: spacingProperty,
  justify: property()({
    kind: "string",
    values: ["start", "center", "end", "between", "around"],
    default: "start"
  }),
  wrap: flag
};
const rowContract = {
  ...layout,
  motionRegion: motionBoxContract.motionRegion,
  align: property()({
    kind: "string",
    values: ["start", "center", "end", "stretch"],
    default: "center"
  })
};
const columnContract = {
  ...layout,
  motionRegion: motionBoxContract.motionRegion,
  align: property()({
    kind: "string",
    values: ["start", "center", "end", "stretch"],
    default: "stretch"
  })
};
const navigationContract = {
  href: optionalText,
  target: property()({ kind: "string", values: ["_self", "_blank"], default: "_self" }),
  rel: optionalText,
  navigate: property()({ kind: "function", default: void 0, runtimeOnly: true })
};
const buttonContract = {
  ...navigationContract,
  /** Experimental retained-reorder handle; native keyboard input belongs to Jolt. */
  reorderHandle: flag,
  motionSurface: property()({
    kind: "object",
    default: void 0,
    runtimeOnly: true
  }),
  ...viewContract,
  ...flexContract,
  text: optionalText,
  type: property()({
    kind: "string",
    values: ["button", "submit", "reset"],
    default: "button"
  }),
  name: optionalText,
  value: optionalText,
  form: optionalText,
  variant: property()({
    kind: "string",
    values: ["primary", "secondary", "ghost"],
    default: "primary"
  }),
  size: property()({
    kind: "string",
    values: ["sm", "md", "lg"],
    default: "md"
  }),
  disabled: flag,
  loading: flag,
  loadingIndicator: property()({
    kind: "string",
    values: ["none", "dots", "bars", "ring"],
    default: "none"
  }),
  loadingText: text({ kind: "string", default: "Loading…" }),
  icon,
  trailingIcon: icon
};
const paletteTones = [
  "background",
  "surface",
  "elevated",
  "text",
  "muted",
  "primary",
  "onPrimary",
  "primarySoft",
  "accent",
  "onAccent",
  "accentSoft",
  "border",
  "warning",
  "success",
  "danger"
];
const textContract = {
  motionSurface: property()({
    kind: "object",
    default: void 0,
    runtimeOnly: true
  }),
  weight: weightProperty,
  ...viewContract,
  ...flexContract,
  text: optionalText,
  as: property()({
    kind: "string",
    values: ["p", "span", "h1", "h2", "h3", "h4", "h5", "h6"],
    default: "p"
  }),
  variant: property()({
    kind: "string",
    values: ["display", "title", "heading", "body", "caption", "overline"],
    default: "body"
  }),
  tone: property()({
    kind: "string",
    values: paletteTones,
    default: "text",
    token: "palette"
  }),
  align: property()({
    kind: "string",
    values: ["left", "center", "right"],
    default: "left"
  }),
  wrap: boolean({ kind: "boolean", default: true }),
  /** Clamps wrapping text to this many lines, ending the last with an ellipsis. */
  maxLines: number({ kind: "number", default: void 0 })
};
const inputContract = {
  id: viewContract.id,
  accessibilityHidden: viewContract.accessibilityHidden,
  ...flexContract,
  width: dimensionProperty,
  modelValue: text({ kind: "string", default: "" }),
  label: text({ kind: "string", required: true }),
  /** The label rests inside the empty field and rises into its border on focus or once filled. */
  floatingLabel: flag,
  placeholder: text({ kind: "string", default: "" }),
  helperText: text({ kind: "string", default: "" }),
  error: text({ kind: "string", default: "" }),
  type: property()({
    kind: "string",
    values: ["text", "email", "password", "tel", "url", "search"],
    default: "text"
  }),
  name: optionalText,
  autocomplete: optionalText,
  required: flag,
  inputmode: property()({ kind: "string", default: void 0 }),
  form: optionalText,
  disabled: flag,
  readonly: flag,
  multiline: flag,
  rows: number({ kind: "number", default: 3 }),
  maxLength: number({ kind: "number", default: void 0 }),
  autocapitalize: property()({
    kind: "string",
    values: ["none", "sentences", "words", "characters"],
    default: void 0
  }),
  autocorrect: boolean({ kind: "boolean", default: void 0 }),
  returnKey: property()({
    kind: "string",
    values: ["done", "next", "go", "search", "send"],
    default: "done"
  }),
  trailingAction: property()({ kind: "object", default: void 0 }),
  icon,
  trailingIcon: icon
};
const componentContracts = {
  MBox: { version: 1, props: motionBoxContract, slots: ["default"], events: {} },
  MRow: { version: 1, props: rowContract, slots: ["default"], events: {} },
  MColumn: { version: 1, props: columnContract, slots: ["default"], events: {} },
  MText: { version: 1, props: textContract, slots: ["text", "spans"], events: {} },
  MButton: {
    version: 1,
    props: buttonContract,
    slots: ["text", "leading-decoration", "trailing-decoration"],
    events: { activate: "none", error: "unknown" }
  },
  MInput: {
    version: 1,
    props: inputContract,
    slots: [],
    events: {
      valueChange: "string",
      submit: "string",
      focus: "none",
      blur: "none",
      action: "none",
      escape: "none"
    },
    binding: { prop: "modelValue", event: "valueChange", owner: "parent" },
    handles: ["focus", "blur"]
  }
};
function describeContract(name) {
  const contract = componentContracts[name];
  return {
    ...contract,
    props: Object.fromEntries(Object.entries(contract.props).map(([name2, definition]) => [
      name2,
      {
        ...definition,
        ..."default" in definition && definition.default === void 0 ? { default: { unset: true } } : {}
      }
    ]))
  };
}
export {
  columnContract as a,
  buttonContract as b,
  componentContracts as c,
  describeContract as d,
  radiusProperty as e,
  dimensionProperty as f,
  flexContract as g,
  boxContract as h,
  inputContract as i,
  motionBoxContract as m,
  navigationContract as n,
  paletteTones as p,
  rowContract as r,
  spacingProperty as s,
  textContract as t,
  viewContract as v,
  weightProperty as w
};
