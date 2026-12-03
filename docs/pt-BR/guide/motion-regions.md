---
title: Regiões de movimento
description: Interações com descarte próprio, entradas por rolagem e identidades compartilhadas em superfícies declaradas do Mavis.
---

# Regiões de movimento

Estas adições experimentais exigem **Jolt 0.1.0-rc.7 ou posterior**. Fazem parte do Mavis **0.1.0-alpha.5**.

`MBox :motionRegion` declara uma região estável. As superfícies de `MCard` e `MButton` dentro dela usam o mesmo contexto do Jolt na Web. O press continua pertencendo ao componente; cada interação da aplicação tem seu próprio descarte. A receita compartilhada não recebe elementos DOM, views nativas, seletores ou callbacks por frame.

Os componentes Vue comparam as chaves dos filhos de uma região na ordem em que aparecem. Substituir a lista por novos registros com as mesmas chaves mantém os filhos no lugar, inclusive ao editar um rótulo. Inserções, remoções e mudanças de ordem podem animar. Componentes com geometria explícita, como uma grade responsiva ou uma agenda, também respondem a mudanças de posição.

```vue
<script setup lang="ts">
import { markRaw, onBeforeUnmount, ref } from 'vue'
import {
  createMotionRegion,
  createMotionSurface,
  whenMotionAvailable,
} from '@getcortexlabs/mavis-core/experimental'

const hoverAvailable = ref(false)
const region = markRaw(createMotionRegion())
const card = markRaw(createMotionSurface())
const remove = whenMotionAvailable([region, card], () =>
  card.use((motion) => {
    const pointer = motion.pointerFollow(region, {
      range: { x: [-12, 12], y: [-8, 8] },
      onAvailabilityChange: (available) => {
        hoverAvailable.value = available
      },
    })
    motion.bind({
      x: pointer.x,
      y: pointer.y,
      rotate: pointer.presence.to([0, 1], [0, -1.2]),
    })
  }),
)
onBeforeUnmount(remove)
</script>

<template>
  <m-box :motionRegion="region" padding="lg">
    <m-card :motionSurface="card" interactive accessibilityLabel="Abrir edição">
      <m-text>Um novo ponto de vista.</m-text>
      <m-text v-if="hoverAvailable">↗</m-text>
    </m-card>
  </m-box>
</template>
```

Declare a região ao montar o Box. Separe a área de entrada da superfície animada e deixe espaço para o movimento. Regiões declaradas aninhadas criam contextos diferentes: grupos de entradas e identidades compartilhadas pertencem a uma única região.

## Dono de cada interação

`surface.use(setup)` fornece uma superfície filha. Use essa referência tanto no setup quanto em ações posteriores. Remover a assinatura descarta seus valores, mapeamentos, bindings e controladores, preservando as outras interações e o press. Um valor do pai recebido pelo binding da filha é emprestado: remover a filha não destrói esse valor. O setup é síncrono e desfaz recursos parciais se falhar.

Mount/load cria uma apresentação. Substituição da referência, desativação pelo KeepAlive e unload nativo destroem essa apresentação; ativação/load cria outra. Handles antigos não podem escrever na nova superfície. Mantenha o estado durável da aplicação fora do setup e reaplique-o quando houver disponibilidade. Os scopes nativos do Jolt também recriam suas assinaturas após suspensão do aplicativo. `onAvailable` continua disponível; `use` define o dono de interações que criam trabalho depois do setup.

## Ponteiro com limites

`pointerFollow` devolve `x`, `y` e `presence`, além de `available`, `active` e `execution`. Os dois renderizadores delegam hover, geometria, limites, springs, suspensão e a preferência de movimento reduzido ao Jolt: o runtime Web no navegador e a entrada de ponteiro nativa no NativeScript. Toque e contato da caneta não são hover, então rolagem, toques e foco continuam com o app.

