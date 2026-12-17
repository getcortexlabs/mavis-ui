import { ssrRenderAttrs, ssrInterpolate, ssrRenderList } from "vue/server-renderer";
import { computed, useSSRContext } from "vue";
import { d as describeContract } from "./contracts.BLi9R_Md.js";
const _sfc_main = {
  __name: "ContractReference",
  __ssrInlineRender: true,
  props: {
    name: { type: String, required: true },
    locale: { type: String, default: "en" }
  },
  setup(__props) {
    const props = __props;
    const contract = computed(() => describeContract(props.name));
    function value(field) {
      var _a;
      if (!("default" in field) || ((_a = field.default) == null ? void 0 : _a.unset)) return "—";
      return JSON.stringify(field.default);
    }
    return (_ctx, _push, _parent, _attrs) => {
      _push(`<details${ssrRenderAttrs(_attrs)}><summary>${ssrInterpolate(__props.name)}</summary><table><thead><tr><th>Prop</th><th>${ssrInterpolate(__props.locale === "pt" ? "Tipo / valores" : "Kind / values")}</th><th>${ssrInterpolate(__props.locale === "pt" ? "Padrão" : "Default")}</th><th>${ssrInterpolate(__props.locale === "pt" ? "Restrições" : "Constraints")}</th></tr></thead><tbody><!--[-->`);
      ssrRenderList(contract.value.props, (field, key) => {
        var _a;
        _push(`<tr><td><code>${ssrInterpolate(key)}</code></td><td><code>${ssrInterpolate(((_a = field.values) == null ? void 0 : _a.join(" | ")) ?? (Array.isArray(field.kind) ? field.kind.join(" | ") : field.kind))}</code></td><td><code>${ssrInterpolate(value(field))}</code></td><td>${ssrInterpolate([
          field.required && "required",
          field.token && `token: ${field.token}`,
          field.units && `units: ${field.units}`,
          field.runtimeOnly && "runtime only"
        ].filter(Boolean).join(", ") || "—")}</td></tr>`);
      });
      _push(`<!--]--></tbody></table></details>`);
    };
  }
};
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add(".vitepress/theme/ContractReference.vue");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
export {
  _sfc_main as default
};
