import { ssrRenderAttrs, ssrRenderComponent } from "vue/server-renderer";
import { C as ComponentCosts } from "./ComponentCosts.BDZFCJ1g.js";
import { useSSRContext } from "vue";
import "./Content.B0vM4AIx.js";
import "@vueuse/core";
import "./button-size.DFg7FDqN.js";
import "@rafaelaugusto/jolt/web/layout";
const __pageData = JSON.parse('{"title":"Custo dos componentes","description":"","frontmatter":{},"headers":[],"relativePath":"pt-BR/guide/component-costs.md","filePath":"pt-BR/guide/component-costs.md"}');
const __default__ = { name: "pt-BR/guide/component-costs.md" };
const _sfc_main = /* @__PURE__ */ Object.assign(__default__, {
  __ssrInlineRender: true,
  setup(__props) {
    return (_ctx, _push, _parent, _attrs) => {
      _push(`<div${ssrRenderAttrs(_attrs)}><h1 id="custo-dos-componentes" tabindex="-1">Custo dos componentes <a class="header-anchor" href="#custo-dos-componentes" aria-label="Permalink to &quot;Custo dos componentes&quot;">​</a></h1><p>Quanto custa importar um componente Web? Filtre por nome e abra uma linha para ver os controles e módulos do Jolt identificados no build. Os números estão em bytes de JavaScript comprimido.</p><p>Cada medição usa uma aplicação isolada com os serviços da Mavis. A coluna inicial inclui dependências estáticas. A coluna sob demanda soma todos os módulos opcionais, mesmo que o usuário nunca os solicite. Dois componentes instalados juntos compartilham código. Somar as linhas superestima o custo real.</p>`);
      _push(ssrRenderComponent(ComponentCosts, null, null, _parent));
      _push(`<h2 id="como-reproduzir" tabindex="-1">Como reproduzir <a class="header-anchor" href="#como-reproduzir" aria-label="Permalink to &quot;Como reproduzir&quot;">​</a></h2><p>Na raiz, execute <code>npm run release:pack</code>, <code>npm run release:check</code> e <code>node scripts/component-costs.mjs</code>. O teste importa os pacotes instalados, usa ES2022 e deixa Vue, CSS e fontes fora da conta. Cada chunk é comprimido separadamente com gzip 9 e Brotli 6. O CI limita o crescimento de cada etapa a 2% ou 256 bytes, o que for maior, e verifica as dependências. Confira o <a href="https://github.com/getcortexlabs/mavis-ui/blob/main/test/performance.md" target="_blank" rel="noreferrer">método e as medições de interação</a>.</p><p>Na Mavis 0.1.0, abrir uma <code>MSheet</code> automática usa 80.628 bytes gzip acumulados, ante 101.490 na RC.27. A primeira carga isolada subiu de 46.506 para 47.497 bytes. O visualizador adia o zoom e a transição compartilhada até a primeira abertura. O import de <code>MImageViewer</code> caiu de 88.018 para 44.678 bytes iniciais. A interação completa pode baixar mais código.</p></div>`);
    };
  }
});
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("pt-BR/guide/component-costs.md");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
export {
  __pageData,
  _sfc_main as default
};
