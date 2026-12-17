---
title: Movimento
description: Movimento compartilhado com Jolt, ciclo de vida e uma animação experimental do app no NativeScript e na Web.
---

# Movimento

Button, Card/ListItem interativos e Reveal executam as mesmas definições com **Jolt** no NativeScript e na Web. As telas compartilhadas mantêm suas propriedades e eventos. Os templates da RC.19 fixam o Jolt RC.19 para todos os renderizadores. As entradas Web do Jolt e a referência de superfície abaixo continuam experimentais.

Depois de atualizar para este checkout, reinstale as dependências e recompile os apps nativos. Se o app usa o plugin opcional `@rafaelaugusto/jolt-native`, alinhe-o ao RC.19. Na Web, uma mola pausada, oculta ou interrompida passa a informar velocidade zero, inclusive nos valores derivados por `velocity()`; ao retomar, preserva o impulso armazenado. Use `relateMotionGestures` para coordenar reconhecedores de gestos.

O pacote Web agora exige Jolt como peer dependency. Um consumidor de navegador instala Vue e Jolt, sem NativeScript nem SDKs nativos. O renderizador Web usa as entradas de navegador. O inspetor e os auxiliares de teste usam `/web/inspector` e `/web/testing`. Apps nativos precisam de um novo build após atualizar o Jolt.

## Movimento publicado nos componentes

O Atlas demonstra o movimento dos componentes **incluído na RC.12**. As mudanças usam Jolt RC.11.1 e os tempos de `theme.motion`, preservando valores controlados e eventos. Os dezoito novos componentes de telas, criação e dashboards estão incluídos nesta versão.

| Família                                           | Apresentação na RC.12                                                                                    |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Carousel                                          | Arraste horizontal contínuo, soltura considerando velocidade e retorno ao slide aceito                   |
| Tabs, SegmentedControl, TabBar, NavigationRail    | Indicadores móveis e animação de largura do rail                                                         |
| Calendar e seletores de data                      | Troca de mês direcional e fundo animado da seleção e do intervalo                                        |
| DataTable, Breadcrumb, Timeline, TreeView         | Layout por identidade, setas dos ramos, conectores de estado e inserção de filhos                        |
| CommandPalette, Combobox, MultiSelect, FilePicker | Movimento de resultados, chips e arquivos sem atrasar a digitação                                        |
| Chart                                             | Barras, linhas e pontos interpolados por série/categoria, com dados acessíveis atualizados imediatamente |
| Popover, Menu, Tooltip, Dialog, Toast             | Entrada/saída Jolt com cancelamento e atualização imediata de foco e acessibilidade                      |
| RangeSlider, Rating, Progress                     | Destaque do ponto ativo, feedback nas estrelas e progresso determinado contínuo                          |
| Input, NumberInput e formulários                  | Feedback nas mensagens e na lista de erros, preservando editor e cursor                                  |
| Image, Avatar, Badge, Alert, EmptyState           | Revelação da imagem e feedback discreto no conteúdo ou na ilustração                                     |
| Grid e Stack                                      | Movimento de layout responsivo e `motionRegion` explícita                                                |

VirtualList limita o trabalho às linhas materializadas. Na Web, a reordenação dos dados anima a janela atual; rolar não dispara entradas. O NativeScript continua responsável por reciclar células: itens lógicos carregados recebem feedback curto ao mudar os dados, e um item reciclado começa em repouso. Isso não implementa um diff completo da lista nativa nem anima linhas fora da tela.

Button/Card/ListItem, controles de escolha, Sheet e Reveal mantêm suas integrações Jolt existentes. Link, Separator, Span, ThemeProvider e Platform não ganham animação contínua. O pulso do Skeleton e o Progress indeterminado da Web continuam em CSS, com as regras de redução de movimento e documento oculto. Nenhum segundo scheduler de animação foi criado.

[Explorar a composição Atlas](../showcase/atlas).

## Movimento dos componentes

| Fase              | Definição compartilhada                       |
| ----------------- | --------------------------------------------- |
| Pressionar        | Mola, 200 ms, bounce 0, multiplicador do tema |
| Soltar/cancelar   | Mola, 450 ms, bounce 0.35, multiplicador 1    |
| Entrada do Reveal | Opacidade 0 → 1, y 8 → 0, 180 ms              |
| Saída do Reveal   | Opacidade → 0, 120 ms                         |