- **`x` e `y`** acompanham o ponteiro dentro do seu `range`. Com `coordinates: 'pixels'`, são medidos a partir do centro da região: pixels CSS da viewport na Web, DIPs locais da região no NativeScript.
- **`presence`** vale 1 enquanto um ponteiro em hover está dentro da região e 0 nos outros casos: fora dela, desativado, suspenso e onde não existe hover. Mapeie como qualquer outro valor, por exemplo `pointer.presence.to([0, 1], [0, -1.2])`.
- **`available`** lê o getter atual do Jolt. Na Web exige Pointer Events, `(any-hover: hover)` e uma entrada ativa. No NativeScript informa a API de hover da view carregada (Android/iPad, não iPhone), sem detectar um mouse conectado. Entrada desativada, oculta, suspensa ou com movimento reduzido fica indisponível. `onAvailabilityChange(available)` recebe o estado inicial e as mudanças; grave-o em um ref do Vue para esconder ou trocar elementos exclusivos de hover. O descarte informa false e remove a observação. O callback observa o estado do Jolt; o próprio Jolt devolve a presença ao repouso quando o suporte a hover desaparece.
- **`execution`** é `hover` enquanto a entrada pode chegar e `static` nos outros casos.

A receita não precisa de ramificação por plataforma: sem hover, ela mantém os valores de repouso. `update({ disabled: true })` devolve o controle ao repouso. A entrada é liberada quando seu escopo ou sua região são substituídos, na desativação por KeepAlive, quando a view nativa é descarregada e quando o app vai para segundo plano, e é ligada de novo uma única vez na volta.

**Vue Web · Chromium · 760 × 620 pixels CSS**

<video controls playsinline preload="none" aria-label="Vue Web · Chromium · 760 por 620 pixels CSS" src="/media/pointer-presence-web.mp4" style="width:100%;max-width:760px;border-radius:16px"></video>

O cartão do Afterglow acompanha o ponteiro dentro da região e se inclina enquanto `presence` vale 1. O ponto marca o mouse: a gravação não tem cursor do sistema, e o mouse é movido por um script.

## Entradas por visibilidade

Chame `region.viewportEnter(surfaces, options)` quando todas as superfícies e a origem opcional de scroll do `MScreen` estiverem disponíveis. O grupo tem 1–64 identidades distintas, em ordem. As opções são `frames`, `transition`, `stagger` em milissegundos, `root`, `margin` em pixels CSS/DIPs, `threshold`, `once` e `disabled`. Margem positiva amplia a área observada. `stagger` atrasa as superfícies que entram juntas, na ordem em que chegam, então uma superfície que entra sozinha aparece na hora, na Web e no NativeScript. Para trocar o grupo, descarte o controlador e crie outro.

