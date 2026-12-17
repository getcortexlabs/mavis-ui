---
title: Adicionar uma plataforma ao app existente
description: Acrescente Web ou NativeScript sem mover a aplicação Mavis e declare diferenças de plataforma nas telas Vue compartilhadas.
---

# Adicionar uma plataforma ao app existente

Os novos apps usam Jolt `0.1.0-rc.30`. Ao adicionar uma plataforma, o gerador preserva os pacotes e lockfiles existentes. Atualize cada app existente antes de recompilá-lo.

::: info Alpha.10
Estes comandos e APIs fazem parte do Mavis RC.12. Mantenha core, renderizadores e CLI na mesma versão. Nos comandos abaixo, use `npx @getcortexlabs/create-mavis@0.1.0-rc.26` no lugar de `create-mavis`, ou a CLI instalada no projeto.
:::

## Acrescentar iOS e Android ao Vue ou Nuxt

Execute dentro do pacote Web existente:

```sh
create-mavis --add-native --dry-run
create-mavis --add-native
```

O comando detecta Vue + Vite ou Nuxt e npm, pnpm ou Yarn. Cria um projeto isolado em `apps/mobile`, com NativeScript-Vue, Mavis nativo, configurações de build Android/iOS e um exemplo funcional. Preserva fontes, rotas, configuração Web e lockfiles. Acrescenta os scripts `install:mobile`, `ios` e `android` ao pacote original. As instruções seguem o gerenciador escolhido; a instalação acontece somente com `--install` ou pelo comando gerado.

Para abrir uma tela existente:

```sh
create-mavis --add-native --screen src/screens/Busca.vue
```

O host importa esse arquivo, sem copiá-lo. Um `MScreen` na raiz é detectado e colocado dentro do `Frame` nativo. Conteúdo como `MColumn` recebe um único `MScreen` externo. Use `--screen-root screen` ou `--screen-root content` quando a página for criada indiretamente pelo componente. Entradas nativas `Frame`/`Page` não são telas compartilháveis.

O auditor segue imports relativos e aponta APIs do navegador, imports específicos, HTML e CSS. Esses resultados precisam de revisão; não são conversões automáticas. Configure props obrigatórias, serviços injetados, aliases personalizados e navegação da tela na nova entrada. Composables exclusivos do Nuxt precisam de adaptação antes de rodar no nativo.

## Acrescentar Web ao NativeScript

Execute dentro do pacote NativeScript-Vue existente:

```sh
create-mavis --add-web
# Ou Nuxt com renderização no servidor:
create-mavis --add-web --web nuxt --rendering ssr
# Nuxt estático também é suportado:
create-mavis --add-web --web nuxt --rendering ssg --dry-run
```

O comando cria `apps/web` e acrescenta `install:web`, `dev:web`, `build:web` e `preview:web`. Também aceita `--screen`. A entrada, as dependências e a configuração nativa existentes permanecem. Vue + Vite usa renderização no cliente; Nuxt oferece SSR/SSG.

Ambos aceitam `--package-manager npm|pnpm|yarn`, `--dry-run`, `--json`, `--yes`, `--install` e `--no-install`. Em terminal interativo, a CLI mostra o plano e pede confirmação. Sem interação, executa o pedido explícito; use `--dry-run` para revisar antes. Repetir o mesmo comando preserva arquivos editados e informa que o destino já existe. Conflitos de caminhos/scripts, escolhas diferentes, versões Mavis incompatíveis e raízes de workspace são informados antes de escrever. Não há atualização ou downgrade silencioso. Em monorepos, execute dentro de um pacote independente e mantenha o novo host fora de globs de workspace que misturariam os dois runtimes Vue.

`--check-portability`, `--fix-imports` e `--fix-imports --write` continuam separados. A migração de imports ainda exige uma fachada `#mavis` configurada nos dois hosts. Adicionar um destino não reescreve configurações Web arbitrárias nem migra imports existentes. O auditor agora distingue `.ts`/`.mts`/`.cts`, TSX/JSX e a linguagem dos scripts Vue: um genérico TypeScript como `<T>(value: T) => value` não é tratado como JSX.

NativeScript continua exigindo Android SDK/JDK e, para iOS, macOS/Xcode. A CLI prepara o projeto; não instala SDKs, configura assinatura ou publica o aplicativo.

## Adicionar macOS ou Windows

Use `create-mavis --add-macos` para AppKit ou `create-mavis --add-windows` para XAML. Confira a prévia e acrescente `--write` para aplicar. A prévia verifica a entrada e o que ela importa, e `--starter` escreve uma primeira tela que cabe no [contrato de desktop](./desktop-components) quando o projeto não tem nenhuma. Consulte o guia de [desktop NativeScript](./native-desktop).

## Mostrar conteúdo por plataforma