`theme.motion.pressScale` tem padrão `0.97`, aceita um número finito maior que 0 e até 1 e atualiza o feedback montado, inclusive durante uma pressão. Os tempos continuam definidos pela Mavis. O Jolt executa as molas; a Mavis cuida dos eventos e do ciclo de vida. Na Web, o adaptador trata ponteiro principal, Enter/Espaço, cancelamento, perda de foco, rolagem e documento oculto sem sintetizar cliques. O nativo usa os eventos de toque do NativeScript. O rótulo do Switch nativo também usa essa definição. O feedback do Chip selecionável na Web também usa esse contrato.

O press tem uma camada multiplicativa: base do app **1.1 × press 0.96 = 1.056**; mudar a base para **1.2 durante a pressão resulta em 1.152** e soltar retorna a **1.2**. Desabilitar, carregar, descarregar ou desmontar remove o feedback sem restaurar uma escala antiga. A troca de tema atualiza a pressão sem substituir a animação do app.

O Reveal mantém o conteúdo montado durante a saída e o retira da ordem de foco/acessibilidade. A Web devolve o foco ao elemento que abriu o conteúdo quando necessário. O nativo restaura um acionador Mavis lembrado, se ainda estiver carregado, e notifica a acessibilidade após a entrada. Controles nativos externos não são registrados como acionadores Mavis; sem um acionador lembrado, a biblioteca não inventa um destino de foco. Uma saída cancelada não conclui uma entrada posterior. A desmontagem cancela trabalho e remove observadores. A altura do layout não é interpolada; os deslocamentos usam DIPs no nativo e pixels CSS na Web.

## Movimento reduzido

O nativo segue a configuração do Jolt (`user` por padrão); a Web segue `prefers-reduced-motion`. A Mavis não muda a configuração global nativa. Ambos levam o movimento espacial ao destino, inclusive se a preferência mudar durante a animação; a opacidade pode continuar sua transição. Uma pressão mantém seu multiplicador final imediatamente. Isso substitui o comportamento CSS anterior da Web, que removia o multiplicador. Voltar ao movimento normal não repete animações encerradas; a próxima interação usa seu tempo normal.

## Uma animação do app

`createMotionSurface()`, de `@getcortexlabs/mavis-core/experimental`, declara uma superfície. Passe a referência ao `MButton` ou `MCard` pela propriedade `motionSurface`. O botão conecta explicitamente sua raiz visual após montar/carregar. O app não acessa `$el`, filhos, DOM nem views nativas.

```vue
<script setup lang="ts">
import { markRaw } from 'vue'
import { createMotionSurface } from '@getcortexlabs/mavis-core/experimental'
import { animateStudioSurface } from './studio-motion'

const surface = markRaw(createMotionSurface())
const run = () => animateStudioSurface(surface)
</script>

<template>
  <m-button :motionSurface="surface" @click="run">Animar</m-button>
</template>
```

A definição e a função que inicia a animação são as mesmas nas duas plataformas:

<<< @/../examples/catalog/shared/studio-motion.ts

`available` é false antes de montar/carregar e após descarregar/desmontar. Chamar `animate` ou `set` nesses momentos lança um erro de configuração. Cada conexão tem uma geração: substituir a superfície cancela o playback anterior com `finished: false`; handles antigos não alteram a nova superfície. Chamadas posteriores usam a nova conexão. Uma animação completa resolve `true`; interrupção, substituição ou remoção resolve `false`, uma vez, sem rejeição por cancelamento comum. Mantenha a referência fora de conversão reativa profunda (`markRaw` no exemplo). Declare uma referência por componente.

