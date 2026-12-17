import { defineComponent, h, mergeProps } from "vue";
import { c as createMotionSurface, b as skeletonProps, M as MBox } from "./MProgress.B3cIuCUp.js";
import { i as installMotionFeatures } from "./navigation.BcFG8j17.js";
import { loader, shimmer } from "@rafaelaugusto/jolt/web/effects";
import { watch, onScopeDispose } from "@vue/runtime-core";
import { markRaw } from "@vue/reactivity";
import "@rafaelaugusto/jolt/web/vue";
import "@rafaelaugusto/jolt/web";
import "@rafaelaugusto/jolt/web/haptics";
import "./contracts.BLi9R_Md.js";
function useLoadingDecoration(settings) {
  const surface = markRaw(createMotionSurface());
  const off = surface.use((motion) => {
    let resource;
    const stop = watch(settings, (options) => {
      resource == null ? void 0 : resource.dispose();
      resource = void 0;
      if (!options.animated)
        return;
      resource = options.kind === "shimmer" ? motion.shimmer({ duration: options.duration }) : motion.loader({
        style: options.kind,
        size: options.size,
        color: options.color,
        duration: options.duration
      });
    }, { immediate: true });
    return () => {
      stop();
      resource == null ? void 0 : resource.dispose();
    };
  });
  onScopeDispose(off);
  return surface;
}
const loading = {
  name: "loading",
  surface: ({ target, owner }) => ({
    shimmer(options) {
      const effect = shimmer(owner, target, options);
      return { supported: true, dispose: () => effect.dispose() };
    },
    loader(options) {
      const effect = loader(owner, target, options);
      return { supported: true, dispose: () => effect.dispose() };
    }
  })
};
installMotionFeatures([loading]);
const LoadingDecoration = defineComponent({
  name: "MavisLoadingDecoration",
  inheritAttrs: false,
  props: {
    ...skeletonProps,
    kind: { type: String, required: true },
    color: { type: String, default: void 0 },
    size: { type: Number, default: 24 }
  },
  setup(props, { attrs }) {
    const surface = useLoadingDecoration(() => ({
      kind: props.kind,
      animated: props.animated,
      size: props.size,
      color: props.color
    }));
    return () => h(MBox, mergeProps(attrs, {
      id: props.id,
      width: props.width,
      height: props.height,
      radius: props.radius,
      grow: props.grow,
      shrink: props.shrink,
      motionSurface: surface,
      accessibilityHidden: true,
      inert: "",
      "aria-hidden": "true",
      style: { pointerEvents: "none" }
    }));
  }
});
export {
  LoadingDecoration
};
