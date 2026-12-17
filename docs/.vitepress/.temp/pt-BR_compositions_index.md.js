import { ssrRenderAttrs } from "vue/server-renderer";
import { useSSRContext } from "vue";
import { _ as _export_sfc } from "./button-size.DFg7FDqN.js";
import "@rafaelaugusto/jolt/web/layout";
const __pageData = JSON.parse('{"title":"Composições","description":"Formulários e padrões de aplicação compartilhados, feitos com componentes Mavis para Vue Web e NativeScript.","frontmatter":{"title":"Composições","description":"Formulários e padrões de aplicação compartilhados, feitos com componentes Mavis para Vue Web e NativeScript."},"headers":[],"relativePath":"pt-BR/compositions/index.md","filePath":"pt-BR/compositions/index.md"}');
const _sfc_main = { name: "pt-BR/compositions/index.md" };
function _sfc_ssrRender(_ctx, _push, _parent, _attrs, $props, $setup, $data, $options) {
  _push(`<div${ssrRenderAttrs(_attrs)}><h1 id="composicoes" tabindex="-1">Composições <a class="header-anchor" href="#composicoes" aria-label="Permalink to &quot;Composições&quot;">​</a></h1><p>Comece por uma interação completa. Composições reúnem componentes Mavis, estado e eventos da aplicação em arquivos Vue compartilhados. Os mesmos exemplos funcionam em Vue Web e NativeScript; o Nuxt usa o renderer Web.</p><table tabindex="0"><thead><tr><th>Composição</th><th>Inclui</th><th>Exemplo e código</th></tr></thead><tbody><tr><td>Formulário de autenticação</td><td>Login, cadastro, recuperação, rascunhos preservados e feedback</td><td><a href="./../showcase/morrow#fontes-compartilhadas">Morrow</a></td></tr><tr><td>Formulário por etapas</td><td>Cadastro, validação, datas, busca e anexos</td><td><a href="./../showcase/gather">Gather</a></td></tr><tr><td>Busca e filtros</td><td>Busca, filtros por assunto, itens salvos e estados vazios</td><td><a href="./../showcase/library">Library</a></td></tr><tr><td>Editor de perfil</td><td>Prévia ao vivo, validação, preferências, salvar e descartar</td><td><a href="./../showcase/profile">Profile</a></td></tr><tr><td>Diretório de equipe</td><td>Filtros de pessoas, detalhes em Sheet e favoritos</td><td><a href="./../showcase/team">Team</a></td></tr></tbody></table><p>Abra o exemplo, consulte o código compartilhado e adapte o estado e os eventos à sua aplicação. São composições dos componentes existentes, não novos exports dos pacotes. Autenticação, envio de arquivos e persistência são demonstrações locais; conecte seus serviços ao adotar o exemplo.</p><p><a href="./../components/">Componentes</a> apresenta as peças individuais. <a href="./../showcase/">Showcase</a> reúne telas completas e identidades visuais. <a href="./../guide/sharing">Compartilhar telas</a> explica as entradas por plataforma, navegação e serviços em torno da mesma tela Vue.</p></div>`);
}
const _sfc_setup = _sfc_main.setup;
_sfc_main.setup = (props, ctx) => {
  const ssrContext = useSSRContext();
  (ssrContext.modules || (ssrContext.modules = /* @__PURE__ */ new Set())).add("pt-BR/compositions/index.md");
  return _sfc_setup ? _sfc_setup(props, ctx) : void 0;
};
const index = /* @__PURE__ */ _export_sfc(_sfc_main, [["ssrRender", _sfc_ssrRender]]);
export {
  __pageData,
  index as default
};
