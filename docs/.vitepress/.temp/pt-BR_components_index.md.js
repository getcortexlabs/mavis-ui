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
const __pageData = JSON.parse('{"title":"Componentes","description":"Explore os componentes Mavis UI, com exemplos interativos, API e código compartilhado entre NativeScript-Vue e Vue Web.","frontmatter":{"title":"Componentes","description":"Explore os componentes Mavis UI, com exemplos interativos, API e código compartilhado entre NativeScript-Vue e Vue Web."},"headers":[],"relativePath":"pt-BR/components/index.md","filePath":"pt-BR/components/index.md"}');
const __default__ = { name: "pt-BR/components/index.md" };
const _sfc_main = /* @__PURE__ */ Object.assign(__default__, {
  __ssrInlineRender: true,
  setup(__props) {
    return (_ctx, _push, _parent, _attrs) => {
      _push(`<div${ssrRenderAttrs(_attrs)}><h1 id="componentes" tabindex="-1">Componentes <a class="header-anchor" href="#componentes" aria-label="Permalink to &quot;Componentes&quot;">​</a></h1><p>Escolha um componente para testar suas variações, consultar as propriedades e copiar o exemplo. As prévias usam a implementação Web; os mesmos arquivos de exemplo também executam no catálogo NativeScript.</p><div class="info custom-block"><p class="custom-block-title">Mavis 0.1.0</p><p><a href="./../guide/foundation">Instale a biblioteca</a> e confira o <a href="./../guide/component-costs">custo de cada componente</a>.</p></div>`);
      _push(ssrRenderComponent(ComponentGallery, null, null, _parent));
      _push(`<p><a href="./../guide/themes">Temas</a> · <a href="./../guide/web">Compartilhar com a Web</a> · <a href="./../showcase/">Showcase</a></p></div>`);
    };
  }
});
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("pt-BR/components/index.md");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
export {
  __pageData,
  _sfc_main as default
};
