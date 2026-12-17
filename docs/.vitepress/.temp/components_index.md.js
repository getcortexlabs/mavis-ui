import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { C as ComponentGallery } from "./ComponentGallery.DAF-FieK.js";
import { useSSRContext } from "vue";
import "./Content.B0vM4AIx.js";
import "@vueuse/core";
import "@rafaelaugusto/jolt/web/vue";
import "@rafaelaugusto/jolt/web/layout";
import "./navigation.BcFG8j17.js";
import "@vue/runtime-core";
import "./MProgress.B3cIuCUp.js";
import "@rafaelaugusto/jolt/web";
import "@rafaelaugusto/jolt/web/haptics";
import "./contracts.BLi9R_Md.js";
import "@rafaelaugusto/jolt/web/effects";
import "@rafaelaugusto/jolt/web/text";
import "./LoadingDecoration.Bcg0FKrW.js";
import "@vue/reactivity";
import "./button-size.DFg7FDqN.js";
const __pageData = JSON.parse('{"title":"Components","description":"Explore Mavis UI components with interactive examples, API references and code shared by NativeScript-Vue and Vue Web.","frontmatter":{"title":"Components","description":"Explore Mavis UI components with interactive examples, API references and code shared by NativeScript-Vue and Vue Web."},"headers":[],"relativePath":"components/index.md","filePath":"components/index.md"}');
const __default__ = { name: "components/index.md" };
const _sfc_main = /* @__PURE__ */ Object.assign(__default__, {
  __ssrInlineRender: true,
  setup(__props) {
    return (_ctx, _push, _parent, _attrs) => {
      _push(`<div${ssrRenderAttrs(_attrs)}><h1 id="components" tabindex="-1">Components <a class="header-anchor" href="#components" aria-label="Permalink to &quot;Components&quot;">​</a></h1><p>Choose a component to try its variations, inspect its props and copy the example. Previews use the Web implementation; the same example files also run in the NativeScript catalog.</p><div class="info custom-block"><p class="custom-block-title">Mavis 0.1.0</p><p><a href="./../guide/foundation">Install the library</a> and compare <a href="./../guide/component-costs">component costs</a>.</p></div>`);
      _push(ssrRenderComponent(ComponentGallery, null, null, _parent));
      _push(`<p><a href="./../guide/themes">Themes</a> · <a href="./../guide/web">Sharing with the Web</a> · <a href="./../showcase/">Showcase</a></p></div>`);
    };
  }
});
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("components/index.md");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
export {
  __pageData,
  _sfc_main as default
};