Na Web, os outros métodos da superfície, como valores, arrastar e efeitos, vêm dos [recursos de motion na Web](./modular#recursos-de-motion-na-web). `createMavis()` instala todos; uma aplicação instalada com `createMavisServices` passa os que as suas próprias superfícies chamam.

O recorte experimental suporta transformações 2D e opacidade numéricas, keyframes numéricos, tempos finitos de tween/mola, `set`, `stop` e `finished`. Não expõe objetos de plataforma, CSS arbitrário, layouts, portais nem uma API estável de animação. Use a referência para movimento concorrente do app. Escrever diretamente transform/opacity ou aplicar animações CSS à superfície Web controlada pelo Jolt viola seu contrato de composição. Um transform 2D estático anterior é uma base; propriedades CSS independentes `scale`/`translate`/`rotate`, transições CSS ativas e propriedades de movimento com `!important` não são suportadas. Reserve espaço visual para a escala além do layout.

<a href="/playground/#/checks/motion">Abra a tela compartilhada</a>. “Animate and hold” define a base 1.1, espera um segundo e inicia a mesma função do app; mantenha o botão principal pressionado durante a animação. A tela também demonstra temas, desabilitação, Reveal repetido e remoção durante o movimento.

As superfícies declaradas de Button/Card observam a geometria pelo Jolt. Mudanças de tamanho, texto/loading e métricas de fontes mantêm a âncora centralizada sem remontar, apagar canais do app ou reiniciar seus relógios. `surface.refresh()` aceita explicitamente uma mudança de geometria suportada; as views nativas mantêm sua âncora proporcional durante o layout. O observer é removido com a apresentação. Alterações externas de classe ou da propriedade transform continuam exigindo liberar a superfície.

## Valores contínuos e drag

A alpha.4 introduziu `motionValue`, `springValue`, `bind` e `drag` em um eixo à mesma superfície, em **Button e Card**. Use **Jolt 0.1.0-rc.30** na Web e no NativeScript. Reinstale dependências e recompile os apps nativos ao atualizar da alpha.3.

```ts
const surface = markRaw(createMotionSurface())
let target: MotionValue | undefined
const unsubscribe = surface.onAvailable(() => {
  target = surface.motionValue(1)
  const scale = surface.springValue(target, { stiffness: 160, damping: 18 })
  surface.bind({ scale })
  return () => {
    target = undefined
  }
})
// Um evento do app, sem atualização a cada quadro:
const enlarge = () => target?.set(1.08)
onBeforeUnmount(unsubscribe)
```

Importe `MotionValue` de `@getcortexlabs/mavis-core/experimental` e `markRaw`/`onBeforeUnmount` da integração Vue. Passe a referência com `<m-card :motionSurface="surface">`. A receita roda após montar/carregar e novamente quando uma página nativa retida carrega. Os recursos criados de forma síncrona são descartados ao encerrar a inscrição ou descarregar a apresentação. Recursos criados depois também pertencem à apresentação atual. Criá-los antes da disponibilidade lança erro.

| Referência       | Operações suportadas                                                                         |
| ---------------- | -------------------------------------------------------------------------------------------- |
| Valor de entrada | `to(...)`, `get()`, `set(number)`, `disposed`, `dispose()`                                   |
| Mola seguidora   | `get()`, `getVelocity()`, `moving`, `paused`, `pause()`, `resume()`, `disposed`, `dispose()` |
| Binding          | `disposed`, `dispose()`                                                                      |
| Drag             | `x`, `y`, `dragging`, `pause()`, `resume()`, `cancel()`, `disposed`, `dispose()`             |

As opções da mola são `stiffness`, `damping`, `mass`, `initial`, `restDelta` e `restSpeed`. Deslocamentos usam pixels CSS ou DIPs nativos; rotação usa graus, escala é um multiplicador e opacidade não tem unidade. A velocidade usa unidades da fonte por segundo. Pausar preserva posição/velocidade da mola; retomar segue o destino mais recente. Descartar a entrada descarta suas molas e bindings. `dispose()` pode ser repetido; outras operações em um recurso descartado lançam erro, inclusive setters guardados. Uma geração antiga não altera a nova montagem.

Cada superfície tem seu contexto Jolt na Web. Valores, bindings e press usam **o mesmo contexto**, sem singleton de documento ou app. Valores não atravessam componentes ou gerações. Na RC.14, a mola aceita qualquer entrada numérica viva da própria superfície, inclusive outra mola ou um mapeamento. `.to(input, output, { clamp })` numérico aceita 2–1024 pares finitos, entradas estritamente crescentes ou decrescentes e clamp ativo por padrão. Valores derivados são somente leitura, têm até 32 níveis e são descartados com suas entradas. Funções arbitrárias, valores entre superfícies e assinaturas por quadro continuam fora desse contrato. O Jolt cuida da avaliação, das molas, do background e do movimento reduzido.

### Valores combinados com Jolt RC.16

A RC.14 experimental acrescenta `add`, `sub`, `mul`, `div`, `min`, `max`, `clamp`, `abs`, `sin`, `cos`, `velocity` e `getVelocity` aos valores numéricos Web e NativeScript.

```ts
const stop = surface.use((motion) => {
  const horizontal = motion.motionValue(0)
  const adjustment = motion.motionValue(12)
  const destination = horizontal.add(adjustment).clamp(-120, 120)
  const position = motion.springValue(destination, { stiffness: 180, damping: 24 })
  motion.bind({ x: position, rotate: position.mul(0.06) })
  horizontal.set(70) // evento da aplicação, sem callback por quadro
})
```

Operandos precisam ser constantes finitas ou valores numéricos vivos da mesma superfície/apresentação. Descartar uma saída mantém suas entradas emprestadas vivas; descartar uma entrada também descarta suas derivações e bindings. `sin`/`cos` recebem radianos. A velocidade usa unidades da origem por segundo; a derivada do próprio nó de velocidade é zero, sem estimar aceleração. O Jolt resolve divisão por zero e resultados aritméticos não finitos como zero; o Mavis rejeita constantes não finitas e limites inválidos antes de criar a expressão.

Nos adaptadores atuais para Web e NativeScript, pausar a mola ou enviar o aplicativo ao segundo plano congela sua posição. Tanto `follower.getVelocity()` quanto `follower.mul(2).velocity().get()` retornam zero durante a pausa. Ao retomar, a mola conserva o impulso em direção ao alvo atual. <a href="/playground/#/checks/combined-values">Teste o exemplo compartilhado</a>.

`bind` controla os canais de base; press continua como multiplicador separado. Um `animate`, `set` ou binding posterior no mesmo canal assume esse canal. Drag controla o deslocamento durante o gesto. Prefira canais separados para efeitos simultâneos, como no Kinetic: drag em `x`, mola em `scale` com mapeamentos de `y`/`opacity` e entrada em `rotate`. `drag.cancel()` interrompe gesto/release na posição atual; `pause()` também desativa a entrada até `resume()`. As molas têm `pause`/`resume`, `stop()` (mantém a posição atual até `resume()`), `jump()` (assenta no valor atual da fonte) e descarte terminal no nativo e na Web. O playback finito mantém `stop()`.

### Posição do arraste {#drag-values}

Na Mavis RC.25, `drag.x` e `drag.y` são valores de leitura na Web e no NativeScript. Use `.to()`, `springValue` e `bind` para ligar efeitos no mesmo contexto de apresentação. Sem `value`, o gesto move a superfície e as coordenadas acompanham as amostras reais e o fim do movimento. Para acompanhar também a previsão opcional e a animação de retorno em cada quadro, passe um valor do eixo escolhido e vincule a translação explicitamente.

```ts
surface.use((motion) => {
  const x = motion.motionValue(0)
  const drag = motion.drag({
    axis: 'x',
    value: x,
    bounds: { left: -96, right: 96 },
    snap: { x: [-96, 0, 96] },
    onCancel: () => x.set(0),
  })
  motion.bind({ x: drag.x, rotate: drag.x.to([-96, 96], [-8, 8]) })
})
```

Use `onMove` só para o que não puder ser mapeado. Ele e `onRelease` recebem o movimento real em pixels CSS ou DIP, inclusive com previsão. Se a plataforma interromper o contato, `onCancel` pode restaurar o estado do aplicativo. Chamar `cancel()` congela a posição. Ao descartar o gesto, os eixos e seus vínculos são liberados e o valor fornecido continua disponível. `use` libera os recursos quando a apresentação termina. Respeite a preferência de movimento reduzido ao adicionar animações de retorno. Na Web, o gesto depende da entrega de eventos pelo navegador.

<video controls playsinline preload="none" aria-label="Chromium · ações e cartões ao arrastar" src="/media/swipe-values-chromium-en.mp4" style="width:100%;max-width:390px;border-radius:16px"></video>

**Chromium, catálogo em inglês.** O mouse revela a estrela e muda de direção no cartão antes de soltar. A gravação mostra os efeitos vinculados. O mouse não mede a previsão de toque.

### Predição do toque {#touch-prediction}

Uma superfície arrastada é desenhada um ou mais quadros depois da entrada que a moveu, então fica atrás de um dedo em movimento. O Jolt pode desenhá-la onde a plataforma prevê que o dedo vai estar. No Mavis isso vem desligado, e o aplicativo liga para os componentes cuja superfície acompanha o dedo, MCarousel, MSwipeActions, MSwipeDeck e MToast, com uma única opção:

```ts
app.use(createMavis({ touchPrediction: true }))
// ou createMavisServices({ touchPrediction: true })
```

Uma superfície própria pode passar a mesma escolha para o seu drag. `useTouchPrediction()`, de `@getcortexlabs/mavis-core/vue`, lê a opção do aplicativo:

```ts
const predict = useTouchPrediction()
surface.use((motion) => {
  const drag = motion.drag({ axis: 'x', predict })
  return () => drag.dispose()
})
```

Só a posição desenhada se adianta. Os eventos de movimento e de soltura, a velocidade de soltura, o snap e todas as decisões que um componente toma ao soltar (trocar de slide, revelar ações, aceitar um cartão, dispensar um toast) usam a entrada real. Quando nenhum movimento chega por 40 ms, a superfície volta para a entrada real. Na Web, o Jolt lê `PointerEvent.getPredictedEvents()`; só o Chromium preenche essa lista, então Firefox e Safari continuam seguindo o ponteiro real. No NativeScript, o iOS usa os toques previstos do UIKit e o Android 6.0 ou posterior usa `MotionEventPredictor`, que o aplicativo adiciona em `App_Resources/Android/app.gradle` antes de ligar a opção, porque o drag do Jolt lança um erro sem ele:

```groovy
dependencies {
  implementation 'androidx.input:input-motionprediction:1.0.1'
}
```

A opção mantém o comportamento de MSheet, MDialog e navegação interativa. Os controladores `bottomSheet`, `interactiveModal` na Web e `interactiveNavigation` do Jolt ainda não aceitam predição. No nativo, MDialog usa um arraste vertical próprio que não lê essa opção.

Medido no Chromium 156 headless (Playwright 1.64.1, viewport de 390 × 844, quadros a 60 Hz), com entrada injetada pelo protocolo do DevTools a cada 8 ms (125 Hz). Cada linha é a média de três execuções por modo; o atraso compara cada quadro com onde a entrada estava um quadro depois, quando esse quadro pode estar na tela, e conta só os quadros em que a entrada passa de 50 px/s. O excesso é quanto a superfície passou do ponto de virada da entrada. Carrossel, ações de deslize e baralho usam toque; o toast usa mouse, porque toques injetados nele terminam em `pointercancel` depois de alguns movimentos, nos dois modos.

| px CSS                    | Linha lenta, atraso médio | Círculo, atraso médio | Círculo, p95 | Zigue-zague, atraso médio | Zigue-zague, excesso |
| ------------------------- | ------------------------: | --------------------: | -----------: | ------------------------: | -------------------: |
| MCarousel, desligada      |                      11,1 |                   9,7 |         14,4 |                      25,1 |                    0 |
| MCarousel, ligada         |                       4,9 |                   3,4 |          5,5 |                      19,6 |                 18,0 |
| MSwipeActions, desligada  |                      11,1 |                   5,5 |          7,8 |                      21,0 |                    0 |
| MSwipeActions, ligada     |                       5,9 |                   1,9 |          3,0 |                      27,7 |                 55,5 |
| MSwipeDeck, desligada     |                      11,2 |                   9,8 |         14,9 |                      24,9 |                    0 |
| MSwipeDeck, ligada        |                       4,9 |                   3,7 |          6,3 |                      18,7 |                 16,9 |
| MToast (mouse), desligada |                       6,3 |                   2,8 |          4,2 |                      15,5 |                    0 |
| MToast (mouse), ligada    |                       1,8 |                   0,6 |          1,3 |                      12,4 |                 18,4 |

A linha lenta anda a 300 px/s; o círculo leva um segundo (raio de 60 px, 32 px nas ações de deslize e 30 px no toast); o zigue-zague vira a cada 84 px a 800 px/s (45 px nas ações de deslize, que param nas ações de 96 px). A predição corta o atraso pela metade em trajetos suaves, mas numa virada brusca a predição do Chromium continua por um ou dois quadros e joga a superfície além do dedo, e depois que o dedo para a superfície fica cerca de 4 px à frente por três ou quatro quadros. Esse excesso é visível, então nenhum componente liga a predição por padrão. A entrada injetada muda de direção instantaneamente e não tem o ruído do sensor de toque.

Em outro teste no Chromium 156, os mesmos quatro componentes percorreram um zigue-zague de 60 px a 750 px/s três vezes por modo. O navegador forneceu as próprias previsões. Nas 12 execuções com predição, os componentes ultrapassaram um ponto de virada em 18,00 a 34,06 px. Nenhuma das 12 execuções de controle passou desse ponto. O MToast usou mouse novamente.

#### Celular Android

Em um M2103K19PG físico (API 36, 90 Hz), o catálogo de teste enviou toques sintéticos à própria Activity a cada 8 ms. O teste usou Mavis 0.1.0-rc.24, Jolt 0.1.0-rc.27 e AndroidX 1.0.1. Cada célula compara o mesmo arraste com a predição **desligada / ligada**. As três primeiras colunas mostram o erro horizontal absoluto médio em dp ao longo de três execuções por modo. Cada quadro compara o deslocamento da view com a posição do toque um intervalo de tela depois, enquanto a velocidade horizontal é de pelo menos 50 dp/s. A última coluna mostra a distância máxima além do fim da linha lenta após a parada.

| Componente    | Linha lenta |     Círculo |   Zigue-zague | Excesso na parada |
| ------------- | ----------: | ----------: | ------------: | ----------------: |
| MCarousel     | 7,32 / 5,57 | 3,44 / 2,40 | 14,99 / 14,30 |           0 / 2,4 |
| MSwipeActions | 7,39 / 5,67 | 3,43 / 2,49 | 15,04 / 14,56 |           0 / 2,4 |
| MSwipeDeck    | 7,53 / 5,79 | 3,42 / 2,46 | 14,78 / 14,22 |           0 / 4,8 |
| MToast        | 7,17 / 5,74 | 3,46 / 2,42 | 15,27 / 14,12 |           0 / 4,8 |

O AndroidX alterou a posição desenhada em 264 de 360 movimentos na linha lenta e em 1.404 de 1.500 no círculo. Nenhum quadro passou dos extremos do zigue-zague. Só 24 de 1.080 movimentos do zigue-zague receberam correção horizontal, e nenhum dos 84 movimentos de deslize rápido recebeu. Os 48 pares preservaram os dados de movimento e soltura, os destinos de encaixe e os eventos dos componentes. Os resultados estimam o acompanhamento dentro do aplicativo. Ficam de fora o sensor de toque e a exibição física dos quadros. Ainda falta medir gestos manuais em um iPhone físico com previsões do UIKit.

No iPhone, conte quantos eventos de movimento do UIKit trazem uma previsão. Cada evento pode carregar várias amostras de toque. Confira separadamente a frequência com que o Jolt lê um deslocamento horizontal diferente de zero e examine a posição exibida em cada curva e parada.

### Gravações do catálogo

Alteração do destino, pausa da mola e retomada até a mesma posição final. A leitura exibe as velocidades direta e duplicada.

**Chromium**

<video controls playsinline preload="none" aria-label="Chromium" src="/media/combined-values-web-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**Simulador iOS**

<video controls playsinline preload="none" aria-label="Simulador iOS" src="/media/combined-values-ios-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

**Emulador Android**

<video controls playsinline preload="none" aria-label="Emulador Android" src="/media/combined-values-android-en.mp4" style="width:100%;max-width:640px;border-radius:16px"></video>

### Kinetic: uma receita compartilhada

<a href="/playground/#/showcase/kinetic">Abra o Kinetic</a>. Arraste, solte, pegue a animação em movimento, altere a escala durante a pressão e remova o cartão enquanto anima. Left/Center/Right chegam aos mesmos destinos sem arrastar. Toques reais e teclado continuam ativando; o drag suprime o clique que viria do gesto.

<<< @/../examples/catalog/shared/kinetic-motion.ts

A tela compartilhada importa essa função sem objetos ou condicionais de plataforma. O estado Vue muda em eventos do app, nunca a cada quadro. O Jolt controla a entrada e a física em cada ambiente; destinos iguais não significam trajetórias idênticas. O driver Web suporta um ponteiro principal e transform estático identidade, sem ancestrais transformados/com zoom, pinch ou transferência de rolagem aninhada. Tamanho e texto podem mudar sem descartar esses canais. Os limites de drag continuam definidos pelo app e fixos para cada handle.

## Gravações de movimento contínuo

As gravações do Kinetic usam entrada real na mesma tela compartilhada. Separadamente, probes nativos validam 32 amostras de apresentação/ciclo de vida por plataforma; a entrada dos probes é sintética.

**NativeScript-Vue · iPhone 17 Pro · iOS 26.2 simulator**

<video controls playsinline preload="none" aria-label="NativeScript-Vue · iPhone 17 Pro · iOS 26.2 simulator" src="/media/kinetic-ios.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

**NativeScript-Vue · Pixel 7 · Android 16 / API 36 emulator**

<video controls playsinline preload="none" aria-label="NativeScript-Vue · Pixel 7 · Android 16 / API 36 emulator" src="/media/kinetic-android.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

**Vue Web · Chromium · 390 × 844 CSS pixels**

<video controls playsinline preload="none" aria-label="Vue Web · Chromium · 390 by 844 CSS pixels" src="/media/kinetic-web.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

## Validação e gravações

Os testes de navegador cobrem composição, continuidade ao alterar/soltar, teclado/ponteiro, cancelamento, movimento reduzido em tempo real, foco, Reveal repetido e remoção. Os checks nativos leem modelo e apresentação real no Android/iOS e usam a mesma função do app. Incluem referências antigas, substituição/unload, movimento reduzido em tempo real e continuidade nos pontos de interrupção. Esses checks não comprovam desempenho em aparelhos físicos nem equivalência de velocidade quadro a quadro.

As gravações usam interações reais, velocidade original e controles em inglês; os rótulos distinguem simulador/emulador de uma viewport de navegador.

**NativeScript-Vue · iPhone 17 · iOS 26.2 simulator**

<video controls playsinline preload="none" aria-label="NativeScript-Vue · iPhone 17 · iOS 26.2 simulator" src="/media/jolt-shared-ios.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

**NativeScript-Vue · Pixel 7 · Android 16 / API 36 emulator**

<video controls playsinline preload="none" aria-label="NativeScript-Vue · Pixel 7 · Android 16 / API 36 emulator" src="/media/jolt-shared-android.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

**Vue Web · Chromium 156 · 390 × 844 CSS pixels**

<video controls playsinline preload="none" aria-label="Vue Web · Chromium 156 · 390 × 844 CSS pixels" src="/media/jolt-shared-web.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

## Gravações anteriores

Registro da etapa anterior, com fallback CSS na Web.

**NativeScript-Vue · iPhone 17 · simulador iOS 26.2**

<video controls playsinline preload="none" aria-label="NativeScript-Vue · iPhone 17 · simulador iOS 26.2" src="/media/motion-ios.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

**NativeScript-Vue · Pixel 7 · emulador Android API 36**

<video controls playsinline preload="none" aria-label="NativeScript-Vue · Pixel 7 · emulador Android API 36" src="/media/motion-android.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

**Vue Web · Chromium 156 · 390 × 844 pixels CSS**

<video controls playsinline preload="none" aria-label="Vue Web · Chromium 156 · 390 × 844 pixels CSS" src="/media/motion-web.mp4" style="width:100%;max-width:402px;border-radius:16px"></video>

## Movimento ligado ao Screen

`createMotionScrollSource()` declara uma origem vertical. Passe-a para `<m-screen scroll :motionScroll="source">` e conecte o destino quando ambas as referências estiverem disponíveis. `scrollLinked` cria os valores dentro do contexto Jolt do destino, preservando o press sem compartilhar valores entre runtimes.

```ts
const source = markRaw(createMotionScrollSource())
const surface = markRaw(createMotionSurface())
const release = source.onAvailable(() =>
  surface.onAvailable(() => {
    const link = surface.scrollLinked(
      source,
      {
        y: [0, 80],
        scale: [1, 0.9],
        opacity: [1, 0.35],
      },
      { range: [0, 240], execution: 'auto' },
    )
    return () => link.dispose()
  }),
)
onBeforeUnmount(release)
```

Os offsets são pixels CSS na Web e DIPs no nativo, limitados à extensão vertical rolável, sem overscroll elástico. O intervalo cresce a partir de um início não negativo; frames numéricos interpolam linearmente em pontos igualmente espaçados. O vínculo pertence às gerações atuais **da origem e do destino**. Remover ou substituir qualquer um descarta o vínculo; `scroll=false` deixa a origem indisponível. Páginas nativas retidas reconectam no load; a desativação por KeepAlive na Web libera origens e superfícies. Nenhum objeto DOM/nativo aparece no código compartilhado.

`link.refresh()` relê a conexão; `source.refresh()` atualiza todas as conexões ativas. Viewport, layout do conteúdo imediato, texto e fontes provocam refresh automático. Chame refresh para alterações profundas de overflow que não redimensionem o conteúdo observado, como descendentes com posição absoluta. Uma nova animação/set/binding do app assume somente seus canais. Com movimento reduzido, os canais espaciais ativos ficam no frame final; a opacidade continua acompanhando o scroll.

Na Web, `execution: 'auto'` usa ScrollTimeline quando o Jolt e o navegador conseguem compor o efeito ali. Press ativo ou outro canal em execução pode exigir temporariamente o scheduler compartilhado; `execution: 'scheduler'` força esse fallback. Na RC.14, NativeScript usa a origem compilada da RC.15 quando disponível e informa seu fallback JavaScript como `scheduler`; a mesma opção permite forçá-lo. Recompile o app nativo após atualizar o Jolt. `link.execution` informa `scroll-timeline`, `scheduler`, `native` ou `released`. Consultá-lo sob demanda não cria assinaturas nem altera a execução. O refresh preserva a origem e libera mapeamentos substituídos. O Mavis não acrescenta relógio por quadro, e a seleção do backend, por si só, não comprova ganho de desempenho. <a href="/playground/#/checks/scroll-execution">Compare as duas execuções</a>.

[Field Guide](../showcase/field-guide) usa a mesma receita na Web, iOS e Android. Inclui geometria responsiva, alteração atrasada de texto/tipo, interrupção parcial, remoção de origem/destino e conteúdo curto. Rolagem horizontal/invertida/RTL, ViewTimeline, pinning, transferência entre scrolls aninhados e APIs gerais de scroll ficam fora desse experimento.

<<< @/../examples/catalog/shared/field-motion.ts

[Regiões de movimento](./motion-regions) descreve scopes, ponteiro, entradas e identidades compartilhadas do Mavis alpha.5, usando Jolt RC.7.

## Movimento faz parte do tema

`theme.motion` define `pressScale` (0.97), `pressDuration` (200 ms), `releaseDuration` (450 ms), `releaseBounce` (0.35), `enterDuration` (180 ms), `exitDuration` (120 ms), `enterOffset` (8 unidades de layout) e `ease` (`easeOut`). Durações e deslocamento são finitos e não negativos; bounce fica entre 0 e 1; easing aceita `linear`, `easeIn`, `easeOut`, `easeInOut`.

```ts
import { defineTheme, motionRecipe, pressMotion } from '@getcortexlabs/mavis-core'
const calm = defineTheme({ name: 'calm', motion: { enterDuration: 260, enterOffset: 12 } })
const enter = motionRecipe(calm, 'enter') // keyframes + transition
const press = pressMotion(calm.motion)
```

Passe a receita de entrada à animação da sua superfície. Press de Button/Card e altura de Reveal usam as configurações do tema nos dois renderizadores. A política de movimento reduzido continua no Jolt. O tema descreve tempos e movimento; não cria outro motor de animação.

## Cor e decoração

Na alpha.7, Checkbox/Radio usam uma superfície de pintura Jolt; Switch Web anima track/thumb. O Switch nativo preserva seu controle e tintas de estado do sistema, enquanto o Jolt acompanha o fundo do tema. `Switch.color` é uma tinta do polegar, não o canal de texto do Jolt. A receita respeita as durações do tema, o movimento reduzido e o cleanup. Na Web, cores forçadas continuam controladas pelo sistema.

O contrato experimental permite `value.to([0, 1], ["#EFB8CF", "#ADC1FF"])` em `backgroundColor`, `borderColor` e `color` (somente superfícies de texto compatíveis). As cores portáveis usam hex de seis ou oito dígitos; cores CSS nomeadas/variáveis não fazem parte deste contrato. `borderRadius` e `borderWidth` aceitam mapeamentos numéricos. A invalidação do valor também libera seus bindings. Veja a receita [Forma](../showcase/forma).

O Jolt RC.9 amplia a pintura nativa por springs contínuas para cor e largura de borda e cor de texto em superfícies de texto simples compatíveis, além de fundo e raio. As restrições de alvo e propriedade dos canais continuam valendo; veja o [suporte de pintura nativa do Jolt](https://jolt.rafaelaugusto.dev/guide/live-springs#extended-live-paint). Recompile os apps nativos após atualizar. A Mavis delega esses canais ao Jolt sem um loop de spring em JavaScript.

## Novas plataformas e diferenças compartilhadas

Veja [Adicionar uma plataforma](./adopt-platforms) para as APIs da RC.12: `--add-native`/`--add-web`, `MPlatform`, movimento de listas, rolagem por seção e transições de navegação.

## Repetir um movimento

Em uma transição tween ou spring, `repeat` conta as repetições depois da primeira execução. Use um inteiro de 0 a 1000 ou `Infinity`. Com `repeatType: 'reverse'`, o sentido se alterna a cada passagem. `repeatDelay` mantém a posição final pelo número indicado de milissegundos. Por padrão, cada volta recomeça do início. Pausar, retomar e parar afetam a sequência inteira. Uma repetição infinita não tem progresso finito para buscar. Gravidade e navegação compartilhada executam uma vez. Gradientes também aceitam `repeat: Infinity`. Em um gradiente linear ou cônico iniciado em zero, anime o ângulo até 360 para dar uma volta por ciclo.

```ts
const pulse = surface.animate({ opacity: [1, 0.5, 1] }, { duration: 1600, repeat: Infinity })
pulse.pause()
pulse.resume()
pulse.stop()
```

## Substituições no mesmo lugar

O diário de campo mostra a ajuda dando lugar a um erro, a foto anterior aparecendo sob a nova e o número do badge passando de 9 para 10. A etapa que muda de estado conserva a cor do ícone anterior durante a saída. Com movimento reduzido, a troca assenta sem deslocamento. <a href="/playground/#/checks/replacements?lang=pt">Abrir o diário de campo</a>.

**Simulador iOS**

<video controls playsinline preload="none" aria-label="Simulador iOS" src="/media/replacements-ios-en.mp4" style="width:100%;max-width:390px"></video>

**Emulador Android**

<video controls playsinline preload="none" aria-label="Emulador Android" src="/media/replacements-android-en.mp4" style="width:100%;max-width:390px"></video>