A Web usa a integração IntersectionObserver do Jolt. O NativeScript observa eventos de scroll/layout e pede ao Jolt a execução da mesma receita. Os hosts de Mac e Windows avaliam as entradas pelos próprios quadros de layout, depois de cada layout e quando um `MScreen` rola (veja [Regiões no desktop](./desktop-components#regioes)). Sem `root` nem origem de scroll, a Web mede as entradas contra a viewport do navegador e o NativeScript contra a view mais alta da página, que ocupa a mesma tela. O conteúdo nunca começa oculto no SSR ou enquanto aguarda observação. Sem observador, continua legível e estático. Sair da área cancela uma entrada pendente; `once: false` permite nova entrada. O descarte finaliza apenas os canais que ainda pertencem ao controlador. A receita é opcional e não altera `MReveal`, seu `show`, foco ou comportamento inert.

## Saída de itens removidos

Nas coleções com `animateLayout`, os dados e o foco mudam assim que a chave sai. Uma cópia visual pode terminar a animação sem receber cliques, foco nem leitura pelo leitor de tela. Na Web, o Jolt pula a cópia de linhas com controles de formulário, SVG ou conteúdo gerado por CSS. A remoção também é imediata se a captura exceder o orçamento de pixels do Jolt. [Limites da captura na Web](https://github.com/rafaelaugustos/jolt/issues/612).

## Identidades compartilhadas

`region.sharedLayout()` cria um grupo de transição. `attach(surface, 'edition')` registra uma identidade explícita, acompanha a substituição da superfície e retorna uma função de remoção. `transition(() => { expanded.value = true })` captura antes da alteração síncrona do estado. O Jolt espera o layout do Vue/nativo; estado, navegação, foco e fechamento continuam na aplicação. O handle aceita cancelamento e fornece `finished`, com resultado `completed`, `cancelled` ou `unavailable` e um motivo quando houver.

O contrato cobre cards/textos estáticos e imagens decodificadas. As cópias de apresentação Web são inert e ocultas da acessibilidade. Formulários e mídia arbitrários, elementos customizados, Shadow DOM e transformações projetivas ficam fora desse contrato. Conteúdo ou geometria indisponível mantém o conteúdo final da aplicação. Capturas nativas têm limites próprios da plataforma. Esta integração não implementa um router, rasterizador genérico, FLIP de listas ou transições entre documentos.

O [Afterglow](../showcase/afterglow) preserva o controle interativo real ao mudar conteúdo e dimensões; o foco de teclado permanece nele. Uma aplicação que substitui o componente focado deve posicionar o foco na nova tela.

## Diagnóstico

`region.diagnostics({ development: true, identity: 'edition', maxEvents: 80 })` habilita um diagnóstico consultado sob demanda. `snapshot()` identifica a região/sessão e retorna IDs numéricos de alvos/donos do Jolt, canais, camadas, motivos e contagens de recursos. Esses IDs pertencem à sessão, não aos dados ou IDs DOM da aplicação. `kind: 'rest'` representa uma posição retida, sem significar animação ativa. O histórico tem limite de 1–2000 eventos. Não expõe valores de formulários, elementos ou views, nem instala consultas por frame ou uma sessão global do processo.

No nativo, `execution: 'lifecycle-only'` informa os recursos da região. Não promete telemetria dos canais Web nem instala o inspector nativo global do Jolt. Ao descartar o diagnóstico, a coleta para e permanece um snapshot final independente. Compare o host ativo antes/depois de remover uma interação. Um snapshot descartado registra o fim da observação, não garante que todo runtime da aplicação tenha parado.

### Conflitos de superfície

Na Web, quando algo fora do Jolt escreve uma propriedade que pertence a uma superfície de movimento (um `opacity` inline, uma transição CSS, outra animação), a próxima chamada que confere a posse, como `animate` ou `set`, lança um `WebSurfaceConflictError`. O Mavis mantém os detalhes do Jolt — `element` (um seletor como `div#card`, nunca o nó) e, para cada mudança, `property`, `previous` e `current` — e explica a correção em termos do Mavis: chame `surface.refresh()` depois de uma mudança intencional de tamanho ou de pivô; para outras propriedades, mova o estilo para um elemento externo ou descarte a reprodução e as ligações da superfície, aplique o estilo e comece de novo. O erro original do Jolt continua em `cause`. Use `isSurfaceConflict(error)` de `@getcortexlabs/mavis-web/experimental` para reconhecê-lo. Um conflito encontrado durante um quadro já em execução é informado pelo navegador como erro não tratado, com o texto do Jolt; o Mavis nunca o esconde. Falhas de limpeza são reunidas em um `AggregateError` cuja mensagem cita cada falha.

O painel de diagnóstico do Afterglow só aparece em `/checks/lifecycles`. O showcase normal apresenta apenas controles do produto.

## Sheets dentro de conteúdo animado

O candidato correspondente do Jolt reconhece o limite da top layer modal. Assim, `MSelect` e `MSheet` podem ficar dentro de um card com escala da aplicação ou opacidade ligada ao scroll. Foco, digitação, Escape e rolagem continuam sob controle do Mavis. Se a preparação do movimento falhar, a Sheet libera os recursos parciais e mantém um diálogo estático utilizável. Transformações arbitrárias no painel ou espaço de entrada em si continuam fora do suporte.

## Avançar e voltar em uma cena

Declare uma região de movimento ao redor das superfícies e atribua uma referência estável a cada uma. A cena aceita quadros numéricos de transformação e opacidade, valores graváveis criados nas superfícies e grupos com deslocamentos em milissegundos. Um valor também pode controlar uma cor. Pause a cena e defina `progress` entre 0 e 1 para inspecionar o início ou o fim, voltar e retomar. Uma gravação posterior assume seu próprio canal. Desmontar um participante ou a região encerra a cena. O Jolt controla o relógio na Web e no NativeScript. Com a redução de movimento ativada, as transformações espaciais ficam na posição final. Percorrer a cena ainda atualiza a opacidade e o valor numérico que controla a decoração.

```ts
const scene = region.seekableTimeline(
  [
    { target: cover, keyframes: { x: [-36, 36] }, transition: { duration: 1600 } },
    { value: tint, keyframes: [0, 1], transition: { duration: 1600 } },
    { at: 400, steps: [{ target: stamp, keyframes: { opacity: [0.4, 1] } }] },
  ],
  { paused: true },
)

scene.progress = 1
scene.progress = 0
scene.resume()
```

<a href="/playground/#/checks/seekable-scene?lang=pt">Abrir a cena compartilhada</a>.

### Gravações do catálogo

Duas superfícies compartilham o relógio. A cena percorre os dois extremos, e uma nova animação assume posição e cor antes da última busca.

**Chromium**

<video controls playsinline preload="none" aria-label="Chromium" src="/media/seekable-scene-web-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**Simulador iOS**

<video controls playsinline preload="none" aria-label="Simulador iOS" src="/media/seekable-scene-ios-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**Emulador Android**

<video controls playsinline preload="none" aria-label="Emulador Android" src="/media/seekable-scene-android-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

## Inspeção e edição em desenvolvimento

Importe `inspectMavisMotion` de `@getcortexlabs/mavis-web/inspector` na Web ou de `@getcortexlabs/mavis/inspector` no NativeScript. Passe a região declarada, `{ development: true }` e um callback. Use `watch` para registrar uma superfície e `track` para registrar uma animação criada pela aplicação. Os comandos de pausa, continuação, avanço e parada agem pelo ID cadastrado. O callback de `tune` recebe a configuração que a aplicação pode aplicar e copiar. Encerrar a inspeção preserva o coletor de diagnósticos da região.

Na Web, se um elemento montado sair da região, a próxima leitura, amostra ou tentativa de controle encerra a inspeção da superfície ou da animação consultada. A aplicação mantém o controle da animação.

Na Web, `sample`, `samples` e `plot` consultam o estilo computado sob demanda. Uma transformação sem leitura válida gera uma lacuna no gráfico. No nativo, `select` e `read` consultam o canal escolhido. Cada execução do arraste sintético verifica as posições 0, 80 e 120 e informa quantos recursos ficaram ativos. A medição de 64 leituras inclui apenas o tempo da chamada JavaScript naquele ambiente. Desempenho em um Android físico recente continua em aberto.

Em uma execução do catálogo em inglês, 64 leituras levaram 3,17 ms no simulador iOS, 10,47 ms no emulador Android, 2,40 ms no Chromium, 3,00 ms no Firefox e 2,00 ms no WebKit. São tempos locais do lote de chamadas; a carga do sistema influencia as medidas.

<a href="/playground/#/checks/inspection?lang=pt">Abrir o inspetor do catálogo</a>.

<figure>
<video controls playsinline preload="metadata" style="width:100%;max-width:390px" src="/media/inspection-motion-ios-pt.mp4"></video>
<figcaption>Simulador iOS 26.2. Canal nativo, ajuste da mola e arraste sintético.</figcaption>
</figure>

<figure>
<video controls playsinline preload="metadata" style="width:100%;max-width:390px" src="/media/inspection-motion-android-pt.mp4"></video>
<figcaption>Emulador Android. Avanço por ID e verificação do arraste.</figcaption>
</figure>

<figure>
<video controls playsinline preload="metadata" style="width:100%;max-width:390px" src="/media/inspection-motion-web-pt.mp4"></video>
<figcaption>Chromium. Observação do estilo computado, replay e medição por demanda.</figcaption>
</figure>
