import { ssrRenderAttrs } from "vue/server-renderer";
import { useSSRContext } from "vue";
import { _ as _export_sfc } from "./button-size.DFg7FDqN.js";
import "@rafaelaugusto/jolt/web/layout";
const __pageData = JSON.parse('{"title":"SwiftUI arquivado","description":"","frontmatter":{},"headers":[],"relativePath":"pt-BR/guide/macos-experimental.md","filePath":"pt-BR/guide/macos-experimental.md"}');
const _sfc_main = { name: "pt-BR/guide/macos-experimental.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
  _push(`<div${ssrRenderAttrs(_attrs)}><h1 id="swiftui-arquivado" tabindex="-1">SwiftUI arquivado <a class="header-anchor" href="#swiftui-arquivado" aria-label="Permalink to &quot;SwiftUI arquivado&quot;">​</a></h1><p>O compilador SwiftUI, os templates e os testes desse alvo estão na branch <a href="https://github.com/getcortexlabs/mavis-ui/tree/archive/swiftui" target="_blank" rel="noreferrer">archive/swiftui</a>. Para criar um app macOS com AppKit ou Windows com XAML, consulte o guia de <a href="./native-desktop">desktop NativeScript</a>.</p></div>`);
}
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("pt-BR/guide/macos-experimental.md");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
const macosExperimental = /* @__PURE__ */ _export_sfc(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export {
  __pageData,
  macosExperimental as default
};
