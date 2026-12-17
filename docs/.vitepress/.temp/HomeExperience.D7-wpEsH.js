import { shallowRef as shallowRef$1, watch as watch$1, onBeforeUnmount, defineComponent as defineComponent$1, onUpdated, h as h$1, mergeProps as mergeProps$1, defineAsyncComponent, ref as ref$1, onMounted, getCurrentInstance, onBeforeMount, inject as inject$1, useId, nextTick as nextTick$1, onDeactivated, computed as computed$1, unref, withCtx, createVNode, openBlock, createBlock, Fragment as Fragment$1, renderList, toDisplayString, createTextVNode, useSSRContext } from "vue";
import { ssrRenderComponent, ssrRenderAttr, ssrRenderList, ssrRenderStyle, ssrInterpolate, ssrRenderClass, ssrRenderAttrs } from "vue/server-renderer";
import { u as useData } from "./Content.B0vM4AIx.js";
import { useWebMotion } from "@rafaelaugusto/jolt/web/vue";
import { pointerFollow } from "@rafaelaugusto/jolt/web/gestures";
import { viewportEnter } from "@rafaelaugusto/jolt/web/scroll";
import { bind } from "@rafaelaugusto/jolt/web/values";
import { A as flexProps, B as viewProps, C as vueProperty, D as sliderProps, c as createMotionSurface, E as useComponentMoment, u as useMotionContext, F as useConnectedMotion, G as webMotionSurface, H as bindMotionSurface, I as motionCleanupError, J as actionEmits, K as buttonProps, L as useLayoutShrink, N as nonNegative, O as resolveRadius, w as webAttrs, v as viewAttrs, P as fieldMessageProps, Q as useFieldMessage, e as resolveSpace, p as MText, R as inputEmits, S as inputProps, q as length, T as resolveDimension, U as createIconGlyph, V as checkboxEmits, W as checkboxProps, X as sliderEmits, g as useMotionSurface, x as MColumn, y as MRow, M as MBox, j as MIcon, Y as switchEmits, Z as switchProps, z as MProgress } from "./MProgress.B3cIuCUp.js";
import { x as iconGlyph, u as useMavisTheme, y as checkedThemePair, z as themeKey, j as momentMotion, c as componentMotion, m as momentStagger, A as pressMotion, q as isMotionFeatureInstalled, p as prepareMotionRuntime, B as linkDestination, C as linkRel, D as useNavigationOptions, f as fontFamily, E as checkIconOnly, k as iconSizes, F as shadowStyle, n as useIconContent, G as motionRecipe, H as defineTheme, I as midnight, J as mavis, d as componentCategories, K as releaseVersion } from "./navigation.BcFG8j17.js";
import { Comment, Text, Fragment, defineComponent, computed, provide, inject, watchEffect, isVNode, markRaw, onScopeDispose, watch, ref, h, mergeProps, shallowRef, nextTick } from "@vue/runtime-core";
import { haptic } from "@rafaelaugusto/jolt/web/haptics";
import { animateLayout } from "@rafaelaugusto/jolt/web/layout";
import _sfc_main$4 from "./ShowcaseCollection.BhpjAd4g.js";
import { f as dimensionProperty } from "./contracts.BLi9R_Md.js";
import "@vueuse/core";
import "@rafaelaugusto/jolt/web";
import "@rafaelaugusto/jolt/web/effects";
function sliderScale(min, max, step) {
  if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max) {
    throw new RangeError("Mavis MC51FF7A");
  }
  if (!Number.isFinite(step) || step <= 0)
    throw new RangeError("Mavis MC7B1C7A");
  const count = (max - min) / step;
  const rounded = Math.round(count);
  const tolerance = Number.EPSILON * Math.max(1, count) * 4;
  const steps = Math.max(1, Math.abs(count - rounded) <= tolerance ? rounded : Math.ceil(count));
  if (!Number.isSafeInteger(steps) || steps > 2147483647) {
    throw new RangeError("Mavis MCCD4C3E");
  }
  return {
    steps,
    toNative(value) {
      if (!Number.isFinite(value))
        throw new RangeError("Slider value must be finite");
      if (value >= max)
        return steps;
      if (value <= min)
        return 0;
      const previous = min + (steps - 1) * step;
      if (value >= previous + (max - previous) / 2)
        return steps;
      return Math.min(steps - 1, Math.max(0, Math.round((value - min) / step)));
    },
    fromNative(value) {
      if (!Number.isFinite(value))
        throw new RangeError("Slider value must be finite");
      const index = Math.min(steps, Math.max(0, Math.round(value)));
      if (index === steps)
        return max;
      return Number((min + index * step).toPrecision(15));
    }
  };
}
const inputActionSize = 48;
function validateInput(options) {
  if (options.trailingAction) {
    iconGlyph(options.trailingAction.icon);
    if (typeof options.trailingAction.label !== "string" || !options.trailingAction.label.trim()) {
      throw new RangeError("Mavis MC6E8613");
    }
    if (options.trailingIcon) {
      throw new RangeError("Mavis MCD79011");
    }
  }
  if (!Number.isSafeInteger(options.rows) || options.rows < 1) {
    throw new RangeError("Mavis MCC4AE8E");
  }
  if (options.maxLength !== void 0 && (!Number.isInteger(options.maxLength) || options.maxLength < 0 || options.maxLength > 2147483647)) {
    throw new RangeError("Mavis MCF61B65");
  }
  if (options.multiline && options.type !== "text") {
    throw new RangeError("Mavis MC4F689D");
  }
}
const turning = /^(plus|x|settings|cog|refresh|rotate|repeat|loader)(-|$)/;
const part = (name, word) => new RegExp(`(^|-)${word}(-|$)`).test(name);
function iconGesture(name) {
  if (!name)
    return {};
  if (/^(send|external-link)(-|$)/.test(name))
    return { x: 2, y: -2 };
  if (/^(download|import)(-|$)/.test(name))
    return { y: 3 };
  if (/^(upload|share)(-|$)/.test(name))
    return { y: -3 };
  const x = part(name, "right") ? 3 : part(name, "left") ? -3 : 0;
  const y = part(name, "down") ? 3 : part(name, "up") ? -3 : 0;
  if (x || y)
    return { ...x ? { x } : {}, ...y ? { y } : {} };
  if (turning.test(name))
    return { rotate: 90 };
  return { scale: 1.15 };
}
function buttonIconPose(name, state) {
  const rest = { x: 0, y: 0, rotate: 0, scale: 1 };
  if (!name || state === "rest")
    return rest;
  const gesture = iconGesture(name);
  if (state === "hover")
    return { ...rest, ...gesture };
  return {
    x: (gesture.x ?? 0) * 2,
    y: (gesture.y ?? 0) * 2,
    rotate: (gesture.rotate ?? 0) * 2,
    scale: gesture.scale ? 0.86 : 1
  };
}
function floatingLabelPose(geometry) {
  const { fontSize, border } = geometry;
  if (geometry.raised)
    return { inset: 0, center: border / 2, fontSize: Math.min(fontSize, geometry.raisedFontSize) };
  const line = fontSize * geometry.lineHeight;
  const center = geometry.multiline ? border + geometry.paddingY + line / 2 : Math.max(line / 2, geometry.fieldHeight / 2);
  return { inset: geometry.inset, center, fontSize };
}
function floatingLabelOffset(anchor, pose, rtl = false) {
  const x = pose.inset - anchor.inset;
  return {
    x: rtl ? -x : x,
    y: pose.center - anchor.center,
    scale: anchor.fontSize > 0 ? pose.fontSize / anchor.fontSize : 1
  };
}
function focusRingPose(focused) {
  return { opacity: focused ? 1 : 0, scale: focused ? 1 : 0.97 };
}
function daysInMonth(year, month) {
  if (month === 2)
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}
function parseCivilDate(value) {
  if (typeof value !== "string" || value.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return null;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  return year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month) ? { year, month, day } : null;
}
function isCivilDate(value) {
  return parseCivilDate(value) !== null;
}
function civilDate(value) {
  if (!isCivilDate(value))
    throw new RangeError("Mavis MC590830");
  return value;
}
function formatCivilDate({ year, month, day }) {
  return civilDate(`${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
}
function daysBeforeYear(year) {
  const previous = year - 1;
  return 365 * previous + Math.floor(previous / 4) - Math.floor(previous / 100) + Math.floor(previous / 400);
}
function ordinal(value) {
  const parts = parseCivilDate(value);
  if (!parts)
    throw new RangeError("Invalid civil date");
  let result = daysBeforeYear(parts.year) + parts.day - 1;
  for (let month = 1; month < parts.month; month++)
    result += daysInMonth(parts.year, month);
  return result;
}
function civilWeekday(value) {
  return (ordinal(value) + 1) % 7;
}
function civilDaysBetween(from, to) {
  return ordinal(to) - ordinal(from);
}
function addCivilDays(value, amount) {
  if (!Number.isSafeInteger(amount))
    throw new RangeError("Mavis MC504FD5");
  const target = Math.max(0, Math.min(daysBeforeYear(1e4) - 1, ordinal(value) + amount));
  let low = 1;
  let high = 9999;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (daysBeforeYear(middle) <= target)
      low = middle;
    else
      high = middle - 1;
  }
  let day = target - daysBeforeYear(low) + 1;
  let month = 1;
  while (day > daysInMonth(low, month))
    day -= daysInMonth(low, month++);
  return formatCivilDate({ year: low, month, day });
}
function addCivilMonths(value, amount) {
  if (!Number.isSafeInteger(amount))
    throw new RangeError("Mavis MCCFC966");
  const parts = parseCivilDate(value);
  if (!parts)
    throw new RangeError("Invalid civil date");
  const target = Math.max(0, Math.min(9999 * 12 - 1, (parts.year - 1) * 12 + parts.month - 1 + amount));
  const year = Math.floor(target / 12) + 1;
  const month = target % 12 + 1;
  return formatCivilDate({ year, month, day: Math.min(parts.day, daysInMonth(year, month)) });
}
function validateDateConstraints(options) {
  if (options.min !== void 0)
    civilDate(options.min);
  if (options.max !== void 0)
    civilDate(options.max);
  if (options.min && options.max && options.min > options.max)
    throw new RangeError("Mavis MC0B26E7");
  for (const value of options.unavailableDates ?? [])
    civilDate(value);
}
function dateAvailability(value, options) {
  var _a;
  if (options.min && value < options.min)
    return "before-min";
  if (options.max && value > options.max)
    return "after-max";
  if ((_a = options.unavailableDates) == null ? void 0 : _a.includes(value))
    return "unavailable";
  return null;
}
function validateDateDraft(value, options = {}) {
  validateDateConstraints(options);
  if (value === "")
    return { valid: true, complete: false, reason: "empty" };
  if (!isCivilDate(value)) {
    const incomplete = /^\d{0,4}(-\d{0,2}(-\d{0,2})?)?$/.test(value) && value.length < 10;
    return { valid: false, complete: false, reason: incomplete ? "incomplete" : "invalid" };
  }
  const reason = dateAvailability(value, options);
  return { valid: reason === null, complete: true, reason };
}
function validateDateRangeDraft(draft, options = {}) {
  var _a;
  const start = validateDateDraft(draft.start, options);
  const end = validateDateDraft(draft.end, options);
  const complete = start.complete && end.complete;
  if (!start.valid)
    return { ...start, complete };
  if (!end.valid)
    return { ...end, complete };
  if (!draft.start || !draft.end)
    return { valid: true, complete: false, reason: draft.start || draft.end ? "partial" : "empty" };
  if (draft.start > draft.end)
    return { valid: false, complete: true, reason: "reversed" };
  if ((_a = options.unavailableDates) == null ? void 0 : _a.some((date) => date >= draft.start && date <= draft.end))
    return { valid: false, complete: true, reason: "unavailable-range" };
  return { valid: true, complete: true, reason: null };
}
const dateLocales = {
  "en-US": {
    months: [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December"
    ],
    weekdays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    shortWeekdays: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
    firstDayOfWeek: 0,
    calendar: "Choose date",
    previous: "Previous month",
    next: "Next month",
    clear: "Clear dates",
    selected: "Selected",
    today: "Today",
    close: "Close",
    start: "Start",
    end: "End",
    format: "YYYY-MM-DD",
    errors: {
      incomplete: "Enter a complete date as YYYY-MM-DD.",
      invalid: "Enter a valid Gregorian date as YYYY-MM-DD.",
      "before-min": "This date is before the minimum.",
      "after-max": "This date is after the maximum.",
      unavailable: "This date is unavailable.",
      reversed: "The end must be on or after the start.",
      "unavailable-range": "This range includes an unavailable date."
    }
  },
  "pt-BR": {
    months: [
      "janeiro",
      "fevereiro",
      "março",
      "abril",
      "maio",
      "junho",
      "julho",
      "agosto",
      "setembro",
      "outubro",
      "novembro",
      "dezembro"
    ],
    weekdays: [
      "domingo",
      "segunda-feira",
      "terça-feira",
      "quarta-feira",
      "quinta-feira",
      "sexta-feira",
      "sábado"
    ],
    shortWeekdays: ["Do", "Se", "Te", "Qu", "Qu", "Se", "Sá"],
    firstDayOfWeek: 0,
    calendar: "Escolher data",
    previous: "Mês anterior",
    next: "Próximo mês",
    clear: "Limpar datas",
    selected: "Selecionada",
    today: "Hoje",
    close: "Fechar",
    start: "Início",
    end: "Fim",
    format: "AAAA-MM-DD",
    errors: {
      incomplete: "Informe a data completa no formato AAAA-MM-DD.",
      invalid: "Informe uma data gregoriana válida no formato AAAA-MM-DD.",
      "before-min": "Esta data é anterior ao mínimo.",
      "after-max": "Esta data é posterior ao máximo.",
      unavailable: "Esta data não está disponível.",
      reversed: "O fim deve ser igual ou posterior ao início.",
      "unavailable-range": "Este intervalo inclui uma data indisponível."
    }
  }
};
function calendarMonth(value, firstDayOfWeek) {
  const parts = parseCivilDate(value);
  if (!parts)
    throw new RangeError("Invalid civil date");
  if (!Number.isInteger(firstDayOfWeek) || firstDayOfWeek < 0 || firstDayOfWeek > 6)
    throw new RangeError("Mavis MCED0919");
  const first = formatCivilDate({ ...parts, day: 1 });
  const offset = (civilWeekday(first) - firstDayOfWeek + 7) % 7;
  const count = daysInMonth(parts.year, parts.month);
  return Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, index) => {
    const day = index - offset + 1;
    return day > 0 && day <= count ? formatCivilDate({ ...parts, day }) : null;
  });
}
function calendarDayLabel(value, locale) {
  const parts = parseCivilDate(value);
  if (!parts)
    throw new RangeError("Invalid civil date");
  const words = dateLocales[locale];
  return `${words.weekdays[civilWeekday(value)]}, ${parts.day} ${words.months[parts.month - 1]} ${parts.year}`;
}
function choiceMotion(theme) {
  return { type: "tween", duration: theme.motion.enterDuration, ease: theme.motion.ease };
}
function ratingValue(value, max, step) {
  if (!Number.isInteger(max) || max < 1 || max > 10 || step !== 1 && step !== 0.5)
    throw new RangeError("Mavis MC2ED2A4");
  if (!Number.isFinite(value))
    throw new RangeError("Rating must be finite.");
  return Math.max(0, Math.min(max, Math.round(value / step) * step));
}
function textContent(nodes = []) {
  return nodes.map((node) => {
    if (node.type === Comment)
      return "";
    if (node.type === Text)
      return String(node.children ?? "");
    if (node.type === Fragment)
      return textContent(node.children);
    throw new TypeError("Mavis MC918E99");
  }).join("").trim();
}
const inputDecorationKey = Symbol("mavis.input-decoration");
const themeProviderProps = {
  theme: { type: Object, default: void 0 },
  themePair: { type: Object, default: void 0 },
  darkTheme: { type: Object, default: void 0 },
  appearance: { type: String, default: void 0 }
};
const MThemeProvider = defineComponent({
  name: "MThemeProvider",
  inheritAttrs: false,
  props: themeProviderProps,
  emits: {
    "update:themePair": (_pair) => true,
    "update:theme": (_theme) => true,
    "update:appearance": (_appearance) => true
  },
  setup(props, { slots, emit }) {
    const parent = useMavisTheme();
    const themes = computed(() => {
      if (props.darkTheme && props.darkTheme.appearance !== "dark")
        throw new RangeError("Mavis MC187D25");
      return {
        ...parent.themes.value,
        ...props.themePair && checkedThemePair(props.themePair),
        ...props.theme ? { [props.theme.appearance]: props.theme } : {},
        ...props.darkTheme ? { dark: props.darkTheme } : {}
      };
    });
    const appearance = computed(() => {
      var _a;
      const mode = props.appearance ?? ((_a = props.theme) == null ? void 0 : _a.appearance) ?? parent.appearance.value;
      if (!["system", "light", "dark"].includes(mode))
        throw new RangeError(`Unknown appearance mode: ${mode}`);
      return mode;
    });
    const theme = computed(() => {
      var _a;
      const wanted = appearance.value === "system" ? parent.systemAppearance.value ?? ((_a = props.theme) == null ? void 0 : _a.appearance) ?? parent.theme.value.appearance : appearance.value;
      return themes.value[wanted] ?? themes.value[wanted === "dark" ? "light" : "dark"] ?? parent.theme.value;
    });
    const context = {
      theme,
      themes,
      appearance,
      systemAppearance: parent.systemAppearance,
      setThemePair(pair) {
        emit("update:themePair", checkedThemePair(pair));
      },
      setTheme(next) {
        emit("update:theme", next);
        emit("update:appearance", next.appearance);
      },
      setAppearance(mode) {
        if (!["system", "light", "dark"].includes(mode))
          throw new RangeError(`Unknown appearance mode: ${mode}`);
        emit("update:appearance", mode);
      },
      // No listener is owned by a scope; Vue disposes its computed effects on unmount.
      dispose() {
      }
    };
    provide(themeKey, context);
    return () => {
      var _a;
      void theme.value;
      return (_a = slots.default) == null ? void 0 : _a.call(slots);
    };
  }
});
function buttonContent(content) {
  const visit = (node) => {
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (!isVNode(node) || node.type === Comment)
      return;
    const name = typeof node.type === "string" ? node.type : typeof node.type === "object" ? "name" in node.type ? String(node.type.name) : "" : "";
    const props = node.props ?? {};
    if (/^(button|input|textarea|select|a|Button|TextField|TextView|Switch|Slider|WebView|MButton|MInput|MSwitch|MCheckbox|MRadioGroup|MSelect|MSlider|MTabs|MChip|MAccordion|MSegmentedControl|MSheet|MDialog|MToast)$/i.test(name) || props.interactive || props.contenteditable || props.contentEditable || props.tabindex !== void 0 || props.tabIndex !== void 0 || Object.keys(props).some((key) => /^on(Click|Tap|Touch|Pointer|Key|Focus|LongPress)/.test(key))) {
      throw new TypeError("Mavis MC1181BB");
    }
    if (Array.isArray(node.children))
      node.children.forEach((child) => visit(child));
    else if (node.type === Fragment && node.children)
      visit(node.children);
  };
  content == null ? void 0 : content.forEach(visit);
  return content ?? [];
}
const decorationKey = Symbol("mavis.buttonDecoration");
const ButtonAdornment = defineComponent({
  setup(_props, { slots }) {
    provide(decorationKey, true);
    return () => {
      var _a;
      return (_a = slots.default) == null ? void 0 : _a.call(slots);
    };
  }
});
function useButtonAction(interactive = () => true) {
  if (!inject(decorationKey, false))
    return;
  watchEffect(() => {
    if (interactive())
      throw new TypeError("Mavis MCCCD0C8");
  });
}
const dateOptions = {
  min: { type: String, default: void 0 },
  max: { type: String, default: void 0 },
  unavailableDates: { type: Array, default: () => [] },
  locale: { type: String, default: "en-US" },
  firstDayOfWeek: { type: Number, default: void 0 },
  /** The app's current civil date, marked in the calendar. Mavis never reads the clock. */
  today: { type: String, default: null }
};
const common = {
  dateFormat: { type: String, default: "iso" },
  id: viewProps.id,
  accessibilityHidden: viewProps.accessibilityHidden,
  ...flexProps,
  width: vueProperty(dimensionProperty),
  ...dateOptions,
  label: { type: String, required: true },
  helperText: { type: String, default: "" },
  error: { type: String, default: "" },
  disabled: Boolean,
  readonly: Boolean,
  clearable: { type: Boolean, default: true },
  clearLabel: { type: String, default: void 0 },
  calendarLabel: { type: String, default: void 0 },
  closeLabel: { type: String, default: void 0 },
  /** Deterministic empty calendar snapshot; never reads the clock. */
  initialMonth: { type: String, default: "2000-01" }
};
const datePickerProps = {
  ...common
};
const dateCalendarProps = {
  autofocus: { type: Boolean, default: true },
  disabled: Boolean,
  readonly: Boolean,
  ...dateOptions,
  activeDate: { type: String, required: true },
  selected: { type: String, default: null },
  rangeStart: { type: String, default: null },
  rangeEnd: { type: String, default: null },
  /** With only a start, hovering or moving through days previews the band to that day. */
  previewRange: Boolean
};
const dateCalendarEmits = {
  select: (value) => isCivilDate(value),
  "update:activeDate": (value) => isCivilDate(value)
};
const label = { type: String, required: true };
({
  ...sliderProps
});
const ratingProps = {
  label,
  id: String,
  modelValue: { type: Number, default: 0 },
  max: { type: Number, default: 5 },
  step: { type: Number, default: 1 },
  disabled: Boolean,
  readonly: Boolean,
  clearable: { type: Boolean, default: true },
  clearLabel: { type: String, default: "Clear rating" },
  formatValue: Function
};
const calendarProps = {
  id: String,
  label,
  mode: { type: String, default: "single" },
  modelValue: { type: [String, Object], default: null },
  min: datePickerProps.min,
  max: datePickerProps.max,
  unavailableDates: datePickerProps.unavailableDates,
  locale: datePickerProps.locale,
  firstDayOfWeek: datePickerProps.firstDayOfWeek,
  today: datePickerProps.today,
  initialMonth: datePickerProps.initialMonth,
  disabled: Boolean,
  readonly: Boolean,
  invalidRangeLabel: { type: String, default: "This range includes an unavailable date." }
};
function useDateCalendar(props, change) {
  const words = computed(() => dateLocales[props.locale]);
  const firstDay = computed(() => props.firstDayOfWeek ?? words.value.firstDayOfWeek);
  const cells = computed(() => calendarMonth(props.activeDate, firstDay.value));
  const title = computed(() => {
    const parts = parseCivilDate(props.activeDate);
    return `${words.value.months[parts.month - 1]} ${String(parts.year).padStart(4, "0")}`;
  });
  const weekdays = computed(() => Array.from({ length: 7 }, (_, index) => (index + firstDay.value) % 7));
  const available = (date) => dateAvailability(date, props) === null;
  function clamp(value) {
    if (props.min && value < props.min)
      return props.min;
    if (props.max && value > props.max)
      return props.max;
    return value;
  }
  function move(value) {
    change(clamp(value));
  }
  function canPage(amount) {
    const next = addCivilMonths(props.activeDate, amount);
    return next.slice(0, 7) !== props.activeDate.slice(0, 7) && (!props.min || next.slice(0, 7) >= props.min.slice(0, 7)) && (!props.max || next.slice(0, 7) <= props.max.slice(0, 7));
  }
  function page(amount) {
    if (canPage(amount))
      move(addCivilMonths(props.activeDate, amount));
  }
  function key(key2, shift = false, rtl = false) {
    const active = props.activeDate;
    if (key2 === "ArrowLeft")
      move(addCivilDays(active, rtl ? 1 : -1));
    else if (key2 === "ArrowRight")
      move(addCivilDays(active, rtl ? -1 : 1));
    else if (key2 === "ArrowUp")
      move(addCivilDays(active, -7));
    else if (key2 === "ArrowDown")
      move(addCivilDays(active, 7));
    else if (key2 === "Home")
      move(addCivilDays(active, -((civilWeekday(active) - firstDay.value + 7) % 7)));
    else if (key2 === "End")
      move(addCivilDays(active, 6 - (civilWeekday(active) - firstDay.value + 7) % 7));
    else if (key2 === "PageUp")
      move(addCivilMonths(active, shift ? -12 : -1));
    else if (key2 === "PageDown")
      move(addCivilMonths(active, shift ? 12 : 1));
    else
      return false;
    return true;
  }
  watch(() => [props.min, props.max, props.activeDate], () => {
    const value = clamp(props.activeDate);
    if (value !== props.activeDate)
      change(value);
  });
  const inRange = (date) => Boolean(props.rangeStart && props.rangeEnd && date >= props.rangeStart && date <= props.rangeEnd);
  const today = computed(() => props.today ? civilDate(props.today) : null);
  const { theme } = useMavisTheme();
  const anchor = ref(null);
  watch(() => [props.rangeStart, props.rangeEnd], ([start, end], [previousStart, previousEnd]) => {
    const kept = previousStart && !previousEnd ? previousStart : null;
    anchor.value = start && end ? kept === start || kept === end ? kept : start : null;
  });
  const tone = (date, preview = null) => calendarDayTone(date, props, props.previewRange ? preview : null);
  function delay(date) {
    const { rangeStart: start, rangeEnd: end } = props;
    if (!anchor.value || !start || !end)
      return 0;
    return calendarBandDelay(theme.value, date, anchor.value, civilDaysBetween(start, end));
  }
  return {
    words,
    title,
    firstDay,
    cells,
    weekdays,
    available,
    move,
    canPage,
    page,
    key,
    inRange,
    today,
    tone,
    delay
  };
}
function calendarDayTone(date, props, preview) {
  if (date === props.selected || date === props.rangeStart || date === props.rangeEnd)
    return "endpoint";
  const { rangeStart: start, rangeEnd: end } = props;
  if (start && end && date > start && date < end)
    return "band";
  if (start && !end && preview && preview !== start) {
    const [low, high] = preview < start ? [preview, start] : [start, preview];
    if (date >= low && date <= high)
      return "preview";
  }
  return "none";
}
function calendarBandDelay(theme, date, anchor, length2) {
  const step = Math.min(theme.motion.enterDuration / 5, theme.motion.enterDuration * 3 / Math.max(1, length2));
  return Math.round(Math.abs(civilDaysBetween(anchor, date)) * step);
}
const dayFill = {
  none: { opacity: 0, scale: 0.8 },
  preview: { opacity: 0.5, scale: 1 },
  band: { opacity: 1, scale: 1 },
  endpoint: { opacity: 1, scale: 1 }
};
function useCalendarDayMotion(read) {
  const { theme } = useMavisTheme();
  const surface = markRaw(createMotionSurface());
  let active;
  onScopeDispose(surface.use((owner) => {
    owner.set(dayFill[read().tone]);
    return () => active == null ? void 0 : active.stop();
  }));
  watch(() => read().tone, (tone, previous) => {
    if (!surface.available)
      return;
    const values = dayFill[tone];
    const motion = theme.value.motion;
    if (tone === "endpoint" && previous !== "endpoint") {
      const { transition } = momentMotion(theme.value, "pop");
      active = surface.animate({ opacity: 1, scale: [0.5, 1] }, transition);
    } else if (tone === "band" && previous !== "band") {
      const delay = read().delay;
      active = surface.animate(values, {
        ...componentMotion(theme.value, "selection"),
        ...delay ? { delay } : {}
      });
    } else if (tone === "preview" || previous === "preview") {
      active = surface.animate(values, {
        type: "tween",
        duration: motion.pressDuration,
        ease: "easeOut"
      });
    } else
      active = surface.animate(values, componentMotion(theme.value, "selection"));
  }, { flush: "post" });
  return surface;
}
function useRollingMotion(read, forward) {
  const { theme } = useMavisTheme();
  const surface = markRaw(createMotionSurface());
  let active;
  onScopeDispose(surface.use((owner) => {
    owner.set({ y: 0, opacity: 1 });
    return () => active == null ? void 0 : active.stop();
  }));
  watch(read, (value, previous) => {
    if (!surface.available || value === previous)
      return;
    const motion = theme.value.motion;
    const travel = motion.enterOffset * 1.5 * (forward(value, previous) ? 1 : -1);
    active = surface.animate({ y: [travel, 0], opacity: [0, 1] }, {
      type: "spring",
      duration: motion.enterDuration * 2,
      bounce: Math.min(0.3, motion.releaseBounce)
    });
  }, { flush: "post" });
  return surface;
}
function useCalendarMotion(read, rtl = () => false) {
  const { theme } = useMavisTheme();
  const grid = markRaw(createMotionSurface());
  let active;
  onScopeDispose(grid.use((owner) => {
    owner.set({ x: 0, opacity: 1 });
    return () => active == null ? void 0 : active.stop();
  }));
  watch(() => read().slice(0, 7), (month, previous) => {
    if (!grid.available)
      return;
    const side = (month > previous ? 1 : -1) * (rtl() ? -1 : 1);
    active = grid.animate({ x: [side * theme.value.motion.enterOffset * 3, 0], opacity: [0.35, 1] }, componentMotion(theme.value, "overlay"));
  }, { flush: "post" });
  const title = useRollingMotion(() => read().slice(0, 7), (month, previous) => month > previous);
  return { grid, title };
}
function initialCalendarDate(value, props) {
  let date = value ?? props.min ?? civilDate(`${props.initialMonth}-01`);
  if (props.min && date < props.min)
    date = props.min;
  if (props.max && date > props.max)
    date = props.max;
  return date;
}
const calendarKeys = Object.keys(dateCalendarProps);
function calendarOptions(props) {
  const options = {};
  for (const key of calendarKeys)
    if (key in props)
      options[key] = props[key];
  return options;
}
function createDiscoveryControls(ui, platform) {
  const MCalendar = defineComponent({
    name: "MCalendar",
    inheritAttrs: false,
    props: calendarProps,
    emits: {
      "update:modelValue": (_value) => true,
      invalid: () => true
    },
    setup(props, { attrs, emit, slots }) {
      const { theme } = useMavisTheme();
      const selected = computed(() => typeof props.modelValue === "string" ? civilDate(props.modelValue) : null);
      const range = computed(() => typeof props.modelValue === "object" && props.modelValue !== null ? props.modelValue : { start: null, end: null });
      const active = ref(initialCalendarDate(selected.value ?? range.value.start, props));
      const invalid = ref(false);
      const refusal = useComponentMoment(void 0, "shake", { haptic: "light" });
      watch(() => [props.modelValue, props.initialMonth], () => {
        active.value = initialCalendarDate(selected.value ?? range.value.end ?? range.value.start, props);
        invalid.value = false;
      });
      function select(date) {
        if (props.disabled || props.readonly || dateAvailability(date, props))
          return;
        invalid.value = false;
        if (props.mode === "single")
          emit("update:modelValue", date);
        else if (!range.value.start || range.value.end)
          emit("update:modelValue", { start: date, end: null });
        else {
          const next = date < range.value.start ? { start: date, end: range.value.start } : { start: range.value.start, end: date };
          if (!validateDateRangeDraft({ start: next.start, end: next.end }, props).valid) {
            invalid.value = true;
            refusal.play("shake");
            emit("invalid");
          } else
            emit("update:modelValue", next);
        }
      }
      return () => {
        validateDateConstraints(props);
        if (props.mode === "single" && props.modelValue !== null && typeof props.modelValue !== "string")
          throw new TypeError("Mavis MC9843F2");
        if (props.mode === "range" && typeof props.modelValue === "string")
          throw new TypeError("Mavis MC2A1C82");
        for (const date of [range.value.start, range.value.end])
          if (date !== null)
            civilDate(date);
        return h(ui.Column, mergeProps({
          id: props.id,
          gap: "md",
          padding: "sm",
          radius: "lg",
          backgroundColor: theme.value.colors.surface
        }, attrs, { role: "group", "aria-label": props.label, class: "m-calendar" }), () => {
          var _a;
          return [
            h(ui.Text, { as: "h2", variant: "heading", text: props.label }),
            h(ui.Box, { motionSurface: refusal.surface }, () => h(ui.Calendar, {
              ...calendarOptions(props),
              autofocus: false,
              previewRange: props.mode === "range",
              activeDate: active.value,
              selected: selected.value,
              rangeStart: range.value.start,
              rangeEnd: range.value.end,
              "onUpdate:activeDate": (date) => {
                active.value = date;
              },
              onSelect: select
            })),
            invalid.value ? h(ui.Text, {
              text: props.invalidRangeLabel,
              tone: "danger",
              ...{ role: "alert" }
            }) : null,
            (_a = slots.footer) == null ? void 0 : _a.call(slots)
          ];
        });
      };
    }
  });
  const RatingStar = defineComponent({
    props: {
      index: { type: Number, default: 0 },
      filled: Boolean,
      half: Boolean,
      readonly: Boolean,
      disabled: Boolean,
      label: String
    },
    emits: ["choose"],
    setup(props, { emit }) {
      const { theme } = useMavisTheme();
      const motion = markRaw(createMotionSurface());
      const lit = () => props.filled || props.half;
      const rest = () => ({ scale: lit() ? 1 : 0.9, rotate: lit() ? 0 : -8 });
      let active;
      onScopeDispose(motion.use((owner) => {
        owner.set(rest());
        return () => active == null ? void 0 : active.stop();
      }));
      watch(lit, (on) => {
        if (!motion.available)
          return;
        const { releaseDuration, pressScale } = theme.value.motion;
        active = on ? motion.animate({ scale: [0.9, 1 + (1 - pressScale) * 8, 1], rotate: [-8, 10, 0] }, {
          type: "tween",
          duration: releaseDuration,
          ease: "easeOut",
          delay: momentStagger(theme.value, props.index, 9)
        }) : motion.animate(rest(), componentMotion(theme.value, "feedback"));
      }, { flush: "post" });
      return () => props.readonly ? h(ui.Icon, {
        name: props.half ? "star-half" : "star",
        size: 28,
        tone: props.filled || props.half ? "primary" : "muted",
        motionSurface: motion,
        accessibilityHidden: true
      }) : h(ui.Button, {
        icon: props.half ? "star-half" : "star",
        variant: props.filled || props.half ? "primary" : "secondary",
        motionSurface: motion,
        disabled: props.disabled,
        accessibilityLabel: props.label,
        onClick: () => emit("choose")
      });
    }
  });
  const MRating2 = defineComponent({
    name: "MRating",
    inheritAttrs: false,
    props: ratingProps,
    emits: { "update:modelValue": (_value) => true },
    setup(props, { attrs, emit }) {
      const value = computed(() => ratingValue(props.modelValue, props.max, props.step));
      const label2 = (next) => {
        var _a;
        return ((_a = props.formatValue) == null ? void 0 : _a.call(props, next, props.max)) ?? `${next} / ${props.max}`;
      };
      function choose(next) {
        if (!props.readonly && !props.disabled && next !== value.value)
          emit("update:modelValue", ratingValue(next, props.max, props.step));
      }
      return () => h(ui.Column, mergeProps({ id: props.id, gap: "sm" }, attrs, { class: "m-rating", role: "group", "aria-label": props.label }), () => [
        h(ui.Row, { justify: "between", gap: "sm", wrap: true }, () => [
          h(ui.Text, { text: props.label, weight: "600" }),
          h(ui.Text, { text: label2(value.value), tone: "muted", variant: "caption" })
        ]),
        h(ui.Row, { gap: "xs", wrap: true }, () => Array.from({ length: props.max }, (_, index) => {
          const filled = value.value >= index + 1;
          const half = value.value > index && !filled;
          return h(RatingStar, {
            key: index,
            index,
            filled,
            half,
            readonly: props.readonly,
            disabled: props.disabled,
            label: `${props.label}: ${label2(index + 1)}`,
            onChoose: () => choose(index + 1)
          });
        })),
        !props.readonly && props.step === 0.5 ? h(ui.Slider, {
          modelValue: value.value,
          min: 0,
          max: props.max,
          step: props.step,
          label: props.label,
          disabled: props.disabled,
          "onUpdate:modelValue": choose
        }) : null,
        props.clearable && !props.readonly ? h(ui.Button, {
          text: props.clearLabel,
          variant: "ghost",
          disabled: props.disabled || value.value === 0,
          onClick: () => choose(0)
        }) : null
      ]);
    }
  });
  return { MCalendar, MRating: MRating2 };
}
function usePageTurn(options, host) {
  const adjacent = shallowRef();
  let x = 0, side = 0, width = 0, revision = 0, active = false;
  function reset() {
    var _a;
    revision++;
    host.stop();
    adjacent.value = void 0;
    x = side = 0;
    active = false;
    host.paint(0, 0);
    (_a = options.progress) == null ? void 0 : _a.call(options, void 0, 0);
  }
  function move(distance) {
    var _a;
    if (!options.enabled() || !distance)
      return;
    if (!active) {
      reset();
      width = host.width();
      if (!width)
        return;
      active = true;
    }
    side = distance < 0 ? 1 : -1;
    const next = options.neighbour(side * (host.rtl() ? -1 : 1));
    adjacent.value = next;
    x = Math.sign(distance) * Math.min(width, Math.abs(distance)) * (next === void 0 ? 0.18 : 1);
    host.paint(x, x + side * width);
    (_a = options.progress) == null ? void 0 : _a.call(options, next, Math.abs(x) / width);
    const token = revision;
    void nextTick(() => {
      if (token === revision && active)
        host.paint(x, x + side * width);
    });
  }
  function cancel() {
    var _a;
    if (!active)
      return;
    const token = ++revision;
    active = false;
    (_a = options.progress) == null ? void 0 : _a.call(options, void 0, 0);
    if (!x || host.reduced())
      return reset();
    host.settle(x, 0, x + side * width, side * width, () => {
      if (token === revision)
        reset();
    });
  }
  function end(distance, velocity) {
    if (!active && distance)
      move(distance);
    if (!active)
      return;
    const next = adjacent.value;
    if (next === void 0 || !options.enabled() || Math.abs(distance) < 8 || Math.abs(distance) < Math.min(width * 0.24, 96) && -side * (distance + velocity * 0.12) < Math.min(width * 0.32, 120))
      return cancel();
    const token = revision;
    options.select(next);
    void nextTick(() => {
      if (token === revision)
        cancel();
    });
  }
  watch(options.current, (next, previous) => {
    var _a;
    if (next == null || previous == null || host.reduced())
      return reset();
    const direction = Math.sign(options.order(next, previous)) * (host.rtl() ? -1 : 1);
    if (!direction)
      return reset();
    const offset = active && adjacent.value === next ? x : 0;
    const distance = direction * host.width();
    if (!distance)
      return reset();
    const token = ++revision;
    host.stop();
    active = false;
    adjacent.value = previous;
    (_a = options.progress) == null ? void 0 : _a.call(options, void 0, 0);
    void nextTick(() => {
      if (token !== revision)
        return;
      host.settle(offset + distance, 0, offset, -distance, () => {
        if (token === revision)
          reset();
      });
    });
  }, { flush: "sync" });
  onScopeDispose(reset);
  return { adjacent, move, end, cancel, reset };
}
const nested = 'button, a[href], input, select, textarea, label, [contenteditable]:not([contenteditable="false"]), [role="button"]';
function attachPointerLight(runtime, host, enabled, options) {
  const document2 = host.ownerDocument;
  const view = document2.defaultView;
  let colors;
  const forced = () => (colors ?? (colors = view.matchMedia("(forced-colors: active)"))).matches;
  const abort = new view.AbortController();
  let resources;
  let tracking;
  let generation = 0;
  let shadow;
  let lifted = false;
  let lit = false;
  let hovered = false;
  let pointer;
  let key;
  let focused = false;
  let state = "rest";
  let disposed = false;
  let failed = false;
  let attention;
  const layer = (className, child) => {
    const element = document2.createElement("span");
    element.className = className;
    element.setAttribute("aria-hidden", "true");
    if (child)
      element.append(document2.createElement("span"));
    host.append(element);
    return element;
  };
  const quietly = (work) => {
    try {
      work();
    } catch {
    }
  };
  const stopTracking = () => {
    generation++;
    if (tracking)
      quietly(tracking);
    tracking = void 0;
  };
  const drop = () => {
    stopTracking();
    if (!resources)
      return;
    const { container, light } = resources;
    resources = void 0;
    lit = false;
    quietly(() => runtime.release(light));
    container.remove();
  };
  const dropShadow = () => {
    if (!shadow)
      return;
    const target = shadow;
    shadow = void 0;
    lifted = false;
    quietly(() => runtime.release(target));
    target.remove();
  };
  const prune = () => {
    if (resources && !resources.container.isConnected)
      drop();
    if (shadow && !shadow.isConnected)
      dropShadow();
  };
  const blocked = () => disposed || !enabled() || Boolean(host.closest('[inert], [aria-disabled="true"]'));
  function ensure() {
    if (resources)
      return resources;
    if (forced())
      return;
    const container = layer(options.className, true);
    const light = container.firstElementChild;
    const size = Math.round(Math.min(420, Math.max(120, host.offsetHeight * 2.4)));
    container.style.setProperty("--m-light-size", `${size}px`);
    runtime.set(light, { opacity: 0 });
    resources = { container, light };
    return resources;
  }
  function place(event) {
    if (failed)
      return;
    try {
      prune();
      const owned = ensure();
      if (!owned)
        return;
      const box = host.getBoundingClientRect();
      if (!box.width || !box.height)
        return;
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      runtime.set(owned.light, { x: x * host.offsetWidth, y: y * host.offsetHeight });
      if (event.pointerType === "touch" || runtime.reducedMotion())
        return;
      const point = { x: event.clientX, y: event.clientY };
      const current = ++generation;
      void import("./pointer-tracking.BHOdbgQX.js").then(({ trackLight }) => {
        if (generation !== current || blocked() || !hovered || forced() || runtime.reducedMotion() || !owned.light.isConnected)
          return;
        tracking = trackLight(runtime, host, owned.light, point);
      }).catch(() => {
      });
    } catch {
      failed = true;
      drop();
    }
  }
  function shine(on) {
    if (lit === on || !resources)
      return;
    lit = on;
    runtime.animate(resources.light, { opacity: on ? 1 : 0 }, { duration: on ? 140 : 260 });
  }
  function lift(on) {
    if (!options.lift || forced() || lifted === on)
      return;
    if (!shadow) {
      shadow = layer(options.lift, false);
      runtime.set(shadow, { opacity: 0 });
    } else
      runtime.refresh(shadow);
    lifted = on;
    runtime.animate(shadow, { opacity: on ? 1 : 0 }, { duration: on ? 180 : 240 });
  }
  function update() {
    var _a;
    prune();
    const stopped = blocked();
    if (stopped || !hovered)
      stopTracking();
    const pressed = !stopped && (pointer !== void 0 || key !== void 0);
    const next = pressed ? "press" : !stopped && hovered ? "hover" : "rest";
    shine(!stopped && (hovered || pointer !== void 0));
    lift(!stopped && !pressed && (hovered || focused));
    if (next !== state) {
      state = next;
      (_a = options.onState) == null ? void 0 : _a.call(options, next);
    }
  }
  function attend() {
    const engaged = hovered || focused || pointer !== void 0 || key !== void 0;
    if (!engaged) {
      attention == null ? void 0 : attention.abort();
      attention = void 0;
      return;
    }
    if (attention)
      return;
    attention = new view.AbortController();
    const options2 = { signal: attention.signal, capture: true, passive: true };
    const end = (event) => {
      if (event.pointerId !== pointer)
        return;
      pointer = void 0;
      sync();
    };
    view.addEventListener("pointerup", end, options2);
    view.addEventListener("pointercancel", end, options2);
    view.addEventListener("keyup", (event) => {
      if (event.key !== key)
        return;
      key = void 0;
      sync();
    }, options2);
    view.addEventListener("blur", () => {
      pointer = void 0;
      key = void 0;
      hovered = false;
      sync();
    }, { signal: attention.signal, passive: true });
  }
  function sync() {
    if (disposed)
      return;
    attend();
    if (failed)
      return;
    try {
      update();
    } catch {
      failed = true;
      drop();
      dropShadow();
    }
  }
  const owns = (event) => {
    for (const node of event.composedPath()) {
      if (node === host)
        return true;
      if (node instanceof view.Element && node.parentElement === host && node.classList.contains("m-card-action"))
        return true;
      if (node instanceof view.Element && node.matches(nested))
        return false;
    }
    return false;
  };
  const listen = (node, type, callback, capture = false) => node.addEventListener(type, callback, {
    signal: abort.signal,
    capture,
    passive: true
  });
  const hovering = (event) => event.pointerType !== "touch";
  listen(host, "pointerenter", (event) => {
    if (!hovering(event) || blocked() || hovered)
      return;
    hovered = true;
    place(event);
    sync();
  });
  listen(host, "pointerleave", (event) => {
    if (!hovering(event))
      return;
    hovered = false;
    sync();
  });
  listen(host, "pointerdown", (event) => {
    if (blocked() || pointer !== void 0 || !event.isPrimary || event.button !== 0)
      return;
    if (!owns(event))
      return;
    if (!hovered)
      place(event);
    pointer = event.pointerId;
    sync();
  });
  listen(host, "keydown", (event) => {
    if (event.repeat || key || blocked() || ![" ", "Enter"].includes(event.key) || !owns(event))
      return;
    key = event.key;
    sync();
  }, true);
  listen(host, "focusin", (event) => {
    const target = event.target;
    focused = target instanceof view.Element && (target === host || target.classList.contains("m-card-action")) && target.matches(":focus-visible");
    sync();
  });
  listen(host, "focusout", () => {
    focused = false;
    key = void 0;
    sync();
  });
  return {
    refresh: sync,
    dispose() {
      if (disposed)
        return;
      disposed = true;
      abort.abort();
      attention == null ? void 0 : attention.abort();
      drop();
      dropShadow();
    }
  };
}
function attachWebPress(target, runtime, enabled, scale, applicationSurface = () => false) {
  const window = target.ownerDocument.defaultView;
  const document2 = target.ownerDocument;
  const abort = new window.AbortController();
  let layered = false;
  let loading2 = false;
  const prepareLayer = () => {
    if (layered || loading2 || !applicationSurface())
      return;
    if (isMotionFeatureInstalled("engine")) {
      prepareMotionRuntime(runtime);
      layered = true;
      return;
    }
    loading2 = true;
    void import("@rafaelaugusto/jolt/web/engine").then(({ fullEngine }) => {
      loading2 = false;
      if (disposed || !applicationSurface() || !target.isConnected)
        return;
      fullEngine(runtime);
      layered = true;
      if (pressed && !blocked())
        apply();
    }, () => {
      loading2 = false;
    });
  };
  const reset = () => {
    runtime.animate(target, { scale: 1 }, { duration: 0, ...layered ? { layer: "mavis-press" } : {} });
  };
  let pointer;
  let key;
  let pressed = false;
  let used = false;
  let disposed = false;
  let playback;
  let geometry;
  const releaseGeometry = () => {
    geometry == null ? void 0 : geometry.dispose();
    geometry = void 0;
  };
  const observeGeometry = () => {
    prepareLayer();
    if (geometry)
      return;
    if (!used)
      runtime.set(target, { scale: 1 });
    geometry = runtime.observeGeometry(target);
  };
  if (applicationSurface())
    observeGeometry();
  const blocked = () => !enabled() || Boolean(target.closest('[inert], [aria-disabled="true"]'));
  const ownsAction = (node) => node === target || node instanceof window.Element && node.parentElement === target && node.classList.contains("m-card-action");
  const apply = () => {
    const recipe = pressMotion(scale())[pressed ? "pressed" : "released"];
    observeGeometry();
    if (applicationSurface() && !layered)
      return;
    used = true;
    const handle = runtime.animate(target, recipe[0], layered ? { ...recipe[1], layer: "mavis-press" } : recipe[1]);
    playback = handle;
    if (!pressed)
      void handle.finished.then((finished) => {
        if (!finished || disposed || pressed || playback !== handle)
          return;
        if (applicationSurface())
          return;
        releaseGeometry();
        runtime.release(target);
        used = false;
      });
  };
  let session;
  function releaseSession() {
    session == null ? void 0 : session.abort();
    session = void 0;
    pointer = void 0;
    key = void 0;
  }
  const cancel = () => {
    releaseSession();
    if (!pressed)
      return;
    pressed = false;
    apply();
  };
  const start = () => {
    session = new window.AbortController();
    const options = { signal: session.signal, capture: true, passive: true };
    window.addEventListener("blur", cancel, { ...options, capture: false });
    document2.addEventListener("visibilitychange", () => {
      if (document2.hidden)
        cancel();
    }, options);
    if (key) {
      window.addEventListener("keyup", (event) => {
        if (event.key === key)
          cancel();
      }, options);
      target.addEventListener("blur", cancel, options);
    } else {
      const end = (event) => {
        if (event.pointerId === pointer)
          cancel();
      };
      window.addEventListener("pointerup", end, options);
      window.addEventListener("pointercancel", end, options);
      target.addEventListener("lostpointercapture", end, { ...options, capture: false });
      target.addEventListener("pointerleave", (event) => {
        if (event.pointerType === "mouse")
          end(event);
      }, { ...options, capture: false });
      window.addEventListener("pointermove", (event) => {
        if (event.pointerId === pointer && !(event.buttons & 1))
          cancel();
      }, options);
      document2.addEventListener("scroll", (event) => {
        if (event.target === document2 || event.target instanceof window.Node && event.target.contains(target))
          cancel();
      }, options);
    }
    pressed = true;
    apply();
  };
  target.addEventListener("pointerdown", (event) => {
    if (event.defaultPrevented || blocked() || pressed || !event.isPrimary || event.button !== 0)
      return;
    for (const node of event.composedPath()) {
      if (ownsAction(node))
        break;
      if (node instanceof window.Element && node.matches('button, a[href], input, select, textarea, [contenteditable], [role="button"]'))
        return;
    }
    pointer = event.pointerId;
    start();
  }, { signal: abort.signal, passive: true });
  target.addEventListener("keydown", (event) => {
    if (!ownsAction(event.target) || event.defaultPrevented || event.repeat || event.isComposing || blocked() || pressed || ![" ", "Enter"].includes(event.key))
      return;
    key = event.key;
    start();
  }, { signal: abort.signal, passive: true, capture: true });
  return {
    observeGeometry,
    refresh() {
      if (blocked()) {
        pressed = false;
        releaseSession();
        if (used) {
          reset();
          if (!applicationSurface()) {
            runtime.release(target);
            used = false;
            playback = void 0;
            releaseGeometry();
          }
        }
      } else if (pressed)
        apply();
    },
    dispose() {
      disposed = true;
      releaseSession();
      abort.abort();
      if (used && target.isConnected)
        reset();
      releaseGeometry();
    }
  };
}
function usePressFeedback(enabled, theme, surface, motionEnabled = enabled, layers) {
  const element = shallowRef$1(null);
  const context = useMotionContext();
  let attached;
  let runtime;
  let feedback;
  let unbind;
  let application;
  let light;
  let detach;
  const illuminate = () => {
    light == null ? void 0 : light.dispose();
    light = void 0;
    const options = layers == null ? void 0 : layers.light();
    const host = runtime, target = attached;
    if (!options || !host || !target)
      return;
    light = attachPointerLight(host, target, enabled, {
      ...options,
      onState: (state) => {
        var _a;
        return (_a = layers == null ? void 0 : layers.onState) == null ? void 0 : _a.call(layers, state, host, target);
      }
    });
  };
  const release = () => {
    const cleanup = unbind, press = feedback, host = runtime, target = attached, lit = light, detached = detach;
    light = void 0;
    detach = void 0;
    unbind = void 0;
    application = void 0;
    feedback = void 0;
    attached = void 0;
    runtime = void 0;
    const errors = [];
    for (const dispose of [
      cleanup,
      detached,
      () => lit == null ? void 0 : lit.dispose(),
      () => press == null ? void 0 : press.dispose(),
      () => {
        if (target)
          host == null ? void 0 : host.release(target);
      }
    ]) {
      try {
        dispose == null ? void 0 : dispose();
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length)
      throw motionCleanupError(errors, "Web motion presentation cleanup failed.");
  };
  const bind2 = () => {
    unbind == null ? void 0 : unbind();
    unbind = void 0;
    const target = element.value;
    const current = runtime;
    if (target && current && (surface == null ? void 0 : surface())) {
      try {
        feedback == null ? void 0 : feedback.observeGeometry();
        application = webMotionSurface(current, target, motionEnabled);
        unbind = bindMotionSurface(surface(), application.adapter);
      } catch (error) {
        release();
        throw error;
      }
    }
  };
  useConnectedMotion(element, context, (host, target) => {
    var _a;
    runtime = host;
    attached = target;
    try {
      feedback = attachWebPress(target, runtime, enabled, () => theme.value.motion, () => Boolean(surface == null ? void 0 : surface()));
      bind2();
      detach = (_a = layers == null ? void 0 : layers.onAttach) == null ? void 0 : _a.call(layers, host, target);
      illuminate();
    } catch (error) {
      release();
      throw error;
    }
    return release;
  });
  watch$1([enabled, () => theme.value.motion], () => feedback == null ? void 0 : feedback.refresh(), {
    flush: "pre"
  });
  if (layers) {
    watch$1(() => {
      var _a;
      return (_a = layers.light()) == null ? void 0 : _a.className;
    }, illuminate, { flush: "post" });
    watch$1(enabled, () => light == null ? void 0 : light.refresh(), { flush: "post" });
  }
  watch$1(() => surface == null ? void 0 : surface(), bind2, { flush: "post" });
  watch$1(motionEnabled, () => application == null ? void 0 : application.refresh(), { flush: "sync" });
  onBeforeUnmount(release);
  return {
    onVnodeMounted: (vnode) => {
      element.value = vnode.el;
    },
    onVnodeBeforeUnmount: () => {
      element.value = null;
      release();
    }
  };
}
function navigationAttrs(options, disabled, activate, fail) {
  const href = linkDestination(options.href);
  return {
    href: disabled ? void 0 : href,
    role: "link",
    target: options.target,
    rel: linkRel(options.target ?? "_self", options.rel),
    tabindex: disabled ? -1 : void 0,
    "aria-disabled": disabled || void 0,
    onClick(event) {
      if (disabled) {
        event.preventDefault();
        return;
      }
      if (event.defaultPrevented)
        return;
      activate();
      if (!options.navigate || options.target && options.target !== "_self" || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      event.preventDefault();
      try {
        Promise.resolve(options.navigate(href)).catch(fail);
      } catch (error) {
        fail(error);
      }
    }
  };
}
const LoadingDecoration = /* @__PURE__ */ defineAsyncComponent(() => import("./LoadingDecoration.Bcg0FKrW.js").then((module) => module.LoadingDecoration));
const MButton = /* @__PURE__ */ createButton(useIconContent);
function createButton(icons) {
  return defineComponent$1({
    name: "MButton",
    inheritAttrs: false,
    props: buttonProps,
    emits: actionEmits,
    slots: Object,
    setup(props, { attrs, slots, emit }) {
      useButtonAction();
      const { theme } = useMavisTheme();
      const navigation = useNavigationOptions(props);
      const renderIcon = icons == null ? void 0 : icons();
      const enabled = () => !props.disabled && !props.loading;
      let stage;
      let before;
      let resizing;
      let sized = false;
      let resizeGeneration = 0;
      let labelled = props.loading;
      const lifecycle = usePressFeedback(enabled, theme, () => props.motionSurface, void 0, {
        light: () => ({ className: "m-button-glow" }),
        onState(state, runtime, host) {
          const owned = stage == null ? void 0 : stage.owned;
          if (!owned)
            return;
          const press = pressMotion(theme.value.motion);
          for (const icon of owned)
            if (!icon.isConnected) {
              runtime.release(icon);
              owned.delete(icon);
            }
          for (const icon of host.querySelectorAll(":scope > [data-m-icon]")) {
            owned.add(icon);
            runtime.animate(icon, buttonIconPose(icon.dataset.mIcon, state), state === "press" ? press.pressed[1] : press.released[1]);
          }
        },
        onAttach(runtime, host) {
          const owned = /* @__PURE__ */ new Set();
          stage = { runtime, host, owned };
          return () => {
            stage = void 0;
            before = void 0;
            resizing == null ? void 0 : resizing.stop({ restore: true });
            release(host);
            for (const element of owned) {
              runtime.release(element);
              if (element.classList.contains("m-button-ghost"))
                element.remove();
            }
            owned.clear();
          };
        }
      });
      const shrink = useLayoutShrink();
      function measure(host) {
        const view = host.ownerDocument.defaultView;
        const box = host.getBoundingClientRect();
        const scale = host.offsetWidth ? box.width / host.offsetWidth : 0;
        const label2 = host.querySelector(":scope > .m-button-label") ?? [...host.childNodes].find((node) => {
          var _a;
          return node.nodeType === 3 && ((_a = node.textContent) == null ? void 0 : _a.trim());
        });
        const range = host.ownerDocument.createRange();
        if (label2)
          range.selectNodeContents(label2);
        const text = label2 ? range.getBoundingClientRect() : void 0;
        return {
          width: parseFloat(view.getComputedStyle(host).width),
          label: (text == null ? void 0 : text.width) && scale ? {
            text: label2.textContent ?? "",
            x: (text.left + text.width / 2 - box.left - box.width / 2) / scale,
            y: (text.top + text.height / 2 - box.top - box.height / 2) / scale,
            width: text.width / scale,
            height: text.height / scale
          } : void 0
        };
      }
      function handOver(from) {
        if (!stage)
          return;
        const { runtime, host, owned } = stage;
        const motion = theme.value.motion;
        const view = host.ownerDocument.defaultView;
        const label2 = host.querySelector(":scope > .m-button-label");
        if (from.label && from.label.text !== ((label2 == null ? void 0 : label2.textContent) ?? "")) {
          const ghost = host.ownerDocument.createElement("span");
          ghost.className = "m-button-ghost";
          ghost.setAttribute("aria-hidden", "true");
          ghost.dataset.label = from.label.text;
          ghost.style.left = `calc(50% + ${from.label.x - from.label.width / 2}px)`;
          ghost.style.top = `calc(50% + ${from.label.y - from.label.height / 2}px)`;
          ghost.style.width = `${from.label.width}px`;
          ghost.style.minHeight = `${from.label.height}px`;
          host.append(ghost);
          owned.add(ghost);
          const leave = runtime.animate(ghost, { opacity: [1, 0], y: [0, -motion.enterOffset] }, { duration: motion.exitDuration * 1.5, ease: motion.ease });
          void leave.finished.then(() => {
            if (!owned.delete(ghost))
              return;
            runtime.release(ghost);
            ghost.remove();
          });
          if (label2) {
            owned.add(label2);
            runtime.set(label2, { opacity: 0, y: motion.enterOffset });
            const geometry = runtime.observeGeometry(label2);
            const arrive = runtime.animate(label2, { opacity: 1, y: 0 }, {
              type: "spring",
              duration: motion.enterDuration * 2.2,
              bounce: motion.releaseBounce * 0.6
            });
            void arrive.finished.then(() => {
              geometry.dispose();
              if (!owned.delete(label2))
                return;
              runtime.release(label2);
            });
          }
        }
        const width = parseFloat(view.getComputedStyle(host).width);
        const { style } = host;
        if (Math.abs(width - from.width) < 0.5 || resizing || style.width || style.overflow || style.whiteSpace)
          return;
        sized = true;
        style.width = `${from.width}px`;
        style.overflow = "clip";
        style.whiteSpace = "nowrap";
        const generation = ++resizeGeneration;
        const settle = () => {
          if (generation === resizeGeneration)
            release(host);
        };
        void import("./button-size.DFg7FDqN.js").then((n) => n.b).then(({ animateSize }) => {
          if (generation !== resizeGeneration || (stage == null ? void 0 : stage.host) !== host || !host.isConnected) {
            settle();
            return;
          }
          resizing = animateSize(runtime, host, { width: "auto" }, componentMotion(theme.value, "layout"));
          return resizing.finished;
        }).then(settle, settle);
      }
      function release(host) {
        resizeGeneration++;
        resizing = void 0;
        if (!sized)
          return;
        sized = false;
        for (const name of ["width", "overflow", "white-space"])
          host.style.removeProperty(name);
      }
      watch$1(() => props.loading ? props.loadingText : false, () => {
        before = stage ? measure(stage.host) : void 0;
        if (sized && stage) {
          resizing == null ? void 0 : resizing.stop({ restore: true });
          release(stage.host);
        }
      }, { flush: "pre" });
      onUpdated(() => {
        const from = before;
        before = void 0;
        if (!from)
          return;
        try {
          handOver(from);
        } catch {
          if (stage)
            release(stage.host);
        }
      });
      return () => {
        var _a, _b, _c;
        const { colors, control } = theme.value;
        const tokens = theme.value.components.button;
        const family = fontFamily(tokens.fontFamily ?? theme.value.typography.body.fontFamily, "web");
        const size = control[props.size];
        const primary = props.variant === "primary";
        const text = props.loading ? props.loadingText : props.text ?? textContent((_a = slots.default) == null ? void 0 : _a.call(slots));
        const leading = buttonContent((_b = slots.leading) == null ? void 0 : _b.call(slots));
        const trailing = buttonContent((_c = slots.trailing) == null ? void 0 : _c.call(slots));
        const composed = Boolean(slots.leading || slots.trailing);
        const indicator = props.loading && props.loadingIndicator !== "none";
        const hasIcon = Boolean(composed || props.icon || props.trailingIcon || indicator);
        checkIconOnly(text, hasIcon, props.accessibilityLabel);
        const iconSize = iconSizes[props.size];
        const paddingX = hasIcon && !text ? Math.round((size.height - iconSize) / 2) : size.padding;
        if (props.loading)
          labelled = true;
        const label2 = () => h$1("span", {
          class: "m-button-label",
          style: { minWidth: 0, maxWidth: "100%", overflowWrap: "break-word" }
        }, text);
        const span = (name) => {
          if (!name || !renderIcon)
            return null;
          const icon = renderIcon(name, iconSize);
          return h$1("span", {
            class: "m-icon",
            "aria-hidden": "true",
            "data-m-icon": name,
            style: {
              fontFamily: icon.fontFamily,
              fontSize: `${iconSize}px`,
              width: `${iconSize}px`,
              height: `${iconSize}px`,
              lineHeight: 1,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0
            }
          }, icon.content);
        };
        return h$1(props.href === void 0 ? "button" : "a", mergeProps$1(lifecycle, {
          class: "m-button",
          style: {
            boxSizing: "border-box",
            display: "inline-flex",
            flexWrap: composed ? "wrap" : void 0,
            alignItems: "center",
            justifyContent: "center",
            gap: hasIcon ? "8px" : void 0,
            minHeight: `${size.height}px`,
            padding: `var(--m-button-padding-y, ${tokens.paddingY}px) var(--m-button-padding-x, ${paddingX}px)`,
            fontSize: `var(--m-button-font-size, ${size.fontSize}px)`,
            fontWeight: `var(--m-button-font-weight, ${tokens.fontWeight})`,
            fontFamily: `var(--m-button-font-family, ${family})`,
            lineHeight: `var(--m-button-line-height, ${tokens.lineHeight})`,
            backgroundColor: primary ? colors.primary : props.variant === "secondary" ? colors.elevated : "transparent",
            color: primary ? colors.onPrimary : colors.text,
            borderRadius: `var(--m-button-radius, ${resolveRadius(theme.value, tokens.radius)}px)`,
            boxShadow: `var(--m-button-shadow, ${shadowStyle(theme.value.elevation[tokens.elevation])})`,
            border: 0,
            margin: 0,
            textDecoration: "none",
            filter: props.disabled ? "opacity(0.45)" : void 0,
            flexGrow: nonNegative(props.grow, "grow"),
            flexShrink: nonNegative(props.shrink ?? shrink.value, "shrink"),
            minWidth: "44px",
            "--m-focus": colors.primary,
            "--m-light-color": primary ? colors.onPrimary : colors.primary,
            "--m-light-strength": primary ? 0.2 : 0.14
          }
        }, webAttrs({ ...attrs, ...viewAttrs(props) }), {
          type: props.href === void 0 ? props.type : void 0,
          name: props.name,
          value: props.value,
          form: props.form,
          disabled: props.href === void 0 ? props.disabled : void 0,
          "aria-disabled": props.disabled || props.loading || void 0,
          "aria-busy": props.loading || void 0,
          onClick: (event) => {
            if (props.disabled || props.loading) {
              event.preventDefault();
              return;
            }
            if (props.href === void 0 && !event.defaultPrevented)
              emit("click");
          }
        }, props.href === void 0 ? {} : navigationAttrs(navigation(), props.disabled || props.loading, () => emit("click"), (error) => emit("error", error))), hasIcon ? [
          ...indicator ? [
            h$1(LoadingDecoration, {
              kind: props.loadingIndicator,
              width: iconSize,
              height: iconSize,
              size: iconSize,
              color: primary ? colors.onPrimary : colors.text,
              radius: "none"
            })
          ] : [],
          slots.leading ? h$1("span", { class: "m-button-adornment", "aria-hidden": "true", inert: "" }, [
            h$1(ButtonAdornment, {}, { default: () => leading })
          ]) : span(props.icon),
          text ? label2() : null,
          slots.trailing ? h$1("span", { class: "m-button-adornment", "aria-hidden": "true", inert: "" }, [
            h$1(ButtonAdornment, {}, { default: () => trailing })
          ]) : span(props.trailingIcon)
        ] : labelled && text ? [label2()] : text);
      };
    }
  });
}
function useComponentPaint(element, values, kind = "selection") {
  const { theme } = useMavisTheme();
  useConnectedMotion(element, useMotionContext(), (runtime, target) => {
    let playback = runtime.animate(target, values(), { duration: 0 });
    const display = target.ownerDocument.defaultView.getComputedStyle(target).display;
    const geometry = ["inline", "none", "contents"].includes(display) ? void 0 : runtime.observeGeometry(target);
    const off = watch$1(values, () => {
      if (!target.isConnected)
        return;
      playback = runtime.animate(target, values(), componentMotion(theme.value, kind));
    }, { deep: true, flush: "post" });
    return () => {
      off();
      playback.stop();
      runtime.release(target);
      geometry == null ? void 0 : geometry.dispose();
    };
  });
}
function useElementMoment(element, source2, pick = "bump", appear, appearDelay = () => 0) {
  const { theme } = useMavisTheme();
  useConnectedMotion(element, useMotionContext(), (runtime, target) => {
    let playback;
    runtime.set(target, { scale: 1 });
    const geometry = runtime.observeGeometry(target);
    function play(kind, delay = 0) {
      const { keyframes, transition } = momentMotion(theme.value, kind);
      playback = runtime.animate(target, keyframes, delay ? { ...transition, delay } : transition);
    }
    const off = watch$1(source2, (value, previous) => {
      const kind = typeof pick === "function" ? pick(value, previous) : pick;
      if (kind)
        play(kind);
    }, { flush: "post" });
    return () => {
      off();
      playback == null ? void 0 : playback.stop();
      runtime.release(target);
      geometry.dispose();
    };
  });
}
let ready;
let loading;
function registerFieldSize(animate) {
  ready = animate;
}
function fieldSize() {
  if (!ready && !loading)
    loading = import("./button-size.DFg7FDqN.js").then((n) => n.b).then((module) => registerFieldSize(module.animateSize), () => {
      loading = void 0;
    });
  return ready;
}
const FieldMessage = defineComponent$1({
  name: "MavisFieldMessage",
  inheritAttrs: false,
  props: fieldMessageProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme();
    const context = useMotionContext();
    const copies = useFieldMessage(props);
    const box = ref$1();
    let lease;
    let size;
    let from;
    let mounted = false;
    const live = () => {
      var _a;
      return (_a = copies.value.find((copy) => !copy.leaving)) == null ? void 0 : _a.key;
    };
    watch$1(live, () => {
      const element = box.value;
      from = size || !fieldSize() ? void 0 : (element == null ? void 0 : element.isConnected) ? parseFloat(getComputedStyle(element).height) : 0;
    }, { flush: "pre" });
    watch$1(live, (key) => {
      const element = box.value;
      const start = from;
      from = void 0;
      if (!mounted || !(element == null ? void 0 : element.isConnected))
        return;
      const animateSize = fieldSize();
      if (!animateSize || !size && start === void 0)
        return;
      lease ?? (lease = context.acquire(element.ownerDocument));
      if (!size && start !== void 0 && Number.isFinite(start))
        element.style.height = `${start}px`;
      try {
        const operation = animateSize(lease.runtime, element, { height: "auto" }, motionRecipe(theme.value, key === void 0 ? "exit" : "enter").transition);
        size = operation;
        const settle = () => {
          if (size !== operation)
            return;
          size = void 0;
          element.style.removeProperty("height");
        };
        void operation.finished.then(settle, settle);
      } catch {
        element.style.removeProperty("height");
      }
    }, { flush: "post" });
    onMounted(() => {
      mounted = true;
      if (props.text)
        fieldSize();
    });
    onBeforeUnmount(() => {
      size == null ? void 0 : size.stop({ restore: true });
      size = void 0;
      lease == null ? void 0 : lease.release();
      lease = void 0;
    });
    return () => {
      if (!copies.value.length)
        return null;
      const gap = resolveSpace(theme.value, props.gap);
      return h$1("div", {
        ref: box,
        class: "m-field-message",
        style: {
          position: "relative",
          overflow: "clip",
          minWidth: 0,
          marginTop: gap ? `-${gap}px` : void 0
        }
      }, copies.value.map((copy) => h$1(MText, mergeProps$1(attrs, {
        key: copy.key,
        as: "p",
        id: copy.leaving ? void 0 : props.id,
        text: copy.value.text,
        variant: props.variant,
        tone: copy.value.tone,
        motionSurface: copy.surface,
        accessibilityHidden: copy.leaving || void 0,
        style: {
          paddingTop: gap ? `${gap}px` : void 0,
          ...copy.leaving ? { position: "absolute", top: 0, insetInline: 0 } : {}
        }
      }))));
    };
  }
});
const editorEvent = /^on(?:Beforeinput|Input|Change|Invalid|Keydown|Keyup|Keypress|Compositionstart|Compositionupdate|Compositionend)(?:Once|Capture|Passive)*$/;
function inputAttrs(attrs) {
  const editor = {};
  const wrapper = {};
  for (const [name, value] of Object.entries(attrs)) {
    const target = name.startsWith("aria-") || editorEvent.test(name) ? editor : wrapper;
    target[name] = value;
  }
  return { editor, wrapper };
}
function describedBy(value, message) {
  const ids = typeof value === "string" ? value.trim().split(/\s+/).filter(Boolean) : [];
  if (message)
    ids.push(message);
  return [...new Set(ids)].join(" ") || void 0;
}
function useHydrationEdit(read, adopt) {
  const instance = getCurrentInstance();
  let edit;
  const mounted = shallowRef$1(false);
  onBeforeMount(() => {
    const root = instance.vnode.el;
    if ((root == null ? void 0 : root.nodeType) === 1)
      edit = read(root);
  });
  onMounted(() => {
    if (edit !== void 0)
      adopt(edit);
    mounted.value = true;
  });
  return () => mounted.value ? void 0 : edit;
}
const InputGlyph = /* @__PURE__ */ createIconGlyph();
const Input = defineComponent$1({
  name: "MInput",
  inheritAttrs: false,
  props: inputProps,
  emits: inputEmits,
  setup(props, { attrs, emit, expose }) {
    useButtonAction();
    const instance = getCurrentInstance();
    const { theme } = useMavisTheme();
    const decoration = inject$1(inputDecorationKey, void 0);
    const shrink = useLayoutShrink();
    const generatedId = `m-input-${useId()}`;
    const editor = ref$1();
    const actionButton = ref$1();
    const focused = ref$1(false);
    const field = ref$1();
    const ring = ref$1();
    const floating = ref$1();
    const fieldHeight = ref$1();
    const rtl = ref$1(false);
    useComponentPaint(ring, () => focusRingPose(focused.value));
    useElementMoment(field, () => props.error, (error, previous) => {
      var _a;
      return error && !previous && !((_a = field.value) == null ? void 0 : _a.contains(document.activeElement)) ? "shake" : false;
    });
    function labelPose() {
      const tokens = theme.value.components.input;
      const value = hydrationEdit() ?? props.modelValue;
      return floatingLabelPose({
        raised: focused.value || value !== "",
        fieldHeight: fieldHeight.value ?? Math.max(theme.value.control.md.height, props.trailingAction ? inputActionSize + 8 : 0),
        fontSize: tokens.fontSize ?? theme.value.typography.body.fontSize,
        raisedFontSize: theme.value.typography.caption.fontSize,
        lineHeight: tokens.lineHeight,
        inset: props.icon ? iconSizes.md + 10 : 0,
        multiline: props.multiline,
        paddingY: tokens.paddingY,
        border: 1
      });
    }
    let anchor;
    const labelAnchor = () => anchor ?? (anchor = labelPose());
    useComponentPaint(floating, () => floatingLabelOffset(labelAnchor(), labelPose(), rtl.value));
    const hydrationEdit = useHydrationEdit((root) => {
      const field2 = root.querySelector(".m-input-editor");
      if (field2 && !props.disabled && !props.readonly && field2.defaultValue === props.modelValue && field2.value !== field2.defaultValue) {
        field2.defaultValue = field2.value;
        return field2.value;
      }
    }, (value) => emit("update:modelValue", value));
    watch$1(() => props.type, () => {
      const field2 = editor.value;
      if (!field2 || document.activeElement !== field2 || field2.selectionStart === null)
        return;
      const start = field2.selectionStart, end = field2.selectionEnd, direction = field2.selectionDirection;
      void nextTick$1(() => {
        if (editor.value !== field2 || document.activeElement !== field2 || field2.selectionStart === null)
          return;
        field2.setSelectionRange(start, end, direction ?? void 0);
      });
    }, { flush: "pre" });
    let observer;
    let observed;
    let width = 0;
    let frame;
    let measured = "";
    function resize() {
      const field2 = editor.value;
      if (!field2 || field2.tagName !== "TEXTAREA")
        return;
      const key = JSON.stringify([
        field2.value,
        field2.clientWidth,
        props.rows,
        theme.value.typography.body.fontSize,
        theme.value.components.input
      ]);
      if (key === measured)
        return;
      measured = key;
      field2.style.height = "auto";
      field2.style.height = `${field2.scrollHeight + 2}px`;
    }
    function measureField() {
      if (!props.floatingLabel || !editor.value)
        return;
      const height = editor.value.offsetHeight;
      if (height && height !== fieldHeight.value)
        fieldHeight.value = height;
      const direction = getComputedStyle(editor.value).direction === "rtl";
      if (direction !== rtl.value)
        rtl.value = direction;
    }
    function observe() {
      if (editor.value)
        editor.value.defaultValue = props.modelValue;
      if (editor.value !== observed) {
        observer == null ? void 0 : observer.disconnect();
        observed = editor.value;
        measured = "";
        width = 0;
        if (observed && props.multiline)
          observer == null ? void 0 : observer.observe(observed);
      }
      resize();
      measureField();
    }
    onMounted(() => {
      if (typeof document !== "undefined")
        focused.value = editor.value === document.activeElement;
      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(([entry]) => {
          if (!entry || entry.contentRect.width === width)
            return;
          width = entry.contentRect.width;
          if (frame !== void 0)
            cancelAnimationFrame(frame);
          frame = requestAnimationFrame(() => {
            frame = void 0;
            resize();
          });
        });
      }
      observe();
    });
    onUpdated(observe);
    onBeforeUnmount(() => {
      observer == null ? void 0 : observer.disconnect();
      if (frame !== void 0)
        cancelAnimationFrame(frame);
    });
    watch$1(() => props.disabled, (disabled) => {
      var _a;
      if (disabled)
        (_a = editor.value) == null ? void 0 : _a.blur();
    });
    expose({
      focusAction: () => {
        var _a, _b, _c, _d;
        if (props.disabled || props.readonly || ((_a = props.trailingAction) == null ? void 0 : _a.disabled))
          return;
        (_d = (_c = (_b = actionButton.value) == null ? void 0 : _b.$el) == null ? void 0 : _c.focus) == null ? void 0 : _d.call(_c, { preventScroll: true });
      },
      focus: () => {
        var _a;
        if (!props.disabled)
          (_a = editor.value) == null ? void 0 : _a.focus();
      },
      blur: () => {
        var _a;
        return (_a = editor.value) == null ? void 0 : _a.blur();
      }
    });
    return () => {
      validateInput(props);
      const { colors, radius, typography, control, space } = theme.value;
      const id = props.id ?? generatedId;
      const message = props.error || props.helperText;
      const forwarded = inputAttrs(attrs);
      const text = props.type === "text" || props.type === "search";
      const border = props.error ? colors.danger : focused.value ? colors.primary : colors.border;
      const tokens = theme.value.components.input;
      const fontSize = tokens.fontSize ?? typography.body.fontSize;
      const family = fontFamily(tokens.fontFamily ?? typography.body.fontFamily, "web");
      const action = props.trailingAction;
      const float = props.floatingLabel;
      const raised = focused.value || (hydrationEdit() ?? props.modelValue) !== "";
      const at = float ? labelAnchor() : void 0;
      const background = props.readonly ? colors.elevated : colors.surface;
      const label2 = h$1("label", float ? {
        ref: floating,
        for: id,
        class: "m-input-float",
        "data-raised": raised ? "" : void 0,
        style: {
          position: "absolute",
          top: `${at.center - at.fontSize * tokens.lineHeight / 2}px`,
          insetInlineStart: `calc(var(--m-input-padding-x, ${tokens.paddingX}px) - 4px + ${at.inset}px)`,
          maxWidth: `calc(100% - 2 * var(--m-input-padding-x, ${tokens.paddingX}px))`,
          boxSizing: "border-box",
          padding: "0 4px",
          overflow: "hidden",
          whiteSpace: "nowrap",
          textOverflow: "ellipsis",
          pointerEvents: "none",
          color: props.error ? colors.danger : focused.value ? colors.primary : colors.muted,
          // Only the half below the border needs the field's color to cut through it.
          background: `linear-gradient(transparent calc(50% - 1px), ${background} calc(50% - 1px))`,
          fontFamily: `var(--m-input-font-family, ${family})`,
          fontSize: `${at.fontSize}px`,
          fontWeight: raised ? "600" : tokens.fontWeight,
          lineHeight: tokens.lineHeight
        }
      } : {
        for: id,
        style: {
          color: colors.text,
          fontSize: `${typography.caption.fontSize}px`,
          fontWeight: "600",
          lineHeight: 1.4
        }
      }, props.label);
      const icon = (name, trailing) => {
        if (!name)
          return null;
        const lent = trailing ? void 0 : decoration == null ? void 0 : decoration.icon;
        return h$1(InputGlyph, {
          name,
          size: "md",
          tone: props.error ? "danger" : "muted",
          motionSurface: lent,
          style: {
            position: "absolute",
            [trailing ? "insetInlineEnd" : "insetInlineStart"]: `var(--m-input-padding-x, ${tokens.paddingX}px)`,
            top: props.multiline ? `var(--m-input-padding-y, ${tokens.paddingY}px)` : lent ? `calc(50% - ${iconSizes.md / 2}px)` : "50%",
            transform: props.multiline || lent ? void 0 : "translateY(-50%)",
            pointerEvents: "none"
          }
        });
      };
      return h$1("div", mergeProps$1({
        class: "m-input",
        style: {
          display: "flex",
          flexDirection: "column",
          gap: `${space.sm}px`,
          minWidth: 0,
          fontFamily: fontFamily(typography.body.fontFamily, "web"),
          flexGrow: nonNegative(props.grow, "grow"),
          flexShrink: nonNegative(props.shrink ?? shrink.value, "shrink"),
          width: length(resolveDimension(props.width)),
          opacity: props.disabled ? 0.5 : 1,
          paddingTop: float ? `${Math.ceil(typography.caption.fontSize * 1.4 / 2)}px` : void 0,
          "--m-input-placeholder": colors.muted
        }
      }, webAttrs({ ...forwarded.wrapper, accessibilityHidden: props.accessibilityHidden })), [
        float ? null : label2,
        h$1("div", {
          ref: field,
          class: "m-input-field",
          style: { position: "relative", display: "flex" }
        }, [
          h$1(props.multiline ? "textarea" : "input", mergeProps$1(forwarded.editor, {
            ref: editor,
            id,
            class: "m-input-editor",
            type: props.multiline ? void 0 : props.type,
            rows: props.multiline ? props.rows : void 0,
            value: hydrationEdit() ?? props.modelValue,
            name: props.name,
            autocomplete: props.autocomplete,
            required: props.required,
            inputmode: props.inputmode,
            form: props.form,
            placeholder: float && !raised ? void 0 : props.placeholder,
            disabled: props.disabled,
            readonly: props.readonly,
            maxlength: props.maxLength,
            autocapitalize: props.autocapitalize ?? (text ? "sentences" : "none"),
            autocorrect: props.autocorrect ?? text ? "on" : "off",
            spellcheck: props.autocorrect ?? text,
            enterkeyhint: props.multiline ? "enter" : props.returnKey,
            "aria-invalid": props.error ? "true" : forwarded.editor["aria-invalid"],
            "aria-describedby": describedBy(forwarded.editor["aria-describedby"], message ? `${id}-message` : void 0),
            style: {
              boxSizing: "border-box",
              width: "100%",
              minWidth: 0,
              minHeight: `${props.multiline ? props.rows * fontSize * tokens.lineHeight + tokens.paddingY * 2 + 2 : Math.max(control.md.height, action ? inputActionSize + 8 : 0)}px`,
              margin: 0,
              paddingTop: `var(--m-input-padding-y, ${tokens.paddingY}px)`,
              paddingBottom: `var(--m-input-padding-y, ${tokens.paddingY}px)`,
              paddingInlineStart: props.icon ? `calc(var(--m-input-padding-x, ${tokens.paddingX}px) + ${iconSizes.md + 10}px)` : `var(--m-input-padding-x, ${tokens.paddingX}px)`,
              paddingInlineEnd: action ? `max(var(--m-input-padding-x, ${tokens.paddingX}px), ${inputActionSize + 12}px)` : props.trailingIcon ? `calc(var(--m-input-padding-x, ${tokens.paddingX}px) + ${iconSizes.md + 10}px)` : `var(--m-input-padding-x, ${tokens.paddingX}px)`,
              border: `1px solid ${border}`,
              borderRadius: `var(--m-input-radius, ${resolveRadius(theme.value, tokens.radius)}px)`,
              outline: "none",
              fontFamily: `var(--m-input-font-family, ${family})`,
              fontSize: `var(--m-input-font-size, ${fontSize}px)`,
              fontWeight: `var(--m-input-font-weight, ${tokens.fontWeight})`,
              lineHeight: `var(--m-input-line-height, ${tokens.lineHeight})`,
              backgroundColor: background,
              color: colors.text,
              caretColor: colors.primary,
              resize: "none",
              overflow: props.multiline ? "hidden" : void 0
            },
            onInput: (event) => {
              if (props.disabled || props.readonly)
                return;
              const value = event.target.value;
              if (value !== props.modelValue)
                emit("update:modelValue", value);
              resize();
            },
            onFocus: () => {
              focused.value = true;
              fieldSize();
              emit("focus");
            },
            onBlur: () => {
              focused.value = false;
              emit("blur");
            },
            onKeydown: (event) => {
              var _a;
              if (event.key === "Escape" && !event.isComposing && event.keyCode !== 229)
                emit("escape");
              if (event.key !== "Enter" || event.defaultPrevented || event.isComposing || event.keyCode === 229 || props.multiline)
                return;
              const listeners = instance.vnode.props;
              if (!(listeners == null ? void 0 : listeners.onSubmit) && !(listeners == null ? void 0 : listeners.onSubmitOnce) && ((_a = editor.value) == null ? void 0 : _a.form))
                return;
              event.preventDefault();
              if (!props.disabled && !props.readonly)
                emit("submit", event.target.value);
            }
          })),
          h$1("span", {
            ref: ring,
            class: "m-input-ring",
            "aria-hidden": "true",
            style: {
              borderColor: border,
              borderRadius: `calc(var(--m-input-radius, ${resolveRadius(theme.value, tokens.radius)}px) + 2px)`
            }
          }),
          float ? label2 : null,
          icon(props.icon, false),
          icon(props.trailingIcon, true),
          action ? h$1(MButton, {
            ref: actionButton,
            class: "m-input-action",
            type: "button",
            icon: action.icon,
            accessibilityLabel: action.label,
            variant: "ghost",
            motionSurface: decoration == null ? void 0 : decoration.action,
            disabled: props.disabled || props.readonly || action.disabled,
            style: {
              position: "absolute",
              insetInlineEnd: "4px",
              // Positioning must not overwrite the Button's Jolt-owned transform on updates.
              top: props.multiline ? "4px" : `calc(50% - ${inputActionSize / 2}px)`,
              height: `${inputActionSize}px`,
              width: `${inputActionSize}px`,
              minHeight: `${inputActionSize}px`,
              padding: 0
            },
            onPointerdown: (event) => {
              if (event.button === 0 && document.activeElement === editor.value)
                event.preventDefault();
            },
            onClick: () => {
              if (!props.disabled && !props.readonly && !action.disabled)
                emit("action");
            }
          }) : null
        ]),
        h$1(FieldMessage, {
          id: `${id}-message`,
          text: message,
          tone: props.error ? "danger" : "muted",
          gap: "sm",
          style: { lineHeight: 1.4 }
        })
      ]);
    };
  }
});
const MInput = Input;
const ChoicePaintSurface = defineComponent$1({
  name: "MavisChoicePaint",
  inheritAttrs: false,
  props: { paint: { type: Object, required: true } },
  setup(props, { slots, attrs }) {
    const element = ref$1();
    const { theme } = useMavisTheme();
    const forcedColors = ref$1(false);
    const initial = {
      position: "absolute",
      inset: "calc(-1 * var(--m-choice-border, 0px))",
      border: "inherit",
      borderRadius: "inherit",
      boxSizing: "border-box",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      ...props.paint
    };
    useConnectedMotion(element, useMotionContext(), (runtime, target) => {
      const forced = target.ownerDocument.defaultView.matchMedia("(forced-colors: active)");
      let playback;
      let geometry;
      function update(instant = false) {
        forcedColors.value = forced.matches;
        if (forced.matches) {
          playback == null ? void 0 : playback.stop();
          playback = void 0;
          runtime.release(target);
          geometry == null ? void 0 : geometry.dispose();
          geometry = void 0;
          for (const key of ["background-color", "border-color", "color"])
            target.style.removeProperty(key);
          return;
        }
        if (!geometry) {
          runtime.set(target, props.paint);
          geometry = runtime.observeGeometry(target);
        }
        const previous = playback;
        playback = runtime.animate(target, props.paint, instant ? { duration: 0 } : choiceMotion(theme.value));
        previous == null ? void 0 : previous.stop();
      }
      const changed = () => update(true);
      forced.addEventListener("change", changed);
      update(true);
      const unwatch = watch$1(() => [props.paint, theme.value.motion], () => update(), { deep: true, flush: "post" });
      return () => {
        unwatch();
        forced.removeEventListener("change", changed);
        playback == null ? void 0 : playback.stop();
        runtime.release(target);
        geometry == null ? void 0 : geometry.dispose();
      };
    });
    return () => {
      var _a;
      return h$1("span", { ...attrs, "aria-hidden": "true" }, [
        h$1("span", {
          ref: element,
          style: {
            ...initial,
            // Vue patches style objects on slot updates. Preserve the paint written by Jolt.
            ...Object.fromEntries(Object.keys(props.paint).map((key) => {
              var _a2, _b;
              return [
                key,
                forcedColors.value ? void 0 : ((_b = (_a2 = element.value) == null ? void 0 : _a2.style) == null ? void 0 : _b[key]) || initial[key]
              ];
            }))
          },
          "data-m-choice-paint": ""
        }, (_a = slots.default) == null ? void 0 : _a.call(slots))
      ]);
    };
  }
});
const ChoiceMoment = defineComponent$1({
  name: "MavisChoiceMoment",
  props: {
    active: Boolean,
    moment: { type: String, required: true }
  },
  setup(props, { slots }) {
    const element = ref$1();
    useElementMoment(element, () => props.active, (active, was) => active && !was ? props.moment : false);
    return () => {
      var _a;
      return h$1("span", { ref: element, "aria-hidden": "true" }, (_a = slots.default) == null ? void 0 : _a.call(slots));
    };
  }
});
const MCheckbox = defineComponent$1({
  name: "MCheckbox",
  inheritAttrs: false,
  props: checkboxProps,
  emits: checkboxEmits,
  setup(props, { attrs, emit }) {
    useButtonAction();
    const { theme } = useMavisTheme();
    const shrink = useLayoutShrink();
    const generatedId = `m-checkbox-${useId()}`;
    useHydrationEdit((root) => {
      const input = root.querySelector(".m-checkbox-input");
      if (input && !props.disabled && input.defaultChecked === props.modelValue && input.checked !== input.defaultChecked)
        return { input, checked: input.checked };
    }, ({ input, checked }) => {
      if (props.indeterminate)
        emit("update:indeterminate", false);
      emit("update:modelValue", checked);
      void nextTick$1(() => {
        if (!alive)
          return;
        input.checked = props.modelValue;
        input.indeterminate = props.indeterminate;
      });
    });
    let alive = true;
    onBeforeUnmount(() => {
      alive = false;
    });
    return () => {
      const { colors, typography, space } = theme.value;
      const id = props.id ?? generatedId;
      const help = [props.helperText, props.indeterminate ? props.indeterminateLabel : ""].filter(Boolean).join(" ");
      return h$1("label", mergeProps$1({
        class: "m-checkbox",
        style: {
          fontFamily: fontFamily(theme.value.typography.body.fontFamily, "web"),
          position: "relative",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: `${space.md}px`,
          boxSizing: "border-box",
          minWidth: 0,
          minHeight: "48px",
          padding: `${space.sm}px 2px`,
          borderRadius: "10px",
          opacity: props.disabled ? 0.45 : 1,
          flexGrow: nonNegative(props.grow, "grow"),
          flexShrink: nonNegative(props.shrink ?? shrink.value, "shrink"),
          width: length(resolveDimension(props.width)),
          color: colors.text,
          fontSize: `${typography.body.fontSize}px`,
          lineHeight: 1.5,
          "--m-focus": colors.primary,
          "--m-checkbox-border": colors.muted,
          "--m-checkbox-fill": colors.primary,
          "--m-checkbox-mark": colors.onPrimary
        }
      }, webAttrs({ ...attrs, accessibilityHidden: props.accessibilityHidden })), [
        h$1("input", {
          id,
          class: "m-checkbox-input",
          type: "checkbox",
          checked: props.modelValue,
          indeterminate: props.indeterminate,
          disabled: props.disabled,
          "aria-label": props.label,
          "aria-checked": props.indeterminate ? "mixed" : props.modelValue,
          "aria-describedby": help ? `${id}-help` : void 0,
          onChange: (event) => {
            const input = event.target;
            if (!props.disabled) {
              const next = props.indeterminate || !props.modelValue;
              if (props.indeterminate)
                emit("update:indeterminate", false);
              emit("update:modelValue", next);
            }
            void nextTick$1(() => {
              if (!alive)
                return;
              input.checked = props.modelValue;
              input.indeterminate = props.indeterminate;
            });
          }
        }),
        h$1(ChoicePaintSurface, {
          class: "m-checkbox-box",
          paint: {
            backgroundColor: props.modelValue || props.indeterminate ? colors.primary : colors.surface,
            borderColor: props.modelValue || props.indeterminate ? colors.primary : colors.muted
          }
        }, () => [
          h$1(ChoiceMoment, {
            class: "m-choice-ring",
            active: props.modelValue || props.indeterminate,
            moment: "ripple"
          }),
          h$1(ChoiceMoment, {
            class: "m-checkbox-pop",
            active: props.modelValue || props.indeterminate,
            moment: "bump"
          }, () => h$1("svg", { class: "m-checkbox-mark", viewBox: "0 0 24 24" }, [
            h$1("path", {
              class: "m-checkbox-check",
              d: "M5.5 12.5l4.5 4.5 8.5-9.5",
              pathLength: 1
            }),
            h$1("path", { class: "m-checkbox-dash", d: "M6.5 12h11", pathLength: 1 })
          ]))
        ]),
        h$1("span", {
          style: {
            flex: "1 1 min-content",
            minWidth: 0,
            overflowWrap: "break-word",
            maxWidth: "100%"
          }
        }, [
          h$1("span", { style: { display: "block", fontWeight: 600 } }, props.label),
          props.helperText ? h$1("span", {
            style: {
              display: "block",
              color: colors.muted,
              fontSize: `${typography.caption.fontSize}px`,
              marginTop: `${space.xs}px`
            }
          }, props.helperText) : null,
          help ? h$1("span", { id: `${id}-help`, class: "m-checkbox-help" }, help) : null
        ])
      ]);
    };
  }
});
function useSliderFeedback(props) {
  const context = useMotionContext();
  let lease;
  const engaged = ref$1(null);
  let timer;
  function engage(thumb) {
    clearTimeout(timer);
    engaged.value = thumb;
  }
  function clear() {
    clearTimeout(timer);
    engaged.value = null;
    lease == null ? void 0 : lease.release();
    lease = void 0;
  }
  function disengage(delay) {
    clearTimeout(timer);
    timer = setTimeout(clear, delay);
  }
  onBeforeUnmount(clear);
  onDeactivated(clear);
  watch$1(() => props.disabled || props.readonly, clear);
  function tick(input) {
    if (!props.hapticOnStep)
      return;
    lease ?? (lease = context.acquire(input.ownerDocument));
    haptic(lease.runtime, "light");
    if (engaged.value === null)
      clear();
  }
  return { engaged, engage, disengage, tick };
}
const SliderBubble = defineComponent$1({
  name: "MavisSliderBubble",
  props: {
    active: Boolean,
    range: Boolean,
    position: { type: Number, required: true },
    text: { type: String, required: true }
  },
  setup(props) {
    const element = ref$1();
    const tilt = ref$1(0);
    let rest;
    watch$1(() => props.position, (position, previous) => {
      if (!props.active)
        return;
      tilt.value = Math.max(-14, Math.min(14, (previous - position) * 220));
      clearTimeout(rest);
      rest = setTimeout(() => {
        tilt.value = 0;
      }, 140);
    });
    onBeforeUnmount(() => clearTimeout(rest));
    useComponentPaint(element, () => ({
      scale: props.active ? 1 : 0.5,
      opacity: props.active ? 1 : 0,
      y: props.active ? 0 : 8,
      rotate: props.active ? tilt.value : 0
    }), "feedback");
    return () => h$1("span", {
      class: "m-range-bubble-anchor",
      "aria-hidden": "true",
      style: {
        insetInlineStart: props.range ? `${props.position * 100}%` : `calc(10px + (100% - 20px) * ${props.position})`
      }
    }, h$1("span", { ref: element, class: props.range ? "m-range-bubble" : "m-slider-bubble" }, props.text));
  }
});
function sliderTicks(steps, upper, lower = -1) {
  if (steps > 20)
    return null;
  return h$1("span", { key: "ticks", class: lower < 0 ? "m-slider-ticks" : "m-range-ticks", "aria-hidden": "true" }, Array.from({ length: steps + 1 }, (_, step) => h$1("i", {
    "data-passed": step > lower && step < upper ? "" : void 0,
    "data-current": step === lower || step === upper ? "" : void 0
  })));
}
const MSlider = defineComponent$1({
  name: "MSlider",
  inheritAttrs: false,
  props: sliderProps,
  emits: sliderEmits,
  setup(props, { attrs, emit }) {
    useButtonAction();
    const { theme } = useMavisTheme();
    const { engaged, engage, disengage, tick } = useSliderFeedback(props);
    const hydrationEdit = useHydrationEdit((root) => {
      const input = root.querySelector(".m-slider");
      const scale = sliderScale(props.min, props.max, props.step);
      if (input && !props.disabled && Number(input.defaultValue) === scale.toNative(props.modelValue) && input.value !== input.defaultValue) {
        input.defaultValue = input.value;
        return input.valueAsNumber;
      }
    }, (index) => emit("update:modelValue", sliderScale(props.min, props.max, props.step).fromNative(index)));
    return () => {
      var _a;
      const scale = sliderScale(props.min, props.max, props.step);
      const index = scale.toNative(props.modelValue);
      const value = scale.fromNative(index);
      const text = ((_a = props.formatValue) == null ? void 0 : _a.call(props, value)) ?? String(value);
      const { colors, typography } = theme.value;
      const { class: className, style, ...rest } = attrs;
      return h$1("span", {
        class: ["m-slider-field", className],
        "data-active": engaged.value !== null && !props.disabled ? "" : void 0,
        style: [
          {
            fontFamily: fontFamily(typography.body.fontFamily, "web"),
            "--m-focus": colors.primary,
            "--m-slider-color": colors.primary,
            "--m-slider-track": colors.muted,
            "--m-slider-surface": colors.surface,
            "--m-slider-on": colors.onPrimary,
            "--m-slider-progress": index / scale.steps
          },
          style
        ]
      }, [
        h$1("input", mergeProps$1({
          class: "m-slider",
          style: { accentColor: colors.primary }
        }, webAttrs({ ...rest, id: props.id, accessibilityHidden: props.accessibilityHidden }), {
          type: "range",
          min: 0,
          max: scale.steps,
          step: 1,
          value: hydrationEdit() ?? index,
          disabled: props.disabled,
          "aria-label": props.label,
          "aria-valuemin": props.min,
          "aria-valuemax": props.max,
          "aria-valuenow": value,
          "aria-valuetext": text,
          onPointerdown: () => engage(0),
          onPointerup: () => disengage(450),
          onPointercancel: () => disengage(0),
          onKeydown: () => engage(0),
          onKeyup: () => disengage(900),
          onBlur: () => disengage(0),
          onInput: (event) => {
            if (props.disabled)
              return;
            const input = event.target;
            const next = scale.fromNative(input.valueAsNumber);
            if (next !== value) {
              tick(input);
              emit("update:modelValue", next);
            }
          }
        })),
        props.ticks ? sliderTicks(scale.steps, index) : null,
        props.showValue ? h$1(SliderBubble, {
          active: engaged.value !== null && !props.disabled,
          position: index / scale.steps,
          text
        }) : null
      ]);
    };
  }
});
function useWebPages(options) {
  const track = ref$1(), current = ref$1(), other = ref$1();
  let runtime;
  let stops = [];
  const turn = usePageTurn(options, {
    width: () => {
      var _a;
      return ((_a = track.value) == null ? void 0 : _a.clientWidth) ?? 0;
    },
    rtl: () => !!track.value && getComputedStyle(track.value).direction === "rtl",
    reduced: () => !runtime || runtime.reducedMotion(),
    stop() {
      for (const stop of stops)
        stop();
      stops = [];
    },
    paint(x, y) {
      if (current.value)
        runtime == null ? void 0 : runtime.set(current.value, { x });
      if (other.value)
        runtime == null ? void 0 : runtime.set(other.value, { x: y });
    },
    settle(from, to, a, b, done) {
      if (!runtime || !current.value)
        return done();
      const slide = (el, start, end) => {
        runtime.set(el, { x: start });
        const animation = runtime.animate(el, { x: [start, end] }, { duration: 210, ease: [0.18, 0.8, 0.28, 1] });
        stops.push(() => animation.stop());
        return animation.finished;
      };
      const all = [slide(current.value, from, to)];
      if (other.value)
        all.push(slide(other.value, a, b));
      void Promise.all(all).then(done);
    }
  });
  useConnectedMotion(track, useMotionContext(), (owner, node) => {
    runtime = owner;
    const geometry = [current, other].map((element) => watch$1(element, (view, _, cleanup) => {
      if (!view)
        return;
      owner.set(view, { x: 0 });
      const observation = owner.observeGeometry(view);
      cleanup(() => {
        observation.dispose();
        owner.release(view);
      });
    }, { immediate: true, flush: "post" }));
    let live = true, dispose;
    void import("./page-input.BvLsQWp4.js").then(({ pageInput }) => {
      if (live)
        dispose = pageInput(owner, node, options.enabled, turn);
    }).catch(() => {
    });
    return () => {
      live = false;
      dispose == null ? void 0 : dispose();
      turn.reset();
      for (const off of geometry)
        off();
      runtime = void 0;
    };
  });
  function render(content, preview, fill = false) {
    const neighbour = turn.adjacent.value;
    return h$1("div", {
      ref: track,
      "data-mavis-pages": "",
      style: {
        ...fill ? { gridRow: 2, gridColumn: 1, minHeight: 0, zIndex: 1 } : {},
        position: "relative",
        overflow: "clip",
        minWidth: 0,
        width: "100%",
        maxWidth: "100%"
      }
    }, [
      h$1("div", {
        ref: current,
        style: fill ? { height: "100%", display: "grid", gridTemplateRows: "minmax(0,1fr)" } : void 0
      }, [content]),
      neighbour != null ? h$1("div", {
        ref: other,
        inert: true,
        "aria-hidden": "true",
        style: {
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          overflow: "hidden"
        }
      }, [preview(neighbour)]) : null
    ]);
  }
  return { render, turn, track };
}
const CalendarDay = defineComponent$1({
  inheritAttrs: false,
  props: {
    tone: { type: String, default: "none" },
    delay: { type: Number, default: 0 },
    today: Boolean
  },
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme();
    const surface = useCalendarDayMotion(() => ({ tone: props.tone, delay: props.delay }));
    const fill = useMotionSurface(() => surface);
    const initial = props.tone === "none" ? void 0 : "painted";
    return () => {
      var _a;
      return h$1("button", {
        ...attrs,
        style: [attrs.style, { position: "relative", backgroundColor: "transparent" }]
      }, [
        h$1("span", {
          ...fill,
          class: "m-date-day-fill",
          "data-initial": initial,
          "aria-hidden": "true",
          style: { backgroundColor: theme.value.colors.primarySoft }
        }),
        h$1("span", { style: { position: "relative" } }, (_a = slots.default) == null ? void 0 : _a.call(slots)),
        props.today ? h$1("span", {
          class: "m-date-today",
          "aria-hidden": "true",
          style: {
            position: "absolute",
            left: "50%",
            bottom: "5px",
            width: "5px",
            height: "5px",
            marginLeft: "-2.5px",
            borderRadius: "50%",
            backgroundColor: theme.value.colors.primary,
            pointerEvents: "none"
          }
        }) : null
      ]);
    };
  }
});
const DateCalendar = defineComponent$1({
  name: "DateCalendar",
  props: dateCalendarProps,
  emits: dateCalendarEmits,
  setup(props, { emit }) {
    const { theme } = useMavisTheme();
    const calendar = useDateCalendar(props, (value) => emit("update:activeDate", value));
    const root = ref$1();
    const days = /* @__PURE__ */ new Map();
    let alive = true;
    function focusDay() {
      void nextTick$1(() => {
        var _a;
        if (alive)
          (_a = days.get(props.activeDate)) == null ? void 0 : _a.focus({ preventScroll: true });
      });
    }
    onMounted(() => {
      if (props.autofocus)
        focusDay();
    });
    onBeforeUnmount(() => {
      alive = false;
      days.clear();
    });
    watch$1(() => props.activeDate, () => {
      var _a, _b;
      if ((_b = (_a = root.value) == null ? void 0 : _a.querySelector("table")) == null ? void 0 : _b.contains(document.activeElement))
        focusDay();
    });
    const pages = useWebPages({
      current: () => props.activeDate.slice(0, 7),
      enabled: () => !props.disabled,
      neighbour: (direction) => calendar.canPage(direction) ? addCivilMonths(props.activeDate, direction).slice(0, 7) : void 0,
      order: (a, b) => a.localeCompare(b),
      select: (month) => calendar.page(month > props.activeDate.slice(0, 7) ? 1 : -1)
    });
    const presentation = useCalendarMotion(() => props.activeDate, () => !!root.value && getComputedStyle(root.value).direction === "rtl");
    const motion = useMotionSurface(() => presentation.grid);
    const heading = useMotionSurface(() => presentation.title);
    const hovered = ref$1(null);
    const inGrid = ref$1(false);
    const preview = () => props.disabled || props.readonly ? null : hovered.value ?? (inGrid.value ? props.activeDate : null);
    return () => {
      const { colors, typography, radius } = theme.value;
      const cells = calendar.cells.value;
      const weeks = Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
      return h$1(MColumn, { gap: "sm" }, {
        default: () => [
          h$1(MRow, { justify: "between", gap: "sm", wrap: true }, {
            default: () => [
              h$1(MButton, {
                icon: "chevron-left",
                variant: "ghost",
                accessibilityLabel: calendar.words.value.previous,
                disabled: props.disabled || !calendar.canPage(-1),
                onClick: () => calendar.page(-1)
              }),
              h$1("h3", {
                ...heading,
                "aria-live": "polite",
                style: {
                  margin: 0,
                  color: colors.text,
                  fontSize: `${typography.body.fontSize}px`,
                  lineHeight: 1.5
                }
              }, calendar.title.value),
              h$1(MButton, {
                icon: "chevron-right",
                variant: "ghost",
                accessibilityLabel: calendar.words.value.next,
                disabled: props.disabled || !calendar.canPage(1),
                onClick: () => calendar.page(1)
              })
            ]
          }),
          pages.render(h$1("div", {
            ref: root,
            class: "m-date-calendar",
            style: { overflowX: "auto", maxWidth: "100%" }
          }, [
            h$1("table", {
              ...motion,
              role: "grid",
              "aria-label": calendar.title.value,
              style: {
                borderCollapse: "separate",
                borderSpacing: 0,
                tableLayout: "fixed",
                width: "100%",
                minWidth: "max(308px, 17.5em)",
                fontFamily: fontFamily(typography.body.fontFamily, "web"),
                fontSize: `${typography.body.fontSize}px`
              },
              onPointerleave: () => {
                hovered.value = null;
              },
              onFocusin: () => {
                inGrid.value = true;
              },
              onFocusout: (event) => {
                const next = event.relatedTarget;
                if (!next || !event.currentTarget.contains(next))
                  inGrid.value = false;
              },
              onKeydown: (event) => {
                if (props.disabled || event.altKey || event.ctrlKey || event.metaKey || event.isComposing)
                  return;
                if (calendar.key(event.key, event.shiftKey, getComputedStyle(root.value).direction === "rtl")) {
                  event.preventDefault();
                  focusDay();
                }
              }
            }, [
              h$1("thead", [
                h$1("tr", calendar.weekdays.value.map((weekday) => h$1("th", {
                  scope: "col",
                  abbr: calendar.words.value.weekdays[weekday],
                  style: { padding: "8px 0", color: colors.muted, fontWeight: 500 }
                }, calendar.words.value.shortWeekdays[weekday])))
              ]),
              h$1("tbody", weeks.map((week, index) => h$1("tr", { key: index }, week.map((date, column) => {
                if (!date)
                  return h$1("td", { key: column });
                const selected = date === props.selected || date === props.rangeStart || date === props.rangeEnd;
                const available = !props.disabled && !props.readonly && calendar.available(date);
                const active = date === props.activeDate;
                const tone = calendar.tone(date, preview());
                const today = date === calendar.today.value;
                return h$1("td", { key: date, "aria-selected": selected, style: { padding: "2px" } }, [
                  h$1(CalendarDay, {
                    tone,
                    delay: tone === "band" ? calendar.delay(date) : 0,
                    today,
                    ref: (element) => {
                      if (element)
                        days.set(date, element.$el ?? element);
                      else
                        days.delete(date);
                    },
                    type: "button",
                    tabindex: active ? 0 : -1,
                    class: "m-date-day",
                    "aria-label": calendarDayLabel(date, props.locale),
                    "aria-disabled": !available || void 0,
                    "aria-current": today ? "date" : void 0,
                    "data-tone": tone,
                    "data-edge": props.rangeStart && props.rangeEnd && props.rangeStart !== props.rangeEnd ? date === props.rangeStart ? "start" : date === props.rangeEnd ? "end" : void 0 : void 0,
                    "data-date": date,
                    "data-selected": selected,
                    style: {
                      display: "block",
                      boxSizing: "border-box",
                      width: "100%",
                      minHeight: "44px",
                      padding: "8px 2px",
                      border: `2px solid ${selected ? colors.primary : "transparent"}`,
                      borderRadius: `${radius.sm}px`,
                      color: available ? colors.text : colors.muted,
                      opacity: available ? 1 : 0.55,
                      font: "inherit",
                      fontWeight: selected ? 700 : 400,
                      cursor: available ? "pointer" : "default",
                      outlineColor: colors.primary,
                      outlineOffset: "-2px"
                    },
                    onPointerenter: () => {
                      hovered.value = available ? date : null;
                    },
                    onFocus: () => {
                      if (props.activeDate !== date)
                        emit("update:activeDate", date);
                    },
                    onClick: () => {
                      if (available)
                        emit("select", date);
                    }
                  }, () => String(Number(date.slice(8))))
                ]);
              }))))
            ])
          ]), (month) => {
            const labels = [
              ...calendar.weekdays.value.map((day) => calendar.words.value.shortWeekdays[day]),
              ...calendarMonth(month + "-01", calendar.firstDay.value).map((date) => date ? String(Number(date.slice(8))) : "")
            ];
            return h$1("div", {
              style: {
                display: "grid",
                gridTemplateColumns: "repeat(7,1fr)",
                color: colors.text
              }
            }, labels.map((text) => h$1("span", { style: { textAlign: "center", lineHeight: "44px" } }, text)));
          })
        ]
      });
    };
  }
});
const { MRating } = createDiscoveryControls({
  Box: MBox,
  Column: MColumn,
  Row: MRow,
  Text: MText,
  Button: MButton,
  Icon: MIcon,
  Slider: MSlider,
  Calendar: DateCalendar
});
const MSwitch = defineComponent$1({
  name: "MSwitch",
  inheritAttrs: false,
  props: switchProps,
  emits: switchEmits,
  setup(props, { attrs, emit }) {
    useButtonAction();
    const { theme } = useMavisTheme();
    const shrink = useLayoutShrink();
    const labelId = `m-switch-${useId()}`;
    const knob = ref$1();
    const held = ref$1(false);
    const dragged = ref$1(null);
    const travel = 20;
    let origin = 0;
    let from = 0;
    let moved = false;
    let swallow = false;
    let direction = 1;
    useConnectedMotion(knob, useMotionContext(), (runtime, target) => {
      const view = target.ownerDocument.defaultView;
      runtime.set(target, { x: 0, scaleX: 1, scaleY: 1 });
      const geometry = runtime.observeGeometry(target);
      let playback;
      let carried = 0;
      const capture = watch$1(() => props.modelValue, () => {
        carried = new view.DOMMatrix(view.getComputedStyle(target).transform).m41;
      }, { flush: "pre" });
      const follow = watch$1(() => [props.modelValue, held.value, dragged.value], ([value, pressing, position], [was]) => {
        direction = view.getComputedStyle(target).direction === "rtl" ? -1 : 1;
        const rest = value ? 1 : 0;
        const x = position !== null ? direction * (position - rest) * travel : pressing ? direction * (rest ? -2.6 : 2.6) : 0;
        const pose = { scaleX: pressing ? 1.22 : 1, scaleY: pressing ? 0.94 : 1 };
        const settle = momentMotion(theme.value, "pop").transition;
        playback = value === was ? runtime.animate(target, { x, ...pose }, position === null ? settle : { type: "spring", duration: 120, bounce: 0 }) : runtime.animate(target, { x: [carried - direction * (rest - (was ? 1 : 0)) * travel, x], ...pose }, settle);
      }, { flush: "post" });
      return () => {
        capture();
        follow();
        playback == null ? void 0 : playback.stop();
        runtime.release(target);
        geometry.dispose();
      };
    });
    function release() {
      held.value = false;
      dragged.value = null;
    }
    return () => {
      const { colors, space, typography, radius } = theme.value;
      return h$1("button", mergeProps$1({
        class: "m-switch",
        style: {
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: `${space.md}px`,
          boxSizing: "border-box",
          minWidth: 0,
          minHeight: "48px",
          padding: `${space.sm}px 0`,
          border: 0,
          borderRadius: `${radius.sm}px`,
          margin: 0,
          background: "transparent",
          color: colors.text,
          textAlign: "start",
          fontFamily: fontFamily(theme.value.typography.body.fontFamily, "web"),
          fontSize: `${typography.body.fontSize}px`,
          lineHeight: 1.5,
          opacity: props.disabled ? 0.45 : 1,
          flexGrow: nonNegative(props.grow, "grow"),
          flexShrink: nonNegative(props.shrink ?? shrink.value, "shrink"),
          width: length(resolveDimension(props.width)),
          "--m-focus": colors.primary,
          "--m-switch-track": props.modelValue ? colors.primary : colors.muted,
          "--m-switch-thumb": props.modelValue ? colors.onPrimary : colors.surface
        }
      }, webAttrs({ ...attrs, id: props.id, accessibilityHidden: props.accessibilityHidden }), {
        type: "button",
        role: "switch",
        disabled: props.disabled,
        "aria-checked": props.modelValue,
        "aria-labelledby": labelId,
        "aria-describedby": props.helperText ? `${labelId}-help` : void 0,
        onPointerdown: (event) => {
          var _a, _b;
          if (props.disabled || event.button !== 0)
            return;
          held.value = true;
          moved = false;
          swallow = false;
          origin = event.clientX;
          from = props.modelValue ? 1 : 0;
          (_b = (_a = event.currentTarget).setPointerCapture) == null ? void 0 : _b.call(_a, event.pointerId);
        },
        onPointermove: (event) => {
          if (!held.value)
            return;
          const distance = (event.clientX - origin) * direction;
          if (!moved && Math.abs(distance) < 4)
            return;
          moved = true;
          dragged.value = Math.min(1, Math.max(0, from + distance / travel));
        },
        onPointerup: () => {
          if (!held.value)
            return;
          const position = dragged.value;
          release();
          if (!moved || position === null)
            return;
          swallow = true;
          const next = position > 0.5;
          if (next !== props.modelValue)
            emit("update:modelValue", next);
        },
        onPointercancel: release,
        onBlur: release,
        onClick: () => {
          if (swallow) {
            swallow = false;
            return;
          }
          if (!props.disabled)
            emit("update:modelValue", !props.modelValue);
        }
      }), [
        h$1("span", {
          style: {
            flex: "1 1 min-content",
            minWidth: 0,
            overflowWrap: "break-word",
            maxWidth: "100%"
          }
        }, [
          h$1("span", { id: labelId, style: { display: "block", fontWeight: 600 } }, props.label),
          props.helperText ? h$1("span", {
            id: `${labelId}-help`,
            style: {
              display: "block",
              marginTop: `${space.xs}px`,
              color: colors.muted,
              fontSize: `${typography.caption.fontSize}px`,
              fontWeight: "normal"
            }
          }, props.helperText) : null
        ]),
        h$1(ChoicePaintSurface, {
          class: "m-switch-track",
          paint: { backgroundColor: props.modelValue ? colors.primary : colors.muted }
        }, () => [
          h$1(ChoicePaintSurface, {
            class: "m-switch-thumb",
            ref: (surface) => {
              knob.value = surface == null ? void 0 : surface.$el;
            },
            paint: { backgroundColor: props.modelValue ? colors.onPrimary : colors.surface }
          })
        ])
      ]);
    };
  }
});
const _imports_0 = "/images/mavis.webp";
const _sfc_main$3 = {
  __name: "StudioBoard",
  __ssrInlineRender: true,
  props: { pt: Boolean },
  setup(__props) {
    const root = ref$1(null);
    const list = ref$1(null);
    const compact = ref$1(false);
    const tasks = ref$1([
      { id: "idea", en: "Make something unexpected", pt: "Crie algo inesperado", done: true },
      { id: "details", en: "Give the details some love", pt: "Cuide de cada detalhe", done: false },
      { id: "ship", en: "Put it out into the world", pt: "Leve sua ideia para o mundo", done: false }
    ]);
    const completed = computed$1(() => tasks.value.filter((task) => task.done).length);
    const theme = defineTheme({
      name: "pearl-studio",
      colors: {
        primary: "#B83670",
        primarySoft: "#FCE7F0",
        text: "#271D2E",
        muted: "#706077",
        border: "#E7DCE8"
      },
      typography: { body: { fontSize: 14 }, caption: { fontSize: 12 } }
    });
    const motion = useWebMotion(root);
    const layout = useWebMotion(list);
    let scope;
    motion.use((current, element) => {
      const pointer = pointerFollow(current, element, { range: { x: [-7, 7], y: [-5, 5] } });
      const orbit = element.querySelector(".board-orbit");
      bind(current, orbit, { x: pointer.x, y: pointer.y });
      current.observeGeometry(orbit);
      scope = current;
      return () => {
        scope = void 0;
      };
    });
    function shuffle() {
      animateLayout(
        layout.scope(),
        list.value,
        () => {
          tasks.value = [...tasks.value.slice(1), tasks.value[0]];
        },
        { duration: 650, bounce: 0.2, size: false }
      );
    }
    let rotation = 0;
    function celebrate() {
      var _a;
      const flower = (_a = root.value) == null ? void 0 : _a.querySelector(".board-flower");
      rotation += 180;
      if (scope && flower)
        scope.animate(flower, { rotate: rotation }, { duration: 1e3, type: "spring", bounce: 0.2 });
    }
    return (_ctx, _push, _parent, _attrs) => {
      _push(ssrRenderComponent(unref(MThemeProvider), mergeProps$1({ theme: unref(theme) }, _attrs), {
        default: withCtx((_, _push2, _parent2, _scopeId) => {
          if (_push2) {
            _push2(`<div class="studio-board"${ssrRenderAttr("aria-label", __props.pt ? "Experimente os componentes Mavis" : "Try the Mavis components")}${_scopeId}><div class="board-grid" aria-hidden="true"${_scopeId}></div><div class="board-orbit" aria-hidden="true"${_scopeId}><div class="board-flower"${_scopeId}><!--[-->`);
            ssrRenderList(8, (n) => {
              _push2(`<i style="${ssrRenderStyle({ rotate: `${n * 45}deg` })}"${_scopeId}></i>`);
            });
            _push2(`<!--]--><span${_scopeId}></span></div></div><div class="board-note j05m6wpw"${_scopeId}><span class="note-dot"${_scopeId}></span><span${_scopeId}>${ssrInterpolate(__props.pt ? "Sua próxima grande ideia" : "Your next good idea")}</span><span aria-hidden="true"${_scopeId}>↗</span></div><div class="board-main j05m6wpw" style="${ssrRenderStyle({ "--i": "1" })}"${_scopeId}><div class="board-topline"${_scopeId}><span${_scopeId}><span class="tiny-spark" aria-hidden="true"${_scopeId}>✳︎</span> Sunday studio</span><span class="board-edition"${_scopeId}>NO. 001</span></div><div class="board-heading"${_scopeId}><span class="experience-eyebrow"${_scopeId}>${ssrInterpolate(__props.pt ? "UM POUCO DE INTENÇÃO" : "A LITTLE INTENTION")}</span><h2${_scopeId}>${ssrInterpolate(__props.pt ? "Abra espaço" : "Make room")}<br${_scopeId}><em${_scopeId}>${ssrInterpolate(__props.pt ? "para o que importa." : "for the good stuff.")}</em></h2></div><div class="board-list-label"${_scopeId}><span${_scopeId}>${ssrInterpolate(__props.pt ? "Hoje, no seu ritmo" : "Today, at your own pace")}</span><button type="button"${ssrRenderAttr("aria-label", __props.pt ? "Reordenar tarefas" : "Reorder tasks")}${_scopeId}> ⇅ <span${_scopeId}>${ssrInterpolate(__props.pt ? "Reordenar" : "Shuffle")}</span></button></div><div class="${ssrRenderClass([{ compact: compact.value }, "board-tasks"])}"${_scopeId}><!--[-->`);
            ssrRenderList(tasks.value, (task) => {
              _push2(`<div class="board-task"${_scopeId}>`);
              _push2(ssrRenderComponent(unref(MCheckbox), {
                modelValue: task.done,
                "onUpdate:modelValue": [($event) => task.done = $event, celebrate],
                label: __props.pt ? task.pt : task.en
              }, null, _parent2, _scopeId));
              _push2(`</div>`);
            });
            _push2(`<!--]--></div><div class="board-progress-label"${_scopeId}><span${_scopeId}>${ssrInterpolate(__props.pt ? "Pequenos passos. Boas coisas." : "Small steps. Good things.")}</span><span${_scopeId}>${ssrInterpolate(completed.value)}/3</span></div>`);
            _push2(ssrRenderComponent(unref(MProgress), {
              value: completed.value,
              max: 3,
              label: __props.pt ? "Tarefas concluídas" : "Completed tasks"
            }, null, _parent2, _scopeId));
            _push2(`<div class="board-bottom"${_scopeId}><div class="board-avatars" aria-label="Sunday studio"${_scopeId}><span${_scopeId}>AL</span><span${_scopeId}>JO</span><span${_scopeId}>+2</span></div><span${_scopeId}>${ssrInterpolate(__props.pt ? "Melhor juntos." : "Better together.")}</span><span aria-hidden="true"${_scopeId}>✧</span></div></div><div class="board-settings j05m6wpw" style="${ssrRenderStyle({ "--i": "2" })}"${_scopeId}>`);
            _push2(ssrRenderComponent(unref(MSwitch), {
              modelValue: compact.value,
              "onUpdate:modelValue": ($event) => compact.value = $event,
              label: __props.pt ? "Modo compacto" : "Keep it compact"
            }, null, _parent2, _scopeId));
            _push2(`<span${_scopeId}>${ssrInterpolate(__props.pt ? "Um pequeno ajuste. Outra sensação." : "One small change. A different feeling.")}</span></div><div class="board-sticker" aria-hidden="true"${_scopeId}><span${_scopeId}>MADE<br${_scopeId}>WITH<br${_scopeId}><b${_scopeId}>mavis.</b></span><i${_scopeId}>↗</i></div><p class="board-caption"${_scopeId}><span aria-hidden="true"${_scopeId}>↖</span> ${ssrInterpolate(__props.pt ? "De verdade. Pode mexer." : "Real components. Go on, play.")}</p></div>`);
          } else {
            return [
              createVNode("div", {
                ref_key: "root",
                ref: root,
                class: "studio-board",
                "aria-label": __props.pt ? "Experimente os componentes Mavis" : "Try the Mavis components"
              }, [
                createVNode("div", {
                  class: "board-grid",
                  "aria-hidden": "true"
                }),
                createVNode("div", {
                  class: "board-orbit",
                  "aria-hidden": "true"
                }, [
                  createVNode("div", { class: "board-flower" }, [
                    (openBlock(), createBlock(Fragment$1, null, renderList(8, (n) => {
                      return createVNode("i", {
                        key: n,
                        style: { rotate: `${n * 45}deg` }
                      }, null, 4);
                    }), 64)),
                    createVNode("span")
                  ])
                ]),
                createVNode("div", { class: "board-note j05m6wpw" }, [
                  createVNode("span", { class: "note-dot" }),
                  createVNode("span", null, toDisplayString(__props.pt ? "Sua próxima grande ideia" : "Your next good idea"), 1),
                  createVNode("span", { "aria-hidden": "true" }, "↗")
                ]),
                createVNode("div", {
                  class: "board-main j05m6wpw",
                  style: { "--i": "1" }
                }, [
                  createVNode("div", { class: "board-topline" }, [
                    createVNode("span", null, [
                      createVNode("span", {
                        class: "tiny-spark",
                        "aria-hidden": "true"
                      }, "✳︎"),
                      createTextVNode(" Sunday studio")
                    ]),
                    createVNode("span", { class: "board-edition" }, "NO. 001")
                  ]),
                  createVNode("div", { class: "board-heading" }, [
                    createVNode("span", { class: "experience-eyebrow" }, toDisplayString(__props.pt ? "UM POUCO DE INTENÇÃO" : "A LITTLE INTENTION"), 1),
                    createVNode("h2", null, [
                      createTextVNode(toDisplayString(__props.pt ? "Abra espaço" : "Make room"), 1),
                      createVNode("br"),
                      createVNode("em", null, toDisplayString(__props.pt ? "para o que importa." : "for the good stuff."), 1)
                    ])
                  ]),
                  createVNode("div", { class: "board-list-label" }, [
                    createVNode("span", null, toDisplayString(__props.pt ? "Hoje, no seu ritmo" : "Today, at your own pace"), 1),
                    createVNode("button", {
                      type: "button",
                      onClick: shuffle,
                      "aria-label": __props.pt ? "Reordenar tarefas" : "Reorder tasks"
                    }, [
                      createTextVNode(" ⇅ "),
                      createVNode("span", null, toDisplayString(__props.pt ? "Reordenar" : "Shuffle"), 1)
                    ], 8, ["aria-label"])
                  ]),
                  createVNode("div", {
                    ref_key: "list",
                    ref: list,
                    class: ["board-tasks", { compact: compact.value }]
                  }, [
                    (openBlock(true), createBlock(Fragment$1, null, renderList(tasks.value, (task) => {
                      return openBlock(), createBlock("div", {
                        key: task.id,
                        class: "board-task"
                      }, [
                        createVNode(unref(MCheckbox), {
                          modelValue: task.done,
                          "onUpdate:modelValue": [($event) => task.done = $event, celebrate],
                          label: __props.pt ? task.pt : task.en
                        }, null, 8, ["modelValue", "onUpdate:modelValue", "label"])
                      ]);
                    }), 128))
                  ], 2),
                  createVNode("div", { class: "board-progress-label" }, [
                    createVNode("span", null, toDisplayString(__props.pt ? "Pequenos passos. Boas coisas." : "Small steps. Good things."), 1),
                    createVNode("span", null, toDisplayString(completed.value) + "/3", 1)
                  ]),
                  createVNode(unref(MProgress), {
                    value: completed.value,
                    max: 3,
                    label: __props.pt ? "Tarefas concluídas" : "Completed tasks"
                  }, null, 8, ["value", "label"]),
                  createVNode("div", { class: "board-bottom" }, [
                    createVNode("div", {
                      class: "board-avatars",
                      "aria-label": "Sunday studio"
                    }, [
                      createVNode("span", null, "AL"),
                      createVNode("span", null, "JO"),
                      createVNode("span", null, "+2")
                    ]),
                    createVNode("span", null, toDisplayString(__props.pt ? "Melhor juntos." : "Better together."), 1),
                    createVNode("span", { "aria-hidden": "true" }, "✧")
                  ])
                ]),
                createVNode("div", {
                  class: "board-settings j05m6wpw",
                  style: { "--i": "2" }
                }, [
                  createVNode(unref(MSwitch), {
                    modelValue: compact.value,
                    "onUpdate:modelValue": ($event) => compact.value = $event,
                    label: __props.pt ? "Modo compacto" : "Keep it compact"
                  }, null, 8, ["modelValue", "onUpdate:modelValue", "label"]),
                  createVNode("span", null, toDisplayString(__props.pt ? "Um pequeno ajuste. Outra sensação." : "One small change. A different feeling."), 1)
                ]),
                createVNode("div", {
                  class: "board-sticker",
                  "aria-hidden": "true"
                }, [
                  createVNode("span", null, [
                    createTextVNode("MADE"),
                    createVNode("br"),
                    createTextVNode("WITH"),
                    createVNode("br"),
                    createVNode("b", null, "mavis.")
                  ]),
                  createVNode("i", null, "↗")
                ]),
                createVNode("p", { class: "board-caption" }, [
                  createVNode("span", { "aria-hidden": "true" }, "↖"),
                  createTextVNode(" " + toDisplayString(__props.pt ? "De verdade. Pode mexer." : "Real components. Go on, play."), 1)
                ])
              ], 8, ["aria-label"])
            ];
          }
        }),
        _: 1
      }, _parent));
    };
  }
};
const _sfc_setup$3 = _sfc_main$3.setup;
_sfc_main$3.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add(".vitepress/theme/experience/StudioBoard.vue");
  return _sfc_setup$3 ? _sfc_setup$3(props, ctx) : void 0;
};
function useCopy() {
  const copied = ref$1(false);
  const failed = ref$1(false);
  let timer;
  let alive = true;
  onBeforeUnmount(() => {
    alive = false;
    clearTimeout(timer);
  });
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      if (!alive) return;
      failed.value = false;
      copied.value = true;
      clearTimeout(timer);
      timer = setTimeout(() => copied.value = false, 2400);
    } catch {
      if (alive) failed.value = true;
    }
  }
  return { copy, copied, failed };
}
const _sfc_main$2 = {
  __name: "ThemeStudio",
  __ssrInlineRender: true,
  props: { pt: Boolean },
  setup(__props) {
    const root = ref$1(null);
    const selected = ref$1("mavis");
    const dark = ref$1(false);
    const radius = ref$1(18);
    const name = ref$1("Alex");
    const reminders = ref$1(true);
    const day = ref$1(18);
    const booked = ref$1(false);
    const palettes = [
      {
        id: "mavis",
        name: "Mavis",
        color: "#B83670",
        light: "#FCE7F0",
        dark: "#F2A9C8",
        deep: "#3A2233"
      },
      {
        id: "iris",
        name: "Iris",
        color: "#5B46AE",
        light: "#F0EBFF",
        dark: "#C7B8FF",
        deep: "#302648"
      },
      {
        id: "glacier",
        name: "Glacier",
        color: "#336B8D",
        light: "#E8F3FA",
        dark: "#AADBF2",
        deep: "#1F3545"
      }
    ];
    const palette = computed$1(() => palettes.find((item) => item.id === selected.value));
    const themeOptions = computed$1(() => ({
      name: `studio-${selected.value}`,
      colors: {
        primary: dark.value ? palette.value.dark : palette.value.color,
        onPrimary: dark.value ? "#271D2E" : "#FFFFFF",
        primarySoft: dark.value ? palette.value.deep : palette.value.light
      },
      radius: { sm: Math.round(radius.value / 2), md: radius.value, lg: radius.value + 8 }
    }));
    const theme = computed$1(() => defineTheme(themeOptions.value, dark.value ? midnight : mavis));
    const code = computed$1(
      () => `import { defineTheme, ${dark.value ? "midnight" : "mavis"} } from '@getcortexlabs/mavis-core'

export const studio = defineTheme(${JSON.stringify(themeOptions.value, null, 2)}, ${dark.value ? "midnight" : "mavis"})`
    );
    const { copied, failed } = useCopy();
    const motion = useWebMotion(root);
    let scope;
    motion.use((value) => {
      scope = value;
      return () => {
        scope = void 0;
      };
    });
    watch$1(selected, () => {
      var _a;
      const card = (_a = root.value) == null ? void 0 : _a.querySelector(".theme-preview-motion");
      if (scope && card) scope.animate(card, { y: [7, 0] }, { duration: 500, bounce: 0.12 });
    });
    watch$1([name, day], () => {
      booked.value = false;
    });
    return (_ctx, _push, _parent, _attrs) => {
      _push(`<section${ssrRenderAttrs(mergeProps$1({
        id: "studio",
        ref_key: "root",
        ref: root,
        class: "theme-studio experience-section",
        "aria-labelledby": "studio-title"
      }, _attrs))}><div class="studio-intro"><span class="experience-eyebrow">02 / ${ssrInterpolate(__props.pt ? "SEU JEITO DE FAZER" : "YOUR KIND OF DIFFERENT")}</span><h2 id="studio-title">${ssrInterpolate(__props.pt ? "A base é nossa." : "Our foundation.")}<br><em>${ssrInterpolate(__props.pt ? "A personalidade é sua." : "Your fingerprint.")}</em></h2><p>${ssrInterpolate(__props.pt ? "Mude as cores, as curvas, o clima. Os mesmos componentes, com outra história para contar." : "Change the colors, the curves, the atmosphere. The same components, with a different story to tell.")}</p></div><div class="studio-workspace"><div class="studio-controls"><div><span class="studio-control-label">01 — ${ssrInterpolate(__props.pt ? "Paleta" : "Palette")}</span><div class="palette-options" role="group"${ssrRenderAttr("aria-label", __props.pt ? "Paleta de cores" : "Color palette")}><!--[-->`);
      ssrRenderList(palettes, (item) => {
        _push(`<button type="button"${ssrRenderAttr("aria-pressed", selected.value === item.id)}><i style="${ssrRenderStyle({ backgroundColor: item.color })}"></i>${ssrInterpolate(item.name)}`);
        if (selected.value === item.id) {
          _push(`<span aria-hidden="true">✓</span>`);
        } else {
          _push(`<!---->`);
        }
        _push(`</button>`);
      });
      _push(`<!--]--></div></div><div><label class="studio-control-label" for="studio-radius">02 — ${ssrInterpolate(__props.pt ? "Curvas" : "Corners")} <output>${ssrInterpolate(radius.value)}px</output></label><input id="studio-radius"${ssrRenderAttr("value", radius.value)} type="range" min="0" max="28" step="2"><div class="range-labels"><span>${ssrInterpolate(__props.pt ? "Preciso" : "Precise")}</span><span>${ssrInterpolate(__props.pt ? "Suave" : "Soft")}</span></div></div><div><span class="studio-control-label">03 — ${ssrInterpolate(__props.pt ? "Atmosfera" : "Atmosphere")}</span><div class="studio-mode" role="group"${ssrRenderAttr("aria-label", __props.pt ? "Aparência da demonstração" : "Demo appearance")}><button type="button"${ssrRenderAttr("aria-pressed", !dark.value)}> ☼ ${ssrInterpolate(__props.pt ? "Claro" : "Light")}</button><button type="button"${ssrRenderAttr("aria-pressed", dark.value)}> ☾ ${ssrInterpolate(__props.pt ? "Escuro" : "Dark")}</button></div></div><p class="studio-hint">${ssrInterpolate(__props.pt ? "Tokens compartilhados. Mesma identidade no Web, iOS e Android." : "Shared tokens. The same identity on Web, iOS and Android.")}</p></div><div class="theme-preview-stage" style="${ssrRenderStyle({ "--studio-accent": palette.value.color, "--studio-soft": palette.value.light })}"><span class="stage-cross cross-one" aria-hidden="true">+</span><span class="stage-cross cross-two" aria-hidden="true">+</span><div class="theme-preview-motion">`);
      _push(ssrRenderComponent(unref(MThemeProvider), { theme: theme.value }, {
        default: withCtx((_, _push2, _parent2, _scopeId) => {
          if (_push2) {
            _push2(`<div class="theme-preview-card" style="${ssrRenderStyle({
              color: theme.value.colors.text,
              background: theme.value.colors.surface,
              borderRadius: `${radius.value + 8}px`
            })}"${_scopeId}><span class="booking-icon" style="${ssrRenderStyle({ color: theme.value.colors.primary, background: theme.value.colors.primarySoft })}" aria-hidden="true"${_scopeId}>✳︎</span><span class="booking-eyebrow" style="${ssrRenderStyle({ color: theme.value.colors.muted })}"${_scopeId}>SUNDAY STUDIO</span><h3${_scopeId}>${ssrInterpolate(__props.pt ? "Tempo para criar." : "Time to make.")}</h3><p style="${ssrRenderStyle({ color: theme.value.colors.muted })}"${_scopeId}>${ssrInterpolate(__props.pt ? "Reserve um pouco do dia para sua próxima ideia." : "Make a little space for your next idea.")}</p><div class="booking-days" role="group"${ssrRenderAttr("aria-label", __props.pt ? "Dia da sessão de demonstração" : "Demo session day")}${_scopeId}><!--[-->`);
            ssrRenderList([16, 17, 18, 19, 20], (number, index) => {
              _push2(`<button type="button"${ssrRenderAttr("aria-pressed", day.value === number)} style="${ssrRenderStyle({
                background: day.value === number ? theme.value.colors.primary : theme.value.colors.background,
                color: day.value === number ? theme.value.colors.onPrimary : theme.value.colors.text,
                borderRadius: `${radius.value / 2}px`
              })}"${_scopeId}><small${_scopeId}>${ssrInterpolate((__props.pt ? ["SEG", "TER", "QUA", "QUI", "SEX"] : ["MON", "TUE", "WED", "THU", "FRI"])[index])}</small>${ssrInterpolate(number)}</button>`);
            });
            _push2(`<!--]--></div>`);
            _push2(ssrRenderComponent(unref(MInput), {
              modelValue: name.value,
              "onUpdate:modelValue": ($event) => name.value = $event,
              label: __props.pt ? "Seu nome" : "Your name"
            }, null, _parent2, _scopeId));
            _push2(ssrRenderComponent(unref(MSwitch), {
              modelValue: reminders.value,
              "onUpdate:modelValue": ($event) => reminders.value = $event,
              label: __props.pt ? "Lembrar da minha pausa" : "Remind me to take a break"
            }, null, _parent2, _scopeId));
            _push2(ssrRenderComponent(unref(MButton), {
              text: booked.value ? __props.pt ? "Está na agenda ✓" : "You’re on the list ✓" : __props.pt ? "Reservar esse momento" : "Save a little time",
              disabled: !name.value.trim(),
              onClick: ($event) => booked.value = true
            }, null, _parent2, _scopeId));
            _push2(`<p class="booking-feedback" role="status" style="${ssrRenderStyle({ color: theme.value.colors.muted })}"${_scopeId}>${ssrInterpolate(booked.value ? __props.pt ? `${name.value}, seu momento é dia ${day.value}.` : `${name.value}, your moment is on the ${day.value}th.` : __props.pt ? "Demonstração local. Nenhuma reserva é enviada." : "A local demo. No reservation is sent.")}</p></div>`);
          } else {
            return [
              createVNode("div", {
                class: "theme-preview-card",
                style: {
                  color: theme.value.colors.text,
                  background: theme.value.colors.surface,
                  borderRadius: `${radius.value + 8}px`
                }
              }, [
                createVNode("span", {
                  class: "booking-icon",
                  style: { color: theme.value.colors.primary, background: theme.value.colors.primarySoft },
                  "aria-hidden": "true"
                }, "✳︎", 4),
                createVNode("span", {
                  class: "booking-eyebrow",
                  style: { color: theme.value.colors.muted }
                }, "SUNDAY STUDIO", 4),
                createVNode("h3", null, toDisplayString(__props.pt ? "Tempo para criar." : "Time to make."), 1),
                createVNode("p", {
                  style: { color: theme.value.colors.muted }
                }, toDisplayString(__props.pt ? "Reserve um pouco do dia para sua próxima ideia." : "Make a little space for your next idea."), 5),
                createVNode("div", {
                  class: "booking-days",
                  role: "group",
                  "aria-label": __props.pt ? "Dia da sessão de demonstração" : "Demo session day"
                }, [
                  (openBlock(), createBlock(Fragment$1, null, renderList([16, 17, 18, 19, 20], (number, index) => {
                    return createVNode("button", {
                      key: number,
                      type: "button",
                      "aria-pressed": day.value === number,
                      style: {
                        background: day.value === number ? theme.value.colors.primary : theme.value.colors.background,
                        color: day.value === number ? theme.value.colors.onPrimary : theme.value.colors.text,
                        borderRadius: `${radius.value / 2}px`
                      },
                      onClick: ($event) => day.value = number
                    }, [
                      createVNode("small", null, toDisplayString((__props.pt ? ["SEG", "TER", "QUA", "QUI", "SEX"] : ["MON", "TUE", "WED", "THU", "FRI"])[index]), 1),
                      createTextVNode(toDisplayString(number), 1)
                    ], 12, ["aria-pressed", "onClick"]);
                  }), 64))
                ], 8, ["aria-label"]),
                createVNode(unref(MInput), {
                  modelValue: name.value,
                  "onUpdate:modelValue": ($event) => name.value = $event,
                  label: __props.pt ? "Seu nome" : "Your name"
                }, null, 8, ["modelValue", "onUpdate:modelValue", "label"]),
                createVNode(unref(MSwitch), {
                  modelValue: reminders.value,
                  "onUpdate:modelValue": ($event) => reminders.value = $event,
                  label: __props.pt ? "Lembrar da minha pausa" : "Remind me to take a break"
                }, null, 8, ["modelValue", "onUpdate:modelValue", "label"]),
                createVNode(unref(MButton), {
                  text: booked.value ? __props.pt ? "Está na agenda ✓" : "You’re on the list ✓" : __props.pt ? "Reservar esse momento" : "Save a little time",
                  disabled: !name.value.trim(),
                  onClick: ($event) => booked.value = true
                }, null, 8, ["text", "disabled", "onClick"]),
                createVNode("p", {
                  class: "booking-feedback",
                  role: "status",
                  style: { color: theme.value.colors.muted }
                }, toDisplayString(booked.value ? __props.pt ? `${name.value}, seu momento é dia ${day.value}.` : `${name.value}, your moment is on the ${day.value}th.` : __props.pt ? "Demonstração local. Nenhuma reserva é enviada." : "A local demo. No reservation is sent."), 5)
              ], 4)
            ];
          }
        }),
        _: 1
      }, _parent));
      _push(`</div><span class="studio-stage-caption">${ssrInterpolate(__props.pt ? "COMPONENTES REAIS / SUA CONFIGURAÇÃO" : "REAL COMPONENTS / YOUR CONFIGURATION")}</span></div><div class="studio-code"><div><span>theme.ts</span><button type="button">${ssrInterpolate(unref(copied) ? __props.pt ? "Copiado ✓" : "Copied ✓" : __props.pt ? "Copiar tema ↗" : "Copy theme ↗")}</button></div><pre tabindex="0"${ssrRenderAttr("aria-label", __props.pt ? "Código do tema" : "Theme code")}><code>${ssrInterpolate(code.value)}</code></pre>`);
      if (unref(failed)) {
        _push(`<p role="status">${ssrInterpolate(__props.pt ? "Selecione o código acima para copiar." : "Select the code above to copy it.")}</p>`);
      } else {
        _push(`<!---->`);
      }
      _push(`</div></div></section>`);
    };
  }
};
const _sfc_setup$2 = _sfc_main$2.setup;
_sfc_main$2.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add(".vitepress/theme/experience/ThemeStudio.vue");
  return _sfc_setup$2 ? _sfc_setup$2(props, ctx) : void 0;
};
const source = `<m-screen :motionScroll="source">
  <m-column padding="lg" gap="lg">
    <m-card :motionSurface="surface">
      <m-text variant="title">
        Find your own way.
      </m-text>
      <m-text>{{ detail }}</m-text>
    </m-card>
  </m-column>
</m-screen>`;
const _sfc_main$1 = {
  __name: "PlatformProof",
  __ssrInlineRender: true,
  props: { pt: Boolean },
  setup(__props) {
    const props = __props;
    const platform = ref$1("web");
    const prefix = computed$1(() => props.pt ? "/pt-BR" : "");
    const platforms = ["web", "ios", "android"];
    const labels = { web: "Web", ios: "iOS", android: "Android" };
    return (_ctx, _push, _parent, _attrs) => {
      _push(`<section${ssrRenderAttrs(mergeProps$1({
        class: "platform-proof experience-section",
        "aria-labelledby": "platform-title"
      }, _attrs))}><div class="platform-copy" data-reveal><span class="experience-eyebrow">03 / ${ssrInterpolate(__props.pt ? "MAIS LUGARES. A MESMA IDEIA." : "MORE PLACES. THE SAME IDEA.")}</span><h2 id="platform-title">${ssrInterpolate(__props.pt ? "Uma tela Vue." : "One Vue screen.")}<br><em>${ssrInterpolate(__props.pt ? "Um mundo de possibilidades." : "A world of possibility.")}</em></h2><p>${ssrInterpolate(__props.pt ? "Leve seus componentes, estado e identidade para o navegador e para views nativas. Cada plataforma tem seu renderer. Sua tela continua compartilhada." : "Bring your components, state and identity to the browser and to native views. Each platform has its own renderer. Your screen stays shared.")}</p><div class="platform-code"><div><i></i><i></i><i></i><span>FieldGuide.vue <small>${ssrInterpolate(__props.pt ? "trecho" : "excerpt")}</small></span></div><pre tabindex="0"${ssrRenderAttr("aria-label", __props.pt ? "Trecho da tela compartilhada" : "Shared screen excerpt")}><code>${ssrInterpolate(source)}</code></pre></div><a class="experience-text-link"${ssrRenderAttr("href", `${prefix.value}/guide/sharing`)}>${ssrInterpolate(__props.pt ? "Entenda o compartilhamento" : "Explore code sharing")} <span aria-hidden="true">↗</span></a></div><div class="platform-viewer" data-reveal><div class="platform-selector" role="group"${ssrRenderAttr("aria-label", __props.pt ? "Plataforma da demonstração" : "Demo platform")}><!--[-->`);
      ssrRenderList(platforms, (item) => {
        _push(`<button type="button"${ssrRenderAttr("aria-pressed", platform.value === item)}>${ssrInterpolate(labels[item])}<small>${ssrInterpolate(item === "web" ? __props.pt ? "Interativo" : "Interactive" : __props.pt ? "Gravação real" : "Real recording")}</small></button>`);
      });
      _push(`<!--]--></div><div class="platform-device"><div class="platform-device-bar"><span>Field Guide</span><span aria-hidden="true">● ● ●</span></div>`);
      if (platform.value === "web") {
        _push(`<iframe${ssrRenderAttr("src", `/playground/#/showcase/field-guide?lang=${__props.pt ? "pt" : "en"}`)} loading="lazy"${ssrRenderAttr(
          "title",
          __props.pt ? "Field Guide — exemplo Web interativo" : "Field Guide — interactive Web example"
        )}></iframe>`);
      } else {
        _push(`<video${ssrRenderAttr("src", `/media/field-${platform.value}.mp4`)}${ssrRenderAttr("poster", `/images/field-${platform.value}-poster.jpg`)} controls playsinline preload="none"${ssrRenderAttr("aria-label", `Field Guide — ${labels[platform.value]}`)}></video>`);
      }
      _push(`</div><p class="platform-evidence">${ssrInterpolate(platform.value === "web" ? __props.pt ? "Vue Web · experimente rolar e mudar a forma." : "Vue Web · try scrolling and changing the shape." : platform.value === "ios" ? "NativeScript · iPhone 17 Pro · iOS 26.2 Simulator" : "NativeScript · Pixel 7 · Android 16 / API 36 Emulator")}</p><a${ssrRenderAttr("href", `${prefix.value}/showcase/field-guide`)}>${ssrInterpolate(__props.pt ? "Ver o exemplo e o código completo ↗" : "See the example and complete source ↗")}</a></div></section>`);
    };
  }
};
const _sfc_setup$1 = _sfc_main$1.setup;
_sfc_main$1.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add(".vitepress/theme/experience/PlatformProof.vue");
  return _sfc_setup$1 ? _sfc_setup$1(props, ctx) : void 0;
};
const command = "npx @getcortexlabs/create-mavis@latest";
const _sfc_main = {
  __name: "HomeExperience",
  __ssrInlineRender: true,
  setup(__props) {
    const { lang } = useData();
    const pt = computed$1(() => lang.value === "pt-BR");
    const prefix = computed$1(() => pt.value ? "/pt-BR" : "");
    const count = componentCategories.reduce((sum, category) => sum + category.items.length, 0);
    const root = ref$1(null);
    const rating = ref$1(4);
    const enabled = ref$1(true);
    const volume = ref$1(65);
    const peekTheme = defineTheme({
      name: "site-peeks",
      colors: { primary: "#B83670", primarySoft: "#FCE7F0", text: "#271D2E" },
      typography: { body: { fontSize: 14 } }
    });
    const { copied, failed } = useCopy();
    const motion = useWebMotion(root);
    motion.use((scope, element) => {
      viewportEnter(scope, [...element.querySelectorAll("[data-reveal]")], {
        keyframes: { y: [26, 0], opacity: [0, 1] },
        transition: { duration: 750, bounce: 0.12 },
        once: true,
        threshold: 0.12
      });
      const character = element.querySelector(".hero-character");
      const pointer = pointerFollow(scope, character, { range: { x: [-6, 6], y: [-4, 4] } });
      const portrait = character.querySelector(".character-portrait");
      bind(scope, portrait, { x: pointer.x, y: pointer.y });
      scope.observeGeometry(portrait);
    });
    return (_ctx, _push, _parent, _attrs) => {
      _push(`<div${ssrRenderAttrs(mergeProps$1({
        ref_key: "root",
        ref: root,
        class: "mavis-experience vp-raw"
      }, _attrs))}><section class="experience-hero" aria-labelledby="hero-title"><div class="hero-copy"><a class="hero-edition"${ssrRenderAttr("href", `${prefix.value}/guide/foundation`)}><span class="edition-dot"></span> ${ssrInterpolate(pt.value ? "OPEN SOURCE. CHEIO DE POSSIBILIDADES." : "OPEN SOURCE. FULL OF POSSIBILITY.")} <span aria-hidden="true">↗</span></a><h1 id="hero-title" class="hero-display j0ujh6sy"><span>Interfaces </span><br>${ssrInterpolate(pt.value ? "com " : "with ")}<br><em>${ssrInterpolate(pt.value ? "personalidade." : "character.")}</em><span class="hero-period" aria-hidden="true">✳︎</span></h1><p class="hero-description">${ssrInterpolate(pt.value ? "Componentes que dão vida às suas ideias. Feitos com Vue, em casa no Web, iOS e Android. Experimental no Mac." : "Thoughtful components that bring your ideas to life. Made with Vue. At home on Web, iOS and Android. Experimental on the Mac.")}</p><div class="hero-actions"><a class="experience-button"${ssrRenderAttr("href", `${prefix.value}/guide/create`)}>${ssrInterpolate(pt.value ? "Crie algo seu" : "Make something yours")} <span aria-hidden="true">↗</span></a><a class="experience-text-link" href="#collection">${ssrInterpolate(pt.value ? "Explore os componentes" : "Meet the components")} <span aria-hidden="true">↓</span></a></div><div class="hero-footnote"><span class="mini-code" aria-hidden="true">&lt;/&gt;</span><span>${ssrInterpolate(pt.value ? "Uma linguagem de componentes." : "One component language.")}<br><b>${ssrInterpolate(pt.value ? "Muitas maneiras de se expressar." : "So many ways to express yourself.")}</b></span></div></div><figure class="hero-character"><div class="character-halo" aria-hidden="true"></div><span class="character-spark" aria-hidden="true">✧</span><div class="character-glints" aria-hidden="true"><!--[-->`);
      ssrRenderList(["✧", "✦", "✧"], (glint, index) => {
        _push(`<span style="${ssrRenderStyle({ "--i": index })}" class="j11qbx0x">${ssrInterpolate(glint)}</span>`);
      });
      _push(`<!--]--></div><div class="character-portrait"><img class="j1av23dp"${ssrRenderAttr("src", _imports_0)} width="472" height="734" fetchpriority="high" decoding="async"${ssrRenderAttr(
        "alt",
        pt.value ? "Mavis Vermillion, de Fairy Tail, a inspiração para o nome do projeto." : "Mavis Vermillion from Fairy Tail, the inspiration for the project’s name."
      )}></div><figcaption><span>Mavis Vermillion</span><span>Fairy Tail</span></figcaption></figure></section><div class="experience-platform-strip"><span>${ssrInterpolate(pt.value ? "SUA IDEIA TEM LUGAR AQUI." : "YOUR IDEA BELONGS HERE.")}</span><div><span>Vue <small>+ Vite</small></span><i>✳︎</i><span>Nuxt <small>SSR / SSG</small></span><i>✳︎</i><span>NativeScript <small>iOS + Android</small></span><i>✳︎</i><span>Desktop <small>Mac + Windows</small></span></div><a href="https://github.com/getcortexlabs/mavis-ui">MIT <span aria-hidden="true">↗</span></a></div><section class="experience-playground experience-section" aria-labelledby="playground-title"><div class="playground-copy" data-reveal><span class="experience-eyebrow">${ssrInterpolate(pt.value ? "UM POUCO DE MAGIA" : "A LITTLE MAGIC")}</span><h2 id="playground-title">${ssrInterpolate(pt.value ? "Mais que aparência." : "More than a pretty face.")}<br><em>${ssrInterpolate(pt.value ? "Sinta a diferença." : "Feel the difference.")}</em></h2><p>${ssrInterpolate(pt.value ? "Marque uma tarefa, troque a ordem, ajuste o espaço. Componentes de verdade, com movimento que acompanha cada escolha." : "Check a task, change the order, make a little room. Real components, with motion that follows every choice.")}</p><a class="experience-text-link" href="#studio">${ssrInterpolate(pt.value ? "Depois, dê o seu toque" : "Then, make it your own")} <span aria-hidden="true">↓</span></a></div>`);
      _push(ssrRenderComponent(_sfc_main$3, { pt: pt.value }, null, _parent));
      _push(`</section><section id="collection" class="component-collection experience-section" aria-labelledby="collection-title"><div class="section-intro" data-reveal><div><span class="experience-eyebrow">01 / ${ssrInterpolate(pt.value ? "OS PEQUENOS GRANDES DETALHES" : "THE LITTLE BIG DETAILS")}</span><h2 id="collection-title">${ssrInterpolate(pt.value ? "Comece pequeno." : "Start small.")}<br><em>${ssrInterpolate(pt.value ? "Imagine grande." : "Think wonderfully big.")}</em></h2></div><div><p>${ssrInterpolate(pt.value ? "Do primeiro botão à interface completa. Peças que compartilham temas, comportamento e atenção aos detalhes." : "From your first button to the whole experience. Pieces that share themes, behavior and a considered attention to detail.")}</p><a class="experience-text-link"${ssrRenderAttr("href", `${prefix.value}/components/`)}>${ssrInterpolate(pt.value ? `Explore os ${unref(count)} componentes` : `Explore all ${unref(count)} components`)} <span aria-hidden="true">↗</span></a><small>${ssrInterpolate(pt.value ? `Mavis ${unref(releaseVersion)}. Jolt 0.1.0.` : `Mavis ${unref(releaseVersion)}. Jolt 0.1.0.`)}</small></div></div>`);
      _push(ssrRenderComponent(unref(MThemeProvider), { theme: unref(peekTheme) }, {
        default: withCtx((_, _push2, _parent2, _scopeId) => {
          if (_push2) {
            _push2(`<div class="component-samples"${_scopeId}><article class="sample-card sample-rating" data-reveal${_scopeId}><div class="sample-stage"${_scopeId}><span class="sample-spark" aria-hidden="true"${_scopeId}>✧</span><span class="sample-kicker"${_scopeId}>${ssrInterpolate(pt.value ? "OS DETALHES FICAM." : "THE LITTLE THINGS STAY.")}</span><h3${_scopeId}>${ssrInterpolate(pt.value ? "Como foi?" : "How did it feel?")}</h3>`);
            _push2(ssrRenderComponent(unref(MRating), {
              modelValue: rating.value,
              "onUpdate:modelValue": ($event) => rating.value = $event,
              label: pt.value ? "Sua avaliação" : "Your rating"
            }, null, _parent2, _scopeId));
            _push2(`<span class="sample-status"${_scopeId}>${ssrInterpolate(rating.value)} / 5</span></div><a${ssrRenderAttr("href", `${prefix.value}/components/rating`)}${_scopeId}><span${_scopeId}>Rating <small${_scopeId}>${ssrInterpolate(pt.value ? "Dê voz à experiência." : "Give the experience a voice.")}</small></span><span aria-hidden="true"${_scopeId}>↗</span></a></article><article class="sample-card sample-switch" data-reveal${_scopeId}><div class="sample-stage"${_scopeId}><div class="${ssrRenderClass([{ active: enabled.value }, "sample-orbit"])}" aria-hidden="true"${_scopeId}><i${_scopeId}></i><i${_scopeId}></i><i${_scopeId}></i><span${_scopeId}>✳︎</span></div>`);
            _push2(ssrRenderComponent(unref(MSwitch), {
              modelValue: enabled.value,
              "onUpdate:modelValue": ($event) => enabled.value = $event,
              label: pt.value ? "Um pouco de magia" : "A little everyday magic"
            }, null, _parent2, _scopeId));
            _push2(`</div><a${ssrRenderAttr("href", `${prefix.value}/components/switch`)}${_scopeId}><span${_scopeId}>Switch <small${_scopeId}>${ssrInterpolate(pt.value ? "Pequena ação. Nova sensação." : "A small action. A new feeling.")}</small></span><span aria-hidden="true"${_scopeId}>↗</span></a></article><article class="sample-card sample-slider" data-reveal${_scopeId}><div class="sample-stage"${_scopeId}><span class="sample-kicker"${_scopeId}>${ssrInterpolate(pt.value ? "NO SEU RITMO" : "ON YOUR WAVELENGTH")}</span><div class="sample-wave" aria-hidden="true"${_scopeId}><!--[-->`);
            ssrRenderList(15, (n) => {
              _push2(`<i style="${ssrRenderStyle({ height: `${14 + Math.sin(n * 1.7) ** 2 * volume.value}px` })}"${_scopeId}></i>`);
            });
            _push2(`<!--]--></div>`);
            _push2(ssrRenderComponent(unref(MSlider), {
              modelValue: volume.value,
              "onUpdate:modelValue": ($event) => volume.value = $event,
              label: pt.value ? "Intensidade" : "Intensity",
              step: 1
            }, null, _parent2, _scopeId));
            _push2(`</div><a${ssrRenderAttr("href", `${prefix.value}/components/slider`)}${_scopeId}><span${_scopeId}>Slider <small${_scopeId}>${ssrInterpolate(pt.value ? "Encontre o ponto certo." : "Find your just right.")}</small></span><span aria-hidden="true"${_scopeId}>↗</span></a></article></div>`);
          } else {
            return [
              createVNode("div", { class: "component-samples" }, [
                createVNode("article", {
                  class: "sample-card sample-rating",
                  "data-reveal": ""
                }, [
                  createVNode("div", { class: "sample-stage" }, [
                    createVNode("span", {
                      class: "sample-spark",
                      "aria-hidden": "true"
                    }, "✧"),
                    createVNode("span", { class: "sample-kicker" }, toDisplayString(pt.value ? "OS DETALHES FICAM." : "THE LITTLE THINGS STAY."), 1),
                    createVNode("h3", null, toDisplayString(pt.value ? "Como foi?" : "How did it feel?"), 1),
                    createVNode(unref(MRating), {
                      modelValue: rating.value,
                      "onUpdate:modelValue": ($event) => rating.value = $event,
                      label: pt.value ? "Sua avaliação" : "Your rating"
                    }, null, 8, ["modelValue", "onUpdate:modelValue", "label"]),
                    createVNode("span", { class: "sample-status" }, toDisplayString(rating.value) + " / 5", 1)
                  ]),
                  createVNode("a", {
                    href: `${prefix.value}/components/rating`
                  }, [
                    createVNode("span", null, [
                      createTextVNode("Rating "),
                      createVNode("small", null, toDisplayString(pt.value ? "Dê voz à experiência." : "Give the experience a voice."), 1)
                    ]),
                    createVNode("span", { "aria-hidden": "true" }, "↗")
                  ], 8, ["href"])
                ]),
                createVNode("article", {
                  class: "sample-card sample-switch",
                  "data-reveal": ""
                }, [
                  createVNode("div", { class: "sample-stage" }, [
                    createVNode("div", {
                      class: ["sample-orbit", { active: enabled.value }],
                      "aria-hidden": "true"
                    }, [
                      createVNode("i"),
                      createVNode("i"),
                      createVNode("i"),
                      createVNode("span", null, "✳︎")
                    ], 2),
                    createVNode(unref(MSwitch), {
                      modelValue: enabled.value,
                      "onUpdate:modelValue": ($event) => enabled.value = $event,
                      label: pt.value ? "Um pouco de magia" : "A little everyday magic"
                    }, null, 8, ["modelValue", "onUpdate:modelValue", "label"])
                  ]),
                  createVNode("a", {
                    href: `${prefix.value}/components/switch`
                  }, [
                    createVNode("span", null, [
                      createTextVNode("Switch "),
                      createVNode("small", null, toDisplayString(pt.value ? "Pequena ação. Nova sensação." : "A small action. A new feeling."), 1)
                    ]),
                    createVNode("span", { "aria-hidden": "true" }, "↗")
                  ], 8, ["href"])
                ]),
                createVNode("article", {
                  class: "sample-card sample-slider",
                  "data-reveal": ""
                }, [
                  createVNode("div", { class: "sample-stage" }, [
                    createVNode("span", { class: "sample-kicker" }, toDisplayString(pt.value ? "NO SEU RITMO" : "ON YOUR WAVELENGTH"), 1),
                    createVNode("div", {
                      class: "sample-wave",
                      "aria-hidden": "true"
                    }, [
                      (openBlock(), createBlock(Fragment$1, null, renderList(15, (n) => {
                        return createVNode("i", {
                          key: n,
                          style: { height: `${14 + Math.sin(n * 1.7) ** 2 * volume.value}px` }
                        }, null, 4);
                      }), 64))
                    ]),
                    createVNode(unref(MSlider), {
                      modelValue: volume.value,
                      "onUpdate:modelValue": ($event) => volume.value = $event,
                      label: pt.value ? "Intensidade" : "Intensity",
                      step: 1
                    }, null, 8, ["modelValue", "onUpdate:modelValue", "label"])
                  ]),
                  createVNode("a", {
                    href: `${prefix.value}/components/slider`
                  }, [
                    createVNode("span", null, [
                      createTextVNode("Slider "),
                      createVNode("small", null, toDisplayString(pt.value ? "Encontre o ponto certo." : "Find your just right."), 1)
                    ]),
                    createVNode("span", { "aria-hidden": "true" }, "↗")
                  ], 8, ["href"])
                ])
              ])
            ];
          }
        }),
        _: 1
      }, _parent));
      _push(`<div class="collection-index"><span>${ssrInterpolate(pt.value ? "FEITOS PARA FUNCIONAR JUNTOS" : "MADE TO BELONG TOGETHER")}</span><!--[-->`);
      ssrRenderList(unref(componentCategories).slice(0, 7), (category) => {
        _push(`<a${ssrRenderAttr("href", `${prefix.value}/components/#${category.name[0].toLowerCase().replace(/[^a-z]+/g, "-")}`)}>${ssrInterpolate(category.name[pt.value ? 1 : 0])} <sup>${ssrInterpolate(category.items.length)}</sup></a>`);
      });
      _push(`<!--]--></div></section>`);
      _push(ssrRenderComponent(_sfc_main$2, { pt: pt.value }, null, _parent));
      _push(ssrRenderComponent(_sfc_main$1, { pt: pt.value }, null, _parent));
      _push(`<section class="experience-showcase experience-section" aria-labelledby="showcase-title"><div class="section-intro" data-reveal><div><span class="experience-eyebrow">04 / ${ssrInterpolate(pt.value ? "IDEIAS QUE GANHAM VIDA" : "IDEAS, OUT IN THE WORLD")}</span><h2 id="showcase-title">${ssrInterpolate(pt.value ? "As peças se encontram." : "The pieces come together.")}<br><em>${ssrInterpolate(pt.value ? "Algo seu acontece." : "Something yours happens.")}</em></h2></div><div><p>${ssrInterpolate(pt.value ? "Explore composições completas. Encontre uma ideia, abra a demonstração e veja como ela foi feita." : "Explore complete compositions. Find a little inspiration, open the demo and see how it was made.")}</p><a class="experience-text-link"${ssrRenderAttr("href", `${prefix.value}/showcase/`)}>${ssrInterpolate(pt.value ? "Entre no showcase" : "Step into the showcase")} <span aria-hidden="true">↗</span></a></div></div>`);
      _push(ssrRenderComponent(_sfc_main$4, { featured: "" }, null, _parent));
      _push(`</section><section class="motion-note experience-section" aria-labelledby="motion-note-title" data-reveal><span class="motion-flower" aria-hidden="true">✳︎</span><div><span class="experience-eyebrow">${ssrInterpolate(pt.value ? "MOVIMENTO COM INTENÇÃO" : "MOTION WITH INTENTION")}</span><h2 id="motion-note-title">${ssrInterpolate(pt.value ? "Você sente a diferença." : "You can feel the difference.")}</h2><p>${ssrInterpolate(pt.value ? "Feedback ao tocar. Layout que acompanha suas escolhas. Transições que mantêm o contexto. O Jolt dá movimento aos componentes Mavis — respeitando sua preferência por movimento reduzido." : "Feedback when you touch. Layouts that follow your choices. Transitions that keep you in the moment. Jolt brings motion to Mavis components — respecting your reduced-motion preference.")}</p></div><a class="experience-text-link"${ssrRenderAttr("href", `${prefix.value}/guide/motion`)}>${ssrInterpolate(pt.value ? "Conheça o movimento" : "Explore the motion")} ↗</a></section><section class="experience-finale" aria-labelledby="start-title"><span class="experience-eyebrow">${ssrInterpolate(pt.value ? "SUA PRÓXIMA IDEIA COMEÇA AQUI" : "YOUR NEXT IDEA STARTS HERE")}</span><h2 id="start-title">${ssrInterpolate(pt.value ? "Faça algo" : "Make something")}<br><em>${ssrInterpolate(pt.value ? "que seja seu." : "that feels like you.")}</em></h2><div class="install-command"><code>${ssrInterpolate(command)}</code><button type="button"${ssrRenderAttr("aria-label", pt.value ? "Copiar comando de instalação" : "Copy installation command")}>${ssrInterpolate(unref(copied) ? "✓" : "↗")}</button></div><p role="status">${ssrInterpolate(unref(failed) ? pt.value ? "Selecione o comando acima para copiar." : "Select the command above to copy it." : unref(copied) ? pt.value ? "Copiado. Sua próxima ideia espera por você." : "Copied. Your next idea is waiting." : pt.value ? "Web, iOS, Android e Mac, em qualquer combinação. A CLI prepara o começo." : "Web, iOS, Android and the Mac, in any combination. The CLI gets you started.")}</p><a class="experience-text-link"${ssrRenderAttr("href", `${prefix.value}/guide/foundation`)}>${ssrInterpolate(pt.value ? "Leia o guia de instalação" : "Read the setup guide")} <span aria-hidden="true">↗</span></a><div class="finale-wordmark" aria-hidden="true">mavis<span>✳︎</span></div></section></div>`);
    };
  }
};
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add(".vitepress/theme/experience/HomeExperience.vue");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
export {
  _sfc_main as default
};
