---
title: Capacidades do Jolt Web
description: Coreografia compartilhada, composição de SVG e HTML e a matriz verificada de recursos do Jolt.
---

# Capacidades do Jolt Web

Estas integrações estão disponíveis desde o **Mavis 0.1.0-rc.12**. Este checkout usa o **Jolt 0.1.0-rc.30** ([notas da release](https://github.com/rafaelaugustos/jolt/releases/tag/v0.1.0-rc.30)). Continuam experimentais.

A RC.18 permite combinar [valores de movimento](./motion#valores-combinados-com-jolt-rc-15), animar [saídas de itens com orçamento](./adopt-platforms#animar-listas-filtradas-e-reordenadas) e acompanhar [mudanças por chave em listas virtualizadas](../components/virtual-list). A integração com a CollectionView nativa continua em [#185](https://github.com/getcortexlabs/mavis-ui/issues/185).

Veja também as [integrações de efeitos e coleções](./visual-motion) e [movimento de plataforma](./platform-motion). Os templates Web fixam Mavis RC.26 com Jolt RC.30.

## Coreografia compartilhada

`createMotionSurface()` e `createMotionRegion()` descrevem movimento da aplicação sem expor elementos HTML ou views nativas. Declare superfícies em Button/Card e a região em Box. Execute receitas depois da disponibilidade. Um filho criado por `surface.use()` possui seus recursos e é recriado com sua apresentação; remover ou substituir a superfície invalida os recursos anteriores.

| Capacidade                                                 | Integração Mavis                                         | Exemplo              |
| ---------------------------------------------------------- | -------------------------------------------------------- | -------------------- |
| Transformações, opacidade, springs, keyframes, interrupção | `surface.animate()`                                      | Atelier, Kinetic     |
| Camada interna de press                                    | Button/Card no mesmo contexto Jolt                       | Demos interativos    |
| Valores, seguidores, mapeamentos e bindings                | `motionValue`, `springValue`, `.to`, `bind`              | Kinetic, Field Guide |
| Playback escalar e camadas aditivas                        | `animateValue`, `stopValue({ layer })`                   | Tempo                |
| Progresso do playback existente                            | `playbackProgress(handle)`                               | Tempo                |
| Etapas ordenadas/sobrepostas e factories                   | `region.sequence()`                                      | Tempo                |
| Timeline imperativa com callbacks futuros                  | `region.timeline()`                                      | Tempo                |
| Estados nomeados e troca de referências                    | `region.states()`                                        | Tempo                |
| Soltura por velocidade/atrito e snap projetado             | `surface.decay()`, callback de soltura do drag           | Tempo                |
| Arrasto com limites e spring snap                          | `surface.drag()`, handle da Sheet                        | Kinetic, Sheet       |
| Geometria responsiva                                       | `surface.refresh()` e observação do renderer             | Field Guide          |
| Scroll vertical e movimento vinculado                      | Fonte de Screen e `scrollLinked`                         | Field Guide          |
| Altura/largura intrínsecas                                 | Reveal; `animateSize(scope, …)` na Web                   | Reveal, Afterglow    |
| Cor, layout/FLIP e cenas com seek                          | Escopo Web; adaptadores do catálogo                      | Afterglow            |
| Ponteiro e entrada no viewport                             | Regiões e contratos de entrada                           | Afterglow            |
| Identidade e layout compartilhado                          | `region.sharedLayout()`                                  | Afterglow            |
| Escopos, suspensão e diagnóstico                           | `surface.use`, regiões, escopo Web, `region.diagnostics` | Testes de lifecycle  |
| Desenho de traços SVG                                      | `drawPath(scope, …)` na Web                              | Connections          |

O Jolt cuida de interpolação, agendamento, velocidade e desenho. O Mavis conecta referências e ownership à apresentação dos componentes. Progresso de animação não representa progresso de upload ou de rede.

### Valores e playback

```ts
const stop = surface.use((motion) => {
  const value = motion.motionValue(0)
  motion.bind({ x: value.to([0, 1], [-30, 30], { clamp: false }) })
  const travel = motion.animateValue(value, [0, 1, 0.35], { duration: 2400 })
  const progress = motion.playbackProgress(travel)
  motion.bind({ opacity: progress.to([0, 1], [0.55, 1]) })
  travel.pause()
  travel.progress = 0.5
  travel.resume()
  motion.animateValue(value, 0.15, { layer: 'accent', duration: 200 })
  motion.stopValue(value, { layer: 'accent' })
})
```

Somente entradas mutáveis da mesma superfície/apresentação, incluindo seus escopos filhos, podem receber playback. Valores derivados, externos ou liberados são rejeitados antes de alterar ownership. Liberar o progresso não interrompe a animação emprestada. Não há render por frame do Vue nem um segundo relógio de progresso.

### Grupos e estados

```ts
const group = region.timeline([
  [card, { y: [20, 0] }, { duration: 800 }],
  [card, { rotate: [0, 3, 0] }, { duration: 900, at: '<' }],
  {
    at: 1000,
    run: () => {
      checkpoint()
      return card.animate({ scale: [1, 1.05, 1] }, { duration: 400 })
    },
  },
])
group.pause()
group.resume()
group.stop()
```

Uma sequência oferece conclusão e cancelamento. A timeline imperativa acrescenta pausa/retomada, inclusive dos callbacks futuros, preservando filhos que estavam pausados separadamente. Ela não oferece seek; para isso existe a timeline declarativa do Jolt. Factories retornam playback Mavis para preservar o handle, relógio e metadados do Jolt. Superfícies das tuplas precisam estar montadas no início; sua remoção interrompe o grupo.

`region.states({ card }, definitions, { transition })` acompanha substituições da superfície declarada e aceita alvos que montam depois. `current` identifica o estado solicitado; `settled`, o movimento concluído. Overrides usam `{ duration: 600, targets: { card: { duration: 900 } } }`. Uma substituição pausada participa da transição existente. A aplicação continua responsável pelos estados de trabalho, erro e sucesso.

Decay recebe velocidade explícita em pixels CSS/segundo na Web e DIPs/segundo no NativeScript. `drag({ axis: 'x', onRelease(event) { ... } })` fornece `velocityX`/`velocityY` medidos pelo Jolt. Use spring para um destino conhecido e decay para movimento guiado pela velocidade, com snap opcional no destino projetado. A Sheet mantém seu comportamento de spring.

## HTML e SVG na Web

A entrada experimental Web atende markup da aplicação dentro de uma Box com região declarada:

```ts
import { useMavisWebMotion } from '@getcortexlabs/mavis-web/experimental'
import { drawPath } from '@rafaelaugusto/jolt/web/stroke'

useMavisWebMotion(region, (scope, element) => {
  const path = element.querySelector<SVGPathElement>('#connection')!
  const drawing = drawPath(scope, path, { progress: 0 })
  drawing.animate(1, { duration: 1200 })
})
```

O callback recebe um `WebMotionScope` do Jolt. Passe-o como primeiro argumento às funções das entradas Web do Jolt, como desenho, cor, layout, tamanho intrínseco, timeline com seek, valores, grupos, estados, gestos e scroll, para que a região seja dona do que elas iniciam. Ele compartilha o runtime do press dos componentes da região. Use esse escopo filho para trabalhos posteriores; não crie outro runtime sobre as mesmas superfícies nem libere entradas emprestadas. Configurar um runtime Jolt independente continua sendo uma responsabilidade da aplicação/Jolt.

O setup não roda durante SSR; o HTML/SVG inicial continua sendo renderizado no servidor. A receita é recriada com a região e o lifecycle do documento. Unmount e desativação de KeepAlive liberam o trabalho pertencente ao escopo. O retorno opcional é uma função de limpeza ou recurso síncrono, nunca uma Promise.

`drawPath` anima progresso de traço em um contorno contínuo por alvo, respeitando `pathLength`. Oferece reversão, pausa/retomada, seek, atualização de geometria, movimento reduzido e cleanup. Não faz morph da geometria nem promete composição de SVG pela GPU. HTML/SVG são específicos da Web; a receita Tempo funciona nos dois renderizadores.

## Movimento reduzido por região

Os componentes que animam na Web leem a preferência efetiva do runtime do Jolt da sua região, não a configuração do sistema por conta própria. Por padrão é o `prefers-reduced-motion` do sistema. Uma região pode definir a própria política:

```ts
import { markRaw } from 'vue'
import { createMotionRegion } from '@getcortexlabs/mavis-core/experimental'
import { configureMavisWebMotion } from '@getcortexlabs/mavis-web/experimental'

const region = markRaw(createMotionRegion())
const release = configureMavisWebMotion(region, { reducedMotion: 'always' })
```

`always` reduz independentemente do sistema, `never` mantém o movimento e `user` segue o sistema. A política pertence à região declarada com `MBox :motionRegion`: outra região mantém a dela, e tudo dentro segue a mesma resposta, incluindo `MChart`, `MResizablePanels`, `MImageCompare`, `MMarquee` e os fundos do dashboard. Volta a `user` quando a região sai do documento ou `release()` é chamado.

<video controls playsinline preload="none" aria-label="Vue Web · Chromium · duas regiões com políticas diferentes de movimento reduzido" src="/media/reduced-motion-regions-web.mp4" style="width:100%;max-width:600px;border-radius:16px"></video>

Vue Web no Chromium, em velocidade real, com a tela de checagem em inglês. A primeira região sempre reduz: o gráfico e o divisor vão direto para os valores novos enquanto a segunda anima, até que ela também receba `always`.

**Na Mavis RC.26**, a mesma política também controla a chegada de itens, a confirmação de uma escolha no `MMenu`, os resultados de `MCommandPalette` e o caminho em `MBreadcrumb`. Crie `createMavisNavigation(router)` no `setup` de um componente dentro da região para que as transições de rota sigam essa configuração. Chame `navigation.dispose()` ao desmontá-lo. Um adaptador global criado fora de uma região segue o sistema. Com movimento reduzido, a navegação confirma a rota e transfere o foco sem iniciar uma transição visual.

<video controls playsinline preload="none" aria-label="Vue Web · Chromium · transferência de itens, menu e rota sob duas políticas" src="/media/reduced-decisions-web.mp4" style="width:100%;max-width:760px;border-radius:16px"></video>

Vue Web no Chromium, em velocidade real. O Playwright aciona os controles em inglês e simula a preferência do sistema. Com `always`, a bússola muda de lista imediatamente e o menu fecha assim que a pessoa escolhe uma ação. Com `never`, os itens percorrem o espaço entre as listas e a rota desliza mesmo com o sistema em movimento reduzido.

Uma mudança na configuração do sistema, ou na política, assenta de imediato uma atualização em andamento. `never` passa por cima da configuração de sistema da pessoa: reserve para movimento que carrega significado e não tem outra forma.

Isto é só da Web. No NativeScript a preferência é a configuração do próprio Jolt para o aplicativo inteiro, e os componentes continuam seguindo essa configuração.

## Inserção no DOM em Vue e Nuxt

Superfícies de Button/Card, regiões de Box e referências de scroll da Screen ficam disponíveis depois da inserção no documento do runtime. O Mavis usa o adaptador Vue do Jolt para inserção tardia, cancelamento e KeepAlive, sem polling ou timeout fixo. Desmontar cancela o trabalho pendente. As APIs imperativas do Jolt continuam exigindo alvos montados.

Para animar a entrada de HTML próprio em Vue/Nuxt, use a factory de diretiva do Jolt no lugar de chamar `viewportEnter(runtime, …)` diretamente no hook `mounted` de uma diretiva:

```vue
<script setup lang="ts">
import { createViewportEnterDirective } from '@rafaelaugusto/jolt/web/vue'

const vEnter = createViewportEnterDirective({
  viewport: {
    keyframes: { y: [22, 0] },
    transition: { duration: 500 },
    once: true,
  },
})
</script>
<template><section v-enter>Conteúdo legível no servidor</section></template>
```

Crie a diretiva por componente ou aplicação, incluindo cada requisição SSR. Use-a no HTML da aplicação; componha movimento nas superfícies Mavis pelo runtime emprestado da região. O SSR entrega conteúdo legível sem criar um dono de animação.

## Movimento estático compilado no build

O Jolt 0.1.0-rc.24 traz plugins de build que transformam em CSS o movimento feito só de literais. Esta seção descreve como o site de documentação deste repositório os usa.

Os componentes do Mavis continuam no runtime do Jolt. O movimento deles lê o tema, é interrompido pelo próximo estado, mede geometria e divide o elemento com superfícies da aplicação, e o plugin ignora pacotes em `node_modules`. HTML da aplicação cujo movimento é todo literal pode usar `v-motion` ao lado dos componentes do Mavis. Registre o plugin antes do Vue:

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { jolt } from '@rafaelaugusto/jolt/vite'

export default defineConfig({ plugins: [jolt(), vue()] })
```

```vue
<template>
  <h1 v-motion="[{ y: [22, 0], opacity: [0, 1] }, { duration: 850, bounce: 0.08 }]">…</h1>
  <span
    v-for="(glint, index) in glints"
    :key="index"
    :style="{ '--i': index }"
    v-motion="[{ opacity: [0, 1], scale: [0.7, 1] }, { duration: 1200, stagger: 120, bounce: 0 }]"
    >{{ glint }}</span
  >
</template>
```

No VitePress, passe `vite: { plugins: [jolt()] }`. Ele roda antes do plugin Vue do próprio VitePress.

A página inicial deste site compila as entradas do título, do retrato, dos brilhos e dos três cartões do quadro. Elas estão na folha de estilo renderizada no servidor e começam com a primeira pintura. Antes, o runtime as iniciava na hidratação: o título já estava visível, sumia e entrava de novo. Seguir o ponteiro, reordenar o quadro, girar a flor e revelar as seções continuam no runtime: leem o ponteiro ou o layout, podem ser interrompidos ou tocam uma vez, no tempo, quando a seção entra na tela, enquanto `v-motion:inview` acompanharia a posição do scroll.

<video controls playsinline preload="none" aria-label="Página inicial da documentação · Chromium · entrada pelo runtime e entrada compilada" src="/media/compiled-landing-chromium-pt.mp4" style="width:100%;max-width:900px;border-radius:16px"></video>

Chromium em velocidade real. Uma gravação de uma página com dois quadros: a página inicial gerada antes (esquerda) e depois (direita) desta mudança, cada uma com o JavaScript retido por 2,5 s. O script da gravação escreve sob cada quadro o momento em que a página hidratou. Os quadros mostram a coluna do título.

Com movimento reduzido, o site desliga as animações CSS e esses elementos aparecem no lugar; antes, o runtime os escondia e os fazia surgir depois da hidratação. No Chromium, Firefox e WebKit, as entradas compiladas se movem desde os primeiros quadros com o JavaScript retido, e a hidratação não as repete (`test/browser/docs-compiled-motion.browser.ts`).

Medido no build de produção da página inicial: o JavaScript inicial não muda, porque o tema já registra todos os componentes do Mavis e o runtime do Jolt. A folha de estilo do site passa de 33,7 para 36,2 KB gzip com as curvas dos quatro movimentos, e o chunk da página inicial fica 64 bytes menor. `scripts/check-modular-consumer.mjs` monta uma página só com os serviços do Mavis e movimento compilado: seus chunks iniciais não têm nenhum módulo do Jolt, e o fallback de `v-motion:inview` só carrega onde faltam view timelines.

### Catálogo, Nuxt e NativeScript

O catálogo Web (`examples/catalog-web/vite.config.ts`) registra `jolt()` antes de `vue()`. Ele compila um movimento: o título de <a href="/playground/#/showcase/horizons?lang=pt">Horizons</a>, que usava `createViewportEnterDirective` para subir 18 px em 500 ms. O título é HTML da aplicação no topo da cena, o movimento é todo literal e nada mais o anima, então agora ele entra pelo CSS quando a cena renderiza. No build do catálogo, o chunk de Horizons passa de 3.586 para 3.088 bytes gzip e a folha de estilo dele de 603 para 767 bytes gzip. Os templates checam o tipo de `v-motion` por `examples/catalog-web/src/compiled-motion.d.ts`, porque o Jolt ainda não declara a diretiva para o verificador de tipos do Vue.

A fixture Nuxt (`test/consumers/nuxt`) passa `jolt()` em `vite.plugins` e renderiza uma página com uma entrada, uma lista escalonada, resposta a hover e press e uma seção que entra com o scroll, ao lado de um `MButton`, numa rota do servidor (`/compiled`) e numa pré-renderizada (`/compiled-static`). `scripts/check-nuxt-compiled.mjs` roda as duas no Chromium, Firefox e WebKit:

- Com o JavaScript do Nuxt retido, as entradas rodam como animações CSS e assentam, e o link já responde ao hover.
- A hidratação mantém os elementos servidos e não repete nem assume as entradas.
- Com movimento reduzido, nenhum elemento visível se move: as entradas surgem no lugar.
- O movimento ao entrar na tela segue uma view timeline no Chromium e no WebKit. O Firefox não tem view timelines, então o fallback do Jolt carrega, mantém a seção escondida até ela entrar na tela e a anima uma vez, no tempo.
- O título de Horizons em `/horizons-static` entra pelo CSS servido antes da hidratação.

O catálogo NativeScript usa `JoltWebpackPlugin` em `examples/catalog/webpack.config.js`. Durante o build, o Jolt calcula cinco curvas dos passos literais de Tempo em `examples/catalog/shared/tempo-motion.ts`. A sequência usa `y`, opacidade e rotação. A timeline usa `x` e uma rotação de duração diferente. Os bundles de iOS e Android registram as tabelas ao iniciar o app.

O Jolt reutiliza uma curva quando os valores, a transição e a velocidade de reprodução correspondem aos da tabela. Em meia velocidade, recalcula as cinco curvas. Com movimento reduzido, aplica as posições e rotações finais imediatamente e mantém a transição de opacidade. O runtime continua responsável pelos tempos de início, pelos callbacks de escala, pelo checkpoint da timeline, pelos gestos e pelas interrupções.

Movimento compilado no build neste repositório:

| Onde                   | Movimento                                                        |
| ---------------------- | ---------------------------------------------------------------- |
| Página inicial da docs | Entradas do título, retrato, brilhos e cartões do quadro         |
| Catálogo Web, Horizons | Entrada do título                                                |
| NativeScript, Tempo    | Cinco curvas da sequência e da timeline                          |
| Fixture Nuxt, compiled | Entrada, escalonamento, hover, press e entrada na tela (fixture) |

Movimento que continua no runtime, e por quê:

| Onde                                                                 | Movimento                                                           | Por quê                                                                                                                                       |
| -------------------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Componentes do Mavis                                                 | Press, overlays, sheets, gráficos, abas, listas e o resto           | Leem o tema, são interrompidos pelo próximo estado, medem geometria e dividem o elemento com superfícies da aplicação                         |
| Telas compartilhadas do catálogo (Atlas, Tempo, Afterglow, Kinetic…) | Coordenação e movimento dinâmico em superfícies e regiões           | O runtime coordena os passos, lê o estado e responde às interações mesmo quando algumas curvas já foram calculadas no build                   |
| Horizons                                                             | Entradas das histórias, barra de progresso e bússola                | As entradas seguem a identidade de cada história em cartões reaproveitados; a barra e a bússola seguem o scroll horizontal, medido em runtime |
| Connections                                                          | Desenho do caminho e cor do cartão                                  | O desenho pausa, busca posição e volta; a cor vem do tema                                                                                     |
| Gallery, Passage                                                     | Intensidade do vidro, navegação compartilhada                       | A intensidade é reativa; a navegação é interativa e pode ser interrompida                                                                     |
| Nuxt `motion-arrival`                                                | `viewportEnter` no botão de chegada                                 | O elemento é uma superfície de Button com seu próprio press                                                                                   |
| Página inicial da docs                                               | Seguir o ponteiro, reordenar o quadro, girar a flor, revelar seções | Leem o ponteiro ou o layout, podem ser interrompidos ou tocam uma vez, no tempo, quando a seção entra na tela                                 |

<video controls playsinline preload="none" aria-label="Título de Horizons · Nuxt · Chromium · entrada pelo runtime e entrada compilada" src="/media/compiled-horizons-chromium-pt.mp4" style="width:100%;max-width:900px;border-radius:16px"></video>

Chromium em velocidade real. Uma gravação de uma página com dois quadros: a página pré-renderizada `/horizons-static` da fixture Nuxt gerada antes (esquerda) e depois (direita) desta mudança, cada uma com o JavaScript retido por 2,5 s; o relógio no canto superior direito conta desde o início da gravação, e o momento em que cada página hidratou aparece sob o seu quadro. Toca duas vezes. Esquerda: o título fica parado até a hidratação, então desce 18 px e sobe. Direita: ele sobe desde a primeira pintura, e a hidratação não mexe nele.

<video controls playsinline preload="none" aria-label="Título de Horizons · Nuxt · WebKit · entrada pelo runtime e entrada compilada" src="/media/compiled-horizons-webkit-pt.mp4" style="width:100%;max-width:900px;border-radius:16px"></video>

A mesma comparação no WebKit, em velocidade real. O anel de foco que aparece na hidratação é o tratamento de foco que a página já tinha, nos dois builds.

Uma entrada compilada toca quando o elemento renderiza, então não espera mais o título entrar na tela, e toca de novo quando o elemento é inserido outra vez, como quando o KeepAlive restaura a cena. No WebKit do Playwright, uma página com pouco texto visível só é pintada depois que os scripts rodam, e as entradas compiladas esperam com ela; a página da fixture Nuxt tem um parágrafo de texto para que a checagem meça uma página realista.

Uma entrada compilada não passa sua velocidade para o movimento do runtime, e movimento compilado e do runtime não devem animar o mesmo elemento.

## Histórias por identidade e scroll horizontal

<a href="/playground/#/showcase/horizons?lang=pt">Horizons</a> demonstra as novas APIs Web por `useMavisWebMotion`. Três apresentações de Card são reutilizadas para seis identidades. `scope.animateItems([{ key, target }], frames, { once: true })` acompanha as chaves lógicas; chame `update()` depois de alterar os itens renderizados. Outra chave no mesmo elemento permite uma nova entrada; voltar à chave já vista aplica o estado final sem repetir. `forget(key)` limpa seu histórico. As chaves precisam ser únicas; essa entrada individual não aceita `stagger`.

Se o conteúdo mudar as dimensões do Card, declare seu canal de movimento e use `scope.observeGeometry(target)`. O exemplo observa a geometria sem substituir o elemento, perder press ou recriar o controlador da lista.

`scope.scrollValue(rail, { axis: 'x' })` lê pixels CSS desde o início da linha: esquerda em LTR, direita em RTL. `scrollLinked(..., { axis: 'x', range: [0, end] })` usa o mesmo eixo normalizado. Os valores são deslocamentos, não porcentagens. O exemplo mapeia a distância disponível para progresso e atualiza o mapeamento ao redimensionar o contêiner. O Jolt resolve os offsets RTL do navegador e a execução; o Mavis não normaliza `scrollLeft` por conta própria.

Essa composição Web não altera o contrato portátil da Screen, que continua vertical. Flex invertido e escrita vertical ficam fora do fluxo horizontal suportado. NativeScript não recebe APIs DOM/SVG pela integração Web.

O consumidor Nuxt cobre navegação assíncrona com transição out-in, SSR/SSG, visitas repetidas, KeepAlive e RTL. A limitação de placeholder em páginas assíncronas interrompidas no Nuxt 4.6.3, registrada separadamente pelo Jolt, continua fora desta entrega; não prometemos corrigir todas as corridas de navegação do framework.

A troca pausada de alvo nativo da Jolt #338 foi repetida com o candidato que deu origem à RC.8 no Android API36 e iOS26.2: os dois completaram o estado solicitado e as 14 verificações de orquestração. A falha nativa anterior foi corrigida; a correção entrou na RC.8 e continua incluída na RC.9 do registry usada pela alpha.7. Acompanhamento: Mavis #218–#221 e #224.

## Gravações reais

Tempo usa a mesma receita nos dois renderizadores. As gravações Web usam o candidato `3b8649f`; as nativas usam `9043166`, com a correção da troca pausada. Os vídeos nativos mostram o probe disparando ações do componente e medindo a apresentação real, em simulador/emulador; não são testes de toque em aparelhos físicos.

<p>Tempo · Chromium</p>
<video controls playsinline preload="none" aria-label="Tempo · Chromium" src="/media/orchestration-tempo-web.mp4" style="width: 100%; max-height: 600px"></video>

<p>Tempo · iOS 26.2</p>
<video controls playsinline preload="none" aria-label="Tempo · iOS 26.2" src="/media/orchestration-tempo-ios.mp4" style="width: 100%; max-height: 600px"></video>

<p>Tempo · Android API36</p>
<video controls playsinline preload="none" aria-label="Tempo · Android API36" src="/media/orchestration-tempo-android.mp4" style="width: 100%; max-height: 600px"></video>

<p>Connections · Chromium</p>
<video controls playsinline preload="none" aria-label="Connections · Chromium" src="/media/orchestration-connections-web.mp4" style="width: 100%; max-height: 600px"></video>
