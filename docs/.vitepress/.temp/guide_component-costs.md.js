import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { C as ComponentCosts } from "./ComponentCosts.BDZFCJ1g.js";
import { useSSRContext } from "vue";
import "./Content.B0vM4AIx.js";
import "@vueuse/core";
import "./button-size.DFg7FDqN.js";
import "@rafaelaugusto/jolt/web/layout";
const __pageData = JSON.parse('{"title":"Component costs","description":"","frontmatter":{},"headers":[],"relativePath":"guide/component-costs.md","filePath":"guide/component-costs.md"}');
const __default__ = { name: "guide/component-costs.md" };
const _sfc_main = /* @__PURE__ */ Object.assign(__default__, {
  __ssrInlineRender: true,
  setup(__props) {
    return (_ctx, _push, _parent, _attrs) => {
      _push(`<div${ssrRenderAttrs(_attrs)}><h1 id="component-costs" tabindex="-1">Component costs <a class="header-anchor" href="#component-costs" aria-label="Permalink to &quot;Component costs&quot;">​</a></h1><p>How much does a Web component add? Search by name and expand a row to see the controls and Jolt modules identified in the build. Sizes are compressed JavaScript bytes.</p><p>Each measurement builds an isolated application with Mavis services. Initial includes static dependencies. Deferred counts every optional chunk, even those a visitor never requests. Components share code when installed together, so adding rows overestimates application cost.</p>`);
      _push(ssrRenderComponent(ComponentCosts, null, null, _parent));
      _push(`<h2 id="reproduce-the-report" tabindex="-1">Reproduce the report <a class="header-anchor" href="#reproduce-the-report" aria-label="Permalink to &quot;Reproduce the report&quot;">​</a></h2><p>From the repository root, run <code>npm run release:pack</code>, <code>npm run release:check</code> and <code>node scripts/component-costs.mjs</code>. The test imports installed packages, targets ES2022 and excludes Vue, styles and fonts. It compresses each chunk separately using gzip 9 and Brotli 6. CI limits growth at each stage to 2% or 256 bytes, whichever is larger, and checks dependencies. See the <a href="https://github.com/getcortexlabs/mavis-ui/blob/main/test/performance.md" target="_blank" rel="noreferrer">measurement method and interaction results</a>.</p><p>In Mavis 0.1.0 opening an automatic <code>MSheet</code> uses 80,628 cumulative gzip bytes, down from 101,490 in RC.27. Initial cost rose from 46,506 to 47,497 bytes. The viewer defers zoom and shared layout until the first opening. The named <code>MImageViewer</code> import fell from 88,018 to 44,678 initial gzip bytes. The full interaction may download additional code.</p></div>`);
    };
  }
});
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("guide/component-costs.md");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
export {
  __pageData,
  _sfc_main as default
};
