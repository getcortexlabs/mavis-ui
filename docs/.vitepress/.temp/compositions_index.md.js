import { ssrRenderAttrs } from "vue/server-renderer";
import { useSSRContext } from "vue";
import { _ as _export_sfc } from "./button-size.DFg7FDqN.js";
import "@rafaelaugusto/jolt/web/layout";
const __pageData = JSON.parse('{"title":"Compositions","description":"Shared forms and application patterns built from Mavis components, ready to study and adapt for Vue Web and NativeScript.","frontmatter":{"title":"Compositions","description":"Shared forms and application patterns built from Mavis components, ready to study and adapt for Vue Web and NativeScript."},"headers":[],"relativePath":"compositions/index.md","filePath":"compositions/index.md"}');
const _sfc_main = { name: "compositions/index.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
  _push(`<div${ssrRenderAttrs(_attrs)}><h1 id="compositions" tabindex="-1">Compositions <a class="header-anchor" href="#compositions" aria-label="Permalink to &quot;Compositions&quot;">​</a></h1><p>Start with a complete interaction instead of assembling every field yourself. Compositions combine Mavis components, application state and event handlers in shared Vue files. The same examples run in Vue Web and NativeScript; Nuxt uses the Web renderer.</p><table tabindex="0"><thead><tr><th>Composition</th><th>Includes</th><th>Example and source</th></tr></thead><tbody><tr><td>Auth form</td><td>Sign-in, signup, recovery, retained drafts and feedback</td><td><a href="./../showcase/morrow#shared-source">Morrow</a></td></tr><tr><td>Step form</td><td>Registration, validation, dates, search and attachments</td><td><a href="./../showcase/gather">Gather</a></td></tr><tr><td>Search and filters</td><td>Search, topic filters, saved items and empty states</td><td><a href="./../showcase/library#source">Library</a></td></tr><tr><td>Profile editor</td><td>Live preview, validation, preferences, save and discard</td><td><a href="./../showcase/profile#source">Profile</a></td></tr><tr><td>Team directory</td><td>Filtered people, details in a Sheet and favorites</td><td><a href="./../showcase/team#source">Team</a></td></tr></tbody></table><p>Open the example, inspect its shared source and adapt the state and handlers to your application. These are compositions of existing components, not additional package exports. Authentication, uploads and persistence in the examples are local demonstrations; connect your own services when adopting them.</p><p><a href="./../components/">Components</a> provides the individual building blocks. <a href="./../showcase/">Showcase</a> presents complete screens and visual identities. <a href="./../guide/sharing">Sharing screens</a> covers the platform entries, navigation and services around the same Vue screen.</p></div>`);
}
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("compositions/index.md");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
const index = /* @__PURE__ */ _export_sfc(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export {
  __pageData,
  index as default
};