`createMavis()` e a instalação apenas de serviços fornecem a plataforma automaticamente. Importe de `@getcortexlabs/mavis-core/vue`; as entradas dos dois renderizadores também exportam essas APIs. Funciona com imports individuais e `components: false`. Projetos novos da RC.12 exportam essas APIs por `#mavis`. Adicione re-exports explícitos às fachadas antigas depois de atualizar os pacotes.

```vue
<script setup lang="ts">
import { MPlatform, useMavisPlatform } from '@getcortexlabs/mavis-core/vue'
const { isNative } = useMavisPlatform()
</script>

<template>
  <MPlatform only="web"><MButton text="Imprimir" /></MPlatform>
  <MPlatform only="native"><MButton text="Compartilhar" /></MPlatform>
  <MPlatform only="desktop"><MButton text="Abrir em nova janela" /></MPlatform>
  <MPlatform :only="['ios', 'android']">
    <MText>Conteúdo do aplicativo</MText>
    <template #fallback><MText>Conteúdo do navegador</MText></template>
  </MPlatform>
  <MButton v-if="isNative" text="Abrir câmera" />
</template>
```

`only` exige `web`, `native`, `ios`, `android`, `desktop`, `macos`, `windows` ou um array não vazio desses valores. `native` é o renderer mobile, no iOS e no Android; `desktop` são os hosts de Mac e Windows, então um único ramo atende os dois. O componente não acrescenta um contêiner ao layout e só avalia o slot selecionado. Filhos excluídos não executam setup nem montagem. O composable retorna `{ platform, isWeb, isNative, isIOS, isAndroid, isDesktop, isMacOS, isWindows }`, imutável e pertencente ao app. `platform` vale `web`, `ios`, `android`, `macos` ou `windows`. Um navegador no celular continua sendo Web, inclusive no SSR/SSG. Largura e suporte a toque não definem o renderer.


Isso controla a instanciação dos componentes, não o carregamento dos módulos nem tree shaking. Imports estáticos e o setup do pai ainda executam. Pacotes nativos, globais do navegador e serviços do aparelho devem ficar nos hosts. Não é necessário um transformador de compilação para `v-web`/`v-native`.

## Animar listas filtradas e reordenadas

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useMavisListMotion } from '@getcortexlabs/mavis-core/vue'
const items = ref([
  { id: 1, text: 'Um' },
  { id: 2, text: 'Dois' },
])
const list = useMavisListMotion({ size: false, transition: { duration: 240 } })
function inverter() {
  return list.update(() => {
    items.value = [...items.value].reverse()
  })
}
</script>

<template>
  <MColumn :motionRegion="list.region" gap="md">
    <MCard v-for="item in items" :key="item.id"
      ><MText>{{ item.text }}</MText></MCard
    >
  </MColumn>
</template>
```

A mudança dos dados é síncrona. `update()` retorna `{ finished: Promise<boolean>, stop() }`; false indica interrupção ou ausência de host montado. Antes da montagem e no SSR, os dados ainda mudam, sem medir layout. A API de nível inferior é `region.animateLayout(change, options)`. `MRow` e `MColumn` agora aceitam regiões, além de `MBox`.

O Jolt mede e anima os filhos diretos em cada renderer. As chaves Vue precisam ser únicas e estáveis; rascunhos pertencem ao estado de cada item. As opções incluem `transition`, `size: 'scale' | false` e `enter` (entrada por opacidade). No checkout atual, Jolt RC.15 também permite saídas com orçamento limitado:

```ts
const list = useMavisListMotion({
  exit: { opacity: 0, y: 16, scale: 0.96 },
  maxSnapshotPixels: 8_000_000,
  transition: { duration: 240 },
})
```

`exit` aceita `false`, `'fadeOut'` ou valores finitos de `opacity`/`x`/`y`/`scale`. Opacidade fica entre 0 e 1; escala deve ser positiva. O orçamento é um inteiro entre 1 e 32 milhões de pixels; o padrão do Jolt é 8 milhões. A linha real sai imediatamente e o Jolt pode animar uma cópia estática sem interação. Conteúdo incompatível ou orçamento insuficiente remove imediatamente: na Web, as cópias excluem campos de formulário, canvas, mídia, documentos embutidos e outros conteúdos não suportados. O nativo exige recompilar as classes RC.15. Cancelamento, reinserção, movimento reduzido, desmontagem e saída da rota liberam as cópias. Operações pendentes continuam pertencendo ao escopo até terminar, inclusive quando o próprio callback desmonta o host.

Essa API é para filhos diretos não virtualizados. [MVirtualList](../components/virtual-list) usa seu controlador `listChanges`; não acrescente `animateLayout` às mesmas linhas recicladas. Arraste para reordenação e entradas de `animateItems` são contratos separados. <a href="/playground/#/checks/portable">Teste as saídas por chave</a>. Essas adições fazem parte do Mavis RC.14 experimental; a geração de saídas em Swift continua separada.

### Gravações do catálogo

A mesma coleção remove e restaura um cartão. A mudança seguinte insere, remove, redimensiona e reordena os vizinhos.

O cartão removido sai imediatamente da coleção acessível. No simulador com iOS 27, o VoiceOver anunciou os três cartões restantes em ordem. No emulador Android, o TalkBack percorreu os quatro cartões na nova ordem após uma atualização da coleção. Na cena final, Reveal anima a altura real da nota e o item seguinte volta à posição original quando a nota fecha. A gravação do iOS registra posições intermediárias no fechamento. A do Android as registra na abertura. Com `size: false`, a linha que cresce mantém as bordas iniciais enquanto a vizinha muda de posição.

**Chromium**

<video controls playsinline preload="none" aria-label="Chromium" src="/media/list-exits-web-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**Simulador iOS**

<video controls playsinline preload="none" aria-label="Simulador iOS" src="/media/list-exits-ios-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**Emulador Android**

<video controls playsinline preload="none" aria-label="Emulador Android" src="/media/list-exits-android-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

## Vincular movimento à passagem de uma seção

Declare a região estável separadamente do filho animado:

```ts
import { markRaw, onBeforeUnmount } from 'vue'
import {
  createMotionRegion,
  createMotionScrollSource,
  createMotionSurface,
  whenMotionAvailable,
} from '@getcortexlabs/mavis-core/experimental'

