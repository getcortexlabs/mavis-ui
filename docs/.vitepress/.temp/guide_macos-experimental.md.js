import { ssrRenderAttrs } from "vue/server-renderer";
import { useSSRContext } from "vue";
import { _ as _export_sfc } from "./button-size.DFg7FDqN.js";
import "@rafaelaugusto/jolt/web/layout";
const __pageData = JSON.parse('{"title":"SwiftUI archive","description":"","frontmatter":{},"headers":[],"relativePath":"guide/macos-experimental.md","filePath":"guide/macos-experimental.md"}');
const _sfc_main = { name: "guide/macos-experimental.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
  _push(`<div${ssrRenderAttrs(_attrs)}><h1 id="swiftui-archive" tabindex="-1">SwiftUI archive <a class="header-anchor" href="#swiftui-archive" aria-label="Permalink to &quot;SwiftUI archive&quot;">​</a></h1><p>The SwiftUI compiler, templates and target-specific tests are preserved on <a href="https://github.com/getcortexlabs/mavis-ui/tree/archive/swiftui" target="_blank" rel="noreferrer">archive/swiftui</a>. To create a macOS AppKit or Windows XAML app, see the <a href="./native-desktop">NativeScript desktop guide</a>.</p></div>`);
}
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("guide/macos-experimental.md");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
const macosExperimental = /* @__PURE__ */ _export_sfc(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export {
  __pageData,
  macosExperimental as default
};
