---
title: Mac e Windows com NativeScript
outline: deep
---

# Mac e Windows com NativeScript

A CLI cria apps independentes com **AppKit no macOS** e **XAML Islands no Windows**, pelos runtimes Node-API publicados pelo NativeScript. O Vue executa as telas e o estado compartilhados; o `@getcortexlabs/mavis-desktop` renderiza controles nativos. O app empacotado não usa WebView nem servidor de desenvolvimento.

Novos apps para macOS e Windows usam Jolt `0.1.0-rc.30`. Ao adicionar desktop a um projeto existente, atualize primeiro o Jolt nesse projeto. O gerador reutiliza a versão declarada nele.

::: info Disponibilidade
Esses presets experimentais estão disponíveis em `@getcortexlabs/create-mavis@0.1.0-rc.26`, em que os hosts gerados usam o pacote `@getcortexlabs/mavis-desktop` descrito aqui. Hosts da RC.18 ou anterior levam uma cópia própria de doze componentes. `--capabilities --json` informa os presets e sua cobertura de componentes.
:::

## Criar e executar

```sh
npx @getcortexlabs/create-mavis@0.1.0-rc.26 studio --targets macos,windows --example directory --no-install
cd studio
npm run install:apps
npm run macos       # no macOS
npm run windows     # no Windows
```

Adicione `web` e/ou `native` para compartilhar as mesmas fontes Vue com Vite/Nuxt e iOS/Android. `--web nuxt --rendering ssr` ou `ssg` escolhe o host Web. Selecione npm, pnpm ou Yarn com `--package-manager`; os scripts e as instruções gerados seguem essa escolha.

`install:apps` instala cada runtime desktop apenas no sistema correspondente. As dependências ficam separadas em `apps/macos`, `apps/windows` e, quando selecionado, `apps/mobile`. Mantenha os pacotes desktop/mobile fora do workspace Web.

| Destino | Runtime                                     | Requisitos para compilar/executar                              | Empacotamento                                                          |
| ------- | ------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------- |
| macOS   | `@nativescript/macos-node-api@0.5.0-beta.0` | Apple Silicon, macOS 13.3+, Node 22.23.3+                      | Ferramentas de linha de comando do Xcode; `.app` com assinatura ad hoc |
| Windows | `@nativescript/windows-napi@1.0.0-beta.20`  | Windows 10 build 18362+, x64/arm64, Node 22.23.3+, Windows SDK | Pasta portátil sem assinatura, com Node incluído                       |

As versões mínimas vêm dos requisitos dos runtimes, não de testes em todas as versões e arquiteturas. O aceite hospedado cobre macOS arm64 e Windows x64 no Server 2025. O runner Server 2022 não apresentou os controles nem no exemplo XAML mínimo. Execute `create-mavis --doctor` em cada máquina de destino.

O XAML exige um manifesto de compatibilidade no executável que hospeda o runtime. O launcher usa o `mt.exe` do SDK para preparar uma **cópia local do Node dentro do projeto**; não modifica o Node instalado no sistema. `MAVIS_MT` permite selecionar a ferramenta fora da pasta padrão do SDK.

## Fontes compartilhadas e componentes

`shared/Welcome.vue` demonstra input controlado, contador e serviço assíncrono do host. `shared/Directory.vue` compartilha busca, detalhes, edição, rotas e persistência com os demais hosts selecionados. O desktop salva os dados na pasta de dados do usuário, dentro de uma pasta com o nome do projeto.

Os componentes de desktop vêm do `@getcortexlabs/mavis-desktop`, com as propriedades dos contratos publicados. A página [Componentes de desktop](./desktop-components) diz quais componentes o pacote tem, lista cada propriedade por host, o que um arquivo compartilhado pode manter e como layout, temas e movimento se comportam.

