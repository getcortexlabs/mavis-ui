import { resolveComponent, useSSRContext } from "vue";
import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { _ as _export_sfc } from "./button-size.DFg7FDqN.js";
import "@rafaelaugusto/jolt/web/layout";
const __pageData = JSON.parse('{"title":"Interfaces com personalidade","description":"Componentes Vue para Web, iOS e Android, com Mac em fase experimental. Explore a biblioteca Mavis, experimente temas e crie uma interface com a sua identidade.","frontmatter":{"layout":"page","sidebar":false,"title":"Interfaces com personalidade","description":"Componentes Vue para Web, iOS e Android, com Mac em fase experimental. Explore a biblioteca Mavis, experimente temas e crie uma interface com a sua identidade."},"headers":[],"relativePath":"pt-BR/index.md","filePath":"pt-BR/index.md"}');
const _sfc_main = { name: "pt-BR/index.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
  const _component_HomeExperience = resolveComponent("HomeExperience");
  _push(`<div${ssrRenderAttrs(_attrs)}>`);
  _push(ssrRenderComponent(_component_HomeExperience, null, null, _parent));
  _push(`</div>`);
}
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("pt-BR/index.md");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
const index = /* @__PURE__ */ _export_sfc(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export {
  __pageData,
  index as default
};