const scroll = markRaw(createMotionScrollSource())
const section = markRaw(createMotionRegion())
const artwork = markRaw(createMotionSurface())
onBeforeUnmount(
  whenMotionAvailable([scroll, section, artwork], () => {
    const link = artwork.scrollSection(
      scroll,
      section,
      { y: [0, -60], opacity: [0.3, 1] },
      {
        start: ['start', 'end'],
        end: ['end', 'start'],
      },
    )
    return () => link.dispose()
  }),
)
```

Associe `scroll` a `MScreen.motionScroll` com `scroll`, `section` a `MBox.motionRegion` e `artwork` a `MCard.motionSurface` em um filho. Cada ponto combina uma borda da seção com uma borda da área visível: `start`, `center` ou `end`. Os padrões começam quando o topo da seção chega à base da área visível e terminam quando a base da seção chega ao topo.

Os adaptadores acompanham alterações de layout e delegam a animação numérica ao Jolt. O intervalo é limitado às posições alcançáveis de rolagem; uma seção sem intervalo percorrível fica no último quadro. O contrato é vertical, em pixels CSS na Web e DIPs no nativo. Mantenha a seção estável e anime um filho separado. Use `link.refresh()` após mudanças que não emitam eventos observados de tamanho/conteúdo. Descartar a superfície, seção ou origem libera observadores e animação. `scrollLinked(..., { range })` continua disponível.

O checkout atual também aceita `execution: 'auto' | 'scheduler'` no movimento por seção. `scheduler` força o caminho JavaScript do Jolt nos dois renderers; `auto` seleciona o backend suportado. Um canal assumido por uma animação posterior continua com ela quando a geometria da seção muda. <a href="/playground/#/checks/scroll-execution">Compare execução automática e fallback</a>.

A seção é uma `MotionRegion`, não um elemento, então o mesmo código compartilhado roda nos dois renderers: a Web mede pelo DOM e o NativeScript pelo layout, em DIPs. Várias ligações podem ler a mesma fonte do `MScreen` ao mesmo tempo, por exemplo uma arte ligada à seção e uma barra de progresso da página; cada uma é resolvida depois da montagem, mede de novo quando o conteúdo acima ou a própria seção muda de tamanho e libera seus observadores junto com a superfície, a seção, a fonte ou a rota. Os dois renderers seguem só a rolagem vertical, e uma seção fixa (sticky) ou transformada não serve de âncora estável. <a href="/playground/#/checks/scroll-keyboard">Abra a verificação de rolagem e teclado</a>.

### Gravações do catálogo

A rolagem nos dois sentidos move dois cartões. Um usa a execução selecionada automaticamente e o outro usa o agendador.

**Chromium**

<video controls playsinline preload="none" aria-label="Chromium" src="/media/section-scroll-web-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**Simulador iOS**

<video controls playsinline preload="none" aria-label="Simulador iOS" src="/media/section-scroll-ios-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**Emulador Android**

<video controls playsinline preload="none" aria-label="Emulador Android" src="/media/section-scroll-android-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

## Declarar transições de navegação uma vez

Compartilhe uma política na aplicação:

```ts
import { defineNavigationTransition } from '@getcortexlabs/mavis-core'
export const pageTransition = defineNavigationTransition({ name: 'slide', duration: 220 })
```

Vue + Vite importa `createMavisNavigation` de `@getcortexlabs/mavis-web`; NativeScript importa o mesmo nome de `@getcortexlabs/mavis/vue`:

```ts
const navigation = createMavisNavigation(router, { transition: pageTransition })
app.use(createMavis({ navigation }))
```

No plugin Nuxt, use `createNuxtMavisNavigation(nuxtApp, { transition: pageTransition })` do pacote Web. Ele coordena páginas assíncronas com o hook `page:finish`. O adaptador Web registra hooks por aplicação; os serviços Mavis os liberam ao desmontar. Instâncias mantidas manualmente expõem `dispose()`.

As políticas são `fade`, `slide` ou `none`, com duração em milissegundos. NativeScript delega transições, cancelamento, retorno interativo e foco de acessibilidade ao vue-router-ns. A Web observa navegações confirmadas, preserva falhas dos guards e histórico, foca o novo título e restaura o foco anterior conectado ou identificado ao voltar. Use `id` estável ou `data-mavis-focus-key` no acionador que será remontado. `focus()` permite escolher outro destino. Mudanças deliberadas de foco são respeitadas.

São transições de cada plataforma, sem promessa de pixels idênticos ou uma segunda pilha de histórico. Mantenha apresentações específicas e gestos do aparelho no roteador nativo. Valide cancelamentos, redirecionamentos, navegação rápida e foco nos hosts usados pelo aplicativo.

### Transições na Web e gesto de voltar

**Ainda sem release.** Crie o adaptador no setup da região para seguir a preferência de movimento reduzido e o tema atual. Fora da região, vale a preferência do sistema. O Jolt anima a página em `fade` ou `slide` mesmo sem a API View Transitions. As durações vêm de `motion.enterDuration` e, ao voltar, `motion.exitDuration`. A curva é `motion.ease`. O deslocamento inicial do slide equivale ao dobro de `motion.enterOffset` em pixels CSS. Uma duração explícita em milissegundos vale nos dois sentidos. Se outra navegação começar, ela parte da posição visível. Com `none`, duração zero ou movimento reduzido, o roteador mantém o histórico e o foco.

```ts
const navigation = createMavisNavigation(router, {
  transition: { name: 'slide' },
  outlet: () => document.getElementById('pages'),
  edgeSwipe: { edgeWidth: 28 },
})
```

Envolva `<RouterView />` ou `<NuxtPage />` em um elemento estável com `id="pages"`. Reserve a opacidade e a transformação dele para a navegação. Informar `outlet` evita a captura do documento inteiro. Sem essa opção, o adaptador procura `[data-mavis-route]`, depois `main` e por fim `#app`. Navegadores compatíveis podem manter uma captura da página anterior até a próxima ficar pronta. O Nuxt aceita as mesmas opções e aguarda `page:finish`. O servidor nunca consulta o elemento. O roteador cuida da posição de rolagem, inclusive ao voltar e avançar pelo navegador. Ao remover um adaptador criado manualmente, chame `dispose()`.

