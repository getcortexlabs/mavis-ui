import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { _ as _export_sfc } from "./button-size.DFg7FDqN.js";
import "@rafaelaugusto/jolt/web/layout";
const __pageData = JSON.parse('{"title":"Interfaces with character","description":"Thoughtful Vue components for Web, iOS and Android, with an experimental Mac target. Explore the Mavis library, play with themes and build an interface that feels like you.","frontmatter":{"layout":"page","sidebar":false,"title":"Interfaces with character","description":"Thoughtful Vue components for Web, iOS and Android, with an experimental Mac target. Explore the Mavis library, play with themes and build an interface that feels like you."},"headers":[],"relativePath":"index.md","filePath":"index.md"}');
const _sfc_main = { name: "index.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
  const _component_HomeExperience = resolveComponent("HomeExperience");
  _push(`<div${ssrRenderAttrs(_attrs)}>`);
  _push(ssrRenderComponent(_component_HomeExperience, null, null, _parent));
  _push(`</div>`);
}
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("index.md");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
const index = /* @__PURE__ */ _export_sfc(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export {
  __pageData,
  index as default
};
