import { computed, ref, onMounted, onBeforeUnmount, mergeProps, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrInterpolate, ssrRenderAttr, ssrRenderList, ssrRenderClass, ssrRenderStyle } from "vue/server-renderer";
import { u as useData } from "./Content.B0vM4AIx.js";
import { _ as _export_sfc } from "./button-size.DFg7FDqN.js";
import "@vueuse/core";
import "@rafaelaugusto/jolt/web/layout";
const _sfc_main = {
  __name: "ComponentPreview",
  __ssrInlineRender: true,
  props: {
    component: { type: String, required: true },
    height: { type: Number, default: 340 }
  },
  setup(__props) {
    const props = __props;
    const { lang } = useData();
    const portuguese = computed(() => lang.value === "pt-BR");
    const theme = ref("mavis");
    const height = ref(props.height);
    const frame = ref(null);
    const viewport = ref("full");
    ref(0);
    let sizeObserver;
    let mountObserver;
    const source = computed(
      () => `/playground/#/preview/${props.component}?theme=${theme.value}&lang=${portuguese.value ? "pt" : "en"}`
    );
    function disconnect() {
      sizeObserver == null ? void 0 : sizeObserver.disconnect();
      mountObserver == null ? void 0 : mountObserver.disconnect();
    }
    function observePreview() {
      var _a;
      disconnect();
      const document = (_a = frame.value) == null ? void 0 : _a.contentDocument;
      if (!document || props.component === "screen") return;
      function observeContent() {
        const content = document.querySelector('[data-testid="component-preview"]');
        if (!content) return;
        mountObserver.disconnect();
        sizeObserver = new ResizeObserver(() => {
          height.value = Math.max(props.height, Math.ceil(content.getBoundingClientRect().height));
        });
        sizeObserver.observe(content);
      }
      mountObserver = new MutationObserver(observeContent);
      mountObserver.observe(document, { childList: true, subtree: true });
      observeContent();
    }
    onMounted(observePreview);
    onBeforeUnmount(disconnect);
    return (_ctx, _push, _parent, _attrs) => {
      _push(`<div${ssrRenderAttrs(mergeProps({ class: "component-preview vp-raw" }, _attrs))} data-v-69d740b8><div class="component-preview-toolbar" data-v-69d740b8><span class="preview-live" data-v-69d740b8><i data-v-69d740b8></i>${ssrInterpolate(portuguese.value ? "Prévia Web" : "Web preview")}</span><div${ssrRenderAttr("aria-label", portuguese.value ? "Tema da prévia" : "Preview theme")} role="group" data-v-69d740b8><!--[-->`);
      ssrRenderList(["mavis", "midnight"], (name) => {
        _push(`<button type="button"${ssrRenderAttr("aria-pressed", theme.value === name)} data-v-69d740b8>${ssrInterpolate(name === "mavis" ? "Mavis" : "Midnight")}</button>`);
      });
      _push(`<!--]--></div></div><div class="${ssrRenderClass([{ "preview-dark": theme.value === "midnight" }, "preview-canvas"])}" data-v-69d740b8><div class="preview-viewport" style="${ssrRenderStyle({ maxWidth: viewport.value === "phone" ? "375px" : "100%" })}" data-v-69d740b8><iframe${ssrRenderAttr("src", source.value)}${ssrRenderAttr("title", `${__props.component} · ${portuguese.value ? "exemplo interativo" : "interactive example"}`)} style="${ssrRenderStyle({ height: `${height.value}px` })}" loading="lazy" data-v-69d740b8></iframe></div></div><div class="preview-bottom-toolbar" data-v-69d740b8><div role="group"${ssrRenderAttr("aria-label", portuguese.value ? "Largura da prévia Web" : "Web preview width")} data-v-69d740b8><button type="button"${ssrRenderAttr("aria-pressed", viewport.value === "full")} data-v-69d740b8>${ssrInterpolate(portuguese.value ? "Amplo" : "Wide")}</button><button type="button"${ssrRenderAttr("aria-pressed", viewport.value === "phone")} data-v-69d740b8> 375px </button></div><button type="button"${ssrRenderAttr("aria-label", portuguese.value ? "Reiniciar exemplo" : "Reset example")} data-v-69d740b8> ↻ ${ssrInterpolate(portuguese.value ? "Reiniciar" : "Reset")}</button><a${ssrRenderAttr("href", source.value)} target="_blank" rel="noopener" data-v-69d740b8>${ssrInterpolate(portuguese.value ? "Abrir exemplo" : "Open example")} ↗</a></div></div>`);
    };
  }
};
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add(".vitepress/theme/ComponentPreview.vue");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
const ComponentPreview = /* @__PURE__ */ _export_sfc(_sfc_main, [["__scopeId", "data-v-69d740b8"]]);
export {
  ComponentPreview as default
};