O gesto é opcional. Com `edgeSwipe: true`, começa nos primeiros 32 pixels CSS da borda esquerda. Aplique `touch-action: pan-y pinch-zoom` à área do gesto **dentro** do contêiner de rolagem mais próximo, inclusive em um `MScreen`, antes do toque. Deixe a rolagem horizontal fora dessa área. Marque um controle aninhado com `data-mavis-no-swipe` para excluí-lo. Campos de texto, botões e links preservam suas interações. No iOS, abas do navegador mantêm o gesto do sistema. A opção vale no modo independente.

Um arrasto curto volta ao repouso. Um gesto completo chama `router.back()` uma vez. Uma recusa ou erro do roteador restaura a página. Por padrão é preciso ter uma entrada anterior no Vue Router. Para um histórico próprio, use `edgeSwipe: { canGoBack: () => hasPreviousPage() }`. Mantenha um botão Voltar acessível. O retorno de elementos compartilhados conserva seu próprio contêiner.

**Chromium com toque emulado e interface em inglês.** A página acompanha o arrasto curto, retorna após a recusa do roteador e sai quando o bloqueio é retirado. A gravação mostra o navegador em um Mac.

<video controls playsinline preload="none" aria-label="Transições e gesto de voltar no Chromium" src="/media/route-swipe-chromium-en.mp4" style="width:100%;max-width:390px;border-radius:16px"></video>

No teste da rolagem horizontal, as posições do produtor nativo e do scheduler coincidiram também em RTL. Ao tentar ultrapassar o início, o simulador iOS reportou −24 DIP e o emulador Android reportou 0. Nos dois sistemas o vínculo numérico permaneceu no primeiro valor. A lista nativa de linhas fixas usa o produtor vertical do Jolt. [Gravações e API da lista](../components/virtual-list#rolagem-ligada-a-uma-superficie).
