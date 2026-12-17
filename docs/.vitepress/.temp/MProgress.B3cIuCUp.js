import { markRaw, onScopeDispose, watch, shallowRef, inject as inject$1, computed, unref, ref, defineComponent, h, Comment, Text, Fragment } from "@vue/runtime-core";
import { p as prepareMotionRuntime, u as useMavisTheme, m as momentStagger, j as momentMotion, r as replacementMotion, k as iconSizes, v as validateWeight, l as surfaceFeatureMethods, n as useIconContent, o as resolveIconSize, q as isMotionFeatureInstalled, i as installMotionFeatures, t as regionFeatureMethods, w as sharedNavigationKey, f as fontFamily } from "./navigation.BcFG8j17.js";
import { inject, onScopeDispose as onScopeDispose$1, shallowRef as shallowRef$1, computed as computed$1, onDeactivated, onActivated, watch as watch$1, defineComponent as defineComponent$1, h as h$1, mergeProps, provide, onBeforeUnmount, Text as Text$1, reactive, onMounted, ref as ref$1 } from "vue";
import { useWebMotion } from "@rafaelaugusto/jolt/web/vue";
import { createWebRuntime, sequence } from "@rafaelaugusto/jolt/web";
import { haptic } from "@rafaelaugusto/jolt/web/haptics";
import { r as rowContract, a as columnContract, p as paletteTones, w as weightProperty, i as inputContract, b as buttonContract, s as spacingProperty, e as radiusProperty, f as dimensionProperty, v as viewContract, g as flexContract, h as boxContract, m as motionBoxContract, n as navigationContract, t as textContract } from "./contracts.BLi9R_Md.js";
import { symbolEffect, confetti, particles as particles$1 } from "@rafaelaugusto/jolt/web/effects";
const motionContextKey = Symbol("mavis-motion-context");
function createMotionContext() {
  let current;
  return {
    acquire(document2) {
      if (current && current.document !== document2)
        throw new Error("A motion region cannot span documents.");
      const context = current ?? (current = {
        document: document2,
        runtime: prepareMotionRuntime(createWebRuntime(document2)),
        users: 0
      });
      context.users++;
      let released = false;
      return {
        runtime: context.runtime,
        release() {
          if (released)
            return;
          released = true;
          if (--context.users === 0) {
            if (current === context)
              current = void 0;
            context.runtime.dispose();
          }
        }
      };
    }
  };
}
function useMotionContext() {
  return inject(motionContextKey, void 0) ?? createMotionContext();
}
const systemPreference = (document2) => {
  var _a, _b;
  return (_b = (_a = document2.defaultView) == null ? void 0 : _a.matchMedia) == null ? void 0 : _b.call(_a, "(prefers-reduced-motion: reduce)");
};
function followReducedMotion(context, document2, changed) {
  if (!context) {
    const media = systemPreference(document2);
    media == null ? void 0 : media.addEventListener("change", changed);
    return {
      get reduced() {
        return (media == null ? void 0 : media.matches) ?? false;
      },
      release: () => media == null ? void 0 : media.removeEventListener("change", changed)
    };
  }
  const lease = context.acquire(document2);
  let last = lease.runtime.reducedMotion();
  let off = lease.runtime.onReducedMotion((reduced) => {
    last = reduced;
    changed();
  });
  return {
    get reduced() {
      return off ? last = lease.runtime.reducedMotion() : last;
    },
    release() {
      if (!off)
        return;
      last = lease.runtime.reducedMotion();
      off();
      off = void 0;
      lease.release();
    }
  };
}
function resolveSpace(theme, value) {
  const resolved = typeof value === "number" ? value : theme.space[value];
  if (!Number.isFinite(resolved) || resolved < 0) {
    throw new RangeError(`Unknown or invalid spacing: ${String(value)}`);
  }
  return resolved;
}
function nonNegative(value, name) {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite, non-negative number`);
  }
  return value;
}
function textLines(value) {
  if (!Number.isSafeInteger(value) || value < 1)
    throw new RangeError("Mavis MC9EA294");
  return value;
}
function resolveRadius(theme, value = "none") {
  return nonNegative(typeof value === "number" ? value : theme.radius[value], "radius");
}
function resolveDimension(value) {
  if (value === void 0 || value === "auto")
    return value;
  if (typeof value === "number")
    return nonNegative(value, "dimension");
  if (typeof value === "string" && /^(?:\d+(?:\.\d+)?|\.\d+)%$/.test(value)) {
    nonNegative(Number(value.slice(0, -1)), "percentage");
    return value;
  }
  throw new RangeError("Mavis MC2A71A2");
}
const progressSizes = { sm: 4, md: 8, lg: 12 };
const progressMotion = Object.freeze({
  segment: 0.32,
  duration: 1600,
  squash: 0.5,
  stretch: 1.5
});
function progressTravel() {
  const { segment, squash, stretch } = progressMotion;
  return {
    middle: (1 - segment * stretch) / 2,
    end: 1 - segment * squash,
    rest: (1 - segment) / 2
  };
}
function progressLoop(width) {
  const { duration, squash, stretch } = progressMotion;
  const travel = progressTravel();
  const middle = width * travel.middle;
  return {
    frames: {
      x: [0, middle, width * travel.end, middle, 0],
      scaleX: [squash, stretch, squash, stretch, squash]
    },
    options: {
      type: "tween",
      duration,
      ease: ["easeIn", "easeOut", "easeIn", "easeOut"],
      repeat: Infinity
    },
    rest: { x: width * travel.rest, scaleX: 1 }
  };
}
function progressFollow(theme) {
  return {
    type: "spring",
    duration: theme.motion.enterDuration * 3,
    bounce: Math.min(0.3, theme.motion.releaseBounce * 0.7)
  };
}
function progressState(value, max) {
  if (!Number.isFinite(max) || max <= 0)
    throw new RangeError("Mavis MC4AAF2B");
  if (!Number.isFinite(value))
    throw new RangeError("Mavis MC7CAACE");
  const current = Math.min(max, Math.max(0, value));
  const ratio = current / max;
  return { value: current, ratio, text: `${Number((ratio * 100).toFixed(1))}%` };
}
function checkProgressLabels(label, indeterminateLabel) {
  if (typeof label !== "string" || !label.trim())
    throw new TypeError("Mavis MCFD23B2");
  if (typeof indeterminateLabel !== "string" || !indeterminateLabel.trim())
    throw new TypeError("Mavis MC16A86E");
}
const describe$1 = (error) => error instanceof Error ? `${error.name}: ${error.message}` : String(error);
function motionCleanupError(errors, message) {
  return new AggregateError(errors, `${message} ${errors.map(describe$1).join(" | ")}`);
}
const bindings = /* @__PURE__ */ new WeakMap();
const siblingContexts = /* @__PURE__ */ new WeakMap();
function componentHaptic(surface, haptic2) {
  var _a;
  if (!haptic2)
    return {};
  const adapter = (_a = bindings.get(surface)) == null ? void 0 : _a.adapter;
  if (!(adapter == null ? void 0 : adapter.componentImpact))
    return { haptic: haptic2 };
  adapter.componentImpact(haptic2);
  return {};
}
const setups = /* @__PURE__ */ new WeakMap();
const lifetimes = /* @__PURE__ */ new WeakMap();
function motionSurfaceLifetime(surface) {
  return lifetimes.get(surface) ?? "presentation";
}
const held = /* @__PURE__ */ new WeakMap();
const suspendable = (resource) => typeof resource.suspend === "function" && typeof resource.resume === "function";
function suspendMotionSurface(surface) {
  const binding = bindings.get(surface);
  if (!(binding == null ? void 0 : binding.valid))
    return;
  const paused = held.get(binding) ?? /* @__PURE__ */ new Set();
  held.set(binding, paused);
  for (const resource of binding.resources)
    if (suspendable(resource) && !resource.suspended) {
      resource.suspend();
      paused.add(resource);
    }
  for (const child of binding.children)
    suspendMotionSurface(child);
}
function resumeMotionSurface(surface) {
  const binding = bindings.get(surface);
  if (!(binding == null ? void 0 : binding.valid))
    return;
  const paused = held.get(binding);
  held.delete(binding);
  for (const resource of paused ?? [])
    if (binding.resources.has(resource))
      resource.resume();
  for (const child of binding.children)
    resumeMotionSurface(child);
}
function bindMotionSurface(surface, adapter, context = siblingContexts.get(surface) ?? {}) {
  if (!bindings.has(surface))
    throw new TypeError("Mavis MC981A35");
  const invalidate = (binding2) => {
    binding2.valid = false;
    const errors = [];
    for (const cleanup of [...binding2.cleanup].reverse()) {
      try {
        cleanup();
      } catch (error) {
        errors.push(error);
      }
    }
    binding2.cleanup.clear();
    for (const playback of binding2.active) {
      try {
        playback.stop();
      } catch (error) {
        errors.push(error);
      }
    }
    binding2.active.clear();
    for (const resource of [...binding2.resources].reverse()) {
      try {
        resource.dispose();
      } catch (error) {
        errors.push(error);
      }
    }
    binding2.resources.clear();
    if (errors.length)
      throw motionCleanupError(errors, "Motion cleanup failed.");
  };
  const previous = bindings.get(surface);
  if (previous)
    invalidate(previous);
  const binding = {
    adapter,
    active: /* @__PURE__ */ new Set(),
    resources: /* @__PURE__ */ new Set(),
    cleanup: /* @__PURE__ */ new Set(),
    valid: true,
    context,
    children: /* @__PURE__ */ new Set()
  };
  bindings.set(surface, binding);
  try {
    for (const setup of [...setups.get(surface)]) {
      setup();
    }
  } catch (error) {
    invalidate(binding);
    throw error;
  }
  return () => {
    if (!binding.valid)
      return;
    invalidate(binding);
    if (bindings.get(surface) === binding)
      bindings.set(surface, void 0);
  };
}
const originals = /* @__PURE__ */ new WeakMap();
function motionPlaybackAdapter(handle) {
  const raw = originals.get(handle);
  if (!raw)
    throw new TypeError("Mavis MC3C6DEC");
  return raw;
}
function controlledMotionPlayback(raw, live) {
  const control = raw;
  const assert = () => {
    if (!live())
      throw new Error("This motion presentation is disposed.");
  };
  const result = {
    finished: raw.finished,
    stop() {
      if (live())
        raw.stop();
    },
    pause() {
      assert();
      control.pause();
    },
    resume() {
      assert();
      control.play();
    },
    get paused() {
      return control.paused;
    },
    get duration() {
      return control.duration;
    },
    get progress() {
      return control.progress;
    },
    set progress(value) {
      assert();
      control.progress = value;
    }
  };
  originals.set(result, raw);
  return result;
}
const edge = { start: 0, center: 0.5, end: 1 };
function validateSectionScroll(options) {
  if (options.execution !== void 0 && !["auto", "scheduler"].includes(options.execution))
    throw new TypeError("Mavis MC94D0E8");
  for (const value of [options.start, options.end])
    if (value !== void 0 && (!Array.isArray(value) || value.length !== 2 || value.some((part) => !Object.hasOwn(edge, part))))
      throw new TypeError("Mavis MC1E7088");
}
const regions$1 = /* @__PURE__ */ new WeakMap();
function regionState(region) {
  var _a;
  const state = (_a = regions$1.get(region)) == null ? void 0 : _a.state;
  if (!(state == null ? void 0 : state.valid))
    throw new Error("Motion region is unavailable. Mount its MBox first.");
  return state;
}
function bindMotionRegion(region, adapter) {
  const entry = regions$1.get(region);
  if (!entry)
    throw new TypeError("Use createMotionRegion().");
  const clear = (state2) => {
    if (!state2.valid)
      return;
    state2.valid = false;
    if (entry.state === state2)
      entry.state = void 0;
    const errors = [];
    for (const release of [
      ...state2.cleanup,
      ...[...state2.resources].reverse().map((resource) => () => resource.dispose())
    ])
      try {
        release();
      } catch (error) {
        errors.push(error);
      }
    state2.cleanup.clear();
    state2.resources.clear();
    if (errors.length)
      throw motionCleanupError(errors, "Motion region cleanup failed.");
  };
  if (entry.state)
    clear(entry.state);
  const state = { adapter, valid: true, resources: /* @__PURE__ */ new Set(), cleanup: /* @__PURE__ */ new Set() };
  entry.state = state;
  try {
    for (const setup of [...entry.setups])
      state.cleanup.add(setup());
  } catch (error) {
    clear(state);
    throw error;
  }
  return () => clear(state);
}
function validatePointer(options) {
  var _a, _b;
  if (options.onAvailabilityChange !== void 0 && typeof options.onAvailabilityChange !== "function")
    throw new TypeError("Mavis MC44BC6E");
  if (options.axis !== void 0 && !["x", "y", "both"].includes(options.axis))
    throw new TypeError("Unknown pointer axis.");
  if (options.coordinates !== void 0 && !["normalized", "pixels"].includes(options.coordinates))
    throw new TypeError("Mavis MC9C0BC5");
  if (options.disabled !== void 0 && typeof options.disabled !== "boolean")
    throw new TypeError("disabled must be boolean.");
  for (const axis of ["x", "y"]) {
    const rest2 = ((_a = options.rest) == null ? void 0 : _a[axis]) ?? 0, range = (_b = options.range) == null ? void 0 : _b[axis];
    if (!Number.isFinite(rest2) || range && (range.length !== 2 || !range.every(Number.isFinite) || range[0] >= range[1] || rest2 < range[0] || rest2 > range[1]))
      throw new RangeError("Mavis MC6AB496");
  }
}
function mapGradientBindings(values2, numeric, color) {
  const number = (value) => typeof value === "number" ? value : numeric(value);
  return {
    ...values2,
    ...values2.colors === void 0 ? {} : {
      colors: values2.colors.map((value) => typeof value === "string" ? value : color(value))
    },
    ...values2.stops === void 0 ? {} : { stops: values2.stops.map(number) },
    ...values2.angle === void 0 ? {} : { angle: number(values2.angle) },
    ...values2.radius === void 0 ? {} : { radius: number(values2.radius) },
    ...values2.center === void 0 ? {} : {
      center: {
        ...values2.center.x === void 0 ? {} : { x: number(values2.center.x) },
        ...values2.center.y === void 0 ? {} : { y: number(values2.center.y) }
      }
    }
  };
}
const motionDrawingLimits = Object.freeze({ items: 1024, styles: 64 });
function checkMotionDrawing(values2) {
  if (values2.items && values2.items.length > motionDrawingLimits.items)
    throw new RangeError(`A drawing holds at most ${motionDrawingLimits.items} items; got ${values2.items.length}. Summarize the data or split it across surfaces.`);
  if (values2.styles && Object.keys(values2.styles).length > motionDrawingLimits.styles)
    throw new RangeError(`A drawing holds at most ${motionDrawingLimits.styles} styles; got ${Object.keys(values2.styles).length}.`);
  const ids = /* @__PURE__ */ new Set();
  for (const item of values2.items ?? []) {
    if (ids.has(item.id))
      throw new TypeError(`Drawing item ids must be unique: "${item.id}".`);
    ids.add(item.id);
  }
}
const tagPattern = /^[A-Za-z][\w.-]{0,99}$/;
function checkSharedTag(tag) {
  if (typeof tag !== "string" || !tagPattern.test(tag))
    throw new TypeError("A shared tag starts with a letter and uses up to 100 letters, digits, _, . or -.");
}
const paths = /* @__PURE__ */ new WeakSet();
const limit = 1e5;
const planar = ["x", "y", "rotate", "scale", "scaleX", "scaleY", "opacity", "rotateX", "rotateY"];
const shadows = ["shadowOpacity", "shadowRadius", "shadowOffsetX", "shadowOffsetY"];
function motionKeyframes(values2) {
  const { path, ...channels } = values2;
  return path === void 0 ? channels : { ...channels, path: path.data };
}
function validateMotion(values2, frames, supportsShadow) {
  if (!values2 || typeof values2 !== "object")
    throw new TypeError("Motion needs an object.");
  const keys = Object.keys(values2).filter((key) => values2[key] !== void 0);
  for (const key of keys) {
    const value = values2[key];
    if (frames && key === "path") {
      if (!paths.has(value))
        throw new TypeError("Mavis MC91A6DF");
      continue;
    }
    if (frames && key === "orient") {
      if (typeof value !== "boolean")
        throw new TypeError("Mavis MC8ABD71");
      continue;
    }
    if (!planar.includes(key) && !shadows.includes(key))
      throw new TypeError(`Unsupported motion property "${key}".`);
    const list = frames && Array.isArray(value) ? value : [value];
    if (!list.length || list.length > 1024 || list.some((entry) => !(frames && entry === null) && !Number.isFinite(entry)))
      throw new TypeError(`Motion property "${key}" needs finite numbers.`);
    const numbers = list.filter((entry) => entry !== null);
    if (key === "shadowOpacity" && numbers.some((entry) => entry < 0 || entry > 1))
      throw new RangeError("Mavis MC0F0F85");
    if (key === "shadowRadius" && numbers.some((entry) => entry < 0))
      throw new RangeError("Mavis MCB1B498");
  }
  if (keys.includes("orient") && !keys.includes("path"))
    throw new TypeError("Path orient needs a path.");
  if (keys.includes("path")) {
    if (keys.includes("x") || keys.includes("y"))
      throw new TypeError("Mavis MCB54116");
    if (values2.orient === true && keys.includes("rotate"))
      throw new TypeError("Mavis MCAEA5C1");
  }
  if (keys.some((key) => shadows.includes(key)) && !supportsShadow())
    throw new Error('Shadow motion is unavailable on this surface. Check supports("shadow") and keep the static shadow.');
}
function resolvePerspective(value) {
  if (value === void 0)
    return void 0;
  if (!Number.isFinite(value) || value < 1 || value > limit)
    throw new RangeError("Mavis MC4B045B");
  return value;
}
const motionSensorKinds = Object.freeze([
  "rotation",
  "gravity",
  "acceleration",
  "linearAcceleration",
  "gyroscope",
  "magneticField"
]);
const motionSensorUnits = Object.freeze({
  rotation: "rad",
  gravity: "m/s²",
  acceleration: "m/s²",
  linearAcceleration: "m/s²",
  gyroscope: "rad/s",
  magneticField: "µT"
});
function assertMotionSensorKind(kind) {
  if (!motionSensorKinds.includes(kind))
    throw new TypeError(`Unknown sensor kind. Use ${motionSensorKinds.join(", ")}.`);
}
function checkMotionSensorSamples(kind, samples, options = {}) {
  if (options.manual !== void 0 && typeof options.manual !== "boolean")
    throw new TypeError("manual must be boolean.");
  if (!Array.isArray(samples) || samples.length < 2 || samples.length > 1e4)
    throw new RangeError("Mavis MC7F3D90");
  const size = kind === "rotation" ? 4 : 3;
  let previous = -Infinity;
  for (const sample of samples) {
    if (!Number.isFinite(sample == null ? void 0 : sample.time) || sample.time < 0 || sample.time < previous)
      throw new RangeError("Mavis MCFB75F2");
    previous = sample.time;
    if (!Array.isArray(sample.values) || sample.values.length !== size || sample.values.some((value) => !Number.isFinite(value)))
      throw new TypeError(kind === "rotation" ? "A rotation sample is a finite quaternion [x, y, z, w]." : "A vector sample is three finite values [x, y, z].");
    if (kind === "rotation" && Math.hypot(...sample.values) < 1e-6)
      throw new RangeError("Mavis MCB385C2");
    if (sample.orientation !== void 0 && ![0, 90, 180, 270].includes(sample.orientation))
      throw new RangeError("Mavis MCB35386");
  }
}
function assertMotionHapticStyle(style) {
  if (style !== "light" && style !== "medium" && style !== "heavy")
    throw new TypeError("Mavis MC0A8296");
}
function checkMotionRepeat(options, endless = true) {
  if (!options)
    return;
  const { repeat, repeatType, repeatDelay } = options;
  if (repeat === void 0 && repeatType === void 0 && repeatDelay === void 0)
    return;
  if (options.type === "gravity")
    throw new TypeError("Mavis MC2D81A7");
  if (repeat !== void 0 && !(repeat === Infinity ? endless : typeof repeat === "number" && Number.isInteger(repeat) && repeat >= 0 && repeat <= 1e3))
    throw new RangeError(endless ? "repeat is 0–1000 extra plays, or Infinity to loop until stopped." : "repeat is 0–1000 extra plays here; this playback cannot loop endlessly.");
  if (repeatType !== void 0 && repeatType !== "loop" && repeatType !== "reverse")
    throw new TypeError("Mavis MC2A8285");
  if (repeatDelay !== void 0 && (typeof repeatDelay !== "number" || !Number.isFinite(repeatDelay) || repeatDelay < 0))
    throw new RangeError("Mavis MC1AC5FE");
  if (repeat === Infinity && options.type !== "spring" && options.duration === 0)
    throw new RangeError("Mavis MC5EC1B9");
}
const scrollSources = /* @__PURE__ */ new WeakMap();
function validateScroll(frames, options) {
  if ((options == null ? void 0 : options.axis) !== void 0 && !["x", "y"].includes(options.axis))
    throw new TypeError("Scroll axis must be x or y.");
  const range = options == null ? void 0 : options.range;
  if (!Array.isArray(range) || range.length !== 2 || !range.every(Number.isFinite) || range[0] < 0 || range[1] <= range[0] || range[1] > 1e9)
    throw new RangeError("Mavis MCDE447F");
  if (options.execution !== void 0 && !["auto", "scheduler"].includes(options.execution))
    throw new TypeError("Mavis MCD3D172");
  const entries = Object.entries(frames);
  if (!entries.length || entries.some(([key, output]) => !["x", "y", "rotate", "scale", "scaleX", "scaleY", "opacity"].includes(key) || !Array.isArray(output) || output.length < 2 || output.length > 1024 || !output.every(Number.isFinite)))
    throw new TypeError("Mavis MC806CBD");
}
function glassAmount(amount) {
  if (!Number.isFinite(amount) || amount < 0 || amount > 1)
    throw new RangeError("Mavis MC690657");
}
function glassOptions(options = {}) {
  for (const key of Object.keys(options))
    if (!["amount", "radius", "tint", "fallbackColor"].includes(key))
      throw new TypeError(`Unknown glass option "${key}".`);
  if (options.amount !== void 0)
    glassAmount(options.amount);
  if (options.radius !== void 0 && (!Number.isFinite(options.radius) || options.radius < 1 || options.radius > 64))
    throw new RangeError("Mavis MC0BBCD6");
  for (const key of ["tint", "fallbackColor"])
    if (options[key] !== void 0 && (typeof options[key] !== "string" || !options[key].trim()))
      throw new TypeError(`Glass ${key} must be a CSS colour string.`);
}
const values = /* @__PURE__ */ new WeakMap();
const dependencies = /* @__PURE__ */ new WeakMap();
const playbackOwners = /* @__PURE__ */ new WeakMap();
const rawResources = /* @__PURE__ */ new WeakMap();
const disposeHooks = /* @__PURE__ */ new WeakMap();
function onMotionResourceDispose(handle, release) {
  let hooks = disposeHooks.get(handle);
  if (!hooks)
    disposeHooks.set(handle, hooks = /* @__PURE__ */ new Set());
  hooks.add(release);
  return () => hooks.delete(release);
}
function depend(parent, resource) {
  parent.dependents.add(resource);
  let groups = dependencies.get(resource);
  if (!groups)
    dependencies.set(resource, groups = /* @__PURE__ */ new Set());
  groups.add(parent.dependents);
}
function own(binding, raw) {
  let disposed = false;
  const handle = new Proxy(raw, {
    get(target, key) {
      if (key === "disposed")
        return disposed || !binding.valid;
      if (key === "dispose")
        return () => {
          if (disposed)
            return;
          disposed = true;
          binding.resources.delete(handle);
          for (const group of dependencies.get(handle) ?? [])
            group.delete(handle);
          dependencies.delete(handle);
          const state = values.get(handle);
          const errors = [];
          const hooks = disposeHooks.get(handle);
          disposeHooks.delete(handle);
          for (const release of hooks ?? []) {
            try {
              release();
            } catch (error) {
              errors.push(error);
            }
          }
          for (const dependent of (state == null ? void 0 : state.dependents) ?? []) {
            try {
              dependent.dispose();
            } catch (error) {
              errors.push(error);
            }
          }
          state == null ? void 0 : state.dependents.clear();
          try {
            target.dispose();
          } catch (error) {
            errors.push(error);
          }
          if (errors.length)
            throw motionCleanupError(errors, "Motion resource cleanup failed.");
        };
      if (disposed || !binding.valid)
        throw new Error("This motion resource is disposed.");
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? (...args) => {
        if (disposed || !binding.valid)
          throw new Error("This motion resource is disposed.");
        return value.apply(target, args);
      } : value;
    }
  });
  rawResources.set(handle, raw);
  binding.resources.add(handle);
  return handle;
}
function ownDecoration(binding, kind, raw) {
  var _a;
  const slots = binding.decorations ?? (binding.decorations = {});
  const handle = own(binding, raw);
  try {
    (_a = slots[kind]) == null ? void 0 : _a.dispose();
  } catch (error) {
    handle.dispose();
    throw error;
  }
  slots[kind] = handle;
  onMotionResourceDispose(handle, () => {
    if (slots[kind] === handle)
      delete slots[kind];
  });
  return handle;
}
function ownValue(binding, raw, input, parents = []) {
  const scalar = (operation, operand, maximum2) => {
    const state = values.get(value);
    const dependencies2 = [state];
    let other;
    if (typeof operand === "number") {
      if (!Number.isFinite(operand))
        throw new RangeError("Mavis MCE732FA");
      other = operand;
    } else if (operand !== void 0) {
      const candidate = values.get(operand);
      if (!(candidate == null ? void 0 : candidate.numeric) || !candidate.binding.valid || candidate.binding.context !== binding.context || operand.disposed)
        throw new TypeError("Mavis MCE0B95C");
      other = candidate.raw;
      dependencies2.push(candidate);
    } else if (["add", "sub", "mul", "div", "min", "max", "clamp"].includes(operation)) {
      throw new TypeError("Mavis MCCF8D0D");
    }
    if (operation === "clamp" && (typeof operand !== "number" || !Number.isFinite(maximum2) || operand > maximum2))
      throw new RangeError("Mavis MC034DC0");
    if (dependencies2.some((parent) => parent.depth >= 32))
      throw new RangeError("Mavis MCE498B1");
    if (!binding.adapter.scalar)
      throw new Error("Combined motion values are unavailable.");
    return ownValue(binding, binding.adapter.scalar(raw, operation, other, maximum2), false, dependencies2);
  };
  const mapped = Object.assign({}, raw, {
    add: (operand) => scalar("add", operand),
    sub: (operand) => scalar("sub", operand),
    mul: (operand) => scalar("mul", operand),
    div: (operand) => scalar("div", operand),
    min: (operand) => scalar("min", operand),
    max: (operand) => scalar("max", operand),
    clamp: (minimum, maximum2) => scalar("clamp", minimum, maximum2),
    abs: () => scalar("abs"),
    sin: () => scalar("sin"),
    cos: () => scalar("cos"),
    velocity: () => scalar("velocity"),
    getVelocity() {
      if (binding.adapter.readVelocity)
        return binding.adapter.readVelocity(raw);
      if ("getVelocity" in raw && typeof raw.getVelocity === "function")
        return raw.getVelocity();
      throw new Error("Motion velocity is unavailable.");
    },
    to(input2, output, options) {
      const state = values.get(value);
      if (state.depth >= 32)
        throw new RangeError("Mavis MC87F33D");
      if (!Array.isArray(input2) || !Array.isArray(output) || input2.length < 2 || input2.length > 1024 || input2.length !== output.length || !input2.every(Number.isFinite) || !(output.every(Number.isFinite) || output.every((value2) => typeof value2 === "string" && /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i.test(value2))))
        throw new TypeError("Mavis MCC7B9AF");
      if (options && (Object.keys(options).some((key) => key !== "clamp") || options.clamp !== void 0 && typeof options.clamp !== "boolean"))
        throw new TypeError("Mavis MCFFF713");
      if (typeof output[0] === "string") {
        if (options)
          throw new TypeError("Mavis MC24E096");
        if (!binding.adapter.mapColor)
          throw new Error("Color mappings are unavailable.");
        const rawColor = binding.adapter.mapColor(raw, input2, output);
        const color = own(binding, rawColor);
        values.set(color, {
          binding,
          raw: rawColor,
          input: false,
          numeric: false,
          depth: state.depth + 1,
          dependents: /* @__PURE__ */ new Set()
        });
        depend(state, color);
        return color;
      }
      if (!binding.adapter.map)
        throw new Error("Numeric mappings are unavailable.");
      return ownValue(binding, binding.adapter.map(raw, input2, output, options), false, [state]);
    }
  });
  const descriptors = Object.getOwnPropertyDescriptors(raw);
  for (const key of [
    "to",
    "getVelocity",
    "add",
    "sub",
    "mul",
    "div",
    "min",
    "max",
    "clamp",
    "abs",
    "sin",
    "cos",
    "velocity"
  ])
    delete descriptors[key];
  Object.defineProperties(mapped, descriptors);
  const value = own(binding, mapped);
  values.set(value, {
    binding,
    raw,
    input,
    numeric: true,
    depth: parents.length ? Math.max(...parents.map((parent) => parent.depth)) + 1 : 0,
    dependents: /* @__PURE__ */ new Set()
  });
  for (const parent of parents)
    depend(parent, value);
  return value;
}
function createMotionSurface(options = {}) {
  if (Object.keys(options).some((key) => key !== "lifetime") || options.lifetime !== void 0 && options.lifetime !== "presentation" && options.lifetime !== "retained")
    throw new TypeError("Mavis MC099CE6");
  const gravityFrames = (frames, options2) => {
    if ((options2 == null ? void 0 : options2.type) !== "gravity")
      return;
    if (frames.length < 1 || frames.length > 2 || frames.some((value, index) => !(index === 0 && frames.length === 2 && value === null) && (typeof value !== "number" || !Number.isFinite(value))))
      throw new TypeError("Mavis MCF6B48F");
    if (options2.acceleration !== void 0 && (!Number.isFinite(options2.acceleration) || options2.acceleration <= 0))
      throw new RangeError("Mavis MCE6812B");
    if (options2.restitution !== void 0 && (!Number.isFinite(options2.restitution) || options2.restitution < 0 || options2.restitution >= 1))
      throw new RangeError("Mavis MCBAF5AE");
    if (options2.velocity !== void 0 && !Number.isFinite(options2.velocity))
      throw new RangeError("Mavis MC4B35E6");
    if (options2.duration !== void 0 || options2.ease !== void 0 || options2.bounce !== void 0)
      throw new TypeError("Mavis MC10EC81");
  };
  const current = () => {
    const binding = bindings.get(surface);
    if (!(binding == null ? void 0 : binding.valid))
      throw new Error("Motion surface is unavailable. Wait for the component to mount/load.");
    return binding;
  };
  const source = (value, binding, input = false) => {
    const state = values.get(value);
    if (!state || state.binding.context !== binding.context || value.disposed || input && !state.input)
      throw new TypeError("Mavis MCC64A43");
    return state;
  };
  const run = (invoke) => {
    const binding = current();
    const playback = invoke(binding.adapter);
    binding.active.add(playback);
    const forget = () => {
      binding.active.delete(playback);
    };
    void playback.finished.then(forget, forget);
    const handle = controlledMotionPlayback(playback, () => binding.valid);
    playbackOwners.set(handle, binding);
    return handle;
  };
  const surface = {
    get available() {
      var _a;
      return Boolean((_a = bindings.get(surface)) == null ? void 0 : _a.valid);
    },
    animate(values2, options2) {
      checkMotionRepeat(options2);
      if ((options2 == null ? void 0 : options2.type) === "gravity") {
        const keys = Object.keys(values2);
        if (!keys.length || keys.some((key) => key !== "x" && key !== "y"))
          throw new TypeError("Mavis MC3AAC4F");
        for (const value of Object.values(values2))
          gravityFrames(Array.isArray(value) ? value : [value], options2);
      }
      const binding = current();
      validateMotion(values2, true, () => {
        var _a, _b;
        return ((_b = (_a = binding.adapter).supports) == null ? void 0 : _b.call(_a, "shadow")) ?? false;
      });
      return run((adapter) => adapter.animate(values2, options2));
    },
    set(values2) {
      const binding = current();
      validateMotion(values2, false, () => {
        var _a, _b;
        return ((_b = (_a = binding.adapter).supports) == null ? void 0 : _b.call(_a, "shadow")) ?? false;
      });
      return run((adapter) => adapter.set(values2));
    },
    supports: (effect) => {
      var _a, _b;
      return ((_b = (_a = current().adapter).supports) == null ? void 0 : _b.call(_a, effect)) ?? false;
    },
    particles(options2) {
      const binding = current();
      if (!binding.adapter.particles)
        throw new Error("Particles are unavailable.");
      return ownDecoration(binding, "particles", binding.adapter.particles(options2));
    },
    confetti(options2) {
      const binding = current();
      if (!binding.adapter.confetti)
        throw new Error("Confetti is unavailable.");
      return ownDecoration(binding, "confetti", binding.adapter.confetti(options2));
    },
    blur(options2) {
      const binding = current();
      if (!binding.adapter.blur)
        throw new Error("Blur is unavailable.");
      const raw = binding.adapter.blur(options2);
      return own(binding, {
        animate: (amount, timing) => run(() => raw.animate(amount, timing)),
        set: (amount) => raw.set(amount),
        stop: () => raw.stop(),
        snapshot: () => raw.snapshot(),
        dispose: () => raw.dispose()
      });
    },
    glass(options2) {
      glassOptions(options2);
      const binding = current();
      if (!binding.adapter.glass)
        throw new Error("Glass is unavailable.");
      const raw = binding.adapter.glass(options2);
      return own(binding, {
        animate: (amount, timing) => {
          glassAmount(amount);
          return run(() => raw.animate(amount, timing));
        },
        set: (amount) => {
          glassAmount(amount);
          raw.set(amount);
        },
        stop: () => raw.stop(),
        snapshot: () => raw.snapshot(),
        dispose: () => raw.dispose()
      });
    },
    shape(options2) {
      const binding = current();
      if (!binding.adapter.shape)
        throw new Error("Shapes are unavailable.");
      const raw = binding.adapter.shape(options2);
      return own(binding, {
        animate: (values2, timing) => run(() => raw.animate(values2, timing)),
        set: (values2) => raw.set(values2),
        stop: () => raw.stop(),
        get suspended() {
          return raw.suspended;
        },
        suspend: () => raw.suspend(),
        resume: () => raw.resume(),
        dispose: () => raw.dispose()
      });
    },
    gradientText(options2) {
      const binding = current();
      if (!binding.adapter.gradientText)
        throw new Error("Text gradients are unavailable.");
      if (!Array.isArray(options2 == null ? void 0 : options2.colors) || options2.colors.length < 2 || options2.colors.length > 8 || options2.colors.some((color) => typeof color !== "string"))
        throw new TypeError("Mavis MC3EF893");
      const raw = binding.adapter.gradientText(options2);
      return own(binding, {
        get supported() {
          return raw.supported;
        },
        get suspended() {
          return raw.suspended;
        },
        play: (timing) => run(() => raw.play(timing)),
        stop: () => raw.stop(),
        suspend: () => raw.suspend(),
        resume: () => raw.resume(),
        refresh: () => raw.refresh(),
        dispose: () => raw.dispose()
      });
    },
    drawing(options2) {
      const binding = current();
      if (!binding.adapter.drawing)
        throw new Error("Drawings are unavailable.");
      checkMotionDrawing(options2);
      const raw = binding.adapter.drawing(options2);
      return own(binding, {
        get suspended() {
          return raw.suspended;
        },
        set(values2) {
          checkMotionDrawing(values2);
          raw.set(values2);
        },
        update(items) {
          checkMotionDrawing({ items });
          raw.update(items);
        },
        snapshot: () => raw.snapshot(),
        suspend: () => raw.suspend(),
        resume: () => raw.resume(),
        dispose: () => raw.dispose()
      });
    },
    liquid(options2) {
      const binding = current();
      if (!binding.adapter.liquid)
        throw new Error("Liquid images are unavailable.");
      return own(binding, binding.adapter.liquid(options2));
    },
    async imageEffect(name, options2) {
      const binding = current();
      if (!binding.adapter.imageEffect)
        throw new Error("Image effects are unavailable.");
      const raw = await binding.adapter.imageEffect(name, options2, () => binding.valid);
      if (!binding.valid) {
        raw.stop();
        throw new Error("Image presentation changed while preparing the effect.");
      }
      const control = run(() => raw);
      return Object.defineProperties(control, {
        reverse: {
          value: () => {
            if (!binding.valid)
              throw new Error("Image presentation is disposed.");
            raw.reverse();
          }
        },
        finish: {
          value: () => {
            if (!binding.valid)
              throw new Error("Image presentation is disposed.");
            raw.finish();
          }
        }
      });
    },
    symbolEffect: (name, options2) => run((adapter) => {
      if (!adapter.symbolEffect)
        throw new Error("Icon effects are unavailable.");
      return adapter.symbolEffect(name, options2);
    }),
    followKeyboard(options2) {
      const binding = current();
      if (!binding.adapter.followKeyboard)
        throw new Error("Keyboard following is unavailable.");
      if ((options2 == null ? void 0 : options2.offset) !== void 0 && (!Number.isFinite(options2.offset) || options2.offset < 0))
        throw new RangeError("Mavis MC74D6F1");
      return own(binding, binding.adapter.followKeyboard(options2));
    },
    gradient(options2) {
      const binding = current();
      if (!binding.adapter.gradient)
        throw new Error("Gradients are unavailable.");
      const raw = binding.adapter.gradient(options2);
      const children = /* @__PURE__ */ new Set();
      return own(binding, {
        type: raw.type,
        get suspended() {
          return raw.suspended;
        },
        animate: (values2, options3) => {
          checkMotionRepeat(options3);
          return run(() => raw.animate(values2, options3));
        },
        set: (values2) => raw.set(values2),
        stop: () => raw.stop(),
        suspend: () => raw.suspend(),
        resume: () => raw.resume(),
        bind(input) {
          const parents = /* @__PURE__ */ new Set();
          const unwrap = (value) => {
            const state = source(value, binding);
            parents.add(state);
            return state.raw;
          };
          const values2 = mapGradientBindings(input, (value) => unwrap(value), (value) => unwrap(value));
          const linked = raw.bind(values2);
          const handle = own(binding, {
            dispose() {
              children.delete(handle);
              linked.dispose();
            }
          });
          children.add(handle);
          for (const parent of parents)
            depend(parent, handle);
          return handle;
        },
        dispose() {
          for (const child of [...children])
            child.dispose();
          raw.dispose();
        }
      });
    },
    shimmer(options2) {
      const binding = current();
      if (!binding.adapter.shimmer)
        throw new Error("Shimmer is unavailable.");
      return own(binding, binding.adapter.shimmer(options2));
    },
    loader(options2) {
      const binding = current();
      if (!binding.adapter.loader)
        throw new Error("Loaders are unavailable.");
      return own(binding, binding.adapter.loader(options2));
    },
    circular() {
      const binding = current();
      if (!binding.adapter.circular)
        throw new Error("Circular visibility is unavailable.");
      const raw = binding.adapter.circular();
      return own(binding, {
        supported: raw.supported,
        reveal: (options2) => run(() => raw.reveal(options2)),
        conceal: (options2) => run(() => raw.conceal(options2)),
        dispose: () => raw.dispose()
      });
    },
    animateText: (options2) => run((adapter) => {
      if (!adapter.animateText)
        throw new Error("Text entrance is unavailable.");
      return adapter.animateText(options2);
    }),
    rollTo: (value, options2) => run((adapter) => {
      if (!adapter.rollTo)
        throw new Error("Rolling text is unavailable.");
      return adapter.rollTo(value, options2);
    }),
    use(setup) {
      return surface.onAvailable(() => {
        var _a, _b;
        const binding = current();
        const start = (adapter) => {
          const child = createMotionSurface();
          const unbind = bindMotionSurface(child, adapter, binding.context);
          binding.children.add(child);
          let cleanup;
          try {
            cleanup = setup(child);
            if (cleanup !== void 0 && typeof cleanup !== "function")
              throw new TypeError(true ? "Mavis MCD131EC" : "Motion setup must return a cleanup function, not a promise.");
          } catch (error) {
            binding.children.delete(child);
            unbind();
            throw error;
          }
          return () => {
            binding.children.delete(child);
            try {
              cleanup == null ? void 0 : cleanup();
            } finally {
              unbind();
            }
          };
        };
        return ((_b = (_a = binding.adapter).use) == null ? void 0 : _b.call(_a, start)) ?? start(binding.adapter);
      });
    },
    haptic(style) {
      var _a, _b;
      assertMotionHapticStyle(style);
      const binding = current();
      return ((_b = (_a = binding.adapter).haptic) == null ? void 0 : _b.call(_a, style)) ?? { backend: "none", status: "unavailable" };
    },
    sensor(kind, options2) {
      assertMotionSensorKind(kind);
      const binding = current();
      if (!binding.adapter.sensor)
        throw new Error("Sensor input is unavailable.");
      const replays = /* @__PURE__ */ new Set();
      let disposed = false, reported;
      const shown = (status) => disposed ? "disposed" : replays.size && status === "active" ? "replaying" : status;
      const report = (status) => {
        var _a;
        const next = shown(status);
        if (next === reported)
          return;
        reported = next;
        (_a = options2 == null ? void 0 : options2.onStatus) == null ? void 0 : _a.call(options2, next);
      };
      const raw = binding.adapter.sensor(kind, { ...options2, onStatus: report });
      const values2 = [];
      const wrap = (value) => {
        const result = ownValue(binding, value, false);
        values2.push(result);
        return result;
      };
      const x = wrap(raw.x), y = wrap(raw.y), z = wrap(raw.z);
      const quaternion = raw.quaternion && {
        x: wrap(raw.quaternion.x),
        y: wrap(raw.quaternion.y),
        z: wrap(raw.quaternion.z),
        w: wrap(raw.quaternion.w)
      };
      const assert = () => {
        if (disposed || !binding.valid)
          throw new Error("Sensor presentation is disposed.");
      };
      const control = {
        kind: raw.kind,
        unit: motionSensorUnits[raw.kind],
        x,
        y,
        z,
        quaternion,
        get status() {
          return shown(raw.status);
        },
        get available() {
          return !disposed && raw.available;
        },
        get paused() {
          return raw.paused;
        },
        pause() {
          assert();
          raw.pause();
        },
        resume() {
          assert();
          raw.resume();
        },
        recenter() {
          assert();
          raw.recenter();
        },
        async requestPermission() {
          assert();
          const result = await raw.requestPermission();
          return disposed || !binding.valid ? "unavailable" : result;
        },
        snapshot: () => {
          const snapshot = raw.snapshot();
          return {
            ...snapshot,
            status: shown(snapshot.status),
            unit: motionSensorUnits[raw.kind],
            sampleSource: snapshot.sampleSource ?? (snapshot.backend === "replay" ? "replay" : snapshot.samples > 0 ? "device" : "none")
          };
        },
        replay(samples, options3) {
          assert();
          checkMotionSensorSamples(raw.kind, samples, options3);
          const handle = raw.replay(samples, options3);
          replays.add(handle);
          report(raw.status);
          const forget = () => {
            replays.delete(handle);
            if (!disposed)
              report(raw.status);
          };
          void handle.finished.then(forget, forget);
          return handle;
        },
        dispose() {
          disposed = true;
          for (const replay of replays)
            replay.stop();
          replays.clear();
          for (const value of values2)
            value.dispose();
          raw.dispose();
        }
      };
      return own(binding, control);
    },
    pointerFollow(region, options2 = {}) {
      const binding = current();
      validatePointer(options2);
      const state = regionState(region);
      if (!binding.adapter.pointerFollow)
        throw new Error("Pointer input is unavailable.");
      const raw = binding.adapter.pointerFollow(state.adapter, options2);
      const x = ownValue(binding, raw.x, false);
      const y = ownValue(binding, raw.y, false);
      const presence = ownValue(binding, raw.presence, false);
      const control = own(binding, {
        x,
        y,
        presence,
        // Hover can become available after the native view loads.
        get execution() {
          return raw.execution;
        },
        get available() {
          return raw.available;
        },
        get active() {
          return raw.active;
        },
        update: (state2) => raw.update(state2),
        refresh: () => raw.refresh(),
        dispose() {
          state.resources.delete(control);
          x.dispose();
          y.dispose();
          presence.dispose();
          raw.dispose();
        }
      });
      state.resources.add(control);
      return control;
    },
    onAvailable(setup) {
      let cleanup;
      const invoke = () => {
        const binding = current();
        const before = new Set(binding.resources);
        const active = new Set(binding.active);
        let release;
        try {
          release = setup();
        } catch (error) {
          for (const resource of [...binding.resources].reverse())
            if (!before.has(resource))
              resource.dispose();
          for (const handle of binding.active)
            if (!active.has(handle))
              handle.stop();
          throw error;
        }
        const resources = [...binding.resources].filter((resource) => !before.has(resource));
        const playback = [...binding.active].filter((handle) => !active.has(handle));
        let disposed = false;
        cleanup = () => {
          if (disposed)
            return;
          disposed = true;
          binding.cleanup.delete(cleanup);
          const errors = [];
          for (const dispose of [
            () => release == null ? void 0 : release(),
            ...resources.reverse().map((resource) => () => resource.dispose()),
            ...playback.map((handle) => () => {
              if (binding.active.has(handle))
                handle.stop();
            })
          ]) {
            try {
              dispose();
            } catch (error) {
              errors.push(error);
            }
          }
          cleanup = void 0;
          if (errors.length)
            throw motionCleanupError(errors, "Motion setup cleanup failed.");
        };
        binding.cleanup.add(cleanup);
        return cleanup;
      };
      setups.get(surface).add(invoke);
      if (surface.available) {
        try {
          invoke();
        } catch (error) {
          setups.get(surface).delete(invoke);
          throw error;
        }
      }
      return () => {
        setups.get(surface).delete(invoke);
        cleanup == null ? void 0 : cleanup();
        cleanup = void 0;
      };
    },
    animateValue(value, frames, options2) {
      checkMotionRepeat(options2);
      gravityFrames(Array.isArray(frames) ? frames : [frames], options2);
      const binding = current();
      const parent = source(value, binding, true);
      if (!binding.adapter.animateValue)
        throw new Error("Scalar playback is unavailable.");
      const handle = run((adapter) => adapter.animateValue(parent.raw, frames, options2));
      const dependent = { dispose: () => handle.stop() };
      depend(parent, dependent);
      const forget = () => {
        parent.dependents.delete(dependent);
        dependencies.delete(dependent);
      };
      void handle.finished.then(forget, forget);
      return handle;
    },
    stopValue(value, options2) {
      const binding = current();
      const parent = source(value, binding, true);
      if (!binding.adapter.stopValue)
        throw new Error("Scalar playback is unavailable.");
      binding.adapter.stopValue(parent.raw, options2);
    },
    playbackProgress(playback) {
      const binding = current();
      const owner = playbackOwners.get(playback);
      if (!(owner == null ? void 0 : owner.valid) || owner.context !== binding.context)
        throw new TypeError("Mavis MCCF2E21");
      if (!binding.adapter.playbackProgress)
        throw new Error("Playback progress is unavailable.");
      return ownValue(binding, binding.adapter.playbackProgress(motionPlaybackAdapter(playback)), false);
    },
    decay(velocity, options2) {
      return run((adapter) => {
        if (!adapter.decay)
          throw new Error("Decay playback is unavailable.");
        return adapter.decay(velocity, options2);
      });
    },
    motionValue(initial) {
      const binding = current();
      if (!binding.adapter.motionValue)
        throw new Error("Continuous motion is unavailable.");
      const raw = binding.adapter.motionValue(initial);
      return ownValue(binding, raw, true);
    },
    springValue(input, options2) {
      const binding = current();
      const parent = source(input, binding);
      if (!parent.numeric)
        throw new TypeError("Mavis MC4B1D2E");
      if (!binding.adapter.springValue)
        throw new Error("Continuous motion is unavailable.");
      const raw = binding.adapter.springValue(parent.raw, options2);
      return ownValue(binding, raw, false, [parent]);
    },
    bind(input) {
      const binding = current();
      const entries = Object.entries(input).map(([key, value]) => [key, source(value, binding)]);
      if (!binding.adapter.bind)
        throw new Error("Continuous motion is unavailable.");
      const handle = own(binding, binding.adapter.bind(Object.fromEntries(entries.map(([key, state]) => [key, state.raw]))));
      for (const [, state] of entries)
        depend(state, handle);
      return handle;
    },
    scrollSection(source2, section, frames, options2 = {}) {
      const binding = current();
      const scroll = scrollSources.get(source2);
      if (!scroll)
        throw new Error("Scroll source is unavailable.");
      const region = regionState(section);
      validateScroll(frames, { range: [0, 1] });
      validateSectionScroll(options2);
      if (!binding.adapter.scrollSection)
        throw new Error("Section scroll motion is unavailable.");
      const raw = binding.adapter.scrollSection(scroll.adapter, region.adapter, frames, options2);
      const resource = { dispose: () => link.dispose() };
      const link = own(binding, {
        get execution() {
          return raw.execution;
        },
        refresh: () => raw.refresh(),
        dispose() {
          scroll.links.delete(link);
          region.resources.delete(resource);
          raw.dispose();
        }
      });
      scroll.links.add(link);
      region.resources.add(resource);
      return link;
    },
    scrollLinked(source2, frames, options2) {
      const binding = current();
      const state = scrollSources.get(source2);
      if (!state)
        throw new Error("Scroll source is unavailable.");
      validateScroll(frames, options2);
      if (!binding.adapter.scrollLinked)
        throw new Error("Scroll motion is unavailable.");
      const raw = binding.adapter.scrollLinked(state.adapter, frames, options2);
      const link = own(binding, {
        get execution() {
          return raw.execution;
        },
        refresh: () => raw.refresh(),
        dispose() {
          state.links.delete(link);
          raw.dispose();
        }
      });
      state.links.add(link);
      return link;
    },
    refresh() {
      var _a, _b;
      (_b = (_a = current().adapter).refresh) == null ? void 0 : _b.call(_a);
    },
    drag(options2) {
      const binding = current();
      if (!binding.adapter.drag)
        throw new Error("Drag input is unavailable.");
      const { value, ...input } = options2;
      const parent = value && source(value, binding, true);
      const sampled = {};
      const axes = {};
      const read = (key) => {
        var _a;
        if (axes[key])
          return axes[key];
        let origin = value && key === options2.axis ? value : void 0;
        if (!origin) {
          if (!binding.adapter.motionValue)
            throw new Error("Continuous motion is unavailable.");
          const initial = ((_a = raw.position) == null ? void 0 : _a[key]) ?? 0;
          origin = sampled[key] = ownValue(binding, binding.adapter.motionValue(initial), true);
        }
        return axes[key] = origin.to([-1, 1], [-1, 1], { clamp: false });
      };
      let live = true, contact = false;
      const sample = (point) => {
        const current2 = sampled[options2.axis];
        if (live && binding.valid && current2 && !current2.disposed)
          current2.set(point[options2.axis]);
      };
      const raw = binding.adapter.drag({
        ...input,
        ...parent && { value: parent.raw },
        onStart(point) {
          contact = true;
          sample(point);
        },
        onMove: parent ? input.onMove : (event) => {
          var _a;
          sample(event);
          (_a = input.onMove) == null ? void 0 : _a.call(input, event);
        },
        onRelease(event) {
          var _a;
          contact = false;
          sample(event);
          (_a = input.onRelease) == null ? void 0 : _a.call(input, event);
        },
        onSettle: sample,
        onCancel(point) {
          var _a;
          const interrupted = contact;
          contact = false;
          sample(point);
          if (live && binding.valid && interrupted)
            (_a = input.onCancel) == null ? void 0 : _a.call(input);
        }
      });
      const handle = own(binding, {
        gesture: raw.gesture,
        relate: raw.relate,
        get x() {
          return read("x");
        },
        get y() {
          return read("y");
        },
        get dragging() {
          return raw.dragging;
        },
        pause() {
          contact = false;
          raw.pause();
        },
        resume: () => raw.resume(),
        cancel() {
          contact = false;
          raw.cancel();
        },
        dispose: () => raw.dispose()
      });
      if (parent)
        depend(parent, handle);
      onMotionResourceDispose(handle, () => {
        live = false;
        for (const axis of Object.values(axes))
          axis.dispose();
        for (const axis of Object.values(sampled))
          axis.dispose();
      });
      return handle;
    }
  };
  bindings.set(surface, void 0);
  setups.set(surface, /* @__PURE__ */ new Set());
  lifetimes.set(surface, options.lifetime ?? "presentation");
  replacements.set(surface, (effect) => run((adapter) => {
    if (!adapter.symbolEffect)
      throw new Error("Icon effects are unavailable.");
    return adapter.symbolEffect(effect);
  }));
  return surface;
}
const replacements = /* @__PURE__ */ new WeakMap();
function replaceMotionSymbol(surface, effect) {
  const replace = replacements.get(surface);
  if (!replace)
    throw new TypeError("Mavis MC981A35");
  return replace(effect);
}
const componentRegions = /* @__PURE__ */ new WeakSet();
function isComponentMotionRegion(region) {
  return componentRegions.has(region);
}
function useComponentMoment(source, pick = "bump", options = {}) {
  const { theme } = useMavisTheme();
  const surface = markRaw(createMotionSurface());
  let active;
  function play(kind, delay = 0) {
    if (!surface.available)
      return;
    const { keyframes, transition } = momentMotion(theme.value, kind);
    active = surface.animate(keyframes, {
      ...transition,
      ...delay ? { delay } : {},
      ...componentHaptic(surface, options.haptic)
    });
  }
  onScopeDispose(surface.use(() => {
    var _a;
    if (options.appear)
      play(options.appear, momentStagger(theme.value, ((_a = options.index) == null ? void 0 : _a.call(options)) ?? 0));
    return () => active == null ? void 0 : active.stop();
  }));
  return { surface, play };
}
const maximum = 256;
const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(void 0, { granularity: "grapheme" }) : void 0;
function withinTextMotionBudget(text) {
  if (text.length <= maximum)
    return true;
  let count = 0;
  for (const _ of (segmenter == null ? void 0 : segmenter.segment(text)) ?? text) {
    if (++count > maximum)
      return false;
  }
  return true;
}
function useReplacement(read, options) {
  const { theme } = useMavisTheme();
  const copies = shallowRef([]);
  const owned = /* @__PURE__ */ new Map();
  const recipe = () => replacementMotion(theme.value, options.motion);
  let next = 0;
  function create(value, enter) {
    const key = next++;
    const surface = markRaw(createMotionSurface());
    const entry = { release() {
    } };
    let arriving = enter;
    owned.set(key, entry);
    entry.release = surface.use((owner) => {
      const { enter: enter2, rest: rest2 } = recipe();
      if (arriving) {
        arriving = false;
        entry.playback = owner.animate(enter2.keyframes, enter2.transition);
      } else
        owner.set(rest2);
      return () => {
        var _a;
        return (_a = entry.playback) == null ? void 0 : _a.stop();
      };
    });
    return markRaw({ key, value, leaving: false, surface });
  }
  function forget(key) {
    const entry = owned.get(key);
    if (!entry)
      return false;
    owned.delete(key);
    entry.release();
    return true;
  }
  function leave(copy) {
    const entry = owned.get(copy.key);
    if (!entry || !copy.surface.available) {
      forget(copy.key);
      return void 0;
    }
    const { exit } = recipe();
    const playback = copy.surface.animate(exit.keyframes, exit.transition);
    entry.playback = playback;
    const done = () => {
      if (forget(copy.key))
        copies.value = copies.value.filter((item) => item.key !== copy.key);
    };
    void playback.finished.then(done, done);
    return markRaw({ ...copy, leaving: true });
  }
  const initial = read();
  if (initial !== null && initial !== void 0)
    copies.value = [create(initial, options.appear ?? false)];
  watch(read, (value) => {
    const list = copies.value;
    const current = list.find((copy) => !copy.leaving);
    const present = value !== null && value !== void 0;
    if (current && present && (options.same ?? Object.is)(value, current.value)) {
      if (value !== current.value)
        copies.value = list.map((copy) => copy === current ? markRaw({ ...copy, value }) : copy);
      return;
    }
    if (!current && !present)
      return;
    const updated = [];
    for (const copy of list) {
      if (copy !== current)
        updated.push(copy);
      else {
        const leaving = leave(copy);
        if (leaving)
          updated.push(leaving);
      }
    }
    if (present)
      updated.push(create(value, true));
    copies.value = updated;
  }, { flush: "pre" });
  onScopeDispose(() => {
    for (const key of [...owned.keys()])
      forget(key);
  });
  return copies;
}
function useFadeState(visible) {
  const { theme } = useMavisTheme();
  const surface = markRaw(createMotionSurface());
  let playback;
  onScopeDispose(surface.use((owner) => {
    owner.set({ opacity: visible() ? 1 : 0 });
    return () => playback == null ? void 0 : playback.stop();
  }));
  watch(visible, (value) => {
    if (!surface.available)
      return;
    const { enter, exit } = replacementMotion(theme.value, "fade");
    playback = surface.animate({ opacity: value ? 1 : 0 }, (value ? enter : exit).transition);
  }, { flush: "post" });
  return surface;
}
function useHandover(left) {
  const { theme } = useMavisTheme();
  const surface = markRaw(createMotionSurface());
  onScopeDispose(surface.use((owner) => {
    const { exit } = replacementMotion(theme.value, "fade");
    const playback = owner.animate(exit.keyframes, exit.transition);
    let bound = true;
    void playback.finished.then(() => {
      if (bound)
        left();
    });
    return () => {
      bound = false;
      playback.stop();
    };
  }));
  return surface;
}
const fieldMessageProps = {
  text: { type: String, default: "" },
  tone: { type: String, default: "muted" },
  variant: { type: String, default: "caption" },
  /** The live message's id, for the control it describes. A leaving copy never carries it. */
  id: { type: String, default: void 0 },
  /**
   * The gap the parent leaves before the message. The message takes it inside its own height, so
   * it eases from nothing instead of jumping by the gap.
   */
  gap: { type: [String, Number], default: 0 }
};
function useFieldMessage(props) {
  return useReplacement(() => props.text ? { text: props.text, tone: props.tone } : null, {
    motion: "message",
    same: (next, current) => next.text === current.text && next.tone === current.tone
  });
}
function useTextRoll(surface, value) {
  const { theme } = useMavisTheme();
  let playback;
  watch(value, (next, previous) => {
    const target = surface();
    if (!(target == null ? void 0 : target.available) || !withinTextMotionBudget(String(next)) || !withinTextMotionBudget(String(previous)))
      return;
    const motion = theme.value.motion;
    try {
      playback = target.rollTo(next, {
        duration: motion.releaseDuration,
        bounce: Math.min(0.3, motion.releaseBounce),
        stagger: 24,
        tabular: false
      });
    } catch {
    }
  }, { flush: "pre" });
  onScopeDispose(() => playback == null ? void 0 : playback.stop());
}
const layoutDirection = Symbol("mavis.layout");
function useLayoutShrink() {
  const direction = inject$1(layoutDirection, "column");
  return computed(() => unref(direction) === "row" ? 1 : 0);
}
const constructors = {
  string: String,
  number: Number,
  boolean: Boolean,
  object: Object,
  function: Function
};
function vueProperty(definition) {
  const kinds = Array.isArray(definition.kind) ? definition.kind : [definition.kind];
  const types = kinds.map((kind) => constructors[kind]);
  return {
    type: types.length === 1 ? types[0] : types,
    ..."default" in definition ? { default: definition.default } : {},
    ...definition.required ? { required: true } : {},
    ...definition.values ? { validator: (value) => definition.values.includes(value) } : {}
  };
}
function vueProps(properties) {
  return Object.fromEntries(Object.entries(properties).map(([key, value]) => [key, vueProperty(value)]));
}
function choice(values2, defaultValue) {
  return {
    type: String,
    default: defaultValue,
    validator: (value) => values2.includes(value)
  };
}
const spacingProp = vueProperty(spacingProperty);
const radiusProp = vueProperty(radiusProperty);
const dimensionProp = vueProperty(dimensionProperty);
const viewProps = vueProps(viewContract);
function viewAttrs(props) {
  return {
    id: props.id,
    accessibilityLabel: props.accessibilityLabel,
    accessibilityHidden: props.accessibilityHidden
  };
}
const flexProps = vueProps(flexContract);
const boxProps = vueProps(boxContract);
const motionBoxProps = vueProps(motionBoxContract);
({
  ...viewProps,
  ...flexProps
});
({
  ...viewProps,
  ...flexProps
});
const separatorProps = {
  id: viewProps.id,
  orientation: choice(["horizontal", "vertical"], "horizontal"),
  length: { type: Number, default: void 0 },
  spacing: { ...spacingProp, default: "none" },
  inset: { ...spacingProp, default: "none" }
};
const avatarProps = {
  ...viewProps,
  src: { type: String, default: "" },
  name: { type: String, default: "" },
  size: choice(["sm", "md", "lg", "xl"], "md"),
  shape: choice(["circle", "square"], "circle")
};
const badgeProps = {
  ...viewProps,
  text: { type: [String, Number], required: true },
  size: choice(["sm", "md"], "md"),
  tone: choice(["neutral", "primary", "accent", "success", "warning", "danger"], "neutral"),
  /** False plays the exit and then leaves the layout; true pops back in. */
  visible: { type: Boolean, default: true },
  /** Pops in when first presented. */
  appear: Boolean,
  /** A decorative ring that keeps asking for attention. */
  pulse: Boolean
};
({
  id: viewProps.id,
  accessibilityHidden: viewProps.accessibilityHidden,
  ...flexProps
});
({
  id: viewProps.id,
  accessibilityHidden: viewProps.accessibilityHidden,
  ...flexProps
});
const progressProps = {
  id: viewProps.id,
  accessibilityHidden: viewProps.accessibilityHidden,
  ...flexProps,
  width: dimensionProp,
  value: { type: Number, default: 0 },
  max: { type: Number, default: 100 },
  indeterminate: Boolean,
  label: { type: String, required: true },
  indeterminateLabel: { type: String, default: "Loading" },
  size: choice(["sm", "md", "lg"], "md"),
  tone: choice(["primary", "accent", "success", "warning", "danger"], "primary"),
  /** A confetti burst when a determinate value reaches max. */
  celebrate: Boolean
};
({
  id: viewProps.id,
  accessibilityHidden: viewProps.accessibilityHidden,
  ...flexProps
});
const skeletonProps = {
  id: viewProps.id,
  ...flexProps,
  width: dimensionProp,
  height: { ...dimensionProp, default: 16 },
  radius: { ...radiusProp, default: "sm" },
  animated: { type: Boolean, default: true },
  effect: choice(["pulse", "shimmer", "wave"], "pulse"),
  /** False hands over to the default slot, which arrives in place of the shape. */
  loading: { type: Boolean, default: true },
  /** Order in a staged hand-over: each step arrives a beat after the previous one. */
  index: { type: Number, default: 0 }
};
const rowProps = vueProps(rowContract);
const columnProps = vueProps(columnContract);
const { motionRegion: _columnMotionRegion, ...columnLayoutProps } = columnProps;
({
  ...boxProps,
  motionRegion: columnProps.motionRegion
});
({
  ...columnProps
});
({
  ...vueProps(navigationContract),
  ...boxProps
});
const buttonProps = vueProps(buttonContract);
const tones = paletteTones;
const weightProp = vueProperty(weightProperty);
const spanProps = {
  text: { type: String, default: void 0 },
  weight: weightProp,
  tone: { type: String, default: void 0 },
  emphasis: { type: String, default: void 0 }
};
const textProps = vueProps(textContract);
const sliderProps = {
  id: viewProps.id,
  accessibilityHidden: viewProps.accessibilityHidden,
  modelValue: { type: Number, default: 0 },
  min: { type: Number, default: 0 },
  max: { type: Number, default: 100 },
  step: { type: Number, default: 1 },
  disabled: Boolean,
  label: { type: String, required: true },
  /** A bubble above the thumb while the value is being changed. */
  showValue: { type: Boolean, default: true },
  /** Words for the current value: the bubble and the accessible value text everywhere. */
  formatValue: { type: Function, default: void 0 },
  /** Marks each step along the track when there are at most twenty. */
  ticks: Boolean,
  hapticOnStep: Boolean
};
const booleanControlProps = {
  id: viewProps.id,
  accessibilityHidden: viewProps.accessibilityHidden,
  ...flexProps,
  width: dimensionProp,
  modelValue: Boolean,
  label: { type: String, required: true },
  helperText: { type: String, default: "" },
  disabled: Boolean
};
const switchProps = booleanControlProps;
const switchEmits = { "update:modelValue": (value) => typeof value === "boolean" };
const checkboxProps = {
  ...booleanControlProps,
  indeterminate: Boolean,
  indeterminateLabel: { type: String, default: "Partially selected" }
};
const checkboxEmits = {
  "update:modelValue": (value) => typeof value === "boolean",
  "update:indeterminate": (value) => typeof value === "boolean"
};
({
  id: viewProps.id,
  accessibilityHidden: viewProps.accessibilityHidden,
  ...flexProps
});
({
  id: viewProps.id,
  accessibilityHidden: viewProps.accessibilityHidden,
  ...flexProps
});
({
  id: viewProps.id,
  accessibilityHidden: viewProps.accessibilityHidden,
  ...flexProps
});
({
  id: viewProps.id,
  accessibilityHidden: viewProps.accessibilityHidden,
  ...flexProps
});
({
  id: viewProps.id
});
const inputProps = vueProps(inputContract);
const inputEmits = {
  action: () => true,
  "update:modelValue": (value) => typeof value === "string",
  focus: () => true,
  blur: () => true,
  submit: (value) => typeof value === "string",
  escape: () => true
};
const iconProps = {
  id: viewProps.id,
  motionSurface: { type: Object, default: void 0 },
  /** Optional native iOS SF Symbol artwork; name remains the portable fallback. */
  systemName: { type: String, default: void 0 },
  /**
   * With a motionSurface, a change of name (or iOS systemName) plays Jolt's symbol replacement
   * instead of swapping the artwork at once. Read when the icon mounts.
   */
  replace: Boolean,
  name: { type: String, required: true },
  size: {
    type: [String, Number],
    default: "md",
    validator: (value) => typeof value === "number" || value in iconSizes
  },
  tone: choice(tones, "text"),
  /** Accessible name. Without it the icon is decorative and hidden from assistive technology. */
  label: { type: String, default: void 0 }
};
({
  ...viewProps
});
({ ...columnLayoutProps });
({
  id: viewProps.id,
  accessibilityLabel: viewProps.accessibilityLabel,
  padding: { ...spacingProp },
  align: columnProps.align
});
const actionEmits = { click: () => true, error: (_error) => true };
const sliderEmits = { "update:modelValue": (value) => Number.isFinite(value) };
function rest(frames) {
  const values2 = {};
  for (const [key, value] of Object.entries(frames)) {
    const last = Array.isArray(value) ? value[value.length - 1] : value;
    if (typeof last === "number")
      values2[key] = last;
  }
  return values2;
}
function useMomentPresence(visible, options = {}) {
  var _a;
  const { theme } = useMavisTheme();
  const surface = markRaw(createMotionSurface());
  const present = ref(visible());
  let playback;
  let revision = 0;
  let entering = Boolean(present.value && ((_a = options.appear) == null ? void 0 : _a.call(options)));
  function enter(owner) {
    const { keyframes, transition } = momentMotion(theme.value, options.enter ?? "pop");
    playback = owner.animate(keyframes, transition);
  }
  onScopeDispose(surface.use((owner) => {
    if (entering)
      enter(owner);
    entering = false;
    return () => playback == null ? void 0 : playback.stop();
  }));
  watch(visible, (next) => {
    const token = ++revision;
    if (next) {
      if (!present.value) {
        entering = true;
        present.value = true;
      } else if (surface.available) {
        const { keyframes: keyframes2, transition: transition2 } = momentMotion(theme.value, options.enter ?? "pop");
        playback = surface.animate(rest(keyframes2), transition2);
      }
      return;
    }
    if (!surface.available) {
      present.value = false;
      return;
    }
    const { keyframes, transition } = momentMotion(theme.value, options.leave ?? "leave");
    playback = surface.animate(rest(keyframes), transition);
    void playback.finished.then(() => {
      if (token === revision)
        present.value = false;
    });
  }, { flush: "post" });
  return {
    surface,
    present,
    /** A moment on the same surface, skipped while it is leaving or absent. */
    play(kind) {
      if (!surface.available || !visible())
        return;
      const { keyframes, transition } = momentMotion(theme.value, kind);
      playback = surface.animate(keyframes, transition);
    }
  };
}
function useMotionLoop(running, cycle, paused = () => false) {
  const surface = markRaw(createMotionSurface());
  onScopeDispose(surface.use((owner) => {
    let playback;
    const stopLoop = watch(() => {
      const loop = cycle();
      return running() ? `run:${JSON.stringify(loop)}` : `rest:${JSON.stringify(loop.rest)}`;
    }, (key) => {
      playback == null ? void 0 : playback.stop();
      playback = void 0;
      const { frames, options, rest: rest2 } = cycle();
      if (key.startsWith("rest:")) {
        owner.set(rest2);
        return;
      }
      playback = owner.animate(frames, { repeat: Infinity, ...options });
      if (paused())
        playback.pause();
    }, { immediate: true });
    const stopPause = watch(paused, (hold) => {
      if (!playback)
        return;
      if (hold)
        playback.pause();
      else
        playback.resume();
    });
    return () => {
      stopLoop();
      stopPause();
      playback == null ? void 0 : playback.stop();
      playback = void 0;
    };
  }));
  return surface;
}
function useProgressCompletion(complete, options) {
  const { theme } = useMavisTheme();
  const surface = markRaw(createMotionSurface());
  let playback;
  let decoration;
  function clear() {
    decoration == null ? void 0 : decoration.dispose();
    decoration = void 0;
  }
  onScopeDispose(surface.use(() => () => {
    playback == null ? void 0 : playback.stop();
    clear();
  }));
  watch(complete, (done) => {
    clear();
    if (!done || !surface.available)
      return;
    const celebrate = options.celebrate() && options.allowed();
    playback = surface.animate({ scaleY: [1, 2.2, 1] }, {
      ...momentMotion(theme.value, "bump").transition,
      ...celebrate ? componentHaptic(surface, "light") : {}
    });
    if (celebrate && surface.supports("confetti"))
      decoration = surface.confetti({ count: 44, colors: options.colors() });
  }, { flush: "post" });
  return surface;
}
function createArrival(ui) {
  return defineComponent({
    name: "MavisArrival",
    inheritAttrs: false,
    props: { animated: Boolean, index: { type: Number, default: 0 } },
    setup(props, { attrs, slots }) {
      const { theme } = useMavisTheme();
      const surface = markRaw(createMotionSurface());
      let playback;
      const animated = props.animated;
      onScopeDispose(surface.use((owner) => {
        if (animated) {
          const { keyframes, transition } = momentMotion(theme.value, "arrive");
          const delay = momentStagger(theme.value, props.index);
          playback = owner.animate(keyframes, { ...transition, ...delay ? { delay } : {} });
        }
        return () => playback == null ? void 0 : playback.stop();
      }));
      return () => h(ui.Box, { ...attrs, motionSurface: surface }, { default: () => h(ui.Column, null, slots) });
    }
  });
}
const MSpan = defineComponent({
  name: "MSpan",
  inheritAttrs: false,
  props: spanProps,
  setup() {
    throw new TypeError("Mavis MC434078");
  }
});
function inlineContent(nodes = [], inherited = {}) {
  var _a;
  const runs = [];
  for (const node of Array.isArray(nodes) ? nodes : [nodes]) {
    if (typeof node === "string" || typeof node === "number") {
      runs.push({ ...inherited, text: String(node) });
      continue;
    }
    if (!node || typeof node === "boolean")
      continue;
    if (node.type === Comment)
      continue;
    if (node.type === Text) {
      runs.push({ ...inherited, text: String(node.children ?? "") });
    } else if (node.type === Fragment) {
      runs.push(...inlineContent(node.children, inherited));
    } else if (node.type === MSpan) {
      const props = node.props ?? {};
      for (const key of Object.keys(props)) {
        if (!["text", "weight", "tone", "emphasis", "key"].includes(key)) {
          throw new TypeError(`MSpan does not accept ${key}; use text, weight, tone or emphasis`);
        }
      }
      if (props.emphasis !== void 0 && !["strong", "em"].includes(props.emphasis))
        throw new RangeError("Unknown text emphasis");
      const next = { ...inherited };
      if (props.emphasis === "strong") {
        next.strong = true;
        next.weight = "bold";
      }
      if (props.emphasis === "em")
        next.italic = true;
      if (props.weight !== void 0)
        next.weight = validateWeight(props.weight);
      if (props.tone !== void 0)
        next.tone = props.tone;
      const children = node.children;
      if (props.text !== void 0)
        runs.push({ ...next, text: String(props.text) });
      else if (typeof node.children === "string")
        runs.push({ ...next, text: node.children });
      else
        runs.push(...inlineContent(Array.isArray(children) ? children : (_a = children == null ? void 0 : children.default) == null ? void 0 : _a.call(children), next));
    } else {
      throw new TypeError("Mavis MCAB8318");
    }
  }
  return runs;
}
function length(value) {
  return typeof value === "number" ? `${value}px` : value;
}
function boxStyle(theme, props, defaultShrink = 0) {
  const style = {
    boxSizing: "border-box",
    flexGrow: nonNegative(props.grow, "grow"),
    flexShrink: nonNegative(props.shrink ?? defaultShrink, "shrink"),
    minWidth: 0
  };
  const padding = props.padding === void 0 ? void 0 : resolveSpace(theme, props.padding);
  const x = props.paddingX === void 0 ? padding : resolveSpace(theme, props.paddingX);
  const y = props.paddingY === void 0 ? padding : resolveSpace(theme, props.paddingY);
  if (x !== void 0) {
    style.paddingLeft = `${x}px`;
    style.paddingRight = `${x}px`;
  }
  if (y !== void 0) {
    style.paddingTop = `${y}px`;
    style.paddingBottom = `${y}px`;
  }
  if (props.radius !== void 0)
    style.borderRadius = length(resolveRadius(theme, props.radius));
  const width = length(resolveDimension(props.width));
  if (width !== void 0)
    style.width = width;
  const height = length(resolveDimension(props.height));
  if (height !== void 0)
    style.height = height;
  if (props.backgroundColor !== void 0)
    style.backgroundColor = props.backgroundColor;
  return style;
}
function webAttrs(attrs) {
  const { accessibilityLabel, accessibilityValue, accessibilityHidden, ...rest2 } = attrs;
  return {
    ...rest2,
    ...accessibilityLabel === void 0 ? {} : { "aria-label": accessibilityLabel },
    ...accessibilityValue === void 0 ? {} : { "aria-valuetext": accessibilityValue },
    ...accessibilityHidden === void 0 ? {} : { "aria-hidden": accessibilityHidden, inert: accessibilityHidden || void 0 }
  };
}
function useConnectedMotion(element, context, setup, retain = false) {
  let lease;
  const motion = useWebMotion(element, {
    get runtime() {
      if (!lease && element.value)
        lease = context.acquire(element.value.ownerDocument);
      return lease == null ? void 0 : lease.runtime;
    }
  });
  (retain ? motion.resource : motion.use)((_, target) => setup(lease.runtime, target));
  onScopeDispose$1(() => lease == null ? void 0 : lease.release());
}
const geometry = /* @__PURE__ */ new Set(["width", "height", "transform-origin"]);
const describe = (value) => JSON.stringify(value.length > 180 ? `${value.slice(0, 180)}…` : value);
function isSurfaceConflict(error) {
  return error instanceof Error && error.name === "WebSurfaceConflictError" && typeof error.element === "string" && Array.isArray(error.changes);
}
function explainSurfaceConflict(error) {
  if (!isSurfaceConflict(error) || error.cause !== void 0)
    return error;
  const changes = error.changes.map((change) => Object.freeze({ ...change }));
  const details = changes.map(({ property, previous, current }) => `${property}: ${describe(previous)} → ${describe(current)}`).join("; ");
  const guidance = changes.some((change) => geometry.has(change.property)) ? "The motion surface changed size or pivot. For an intended layout change, call surface.refresh() after it; otherwise keep the animated element stable and animate a child." : "Something outside Jolt wrote these properties on a Mavis motion surface. Move that style to a wrapper element, or dispose this surface’s playback and bindings, apply the style, then start them again.";
  return Object.assign(new Error(`External style changes on ${error.element}: ${details}. ${guidance}`, {
    cause: error
  }), { name: error.name, element: error.element, changes });
}
function explainSurfaceConflicts(target, keys) {
  for (const key of keys) {
    const method = target[key];
    if (typeof method !== "function")
      continue;
    target[key] = function(...args) {
      try {
        return method.apply(this, args);
      } catch (error) {
        throw explainSurfaceConflict(error);
      }
    };
  }
  return target;
}
const movedShadow = /* @__PURE__ */ new WeakMap();
const declaredShadow = /* @__PURE__ */ new WeakMap();
const takeShadow = (target, values2) => {
  if (!movedShadow.has(target) && Object.keys(values2).some((key) => key.startsWith("shadow")))
    movedShadow.set(target, declaredShadow.get(target));
};
const targets = /* @__PURE__ */ new WeakMap();
function webSurfaceTarget(adapter) {
  const target = targets.get(adapter);
  if (!target)
    throw new TypeError("Use a Web motion surface.");
  return target;
}
function singleShadow(target) {
  const shadow = target.ownerDocument.defaultView.getComputedStyle(target).boxShadow;
  if (!shadow || shadow === "none")
    return true;
  const flat = shadow.replace(/\([^)]*\)/g, "");
  if (flat.includes(",") || /\binset\b/.test(flat))
    return false;
  const lengths = flat.match(/-?[\d.]+px/g) ?? [];
  return lengths.length >= 2 && lengths.length <= 4 && parseFloat(lengths[3] ?? "0") === 0;
}
function backdropFilter(target) {
  var _a;
  const css = (_a = target.ownerDocument.defaultView) == null ? void 0 : _a.CSS;
  return Boolean((css == null ? void 0 : css.supports("backdrop-filter", "blur(1px)")) || (css == null ? void 0 : css.supports("-webkit-backdrop-filter", "blur(1px)")));
}
function webMotionSurface(runtime, target, enabled, owner = runtime, sources = /* @__PURE__ */ new WeakMap(), refreshes = /* @__PURE__ */ new Map(), plainText = () => false, sections = /* @__PURE__ */ new Set()) {
  const interrupt = (properties) => {
    for (const section of sections)
      section.interrupt(properties);
  };
  const motion = {
    runtime,
    target,
    owner,
    enabled,
    sources,
    refreshes,
    sections,
    interrupt,
    text() {
      if (!plainText())
        throw new TypeError("Mavis MW686CEE");
      return target;
    }
  };
  const adapter = {
    ...surfaceFeatureMethods(motion),
    componentImpact(style) {
      if (enabled())
        haptic(owner, style);
    },
    supports: (effect) => effect === "text" || effect === "textGradient" ? plainText() : effect === "image" || effect === "liquid" ? target.tagName === "IMG" : effect === "shadow" ? singleShadow(target) : effect === "glass" ? backdropFilter(target) : true,
    use(setup) {
      const scope = runtime.scope();
      try {
        scope.use((child) => setup(webMotionSurface(runtime, target, enabled, child, sources, refreshes, plainText, sections).adapter));
      } catch (error) {
        scope.dispose();
        throw error;
      }
      return () => scope.dispose();
    },
    refresh: () => runtime.refresh(target),
    animate(values2, options) {
      interrupt(Object.keys(values2));
      const playback = owner.animate(target, motionKeyframes(values2), options);
      takeShadow(target, values2);
      return playback;
    },
    set(values2) {
      interrupt(Object.keys(values2));
      const playback = owner.set(target, values2);
      takeShadow(target, values2);
      return playback;
    }
  };
  explainSurfaceConflicts(adapter, [
    "animate",
    "set",
    "bind",
    "decay",
    "drag",
    "refresh",
    "scrollLinked",
    "scrollSection"
  ]);
  targets.set(adapter, { runtime, target });
  return {
    adapter,
    refresh: () => {
      for (const refresh of refreshes.values())
        refresh();
    }
  };
}
const revivers = /* @__PURE__ */ new WeakMap();
function reviveDetachedEffects(target) {
  if (!(target == null ? void 0 : target.isConnected))
    return;
  for (const revive of [...revivers.get(target) ?? []])
    revive();
}
function useMotionSurface(surface, plainText = () => false, context = useMotionContext()) {
  const element = shallowRef$1();
  const connected = computed$1(() => surface() ? element.value : void 0);
  const initial = surface();
  const retained = initial !== void 0 && motionSurfaceLifetime(initial) === "retained";
  if (retained) {
    onDeactivated(() => {
      const reference = surface();
      if (reference)
        suspendMotionSurface(reference);
    });
    onActivated(() => {
      const reference = surface();
      if (reference)
        resumeMotionSurface(reference);
      reviveDetachedEffects(element.value);
    });
  }
  useConnectedMotion(connected, context, (runtime, target) => {
    let geometry2;
    const display = target.ownerDocument.defaultView.getComputedStyle(target).display;
    if (!["inline", "none", "contents"].includes(display)) {
      runtime.set(target, { scale: 1 });
      geometry2 = runtime.observeGeometry(target);
    }
    let release;
    let stop;
    try {
      stop = watch$1(surface, (reference) => {
        release == null ? void 0 : release();
        release = void 0;
        if (reference)
          release = bindMotionSurface(reference, retainedShapes(webMotionSurface(runtime, target, () => true, runtime, void 0, void 0, plainText).adapter, retained));
      }, { immediate: true, flush: "post" });
    } catch (error) {
      geometry2 == null ? void 0 : geometry2.dispose();
      throw error;
    }
    return () => {
      stop();
      try {
        release == null ? void 0 : release();
      } finally {
        geometry2 == null ? void 0 : geometry2.dispose();
      }
    };
  }, retained);
  return {
    onVnodeMounted: (vnode) => {
      element.value = vnode.el;
    },
    onVnodeBeforeUnmount: () => {
      element.value = void 0;
    }
  };
}
function retainedShapes(adapter, retained) {
  if (!retained)
    return adapter;
  const { shape, drawing, use } = adapter;
  return {
    ...adapter,
    ...shape && {
      shape: (options) => shape({ ...options, unload: "pause" })
    },
    ...drawing && {
      drawing: (options) => drawing({ ...options, unload: "pause" })
    },
    ...use && {
      use: (setup) => use((child) => setup(retainedShapes(child, true)))
    }
  };
}
function createIconGlyph(driver) {
  return defineComponent$1({
    name: "MIcon",
    inheritAttrs: false,
    props: iconProps,
    setup(props, { attrs }) {
      const { theme } = useMavisTheme();
      const renderIcon = useIconContent();
      const motion = useMotionSurface(() => props.motionSurface);
      const layer = shallowRef$1();
      if (driver) {
        watch$1(() => props.motionSurface, (surface) => {
          if (surface && typeof window !== "undefined")
            void driver();
        }, { immediate: true });
        watch$1(() => props.name, async (_name, _old, onCleanup) => {
          const surface = props.motionSurface;
          if (!props.replace || !(surface == null ? void 0 : surface.available))
            return;
          let cancelled = false;
          onCleanup(() => {
            cancelled = true;
          });
          const source = driver();
          const replace = typeof source === "function" ? source : await source;
          if (cancelled || !replace || props.motionSurface !== surface)
            return;
          const next = layer.value;
          const host = next == null ? void 0 : next.parentElement;
          if (!props.replace || !(surface == null ? void 0 : surface.available) || !(next == null ? void 0 : next.isConnected) || !host || !surface.supports("symbol"))
            return;
          next.remove();
          try {
            replace(surface, { replace: next });
          } catch {
            if (next.parentNode !== host)
              host.appendChild(next);
          }
        }, { flush: "post" });
      }
      return () => {
        const icon = renderIcon(props.name, resolveIconSize(props.size));
        const size = `${resolveIconSize(props.size)}px`;
        return h$1("span", mergeProps(motion, {
          class: "m-icon",
          style: {
            fontFamily: icon.fontFamily,
            fontSize: size,
            width: size,
            height: size,
            lineHeight: 1,
            color: theme.value.colors[props.tone],
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0
          }
        }, webAttrs({ ...attrs, id: props.id }), props.label ? { role: "img", "aria-label": props.label } : { "aria-hidden": "true" }), props.motionSurface ? h$1("span", {
          "data-mavis-symbol": "",
          style: { display: "inline-flex" },
          "aria-hidden": "true"
        }, [h$1("span", { ref: layer, "data-jolt-symbol-layer": "" }, icon.content)]) : icon.content);
      };
    }
  });
}
let ready;
let pending;
let effects;
function registerIconReplacement(replace, feature) {
  ready = replace;
  effects = feature;
}
const firstEffect = {
  name: "symbolEffects",
  surface: (motion) => ({
    symbolEffect(name, options) {
      let active;
      let stopped = false;
      let settle;
      const finished = new Promise((resolve) => {
        settle = resolve;
      });
      void Promise.resolve(iconDriver()).then(() => {
        var _a, _b, _c;
        if (stopped || !motion.target.isConnected)
          return false;
        active = (_c = (_a = effects == null ? void 0 : effects.surface) == null ? void 0 : (_b = _a.call(effects, motion)).symbolEffect) == null ? void 0 : _c.call(_b, name, options);
        return (active == null ? void 0 : active.finished) ?? false;
      }).then(settle, () => settle(false));
      return {
        finished,
        stop() {
          stopped = true;
          active == null ? void 0 : active.stop();
          settle(false);
        }
      };
    }
  })
};
function iconDriver() {
  if (ready)
    return ready;
  if (!isMotionFeatureInstalled("symbolEffects"))
    installMotionFeatures([firstEffect]);
  return pending ?? (pending = import("./icon-replacement.CIAmzV5S.js").then((module) => {
    module.prepareIconReplacement();
    return ready;
  }).catch(() => {
    pending = void 0;
    return void 0;
  }));
}
const MIcon = /* @__PURE__ */ createIconGlyph(iconDriver);
const regions = /* @__PURE__ */ new WeakMap();
const focusable = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
function handoffFocus(target, leaving, count) {
  const active = target.ownerDocument.activeElement;
  if (!active || active === target || !target.contains(active))
    return;
  const children = [...target.children];
  if (children.length !== count)
    return;
  const index = children.findIndex((child) => child.contains(active));
  if (!leaving.includes(index))
    return;
  for (let distance = 1; distance < count; distance++)
    for (const at of [index + distance, index - distance]) {
      if (at < 0 || at >= count || leaving.includes(at))
        continue;
      const child = children[at];
      const next = child.matches(focusable) ? child : child.querySelector(focusable);
      if (next instanceof HTMLElement && !next.closest("[inert]")) {
        next.focus({ preventScroll: true });
        if (next.ownerDocument.activeElement === next)
          return;
      }
    }
}
function regionAdapter(runtime, target) {
  const resolve = (surface) => {
    const value = webSurfaceTarget(surface);
    if (value.runtime !== runtime || !target.contains(value.target))
      throw new TypeError("Mavis MW820E27");
    return value.target;
  };
  const steps = (items) => items.map((step) => typeof step === "function" || "run" in step ? step : [resolve(step[0]), step[1], step[2]]);
  const adapter = {
    ...regionFeatureMethods({ runtime, target, resolve, steps }),
    kind: "web",
    handoffFocus: (leaving, count) => handoffFocus(target, leaving, count),
    sequence: (items) => sequence(runtime, steps(items))
  };
  regions.set(adapter, { target, runtime });
  return adapter;
}
function useMotionRegion(reference) {
  const declared = Boolean(reference());
  if (!declared) {
    watch$1(reference, (region) => {
      if (region)
        throw new Error("Declare motionRegion when mounting MBox; remount to add a region.");
    });
    return {};
  }
  const context = isComponentMotionRegion(reference()) ? useMotionContext() : createMotionContext();
  provide(motionContextKey, context);
  const element = shallowRef$1();
  let release;
  const clear = () => {
    release == null ? void 0 : release();
    release = void 0;
  };
  useConnectedMotion(element, context, (runtime, target) => {
    const stop = watch$1(reference, (region) => {
      clear();
      if (!region)
        return;
      const adapter = regionAdapter(runtime, target);
      try {
        const unbind = bindMotionRegion(region, adapter);
        release = () => {
          try {
            unbind();
          } finally {
            regions.delete(adapter);
          }
        };
      } catch (error) {
        regions.delete(adapter);
        throw error;
      }
    }, { immediate: true, flush: "post" });
    return () => {
      stop();
      clear();
    };
  });
  onBeforeUnmount(clear);
  return {
    onVnodeMounted: (node) => {
      element.value = node.el;
    },
    onVnodeBeforeUnmount: () => {
      element.value = void 0;
      clear();
    }
  };
}
function useSharedTag(tag, surface) {
  const provider = inject(sharedNavigationKey, void 0);
  let element, release;
  const sync = () => {
    release == null ? void 0 : release();
    release = void 0;
    const value = tag();
    if (value === void 0 || !element || !provider)
      return;
    release = provider.register(value, element);
  };
  watch$1(tag, (value) => {
    if (value !== void 0)
      checkSharedTag(value);
    if (value !== void 0 && surface())
      throw new TypeError("Place sharedTag and motionSurface on separate surfaces.");
    sync();
  }, { immediate: true });
  onActivated(() => {
    if ((element == null ? void 0 : element.isConnected) && !release)
      sync();
  });
  onDeactivated(() => {
    release == null ? void 0 : release();
    release = void 0;
  });
  return {
    onVnodeMounted: (node) => {
      element = node.el;
      sync();
    },
    onVnodeBeforeUnmount: () => {
      release == null ? void 0 : release();
      release = void 0;
      element = void 0;
    }
  };
}
const alignment = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  stretch: "stretch"
};
const distribution = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  between: "space-between",
  around: "space-around"
};
function createLayout(name, direction, tag = "div") {
  return defineComponent$1({
    name,
    inheritAttrs: false,
    props: direction === "row" ? rowProps : columnProps,
    setup(props, { attrs, slots }) {
      const region = useMotionRegion(() => props.motionRegion);
      const { theme } = useMavisTheme();
      const shrink = useLayoutShrink();
      provide(layoutDirection, direction);
      return () => {
        var _a;
        return h$1(tag, mergeProps({
          style: {
            ...boxStyle(theme.value, props, shrink.value),
            display: "flex",
            flexDirection: direction,
            alignItems: `var(--m-layout-align, ${alignment[props.align]})`,
            justifyContent: `var(--m-layout-justify, ${distribution[props.justify]})`,
            flexWrap: props.wrap ? "wrap" : "nowrap",
            gap: `var(--m-layout-gap, ${resolveSpace(theme.value, props.gap ?? "none")}px)`
          }
        }, webAttrs({ ...attrs, ...viewAttrs(props) }), region), (_a = slots.default) == null ? void 0 : _a.call(slots));
      };
    }
  });
}
const MRow = createLayout("MRow", "row");
const MColumn = createLayout("MColumn", "column");
const MBox = defineComponent$1({
  name: "MBox",
  inheritAttrs: false,
  props: motionBoxProps,
  setup(props, { attrs, slots }) {
    const region = useMotionRegion(() => props.motionRegion);
    const surface = useMotionSurface(() => props.motionSurface);
    const shared = useSharedTag(() => props.sharedTag, () => props.motionSurface);
    const { theme } = useMavisTheme();
    const shrink = useLayoutShrink();
    return () => {
      var _a;
      return h$1("div", mergeProps({
        class: "m-box",
        ...props.sharedTag ? { "data-mavis-shared-tag": props.sharedTag } : {},
        style: {
          ...boxStyle(theme.value, props, shrink.value),
          display: "grid",
          ...props.borderWidth === void 0 ? {} : {
            borderStyle: "solid",
            borderWidth: `${nonNegative(props.borderWidth, "borderWidth")}px`
          },
          borderColor: props.borderColor,
          ...props.perspective === void 0 ? {} : { perspective: `${resolvePerspective(props.perspective)}px` }
        }
      }, webAttrs({ ...attrs, ...viewAttrs(props) }), region, surface, shared), (_a = slots.default) == null ? void 0 : _a.call(slots));
    };
  }
});
const MText = defineComponent$1({
  name: "MText",
  inheritAttrs: false,
  props: textProps,
  setup(props, { attrs, slots }) {
    const { theme } = useMavisTheme();
    const shrink = useLayoutShrink();
    const motion = useMotionSurface(() => props.motionSurface, () => props.text !== void 0);
    return () => {
      var _a;
      const type = theme.value.typography[props.variant];
      const runs = props.text !== void 0 ? [{ text: props.text }] : inlineContent((_a = slots.default) == null ? void 0 : _a.call(slots));
      return h$1(props.as, mergeProps({
        class: "m-text",
        style: {
          margin: 0,
          display: props.motionSurface && props.as === "span" ? "inline-block" : void 0,
          fontFamily: `var(--m-text-font-family, ${fontFamily(type.fontFamily, "web")})`,
          fontSize: `var(--m-text-font-size, ${type.fontSize}px)`,
          fontWeight: props.weight ? validateWeight(props.weight) : `var(--m-text-font-weight, ${type.fontWeight})`,
          letterSpacing: `var(--m-text-letter-spacing, ${type.letterSpacing}em)`,
          lineHeight: `var(--m-text-line-height, ${type.lineHeight})`,
          color: `var(--m-text-color, ${theme.value.colors[props.tone]})`,
          textAlign: `var(--m-text-align, ${props.align})`,
          whiteSpace: `var(--m-text-wrap, ${props.wrap ? "normal" : "nowrap"})`,
          overflowWrap: "anywhere",
          ...props.maxLines !== void 0 && props.wrap ? {
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            WebkitLineClamp: textLines(props.maxLines),
            overflow: "hidden"
          } : {},
          flexGrow: nonNegative(props.grow, "grow"),
          flexShrink: nonNegative(props.shrink ?? shrink.value, "shrink"),
          minWidth: 0
        }
      }, webAttrs({ ...attrs, ...viewAttrs(props) }), motion), runs.every((run) => !run.weight && !run.tone && !run.strong && !run.italic) ? props.motionSurface ? [h$1(Text$1, null, runs.map((run) => run.text).join(""))] : runs.map((run) => run.text).join("") : runs.map((run) => {
        if (!run.weight && !run.tone && !run.strong && !run.italic)
          return run.text;
        if (run.tone && !(run.tone in theme.value.colors))
          throw new RangeError(`Unknown text tone: ${run.tone}`);
        const content = run.strong && run.italic ? h$1("em", {}, run.text) : run.text;
        return h$1(run.strong ? "strong" : run.italic ? "em" : "span", {
          style: {
            fontWeight: run.weight ?? "inherit",
            color: run.tone ? theme.value.colors[run.tone] : void 0
          }
        }, content);
      }));
    };
  }
});
const particles = {
  name: "particles",
  surface: ({ target, owner }) => ({
    particles(options) {
      const effect = particles$1(owner, target, options);
      return { supported: effect.snapshot().backend !== "none", dispose: () => effect.dispose() };
    },
    confetti(options) {
      const effect = confetti(owner, target, options);
      return { supported: effect.snapshot().backend !== "none", dispose: () => effect.dispose() };
    }
  })
};
const symbolEffects = {
  name: "symbolEffects",
  surface: ({ target, owner }) => ({
    // Keep WAAPI symbol effects separate from the application surface's transform
    // and geometry observer, even when a delayed replacement starts before first paint.
    symbolEffect: (name, options) => symbolEffect(owner, target.querySelector(":scope > [data-mavis-symbol]") ?? target, name, options)
  })
};
function useMotionEnvironment(element) {
  const state = reactive({ reduced: true, paused: true });
  const context = useMotionContext();
  let active = false;
  let attached = false;
  let visible = true;
  let follow;
  let observer;
  function update() {
    state.reduced = (follow == null ? void 0 : follow.reduced) ?? true;
    state.paused = !attached || document.hidden || !visible;
  }
  function connect() {
    const target = element.value;
    if (attached || !active || !(target == null ? void 0 : target.ownerDocument))
      return;
    attached = true;
    visible = true;
    follow = followReducedMotion(context, target.ownerDocument, update);
    document.addEventListener("visibilitychange", update);
    observer = new IntersectionObserver(([entry]) => {
      const next = (entry == null ? void 0 : entry.isIntersecting) ?? false;
      if (next === visible)
        return;
      visible = next;
      update();
    });
    observer.observe(target);
    update();
  }
  function disconnect() {
    if (!attached)
      return;
    attached = false;
    follow == null ? void 0 : follow.release();
    follow = void 0;
    observer == null ? void 0 : observer.disconnect();
    observer = void 0;
    document.removeEventListener("visibilitychange", update);
    update();
  }
  function start() {
    active = true;
    connect();
  }
  function end() {
    active = false;
    disconnect();
  }
  onMounted(start);
  onActivated(start);
  onDeactivated(end);
  onBeforeUnmount(end);
  watch$1(element, () => {
    disconnect();
    connect();
  }, { flush: "post" });
  return state;
}
function useMotionAllowed() {
  const context = useMotionContext();
  return () => {
    if (typeof document === "undefined" || document.hidden)
      return false;
    const lease = context.acquire(document);
    try {
      return !lease.runtime.reducedMotion();
    } finally {
      lease.release();
    }
  };
}
installMotionFeatures([particles]);
const DeterminateFill = defineComponent$1({
  props: { ratio: { type: Number, required: true }, color: String },
  setup(props) {
    const element = ref$1();
    const { theme } = useMavisTheme();
    const scale = () => ({ scaleX: Math.max(1e-4, props.ratio) });
    useConnectedMotion(element, useMotionContext(), (runtime, target) => {
      let playback = runtime.animate(target, scale(), { duration: 0 });
      const geometry2 = runtime.observeGeometry(target);
      const off = watch$1(() => props.ratio, () => {
        playback = runtime.animate(target, scale(), progressFollow(theme.value));
      }, { flush: "post" });
      return () => {
        off();
        playback.stop();
        runtime.release(target);
        geometry2.dispose();
      };
    });
    return () => h$1("div", {
      ref: element,
      class: "m-progress-fill",
      "aria-hidden": "true",
      style: {
        width: "100%",
        height: "100%",
        backgroundColor: props.color,
        borderRadius: "inherit",
        transformOrigin: "0px 0px"
      }
    });
  }
});
const IndeterminateFill = defineComponent$1({
  props: { color: String },
  setup(props) {
    const element = shallowRef$1();
    const width = ref$1(0);
    const environment = useMotionEnvironment(element);
    const travel = useMotionLoop(() => !environment.reduced && width.value > 0, () => progressLoop(width.value), () => environment.paused);
    const motion = useMotionSurface(() => travel);
    let observer;
    onMounted(() => {
      var _a;
      const track = (_a = element.value) == null ? void 0 : _a.parentElement;
      if (!track)
        return;
      const measure = () => {
        width.value = track.clientWidth;
      };
      observer = new ResizeObserver(measure);
      observer.observe(track);
      measure();
    });
    onBeforeUnmount(() => observer == null ? void 0 : observer.disconnect());
    return () => h$1("div", {
      ...motion,
      ref: element,
      class: "m-progress-fill",
      "aria-hidden": "true",
      style: {
        width: `${progressMotion.segment * 100}%`,
        height: "100%",
        borderRadius: "inherit",
        backgroundColor: props.color,
        transformOrigin: "0px 0px"
      }
    });
  }
});
const MProgress = defineComponent$1({
  name: "MProgress",
  inheritAttrs: false,
  props: progressProps,
  setup(props, { attrs }) {
    const { theme } = useMavisTheme();
    const allowed = useMotionAllowed();
    const completion = useProgressCompletion(() => !props.indeterminate && progressState(props.value, props.max).ratio >= 1, {
      celebrate: () => props.celebrate,
      allowed,
      colors: () => {
        const { colors } = theme.value;
        return [colors[props.tone], colors.primary, colors.accent, colors.warning];
      }
    });
    return () => {
      checkProgressLabels(props.label, props.indeterminateLabel);
      const reading = progressState(props.value, props.max);
      return h$1(MBox, mergeProps({
        width: props.width,
        height: progressSizes[props.size],
        grow: props.grow,
        shrink: props.shrink,
        radius: "full",
        backgroundColor: theme.value.colors.border,
        motionSurface: completion
      }, attrs, {
        id: props.id,
        accessibilityHidden: props.accessibilityHidden,
        class: "m-progress",
        role: "progressbar",
        "aria-label": props.label,
        "aria-valuemin": 0,
        "aria-valuemax": props.max,
        "aria-valuenow": props.indeterminate ? void 0 : reading.value,
        "aria-valuetext": props.indeterminate ? props.indeterminateLabel : reading.text,
        "data-indeterminate": props.indeterminate,
        style: { overflow: "hidden" }
      }), {
        default: () => !props.indeterminate ? h$1(DeterminateFill, { ratio: reading.ratio, color: theme.value.colors[props.tone] }) : h$1(IndeterminateFill, { color: theme.value.colors[props.tone] })
      });
    };
  }
});
export {
  flexProps as A,
  viewProps as B,
  vueProperty as C,
  sliderProps as D,
  useComponentMoment as E,
  useConnectedMotion as F,
  webMotionSurface as G,
  bindMotionSurface as H,
  motionCleanupError as I,
  actionEmits as J,
  buttonProps as K,
  useLayoutShrink as L,
  MBox as M,
  nonNegative as N,
  resolveRadius as O,
  fieldMessageProps as P,
  useFieldMessage as Q,
  inputEmits as R,
  inputProps as S,
  resolveDimension as T,
  createIconGlyph as U,
  checkboxEmits as V,
  checkboxProps as W,
  sliderEmits as X,
  switchEmits as Y,
  switchProps as Z,
  replaceMotionSymbol as a,
  skeletonProps as b,
  createMotionSurface as c,
  separatorProps as d,
  resolveSpace as e,
  avatarProps as f,
  useMotionSurface as g,
  useHandover as h,
  useFadeState as i,
  MIcon as j,
  badgeProps as k,
  useMomentPresence as l,
  useMotionEnvironment as m,
  useMotionLoop as n,
  useTextRoll as o,
  MText as p,
  length as q,
  registerIconReplacement as r,
  symbolEffects as s,
  createArrival as t,
  useMotionContext as u,
  viewAttrs as v,
  webAttrs as w,
  MColumn as x,
  MRow as y,
  MProgress as z
};