- Linhas dimensionam os filhos pelo conteúdo, colunas esticam os filhos e grades aceitam `columns`, `minColumnWidth` ou os dois, com as mesmas regras dos outros renderizadores.
- Por padrão o app segue a aparência clara ou escura do sistema, com os mesmos temas dos outros hosts.
- O AppKit fornece os menus nativos do app e de edição; `addDesktopCommands(host, menu, comandos)` em `src/main.ts`, ou `useDesktopCommands` num componente, acrescenta os seus comandos; no Mac eles entram na barra de menus e no Windows respondem aos atalhos. `shortcut` num botão funciona nos dois sistemas, com `mod` valendo Command ou Control.
- O movimento roda pelos drivers públicos do Jolt, com Core Animation no macOS e storyboards XAML no Windows, e assenta de uma vez quando o sistema reduz movimento. O MReveal aparece, assenta e some com os tokens do tema, botões e cards interativos diminuem enquanto pressionados e voltam com mola, e escala e rotação giram em torno do centro do elemento. Os filhos com chave de uma coluna, linha ou grade com `motionRegion` deslizam para o novo lugar, entram e saem, e chegam um depois do outro quando aparecem na janela; veja [Regiões](./desktop-components#regioes).
- Um atributo que o componente não tem, ou um elemento HTML, interrompe a tela com um erro que diz qual é. `class` e `data-*` são ignorados.

O host gerado é pequeno: `src/main.ts` cria a janela, instala a Mavis e os seus providers e monta a entrada compartilhada. Os componentes, o motor de layout e o código nativo ficam no pacote e são atualizados com ele.

O suporte desktop do runtime NativeScript não transforma os widgets iOS/Android do Core em controles desktop. O Mavis fornece um host Vue próprio para essas APIs. Módulos de servidor Nuxt e código DOM continuam específicos da Web.

## Empacotar

```sh
npm run build:macos
npm run package:macos
# No Windows:
npm run build:windows
npm run package:windows
```

A saída fica em `apps/<destino>/artifacts`. Ambos incluem Node, runtime nativo e licenças, e podem executar fora do checkout. O Mac recebe assinatura ad hoc, sem notarização. O Windows gera uma pasta sem assinatura com launcher, não um instalador. A distribuição pública precisa do seu processo de assinatura/notarização/instalador.

## Adicionar um host desktop

Dentro de um app Mavis Vue existente:

```sh
create-mavis --add-macos --shared-root src/shared --entry src/shared/Directory.vue
create-mavis --add-macos --shared-root src/shared --entry src/shared/Directory.vue --write
create-mavis --add-windows --shared-root src/shared --entry src/shared/Directory.vue --write
```

O preview verifica a entrada e os arquivos que ela importa contra o [contrato de desktop](./desktop-components#contrato-por-componente): componentes, propriedades, slots e o que é importado de `#mavis`. Os outros arquivos da pasta compartilhada não são lidos, então uma tela só da Web ao lado da entrada não impede o host. Classes e blocos `<style>` também não impedem: o preview avisa que o desktop os ignora e quais propriedades substituem as declarações. Elementos HTML e estilos inline são recusados, cada um com o componente ou a propriedade a escrever no lugar. As fontes ficam no lugar; o comando adiciona um host isolado e scripts na raiz. Destinos existentes, scripts conflitantes, symlinks e alterações desde o preview são recusados.

Quando a pasta compartilhada ou a entrada não existe, a resposta diz qual caminho foi procurado e lista os arquivos Vue da pasta compartilhada. Quando as fontes estão fora do contrato, os achados vêm agrupados por arquivo e por tipo, cada um com a contagem e as linhas; uma propriedade que o desktop recusa vem com o motivo. Um import que a verificação não consegue ler (que não resolve, sai do projeto ou aponta para JSON, CSS ou um asset) aparece com arquivo e linha, e o host é escrito mesmo assim; é no build que esse import precisa funcionar. `--json` devolve os mesmos achados como dados, com `file`, `line`, `kind`, `component`, `property` e `message`, e um resumo por arquivo e por tipo, e os imports não seguidos em `warnings`. Toda recusa, inclusive uma configuração de uma CLI mais nova e um symlink num caminho, sai na saída padrão, também com `--json`, e o comando termina com status 1.

Para começar por uma tela que já cabe no contrato, acrescente `--starter`:

```sh
create-mavis --add-macos --shared-root src/shared --entry src/shared/desktop/Welcome.vue --starter --write
```

Ele escreve a tela inicial que um projeto desktop novo recebe, em `--entry` ou num caminho padrão livre da pasta compartilhada (`Welcome.vue`, depois `desktop/Welcome.vue`), junto com o `services.ts` que ela importa. Quando um `services.ts` mais acima na pasta compartilhada já exporta `projectServiceKey` e `useProjectService`, a tela inicial importa esse em vez de ganhar um próprio. Nunca sobrescreve um arquivo. No terminal, um preview recusado oferece essa mesma tela.

O host instala `vue`, `vue-router` e Jolt nas versões que o projeto já usa, e nas desta CLI só quando o projeto não tem; o preview diz quais. Ele também ganha um `tsconfig.json` que mapeia `#mavis`, `#desktop-host` e `#shared-ui/*`, para o editor resolver esses caminhos em `apps/<destino>/src/main.ts`, e um script `typecheck` que roda o `vue-tsc` na entrada e nos arquivos compartilhados que ela importa.

`--write` termina com os comandos de instalação e execução do gerenciador de pacotes do projeto. No `mavis.config.json` ele acrescenta o destino desktop, a entrada dele em `apps`, `desktop` e a versão do runtime desktop. Todas as outras chaves e versões já registradas mantêm valor, ordem e formatação. Com pnpm, `apps/<destino>/pnpm-workspace.yaml` lista as versões fixadas do Mavis core, do Mavis desktop e do Jolt em `minimumReleaseAgeExclude`, para que uma regra de idade mínima de release não segure as versões com que esta CLI foi publicada.

O exemplo Directory registrado recebe a ligação de rotas e persistência; numa entrada personalizada, revise `apps/<destino>/src/main.ts` e instale os providers/router do app. Não é conversão automática de qualquer aplicação Vue.

O compilador SwiftUI, os templates e os testes desse alvo estão na branch [archive/swiftui](https://github.com/getcortexlabs/mavis-ui/tree/archive/swiftui). Para criar um app macOS com AppKit ou Windows com XAML, consulte o guia de [desktop NativeScript](./native-desktop).
